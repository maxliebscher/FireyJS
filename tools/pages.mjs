import { copyFile, readFile, writeFile } from 'node:fs/promises'

// The interactive viewer is entirely self-contained. Keep notices with
// the statically bundled copy of Three.js and make the film opt-in.
const notices=await Promise.all(['LICENSE','node_modules/three/LICENSE'].map(path=>readFile(path,'utf8')))
await writeFile('dist/LICENSE.txt',notices.join('\n\n'))
await writeFile('dist/.nojekyll','')
await copyFile('promo/FireyJS-Launch.mp4','dist/FireyJS-Launch.mp4')
// Keep downloads separate from the viewer's initial requests. The runtime
// archive has already been installed and exercised by test:package.
const {name,version}=JSON.parse(await readFile('package.json','utf8'))
const archive=name+'-'+version+'.tgz'
await copyFile('releases/'+archive,'dist/'+archive)
await copyFile('docs/media/launch.jpg','dist/launch.jpg')
