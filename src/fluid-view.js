import { DepthTexture, HalfFloatType, Matrix4, Vector2, Vector3, WebGLRenderTarget,
  Data3DTexture, LinearMipmapLinearFilter, LinearFilter, RepeatWrapping } from 'three'
import { atlas,pass } from './fluid.js'

// Periodic curl of a seeded vector potential. Interpolation smooths the
// finite differences. The lookup domain travels with the gas.
function eddies(){
  const n=32,data=new Uint8Array(4*n**3),potential=new Float32Array(data.length)
  let seed=117
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    potential[i]=seed/4294967296
  }
  for(let i=0;i<n**3;i++){
    const x=i%n,y=Math.floor(i/n)%n,z=Math.floor(i/n/n)
    function sample(a,b,c,k){return potential[4*((a&31)+32*((b&31)+32*(c&31)))+k]}
    const dx=k=>sample(x+1,y,z,k)-sample(x-1,y,z,k)
    const dy=k=>sample(x,y+1,z,k)-sample(x,y-1,z,k)
    const dz=k=>sample(x,y,z+1,k)-sample(x,y,z-1,k)
    data[4*i+3]=255*potential[4*i+3]
    data[4*i]=128+63*(dy(2)-dz(1))
    data[4*i+1]=128+63*(dz(0)-dx(2))
    data[4*i+2]=128+63*(dx(1)-dy(0))
  }
  const map=new Data3DTexture(data,n,n,n)
  map.wrapS=map.wrapT=map.wrapR=RepeatWrapping
  map.magFilter=map.minFilter=LinearFilter
  map.needsUpdate=true
  return map
}

// Coarser xy raster with the same tile boundaries, so both lookups share uv().
const lighting=`
uniform sampler2D gas;
uniform float temperatureScale,stride;
uniform int taps;
out vec4 result;
void main(){
  vec2 xy=gl_FragCoord.xy*stride;
  vec3 q=vec3(mod(xy,grid.xy)-.5,dot(floor(xy/grid.xy),vec2(1,W)));
  vec3 toward=vec3(.5*N-q.x,-N,.5*N-q.z)*.035;
  float tau=0.,hot=0.,sky=0.;
  for(int j=1;j<=taps;j++){
    vec3 g=field(gas,q+toward*float(j)).xyz;
    float t=g.x*temperatureScale;
    hot+=exp(-tau)*t*t;
    tau+=g.z*(1.-smoothstep(.38,1.,t))*1.6;
    sky+=field(gas,q+vec3(.019,.032,-.01)*N*float(j)).z;
  }
  result=vec4(hot,exp(-1.25*sky),exp(-tau),1.);
}`

