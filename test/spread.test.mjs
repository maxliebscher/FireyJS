import test from 'node:test'
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { createFireFront } from '../src/spread.js'

const centre = (column, row, columns, rows, cellSize = 1) => ({
  x: (column + .5 - columns / 2) * cellSize,
  z: (row + .5 - rows / 2) * cellSize
})

function counts(field) {
  let burning = 0, charred = 0, smoke = 0
  for (let i = 0; i < field.heat.length; i++) {
    if (field.heat[i] > .1) burning++
    if (field.char[i] > .001) charred++
    if (field.smoke[i] > .001) smoke++
  }
  return { burning, charred, smoke }
}

test('creates stable, row-major normalized layers from arrays and cell-centre samplers', () => {
  const sourceFuel = new Float32Array(12).fill(.6)
  const calls = []
  const field = createFireFront({
    columns: 4,
    rows: 3,
    cellSize: 2,
    seed: -9,
    fuel: sourceFuel,
    moisture: (x, z, i) => { calls.push([x, z, i]); return i / 11 },
    elevation: (x, z) => 3 + x - 2 * z
  })
  sourceFuel.fill(0)
  assert.equal(field.columns, 4)
  assert.equal(field.rows, 3)
  assert.equal(field.cellSize, 2)
  for (const layer of [field.heat, field.fuel, field.moisture, field.char, field.smoke]) {
    assert.ok(layer instanceof Float32Array)
    assert.equal(layer.length, 12)
  }
  assert.ok(field.elevation instanceof Float64Array)
  assert.equal(field.fuel[0], Math.fround(.6))
  assert.equal(field.moisture[11], 1)
  assert.equal(field.elevation[0], 3 - 3 + 4)
  assert.deepEqual(calls[0], [-3, -2, 0])
  assert.deepEqual(calls[11], [3, 2, 11])
  assert.deepEqual(field.sample(-3, -2), {
    inside: true, index: 0, x: -3, z: -2, column: 0, row: 0,
    heat: 0, fuel: Math.fround(.6), fuelRate: 1, moisture: 0, char: 0, smoke: 0, elevation: 4
  })
})

test('an ignition patch builds a visible front, consumes fuel and produces smoke', () => {
  const field = createFireFront({ columns: 31, rows: 31, seed: 571 })
  const layers = [field.heat, field.fuel, field.moisture, field.char, field.smoke]
  assert.equal(field.ignite(0, 0, 0), 1)
  assert.equal(field.heat[15 * 31 + 15], 1)
  field.step(1, { wind: [0, 0] })
  const state = counts(field)
  assert.ok(state.burning >= 15 && state.burning < 100, `expected a local front, got ${state.burning} hot cells`)
  assert.ok(state.charred >= 10 && state.charred < 100, `expected progressive burning, got ${state.charred} charred cells`)
  assert.ok(state.smoke > 5)
  assert.ok(field.fuel[15 * 31 + 15] < .82)
  assert.ok(field.char[15 * 31 + 15] > 0)
  assert.ok(field.stats.fuelConsumed > 0)
  assert.equal(field.stats.fixedSteps, 60)
  assert.deepEqual(layers, [field.heat, field.fuel, field.moisture, field.char, field.smoke])
  for (const layer of layers) for (const value of layer) assert.ok(value >= 0 && value <= 1)
})

test('zero-fuel firebreaks stop propagation without wrapping at the grid edge', () => {
  const columns = 15, rows = 15
  const fuel = new Float32Array(columns * rows).fill(.82)
  for (let row = 0; row < rows; row++) for (let column = 7; column <= 9; column++) {
    fuel[row * columns + column] = 0
  }
  const field = createFireFront({ columns, rows, fuel })
  const ignition = centre(5, 7, columns, rows)
  assert.equal(field.ignite(ignition.x, ignition.z, 0), 1)
  field.step(8)
  for (let row = 0; row < rows; row++) {
    for (let column = 7; column <= 9; column++) {
      const i = row * columns + column
      assert.equal(field.fuel[i], 0)
      assert.equal(field.heat[i], 0)
      assert.equal(field.char[i], 0)
    }
    for (let column = 10; column < columns; column++) {
      const i = row * columns + column
      assert.equal(field.fuel[i], Math.fround(.82))
      assert.equal(field.heat[i], 0)
      assert.equal(field.char[i], 0)
    }
  }
})

