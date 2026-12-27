import { BoxGeometry, TetrahedronGeometry, DodecahedronGeometry, Vector3, MeshPhysicalMaterial, Object3D, Vector2 } from 'three'
import { createFire } from './fire.js'
import { createIgnition } from './ignition.js'
import { workshop, pixels, metal } from './workshop.js'
import { batchRigid } from './batch.js'
import { hearth, prepareCarbon } from './charcoal.js'
import { torch } from './hearths.js'
import { makeCloud } from './particles.js'
import { number, periodic, smooth, TAU, vector } from './math.js'

export const outdoorPresets=Object.freeze(['torch','brazier','bonfire','arrow','thatch','embers','charcoal'])

function basket(kit,far){
  const iron=metal(kit,0x64554c,.52,.71)
  const root=kit.object,n=far?8:19
  kit.cylinder(root,iron,0,.223,0,.279,.26,.044,n)
  for(let i=0;i<n;i++){
    const x=Math.cos(i*TAU/n),z=Math.sin(i*TAU/n)
    kit.rod(root,iron,[x*.26,.222,z*.26],[x*.389,.58,z*.389],.017,.014,far?4:8)
  }
  for(let i=0;i<3;i++){
    const x=Math.cos(i*TAU/3),z=Math.sin(i*TAU/3)
    kit.rod(root,iron,[x*.32,.005,z*.32],[x*.225,.22,z*.225],.021,.018,6)
  }
  if(far)kit.cylinder(root,iron,0,.58,0,.4,.39,.033,10,true)
  else for(const [r,y] of [[.28,.245],[.36,.476],[.394,.58]])kit.ring(root,iron,0,y,0,r,.017)
  batchRigid(kit,root)
  root.traverse(part=>{if(part.material===iron)part.castShadow=true})
}

// Precompute arrival times once with the same neighbour heat transfer as
// mesh ignition. Each bundle then has a local fuel clock on arbitrary seeks.
function roof(kit,ports,far){
  const samples=[],n=40,cols=10
  const root=kit.group(kit.object,0,.36,0)
  root.rotation.x=.52
  const noise=periodic(64,kit.seed)
  const map=kit.map(pixels(128,(u,v,c)=>{
    const shade=47+142*noise(u*61,v*3)+63*kit.rand()
    c[0]=c[1]=c[2]=shade
  }),128,128)
  const straw=kit.surface(0xb78948,.83,0,{map,bumpMap:map,bumpScale:.0018})
  const beam=kit.surface(0x563724)
  for(const x of [-.84,.84]){
    kit.cylinder(kit.object,beam,x,.29,-.46,.045,.054,.58,7)
    kit.box(root,beam,x,-.074,0,.082,.062,1.19)
  }
  batchRigid(kit,kit.object)
  const slots=far?cols:n
  for(let i=0;i<n;i++){
    const x=(i%cols-4.5)*.196,z=(Math.floor(i/cols)-1.5)*.314
    const position=[x+.056*(kit.rand()-.5),.067,z+.056*(kit.rand()-.5)]
    samples.push({position,temperature:+(i===20),threshold:.19+.14*kit.rand(),fuel:3+kit.rand(),x,z})
    const point=root.localToWorld(new Vector3(...position))
    const port={position:point.toArray(),width:.51,height:.34+.58*kit.rand(),
      depth:far?.87:.5,phase:37*kit.rand(),tilt:[(kit.rand()-.5)*.51,(kit.rand()-.5)*.34],gain:0}
    if(i<slots)ports.push(port)
    samples[i].world=point
  }
  const ignition=createIgnition(root,samples,{reach:.437})
  const start=new Float64Array(n).fill(Infinity)
  for(let tick=0;tick<600;tick++){
    for(let i=0;i<n;i++)if(ignition.points[i].power&&start[i]===Infinity)start[i]=tick/60
    ignition.step(1/60)
  }
  const count=far?1:13
  const bundles=kit.instances(root,new BoxGeometry(),straw,n*count,(o,j)=>{
    const {x,z}=samples[Math.floor(j/count)]
    o.position.set(x,0,z)
    o.scale.set(.196,.106,.314)
    if(j%count){
      o.position.set(x+(kit.rand()-.5)*.19,.053+kit.rand()*.022,z+kit.rand()*.03)
      o.scale.set(.009+kit.rand()*.014,.024,.293+kit.rand()*.09)
      o.rotation.y=(kit.rand()-.5)*.064
    }
  })
  const color=straw.color.clone()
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
      const gain=feed*smooth(0,.44,age)*(1-smooth(1.29,fuel,age))
      const char=1-.96*smooth(0,1.43,age)
      color.setRGB(char+.34*gain,char,char)
      for(let j=0;j<count;j++)bundles.setColorAt(i*count+j,color)
      if(far){
        // Collapse rows into a single moving port per column.
        if(gain>0){
          const w=gain/(p.gain+gain)
          p.position[1]+=(world.y-p.position[1])*w
          p.position[2]+=(world.z-p.position[2])*w
        }
        p.gain+=gain
      }else p.gain=gain
      center.addScaledVector(world,gain)
      sum+=gain
    }
    if(far)for(let i=0;i<cols;i++)ports[i].gain=Math.min(1.44,.68*ports[i].gain)
    bundles.instanceColor.needsUpdate=true
    center.multiplyScalar(1/Math.max(.001,sum))
    return sum/n
  }
}

