# FireyJS API · 0.2.0

All public factories are named ES module exports. The table lists the smaller import paths. Nothing starts a render loop or opens an audio device on import.

| Import | Exports |
|---|---|
| `fireyjs/fire` | `createFire`, `firePresets`, `palettes`, `qualities`, `fireDebug` |
| `fireyjs/outdoor` | `createOutdoorFire`, `outdoorPresets` |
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

**Await** all scene factories. Standard fire fixtures return a handle with `object`, `preset`, `state`, `set(changes)`, `update(seconds)`, `ignite()`, `extinguish()`, `reset()`, `needsFrame` and `dispose()`. Add `object` to your scene. Positions are local metres, Y points up. `update` receives **absolute, non-negative seconds from the effect's start** and returns a live state object. Start at zero even if a host clock has been running for a while. For a predictable replay after changing controls, reset and replay those changes on the same timeline. The state and typed arrays are reused, so copy values you need to retain.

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

`createFire` creates only the effect. Each port accepts `position`, `width`, `height`, `depth`, `tilt` in XZ per unit rise, `gain` from 0 to 2 and an optional scalar `phase`. Top-level width and height override profile defaults. Default depth follows port width unless a top-level `depth` is set, which also applies to ports set later. The shared light of several `wall` or `gas` ports sits above their middle. The `gas` preset starts with 28 ports and `wall` with nine. Set `capacity` at construction to an integer from 1 to 4096. `setPorts(array)` replaces the active prefix, including the empty array. `portCount` reports its length. Supply `light: false` or `particles: false` when the host handles those features.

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

### Outdoor fires

Open `examples/outdoor.html` in the development server. Choose a scene, scrub to pause or use `?preset=arrow&t=1.24` to frame the impact. The clearing combines a bonfire, a brazier and drifting ash. The example uses balanced quality. Add `&clean` to hide the controls on a paused shot, `&view=close` or `&view=distant` for another camera, and `&quality=preview` for software rendering. The drawing buffer is capped at 960 × 640 in preview, 1920 × 1280 in balanced and 3840 × 2560 in high. The counters include the environment, shadows and any transmission pass.

The example enables soft PCF shadows on the first fire only, using a 256-pixel cube face. The largest stones and trunks cast shadows. Small stone contacts are baked into the procedural ground. The star field, woodland, camera and glow sprites belong to the example. In a host, enable the renderer shadow map and set `effect.light.castShadow` and your receivers explicitly. The light range and intensity have increased since the first outdoor pass. The detailed shed adds a second, dim light for bounce under the eaves. Smoke shading estimates the warm underside from the source power and parcel age. It does not sample the scene shadow map.

```js
import { createOutdoorFire } from 'fireyjs/outdoor'

const wind = [1.2, 0]
const torch = await createOutdoorFire({
  renderer, preset: 'torch', seed: 479, wind,
  carry(t, out) {
    out.set(.6 * Math.sin(2 * t), .91 + .04 * Math.sin(8 * t), 0)
  }
})
scene.add(torch.object)
torch.update(84 / 24)
torch.update(17 / 24) // jump back to frame 17
// When finished, call torch.dispose()
```

The typed entry exports `createOutdoorFire` and `outdoorPresets`. This handle has its own timeline. Call `update(seconds)` with absolute non-negative seconds in any order. The returned state is reused. Read `time`, relative `power`, remaining `fuel` for the bonfire and coal beds, and `settled` for the detailed log supports. The group contains the child `fire` and its point `light`. The top-level effect owns both. Use an integer seed and the same inputs for repeatable frames.

Wind is a live pair of local X and Z velocities in m/s. For animated weather, fill the pair for the requested frame before updating. This path treats that sample as steady over each parcel's flight. The torch additionally samples its path 90 ms earlier to estimate relative air velocity. Write the base position into the supplied vector from time alone. Moving a parent moves the whole effect without adding relative wind.

