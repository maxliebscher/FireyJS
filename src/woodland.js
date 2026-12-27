import {
  CylinderGeometry, DoubleSide, IcosahedronGeometry, PlaneGeometry, Quaternion, Vector3
} from 'three'
import { workshop, pixels } from './workshop.js'
import { periodic, random, TAU } from './math.js'

// Paint an entire bough, including the thin negative spaces between
// needles. Rasterise directly into the alpha map so no DOM is required.
function bough(kit){
  const n=512,data=new Uint8Array(n*n*4),rand=random(kit.seed+57)
  function line(x,y,u,v,r,g){
    const steps=Math.ceil(Math.hypot(u-x,v-y))
    for(let i=0;i<=steps;i++){
      const t=i/steps,a=Math.round(x+(u-x)*t),b=Math.round(y+(v-y)*t)
      const w=Math.round(r*(1-.82*t))
      for(let j=b-w;j<=b+w;j++)for(let k=a-w;k<=a+w;k++){
        if(j<0||j>=n||k<0||k>=n)continue
        const l=(j*n+k)*4
        data[l]=g*.67;data[l+1]=g;data[l+2]=g*.69;data[l+3]=255
      }
    }
  }
  function twig(x,y,length,angle,depth){
    const u=x+length*Math.cos(angle),v=y+length*Math.sin(angle)
    line(x,y,u,v,[1,2,5][depth],depth?49:105)
    const count=depth===2?31:depth?13:26
    for(let i=0;i<count;i++){
      const t=.07+.93*(i+rand())/count,s=i%2?1:-1
      const a=angle+s*(.37+.91*rand())
      const l=depth?length*(.23+.32*rand())*(1-.83*t):4+11*rand()
      const px=x+(u-x)*t,py=y+(v-y)*t
      if(depth)twig(px,py,l,a,depth-1)
      else line(px,py,px+l*Math.cos(a),py+l*Math.sin(a),.84,93+rand()*138)
    }
  }
  twig(0,272,493,-.07,2)
  return kit.map(data,n,n,true)
}

