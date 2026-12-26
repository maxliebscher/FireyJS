import { WebGLRenderTarget, HalfFloatType, LinearFilter, DataTexture, Mesh, PlaneGeometry, OrthographicCamera, ShaderMaterial, GLSL3, Vector3, PointLight } from 'three'

import { voxelize } from './voxelize.js'

// Grid edge, Jacobi iterations, view samples.
export const fluidLevels = { low:[24,6,48], medium:[40,10,80], high:[64,16,128] }
export const dt = 1/30

const vertexShader = 'void main(){gl_Position=vec4(position.xy,0.,1.);}'
export function pass(uniforms,fragmentShader){
  const mesh=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
    uniforms,vertexShader,fragmentShader,glslVersion:GLSL3,depthWrite:false,depthTest:false
  }))
  mesh.frustumCulled=false
  const camera=new OrthographicCamera()
  return {
    draw(r,target){r.setRenderTarget(target);r.render(mesh,camera)},
    dispose(){mesh.material.dispose();mesh.geometry.dispose()}
  }
}

export function atlas(n){
  return `
  const float N=${n}., W=${Math.ceil(Math.sqrt(n))}.;
  const vec3 X=vec3(1,0,0),Y=X.zxy,Z=X.yzx;
  vec2 uv(vec3 p){
    return (p.xy+.5+N*vec2(mod(p.z,W),floor(p.z/W)))/(N*W);
  }
  vec4 field(sampler2D t,vec3 p){
    p=clamp(p,0.,N-1.);
    vec3 a=vec3(p.xy,floor(p.z));
    return mix(texture(t,uv(a)),texture(t,uv(min(a+Z,vec3(N-1.)))),fract(p.z));
  }`
}

const common=`
uniform sampler2D speed,gas,source,aux,pressure;
uniform float time,seed;
uniform vec3 wind;
layout(location=0) out highp vec4 result;
vec4 at(sampler2D t,vec3 p){return texture(t,uv(clamp(p,0.,N-1.)));}
bool solid(vec3 p){return at(source,p).a>.5;}
vec3 v(vec3 p){return at(speed,p).xyz;}
float mag(vec3 p){return length(at(aux,p).xyz);}
float pr(vec3 p,vec3 d){return at(pressure,solid(p+d)?p:p+d).x;}
vec3 cell(){
  vec2 q=floor(gl_FragCoord.xy);
  return vec3(mod(q,N),dot(floor(q/N),vec2(1,W)));
}
`
const differences=`
  vec3 p=cell();
  vec3 a=v(p+X)-v(p-X), b=v(p+Y)-v(p-Y), c=v(p+Z)-v(p-Z);
  result=.5*vec4(b.z-c.y,c.x-a.z,a.y-b.x,a.x+b.y+c.z);
`
const transport=`
layout(location=1) out highp vec4 nextGas;
void main(){
  vec3 p=cell();
  vec4 s=at(source,p);
  result=nextGas=vec4(0);
  if(s.a>.5||p.z>=N)return;
  vec3 q=p-v(p);
  if(solid(floor((p+q)*.5+.5))||solid(floor(q+.5)))q=p;
  vec3 u=field(speed,q).xyz;
  vec3 g=field(gas,q).xyz;
  vec3 grad=vec3(mag(p+X)-mag(p-X),mag(p+Y)-mag(p-Y),mag(p+Z)-mag(p-Z));
  u+=.42*cross(grad/(length(grad)+.0001),at(aux,p).xyz);
  float phase=dot(p,vec3(1.71,.97,2.39))+seed;
  float feed=s.r*(.75+.25*sin(phase+time*11.)+.18*sin(time*6.+p.x*.5));
  g.y=min(1.,g.y+.35*feed);
  float burn=min(g.y,.045*smoothstep(.15,.55,g.x+feed));
  g.y-=burn;
  g.x=min(1.25,max(0.,g.x*.928-.008)+burn*1.35+.32*feed+.05*s.g);
  g.z=min(1.,g.z*.991+burn*1.1+.15*s.g);
  u+=N*(vec3(.003*feed*sin(phase+time*9.),.005*g.x,.003*feed*cos(phase-time*7.)+.009*s.g)+wind/900.);
  u*=.945;
  result=vec4(u*min(1.,1.8/(length(u)+.001)),0);
  nextGas=vec4(g,1.);
}`
const jacobi=`
  vec3 p=cell();
  result=vec4(solid(p)?0.:(pr(p,X)+pr(p,-X)+pr(p,Y)+pr(p,-Y)+pr(p,Z)+pr(p,-Z)-at(aux,p).w)/6.);
`
const project=`
  vec3 p=cell();
  vec3 u=v(p)-.5*vec3(pr(p,X)-pr(p,-X),pr(p,Y)-pr(p,-Y),pr(p,Z)-pr(p,-Z));
  if(solid(p+sign(u.x)*X))u.x=0.;
  if(solid(p+sign(u.y)*Y))u.y=0.;
  if(solid(p+sign(u.z)*Z))u.z=0.;
  result=vec4(solid(p)?vec3(0):clamp(u,-1.8,1.8),0);
`

