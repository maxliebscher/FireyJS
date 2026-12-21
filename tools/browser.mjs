import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { catalog } from '../demo/catalog.js'
import { inspect } from './chromium.mjs'
import { serve } from './serve.mjs'

const gpu=process.argv.includes('--gpu'),backend=gpu?'gpu':'gl'
const server=await serve()
const {url}=server
const {browser,page,errors}=await inspect({width:840,height:500,gpu})
const metrics=()=>page.evaluate(()=>fireyLab.metrics())
const click=id=>page.locator('#'+id).click()
const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==='true')
const shot=async label=>page.screenshot({path:'test-results/'+backend+'-'+label+'.png'})
const pick=async (id,extra='')=>{
  await page.evaluate(q=>fireyLab.show(q),'?scene='+id+'&paused&'+extra)
  await page.waitForFunction(()=>!fireyLab.metrics().running)
  assert.equal((await metrics()).id,id)
}
const failures=[]
function check(value,message){
  if(!value){failures.push(message);console.error(message)}
}
const report={renderer:gpu?'WebGPU':'WebGL 2',scenes:[],timing:[]}

async function framePair(){
  return page.evaluate(async()=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
    const w=canvas.width=268,h=canvas.height=158
    const t=fireyLab.metrics().time
    async function sample(time){
      const image=new Image()
      image.src=fireyLab.still({time,mime:'image/png'})
      await image.decode()
      ctx.drawImage(image,0,0,w,h)
      return ctx.getImageData(0,0,w,h).data
    }
    const a=await sample(t),b=await sample(t+.37)
    let sum=0,motion=0,peak=0,low=255,clipped=0
    for(let i=0;i<a.length;i+=4){
      const y=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2]
      peak=Math.max(peak,y);low=Math.min(low,y);sum+=y
      clipped+=y>250?1:0
      motion+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
    }
    return {mean:sum/(w*h),contrast:peak-low,clipped:clipped/(w*h),motion:motion/(w*h*3)}
  })
}

async function catalogChecks(){
  for(const entry of catalog){
    const t=performance.now()
    await pick(entry.id,'clean')
    const samples=await framePair(),m=await metrics()
    const {id,calls,triangles,geometries,textures}=m
    check(m.renderer===report.renderer,id+' backend mismatch')
    check(samples.mean>2 && samples.contrast>36,id+' missing image '+JSON.stringify(samples))
    check(samples.motion>.0001,id+' no change after 370 ms')
    check(samples.clipped<.08,id+' excessive clipping')
    check(calls>0&&triangles>0,id+' missing geometry')
    report.scenes.push({id,calls,triangles,geometries,textures,...samples})
    console.log(id,Math.round(performance.now()-t)+'ms',calls,triangles,samples.mean.toFixed(2),samples.motion.toFixed(3))
    if(errors.length)throw Error(errors[0])
  }
}

// Revisit a fixed frame with a changed projection and confirm that the
// clipped integration has no trace of the intervening view.
async function cameraChecks(){
  await pick('campfire','clean&t=3.14')
  const result=await page.evaluate(async()=>{
    const lab=fireyLab,{study}=lab.get()
    const clipped=study.effect.fire.object.getObjectByName('FireyJS • wood')
    const orbit={...study.orbit}
    function capture(pose){return lab.still({orbit:pose,mime:'image/png'})}
    const a=capture(orbit)
    const b=capture({yaw:1.886,pitch:1.09,zoom:.58})
    const c=capture(orbit)
    return {usesDepth:!clipped.material.depthTest,moved:a!==b,recovered:a===c}
  })
  assert.ok(result.usesDepth&&result.moved&&result.recovered,JSON.stringify(result))
  await pick('campfire','clean&slabs')
  assert.ok(await page.evaluate(()=>fireyLab.get().study.effect.fire.object.getObjectByName('FireyJS • wood').material.depthTest))
  await pick('gas','clean&t=0')
  const powers=await page.evaluate(()=>{
    const lab=fireyLab
    return [0,.148,.491].map(time=>{
      lab.frame({time})
      const {state}=lab.get().study.effect.fire
      return state.power*state.radiance
    })
  })
  assert.ok(powers[0]===0&&powers[1]>0&&powers[2]>powers[1],JSON.stringify(powers))
}