export function woodland(seed=427){
  const kit=workshop(seed),{object,rand}=kit,noise=periodic(64,seed)
  const bark=kit.map(pixels(128,(u,v,c)=>{
    const a=60+148*noise(u*64,v*6)+47*rand()
    c[0]=a;c[1]=a*.81;c[2]=a*.58
  }),128,128)
  const contacts=[]
  const trees=Array.from({length:112},(_,i)=>{
    const x=i<9?((i%2?1:-1)*(2.6+rand()*3)):rand()*36-18
    const z=i<9?-(x<0?2.45:.65)-rand()*3.4:-4-rand()*18
    return {x,z,h:(3+rand()*6)*(Math.abs(x-.21*z)<3.3&&z<-4?.48:1),r:.059+rand()*.132,bare:.16+rand()*.34,phase:rand()*TAU}
  })
  const boles=new CylinderGeometry(.024,1,1,10,5)
  const p=boles.attributes.position
  for(let i=0;i<p.count;i++){
    const y=p.getY(i)+.5
    const a=1+(y<.01?.84:.19)*noise(p.getX(i)*8+y,p.getZ(i)*9)
    p.setXYZ(i,p.getX(i)*a+y*y*.36,y-.5,p.getZ(i)*a)
  }
  boles.computeVertexNormals()
  const trunks=kit.instances(object,boles,kit.surface(0x796f63,.94,0,{map:bark,bumpMap:bark,bumpScale:.014}),trees.length,(o,i,c)=>{
    const {x,z,h,r}=trees[i]
    o.position.set(x,h*.49,z)
    o.scale.set(r,h,r)
    contacts.push({x,z,r:r*1.52})
    c.multiplyScalar(.45+rand()*.55)
  })
  trunks.castShadow=trunks.receiveShadow=true
  kit.instances(object,new CylinderGeometry(.004,.023,1,5),trunks.material,trees.length*12,(o,i)=>{
    const {x,z,h,r}=trees[Math.floor(i/12)],a=rand()*TAU
    const l=.085+rand()*.36
    o.rotation.set(0,a,1.3+rand()*.68,'YXZ')
    o.scale.y=l
    o.position.set(x-(l*.39+r*.36)*Math.cos(a),h*(.12+.47*rand()),z+(l*.39+r*.36)*Math.sin(a))
  })
  // Short upright sprays cover the terminal leader above the whorls.
  const leaves=kit.surface(0x607855,.92,0,{map:bough(kit),alphaTest:.28,side:DoubleSide,alphaToCoverage:true})
  const axis=new Vector3(1,0,0),twist=new Quaternion(),dir=new Vector3()
  // Fold the nearest cards about their central branch. End-on views
  // then show the hanging tips instead of a line through the crown.
  const spray=new PlaneGeometry(1,1,2,2),points=spray.attributes.position
  for(let i=0;i<points.count;i++){
    const u=points.getX(i)+.5
    points.setZ(i,.17*Math.abs(points.getY(i))-.092*Math.sin(Math.PI*u))
  }
  spray.computeVertexNormals()
  function place(o,i,c){
    const {x,z,h,bare,phase,r}=trees[Math.floor(i/74)]
    const t=(i%74+rand())/74,a=phase+i*2.4+rand()*.73
    const length=h*(.041+.227*(1-t)**.82)*(.73+.38*rand())
    dir.set(Math.cos(a),.52*t-.38+rand()*.29+Math.max(0,t-.86)*6,Math.sin(a)).normalize()
    o.position.set(x+.36*r*(bare+t*(1-bare))**2,h*(bare+t*(1-bare)),z).addScaledVector(dir,length*.49)
    o.quaternion.setFromUnitVectors(axis,dir).multiply(twist.setFromAxisAngle(axis,rand()*TAU))
    o.scale.set(length,length*.77,1)
    c.multiplyScalar(.34+.68*rand())
  }
  const near=9*74
  kit.instances(object,spray,leaves,near,place)
  kit.instances(object,new PlaneGeometry(),leaves,trees.length*74-near,(o,i,c)=>place(o,i+near,c))
  const granite=kit.map(pixels(128,(u,v,c)=>{
    const a=51+93*noise(u*8,v*8)+57*noise(u*32,v*32)+54*rand()
    c[0]=a;c[1]=a*.98;c[2]=a*.97
  }),128,128)
  const stone=kit.surface(0x746957,.84,0,{map:granite,bumpMap:granite,bumpScale:.009})
  for(let k=0;k<3;k++){
    const g=new IcosahedronGeometry(1,k===0?2:1),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const r=.83+.32*noise(1.7*x+z+9*k,1.3*y+z)
      p.setXYZ(i,x*r,Math.min(.78+.14*x,y)*r,z*r)
      g.attributes.normal.setXYZ(i,x,y,z)
    }
    const stones=kit.instances(object,g,stone,k?98:47,(o,i,c)=>{
      const x=rand()*16-8,z=rand()*9-7
      const r=k?.03+rand()*.123:.18+rand()*.44
      const lane=Math.abs(x-.42*Math.sin(z*1.7))
      const outside=k&&lane>.84&&Math.abs(z)>.52
      o.position.set(x,.015*r,outside?z:Math.min(-1.7-r,z))
      contacts.push({x,z:o.position.z,r})
      o.rotation.set(.37*rand(),TAU*rand(),.28*rand())
      o.scale.set(r,(.35+rand()*.39)*r,r*(.58+.49*rand()))
      c.multiplyScalar(.38+.7*rand())
    })
    stones.castShadow=k===0
    stones.receiveShadow=true
  }
  litter(kit,contacts)
  understory(kit,contacts)
  return kit
}