test('wind favours downwind spread, while elevation gently biases uphill spread', () => {
  const options = { columns: 31, rows: 31, seed: 5 }
  const still = createFireFront(options)
  const windy = createFireFront(options)
  still.ignite(0, 0, 0)
  windy.ignite(0, 0, 0)
  still.step(2)
  windy.step(2, { wind: [5, 0] })
  let stillLeft = 0, stillRight = 0, windLeft = 0, windRight = 0
  for (let row = 0; row < 31; row++) for (let column = 0; column < 31; column++) {
    const i = row * 31 + column
    if (still.char[i] > .01) (column < 15 ? stillLeft++ : stillRight++)
    if (windy.char[i] > .01) (column < 15 ? windLeft++ : windRight++)
  }
  assert.ok(windRight > windLeft * 2, `downwind ${windRight}, upwind ${windLeft}`)
  assert.ok(Math.abs(stillRight - stillLeft) < 20)

  const uphill = new Float32Array(15 * 15)
  for (let row = 0; row < 15; row++) for (let column = 0; column < 15; column++) {
    uphill[row * 15 + column] = column * .75
  }
  const slope = createFireFront({ columns: 15, rows: 15, elevation: uphill })
  const start = centre(5, 7, 15, 15)
  slope.ignite(start.x, start.z, 0)
  slope.step(2)
  let uphillCount = 0, downhillCount = 0
  for (let row = 0; row < 15; row++) for (let column = 0; column < 15; column++) {
    if (slope.char[row * 15 + column] > .01) {
      if (column > 5) uphillCount++
      if (column < 5) downhillCount++
    }
  }
  assert.ok(uphillCount > downhillCount)
})

test('moisture and rain slow combustion; quenching removes local heat immediately', () => {
  const columns = 13, rows = 13
  const wet = new Float32Array(columns * rows).fill(.9)
  const dryField = createFireFront({ columns, rows, seed: 21 })
  const wetField = createFireFront({ columns, rows, seed: 21, moisture: wet })
  const rainyField = createFireFront({ columns, rows, seed: 21 })
  for (const field of [dryField, wetField, rainyField]) field.ignite(0, 0, 0)
  dryField.step(2)
  wetField.step(2)
  rainyField.step(2, { rain: 1 })
  assert.ok(wetField.stats.fuelConsumed < dryField.stats.fuelConsumed * .3)
  assert.ok(rainyField.stats.fuelConsumed < dryField.stats.fuelConsumed * .4)
  const one = createFireFront({ columns: 1, rows: 1 })
  assert.equal(one.ignite(0, 0, 0), 1)
  assert.equal(one.heat[0], 1)
  assert.equal(one.quench(0, 0, 0, 1), 1)
  assert.equal(one.heat[0], 0)
  one.step(0)
  assert.equal(one.heat[0], 0)
})