// Count synchronous program builds at the first contact. The frame
// rate alone can hide a one-time stall once the tool has warmed up.
async function firstContacts(){
  for(const [id,times] of [['cast',[.78,.923,1.127,1.16,1.22,1.39,1.86]],['lighter',[.092,.147,.165,.197,.31]]]){
    await pick(id,'clean&t=0')
    const result=await page.evaluate(({gpu,id,times})=>{
      const proto=gpu?GPUDevice.prototype:WebGL2RenderingContext.prototype
      const method=gpu?'createRenderPipeline':'linkProgram'
      const original=proto[method]
      const late=[]
      let current=0
      proto[method]=function(...args){
        late.push(current)
        return original.apply(this,args)
      }
      try{
        const fx=fireyLab.get().study.effect
        const part=fx.object.getObjectByName(id==='cast'?'Casting surface':'Flint')
        const visible=()=>part.visible&&part.parent.visible
        const start=visible()
        let appeared=false
        for(const t of times){
          current=t
          fireyLab.frame({time:t})
          appeared||=visible()
        }
        return {late,start,appeared}
      }finally{proto[method]=original}
    },{gpu,id,times})
    assert.equal(result.start,false,id+' appeared before ignition or contact')
    assert.ok(result.appeared,id+' missing first contact')
    assert.deepEqual(result.late,[],id+' compiled during playback at '+result.late.join(', '))
  }
}

async function timing(id,fps=30){
  await pick(id,'clean&fps='+fps)
  assert.equal(await page.evaluate(()=>fireyLab.get().state.fps),fps)
  const result=await page.evaluate(async()=>{
    const lab=fireyLab
    const boot=performance.now(),initial=lab.metrics().draws
    await lab.action('play')
    // Exclude the first-time pipeline build from the steady rate. Report
    // startup separately so a stalled renderer cannot silently pass.
    while(lab.metrics().draws-initial<6){
      if(performance.now()-boot>15000)throw Error('Playback failed to start')
      await new Promise(resolve=>setTimeout(resolve,50))
    }
    const warmup=performance.now()-boot
    const start=performance.now(),a=lab.metrics()
    await new Promise(resolve=>setTimeout(resolve,1320))
    const elapsed=performance.now()-start,b=lab.metrics()
    await lab.action('play')
    return {id:b.id,warmup,elapsed,frames:b.draws-a.draws,hz:1000*(b.draws-a.draws)/elapsed}
  })
  result.limit=fps
  check(result.hz>0&&result.hz<=fps+1.5,id+' playback cadence '+result.hz)
  await page.waitForFunction(()=>!fireyLab.metrics().running)
  const stopped=await metrics()
  await page.waitForTimeout(140)
  assert.equal((await metrics()).draws,stopped.draws)
  report.timing.push(result)
  console.log('cadence',id,result.hz.toFixed(2),'fps, first six frames',Math.round(result.warmup)+'ms')
}

