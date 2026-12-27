import { BoxGeometry, PointLight, Vector3 } from 'three'
import { batchRigid } from './batch.js'
import { createIgnition } from './ignition.js'
import { makeCloud } from './particles.js'
import { periodic, smooth, TAU, random } from './math.js'
import { pixels } from './workshop.js'

function shed(kit,root,straw,far){
  const body=kit.group(),rand=random(kit.seed+19),noise=periodic(64,kit.seed+23)
  const map=kit.map(pixels(128,(u,v,c)=>{
    const a=53+105*noise(u*61,v*4)+73*noise(u*16,v*2)+33*rand()
    c[0]=c[1]=c[2]=a
  }),128,128)
  const oak=kit.surface(0x51311d,.84,0,{map,bumpMap:map,bumpScale:.004})
  const lime=kit.map(pixels(128,(u,v,c)=>{
    const a=98+59*noise(u*8,v*8)+51*noise(u*32,v*32)+47*rand()
    c[0]=c[1]=c[2]=a*(.56+.44*smooth(0,.27,v))
  }),128,128)
  const plaster=kit.surface(0xdac6a0,.96,0,{map:lime,bumpMap:lime,bumpScale:.011})
  const door=kit.surface(0x865637,.83,0,{map,bumpMap:map,bumpScale:.004})
  for(const s of [-1,1]){
    kit.box(body,plaster,0,.528,s*.827,1.67,1.056,.066)
    kit.box(body,plaster,s*.802,.528,0,.066,1.056,1.67)
  }
  kit.box(body,oak,0,.965,0,1.63,.042,1.63)
  for(const x of [-.84,-.27,.27,.84]){
    for(const z of [-.856,.856])kit.box(body,oak,x,.54,z,.087,1.08,.089)
  }
  for(const y of [.068,.998]){
    for(const s of [-1,1]){
      kit.box(body,oak,0,y,s*.865,1.8,.098,.09)
      kit.box(body,oak,s*.838,y,0,.09,.098,1.79)
    }
  }
  for(const s of [-1,1]){
    kit.box(body,oak,s*.84,.791,0,.08,1.58,.087)
    for(const d of [-1,1]){
      const brace=kit.box(body,oak,s*.84,.51,d*.45,.072,1.17,.077)
      brace.rotation.x=d*.76
    }
    const brace=kit.box(body,oak,s*.568,.514,.869,.07,.948,.076)
    brace.rotation.z=-s*.53
    for(let i=0;i<8;i++){
      kit.box(body,door,s*.822,1.058+i*.067,0,.042,.068,1.65-i*.211)
    }
  }
  for(let i=0;i<8;i++)kit.box(body,door,(i-3.5)*.056,.487,.884,.054,.92,.032)
  for(const y of [.24,.76])kit.box(body,oak,0,y,.912,.45,.056,.03)
  if(!far){
    for(const s of [-1,1]){
      const iron=kit.surface(0x302d28,.66,.48)
      kit.box(body,iron,-.182,.51+s*.25,.934,.151,.025,.013)
      kit.box(body,door,s*.54,.047,.916,.55,.084,.085)
    }
  }
  kit.sphere(body,oak,.151,.48,.927,.027,.027,.027,6)
  const rear=kit.group(body,0,root.position.y,-root.position.z)
  rear.rotation.x=-root.rotation.x
  kit.box(rear,straw,0,0,0,1.994,.145,1.29)
  const char=kit.surface(0x261d1a,.96,0,{map,bumpMap:map,bumpScale:.007})
  if(!far)for(let i=0;i<165;i++){
    const stick=kit.box(root,char,(rand()-.5)*1.92,-.021,(Math.floor(rand()*5)-2)*.255,
      .012+.041*rand(),.015+rand()*.035,.051+rand()**2*.22)
    stick.rotation.set(rand()*.48-.16,rand()*.36-.18,rand()*.26)
  }
  for(const pitch of [root,rear]){
    for(let i=-3;i<=3;i++)kit.box(pitch,oak,i*.29,-.091,0,.054,.071,1.32)
    for(let i=-2;i<=2;i++)kit.box(pitch,door,0,-.049,i*.255,1.96,.029,.035)
  }
  for(let i=0;i<(far?1:22);i++){
    const a=TAU*rand()
    kit.rod(body,straw,[-1,1.78+.058*Math.sin(a),.067*Math.cos(a)],
      [1,1.78+.058*Math.sin(a),.067*Math.cos(a)],far?.079:.025,far?.079:.021,6)
  }
  if(!far)for(let i=-6;i<=6;i++){
    kit.rod(body,oak,[i*.147,1.693,.19],[i*.147,1.888,-.015],.013,.009,5)
  }
  batchRigid(kit,kit.object)
  kit.object.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
}

