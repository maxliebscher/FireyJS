import {Box3,Triangle} from 'three'

// Rasterize the transformed surface conservatively. Restrict the SAT test
// to the grid-aligned bounds of each triangle, including shared faces.
export function voxelize(mesh,origin,edge,n,mark,h=n){
  mesh.updateWorldMatrix(true,false)
  const {index,attributes:{position}}=mesh.geometry
  const tri=new Triangle(),bounds=new Box3(),voxel=new Box3()
  function vertex(out,i){
    out.fromBufferAttribute(position,index?index.getX(i):i)
      .applyMatrix4(mesh.matrixWorld).sub(origin).multiplyScalar(n/edge)
  }
  for(let i=0;i<(index??position).count;i+=3){
    vertex(tri.a,i)
    vertex(tri.b,i+1)
    vertex(tri.c,i+2)
    bounds.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
    const lo=bounds.min.ceil().subScalar(1).clampScalar(0,h)
    const hi=bounds.max.floor().clampScalar(-1,h-1)
    hi.x=Math.min(hi.x,n-1)
    hi.z=Math.min(hi.z,n-1)
    for(let k=lo.z;k<=hi.z;k++)for(let j=lo.y;j<=hi.y;j++)for(let x=lo.x;x<=hi.x;x++){
      voxel.min.set(x,j,k)
      voxel.max.set(x+1,j+1,k+1)
      if(voxel.intersectsTriangle(tri))mark(x,j,k)
    }
  }
}