function haze(kit,parent,height){
  const noise=periodic(64,kit.seed)
  const normalMap=kit.map(pixels(64,(u,v,c)=>{
    c[0]=77+102*noise(u*8,v*4)
    c[1]=77+102*noise(u*8+9,v*4)
    c[2]=255
  }),64,64)
  const m=kit.own(new MeshPhysicalMaterial({transmission:1,roughness:0,ior:1.11,
    thickness:.27*height,normalMap,normalScale:new Vector2(1,1),transparent:true,depthWrite:false}))
  const lens=kit.sphere(parent,m,0,0,0,height*.23,height*.53,height*.22,12)
  return (t,light,power)=>{
    lens.position.copy(light.position)
    lens.position.y+=height*.67
    normalMap.offset.y=-t*.73
    m.opacity=.31*power
    lens.visible=m.opacity>.001
  }
}

const impact=1.2
const altitude=t=>1.372+4.786*t-4.905*t*t
function projectile(kit,parent,far){
  const shaft=kit.group(parent)
  const wood=kit.surface(0x865331),iron=kit.surface(0x383432,.48,.6)
  kit.rod(shaft,wood,[-.76,0,0],[0,0,0],.009,.009,6)
  kit.rod(shaft,iron,[0,0,0],[.104,0,0],.023,0,6)
  kit.rod(shaft,kit.surface(0x35150a,.82,0,{emissive:0x982902}),[-.073,0,0],[.012,0,0],.028,.024,7)
  if(!far)for(let i=0;i<3;i++){
    const fin=kit.group(shaft)
    fin.rotation.x=i*TAU/3
    kit.box(fin,wood,-.674,.019,0,.127,.033,.003).rotation.z=-.19
  }
  return t=>{
    const u=Math.min(impact,t)
    parent.position.set(6*(u-impact),altitude(u),0)
    shaft.rotation.z=Math.atan2(4.786-9.81*u,6)
  }
}

// Reconstruct the wake at emission positions. The impact shower shares
// the streak buffer and uses the same ground plane as the embedded tip.
async function wake(kit,renderer,far,wind){
  const n=far?8:48,cloud=await makeCloud({renderer,capacity:n*2})
  kit.object.add(cloud.mesh)
  kit.own(cloud)
  const smoke=far?null:kit.own(await makeCloud({renderer,capacity:n,soot:true}))
  if(smoke)kit.object.add(smoke.mesh)
  const samples=Float32Array.from({length:n*3},kit.rand)
  return t=>{
    const dt=t-impact
    for(let i=0;i<n;i++){
      const a=samples[i*3],b=samples[i*3+1],phi=samples[i*3+2]*TAU
      const age=((t/.42+(i+a)/n)%1)*.42,then=t-age
      if(then>=0&&then<impact){
        const x=6*(then-impact)+age*(wind[0]*.37+b),y=altitude(then)+age*(a+.28)
        const z=age*(wind[1]*.37+.24*Math.cos(phi))
        const shutter=.003+.009*b
        const rise=4.786-9.81*then
        cloud.put(x,y,z,x-6*shutter,y-rise*shutter,z,.005,.005,4,.72,.041,1-age/.42,age,b)
        const r=.045+.34*age
        smoke?.put(x,y,z,x,y,z,r,r*1.35,.174,.149,.138,.26*(1-age/.42),age,1+phi)
      }
      if(dt>=0&&dt<.59){
        const x=dt*(.34+1.53*a)*Math.cos(phi),z=dt*(.34+1.53*a)*Math.sin(phi),y=.04+dt*(.69+b*2.21-4.905*dt)
        if(y>0)cloud.put(x,y,z,x*.85,y*.89,z*.85,.008,.008,5,1.4,.08,1-dt/.59,dt,b)
      }
    }
    cloud.commit()
    smoke?.commit()
  }
}

