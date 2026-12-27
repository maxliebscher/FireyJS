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

// Keep the clearing open for the tracking shot.
function scatter(geometry,color,count,place){
  const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color}),count)
  const o=new T.Object3D()
  for(let i=0;i<count;i++){
    place(o,i)
    o.updateMatrix()
    mesh.setMatrixAt(i,o.matrix)
  }
  scene.add(mesh)
}
scatter(new T.DodecahedronGeometry(),0x484650,490,(o,i)=>{
  const x=rand()*32-16,z=-3-rand()*12,r=i<90?.18+rand()*.45:.025+rand()*.1
  o.position.set(x,0,i<90?z:rand()*8-5)
  o.rotation.set(rand(),rand()*6,rand())
  o.scale.set(r,r*.58,r*.79)
})
const trees=Array.from({length:194},()=>({
  x:rand()*46-23,z:-6-rand()*18,h:2.4+rand()*5.4
}))
scatter(new T.CylinderGeometry(.052,.13,1,6),0x413537,trees.length,(o,i)=>{
  const {x,z,h}=trees[i]
  o.position.set(x,h*.38,z)
  o.scale.set(1,h*.76,1)
})
scatter(new T.ConeGeometry(1,1,8),0x162c32,trees.length*6,(o,i)=>{
  const {x,z,h}=trees[Math.floor(i/6)]
  const layer=i%6
  o.position.set(x,h*(.33+.096*layer),z)
  o.rotation.set(.04,rand()*6,rand()*.16-.08)
  const radius=h*(.193-.022*layer)*(.77+.42*rand())
  o.scale.set(radius,h*.37,radius)
})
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
