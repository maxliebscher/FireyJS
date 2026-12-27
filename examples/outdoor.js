import { woodland } from '../src/woodland.js'
import * as T from 'three'
import { createOutdoorFire, outdoorPresets } from 'fireyjs/outdoor'
import { periodic, random } from '../src/math.js'

const params=new URLSearchParams(location.search)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.012,70)
scene.background=new T.Color(0x172842)
scene.fog=new T.FogExp2(0x20304a,.057)
scene.add(new T.HemisphereLight(0xb7d2ff,0x443347,.49))
const moon=new T.DirectionalLight(0x93bdff,.86)
moon.position.set(-4,5,-4)
scene.add(moon)
const rand=random(427)
const grain=periodic(128,6138)
const data=new Uint8Array(256*256*4)
for(let i=0;i<256*256;i++){
  const u=(i%256)/256,v=Math.floor(i/256)/256
  const shade=74+86*grain(u*8,v*8)+59*grain(u*32,v*32)+36*rand()
  data.fill(shade,4*i,4*i+3)
  data[i*4+3]=255
}
const map=new T.DataTexture(data,256,256)
map.wrapS=map.wrapT=T.RepeatWrapping
map.repeat.set(28,28)
map.generateMipmaps=true
map.minFilter=T.LinearMipmapLinearFilter
map.magFilter=T.LinearFilter
map.needsUpdate=true
const ground=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshStandardMaterial({color:0x63533f,roughness:.92,map,bumpMap:map,bumpScale:.006}))
ground.rotation.x=-Math.PI/2
scene.add(ground)

scene.add(woodland().object)
const names=['night',...outdoorPresets]
const labels=['Night clearing','Carried torch','Iron brazier','Bonfire','Burning arrow','Thatch','Windblown ash','Charcoal']
const [preset,view,far,haze,cost,play,clock,time,wind]=
  ['preset','view','far','haze','cost','play','clock','time','wind'].map(id=>document.getElementById(id))
names.forEach((name,i)=>preset.add(new Option(labels[i],name)))
if(names.includes(params.get('preset')))preset.value=params.get('preset')
far.checked=params.has('far')
haze.checked=params.has('haze')
let seconds=Number(params.get('t')??(preset.value==='arrow'?.63:2.1))
let playing=!params.has('t'),then=0,ready=false
const effects=[],air=[1.2,0],target=new T.Vector3()
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  const scale=Math.min(1,960/innerWidth,640/innerHeight)
  renderer.setSize(innerWidth*scale,innerHeight*scale,false)
  draw()
}
function draw(){
  if(!ready)return
  const key=preset.value,night=key==='night',arrow=key==='arrow'
  air[0]=wind.valueAsNumber
  for(let i=0;i<effects.length;i++)effects[i].update(seconds)
  const close=view.selectedIndex===1
  const distance=view.selectedIndex===2?10:night?(close?2.2:5.2):close?(arrow?.83:1.75):3.1
  target.set(0,key==='torch'?1.5:key==='brazier'?.66:night?.56:.4,0)
  if(arrow||key==='torch')effects[0].light.getWorldPosition(target)
  if(arrow)target.x-=.31
  if(night&&!close)target.y=.74
  camera.position.set(target.x+distance*.21,close?target.y+.24:1.7,target.z+distance*Math.max(1,.95/camera.aspect))
  camera.lookAt(target)
  renderer.render(scene,camera)
  clock.value=seconds
  time.value=seconds.toFixed(3)+' s'
  play.textContent=playing?'Pause':'Play'
  const info=renderer.info.render
  cost.textContent=info.triangles.toLocaleString('en')+' triangles · '+info.calls+' draws · scene'
}
async function load(){
  ready=false
  preset.disabled=far.disabled=haze.disabled=true
  cost.textContent='Preparing fire…'
  for(const effect of effects)effect.dispose()
  effects.length=0
  const key=preset.value
  clock.max=key==='arrow'?3:key==='thatch'?8:key==='charcoal'||key==='bonfire'?47:22
  const layout=key==='night'?[['bonfire',0,0],['brazier',-1.86,-1],['embers',1.64,.42]]:[[key,0,0]]
  for(const [name,x,z] of layout){
    const effect=await createOutdoorFire({renderer,preset:name,wind:air,quality:'preview',
      seed:6138+effects.length,far:far.checked,heatHaze:haze.checked})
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
