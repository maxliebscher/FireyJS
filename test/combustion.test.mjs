import test from 'node:test'
import assert from 'node:assert/strict'
import { createFuelField,splitAt,splitPeriod } from '../src/combustion.js'
import { windHistory } from '../src/math.js'
import { createFire } from '../src/fire.js'
import { createFireFixture } from '../src/fixtures.js'

test('fuel transport is deterministic at a fractional frame, after a seek and from cold start',()=>{
  const a=createFuelField({seed:7348})
  const b=createFuelField({seed:7348})
  assert.ok(a.texture.version>0&&a.texture.isData3DTexture,'cold fuel must be uploadable before the first simulation step')
  const t=13.217
  const first=a.update(t),data=a.texture.image.data.slice(),version=a.texture.version
  assert.ok(first>0&&data.some(v=>v>100))
  assert.equal(first,a.update(t))
  assert.equal(a.texture.version,version)
  a.update(t+.17)
  assert.notDeepEqual(data,a.texture.image.data)
  a.update(0)
  a.update(t)
  assert.deepEqual(data,a.texture.image.data)
  assert.equal(b.update(t),first)
  assert.deepEqual(b.texture.image.data,data)
  a.dispose()
  b.dispose()
})

test('fuel pulses vary with the seed and remain continuous across release instants',()=>{
  const a=createFuelField({seed:238})
  const b=createFuelField({seed:982})
  const t=124/48
  a.update(t-1e-7)
  const before=a.texture.image.data.slice()
  a.update(t+1e-7);b.update(t)
  assert.notDeepEqual(a.texture.image.data,b.texture.image.data)
  let delta=0,intensity=0
  for(let i=0;i<before.length;i+=2){
    delta+=Math.abs(before[i]-a.texture.image.data[i])
    intensity+=before[i]
  }
  assert.ok(delta/intensity<.001,'release introduced a pop of '+delta/intensity)
  a.dispose()
  b.dispose()
})

test('the scored wood fracture and particle system agree, including after rewind',async()=>{
  const effect=await createFireFixture({seed:6138,preset:'campfire'})
  try{
    let i=2,cue
    do {cue=splitAt(6138,i++,'campfire')} while(!cue.strength&&i<12)
    assert.ok(cue.strength>0)
    assert.ok(cue.time>cue.slot*splitPeriod)
    effect.update(cue.time-.001)
    assert.notEqual(effect.fire.state.fracture?.slot,cue.slot)
    effect.update(cue.time+.026)
    assert.deepEqual(effect.fire.state.fracture,cue)
    effect.update(cue.time+4)
    effect.update(cue.time+.026)
    assert.deepEqual(effect.fire.state.fracture,cue)
    const surfaces=[]
    effect.object.traverse(item=>{if(item.geometry?.attributes.fyCarbonCell)surfaces.push(item)})
    assert.equal(surfaces.length,6)
    assert.equal(new Set(surfaces.map(o=>o.material)).size,1)
    for(const surface of surfaces){
      const {normal,position,fyCarbonCell}=surface.geometry.attributes
      assert.equal(position.count,fyCarbonCell.count)
      assert.ok(normal.array.every(Number.isFinite))
      assert.ok(position.array.every(Number.isFinite))
      if(surface.name==='split oak'){
        const rim=new Set(),g=surface.geometry
        let span=0
        for(let i=0;i<position.count;i++){
          if(fyCarbonCell.getW(i)!==2)continue
          rim.add(Math.round(1000*Math.hypot(position.getX(i),position.getZ(i))))
        }
        for(let k=0;k<g.index.count;k+=3)for(let j=0;j<3;j++){
          const a=g.index.getX(k+j),b=g.index.getX(k+(j+1)%3)
          if(fyCarbonCell.getW(a)===2)
            span=Math.max(span,Math.hypot(position.getX(a)-position.getX(b),position.getZ(a)-position.getZ(b)))
        }
        assert.ok(rim.size>39&&span<.026,'end grain must resolve the bark and pith separately')
      }
    }
  }finally{effect.dispose()}
})

