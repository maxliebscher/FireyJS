import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {createFireModule, fireSignalKeys, readFireWeather} from '../src/host.js'
import {createMetalwork} from '../src/metalwork.js'

let engineContract
try {
  engineContract = await import('../../FeldenEngine-launch/src/modules/module-contract.js')
} catch (error) {
  if(error.code!=='ERR_MODULE_NOT_FOUND'||!error.message.includes('module-contract.js'))throw error
  engineContract = null
}

function signalsWith(values = {}) {
  const data = {...values}
  return {
    get(key) { return data[key] },
    set(key, value) { data[key] = value; return true },
    snapshot() { return {...data} },
    get time() { return data.time },
    set time(value) { data.time = value }
  }
}

function fakeEffect(kind = 'fire') {
  const object = new Group()
  const setCalls = []
  const updateTimes = []
  const viewCalls = []
  let disposeCount = 0
  const effect = {
    kind,
    object,
    state: {time: 0, power: .25, heat: .2, soot: .5, smoke: .3},
    set(options) { setCalls.push({...options}) },
    update(time) {
      updateTimes.push(time)
      this.state.time = time
      this.state.heat = Math.min(1, time / 10)
      return this.state
    },
    prepareView(ctx) { viewCalls.push(ctx) },
    dispose() { disposeCount++ }
  }
  return {effect, setCalls, updateTimes, viewCalls, get disposeCount() { return disposeCount }}
}

test('readFireWeather handles wind vectors and numeric directions, and gates water level', () => {
  const vector = readFireWeather({
    windSpeed: 3,
    windDir: {x: 0, y: 0, z: -2},
    rainIntensity: .4,
    wetness: .2,
    snowIntensity: .1,
    waterLevel: 0
  })
  assert.ok(Math.abs(vector.wind[0]) < 1e-12)
  assert.equal(vector.wind[1], -3)
  assert.deepEqual([vector.rain, vector.wetness, vector.snow], [.4, .2, .1])
  assert.equal('waterLevel' in vector, false)

  const angle = readFireWeather({windSpeed: 2, windDir: Math.PI / 2, waterLevel: 1.4}, {includeWaterLevel: true})
  assert.ok(Math.abs(angle.wind[0]) < 1e-12)
  assert.ok(Math.abs(angle.wind[1] - 2) < 1e-12)
  assert.equal(angle.waterLevel, 1.4)
  assert.deepEqual(readFireWeather({windSpeed: 0, windDir: {x: 1, z: 0}}), {})
})

test('the adapter maps only supported weather options, exposes namespaced aggregates and owns mounting', () => {
  const stub = fakeEffect('area')
  const {effect, setCalls, updateTimes, viewCalls} = stub
  const scene = new Group()
  const signals = signalsWith({
    time: 0,
    windSpeed: 2,
    windDir: {x: 0, z: 1},
    rainIntensity: .3,
    wetness: .2,
    snowIntensity: .7,
    waterLevel: 4
  })
  const module = createFireModule({effect, scene, id: 'yard-east', includeWaterLevel: true})
  module.init({signals})
  assert.equal(effect.object.parent, scene)

  const view = {camera: 'view'}
  module.prepareView(view)
  assert.deepEqual(viewCalls, [view])
  signals.time = 2.5
  const state = module.update({signals, time: 2.5})

  assert.equal(updateTimes.at(-1), 2.5)
  assert.deepEqual(setCalls, [{wind: [0, 2], rain: .7}])
  assert.equal(state.weather.waterLevel, 4)
  assert.equal(state.effect, effect.state)
  assert.equal(state.heat, .25)
  assert.equal(state.smoke, .3)
  assert.equal(signals.get('fireyjs.yard-east.heat'), .25)
  assert.equal(signals.get('fireyjs.yard-east.smoke'), .3)
  assert.deepEqual(module.writes, ['fireyjs.yard-east.heat', 'fireyjs.yard-east.smoke'])

  module.dispose()
  module.dispose()
  assert.equal(stub.disposeCount, 1)
  assert.equal(effect.object.parent, null)
  assert.equal(signals.get(module.signalKeys.heat), 0)
})

test('missing weather does not overwrite effect defaults, and custom ids do not collide', () => {
  const first = fakeEffect('fire')
  const second = fakeEffect('fire')
  const signals = signalsWith({time: 1})
  const left = createFireModule({effect: first.effect, id: 'left'})
  const right = createFireModule({effect: second.effect, id: 'right'})
  left.init({signals})
  right.init({signals})
  left.update({signals})
  right.update({signals})
  assert.deepEqual(first.setCalls, [])
  assert.deepEqual(second.setCalls, [])
  assert.notDeepEqual(left.writes, right.writes)
  assert.deepEqual(left.signalKeys, fireSignalKeys('left'))
  left.dispose()
  right.dispose()
})