// Each cell owns a handful of overlapping sheaves. Retreat along the
// pitch from the exposed end, leaving the battens visible through gaps.
function sheaves(kit,root,straw,samples,far){
  const count=far?3:44,n=count*samples.length
  const bundles=kit.instances(root,new BoxGeometry(),straw,n,(o,j,c)=>{
    const cell=samples[Math.floor(j/count)]
    const u=(j%count+kit.rand())/count
    const base=far||j%count%7===0
    o.position.set(cell.x+(u-.5)*.202,base?-.007:.042+kit.rand()*.037,cell.z+.081*kit.rand()-.029)
    o.scale.set(base?(far?.083:.044):.003+.006*kit.rand(),base?.095:.012,(base?.324:.36)+.168*kit.rand())
    o.rotation.set(-.04-.13*kit.rand(),(kit.rand()-.5)*.19,.14*kit.rand())
    c.multiplyScalar(.57+.65*kit.rand())
  })
  const veins=kit.map(pixels(64,(u,v,c)=>{
    const a=20+kit.rand()**3*235
    c[0]=c[1]=c[2]=a
  }),64,64)
  const edge=kit.instances(root,new BoxGeometry(),kit.unlit(0xffffff,{map:veins}),n,()=>{})
  const rest=bundles.instanceMatrix.array.slice(),tint=bundles.instanceColor.array.slice()
  bundles.frustumCulled=edge.frustumCulled=false
  const dry=random(kit.seed+71)
  const delays=Float32Array.from({length:n},dry)
  function cell(i,age,fuel){
    const m=bundles.instanceMatrix.array,e=edge.instanceMatrix.array
    for(let j=i*count;j<(i+1)*count;j++){
      const k=j*16,r=delays[j]
      const progress=smooth(.23+.91*r,fuel*(.56+.51*r),age)
      const length=1-.9999*progress
      const char=tint[3*j]*(1-.96*smooth(.06,.91,age-r*.41))
      bundles.instanceColor.setXYZ(j,char,char,char)
      const heat=smooth(.09,.58,age)*(1-smooth(.61,.99,progress))*(.48+.38*Math.sin(age*7+r*31))
      edge.instanceColor.setXYZ(j,heat*4.7,heat*.41,heat*.017)
      for(let a=0;a<3;a++){
        const axis=rest[k+8+a]
        m[k+8+a]=axis*length
        m[k+12+a]=rest[k+12+a]-axis*.5*progress
        e[k+a]=rest[k+a]
        e[k+4+a]=rest[k+4+a]*(j%count%7===0?.12:.87)
        e[k+8+a]=axis*(.009+.021*r)
        e[k+12+a]=rest[k+12+a]+axis*(.5-progress)
      }
      e[k+13]+=j%count%7===0?.043:.005
      if(heat<.002||progress===1){
        for(let a=0;a<12;a++)e[k+a]*=.0001
      }
      if(progress===1)for(let a=0;a<3;a++)m[k+4+a]=rest[k+4+a]*.0001
      else for(let a=0;a<3;a++)m[k+4+a]=rest[k+4+a]
    }
  }
  function commit(){
    bundles.instanceColor.needsUpdate=bundles.instanceMatrix.needsUpdate=true
    edge.instanceColor.needsUpdate=edge.instanceMatrix.needsUpdate=true
  }
  return {cell,commit}
}

function front(i,fuel,age){
  return .11-.25*smooth(.19+.34*Math.sin(i*3.8),fuel*(.7+.23*Math.cos(i*7)),age)
}