test('a long wall staggers release histories with one bounded upload',()=>{
  const front=createFuelField({seed:7348,preset:'wall',capacity:200})
  const {image}=front.texture
  assert.equal(image.depth,3*image.width)
  front.update(1.57)
  const stride=image.data.length/3,first=image.data.slice()
  assert.notDeepEqual(first.subarray(0,stride),first.subarray(stride,2*stride))
  assert.notDeepEqual(first.subarray(stride,2*stride),first.subarray(2*stride))
  const version=front.texture.version
  front.update(1.57)
  assert.equal(front.texture.version,version)
  front.update(2.214)
  front.update(1.57)
  assert.deepEqual(image.data,first)
  front.dispose()
})

test('a trailing wick filament rises from the tip and dissipates, even after seeking',async()=>{
  for(const preset of ['candle','match','lighter']){
    const rig=await createFireFixture({preset,seed:681,quality:'balanced'})
    try{
      const vapor=rig.fire.object.children.find(o=>o.name==='FireyJS • smoke').geometry
      const origin=vapor.attributes.fyOrigin
      const plume=()=>{
        let y=0
        for(let i=0;i<vapor.instanceCount;i++)if(vapor.attributes.fyShape.getY(i)<0)y=Math.max(y,origin.getY(i))
        return y
      }
      rig.update(1)
      rig.extinguish()
      rig.update(1.13)
      const first=plume()
      rig.update(1.56)
      const later=plume()
      if(preset==='lighter'){
        assert.equal(later,0)
      }else{
        assert.ok(first>0&&later>first*1.6)
        assert.ok(rig.state.glow>0&&rig.state.power===0)
      }
      rig.update(4)
      assert.equal(vapor.instanceCount,0)
      assert.equal(rig.needsFrame,false)
      rig.reset()
      rig.update(1);rig.extinguish();rig.update(1.56)
      assert.equal(plume(),later)
      rig.ignite();rig.update(2.03)
      assert.equal(plume(),0)
      assert.ok(rig.state.lit&&rig.state.power>.94)
    }finally{rig.dispose()}
  }
})

test('airborne fragments keep rising when cut off and old fractures cannot appear on relight',async()=>{
  const rig=await createFireFixture({preset:'campfire',seed:6138,wind:[3.7,-.61]})
  try{
    let next=1,cue
    do {cue=splitAt(6138,next++,'campfire')} while(!cue.strength&&next<18)
    const t=cue.time+.086
    const sparks=rig.fire.object.getObjectByName('FireyJS • sparks').geometry
    const point=()=>sparks.attributes.fyOrigin.getY(0)
    rig.update(t)
    const height=point(),slope=rig.fire.state.draftX
    assert.ok(sparks.instanceCount>0)
    rig.extinguish()
    rig.update(t+.154)
    assert.ok(sparks.instanceCount>0&&point()>height)
    assert.equal(rig.fire.state.fracture,null)
    rig.update(t+3)
    assert.equal(sparks.instanceCount,0)
    rig.ignite()
    rig.update(t+3.001)
    assert.ok(rig.fire.state.fracture==null||rig.fire.state.fracture.time>=t+3)
    rig.reset()
    rig.update(t)
    assert.equal(rig.fire.state.draftX,slope)
    assert.equal(point(),height)
    rig.set({wind:[0,0]})
    rig.update(t+.54)
    assert.equal(Math.hypot(rig.fire.state.draftX,rig.fire.state.draftZ),0)
  }finally{rig.dispose()}
})

test('consuming fuel drops two supports separately, preserving each log pose across seeks',async()=>{
  for(const preset of ['campfire','brazier','embers','stove','barrel']){
    const rig=await createFireFixture({preset,seed:6138,burnRate:1})
    try{
      const logs=[]
      rig.object.traverse(item=>{if(item.name==='split oak')logs.push(item.parent)})
      const pose=()=>logs.flatMap(log=>[...log.position,...log.scale,...log.quaternion])
      const rest=pose()
      const steps=[]
      for(let t=0;t<=18;t+=.25){
        const {settled}=rig.update(t)
        if(steps.at(-1)!==settled)steps.push(settled)
      }
      assert.deepEqual(steps,[0,1,2],preset)
      const late=pose()
      assert.notDeepEqual(late,rest)
      rig.update(0)
      assert.deepEqual(rest,pose())
      rig.update(18)
      const after=pose()
      assert.ok(after.every((x,i)=>Math.abs(x-late[i])<.00015),preset)
    }finally{rig.dispose()}
  }
})

