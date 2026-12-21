// FireyJS • release reel. All shots run the very same effects, materials,
// camera and display transform as the interactive build. No recorded plates.
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { inspect } from './chromium.mjs'
import { serve } from './serve.mjs'

const proof=process.argv.includes('--proof')
const draft=process.argv.includes('--draft')
const fps=30,rate=48000,perFrame=rate/fps
const output=draft?'test-results/edit.mp4':'promo/FireyJS-Launch.mp4'
const width=process.argv.includes('--score')?512:draft||proof?960:1920,height=width*9/16
// Scene, frames, simulation in, rate and near-field level. Each camera
// starts on a frame of the same take, so a change of angle never resets
// ascending smoke, wind, the pressure front or the audio clock.
// [first frame, from, to, entry speed, exit speed]. The two poses are
// [yaw, elevation, dolly radius, vertical shift, horizontal framing].
const shots=[
  ['match',68,0,.92,.027,
    [0,[-.112,.19,.702,.103,.006],[.177,.149,.738,.064,.123],.26,.94]],
  ['campfire',133,2.77,.85,.074,
    [0,[-.342,.133,.694,.007,.155],[.256,.112,.933,.025,.209],1.45,.31]],
  ['gas',64,0,.69,.054,
    [0,[.223,.235,.619,-.019],[.532,1.294,.854,-.003],.047,1.07]],
  ['balloon',60,.034,1,.087,
    [0,[.535,-1.045,.817,.411],[-.064,-.332,.968,-.002],2.804,.16]],
  ['magic',54,2.121,.97,.053,
    [0,[.218,.268,1.019,.032],[.91,.121,.736,.054],.26,1.28]],
  ['dragon',64,.015,1,.118,
    [0,[.704,.16,.512,.022,.224],[.052,.101,.918,.004,-.043],1.94,.45]],
  ['forest',104,2.5,1.21,.119,
    [0,[.302,.186,.451,.019],[.896,.464,.923,.018],1.13,.61]],
  ['city',90,2.159,1.45,.104,
    [0,[-.835,.468,.957,.01],[-.349,.214,.681,.019],.71,.96]],
  // The cut points are the second and third strikes, at 1.742 and 2.539.
  ['forging',88,.045,1,.081,
    [0,[.544,.394,.985,0],[.181,.311,.726,.012],1.18,.88],
    [51,[-.46,.167,.464,.012],[-.197,.126,.42,.001],1.07,1.04],
    [75,[.133,.232,.536,.012],[.237,.261,.547,.011],1.22,.7]],
  ['weld',48,2.852,1,.071,
    [0,[-.277,.241,.655,-.017,-.068],[.474,.316,.83,-.027,-.17],.62,.92]],
  ['cast',87,.719,1.286,.079,
    [0,[.843,.362,.92,0],[.426,.41,.359,-.02],.22,1.47]],
  ['lava',126,2.3,.99,.091,
    [0,[-.246,.342,.432,.006,.111],[.674,.656,1.115,-.027,0],.93,.27]],
  ['ash',168,2.56,1.12,.118,
    [0,[1.144,.218,.938,.075],[.948,.182,1.028,.051],.413,1.17],
    [77,[.679,.178,.808,-.042,.016],[.497,.18,.865,-.123,.067],.734,.42]],
  ['afterburner',65,0,1,.122,
    [0,[.904,.112,.514,.006,.207],[.108,.081,1.046,.003,.008],1.82,.42]],
  ['methalox',47,.131,.97,.136,
    [0,[.1,.084,1.01,0],[1.021,.151,.706,-.003],.59,1.051]],
  ['vacuum',67,.106,1,.014,
    [0,[1.056,.143,.814,.008],[.453,.079,1.016,.005],1.22,.58]],
  ['hall',77,2.41,.98,.035,
    [0,[.547,.136,1.083,.01],[1.562,.028,.427,.003],.57,.82]],
  ['embers',201,15.51,.946,.038,
    [0,[.546,1.537,1.487,.004],[.342,.274,.51,.019],2.421,.154]]
].map(([id,count,start,speed,level,...cuts])=>({id,count,start,speed,level,cuts}))
const frames=shots.reduce((t,s)=>t+s.count,0)
const pcmFile='test-results/score.f32'
const saturate=x=>Math.min(1,Math.max(0,x))

