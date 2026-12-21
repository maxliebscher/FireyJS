// The lab archive needs only Node to serve the prebuilt files locally.
// The source kit keeps one copy of the film in promo. Only this named
// resource and the public files under dist are served.
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { access, realpath, stat } from 'node:fs/promises'
import { extname, join, relative, isAbsolute, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const mime={
  '.js':'text/javascript', '.css':'text/css', '.html':'text/html; charset=utf-8',
  '.svg':'image/svg+xml', '.webp':'image/webp', '.jpg':'image/jpeg', '.mp4':'video/mp4',
  '.txt':'text/plain; charset=utf-8', '.tgz':'application/gzip'
}
export async function serve(port=0) {
  const root=await realpath(fileURLToPath(new URL('../dist/',import.meta.url)))
  await access(join(root,'index.html'))
  const server=createServer(async(req,res)=>{
    try{
      if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return}
      const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
      const reel=path==='/FireyJS-Launch.mp4'
      const base=reel?await realpath(fileURLToPath(new URL('../promo/',import.meta.url))):root
      const filename=await realpath(join(base,path.endsWith('/')?path+'index.html':path))
      const local=relative(base,filename)
      const type=mime[extname(local)]
      if(!type||isAbsolute(local)||local.startsWith('..'+sep))throw Error('Missing resource')
      const data=await stat(filename)
      if(!data.isFile())throw Error('Expected file')
      const headers={'Content-Type':type,'Content-Length':data.size,'Cache-Control':'no-store'}
      const range=reel&&req.method==='GET'&&/^bytes=(\d*)-(\d*)$/.exec(req.headers.range??'')
      let stream
      if(reel)headers['Accept-Ranges']='bytes'
      if(range&&(range[1]||range[2])){
        const start=range[1]?Number(range[1]):Math.max(0,data.size-Number(range[2]))
        const end=range[1]&&range[2]?Math.min(data.size-1,Number(range[2])):data.size-1
        if(start>end||start>=data.size){
          res.writeHead(416,{'Content-Range':'bytes */'+data.size}).end()
          return
        }
        stream={start,end}
        headers['Content-Length']=end-start+1
        headers['Content-Range']=`bytes ${start}-${end}/${data.size}`
      }
      res.writeHead(stream?206:200,headers)
      if(req.method==='HEAD'){res.end();return}
      const file=createReadStream(filename,stream)
      res.once('close',()=>file.destroy())
      file.on('error',()=>res.destroy()).pipe(res)
    }catch{res.writeHead(404).end()}
  })
  await new Promise((resolve,reject)=>{
    server.once('error',reject)
    server.listen(port,'127.0.0.1',resolve)
  })
  return {url:'http://127.0.0.1:'+server.address().port+'/',
    close:()=>new Promise(resolve=>server.close(resolve))}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const port=Number(process.argv[2]??4298)
  const lab=await serve(port).catch(error=>{
    if(error.code==='EADDRINUSE')return serve()
    throw error
  })
  console.log('FireyJS  '+lab.url)
}