| Preset | Timeline in local metres and seconds |
|---|---|
| `torch` | Starts alight. The default carry path swings and bobs. Supply `carry` for a tracked path. |
| `brazier` | A three-legged open iron basket ignites at zero and keeps burning. |
| `bonfire` (default) | Two supports give way as the logs shrink. By 18 s only the bed glows. It cools to dark at 47 s. |
| `arrow` | Launches at X = −7.2 m. The head embeds at X = 0 on the Y = 0 plane at 1.2 s. The wake separates and a shower leaves the contact. This is a fixed trajectory. |
| `thatch` | One bundle on the front pitch lights a 40-cell neighbour network. The ends retreat uphill, exposing battens and rafters. The ridge, rear pitch and frame stay in place. Pale smoke and firebrands follow their emission positions. |
| `embers` | A hot bed releases tumbling ash and glowing fragments into the wind. |
| `charcoal` | Start directly on the spent bed. Both coal presets cool over 46 s. |

Choose `quality` from `preview`, `balanced` (default) and `high`. Set `far: true` at construction for simplified hardware, preview fire sampling and fewer particles. The distant roof combines four rows per column and the distant log pile shrinks as a unit. `heatHaze: true` adds a moving, procedurally textured transmission mesh above the light. It needs visible opaque detail behind it and can redraw the opaque scene. Far models omit it. All outdoor surface maps are procedural.

#### Outdoor costs

Measured on Linux x86-64, AMD EPYC 9V74, Chromium 156 with ANGLE SwiftShader, Three.js 0.185.1 and antialiased WebGL 2. At 1.7 m eye height, `?preset=night&t=10.456&clean` submitted 633,052 triangles in 66 draws at 1280 × 720. At 864 × 486, preview submitted 409,396 in 66 draws, the far model 128,628 in 25, and balanced with haze 1,131,526 in 110. These include the clearing. Each point shadow can submit its casters in six directions.

The table isolates each effect at 180 × 180 without shadows or haze. We subtracted the ground plane's two triangles and single draw. The camera was 3 m away in Z (4.8 m for the shed). We used seed 6138 and wind [2,0] at 2.1 s, except for the arrow at 1.2 s and bonfire at 10 s. Counts vary with particle visibility. Build is the median of three wall-clock measurements around the awaited factory, disposing between runs. It includes CPU geometry and procedural maps. Shader compilation, first upload and rendering happen later. These measurements do not predict frame rate on a GPU.

| Effect | Balanced triangles | Draws | Build ms | Far triangles | Draws | Build ms |
|---|---:|---:|---:|---:|---:|---:|
| Torch | 18,542 | 8 | 189.7 | 56 | 2 | 87.6 |
| Brazier | 128,540 | 13 | 175.3 | 896 | 4 | 80.5 |
| Bonfire | 128,206 | 12 | 136.5 | 644 | 3 | 43.8 |
| Arrow | 452 | 9 | 49.4 | 128 | 5 | 52.3 |
| Thatch | 47,956 | 12 | 105.7 | 4,264 | 10 | 56.6 |
| Embers | 116,288 | 12 | 149.7 | 678 | 4 | 1.6 |
| Charcoal | 115,830 | 10 | 130.0 | 612 | 2 | 1.2 |

Wood ports with `coldStart: true` preheat for 66 ms and build to full power over the first 0.69 s. The fixture bed starts glowing before the flame rises. Early smoke parcels stretch along the draft and cannot predate ignition.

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

The host passes absolute `time` or `signals.time`. The adapter can also accumulate a delta in a context without either clock. `readFireWeather` accepts `windSpeed` and `windDir` as an XZ vector or angle in radians. Calm replaces prior wind, including the wind set at construction. The strongest of rain, wetness and snow feeds area rain or thermal cooling. Areas, lava and metalwork keep their own `rain` or `cooling` as the floor and return to it in dry weather. Water level is an opt-in observation. Set `weather: false` for manual control. Disposal clears the signals and releases the owned effect unless `disposeEffect: false` was selected.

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

