import test from 'node:test'
import assert from 'node:assert/strict'
import { BackSide, DepthTexture, Group, OrthographicCamera, PerspectiveCamera, SRGBColorSpace, Vector3 } from 'three'
import * as fx from 'fireyjs'
import { acquireFlow } from '../src/field.js'

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol, a+' ≠ '+b)

test('public entry points are side-effect-free ES modules sharing the same exports', async()=>{
  for(const name of ['fire','fixtures','propulsion','spread','area','chimney','stack','thermal','metalwork','volcanic','sound','host']){
    for(const [key,value] of Object.entries(await import('fireyjs/'+name))){
      assert.equal(fx[key],value,key)
    }
  }
  assert.equal(Object.keys(fx.firePresets).length,25)
  assert.equal(Object.keys(fx.palettes).length,14)
  assert.ok(Object.isFrozen(fx.palettes.flame.core))
})

test('a host depth texture selects a clipped ray and remains owned by the host',async()=>{
  const depth=new DepthTexture(854,480),eye=new PerspectiveCamera(38,854/480,.03,247)
  eye.position.set(1,2,-3);eye.updateMatrixWorld()
  let disposed=0
  depth.addEventListener('dispose',()=>disposed++)
  const fire=await fx.createFire({preset:'campfire',sceneDepth:depth,particles:false,coldStart:true})
  const volume=fire.object.getObjectByName('FireyJS • wood')
  try{
    assert.equal(volume.visible,false)
    const {uniforms,side,depthTest,depthWrite}=volume.material
    assert.equal(uniforms.fyOccluders.value,depth)
    assert.equal(side,BackSide)
    assert.equal(depthTest,false)
    assert.equal(depthWrite,false)
    assert.equal(volume.geometry.index.count,36)
    fire.update(.76)
    assert.ok(volume.visible)
    volume.onBeforeRender(null,null,eye)
    near(uniforms.fyClip.value.x,.03)
    near(uniforms.fyClip.value.y,247)
    assert.deepEqual(uniforms.fyEye.value.toArray(),[1,2,-3,0])
    volume.scale.set(2,1,4);volume.updateMatrixWorld()
    const ortho=new OrthographicCamera(-1,1,1,-1,.1,10)
    ortho.updateMatrixWorld()
    volume.onBeforeRender(null,null,ortho)
    near(uniforms.fyEye.value.z,.25)
    near(uniforms.fyEye.value.w,1)
  }finally{fire.dispose()}
  await assert.rejects(fx.createFire({sceneDepth:{}}),/DepthTexture/)
  assert.equal(disposed,0)
  depth.dispose()
  assert.equal(disposed,1)
})

test('only a direct sRGB WebGL canvas compensates for per-slice clipping',async()=>{
  const eye=new PerspectiveCamera()
  const canvas={isWebGLRenderer:true,outputColorSpace:SRGBColorSpace,getRenderTarget:()=>null}
  const fire=await fx.createFire({preset:'campfire',particles:false})
  const volume=fire.object.getObjectByName('FireyJS • wood')
  const layers=volume.material.uniforms.fyLayers
  try{
    volume.onBeforeRender(canvas,null,eye)
    assert.ok(layers.value>1)
    volume.onBeforeRender({...canvas,getRenderTarget:()=>({})},null,eye)
    assert.equal(layers.value,0)
    fire.set({debug:'heat'})
    fire.update(.1)
    volume.onBeforeRender(canvas,null,eye)
    assert.equal(layers.value,0)
  }finally{fire.dispose()}
})

