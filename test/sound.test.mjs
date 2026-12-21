import test from 'node:test'
import assert from 'node:assert/strict'
import { makeTrack,soundFor } from '../demo/soundtrack.js'
import { firePresets } from '../src/presets.js'
import { synthesis } from '../src/acoustics.js'
import { createFireSound, renderFireSound } from '../src/sound.js'

function analyse(samples) {
  let power = 0, peak = 0, edge = 0, mean = 0
  for (let i = 0; i < samples.length; ++i) {
    const value = samples[i]
    assert.ok(Number.isFinite(value))
    power += value * value
    mean += value
    peak = Math.max(peak, Math.abs(value))
    if (i) edge += (value - samples[i - 1]) ** 2
  }
  return { rms: Math.sqrt(power / samples.length), peak, mean: mean / samples.length, brightness: edge / Math.max(power, 1e-12) }
}

test('seeded PCM is repeatable, stereo and bounded at common output rates', () => {
  for (const sampleRate of [8000, 24000, 44100, 48000, 96000]) {
    const options = { profile: 'wood', seed: 319, duration: .8, sampleRate, intensity: .72, wind: .4 }
    const first = renderFireSound(options)
    const repeat = renderFireSound(options)
    assert.deepEqual(first, repeat)
    assert.equal(first[0].length, Math.ceil(options.duration * sampleRate))
    assert.notDeepEqual(first[0], first[1])
    assert.equal(first[0][0], 0)
    assert.equal(first[1][first[1].length - 1], 0)
    for (const channel of first) {
      const { peak, mean } = analyse(channel)
      assert.ok(peak <= .941)
      assert.ok(Math.abs(mean) < .02)
    }
    assert.notDeepEqual(first[0], renderFireSound({ ...options, seed: 320 })[0])
  }
  assert.deepEqual(renderFireSound({ intensity: 0, duration: .2, sampleRate: 8000 }), [
    new Float32Array(1600), new Float32Array(1600)
  ])
  assert.deepEqual(renderFireSound({ gain: 0, duration: .2, sampleRate: 8000 }), [
    new Float32Array(1600), new Float32Array(1600)
  ])
})

test('a scored impact changes only its own window and cannot clip the sum', () => {
  const options={profile:'forge', seed:61, duration:1, sampleRate:24000, intensity:1}
  const [clean]=renderFireSound(options)
  const bursts=[{time:.25,strength:.94},{time:.25,strength:.92}]
  const [struck]=renderFireSound({...options,bursts})
  assert.deepEqual(struck.slice(0,6000),clean.slice(0,6000))
  assert.deepEqual(struck.slice(21400),clean.slice(21400))
  assert.ok(analyse(struck.slice(6000,7120)).rms>analyse(clean.slice(6000,7120)).rms*2)
  assert.ok(analyse(struck).peak<=.941)
  assert.throws(()=>renderFireSound({...options,bursts:[{time:1}]}),/outside/)
  assert.throws(()=>renderFireSound({profile:'constructor'}),/Unknown/)
})

test('profiles have distinct bodies and the wick stays close to silent', () => {
  const render = profile => renderFireSound({ profile, seed: 22, duration: 2, sampleRate: 24000, intensity: .82 })
  const levels = Object.fromEntries(['wick', 'wood', 'gas', 'wild', 'arc', 'forge', 'smelt', 'lava', 'magic',
    'afterburner', 'methalox', 'vacuum', 'hall', 'pyroclastic']
    .map(profile => [profile, analyse(render(profile)[0])]))
  assert.ok(levels.wick.rms < levels.wood.rms * .22)
  assert.ok(levels.wild.rms > levels.wick.rms * 6)
  assert.ok(levels.arc.brightness > levels.lava.brightness * 1.15)
  assert.ok(levels.gas.brightness > levels.lava.brightness)
  assert.ok(levels.forge.brightness > levels.lava.brightness)
  assert.ok(levels.smelt.rms > levels.wick.rms)
  assert.ok(levels.afterburner.brightness < 1.3 && levels.methalox.brightness < 1.3)
  assert.ok(levels.vacuum.rms < levels.wood.rms * .05)
  assert.ok(levels.hall.rms > levels.vacuum.rms * 5 && levels.hall.rms < levels.wood.rms)
  assert.ok(levels.pyroclastic.rms > levels.gas.rms)

  function lowBand(samples) {
    let value = 0, power = 0
    const alpha = 1 - Math.exp(-2 * Math.PI * 180 / 24000)
    for (const sample of samples) { value += alpha * (sample - value); power += value * value }
    return Math.sqrt(power / samples.length)
  }
  assert.ok(lowBand(render('methalox')[0]) > lowBand(render('gas')[0]) * 1.7)
})