test('default opt-ins preserve the original front exactly; fuel rate makes cells heterogeneous', () => {
  const columns = 15, rows = 11
  const defaultField = createFireFront({ columns, rows, seed: 812 })
  const explicitDefaults = createFireFront({
    columns,
    rows,
    seed: 812,
    radiation: 0,
    emberCapacity: 0,
    fuelRate: new Float32Array(columns * rows).fill(1)
  })
  assert.equal(defaultField.embers, null)
  assert.equal(defaultField.stats.embers, 0)
  defaultField.ignite(-1, 0, 0)
  explicitDefaults.ignite(-1, 0, 0)
  defaultField.step(1.25, { wind: [2, .5] })
  explicitDefaults.step(1.25, { wind: [2, .5] })
  for (const name of ['heat', 'fuel', 'moisture', 'char', 'smoke']) {
    assert.deepEqual(defaultField[name], explicitDefaults[name], `${name} changed with neutral opt-ins`)
  }

  const low = createFireFront({ columns: 7, rows: 1, fuelRate: new Float32Array(7).fill(.4) })
  const high = createFireFront({ columns: 7, rows: 1, fuelRate: new Float32Array(7).fill(1.8) })
  low.ignite(0, 0, 0)
  high.ignite(0, 0, 0)
  low.step(1)
  high.step(1)
  assert.ok(high.char[3] > low.char[3] * 2)
  assert.ok(high.stats.fuelConsumed > low.stats.fuelConsumed * 2)
})

test('short-range radiation can preheat across a one-cell gap without burning the gap', () => {
  const columns = 9, rows = 3
  const fuel = new Float32Array(columns * rows).fill(.82)
  for (let row = 0; row < rows; row++) fuel[row * columns + 4] = 0
  const contactOnly = createFireFront({ columns, rows, fuel })
  const radiant = createFireFront({ columns, rows, fuel, radiation: 1 })
  contactOnly.ignite(-1, 0, 0)
  radiant.ignite(-1, 0, 0)
  contactOnly.step(3)
  radiant.step(3)
  for (let row = 0; row < rows; row++) {
    const gap = row * columns + 4
    assert.equal(radiant.fuel[gap], 0)
    assert.equal(radiant.heat[gap], 0)
    assert.equal(radiant.char[gap], 0)
  }
  assert.equal(contactOnly.char[1 * columns + 5], 0)
  assert.ok(radiant.char[1 * columns + 5] > 0)
})

test('optional ember buffers are bounded, deterministic and ignite downwind beyond a firebreak', () => {
  const columns = 17, rows = 7
  const fuel = new Float32Array(columns * rows).fill(.82)
  for (let row = 0; row < rows; row++) fuel[row * columns + 6] = 0
  const options = {
    columns,
    rows,
    seed: -23,
    fuel,
    wind: [5, 0],
    emberCapacity: 48,
    emberRate: 120,
    emberRange: 4,
    emberLifetime: .6
  }
  const first = createFireFront(options)
  const second = createFireFront(options)
  const start = centre(4, 3, columns, rows)
  first.ignite(start.x, start.z, 0)
  second.ignite(start.x, start.z, 0)
  first.step(.8)
  second.step(.8)
  assert.ok(first.embers && first.embers.capacity === 48)
  assert.ok(first.embers.count > 0 && first.embers.count <= 48)
  assert.equal(first.stats.embers, first.embers.count)
  for (const name of ['heat', 'fuel', 'char', 'smoke']) assert.deepEqual(first[name], second[name])
  for (const name of ['fromColumn', 'fromRow', 'toColumn', 'toRow', 'progress', 'life', 'size', 'heat']) {
    assert.deepEqual(first.embers[name], second.embers[name])
    assert.equal(first.embers[name].length, 48)
  }
  for (let i = 0; i < first.embers.count; i++) {
    assert.ok(first.embers.fromColumn[i] >= 0 && first.embers.fromColumn[i] < columns)
    assert.ok(first.embers.toColumn[i] >= 0 && first.embers.toColumn[i] < columns)
    assert.ok(first.embers.fromRow[i] >= 0 && first.embers.fromRow[i] < rows)
    assert.ok(first.embers.toRow[i] >= 0 && first.embers.toRow[i] < rows)
    assert.ok(first.embers.progress[i] >= 0 && first.embers.progress[i] < 1)
    assert.ok(first.embers.life[i] > 0 && first.embers.size[i] > 0)
    assert.ok(first.embers.heat[i] >= 0 && first.embers.heat[i] <= 1)
  }
  let acrossGap = 0
  for (let row = 0; row < rows; row++) {
    const gap = row * columns + 6
    assert.equal(first.fuel[gap], 0)
    assert.equal(first.heat[gap], 0)
    assert.equal(first.char[gap], 0)
    for (let column = 7; column < columns; column++) acrossGap += first.char[row * columns + column] > .001 ? 1 : 0
  }
  assert.ok(acrossGap > 0, 'embers should create a spot fire beyond the non-burnable strip')
  first.reset()
  assert.equal(first.embers.count, 0)
  first.ignite(start.x, start.z, 0)
  first.step(.8)
  assert.deepEqual(first.embers.progress, second.embers.progress)
  assert.deepEqual(first.embers.toColumn, second.embers.toColumn)
})

