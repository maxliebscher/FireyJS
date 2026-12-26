# FireyJS API · 0.2.0

All public factories are named ES module exports. The table lists the smaller import paths. Nothing starts a render loop or opens an audio device on import.

| Import | Exports |
|---|---|
| `fireyjs/fire` | `createFire`, `firePresets`, `palettes`, `qualities`, `fireDebug` |
| `fireyjs/fixtures` | `createFireFixture`, `fixtureNames` |
| `fireyjs/propulsion` | `createThruster`, `thrusterNames` |
| `fireyjs/spread` · `fireyjs/area` | `createFireFront` · `createFireArea` |
| `fireyjs/chimney` · `fireyjs/stack` | `createChimneySmoke` · `createStackPlume`, `stackKinds` |
| `fireyjs/thermal` | `createThermalBody`, `createThermalStrip`, `sampleThermalColor`, `sampleThermalStateColor` |
| `fireyjs/metalwork` | `createMetalwork`, `metalworkNames` |
| `fireyjs/volcanic` | `createLava`, `createAshFlow` |
| `fireyjs/sound` | `prepareFireSound`, `createFireSound`, `renderFireSound` |
| `fireyjs/host` | `createFireModule`, `fireSignalKeys`, `readFireWeather` |

## The render contract

Use one copy of Three.js. The declared peer range is `>=0.185.1 <0.189`. Tests use 0.185.1. Pass a `WebGLRenderer` or an initialized `WebGPURenderer`. When using the latter, call `await renderer.init()` first so the backend is known. The default materials when no renderer is supplied target classic WebGL. For consistent output, composite in a scene-linear HDR target and apply one display transform. A classic `WebGLRenderer` drawing straight to an sRGB canvas maps each transparent layer separately. FireyJS estimates the brightness of a stack of similar slices before mapping to that canvas. This fallback preserves colour in thin flames but can differ from HDR blending over bright backgrounds. Fixtures benefit from environment light. The demo lens, dusk sky and cameras belong to the viewer.

Keep the relative module assets when you bundle the library. Hearth materials load `src/charcoal.webp`, metal fixtures use `src/steel.webp` and the optional audio worklet loads `src/acoustics.js`. A build tool must preserve `new URL(path, import.meta.url)` references or emit their targets. Serve the result over HTTP on loopback or HTTPS. Only fetch assets from a source that permits texture readback. The wood geometry samples its own charcoal map once to line up deeper cracks with the shader.

**Await** all scene factories. Each returns a handle with `object`, `preset`, `state`, `set(changes)`, `update(seconds)`, `ignite()`, `extinguish()`, `reset()`, `needsFrame` and `dispose()`. Add `object` to your scene. Positions are local metres, Y points up. `update` receives **absolute, non-negative seconds from the effect's start** and returns a live state object. Start at zero even if a host clock has been running for a while. For a predictable replay after changing controls, reset and replay those changes on the same timeline. The state and typed arrays are reused, so copy values you need to retain.

After a control edit, schedule one update and render. Continue while `needsFrame` is true or the host camera, lighting or scene changes. On removal call `dispose()` once. It detaches the group and releases owned geometry, materials and texture references. The scene, renderer, clock, supplied audio context and external terrain remain yours.

### Flame ports

```js
import { createFire } from 'fireyjs/fire'

const line = await createFire({
  renderer, preset: 'torch', seed: 479, quality: 'balanced', capacity: 8,
  ports: [
    { position: [-0.28, 0, 0], height: 0.62, width: 0.3 },
    { position: [ 0.28, 0, 0], height: 0.45, width: 0.2, tilt: [0.09, 0] }
  ]
})
scene.add(line.object)
line.set({ wind: [1.2, 0], palette: 'copper', intensity: 0.8 })
line.update(0)
```

`createFire` creates only the effect. Each port accepts `position`, `width`, `height`, `depth`, `tilt` in XZ per unit rise, `gain` from 0 to 2 and an optional scalar `phase`. Top-level width and height override profile defaults. Default depth follows port width. The `gas` preset starts with 28 ports and `wall` with nine. Set `capacity` at construction to an integer from 1 to 4096. `setPorts(array)` replaces the active prefix, including the empty array. `portCount` reports its length. Supply `light: false` or `particles: false` when the host handles those features.