// The soundtrack comes from the lab itself, including its worklet,
// camera automation, transient cues and material events. Stop the offline
// audio clock while the host encodes a picture. At 48 kHz a picture lasts
// 1,600 samples. Web Audio schedules in quanta of 128 samples.
const scoreOnly=process.argv.includes('--score')
const silentFile='test-results/picture.mp4'
const extra=8
const mix=new Float32Array(frames*perFrame*2)
function captureAudio(){
  window.AudioContext=class extends OfflineAudioContext{
    constructor(){
      super(2,window.soundLength,48000)
      window.capture=this
    }
    suspend(){return Promise.resolve()}
    resume(){return Promise.resolve()}
    close(){return Promise.resolve()}
    hold(frame){return super.suspend(Math.round(frame*12.5)*128/48000)}
    step(){return super.resume()}
  }
}
async function prepareSound(length){
  window.soundLength=length
  await fireyLab.action('sound')
  if(!window.capture?.audioWorklet)throw Error('Offline AudioWorklet unavailable')
}
async function record(frame){
  const next=capture.hold(frame+1)
  if(!frame)window.take=capture.startRendering()
  else await capture.step()
  await next
}
async function readSound(){
  await capture.step()
  const block=await window.take
  if(!fireyLab.metrics().streaming)throw Error('Film needs the continuous synthesizer')
  const left=block.getChannelData(0),right=block.getChannelData(1)
  const pcm=new Float32Array(2*left.length)
  for(let i=0;i<left.length;i++){pcm[2*i]=left[i];pcm[2*i+1]=right[i]}
  return new Promise(resolve=>{
    const f=new FileReader()
    f.onload=()=>resolve(f.result.split(',')[1])
    f.readAsDataURL(new Blob([pcm]))
  })
}

// Keep the previous source alive over each cut. The tail has no time
// shift, so a flint, gas valve or anvil hit lands on its original frame.
function addTrack(s,offset,raw){
  const audio=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
  const n=s.count*perFrame,tail=extra*perFrame
  if(audio.length!==(n+tail)*2)throw Error('Lost audio samples at '+s.id)
  let power=0
  for(let i=0;i<n*2;i++)power+=audio[i]*audio[i]
  if(!Number.isFinite(power)||!power)throw Error('Invalid audio take at '+s.id)
  const gain=Math.min(9,s.level/Math.sqrt(power/(2*n)))
  for(let i=0;i<n+tail&&offset+i<frames*perFrame;i++){
    const out=(offset+i)*2
    const release=.5+.5*Math.cos(Math.PI*saturate((i-n)/tail))
    const fade=s.id==='embers'?saturate((n-i)/(rate*.963)):1
    mix[out]+=gain*fade*release*audio[2*i]
    mix[out+1]+=gain*fade*release*audio[2*i+1]
  }
}

