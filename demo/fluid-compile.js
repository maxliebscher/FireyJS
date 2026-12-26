// Diagnostic mode only. Time each program from creation (before shader
// compilation in Three) to its first observed link completion. KHR permits
// concurrent jobs, so the intervals overlap.
export function monitorPrograms(renderer,parallel){
  const gl=renderer.getContext()
  const create=gl.createProgram,link=gl.linkProgram
  const jobs=new Map()
  gl.createProgram=function(){
    const program=create.call(gl)
    jobs.set(program,{start:performance.now()})
    return program
  }
  gl.linkProgram=function(program){
    link.call(gl,program)
    const job=jobs.get(program)
    if(!job)return
    job.done=new Promise(resolve=>{
      function check(){
        if(parallel&&!gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)){
          setTimeout(check,4)
          return
        }
        job.linked=gl.getProgramParameter(program,gl.LINK_STATUS)
        job.ms=performance.now()-job.start
        resolve()
      }
      check()
    })
  }
  return async()=>{
    gl.createProgram=create
    gl.linkProgram=link
    await Promise.all(Array.from(jobs.values(),job=>job.done))
    return renderer.info.programs.map(({program,name,type,id})=>{
      const job=jobs.get(program)
      return {name:(name||type)+' #'+id,ms:job?.ms,linked:job?.linked}
    })
  }
}

// A timer query brackets just the batch of draws. The wall interval also
// includes command submission and the readback fence after the final draw.
export async function benchmark(renderer,draw,iterations=20){
  const gl=renderer.getContext()
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const label=gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const pixel=new Uint8Array(4)
  const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
  draw(4)
  sync()
  const query=timer&&gl.createQuery()
  if(query){
    gl.getParameter(timer.GPU_DISJOINT_EXT)
    gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
  }
  const start=performance.now()
  for(let i=0;i<iterations;i++)draw(1)
  if(query)gl.endQuery(timer.TIME_ELAPSED_EXT)
  sync()
  const wall=(performance.now()-start)/iterations
  let gpu=null
  if(query){
    // Query availability changes only after returning to the event loop.
    for(let i=0;i<120;i++){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      if(gl.isContextLost()||gl.getParameter(timer.GPU_DISJOINT_EXT))break
      if(gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
        gpu=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6/iterations
        break
      }
    }
    gl.deleteQuery(query)
  }
  return {label,wall,gpu,iterations}
}