// A loose scatter over the darker structural bed. Heat varies across
// individual clinker faces while the surface ash stays matte.
function clinker(kit,y,r,bowl){
  const rand=kit.rand,noise=periodic(32,kit.seed+29)
  const map=kit.map(pixels(64,(u,v,c)=>{
    const vein=noise(u*8,v*8)+.22*noise(u*32,v*32)
    const value=255*(1-smooth(.34,.66,vein))
    c[0]=value;c[1]=value*.71;c[2]=value*.45
  }),64,64)
  const mat=kit.surface(0x413731,.98,0,{emissive:0xff4606,emissiveMap:map})
  const shape=new DodecahedronGeometry()
  kit.instances(kit.object,shape,mat,113,(o,i)=>{
    const a=2.4*i,d=Math.sqrt(rand())*r*(bowl?.91:.88)
    const size=.013+.041*rand()
    o.position.set(d*Math.cos(a),y+(bowl?.076:.042)+.45*size,d*Math.sin(a))
    o.scale.set(size,.63*size,.84*size)
    o.rotation.set(rand(),rand()*TAU,rand())
  })
  const powder=kit.surface(0xb1a291,.99)
  kit.instances(kit.object,new TetrahedronGeometry(),powder,237,(o,i,c)=>{
    const a=TAU*rand(),d=r*(bowl?.94:.71+.55*rand())
    o.position.set(d*Math.cos(a),y+(bowl?.068:d>r?.002:.014),d*Math.sin(a))
    o.scale.set(.008+.036*rand(),.004+.008*rand(),.022*rand())
    o.rotation.y=a+rand()
    c.multiplyScalar(.19+.76*rand())
  })
  map.repeat.set(.56,.56)
  return (t,power)=>{
    mat.emissiveIntensity=power*(.66+.23*Math.sin(t*2.7)+.09*Math.sin(t*4.76))
    map.offset.set(.043*Math.sin(t*1.6),.036*Math.sin(t*2.17))
  }
}

async function flakes(kit,wind,far,renderer,bowl){
  const sparks=await makeCloud({renderer,capacity:far?5:35})
  kit.own(sparks)
  kit.object.add(sparks.mesh)
  const n=far?14:104,o=new Object3D()
  const ash=kit.instances(kit.object,new TetrahedronGeometry(),kit.surface(0x958879),n,(_,i,c)=>c.multiplyScalar(.52+kit.rand()))
  ash.visible=!bowl
  const samples=Float32Array.from({length:n*4},kit.rand)
  ash.frustumCulled=false
  return (t,fuel)=>{
    for(let i=0;i<n;i++){
      const a=samples[4*i],b=samples[4*i+1],c=samples[4*i+2],d=samples[4*i+3]
      const age=(t/(1.7+c*2)+a)%1,lift=age*(1-age)
      o.position.set((b-.5)*.62+age*wind[0]+.13*Math.sin(t*3+a*31),.064+lift*(1+4*c),
        (d-.5)*.58+age*wind[1]+.11*Math.sin(t*2+b*31))
      if(bowl){
        o.position.x*=.62
        o.position.y+=.36
        o.position.z*=.62
      }
      if(i%3===0&&age<.68){
        const {x,y,z}=o.position
        const heat=(1-age/.7)*smooth(0,.064,age)*fuel
        sparks.put(x,y,z,x-wind[0]*.009,y-.024*(1-2*age),z-wind[1]*.009,.005,.005,
          9,2.1*heat,.083,heat*1.65,age,d)
      }
      if(bowl)continue
      o.rotation.set(t*4+a*31,b*63,t*(2+5*d))
      o.scale.set(.006,.001,.012).multiplyScalar(lift*(2+4*d))
      o.updateMatrix()
      ash.setMatrixAt(i,o.matrix)
    }
    sparks.commit()
    ash.instanceMatrix.needsUpdate=true
  }
}

