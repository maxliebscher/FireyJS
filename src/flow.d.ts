import type { Vector3, Object3D, Mesh, Texture, WebGLRenderer, PerspectiveCamera, Scene, PointLight } from 'three'
type XYZ = [number, number, number]
type Shape = {center:XYZ} & ({half:XYZ} | {radius:number})
type Source = Shape & {power?:number, smoke?:number, jet?:[number,number]}
type Quality = 'preview'|'low'|'medium'|'high'
export const fluidLevels: Record<Quality,[number,number,number,number,number]>
interface Clock {
  update(seconds:number):void
  seek(seconds:number):void
  dispose():void
}
interface Volume extends Clock {
  readonly texture:Texture
  light:PointLight
  h:number
  rows:number
  n:number
  size:number
  samples:number
}
interface Live extends Volume {
  compile():Promise<unknown[]>
  reset():void
  readonly coordA:Texture
  readonly coordB:Texture
  readonly blend:number
  readonly age:number
}
interface Clip {
  frames:Uint8Array
  brightness:Float32Array
  fps:number
  size:number
  samples:number
  h:number
  rows:number
  n:number
}
interface Domain { origin?:Vector3, edge?:number }
interface Ignition {
  points:Array<{center:XYZ, heat:number, threshold:number, fuel:number, power:number, radius:number}>
  step(dt:number):void
  reset():void
}
export function createIgnition(mesh:Object3D,samples:Array<{position:XYZ,temperature?:number,threshold?:number,fuel?:number,radius?:number}>,options?:Domain & {reach?:number}):Ignition
export function createFluidFire(renderer:WebGLRenderer,options?:Domain & {
  quality?:Quality,seed?:number,cooling?:number,wind?:Vector3,gusts?:number,ignitionDuration?:number,sources?:Source[],obstacles?:(Shape|Mesh)[],spread?:Ignition
}):Live
export function createFluidView(renderer:WebGLRenderer,fire:Volume,options?:Domain & {smokeHeight?:number}):{
  growth:number
  readonly irradiance:Texture
  compile(scene?:Scene,camera?:PerspectiveCamera,mirror?:boolean):Promise<void>
  render(scene:Scene,camera:PerspectiveCamera,reuseLight?:boolean):void
  dispose():void
}
export function bakeFluid(renderer:WebGLRenderer,fire:Live,count:number,stride?:number):Clip
export function playFluid(clip:Clip,options?:{loop?:boolean}):Volume
