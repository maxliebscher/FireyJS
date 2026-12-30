import { WebGLRenderTarget, HalfFloatType, RedFormat, RGFormat, LinearFilter, DataTexture, Mesh, PlaneGeometry, OrthographicCamera, ShaderMaterial, GLSL3, Vector3, PointLight } from 'three'

import { voxelize } from './voxelize.js'

// Width/depth, warm pressure iterations, samples per world edge, height, tiles across.
export const fluidLevels = { preview:[24,6,56,36,6], low:[64,8,96,96,8], medium:[96,8,128,160,12], high:[160,10,176,256,16] }
export const dt = 1/30

const vertexShader = 'void main(){gl_Position=vec4(position.xy,0.,1.);}'
export function pass(uniforms,fragmentShader,name){
  const mesh=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
    name:name??"Capture",uniforms,vertexShader,fragmentShader,glslVersion:GLSL3,depthWrite:false,depthTest:false
  }))
  mesh.frustumCulled=false
  const camera=new OrthographicCamera()
  return {
    compile(r,target){
      const prev=r.getRenderTarget()
      try{
        r.setRenderTarget(target)
        return r.compileAsync(mesh,camera)
      }finally{r.setRenderTarget(prev)}
    },
    draw(r,target){r.setRenderTarget(target);r.render(mesh,camera)},
    dispose(){mesh.material.dispose();mesh.geometry.dispose()}
  }
}

export function atlas(n,h=n,cols=Math.ceil(Math.sqrt(n))){
  return `
  const float N=${n}., H=${h}., W=${cols}.;
  const vec3 grid=vec3(N,H,N);
  const vec2 sheet=vec2(N*W,H*${Math.ceil(n/cols)}.);
  const vec3 X=vec3(1,0,0),Y=X.zxy,Z=X.yzx;
  vec2 uv(vec3 p){
    return (p.xy+.5+grid.xy*vec2(mod(p.z,W),floor(p.z/W)))/sheet;
  }
  vec4 field(sampler2D t,vec3 p){
    p=clamp(p,vec3(0),grid-1.);
    vec3 a=vec3(p.xy,floor(p.z));
    return mix(textureLod(t,uv(a),0.),textureLod(t,uv(min(a+Z,grid-1.)),0.),fract(p.z));
  }
  vec3 cell(){
    vec2 q=floor(gl_FragCoord.xy);
    return vec3(mod(q,grid.xy),dot(floor(q/grid.xy),vec2(1,W)));
  }`
}

const common=`
uniform sampler2D speed,gas,source,aux,pressure;
uniform float time,seed,retention;
uniform vec3 pulse;
uniform float ignition;
uniform vec3 wind;
layout(location=0) out highp vec4 result;
vec4 at(sampler2D t,vec3 p){return texelFetch(t,ivec2(uv(clamp(p,vec3(0),grid-1.))*sheet),0);}
bool solid(vec3 p){return at(source,p).a>.5;}
vec3 v(vec3 p){return at(speed,p).xyz;}
float mag(vec3 p){return length(at(aux,p).xyz);}
float pr(vec3 p,vec3 d){return at(pressure,solid(p+d)?p:p+d).x;}

vec3 trace(vec3 p){
  vec3 q=p-v(p);
  // Probe at sub-cell intervals for fast backtraces.
  float steps=ceil(max(max(abs(p.x-q.x),abs(p.y-q.y)),abs(p.z-q.z)));
  for(float i=1.;i<=steps;i+=1.){
    vec3 b=mix(p,q,i/steps);
    if(solid(floor(b+.5)))return p;
  }
  return q;
}
`
const differences=`
  vec3 p=cell();
  vec3 a=v(p+X)-v(p-X), b=v(p+Y)-v(p-Y), c=v(p+Z)-v(p-Z);
  result=.5*vec4(b.z-c.y,c.x-a.z,a.y-b.x,a.x+b.y+c.z);
`
const predict=`
layout(location=1) out highp vec4 donor;
void main(){
  vec3 p=cell(),q=trace(p);
  result=field(speed,q);
  donor=field(gas,q);
  if(solid(p))result=donor=vec4(0);
}`

