import * as T from 'three'
import {createIgnition} from '../src/ignition.js'

// A grid of longitudinal strips. The two sides share the crown line.
function loft(rows,steps,point){
  const vertices=[],faces=[]
  for(let i=0;i<=steps;i++){
    for(let j=0;j<=rows;j++){
      vertices.push(...point(i/steps,j/rows))
      if(!i||!j)continue
      const d=i*(rows+1)+j,a=d-rows-2
      faces.push(a,a+1,d,a,d,d-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

const randDust=i=>Math.abs(Math.sin(i*743.111))

export function coupe({mesh,box,obstacles,ignite,sources}){
  const paint=0x465061,trim=0x141418
  function panel(g,color){
    const part=mesh(g,color,0,0,0,.39)
    part.material.side=T.DoubleSide
    part.material.metalness=.43
    return part
  }
  function shell(x,u){
    const arch=Math.min(Math.abs(x-.255),Math.abs(x-.745))
    const ridge=Math.exp(-((arch/.124)**2))
    const width=.147+.021*ridge-.024*((x-.5)/.398)**8
    const base=arch<.088?.073+Math.sqrt(.088**2-arch**2):.047
    const shoulder=.137+.036*ridge+.043*(x-.5)
    const deck=.136+.046*(x-.5)+.011*ridge
    const side=Math.abs(u),lip=Math.min(1,side/.77)
    const y=side<.77?T.MathUtils.lerp(deck,shoulder,lip**3):T.MathUtils.lerp(shoulder,base,(side-.77)/.23)
    return [x,y,.5+Math.sign(u)*width*(lip+.05*Math.sin((side-.77)*Math.PI/.23)*Math.max(0,(side-.77)/.23))]
  }
  const body=panel(loft(52,104,(t,u)=>shell(.11+.78*t,2*u-1)),paint)
  const position=body.geometry.attributes.position
  const colors=[]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i)
    const soot=.76*Math.exp(-((x-.59)**2/.055+(y-.163)**2/.0024))*(.62+randDust(i)*.38)
    colors.push(1-soot,1-soot,1-soot)
  }
  body.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  body.material.vertexColors=true
  body.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec3 r=reflect(normalize(vViewPosition),normal);
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight+=vec3(.11,.145,.20)*edge*smoothstep(-.4,.75,n.y);
      outgoingLight+=vec3(.056,.026,.008)*smoothstep(.82,.99,r.x)*edge;
      #include <opaque_fragment>`)
  }
  box(.5,.081,.5,.75,.062,.27,trim)
  obstacles.push({center:[.5,.097,.5],half:[.38,.052,.15]})
  function cabin(t,u){
    const s=Math.sin(Math.PI*t)
    return [.273+.494*t,.145+.106*s**.82-.018*u*u,.5+u*(.138-.029*s)]
  }
  const glass=panel(loft(16,24,(t,u)=>cabin(t,2*u-1)),0x233440)
  glass.material.transparent=true
  glass.material.opacity=.32
  glass.material.depthWrite=false
  panel(loft(16,14,(t,u)=>cabin(.32+t*.32,2*u-1)),paint)
  obstacles.push({center:[.51,.241,.5],half:[.09,.014,.1]})
  for(const s of [-1,1]){
    panel(loft(3,34,(t,u)=>cabin(t,s*(.92+.08*u))),paint)
    for(const t of [.33,.64]){
      const [x,y,z]=cabin(t,s)
      box(x,(y+.14)/2,z+s*.014,.013,y-.135,.012,trim).rotation.x=-s*.32
    }
    box(.5,.057,.5+.148*s,.345,.028,.022,trim)
    box(.5,.068,.5+.161*s,.348,.004,.004,0x46494f)
    for(const x of [.37,.62])box(x,.102,.5+.155*s,.002,.071,.003,trim).rotation.z=.15
    box(.566,.133,.5+.15*s,.033,.005,.008,0xa0a5a9)
    const mirror=mesh(new T.SphereGeometry(.02,12,8),paint,.382,.17,.5+.166*s)
    mirror.scale.set(1,.52,1.36)
    for(const x of [.255,.745]){
      const z=.5+.153*s
      mesh(new T.TorusGeometry(.062,.017,12,48),0x111215,x,.079,z).scale.z=1.6
      mesh(new T.CylinderGeometry(.051,.051,.035,36),0x292a30,x,.079,z).rotation.x=Math.PI/2
      mesh(new T.CylinderGeometry(.012,.012,.044,16),0x6a6862,x,.079,z).rotation.x=Math.PI/2
      mesh(new T.TorusGeometry(.056,.0014,6,40),0x373439,x,.079,z+.025*s)
      mesh(new T.TorusGeometry(.047,.003,6,40),0xb2ac9d,x,.079,z+.019*s)
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5
        box(x+.025*Math.cos(a),.079+.025*Math.sin(a),z+.019*s,.042,.005,.004,0x939597).rotation.z=a+.18
      }
      ignite(x,.098,.5+s*.187,.054,.87)
    }
    sources.push({center:[.55,.034,.5+s*.159],half:[.09,.009,.028],power:.61})
    ignite(.873,.089,.5+s*.13,.066,.96)
    box(.818,.2,.5+s*.103,.016,.095,.009,trim).rotation.z=-.23
    box(.83,.249,.5+s*.194,.074,.025,.005,trim).rotation.z=.13
    box(.5,.001,.5+s*.35,3,.001,.012,0x938e7e)
    for(const dx of [-.012,.012])
      mesh(new T.CylinderGeometry(.01,.01,.036,16),trim,.887,.061,.5+s*.094+dx).rotation.z=Math.PI/2
  }
  panel(loft(20,6,(t,u)=>[.79+.08*t,.243+.012*t*t+.006*(2*u-1)**2,.306+.388*u]),trim)
  obstacles.push({center:[.83,.247,.5],half:[.04,.011,.19]})
  box(.879,.098,.5,.021,.098,.28,paint)
  box(.892,.116,.5,.008,.035,.272,trim)
  box(.893,.078,.5,.008,.028,.071,0x161719)
  box(.898,.078,.5,.004,.021,.063,0x858174)
  for(let i=0;i<7;i++)box(.901,.078,.478+i*.007,.003,.012,.003,trim)
  for(const s of [-1,1])for(let i=0;i<3;i++)
    box(.897,.117,.5+s*(.067+i*.025),.005,.012,.018,0x850d04).material.emissive.set(0xce1305)
  for(let i=-5;i<=5;i++)box(.89,.042,.5+.023*i,.045,.02,.004,trim)
  ignite(.469,.182,.5,.108)
  ignite(.616,.207,.578,.119)
  ignite(.608,.21,.428,.11)
  for(let i=0;i<3;i++)box(.5,.13+i*.038,.018,5,.036,.018,0x72737b).rotation.x=(i===1?1:-1)*.43
  for(let i=-5;i<7;i++)box(.3*i,.105,-.003,.026,.21,.03,0x474440)
}

