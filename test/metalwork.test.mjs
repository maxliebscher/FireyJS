import test from 'node:test'
import assert from 'node:assert/strict'
import { createMetalwork, metalworkNames } from '../src/metalwork.js'
import { Vector3 } from 'three'
import { strikes, strikePeriod } from '../src/hot-metal.js'

test('the casting bath stays within the crucible as the free surface crosses the rim',async()=>{
  const rig=await createMetalwork({preset:'cast'})
  const pt=new Vector3()
  const bath=rig.object.getObjectByName('Molten surface')
  assert.ok(bath)
  const p=bath.geometry.attributes.position
  assert.ok(p.count>3*80,'the ripples need interior samples')
  for(let i=0;i<221;i++) {
    rig.update(i/30)
    rig.object.updateMatrixWorld()
    let lo=Infinity,hi=-Infinity
    for(let j=0;j<p.count;j++) {
      pt.fromBufferAttribute(p,j)
      const radius=.146*(.68+.18*(pt.y-.033)/(.222-.033))
      assert.ok(Math.hypot(pt.x,pt.z)<=radius+.0007,'inside the sloping wall')
      assert.ok(pt.y<=.223 && pt.y>=.031,'above floor and below lip')
      pt.applyMatrix4(bath.matrixWorld)
      lo=Math.min(lo,pt.y);hi=Math.max(hi,pt.y)
    }
    if(bath.visible)assert.ok(hi-lo<.013,'nearly level during pour')
  }
  assert.ok(rig.state.progress===1 && rig.state.heat<.5)
  rig.dispose()
})

test('the casting wets the floor from the first impact before reaching the walls',async()=>{
  const rig=await createMetalwork({preset:'cast'})
  try{
    const top=rig.object.getObjectByName('Casting surface')
    const p=top.geometry.attributes.position
    function covered(time){
      rig.update(time)
      if(!top.visible)return 0
      let n=0
      for(let i=0;i<p.count;i++){
        if(p.getY(i)+top.position.y>.733)n++
      }
      return n/p.count
    }
    assert.equal(covered(1.13),0)
    const drop=covered(1.16)
    assert.ok(drop>0&&drop<.04)
    for(let i=0;i<p.count;i++)if(p.getY(i)+top.position.y>.733){
      assert.ok(Math.hypot(p.getX(i)+top.position.x-rig.state.contactX,p.getZ(i))<.035)
    }
    let previous=drop
    for(let f=1;f<=34;f++){
      const fraction=covered(1.16+f/60)
      assert.ok(fraction>=previous&&fraction-previous<.12)
      previous=fraction
    }
    assert.equal(previous,1)
    assert.equal(covered(1.16),drop)
  }finally{rig.dispose()}
})

test('all shop effects seek, cool and release their owned parts',async()=>{
  for(const preset of metalworkNames) {
    const rig=await createMetalwork({preset,seed:77})
    const t=rig.update(3.1).heat
    assert.ok(t>=0 && t<=1)
    rig.extinguish()
    rig.update(7)
    assert.equal(rig.state.power,0)
    rig.reset()
    assert.equal(rig.update(3.1).heat,t)
    rig.dispose(); rig.dispose()
  }
})

test('the casting and welding cycles dim their light without changing the lighting pipeline',async()=>{
  for(const preset of ['cast','weld']){
    const rig=await createMetalwork({preset})
    try{
      function active(t){
        rig.update(t)
        const emitters=[]
        rig.object.traverseVisible(o=>{if(o.isPointLight)emitters.push(o)})
        return emitters
      }
      const initial=active(2)
      assert.ok(rig.fire.light.intensity>0)
      assert.deepEqual(active(5.3),initial)
      if(preset==='cast')assert.equal(rig.fire.object.visible,false)
      else {
        assert.equal(rig.state.arc,0)
        assert.equal(rig.fire.state.lit,false)
        const plume=rig.fire.object.getObjectByName('FireyJS • smoke')
        assert.ok(plume.geometry.instanceCount>0,'residual smoke must outlive the arc')
      }
      assert.equal(rig.fire.light.intensity,0)
      assert.deepEqual(active(preset==='cast'?2:6.2),initial)
      assert.ok(rig.fire.light.intensity>0)
    }finally{rig.dispose()}
  }
})

test('a late hammer strike still provides a contact time after the billet stops changing shape',async()=>{
  const rig=await createMetalwork({preset:'forging'})
  try{
    const hit=strikePeriod*17+strikes[6][0]
    rig.update(hit-.01)
    assert.equal(rig.state.progress,1)
    const previous=rig.fire.state.burstAt
    rig.update(hit+.01)
    assert.equal(rig.state.progress,1)
    assert.ok(Math.abs(rig.fire.state.burstAt-hit)<1e-6)
    assert.ok(previous<rig.fire.state.burstAt)
    assert.equal(rig.fire.state.burstStrength,strikes[6][1])
    assert.equal(rig.state.strength,strikes[6][1])
    rig.reset()
    assert.equal(rig.fire.state.burstAt,null)
  }finally{rig.dispose()}
})

test('one contact per hammer blow, with positive clearance through the whole rebound',async()=>{
  const rig=await createMetalwork({preset:'forging'})
  const hammer=rig.object.getObjectByName('FireyJS • hammer')
  try{
    for(const [stamp,weight] of strikes){
      const hit=strikePeriod+stamp
      rig.update(hit)
      assert.ok(Math.abs(rig.fire.state.burstAt-hit)<1e-8)
      assert.equal(rig.state.strength,weight)
      const floor=hammer.position.y
      for(const dt of [.048,.095,.135,.178,.227]){
        rig.update(hit+dt)
        assert.ok(hammer.position.y>floor+.016)
        assert.ok(Math.abs(rig.fire.state.burstAt-hit)<1e-8)
      }
    }
  }finally{rig.dispose()}
})