test('all emitter banks use the host clock, keep their geometry and release shared turbulence exactly once',async()=>{
  const ref=acquireFlow(),root=new Group()
  let released=0
  ref.map.addEventListener('dispose',()=>released++)
  for(const preset of Object.keys(fx.firePresets)){
    const flame=await fx.createFire({preset,quality:'preview',seed:912})
    root.add(flame.object)
    const meshes=flame.object.children.filter(o=>o.isMesh)
    const geometry=meshes.map(o=>o.geometry)
    assert.ok(geometry.length>0,preset)
    let freed=0
    for(const g of geometry)g.addEventListener('dispose',()=>freed++)
    assert.equal(flame.portCount,preset==='gas'?28:preset==='wall'?9:1)
    assert.ok(flame.needsFrame,preset)
    flame.set({wind:[-1,2],palette:'copper',intensity:.7})
    const s=flame.update(.12)
    assert.equal(s.palette,fx.palettes.copper)
    assert.ok(s.power>0)
    assert.equal(flame.light.color.getHex(),preset==='spark'?0xffc267:fx.palettes.copper.light)
    flame.extinguish()
    const tail=flame.update(.21).power
    if(preset==='spark')assert.equal(tail,0)
    else assert.ok(tail>0,preset)
    assert.equal(flame.update(3).power,0)
    assert.equal(flame.light.intensity,0)
    assert.equal(flame.needsFrame,false)
    flame.ignite()
    assert.ok(flame.update(3.2).power>0)
    assert.equal(flame.reset().time,0)
    assert.deepEqual(meshes.map(o=>o.geometry),geometry)
    flame.dispose();flame.dispose()
    assert.equal(freed,geometry.length)
    assert.equal(root.children.length,0)
    assert.equal(flame.needsFrame,false)
    assert.equal(released,0)
  }
  const fire=await fx.createFire({preset:'campfire'})
  ref.release();ref.release()
  assert.equal(released,0)
  fire.dispose()
  assert.equal(released,1)
})

test('rapid cuts keep the energy continuous while residual heat fades',async()=>{
  const flame=await fx.createFire({preset:'candle'})
  flame.extinguish()
  const low=flame.update(.18).power
  assert.ok(low<1&&low>0)
  flame.ignite()
  near(flame.update(.18).power,low)
  const rising=flame.update(.23).power
  assert.ok(rising>low)
  flame.extinguish()
  near(flame.update(.23).power,rising)
  assert.ok(flame.update(.4).power<rising)
  flame.dispose()
})

test('a failed emitter edit leaves all ports and controls unchanged',async()=>{
  const bank=await fx.createFire({capacity:2,ports:[{position:[.8,.4,0]}]})
  try{
    const original=bank.light.position.clone()
    assert.throws(()=>bank.setPorts([{position:[1,2,3]},{height:-1}]),/height/)
    assert.equal(bank.portCount,1)
    assert.ok(original.equals(bank.light.position))
    assert.throws(()=>bank.setPorts([{},{},{}]),/capacity/)
    assert.throws(()=>bank.set({palette:'gas',wind:[1,1],intensity:2,smoke:3}),/smoke/)
    assert.throws(()=>bank.set({wind:[0,Infinity]}),/wind/)
    assert.throws(()=>bank.set({debug:'toString'}),/debug/)
    assert.throws(()=>bank.update(NaN),/time/)
    assert.equal(bank.state.windX,0)
    assert.equal(bank.state.palette,fx.palettes.flame)
    assert.equal(bank.update(.4).power,1)
    bank.setPorts([])
    bank.update(.6)
    assert.equal(bank.needsFrame,false)
    assert.equal(bank.light.intensity,0)
    bank.setPorts([{height:1.9},{height:1.1}])
    bank.update(1)
    assert.equal(bank.portCount,2)
    assert.equal(bank.needsFrame,true)
    assert.ok(bank.light.intensity>0)
  }finally{bank.dispose()}
  await assert.rejects(fx.createFire({preset:'constructor'}),/preset/)
  await assert.rejects(fx.createFire({quality:'ultra'}),/quality/)
  await assert.rejects(fx.createFire({capacity:4097}),/capacity/)
})

test('a spark burst can be held, triggered once, silenced and replayed deterministically',async()=>{
  const spark=await fx.createFire({preset:'spark',initialBurst:false,light:false})
  const pool=spark.object.getObjectByName('FireyJS • sparks').geometry
  assert.equal(spark.needsFrame,false)
  assert.equal(pool.instanceCount,0)
  spark.burst(2)
  spark.update(2.12)
  const n=pool.instanceCount
  assert.ok(n>0)
  spark.set({sparks:0})
  spark.update(2.12)
  assert.equal(pool.instanceCount,0)
  spark.set({sparks:1})
  spark.update(3.4)
  assert.equal(spark.needsFrame,false)
  spark.reset(); spark.burst(2); spark.update(2.12)
  assert.equal(pool.instanceCount,n)
  spark.dispose()
})

