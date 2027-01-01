import{t as e}from"./icons-DO0ZaQAN.js";import{n as t,t as n}from"./three.module-lGqNQu4f.js";import{$i as r,At as i,Cn as a,Co as o,Dr as s,Fo as c,Fs as l,Gi as u,Gn as d,Ht as f,I as p,Kr as m,Li as h,Mt as g,Nn as _,Pi as v,Pn as y,Ps as b,Pt as x,Qr as S,R as C,So as w,Us as ee,V as T,Wt as te,Yi as E,Yr as D,Zi as O,Zr as k,do as ne,eo as A,et as j,fs as M,gn as re,jn as N,jr as P,oi as F,oo as ie,pn as I,us as L,zo as ae}from"./three.core-BkCwB-2w.js";import{t as oe}from"./ignition-UTxzQPfF.js";function R(e,t){let n=e.getContext(),r=n.createProgram,i=n.linkProgram,a=new Map;return n.createProgram=function(){let e=r.call(n);return a.set(e,{start:performance.now()}),e},n.linkProgram=function(e){i.call(n,e);let r=a.get(e);r&&(r.done=new Promise(i=>{function a(){t&&!n.getProgramParameter(e,t.COMPLETION_STATUS_KHR)?setTimeout(a,4):(r.linked=n.getProgramParameter(e,n.LINK_STATUS),r.ms=performance.now()-r.start,i())}a()}))},async()=>(n.createProgram=r,n.linkProgram=i,await Promise.all(Array.from(a.values(),e=>e.done)),e.info.programs.map(({program:e,name:t,type:n,id:r})=>{let i=a.get(e);return{name:(t||n)+` #`+r,ms:i?.ms,linked:i?.linked}}))}async function se(e,t,n=20){let r=e.getContext(),i=r.getExtension(`WEBGL_debug_renderer_info`),a=r.getParameter(i?i.UNMASKED_RENDERER_WEBGL:r.RENDERER),o=r.getExtension(`EXT_disjoint_timer_query_webgl2`),s=new Uint8Array(4),c=()=>r.readPixels(0,0,1,1,r.RGBA,r.UNSIGNED_BYTE,s);t(4),c();let l=o&&r.createQuery();l&&(r.getParameter(o.GPU_DISJOINT_EXT),r.beginQuery(o.TIME_ELAPSED_EXT,l));let u=performance.now();for(let e=0;e<n;e++)t(1);l&&r.endQuery(o.TIME_ELAPSED_EXT),c();let d=(performance.now()-u)/n,f=null;if(l){for(let e=0;e<120&&(await new Promise(e=>requestAnimationFrame(e)),!(r.isContextLost()||r.getParameter(o.GPU_DISJOINT_EXT)));e++)if(r.getQueryParameter(l,r.QUERY_RESULT_AVAILABLE)){f=r.getQueryParameter(l,r.QUERY_RESULT)/1e6/n;break}r.deleteQuery(l)}return{label:a,wall:d,gpu:f,iterations:n}}function z(e,t,r,i,a,o){let s=a===`tree`,c=a===`house`;e.shadowMap.enabled=!0,e.shadowMap.type=1;let l=[];for(let e=0;e<3;e++){let n=new ae(e===1?16751161:16736279,1,3.8,1.31,.72,1.5);n.castShadow=!0,n.shadow.mapSize.set(384,384),n.shadow.camera.near=.038,n.shadow.camera.far=3.8,n.shadow.bias=-46e-5,n.shadow.normalBias=.002,n.shadow.radius=3.8;let r=c?.86:.5;n.target.position.set(.5+(e-1)*.43,0,r+(e===1?-.39:.35)),l.push(n),t.add(n,n.target)}let u={value:i.irradiance},d={value:1},f=n.lights_fragment_begin.replace(`getSpotLightInfo( spotLight, geometryPosition, directLight );`,`getSpotLightInfo( spotLight, geometryPosition, directLight ); directLight.color*=thermalPower;`).replace(`getPointLightInfo( pointLight, geometryPosition, directLight );`,`getPointLightInfo( pointLight, geometryPosition, directLight ); directLight.color*=thermalPower;`),p=new Set;return t.traverse(e=>{if(!e.isMesh||!e.material.isMeshStandardMaterial)return;e.castShadow=e!==o&&!e.material.transparent&&e.position.z>=0&&!e.userData.distant,e.receiveShadow=!0;let t=e.material;if(p.has(t))return;p.add(t);let n=t.onBeforeCompile,r=t.customProgramCacheKey();t.customProgramCacheKey=()=>r+`-firelit`,t.onBeforeCompile=(e,r)=>{n.call(t,e,r),e.uniforms.heatVolume=u,e.uniforms.fireGain=d,e.vertexShader=`uniform float fireGain;uniform sampler2D heatVolume;varying float thermalPower;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
        thermalPower=fireGain*clamp(sqrt(textureLod(heatVolume,vec2(.5),14.).x*61.),0.,4.1);`),e.fragmentShader=`varying float thermalPower;
`+e.fragmentShader.replace(`#include <lights_fragment_begin>`,f)}}),e=>{d.value=.18+.82*i.growth;let t=r.light.intensity;for(let n=0;n<3;n++){let r=e*4.6+n*2.7;l[n].position.set((c?.62:.5)+(n-1)*.14+.029*Math.sin(r),(c?.49:s?.44:.36)+.047*Math.cos(r*1.35),(c?.859:.56)+.138*Math.sin(r*.51)),l[n].intensity=t*(s?5.5:c?4.1:8.1)*(1+.12*Math.sin(r))}}}function ce(e,t,n,r,i){let a=new ee(1,1,{type:_,depthBuffer:!1,minFilter:P,generateMipmaps:!0}),o=n.clone(),s=new l,c=new b;return t.material.roughness=.61,t.material.onBeforeCompile=e=>{e.uniforms.reflectionMap={value:a.texture},e.uniforms.roadScreen={value:c},e.vertexShader=`varying vec3 road;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
road=(modelMatrix*vec4(position,1.)).xyz;`),e.fragmentShader=`varying vec3 road;uniform sampler2D reflectionMap;uniform vec2 roadScreen;
`+e.fragmentShader.replace(`#include <opaque_fragment>`,`
      float grit=fract(sin(dot(floor(road.xz*830.),vec2(17.3,93.1)))*4781.);
      float wet=smoothstep(.04,.76,sin(road.x*10.+sin(road.z*25.))+sin(road.z*26.+road.x*3.)+.45*grit);
      vec2 uv=gl_FragCoord.xy/roadScreen;
      uv.y=1.-uv.y;
      uv+=vec2(.002,.006)*(grit-.5)*(1.3-wet);
      float lod=mix(2.5,.4,wet);
      vec3 mirror=textureLod(reflectionMap,uv,lod).rgb;
      float grazing=pow(1.-max(0.,dot(normalize(cameraPosition-road),vec3(0,1,0))),3.);
      vec2 car=abs(road.xz-.5);
      float contact=length((car-vec2(.245,.153))*vec2(13.,20.));
      float chassis=length(max(car-vec2(.277,.109),vec2(0)));
      float occlusion=(1.-.84*exp(-contact*contact))*(.25+.75*smoothstep(0.,.122,chassis));
      outgoingLight=(outgoingLight*(.9+.2*grit)+mirror*(.33+wet*1.05)*(.43+grazing))*occlusion;
      #include <opaque_fragment>`)},()=>{e.getDrawingBufferSize(c),a.setSize(Math.ceil(c.x/3),Math.ceil(c.y/3)),o.copy(n),o.position.y*=-1,n.getWorldDirection(s),s.y*=-1,o.lookAt(s.add(o.position)),t.visible=!1,e.setRenderTarget(a);try{i.render(r,o)}finally{e.setRenderTarget(null),t.visible=!0}}}function B(e,t,n){let r=new d(new h(1),new S({toneMapped:!1}),240),i=new v,a=new j;r.frustumCulled=!1;let o=Array.from({length:240},()=>({p:n[Math.floor(t()*n.length)],phase:t(),speed:.6+t(),size:55e-5+t()**4*.002}));return e.add(r),e=>{for(let t=0;t<240;t++){let{p:n,phase:s,speed:c,size:l}=o[t],u=(e*c*.57+s)%1,d=u*10+t,f=n.power>0&&e>u?l*(1-u):0;i.position.set(n.center[0]+u*(.018+.19*Math.sin(t))+.026*Math.cos(d),n.center[1]+u*.74,n.center[2]+u*.19*Math.sin(t*4)+.04*Math.sin(d)),i.rotation.set(t,u*18,.52*Math.sin(d)),i.scale.set(f,f*3.1,f),i.updateMatrix(),r.setMatrixAt(t,i.matrix),r.setColorAt(t,a.setRGB(2.7,.32*(1-u),.016))}r.instanceMatrix.needsUpdate=!0,r.instanceColor.needsUpdate=!0}}function le(e,t,n,r,i,a=r){e.updateWorldMatrix(!0,!1);let{index:o,attributes:{position:s}}=e.geometry,c=new M,l=new p,u=new p;function d(i,a){i.fromBufferAttribute(s,o?o.getX(a):a).applyMatrix4(e.matrixWorld).sub(t).multiplyScalar(r/n)}for(let e=0;e<(o??s).count;e+=3){d(c.a,e),d(c.b,e+1),d(c.c,e+2),l.makeEmpty().expandByPoint(c.a).expandByPoint(c.b).expandByPoint(c.c);let t=l.min.ceil().subScalar(1).clampScalar(0,a),n=l.max.floor().clampScalar(-1,a-1);n.x=Math.min(n.x,r-1),n.z=Math.min(n.z,r-1);for(let e=t.z;e<=n.z;e++)for(let r=t.y;r<=n.y;r++)for(let a=t.x;a<=n.x;a++)u.min.set(a,r,e),u.max.set(a+1,r+1,e+1),u.intersectsTriangle(c)&&i(a,r,e)}}var ue={preview:[24,6,56,36,6],low:[64,8,96,96,8],medium:[96,8,128,160,12],high:[160,10,176,256,16]},V=1/30,H=`void main(){gl_Position=vec4(position.xy,0.,1.);}`;function U(e,t,n){let r=new k(new O(2,2),new o({name:n??`Capture`,uniforms:e,vertexShader:H,fragmentShader:t,glslVersion:a,depthWrite:!1,depthTest:!1}));r.frustumCulled=!1;let i=new u;return{compile(e,t){let n=e.getRenderTarget();try{return e.setRenderTarget(t),e.compileAsync(r,i)}finally{e.setRenderTarget(n)}},draw(e,t){e.setRenderTarget(t),e.render(r,i)},dispose(){r.material.dispose(),r.geometry.dispose()}}}function W(e,t=e,n=Math.ceil(Math.sqrt(e))){return`
  const float N=${e}., H=${t}., W=${n}.;
  const vec3 grid=vec3(N,H,N);
  const vec2 sheet=vec2(N*W,H*${Math.ceil(e/n)}.);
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
  }`}var G=`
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
`,de=`
  vec3 p=cell();
  vec3 a=v(p+X)-v(p-X), b=v(p+Y)-v(p-Y), c=v(p+Z)-v(p-Z);
  result=.5*vec4(b.z-c.y,c.x-a.z,a.y-b.x,a.x+b.y+c.z);
`,fe=`
layout(location=1) out highp vec4 donor;
void main(){
  vec3 p=cell(),q=trace(p);
  result=field(speed,q);
  donor=field(gas,q);
  if(solid(p))result=donor=vec4(0);
}`,pe=`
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
}`,me=`
  vec3 p=cell();
  result=vec4(solid(p)?0.:(pr(p,X)+pr(p,-X)+pr(p,Y)+pr(p,-Y)+pr(p,Z)+pr(p,-Z)-at(aux,p).w)/6.);
`,K=`
  vec3 p=cell();
  vec3 u=v(p)-.5*vec3(pr(p,X)-pr(p,-X),pr(p,Y)-pr(p,-Y),pr(p,Z)-pr(p,-Z));
  if(solid(p+sign(u.x)*X))u.x=0.;
  if(solid(p+sign(u.y)*Y))u.y=0.;
  if(solid(p+sign(u.z)*Z))u.z=0.;
  result=vec4(solid(p)?vec3(0):clamp(u,-.046*N,.046*N),0);
`;function he(e,{quality:t=`low`,seed:n=1,cooling:i=.049,wind:a=new l,gusts:o=0,ignitionDuration:c=0,sources:u=[],obstacles:d=[],spread:f,origin:p=new l,edge:m=1}={}){if(!e.isWebGLRenderer||!e.extensions.has(`EXT_color_buffer_float`))throw Error(`Fluid fire requires WebGL 2 and floating point targets`);if(!Number.isFinite(c)||c<0)throw RangeError(`Invalid ignition duration`);if(!Number.isFinite(o)||o<0)throw RangeError(`Invalid gust amplitude`);if(!Object.hasOwn(ue,t)||!(m>0)||!Number.isFinite(i)||i<0||i>1)throw RangeError(`Invalid fluid domain`);let[h,g,v,y,b]=ue[t],S=h*b,C=y*h/b,w=new Uint8Array(S*C*4),T=new x(w,S,C),te=0,E=0,D=0,O=0,k=0;function ne(e,t,r,i){let a=((t+.5)*13+(r+.5)*5+(i+.5)*9)/h+n,o=(t+.5)*17/h;te+=e,E+=e*Math.sin(a),D+=e*Math.cos(a),O+=e*Math.sin(o),k+=e*Math.cos(o)}function j(e,t,n,r,{half:i,power:a=1,smoke:o=0,jet:s},c){let l=4*(e+n%b*h+S*(t+Math.floor(n/b)*y));if(c)w[l+3]=255;else{let c=w[l];if(w[l]=Math.max(c,255*Math.min(1,a*(i?1:1-r*r))),!w[l+3]&&w[l]!==c&&ne(w[l]-c,e,t,n),w[l+1]=Math.max(w[l+1],255*Math.min(1,o)),s){let e=7*(i?1:1-r*r);w[l+2]=Math.round(s[0]*e)&15|(Math.round(s[1]*e)&15)<<4}}}let M=e=>Math.abs((Math.floor(e*h)+.5)/h-e);function re(e,t){let{center:n,half:r,radius:i}=e,a=n[0],o=n[1],s=n[2],c=r?.[0]??i,l=r?.[1]??i,u=r?.[2]??i;t&&r&&(c=Math.max(c,M(a)),l=Math.max(l,M(o)),u=Math.max(u,M(s)));let d=!1;for(let n=Math.max(0,Math.floor((s-u)*h));n<Math.min(h,(s+u)*h);n++)for(let i=Math.max(0,Math.floor((o-l)*h));i<Math.min(y,(o+l)*h);i++)for(let f=Math.max(0,Math.floor((a-c)*h));f<Math.min(h,(a+c)*h);f++){let p=Math.hypot(((f+.5)/h-a)/c,((i+.5)/h-o)/l,((n+.5)/h-s)/u);!r&&p>1||t&&r&&(Math.abs((f+.5)/h-a)>c||Math.abs((i+.5)/h-o)>l||Math.abs((n+.5)/h-s)>u)||(d=!0,j(f,i,n,p,e,t))}if(d||r||!(i>0))return;let f=Math.floor(a*h),p=Math.floor(o*h),m=Math.floor(s*h);f>=0&&f<h&&p>=0&&p<y&&m>=0&&m<h&&j(f,p,m,0,e,t)}function N(e,t,n){w[4*(e+n%b*h+S*(t+Math.floor(n/b)*y))+3]=255}for(let e of d)e.isMesh?le(e,p,m,h,N,y):re(e,!0);for(let e of u){if(e.jet&&(e.jet.length!==2||e.jet.some(e=>!Number.isFinite(e)||Math.abs(e)>1)))throw RangeError(`Invalid source jet`);re(e,!1)}let P=te,F=E,I=D,L=O,ae=k,oe=f?w.slice():null;T.needsUpdate=!0;function R(e=1,t={},n=1){return new ee(S/n,C/(n*n),{...t,count:e,type:_,depthBuffer:!1,minFilter:s,magFilter:s})}let se={format:ie},z=[R(4),R(4)],ce=R(),B=R(),H=[R(1,se),R(1,se)],he=[R(1,se,2),R(1,se,2)],q=R(1,{format:A},2),J=R(2),ge=[...z,J,ce,B,...H,...he,q],_e=new Float32Array(2),ve=new l,Y={ignition:{value:1},pulse:{value:ve},drift:{value:J.texture},forwardGas:{value:J.textures[1]},refresh:{value:_e},coordA:{value:null},coordB:{value:null},speed:{value:ce.texture},gas:{value:null},source:{value:T},aux:{value:B.texture},pressure:{value:null},time:{value:0},seed:{value:n},retention:{value:1-i},wind:{value:a}},X=W(h,y,b)+G,Z=(e,t)=>U(Y,X+`void main(){`+e+`}`,t),ye=Z(de,`Curl / divergence`),be=U(Y,X+pe,`React and correct`),xe=U(Y,X+fe,`Predict`),Se=Z(me,`Pressure`),Ce=Z(K,`Projection`),we=W(h/2,y/2,b).replace(/\b(N|H|W|grid|sheet|uv|cell|field|X|Y|Z)\b/g,`coarse_$1`),Te=U(Y,X+we+`
    void main(){
      vec3 p=2.*coarse_cell()+.5;
      float div=field(aux,p-Z*.5).w+field(aux,p+Z*.5).w;
      result=vec4(2.*div,float(solid(floor(p))),0.,0.);
    }`,`Restrict divergence`),Ee=U({pressure:Y.pressure,rhs:{value:q.texture}},we+`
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
    }`,`Coarse pressure`),De=U(Y,X+we+`
    void main(){
      vec3 p=cell();
      result=vec4(solid(p)?0.:coarse_field(pressure,p*.5-.25).x);
    }`,`Prolong pressure`),Oe=[ye,xe,be,Te,Ee,De,Se,Ce],Q=0,ke=0,Ae=!1,$=new r(16745774,0),je=new Float32Array(4);function Me(){if(Ae)throw Error(`Disposed fluid fire`);let t=e.getRenderTarget(),n=e.getContext();for(let t of ge){e.setRenderTarget(t);for(let e=0;e<t.textures.length;e++)n.clearBufferfv(n.COLOR,e,je)}e.setRenderTarget(t),Q=ke=$.intensity=0,f?.reset()}Me();let Ne=f?new Float32Array(f.points.length):null;function Pe(){if(f){f.step(V);let e=Q===0,t=!1;for(let t=0;t<Ne.length;t++)Ne[t]>f.points[t].power&&(e=!0);e&&(w.set(oe),te=P,E=F,D=I,O=L,k=ae);for(let n=0;n<Ne.length;n++){let r=f.points[n];r.power&&(e||r.power!==Ne[n])&&(re(r,!1),t=!0),Ne[n]=r.power}(e||t)&&(T.needsUpdate=!0)}let t=Q*V;Y.time.value=t,Y.ignition.value=c?Math.min(1,(t+V)/c):1,ve.set(.72+.42*Math.sin(8.67*t+n+.57*Math.sin(t*2.17)),o*(.68*Math.sin(2.13*t+n)+.32*Math.sin(4.49*t)),o*.65*Math.cos(1.77*t+n)),Y.speed.value=ce.texture,Y.gas.value=z[Q&1].textures[1],Y.coordA.value=z[Q&1].textures[2],Y.coordB.value=z[Q&1].textures[3],_e[0]=+(Q%24==0),_e[1]=+(Q===0||Q%24==12),ye.draw(e,B),xe.draw(e,J);let r=z[++Q&1];be.draw(e,r),Y.speed.value=r.texture,ye.draw(e,B),Te.draw(e,q);for(let t=0;t<g;t++)Y.pressure.value=he[t&1].texture,Ee.draw(e,he[1-(t&1)]);Y.pressure.value=he[0].texture,De.draw(e,H[0]);for(let t=0;t<2;t++)Y.pressure.value=H[t&1].texture,Se.draw(e,H[1-(t&1)]);Y.pressure.value=H[0].texture,Ce.draw(e,ce);let i=Math.max(0,ve.x*te+.23*(E*Math.cos(10.4*t)+D*Math.sin(10.4*t))+.14*(O*Math.cos(6.9*t)+k*Math.sin(6.9*t)));$.intensity+=.19*(4*m*m*Math.sqrt(Y.ignition.value*i/(255*h*h*h))-$.intensity)}function Fe(t){if(Ae||!Number.isFinite(t)||t<0)throw Error(`Invalid fluid update`);let n=e.getRenderTarget();ke+=t;try{for(;Q<Math.floor(ke/V+1e-8);)Pe()}finally{e.setRenderTarget(n)}}return{n:h,h:y,size:S,rows:C,samples:v,light:$,update:Fe,reset:Me,compile(){return Promise.all(Oe.map(t=>t.compile(e,B)))},get age(){return Q*V},get blend(){return 1-Math.abs(Math.max(Q-1,0)%24/12-1)},get coordA(){return z[Q&1].textures[2]},get coordB(){return z[Q&1].textures[3]},get texture(){return z[Q&1].textures[1]},seek(e){e<ke&&Me(),Fe(e-ke)},dispose(){if(!Ae){Ae=!0;for(let e of ge)e.dispose();for(let e of Oe)e.dispose();T.dispose(),$.removeFromParent()}}}}function q(){let e=new Uint8Array(4*32**3),t=new Float32Array(e.length),n=117;for(let r=0;r<e.length;r++)n=Math.imul(n,1664525)+1013904223>>>0,t[r]=n/4294967296;for(let n=0;n<32**3;n++){let r=n%32,i=Math.floor(n/32)%32,a=Math.floor(n/32/32);function o(e,n,r,i){return t[4*((e&31)+32*((n&31)+32*(r&31)))+i]}let s=e=>o(r+1,i,a,e)-o(r-1,i,a,e),c=e=>o(r,i+1,a,e)-o(r,i-1,a,e),l=e=>o(r,i,a+1,e)-o(r,i,a-1,e);e[4*n+3]=255*t[4*n+3],e[4*n]=128+63*(c(2)-l(1)),e[4*n+1]=128+63*(l(0)-s(2)),e[4*n+2]=128+63*(s(1)-c(0))}let r=new g(e,32,32,32);return r.wrapS=r.wrapT=r.wrapR=ne,r.magFilter=r.minFilter=s,r.needsUpdate=!0,r}var J=`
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
}`,ge=`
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
}`,_e=`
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
}`,ve=`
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
}`;function Y(e,t,{origin:n=new l,edge:r=1,smokeHeight:i=1/0}={}){let a=(e=1,t=1)=>new ee(e,t,{type:_,depthBuffer:!1}),o=t.n<48?2:4;function s(){return{sceneMap:new ee(1,1,{type:_,depthTexture:new f(1,1)}),medium:a(),blurX:a(),blurY:a()}}let c=s(),u=s(),d=a(t.size/o,t.rows/o);d.texture.generateMipmaps=!0,d.texture.minFilter=P;let p=q(),m={plumeAge:{value:3},smokeHeight:{value:Math.min(i,t.h/t.n+1)},growth:{value:1},temperatureScale:{value:t.temperatureScale??1},eye:{value:new l},origin:{value:n},edge:{value:r},gas:{value:null},coordA:{value:null},coordB:{value:null},blend:{value:0},curlMap:{value:p},ds:{value:1/t.samples},limit:{value:3*t.samples},taps:{value:8},stride:{value:o},illumination:{value:d.texture},inputMap:{value:null},radius:{value:8},axis:{value:new b},blurSize:{value:new b},glow:{value:null},rays:{value:new D},resolution:{value:new b},screen:{value:new b},depthMap:{value:null},backgroundMap:{value:null},medium:{value:null}},h=W(t.n,t.h,t.size/t.n)+`
`,g=U(m,h+J,`Smoke lighting`),v=U(m,h+(t.coordA?`#define LIVE_FLOW
`:``)+ge,`March`),y=U(m,_e,`Bloom`),x=U(m,`out vec4 displayColor;
#define gl_FragColor displayColor
`+ve,`Composite`),S=[g,v,y,x];return{irradiance:d.texture,get growth(){return m.growth.value},set growth(e){if(!Number.isFinite(e))throw RangeError(`Invalid ignition growth`);m.growth.value=Math.min(1,Math.max(0,e))},async compile(t,n,r=!1){let i=e.getRenderTarget(),{medium:a,sceneMap:o,blurX:s}=c,l=[g.compile(e,d),v.compile(e,a),y.compile(e,s)];if(t)try{e.setRenderTarget(o),l.push(e.compileAsync(t,n))}finally{e.setRenderTarget(i)}l.push(x.compile(e,i)),await Promise.all(l),r&&await x.compile(e,a)},render(n,r,i=!1){m.plumeAge.value=t.age??5;let a=e.getRenderTarget(),{medium:o,sceneMap:s,blurX:l,blurY:f}=i?u:c,p=a?.width??e.domElement.width,h=a?.height??e.domElement.height;s.setSize(p,h),o.setSize(Math.ceil(p/2),Math.ceil(h/2)),l.setSize(Math.ceil(p/6),Math.ceil(h/6)),f.setSize(l.width,l.height),m.blurSize.value.set(l.width,l.height),m.screen.value.set(p,h),m.resolution.value.set(o.width,o.height),m.depthMap.value=s.depthTexture,m.backgroundMap.value=s.texture,m.medium.value=o.texture,m.glow.value=f.texture,m.gas.value=t.texture,m.coordA.value=t.coordA,m.coordB.value=t.coordB,m.blend.value=t.blend;try{i||g.draw(e,d),e.setRenderTarget(s);let{autoClear:t}=e;e.autoClear=!0;try{e.render(n,r)}finally{e.autoClear=t}m.eye.value.setFromMatrixPosition(r.matrixWorld),m.rays.value.multiplyMatrices(r.matrixWorld,r.projectionMatrixInverse),v.draw(e,o),m.inputMap.value=o.texture,m.axis.value.set(.106*h/p,0),y.draw(e,l),m.inputMap.value=l.texture,m.axis.value.set(0,.106),y.draw(e,f),x.draw(e,a)}finally{e.setRenderTarget(a)}},dispose(){for(let e of[...Object.values(c),...Object.values(u),d,p,...S])e.dispose()}}}function X(e,t,n){let r=[],i=[];for(let a=0;a<=t;a++)for(let o=0;o<=e;o++){if(r.push(...n(a/t,o/e)),!a||!o)continue;let s=a*(e+1)+o,c=s-e-2;i.push(c,c+1,s,c,s,s-1)}let a=new T;return a.setAttribute(`position`,new I(r,3)),a.setIndex(i),a.computeVertexNormals(),a}var Z=e=>Math.abs(Math.sin(e*743.111));function ye({mesh:e,box:t,obstacles:n,ignite:r,sources:a}){let o=4608097,s=1315864;function l(t,n){let r=e(t,n,0,0,0,.39);return r.material.side=2,r.material.metalness=.43,r}function u(e,t){let n=Math.min(Math.abs(e-.255),Math.abs(e-.745)),r=Math.exp(-((n/.124)**2)),i=.147+.021*r-.024*((e-.5)/.398)**8,a=n<.088?.073+Math.sqrt(.088**2-n**2):.047,o=.137+.036*r+.043*(e-.5),s=.136+.046*(e-.5)+.011*r,c=Math.abs(t),l=Math.min(1,c/.77);return[e,c<.77?m.lerp(s,o,l**3):m.lerp(o,a,(c-.77)/.23),.5+Math.sign(t)*i*(l+.05*Math.sin((c-.77)*Math.PI/.23)*Math.max(0,(c-.77)/.23))]}let d=l(X(52,104,(e,t)=>u(.11+.78*e,2*t-1)),o),f=d.geometry.attributes.position,p=[];for(let e=0;e<f.count;e++){let t=f.getX(e),n=f.getY(e),r=.76*Math.exp(-((t-.59)**2/.055+(n-.163)**2/.0024))*(.62+Z(e)*.38);p.push(1-r,1-r,1-r)}d.geometry.setAttribute(`color`,new I(p,3)),d.material.vertexColors=!0,d.material.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <opaque_fragment>`,`
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec3 r=reflect(normalize(vViewPosition),normal);
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight+=vec3(.11,.145,.20)*edge*smoothstep(-.4,.75,n.y);
      outgoingLight+=vec3(.056,.026,.008)*smoothstep(.82,.99,r.x)*edge;
      #include <opaque_fragment>`)},t(.5,.081,.5,.75,.062,.27,s),n.push({center:[.5,.097,.5],half:[.38,.052,.15]});function h(e,t){let n=Math.sin(Math.PI*e);return[.273+.494*e,.145+.106*n**.82-.018*t*t,.5+t*(.138-.029*n)]}let g=l(X(16,24,(e,t)=>h(e,2*t-1)),2307136);g.material.transparent=!0,g.material.opacity=.32,g.material.depthWrite=!1,l(X(16,14,(e,t)=>h(.32+e*.32,2*t-1)),o),n.push({center:[.51,.241,.5],half:[.09,.014,.1]});for(let n of[-1,1]){l(X(3,34,(e,t)=>h(e,n*(.92+.08*t))),o);for(let e of[.33,.64]){let[r,i,a]=h(e,n);t(r,(i+.14)/2,a+n*.014,.013,i-.135,.012,s).rotation.x=-n*.32}t(.5,.057,.5+.148*n,.345,.028,.022,s),t(.5,.068,.5+.161*n,.348,.004,.004,4606287);for(let e of[.37,.62])t(e,.102,.5+.155*n,.002,.071,.003,s).rotation.z=.15;t(.566,.133,.5+.15*n,.033,.005,.008,10528169),e(new c(.02,12,8),o,.382,.17,.5+.166*n).scale.set(1,.52,1.36);for(let a of[.255,.745]){let o=.5+.153*n;e(new L(.062,.017,12,48),1118741,a,.079,o).scale.z=1.6,e(new i(.051,.051,.035,36),2697776,a,.079,o).rotation.x=Math.PI/2,e(new i(.012,.012,.044,16),6973538,a,.079,o).rotation.x=Math.PI/2,e(new L(.056,.0014,6,40),3617849,a,.079,o+.025*n),e(new L(.047,.003,6,40),11709597,a,.079,o+.019*n);for(let e=0;e<10;e++){let r=e*Math.PI/5;t(a+.025*Math.cos(r),.079+.025*Math.sin(r),o+.019*n,.042,.005,.004,9672087).rotation.z=r+.18}r(a,.098,.5+n*.187,.054,.87)}a.push({center:[.55,.034,.5+n*.159],half:[.09,.009,.028],power:.61}),r(.873,.089,.5+n*.13,.066,.96),t(.818,.2,.5+n*.103,.016,.095,.009,s).rotation.z=-.23,t(.83,.249,.5+n*.194,.074,.025,.005,s).rotation.z=.13,t(.5,.001,.5+n*.35,3,.001,.012,9670270);for(let t of[-.012,.012])e(new i(.01,.01,.036,16),s,.887,.061,.5+n*.094+t).rotation.z=Math.PI/2}l(X(20,6,(e,t)=>[.79+.08*e,.243+.012*e*e+.006*(2*t-1)**2,.306+.388*t]),s),n.push({center:[.83,.247,.5],half:[.04,.011,.19]}),t(.879,.098,.5,.021,.098,.28,o),t(.892,.116,.5,.008,.035,.272,s),t(.893,.078,.5,.008,.028,.071,1447705),t(.898,.078,.5,.004,.021,.063,8749428);for(let e=0;e<7;e++)t(.901,.078,.478+e*.007,.003,.012,.003,s);for(let e of[-1,1])for(let n=0;n<3;n++)t(.897,.117,.5+e*(.067+n*.025),.005,.012,.018,8719620).material.emissive.set(13505285);for(let e=-5;e<=5;e++)t(.89,.042,.5+.023*e,.045,.02,.004,s);r(.469,.182,.5,.108),r(.616,.207,.578,.119),r(.608,.21,.428,.11);for(let e=0;e<3;e++)t(.5,.13+e*.038,.018,5,.036,.018,7500667).rotation.x=(e===1?1:-1)*.43;for(let e=-5;e<7;e++)t(.3*e,.105,-.003,.026,.21,.03,4670528)}function be({box:e,obstacles:t,sources:n}){let r=7816754,i=13022105,a=[.318,.5,.682],o=[[.318,.055,.17],[.5,.026,.186],[.318,.25,.367],[.5,.25,.367],[.682,.25,.367]];function s(n,i,a,o){let s=i-n,c=o-a;if(s<.001)return;let l=(n+i)/2;t.push({center:[l,(a+o)/2,.677],half:[s/2,c/2,.016]});for(let t=0;t<32;t++){let n=Math.max(a,t*.0129),i=Math.min(o,(t+1)*.0129);i>n&&(e(l,(i+n)/2,.677,s,i-n,.014,t%3?r:6832687).rotation.x=.062)}}for(let e of a){let t=e===a[0]?.22:e-.091,n=e===a[2]?.78:e+.091;s(t,e-.045,0,.412),s(e+.045,n,0,.412);let r=0;for(let[t,n,i]of o)e===t&&(s(e-.045,e+.045,r,n),r=i);s(e-.045,e+.045,r,.412)}for(let[t,n,i,a]of[[.316,.359,0,.412],[.449,.684,0,.412],[.359,.449,0,.25],[.359,.449,.367,.412]])e(.22,(i+a)/2,(t+n)/2,.025,a-i,n-t,r,!0);e(.78,.206,.5,.025,.412,.368,r,!0),e(.5,.206,.322,.56,.412,.022,r,!0),e(.5,.204,.5,.56,.026,.326,2299411,!0),e(.5,.408,.5,.56,.024,.326,2169882,!0),e(.5,.203,.494,.52,.396,.018,2169109);for(let t of[.22,.78]){for(let n of[.32,.68])e(t,.208,n,.019,.416,.019,i);for(let n=0;n<15;n++)e(t,.415+n*.009,.5,.014,.009,.392-n*.026,r);for(let n of[-1,1])e(t,.482,.5+n*.108,.028,.016,.278,i).rotation.x=n*.61;for(let n=0;n<7;n++)e(t-.012,.439+n*.007,.5,.01,.005,.067,2630178)}function c(t,n,r,a,o,s=!1){function c(i,o,s,c,l,u,d){a?e(t-s,n+o,r+i,u,l,c,d):e(t+i,n+o,r+s,c,l,u,d)}let l=s?.08:.059;o||c(0,0,.002,.091,2*l,.01,594715);for(let e of[-1,1])c(e*.049,0,.008,.01,2*l+.017,.019,i),c(0,e*l,.009,.108,.008,.022,i);s||(c(0,0,.012,.005,2*l,.009,3154200),c(0,.01,.013,.094,.005,.01,3154200),c(0,-l-.006,.014,.116,.008,.031,i))}for(let e of a)c(e,.106,.687,!1,e!==.682,e===.5),c(e,.308,.687,!1,!0);for(let e of[.404,.59])for(let t of[.106,.308])c(.204,t,e,!0,t>.2&&e===.404);e(.5,.014,.774,.464,.028,.209,r);for(let[e,t,r]of o)n.push({center:[e,t+.46*(r-t),t>.2?.648:.64],half:[.044,.4*(r-t),.044],power:t>.2?1:e===.5?.96:.77,jet:[(.5-e)*.88,t>.2?.72:1]});n.push({center:[.253,.307,.404],half:[.042,.05,.04],power:.047,smoke:.93,jet:[-.88,0]});for(let n of[-1,1]){let a=e(.5,.476,.5+n*.114,.66,.022,.286,2697003);a.rotation.x=n*.61,t.push(a),e(.5,.396,.5+n*.229,.679,.02,.019,i),e(.5+n*.202,.108,.83,.016,.216,.016,i),e(.5+n*.202,.051,.83,.027,.063,.027,r),e(.5+n*.202,.184,.83,.03,.021,.03,i),e(.5+n*.145,.085,.83,.116,.007,.012,i);for(let t=0;t<7;t++)e(.5+n*(.095+t*.016),.056,.83,.005,.055,.005,i);for(let t=0;t<13;t++){e(.5,.564-t*.0129,.5+n*(.01+t*.0184),.668,.008,.028,3681840).rotation.x=n*.61;for(let r=0;r<16;r++){let i=Z(t*16+r)>.54?3616304:3156267;e(.187+.04*r+t%2*.015,.569-t*.0129,.5+n*(.01+t*.0184),.039,.005,.024,i).rotation.x=n*.61}}}let l=e(.5,.21,.771,.479,.017,.202,r);l.rotation.x=.12,t.push(l),e(.5,.198,.867,.483,.015,.016,i),e(.5,.01,.897,.162,.02,.052,r),e(.339,.544,.444,.06,.153,.056,6370086),e(.339,.619,.444,.071,.016,.068,4206119)}function xe(){let e=new T;return e.setAttribute(`position`,new I([0,0,0,-.35,.4,-.14,-.27,.75,-.09,.06,1.15,.06,.29,.69,-.1,.38,.31,-.14,0,.52,.06],3)),e.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]),e.computeVertexNormals(),e}function Se(){let e=[],t=[];for(let n=0;n<32;n++){let r=n*2.39996,i=Math.sqrt((n+.5)/32),a=Math.cos(r)*i,o=Math.sin(r)*i,s=.42-.93*i*i+.67*Z(n+93),c=r+Z(n+17)*2.1,l=Math.cos(c)*.32,u=Math.sin(c)*.32,d=.51*Z(n+41)-.19,f=e.length/3;e.push(a-l,s-d,o-u,a+u*.73,s+.17,o-l*.73,a+l,s+d,o+u,a-u*.73,s-.13,o+l*.73),t.push(f,f+1,f+2,f,f+2,f+3)}let n=new T;return n.setAttribute(`position`,new I(e,3)),n.setIndex(t),n.computeVertexNormals(),n}function Ce({scene:e,mesh:t,rand:n}){let r=new d(Se(),new F({roughness:1,side:2,shadowSide:0}),6448),a=new v,o=new j;for(let e=0;e<52;e++){let s=n()*7-3,c=-n()*2.2-.15,l=.17+n()**1.6*.81;t(new i(.003,l*.021,l,7),2366748,s,l*.5,c);for(let u=0;u<4;u++){let d=n()-.5,f=n()-.5;t(new i(.001,.007,l*.51,6),2564127,s+l*d*.24,l*.63,c+l*f*.24).rotation.set(f,0,-d);for(let t=0;t<31;t++){let i=n()*.21*l,p=n()*6.28,m=l*(.035+.068*n());a.position.set(s+l*.5*d+Math.cos(p)*i,l*(.72+.36*n())-i*.43,c+l*.5*f+Math.sin(p)*i),a.rotation.set(n(),n(),n()),a.scale.set(m,m*.85,m*1.1),a.updateMatrix();let h=e*124+u*31+t;r.setMatrixAt(h,a.matrix),r.setColorAt(h,o.setHSL(.19+.1*n(),.22,.012+.036*n()))}}}r.userData.distant=!0,e.add(r);let s=new d(r.geometry,r.material,1300);for(let e=0;e<s.count;e++){let t=n()*8-3.5,r=.023+n()**2*.082;a.position.set(t,r*.32,-.23-1.6*n()),a.scale.set(r*1.45,r*.91,r),a.rotation.set(n(),n(),n()),a.updateMatrix(),s.setMatrixAt(e,a.matrix),s.setColorAt(e,o.setHSL(.16+.16*n(),.32,.014+.03*n()))}s.userData.distant=!0,e.add(s)}function we({scene:e,mesh:t,rand:n}){let r=new N;r.position.set(.5,0,.5),e.add(r);let i=[],a=[],o=[];function s(e,t,n,r){let s=t.clone().sub(e).normalize(),c=new l(0,0,1).cross(s).normalize(),u=s.clone().cross(c),d=n>.012?24:7,f=i.length/3;for(let l=0;l<=4;l++)for(let p=0;p<d;p++){let m=p*2*Math.PI/d,h=l/4,g=Z(p+f),_=(n+(r-n)*h)*(.87+.25*g+.08*Math.sin(p+l)),v=e.clone().lerp(t,h).addScaledVector(s,(h-.5)*n*.58);v.addScaledVector(c,_*Math.cos(m)).addScaledVector(u,_*Math.sin(m)),i.push(v.x,v.y,v.z);let y=.021+.046*g;if(a.push(y,y*.54,y*.34),l){let e=f+l*d+p,t=f+l*d+(p+1)%d;o.push(e-d,t-d,e,e,t-d,t)}}}let c=new d(xe(),new F({side:2,roughness:.92}),9072);e.add(c);let u=[{position:[.014,.061,.031],radius:.056,temperature:2},{position:[.018,.151,.02],threshold:.47,radius:.046},{position:[.049,.239,.032],threshold:.32,radius:.046},{position:[.12,.29,.019],threshold:.23,radius:.044},{position:[.19,.35,.01],threshold:.18,radius:.043}],f=[],p=new v,m=new j,h=new l(0,0,0),g=new l(.012,.18,0),_=new l(-.011,.092,.008);s(h,_,.039,.025),s(_,g,.026,.021);let y=[g,new l(-.019,.257,.012),new l(.006,.345,-.019),new l(.018,.406,0)];for(let e=0;e<3;e++)s(y[e],y[e+1],.022-.005*e,.017-.005*e);for(let e=0;e<7;e++){let t=e*2.4;s(new l(.078*Math.sin(t),.002,.073*Math.cos(t)),new l(0,.071,0),.005,.023)}for(let e=0;e<14;e++){let t=e*2.4,i=.235-.012*e,a=new l(i*.41*Math.cos(t),.235+.013*e,i*.37*Math.sin(t)),o=y[Math.floor(e/5)].clone().lerp(y[Math.floor(e/5)+1],e%5*.18),c=o.clone().lerp(a,.48);c.z+=.021*Math.sin(t*4),c.y+=.012,s(o,c,.014,.011),s(c,a,.011,.008);for(let e=0;e<3;e++){let o=t+(e-1)*.39,c=new l(i*.76*Math.cos(o),a.y+.062+n()*.054,i*.79*Math.sin(o));s(a,c,.008,.004);for(let e=0;e<3;e++){let t=o+.63*(e-1),i=c.clone().add(new l(.068*Math.cos(t),.012+.069*n(),.068*Math.sin(t)));s(c,i,.004,.001),u.push({position:i.toArray(),radius:.039+.014*n(),threshold:1.06+n(),temperature:0,fuel:16});for(let e=0;e<3;e++){let e=i.clone().add(new l((n()-.5)*.084,n()*.047,(n()-.5)*.079));s(i,e,.0016,45e-5);for(let t=0;t<24;t++){let t=e.clone().lerp(i,n()*.8).add(r.position);t.x+=(n()-.5)*.084,t.y+=(n()-.5)*.068,t.z+=(n()-.5)*.085,f.push({pos:t,site:u.length-1,phase:n()*6.28,size:.009+n()*.016,drop:n()*56+1})}}}}}let b=new T;b.setAttribute(`position`,new I(i,3)),b.setAttribute(`color`,new I(a,3)),b.setIndex(o),b.computeVertexNormals(),r.add(new k(b,new F({vertexColors:!0,roughness:1})));let x=oe(r,u,{reach:.15});function S(e){for(let t=0;t<f.length;t++){let{pos:n,site:r,phase:i,size:a,drop:o}=f[t],s=x.points[r],l=s.initialFuel-s.fuel,u=Math.max(0,l-o),d=Math.min(1,l*.48);p.position.copy(n),p.position.x+=u*.029+.086*Math.min(u,1)*Math.sin(i+u*4),p.position.y=Math.max(.006,n.y+(.22+.19*Math.sin(i))*u-.29*u*u),p.position.z+=.02*Math.min(1,u)*Math.cos(i+u*6),p.rotation.set(i+u*4,i*7+Math.sin(i+e*2)*.13,i*13+u*3),p.scale.setScalar(a*(1-.49*d)*Math.max(1e-4,1-.75*Math.min(1,u*4)-Math.max(0,u-1.25))),p.updateMatrix(),c.setMatrixAt(t,p.matrix),c.setColorAt(t,m.setHSL(.22-.16*d,.44,(.05+.021*Math.sin(i))*(1-.93*d)))}c.instanceMatrix.needsUpdate=!0,c.instanceColor.needsUpdate=!0}return S(0),{spread:x,animate:S}}function Te(e,t){let n=[];e.updateMatrixWorld(),e.traverse(e=>{e!==t&&e.geometry?.type===`BoxGeometry`&&e.material.emissive.getHex()===0&&n.push(e)});let r=new d(new C,new F({roughness:.78}),n.length),i=new l,a=new D;n.forEach((e,t)=>{let{width:n,height:o,depth:s}=e.geometry.parameters;r.setMatrixAt(t,a.copy(e.matrixWorld).scale(i.set(n,o,s))),r.setColorAt(t,e.material.color),e.removeFromParent(),e.geometry.dispose(),e.material.dispose()}),e.add(r)}async function Ee(){let n=new URLSearchParams(location.search),r=[`vehicle`,`house`,`tree`].includes(n.get(`fluid`))?n.get(`fluid`):`vehicle`,i=Object.hasOwn(ue,n.get(`quality`))?n.get(`quality`):`low`,a=new t({preserveDrawingBuffer:n.has(`manual`)});document.body.innerHTML=`<nav class="flow"><a class="source" href="https://github.com/maxliebscher/FireyJS" title="FireyJS on GitHub" aria-label="FireyJS on GitHub">FireyJS`+e(`github`)+`</a></nav>`,document.body.append(a.domElement);let s=document.querySelector(`nav`);for(let e of[`vehicle`,`house`,`tree`,`low`,`medium`,`high`,`lab`]){let t=e in ue;s.innerHTML+=`<a aria-current="`+(e===i||e===r)+`" href="`+(e===`lab`?`?`:`?fluid=`+(t?r:e)+`&quality=`+(t?e:i)+(n.has(`compile`)?`&compile`:``)+(n.has(`bench`)?`&bench=`+encodeURIComponent(n.get(`bench`)):``))+`">`+e+`</a>`}let u=document.createElement(`pre`);u.style.cssText=`position:fixed;top:8px;left:8px;background:#100b09db;padding:10px;max-height:70vh;overflow:auto`,document.body.append(u);let d=a.getContext().getExtension(`KHR_parallel_shader_compile`);u.textContent=d?`Compiling in parallel…`:`Preparing fire…`;let f=()=>new Promise(e=>requestAnimationFrame(e));await f(),await f();let p=n.has(`compile`)?R(a,d):null,h=new w,g=new E(36,1,.02,30),_=r===`vehicle`,v=r===`tree`;h.background=new j(_?857895:1056565),h.fog=new re(h.background,.137),h.add(new y(12507903,2237745,.46));let b=new te(11324159,.69);b.position.set(-2,3,-2),h.add(b);let x=new O(24,1,1280,1),ee=x.attributes.position;for(let e=0;e<=1280;e++)ee.setY(e,.33+.13*Math.sin(e*.03125)+.078*Math.cos(e*.104)+.028*Math.sin(e*1.72)+.023*Math.cos(e*13.4));let T=new k(x,new S({color:_?923430:1318969,fog:!1}));T.position.z=-4,h.add(T);let D=47,ne=()=>(D=Math.imul(D,1664525)+1013904223>>>0)/4294967296,A=[],M=[];function N(e,t,n,r,i,a=.78){let o=new k(e,new F({color:t,roughness:a}));return o.position.set(n,r,i),h.add(o),o}function P(e,t,n,r,i,a,o,s=!1){return s&&M.push({center:[e,t,n],half:[r/2,i/2,a/2]}),N(new C(r,i,a),o,e,t,n)}function ie(e,t,n,r,i=1,a=0){A.push({center:[e,t,n],radius:r,power:i,smoke:a})}let I=P(.5,-.025,.5,20,.05,20,_?2237998:2630940);I.material.roughness=_?.32:.93,_||(I.material.onBeforeCompile=e=>{e.vertexShader=`varying vec3 soil;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
soil=(modelMatrix*vec4(position,1.)).xyz;`),e.fragmentShader=`varying vec3 soil;
`+e.fragmentShader.replace(`#include <opaque_fragment>`,`
        float grit=fract(sin(dot(floor(soil.xz*410.),vec2(67.3,25.1)))*4178.);
        outgoingLight*=.66+.48*grit+.18*sin(soil.x*27.+sin(soil.z*18.));
        #include <opaque_fragment>`)});let L={scene:h,mesh:N,box:P,obstacles:M,sources:A,ignite:ie,rand:ne};Ce(L);let ae=N(new c(12,32,16),0,0,0,0);ae.material=new o({side:1,vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 dir; void main(){
      gl_FragColor=vec4(mix(${_?`vec3(.024,.043,.074)`:`vec3(.055,.105,.174)`},${_?`vec3(.002,.005,.018)`:`vec3(.004,.011,.036)`},smoothstep(-.075,.26,normalize(dir).y)),1.);
    }`});let oe,le;_?ye(L):v?{spread:oe,animate:le}=we(L):be(L);let H=new l(0,0,r===`house`?.19:0),U=e=>({...e,center:[e.center[0],e.center[1],e.center[2]-H.z]}),W=he(a,{quality:i,origin:H,sources:A.map(U),obstacles:M.map(e=>e.isMesh?e:U(e)),spread:oe,seed:_?3.5:1,ignitionDuration:_?1.54:v?.48:1.04,cooling:v?.087:r===`house`?.032:.055,wind:new l(.028,0,0),gusts:_?.42:.235});Te(h,I);let G=Y(a,W,{origin:H,smokeHeight:_?.415:v?.78:.66});h.add(W.light),W.light.position.set(.49,v?.37:.265,_?.62:.79),g.position.set(_?1.32:v?-.24:-.145,_?.365:.445,_?1.82:v?1.99:2.24),g.lookAt(.5,_?.204:v?.387:.442,.5);function de(){let e=+n.get(`width`)||innerWidth,t=+n.get(`height`)||innerHeight;a.setSize(e,t),g.aspect=e/t,g.updateProjectionMatrix()}de(),onresize=de;let fe=_?ce(a,I,g,h,G):null,pe=z(a,h,W,G,r,I),me=B(h,ne,oe?.points??A),K=0;function q(e){K+=e*V,W.update(e*V),G.growth=.08+.92*m.smoothstep(K,0,_?1.65:v?.65:1.3),le?.(K),pe(K),me(K),fe?.(),a.shadowMap.autoUpdate=!_,G.render(h,g,_),a.shadowMap.autoUpdate=!0}let J=performance.now();u.textContent=`Preparing `+r+` · `+i+`…`,await f(),await Promise.all([W.compile(),G.compile(h,g,_)]),q(0);let ge=p?await p():[];if(!p)u.remove();else{u.textContent=d?`KHR parallel compilation`:`Synchronous link checks`;for(let e of ge)u.textContent+=`
