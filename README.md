<h1 align="center">FireyJS</h1>
<p align="center">Fire, molten rock and rocket exhaust for <strong>Three.js</strong> · WebGPU &amp; WebGL&nbsp;2</p>

<p align="center">
  <a href="https://github.com/maxliebscher/FireyJS/stargazers"><img src="https://img.shields.io/github/stars/maxliebscher/FireyJS?style=flat-square&amp;labelColor=1e2433&amp;color=d9ae74" alt="GitHub stars"></a>
  <a href="https://github.com/maxliebscher/FireyJS/releases"><img src="https://img.shields.io/github/package-json/v/maxliebscher/FireyJS?style=flat-square&amp;labelColor=1e2433&amp;color=434b63&amp;label=version" alt="Version"></a>
  <a href="https://github.com/maxliebscher/FireyJS/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-434b63?style=flat-square&amp;labelColor=1e2433" alt="License MIT"></a>
  <a href="https://threejs.org"><img src="https://img.shields.io/badge/three.js-r185%E2%80%93r188-434b63?style=flat-square&amp;labelColor=1e2433&amp;logo=threedotjs" alt="three.js r185 to r188"></a>
  <a href="https://maxliebscher.github.io/FireyJS/"><img src="https://img.shields.io/badge/WebGL%202%20%2B%20WebGPU-434b63?style=flat-square&amp;labelColor=1e2433" alt="WebGL 2 and WebGPU"></a>
  <a href="https://maxliebscher.github.io/FireyJS/"><img src="https://img.shields.io/badge/live-demo-434b63?style=flat-square&amp;labelColor=1e2433" alt="Live demo"></a>
  <a href="https://github.com/sponsors/maxliebscher"><img src="https://img.shields.io/badge/%E2%99%A5-sponsor-d9ae74?style=flat-square&amp;labelColor=1e2433" alt="Sponsor"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/open-lab.svg" width="328" alt="Launch Fire Lab"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/FireyJS-Launch.mp4"><picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/launch.jpg">
    <img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/launch.webp" width="100%" alt="Play the trailer with sound. A lakeside fire, a gas ring, a forest fire, a hammer blow, a casting, lava, a pyroclastic current and two engine plumes.">
  </picture></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/FireyJS-Launch.mp4"><strong>Trailer with sound · 54 s</strong></a> ·
  <a href="https://github.com/maxliebscher/FireyJS/blob/main/promo/FireyJS-Launch.mp4">MP4</a><br>
  <a href="#fire-gallery">32 scenes</a> ·
  <a href="#quick-start">Quick&nbsp;start</a> ·
  <a href="https://maxliebscher.github.io/FireyJS/examples/minimal.html">Example</a> ·
  <a href="https://github.com/maxliebscher/FireyJS/blob/main/docs/rendering.md">API</a> ·
  <a href="https://github.com/maxliebscher/FireyJS/blob/main/LICENSE">MIT</a>
</p>

