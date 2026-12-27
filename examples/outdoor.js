import { woodland } from '../src/woodland.js'
import { pixels } from '../src/workshop.js'
import { random } from '../src/math.js'
import * as T from 'three'
import { createOutdoorFire, outdoorPresets } from 'fireyjs/outdoor'

const params=new URLSearchParams(location.search)
const quality=['preview','high'].includes(params.get('quality'))?params.get('quality'):'balanced'
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.012,70)
scene.fog=new T.FogExp2(0x16263f,.061)
const sky=new T.Mesh(new T.SphereGeometry(56,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`
    varying float altitude;
    void main(){
      altitude=normalize(position).y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying float altitude;
    void main(){
      vec3 horizon=mix(vec3(.008,.019,.05),vec3(.023,.055,.116),smoothstep(.0,.11,altitude));
      gl_FragColor=vec4(mix(horizon,vec3(.001,.002,.013),smoothstep(.0,.44,altitude)),1.);
      #include <colorspace_fragment>
    }`
}))
scene.add(sky)
const rand=random(825),stars=new T.BufferGeometry(),positions=[],colors=[]
for(let i=0;i<3800;i++){
  const az=(rand()-.5)*2.8,h=.052+rand()*.95
  const gain=.08+.88*rand()**6
  positions.push(43*Math.sin(az)*Math.cos(h),43*Math.sin(h),-43*Math.cos(az)*Math.cos(h))
  colors.push(gain*.72,gain*.81,gain)
}
stars.setAttribute('position',new T.Float32BufferAttribute(positions,3))
stars.setAttribute('color',new T.Float32BufferAttribute(colors,3))
scene.add(new T.Points(stars,new T.PointsMaterial({vertexColors:true,size:1.13,sizeAttenuation:false,fog:false})))
scene.add(new T.HemisphereLight(0x809ed9,0x29202f,.38))
const moon=new T.DirectionalLight(0x77aaff,.95)
moon.position.set(-5,5,2.4)
scene.add(moon)

scene.add(woodland().object)
// A small forward-scattering halo for this direct-to-canvas example.
// Keep it out of the effect so HDR hosts can use their own bloom.
const diffusion=new T.DataTexture(pixels(128,(u,v,c)=>{
  const radius=Math.hypot(u-.5,v-.5)*2
  c[0]=255;c[1]=111;c[2]=34
  c[3]=255*Math.exp(-4.3*radius*radius)*Math.max(0,1-radius)
}),128,128)
diffusion.magFilter=T.LinearFilter
diffusion.needsUpdate=true
const halos=Array.from({length:3},()=>{
  const halo=new T.Sprite(new T.SpriteMaterial({map:diffusion,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
  halo.renderOrder=10
  scene.add(halo)
  return halo
})
const names=['night',...outdoorPresets]
const labels=['Night clearing','Carried torch','Iron brazier','Bonfire','Burning arrow','Thatch','Windblown ash','Charcoal']
const [preset,view,far,haze,cost,play,clock,time,wind]=
  ['preset','view','far','haze','cost','play','clock','time','wind'].map(id=>document.getElementById(id))
names.forEach((name,i)=>preset.add(new Option(labels[i],name)))
if(names.includes(params.get('preset')))preset.value=params.get('preset')
view.selectedIndex=Math.max(0,['eye','close','distant'].indexOf(params.get('view')))
if(params.has('clean')){
  document.querySelector('header').hidden=true
  document.querySelector('footer').hidden=true
}
far.checked=params.has('far')
haze.checked=params.has('haze')
let seconds=Number(params.get('t')??(preset.value==='arrow'?.63:2.1))
let playing=!params.has('t'),then=0,ready=false
const effects=[],air=[1.2,0],target=new T.Vector3()
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  const budget=quality==='preview'?960:quality==='high'?3840:1920
  const scale=Math.min(devicePixelRatio,budget/innerWidth,budget*.667/innerHeight)
  renderer.setSize(innerWidth*scale,innerHeight*scale,false)
  draw()
}
function draw(){
  if(!ready)return
  const key=preset.value,night=key==='night',arrow=key==='arrow'
  air[0]=wind.valueAsNumber
  for(let i=0;i<halos.length;i++){
    const halo=halos[i],effect=effects[i]
    halo.visible=!!effect&&!far.checked
    if(!effect)continue
    effect.update(seconds)
    effect.light.getWorldPosition(halo.position)
    const power=effect.light.intensity
    const width=Math.sqrt(power)
    halo.scale.setScalar(Math.min(3.1,.37+.86*width))
    halo.material.opacity=Math.min(.37,.154*width)
  }
  const close=view.selectedIndex===1
  const distance=view.selectedIndex===2?10:night?(close?2.2:5.2):key==='thatch'?(close?2.16:5.25):close?(arrow?.83:1.75):3.1
  target.set(0,key==='torch'?1.5:key==='brazier'?.66:night?.56:.4,0)
  if(arrow||key==='torch')effects[0].light.getWorldPosition(target)
  if(arrow)target.x-=.31
  if(night&&!close)target.y=.74
  if(key==='thatch')target.y=close?1.45:1.13
  camera.position.set(target.x+distance*(key==='thatch'?.43:.21),close?target.y+.24:1.7,target.z+distance*Math.max(1,.95/camera.aspect))
  camera.lookAt(target)
  renderer.render(scene,camera)
  clock.value=seconds
  time.value=seconds.toFixed(3)+' s'
  play.textContent=playing?'Pause':'Play'
  const info=renderer.info.render
  cost.textContent=info.triangles.toLocaleString('en')+' triangles · '+info.calls+' draws · scene'
  document.body.dataset.ready='true'
}
async function load(){
  ready=false
  document.body.dataset.ready='false'
  preset.disabled=far.disabled=haze.disabled=true
  cost.textContent='Preparing fire…'
  for(const effect of effects)effect.dispose()
  effects.length=0
  const key=preset.value
  clock.max=key==='arrow'?3:key==='thatch'?8:key==='charcoal'||key==='bonfire'?47:22
  const layout=key==='night'?[['bonfire',0,0],['brazier',-1.86,-1],['embers',1.64,.42]]:[[key,0,0]]
  for(const [name,x,z] of layout){
    const effect=await createOutdoorFire({renderer,preset:name,wind:air,quality,
      seed:6138+effects.length,far:far.checked,heatHaze:haze.checked})
    if(!effects.length&&!far.checked){
      const lamp=effect.light
      lamp.castShadow=true
      lamp.shadow.mapSize.set(256,256)
      lamp.shadow.radius=7
      lamp.shadow.intensity=.44
      lamp.shadow.camera.near=.04
      lamp.shadow.normalBias=.018
      lamp.shadow.bias=-.0008
    }
    effects.push(effect)
    effect.object.position.set(x,0,z)
    scene.add(effect.object)
  }
  ready=true
  preset.disabled=far.disabled=false
  haze.disabled=far.checked
  then=0
  draw()
}
preset.onchange=()=>{
  seconds=preset.value==='arrow'?.35:2.1
  load()
}
far.onchange=haze.onchange=load
view.onchange=wind.oninput=draw
play.onclick=()=>{playing=!playing;then=0;draw()}
clock.oninput=()=>{playing=false;seconds=clock.valueAsNumber;draw()}
window.onresize=resize
resize()
await load()
renderer.setAnimationLoop(now=>{
  if(!ready||!playing)return
  if(then)seconds=(seconds+Math.min(.08,(now-then)*.001))%Number(clock.max)
  then=now
  draw()
})
