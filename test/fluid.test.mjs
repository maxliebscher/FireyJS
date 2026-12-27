import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh} from 'three'
import {createIgnition,playFluid} from 'fireyjs/flow'

test('ignition conserves fuel before the front, spends only burning fuel and resets in place',()=>{
  const mesh=new Mesh()
  mesh.position.x=.25
  const spread=createIgnition(mesh,[0,.05,.1,.4].map((x,i)=>({
    position:[x,0,0],threshold:.25,temperature:i?0:1,fuel:1
  })),{reach:.1})
  const [a,b,c,d]=spread.points
  assert.equal(a.center[0],.25)
  spread.step(.5)
  assert.deepEqual(spread.points.map(p=>p.fuel),[.5,1,1,1])
  spread.step(.5)
  assert.equal(a.power,0)
  assert.equal(b.fuel,.5)
  assert.equal(c.fuel,1)
  spread.step(2)
  assert.equal(d.heat,0)
  assert.equal(c.fuel,0)
  spread.reset()
  assert.equal(a,spread.points[0])
  assert.equal(a.power,1)
  assert.equal(b.heat,0)
})

test('playback reuses storage, skips atlas padding, clamps or loops and releases texture',()=>{
  const frames=new Uint8Array(2*24**3*2)
  frames[frames.length-1]=91
  const clip={n:24,size:120,samples:48,frames,brightness:[1,2],fps:10}
  for(const loop of [true,false]){
    const f=playFluid(clip,{loop})
    let releases=0
    const pixels=f.texture.image.data
    f.texture.addEventListener('dispose',()=>releases++)
    f.seek(.1)
    assert.equal(pixels[(119*120+95)*4+2],91)
    for(let i=0;i<100;i++)f.seek(i*.1)
    f.seek(.2)
    assert.equal(f.light.intensity,loop?1:2)
    assert.equal(pixels,f.texture.image.data)
    f.dispose()
    assert.equal(releases,1)
  }
})

test('indexed mesh voxelization seals a translated thin wall and leaves adjacent cells open',async()=>{
  const {PlaneGeometry,Vector3}=await import('three')
  const {voxelize}=await import('../src/voxelize.js')
  const wall=new Mesh(new PlaneGeometry(2,2))
  wall.position.set(2,1,.55)
  const cells=new Set()
  voxelize(wall,new Vector3(1,0,0),2,8,(i,j,k)=>cells.add(i+8*j+64*k))
  assert.equal(cells.size,64)
  for(let i=0;i<64;i++)assert.ok(cells.has(128+i))
})

test('fixed steps reuse pass objects, source storage and render targets after warmup',async()=>{
  const {createFluidFire}=await import('fireyjs/flow')
  let current=null,count=0
  const gl={clearBufferfv(){}}
  const objects=new Set()
  const renderer={
    isWebGLRenderer:true,extensions:{has:()=>true},
    getRenderTarget:()=>current,setRenderTarget:t=>{current=t},getContext:()=>gl,
    render(mesh,camera){
      count++
      objects.add(mesh)
      objects.add(camera)
      objects.add(current)
      if(mesh.material.uniforms.source)objects.add(mesh.material.uniforms.source.value.image.data)
    }
  }
  const spread=createIgnition(new Mesh(),[{position:[.5,.5,.5],temperature:2}])
  const f=createFluidFire(renderer,{spread})
  f.update(2/30)
  const warm=objects.size
  const original=globalThis.Uint8Array
  try{
    globalThis.Uint8Array=class extends original {constructor(){throw Error('new source buffer')}}
    for(let i=0;i<60;i++)f.update(1/60)
  }finally{globalThis.Uint8Array=original}
  assert.equal(objects.size,warm)
  assert.equal(count,32*17)
  assert.equal(current,null)
  f.dispose()
  assert.throws(()=>f.update(.1))
})

test('all production grids have integral fine and coarse sheets with no padding',async()=>{
  const {fluidLevels}=await import('fireyjs/flow')
  for(const [quality,width,height] of [['low',64,96],['medium',96,160],['high',160,256]]){
    const [n,iterations,,h,cols]=fluidLevels[quality]
    assert.equal(n,width)
    assert.equal(h,height)
    assert.equal(n%(2*cols),0)
    assert.equal(iterations%2,0)
    assert.equal((n*cols)*(h*n/cols),width**2*height)
  }
})

test('playback unpacks the top slice and the next tile row of a tall atlas',()=>{
  const frames=new Uint8Array(4*6*4*2)
  frames[2*(2*24+5*4+1)]=132
  frames[frames.length-1]=83
  const player=playFluid({size:8,rows:12,n:4,h:6,samples:8,frames,brightness:[1],fps:30})
  const image=player.texture.image
  assert.equal(image.height,12)
  assert.equal(image.data[(11*8+1)*4],132)
  assert.equal(image.data[(11*8+7)*4+2],83)
  player.dispose()
})

