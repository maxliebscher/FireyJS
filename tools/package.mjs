import { execFileSync } from 'node:child_process'
import { copyFile, cp, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

// Pack the actual npm allowlist and install that tarball in a fresh
// consumer project. No lifecycle hooks, network access or registry write.
const pkg=JSON.parse(await readFile('package.json','utf8'))
const npm=(args,cwd=process.cwd())=>execFileSync(process.execPath,[process.env.npm_execpath,...args,
  '--ignore-scripts','--no-fund','--no-audit','--offline'],{cwd,encoding:'utf8',windowsHide:true})
await mkdir('releases',{recursive:true})
// Stage the runtime separately so installed documentation has no broken
// thumbnails or commands that require the film and the lab's build tools.
await mkdir('test-results',{recursive:true})
const stage=await mkdtemp(resolve('test-results','runtime-'))
const {scripts,devDependencies,...manifest}=pkg
await writeFile(resolve(stage,'package.json'),JSON.stringify(manifest,null,2)+'\n')
await cp('src',resolve(stage,'src'),{recursive:true})
await mkdir(resolve(stage,'docs'))
for(const path of ['LICENSE','docs/design.md','docs/rendering.md'])await copyFile(path,resolve(stage,path))
const source=await readFile('README.md','utf8')
const quick=source.slice(source.indexOf('## Quick start'),source.indexOf('## Development'))
  .replaceAll('](examples/minimal.js)','](https://github.com/maxliebscher/FireyJS/blob/main/examples/minimal.js)')
assert.ok(quick.includes('createFireFixture'))
const readme=['# FireyJS',pkg.description,quick.trim(),
  '[Rendering notes and references](docs/design.md) · [MIT](LICENSE)',
  'All thermal, combustion and propulsion values are artistic controls for real-time graphics.'].join('\n\n')
await writeFile(resolve(stage,'README.md'),readme+'\n')
const rawPacked=JSON.parse(npm(['pack','--pack-destination',resolve('releases'),'--json'],stage))
const packed=Array.isArray(rawPacked)?rawPacked[0]:(rawPacked.files?rawPacked:Object.values(rawPacked)[0])
assert.equal(packed.version,pkg.version)
assert.ok(packed.files.every(({path})=>/^(src\/[^/]+\.(js|d\.ts)|src\/(charcoal|steel)\.webp|docs\/[^/]+\.md|README\.md|LICENSE|package\.json)$/.test(path)))
assert.ok(packed.files.some(({path})=>path==='src/index.js'))
for(const asset of ['charcoal.webp','steel.webp','acoustics.js']){
  assert.ok(packed.files.some(({path})=>path==='src/'+asset))
}
assert.ok(packed.files.some(({path})=>path==='docs/rendering.md'))
// The remaining links must resolve inside the installed archive.
const online=new Set([pkg.homepage+packed.filename,pkg.homepage+'examples/minimal.html',
  'https://github.com/maxliebscher/FireyJS/blob/main/examples/minimal.js'])
assert.ok(quick.includes('npm install three@'+pkg.devDependencies.three+' '+pkg.homepage+packed.filename))
for(const [,target] of readme.matchAll(/\]\(([^)#]+)\)/g)){
  assert.ok(online.has(target)||packed.files.some(({path})=>path===target),target)
}
const cwd=await mkdtemp(resolve('test-results','consumer-'))
await writeFile(resolve(cwd,'package.json'),JSON.stringify({name:'firey-consumer',type:'module',private:true}))
npm(['install','--no-save','--package-lock=false',resolve('releases',packed.filename),'three@'+pkg.devDependencies.three],cwd)
const names=Object.keys(pkg.exports).map(key=>key.replace(/^\./,pkg.name))
const verify=`
  import assert from 'node:assert/strict'
  import { fileURLToPath } from 'node:url'
  import { resolve } from 'node:path'
  import { Group } from 'three'
  import * as root from 'fireyjs'
  for(const name of ${JSON.stringify(names)}){
    const path=fileURLToPath(import.meta.resolve(name))
    assert.ok(path.startsWith(resolve('node_modules','fireyjs')),path)
    const api=await import(name)
    for(const [key,value] of Object.entries(api))assert.equal(value,root[key])
  }
  assert.ok(fileURLToPath(import.meta.resolve('three')).startsWith(resolve('node_modules','three')))
  const scene=new Group(),signals={}
  const effect=await root.createFireFixture({preset:'campfire',burnRate:1})
  const host=root.createFireModule({effect,id:'guest',scene})
  host.init({signals})
  host.update({signals,time:3})
  assert.equal(scene.children.length,1)
  assert.ok(signals['fireyjs.guest.heat']>0)
  assert.ok(effect.state.fuel<1)
  host.dispose()
  assert.equal(scene.children.length,0)
  const jet=await root.createThruster({preset:'hall',hardware:false,throttle:.75})
  assert.equal(jet.update(.15).power,.75)
  jet.dispose()
`
await writeFile(resolve(cwd,'verify.mjs'),verify)
execFileSync(process.execPath,['verify.mjs'],{cwd,stdio:'inherit',windowsHide:true})
console.log(packed.filename,packed.size,'bytes,',names.length,'module paths, clean offline install OK')
