import { inspect } from './chromium.mjs'

const options=process.argv.slice(2)
const [width,height]= (process.env.SIZE||'1100x720').split('x').map(Number)
const url=process.env.LAB_URL||'http://127.0.0.1:4297/'
const {browser,page,errors}=await inspect({width,height,gpu:options.some(v=>v.includes('gpu'))})
try {
  for (const arg of options) {
    const [name,query='']=arg.split(':')
    const link=url+(query.includes('preset=')?'examples/minimal.html':'')+'?'+query
    const begin=performance.now()
    const reuse=page.url().startsWith(url+'?')&&!query.includes('preset=')&&new URL(page.url()).searchParams.has('gpu')===new URLSearchParams(query).has('gpu')
    if(reuse)await page.evaluate(q=>window.fireyLab.show(q),query)
    else {
      await page.goto(link)
      await page.waitForSelector('body[data-ready="true"]',{timeout:24000})
    }
    await page.screenshot({path:'test-results/'+name+'.png'})
    console.log(name,Math.round(performance.now()-begin)+'ms', await page.evaluate(()=>window.fireyLab?.metrics()))
  }
  if (errors.length) throw Error(errors[0])
} finally { await browser.close() }