test('loop output closes smoothly at its boundary and aliases resolve deterministically', () => {
  const [left, right] = renderFireSound({ profile: 'campfire', seed: 4, duration: 2, sampleRate: 24000, loop: true })
  assert.equal(left.length, 48000 - 1920)
  assert.equal(right.length, left.length)
  assert.ok(Math.abs(left[0] - left.at(-1)) < .07)
  assert.deepEqual([left, right], renderFireSound({ profile: 'wood', seed: 4, duration: 2, sampleRate: 24000, loop: true }))
  assert.throws(() => renderFireSound({ profile: 'plasma' }), /Unknown fire profile/)
  assert.throws(() => renderFireSound({ sampleRate: 7999 }), /sampleRate/)
})

test('pan and distance change the rendered position and acoustic reach', () => {
  const options = { profile: 'wood', seed: 77, duration: 1, sampleRate: 24000, intensity: .8 }
  const [nearLeft, nearRight] = renderFireSound(options)
  const [pannedLeft, pannedRight] = renderFireSound({ ...options, pan: -.85 })
  const near = analyse(nearLeft)
  const far = analyse(renderFireSound({ ...options, distance: 80 })[0])
  assert.ok(analyse(pannedLeft).rms > analyse(pannedRight).rms * 2.2)
  assert.ok(far.rms < near.rms * .5)
  assert.ok(far.brightness < near.brightness)
  assert.ok(analyse(nearRight).rms > 0)
})

class FakeParam {
  constructor(value = 0) { this.value = value; this.events = [] }
  cancelAndHoldAtTime(time) { this.events.push(['hold', time]) }
  cancelScheduledValues(time) { this.events.push(['cancel', time]) }
  setValueAtTime(value, time) { this.value = value; this.events.push(['set', value, time]) }
  linearRampToValueAtTime(value, time) { this.value = value; this.events.push(['ramp', value, time]) }
}

function fakeContext(sampleRate = 8000) {
  const sources = [], gains = [], filters = [], panners = []
  const context = {
    sampleRate, currentTime: 3, state: 'suspended', destination: { connected: 0 },
    resume() { assert.fail('FireyJS must leave context permission to the host') },
    createBuffer(channels, length, sampleRate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length))
      return { duration: length / sampleRate, sampleRate, copyToChannel(samples, channel) { data[channel].set(samples) }, getChannelData(channel) { return data[channel] } }
    },
    createGain() {
      const node = { gain: new FakeParam(), connections: 0, target: null,
        connect(target) { this.connections++; this.target = target; if (target === context.destination) target.connected++ },
        disconnect() { if (this.target === context.destination && this.connections) this.target.connected--; this.connections = 0 } }
      gains.push(node)
      return node
    },
    createBiquadFilter() {
      const node = { type: '', frequency: new FakeParam(3500), connections: 0, connect() { this.connections++ }, disconnect() { this.connections = 0 } }
      filters.push(node)
      return node
    },
    createStereoPanner() {
      const node = { pan: new FakeParam(), connections: 0, connect() { this.connections++ }, disconnect() { this.connections = 0 } }
      panners.push(node)
      return node
    },
    createBufferSource() {
      const node = { buffer: null, loop: false, playbackRate: new FakeParam(1), onended: null, connections: 0, starts: 0, stops: [],
        connect() { this.connections++ }, disconnect() { this.connections-- }, start() { this.starts++ }, stop(at) { this.stops.push(at) } }
      sources.push(node)
      return node
    }
  }
  return { context, sources, gains, filters, panners }
}

