import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {
  createThermalBody,
  createThermalStrip,
  sampleThermalColor,
  sampleThermalStateColor
} from '../src/thermal.js'

test('body state stays stable, seeded and resettable', () => {
  const body = createThermalBody({material: 'wood', seed: 91})
  const identity = body.state
  const first = body.step(2, {power: .8, oxygen: .7})
  const snapshot = {...first}
  assert.equal(first, identity)
  assert.ok(first.heat > 0)
  assert.equal(body.reset(), identity)
  const repeated = body.step(2, {power: .8, oxygen: .7})
  assert.deepEqual(repeated, snapshot)
  assert.deepEqual(createThermalBody({material: 'wood', seed: 91}).step(2, {power: .8, oxygen: .7}), snapshot)
  assert.throws(() => body.step(-.1), RangeError)
  assert.throws(() => body.step(1, {power: 1.01}), RangeError)
  assert.throws(() => createThermalBody({material: 'water'}), RangeError)
  assert.throws(() => createThermalBody({heat: NaN}), TypeError)
})

test('the first-order heat response is stable for large and divided time steps', () => {
  const whole = createThermalBody({material: 'steel'})
  const divided = createThermalBody({material: 'steel'})
  whole.step(2.4, {power: .9, cooling: .15})
  for (let i = 0; i < 24; i++) divided.step(.1, {power: .9, cooling: .15})
  assert.ok(Math.abs(whole.state.heat - divided.state.heat) < 1e-12)
  const hot = whole.state.heat
  whole.step(2, {cooling: 1})
  assert.ok(whole.state.heat < hot)
  assert.ok(whole.state.heat >= 0)
})

test('wax melts under heat and solidifies after cooling', () => {
  const wax = createThermalBody({material: 'wax'})
  wax.step(8, {power: 1})
  assert.ok(wax.state.liquid > .9)
  assert.equal(wax.state.phase, 'liquid')
  wax.step(12, {cooling: 1})
  assert.ok(wax.state.heat < .03)
  assert.ok(wax.state.liquid < .1)
  assert.equal(wax.state.phase, 'solid')
})

test('steel and copper retain temper tint after their heat fades', () => {
  for (const material of ['steel', 'copper']) {
    const body = createThermalBody({material, seed: 6})
    body.step(7, {power: 1, oxygen: .9})
    assert.ok(body.state.temper > .7, `${material} temper developed`)
    assert.ok(body.state.glow > .5, `${material} glows while hot`)
    const temper = body.state.temper
    body.step(10, {cooling: 1})
    assert.ok(body.state.heat < .03)
    assert.ok(body.state.temper >= temper)
    const raw = sampleThermalColor(material, 0, 0, [0, 0, 0])
    const oxidized = sampleThermalStateColor(body.state, [0, 0, 0])
    assert.notDeepEqual(oxidized, raw)
  }
})

test('wood chars in low oxygen and only consumes fuel when oxygen is present', () => {
  const wood = createThermalBody({material: 'wood', seed: 3})
  wood.step(3, {power: 1, oxygen: 0})
  assert.ok(wood.state.char > .1)
  assert.equal(wood.state.fuel, 1)
  assert.equal(wood.state.flame, 0)
  wood.step(2, {power: 1, oxygen: 1})
  assert.ok(wood.state.fuel < 1)
  assert.ok(wood.state.flame > .1)
  assert.deepEqual(sampleThermalStateColor(wood.state, [0, 0, 0]).slice(0, 3).map(Number.isFinite), [true, true, true])
  wood.step(80, {power: 1, oxygen: 1})
  assert.ok(wood.state.fuel < .001)
  assert.ok(wood.state.char > .9)
})

test('basalt lava freezes into a persistent crust and remelts on reheating', () => {
  const lava = createThermalBody({material: 'basalt'})
  lava.step(18, {power: 1})
  const divided = createThermalBody({material: 'basalt'})
  for (let i = 0; i < 180; i++) divided.step(.1, {power: 1})
  assert.deepEqual(divided.state, lava.state)
  assert.ok(lava.state.liquid > .9)
  assert.equal(lava.state.crust, 0)
  lava.step(12, {cooling: 1})
  assert.ok(lava.state.crust > .8)
  assert.ok(lava.state.liquid < .1)
  assert.equal(lava.state.phase, 'cooled')
  lava.step(18, {power: 1})
  assert.ok(lava.state.liquid > .85)
  assert.ok(lava.state.crust < .2)
})

test('thermal colour is reusable scene-linear RGB with HDR emission', () => {
  const out = new Float32Array(3)
  assert.equal(sampleThermalColor('steel', 0, .6, out), out)
  const cold = [...out]
  sampleThermalColor('steel', .94, .6, out)
  assert.ok(out[0] > 1 && out[1] > 1)
  assert.notDeepEqual([...out], cold)
  assert.throws(() => sampleThermalColor('steel', 1.1), RangeError)
  assert.throws(() => sampleThermalColor('steel', .5, 0, [0, 0]), TypeError)
})

test('the localized thermal strip conducts heat and resets its stable view', () => {
  const strip = createThermalStrip({cells: 24, material: 'steel'})
  const view = strip.heat
  const power = new Float32Array(24)
  power[12] = 1
  strip.step(1, power)
  assert.equal(strip.heat, view)
  assert.ok(view[12] > view[11])
  assert.ok(view[11] > 0)
  assert.ok(view[13] > 0)
  assert.equal(strip.reset(), view)
  assert.ok(view.every(value => value === 0))
  assert.throws(() => createThermalStrip({cells: 1}), RangeError)
})
