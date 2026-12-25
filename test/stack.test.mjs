import test from 'node:test'
import assert from 'node:assert/strict'
import { DepthTexture, OrthographicCamera, PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { createStackPlume, stackKinds } from 'fireyjs/stack'
import { course, reach, trail } from '../src/stack-field.js'

const row=[0,30,60,90].map((x,i)=>({position:[x,40,0],width:7.5,depth:6,strength:1-.2*i}))
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<=tol,a+' ≠ '+b)
const uniforms=plume=>Object.fromEntries(Object.entries(plume.object.children[0].material.uniforms).filter(([k])=>k!=='fyField').map(([k,u])=>[k,u.value.toArray()]))

test('several stacks share one draw and any second repeats exactly',async()=>{
  const plume=await createStackPlume({stacks:row,wind:[11,0,1]}),mesh=plume.object.children[0]
  assert.equal(plume.object.children.length,1)
  plume.update(5000.25)
  const first=uniforms(plume)
  plume.update(3);plume.update(1e6);plume.update(5000.25)
  assert.deepEqual(uniforms(plume),first)
  assert.equal(plume.time,5000.25)
  assert.ok(Object.values(first).flat().every(Number.isFinite))
  const port=mesh.geometry.attributes.fyPort
  assert.equal(new Set(Array.from({length:port.count},(_,i)=>port.getW(i))).size,4)
  plume.dispose();plume.dispose()
})

test('smoke starts at the mouth, bends downwind and rises, widens and slows',()=>{
  for(const [wind,updraft] of [[0,0],[.6,0],[4,.5],[11,0],[25,-3]]){
    const air={wind,updraft,exit:6,lift:1},shape=course(air,3.35),at=s=>trail(s,air,3.35,shape)
    const first=at(0)
    near(first.x,0);near(first.y,0);near(first.dx,0);near(first.dy,6);near(first.radius,3.35)
    let last=first
    for(let s=.5;s<=45;s+=.5){
      const p=at(s)
      assert.ok(p.x>=last.x&&p.radius>last.radius)
      if(updraft>=0)assert.ok(p.y>last.y)
      // The derivative the kernel relies on.
      near(p.dx,(at(s+1e-4).x-at(s-1e-4).x)/2e-4,1e-4)
      near(p.dy,(at(s+1e-4).y-at(s-1e-4).y)/2e-4,1e-4)
      last=p
    }
    if(wind===11)assert.ok(last.x>400&&last.x<500&&last.y>25&&last.y<120&&last.radius>12)
  }
})

test('the hull encloses the whole plume and faces outwards',async()=>{
  for(const wind of [[0,0,0],[.5,0,.2],[4,0,-3],[11,0,0],[-9,1,7]]){
    const plume=await createStackPlume({stacks:[row[0]],wind}),mesh=plume.object.children[0]
    plume.object.updateMatrixWorld(true)
    const speed=Math.hypot(wind[0],wind[2]),ux=speed?wind[0]/speed:1,uz=speed?wind[2]/speed:0
    const air={wind:speed,updraft:wind[1],exit:6,lift:1},size=Math.sqrt(3.75*3),shape=course(air,size),ray=new Raycaster()
    for(const s of [0,.4,1.5,6,18,45]){
      const p=trail(s,air,size,shape),r=reach(p,3.75),centre=new Vector3(p.x*ux,40+p.y,p.x*uz)
      for(const d of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.6,.5,-.62]]){
        // Back faces only: a hit beyond the smoke means the point lies inside.
        ray.set(centre,new Vector3(...d).normalize())
        const hits=ray.intersectObject(mesh)
        assert.ok(hits.length>0,wind+' '+s+' '+d)
        if(Math.abs(d[0]*p.dx*ux+d[1]*p.dy+d[2]*p.dx*uz)<1e-6)assert.ok(hits[0].distance>=r,wind+' '+s+' '+d+' '+hits[0].distance+' '+r)
      }
    }
    plume.dispose()
  }
})

test('controls change the air and the light, and the farthest plume comes first',async()=>{
  const plume=await createStackPlume({stacks:row,kind:'steam',wind:[11,0,0]}),mesh=plume.object.children[0]
  const u=mesh.material.uniforms,reachX=()=>mesh.geometry.boundingSphere.center.x
  const before=reachX()
  plume.set({wind:[-11,0,0],density:.5,tint:0x000000})
  assert.ok(before>100&&reachX()<-50)
  assert.deepEqual(u.fyTint.value.toArray().slice(0,3),[0,0,0])
  assert.ok(u.fySmoke.value.z>0)
  const camera=new PerspectiveCamera()
  camera.position.set(200,40,0);camera.updateMatrixWorld()
  plume.update(4,camera)
  const corners=mesh.geometry.attributes.position.count/4
  assert.ok(mesh.geometry.index.array[0]<corners)
  camera.position.x=-200;camera.updateMatrixWorld()
  plume.update(4,camera)
  assert.ok(mesh.geometry.index.array[0]>=3*corners)
  // Sun and eye follow a turned parent.
  plume.set({sun:[1,0,0]})
  plume.object.rotation.y=Math.PI/2;plume.object.updateMatrixWorld(true)
  mesh.onBeforeRender(null,null,camera)
  near(u.fySun.value.z,1);near(u.fyEye.value.z,-200,1e-4)
  const flat=new OrthographicCamera(-1,1,1,-1,.1,10);flat.updateMatrixWorld()
  mesh.onBeforeRender(null,null,flat)
  near(u.fyEye.value.w,1)
  plume.set({density:0})
  assert.equal(mesh.visible,false)
  plume.dispose()
})

test('a depth texture stays with the host and wrong input is refused',async()=>{
  const depth=new DepthTexture(64,32)
  let gone=0
  depth.addEventListener('dispose',()=>gone++)
  const plume=await createStackPlume({stacks:row,sceneDepth:depth}),{material}=plume.object.children[0]
  assert.equal(material.depthTest,false)
  assert.equal(material.uniforms.fyOccluders.value,depth)
  assert.ok(!material.fragmentShader.includes('gl_FragDepth'))
  plume.dispose()
  assert.equal(gone,0)
  assert.deepEqual([...stackKinds],['coal','oil','steam'])
  for(const [bad,type] of [[{stacks:[]},TypeError],[{stacks:[{position:[0,1]}]},TypeError],[{stacks:[{position:[0,1,0],width:0}]},RangeError],
    [{kind:'fog'},RangeError],[{wind:[1,0]},TypeError],[{wind:[0,-2,0]},RangeError],[{life:0},RangeError],[{sun:[0,0,0]},RangeError],
    [{quality:'ultra'},RangeError],[{sceneDepth:{}},TypeError]])await assert.rejects(createStackPlume({stacks:row,...bad}),type,JSON.stringify(bad))
})
