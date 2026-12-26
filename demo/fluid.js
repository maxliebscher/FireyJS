import './lab.css'
import './fluid.css'
import * as T from 'three'
import {atlas,createFluidFire,dt,fluidLevels} from '../src/fluid.js'
import {createFluidView} from '../src/fluid-view.js'
import {coupe,cottage,grove,oak} from './fluid-hosts.js'

const params=new URLSearchParams(location.search)
const id=['vehicle','house','tree'].includes(params.get('fluid'))?params.get('fluid'):'vehicle'
const quality=Object.hasOwn(fluidLevels,params.get('quality'))?params.get('quality'):'low'
const r=new T.WebGLRenderer({preserveDrawingBuffer:params.has('manual')})
document.body.innerHTML='<nav class="flow"><strong>FireyJS</strong></nav>'
document.body.append(r.domElement)
const nav=document.querySelector('nav')
for(const key of ['vehicle','house','tree','low','medium','high','lab']){
  const level=key in fluidLevels
  nav.innerHTML+='<a aria-current="'+(key===quality||key===id)+'" href="'+(key==='lab'?'?':'?fluid='+(level?id:key)+'&quality='+(level?key:quality)+(params.has('bench')?'&bench':''))+'">'+key+'</a>'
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
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.02,30)
const vehicle=id==='vehicle',tree=id==='tree'
scene.background=new T.Color(vehicle?0x142034:0x584961)
scene.fog=new T.FogExp2(scene.background,.32)
scene.add(new T.HemisphereLight(0xffe6dc,0x443353,1.3))
const moon=new T.DirectionalLight(0xaccaff,1.4)
moon.position.set(-2,3,-2)
scene.add(moon)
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
const kit={scene,mesh,box,obstacles,ignite,rand}
grove(kit)
const sky=mesh(new T.SphereGeometry(12,32,16),0,0,0,0)
sky.material=new T.ShaderMaterial({side:T.BackSide,
  vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir; void main(){
    gl_FragColor=vec4(mix(${vehicle?'vec3(.024,.043,.074)':'vec3(.55,.21,.115)'},${vehicle?'vec3(.002,.005,.018)':'vec3(.048,.051,.121)'},smoothstep(-.075,.26,normalize(dir).y)),1.);
  }`})
let spread,animate
if(vehicle)coupe(kit)
else if(tree)({spread,animate}=oak(kit))
else cottage(kit)
const fire=createFluidFire(r,{quality,sources,obstacles,spread,wind:new T.Vector3(.38,0,0)})
// Reflect the gas across the road plane. Rough patches break up the reflection.
const gas={value:fire.texture}
ground.material.onBeforeCompile=shader=>{
  shader.uniforms.gas=gas
  shader.vertexShader='varying vec3 road;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroad=(modelMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader='varying vec3 road;uniform sampler2D gas;\n'+atlas(fire.n,fire.h,fire.size/fire.n)+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float grit=fract(sin(dot(floor(road.xz*640.),vec2(17.3,93.1)))*4781.);
    outgoingLight*=.78+.24*grit;
    vec3 ray=reflect(normalize(road-cameraPosition),vec3(0,1,0));
    float wet=smoothstep(.35,1.4,sin(road.x*16.+sin(road.z*32.))+sin(road.z*41.)+.8*grit);
    float t=(.5-road.z)/ray.z;
    vec3 p=road+t*ray;
    p.x+=.058*(grit-.5);
    if(${vehicle}&&t>0.&&all(greaterThan(p,vec3(0)))&&all(lessThan(p,vec3(1)))){
      float heat=field(gas,p*N-.5).x;
      outgoingLight+=vec3(.8,.19,.021)*heat*heat*(.12+wet*.52);
    }
    #include <opaque_fragment>`)
}
const view=createFluidView(r,fire)
scene.add(fire.light)
fire.light.position.set(.49,tree?.37:.265,vehicle?.62:.79)
camera.position.set(vehicle?1.22:-.25,vehicle?.334:.45,vehicle?1.83:2.08)
camera.lookAt(.5,vehicle?.298:.395,.5)
function resize(){
  const w=+params.get('width')||innerWidth,h=+params.get('height')||innerHeight
  r.setSize(w,h)
  camera.aspect=w/h
  camera.updateProjectionMatrix()
}
resize()
onresize=resize
let time=0
function draw(steps){
  time+=steps*dt
  fire.update(steps*dt)
  animate?.(time)
  gas.value=fire.texture
  view.render(scene,camera)
}
const timings=[]
function report(name,ms){
  timings.push({name,ms})
  if(params.has('compile'))status.textContent+='\n'+name+' '+ms.toFixed(1)+' ms'
}
const start=performance.now()
await Promise.all([fire.compile(report),view.compile(report),r.compileAsync(scene,camera).then(()=>report('Scene',performance.now()-start))])
draw(0)
if(!params.has('compile'))status.remove()
else status.textContent+='\nFirst draw submitted in '+(performance.now()-start).toFixed(1)+' ms'
window.fluid={draw,fire,r,scene,camera,timings}
document.body.dataset.ready='true'
if(params.has('bench')){
  const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const label=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  const pixel=new Uint8Array(4)
  function sync(){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)}
  draw(4);sync()
  const t=performance.now()
  for(let i=0;i<20;i++)draw(1)
  sync()
  nav.append(label+' · '+r.domElement.width+'×'+r.domElement.height+' · '+((performance.now()-t)/20).toFixed(2)+' ms/frame')
}else if(!params.has('manual')){
  let last=0,paused=false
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
    if(!paused)draw(Math.min(.067,(t-last)/1000)/dt)
    last=t
  })
}