async function interactions(){
  await page.setViewportSize({width:1366,height:768})
  await pick('campfire')
  assert.equal(await page.textContent('#scene strong'),'Campfire')
  await shot('console')
  const original=await metrics()
  await click('color')
  assert.equal(await page.locator('[data-hue]').count(),14)
  await page.locator('[data-hue=copper]').click()
  assert.equal(await page.evaluate(()=>fireyLab.get().state.palette),'copper')
  await click('toggle')
  assert.equal((await metrics()).lit,false)
  await click('toggle')
  assert.equal((await metrics()).lit,true)
  await click('settings')
  await page.selectOption('#view','side')
  await page.selectOption('#debug','bloom')
  const bloom=await framePair()
  await page.selectOption('#debug','raw')
  const base=await framePair()
  assert.ok(base.mean>bloom.mean)
  await page.selectOption('#debug','final')
  await page.check('#burn')
  assert.equal(await page.inputValue('#fps'),'30')
  await page.selectOption('#fps','60')
  await page.selectOption('#quality','preview')
  await page.waitForFunction(()=>!fireyLab.metrics().loading&&fireyLab.get().state.quality==='preview')
  assert.equal(await page.inputValue('#fps'),'60')
  await page.selectOption('#fps','30')
  await page.fill('#seed','42')
  await page.keyboard.press('Tab')
  await page.waitForFunction(()=>!fireyLab.metrics().loading&&fireyLab.get().state.seed===42)
  await page.selectOption('#lang','de')
  assert.equal(await page.textContent('#scene strong'),'Lagerfeuer')
  await page.selectOption('#lang','en')
  assert.equal(await page.textContent('#scene strong'),'Campfire')
  await page.keyboard.press('Escape')
  await page.locator('#time').focus()
  await page.keyboard.press('End')
  await page.waitForFunction(()=>fireyLab.get().study.effect.state.fuel<.018)
  assert.equal((await metrics()).lit,false)
  await click('restart')
  await page.waitForFunction(()=>fireyLab.metrics().time<1)
  if(!(await metrics()).paused)await click('play')
  assert.equal((await metrics()).lit,true)
  await click('scene')
  await page.locator('[data-group="7"]').click()
  assert.equal(await page.locator('[data-index]').count(),4)
  await page.locator('[data-index="29"]').click()
  await page.waitForFunction(()=>!fireyLab.metrics().loading&&fireyLab.metrics().id==='methalox')
  await page.locator('#angle').focus()
  await page.keyboard.press('End')
  await page.waitForFunction(()=>fireyLab.get().study.effect.state.angleZ>.28)
  await click('next')
  await page.waitForFunction(()=>!fireyLab.metrics().loading&&fireyLab.metrics().id==='vacuum')
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(()=>!fireyLab.metrics().loading&&fireyLab.metrics().id==='methalox')
  await page.mouse.move(600,280)
  const orbit=()=>page.evaluate(()=>({...fireyLab.get().study.orbit}))
  const before=await orbit()
  await page.mouse.down()
  await page.mouse.move(680,322,{steps:5})
  await page.mouse.up()
  await page.mouse.wheel(0,-195)
  await page.waitForFunction(()=>fireyLab.get().study.orbit.zoom<1)
  const after=await orbit()
  assert.ok(before.yaw!==after.yaw && after.zoom<1)
  await page.keyboard.press('h')
  await page.waitForSelector('#lab.immersive',{state:'attached'})
  await page.mouse.click(400,200)
  assert.equal(await page.locator('#lab.immersive').count(),0)
  const saved=page.waitForEvent('download')
  await click('shot')
  const png=await saved
  assert.match(png.suggestedFilename(),/^FireyJS-methalox-\d+\.png$/)
  await png.delete()
  await click('screen')
  await page.waitForFunction(()=>!!document.fullscreenElement)
  await click('screen')
  await page.waitForFunction(()=>!document.fullscreenElement)
  await click('play')
  await click('sound')
  await page.waitForFunction(()=>fireyLab.get().state.audio)
  assert.equal((await metrics()).streaming,true,'streaming AudioWorklet failed to load')
  await click('sound')
  await page.waitForFunction(()=>!fireyLab.get().state.audio)
  await click('play')
  await pick('forest')
  await click('toggle')
  await page.waitForFunction(()=>fireyLab.get().study.effect.state.active===0)
  await page.mouse.click(683,338)
  await page.waitForFunction(()=>fireyLab.get().study.effect.state.active>0)
  await page.keyboard.down('Shift')
  await page.mouse.click(683,338)
  await page.keyboard.up('Shift')
  await page.waitForFunction(()=>fireyLab.get().study.effect.state.active===0)
  assert.equal((await metrics()).lit,false,'remaining smoke must not leave the Douse button active')
  await pick('lava','smoke=2&off=3&t=4.2')
  await page.evaluate(()=>fireyLab.seek(30))
  assert.ok(await page.evaluate(()=>fireyLab.get().study.effect.state.crust>.99))
  await page.evaluate(()=>fireyLab.seek(73))
  assert.equal(await page.inputValue('#time'),'73')
  await page.evaluate(()=>fireyLab.seek(8))
  assert.equal(await page.locator('#time').getAttribute('max'),'90','scrubbing back should keep its range')
  for(const id of ['match','candle']){
    await pick(id,'view=near&burn=1&t=7')
    const y=await page.evaluate(()=>{
      const {study:{camera,effect}}=fireyLab.get()
      return effect.mount.getWorldPosition(camera.position.clone()).project(camera).y
    })
    assert.ok(y>-.79&&y<.38,id+' left the macro view at '+y)
  }
  await pick('cast','t=19')
  assert.equal((await metrics()).ended,true)
  await click('play')
  await page.waitForFunction(()=>!fireyLab.metrics().ended&&fireyLab.metrics().time<1)
  await page.evaluate(()=>fireyLab.show('?scene=cast&t=19&play'))
  assert.ok((await metrics()).ended)
  await page.evaluate(()=>fireyLab.choose('embers'))
  assert.equal((await metrics()).paused,false,'a finished cycle must not freeze the next scene')
  await page.evaluate(()=>fireyLab.show('?scene=embers&t=16&zoom=.45&play'))
  await page.waitForFunction(()=>fireyLab.metrics().time>16.09)
  await pick('campfire')
  const end=await metrics()
  check(end.textures<=original.textures+4, 'textures grew from '+original.textures+' to '+end.textures)
  check(end.geometries<=original.geometries+4,'geometries grew from '+original.geometries+' to '+end.geometries)
  await page.evaluate(()=>Promise.all([fireyLab.choose('gas'),fireyLab.choose('melt'),fireyLab.choose('hall')]))
  assert.equal((await metrics()).id,'hall')
}