test('complete fixtures keep their emitters attached and can safely replay after exhausting their fuel',async()=>{
  const hold=acquireFlow()
  for(const preset of fx.fixtureNames) {
    const rig=await fx.createFireFixture({preset,quality:'preview',seed:2217})
    assert.equal(rig.fire.object.parent,rig.mount,preset)
    assert.equal(rig.update(5).fuel,1)
    if(rig.state.thermal){
      rig.set({burnRate:5})
      let i=0
      while(rig.needsFrame&&i<500)rig.update(5+(++i)/30)
      assert.ok(i<500,preset)
      assert.equal(rig.state.lit,false,preset)
      assert.ok(rig.state.fuel<=.018)
      assert.ok(rig.state.glow<.004)
      rig.ignite()
      assert.ok(rig.needsFrame,preset)
      assert.ok(rig.update(rig.state.time+.24).fuel>.6)
      assert.ok(rig.state.power>0)
      rig.reset()
      assert.equal(rig.state.fuel,1)
    }
    rig.dispose(); rig.dispose()
    assert.equal(rig.needsFrame,false)
  }
  hold.release()
})

test('long seeks past fuel exhaustion preserve cooling and sleep at rest',async()=>{
  for(const preset of ['candle','match','campfire']){
    const rig=await fx.createFireFixture({preset,burnRate:1,quality:'preview',seed:247})
    try{
      const first=rig.update(11)
      if(preset!=='campfire')assert.ok(first.power>.19,preset+' wick went transparent too early')
      const last=rig.update(60)
      assert.equal(last.lit,false)
      assert.ok(last.thermal.heat<.001)
      assert.equal(rig.needsFrame,false)
      const remaining=last.fuel
      rig.reset()
      for(let i=1;i<=180;i++)rig.update(i/3)
      near(rig.state.fuel,remaining,.00001)
      assert.ok(rig.state.glow<.0001)
      assert.equal(rig.needsFrame,false)
    }finally{rig.dispose()}
  }
})

test('forge timing survives seeks and the hammer face meets the deformed work',async()=>{
  const rig=await fx.createMetalwork({preset:'forging'})
  const hammer=rig.object.getObjectByName('FireyJS • hammer')
  try{
    for(const t of [.557,1.742,2.539,3.926,9.68+.557]){
      const hit=rig.update(t)
      near(rig.fire.state.burstAt,t)
      near(hit.strength,rig.fire.state.burstStrength)
      near(hammer.rotation.z,0)
      near(hammer.position.x,hit.contactX)
      near(hammer.position.y,rig.fire.object.parent.position.y)
      const mid=hammer.position.y
      rig.update(t+.049)
      assert.ok(hammer.position.y>mid)
    }
    rig.update(.557)
    near(rig.fire.state.burstAt,.557)
    assert.throws(()=>rig.fire.burst(.68,2),/strength/)
    near(rig.fire.update(.558).burstAt,.557)
  }finally{rig.dispose()}
})

test('fuel in transit clears the dragon mouth ahead of the tail, a pilot stays on',async()=>{
  for(const preset of ['dragon','balloon']){
    const flame=await fx.createFire({preset,repeat:true})
    const cut=preset==='dragon'?4.58:3.42
    const pressure=flame.update(cut).power
    assert.ok(pressure>flame.state.valve)
    near(flame.update(cut+.93).power,preset==='dragon'?0:.086)
    flame.reset()
    near(flame.update(cut).power,pressure)
    flame.dispose()
    const manual=await fx.createFire({preset})
    near(manual.update(cut+.93).power,1)
    manual.dispose()
  }
})

test('a gimballed nozzle pivots about its mount with optional hardware and independent throttle',async()=>{
  const ref=acquireFlow()
  for(const preset of fx.thrusterNames){
    const jet=await fx.createThruster({preset,hardware:false,pressure:.51})
    assert.equal(jet.nozzle.children.length,1)
    jet.set({gimbal:[.18,-.21],pressure:0,throttle:.67})
    jet.object.updateMatrixWorld()
    const axis=new Vector3(0,1,0).transformDirection(jet.nozzle.matrixWorld)
    assert.ok(axis.x>.1&&axis.z>.1)
    near(jet.update(2).power,.67)
    assert.throws(()=>jet.set({pressure:2,gimbal:[0,0],throttle:.52}),/pressure/)
    near(jet.update(2.1).power,.67); near(jet.state.angleX,.18)
    jet.set({gimbal:[2,0],throttle:0})
    near(jet.update(3).angleX,.39)
    assert.equal(jet.needsFrame,false)
    assert.equal(jet.fire.light.intensity,0)
    jet.dispose()
  }
  await assert.rejects(fx.createThruster({intensity:1.5}),/throttle/)
  ref.release()
})