test('compile diagnostics poll parallel links and restore the context',async()=>{
  const {monitorPrograms}=await import('../demo/fluid-compile.js')
  let pending=true
  function createProgram(){return {}}
  function linkProgram(){}
  const gl={createProgram,linkProgram,LINK_STATUS:1,getProgramParameter(p,key){
    if(key===2&&pending){pending=false;return false}
    return true
  }}
  const info={programs:[]}
  const finish=monitorPrograms({getContext:()=>gl,info},{COMPLETION_STATUS_KHR:2})
  const program=gl.createProgram()
  info.programs.push({name:'Projection',id:7,program})
  gl.linkProgram(program)
  const [result]=await finish()
  assert.equal(result.name,'Projection #7')
  assert.ok(result.linked&&result.ms>=0)
  assert.equal(pending,false)
  assert.equal(gl.createProgram,createProgram)
  assert.equal(gl.linkProgram,linkProgram)
})

test('benchmark reports synchronized wall time and leaves missing GPU time unmeasured',async()=>{
  const {benchmark}=await import('../demo/fluid-compile.js')
  let reads=0,steps=0
  const gl={getExtension:()=>null,getParameter:()=>'software',readPixels(){reads++}}
  const result=await benchmark({getContext:()=>gl},n=>{steps+=n},3)
  assert.equal(steps,7)
  assert.equal(reads,2)
  assert.equal(result.gpu,null)
  assert.equal(result.label,'software')
  assert.ok(result.wall>=0)
})