// A custom cut-metal wordmark. The pilot takes the place of the dot on
// the i. Reflect a little of the actual fire in the letter faces.
function titleArt(){
  const fire=new Path2D(
    'M0 150V12L12 0H94V25H29V64H88V88H29V145L24 150Z '+
    'M111 43H138V150H111Z '+
    'M157 150V43H183V63Q194 39 222 41V68C196 64 184 79 184 104V150Z '+
    'M326 105H254Q257 132 287 132Q304 132 320 122V144Q303 153 283 153 '+
    'C247 153 226 133 226 98C226 66 247 40 280 40C310 40 326 61 326 93Z '+
    'M254 86H300Q298 61 279 61Q260 61 254 86Z '+
    'M330 43H360L386 117L411 43H440L393 167C385 188 370 196 344 195V172'+
    'Q365 173 370 158L372 151Z')
  const js=new Path2D(
    'M446 0H523V102Q523 153 472 153Q448 153 431 141L441 118Q456 128 470 128'+
    'Q494 128 494 102V25H446Z '+
    'M547 140L555 114Q577 129 600 129C618 129 628 123 628 112C628 100 614 95 596 89 '+
    'C573 81 549 72 549 44C549 15 573 -3 605 -3Q632 -3 652 8L644 33Q623 22 605 22 '+
    'C588 22 579 29 579 39C579 52 598 58 616 64C641 73 658 82 658 108 '+
    'C658 137 635 153 599 153Q568 153 547 140Z')
  const core=new Path2D('M126 34Q112 32 118 18L121 23Q128 17 126 7Q143 27 126 34Z')
  const ends=(ctx,x,y,X,Y,...stops)=>{
    const g=ctx.createLinearGradient(x,y,X,Y)
    for(const [u,c] of stops)g.addColorStop(u,c)
    return g
  }
  window.drawTitle=(ctx,canvas,i,end,ease)=>{
    const tip=121+2.7*Math.sin(i*.281)+1.62*Math.sin(i*.527)
    const height=21+3.26*Math.sin(i*.331)+1.324*Math.sin(.572*i)
    const pilot=new Path2D('M'+tip+' -'+height+
      'C138 -10 142 6 137 14Q144 11 145 4C155 24 141 35 124 35 '+
      'C107 35 97 20 106 5Q107 13 113 15C113 4 128 -3 '+tip+' -'+height+'Z')
    const rise=ease((i-(end?26:9))/(end?26:18))
    const small=ease((i-(end?44:21))/18)
    const alpha=rise*(end?1:1-ease((i-101)/21))
    const shade=end?ctx.createRadialGradient(960,544,312,960,544,1100):
      ends(ctx,0,0,1240,0,[0,'#08080deb'],[.56,'#08090fa8'],[1,'#08081000'])
    if(end){
      shade.addColorStop(0,'#090407d1')
      shade.addColorStop(.7,'#09040797')
      shade.addColorStop(1,'#08040ada')
    }
    ctx.globalAlpha=alpha
    ctx.fillStyle=shade
    ctx.fillRect(0,0,1920,1080)
    if(!alpha)return
    const centre=end?960:494
    ctx.save()
    ctx.translate(centre,(end?457:490)+(1-rise)*13)
    ctx.scale(end?1.32:.98,end?1.32:.98)
    ctx.transform(1,0,-.076,1,-320,-78)
    const gold=ends(ctx,268,-20,272,192,[0,'#fff9ec'],[.545,'#ffe9bd'],[.64,'#ffd7a1'],[1,'#d58b44'])
    const amber=ends(ctx,374,-14,383,182,[0,'#fff2b0'],[.42,'#ffb446'],[.77,'#ff8222'],[1,'#e34d0e'])
    const catchLight=ease((i-(end?26:9))/39)
    const sweep=932-1225*catchLight
    const sheen=ends(ctx,sweep-214,13,sweep+178,82,
      [0,'#ffb35400'],[.47,'#ffa43223'],[.68,'#fffada92'],[.76,'#ffc25146'],[1,'#ffb35400'])
    for(const p of [fire,js,pilot]){
      ctx.save()
      ctx.shadowColor='#080509'
      ctx.shadowBlur=24
      ctx.fillStyle='#622709'
      ctx.translate(0,2.4);ctx.fill(p,'evenodd');ctx.translate(0,-2.4)
      ctx.shadowBlur=0
      if(p===pilot){ctx.shadowBlur=20;ctx.shadowColor='#ff6c14'}
      ctx.fillStyle=p===fire?gold:amber
      ctx.fill(p,'evenodd')
      ctx.shadowBlur=0
      ctx.clip(p,'evenodd')
      // Reflect the lower portion of the scene into polished metal.
      ctx.globalAlpha=alpha*.127
      ctx.globalCompositeOperation='multiply'
      ctx.drawImage(canvas,0,canvas.height*.33,canvas.width,canvas.height*.62,-15,-24,707,254)
      if(catchLight<1){
        ctx.globalAlpha=alpha
        ctx.globalCompositeOperation='screen'
        ctx.fillStyle=sheen
        ctx.fillRect(-10,-30,704,263)
      }
      ctx.globalAlpha=alpha*.91
      ctx.globalCompositeOperation='source-over'
      ctx.lineWidth=2.3;ctx.strokeStyle='#fff4c791';ctx.stroke(p)
      ctx.restore()
    }
    ctx.fillStyle='#fffdbb';ctx.fill(core)
    ctx.restore()
    ctx.font='600 32px "Segoe UI", "Helvetica Neue", Arial, sans-serif'
    ctx.letterSpacing='4.52px'
    ctx.textAlign='center'
    ctx.globalAlpha=alpha*small
    ctx.shadowColor='#040203';ctx.shadowBlur=13
    ctx.fillStyle='#fff0d4'
    if(!end){
      ctx.fillText('REAL-TIME FIRE FOR THREE.JS',centre,676)
      return
    }
    ctx.fillStyle='#ffcb84'
    ctx.fillText('WEBGPU   /   WEBGL 2',centre,254)
    const line=ends(ctx,400,0,1520,0,[0,'#d9731e00'],[.28,'#ffb65896'],[.5,'#fff2ab'],[.72,'#ffb65896'],[1,'#d9731e00'])
    ctx.fillStyle=line;ctx.shadowColor='#ff781b';ctx.shadowBlur=10
    ctx.fillRect(960-small*560,674,1120*small,2)
    ctx.shadowColor='#050203';ctx.shadowBlur=10
    ctx.letterSpacing='.35px'
    ctx.font='600 56px "Segoe UI", "Helvetica Neue", Arial, sans-serif'
    ctx.fillStyle='#fff6e8'
    ctx.fillText('github.com/maxliebscher/FireyJS',centre,785)
  }
}