## Fluid fire

Use `fireyjs/flow` for the typed entry point. The same factories are exported at the root. This option needs a Three.js WebGLRenderer with WebGL 2 and EXT_color_buffer_float. The existing WebGPU materials share a limited straight-line fragment kernel translator. It does not cover multiple render targets, pressure feedback or this depth compositor. There is no WebGPU solver or silent fallback. The other scene paths keep their original backends.

```js
import { Vector3 } from 'three'
import { createFluidFire, createFluidView, createIgnition, bakeFluid, playFluid } from 'fireyjs/flow'

const domain = { origin: new Vector3(-2, 0, -2), edge: 4 }
const fire = createFluidFire(renderer, {
  ...domain, seed: 47, quality: 'medium', wind: new Vector3(.3, 0, 0),
  sources: [{ center: [.45, .15, .55], radius: .09, power: 1 }],
  obstacles: [{ center: [.5, .31, .5], half: [.11, .03, .15] }]
})
scene.add(fire.light)
fire.light.position.set(0, .9, 0)
const view = createFluidView(renderer, fire, domain)
await Promise.all([fire.compile(), view.compile(scene, camera)])

function frame(secondsSinceLastFrame) {
  fire.update(secondsSinceLastFrame)
  view.render(scene, camera)
}
// On teardown
// view.dispose()
// fire.dispose()
```

The domain begins at world-space `origin` (default zero). Its width and depth are `edge` (default 1). Its height is `edge * fire.h / fire.n`, so cells remain isotropic and coordinates can exceed 1 on Y. Shape coordinates, radii, half extents and ignition reach are fractions of that edge. Use boxes or spheres. Give thin box obstacles at least one cell of thickness. Solids use cell centres. A sphere or obstacle too small to cover a centre takes the cell at its own centre. Mesh obstacles use triangle/voxel intersection at construction and cover the surface only. Pass individual static Mesh objects with triangle BufferGeometry. Skinning, instances, displacement and moving solids are unsupported. Leave open cells around emitters. Set source `power` and `smoke` from zero to one (defaults 1 and 0). Wind is a mutable acceleration bias in domain widths per second squared. The optional `cooling` fraction in [0, 1] removes heat per tick before combustion, in addition to the small baseline loss. Its default is 0.049. The tree uses 0.087 to shorten the flame above the canopy.

The optional source field `jet: [x,z]` applies horizontal momentum inside the source. Components range from −1 to 1 and are quantized to seven steps either side of zero. Overlapping jets use the last specified jet. Set `gusts` on the solver to a nonnegative acceleration amplitude (default zero). The steady X bias is 0.028. The vehicle uses 0.42 gusts and the other studies use 0.235. Aloft, the soot receives extra drift in the horizontal wind direction. A seeded feed pulse near 1.38 Hz drives the injected fuel and the smoothed point light. These signals follow simulation time, including replay.

```js
const spread = createIgnition(hostMesh, [
  { position: [0, .1, 0], temperature: 2, fuel: 8 },
  { position: [0, .35, 0], threshold: .6, fuel: 12, radius: .06 }
], { ...domain, reach: .15 })
const active = createFluidFire(renderer, { ...domain, spread })
```

Supply points sampled on the host in its local frame. Their world positions are frozen at creation. Initial heat defaults to zero. A burning neighbour contributes heat per second weighted by one minus distance divided by reach. Threshold defaults to 1, fuel to 12 seconds, radius to .055 and reach to .12. The graph uses proximity, so points across a narrow gap can ignite. Heat is a graph state independent of gas temperature. Inspect `spread.points` for heat, remaining fuel and power. Each solver owns its spread clock.

### Simulation and playback

