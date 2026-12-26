import { Vector3 } from 'three'

// Surface points are supplied in mesh local coordinates. Freeze the host
// transform at construction so rewind does not depend on later scene edits.
export function createIgnition(mesh,samples,{origin=new Vector3(),edge=1,reach=.12}={}){
  mesh.updateWorldMatrix(true,false)
  const points=samples.map(({position,temperature=0,threshold=1,fuel=12,radius=.055})=>({
    center:new Vector3().fromArray(position).applyMatrix4(mesh.matrixWorld).sub(origin).divideScalar(edge).toArray(),
    threshold,radius,initialHeat:temperature,initialFuel:fuel,neighbors:[]
  }))
  for(const p of points)for(const other of points){
    const d=Math.hypot(...p.center.map((x,i)=>x-other.center[i]))
    if(p!==other&&d<reach)p.neighbors.push({other,weight:1-d/reach})
  }
  function reset(){
    for(const p of points){
      p.heat=p.initialHeat
      p.fuel=p.initialFuel
      p.power=+(p.fuel>0&&p.heat>=p.threshold)
    }
  }
  reset()
  function step(dt){
    for(let i=0;i<points.length;i++){
      const p=points[i]
      if(p.power)p.fuel=Math.max(0,p.fuel-dt)
      else for(let j=0;j<p.neighbors.length;j++){
        const link=p.neighbors[j]
        p.heat+=dt*link.weight*link.other.power
      }
    }
    for(let i=0;i<points.length;i++){
      const p=points[i]
      p.power=+(p.fuel>0&&p.heat>=p.threshold)
    }
  }
  return {points,step,reset}
}