test('controller leaves permission with the host, updates live controls and disposes every voice', () => {
  const { context, sources, gains, filters, panners } = fakeContext()
  const fire = createFireSound({ context, seed: 8, profile: 'wood' })
  assert.equal(sources.length, 1)
  assert.equal(sources[0].starts, 1)
  assert.equal(sources[0].loop, true)
  assert.ok(sources[0].buffer.duration < 5.3)
  assert.ok(gains.some(node=>node.gain.events.some(([kind, value]) => kind === 'ramp' && value === 1)))
  assert.equal(fire.gain, .34)
  assert.equal(fire.set({ intensity: .81, wind: .55, distance: 18, pan: -.3 }), true)
  assert.equal(sources.length, 1)
  assert.ok(filters[0].frequency.events.some(([kind]) => kind === 'ramp'))
  assert.ok(panners[0].pan.events.some(([kind, value]) => kind === 'ramp' && value === -.3))
  assert.equal(fire.intensity, .81)
  assert.equal(fire.set({ profile: 'afterburner' }), true)
  assert.equal(sources.length, 2)
  assert.ok(sources[1].playbackRate.value < 1)
  assert.equal(fire.set({ intensity: 1 }), true)
  assert.equal(sources[1].playbackRate.value, 1)
  assert.equal(fire.set({ profile: 'welding' }), true)
  assert.equal(fire.profile, 'arc')
  assert.equal(sources.length, 3)
  assert.ok(sources[0].stops[0] > context.currentTime)
  assert.equal(fire.set({ gain: .21 }), true)
  assert.equal(fire.gain, .21)
  assert.equal(sources.length, 3)
  assert.ok(gains[0].gain.events.some(([kind]) => kind === 'ramp'))
  assert.equal(fire.burst(.7), true)
  assert.equal(sources.length, 4)
  assert.equal(fire.burst(0), false)
  assert.throws(() => fire.set({ intensity: .2, wind: NaN }), /wind/)
  assert.equal(fire.intensity, 1)
  assert.equal(fire.profile, 'arc')
  assert.throws(() => fire.set({ unsupported: 1 }), /Unknown fire control/)
  fire.dispose()
  assert.equal(fire.disposed, true)
  assert.equal(fire.set({ gain: .1 }), false)
  assert.equal(fire.burst(), false)
  assert.ok(sources.every(source => source.stops.length > 0))
  for (const source of [...sources]) source.onended?.()
  assert.equal(context.destination.connected, 0)
})

test('high-rate contexts use a compact resampled loop for fast live profile swaps', () => {
  const { context, sources } = fakeContext(48000)
  const fire = createFireSound({ context, seed: 39, profile: 'methalox' })
  assert.equal(sources[0].buffer.sampleRate, 24000)
  fire.set({ profile: 'vacuum' })
  assert.equal(sources[1].buffer.sampleRate, 24000)
  fire.dispose()
  for (const source of [...sources]) source.onended?.()
})

test('continuous synthesis keeps pressure, vents and echoes across worklet blocks', () => {
  for(const name of ['wood','lava'])checkStream(name)
})

function checkStream(name){
  const full=synthesis(name,711,24000), chunks=synthesis(name,711,24000)
  const n=128*80
  const whole=[new Float32Array(n),new Float32Array(n)]
  const split=[new Float32Array(n),new Float32Array(n)]
  full(...whole)
  for(let i=0;i<n;i+=128)chunks(split[0].subarray(i,i+128),split[1].subarray(i,i+128))
  assert.deepEqual(whole,split)
  assert.ok(analyse(whole[0]).rms>.003)
  assert.notDeepEqual(whole[0],whole[1])
}

test('the fire crack follows its scored stereo position at the exact same time', () => {
  const opts={profile:'wood',seed:714,sampleRate:24000,duration:1,intensity:1}
  const [cleanL,cleanR]=renderFireSound(opts)
  const [left,right]=renderFireSound({...opts,bursts:[{time:.3,strength:1,pan:-1}]})
  assert.deepEqual(right,cleanR)
  assert.deepEqual(left.subarray(0,7200),cleanL.subarray(0,7200))
  assert.notDeepEqual(left.subarray(7200,8230),cleanL.subarray(7200,8230))
  assert.deepEqual(left.subarray(12000),cleanL.subarray(12000))
})