test('fixed steps make equivalent time subdivisions repeatable and reset restores the seed state', () => {
  const options = {
    columns: 17,
    rows: 13,
    seed: -773,
    moisture: new Float32Array(17 * 13).fill(.15)
  }
  const whole = createFireFront(options)
  const pieces = createFireFront(options)
  const centreCell = { x: 0, z: 0 }
  whole.ignite(centreCell.x, centreCell.z, 1.4, .9)
  pieces.ignite(centreCell.x, centreCell.z, 1.4, .9)
  whole.step(1.2, { wind: [2, -1], rain: .1 })
  for (let i = 0; i < 72; i++) pieces.step(1 / 60, { wind: [2, -1], rain: .1 })
  for (const name of ['heat', 'fuel', 'moisture', 'char', 'smoke']) {
    assert.deepEqual(whole[name], pieces[name], `${name} differs after equivalent elapsed time`)
  }
  assert.equal(whole.stats.fixedSteps, pieces.stats.fixedSteps)
  const stable = Object.fromEntries(['heat', 'fuel', 'moisture', 'char', 'smoke'].map(name => [name, whole[name]]))
  const snapshot = Object.fromEntries(['heat', 'fuel', 'moisture', 'char', 'smoke']
    .map(name => [name, Array.from(whole[name])]))
  whole.reset()
  assert.equal(whole.stats.time, 0)
  assert.equal(whole.stats.fixedSteps, 0)
  assert.ok(whole.heat.every(value => value === 0))
  assert.ok(whole.char.every(value => value === 0))
  assert.ok(whole.smoke.every(value => value === 0))
  assert.ok(whole.fuel.every(value => value === Math.fround(.82)))
  whole.ignite(centreCell.x, centreCell.z, 1.4, .9)
  whole.step(1.2, { wind: [2, -1], rain: .1 })
  for (const name of Object.keys(snapshot)) {
    assert.equal(whole[name], stable[name])
    assert.deepEqual(Array.from(whole[name]), snapshot[name])
  }

  const withInitialWind = { columns: 15, rows: 15, seed: 33, wind: [4, 0] }
  const resetWind = createFireFront(withInitialWind)
  const freshWind = createFireFront(withInitialWind)
  resetWind.ignite(0, 0, 0)
  resetWind.step(.25, { wind: [-4, 0] })
  resetWind.reset()
  resetWind.ignite(0, 0, 0)
  resetWind.step(1.5)
  freshWind.ignite(0, 0, 0)
  freshWind.step(1.5)
  assert.deepEqual(resetWind.char, freshWind.char)
})