test('world ground cuts a plume in the local frame of an offset, scaled gimbal',async()=>{
  await assert.rejects(fx.createFire({preset:'methalox',groundY:NaN}),/groundY/)
  await assert.rejects(fx.createFire({preset:'methalox',groundY:0,capacity:3}),/groundY/)
  const jet=await fx.createThruster({preset:'methalox',hardware:false,groundY:4.7,
    gimbal:[-.04,-.231],ports:[{position:[.26,.41,.69],tilt:[-.08,.09],width:1,height:6,depth:2}]})
  try{
    const camera=new PerspectiveCamera()
    jet.object.position.set(1,6.12,2)
    jet.object.rotation.z=-Math.PI*.5
    jet.object.scale.set(1.21,.87,1.43)
    jet.object.updateMatrixWorld(true)
    const mesh=jet.fire.object.children.find(o=>o.isMesh)
    mesh.onBeforeRender(null,null,camera)
    const {x,y,z,w}=mesh.material.uniforms.fyY.value
    const u=.073,v=.491,s=.212
    const p=new Vector3(.26+u-.08*v*6,.41+v*6,.69+s*2+.09*v*6).applyMatrix4(mesh.matrixWorld)
    near(x*u+y*v+z*s+w,p.y-4.7)
  }finally{jet.dispose()}
})

test('fire districts obey host-stepped fronts, use bounded ports and quench transported embers',async()=>{
  const front=fx.createFireFront({columns:8,rows:8,cellSize:1,emberCapacity:24,emberRate:3})
  const area=await fx.createFireArea({front,autoStep:false,maxPorts:9,quality:'preview'})
  assert.equal(area.needsFrame,false)
  area.ignite(0,0,4)
  assert.equal(area.needsFrame,true)
  front.step(.3)
  area.update(1)
  assert.ok(area.state.active>0&&area.state.active<=9)
  near(front.stats.time,.3)
  const heat=front.heat.slice()
  area.update(2)
  assert.deepEqual(front.heat,heat)
  assert.equal(area.fire.portCount,area.state.active)
  area.extinguish()
  assert.equal(front.embers.count,0)
  assert.equal(front.stats.burning,0)
  assert.equal(area.update(2).active,0)
  assert.equal(area.ignite(180,0,1),0)
  assert.equal(area.state.lit,false,'a click beyond the fuel bed must leave it cold')
  area.dispose()
  assert.equal(area.needsFrame,false)
  const regular=await fx.createFireArea({front,preset:'city',rate:2})
  regular.reset();regular.ignite();regular.update(.75)
  near(front.stats.time,1.5)
  regular.reset()
  assert.ok(front.heat.every(n=>n===0))
  assert.equal(regular.state.progress,0)
  regular.dispose()
})

test('basalt plates advect on the rendered channel and samples follow either triangle of a bend',async()=>{
  for(const scale of [.17,3.8]){
    const lava=await fx.createLava({quality:'preview',scale})
    try{
      const g=lava.object.getObjectByName('Cooling basalt').geometry
      const {position:p,lavaBand:band,lavaSkin:skin}=g.attributes
      const vertices=[]
      for(let i=0;i<g.index.count;i+=3){
        const a=g.index.getX(i)
        if(band.getX(a)>.31&&Math.abs(p.getZ(a))<5*scale&&i%21===0){
          vertices.push([a,g.index.getX(i+1),g.index.getX(i+2)])
        }
      }
      assert.ok(vertices.length>45)
      const sample={}
      const initial=skin.array.slice()
      lava.update(3.21)
      const flowed=skin.array.slice()
      let moving=0
      for(const [a,b,c] of vertices){
        const at=(attr,read)=>.21*attr[read](a)+.43*attr[read](b)+.36*attr[read](c)
        const x=at(p,'getX'),y=at(p,'getY'),z=at(p,'getZ')
        lava.sample(x,z,sample)
        near(sample.y,y)
        near(sample.cap,at(skin,'getX'))
        if(Math.abs(sample.cap-initial[a])>.113)moving++
      }
      assert.ok(moving>vertices.length*.47)
      // Moving far enough to reuse a cache slot must not change a seek.
      lava.update(196.3)
      lava.update(3.21)
      assert.deepEqual(skin.array,flowed)
      lava.extinguish()
      lava.update(44)
      const settled=p.version
      lava.update(46)
      assert.equal(p.version,settled)
    }finally{lava.dispose()}
  }
})