test('a wind reversal bends new smoke before the cloud above it and clears on seek',()=>{
  const trail=windHistory()
  trail.begin(0,1,-1)
  trail.begin(1,-1,1)
  assert.deepEqual(trail.over(1),{x:1,z:-1})
  trail.begin(1.25,-1,1)
  assert.deepEqual(trail.over(.25),{x:-1,z:1})
  assert.deepEqual(trail.over(1),{x:.5,z:-.5})
  for(let i=0;i<582;i++)trail.begin(i+2,i,-i)
  const {x,z}=trail.over(4)
  assert.equal(x,(577+578+579+580)/4)
  assert.equal(z,-x)
  trail.begin(0,0,0)
  assert.deepEqual(trail.over(3),{x:0,z:0})
})

test('fresh gas changes course before the crest, including on a moving wick',async()=>{
  for(const preset of ['campfire','candle','torch','city']){
    const rig=await createFire({preset,quality:'preview',particles:false})
    try{
      rig.set({wind:[3,-1]})
      const before=rig.update(2.85).aloftX
      assert.ok(before>0)
      rig.set({wind:[-3,1]})
      let state=rig.update(2.85)
      assert.equal(state.aloftX,before)
      state=rig.update(2.91)
      assert.ok(state.aloftX>0&&state.draftX<0)
      assert.ok(state.aloftZ<0&&state.draftZ>0)
      assert.ok(rig.update(4).aloftX<0)
      rig.set({wind:[3,-1]})
      assert.equal(rig.update(2.85).aloftX,before)
      rig.reset()
      rig.set({wind:[-3,1]})
      assert.ok(rig.update(.001).aloftX<0)
    }finally{rig.dispose()}
  }
})

test('fuel centre is time-addressable and follows the same clock as its light',()=>{
  const gas=createFuelField({seed:3221,preset:'barrel'})
  const instant=gas.update(1.3451),origin={...gas.center}
  gas.update(1.3452)
  assert.ok(Math.abs(gas.center.x-origin.x)<.001)
  gas.update(1.719)
  assert.notDeepEqual(origin,gas.center)
  assert.equal(gas.update(1.3451),instant)
  assert.deepEqual(origin,gas.center)
  gas.dispose()
})

test('stove smoke converges inside the flue even when doused in crosswind',async()=>{
  const rig=await createFireFixture({preset:'stove',seed:6138,wind:[7,-3]})
  try{
    const g=rig.fire.object.getObjectByName('FireyJS • smoke').geometry
    const {fyOrigin:p,fyTail:d}=g.attributes
    let count=0
    for(let i=0;i<48;i++){
      if(i===15)rig.extinguish()
      rig.update(2+i/24)
      for(let j=0;j<g.instanceCount;j++){
        assert.ok(p.getY(j)+d.getW(j)<.425,'a puff crossed the lid')
        assert.ok(Math.abs(p.getX(j))+d.getW(j)<.197,'a puff escaped a side wall')
        count++
      }
    }
    assert.ok(count>0)
  }finally{rig.dispose()}
})

test('the first incandescent fragments leave the electrode tips and die with the flash',async()=>{
  const rig=await createFireFixture({preset:'spark',seed:6138})
  try{
    const g=rig.fire.object.getObjectByName('FireyJS • sparks').geometry
    const {fyOrigin:p,fyTail:q}=g.attributes
    rig.update(.021)
    assert.ok(g.instanceCount>1&&g.instanceCount<30)
    const sides=new Set()
    for(let i=0;i<g.instanceCount;i++){
      sides.add(Math.sign(p.getX(i)))
      assert.ok(Math.abs(Math.abs(q.getX(i))-.00681)<.0032)
      assert.ok(Math.abs(Math.abs(p.getX(i))-.00681)<.0041)
    }
    assert.equal(sides.size,2)
    rig.update(.19)
    assert.equal(g.instanceCount,0)
    rig.extinguish()
    rig.update(.27)
    assert.equal(g.instanceCount,0)
  }finally{rig.dispose()}
})