test('off-grid operations are safe, outputs are reusable, and controls reject invalid values', () => {
  const field = createFireFront({ columns: 7, rows: 7 })
  const out = {}
  assert.equal(field.ignite(10, 0, 0), 0)
  assert.equal(field.quench(10, 0, 0), 0)
  assert.equal(field.sample(4, 0, out), out)
  assert.equal(out.inside, false)
  assert.equal(out.index, -1)
  assert.equal(out.heat, 0)
  assert.equal(field.sample(-3.5, 0).inside, true)
  assert.equal(field.sample(3.5, 0).inside, false)
  assert.equal(field.ignite(4.5, 0, 1.5), 1)
  assert.throws(() => createFireFront({ columns: 0 }), RangeError)
  assert.throws(() => createFireFront({ columns: 3, rows: 2, fuel: [.5] }), RangeError)
  assert.throws(() => createFireFront({ columns: 1, rows: 1, fuel: [-1] }), RangeError)
  assert.throws(() => createFireFront({ columns: 1, rows: 1, moisture: [NaN] }), TypeError)
  assert.throws(() => createFireFront({ columns: 1, rows: 1, fuelRate: [2.1] }), RangeError)
  assert.throws(() => createFireFront({ columns: 1, rows: 1, elevation: [Infinity] }), TypeError)
  assert.throws(() => createFireFront({ wind: [0] }), TypeError)
  assert.throws(() => field.ignite(0, 0, -1), RangeError)
  assert.throws(() => field.quench(0, 0, 1, 2), RangeError)
  assert.throws(() => field.step(-.01), RangeError)
  assert.throws(() => field.step(.01, { wind: [NaN, 0] }), TypeError)
  assert.throws(() => field.step(.01, { rain: 1.1 }), RangeError)
  assert.throws(() => field.step(.01, { radiation: 1.1 }), RangeError)
  assert.throws(() => field.sample(NaN, 0), TypeError)
})

test('a medium grid runs a fixed second of work with bounded, stable arrays', () => {
  const field = createFireFront({ columns: 120, rows: 96, seed: 87 })
  const heat = field.heat, fuel = field.fuel, smoke = field.smoke
  field.ignite(-2, 0, .5)
  const start = performance.now()
  field.step(1, { wind: [1, 2] })
  const elapsed = performance.now() - start
  assert.ok(elapsed < 8000, `one second of a 120 x 96 grid took ${elapsed.toFixed(1)} ms`)
  assert.equal(field.heat, heat)
  assert.equal(field.fuel, fuel)
  assert.equal(field.smoke, smoke)
  assert.ok(field.heat.every(Number.isFinite))
  assert.ok(field.smoke.every(Number.isFinite))

  const enhanced = createFireFront({
    columns: 120,
    rows: 96,
    seed: 87,
    radiation: .35,
    emberCapacity: 64,
    emberRate: 1.5
  })
  enhanced.ignite(-2, 0, .5)
  const enhancedStart = performance.now()
  enhanced.step(.5, { wind: [1, 2] })
  const enhancedElapsed = performance.now() - enhancedStart
  assert.ok(enhancedElapsed < 8000, `opt-in effects took ${enhancedElapsed.toFixed(1)} ms`)
  assert.ok(enhanced.embers.count <= 64)
  assert.ok(enhanced.stats.embers <= 64)
})

test('damage cues run on the fixed clock at any frame rate and survive a quench',()=>{
  const base={columns:4,rows:1,fuel:[1,1,.13,0],seed:11}
  assert.equal(createFireFront(base).charredAt,null)
  const levels=[0,.37,.45,.53]
  const front=createFireFront({...base,charThreshold:levels})
  const stepwise=createFireFront({...base,charThreshold:(_,z,i)=>levels[i]})
  const stamps=front.charredAt
  assert.ok(stamps.every(v=>v===-1))
  front.ignite(0,0,10)
  front.step(8)
  assert.ok(Math.abs(stamps[0]-1/60)<1e-7)
  assert.ok(stamps[1]>1&&stamps[1]<3)
  assert.equal(stamps[2],-1)
  assert.equal(stamps[3],-1)
  stepwise.ignite(0,0,10)
  for(let i=0;i<8*37;i++)stepwise.step(1/37)
  assert.deepEqual(stamps,stepwise.charredAt)
  front.quench(0,0,10)
  front.step(6)
  assert.deepEqual(stamps,stepwise.charredAt)
  front.reset()
  assert.equal(stamps,front.charredAt)
  assert.ok(stamps.every(v=>v===-1))
  assert.throws(()=>createFireFront({...base,charThreshold:[0]}),/charThreshold/)
  assert.throws(()=>createFireFront({...base,charThreshold:()=>1.1}),/charThreshold/)
})