test('the chamber lip and rising vents share the rendered surface, even after a seek',async()=>{
  for(const [seed,scale] of [[612,.182],[33112,3.8]]){
    const pool=await fx.createLava({preset:'magma',quality:'preview',seed,scale})
    try{
      const g=pool.object.getObjectByName('Cooling basalt').geometry
      const {position:p,lavaBand:band}=g.attributes
      const before=p.array.slice()
      pool.update(2.16)
      const peak=p.array.slice()
      let moved=0,solid=0
      const sample={}
      for(let i=0;i<g.index.count;i+=21){
        const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
        const lerp=read=>.41*p[read](a)+.15*p[read](b)+.44*p[read](c)
        const x=lerp('getX'),z=lerp('getZ')
        pool.sample(x,z,sample)
        near(sample.y,lerp('getY'))
        near(sample.stream,.41*band.getX(a)+.15*band.getX(b)+.44*band.getX(c))
        assert.ok(Number.isFinite(band.getZ(a))&&Number.isFinite(band.getW(a)))
        if(band.getX(a)<0){
          assert.equal(p.getY(a),before[a*3+1])
          solid++
        }else if(Math.abs(p.getY(a)-before[a*3+1])>.014*scale)moved++
      }
      assert.ok(moved>90&&solid>260)
      pool.update(48)
      pool.update(2.16)
      assert.deepEqual(p.array,peak)
      pool.extinguish()
      pool.update(37)
      const atRest=band.version
      pool.update(40)
      assert.equal(band.version,atRest)
    }finally{pool.dispose()}
  }
})

test('spatter separates from the rising film and returns to a moving pool',async()=>{
  const pool=await fx.createLava({preset:'magma',quality:'preview',scale:.78})
  try{
    const spray=pool.object.getObjectByName('Magma spatter')
    const sample={}
    let highest=0,nearLip=0
    for(let i=0;i<96;i++){
      pool.update(i/30)
      for(let j=0;j<spray.count;j++){
        const a=spray.instanceMatrix.array,k=j*16
        const height=a[k+13]-pool.sample(a[k+12],a[k+14],sample).y
        assert.ok(height>=-.00001)
        highest=Math.max(highest,height)
        if(height<.038)nearLip++
      }
    }
    assert.ok(highest>.15&&highest<.47&&nearLip>3)
    pool.set({sparks:0})
    pool.update(3.21)
    assert.equal(spray.visible,false)
    pool.set({sparks:1})
    pool.update(3.3)
    assert.equal(spray.visible,true)
    pool.extinguish()
    pool.update(25)
    assert.equal(spray.visible,false)
  }finally{pool.dispose()}
})

test('lava and magma distinguish passive, partial and full cooling without losing input settings',async()=>{
  for(const preset of ['lava','magma']){
    const lava=await fx.createLava({preset,quality:'preview',intensity:.82})
    try{
      const cycle=rate=>{
        lava.reset()
        lava.update(1)
        lava.extinguish(rate)
        return lava.update(4).heat
      }
      const passive=cycle(0),part=cycle(.38),full=cycle()
      assert.ok(passive>part&&part>full)
      assert.ok(lava.state.lit===false)
      let time=4
      while(lava.needsFrame&&time<35)lava.update(time+=.1)
      assert.ok(time<35)
      assert.equal(Math.round(lava.state.liquid*100),0)
      assert.equal(Math.round(lava.state.crust*100),100)
      assert.equal(Math.round(lava.state.heat*16),0)
      lava.ignite()
      assert.equal(lava.needsFrame,true)
      assert.throws(()=>lava.extinguish(-.1))
      assert.throws(()=>lava.extinguish(1.1))
      assert.throws(()=>lava.extinguish(NaN))
      assert.equal(lava.state.lit,true)
      const active=lava.update(time+42).heat
      near(active,.31*.82/(.31*.82+.027),.0001)
      lava.set({cooling:.48})
      assert.ok(lava.update(time+62).heat<active-.19)
    }finally{lava.dispose()}
    const cold=await fx.createLava({preset,quality:'preview',heat:0,intensity:0})
    assert.equal(cold.needsFrame,false)
    cold.dispose()
  }
})