`set` accepts `intensity`, `smoke` and `sparks` from 0 to 2, `wind: [x,z]`, `palette`, `debug` and normalized `pressure`. Particle controls scale a preset's existing pools. `burst(time, strength)` emits a short accent on a source with sparks. It defaults to the current effect time and full strength. Pass a strength in [0,1]. For the low, bouncing scale of a hammer blow, create a spark source with `sparkPattern: 'scale'`. The ignition fixture uses `sparkPattern: 'electrode'` to emit from the two metal tips. `initialBurst: false` lets a host schedule individual contacts. `light` is the optional local point source. `profile` describes the default envelope. Use `profile.sound` to select the corresponding synthesizer profile for a flame. `state.power` includes the ignition and extinction envelope. `state.windX` and `state.windZ` hold mean shear. A wood source with particles reports the latest break in `state.fracture`. Compare its `slot` before triggering a sound. The object belongs to a reused pool, so store just the slot number.

| Emitter family | Preset IDs |
|---|---|
| Ignition and wick | `spark`, `match`, `lighter`, `candle`, `lamp` |
| Hearth and hardware | `torch`, `sconce`, `campfire`, `barrel`, `brazier`, `stove`, `embers` |
| Burners | `gas`, `balloon` |
| Large and fantasy | `wall`, `forest`, `city`, `dragon`, `magic` |
| Workshop | `forge`, `weld` |
| Propulsion | `afterburner`, `methalox`, `vacuum`, `hall` |

The 14 named ramps are `flame`, `gas`, `copper`, `sodium`, `lithium`, `potassium`, `strontium`, `boron`, `jet`, `methane`, `vacuum`, `xenon`, `arc` and `wisp`. Each holds scene-linear `edge`, `body` and `core` colours plus a light colour. These are authored visual references. Diagnostics include `final`, `density`, `heat`, `flow`, `sheet`, `slices` and `particles`. Their meaning is kernel-specific. The viewer adds raw, bloom and luminance views after rendering.

A fire is normally live on creation. Use `coldStart: true` on a flame or thruster to set the ignition clock to zero. This also applies after `reset()`. The gas ring catches in both directions from the electrode. The wall lights from the middle. If the supply closes during ignition, unlit ports stay dark. On these multi-port sources, `state.frontAge` is the ignition travel time in seconds, held at cutoff and capped at 1. Sparks, glowing coals and the welding arc have their own onset. `repeat: true` cycles the valve on `balloon` or `dragon`. During a cut, `state.valve` can reach zero while `state.power` still includes fuel in flight.

`state.radiance` is a relative light multiplier. Hearth fires also expose a reusable `state.center` in fractions of the port dimensions. Use it to move a secondary light. `state.draftX/Z` describe the local draft and `state.aloftX/Z` the older air higher in the column. Wind changes are sampled on `update`. Backwards seeks discard the recorded wind changes. To reproduce a gust, replay the controls from the same clock.

### Optional depth input

For close contact with logs, grates or roofs, supply `sceneDepth` to `createFire`, `createFireFixture`, `createFireArea`, `createAshFlow` or the flame inside `createMetalwork`. Use a separate, resolved Three.js `DepthTexture` of the opaque scene with the same camera, full viewport, pixel dimensions and standard depth convention. Exclude the volumes, glass and particles. Refresh the texture before drawing the effect whenever the projection, camera or occluders change. The caller owns the texture. Sampling the current draw attachment is invalid.

With this input the shader integrates from the volume entry to the nearer of the opaque receiver and the volume exit. Without it, the normal depth test clips individual slices. The latter works in a single scene pass. Thrusters accept a world-space ground plane instead. The lab uses the clipped ray path on compatible studies at balanced and high quality. The pyroclastic current also uses it in preview to preserve terrain contact. `?slabs` forces the slice path for comparison.

### Fixtures and fuel

