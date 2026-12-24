import * as THREE from 'three'
import { createChimneySmoke } from 'fireyjs/chimney'

// ?t=20 holds one second, ?gpu uses WebGPU, ?wind=2 blows harder.
const params = new URLSearchParams(location.search)
const renderer = params.has('gpu')
  ? new (await import('three/webgpu')).WebGPURenderer({ antialias: true })
  : new THREE.WebGLRenderer({ antialias: true })
if (renderer.init) await renderer.init()
document.body.appendChild(renderer.domElement)
renderer.toneMapping = THREE.ACESFilmicToneMapping
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 400)
scene.background = new THREE.Color(0xa9bccb)
const sun = new THREE.DirectionalLight(0xfff0d8, 2.6), flues = []
sun.position.set(5, 7, 4)
scene.add(sun, new THREE.HemisphereLight(0xdce9f5, 0x6f6a58, 1.4))
const wall = new THREE.MeshStandardMaterial({ color: 0xcfc3ab }), tile = new THREE.MeshStandardMaterial({ color: 0x7c4433 })
for (let i = 0; i < 9; i++) {
  const x = (i % 3 - 1) * 17 + (i * 5 % 7), z = -Math.floor(i / 3) * 16, house = new THREE.Group()
  const body = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 7), wall), flue = new THREE.Mesh(new THREE.BoxGeometry(.7, 3, .7), tile)
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.7, 10.6, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), tile)
  body.position.y = 2.5
  roof.position.y = 6.6
  roof.scale.y = .8
  flue.position.set(2, 9.8, 0)
  house.add(body, roof, flue)
  house.position.set(x, 0, z)
  scene.add(house)
  flues.push({ position: [x + 2, 11.3, z], width: .45, strength: .5 + (i * 3 % 5) * .15 })
}
const floor = new THREE.Mesh(new THREE.CircleGeometry(180, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x708052 }))
scene.add(floor)
const smoke = await createChimneySmoke({ renderer, flues, wind: [Number(params.get('wind') ?? .8), 0, .3] })
scene.add(smoke.object)
camera.position.set(8, 9, 40)
camera.lookAt(0, 10, -14)
function resize() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)
resize()
renderer.setAnimationLoop(now => {
  smoke.update(params.has('t') ? Number(params.get('t')) : now / 1000, camera)
  renderer.render(scene, camera)
  document.body.dataset.ready = 'true'
})
