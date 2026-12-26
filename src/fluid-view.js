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
    tau+=g.z*(1.-smoothstep(.38,1.,t))*.93;
    sky+=field(gas,q+vec3(.019,.032,-.01)*N*float(j)).z;
  }
  result=vec4(hot,exp(-.65*sky),exp(-tau),1.);
}`

const march=`
uniform sampler2D gas,depthMap,illumination,coordA,coordB;
uniform highp sampler3D curlMap;
uniform mat4 rays;
uniform vec3 eye,origin;
uniform vec2 resolution;
uniform float edge,temperatureScale,blend,ds;
uniform int limit;
out vec4 result;
vec3 flame(float t){
  float k=810.+2260.*t*t;
  vec3 body=vec3(1.,2.05*exp(-4025./k),2.5*exp(-9838./k));
  return body*t*t*2.92+vec3(.16,.18,.082)*smoothstep(.93,1.,t);
}
vec3 curl(vec3 coord){return textureLod(curlMap,coord*1.14,0.).xyz*2.-1.;}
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
    if(t>=farT||trans<.008)break;
    vec3 p=start+t*dir;
    vec3 q=p*N-.5;
    vec3 g=field(gas,q).xyz;
    if(g.x+g.z<.004)continue;
    #ifdef LIVE_FLOW
      vec3 a=curl(field(coordA,q).xyz);
      vec3 b=curl(field(coordB,q).xyz);
      vec3 detail=mix(b,a,blend);
      float body=smoothstep(.024,.3,g.x+g.z);
      q+=detail*(.032*N*body);
      g=mix(g,field(gas,q).xyz,.69*body);
      g.x*=1.+detail.y*.27*body;
    #endif
    vec3 border=min(p,grid/N-p);
    float fade=smoothstep(0.,.09,min(border.x,border.z))*smoothstep(0.,.24,H/N-p.y)*smoothstep(0.,ds*1.5,farT-t);
    float heat=g.x*temperatureScale;
    float hot=clamp((heat-.31)*.92,0.,1.);
    float sheetHeat=1.-smoothstep(.035,.21,abs(heat-.94));
    float soot=g.z*(1.-hot)*smoothstep(.015,.16,g.z)*(.8+.6*g.z);
    vec3 l=field(illumination,q).xyz;
    vec3 scatter=vec3(.022,.023,.029)*l.y+vec3(.074,.009,.002)*l.x*(.25+.75*l.z);
    float density=soot*17.+hot*7.;
    float opacity=1.-exp(-density*ds*fade);
    rgb+=trans*opacity*(flame(hot)*hot*(7.+6.*sheetHeat)+scatter*soot*17.)/max(.001,density);
    trans*=1.-opacity;
  }
  // Compress only the hot radiance. Keep channel ratios through the
  // shoulder so overlapping fronts can still show golden variations.
  float peak=max(rgb.r,max(rgb.g,rgb.b));
  float excess=max(0.,peak-.68);
  float shoulder=.68+.32*excess/(excess+.55);
  rgb*=min(1.,shoulder/max(peak,.0001));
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
  vec3 color=sum.rgb+sum.a*textureLod(backgroundMap,st,0.).rgb+.088*textureLod(glow,st,0.).rgb;
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function createFluidView(renderer,fire,{origin=new Vector3(),edge=1}={}){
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
  const u={temperatureScale:{value:fire.temperatureScale??1},eye:{value:new Vector3()},origin:{value:origin},edge:{value:edge},gas:{value:null},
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
        renderer.render(scene,camera)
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