async function responsive(){
  await page.setViewportSize({width:850,height:536})
  await pick('lighter','view=near&clean')
  const holes=await page.evaluate(()=>{
    const canvas=fireyLab.frame()
    const ctx=document.createElement('canvas').getContext('2d')
    ctx.canvas.width=850;ctx.canvas.height=536
    ctx.drawImage(canvas,0,0,850,536)
    const rgb=ctx.getImageData(340,350,156,160).data
    let blank=0
    for(let i=0;i<rgb.length;i+=4)blank+=rgb[i]+rgb[i+1]+rgb[i+2]===0?1:0
    return blank/(156*160)
  })
  check(holes<.08,'black tile over the lighter windscreen at 850 × 536')
  // Heat input and quench share a centre detent only on molten rock.
  await pick('lava','t=1&intensity=.62')
  assert.equal(await page.locator('#sliders input').count(),1)
  await page.focus('#thermal')
  await page.keyboard.press('0')
  assert.equal(await page.inputValue('#thermal'),'0')
  assert.equal((await metrics()).lit,false)
  await page.keyboard.press('e')
  assert.equal(await page.inputValue('#thermal'),'0.62')
  const valve=await page.locator('#thermal').boundingBox()
  const dragY=valve.y+valve.height/2
  await page.mouse.move(valve.x+valve.width*.79,dragY)
  await page.mouse.down()
  await page.mouse.move(valve.x+valve.width*.22,dragY,{steps:14})
  await page.mouse.up()
  assert.ok(+await page.inputValue('#thermal')<-.4)
  await page.keyboard.press('e')
  assert.equal(await page.inputValue('#thermal'),'0.62')
  await page.keyboard.press('Home')
  assert.equal(await page.inputValue('#thermal'),'-1')
  await page.evaluate(()=>fireyLab.frame({time:24}))
  assert.equal(await page.locator('#phase').getAttribute('aria-valuenow'),'0')
  await click('toggle')
  assert.equal(await page.inputValue('#thermal'),'0.62')
  await page.evaluate(()=>fireyLab.frame({time:52}))
  assert.ok(Number(await page.locator('#phase').getAttribute('aria-valuenow'))>80)
  await pick('magma','off=1&quench=.36&t=3')
  assert.equal(await page.inputValue('#thermal'),'-0.36')
  const cooled=await page.evaluate(()=>fireyLab.get().study.effect.state.heat)
  await page.evaluate(()=>fireyLab.seek(.62))
  assert.equal(await page.inputValue('#thermal'),'1')
  await page.evaluate(()=>fireyLab.frame({time:3}))
  assert.equal(await page.inputValue('#thermal'),'-0.36')
  const replay=await page.evaluate(()=>fireyLab.get().study.effect.state.heat)
  assert.ok(Math.abs(cooled-replay)<.00001)
  await pick('cast')
  assert.equal(await page.locator('#sliders input').count(),2)
  assert.equal(await page.locator('#cooling').count(),1)
  await pick('ash','lang=de')
  // An off-axis tree used to lift the eye until an abrupt drop halfway
  // through the valley. Sample the clearance on a continuous descent.
  const jump=await page.evaluate(()=>{
    const {effect}=fireyLab.get().study
    let previous,peak=0
    for(let i=0;i<=240;i++){
      const t=i/240,yaw=.679-.182*t,pitch=.135-.022*t
      const horizontal=46.6*(.808+.057*t)*Math.cos(pitch)
      const eye={x:horizontal*Math.sin(yaw),z:1.38+horizontal*Math.cos(yaw)}
      const target={x:0,z:1.38,y:7.44-46.6*(.042+.081*t)}
      const height=effect.clearance(eye,target)
      if(i)peak=Math.max(peak,Math.abs(height-previous))
      previous=height
    }
    return peak
  })
  check(jump<.32,'unsteady valley camera '+jump)
  for(const [width,height] of [[1440,810],[1120,650],[860,510],[844,390],[390,844],[360,740],[320,568]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(90)
    for(const panel of ['','settings','scene']){
      if(panel)await click(panel)
      const problems=await page.evaluate(()=>{
        const outside=el=>{
          const r=el.getBoundingClientRect()
          return !r.width||r.left< -2||r.top< -2||r.right>innerWidth+2||r.bottom>innerHeight+2
        }
        const items=document.querySelectorAll('#deck button,#deck input,#deck select,#drawer:not([hidden]),#close')
        const faults=[...items].filter(el=>el.offsetWidth&&outside(el)).map(el=>el.id)
        if(document.documentElement.scrollWidth>innerWidth)faults.push('horizontal overflow')
        if([...document.querySelectorAll('#choices button')].some(b=>b.offsetHeight<74||b.scrollHeight>b.clientHeight+1))
          faults.push('clipped gallery labels')
        return faults
      })
      check(!problems.length,width+' '+panel+' '+problems.join(','))
      if([844,390,320].includes(width))await shot(width+'-'+(panel||'deck'))
      if(panel==='scene'&&width===390){
        await page.selectOption('#family','7')
        assert.equal(await page.locator('[data-index]').count(),4)
      }
      if(panel)await page.keyboard.press('Escape')
    }
  }
  await page.setViewportSize({width:820,height:520})
  await pick('candle')
  await click('color')
  await page.locator('[data-hue=lithium]').click()
  assert.equal(await page.evaluate(()=>fireyLab.get().state.palette),'lithium')
}
try{
  page.setDefaultTimeout(45000)
  await page.goto(url+'?scene=campfire&paused&'+backend)
  await ready()
  report.browser=browser.version()
  await firstContacts()
  if(!process.argv.includes('--controls'))await catalogChecks()
  await cameraChecks()
  for(const id of ['campfire','city','methalox'])await timing(id)
  await timing('campfire',60)
  await interactions()
  await responsive()
  await page.evaluate(()=>fireyLab.dispose())
  assert.equal(await page.locator('canvas').count(),0)
  await page.goto(url+'examples/minimal.html?preset=candle&'+backend)
  await ready()
  await click('switch')
  assert.equal(await page.textContent('#switch'),'Ignite')
  await click('switch')
  assert.equal(await page.textContent('#switch'),'Extinguish')
  await shot('minimal')
  if(!gpu){
    // Hosts can select Three's common renderer with a WebGL backend.
    // It takes the TSL path but needs a combined GLSL sampler.
    for(const preset of ['campfire','methalox']){
      await page.goto(url+'examples/minimal.html?compat&t=4.19&preset='+preset)
      await ready()
      await shot('compat-'+preset)
    }
  }
  assert.deepEqual([...errors,...failures],[])
  console.log(report.renderer,'OK')
}catch(error){
  await shot('failure').catch(()=>{})
  console.error('last view',await metrics().catch(()=>page.url()))
  throw error
}finally{
  await writeFile('test-results/'+backend+'-qa.json',JSON.stringify({...report,errors,failures},null,2))
  await browser.close()
  await server.close()
}
