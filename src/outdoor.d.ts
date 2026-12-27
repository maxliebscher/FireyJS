import type { Group, PointLight, Vector3, WebGLRenderer } from 'three'
import type { WebGPURenderer } from 'three/webgpu'

export type OutdoorPreset = 'torch'|'brazier'|'bonfire'|'arrow'|'thatch'|'embers'|'charcoal'
export const outdoorPresets: readonly OutdoorPreset[]
export interface OutdoorOptions {
  renderer?: WebGLRenderer|WebGPURenderer
  preset?: OutdoorPreset
  seed?: number
  quality?: 'preview'|'balanced'|'high'
  wind?: [number,number]
  far?: boolean
  heatHaze?: boolean
  /** Write the local position of the torch base in metres at the supplied time. */
  carry?: (seconds:number,out:Vector3)=>void
}
export interface OutdoorState {
  readonly time:number
  readonly power:number
  readonly fuel:number
  readonly settled:number
}
export interface OutdoorFire {
  readonly preset:OutdoorPreset
  readonly object:Group
  readonly light:PointLight
  readonly state:OutdoorState
  readonly fire:{readonly object:Group,readonly state:{readonly power:number,readonly draftX:number,readonly draftZ:number}}
  update(seconds:number):OutdoorState
  dispose():void
}
export function createOutdoorFire(options?:OutdoorOptions):Promise<OutdoorFire>