`+e.name+` `+(e.linked?e.ms.toFixed(1)+` ms`:`failed`);u.textContent+=`
First draw submitted in `+(performance.now()-J).toFixed(1)+` ms`}if(window.fluid={draw:q,fire:W,r:a,scene:h,camera:g,timings:ge},document.body.dataset.ready=`true`,n.has(`bench`)){let e=document.createElement(`span`);e.textContent=`Measuring…`,s.append(e),await f();let t=Number(n.get(`bench`)),{label:r,wall:i,gpu:o,iterations:c}=await se(a,q,Number.isInteger(t)&&t>0?Math.min(t,120):20),l=[W.n,W.h,W.n];e.textContent=r+` · grid `+l.join(`×`)+` · `+a.domElement.width+`×`+a.domElement.height+` · `+c+` frames · `+i.toFixed(2)+` ms/frame · GPU `+(o===null?`unmeasured`:o.toFixed(2)+` ms/frame`),window.fluid.measurement={label:r,wall:i,gpu:o,iterations:c,grid:l}}else if(!n.has(`manual`)){let e=performance.now(),t=!1,n=document.createElement(`button`),r=document.createElement(`button`);n.textContent=`Pause`,r.textContent=`Restart`;for(let e of[n,r])s.append(e);n.onclick=()=>{t=!t,n.textContent=t?`Play`:`Pause`},r.onclick=()=>{K=0,W.reset(),q(0)},a.setAnimationLoop(n=>{t||q(Math.min(.067,Math.max(0,(n-e)/1e3))/V),e=n})}}export{Ee as launch};