test('valves and contact sounds have independent envelopes while a cold fuel bed is silent',()=>{
  const base={profile:'wick',seed:343,intensity:0,duration:1,sampleRate:16000}
  const sounds=[]
  for(const cue of ['spark','match','flint','valve','latch','breath','quench','catch']){
    const [a,b]=renderFireSound({...base,bursts:[{time:.25,pan:.74,cue}]})
    assert.equal(analyse(b.subarray(0,4000)).peak,0)
    assert.ok(analyse(b).rms>analyse(a).rms*1.65)
    assert.ok(analyse(b).peak<.95&&analyse(b).peak>.012)
    sounds.push(analyse(b).brightness)
  }
  assert.equal(new Set(sounds).size,8)
  const {context,sources}=fakeContext(48000)
  const player=createFireSound({context,intensity:0})
  assert.equal(player.burst(),false)
  assert.equal(player.burst(.64,0,'match'),true)
  assert.equal(sources.length,2)
  assert.throws(()=>player.burst(.6,0,'missing'),/cue/)
  player.dispose()
})

test('a burner valve clicks once at each threshold independent of gain update intervals',async()=>{
  const {context,sources}=fakeContext()
  context.resume=()=>{context.state='running'}
  context.close=()=>{context.state='closed'}
  const track=makeTrack()
  const state={seconds:0,volumeGain:.67,wind:0,seed:911,lit:true}
  const study={entry:{id:'balloon',shot:[0,0,0,0,0]},effect:{state:{power:1}},orbit:{yaw:0,zoom:1}}
  globalThis.document={hidden:false}
  globalThis.AudioContext=class {constructor(){return context}}
  try{
    await track.toggle(study,state)
    for(let i=1;i<=360;i++){
      state.seconds=i/60
      track.sync(study,state)
    }
    assert.equal(sources.filter(voice=>!voice.loop).length,3,'open, close, reopen')
    state.seconds=1
    track.sync(study,state)
    assert.equal(sources.length,4,'a seek should not trigger a valve')
  }finally{
    track.dispose()
    delete globalThis.document
    delete globalThis.AudioContext
  }
})

test('a scene cut drops the old ringing anvil even when the new study also uses forge',async()=>{
  const {context,sources,gains}=fakeContext(8000)
  context.resume=()=>{context.state='running'}
  context.close=()=>{context.state='closed'}
  context.suspend=()=>{context.state='suspended'}
  const track=makeTrack()
  const state={seconds:2,volumeGain:.67,wind:0,seed:911,lit:true,intensity:1}
  const rig=id=>({entry:{id,shot:[0,0,0,0,0]},effect:{state:{power:1},fire:{state:{}}},orbit:{yaw:0,zoom:1}})
  const hammer=rig('forging'),blade=rig('temper')
  globalThis.document={hidden:false}
  globalThis.AudioContext=class {constructor(){return context}}
  try{
    await track.toggle(hammer,state)
    hammer.effect.fire.state.burstAt=2.09
    state.seconds=2.096
    track.sync(hammer,state)
    assert.equal(sources.length,2)
    assert.equal(sources[1].connections,1)
    context.currentTime=3.31
    track.quiet();state.seconds=1
    const gate=gains[0].gain
    assert.deepEqual(gate.events.at(-1),['ramp',0,3.31+.018])
    context.currentTime=3.38
    context.state='suspended'
    track.sync(blade,state,true)
    assert.equal(context.state,'running')
    assert.deepEqual(gate.events.slice(-2),[['set',0,3.38],['ramp',1,3.38+.008]])
    assert.equal(sources.length,3)
    assert.equal(sources[0].connections,0)
    assert.equal(sources[1].connections,0)
    assert.equal(sources[2].connections,1)
    assert.ok(sources[2].loop)
    context.currentTime+=.002
    track.quiet()
    assert.equal(gate.events.at(-2)[0],'hold')
    assert.equal(context.destination.connected,1)
  }finally{track.dispose();delete globalThis.document;delete globalThis.AudioContext}
  assert.equal(context.destination.connected,0)
})