`createFireFixture({ renderer, preset, burnRate, repeat })` includes the hardware, a local `mount` and the child `fire`. The 17 presets are `campfire`, `embers`, `brazier`, `barrel`, `torch`, `sconce`, `stove`, `spark`, `match`, `lighter`, `candle`, `lamp`, `gas`, `balloon`, `wall`, `dragon` and `magic`. The default `burnRate: 0` holds the fuel for continuous use. Set it between 0 and 40, with 1 advancing one second of thermal time per second. Match, candle, campfire, embers, bowl, barrel and stove expose `state.thermal`. Inspect `state.fuel` and `state.glow` as the wick or timber recedes. On log beds `state.settled` counts the supports that have given way, from 0 to 2. Compare the count on successive forward updates for a contact cue. Relighting exhausted fuel starts a new charge. The lab opts into `repeat` for ignition sparks, balloon pulses and dragon breath.

### Chimney smoke

```js
import { createChimneySmoke } from 'fireyjs/chimney'

const smoke = await createChimneySmoke({
  renderer, wind: [0.8, 0, 0.3],
  flues: [{ position: [2, 11.3, 0], width: 0.45, strength: 0.7 }]
})
scene.add(smoke.object)
smoke.update(elapsedSeconds, camera)
```

For houses whose hearth stays out of sight. `position` is the mouth of the flue in metres, `width` its clear width and `strength` the amount of smoke in 0–4. All flues share one draw with `puffs` quads each, 30 by default. Pass the camera to draw the farthest plume first. `rise` is the speed at the outlet and `life` the seconds until a puff has thinned out. `set({ wind, density, tint })` changes the air and the smoke while it runs. `update` accepts any second in any order and gives the same picture for the same one. The smoke is not lit by the scene, so darken `tint` at dusk. `sceneDepth` with `softDistance` softens the contact with roofs as described above. Try [examples/chimney.html](https://github.com/maxliebscher/FireyJS/blob/main/examples/chimney.html).

### Stack plumes

```js
import { createStackPlume } from 'fireyjs/stack'

const plume = await createStackPlume({
  renderer, kind: 'coal', wind: [11, 0, 1],
  stacks: [
    { position: [0, 47, 0], width: 7.5, depth: 6 },
    { position: [31, 47, 0], width: 7.5, depth: 6, strength: 0.4 }
  ],
  sun: sunLight.position.toArray(), sunColor: sunLight.color, sunIntensity: sunLight.intensity,
  skyColor: sky.color, groundColor: sky.groundColor, skyIntensity: sky.intensity
})
scene.add(plume.object)
plume.update(elapsedSeconds, camera)
```

For funnels of ships, factory chimneys and locomotives. The smoke is a marched volume, several hundred metres long in a fresh wind. Use `createChimneySmoke` for roofs full of small flues.

| Option | Meaning |
|---|---|
| `stacks` | `position` is the centre of the mouth in metres. `width` and `depth` are the full axes of the oval, `heading` turns the wide axis about Y in radians, from +X towards +Z. `strength` in 0–4 scales the output of one stack. |
| `kind` | `coal`, `oil` or `steam`. Sets the colour, opacity, light scattering and outlet speed. Steam clears after some seconds, soot only thins out. |
| `wind` | `[x, y, z]` in metres per second in the space of `object`. On a moving vehicle this is the air relative to the vehicle, so a ship at 11 m/s in calm air has 11 m/s from ahead. |
| `density` | 0–4. At 1 the mouth is opaque, whatever its size. |
| `exit`, `rise` | Speed at the mouth in m/s and a factor for how far the plume climbs. |
| `life` | Seconds until the smoke has gone, 45 by default. Times the wind speed this is the length. |
| `tint` | Reflectance of the smoke. |
| `sun`, `sunColor`, `sunIntensity` | Direction towards the sun in world space and its light in Three.js units. |
| `skyColor`, `groundColor`, `skyIntensity` | The same for a hemisphere light. |
| `quality` | `preview`, `balanced` or `high`. Fixed at construction, like `stacks`, `kind`, `seed` and `sceneDepth`. |

`set` accepts all other options. `update` takes any second in any order and gives the same picture for the same one. All stacks share one draw. The camera argument draws the farthest plume first. A new wind bends the whole plume at once, including smoke that is already on its way, so ease larger changes. Attach `object` to a node that follows the course of a ship and leaves out roll and pitch, or the far end will swing with every wave.

Without a depth texture each pixel of the plume is compared with the scene at its mean depth. That is enough for hulls, masts and buildings beside the smoke. Solid parts that stand inside it get a hard edge there. `sceneDepth` ends the march at the surface instead. Render it at the size of the canvas as described above. The shader cost follows the area on screen, so choose `preview` when a camera flies through the smoke. The plume ignores `scene.fog` and casts no shadow. Try [examples/stack.html](https://github.com/maxliebscher/FireyJS/blob/main/examples/stack.html).

### Propulsion

```js
import { createThruster } from 'fireyjs/propulsion'

const jet = await createThruster({
  renderer, preset: 'methalox', hardware: false, throttle: 0.78, pressure: 1
})
nozzleMount.add(jet.object)
jet.set({ throttle: 1, gimbal: [0.04, -0.02], pressure: 0.4 })
```

Local +Y follows the plume. With `hardware: true` the turbine, bell or Hall device occupies negative Y. The lip sits at the origin in neutral pose. `nozzle` shares the gimballed frame with `fire.object`. Use `throttle` in 0–1.35 and `gimbal` in radians about X and Z, clamped to ±0.39. Ambient pressure shapes the shock pattern where applicable. Vacuum expansion and the annular Hall discharge use their own envelopes. On a cold start, the nozzle pressure rises before the steady plume develops. After cutoff, `fire.state.linerHeat` describes residual heat. These controls describe an appearance and exert no thrust on a vehicle.

Use `groundY` at creation to let a horizontal plane stop the exhaust of a single port. For instance, `groundY: 0` clips the visible plume at world Y = 0 even if a parent scales or rotates the nozzle. Omit it for open space. The lab adds ground dust, a test stand and reflected light independently of the library.

## Fire spreading through a scene

```js
import { createFireArea, createFireFront } from 'fireyjs'

const front = createFireFront({
  columns: 32, rows: 24, cellSize: 1.5, seed: 91,
  fuel: (x, z) => Math.abs(x) < 1 ? 0 : 0.84,
  moisture: (x, z) => z > 0 ? 0.21 : 0.07,
  elevation: (x, z) => 0.08 * z,
  radiation: 0.25, emberCapacity: 32, emberRange: 4
})
const area = await createFireArea({
  renderer, front, preset: 'forest', maxPorts: 128,
  wind: [1.6, 0.2], rain: 0.1, flameHeight: (x, z) => z > 0 ? 3 : 4
})
area.ignite(-5, 0, 2.2)
scene.add(area.object)
area.update(1)
const patch = front.sample(-5, 0)
area.quench(-5, 0, 2.5, 1)
```

`createFireFront` is synchronous. Grid data is row-major in XZ with the origin at the centre. Supply arrays or `(x, z, index)` samplers for `fuel`, `fuelRate`, `moisture` and `elevation`. Fuel and moisture are normalized. `heat`, `fuel`, `char`, `smoke` and `moisture` are stable fields that a host can reuse to shade vegetation or buildings. `sample(x,z,out)` also returns `inside` and the grid indices. `ignite` and `quench` use local X, Z, radius in metres and optional strength. `radiation` and `emberCapacity` default to zero. `embers` is a bounded list of source and landing cells plus progress, lifetime, size and heat.

Supply `charThreshold` as a grid or a sampler of normalized damage levels to record structural failures. `front.charredAt[i]` contains the first fixed step time in simulation seconds at which a cell consumes fuel and reaches the threshold. Unreached cells are −1. Quenching preserves the times. Reset clears them. Without a threshold, `charredAt` is `null` and the extra grids are never allocated. The lab uses these timestamps to move damaged trees and place impacts after a seek.

`front.step(deltaSeconds, { wind, rain, radiation })` advances fixed 1/60 s substeps. A single front step accepts 0–120 seconds. `stats` records active and burning cells, fuel consumed and ember count. `reset` restores the starting layers and seed. The field has no mesh or render dependency.

`createFireArea` binds a `forest` or `city` effect to a front. Supply `elevation` at roof level to keep roof fire separate from ground elevation. The grid remains authoritative even if the number of sources exceeds `maxPorts`. Smoke pools spatially across the grid. `state.energy` sums rendered port gains scaled by intensity. `state.centerX` and `state.centerZ` locate their weighted centre in local metres. Set `lights: false` to disable the three pooled lights. `rate` multiplies simulation time. The area splits long advances into steps of at most 120 simulated seconds. By default the area steps its own front. Use `autoStep: false` when the host steps and resets the grid itself. `extinguish` clears heat and airborne ignition while smoke disperses. Only the demo supplies trees, buildings and the interaction surface.

## Heat and material history

`createThermalBody({ material, seed, heat })` is synchronous. `body.step(deltaSeconds, { power, cooling, oxygen })` advances normalized heat, glow, liquid fraction, crust, oxidation, char, fuel and flame where applicable. Materials are `wood`, `wax`, `steel`, `copper` and `basalt`. Initial `fuel`, `char`, `temper` or `crust` can be supplied for compatible materials. Controls are in [0,1]. `body.reset()` restores the original state.

`createThermalStrip({ material: 'steel', cells: 24, heat: 0, conductivity: 0.34 })` exposes a reusable `heat` array. `strip.step(deltaSeconds, power, cooling)` takes scalar or per-cell input. `sampleThermalColor(material, heat, temper, out)` and `sampleThermalStateColor(body.state, out)` return linear RGB in a supplied or new three-component array. Bright emission may exceed 1.

`createMetalwork({ renderer, preset, intensity, cooling })` supplies `forge`, `forging`, `temper`, `weld`, `melt` and `cast`. The tool clock `state.elapsed` pauses with the heat source, while the workpiece cools on `state.time`. `state.progress` describes the current operation. For the hammer it increases as the billet flattens. Read the contact clock from `effect.fire.state.burstAt` on the forging rig and the ignition spark. It reports the most recent discharge in seconds, or `null` before a strike. On a strike, `state.strength` and `state.contactX` report the weight and local horizontal position. A pour reports `state.flow`. Its leading drop travels from the lip to the mould before the copper covers the floor. The mould fills from that first contact and retains the partial fill if the tool pauses. The welding arc leaves its deposited bead at the last contact. The casting and temper studies have finite cycles. Use `reset` to replay them.

`createLava({ renderer, preset: 'lava', scale: 1, heat: 0.95 })` builds a channel. `preset: 'magma'` makes a pool. `set({ intensity, cooling, smoke, sparks })` adjusts thermal input, heat loss and secondary effects. `extinguish(rate = 1)` shuts off the input and cools the surface until the crust settles. A rate of 0 lets the material lose heat passively. Values up to 1 add progressively stronger cooling. `ignite()` restores the previous source settings. The engine allows simultaneous input and heat loss through `set`. The two volcanic surfaces in the viewer use one signed control.

`sample(x,z,out)` returns local surface height `y` and material estimates `heat`, `liquid` and `crust`. The magma chamber exposes `state.upwelling` and both volcanic surfaces expose `state.radiance` for nearby light and audio. Within either mesh, the height query interpolates the actual triangle under the point, including the moving vent lip. The river also returns the skin factor `cap` from 0 to 1. Small shader fissures stay visual.

`createAshFlow({ renderer, path, ground, width, duration, sceneDepth })` follows an ordered array of at least two distinct XYZ points. Supply `ground(x,z)` for terrain contact. Default width is 9 m and duration is 8 s, with a dissipation tail. `state.front` is the current position and `state.progress` is normalized distance along the path. Set `wind` and `smoke` to control the entrained plume. Ground flow follows the authored route. The optional opaque `sceneDepth` texture clips the ash volume and fades dust at solid contacts. The host owns that texture. After `update(t)`, `shadowAt(x,y,z)` returns a local shadow factor from 0 (unshaded) to 1. The factor fades as the current dissipates. The lab uses it to darken terrain vertices beneath the moving plume.

## FeldenEngine

```js
import { createFireFixture, createFireModule } from 'fireyjs'

const effect = await createFireFixture({ renderer, preset: 'sconce' })
const source = createFireModule({ id: 'yard-east', effect, scene })
host.use(source)
// The host calls prepareView and update. Remove the module through the host.
host.unmount(source.id)
```

The adapter implements the synchronous module contract after creation of the asynchronous effect. It accepts `priority`, `cadence`, `kind`, `weather`, `disposeEffect`, `includeWaterLevel`, `signalPrefix`, `heatOf(effect)` and `smokeOf(effect)`. A unique ID gives each source its own `fireyjs.<id>.heat` and `fireyjs.<id>.smoke` aggregates. Get the actual signal names from `source.signalKeys`. If a parent object already owns the effect, omit `scene` only if the host also has no scene, or pass that parent explicitly.

The host passes absolute `time` or `signals.time`. The adapter can also accumulate a delta in a context without either clock. `readFireWeather` accepts `windSpeed` and `windDir` as an XZ vector or angle in radians. A change to calm resets prior wind. The strongest of rain, wetness and snow feeds area rain or thermal cooling. Water level is an opt-in observation. Set `weather: false` for manual control. Disposal clears the signals and releases the owned effect unless `disposeEffect: false` was selected.

## Sound

```js
import { prepareFireSound, createFireSound, renderFireSound } from 'fireyjs/sound'

// Run in response to a user gesture and reuse the host audio context.
await Promise.all([context.resume(), prepareFireSound(context)])
const sound = createFireSound({ context, profile: 'wood', seed: 91 })
sound.set({ intensity: 0.7, wind: 0.3, drive: 1.1, distance: 4, pan: -0.2 })
sound.burst(0.65)

// When the fire is doused, drop the bed but let the steam finish.
function douse() {
  sound.set({ intensity: 0 })
  sound.burst(0.72, -0.15, 'quench')
}

// On removal call sound.dispose().

const [left, right] = renderFireSound({
  profile: 'forge', seed: 91, duration: 2, sampleRate: 48000,
  bursts: [{ time: 0.56, strength: 0.94 }]
})
```

Profiles include `wood`, `embers`, `stove`, `torch`, `sconce`, `barrel`, `brazier`, `wick`, `match`, `lighter`, `oil`, `gas`, `blast`, `wild`, `city`, `wall`, `dragon`, `magic`, `arc`, `forge`, `smelt`, `pour`, `lava`, `magma`, `pyroclastic`, `afterburner`, `methalox`, `vacuum` and `hall`. Space profiles represent structure-borne resonance. Live sources accept a custom `destination` and fade between profiles. The host owns audio permission and context lifetime. Wind, intensity and gain are normalized. Pan spans −1 to +1. Offline output is a pair of seeded `Float32Array` channels. `loop: true` overlaps the ends and shortens the buffer by the fade length.

`drive` is a live input from 0 to 2 with a default of 1. Feed the pressure variation from `fire.state.radiance` to the worklet. Use `sound.clearBursts()` after seeking to drop transients that belong to a different instant. For a hard scene cut use `sound.dispose(true)`. The regular `dispose()` fades the source.

Call `prepareFireSound(context)` once before making a voice. It resolves to `true` if the audio thread can run the continuous generator. `sound.streaming` reports this for the player. When worklets are unavailable or preparation is omitted the player uses a crossfaded synthesized buffer. The context remains under the host's control. For offline use, `renderFireSound` needs no browser or audio device.

`sound.burst(strength, pan, cue)` and offline `bursts` use the same event generator. Strength is between 0 and 1. The default `impact` follows the fire intensity. A mechanical or suppression cue can still play with the flame out. The master gain always applies.

| Cue | Character |
|---|---|
| `impact` | Short wood fracture, steel strike on `forge`, or a pressure pulse for other profiles |
| `collapse` | A trunk hitting the ground, or masonry and roof tiles for `city` |
| `spark` | Electrical discharge with a short ceramic resonance, audible without an arc bed |
| `match`, `flint` | Friction followed by a brief flare, or a wheel and catch |
| `valve`, `latch` | Gas admission with a click, or a closing mechanism |
| `breath`, `quench`, `catch` | Air across a wick, water on hot fuel, or the rush as fuel lights |

Every sound is synthesized at runtime or rendered from the same functions for the film. There are no third-party recordings or sampled room responses.