test('camera passes have explicit LOD, no nested march and alternating coordinate resets',async()=>{
  const {createFluidFire,createFluidView}=await import('fireyjs/flow')
  let target=null
  const shaders=new Map(),resets=[]
  let march
  const renderer={
    isWebGLRenderer:true,extensions:{has:()=>true},
    getRenderTarget:()=>target,setRenderTarget:t=>{target=t},
    getContext:()=>({clearBufferfv(){}}),
    compileAsync(mesh){
      shaders.set(mesh.material.name,mesh.material.fragmentShader)
      if(mesh.material.name==='March')march=mesh.material.uniforms
    },
    render(mesh){
      if(mesh.material.name==='React and correct')resets.push([...mesh.material.uniforms.refresh.value])
    }
  }
  const fire=createFluidFire(renderer,{quality:'preview'})
  const view=createFluidView(renderer,fire,{smokeHeight:.45})
  await Promise.all([fire.compile(),view.compile()])
  assert.equal(target,null)
  for(const [name,shader] of shaders)assert.doesNotMatch(shader,/\btexture\s*\(/,name)
  assert.equal(shaders.get('March').match(/for\s*\(/g).length,1)
  assert.match(shaders.get('March'),/i<limit/)
  assert.equal(march.smokeHeight.value,.45)
  assert.equal(view.growth,1)
  view.growth=.25
  assert.equal(march.growth.value,.25)
  view.growth=-1
  assert.equal(view.growth,0)
  view.growth=2
  assert.equal(view.growth,1)
  assert.throws(()=>{view.growth=NaN},RangeError)
  const data=march.curlMap.value.image.data
  assert.ok(data.some((v,i)=>i%4===3&&v>128))
  assert.ok(data.some((v,i)=>i%4===3&&v<128))
  assert.match(shaders.get('Smoke lighting'),/j<=taps/)
  fire.update(13/30)
  assert.equal(fire.blend,1)
  fire.update(12/30)
  assert.equal(fire.blend,0)
  assert.deepEqual(resets.filter(pair=>pair[0]||pair[1]),[[1,1],[0,1],[1,0]])
  view.dispose()
  fire.dispose()
})

test('house jets align with openings and leave the right ground-floor pane closed',async()=>{
  const {cottage}=await import('../demo/fluid-hosts.js')
  const sources=[],obstacles=[]
  cottage({sources,obstacles,box(x,y,z,w,h,d,c,solid){
    if(solid)obstacles.push({center:[x,y,z],half:[w/2,h/2,d/2]})
    return {rotation:{}}
  }})
  const blocked=(...point)=>obstacles.some(o=>o.half&&point.every((v,i)=>Math.abs(o.center[i]-v)<o.half[i]))
  assert.ok(blocked(.682,.1,.677))
  assert.ok(blocked(.5,.2,.677))
  assert.equal(sources.length,6)
  for(const {center:[x,y,z],jet,smoke} of sources){
    assert.ok(!blocked(x,y,z))
    if(smoke)assert.ok(jet[0]<0&&!blocked(.22,y,z))
    else assert.ok(jet[1]>0&&z<.677&&!blocked(x,y,.677))
  }
})

test('one low ignition reaches the oak crown by ten seconds',async()=>{
  const {grove,oak}=await import('../demo/fluid-hosts.js')
  const {Scene}=await import('three')
  let state=47
  const kit={scene:new Scene(),mesh:()=>({rotation:{set(){}}}),
    rand:()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)}
  grove(kit)
  const {spread}=oak(kit)
  const active=()=>spread.points.filter(p=>p.power)
  assert.equal(active().length,1)
  assert.ok(active()[0].center[1]<.1)
  for(let i=1;i<=300;i++){
    spread.step(1/30)
    if(i===60)assert.ok(active().length<5)
    if(i===180)assert.ok(active().length>5&&active().length<spread.points.length/2)
  }
  assert.equal(active().length,spread.points.length)
  spread.reset()
  assert.equal(active().length,1)
})

test('overlapping ignition restores static fuel on extinction and repeats after reset',async()=>{
  const {createFluidFire}=await import('fireyjs/flow')
  const dt=1/30
  let mask
  const gl={clearBufferfv(){}}
  const r={isWebGLRenderer:true,extensions:{has:()=>true},getContext:()=>gl,
    getRenderTarget:()=>null,setRenderTarget(){},
    render(o){if(o.material.uniforms.source)mask=o.material.uniforms.source.value.image.data}}
  const center=[.5,.25,.5]
  const spread=createIgnition(new Mesh(),[
    {position:center,temperature:2,radius:.15,fuel:dt*2},
    {position:center,threshold:dt/2,radius:.09,fuel:dt*2}
  ])
  const options={quality:'preview',spread,gusts:.2,sources:[{center,radius:.12,power:.2,jet:[-1,1]}]}
  assert.throws(()=>createFluidFire(r,{...options,gusts:NaN}),RangeError)
  assert.throws(()=>createFluidFire(r,{...options,sources:[{center,radius:.1,jet:[1,2]}]}),RangeError)
  const fire=createFluidFire(r,options)
  const run=()=>Array.from({length:4},()=>{
    fire.update(dt)
    let sum=0
    for(let i=0;i<mask.length;i+=4)sum+=mask[i]
    return [sum,fire.light.intensity]
  })
  const a=run()
  assert.ok(a[0][0]>a[1][0]&&a[1][0]>a[2][0]&&a[2][0]>0)
  fire.reset()
  assert.deepEqual(run(),a)
  fire.dispose()
})

test('vehicle feeds wheels and rear without injecting fuel into the clamped floor row',async()=>{
  const {coupe}=await import('../demo/fluid-hosts.js')
  const {MeshStandardMaterial}=await import('three')
  const sources=[]
  const mesh=geometry=>new Mesh(geometry,new MeshStandardMaterial())
  coupe({sources,mesh,obstacles:[],box:()=>mesh(),ignite(x,y,z,radius){sources.push({center:[x,y,z],radius})}})
  assert.equal(sources.filter(s=>s.half&&s.center[1]<.04).length,2)
  assert.equal(sources.filter(s=>s.radius&&s.center[1]<.1).length,6)
  for(const s of sources)assert.ok(s.center[1]-(s.radius??s.half[1])>=1/64)
})

test('ignition uses fixed steps, saturates and rewinds without changing the vent mask',async()=>{
  const {createFluidFire}=await import('fireyjs/flow')
  const history=[],gl={clearBufferfv(){}}
  let source
  const renderer={
    isWebGLRenderer:true,extensions:{has:()=>true},
    getRenderTarget:()=>null,setRenderTarget(){},getContext:()=>gl,
    render(mesh){
      if(mesh.material.name!=='React and correct')return
      const u=mesh.material.uniforms
      history.push(u.ignition.value)
      if(!source)source=u.source.value
      else assert.equal(u.source.value,source)
    }
  }
  for(const ignitionDuration of [-1,NaN,Infinity])
    assert.throws(()=>createFluidFire(renderer,{ignitionDuration}),RangeError)
  const fire=createFluidFire(renderer,{quality:'preview',ignitionDuration:1,
    sources:[{center:[.5,.15,.5],radius:.12,jet:[1,0]}]})
  fire.update(1.2)
  assert.equal(fire.age,1.2)
  const first=history.splice(0)
  assert.equal(first.length,36)
  assert.equal(first[0],1/30)
  assert.equal(first[14],.5)
  assert.equal(first[35],1)
  fire.seek(0)
  assert.equal(fire.age,0)
  for(let i=0;i<72;i++)fire.update(1/60)
  assert.deepEqual(history,first)
  fire.dispose()
})