test('a cold crust stops flowing and can melt again, even at maximum steam gain',async()=>{
  for(const preset of ['lava','magma']){
    const lava=await fx.createLava({preset,quality:'preview',smoke:2,scale:1.34})
    const hot=lava.update(1).flow
    const pulse=lava.state.upwelling
    assert.ok(hot>0)
    assert.ok(preset==='magma'?pulse>0:pulse===0)
    const datum={}
    assert.equal(lava.sample(.3,0,datum),datum)
    assert.ok(Number.isFinite(datum.y))
    lava.extinguish()
    for(let i=1;i<=150;i++)lava.update(1+i/30)
    assert.ok(lava.state.crust>.35)
    assert.ok(lava.fire.state.soot<=2)
    const solid=lava.update(36).flow
    assert.equal(lava.needsFrame,false)
    const sampleY=lava.sample(.34,.22).y
    near(lava.update(41).flow,solid)
    near(lava.sample(.34,.22).y,sampleY)
    lava.ignite()
    assert.ok(lava.update(70).liquid>.97)
    assert.ok(lava.state.flow>solid)
    lava.reset()
    near(lava.update(1).flow,hot)
    near(lava.state.upwelling,pulse)
    lava.dispose();lava.dispose()
  }
})

test('the casting bath drains toward the lip and the last front reaches the mould later',async()=>{
  const rig=await fx.createMetalwork({preset:'cast'})
  try{
    near(rig.update(.739).flow,0)
    const shot=rig.update(2.2)
    assert.ok(shot.flow>.89)
    const late=rig.update(4.821)
    assert.ok(late.flow>.13&&late.flow<.79)
    near(rig.update(5.41).flow,0)
    near(rig.state.progress,1)
    rig.object.traverse(item=>{
      if(item.geometry)assert.ok(item.geometry.attributes.position.array.every(Number.isFinite))
    })
    rig.update(.727)
    near(rig.state.flow,0)
  }finally{rig.dispose()}
})

test('a weld deposits fixed scallops and keeps its last smoke at the joint',async()=>{
  const rig=await fx.createMetalwork({preset:'weld'})
  try{
    rig.update(1.09)
    const v=rig.fire.object.parent
    const x=v.position.x
    assert.ok(x<0&&rig.state.arc>.97)
    rig.update(4.74)
    near(rig.state.arc,0)
    near(rig.fire.state.power,0)
    assert.equal(rig.fire.state.lit,false)
    const end=v.position.x
    assert.ok(end>.195)
    rig.update(5.43)
    near(v.position.x,end)
    rig.update(5.92)
    assert.equal(rig.fire.state.lit,true)
    assert.ok(v.position.x<x&&rig.fire.state.power>.97)
  }finally{rig.dispose()}
})

test('the ash front follows arc length, suspends its advance, dissipates and restarts',async()=>{
  await assert.rejects(fx.createAshFlow({path:[[0,0,0],[0,0,0]]}),/Repeated/)
  const path=[[0,5,-4],[.3,1,0],[1,0,5]]
  const current=await fx.createAshFlow({path,duration:4,quality:'preview'})
  const start=current.update(1).front.clone()
  current.extinguish();current.update(4)
  assert.equal(current.needsFrame,false)
  assert.ok(start.equals(current.state.front))
  current.ignite()
  current.update(10)
  near(current.state.progress,1)
  near(current.state.front.z,5)
  current.update(12)
  assert.equal(current.needsFrame,false)
  current.ignite()
  assert.equal(current.needsFrame,true)
  current.update(12.1)
  assert.ok(current.state.front.z<0)
  current.dispose();current.dispose()
})

