import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { createChimneySmoke } from 'fireyjs/chimney'

const flues=[{position:[0,8,0]},{position:[20,9,-5],width:.5,strength:.6},{position:[-14,7,12]}]
const puffs=smoke=>{
  const g=smoke.object.children[0].geometry,{fyOrigin:o,fyColor:c}=g.attributes
  return Array.from({length:g.instanceCount},(_,i)=>({x:o.getX(i),y:o.getY(i),z:o.getZ(i),size:o.getW(i),alpha:c.getW(i)}))
}

test('many flues share one draw and repeat exactly at the same second',async()=>{
  const smoke=await createChimneySmoke({flues,seed:4})
  assert.equal(smoke.object.children.length,1)
  smoke.update(37.5)
  const first=puffs(smoke)
  assert.ok(first.length>60)
  for(const p of first)assert.ok(Object.values(p).every(Number.isFinite)&&p.size>0&&p.alpha>0&&p.alpha<1)
  smoke.update(400);smoke.update(2)
  smoke.update(37.5)
  assert.deepEqual(puffs(smoke),first)
  smoke.dispose()
})

test('smoke rises, widens and goes with the wind',async()=>{
  const smoke=await createChimneySmoke({flues:[flues[0]],wind:[2,0,0],puffs:40})
  smoke.update(50)
  const list=puffs(smoke).sort((a,b)=>a.size-b.size),young=list[0],old=list.at(-1)
  assert.ok(old.y>young.y+3&&old.x>young.x+8&&old.size>3*young.size&&old.alpha<young.alpha)
  assert.ok(list.every(p=>p.y>7.5))
  smoke.set({wind:[-2,0,0]});smoke.update(50)
  assert.ok(Math.min(...puffs(smoke).map(p=>p.x))<-8)
  smoke.set({density:0});smoke.update(51)
  assert.equal(smoke.object.children[0].visible,false)
  smoke.dispose()
})

test('the farthest plume is drawn first and wrong input is refused',async()=>{
  const smoke=await createChimneySmoke({flues}),camera=new PerspectiveCamera()
  camera.position.set(60,5,-5);camera.updateMatrixWorld()
  smoke.update(20,camera)
  const list=puffs(smoke)
  assert.ok(list[0].x<0&&list.at(-1).x>15)
  smoke.dispose()
  await assert.rejects(createChimneySmoke({flues:[]}),TypeError)
  await assert.rejects(createChimneySmoke({flues:[{position:[0,1]}]}),TypeError)
  await assert.rejects(createChimneySmoke({flues,puffs:1}),RangeError)
})