const march=`
uniform sampler2D gas,depthMap,illumination,coordA,coordB;
uniform highp sampler3D curlMap;
uniform mat4 rays;
uniform vec3 eye,origin;
uniform vec2 resolution;
uniform float edge,temperatureScale,blend,ds,smokeHeight,growth,plumeAge;
uniform int limit;
out vec4 result;
// Wien radiance at 650, 550 and 450 nm, relative to red at 2570 K.
// Fold wavelength ratios, camera sensitivity and exposure into the gain.
vec3 flame(float t){
  float k=1290.+1340.*t;
  return vec3(9.,15.,12.)*exp(vec3(8.61)-vec3(22135.,26160.,31973.)/k);
}
vec4 curl(vec3 coord){return textureLod(curlMap,coord*1.52,0.)*2.-1.;}
void main(){
  vec2 st=gl_FragCoord.xy/resolution;
  vec4 hit=rays*vec4(st*2.-1.,textureLod(depthMap,st,0.).r*2.-1.,1.);
  vec3 start=(eye-origin)/edge, end=(hit.xyz/hit.w-eye)/edge;
  vec3 dir=normalize(end), a=-start/dir,b=(grid/N-start)/dir;
  vec3 lo=min(a,b),hi=max(a,b);
  float nearT=max(0.,max(lo.x,max(lo.y,lo.z)));
  float farT=min(length(end),min(hi.x,min(hi.y,hi.z)));
  float t=nearT+ds*(.47+.06*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))));
  vec3 rgb=vec3(0);
  float trans=1.;
  for(int i=0;i<limit;i++,t+=ds){
    if(t>=farT)break;
    // The omitted tail of an optically thick ray must not leak the sky.
    if(trans<.008){trans=0.;break;}
    vec3 p=start+t*dir;
    vec3 q=p*N-.5;
    vec3 g=field(gas,q).xyz;
    if(g.x+g.z<.012)continue;
    float fold=0.;
    #ifdef LIVE_FLOW
      // The solver backtraces both maps with velocity. Their gradients
      // stretch the fine field and reset in alternation before it tears.
      // Limit stretching along the updraft when a map collapses onto a jet.
      vec3 shear=vec3(.11,.38,.11);
      vec3 ca=mix(field(coordA,q).xyz,p,shear);
      vec3 cb=mix(field(coordB,q).xyz,p,shear);
      vec4 detail=mix(curl(cb*.32),curl(ca*.32),blend);
      float body=smoothstep(.012,.22,g.x+g.z);
      // Let the broad folds carry the luminous interior. Confine the
      // second octave to the temperature front and dilute smoke edges.
      float rim=1.-smoothstep(.66,1.12,g.x+.46*g.z);
      if(rim>.01)detail+=.52*rim*mix(curl(cb),curl(ca),blend);
      fold=(detail.w+.55*detail.y)*body;
      // Fold the dilute soot boundary farther than the luminous interior.
      float fringe=rim*smoothstep(.04,.31,g.z);
      q+=detail.xyz*((.072+.035*(1.-growth)+.105*fringe)*N*body);
      g=mix(g,field(gas,q).xyz,.82*body);
    #endif
    vec3 border=min(p,grid/N-p);
    float fade=smoothstep(0.,.09,min(border.x,border.z))*smoothstep(0.,.24,H/N-p.y)*smoothstep(0.,ds*1.5,farT-t);
    float heat=g.x*temperatureScale;
    // Suppress the initial cap of illuminated soot too, otherwise it
    // outlines a full-size vortex before the lower front has grown.
    fade*=1.-smoothstep(.19,.41,p.y-growth*(H/N+.1)-.11*fold);
    // The smoke transition follows the distorted front. An optional
    // ignition envelope exposes just the hottest folds at first.
    float aged=smoothstep(smokeHeight-.17,smokeHeight+.15,q.y/N-.2*fold);
    float front=heat*(1.+.17*fold)-aged*.69-(1.-growth)*(.41-.22*fold+max(0.,p.y-.18)*2.1);
    float hot=smoothstep(.47,1.37,front);
    float burning=smoothstep(.45,.87,front);
    float suspension=max(0.,g.z+.13*fold*smoothstep(.02,.18,g.z));
    float soot=suspension*(1.-burning)*smoothstep(.025,.16,suspension)*(.27+3.1*aged);
    vec3 l=field(illumination,q).xyz;
    vec3 scatter=vec3(.009,.006,.005)*l.y+vec3(.135,.021,.002)*l.x*l.z*(1.-.76*aged);
    // Gate the first soot by folds transported with the gas, so the
    // starting vortex never reads as one opaque sphere.
    float young=1.-smoothstep(.25,1.,growth);
    float threads=smoothstep(.04,.41,fold);
    float arrival=plumeAge-.95*clamp(p.y,0.,1.4)+.47*fold;
    float veil=mix(.003+.27*threads*threads,1.,smoothstep(1.15,2.14,arrival));
    float extinction=soot*42.*growth*growth*veil;
    burning*=mix(1.,.14+.86*threads,young);
    hot*=smoothstep(.08,.56,growth);
    float fire=burning*(10.+26.*hot);
    float density=extinction+fire;
    float opacity=1.-exp(-density*ds*fade);
    rgb+=trans*opacity*(flame(hot)*fire+scatter*extinction)/max(.001,density);
    trans*=1.-opacity;
  }
  // Expose integrated HDR fire per channel, leaving scene exposure alone.
  rgb=1.-exp(-rgb);
  result=vec4(rgb,trans);
}`

const blur=`
uniform sampler2D inputMap;
uniform vec2 axis,blurSize;
uniform int radius;
out vec4 result;
void main(){
  vec2 st=gl_FragCoord.xy/blurSize;
  vec3 sum=vec3(0);
  float weight=0.;
  for(int i=-radius;i<=radius;i++){
    float f=float(i)/float(radius);
    float w=exp(-3.*f*f);
    sum+=w*textureLod(inputMap,st+axis*f,0.).rgb;
    weight+=w;
  }
  result=vec4(sum/weight,1.);
}`