test('the ash shadow travels with a bounded volume and releases the host depth texture',async()=>{
  const depth=new DepthTexture(854,480)
  let hostFreed=0,ownFreed=0
  depth.addEventListener('dispose',()=>hostFreed++)
  const flow=await fx.createAshFlow({sceneDepth:depth,quality:'preview',path:[[0,0,-300],[0,0,300]],width:6,duration:12})
  const volume=flow.object.getObjectByName('FireyJS • ash')
  const dust=flow.object.getObjectByName('FireyJS • smoke')
  const {fyField,fyFuel}=volume.material.uniforms
  for(const field of [fyField,fyFuel])field.value.addEventListener('dispose',()=>ownFreed++)
  try{
    assert.equal(volume.material.uniforms.fyOccluders.value,depth)
    assert.equal(dust.material.uniforms.fyOccluders.value,depth)
    assert.ok(dust.renderOrder<volume.renderOrder)
    const grid=fyFuel.value
    assert.ok(grid.isData3DTexture)
    assert.ok(grid.image.data.length<1024*1024)
    const z=flow.update(4).front.z
    const shadow=flow.shadowAt(0,0,z)
    assert.ok(shadow>.25&&shadow<=1)
    near(flow.shadowAt(90,0,z),0)
    const next=flow.update(7).front.z
    assert.ok(next>z+50)
    near(flow.shadowAt(0,0,z),0)
    assert.ok(flow.shadowAt(0,0,next)>.25)
    flow.update(4)
    near(flow.shadowAt(0,0,z),shadow)
    flow.extinguish()
    flow.update(5.2)
    near(flow.shadowAt(0,0,z),shadow*.5)
    flow.update(6.6)
    near(flow.shadowAt(0,0,z),0)
    const version=grid.version
    flow.update(8)
    assert.equal(grid.version,version)
    assert.equal(volume.visible,false)
    assert.equal(dust.visible,false)
    flow.ignite()
    flow.update(8.02)
    assert.ok(volume.visible&&grid.version>version)
  }finally{flow.dispose();flow.dispose()}
  assert.equal(ownFreed,2)
  assert.equal(hostFreed,0)
  depth.dispose()
})

test('a wind gust leaves the existing ash column continuous across the change',async()=>{
  const ash=await fx.createAshFlow({path:[[-20,4,0],[20,0,0]],duration:9,wind:[-6,1],quality:'preview'})
  try{
    ash.update(4)
    const cloud=ash.object.children.find(m=>m.name==='FireyJS • smoke')
    const positions=()=>Array.from(cloud.geometry.attributes.fyOrigin.array)
    const first=positions()
    ash.set({wind:[6,-1]})
    ash.update(4)
    assert.deepEqual(positions(),first)
    ash.update(4.5)
    assert.notDeepEqual(positions(),first)
    assert.ok(positions().every(Number.isFinite))
  }finally{ash.dispose()}
})

test('cooling does not advance metal tools, including after a late re-ignition',async()=>{
  const keep=acquireFlow()
  for(const preset of fx.metalworkNames){
    const tool=await fx.createMetalwork({preset,quality:'preview'})
    const active=tool.update(2).elapsed
    near(active,2)
    tool.extinguish()
    near(tool.update(7.7).elapsed,active)
    tool.ignite()
    assert.equal(tool.needsFrame,true)
    near(tool.update(8).elapsed,2.3)
    tool.set({intensity:0})
    near(tool.update(10).elapsed,2.3)
    tool.set({intensity:1})
    tool.update(20)
    if(['cast','temper'].includes(preset)){
      tool.extinguish();tool.ignite()
      near(tool.update(20.3).elapsed,.3)
    }
    tool.dispose()
  }
  keep.release()
})

test('thermal sampling rejects prototype names and long seeks remain finite',()=>{
  assert.throws(()=>fx.sampleThermalColor('constructor',.84))
  const strip=fx.createThermalStrip({cells:5,heat:.95,conductivity:1.5})
  assert.ok(strip.step(1e9).every(h=>Number.isFinite(h)&&h<.0001))
})

test('cold starts run from the electrode, and restart restores the same sequence',async()=>{
  const rig=await fx.createFireFixture({preset:'gas',coldStart:true})
  const cone=rig.fire.object.children.find(m=>m.isMesh&&m.name==='FireyJS • gas')
  const gains=cone.geometry.attributes.fyExtent
  const flow=()=>Array.from({length:28},(_,i)=>gains.getW(i))
  try{
    assert.equal(rig.state.power,0)
    assert.ok(flow().every(v=>v===0))
    rig.update(.093)
    const start=flow()
    assert.ok(start[10]>.9&&start[7]>.1&&start[13]>.1)
    assert.equal(start[24],0)
    rig.update(.53)
    assert.ok(flow().every(v=>v>.9))
    rig.extinguish()
    rig.update(1)
    assert.equal(rig.state.power,0)
    rig.ignite()
    rig.update(1.093)
    assert.deepEqual(flow(),start)
    rig.reset()
    rig.update(.093)
    assert.deepEqual(flow(),start)
  }finally{rig.dispose()}
})