The fixed step is 1/30 s. Each update runs all elapsed steps. Clamp long pauses in the application if real time can slip. A semi-Lagrangian backtrace predicts velocity and three scalars. A reverse sample corrects scalar transport with MacCormack and clamps it to the eight original donor cells. Curl confinement, buoyancy, drag, wind and source agitation act before projection. A half-grid solve on each axis keeps pressure between steps. Divergence is averaged over eight fine cells and rescaled for the coarse spacing. The coarse pressure is interpolated back and relaxed twice at full resolution. Projection blocks inward velocity on solid faces.

The raster solver keeps z slices in rectangular sheets for simultaneous velocity, gas and two coordinate outputs in one draw. Per-layer rendering would require up to 160 draw submissions per full pass. No layer-versus-atlas speed comparison was made. Integer neighbours use texelFetch and interpolation uses two explicit LOD-zero samples. A native 3D texture stores periodic curl detail. The coordinate fields travel with the flow, resetting alternately every twelve ticks when their blend weight is zero. The reaction consumes fuel, heats gas and produces soot. Cooling and soot decay continue above the source. This collocated grid is dissipative. Advection and projection are approximate and do not guarantee global mass conservation. Thin diagonal barriers and under-resolved vents need inspection.

`reset()` clears history. Live `seek(seconds)` replays from zero for backwards jumps. Repeatability assumes the same device, seed, unchanged inputs and renderer state. For scrubbing or repeated shots, bake offline from the current state.

```js
fire.seek(2)
const clip = bakeFluid(renderer, fire, 90, 2)
const player = playFluid(clip, { loop: true })
const playback = createFluidView(renderer, player, domain)
player.seek(1.25)
playback.render(scene, camera)
// Replace the live light with player.light at the same position for playback.
// Dispose playback and player separately when done.
```

Capture advances the live solver by (count − 1) × stride steps. It synchronously reads two quantized channels per voxel plus a brightness value per frame. Default stride 2 gives 15 fps. Retain the returned typed arrays and metadata. The player uploads one atlas per frame change, reuses its buffer, holds the final frame by default and wraps in loop mode. There is no seam blending or fluid simulation on playback. Choose matching endpoints. Clips omit velocity, fuel and flowing detail coordinates. Playback retains the baked heat and soot, with smoother edges than live rendering. It cannot resume simulation. Legacy square clips infer missing height from the width. Check available memory before baking long clips, particularly at high quality.

The view renders the opaque scene into a linear colour and depth target. Use a standard perspective camera and conventional depth, full viewport, no XR or logarithmic depth. Marching stops softly at the reconstructed surface. A stable substep jitter and four depth-weighted taps reconstruct half resolution. Emission samples the Wien approximation to blackbody radiance at 650, 550 and 450 nm. The temperature front maps to 1290–2630 K for shading. These are artistic calibration points. The solver transports normalized heat. Beer–Lambert attenuation integrates flame and soot along the same ray. A per-channel exposure curve compresses the integrated radiance before composition with the unexposed background. This lets a dense hot region cover the sky while leaving the night dark. The alpha channel of the existing curl texture carries a fine scalar field. Both curl and scalar detail follow the same velocity-advected coordinates, with less vertical stretching in fast updrafts. A separate lighting pass integrates eight samples toward the flame and sky at quarter xy resolution, preserving z slices. The march samples this field with a dynamic iteration bound. The view adds a wide separable bloom. The lab uses the coarsest lighting mip to modulate three moving shadow-casting spot samples and the point light. The standalone point light follows the smoothed fuel feed. Add it and position it explicitly. The vehicle uses a second camera below the road, hiding that surface for the reflection. The reflected scene and gas share the main lighting field and the road selects blurred reflection mips according to wetness.