export async function createOutdoorFire({
  renderer,preset='bonfire',seed=6138,quality='balanced',wind=[0,0],far=false,heatHaze=false,carry
}={}){
  if(!outdoorPresets.includes(preset))throw RangeError('Unknown outdoor preset')
  if(!Number.isInteger(seed))throw TypeError('Expected an integer seed')
  vector(wind,2,'wind')
  const kit=workshop(seed),{object,rand}=kit
  const hand=preset==='torch',bowl=preset==='brazier',arrow=preset==='arrow'
  const straw=preset==='thatch',ash=preset==='embers',spent=ash||preset==='charcoal'
  if(hand&&carry!=null&&typeof carry!=='function')throw TypeError('Expected a carry function')
  const profile=hand||arrow?'torch':bowl?'brazier':spent?'embers':'campfire'
  const root=kit.group(),ports=[],center=new Vector3(),previous=new Vector3()
  const height=hand?.63:arrow?.54:bowl?.95:straw?.7:spent?.48:1.31
  const width=hand?.35:arrow?.235:bowl?.78:spent?.83:1.11
  let fire,logs,coals,pile,cloth,move,trail,drift,spread,bed,disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    fire?.dispose()
    kit.dispose()
  }
  try{
    let mount=root
    if(hand){
      if(far){
        kit.cylinder(root,kit.surface(0x71442b),0,.36,0,.053,.023,.72,6)
        mount=kit.group(root,0,.69,0)
      }else{
        const fixture=torch(kit,'torch')
        mount=fixture.mount
        cloth=fixture.animate
        batchRigid(kit,object,[root,mount])
        for(const child of object.children.slice())if(child!==root)root.add(child)
      }
    }else if(arrow){
      move=projectile(kit,root,far)
      trail=await wake(kit,renderer,far,wind)
    }else if(straw){
      spread=roof(kit,ports,far)
    }else{
      if(bowl)basket(kit,far)
      const y=bowl?.244:0,r=bowl?.294:.485
      root.position.y=y+.062
      if(far){
        const noise=periodic(16,seed)
        const map=kit.map(pixels(32,(u,v,c)=>{
          const heat=smooth(.32,.68,noise(u*16,v*16))
          c[0]=c[1]=c[2]=255*heat
        }),32,32)
        const m=kit.surface(0x251e19,.9,0,{emissive:0xff3704,emissiveMap:map})
        pile=kit.group(object,0,y,0)
        bed=kit.instances(pile,new DodecahedronGeometry(),m,16,(o,i)=>{
          const a=i*2.4,d=r*.75*Math.sqrt(i/16)
          o.position.set(d*Math.cos(a),.052,d*Math.sin(a))
          o.rotation.y=a
          o.scale.set(r*.39,.062,r*(.19+.23*rand()))
        })
        const crust=kit.surface(0x241d1c)
        for(let i=0;i<3;i++){
          const log=kit.box(pile,crust,0,.101+.039*i,0,r*1.52,.083,.108)
          log.rotation.y=i*1.91
          log.rotation.z=.14*rand()
        }
        batchRigid(kit,pile)
      }else{
        const noise=periodic(64,seed)
        const grain=kit.map(pixels(128,(u,v,c)=>{
          const w=noise(u*23,v*8)
          c[0]=c[1]=c[2]=16+73*w+29*rand()-33*(Math.abs(w-.5)<.055)
        }),128,128)
        await prepareCarbon(kit,renderer,quality,grain)
        logs=hearth(kit,object,{y,radius:r,spent,logs:spent?4:5})
      }
      if(!far&&(spent||bowl))coals=clinker(kit,y,r,bowl)
      if(ash||bowl&&!far)drift=await flakes(kit,wind,far,renderer,bowl)
    }
    const bonfire=preset==='bonfire'
    fire=await createFire({renderer,preset:profile,seed,quality:far?'preview':quality,
      ports:straw?ports:undefined,width,height,wind,particles:!far&&!arrow,
      coldStart:bowl||bonfire,smoke:straw?.43:spent?.23:hand?.31:bowl?.32:.46})
    mount.add(fire.object)
    // A seek supplies the entire wind sample. Do not retain earlier
    // renderer calls as weather history when reconstructing this shot.
    fire.state.instantWind=true
    fire.state.underlight=true
    const light=fire.light
    light.distance=arrow?3.5:hand?5:spent?4:8
    const flux=arrow?1.85:hand?3.4:spent?5:bowl?3.48:3.85
    const shimmer=heatHaze&&!far?haze(kit,mount,height):null
    const patch={wind:[0,0],intensity:1}
    const state={time:0,fuel:1,settled:0,power:0}
    function path(t,out){
      if(carry)carry(t,out)
      else out.set(.53*Math.sin(1.71*t),.91+.044*Math.sin(8.55*t),.14*Math.sin(3.42*t))
    }
    function update(t){
      if(disposed)return state
      state.time=number(t,'time',0)
      let vx=0,vz=0
      if(hand){
        path(t,root.position)
        path(Math.max(0,t-.09),previous)
        vx=(root.position.x-previous.x)/.09
        vz=(root.position.z-previous.z)/.09
        root.rotation.z=-.106*vx
        mount.rotation.z=-root.rotation.z
      }
      if(arrow){
        move(t)
        trail(t)
        const flight=1-smooth(impact,impact+.17,t)
        vx=.73*flight
        fire.object.rotation.z=flight*(1.17+.86*Math.atan2(4.786-9.81*t,6))
      }
      const coverage=straw?spread(t,center):1
      if(straw)fire.setPorts(ports)
      const fuel=state.fuel=bonfire?1-smooth(1,18,t):spent?1-smooth(1,46,t):1
      drift?.(t,bowl?smooth(.21,.92,t):fuel)
      patch.intensity=bonfire?smooth(.012,.43,fuel):spent?fuel:arrow?1.38-.63*smooth(impact,impact+.28,t):1
      if(straw&&coverage===0)patch.intensity=0
      patch.wind[0]=wind[0]-vx*2.15
      patch.wind[1]=wind[1]-vz*2.15
      fire.set(patch)
      const f=fire.update(t)
      const ignition=smooth(0,.15,t)
      const glow=bonfire?ignition*(.71+.29*fuel)*(1-smooth(18,47,t)):bowl?ignition:f.power
      coals?.(t,glow)
      state.power=f.power*coverage
      cloth?.(t,f.power,fuel,glow)
      if(logs){
        kit.carbon.respond(f,logs.radius,width)
        logs.update(t,glow*(spent?1.19:1),spent?1:fuel)
        state.settled=logs.settled
      }
      if(bed){
        bed.material.emissiveIntensity=glow*.41
        if(bonfire)pile.scale.y=.48+.52*fuel
      }
      const pulse=.94+.043*Math.sin(7*t+seed)+.024*Math.sin(12.7*t)
      const hot=spent?0:f.power
      const source=(hot||spent)?f.center:null
      light.color.setRGB(1,.056+.21*hot*pulse,.007+.034*hot)
      light.position.copy(center)
      light.position.x+=width*(source?.x??0)*.55+height*f.draftX*.21
      light.position.z+=width*(source?.z??0)*.55+height*f.draftZ*.21
      light.position.y+=height*((spent?.31:.13)+.21*hot+.18*(source?.y??0))
      const flame=straw?coverage*4*f.radiance:light.intensity
      const coal=bonfire||bowl?.23*glow:spent?.14*glow:0
      light.intensity=(flame+coal)*pulse*flux
      shimmer?.(t,light,state.power)
      return state
    }
    update(0)
    return {object,fire,light,preset,state,update,dispose}
  }catch(error){dispose();throw error}
}