test('closing a partly lit gas ring or flame wall freezes the front, even on a quick relight',async()=>{
  for(const preset of ['gas','wall']){
    const source=await fx.createFire({preset,coldStart:true,quality:'preview'})
    const mesh=source.object.children.find(m=>m.geometry?.attributes.fyExtent)
    const gain=mesh.geometry.attributes.fyExtent
    const front=()=>Array.from({length:source.portCount},(_,i)=>gain.getW(i))
    try{
      source.update(.098)
      const live=front()
      assert.ok(live.some(v=>v>0)&&live.some(v=>v===0))
      source.extinguish()
      source.update(.134)
      assert.deepEqual(front(),live)
      assert.ok(source.state.power>0)
      source.ignite()
      source.update(.151)
      assert.ok(front().every((v,i)=>live[i]>0||v===0))
      source.update(1.2)
      assert.ok(front().every(v=>v>.9))
      source.reset()
      source.update(.098)
      assert.deepEqual(front(),live)
    }finally{source.dispose()}
  }
})

test('the spring cap opens before the wick catches and closes as the light goes out',async()=>{
  const rig=await fx.createFireFixture({preset:'lighter',coldStart:true})
  try{
    const cap=rig.object.getObjectByName('Spring cap')
    assert.equal(cap.rotation.z,0)
    assert.equal(rig.update(.09).power,0)
    assert.ok(cap.rotation.z>1.8)
    assert.ok(rig.update(.26).power>.97)
    rig.extinguish()
    rig.update(.5)
    assert.ok(Math.abs(cap.rotation.z)<.03)
    assert.equal(rig.fire.light.intensity,0)
    rig.update(.09)
    assert.ok(cap.rotation.z>1.8)
    assert.equal(rig.state.power,0)
  }finally{rig.dispose()}
})

test('smoke covers all four edges with a saturated preview budget',async()=>{
  const front=fx.createFireFront({columns:20,rows:20,cellSize:1})
  const area=await fx.createFireArea({front,maxPorts:16,quality:'preview',wind:[0,0],autoStep:false})
  front.smoke.fill(.45)
  try{
    const cloud=area.object.getObjectByName('FireyJS • smoke').geometry
    const a=cloud.attributes.fyOrigin
    const corners=new Set()
    for(let i=0;i<32;i++){
      area.update(.25*i)
      assert.ok(cloud.instanceCount<=16)
      for(let j=0;j<cloud.instanceCount;j++){
        const x=a.getX(j),z=a.getZ(j)
        if(Math.abs(x)>5&&Math.abs(z)>5)corners.add(Math.sign(x)+','+Math.sign(z))
      }
    }
    assert.equal(corners.size,4)
  }finally{area.dispose()}
})

test('long front seeks preserve the whole simulation clock, moisture and next ignition',async()=>{
  const front=fx.createFireFront({columns:3,rows:4,cellSize:1,fuelRate:()=>.008})
  const area=await fx.createFireArea({front,maxPorts:6,quality:'preview',rate:2})
  try{
    area.ignite(0,0,1.3);area.update(148.34)
    const end=front.fuel.slice(),temp=front.heat.slice()
    near(front.stats.time,296.68)
    assert.equal(front.stats.fixedSteps,Math.floor(296.68*60))
    area.reset();area.ignite(0,0,1.3)
    for(const t of [38,76,114,148.34])area.update(t)
    assert.deepEqual(front.fuel,end)
    assert.deepEqual(front.heat,temp)
    area.reset();area.update(1800)
    near(front.stats.time,3600)
    assert.equal(front.stats.fixedSteps,3600*60)
    area.ignite(0,0,1.3)
    assert.ok(area.update(1800.067).active>0)
  }finally{area.dispose()}
})

test('a cold nozzle has a pressure rise, a repeatable surge and a cooling liner',async()=>{
  for(const preset of fx.thrusterNames){
    const jet=await fx.createThruster({preset,hardware:false,coldStart:true,seed:302})
    near(jet.update(0).power,0)
    const rise=jet.update(.293).power
    assert.ok(rise>0&&rise<1)
    near(jet.update(1.08).power,1)
    const before=jet.fire.state.radiance
    jet.extinguish()
    near(jet.update(1.72).power,0)
    assert.ok(jet.fire.state.linerHeat>0)
    near(jet.update(3.28).power,0)
    near(jet.fire.state.linerHeat,0)
    assert.equal(jet.needsFrame,false)
    jet.reset()
    near(jet.update(.293).power,rise)
    jet.update(1.08)
    near(jet.fire.state.radiance,before)
    jet.dispose()
  }
})
