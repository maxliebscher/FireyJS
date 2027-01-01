# Reading the fire

The first shape to judge is the silhouette. At a distance, a forest fire should have a moving leading edge and a darker spent interior. Close to a candle, the unlit gap at the base, the blue foot and the changing tip carry the shot. Noise has a job only when it helps describe one of those shapes.

## Light and participating media

- Sébastien Hillaire’s [SIGGRAPH course on volumetric lighting](https://www.advances.realtimerendering.com/s2015/index.html) and [technical slides](https://www.slideshare.net/slideshow/physically-based-and-unified-volumetric-rendering-in-frostbite/51840934) separate participating-medium properties, lighting and integration. FireyJS evaluates a smaller local field. For a sample of optical thickness `τ`, the opacity is `1 − exp(−τ)`. The transfer includes the spacing and obliqueness of the ray. Increasing sampling quality can then refine a folded flame without proportionally increasing its brightness.
- The [course notes on physically based rendering](https://media.contentapi.ea.com/content/dam/eacom/frostbite/files/course-notes-moving-frostbite-to-pbr-v32.pdf) informed the distinction between reflected light and emission. In the viewer, glowing seams, scattered smoke, reflected metal and the environment share one linear HDR scene. A thresholded mip chain spreads highlights before the single display transform. The **No bloom**, **Bloom** and **Luminance** views expose the intermediate results.
- Artem Kovalovs covers [compositing volumetrics with glass and particles](https://history.siggraph.org/wp-content/uploads/2022/08/2020-Talks-Kovalovs_Volumetric-Effects-of-The-Last-of-Us-Part-Two.pdf) and [batched GPU effects](https://history.siggraph.org/wp-content/uploads/2022/08/2020-Talks-Kovalovs_GPU-Driven-Effects-of-The-Last-of-Us-Part-Two.pdf). The stove and oil lamp exercise those boundaries. Opaque depth can cut through a flame, smoke and sparks have bounded instanced pools, and glass has a separate pass. Fast fire has no frame-history dependency.
- Josh Hobson’s [GDC talk on indirect lighting](https://media.gdcvault.com/gdc2019/presentations/Hobson_Josh_The_Indirect_Lighting.pdf) covers light leaks and occlusion. Fixed hearths in the lab use a small cached point-light shadow map. Fuel changes invalidate it in steps. Flame flicker changes the light without redrawing the shadow cube.
- Fabian Bauer's [SIGGRAPH presentation on an atmospheric world](https://advances.realtimerendering.com/s2019/) treats the sky, ambient lighting and reflections together. The lake surface samples the same dusk panorama the camera sees. A travelling normal field breaks up the reflected image. Clear silhouettes, broad light and a shared horizon do most of the work.

The renderer implements local optical approximations. It does not construct a global froxel grid, solve multiple scattering or perform order-independent transparency. Strongly overlapping emitters can show order differences. The near views, city and pyroclastic current use an opaque depth prepass to cut each ray at the first solid surface. That keeps the part of the flame in front of a window frame or roof tile. The lab reuses this depth while both the view and the solid geometry stay fixed. The forest fire uses instanced slices. The ash scene includes needle cutouts in the depth pass and fades fine dust where it meets the terrain. The slice path is available on its own with `?slabs` and is the default when embedding a source without a depth texture. For local heat shimmer, the lab compares the scene depth with the interpolated inverse depth of the hot column. This keeps foreground fittings steady while the background wavers.

### Close fire and coals

A hearth has nine inlets. Each cross section of the plume traces the rising gas back to a release time at its inlet. The same pressure change moves through the column, so the neck can narrow before a tip curls over. A two-channel 3D texture carries fuel and heat to the shader. The finer curls travel with that gas. The positions of the light and its soft fill follow the centre of the hot field. The integral across consecutive samples retains narrow reaction sheets even when both samples lie on opposite sides. This leaves occasional gaps through a bright fold, as discussed in [a SIGGRAPH paper on fire rendering](https://www.wetafx.co.nz/assets/Uploads/PDFs/siggraph2023_fire.pdf). This implementation uses a local volume and an analytic transfer function.

The bed combines split lengths of oak with smaller clinkers. The charcoal material samples the position of each piece in the resting bed. An oxygen pulse reaches neighbouring coals at different times. The pulse follows a piece as the logs sink. Two supports give way at different fuel levels. The logs that rest on them tip as one end drops. A split can emit light through its dark recesses while the top stays powdery. The same crack event launches a small group of sparks and a panned sound. Cutting off the fuel lets particles already in flight continue. An extinguished wick leaves a narrower smoke thread that curls and broadens as it rises.

When fuel is consumed, a match bends along a shortening arc. Its head remains tangent to the charred shaft. A candle keeps the curved surface around its wick as the outer wax recedes. The pool catches a reflection of the flame along the viewing ray. Both close cameras track the moving burn point. A time jump past burnout locates the crossing inside the step so that cooling and smoke have already aged when the picture is drawn.

The wick, burner ring and wall have different ignition sequences. Gas catches near the igniter and runs around the ring in two directions. A closing valve stops that front. Each jet turns upward outside the lip. The steel tray samples the ring along the reflected viewing ray and follows the same ignition clock. A lighter opens at its hinge and the flint wheel turns before the flame settles. A wind change reaches the base first. Hot gas already aloft and airborne particles retain part of the earlier wind.

### Exhaust

Compare [NASA's X-59 afterburner](https://www.nasa.gov/image-article/diamonds-from-nasas-x-59/) with [the Terran 1 plume](https://science.nasa.gov/image-article/apod-2023-april-6-terran-1-burns-methalox/) and [a methane engine component test](https://www.nasa.gov/technology/space-travel-tech/nasa-tests-methane-powered-engine-components-for-next-generation-landers/). The lab distinguishes the fixed compression pattern from the moving, less ordered edge of the stream. Throttle changes apparent length. Lower ambient pressure weakens the compression train. The open vacuum bell and the [annular Hall discharge](https://www.nasa.gov/image-article/true-blue-high-power-propulsion-for-gateway/) use separate fields. A travelling pressure pulse changes the edge of the exhaust, the liner and the light on the test stand. After cutoff the liner takes a moment to go dark. The audio in space represents vibration heard through the vehicle.

## Weight, rhythm and scale

- [GDC's VFX art session](https://www.gdcvault.com/play/1023943/Visual-Effects-Bootcamp-Artistic-Principles) and [Michael Lyndon's animation slides](https://media.gdcvault.com/gdc2018/presentations/Lyndon_Michael_ZipThwackPing.pdf) informed the emphasis on timing, follow-through and shape change. Gas jets hold their roots, a match tip flutters, a dragon takes a breath, a hammer rebounds and droplets continue beyond the pour.
- [Samuel Sternklar’s GDC slides on animation timing](https://media.gdcvault.com/gdc2023/Slides/God%2Bof%2BWar_Sternklar_Samuel%2B2023-03-31%2B07.08.17.pdf) illustrate the consequence of a one-frame delay at 30 fps. In the forge the same strike drives the hammer, steel compression, particles and sound cue. A single eight-blow score controls the time, strength and position of each strike, including the lighter checking taps. A stopped tool retains its position in the cycle while the workpiece cools.
- [Gladstone and colleagues' SIGGRAPH 2026 production talk](https://research.pixar.com/docs/2026.SiggraphTalks.GGL.pdf) describes scale-specific fire and burn signals shared with set dressing. In the lab, the candle, open hearth and large front have different fields. Trees, ground, windows and roofs read from the same advancing field as the fire. The strongest bright folds stay near active fuel. Neighbouring groups share gusts and leave space for dark smoke.
- [Wrede and colleagues' *Flamescapes*, SIGGRAPH Asia 2026](https://helgewrede.github.io/flamescapes/), separates contact, radiative preheating and ember transport. The FireyJS grid approximates these with neighbours, a short-range field and deterministic flights to landing cells. Fuel, local burn rate, moisture, elevation and wind affect the result. Firebreak tests run with each transfer mechanism isolated. Each cell can record when it first crosses a damage threshold. The viewer folds overheated spans of tile and tips a subset of burnt trees around their roots. A fallen trunk stops at a sampled terrain contact. These are authored responses to local damage. The grid has no structural mechanics or combustion chemistry.
- [*Fire-X*, SIGGRAPH Asia 2025](https://helgewrede.github.io/firex/) provided a reference for the visible aftermath of suppression. The viewer separates declining emission, retained heat and residual smoke. Rapid lava cooling produces a short vapour response. [A real-time lava breakdown](https://www.zibra.ai/blog/laze-real-time-lava-scene-breakdown) informed the visual separation of bright liquid, cooled plates and steam. The river and pool use a procedural height field and advected fracture coordinates.
- [*GauSmoke*, SIGGRAPH 2026](https://s2026.conference-schedule.org/presentation/?id=papers_868&sess=sess135), addresses reconstruction from sparse observations. Here the smoke must change immediately when wind, fuel or time changes. The implementation generates parcels from a seed and an advancing clock, with a denser local volume for ash. No captured training sequence or simulation cache is needed.

### Lava channels and pyroclastic currents

In the [USGS description of the Kīlauea fissure 8 channel](https://www.usgs.gov/media/videos/kilauea-volcano-lava-boats-fissure-8-channel), pieces of the bank travel downstream and collect cooling lava. To make that transport visible, the river has two velocities. The centre carries relief and dark skin over two drops. The slower material at the edge stretches into seams. Both use a travel coordinate based on local width and slope, so the bend stays fixed as the crust passes through it. The plate height changes the silhouette. The smallest tears affect colour and surface normals. The fine slope travels with the skin to keep the reflections from breaking up into two-pixel blocks. A ridge screens the bank behind it from the light of the river. Cooling slows the shared clock, then stops the geometry uploads.

Inside the chamber, three vents lift the surface at different rates. Each cap opens while its rim is still rising. Small fragments stretch, separate and darken during flight. The molten skin turns slowly around the pool, distorts over each vent and holds on to isolated hot patches as it freezes. The floor and the glassy film have separate coordinates so the rock stays fixed. Both the flying fragments and surface queries use the height of the rendered triangle.

The [USGS account of pyroclastic flows](https://www.usgs.gov/programs/VHP/pyroclastic-flows-move-fast-and-destroy-everything-their-path) distinguishes fast ground transport from the turbulent cloud above it. Watch the front pass individual trees, then look back towards the vent. The leading lobes follow the local slope. They leave parcels that lift independently and drift with wind history. Density, direct light, basal heat and suspended material share a 3D texture. A directional sweep casts shadows through neighbouring lobes and onto the ground. A smaller repeating field of relief and gradients breaks up the silhouette in the shader. The integration step follows the width of the current so a changing view across its bounding box does not spread the samples apart. In the valley the tree meshes spend more triangles on branch outlines than on internal bends. Long routes use a bounded moving volume, so distant parts of the wake can disappear. Tree damage follows the head position on the lab's own route. This is a staged visual model with a prescribed path and duration.

## Material and sound sources

FireyJS generates the effects, geometry and sound locally. The package includes no third-party recordings or particle footage.

- Six source images were generated with an AI image tool. They provide the carbon and metal surfaces in `src/` and the earth, stone, mountain range and walnut in `demo/`. The sky uses only a distant land strip. The water samples its own moving reflection. The control housing uses a separately generated iron texture.
- All live fire, smoke, molten material and exhaust come from the renderers. The gallery, flame-colour swatches and film use captures from the same scene code. The trailer adds its own camera moves, cuts and vector lettering. The two angles of the ash flow use one continuous simulation clock. No flame movie or photographic particle sheet is loaded by the module.
- [Chadwick and James, *Animating Fire with Sound*](https://graphics.stanford.edu/~djames/publication/etc/) distinguish between the motion of the visible fire and higher-frequency acoustic detail. Here pressure and turbulence excite the sound continuously. The flame energy controls the live mix. A split in a log triggers a panned crack at the point where sparks leave the wood. The hammer and ignition spark read the contact time directly from the emitter. Where several trees or roof sections fall in one picture, the lab selects the strongest impact. Distance and bearing relative to the camera affect its level and stereo position.
- [Langlois, Zheng and James on acoustic bubbles](https://research.cs.cornell.edu/Sound/bubbles/) informed the changing resonance of a gas pocket as its boundary opens. The synthetic lava bed has up to six damped cavities. Each has a different lifetime and a fixed stereo position. Some release a second, smaller pulse. This is a sound design approximation for a viscous surface.
- Short reflections colour the stove and forge more strongly than the exposed campfire. Match friction, a lighter wheel, valves and quenching use synthesized transients. The lab generates the sound continuously on the audio thread when available. The film runs the lab's own graph in a stereo OfflineAudioContext at 48 kHz. Each picture advances the soundtrack by 1,600 samples on average. The graph waits at the nearest audio block while the picture is read back. Mixing changes shot levels and lets the preceding sound decay over the next cut.

## Scene behaviour

| Scene | Behaviour |
|---|---|
| Candle in the near view, then a match in a crosswind | The root stays at the wick or moving char boundary. A changing wind bends fresh gas before it reaches the tip. |
| Gas ring just after ignition | The blue reflection follows the jets around the tray. A cut leaves the remaining ports dark. |
| Campfire from both sides with fuel consumption enabled | Logs interrupt the light and settle into the bed. The coals outlive the flame. |
| City, then forest from above | Distinct ignition locations with common wind, broken silhouettes and a readable spent area. |
| Pause a loud nozzle, then resume and cut to the vacuum bell | The mix fades before the audio graph sleeps. The quieter scene starts without the preceding roar. |
| A late hammer blow and the end of the weld | Scale leaves on contact. The last smoke keeps rising from the end of the bead as the torch retracts. |
| Casting at quarter speed, then a paused heat source | The first drop touches the floor before a copper pool spreads to the walls. The free surface in the cup stays level. |
| Temper colours with the heat source off | Oxide colour remains as the blade cools and the tool stays in position. |
| Lava at −40%, centre, then +100% | Cooling, passive heat loss and heating have distinct rates. The liquid fraction follows the surface heat with a delay. |
| Pyroclastic flow during the descent | A fast, low front travels past tree trunks while the older cloud continues to rise over the slope. |
| Methalox, vacuum and Hall from the same angle | Pressure-dependent compression, broad expansion and an annular discharge respectively. |

`preview`, `balanced` and `high` use nominal flame slice counts of 16, 32 and 56. Dense emitter banks reduce those counts. A clipped port uses a ray interval with its own fixed integration budget. The turbulence texture is shared across live effects. Scenes release their buffers on replacement.

### Desktop playback check

Chromium 151 rendered all 32 studies at 1920 × 1080 on an RTX 3080 Laptop GPU with the balanced preset, the console visible and the default 30 fps limit. Each study played for about 3 seconds. The average rates exclude scene construction and the first 250 ms of playback. The longest interval includes the first frames. The clock stops when a tab is hidden or the effect and camera are idle.

| Renderer | Range of average rates across the 32 studies | Longest observed interval between draws during playback |
|---|---:|---:|
| Native WebGPU | 29.94–30.17 fps | 51 ms |
| WebGL 2 | 29.98–30.08 fps | 46 ms |

First use took about 4.5 seconds on WebGPU and 2.6 seconds on WebGL 2 for texture generation, shader compilation and the first screen composite. Subsequent switches between different studies took roughly 0.3–2.5 seconds. The viewer waits for the first image before starting sound and animation. In the workshop the light stays attached at zero output between pours and welds to avoid recompiling the room at those transitions. Before the first frame, the viewer temporarily exposes the otherwise hidden casting bath, spray, vapour and flint to the compiler.

These results cover one GPU and browser configuration. Mobile coverage is limited to viewport and input checks in Chromium. Use the settings drawer to inspect draw counts and playback on the target device.

## Fluid studies

Run `npm run build` and then `node tools/fluid.mjs --high` to check the built entry points and the development-server solver. The tool uses Playwright Chromium or the executable specified by `CHROMIUM`.

The car uses broad body, roof and wing obstacles. Trim and glazing do not redirect velocity. The house has two floors, five openings in the front wall and a smoke outlet on the left gable. Source impulses drive gas through these openings. The solver projects velocity around the voxelized canopy and eaves. Vent pressure is prescribed, without a model of room pressurization. The reflected camera works with the demo’s horizontal road and upright fixed camera. The oak has 9,072 folded leaves in one instanced draw. A single point near the foot of the trunk lights the first fork and then the branch ends. With the lab seed, 2 of 131 points are active after two seconds, 17 after six seconds and all 131 after ten seconds. Heat darkens and shrinks leaves before staggered release. Falling fragments use a timed trajectory and do not enter the solver. The firelight rig and the standalone point light have different costs and behaviour, described in [the API notes](rendering.md#fluid-fire).

The [ignition sheet](media/fluid-ignition.webp) shows steps 10, 20, 40 and 60. The [later frames](media/fluid.webp) and [detail views](media/fluid-detail.webp) show the vehicle, house and tree at 2, 6 and 12 seconds. The tree crop follows the fire from the trunk to the crown.

Use `node tools/fluid.mjs --frames` to capture low quality at 1920 × 1080 in `test-results/flow`. Use `--ignition` for steps 1–60, 180 and 360 at 640 × 360. Still frames show the flame shape and spread but cannot establish playback smoothness.

Run `node tools/fluid.mjs` to check optical depth with uniform heat and soot against black and white backgrounds.

Forward scatter, shadow softness, layer thickness at thin leaves and the relationship between brightness and exposure are approximations. Grid spacing limits edge detail in smoke and flame sheets. A tall column can extend beyond the camera view.

### Reading

- Jos Stam, [Stable Fluids](https://doi.org/10.1145/311535.311548), SIGGRAPH 1999. Backtracing and pressure projection.
- Ronald Fedkiw, Jos Stam and Henrik Wann Jensen, [Visual Simulation of Smoke](https://doi.org/10.1145/383259.383260), SIGGRAPH 2001. Buoyancy and vorticity confinement.
- Duc Quang Nguyen, Ronald Fedkiw and Henrik Wann Jensen, [Physically Based Modeling and Animation of Fire](https://doi.org/10.1145/566570.566643), SIGGRAPH 2002. Fuel and hot gas interfaces.
- Keenan Crane, Ignacio Llamas and Sarah Tariq, [Real-Time Simulation and Rendering of 3D Fluids](https://developer.nvidia.com/gpugems/gpugems3/part-v-physics-simulation/chapter-30-real-time-simulation-and-rendering-3d-fluids), GPU Gems 3, chapter 30. Grid operations, solids and reduced-resolution integration.

The barrel, wall, forest and city use separate renderers. A single fluid grid over a large area leaves few cells per fire, while several local grids increase solver work and complicate depth ordering.

## Outdoor fires

[The clearing](media/outdoor-clearing.webp) · [basket](media/outdoor-iron.webp) · [flight](media/outdoor-arrow.webp) · [impact](media/outdoor-impact.webp) · [burning straw](media/outdoor-roof.webp) · [exposed rafters](media/outdoor-late.webp)

Cards can look flat when seen edge-on. The roof models one burning pitch and keeps the structure rigid. The arrow follows a fixed trajectory. The distant fuel beds simplify the silhouette substantially. See [draw counts and capture options](rendering.md#outdoor-fires).
