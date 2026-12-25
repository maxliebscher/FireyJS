import * as THREE from 'three'
import { createStackPlume } from 'fireyjs/stack'

// ?t=20 holds one second, ?gpu uses WebGPU, ?compat its WebGL 2 fallback, ?kind=steam changes the smoke,
// ?view=side|far|deck|below|astern|top moves the camera, ?wind=2 calms the air,
// ?scene=works shows a factory, ?quality=high marches finer, ?sun=back turns the light,
// ?depth clips against a depth texture.
const params = new URLSearchParams(location.search)
const value = (key, fallback) => Number(params.get(key) ?? fallback)
const renderer = params.has('gpu') || params.has('compat')
  ? new (await import('three/webgpu')).WebGPURenderer({ antialias: true, forceWebGL: params.has('compat') })
  : new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: params.has('log'), reversedDepthBuffer: params.has('reversed') })
if (renderer.init) await renderer.init()
document.body.appendChild(renderer.domElement)
renderer.toneMapping = THREE.ACESFilmicToneMapping
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .5, 4000)
scene.background = new THREE.Color(0x9db7cd)
const sunDirection = { back: [-.35, .3, -.9], low: [.2, .16, .97] }[params.get('sun')] ?? [.5, .7, .6]
const sun = new THREE.DirectionalLight(0xfff0d8, 3), sky = new THREE.HemisphereLight(0xc4daf0, 0x55606a, 1.6)
sun.position.set(...sunDirection)
scene.add(sun, sky)
const paint = color => new THREE.MeshStandardMaterial({ color, roughness: .8 })
const put = (geometry, material, x, y, z) => {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  scene.add(mesh)
  return mesh
}
const works = params.get('scene') === 'works', stacks = []
let position, target
if (works) {
  // Round brick chimneys of different height and strength.
  put(new THREE.CircleGeometry(1500, 64).rotateX(-Math.PI / 2), paint(0x6d7a55), 0, 0, 0)
  put(new THREE.BoxGeometry(90, 14, 30), paint(0x8a5a48), 0, 7, 0)
  for (const [x, height, width, strength] of [[-34, 46, 2.6, 1], [0, 58, 3.4, .7], [36, 40, 2, .35]]) {
    put(new THREE.CylinderGeometry(width * .62, width, height, 28), paint(0x8f4f3b), x, height / 2, -22)
    stacks.push({ position: [x, height, -22], width, strength })
  }
  ;[position, target] = { deck: [[-20, 62, 10], [-14, 62, -22]], below: [[10, 1.7, 20], [30, 62, -22]] }[params.get('view')] ?? [[10, 30, 190], [70, 62, 0]]
} else {
  // A steamer heading for -X. The air comes from ahead at her own speed.
  put(new THREE.CircleGeometry(3500, 64).rotateX(-Math.PI / 2), paint(0x35505c), 0, 0, 0)
  put(new THREE.BoxGeometry(230, 16, 26), paint(0x23262a), 0, 8, 0)
  put(new THREE.BoxGeometry(140, 9, 22), paint(0xded9cc), 0, 20.5, 0)
  const oval = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true)
  for (let i = 0; i < 4; i++) {
    const x = -48 + i * 31, funnel = put(oval, paint(0xb5743c), x, 34, 0), cap = put(oval, paint(0x1d1c1b), x, 44.5, 0)
    funnel.material.side = cap.material.side = THREE.DoubleSide
    funnel.scale.set(3.75, 18, 3)
    cap.scale.set(3.78, 5, 3.03)
    stacks.push({ position: [x, 47, 0], width: 7.5, depth: 6, strength: [1, .8, .9, .3][i] })
  }
  put(new THREE.CylinderGeometry(.3, .5, 45, 12), paint(0x8a6a45), 85, 45, 0)
  ;[position, target] = {
    deck: [[-48, 52, 27], [-34, 50, 0]], below: [[-24, 26, 10.5], [30, 62, -4]],
    far: [[230, 40, 720], [230, 70, 0]], astern: [[300, 9, 70], [20, 60, 0]], top: [[60, 260, 120], [110, 50, 0]], mouth: [[-60, 55, 12], [-46, 47, 0]]
  }[params.get('view')] ?? [[110, 22, 300], [110, 62, 0]]
}
const wind = [value('wind', works ? 4 : 11), 0, value('cross', works ? 1 : 1.2)]

// The caller owns the optional depth texture and draws the solid scene to it.
const solid = params.has('depth') ? new THREE.RenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) }) : null
const plume = await createStackPlume({
  renderer, stacks, wind, kind: params.get('kind') ?? 'coal', quality: params.get('quality') ?? 'balanced',
  density: value('density', 1), sceneDepth: solid?.depthTexture,
  sun: sunDirection, sunColor: sun.color, sunIntensity: sun.intensity,
  skyColor: sky.color, groundColor: sky.groundColor, skyIntensity: sky.intensity
})
scene.add(plume.object)
camera.position.set(...position)
camera.lookAt(...target)
function resize() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  solid?.setSize(renderer.domElement.width, renderer.domElement.height)
}
addEventListener('resize', resize)
resize()
function frame(seconds) {
  plume.update(seconds, camera)
  if (solid) {
    plume.object.visible = false
    renderer.setRenderTarget(solid)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    plume.object.visible = true
  }
  renderer.render(scene, camera)
  document.body.dataset.ready = 'true'
}
// Handy in the console: hold any second of the plume.
window.plume = { plume, scene, camera, renderer, frame }
renderer.setAnimationLoop(now => {
  frame(params.has('t') ? value('t', 0) : now / 1000)
  if (params.has('t')) renderer.setAnimationLoop(null)
})
