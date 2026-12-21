import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { zipSync, unzipSync } from 'three/addons/libs/fflate.module.js'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

// Local source kit and prebuilt lab. Keep one copy of the reel (in promo)
// and no local builds, test captures or dependency trees outside dist.
const {name,version}=JSON.parse(await readFile('package.json','utf8'))
const dir='FireyJS-'+version,folder='releases/'
await mkdir(folder,{recursive:true})
const files={}
async function add(path){
  const level=/\.(webp|jpg|mp4)$/.test(path)?0:7
  files[dir+'/'+path]=[await readFile(path),{level}]
}
async function tree(path) {
  for(const child of await readdir(path,{withFileTypes:true})){
    const key=path+'/'+child.name
    if(child.isDirectory())await tree(key)
    else if(child.isFile()&&key!=='dist/FireyJS-Launch.mp4'&&key!==`dist/${name}-${version}.tgz`&&key!=='dist/launch.jpg')await add(key)
  }
}
for(const path of ['README.md','package.json','package-lock.json','LICENSE','index.html','.gitignore','.gitattributes','vite.config.mjs'])await add(path)
for(const path of ['demo','src','dist','docs','examples','test','tools'])await tree(path)
await add('promo/FireyJS-Launch.mp4')
const bundle=dir+'.zip',module=name+'-'+version+'.tgz'
files[dir+'/'+module]=[await readFile(folder+module),{level:0}]
await writeFile(folder+bundle,zipSync(files))
const archive=unzipSync(await readFile(folder+bundle))
assert.deepEqual(Object.keys(archive).sort(),Object.keys(files).sort())
for(const [path,[bytes]] of Object.entries(files))assert.ok(bytes.equals(archive[path]),path)
for(const path of ['dist/index.html','dist/LICENSE.txt','dist/.nojekyll','dist/examples/minimal.html','docs/media/launch.webp']){
  assert.ok(archive[dir+'/'+path],path)
}
const list=[]
for(const path of [bundle,module]){
  const bytes=await readFile(folder+path)
  list.push(createHash('sha256').update(bytes).digest('hex')+'  '+path)
  console.log(path,bytes.length,'bytes')
}
await writeFile(folder+'SHA256SUMS.txt',list.join('\n')+'\n')
console.log(Object.keys(files).length,'files verified')
