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
  const trees=Array.from({length:112},(_,i)=>{
    const x=i<9?((i%2?1:-1)*(2.6+rand()*3)):rand()*36-18
    const z=i<9?-.3-rand()*4:-4-rand()*18
    return {x,z,h:3+rand()*6,r:.07+rand()*.16,bare:.16+rand()*.34,phase:rand()*TAU}
  })
  const trunks=kit.instances(object,new CylinderGeometry(.19,1,1,9),kit.surface(0x655143,.94,0,{map:bark,bumpMap:bark,bumpScale:.014}),trees.length,(o,i,c)=>{
    const {x,z,h,r}=trees[i]
    o.position.set(x,h*.49,z)
    o.scale.set(r,h,r)
    c.multiplyScalar(.45+rand()*.55)
  })
  trunks.castShadow=trunks.receiveShadow=true
  const leaves=kit.surface(0x607855,.92,0,{map:bough(kit),alphaTest:.28,side:DoubleSide,alphaToCoverage:true})
  const axis=new Vector3(1,0,0),twist=new Quaternion(),dir=new Vector3()
  kit.instances(object,new PlaneGeometry(),leaves,trees.length*74,(o,i,c)=>{
    const {x,z,h,bare,phase}=trees[Math.floor(i/74)]
    const t=(i%74+rand())/74,a=phase+i*2.4+rand()*.73
    const length=h*(.027+.209*(1-t)**.82)*(.73+.38*rand())
    dir.set(Math.cos(a),.52*t-.38+rand()*.29,Math.sin(a)).normalize()
    o.position.set(x,h*(bare+t*(1-bare)),z).addScaledVector(dir,length*.49)
    o.quaternion.setFromUnitVectors(axis,dir).multiply(twist.setFromAxisAngle(axis,rand()*TAU))
    o.scale.set(length,length*.88,1)
    c.multiplyScalar(.34+.68*rand())
  })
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
      o.position.set(x,.04*r,k?z:Math.min(-1.7-r,z))
      o.rotation.set(.37*rand(),TAU*rand(),.28*rand())
      o.scale.set(r,(.35+rand()*.39)*r,r*(.58+.49*rand()))
      c.multiplyScalar(.38+.7*rand())
    })
    stones.castShadow=stones.receiveShadow=true
  }
  return kit
}
