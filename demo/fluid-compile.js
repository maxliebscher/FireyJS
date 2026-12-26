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