const transport=`
uniform sampler2D drift,forwardGas,coordA,coordB;
uniform vec2 refresh;
layout(location=2) out highp vec4 mapA;
layout(location=3) out highp vec4 mapB;
layout(location=1) out highp vec4 nextGas;
void main(){
  vec3 p=cell();
  vec4 s=at(source,p);
  result=nextGas=vec4(0);
  mapA=mapB=vec4((p+.5)/N,1.);
  if(s.a>.5||p.z>=N)return;
  vec3 q=trace(p);
  if(refresh.x<.5)mapA=field(coordA,q);
  if(refresh.y<.5)mapB=field(coordB,q);
  vec3 u=at(drift,p).xyz;
  // MacCormack correction. Bound the new scalars by the eight original
  // donor samples so reverse transport cannot ignite a cold neighbourhood.
  vec3 g=at(forwardGas,p).xyz;
  vec3 delta=.5*(at(gas,p).xyz-field(forwardGas,p+v(p)).xyz);
  vec3 b=floor(q);
  vec3 a0=at(gas,b).xyz,a1=at(gas,b+X).xyz,a2=at(gas,b+Y).xyz,a3=at(gas,b+X+Y).xyz;
  vec3 b0=at(gas,b+Z).xyz,b1=at(gas,b+X+Z).xyz,b2=at(gas,b+Y+Z).xyz,b3=at(gas,b+X+Y+Z).xyz;
  vec3 low=min(min(min(a0,a1),min(a2,a3)),min(min(b0,b1),min(b2,b3)));
  vec3 high=max(max(max(a0,a1),max(a2,a3)),max(max(b0,b1),max(b2,b3)));
  g=clamp(g+delta,low,high);
  vec3 grad=vec3(mag(p+X)-mag(p-X),mag(p+Y)-mag(p-Y),mag(p+Z)-mag(p-Z));
  u+=.27*cross(grad/(length(grad)+.0001),at(aux,p).xyz);
  // Correlate source fluctuations over a vent, independent of resolution.
  vec3 local=(p+.5)/N;
  float feed=0.;
  if(s.r+s.g>0.){
    float phase=dot(local,vec3(13.,5.,9.))+seed;
    float wave=pulse.x+.23*sin(phase+time*10.4)+.14*sin(time*6.9+local.x*17.);
    // Neighbouring vents and patches of the same vent catch at different
    // times. Delay both fuel and momentum to avoid a coherent starting jet.
    float lit=1.;
    if(ignition<1.){
      float delay=.36+.19*sin(phase*1.6)+.13*sin(dot(local,vec3(43.,-27.,51.))+seed)
        +.08*cos(dot(local,vec3(-71.,37.,23.)));
      lit=smoothstep(delay-.1,delay+.22,ignition);
      s.g*=lit;
    }
    feed=s.r*lit*max(.025,wave);
    vec3 swirl=vec3(sin(phase+time*8.),0.,cos(phase-time*7.));
    u+=N*max(feed,s.g)*(.004*swirl+vec3(0.,.002*wave,0.));
    // Two signed four-bit horizontal impulses share the spare mask byte.
    float bits=round(s.b*255.);
    vec2 jet=vec2(mod(bits,16.),floor(bits/16.));
    jet=mix(jet,jet-16.,greaterThan(jet,vec2(7.)));
    u.xz+=N*.00165*lit*jet*max(.18,wave);
  }
  g.y=min(1.,g.y+.255*feed);
  float burn=min(g.y,.038*smoothstep(.15,.55,g.x+feed));
  g.y-=burn;
  g.x=min(1.25,max(0.,g.x*retention-.006)+burn*1.39+.32*feed+.05*s.g);
  // Cross-axis shear rolls the first hot front before projection. Cooler
  // pockets between the rising fingers quench as they leave the source.
  if(ignition<1.&&g.x>.015){
    vec3 phase=local.yzx*vec3(39.,53.,47.)+vec3(-9.,6.,-7.)*time+seed;
    float front=(1.-ignition)*smoothstep(.015,.38,g.x);
    u+=N*.006*front*sin(phase+sin(phase.yzx));
    g.x*=1.-.095*front*smoothstep(.15,.55,local.y)*(1.-min(feed,1.));
  }
  // Do not replicate soot into the domain through the floor.
  // Early combustion is lean. Delay soot at emission so the leading
  // vortex stays dilute even after the inlet reaches full output.
  float yieldScale=.024+.976*smoothstep(.57,1.,ignition);
  g.z=min(1.,g.z*.991*smoothstep(-.5,N*.12,p.y)+yieldScale*(burn*.91+.15*s.g));
  float rise=.0038*g.x+.0016*g.z+.002*s.g;
  u+=N*(Y*rise+wind/900.+vec3(pulse.y,0.,pulse.z)/900.);
  u.xz+=clamp(wind.xz*36.,-1.,1.)*N*.0018*g.z*smoothstep(.32,.68,local.y);
  // Entrain air into the rising column. Cool and dilute the outer lobes
  // before the open boundaries, where clamped samples used to accumulate.
  vec2 wall=min(local.xz,1.-local.xz);
  float outflow=1.-smoothstep(0.,.155,min(wall.x,wall.y));
  float cap=smoothstep(.72,1.,local.y*N/H);
  g*=1.-.24*outflow-.19*cap*cap;
  u.xz+=(.5-local.xz)*(.0013*N)*smoothstep(.2,.6,local.y)*min(1.,g.x+g.z);
  u*=.945;
  result=vec4(u*min(1.,.046*N/(length(u)+.001)),0);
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
  result=vec4(solid(p)?vec3(0):clamp(u,-.046*N,.046*N),0);
`

