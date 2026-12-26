import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'

const server=await createServer({server:{host:'127.0.0.1',port:5183}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  const base=server.resolvedUrls.local[0]+'?width=320&height=240&fluid='
  await page.goto(base+'vehicle&manual')
  await page.waitForFunction(()=>window.fluid)
  const results=await page.evaluate(async()=>{
    const {createFluidFire,bakeFluid,playFluid,createFluidView}=await import('/src/flow.js')
    const {r}=window.fluid
    fluid.draw(0)
    const initial=r.info.memory.textures
    const cold=createFluidFire(r)
    cold.update(.2)
    const empty=bakeFluid(r,cold,1).frames.every(v=>v===0)
    cold.dispose()
    const f=createFluidFire(r,{
      sources:[{center:[.5,.18,.5],radius:.12}],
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
      if(Math.floor(i/2/f.n)%f.n>=9)above+=a.frames[i]+a.frames[i+1]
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
  if(process.argv.includes('--frames')){
    await mkdir('test-results/flow',{recursive:true})
    for(const id of ['vehicle','house','tree']){
      await page.goto(base+id+'&manual')
      await page.waitForFunction(()=>window.fluid)
      let last=0
      for(const frame of id==='tree'?[30,150,300]:[22,46,70]){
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
}
