import * as THREE from 'three'
import { createFire } from 'fireyjs/fire'

const params = new URLSearchParams(location.search)
const compat = params.has('compat')
const renderer = params.has('gpu') || compat
  ? new (await import('three/webgpu')).WebGPURenderer({forceWebGL:compat})
  : new THREE.WebGLRenderer()
if (renderer.init) await renderer.init()
document.body.appendChild(renderer.domElement)
renderer.toneMapping = THREE.ACESFilmicToneMapping
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x0b1120)
const camera = new THREE.PerspectiveCamera(36, 1, .001, 100)
const fire = await createFire({renderer,preset:params.get('preset')||'campfire',quality:params.get('quality')||'balanced'})
scene.add(fire.object)
const h = fire.profile.height
camera.position.set(.13*h,.65*h,1.93*h)
camera.lookAt(0,h*.4,0)
const floor = new THREE.Mesh(new THREE.CircleGeometry(h*3,64),new THREE.MeshStandardMaterial({color:0x786665}))
floor.rotation.x = -Math.PI/2
scene.add(floor,new THREE.HemisphereLight(0xbad6ff,0x283140,.17))
const button = document.querySelector('#switch')
let seconds = Number(params.get('t')||0), then, timer
function draw() {
  clearTimeout(timer)
  if (document.hidden) return
  const now = performance.now()
  if (then !== undefined && !params.has('t')) seconds += Math.min(.1,(now-then)/1000)
  then=now
  fire.update(seconds)
  renderer.render(scene,camera)
  if (fire.needsFrame && !params.has('t')) timer=setTimeout(draw,1000/30)
}
button.onclick=()=>{
  if (fire.state.lit) fire.extinguish()
  else fire.ignite()
  button.textContent=fire.state.lit?'Extinguish':'Ignite'
  if(params.has('t'))seconds+=.4
  then=undefined
  draw()
}
function resize() {
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  draw()
}
addEventListener('resize',resize)
document.addEventListener('visibilitychange',()=>{ then=undefined; draw() })
addEventListener('pageshow',event=>{if(event.persisted){then=undefined;draw()}})
addEventListener('pagehide',event=>{
  clearTimeout(timer)
  if(event.persisted)return
  fire.dispose()
  floor.material.dispose()
  floor.geometry.dispose()
  renderer.dispose()
})
resize()
document.body.dataset.ready='true'