function shotFrame({shot:s,index:i,proof}){
  const u=i/(s.count-1),t=s.start+s.speed*(s.id==='match'?Math.max(0,i-3):i)/30
  const cut=s.cuts.findLastIndex(([frame])=>frame<=i)
  const [first,a,b,entry,exit]=s.cuts[cut]
  const last=(s.cuts[cut+1]?.[0]??s.count)-1
  const v=(i-first)/(last-first)
  // Cubic Hermite motion. A hard cut changes only the camera.
  const p=v*v*(3-2*v)+v*(1-v)*(entry*(1-v)-exit*v)
  const [yaw,pitch,zoom,pan,x=0]=a.map((value,k)=>value+p*(b[k]-value))
  const lab=window.fireyLab
  const {state,study}=lab.get()
  if(s.id==='afterburner')study.effect.set({throttle:.39+.61*Math.min(1,u*2.35)})
  if(x)study.camera.setViewOffset(innerWidth,innerHeight,-x*innerWidth,0,innerWidth,innerHeight)
  else if(study.camera.view?.enabled)study.camera.clearViewOffset()
  state.paused=proof
  const canvas=lab.frame({time:t,orbit:{yaw,pitch,zoom,pan}})
  state.paused=true
  if(s.id==='embers'||s.id==='campfire'||s.id==='match'&&i<7){
    const c=window.filmEnd??=document.createElement('canvas')
    c.width=canvas.width;c.height=canvas.height
    const ctx=c.getContext('2d')
    ctx.drawImage(canvas,0,0)
    ctx.scale(c.width/1920,c.height/1080)
    const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
    if(s.id==='match'){
      ctx.fillStyle='rgba(8,5,4,'+(1-ease(i/7))+')'
      ctx.fillRect(0,0,1920,1080)
    }else window.drawTitle(ctx,canvas,i,s.id==='embers',ease)
    return c.toDataURL('image/jpeg',.98).split(',')[1]
  }
  return canvas.toDataURL('image/jpeg',proof?.95:.974).split(',')[1]
}