Two optional view controls affect shading only. Pass `smokeHeight` to `createFluidView` in domain widths above the base. This sets the centre of a soft, locally distorted transition to soot. Without it, smoke depends on the transported soot and temperature alone. The vehicle, house and tree use 0.415, 0.66 and 0.78 respectively. Set `view.growth` between 0 and 1 to reveal the initial front (default 1). The studies ramp from 0.08 to 1 over 1.65 seconds for the car, 1.3 for the house and 0.65 for the oak. When seeking or playing a clip, set this value from the playback clock. Live views use the fixed-step simulation age and transported folds to dilute the leading soot. Clips retain the reduced soot injected during ignition but omit live coordinate maps and their view-dependent breakup.

The solver option `ignitionDuration` sets the initial spread time in seconds. Zero (default) starts all vents together. The vehicle, house and tree use 1.54, 1.04 and 0.48 seconds respectively. A positive duration delays fuel and jet momentum in seeded patches across each opening. Crosswise shear and extra cooling aloft weaken the starting vortex during that interval. This runs inside the existing reaction pass. A rewind starts the same sequence again. This global startup interval is independent of later mesh ignition.

The march samples a broad curl field and adds a finer octave at the edges, using the same two transported maps. The fine octave costs two additional 3D reads where active. Dilute smoke gets more displacement than the hot core. The light pass attenuates incident firelight and skylight separately. There is no new render target or pass.

### Startup diagnostics

Use `?compile` by itself for the vehicle, or append `&compile` to any study below. The lab presents controls and a progress message before warming programs. Three.js compileAsync polls KHR_parallel_shader_compile when available. Diagnostics measure wall time from program creation to observed link completion on the local context, including driver and scheduling delays. Without the extension, diagnostics explicitly check link status synchronously. Results overlap when compiled concurrently. Numbers are neither GPU draw times nor a measure of driver cache misses. The first draw can create extra depth and material variants. The lab sets `document.body.dataset.ready` to `true` after submitting that draw. A ready page has not necessarily finished its first simulation step.

### Lab and cost

Append a query to the lab root. Append `&bench&width=320&height=240` to print the WebGL renderer string, grid dimensions, drawing buffer size and synchronized wall milliseconds per frame, or omit dimensions for window resolution. After a four-step warmup and a readback fence, the page measures twenty frames with one simulation step each. The final fence is included. Use `&bench=3` for a short software run. The optional frame count is capped at 120 and defaults to 20. This samples early fire and does not represent a fully burning crown. When EXT_disjoint_timer_query_webgl2 is available, a GPU query brackets the measured frames of the complete study, including simulation, shadows, geometry and postprocessing. Invalid, missing and timed-out query results are shown as unmeasured. Use `window.fluid.measurement` to read the result in automation.

| Study | Low | Medium | High |
| --- | --- | --- | --- |
| Vehicle | `?fluid=vehicle&quality=low` | `?fluid=vehicle&quality=medium` | `?fluid=vehicle&quality=high` |
| House | `?fluid=house&quality=low` | `?fluid=house&quality=medium` | `?fluid=house&quality=high` |
| Tree | `?fluid=tree&quality=low` | `?fluid=tree&quality=medium` | `?fluid=tree&quality=high` |

| Level | Grid | Atlas | Coarse + fine pressure iterations | Draws per step | Samples per width | Solver GPU MiB | Clip KiB/frame |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Preview | 24 × 36 × 24 | 144 × 144 | 6 + 2 | 15 | 56 | 2.08 | 40.5 |
| Low | 64 × 96 × 64 | 512 × 768 | 8 + 2 | 17 | 96 | 39.38 | 768 |
| Medium | 96 × 160 × 96 | 1152 × 1280 | 8 + 2 | 17 | 128 | 147.66 | 2880 |
| High | 160 × 256 × 160 | 2560 × 2560 | 10 + 2 | 19 | 176 | 656.25 | 12800 |

