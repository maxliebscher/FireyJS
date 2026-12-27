import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { createOutdoorFire, outdoorPresets } from 'fireyjs/outdoor'
import { createFire } from 'fireyjs'

function sample(effect,time){
  const state=effect.update(time)
  assert.equal(state,effect.state)
  effect.object.updateMatrixWorld()
  const {light}=effect
  const values=[...light.color.toArray(),light.intensity,...light.matrixWorld.elements]
  effect.object.traverseVisible(part=>{
    if(!part.isMesh)return
    values.push(...part.matrixWorld.elements)
    if(part.isInstancedMesh)values.push(...part.instanceMatrix.array,...part.instanceColor.array)
    const {attributes,instanceCount}=part.geometry
    for(const name of ['fyPort','fyExtent','fyOrigin','fyTail','fyColor']){
      const attr=attributes[name]
      if(attr)values.push(...attr.array.subarray(0,instanceCount*4))
    }
    const heat=part.material.emissive
    if(heat)values.push(...heat.toArray(),part.material.emissiveIntensity)
  })
  assert.ok(values.every(Number.isFinite))
  return {values,...state}
}

test('outdoor effects seek across ignition, flight and burnout with stable buffers',async()=>{
  assert.equal(outdoorPresets.length,7)
  for(const preset of outdoorPresets)for(const far of [false,true]){
    const effect=await createOutdoorFire({preset,seed:27,wind:[2,-1],quality:'preview',far,heatHaze:true})
    const scene=new Group()
    scene.add(effect.object)
    try{
      const buffers=[]
      let lenses=0
      effect.object.traverse(o=>{
        if(o.material?.transmission)lenses++
        if(o.geometry)for(const a of Object.values(o.geometry.attributes))buffers.push([a,a.array])
      })
      assert.equal(lenses,far?0:1)
      const t=preset==='arrow'?1.26:2.13
      const first=sample(effect,t)
      effect.update(49)
      effect.update(.07)
      effect.update(.91)
      assert.deepEqual(sample(effect,t),first,preset)
      for(const [a,array] of buffers)assert.equal(a.array,array)
      assert.throws(()=>effect.update(-1),RangeError)
    }finally{
      effect.dispose()
      effect.dispose()
      assert.equal(scene.children.length,0)
    }
  }
})

test('carried flame leans against motion and follows a changing crosswind on a seek',async()=>{
  const wind=[0,0]
  const effect=await createOutdoorFire({preset:'torch',wind,carry:(t,p)=>p.set(2*t,1,0)})
  try{
    effect.update(.5)
    assert.ok(effect.fire.state.draftX<0)
    wind[0]=6
    effect.update(.9)
    assert.ok(effect.fire.state.draftX>0)
    assert.ok(effect.light.getWorldPosition(new Vector3()).x>1.8)
    const again=sample(effect,.5)
    effect.update(.12)
    assert.deepEqual(sample(effect,.5),again)
  }finally{effect.dispose()}
})

test('arrow head stops at ground contact, sheds its wake and keeps burning',async()=>{
  const effect=await createOutdoorFire({preset:'arrow'})
  try{
    const sparks=effect.object.getObjectByName('FireyJS • sparks')
    const p=new Vector3()
    effect.update(.52)
    assert.ok(effect.fire.object.getWorldPosition(p).y>2)
    assert.ok(sparks.geometry.instanceCount>0)
    effect.update(1.24)
    effect.fire.object.getWorldPosition(p)
    assert.ok(p.y>0&&p.y<.06)
    assert.ok(sparks.geometry.instanceCount>40)
    effect.update(2)
    assert.ok(effect.fire.object.getWorldPosition(new Vector3()).equals(p))
    assert.equal(sparks.geometry.instanceCount,0)
    assert.ok(effect.light.intensity>0)
  }finally{effect.dispose()}
})

test('two supports settle before the bonfire cools to dark charcoal',async()=>{
  const effect=await createOutdoorFire({quality:'preview'})
  try{
    assert.equal(effect.update(0).settled,0)
    assert.equal(effect.light.intensity,0)
    assert.equal(effect.update(18).settled,2)
    assert.equal(effect.state.power,0)
    assert.ok(effect.light.intensity>0)
    effect.update(48)
    assert.equal(effect.light.intensity,0)
    assert.equal(effect.update(2).settled,0)
  }finally{effect.dispose()}
})

test('thatch light follows the front, then goes out at both detail levels',async()=>{
  for(const far of [false,true]){
    const effect=await createOutdoorFire({preset:'thatch',quality:'preview',far})
    try{
      effect.update(.51)
      assert.ok(effect.light.position.x<-.42)
      effect.update(4)
      assert.ok(effect.light.position.x>.1)
      effect.update(10)
      assert.equal(effect.light.intensity,0)
    }finally{effect.dispose()}
  }
})