export function createFluidFire(renderer,{quality='low',seed=1,wind=new Vector3(),sources=[],obstacles=[],spread,origin=new Vector3(),edge=1}={}){
  if(!renderer.isWebGLRenderer||!renderer.extensions.has('EXT_color_buffer_float'))throw Error('Fluid fire requires WebGL 2 and floating point targets')
  if(!Object.hasOwn(fluidLevels,quality)||!(edge>0))throw RangeError('Invalid fluid domain')
  const [n,iterations,samples]=fluidLevels[quality]
  const cols=Math.ceil(Math.sqrt(n)), size=n*cols
  const data=new Uint8Array(size*size*4)
  const source=new DataTexture(data,size,size)
  function stamp({center:[x,y,z],half,radius,power=1,smoke=0},block){
    const a=half?.[0]??radius,b=half?.[1]??radius,c=half?.[2]??radius
    for(let k=Math.max(0,Math.floor((z-c)*n));k<Math.min(n,(z+c)*n);k++)
    for(let j=Math.max(0,Math.floor((y-b)*n));j<Math.min(n,(y+b)*n);j++)
    for(let i=Math.max(0,Math.floor((x-a)*n));i<Math.min(n,(x+a)*n);i++){
      const d=Math.hypot(((i+.5)/n-x)/a,((j+.5)/n-y)/b,((k+.5)/n-z)/c)
      if(!half&&d>1)continue
      if(block&&half&&(Math.abs((i+.5)/n-x)>a||Math.abs((j+.5)/n-y)>b||Math.abs((k+.5)/n-z)>c))continue
      const t=4*(i+k%cols*n+size*(j+Math.floor(k/cols)*n))
      if(block)data[t+3]=255
      else{
        data[t]=Math.max(data[t],255*Math.min(1,power*(half?1:1-d*d)))
        data[t+1]=Math.max(data[t+1],255*Math.min(1,smoke))
      }
    }
  }
  function mark(i,j,k){data[4*(i+k%cols*n+size*(j+Math.floor(k/cols)*n))+3]=255}
  for(const s of obstacles){
    if(s.isMesh)voxelize(s,origin,edge,n,mark)
    else stamp(s,true)
  }
  for(const s of sources)stamp(s,false)
  // Accumulate the two harmonics of the shader feed once per source edit.
  // This drives the light without a synchronous GPU read.
  let mass=0,sinA=0,cosA=0,sinB=0,cosB=0
  function weigh(){
    mass=sinA=cosA=sinB=cosB=0
    for(let i=0;i<data.length;i+=4){
      const w=data[i]
      if(!w||data[i+3])continue
      const x=i/4%size,y=Math.floor(i/4/size)
      const z=Math.floor(x/n)+Math.floor(y/n)*cols
      const a=x%n*1.71+y%n*.97+z*2.39+seed,b=x%n*.5
      mass+=w
      sinA+=w*Math.sin(a)
      cosA+=w*Math.cos(a)
      sinB+=w*Math.sin(b)
      cosB+=w*Math.cos(b)
    }
  }
  weigh()
  const base=spread?data.slice():null
  source.needsUpdate=true
  function target(count=1){
    return new WebGLRenderTarget(size,size,{count,type:HalfFloatType,depthBuffer:false,minFilter:LinearFilter,magFilter:LinearFilter})
  }
  const banks=[target(2),target(2)],velocity=target(),aux=target(),press=[target(),target()]
  const targets=[...banks,velocity,aux,...press]
  const uniforms={speed:{value:velocity.texture},gas:{value:null},source:{value:source},aux:{value:aux.texture},
    pressure:{value:null},time:{value:0},seed:{value:seed},wind:{value:wind}}
  const shader=atlas(n)+common
  const make=body=>pass(uniforms,shader+'void main(){'+body+'}')
  const diff=make(differences),move=pass(uniforms,shader+transport),solve=make(jacobi),correct=make(project)
  let frame=0,elapsed=0,disposed=false
  const light=new PointLight(0xff852e,0)
  const zero=new Float32Array(4)
  function reset(){
    if(disposed)throw Error('Disposed fluid fire')
    const prev=renderer.getRenderTarget()
    const gl=renderer.getContext()
    for(const t of targets){
      renderer.setRenderTarget(t)
      for(let i=0;i<t.textures.length;i++)gl.clearBufferfv(gl.COLOR,i,zero)
    }
    renderer.setRenderTarget(prev)
    frame=elapsed=light.intensity=0
    spread?.reset()
  }
  reset()
  function step(){
    if(spread){
      data.set(base)
      spread.step(dt)
      for(let i=0;i<spread.points.length;i++)if(spread.points[i].power)stamp(spread.points[i],false)
      weigh()
      source.needsUpdate=true
    }
    uniforms.time.value=frame*dt
    uniforms.speed.value=velocity.texture
    uniforms.gas.value=banks[frame&1].textures[1]
    diff.draw(renderer,aux)
    const next=banks[++frame&1]
    move.draw(renderer,next)
    uniforms.speed.value=next.texture
    diff.draw(renderer,aux)
    for(let i=0;i<iterations;i++){
      uniforms.pressure.value=press[i&1].texture
      solve.draw(renderer,press[1-(i&1)])
    }
    uniforms.pressure.value=press[0].texture
    correct.draw(renderer,velocity)
    const t=uniforms.time.value
    const sum=.75*mass+.25*(sinA*Math.cos(11*t)+cosA*Math.sin(11*t))
      +.18*(sinB*Math.cos(6*t)+cosB*Math.sin(6*t))
    light.intensity+=.19*(4*edge*edge*Math.sqrt(sum/(255*n*n*n))-light.intensity)
  }
  function update(seconds){
    if(disposed||!Number.isFinite(seconds)||seconds<0)throw Error('Invalid fluid update')
    const prev=renderer.getRenderTarget()
    elapsed+=seconds
    try{while(frame<Math.floor(elapsed/dt+1e-8))step()}finally{renderer.setRenderTarget(prev)}
  }
  return {n,size,samples,light,update,reset,
    get texture(){return banks[frame&1].textures[1]},
    seek(t){if(t<elapsed)reset();update(t-elapsed)},
    dispose(){
      if(disposed)return
      disposed=true
      for(const t of targets)t.dispose()
      for(const p of [diff,move,solve,correct])p.dispose()
      source.dispose()
      light.removeFromParent()
    }
  }
}