export function cottage({box,obstacles,sources}){
  const wood=0x774632,ivory=0xc6b399
  const bays=[.318,.5,.682]
  // Use the same jambs and sills for clapboard cuts and solid cells.
  // The door has no sill. The bottom-right and side panes stay closed.
  const openings=[
    [.318,.055,.17],[.5,.026,.186],
    [.318,.25,.367],[.5,.25,.367],[.682,.25,.367]
  ]
  function front(x0,x1,y0,y1){
    const w=x1-x0,h=y1-y0
    if(w<.001)return
    const x=(x0+x1)/2
    obstacles.push({center:[x,(y0+y1)/2,.677],half:[w/2,h/2,.016]})
    for(let i=0;i<32;i++){
      const lo=Math.max(y0,i*.0129),hi=Math.min(y1,(i+1)*.0129)
      if(hi>lo)box(x,(hi+lo)/2,.677,w,hi-lo,.014,i%3?wood:0x68422f).rotation.x=.062
    }
  }
  for(const x of bays){
    const left=x===bays[0]?.22:x-.091,right=x===bays[2]?.78:x+.091
    front(left,x-.045,0,.412)
    front(x+.045,right,0,.412)
    let bottom=0
    for(const [bay,lo,hi] of openings)if(x===bay){
      front(x-.045,x+.045,bottom,lo)
      bottom=hi
    }
    front(x-.045,x+.045,bottom,.412)
  }
  // The left gable has one open, smoking sash. All other walls are intact.
  for(const [z0,z1,y0,y1] of [[.316,.359,0,.412],[.449,.684,0,.412],
    [.359,.449,0,.25],[.359,.449,.367,.412]]){
    box(.22,(y0+y1)/2,(z0+z1)/2,.025,y1-y0,z1-z0,wood,true)
  }
  box(.78,.206,.5,.025,.412,.368,wood,true)
  box(.5,.206,.322,.56,.412,.022,wood,true)
  box(.5,.204,.5,.56,.026,.326,0x231613,true)
  box(.5,.408,.5,.56,.024,.326,0x211c1a,true)
  box(.5,.203,.494,.52,.396,.018,0x211915)
  for(const x of [.22,.78]){
    for(const z of [.32,.68])box(x,.208,z,.019,.416,.019,ivory)
    for(let i=0;i<15;i++)box(x,.415+i*.009,.5,.014,.009,.392-i*.026,wood)
    for(const s of [-1,1])box(x,.482,.5+s*.108,.028,.016,.278,ivory).rotation.x=s*.61
    for(let i=0;i<7;i++)box(x-.012,.439+i*.007,.5,.01,.005,.067,0x282222)
  }
  function frame(x,y,z,side,open,door=false){
    function part(a,b,c,w,h,d,color){
      if(side)box(x-c,y+b,z+a,d,h,w,color)
      else box(x+a,y+b,z+c,w,h,d,color)
    }
    const half=door?.08:.059
    if(!open)part(0,0,.002,.091,2*half,.01,0x09131b)
    for(const s of [-1,1]){
      part(s*.049,0,.008,.01,2*half+.017,.019,ivory)
      part(0,s*half,.009,.108,.008,.022,ivory)
    }
    if(!door){
      part(0,0,.012,.005,2*half,.009,0x302118)
      part(0,.01,.013,.094,.005,.01,0x302118)
      part(0,-half-.006,.014,.116,.008,.031,ivory)
    }
  }
  for(const x of bays){
    frame(x,.106,.687,false,x!==.682,x===.5)
    frame(x,.308,.687,false,true)
  }
  for(const z of [.404,.59])for(const y of [.106,.308])frame(.204,y,z,true,y>.2&&z===.404)
  box(.5,.014,.774,.464,.028,.209,wood)
  // Jets terminate just inside the facade. The pressure projection and the
  // roof voxels turn the horizontal momentum around the two overhangs.
  for(const [x,lo,hi] of openings){
    sources.push({center:[x,lo+.46*(hi-lo),lo>.2?.648:.64],half:[.044,.4*(hi-lo),.044],
      power:lo>.2?1:x===.5?.96:.77,jet:[(.5-x)*.88,lo>.2?.72:1]})
  }
  sources.push({center:[.253,.307,.404],half:[.042,.05,.04],power:.047,smoke:.93,jet:[-.88,0]})
  for(const s of [-1,1]){
    const roof=box(.5,.476,.5+s*.114,.66,.022,.286,0x29272b)
    roof.rotation.x=s*.61
    obstacles.push(roof)
    box(.5,.396,.5+s*.229,.679,.02,.019,ivory)
    box(.5+s*.202,.108,.83,.016,.216,.016,ivory)
    box(.5+s*.202,.051,.83,.027,.063,.027,wood)
    box(.5+s*.202,.184,.83,.03,.021,.03,ivory)
    box(.5+s*.145,.085,.83,.116,.007,.012,ivory)
    for(let i=0;i<7;i++)box(.5+s*(.095+i*.016),.056,.83,.005,.055,.005,ivory)
    for(let j=0;j<13;j++){
      box(.5,.564-j*.0129,.5+s*(.01+j*.0184),.668,.008,.028,0x382e30).rotation.x=s*.61
      for(let k=0;k<16;k++){
        const tone=randDust(j*16+k)>.54?0x372e30:0x30292b
        box(.187+.04*k+.015*(j%2),.569-j*.0129,.5+s*(.01+j*.0184),.039,.005,.024,tone).rotation.x=s*.61
      }
    }
  }
  const awning=box(.5,.21,.771,.479,.017,.202,wood)
  awning.rotation.x=.12
  obstacles.push(awning)
  box(.5,.198,.867,.483,.015,.016,ivory)
  box(.5,.01,.897,.162,.02,.052,wood)
  box(.339,.544,.444,.06,.153,.056,0x613326)
  box(.339,.619,.444,.071,.016,.068,0x402e27)
}