Preview is available explicitly as `quality=preview` for small software checks. Low is the default. Estimated solver storage is 105 bytes per fine cell. Twelve RGBA16F attachments use 96 bytes, two R16F pressure buffers use 4, the RGBA8 mask uses 4 and the eighth-sized coarse attachments contribute 1. Add 4 CPU bytes per cell for the mask, doubled with spread. The view adds approximately 14.45 bytes per output pixel for colour, depth, half-resolution gas and bloom surfaces, 128 KiB for the curl texture and about 0.67 GPU bytes per fine cell for lighting including mips (2.67 on preview). This excludes geometry, shadows, driver overhead, framebuffer and additional reflection surfaces. A normal view adds five screen-space draws plus the scene and shadows. The vehicle adds a second view at one third linear size with four screen-space draws and reuses lighting and shadows.

Clip sizes exclude four bytes of light per frame and metadata. Playback uses a single RGBA8 atlas on CPU and GPU. Baking adds a temporary RGBA8 target and readback buffer. Ninety high frames alone need 1125 MiB. Prefer short clips at lower resolution.

### Software checks

The benchmark readout was checked with Chromium on ANGLE Mesa llvmpipe (LLVM 19.1.7), a shared CPU after the captures finished. At 320 × 240, low grid, `&bench=3`, one run measured 670.0 ms/frame for the vehicle, 528.8 for the house and 496.8 for the tree. These short wall times verify the measurement path only. At 320 × 240 with high, manual mode and compile diagnostics, the three pages reached ready in 5.10, 3.37 and 2.19 seconds respectively on llvmpipe. These measurements include setup and shader cache effects. The owner measured 5.56 ms/frame at 1280 × 720 on high with a laptop RTX 3080 and D3D11 before the rendering changes. To check the revised 11 ms target use `?fluid=vehicle&quality=high&width=1280&height=720&bench` and repeat for house and tree. The new hardware timings and startup latency are unmeasured.

The earlier high startup check used the built lab, Chromium with ANGLE Vulkan SwiftShader (Subzero), 320 × 240, `&compile&manual` and a shared cloud CPU. KHR_parallel_shader_compile was unavailable. The table shows one run with synchronous link checks. Ready time includes navigation, setup, allocating and clearing targets, and submitting the first view. Another render ran concurrently.

| Study | Programs observed | March link ms | Slowest link ms | Navigation to ready s |
| --- | ---: | ---: | ---: | ---: |
| Vehicle | 29 | 20.4 | 200.5 | 19.89 |
| House | 24 | 25.2 | 131.1 | 11.10 |
| Tree | 23 | 15.5 | 128.7 | 16.26 |

A separate pass at the same viewport used the three high URLs above with automatic playback and no diagnostics. From navigation start to the ready attribute, Chromium reported 3.98 s for the vehicle, 6.13 s for the house and 5.38 s for the tree. The observation came from a page mutation observer. Neither test runs the Windows D3D11 compiler.

For a short software cost check, use `?fluid=vehicle&quality=low&manual&width=320&height=240`. In the browser console, run the snippet once after the page is ready. This reduced check forces completion after every frame and measures the early plume. The lab benchmark above is preferable for hardware measurements.

```js
const { r, draw } = window.fluid
const gl = r.getContext()
const pixel = new Uint8Array(4)
const times = []
for (let i = 0; i < 4; i++) {
  const start = performance.now()
  draw(1)
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  times.push(performance.now() - start)
}
console.log(times.slice(1))
```

| Vehicle grid | Three synchronized wall times, ms | Median, ms |
| --- | --- | ---: |
| Low | 7798, 7232, 8383 | 7798 |
| Medium | 10816, 9018, 7870 | 9018 |
| High | 26839, 23623, 25096 | 25096 |

These measurements include shadows, reflection, scene rendering, the solver, the volume and a blocking read on SwiftShader during other capture work. The CPU was shared and the sample is small. They cannot establish GPU performance. The revised 11 ms high target on RTX 3080 laptop hardware, D3D11 startup, mature-fire frame cost, hardware timer results, peak memory and bake throughput are unverified.