// Backdate each parcel against its own cell, including the last smoke
// after the visible reaction front has moved past the eaves.
async function exhaust(kit,renderer,wind,far){
  const n=far?35:210
  const smoke=kit.own(await makeCloud({renderer,capacity:n,soot:true}))
  const firebrands=kit.own(await makeCloud({renderer,capacity:n}))
  kit.object.add(smoke.mesh,firebrands.mesh)
  const rand=random(kit.seed+13),data=Float32Array.from({length:4*n},rand)
  return (t,samples,start,sum)=>{
    for(let i=0;i<n;i++){
      const index=i*17%samples.length,{world,fuel}=samples[index]
      const a=data[4*i],b=data[4*i+1],c=data[4*i+2],d=data[4*i+3]
      const life=1.48+d*1.17,age=(t/life+b)%1,flight=age*life
      const born=t-start[index]-flight
      if(born<0||born>fuel)continue
      const feed=smooth(0,.35,born)*(1-smooth(fuel*.67,fuel,born))
      const phase=TAU*c+age*4.6
      const retreat=front(index,fuel,born)
      const x=world.x+flight*(wind[0]*.47+.28*Math.sin(phase))
      const y=world.y-.548*retreat+flight*(.54+a*.91)
      const z=world.z+.836*retreat+flight*(wind[1]*.37+.21*Math.cos(phase))
      const radius=.157+age*(.49+.43*c)
      const fade=feed*(1-smooth(.28,.92,age))
      smoke.put(x,y,z,x,y,z,radius,1.52*radius,.32,.334,.36,fade*(far?.91:.38)*smooth(.03,.24,age),age,a*10)
      if(c>.49&&age<.67){
        const lift=.12*flight
        firebrands.put(x,y+lift,z,x-wind[0]*.014,y+lift-.022,z-wind[1]*.014,.005,.006,
          8,2,.093,fade*(1-age/.67),age,a)
      }
    }
    smoke.commit(0,0,Math.min(1,sum*.13))
    firebrands.commit()
  }
}
// Precompute arrival times once with the same neighbour heat transfer as
// mesh ignition. Each bundle then has a local fuel clock on arbitrary seeks.
export async function roof(kit,ports,far,renderer,wind){
  const samples=[],n=40,cols=10
  const root=kit.group(kit.object,0,1.43,.524)
  root.rotation.x=.58
  const noise=periodic(64,kit.seed)
  const map=kit.map(pixels(128,(u,v,c)=>{
    const shade=47+142*noise(u*61,v*3)+63*kit.rand()
    c[0]=c[1]=c[2]=shade
  }),128,128)
  const straw=kit.surface(0xe4b65d,.83,0,{map,bumpMap:map,bumpScale:.0018})
  shed(kit,root,straw,far)
  const bounce=far?null:kit.own(new PointLight(0xff7735,0,3.8))
  if(bounce)kit.object.add(bounce)
  const emit=await exhaust(kit,renderer,wind,far)
  const slots=far?cols:n
  for(let i=0;i<n;i++){
    const x=(i%cols-4.5)*.196,z=(Math.floor(i/cols)-1.5)*.314
    const position=[x+.056*(kit.rand()-.5),.054,z+.151*(kit.rand()-.5)]
    samples.push({position,temperature:+(i===20),threshold:.19+.14*kit.rand(),fuel:3+kit.rand(),x,z})
    const point=root.localToWorld(new Vector3(...position))
    const port={position:point.toArray(),width:.39,height:.23+.41*kit.rand(),
      depth:far?.87:.64,phase:37*kit.rand(),tilt:[(kit.rand()-.5)*.51,(kit.rand()-.5)*.34],gain:0}
    if(i<slots)ports.push(port)
    samples[i].world=point
  }
  const ignition=createIgnition(root,samples,{reach:.437})
  const start=new Float64Array(n).fill(Infinity)
  for(let tick=0;tick<600;tick++){
    for(let i=0;i<n;i++)if(ignition.points[i].power&&start[i]===Infinity)start[i]=tick/60
    ignition.step(1/60)
  }
  const layers=sheaves(kit,root,straw,samples,far)
  return (t,center)=>{
    let sum=0
    center.setScalar(0)
    if(far)for(let i=0;i<cols;i++){
      const p=ports[i]
      p.gain=p.position[1]=p.position[2]=0
    }
    for(let i=0;i<n;i++){
      const age=t-start[i],p=ports[i%slots],{world,fuel}=samples[i]
      const feed=.71+.19*Math.sin(5.3*t+p.phase)+.1*Math.sin(t*7.9+i)
      const gain=feed*smooth(0,.44,age)*(1-smooth(.86,fuel*.81,age))
      // The centre of the glowing strip climbs with the retreating ends.
      const distance=front(i,fuel,age)
      const y=world.y-.548*distance,z=world.z+.836*distance
      layers.cell(i,age,fuel)
      if(far){
        // Collapse rows into a single moving port per column.
        if(gain>0){
          const w=gain/(p.gain+gain)
          p.position[1]+=(y-p.position[1])*w
          p.position[2]+=(z-p.position[2])*w
        }
        p.gain+=gain
      }else{
        p.position[1]=y
        p.position[2]=z
        p.gain=gain
      }
      center.x+=world.x*gain
      center.y+=y*gain
      center.z+=z*gain
      sum+=gain
    }
    if(far)for(let i=0;i<cols;i++)ports[i].gain=Math.min(1.44,.68*ports[i].gain)
    layers.commit()
    emit(t,samples,start,sum)
    center.multiplyScalar(1/Math.max(.001,sum))
    if(bounce){
      bounce.position.set(center.x,1.35,1.57)
      bounce.intensity=3.8*sum/n
    }
    return sum/n
  }
}