test('inlet pressure affects the continuous sound with no step at a block boundary',()=>{
  const pulse=synthesis('wood',493,48000)
  const still=synthesis('wood',493,48000)
  const n=2048
  const loud=[new Float32Array(n),new Float32Array(n)]
  const quiet=[new Float32Array(n),new Float32Array(n)]
  pulse(...loud);still(...quiet)
  assert.deepEqual(loud,quiet)
  pulse(...loud,1,.09,1.42);still(...quiet,1,.09,1)
  assert.ok(Math.abs(loud[0][0]-quiet[0][0])<.001)
  assert.notDeepEqual(loud,quiet)
  const p=createFireSound({context:fakeContext().context})
  assert.equal(p.drive,1)
  assert.equal(p.set({drive:1.32}),true)
  assert.equal(p.drive,1.32)
  assert.throws(()=>p.set({drive:NaN}),/finite/)
  p.dispose()
})

test('camera, air and fuel automation are independent of frame-rate pressure',()=>{
  const {context,filters,gains,panners,sources}=fakeContext(48000)
  const fire=createFireSound({context})
  const air=filters[0].frequency
  const targets=[]
  air.setTargetAtTime=(value,at,tc)=>targets.push({value,at,tc})
  for(let i=1;i<=86;i++) {
    context.currentTime+=1/30
    fire.set({drive:1+.16*Math.sin(i),gain:.42+.05*Math.sin(i)})
  }
  for(const param of [air,panners[0].pan,gains[1].gain,sources[0].playbackRate]){
    assert.equal(param.events.length,0)
  }
  assert.equal(targets.length,0)
  fire.set({wind:.21})
  fire.set({pan:.3})
  fire.set({intensity:.82})
  assert.equal(targets.length,1)
  fire.set({distance:23})
  assert.equal(targets.length,2)
  assert.ok(targets[1].value<targets[0].value)
  assert.ok(targets[1].tc>0&&targets[1].tc<.1)
  assert.equal(air.events.length,0)
  fire.dispose(true)
})

test('engine presets identify the same sound as their study, including the two torch mounts',()=>{
  for(const [id,p] of Object.entries(firePresets)){
    assert.equal(soundFor(id),p.sound)
    assert.equal(typeof synthesis(p.sound,481,24000),'function')
  }
  assert.notEqual(soundFor('campfire'),soundFor('brazier'))
  assert.notEqual(soundFor('torch'),soundFor('sconce'))
  assert.notEqual(soundFor('forest'),soundFor('city'))
})

test('fallen timber sounds after a quench, with no cluster of duplicate hits on redraw or seek',async()=>{
  const {context,sources}=fakeContext()
  context.resume=()=>{context.state='running'}
  context.close=()=>{context.state='closed'}
  const track=makeTrack()
  const state={seconds:4.7,volumeGain:.67,wind:0,seed:911,lit:false,intensity:1,area:true}
  const impact={x:11,z:5,strength:.8}
  const study={entry:{id:'forest',shot:[0,0,0,38.93,.7]},orbit:{yaw:0,zoom:.8},
    effect:{state:{power:0,energy:0,centerX:0,centerZ:0,failure:impact}}}
  globalThis.document={hidden:false}
  globalThis.AudioContext=class {constructor(){return context}}
  try{
    await track.toggle(study,state)
    assert.equal(sources.length,1)
    for(const t of [4.71,4.71,4.73,5.03,5.19,7.14,2.1]){state.seconds=t;track.sync(study,state,true)}
    assert.equal(sources.length,2)
    const b=sources[1].buffer
    const l=analyse(b.getChannelData(0)),r=analyse(b.getChannelData(1))
    assert.ok(r.rms>l.rms*1.38&&r.peak<.95&&r.peak>.046)
    assert.ok(analyse(b.getChannelData(0).subarray(1600,3520)).rms>.002)
  }finally{track.dispose();delete globalThis.document;delete globalThis.AudioContext}
})