function litter(kit,contacts){
  const {object,rand}=kit
  const dirt=periodic(128,kit.seed+47)
  // Two worn ruts bend together through the break in the trees.
  const floor=kit.map(pixels(1536,(u,v,c)=>{
    const x=(u-.5)*18,z=(.5-v)*18
    const grain=dirt(11*x,11*z),clump=dirt(x*1.8,z*1.8)
    const lane=Math.abs(x-.42*Math.sin(z*1.7)+grain*.077)
    const track=Math.exp(-90*(lane-.64)**2)
    const rut=Math.exp(-370*(lane-.64)**2)
    const a=29+51*grain+82*clump+66*rand()+track*101-rut*88
    c[0]=a;c[1]=a*(.79+.1*clump);c[2]=a*(.53+.18*grain)
  }),1536,1536)
  const {data,width}=floor.image
  for(let i=0;i<60000;i++){
    const x=rand()*width,y=rand()*width,a=rand()*TAU
    const l=2+rand()*10,tint=.48+rand()*.82
    for(let j=0;j<l;j++){
      const index=4*(Math.floor(x+j*Math.cos(a))+width*Math.floor(y+j*Math.sin(a)))
      data[index]*=tint
      data[index+1]*=tint*.87
      data[index+2]*=tint*.72
    }
  }
  // Bake contact into the soil. Only the larger shapes need six
  // shadow views from the fire, even at grazing camera angles.
  for(const {x,z,r} of contacts){
    const size=r*width/18,u=width*(.5+x/18),v=width*(.5-z/18)
    const span=Math.ceil(size*2)
    for(let i=-span;i<=span;i++)for(let j=-span;j<=span;j++){
      const a=Math.round(u+i),b=Math.round(v+j)
      if(a<0||b<0||a>=width||b>=width)continue
      const k=4*(b*width+a),occlusion=1-.92*Math.exp(-(i*i+j*j)/(size*size))
      for(let channel=0;channel<3;channel++)data[k+channel]*=occlusion
    }
  }
  const soil=kit.surface(0x594e43,.96,0,{map:floor,bumpMap:floor,bumpScale:.027})
  const ground=kit.mesh(object,new PlaneGeometry(18,18),soil,0,0,0)
  ground.rotation.x=-Math.PI/2
  ground.receiveShadow=true
  const fringe=kit.mesh(object,new PlaneGeometry(80,80),kit.surface(0x312c29),0,-.013,0)
  fringe.rotation.x=-Math.PI/2
  const debris=kit.surface(0x61442d)
  const sticks=kit.instances(object,new CylinderGeometry(.18,.58,1,4,1,true),debris,1300,(o,i,c)=>{
    const x=rand()*11-5.5,z=rand()*8-5.5
    const twig=i<230,w=twig?.005+.007*rand():.005
    const lane=Math.abs(x-.42*Math.sin(z*1.7))
    o.position.set(x,w*.24,z)
    o.rotation.set(Math.PI*.5,rand()*TAU,rand()*.58,'YXZ')
    o.scale.set(w,(twig?.19:.097)*(.28+rand()),w)
    if(Math.abs(lane-.64)<.14||dirt(x,z)<.27)o.scale.multiplyScalar(.23)
    c.multiplyScalar(.15+rand()*.97)
  })
  sticks.receiveShadow=true
  const blade=new PlaneGeometry(1,1,1,2)
  blade.attributes.position.setX(0,-.04).setX(1,.04).setZ(0,-.31).setZ(1,-.31)
  blade.attributes.position.setZ(2,-.028).setZ(3,-.028)
  blade.computeVertexNormals()
  const grass=kit.surface(0x92814d,.95,0,{side:DoubleSide})
  const blades=kit.instances(object,blade,grass,4600,(o,i,c)=>{
    const j=Math.floor(i/20)
    const x=5.8*Math.sin(27.5*j),z=3.1*Math.cos(j*11.517)-1.4
    o.position.set(x+.096*rand(),.029,z+.096*rand())
    o.rotation.set(-.61+rand()*.58,TAU*rand(),.47-rand(),'YXZ')
    o.scale.set(.006+.009*rand(),.079+.14*rand(),.052+.194*rand())
    o.position.y=.43*o.scale.y*Math.cos(o.rotation.x)*Math.cos(o.rotation.z)
    if(Math.abs(x)<.96||Math.abs(z)<.79)o.position.z-=4.6
    c.multiplyScalar(.3+.81*rand())
  })
  blades.receiveShadow=true
}

// Tapered pairs of leaflets share one bent cutout per frond.
function understory(kit,contacts){
  const rand=random(kit.seed+13)
  const map=kit.map(pixels(128,(u,v,c)=>{
    const x=Math.abs(u-.5),f=(v-x*.37)*17
    const lobe=Math.sin(Math.PI*(f-Math.floor(f)))
    const width=.39*Math.sin(Math.PI*(.11+.89*v))*(.84+.16*Math.sin(f*13))
    c[0]=96+rand()*74
    c[1]=136+rand()*98
    c[2]=67+rand()*41
    c[3]=x<.013||v>.12&&x<width*lobe**.63?255:0
  }),128,128,true)
  const leaf=new PlaneGeometry(1,1,1,4),p=leaf.attributes.position
  for(let i=0;i<p.count;i++){
    const t=p.getY(i)+.5
    p.setXYZ(i,p.getX(i),t-.83*t*t,t**1.5)
  }
  leaf.computeVertexNormals()
  const spots=contacts.filter(o=>o.r>.16&&o.z>-8)
  const fern=kit.surface(0x9b8270,.95,0,{map,side:DoubleSide,alphaTest:.39,alphaToCoverage:true})
  const fronds=kit.instances(kit.object,leaf,fern,spots.length*22,(o,i,c)=>{
    const {x,z,r}=spots[Math.floor(i/22)],a=Math.floor(i/11)*2.71
    o.position.set(x+r*Math.cos(a),0,z+r*Math.sin(a))
    o.rotation.set(-rand()*.36,i*2.4,.15-rand()*.3,'YXZ')
    const length=.105+rand()*.29
    o.scale.set(length*.36,length,length)
    c.multiplyScalar(.48+rand()*.67)
  })
  fronds.receiveShadow=true
}