// A folded blade with a raised midrib and asymmetric tip.
function blade(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0,-.35,.4,-.14,-.27,.75,-.09,.06,1.15,.06,.29,.69,-.1,.38,.31,-.14,0,.52,.06
  ],3))
  g.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6])
  g.computeVertexNormals()
  return g
}

// Build a small branching spray once and instance it at different scales.
// Its projected silhouette comes from the leaves even at grazing angles.
function spray(){
  const vertices=[],faces=[]
  for(let i=0;i<32;i++){
    const angle=i*2.39996,radius=Math.sqrt((i+.5)/32)
    const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius
    const y=.42-.93*radius*radius+.67*randDust(i+93)
    const a=angle+randDust(i+17)*2.1
    const dx=Math.cos(a)*.32,dz=Math.sin(a)*.32
    const rise=.51*randDust(i+41)-.19
    const j=vertices.length/3
    vertices.push(x-dx,y-rise,z-dz,x+dz*.73,y+.17,z-dx*.73,
      x+dx,y+rise,z+dz,x-dz*.73,y-.13,z+dx*.73)
    faces.push(j,j+1,j+2,j,j+2,j+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

export function grove({scene,mesh,rand}){
  const count=52
  const foliage=new T.InstancedMesh(spray(),new T.MeshStandardMaterial({roughness:1,side:T.DoubleSide,shadowSide:T.FrontSide}),count*124)
  const o=new T.Object3D(),color=new T.Color()
  for(let i=0;i<count;i++){
    const x=rand()*7-3,z=-rand()*2.2-.15,h=.17+rand()**1.6*.81
    mesh(new T.CylinderGeometry(.003,h*.021,h,7),0x241d1c,x,h*.5,z)
    for(let k=0;k<4;k++){
      const dx=rand()-.5,dz=rand()-.5
      const limb=mesh(new T.CylinderGeometry(.001,.007,h*.51,6),0x27201f,x+h*dx*.24,h*.63,z+h*dz*.24)
      limb.rotation.set(dz,0,-dx)
      for(let j=0;j<31;j++){
        const d=rand()*.21*h,a=rand()*6.28
        const r=h*(.035+.068*rand())
        o.position.set(x+h*.5*dx+Math.cos(a)*d,h*(.72+.36*rand())-d*.43,z+h*.5*dz+Math.sin(a)*d)
        o.rotation.set(rand(),rand(),rand())
        o.scale.set(r,r*.85,r*1.1)
        o.updateMatrix()
        const index=i*124+k*31+j
        foliage.setMatrixAt(index,o.matrix)
        foliage.setColorAt(index,color.setHSL(.19+.1*rand(),.22,.012+.036*rand()))
      }
    }
  }
  foliage.userData.distant=true
  scene.add(foliage)
  const brush=new T.InstancedMesh(foliage.geometry,foliage.material,1300)
  for(let j=0;j<brush.count;j++){
    const x=rand()*8-3.5,h=.023+rand()**2*.082
    o.position.set(x,h*.32,-.23-1.6*rand())
    o.scale.set(h*1.45,h*.91,h)
    o.rotation.set(rand(),rand(),rand())
    o.updateMatrix()
    brush.setMatrixAt(j,o.matrix)
    brush.setColorAt(j,color.setHSL(.16+.16*rand(),.32,.014+.03*rand()))
  }
  brush.userData.distant=true
  scene.add(brush)
}

export function oak({scene,mesh,rand}){
  const trunk=new T.Group()
  trunk.position.set(.5,0,.5)
  scene.add(trunk)
  // Irregular flutes run along each bough. Build the bark as one mesh.
  const xyz=[],rgb=[],indices=[]
  function limb(a,b,r,s){
    const axis=b.clone().sub(a).normalize()
    const u=new T.Vector3(0,0,1).cross(axis).normalize()
    const v=axis.clone().cross(u)
    const n=r>.012?24:7,start=xyz.length/3
    for(let j=0;j<=4;j++)for(let i=0;i<n;i++){
      const angle=i*2*Math.PI/n,t=j/4,f=randDust(i+start)
      const radius=(r+(s-r)*t)*(.87+.25*f+.08*Math.sin(i+j))
      const q=a.clone().lerp(b,t).addScaledVector(axis,(t-.5)*r*.58)
      q.addScaledVector(u,radius*Math.cos(angle)).addScaledVector(v,radius*Math.sin(angle))
      xyz.push(q.x,q.y,q.z)
      const c=.021+.046*f
      rgb.push(c,c*.54,c*.34)
      if(j){
        const x=start+j*n+i,y=start+j*n+(i+1)%n
        indices.push(x-n,y-n,x,x,y-n,y)
      }
    }
  }
  const leaves=new T.InstancedMesh(blade(),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.92}),9072)
  scene.add(leaves)
  const sites=[{position:[.014,.061,.031],radius:.056,temperature:2},{position:[.018,.151,.02],threshold:.47,radius:.046},{position:[.049,.239,.032],threshold:.32,radius:.046},
    {position:[.12,.29,.019],threshold:.23,radius:.044},{position:[.19,.35,.01],threshold:.18,radius:.043}]
  const origins=[],dummy=new T.Object3D(),color=new T.Color()
  const base=new T.Vector3(0,0,0),fork=new T.Vector3(.012,.18,0)
  const bend=new T.Vector3(-.011,.092,.008)
  limb(base,bend,.039,.025)
  limb(bend,fork,.026,.021)
  const spine=[fork,new T.Vector3(-.019,.257,.012),new T.Vector3(.006,.345,-.019),new T.Vector3(.018,.406,0)]
  for(let i=0;i<3;i++)limb(spine[i],spine[i+1],.022-.005*i,.017-.005*i)
  for(let k=0;k<7;k++){
    const a=k*2.4
    limb(new T.Vector3(.078*Math.sin(a),.002,.073*Math.cos(a)),new T.Vector3(0,.071,0),.005,.023)
  }
  for(let i=0;i<14;i++){
    const a=i*2.4,r=.235-.012*i
    const elbow=new T.Vector3(r*.41*Math.cos(a),.235+.013*i,r*.37*Math.sin(a))
    const root=spine[Math.floor(i/5)].clone().lerp(spine[Math.floor(i/5)+1],i%5*.18)
    const knee=root.clone().lerp(elbow,.48)
    knee.z+=.021*Math.sin(a*4)
    knee.y+=.012
    limb(root,knee,.014,.011)
    limb(knee,elbow,.011,.008)
    for(let j=0;j<3;j++){
      const b=a+(j-1)*.39
      const tip=new T.Vector3(r*.76*Math.cos(b),elbow.y+.062+rand()*.054,r*.79*Math.sin(b))
      limb(elbow,tip,.008,.004)
      for(let k=0;k<3;k++){
        const c=b+.63*(k-1)
        const end=tip.clone().add(new T.Vector3(.068*Math.cos(c),.012+.069*rand(),.068*Math.sin(c)))
        limb(tip,end,.004,.001)
        sites.push({position:end.toArray(),radius:.039+.014*rand(),threshold:1.06+rand(),temperature:0,fuel:16})
        for(let twig=0;twig<3;twig++){
          const bud=end.clone().add(new T.Vector3((rand()-.5)*.084,rand()*.047,(rand()-.5)*.079))
          limb(end,bud,.0016,.00045)
          for(let l=0;l<24;l++){
            const pos=bud.clone().lerp(end,rand()*.8).add(trunk.position)
            pos.x+=(rand()-.5)*.084
            pos.y+=(rand()-.5)*.068
            pos.z+=(rand()-.5)*.085
            origins.push({pos,site:sites.length-1,phase:rand()*6.28,size:.009+rand()*.016,drop:rand()*56+1})
          }
        }
      }
    }
  }
  const bark=new T.BufferGeometry()
  bark.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  bark.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  bark.setIndex(indices)
  bark.computeVertexNormals()
  trunk.add(new T.Mesh(bark,new T.MeshStandardMaterial({vertexColors:true,roughness:1})))
  const spread=createIgnition(trunk,sites,{reach:.15})
  function animate(t){
    for(let i=0;i<origins.length;i++){
      const {pos,site,phase,size,drop}=origins[i]
      const point=spread.points[site],age=point.initialFuel-point.fuel
      const fall=Math.max(0,age-drop),char=Math.min(1,age*.48)
      dummy.position.copy(pos)
      dummy.position.x+=fall*.029+.086*Math.min(fall,1)*Math.sin(phase+fall*4)
      dummy.position.y=Math.max(.006,pos.y+(.22+.19*Math.sin(phase))*fall-.29*fall*fall)
      dummy.position.z+=.02*Math.min(1,fall)*Math.cos(phase+fall*6)
      dummy.rotation.set(phase+fall*4,phase*7+Math.sin(phase+t*2)*.13,phase*13+fall*3)
      dummy.scale.setScalar(size*(1-.49*char)*Math.max(.0001,1-.75*Math.min(1,fall*4)-Math.max(0,fall-1.25)))
      dummy.updateMatrix()
      leaves.setMatrixAt(i,dummy.matrix)
      leaves.setColorAt(i,color.setHSL(.22-.16*char,.44,(.05+.021*Math.sin(phase))*(1-.93*char)))
    }
    leaves.instanceMatrix.needsUpdate=true
    leaves.instanceColor.needsUpdate=true
  }
  animate(0)
  return {spread,animate}
}

// Collapse static planks, rails, glazing frames and trim into colour batches
// after mesh obstacle voxelization. Keep luminous panes and the road separate.
export function batchTrim(scene,ground){
  const boxes=[]
  scene.updateMatrixWorld()
  scene.traverse(o=>{
    if(o!==ground&&o.geometry?.type==='BoxGeometry'&&
       o.material.emissive.getHex()===0)boxes.push(o)
  })
  const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.78}),boxes.length)
  const size=new T.Vector3(),matrix=new T.Matrix4()
  boxes.forEach((o,i)=>{
    const {width,height,depth}=o.geometry.parameters
    batch.setMatrixAt(i,matrix.copy(o.matrixWorld).scale(size.set(width,height,depth)))
    batch.setColorAt(i,o.material.color)
    o.removeFromParent()
    o.geometry.dispose()
    o.material.dispose()
  })
  scene.add(batch)
}
