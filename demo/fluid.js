import './lab.css'
import './fluid.css'
import * as T from 'three'
import {atlas,createFluidFire,dt,fluidLevels} from '../src/fluid.js'
import {createFluidView} from '../src/fluid-view.js'
import {createIgnition} from '../src/ignition.js'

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
function instances(geometry,color,count){
  const batch=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color}),count)
  const matrix=new T.Matrix4()
  scene.add(batch)
  return (i,x,y,z,w,h,d)=>batch.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z))
}
const pine=instances(new T.ConeGeometry(1,1,7),0x111d1b,450)
for(let i=0;i<90;i++){
  const x=rand()*6-3,z=-rand()*2-.3
  const h=.28+rand()*.45
  for(let j=0;j<5;j++){
    const radius=(.17+rand()*.08)*(1-j*.16)
    pine(i*5+j,x,h*(.2+j*.13),z,radius,h*.52,radius)
  }
}
const sky=mesh(new T.SphereGeometry(12,32,16),0,0,0,0)
sky.material=new T.ShaderMaterial({side:T.BackSide,
  vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir; void main(){
    gl_FragColor=vec4(mix(${vehicle?'vec3(.024,.043,.074)':'vec3(.55,.21,.115)'},${vehicle?'vec3(.002,.005,.018)':'vec3(.048,.051,.121)'},smoothstep(-.075,.26,normalize(dir).y)),1.);
  }`})
let spread
if(vehicle){
  const paint=0x516174
  box(.5,.103,.5,.72,.106,.29,paint,true)
  box(.5,.062,.5,.736,.028,.296,0x15161a)
  box(.5,.123,.5,.721,.006,.294,0x20232b)
  for(const z of [.398,.602]){
    box(.866,.123,z,.013,.032,.081,0x7f0e08).material.emissive.set(0x670700)
    box(.866,.063,z,.024,.021,.027,0x111215)
  }
  box(.866,.108,.5,.013,.03,.067,0xb6b8ad)
  for(const x of [.41,.59]){
    box(x,.137,.653,.043,.006,.006,0x22222a)
    box(x+.04,.105,.651,.003,.085,.003,0x22222a)
  }
  box(.51,.251,.5,.305,.022,.28,paint,true)
  for(const s of [-1,1]){
    for(const k of [-1,1]){
      const x=.5+.233*k,z=.5+.145*s
      mesh(new T.CylinderGeometry(.076,.076,.064,32),0x151519,x,.077,z).rotation.x=Math.PI/2
      mesh(new T.CylinderGeometry(.044,.044,.067,16),paint,x,.077,z).rotation.x=Math.PI/2
      box(.51+k*.176,.199,z,.018,.137,.017,paint).rotation.z=k*.49
      ignite(x,.168,z,.084)
    }
    box(.808,.19,.5+s*.1,.015,.08,.019,paint)
    box(.5,.001,.5+s*.34,3,.001,.014,0x99978c)
  }
  box(.81,.228,.5,.09,.015,.375,paint,true)
  ignite(.5,.207,.5,.168)
  box(.5,.16,.03,4,.09,.025,0x787777)
  for(let i=-5;i<6;i++)box(.3*i,.105,.03,.026,.21,.03,0x474440)
}else if(tree){
  const trunk=mesh(new T.CylinderGeometry(.011,.043,.5,10),0x251810,.5,.24,.5)
  const leaf=instances(new T.IcosahedronGeometry(1),0x263823,54*12)
  const samples=[{position:[.015,-.15,.048],radius:.077,temperature:2},{position:[.015,-.05,.048]}]
  for(let i=0;i<54;i++){
    const a=rand()*6.28,d=.235*Math.sqrt(rand()),x=d*Math.sin(a),z=d*Math.cos(a),y=.29+rand()*.28-d*.22
    const branch=mesh(new T.CylinderGeometry(.003,.011,1,6),0x362319,x/2+.5,(y+.18)/2,z/2+.5)
    const dir=new T.Vector3(x,y-.18,z)
    branch.scale.y=dir.length()
    branch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
    for(let j=0;j<12;j++){
      const radius=.028*rand()+.008
      leaf(i*12+j,.5+x+.07*(rand()-.5),y+.08*(rand()-.5),.5+z+.07*(rand()-.5),radius,.58*radius,radius)
    }
    samples.push({position:[x,y-.24,z],threshold:1.35,radius:.075,temperature:i===0?2:0})
  }
  spread=createIgnition(trunk,samples,{reach:.165})
}else{
  const wood=0x744832
  for(let j=0;j<18;j++)box(.5,.012+j*.023,.5,.56,.022,.365,j%2?wood:0x80563c)
  obstacles.push({center:[.5,.205,.5],half:[.28,.205,.18]})
  for(const x of [.32,.5,.68])for(const y of [.105,.307]){
    box(x,y,.69,.113,.139,.02,0x211812)
    box(x,y,.702,.093,.119,.01,0xff8822).material.emissive.set(0xff6309)
    box(x,y,.71,.009,.12,.01,wood)
  }
  for(const s of [-1,1]){
    const roof=box(.5,.476,.5+s*.114,.66,.032,.29,0x35292a)
    roof.rotation.x=s*.65
    obstacles.push(roof)
    box(.5+s*.195,.108,.82,.018,.216,.018,wood)
  }
  box(.5,.217,.765,.437,.02,.2,wood,true)
  ignite(.4,.1,.76,.116)
  ignite(.63,.33,.74,.116)
  ignite(.735,.38,.698,.098)
  ignite(.676,.484,.728,.105)
  for(let j=0;j<11;j++)box(.5,.55-j*.016,.513+j*.021,.672,.009,.032,0x423232).rotation.x=.64
  for(let i=0;i<8;i++)box(.5,.415+i*.018,.5,.56,.018,.35-i*.042,wood)
  box(.5,.02,.774,.46,.04,.205,wood)
  ignite(.174,.364,.59,.103,.25,1)
}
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
camera.position.set(vehicle?1.26:-.26,vehicle?.46:.53,2.13)
camera.lookAt(.5,vehicle?.38:.423,.5)
function resize(){
  const w=+params.get('width')||innerWidth,h=+params.get('height')||innerHeight
  r.setSize(w,h)
  camera.aspect=w/h
  camera.updateProjectionMatrix()
}
resize()
onresize=resize
function draw(steps){
  fire.update(steps*dt)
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
  restart.onclick=()=>{fire.reset();draw(0)}

  r.setAnimationLoop(t=>{
    if(!paused)draw(Math.min(.067,(t-last)/1000)/dt)
    last=t
  })
}