test('wood preheats before the first lick and emits no smoke from before ignition',async()=>{
  const fire=await createFire({coldStart:true,smoke:1,quality:'preview'})
  try{
    const smoke=fire.object.getObjectByName('FireyJS • smoke').geometry
    assert.equal(fire.update(.04).power,0)
    assert.ok(fire.update(.18).power>0)
    assert.equal(fire.update(.7).power,1)
    assert.ok(smoke.instanceCount>0)
    for(let i=0;i<smoke.instanceCount;i++){
      const age=smoke.attributes.fyShape.getX(i)
      assert.ok(age*2.4/fire.profile.speed<.7)
      assert.ok(smoke.attributes.fyOrigin.getW(i)<smoke.attributes.fyTail.getW(i))
    }
    fire.update(.02)
    assert.equal(smoke.instanceCount,0)
  }finally{fire.dispose()}
})

test('seeded light repeats across instances without single-frame flashes',async()=>{
  for(const preset of outdoorPresets){
    const effect=await createOutdoorFire({preset,far:true})
    let peak=0,change=0,previous=0
    try{
      for(let i=0;i<150;i++){
        effect.update(i/30)
        const value=effect.light.intensity
        if(i)change=Math.max(change,Math.abs(value-previous))
        peak=Math.max(peak,value)
        previous=value
      }
      assert.ok(peak>0&&change<.1*peak,preset)
      const copy=await createOutdoorFire({preset,far:true})
      try{assert.deepEqual(sample(effect,1.31),sample(copy,1.31))}
      finally{copy.dispose()}
    }finally{effect.dispose()}
  }
})

test('thatch loses straw, trails cooled smoke and restores every bundle on rewind',async()=>{
  for(const far of [false,true]){
    const effect=await createOutdoorFire({preset:'thatch',quality:'preview',far})
    try{
      const smoke=effect.object.getObjectByName('FireyJS • smoke')
      const sparks=effect.object.getObjectByName('FireyJS • sparks')
      const bundles=[]
      effect.object.traverse(o=>{if(o.isInstancedMesh)bundles.push(o)})
      const straw=bundles.find(o=>o.material.isMeshStandardMaterial)
      const extent=()=>{
        let length=0
        const m=straw.instanceMatrix.array
        for(let i=8;i<m.length;i+=16)length+=Math.hypot(m[i],m[i+1],m[i+2])
        return length
      }
      const initial=extent()
      assert.equal(smoke.geometry.instanceCount,0)
      const burning=sample(effect,3.54)
      assert.ok(extent()<initial*.95&&extent()>initial*.1)
      assert.ok(smoke.geometry.instanceCount>0)
      assert.ok(sparks.geometry.instanceCount>0)
      effect.update(6.7)
      assert.ok(smoke.geometry.instanceCount>0)
      effect.update(12)
      assert.ok(extent()<initial*.001)
      assert.equal(smoke.geometry.instanceCount,0)
      assert.equal(sparks.geometry.instanceCount,0)
      assert.deepEqual(sample(effect,3.54),burning)
      effect.update(0)
      assert.equal(extent(),initial)
    }finally{effect.dispose()}
  }
})

test('arrow flame points back along the moving shaft and turns upright on impact',async()=>{
  const effect=await createOutdoorFire({preset:'arrow'})
  try{
    const up=new Vector3(0,1,0),motion=new Vector3()
    for(const t of [.22,.61,.94,1.19]){
      effect.update(t)
      motion.set(6,4.786-9.81*t,0).normalize()
      assert.ok(up.clone().applyQuaternion(effect.fire.object.quaternion).dot(motion)<-.78)
    }
    effect.update(1.5)
    assert.equal(effect.fire.object.rotation.z,0)
  }finally{effect.dispose()}
})

test('woodland generates seeded cutout needles, rounded stone and shadow receivers',async()=>{
  const {woodland}=await import('../src/woodland.js')
  const kit=woodland()
  try{
    let needleMap,casters=0,receivers=0
    kit.object.traverse(o=>{
      if(o.material?.alphaTest&&o.material.map.image.width===512)needleMap=o.material.map
      if(o.castShadow&&o.geometry.type==='IcosahedronGeometry')casters++
      if(o.receiveShadow)receivers++
    })
    assert.ok(needleMap.isDataTexture)
    let filled=0
    const {data}=needleMap.image
    for(let i=3;i<data.length;i+=4)if(data[i])filled++
    assert.ok(filled>5000&&filled<data.length/8)
    assert.ok(casters>0&&receivers>casters)
  }finally{kit.dispose()}
})
