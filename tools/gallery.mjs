import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { inspect } from './chromium.mjs'
import { catalog } from '../demo/catalog.js'
import { palettes } from '../src/presets.js'
import { serve } from './serve.mjs'

const server=process.env.LAB_URL?null:await serve()
const url=process.env.LAB_URL||server.url
const {browser,page,errors}=await inspect({width:640,height:396})
page.setDefaultTimeout(45000)
const output='test-results/stills'
await mkdir(output,{recursive:true})
async function photographDial(){
  for(const [i,entry] of catalog.entries()) {
    const query='?clean&gl&scene='+entry.id+'&t='+entry.time
    if(!i) {
      await page.goto(url+query)
      await page.waitForSelector('body[data-ready=true]')
    } else await page.evaluate(q=>window.fireyLab.show(q),query)
    await page.screenshot({path:output+'/'+String(i).padStart(2,'0')+'.png'})
    console.log(i+1,entry.id)
  }
  // Photograph the same moment of the same flame in each palette.
  // This keeps previews comparable and costs no live renderers in the UI.
  const strip=await page.evaluate(async keys=>{
    await fireyLab.show('?clean&gl&scene=torch&t=2.12&zoom=.379&pan=.129&el=.069&sparks=0')
    const sheet=document.createElement('canvas'),size=88
    sheet.width=keys.length*size
    sheet.height=size
    const ctx=sheet.getContext('2d')
    ctx.imageSmoothingQuality='high'
    keys.forEach((key,i)=>{
      fireyLab.change('palette',key)
      const image=fireyLab.frame()
      const h=image.height
      ctx.drawImage(image,(image.width-h)/2,0,h,h,i*size,0,size,size)
    })
    return sheet.toDataURL('image/webp',.94).split(',')[1]
  },Object.keys(palettes))
  await writeFile('demo/colours.webp',Buffer.from(strip,'base64'))
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',output+'/%02d.png',
    '-vf','scale=320:198:flags=lanczos,tile=4x8','-frames:v','1','-c:v','libwebp','-quality','90','demo/gallery.webp'],{windowsHide:true})
}

// Compose the linked README studies at a wider aspect ratio than the
// scene dial. The shutter can follow ignition or a particular hammer blow.
const studies={
  campfire:'zoom=.82&az=.116&el=.138',
  embers:'zoom=.514&el=.531&t=16',
  brazier:'zoom=.79',
  barrel:'zoom=.71&pan=.069&az=.547&el=.276',
  torch:'t=2.12&zoom=.411&pan=.137&el=.069&palette=copper',
  sconce:'zoom=.78&pan=.06',
  stove:'zoom=.845&el=.213',
  spark:'t=.114&zoom=.86',
  match:'t=1.77&zoom=.689&pan=.077',
  lighter:'zoom=.73&pan=.05',
  candle:'zoom=.46&pan=.152&el=.33',
  lamp:'zoom=.87',
  gas:'zoom=.634&el=.258&az=.307',
  balloon:'zoom=.88',
  wall:'zoom=.937&az=.508',
  forest:'t=4.92&zoom=.858&el=.416&az=.68',
  city:'t=4.49&zoom=.819&el=.39&az=-.659',
  dragon:'zoom=.874&az=.203',
  magic:'zoom=.973',
  forge:'zoom=.761',
  forging:'t=1.859&zoom=.545&el=.192&az=-.279',
  temper:'t=4.38&zoom=.78',
  weld:'t=2.86&zoom=.766',
  melt:'t=4.7&zoom=.78',
  cast:'t=1.58&zoom=.695&el=.465&az=.84',
  lava:'',
  magma:'t=1.75&az=.924&zoom=.74&el=.286',
  ash:'t=6.45&az=.69&el=.192&zoom=.921&pan=-.039',
  afterburner:'t=1.76&zoom=.967',
  methalox:'zoom=.929',
  vacuum:'zoom=.91',
  hall:'zoom=.94'
}
async function photographStudies(){
  await mkdir('docs/media',{recursive:true})
  await page.setViewportSize({width:848,height:480})
  for(const {id} of catalog){
    if(!Object.hasOwn(studies,id))throw Error('Missing gallery view for '+id)
    const query='?clean&gl&quality=high&scene='+id+'&paused&'+studies[id]
    if(page.url()==='about:blank'){
      await page.goto(url+query)
      await page.waitForFunction(()=>document.body.dataset.ready==='true'&&!fireyLab.metrics().loading)
    }else await page.evaluate(q=>fireyLab.show(q),query)
    const image=await page.evaluate(()=>fireyLab.still({mime:'image/webp',quality:.91}).split(',')[1])
    if(errors.length)throw Error(errors[0])
    await writeFile('docs/media/'+id+'.webp',Buffer.from(image,'base64'))
  }
}

try{
  if(!process.argv.includes('--readme'))await photographDial()
  await photographStudies()
  if(errors.length)throw Error(errors[0])
}finally{await browser.close();await server?.close()}