const ff=(args)=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{windowsHide:true})
await mkdir('test-results',{recursive:true})
await mkdir('promo',{recursive:true})
await mkdir('docs/media',{recursive:true})
const server=await serve()
const {page,browser,errors}=await inspect({width,height})
page.setDefaultTimeout(75000)
let encoder
try{
  await page.addInitScript(titleArt)
  if(!proof)await page.addInitScript(captureAudio)
  if(!proof&&!scoreOnly){
    encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),
      '-vcodec','mjpeg','-i','pipe:0','-an',
      '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-c:v','libx264','-threads','3','-preset',draft?'fast':'medium','-crf',draft?'19':'18.5','-g','60',
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',silentFile],
      {windowsHide:true,stdio:['pipe','ignore','inherit']})
    encoder.stdin.on('error',e=>{errors.push(e.message)})
  }
  const done=encoder&&once(encoder,'exit')
  let number=0
  for(const [j,s] of shots.entries()){
    const args='?gl&clean&quality=high&scene='+s.id+'&paused&t='+s.start
    if(!j||!proof){
      await page.goto(server.url+args)
      await page.waitForSelector('body[data-ready]')
    }else await page.evaluate(q=>fireyLab.show(q),args)
    if(!proof)await page.evaluate(prepareSound,(s.count+extra)*perFrame)
    const range=proof?[s.id==='forging'?16:Math.round(s.count*.096),s.id==='forging'?52:Math.floor(s.count*.52),s.count-2]:
      Array.from({length:s.count},(_,i)=>i)
    for(const i of range){
      const data=await page.evaluate(shotFrame,{shot:s,index:i,proof})
      if(!proof)await page.evaluate(record,i)
      const jpeg=Buffer.from(data,'base64')
      if(errors.length)throw Error(errors[0])
      if(proof)await writeFile('test-results/edit-'+String(number).padStart(3,'0')+'.jpg',jpeg)
      else if(encoder){
        if(!encoder.stdin.write(jpeg))await once(encoder.stdin,'drain')
        if(!draft&&s.id==='campfire'&&i===61)await writeFile('docs/media/launch.jpg',jpeg)
      }
      number++
    }
    if(!proof){
      const take=Buffer.from(await page.evaluate(readSound),'base64')
      addTrack(s,(number-s.count)*perFrame,take)
    }
    console.log(s.id,number)
  }
  if(proof){
    ff(['-i','test-results/edit-%03d.jpg','-vf','scale=384:216,tile=3x6:padding=2:color=0x100b09','-q:v','2','test-results/cuts-%01d.jpg'])
  }else{
    if(encoder){
      encoder.stdin.end()
      if((await done)[0]!==0)throw Error('Film encode failed')
    }
    for(let i=0;i<mix.length;i++)mix[i]=.87*Math.tanh(mix[i]/.87)
    await writeFile(pcmFile,Buffer.from(mix.buffer))
    // Reserve room for intersample peaks after AAC decoding, especially
    // on bright checking taps. Measure the encoded file when remastering.
    if(!scoreOnly)ff(['-i',silentFile,'-f','f32le','-ar',String(rate),'-ac','2','-i',pcmFile,
      '-c:v','copy','-af','aresample=192000,volume=1.28,alimiter=limit=0.645:attack=6:release=115:level=0:latency=1,aresample=48000',
      '-c:a','aac','-b:a','256k','-movflags','+faststart',
      '-metadata','title=FireyJS','-metadata','artist=Max Liebscher',output])
    // A compact silent reel for the README with a static reduced-motion poster.
    if(!draft&&!scoreOnly){
      const picks=['campfire','gas','forest','forging','cast','lava','ash','methalox','hall']
      let start=0
      const ranges=[]
      for(const s of shots){
        const middle=start+Math.floor(s.count*.52)
        if(picks.includes(s.id))ranges.push('between(n,'+(middle-15)+','+(middle+14)+')')
        start+=s.count
      }
      ff(['-i',output,'-vf',"select='"+ranges.join('+')+"',setpts=N/30/TB,fps=15,scale=720:406:flags=lanczos",
        '-an','-vcodec','libwebp_anim','-loop','0','-quality','74','docs/media/launch.webp'])
    }
    console.log(scoreOnly?pcmFile:output,frames,'frames at',fps,'fps')
  }
}finally{
  if(encoder&&encoder.exitCode===null)encoder.kill()
  await browser.close();await server.close()
}
