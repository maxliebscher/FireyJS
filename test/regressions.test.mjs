import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { OrthographicCamera, PerspectiveCamera, Scene, Vector3 } from 'three'
import * as fx from 'fireyjs'

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol, a+' ≠ '+b)
const shaders=object=>{
  const found=[]
  object.traverse(o=>{if(o.material?.isShaderMaterial)found.push(o)})
  return found
}

test('every WebGL effect writes the depth convention of its host',async()=>{
  const effects=[await fx.createFire({preset:'campfire'}),await fx.createFire({preset:'methalox'}),
    await fx.createLava({quality:'preview'})]
  try{
    for(const effect of effects)for(const mesh of shaders(effect.object)){
      const {vertexShader,fragmentShader}=mesh.material
      assert.match(fragmentShader,/#include <logdepthbuf_pars_fragment>[\s\S]*#include <logdepthbuf_fragment>/,mesh.name)
      assert.match(vertexShader,/#include <logdepthbuf_pars_vertex>[\s\S]*vFragDepth=1\.\+gl_Position\.w/,mesh.name)
    }
  }finally{for(const effect of effects)effect.dispose()}
})

test('a marched plume keeps linear depth under an orthographic camera on node renderers',async()=>{
  const renderer={isWebGPURenderer:true,logarithmicDepthBuffer:true,backend:{isWebGPUBackend:true}}
  const plume=await fx.createStackPlume({renderer,stacks:[{position:[0,0,0]}]})
  try{
    let choice=false
    plume.object.children[0].material.depthNode.traverse(node=>{choice||=node.type==='ConditionalNode'})
    assert.ok(choice)
  }finally{plume.dispose()}
})

test('changing smoke or colour keeps the orthographic march length of a plume',async()=>{
  const plume=await fx.createStackPlume({stacks:[{position:[0,0,0]}]})
  const {fyForm}=plume.object.children[0].material.uniforms
  try{
    const length=fyForm.value.w
    assert.ok(length>0)
    plume.set({density:.5,tint:0x333333,sun:[0,1,0]})
    assert.equal(fyForm.value.w,length)
  }finally{plume.dispose()}
})

test('the light of a custom wall or gas ring follows its ports',async()=>{
  const wall=await fx.createFire({preset:'wall',ports:[{position:[10,1,2]},{position:[12,1,2]}]})
  const ring=await fx.createFire({preset:'gas',ports:[
    {position:[4.5,1,3],width:.014},{position:[5.5,1,3],width:.014}]})
  const normal=await fx.createFire({preset:'gas'})
  try{
    near(wall.light.position.x,11); near(wall.light.position.z,2)
    near(wall.light.position.y,1+.67,.03)
    near(ring.light.position.x,5); near(ring.light.position.z,3)
    near(ring.light.position.y,1.028,.001)
    assert.ok(ring.light.distance>2.9)
    near(normal.light.distance,.29,.002)
    near(normal.light.position.y,.028,.001)
  }finally{wall.dispose();ring.dispose();normal.dispose()}
})

function fluidRenderer(){
  const seen={}
  let target=null
  return {seen,renderer:{
    isWebGLRenderer:true,extensions:{has:()=>true},autoClear:true,domElement:{width:64,height:64},
    getRenderTarget:()=>target,setRenderTarget:t=>{target=t},getContext:()=>({clearBufferfv(){}}),
    compileAsync(mesh){const s=mesh.material?.uniforms?.source;if(s)seen.source=s.value.image.data},
    render(){}
  }}
}

test('sources and solids smaller than a cell still occupy the grid',async()=>{
  const {createFluidFire}=await import('fireyjs/flow')
  const cells=async options=>{
    const {seen,renderer}=fluidRenderer()
    const fire=createFluidFire(renderer,{quality:'preview',...options})
    await fire.compile()
    let fuel=0,solid=0
    for(let i=0;i<seen.source.length;i+=4){fuel+=seen.source[i]>0;solid+=seen.source[i+3]>0}
    fire.dispose()
    return {fuel,solid}
  }
  assert.equal((await cells({sources:[{center:[.5,.1,.5],radius:.02}]})).fuel,1)
  assert.equal((await cells({obstacles:[{center:[.5,.1,.5],radius:.02}]})).solid,1)
  // A thin plate between two layers of cell centres keeps one full layer.
  assert.equal((await cells({obstacles:[{center:[.5,.51,.5],half:[.25,.005,.25]}]})).solid,12*12)
  assert.equal((await cells({sources:[{center:[1.5,.1,.5],radius:.02}]})).fuel,0)
})

test('the fluid view clears its scene target even if the host keeps its own canvas',async()=>{
  const {createFluidFire,createFluidView}=await import('fireyjs/flow')
  const {renderer}=fluidRenderer()
  const scene=new Scene(),camera=new PerspectiveCamera()
  let cleared
  renderer.render=object=>{if(object===scene)cleared=renderer.autoClear}
  renderer.autoClear=false
  const fire=createFluidFire(renderer,{quality:'preview'}),view=createFluidView(renderer,fire)
  view.render(scene,camera)
  assert.equal(cleared,true)
  assert.equal(renderer.autoClear,false)
  view.dispose();fire.dispose()
})

async function weathered(effect,property){
  const writes=[],set=effect.set
  effect.set=changes=>{if(property in changes)writes.push(changes[property]);return set(changes)}
  const signals={time:1}
  const module=fx.createFireModule({effect,disposeEffect:false})
  const at=rain=>{signals.rainIntensity=rain;module.update({signals,time:signals.time++})}
  at(.2); at(.8); at(0)
  // A change made by the host while dry becomes the new base.
  set({[property]:.4})
  at(.1); at(undefined)
  module.dispose()
  return writes
}

test('rain adds to the configured cooling and gives it back afterwards',async()=>{
  const lava=await fx.createLava({quality:'preview',cooling:.6})
  const work=await fx.createMetalwork({preset:'temper',cooling:.5})
  const area=await fx.createFireArea({preset:'city',quality:'preview',rain:.3})
  try{
    assert.deepEqual(await weathered(lava,'cooling'),[.6,.8,.6,.4,.4])
    assert.deepEqual(await weathered(work,'cooling'),[.5,.8,.5,.4,.4])
    assert.deepEqual(await weathered(area,'rain'),[.3,.8,.3,.4,.4])
  }finally{lava.dispose();work.dispose();area.dispose()}
})

test('calm air at the first update replaces the wind of an effect',()=>{
  const calls=[]
  const effect={kind:'area',state:{},update(){},set:c=>calls.push(structuredClone(c))}
  const module=fx.createFireModule({effect})
  module.update({signals:{time:0,windSpeed:0,windDir:{x:1,z:0}},time:0})
  assert.deepEqual(calls,[{wind:[0,0]}])
  assert.deepEqual(fx.readFireWeather({windSpeed:0}),{})
  assert.deepEqual(fx.readFireWeather({}),{})
  module.dispose()
})

test('a depth option also applies to ports that are set later',async()=>{
  const fire=await fx.createFire({width:1,depth:.2,capacity:2,particles:false})
  try{
    const extent=shaders(fire.object)[0].geometry.attributes.fyExtent
    fire.setPorts([{position:[1,0,0]}])
    near(extent.getZ(0),.2)
    fire.setPorts([{depth:.7},{width:3}])
    near(extent.getZ(0),.7); near(extent.getZ(1),.2)
  }finally{fire.dispose()}
})

test('orthographic cameras see molten rock along their view direction',async()=>{
  for(const preset of ['lava','magma']){
    const lava=await fx.createLava({preset,quality:'preview'})
    try{
      const mesh=lava.object.getObjectByName('Cooling basalt')
      const camera=new OrthographicCamera()
      camera.position.set(0,40,0);camera.lookAt(0,0,0);camera.updateMatrixWorld()
      mesh.onBeforeRender(null,null,camera)
      const {x,y,z,w}=mesh.material.uniforms.fyEye.value
      near(x,0,.001);near(y,1,.001);near(z,0,.001);assert.equal(w,0)
      const code=mesh.material.fragmentShader
      assert.match(code,/normalize\(fyEye\.xyz-p\*fyEye\.w\)/)
      assert.match(code,/haze\*[^;]*fyEye\.w/)
      const eye=new PerspectiveCamera()
      eye.position.set(1,2,3);eye.updateMatrixWorld()
      mesh.onBeforeRender(null,null,eye)
      assert.deepEqual(mesh.material.uniforms.fyEye.value.toArray(),[1,2,3,1])
    }finally{lava.dispose()}
  }
})

test('size options reach fixtures whose builders place their own ports',async()=>{
  for(const [preset,count] of [['campfire',1],['balloon',2]]){
    const rig=await fx.createFireFixture({preset,quality:'preview',width:.6,height:.7})
    try{
      const extent=shaders(rig.fire.object)[0].geometry.attributes.fyExtent
      for(let i=0;i<count;i++){near(extent.getX(i),.6);near(extent.getY(i),.7)}
    }finally{rig.dispose()}
  }
})

test('an ash current can start without its suspended dust',async()=>{
  const flow=await fx.createAshFlow({smoke:0,quality:'preview'})
  try{
    flow.update(2)
    assert.equal(flow.object.getObjectByName('FireyJS • smoke').geometry.instanceCount,0)
  }finally{flow.dispose()}
  await assert.rejects(fx.createAshFlow({smoke:3}),/smoke/)
})

test('disposal on a suspended audio context releases every node at once',()=>{
  const connected=new Set()
  const param=()=>({value:0,cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){},
    setTargetAtTime(){},cancelAndHoldAtTime(){}})
  const node=extra=>{
    const n={gain:param(),frequency:param(),pan:param(),playbackRate:param(),
      connect(){connected.add(n)},disconnect(){connected.delete(n)},start(){},stop(){},...extra}
    return n
  }
  for(const switched of [false,true]){
    const context={sampleRate:8000,currentTime:1,state:'running',destination:{},
      createGain:()=>node(),createBiquadFilter:()=>node(),createStereoPanner:()=>node(),
      createBufferSource:()=>node(),
      createBuffer:(_,length)=>({copyToChannel(){},getChannelData:()=>new Float32Array(length)})}
    const sound=fx.createFireSound({context,seed:5})
    // A voice that is still fading when the context stops must go too.
    if(switched){sound.set({profile:'arc'});sound.burst(.5)}
    context.state='suspended'
    sound.dispose()
    assert.equal(connected.size,0)
  }
})

test('sorting plumes by distance builds no strings while running',async()=>{
  const plume=await fx.createStackPlume({stacks:[{position:[0,0,0]},{position:[30,0,0]},{position:[60,0,0]}]})
  const camera=new PerspectiveCamera(),join=Array.prototype.join
  const index=plume.object.children[0].geometry.index
  const first=()=>Math.floor(index.array[0]/210)
  let joins=0
  try{
    camera.position.set(-100,0,0);camera.updateMatrixWorld()
    Array.prototype.join=function(...args){joins++;return join.apply(this,args)}
    plume.update(1,camera)
    Array.prototype.join=join
    assert.equal(first(),2)
    const version=index.version
    plume.update(2,camera)
    assert.equal(index.version,version)
    camera.position.set(200,0,0);camera.updateMatrixWorld()
    plume.update(3,camera)
    assert.equal(first(),0)
    assert.equal(joins,0)
  }finally{Array.prototype.join=join;plume.dispose()}
})

test('the spark fixture makes no random generator while an arc runs',async()=>{
  const source=await readFile(new URL('../src/wicks.js',import.meta.url),'utf8')
  const animate=source.slice(source.lastIndexOf('function animate('))
  assert.doesNotMatch(animate,/\brandom\(/)
})

test('range errors name their numeric bound',()=>{
  for(const key of ['fuel','moisture']){
    assert.throws(()=>fx.createFireFront({[key]:()=>1.2}),new RegExp(key+' values must be in \\[0, 1\\]'))
  }
})