test('unsupported weather fields are filtered for effects that have no internal fire', () => {
  const stub = fakeEffect('metalwork')
  stub.effect.state.cooling = 0
  const signals = signalsWith({
    time: 1,
    windSpeed: 3,
    windDir: {x: 1, z: 0},
    rainIntensity: .4,
    wetness: .2,
    snowIntensity: .1
  })
  const module = createFireModule({effect: stub.effect, id: 'cold-forge'})
  module.init({signals})
  module.update({signals})
  assert.deepEqual(stub.setCalls, [{cooling: .4}])
  signals.set('rainIntensity', undefined)
  signals.set('wetness', undefined)
  signals.set('snowIntensity', undefined)
  module.update({signals, time: 2})
  assert.deepEqual(stub.setCalls, [{cooling: .4}, {cooling: 0}])
  module.dispose()
})

test('failed effect.set does not poison cached weather transitions', () => {
  const stub = fakeEffect('area')
  let failOnce = true
  const originalSet = stub.effect.set
  stub.effect.set = options => {
    if (failOnce) { failOnce = false; throw new Error('transient') }
    return originalSet(options)
  }
  const signals = signalsWith({time: 1, rainIntensity: .6})
  const module = createFireModule({effect: stub.effect, id: 'retry-rain'})
  module.init({signals})
  assert.throws(() => module.update({signals, time: 1}), /transient/)
  module.update({signals, time: 2})
  assert.deepEqual(stub.setCalls, [{rain: .6}])
  module.dispose()
})

test('a real metalwork effect can be driven by a small fake host without a renderer loop', async () => {
  const effect = await createMetalwork({preset: 'temper', seed: 27})
  const scene = new Group()
  const signals = signalsWith({time: 0})
  const host = {scene, signals}
  const module = createFireModule({effect, id: 'temper-bench'})
  module.init(host)
  signals.time = 4.25
  const result = module.update(host)
  assert.equal(effect.state.time, 4.25)
  assert.equal(result.effect, effect.state)
  assert.ok(result.heat >= 0 && result.heat <= 1)
  assert.equal(signals.get(module.signalKeys.heat), result.heat)
  assert.equal(effect.object.parent, scene)
  module.dispose()
  assert.equal(effect.object.parent, null)
})

test('a real FeldenEngine host drives a live fixture and front on the same weather clock', {
  skip: !engineContract ? 'Requires the optional FeldenEngine sibling' : false
}, async()=>{
  const {createFireFixture,createFireArea,createFireFront}=await import('fireyjs')
  const scene=new Group(),signals=engineContract.createWorldSignals({windDir:[0,0,1],windSpeed:2.5})
  const host=engineContract.createModuleHost({engine:{scene},signals})
  const fixture=await createFireFixture({preset:'campfire',burnRate:1})
  const front=createFireFront({columns:9,rows:9})
  const grove=await createFireArea({front})
  grove.ignite()
  const a=createFireModule({effect:fixture,id:'camp'})
  const b=createFireModule({effect:grove,id:'grove'})
  host.use(a);host.use(b)
  try {
    assert.equal(scene.children.length,2)
    signals.time=1.5
    host.update({signals},87)
    assert.equal(fixture.state.time,1.5)
    assert.ok(fixture.state.fuel<1)
    assert.ok(fixture.fire.state.windZ>0)
    assert.ok(front.stats.time===1.5 && front.stats.burning>0)
    assert.ok(signals.get(a.signalKeys.heat)>0)
    assert.ok(signals.get(b.signalKeys.smoke)>0)
    assert.notEqual(signals.get(a.signalKeys.heat),signals.get(b.signalKeys.heat))
    signals.windSpeed=0
    signals.set('rainIntensity',.74)
    host.update({signals,time:1.75},88)
    assert.equal(fixture.fire.state.windZ,0)
    assert.equal(b.state.weather.rain,.74)
    host.unmount('camp')
    assert.equal(scene.children.length,1)
    assert.equal(signals.get(a.signalKeys.heat),0)
    assert.equal(signals.ownerOf(b.signalKeys.heat),'grove')
  } finally {host.dispose()}
  assert.equal(scene.children.length,0)
})

test('the optional FeldenEngine ModuleHost mounts, prepares, updates and releases the wrapper', {
  skip: !engineContract ? 'FeldenEngine sibling is not present in this standalone package' : false
}, () => {
  const {createWorldSignals, createModuleHost} = engineContract
  const {effect, viewCalls} = fakeEffect('fire')
  const signals = createWorldSignals({time: 0})
  const host = createModuleHost({signals})
  const module = createFireModule({effect, id: 'engine-fire'})
  host.use(module)
  assert.equal(signals.ownerOf(module.signalKeys.heat), module.id)
  signals.time = 3.75
  host.prepareView({view: 1})
  host.update({signals, time: 3.75})
  assert.equal(effect.state.time, 3.75)
  assert.deepEqual(viewCalls, [{view: 1}])
  host.dispose()
  assert.equal(signals.ownerOf(module.signalKeys.heat), undefined)
  assert.equal(signals.get(module.signalKeys.heat), 0)
})
