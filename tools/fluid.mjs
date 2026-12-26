import { serve } from './serve.mjs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'

const built=await serve()
const server=await createServer({server:{host:'127.0.0.1',port:5183}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  // A development server can conceal an eliminated dynamic entry in dist.
  await page.goto(built.url+'?gl&scene=match&paused')
  await page.waitForFunction(()=>window.fireyLab&&document.body.dataset.ready==='true',null,{timeout:120000})
  assert.equal(await page.evaluate(()=>fireyLab.metrics().id),'match')
  await page.goto(built.url+'?compile&manual&quality=preview&width=320&height=240')
  await page.waitForFunction(()=>window.fluid&&document.body.dataset.ready==='true',null,{timeout:120000})
  const base=server.resolvedUrls.local[0]+'?compile&quality=preview&width=320&height=240&fluid='
  await page.goto(base+'vehicle&manual')
  await page.waitForFunction(()=>window.fluid,null,{timeout:120000})
  const results=await page.evaluate(async()=>{
    const {createFluidFire,bakeFluid,playFluid,createFluidView}=await import('/src/flow.js')
    const {r,timings}=window.fluid
    if(!timings.length||timings.some(t=>!t.linked||!Number.isFinite(t.ms)))throw Error('Missing program timings')
    if(timings.filter(t=>t.name.startsWith('March ')).length!==1)throw Error('Unexpected march variants')
    fluid.draw(0)
    const initial=r.info.memory.textures
    const cold=createFluidFire(r,{quality:"preview"})
    cold.update(.2)
    const empty=bakeFluid(r,cold,1).frames.every(v=>v===0)
    cold.dispose()
    const f=createFluidFire(r,{
      quality:"preview",ignitionDuration:.7,gusts:.235,sources:[{center:[.5,.18,.5],radius:.12,jet:[-.4,.3]}],
      obstacles:[{center:[.5,.4,.5],half:[.5,.035,.5]}]
    })
    f.update(.5)
    const a=bakeFluid(r,f,2,1)
    f.seek(0)
    for(let i=0;i<30;i++)f.update(1/60)
    const b=bakeFluid(r,f,2,1)
    const repeat=a.frames.every((v,i)=>v===b.frames[i])
    let below=0,above=0
    for(let i=0;i<a.frames.length;i+=2){
      if(Math.floor(i/2/f.n)%f.h>=9)above+=a.frames[i]+a.frames[i+1]
      else below+=a.frames[i]+a.frames[i+1]
    }
    const clip=playFluid(a)
    const view=createFluidView(r,clip)
    view.render(fluid.scene,fluid.camera)
    view.dispose()
    clip.dispose()
    const warm=r.info.memory.textures
    const first=f.texture
    f.update(.4)
    const stable=warm===r.info.memory.textures&&first===f.texture
    f.dispose()
    f.dispose()
    return {empty,repeat,below,above,stable,initial,final:r.info.memory.textures,gl:r.getContext().getError()}
  })
  console.log(results)
  assert.deepEqual(errors,[])
  assert.ok(results.empty&&results.repeat&&results.stable&&results.below>0)
  assert.equal(results.above,0)
  assert.equal(results.gl,0)
  assert.equal(results.initial,results.final)
  const swatches=await page.evaluate(async()=>{
    const {playFluid,createFluidView}=await import('/src/flow.js')
    const {r,fire:{n,h,size,rows,samples}}=window.fluid
    // Uniform slabs isolate the transfer function from advection. Compare
    // black and white backdrops to measure how much light gets through.
    const scene=new fluid.scene.constructor()
    scene.background=fluid.scene.background.clone()
    const camera=fluid.camera.clone()
    camera.position.set(.5,.5,2)
    camera.lookAt(.5,.5,.5)
    camera.updateMatrixWorld()
    const levels=[[0,0],[104,0],[200,0],[255,0],[0,255]]
    const cells=n*n*h
    const frames=new Uint8Array(2*cells*levels.length)
    levels.forEach(([heat,soot],i)=>{
      for(let j=0;j<cells;j++){
        frames[2*(cells*i+j)]=heat
        frames[2*(cells*i+j)+1]=soot
      }
    })
    const slab=playFluid({n,h,size,rows,samples,frames,brightness:new Float32Array(levels.length),fps:1})
    const optics=createFluidView(r,slab)
    const gl=r.getContext()
    const swatches=[]
    for(let i=0;i<levels.length;i++){
      slab.seek(i)
      for(const bg of [0,1]){
        scene.background.setRGB(bg,bg,bg)
        optics.render(scene,camera)
        const pixel=new Uint8Array(4)
        gl.readPixels(160,120,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        swatches.push([...pixel.slice(0,3)])
      }
    }
    optics.dispose()
    slab.dispose()
    return swatches
  })
  console.log('Slabs on black and white',swatches)
  const [empty,white,edge,thin,body,opaque,core,,soot,smoke]=swatches
  assert.ok(Math.max(...empty)<4&&Math.min(...white)>250)
  assert.ok(thin[2]-edge[2]>100)
  assert.ok(Math.abs(opaque[2]-body[2])<5)
  assert.ok(body[0]>body[1]&&body[1]>body[2]+65)
  assert.ok(core[0]>245&&core[1]>230&&core[2]>body[2]+35&&core[2]<235)
  assert.ok(Math.max(...soot,...smoke)<60)
  if(process.argv.includes('--bench')){
    for(const id of ['vehicle','house','tree']){
      await page.goto(built.url+'?quality=low&width=320&height=240&bench=3&fluid='+id,{timeout:120000})
      await page.waitForFunction(()=>window.fluid?.measurement,null,{timeout:120000})
      const {grid,label,wall}=await page.evaluate(()=>fluid.measurement)
      console.log(id,label,grid,wall,'ms/frame')
      assert.deepEqual(grid,[64,96,64])
      assert.ok(label&&wall>0)
      const readout=await page.locator('nav').textContent()
      assert.ok(readout.includes(label)&&readout.includes(grid.join('×'))&&readout.includes('ms/frame'))
    }
  }
  if(process.argv.includes('--high')){
    for(const id of ['vehicle','house','tree']){
      const start=Date.now()
      await page.goto(built.url+'?compile&quality=high&width=320&height=240&manual&fluid='+id,{timeout:120000})
      await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:120000})
      const metrics=await page.evaluate(()=>{
        const {fire,r,timings}=fluid
        return {n:fire.n,h:fire.h,gl:r.getContext().getError(),timings}
      })
      console.log(id,Date.now()-start,'ms to ready',metrics)
      assert.equal(metrics.n,160)
      assert.equal(metrics.h,256)
      assert.equal(metrics.gl,0)
      assert.ok(metrics.timings.length>10)
      assert.ok(metrics.timings.every(t=>t.linked&&t.ms>=0))
    }
  }
  const ignition=process.argv.includes('--ignition')
  if(ignition||process.argv.includes('--frames')){
    const frames=ignition?[...Array.from({length:60},(_,i)=>i+1),180,360]:[60,180,360]
    const [width,height]=ignition?[640,360]:[1920,1080]
    await mkdir('test-results/flow',{recursive:true})
    for(const id of ['vehicle','house','tree']){
      await page.goto(base.replace('preview','low').replace('320',width).replace('240',height)+id+'&manual')
      await page.waitForFunction(()=>window.fluid,null,{timeout:120000})
      let last=0
      for(const frame of frames){
        const url=await page.evaluate(n=>{fluid.draw(n);return fluid.r.domElement.toDataURL()},frame-last)
        await writeFile('test-results/flow/'+id+frame+'.png',Buffer.from(url.split(',')[1],'base64'))
        last=frame
      }
    }
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await server.close()
  await built.close()
}