**[Strike a match](https://maxliebscher.github.io/FireyJS/?scene=match&burn=1&t=0&zoom=.75&pan=.06&play).** Follow the blue base of the flame as the wood blackens behind it. Now [light the gas ring at quarter speed](https://maxliebscher.github.io/FireyJS/?scene=gas&t=0&speed=.25&zoom=.634&el=.258&az=.307&play). One jet catches beside the ceramic igniter. The flame runs both ways around the ring until the two fronts meet.

**[Head down the valley](https://maxliebscher.github.io/FireyJS/?scene=ash&t=2.56&az=1.054&el=.193&zoom=.98&pan=.06&play).** Pick a tree just ahead of the ash. The low front reaches it first. Above the tree line, the cloud keeps rising as the ground disappears. Drag to orbit, or pause with **Space** and look back towards the crater.

FireyJS is a collection of real-time effects, fixtures and material models for Three.js. Use a single flame in your scene, fit a plume to your own nozzle or give fire a patch of ground to spread across. Your application owns the camera, renderer and clock.

## Outdoor fires

[Open the night clearing](https://maxliebscher.github.io/FireyJS/examples/outdoor.html) · [Typed API and draw counts](https://github.com/maxliebscher/FireyJS/blob/main/docs/rendering.md#outdoor-fires)

[![Bonfire, brazier and drifting embers in the moonlit clearing](https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/outdoor-clearing.webp)](https://maxliebscher.github.io/FireyJS/examples/outdoor.html?t=10.456)

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/examples/outdoor.html?preset=thatch&amp;t=3.54"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/outdoor-roof.webp" width="49%" alt="Fire travelling through thatch on the timber shed"></a>
  <a href="https://maxliebscher.github.io/FireyJS/examples/outdoor.html?preset=arrow&amp;t=.941"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/outdoor-arrow.webp" width="49%" alt="A burning arrow descending past conifers"></a>
</p>

[All seven presets at three distances](https://github.com/maxliebscher/FireyJS/blob/main/docs/media/outdoor.webp) · [Outdoor fires](https://github.com/maxliebscher/FireyJS/blob/main/docs/design.md#outdoor-fires)

Scrub the timeline to follow a burning arrow into the ground, watch a roof catch or see two log supports collapse. Compare the far models from the same camera and switch heat haze on over the detailed fires.

## Fire gallery

Every picture opens a live scene. Press **G** to browse the full set in the lab, **H** to hide the console and **M** for synthesized stereo sound. The trailer includes bright welding flashes.

### The first half-second

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/?scene=match&amp;burn=1&amp;t=0&amp;zoom=.75&amp;pan=.06&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/match.webp" width="49%" alt="Blue flame at the base of a burning match"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=gas&amp;t=0&amp;speed=.25&amp;zoom=.634&amp;el=.258&amp;az=.307&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/gas.webp" width="49%" alt="Blue gas jets around a steel burner"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/?scene=spark&amp;t=0&amp;speed=.25&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/spark.webp" width="23%" alt="A spark jumps between ceramic insulators"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=lighter&amp;t=0&amp;zoom=.82&amp;pan=.05&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/lighter.webp" width="23%" alt="A brass lighter with the lid open"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=candle&amp;burn=1&amp;zoom=.54&amp;pan=.14&amp;el=.33"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/candle.webp" width="23%" alt="A wick reflected in a pool of wax"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=lamp&amp;zoom=1.05&amp;pan=.013"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/lamp.webp" width="23%" alt="An oil flame inside a wire-framed lantern"></a>
</p>

Try the [pocket lighter](https://maxliebscher.github.io/FireyJS/?scene=lighter&t=0&zoom=.82&pan=.05&play) with sound on. Press **E** to snap the lid shut and **E** again to hear the wheel strike. In the [candle study](https://maxliebscher.github.io/FireyJS/?scene=candle&burn=1&zoom=.54&pan=.14&el=.33), orbit close to the rim and watch the reflection move over the wax.

### A night by the lake

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/?scene=campfire&amp;burn=1&amp;zoom=.88"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/campfire.webp" width="49%" alt="Logs burning beside a lake at dusk"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=embers&amp;t=16&amp;zoom=.514&amp;el=.531&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/embers.webp" width="49%" alt="Red seams between plates of charred wood"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/?scene=brazier&amp;zoom=.79"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/brazier.webp" width="18%" alt="A low iron fire bowl by the lake"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=barrel&amp;zoom=.84"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/barrel.webp" width="18%" alt="Sparks escaping a vented burn barrel"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=torch&amp;palette=copper&amp;zoom=.52&amp;pan=.11"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/torch.webp" width="18%" alt="Green copper flame above a hand torch"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=sconce&amp;zoom=.78&amp;pan=.06"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/sconce.webp" width="18%" alt="A wall torch throws light across masonry"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=stove&amp;zoom=.845&amp;el=.213"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/stove.webp" width="18%" alt="Fire behind the glass of a cast iron stove"></a>
</p>

The [campfire](https://maxliebscher.github.io/FireyJS/?scene=campfire&burn=1&zoom=.88) starts with **Consume fuel** on. Watch the top logs settle as the wood beneath them burns away. In the [ember bed](https://maxliebscher.github.io/FireyJS/?scene=embers&t=16&zoom=.514&el=.531&play), follow a bright seam around a knot. Move the wind slider and watch where the next sparks land.

[![One torch photographed at the same instant in all 14 colour palettes](https://raw.githubusercontent.com/maxliebscher/FireyJS/main/demo/colours.webp)](https://maxliebscher.github.io/FireyJS/?scene=torch&palette=copper&zoom=.52&pan=.11)

Compare the same torch in [copper](https://maxliebscher.github.io/FireyJS/?scene=torch&palette=copper&t=2.12&zoom=.45&pan=.128), [sodium](https://maxliebscher.github.io/FireyJS/?scene=torch&palette=sodium&t=2.12&zoom=.45&pan=.128) and [lithium](https://maxliebscher.github.io/FireyJS/?scene=torch&palette=lithium&t=2.12&zoom=.45&pan=.128). The three views pause at the same instant. Press **Space** to resume playback.

### From one flame to a front

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/?scene=forest&amp;t=3.12&amp;zoom=.88&amp;el=.416&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/forest.webp" width="49%" alt="Flames rising between dark pine crowns"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=city&amp;t=3.61&amp;zoom=.838&amp;el=.39&amp;az=-.659&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/city.webp" width="49%" alt="Fire spreading through a block of tiled roofs"></a>
</p>

In the [forest](https://maxliebscher.github.io/FireyJS/?scene=forest&t=3.12&zoom=.88&el=.416&play) or the [city](https://maxliebscher.github.io/FireyJS/?scene=city&t=3.61&zoom=.838&el=.39&az=-.659&play), click ahead of the fire to start another front. Shift-click to quench an area. On touchscreens, tap to ignite or press and hold to quench. Change the wind and look for the first embers to cross the gap.

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/?scene=wall&amp;t=0&amp;speed=.5&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/wall.webp" width="23%" alt="Fire travels along a line of burners"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=balloon&amp;zoom=.88"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/balloon.webp" width="23%" alt="A burner fires into a balloon at dusk"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=dragon&amp;zoom=.874&amp;az=.203"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/dragon.webp" width="23%" alt="A bronze dragon breathes fire across the floor"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=magic&amp;zoom=.973"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/magic.webp" width="23%" alt="Blue witchfire inside turning brass rings"></a>
</p>

Follow the ignition from the middle of the flame wall to both ends. Try a short burst under the balloon or watch the bronze dragon open its jaws. In [Witchfire](https://maxliebscher.github.io/FireyJS/?scene=magic&zoom=.973), follow the blue light across the turning rings.

### At the anvil

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/?scene=forging&amp;t=1.61&amp;zoom=.74&amp;pan=.028&amp;el=.192&amp;az=-.279&amp;speed=.5&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/forging.webp" width="49%" alt="Hot scale flying from a hammer blow"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=cast&amp;t=.84&amp;zoom=.695&amp;el=.465&amp;az=.84&amp;speed=.5&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/cast.webp" width="49%" alt="A narrow stream of metal landing in a mould"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/?scene=forge&amp;zoom=.761"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/forge.webp" width="23%" alt="Hot coals in a forge"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=temper&amp;t=0&amp;zoom=.79&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/temper.webp" width="23%" alt="A band of temper colours across a blade"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=weld&amp;t=1.46&amp;zoom=.77&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/weld.webp" width="23%" alt="A bright arc and the weld bead behind it"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=melt&amp;t=0&amp;zoom=.78&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/melt.webp" width="23%" alt="Melting metal in a crucible"></a>
</p>

Slow down a [hammer blow](https://maxliebscher.github.io/FireyJS/?scene=forging&t=1.61&zoom=.74&pan=.028&el=.192&az=-.279&speed=.5&play) to catch the spray of hot scale. In the [foundry](https://maxliebscher.github.io/FireyJS/?scene=cast&t=.84&zoom=.695&el=.465&az=.84&speed=.5&play), the pour starts just above the mould. Watch the metal reach the corners, then scrub back to the first drop. Workshop scenes have independent **Heat** and **Cooling** controls.

### When rock flows

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/?scene=lava&amp;t=3.82&amp;off=6.9&amp;quench=.74&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/lava.webp" width="32%" alt="Dark crust tears over a drop in a lava channel"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=magma&amp;t=2&amp;off=3&amp;quench=.41&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/magma.webp" width="32%" alt="A glowing dome emerging through the magma crust"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=ash&amp;t=2.56&amp;az=1.054&amp;el=.193&amp;zoom=.98&amp;pan=.06&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/ash.webp" width="32%" alt="Two lobes of a pyroclastic current overtake a stand of pines"></a>
</p>

The [lava channel](https://maxliebscher.github.io/FireyJS/?scene=lava&t=3.82&off=6.9&quench=.74&play) starts to cool at 6.9 seconds. The crust tears over two drops, then slows and locks in place. In the [magma chamber](https://maxliebscher.github.io/FireyJS/?scene=magma&t=2&off=3&quench=.41&play), cooling begins at three seconds. Once the crust goes dark, press **E** to bring the heat back. Watch the first seams glow before the surface starts moving.

Both scenes use one slider. Move left for active cooling or right for heat input. The centre allows passive cooling. **Liquid** shows the fraction still molten. The brass gauge tracks stored heat. With the slider focused, press **0** for the centre. **E** switches between full cooling and the last heating setting.

### From the runway to orbit

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/?scene=afterburner&amp;t=0&amp;play"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/afterburner.webp" width="49%" alt="Violet shock diamonds behind a jet nozzle"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=methalox&amp;angle=6"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/methalox.webp" width="49%" alt="A blue methalox plume above a test stand"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/FireyJS/?scene=vacuum&amp;zoom=.91"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/vacuum.webp" width="49%" alt="A wide exhaust plume above the lunar surface"></a>
  <a href="https://maxliebscher.github.io/FireyJS/?scene=hall&amp;zoom=.94"><img src="https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/hall.webp" width="49%" alt="A blue annular Hall thruster above Earth"></a>
</p>

Compare the [afterburner](https://maxliebscher.github.io/FireyJS/?scene=afterburner&t=0&play) and the [methalox engine](https://maxliebscher.github.io/FireyJS/?scene=methalox&angle=6) on the test stand. Move **Gimbal** to turn the nozzle and follow the bend downstream. Then compare a [vacuum nozzle](https://maxliebscher.github.io/FireyJS/?scene=vacuum&zoom=.91) with the blue ring of a [Hall thruster](https://maxliebscher.github.io/FireyJS/?scene=hall&zoom=.94).

## Run the lab

Three additional [fluid studies](https://github.com/maxliebscher/FireyJS/blob/main/docs/rendering.md#fluid-fire) run in WebGL 2. Open the gallery’s Fluid fire link or use `?fluid=vehicle`, `?fluid=house` or `?fluid=tree`. Append `&quality=high&compile` to inspect startup and individual link times or `&quality=medium&bench` for a timed run. Use `quality=preview` on a software renderer. The optional `fireyjs/flow` entry includes TypeScript declarations.

![Vehicle, house and oak at 2, 6 and 12 seconds on the low grid](https://raw.githubusercontent.com/maxliebscher/FireyJS/main/docs/media/fluid.webp)

The [live lab](https://maxliebscher.github.io/FireyJS/) opens in English. Choose **Settings → Language** or [open it in German](https://maxliebscher.github.io/FireyJS/?lang=de). For a local checkout, use Node.js 24 and npm.

```sh
git clone https://github.com/maxliebscher/FireyJS.git
cd FireyJS
npm ci
npm run dev
```

Open the address printed by Vite. Each gallery link also works locally. Copy everything from the `?` onwards after the local address. If you have the prebuilt offline kit, run `npm start` in the extracted folder. The kit includes the lab and trailer and needs no install.

| In the lab | Controls |
| --- | --- |
| Look around | Drag to orbit, wheel or pinch to zoom, Shift-drag to move vertically, double-click to reset the camera. |
| Change scene | Click the thumbnail or press **G**. Use **←** and **→** to step through the catalogue. |
| Replay | **Space** pauses or plays. **R** restarts. Drag the timeline to inspect a moment. |
| Change the source | **E** extinguishes or rekindles a fire, cuts a motor or switches cooling on molten rock. |
| Frame a shot | **H** hides the console. Tap the picture to bring it back. **F** toggles fullscreen. **S** saves a clean PNG. |
| Listen | **M** toggles sound. Audio starts after a user gesture. |
| Share a view | **I** opens settings. Copy a link with the camera, time and controls. The link leaves out individual ground clicks and earlier control changes. |

The lab prefers native WebGPU and falls back to WebGL 2. Try [WebGPU](https://maxliebscher.github.io/FireyJS/?gpu) or [WebGL 2](https://maxliebscher.github.io/FireyJS/?gl) explicitly. Playback defaults to 30 fps. Use **Settings → Frame limit** or [open at 60 fps](https://maxliebscher.github.io/FireyJS/?fps=60) for fast motion. Paused and settled scenes stop redrawing. Hidden tabs suspend playback.

Add `t=2.5` to pause at a time in seconds, or add `play` to start there. A link can include a cooling cue. Scrub back through the cue to replay it. Moving the slider cancels a pending cue.

## Quick start

Install FireyJS alongside Three.js in a project that supports ES modules and asset URLs. The package includes the two material maps, the audio worklet and the integration guides. The lab and film are separate downloads.

```sh
npm install fireyjs three
```

Pass your WebGL renderer or an initialized WebGPU renderer. Positions use metres, with Y pointing up. Give each update the elapsed time in seconds.

```js
import { createFireFixture } from 'fireyjs/fixtures'

const bowl = await createFireFixture({ renderer, preset: 'brazier', seed: 17 })
scene.add(bowl.object)

// Call this from the application's frame loop before drawing the scene.
function update(elapsedSeconds) {
  bowl.update(elapsedSeconds)
}

// Call once when the fixture leaves the scene.
function removeBowl() {
  bowl.dispose()
}
```

For a flame without the bowl, [run a single emitter](https://maxliebscher.github.io/FireyJS/examples/minimal.html) and read [examples/minimal.js](https://github.com/maxliebscher/FireyJS/blob/main/examples/minimal.js). Use `createThruster({ renderer, preset: 'methalox', hardware: false })` for an existing engine model.

For smoke without a fire, `fireyjs/chimney` serves whole roofscapes and `fireyjs/stack` draws the long plumes of ships and factories.

The [API guide](https://github.com/maxliebscher/FireyJS/blob/main/docs/rendering.md) covers the render loop, optional depth clipping, thermal history, spreading fire, stereo audio and the host adapter. The [rendering notes](https://github.com/maxliebscher/FireyJS/blob/main/docs/design.md) explain how the fire moves, how ash meets the terrain and where the models simplify the physics.

## Development

Build the lab before running browser checks. The browser scripts use Playwright Chromium. Install it with `npx playwright install chromium`. The gallery and film tools also use FFmpeg with H.264, AAC and WebP support.

| Command | Result |
| --- | --- |
| `npm test` | Run the Node tests. |
| `npm run build` | Build the lab and minimal example with relative asset URLs. |
| `npm run test:browser` · `npm run test:webgpu` | Check all 32 scenes, cold starts, controls, timing and cleanup in Chromium. |
| `npm run gallery` | Capture the scene dial, 14 palette previews and the clickable gallery. |
| `npm run film -- --proof` · `npm run film` | Inspect the shots, then render the trailer, stereo mix, poster and silent preview. |
| `npm run build:pages` | Build the static site in `dist/` with the trailer, notices and tested runtime archive. |
| `npm run bundle` | Package the built site, source, film and runtime for offline use in `releases/`. |

After changing visuals, build once before capturing the gallery and film. Run `npm run build:pages` again before bundling. Package checks install the archive in a clean local project using the cached copy of Three.js from `npm ci`.

## Credits

FireyJS is available under the [MIT licence](https://github.com/maxliebscher/FireyJS/blob/main/LICENSE). [Three.js](https://threejs.org/) is the runtime peer dependency. The film uses the same effects and synthesized sound as the lab. Its camera moves, edits and lettering were made for the trailer. The [material and sound notes](https://github.com/maxliebscher/FireyJS/blob/main/docs/design.md#material-and-sound-sources) describe the generated textures and synthesis, with references and [desktop playback measurements](https://github.com/maxliebscher/FireyJS/blob/main/docs/design.md#desktop-playback-check).

The controls are artistic approximations for real-time graphics. They are unsuitable for hazard prediction, material processing or propulsion engineering.
