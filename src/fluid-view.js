import { DepthTexture, HalfFloatType, Matrix4, Vector2, Vector3, WebGLRenderTarget } from 'three'
import { atlas,pass } from './fluid.js'

const march=`
uniform sampler2D gas,depthMap;
uniform mat4 rays;
uniform vec3 eye,origin;
uniform vec2 resolution;
uniform float edge,temperatureScale;
out vec4 result;
// Wien approximation to Planck radiance at 650, 550 and 450 nm.
vec3 flame(float t){
  float k=1100.+1450.*t;
  return vec3(1.,2.31*exp(-4025./k),6.29*exp(-9838./k))*t*t*3.1;
}
void main(){
  vec2 st=gl_FragCoord.xy/resolution;
  vec4 hit=rays*vec4(st*2.-1.,texture(depthMap,st).r*2.-1.,1.);
  vec3 start=(eye-origin)/edge, end=(hit.xyz/hit.w-eye)/edge;
  vec3 dir=normalize(end), a=-start/dir,b=(1.-start)/dir;
  vec3 lo=min(a,b),hi=max(a,b);
  float nearT=max(0.,max(lo.x,max(lo.y,lo.z)));
  float farT=min(length(end),min(hi.x,min(hi.y,hi.z)));
  float ds=1./float(STEPS);
  float t=nearT+ds*(.25+.5*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))));
  vec3 rgb=vec3(0);
  float trans=1.;
  for(int i=0;i<STEPS*2;i++,t+=ds){
    if(t>=farT||trans<.008)break;
    vec3 p=start+t*dir;
    vec3 q=p*N-.5;
    vec3 g=field(gas,q).xyz;
    if(g.x+g.z>.001){
      vec3 a=p*43.+vec3(g.z,g.x*temperatureScale,0.)*4.;
      vec3 fold=sin(a.yzx+sin(a.zxy))*cos(a.zxy*.67)+.42*sin(a*2.7+a.yzx);
      g=field(gas,q+fold*N*.028).xyz;
    }
    if(g.x+g.z<.004)continue;
    vec3 border=min(p,1.-p);
    float fade=smoothstep(0.,.16,min(border.x,border.z))*pow(smoothstep(0.,.37,1.-p.y),3.)*smoothstep(0.,ds*1.5,farT-t);
    float hot=smoothstep(.26,1.08,g.x*temperatureScale);
    float soot=g.z*(1.-hot);
    float shadow=0.,light=0.;
    if(soot>.01){
      for(int j=1;j<=5;j++){
        vec3 h=field(gas,q-vec3(0.,float(j)*N*.045,0.)).xyz;
        light+=temperatureScale*temperatureScale*h.x*h.x*exp(-shadow);
        shadow+=h.z*.85;
      }
    }
    vec3 scatter=vec3(.019,.022,.03)*exp(-shadow)+vec3(.23,.025,.002)*light;
    float density=soot*22.+hot*9.;
    float opacity=1.-exp(-density*ds*fade);
    rgb+=trans*opacity*(flame(hot)*hot*9.+scatter*soot*22.)/max(.001,density);
    trans*=1.-opacity;
  }
  result=vec4(rgb,trans);
}`
const compose=`
uniform sampler2D medium,depthMap,backgroundMap;
uniform vec2 resolution,screen;
void main(){
  vec2 st=gl_FragCoord.xy/screen;
  float d=texture(depthMap,st).r;
  vec4 sum=vec4(0);
  float total=0.;
  vec2 pos=st*resolution-.5;
  for(int i=0;i<2;i++)for(int j=0;j<2;j++){
    vec2 uv=(floor(pos)+vec2(i,j)+.5)/resolution;
    vec2 f=1.-abs(pos-floor(pos)-vec2(i,j));
    float diff=(texture(depthMap,uv).r-d)/max(.00001,1.-d);
    float w=f.x*f.y/(1.+1200.*diff*diff);
    sum+=w*texture(medium,uv);
    total+=w;
  }
  sum/=total;
  gl_FragColor=vec4(sum.rgb+sum.a*texture(backgroundMap,st).rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function createFluidView(renderer,fire,{origin=new Vector3(),edge=1}={}){
  const sceneMap=new WebGLRenderTarget(1,1,{type:HalfFloatType,depthTexture:new DepthTexture(1,1)})
  const medium=new WebGLRenderTarget(1,1,{type:HalfFloatType,depthBuffer:false})
  const u={temperatureScale:{value:fire.temperatureScale??1},eye:{value:new Vector3()},origin:{value:origin},edge:{value:edge},gas:{value:null},
    rays:{value:new Matrix4()},resolution:{value:new Vector2()},screen:{value:new Vector2()},
    depthMap:{value:sceneMap.depthTexture},backgroundMap:{value:sceneMap.texture},medium:{value:medium.texture}}
  const volume=pass(u,atlas(fire.n)+'\n#define STEPS '+fire.samples+'\n'+march)
  const composite=pass(u,'out vec4 displayColor;\n#define gl_FragColor displayColor\n'+compose)
  return {
    render(scene,camera){
      const prev=renderer.getRenderTarget()
      const w=prev?.width??renderer.domElement.width,h=prev?.height??renderer.domElement.height
      sceneMap.setSize(w,h)
      medium.setSize(Math.ceil(w/2),Math.ceil(h/2))
      u.screen.value.set(w,h,0)
      u.resolution.value.set(medium.width,medium.height,0)
      u.gas.value=fire.texture
      try{
        renderer.setRenderTarget(sceneMap)
        renderer.render(scene,camera)
        u.eye.value.setFromMatrixPosition(camera.matrixWorld)
        u.rays.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
        volume.draw(renderer,medium)
        composite.draw(renderer,prev)
      }finally{renderer.setRenderTarget(prev)}
    },
    dispose(){sceneMap.dispose();medium.dispose();volume.dispose();composite.dispose()}
  }
}