export function createFluidFire(renderer,{quality='low',seed=1,cooling=.049,wind=new Vector3(),gusts=0,ignitionDuration=0,sources=[],obstacles=[],spread,origin=new Vector3(),edge=1}={}){
  if(!renderer.isWebGLRenderer||!renderer.extensions.has('EXT_color_buffer_float'))throw Error('Fluid fire requires WebGL 2 and floating point targets')
  if(!Number.isFinite(ignitionDuration)||ignitionDuration<0)throw RangeError('Invalid ignition duration')
  if(!Number.isFinite(gusts)||gusts<0)throw RangeError('Invalid gust amplitude')
  if(!Object.hasOwn(fluidLevels,quality)||!(edge>0)||!Number.isFinite(cooling)||cooling<0||cooling>1)throw RangeError('Invalid fluid domain')
  const [n,iterations,samples,h,cols]=fluidLevels[quality]
  const size=n*cols, rows=h*n/cols
  const data=new Uint8Array(size*rows*4)
  const source=new DataTexture(data,size,rows)
  // Sum the two feed harmonics as cells change. Growing the ignition
  // front only touches new sites, even on the 6.55 million cell grid.
  let mass=0,sinA=0,cosA=0,sinB=0,cosB=0
  function weigh(w,i,j,k){
    const a=((i+.5)*13+(j+.5)*5+(k+.5)*9)/n+seed,b=(i+.5)*17/n
    mass+=w
    sinA+=w*Math.sin(a)
    cosA+=w*Math.cos(a)
    sinB+=w*Math.sin(b)
    cosB+=w*Math.cos(b)
  }
  function put(i,j,k,d,{half,power=1,smoke=0,jet},block){
    const t=4*(i+k%cols*n+size*(j+Math.floor(k/cols)*h))
    if(block)data[t+3]=255
    else{
      const before=data[t]
      data[t]=Math.max(before,255*Math.min(1,power*(half?1:1-d*d)))
      if(!data[t+3]&&data[t]!==before)weigh(data[t]-before,i,j,k)
      data[t+1]=Math.max(data[t+1],255*Math.min(1,smoke))
      if(jet){
        const weight=7*(half?1:1-d*d)
        data[t+2]=(Math.round(jet[0]*weight)&15)|((Math.round(jet[1]*weight)&15)<<4)
      }
    }
  }
  // Cells are sampled at their centres. A shape that falls between them
  // still takes the cell which holds its own centre.
  const nearest=x=>Math.abs((Math.floor(x*n)+.5)/n-x)
  function stamp(shape,block){
    const {center,half,radius}=shape
    const x=center[0],y=center[1],z=center[2]
    let a=half?.[0]??radius,b=half?.[1]??radius,c=half?.[2]??radius
    if(block&&half){a=Math.max(a,nearest(x));b=Math.max(b,nearest(y));c=Math.max(c,nearest(z))}
    let covered=false
    for(let k=Math.max(0,Math.floor((z-c)*n));k<Math.min(n,(z+c)*n);k++)
    for(let j=Math.max(0,Math.floor((y-b)*n));j<Math.min(h,(y+b)*n);j++)
    for(let i=Math.max(0,Math.floor((x-a)*n));i<Math.min(n,(x+a)*n);i++){
      const d=Math.hypot(((i+.5)/n-x)/a,((j+.5)/n-y)/b,((k+.5)/n-z)/c)
      if(!half&&d>1)continue
      if(block&&half&&(Math.abs((i+.5)/n-x)>a||Math.abs((j+.5)/n-y)>b||Math.abs((k+.5)/n-z)>c))continue
      covered=true
      put(i,j,k,d,shape,block)
    }
    if(covered||half||!(radius>0))return
    const i=Math.floor(x*n),j=Math.floor(y*n),k=Math.floor(z*n)
    if(i>=0&&i<n&&j>=0&&j<h&&k>=0&&k<n)put(i,j,k,0,shape,block)
  }
  function mark(i,j,k){data[4*(i+k%cols*n+size*(j+Math.floor(k/cols)*h))+3]=255}
  for(const s of obstacles){
    if(s.isMesh)voxelize(s,origin,edge,n,mark,h)
    else stamp(s,true)
  }
  for(const s of sources){
    if(s.jet&&(s.jet.length!==2||s.jet.some(v=>!Number.isFinite(v)||Math.abs(v)>1)))throw RangeError('Invalid source jet')
    stamp(s,false)
  }
  const initialMass=mass,initialSA=sinA,initialCA=cosA,initialSB=sinB,initialCB=cosB
  const base=spread?data.slice():null
  source.needsUpdate=true
  function target(count=1,options={},scale=1){
    return new WebGLRenderTarget(size/scale,rows/(scale*scale),{...options,count,type:HalfFloatType,depthBuffer:false,minFilter:LinearFilter,magFilter:LinearFilter})
  }
  const scalar={format:RedFormat}
  const banks=[target(4),target(4)],velocity=target(),aux=target(),press=[target(1,scalar),target(1,scalar)]
  // Half as many cells on each axis. Keep the same tile count across.
  const coarse=[target(1,scalar,2),target(1,scalar,2)]
  const rhs=target(1,{format:RGFormat},2)
  const forward=target(2)
  const targets=[...banks,forward,velocity,aux,...press,...coarse,rhs]
  const refresh=new Float32Array(2)
  const pulse=new Vector3()
  const uniforms={ignition:{value:1},pulse:{value:pulse},drift:{value:forward.texture},forwardGas:{value:forward.textures[1]},
    refresh:{value:refresh},coordA:{value:null},coordB:{value:null},speed:{value:velocity.texture},gas:{value:null},source:{value:source},aux:{value:aux.texture},
    pressure:{value:null},time:{value:0},seed:{value:seed},retention:{value:1-cooling},wind:{value:wind}}
  const shader=atlas(n,h,cols)+common
  const make=(body,name)=>pass(uniforms,shader+'void main(){'+body+'}',name)
  const diff=make(differences,'Curl / divergence'),move=pass(uniforms,shader+transport,'React and correct')
  const advect=pass(uniforms,shader+predict,'Predict'),solve=make(jacobi,'Pressure'),correct=make(project,'Projection')
  const small=atlas(n/2,h/2,cols)
    .replace(/\b(N|H|W|grid|sheet|uv|cell|field|X|Y|Z)\b/g,'coarse_$1')
  const restrict=pass(uniforms,shader+small+`
    void main(){
      vec3 p=2.*coarse_cell()+.5;
      float div=field(aux,p-Z*.5).w+field(aux,p+Z*.5).w;
      result=vec4(2.*div,float(solid(floor(p))),0.,0.);
    }`,'Restrict divergence')
  const relax=pass({pressure:uniforms.pressure,rhs:{value:rhs.texture}},small+`
    uniform sampler2D pressure,rhs;
    out vec4 result;
    vec2 sampleCell(sampler2D t,vec3 p){
      vec2 xy=coarse_uv(clamp(p,vec3(0),coarse_grid-1.))*coarse_sheet;
      return texelFetch(t,ivec2(xy),0).rg;
    }
    float neighbour(vec3 p,vec3 d){
      return sampleCell(pressure,sampleCell(rhs,p+d).y>.5?p:p+d).x;
    }
    void main(){
      vec3 p=coarse_cell();
      vec2 b=sampleCell(rhs,p);
      result=vec4(b.y>.5?0.:(neighbour(p,coarse_X)+neighbour(p,-coarse_X)
        +neighbour(p,coarse_Y)+neighbour(p,-coarse_Y)+neighbour(p,coarse_Z)
        +neighbour(p,-coarse_Z)-b.x)/6.);
    }`,'Coarse pressure')
  const prolong=pass(uniforms,shader+small+`
    void main(){
      vec3 p=cell();
      result=vec4(solid(p)?0.:coarse_field(pressure,p*.5-.25).x);
    }`,'Prolong pressure')
  const passes=[diff,advect,move,restrict,relax,prolong,solve,correct]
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
  const powers=spread?new Float32Array(spread.points.length):null
  function step(){
    if(spread){
      spread.step(dt)
      let rebuild=frame===0,changed=false
      for(let i=0;i<powers.length;i++){
        if(powers[i]>spread.points[i].power)rebuild=true
      }
      // Extinction can expose an overlapping source, so restore the
      // static mask and combine all remaining sites in that case.
      if(rebuild){
        data.set(base)
        mass=initialMass
        sinA=initialSA
        cosA=initialCA
        sinB=initialSB
        cosB=initialCB
      }
      for(let i=0;i<powers.length;i++){
        const point=spread.points[i]
        if(point.power&&(rebuild||point.power!==powers[i])){
          stamp(point,false)
          changed=true
        }
        powers[i]=point.power
      }
      if(rebuild||changed)source.needsUpdate=true
    }
    const t=frame*dt
    uniforms.time.value=t
    uniforms.ignition.value=ignitionDuration?Math.min(1,(t+dt)/ignitionDuration):1
    pulse.set(.72+.42*Math.sin(8.67*t+seed+.57*Math.sin(t*2.17)),
      gusts*(.68*Math.sin(2.13*t+seed)+.32*Math.sin(4.49*t)),
      gusts*.65*Math.cos(1.77*t+seed))
    uniforms.speed.value=velocity.texture
    uniforms.gas.value=banks[frame&1].textures[1]
    uniforms.coordA.value=banks[frame&1].textures[2]
    uniforms.coordB.value=banks[frame&1].textures[3]
    refresh[0]=+(frame%24===0)
    refresh[1]=+(frame===0||frame%24===12)
    diff.draw(renderer,aux)
    advect.draw(renderer,forward)
    const next=banks[++frame&1]
    move.draw(renderer,next)
    uniforms.speed.value=next.texture
    diff.draw(renderer,aux)
    restrict.draw(renderer,rhs)
    for(let i=0;i<iterations;i++){
      uniforms.pressure.value=coarse[i&1].texture
      relax.draw(renderer,coarse[1-(i&1)])
    }
    uniforms.pressure.value=coarse[0].texture
    prolong.draw(renderer,press[0])
    for(let i=0;i<2;i++){
      uniforms.pressure.value=press[i&1].texture
      solve.draw(renderer,press[1-(i&1)])
    }
    uniforms.pressure.value=press[0].texture
    correct.draw(renderer,velocity)
    const sum=Math.max(0,pulse.x*mass+.23*(sinA*Math.cos(10.4*t)+cosA*Math.sin(10.4*t))
      +.14*(sinB*Math.cos(6.9*t)+cosB*Math.sin(6.9*t)))
    light.intensity+=.19*(4*edge*edge*Math.sqrt(uniforms.ignition.value*sum/(255*n*n*n))-light.intensity)
  }
  function update(seconds){
    if(disposed||!Number.isFinite(seconds)||seconds<0)throw Error('Invalid fluid update')
    const prev=renderer.getRenderTarget()
    elapsed+=seconds
    try{while(frame<Math.floor(elapsed/dt+1e-8))step()}finally{renderer.setRenderTarget(prev)}
  }
  return {n,h,size,rows,samples,light,update,reset,
    compile(){return Promise.all(passes.map(p=>p.compile(renderer,aux)))},
    get age(){return frame*dt},
    get blend(){return 1-Math.abs((Math.max(frame-1,0)%24)/12-1)},
    get coordA(){return banks[frame&1].textures[2]},
    get coordB(){return banks[frame&1].textures[3]},
    get texture(){return banks[frame&1].textures[1]},
    seek(t){if(t<elapsed)reset();update(t-elapsed)},
    dispose(){
      if(disposed)return
      disposed=true
      for(const t of targets)t.dispose()
      for(const p of passes)p.dispose()
      source.dispose()
      light.removeFromParent()
    }
  }
}
