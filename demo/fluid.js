import './lab.css'
import {benchmark,monitorPrograms} from './fluid-compile.js'
import './fluid.css'
import * as T from 'three'
import {asphalt,flakes,lightRig} from './fluid-light.js'
import {createFluidFire,dt,fluidLevels} from '../src/fluid.js'
import {createFluidView} from '../src/fluid-view.js'
import {coupe,cottage,grove,oak,batchTrim} from './fluid-hosts.js'
import {icon} from './icons.js'

export async function launch(){
  const params=new URLSearchParams(location.search)
  const id=['vehicle','house','tree'].includes(params.get('fluid'))?params.get('fluid'):'vehicle'
  const quality=Object.hasOwn(fluidLevels,params.get('quality'))?params.get('quality'):'low'
  const r=new T.WebGLRenderer({preserveDrawingBuffer:params.has('manual')})
  document.body.innerHTML='<nav class="flow"><a class="source" href="https://github.com/maxliebscher/FireyJS" title="FireyJS on GitHub" aria-label="FireyJS on GitHub">FireyJS'+icon('github')+'</a></nav>'
  document.body.append(r.domElement)
  const nav=document.querySelector('nav')
  for(const key of ['vehicle','house','tree','low','medium','high','lab']){
    const level=key in fluidLevels
    nav.innerHTML+='<a aria-current="'+(key===quality||key===id)+'" href="'+(key==='lab'?'?':'?fluid='+(level?id:key)+'&quality='+(level?key:quality)+(params.has('compile')?'&compile':'')+(params.has('bench')?'&bench='+encodeURIComponent(params.get('bench')):''))+'">'+key+'</a>'
  }
  const status=document.createElement('pre')
  status.style.cssText='position:fixed;top:8px;left:8px;background:#100b09db;padding:10px;max-height:70vh;overflow:auto'
  document.body.append(status)
  const gl=r.getContext()
  const parallel=gl.getExtension('KHR_parallel_shader_compile')
  status.textContent=parallel?'Compiling in parallel…':'Preparing fire…'
  const paint=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  await paint()
  await paint()
  const finishTimings=params.has('compile')?monitorPrograms(r,parallel):null
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.02,30)
  const vehicle=id==='vehicle',tree=id==='tree'
  scene.background=new T.Color(vehicle?0x0d1727:0x101f35)
  scene.fog=new T.FogExp2(scene.background,.137)
  scene.add(new T.HemisphereLight(0xbedaff,0x222531,.46))
  const moon=new T.DirectionalLight(0xaccaff,.69)
  moon.position.set(-2,3,-2)
  scene.add(moon)
  // A broken, distant ridge hides the far edge of the road.
  const ridge=new T.PlaneGeometry(24,1,1280,1)
  const ridgePos=ridge.attributes.position
  for(let i=0;i<=1280;i++)ridgePos.setY(i,.33+.13*Math.sin(i*.03125)+.078*Math.cos(i*.104)+.028*Math.sin(i*1.72)+.023*Math.cos(i*13.4))
  const ridgeMesh=new T.Mesh(ridge,new T.MeshBasicMaterial({color:vehicle?0x0e1726:0x142039,fog:false}))
  ridgeMesh.position.z=-4
  scene.add(ridgeMesh)
  let state=47
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const sources=[],obstacles=[]
  function mesh(geometry,color,x,y,z,roughness=.78){
    const item=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness}))
    item.position.set(x,y,z)
    scene.add(item)
    return item
  }
  function box(x,y,z,w,h,d,color,solid=false){
    if(solid)obstacles.push({center:[x,y,z],half:[w/2,h/2,d/2]})
    return mesh(new T.BoxGeometry(w,h,d),color,x,y,z)
  }
  function ignite(x,y,z,radius,power=1,smoke=0){sources.push({center:[x,y,z],radius,power,smoke})}
  const ground=box(.5,-.025,.5,20,.05,20,vehicle?0x22262e:0x28251c)
  ground.material.roughness=vehicle?.32:.93
  if(!vehicle){
    ground.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 soil;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsoil=(modelMatrix*vec4(position,1.)).xyz;')
      shader.fragmentShader='varying vec3 soil;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float grit=fract(sin(dot(floor(soil.xz*410.),vec2(67.3,25.1)))*4178.);
        outgoingLight*=.66+.48*grit+.18*sin(soil.x*27.+sin(soil.z*18.));
        #include <opaque_fragment>`)
    }
  }
  const kit={scene,mesh,box,obstacles,sources,ignite,rand}
  grove(kit)
  const sky=mesh(new T.SphereGeometry(12,32,16),0,0,0,0)
  sky.material=new T.ShaderMaterial({side:T.BackSide,
    vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 dir; void main(){
      gl_FragColor=vec4(mix(${vehicle?'vec3(.024,.043,.074)':'vec3(.055,.105,.174)'},${vehicle?'vec3(.002,.005,.018)':'vec3(.004,.011,.036)'},smoothstep(-.075,.26,normalize(dir).y)),1.);
    }`})
  let spread,animate
  if(vehicle)coupe(kit)
  else if(tree)({spread,animate}=oak(kit))
  else cottage(kit)
  // Reserve room in front of the porch for the outflow. Mesh obstacles
  // are already in world space, while shape coordinates are grid-local.
  const origin=new T.Vector3(0,0,id==='house'?.19:0)
  const local=shape=>({...shape,center:[shape.center[0],shape.center[1],shape.center[2]-origin.z]})
  const fire=createFluidFire(r,{quality,origin,sources:sources.map(local),
    obstacles:obstacles.map(o=>o.isMesh?o:local(o)),spread,
    seed:vehicle?3.5:1,ignitionDuration:vehicle?1.54:tree?.48:1.04,
    cooling:tree?.087:id==='house'?.032:.055,wind:new T.Vector3(.028,0,0),gusts:vehicle?.42:.235})
  batchTrim(scene,ground)
  const view=createFluidView(r,fire,{origin,smokeHeight:vehicle?.415:tree?.78:.66})
  scene.add(fire.light)
  fire.light.position.set(.49,tree?.37:.265,vehicle?.62:.79)
  camera.position.set(vehicle?1.32:tree?-.24:-.145,vehicle?.365:.445,vehicle?1.82:tree?1.99:2.24)
  camera.lookAt(.5,vehicle?.204:tree?.387:.442,.5)
  function resize(){
    const w=+params.get('width')||innerWidth,h=+params.get('height')||innerHeight
    r.setSize(w,h)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  resize()
  onresize=resize
  const reflect=vehicle?asphalt(r,ground,camera,scene,view):null
  const light=lightRig(r,scene,fire,view,id,ground)
  const emit=flakes(scene,rand,spread?.points??sources)
  let time=0
  function draw(steps){
    time+=steps*dt
    fire.update(steps*dt)
    view.growth=.08+.92*T.MathUtils.smoothstep(time,0,vehicle?1.65:tree?.65:1.3)
    animate?.(time)
    light(time)
    emit(time)
    reflect?.()
    r.shadowMap.autoUpdate=!vehicle
    view.render(scene,camera,vehicle)
    r.shadowMap.autoUpdate=true
  }
  const start=performance.now()
  status.textContent='Preparing '+id+' · '+quality+'…'
  await paint()
  await Promise.all([fire.compile(),view.compile(scene,camera,vehicle)])
  draw(0)
  const timings=finishTimings?await finishTimings():[]
  if(!finishTimings)status.remove()
  else{
    status.textContent=parallel?'KHR parallel compilation':'Synchronous link checks'
    for(const entry of timings)status.textContent+='\n'+entry.name+' '+(entry.linked?entry.ms.toFixed(1)+' ms':'failed')
    status.textContent+='\nFirst draw submitted in '+(performance.now()-start).toFixed(1)+' ms'
  }
  window.fluid={draw,fire,r,scene,camera,timings}
  document.body.dataset.ready='true'
  if(params.has('bench')){
    const progress=document.createElement('span')
    progress.textContent='Measuring…'
    nav.append(progress)
    await paint()
    const count=Number(params.get('bench'))
    const frames=Number.isInteger(count)&&count>0?Math.min(count,120):20
    const {label,wall,gpu,iterations}=await benchmark(r,draw,frames)
    const grid=[fire.n,fire.h,fire.n]
    progress.textContent=label+' · grid '+grid.join('×')+' · '+r.domElement.width+'×'+r.domElement.height+' · '+iterations+' frames · '+
      wall.toFixed(2)+' ms/frame · GPU '+(gpu===null?'unmeasured':gpu.toFixed(2)+' ms/frame')
    window.fluid.measurement={label,wall,gpu,iterations,grid}
  }else if(!params.has('manual')){
    let last=performance.now(),paused=false
    const pause=document.createElement('button'),restart=document.createElement('button')
    pause.textContent='Pause'
    restart.textContent='Restart'
    for(const button of [pause,restart]){
      nav.append(button)
    }
    pause.onclick=()=>{
      paused=!paused
      pause.textContent=paused?'Play':'Pause'
    }
    restart.onclick=()=>{time=0;fire.reset();draw(0)}

    r.setAnimationLoop(t=>{
      if(!paused)draw(Math.min(.067,Math.max(0,(t-last)/1000))/dt)
      last=t
    })
  }
}