const compose=`
uniform sampler2D medium,depthMap,backgroundMap,glow;
uniform vec2 resolution,screen;
void main(){
  vec2 st=gl_FragCoord.xy/screen;
  float d=textureLod(depthMap,st,0.).r;
  vec4 sum=vec4(0);
  float total=0.;
  vec2 pos=st*resolution-.5;
  for(int i=0;i<4;i++){
    vec2 uv=(floor(pos)+vec2(i%2,i/2)+.5)/resolution;
    vec2 f=1.-abs(pos-floor(pos)-vec2(i%2,i/2));
    float diff=(textureLod(depthMap,uv,0.).r-d)/max(.00001,1.-d);
    float w=f.x*f.y/(1.+1200.*diff*diff);
    sum+=w*textureLod(medium,uv,0.);
    total+=w;
  }
  sum/=total;
  vec3 color=sum.rgb+sum.a*textureLod(backgroundMap,st,0.).rgb+.046*textureLod(glow,st,0.).rgb;
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function createFluidView(renderer,fire,{origin=new Vector3(),edge=1,smokeHeight=Infinity}={}){
  const target=(w=1,h=1)=>new WebGLRenderTarget(w,h,{type:HalfFloatType,depthBuffer:false})
  const stride=fire.n<48?2:4
  function surfaces(){
    const sceneMap=new WebGLRenderTarget(1,1,{type:HalfFloatType,depthTexture:new DepthTexture(1,1)})
    return {sceneMap,medium:target(),blurX:target(),blurY:target()}
  }
  // Alternate camera and screen may have different resolutions. Never
  // resize the same four framebuffers twice per frame.
  const primary=surfaces(),secondary=surfaces()
  const light=target(fire.size/stride,fire.rows/stride)
  light.texture.generateMipmaps=true
  light.texture.minFilter=LinearMipmapLinearFilter
  const noise=eddies()
  const u={plumeAge:{value:3},smokeHeight:{value:Math.min(smokeHeight,fire.h/fire.n+1)},growth:{value:1},
    temperatureScale:{value:fire.temperatureScale??1},eye:{value:new Vector3()},origin:{value:origin},edge:{value:edge},gas:{value:null},
    coordA:{value:null},coordB:{value:null},blend:{value:0},curlMap:{value:noise},
    ds:{value:1/fire.samples},limit:{value:3*fire.samples},taps:{value:8},stride:{value:stride},illumination:{value:light.texture},
    inputMap:{value:null},radius:{value:8},axis:{value:new Vector2()},blurSize:{value:new Vector2()},glow:{value:null},
    rays:{value:new Matrix4()},resolution:{value:new Vector2()},screen:{value:new Vector2()},
    depthMap:{value:null},backgroundMap:{value:null},medium:{value:null}}
  const prefix=atlas(fire.n,fire.h,fire.size/fire.n)+'\n'
  const illuminate=pass(u,prefix+lighting,'Smoke lighting')
  const volume=pass(u,prefix+(fire.coordA?'#define LIVE_FLOW\n':'')+march,'March')
  const bloom=pass(u,blur,'Bloom')
  const composite=pass(u,'out vec4 displayColor;\n#define gl_FragColor displayColor\n'+compose,'Composite')
  const passes=[illuminate,volume,bloom,composite]
  return {
    irradiance:light.texture,
    get growth(){return u.growth.value},
    set growth(v){
      if(!Number.isFinite(v))throw RangeError('Invalid ignition growth')
      u.growth.value=Math.min(1,Math.max(0,v))
    },
    async compile(scene,camera,mirror=false){
      const prev=renderer.getRenderTarget()
      const {medium,sceneMap,blurX}=primary
      const jobs=[illuminate.compile(renderer,light),volume.compile(renderer,medium),bloom.compile(renderer,blurX)]
      if(scene){
        try{
          renderer.setRenderTarget(sceneMap)
          jobs.push(renderer.compileAsync(scene,camera))
        }finally{renderer.setRenderTarget(prev)}
      }
      jobs.push(composite.compile(renderer,prev))
      await Promise.all(jobs)
      if(mirror)await composite.compile(renderer,medium)
    },
    render(scene,camera,reuseLight=false){
      u.plumeAge.value=fire.age??5
      const prev=renderer.getRenderTarget()
      const {medium,sceneMap,blurX,blurY}=reuseLight?secondary:primary
      const w=prev?.width??renderer.domElement.width,h=prev?.height??renderer.domElement.height
      sceneMap.setSize(w,h)
      medium.setSize(Math.ceil(w/2),Math.ceil(h/2))
      blurX.setSize(Math.ceil(w/6),Math.ceil(h/6))
      blurY.setSize(blurX.width,blurX.height)
      u.blurSize.value.set(blurX.width,blurX.height)
      u.screen.value.set(w,h)
      u.resolution.value.set(medium.width,medium.height)
      u.depthMap.value=sceneMap.depthTexture
      u.backgroundMap.value=sceneMap.texture
      u.medium.value=medium.texture
      u.glow.value=blurY.texture
      u.gas.value=fire.texture
      u.coordA.value=fire.coordA
      u.coordB.value=fire.coordB
      u.blend.value=fire.blend
      try{
        if(!reuseLight)illuminate.draw(renderer,light)
        renderer.setRenderTarget(sceneMap)
        // Our own target starts empty, whatever the host keeps on its canvas.
        const {autoClear}=renderer
        renderer.autoClear=true
        try{renderer.render(scene,camera)}finally{renderer.autoClear=autoClear}
        u.eye.value.setFromMatrixPosition(camera.matrixWorld)
        u.rays.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
        volume.draw(renderer,medium)
        u.inputMap.value=medium.texture
        u.axis.value.set(.106*h/w,0)
        bloom.draw(renderer,blurX)
        u.inputMap.value=blurX.texture
        u.axis.value.set(0,.106)
        bloom.draw(renderer,blurY)
        composite.draw(renderer,prev)
      }finally{renderer.setRenderTarget(prev)}
    },
    dispose(){
      for(const t of [...Object.values(primary),...Object.values(secondary),light,noise,...passes])t.dispose()
    }
  }
}
