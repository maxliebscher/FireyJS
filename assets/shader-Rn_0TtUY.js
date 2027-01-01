const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./three.webgpu-H5aKrF68.js","./three.core-BkCwB-2w.js","./three.webgpu-JlT9n-Db.js","./three.tsl-BvevHEOR.js"])))=>i.map(i=>d[i]);
import{t as e}from"./preload-helper-HclGiUj8.js";import{Co as t,Fs as n,Is as r,Yr as i,ai as a}from"./three.core-BkCwB-2w.js";var o=Math.PI*2,s=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),c=(e,t,n)=>e+(t-e)*n;function l(e,t,n){let r=s((n-e)/(t-e));return r*r*(3-2*r)}function u(e){let t=Math.imul(e^e>>>15,e|1);return t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function d(e){let t=e>>>0;return()=>(t=t+1831565813|0,u(t))}function f(e,t,n=-1/0,r=1/0){if(!Number.isFinite(e)||e<n||e>r)throw RangeError(`Invalid `+t);return e}function p(e,t,n){if(!Object.hasOwn(t,e))throw RangeError(`Unknown `+n+` "`+e+`"`);return e}function m(e,t,n){if(e?.length!==t)throw TypeError(n+` requires `+t+` components`);for(let r=0;r<t;r++)f(e[r],n);return e}function h(e,t){for(let n=1;n<e.length;n++){let r=e[n],i=n-1;for(;i>=0&&e[i][t]<r[t];)e[i+1]=e[i],i--;e[i+1]=r}}function g(e,t){let n=d(t),r=Float32Array.from({length:e*e},n),i=(t,n)=>r[(t&e-1)+(n&e-1)*e];return(e,t)=>{let n=Math.floor(e),r=Math.floor(t),a=l(0,1,e-n),o=l(0,1,t-r);return c(c(i(n,r),i(n+1,r),a),c(i(n,r+1),i(n+1,r+1),a),o)}}var _=e=>Math.abs(e)<1e-5?1:Math.sin(e)/e;function v(e,t,n){let r=e-.5*t;return 1+.17*_(.917*t)*Math.sin(1.834*r+n)+.093*_(2.07*t)*Math.sin(4.14*r+.58*n)}function y(e=!1){let t=new Float64Array(256),n=new Float64Array(256),r=new Float64Array(256),i=new Float64Array(256),a=new Float64Array(256),o={x:0,z:0},s=0,c=0,l=0,u=0,d=0;function f(o,f,p){if(o<l||!s||o===0||e&&l===0)c=s=1,t[1]=o,n[1]=f,r[1]=p,i[1]=a[1]=0;else if(n[c]!==f||r[c]!==p){let e=c;(o>t[e]||s===1)&&(c=e+1&255,s=Math.min(256,s+1),i[c]=i[e]+(o-t[e])*n[e],a[c]=a[e]+(o-t[e])*r[e]),t[c]=o,n[c]=f,r[c]=p}l=o,u=i[c]+(o-t[c])*n[c],d=a[c]+(o-t[c])*r[c]}function p(e){let f=l-e;if(s<=1||f>=t[c]||e<1e-6)o.x=n[c],o.z=r[c];else{let p=c-s+1,m=c;for(;p+1<m;){let e=p+m>>1;t[e&255]>f?m=e:p=e}let h=p&255;if(t[h+1&255]===l)return o.x=n[h],o.z=r[h],o;o.x=(u-i[h]-(f-t[h])*n[h])/e,o.z=(d-a[h]-(f-t[h])*r[h])/e}return o}return{begin:f,over:p}}function b(e,t,n,r,i,a=!1){let o=[`localPos`,`detail`,...Object.keys(n)];if(!i){let n=o.map(e=>`vec4 `+e);return r&&n.push(`sampler`+r+` fieldMap`),a&&n.push(`sampler3D fuelMap`),`vec4 `+e+`(`+n+`){
`+t.replaceAll(`fuelAt(`,`textureLod(fuelMap,`).replaceAll(`fieldAt(`,`textureLod(fieldMap,`).replaceAll(`atan2(`,`atan(`)+`
}`}let s=o.map(e=>e+`:vec4f`);r&&s.push(`fieldMap:texture_`+r.toLowerCase()+`<f32>`,`fieldSampler:sampler`),a&&s.push(`fuelMap:texture_3d<f32>`,`fuelSampler:sampler`);let c={float:`f32`,vec2:`vec2f`,vec3:`vec3f`,vec4:`vec4f`},l=t.replaceAll(`for(int `,`for(var `).replaceAll(`float(i)`,`f32(i)`).replace(/\b(float|vec[234])\s+(\w+)\s*=/g,(e,t,n)=>`var `+n+`:`+c[t]+` =`).replace(/\b(vec[234])\(/g,(e,t)=>c[t]+`(`).replaceAll(`fuelAt(`,`textureSampleLevel(fuelMap,fuelSampler,`).replaceAll(`fieldAt(`,`textureSampleLevel(fieldMap,fieldSampler,`).replaceAll(`dFdx(`,`dpdx(`).replaceAll(`dFdy(`,`dpdy(`).replaceAll(`inversesqrt(`,`inverseSqrt(`);return`fn `+e+`(`+s+`) -> vec4f {
`+l+`
}`}async function x(t,o,s,c,l,u){let d=new r,f={fyViewer:d,...u},p=Object.keys(f),m=!!o?.backend?.isWebGPUBackend,h=b(c,l,f,null,m),g;if(o?.isWebGPURenderer){let[{MeshPhysicalNodeMaterial:n},r]=await Promise.all([e(()=>import(`./three.webgpu-H5aKrF68.js`),__vite__mapDeps([0,1,2]),import.meta.url),e(()=>import(`./three.tsl-BvevHEOR.js`),__vite__mapDeps([3,2,1]),import.meta.url)]);g=t.own(new n(s));let{positionLocal:i,normalLocal:a,materialEmissive:o,vec4:c,uniform:l,wgslFn:u,glslFn:d}=r,p=(m?u:d)(h)(c(i,1),c(a,0),...Object.values(f).map(e=>l(e)));g.emissiveNode=o.add(p.rgb)}else g=t.own(new a(s)),g.customProgramCacheKey=()=>c,g.onBeforeCompile=e=>{for(let[t,n]of Object.entries(f))e.uniforms[t]={value:n};let t=`varying vec3 fyPoint; varying vec3 fyNormal;
`;e.vertexShader=t+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
 fyPoint=position; fyNormal=normal;`),e.fragmentShader=t+`uniform vec4 `+p.join(`,`)+`;
`+h+`
`+e.fragmentShader.replace(`#include <emissivemap_fragment>`,`
          #include <emissivemap_fragment>
          totalEmissiveRadiance+=${c}(vec4(fyPoint,1.),vec4(fyNormal,0.),${p.join(`,`)}).rgb;
        `)};let _=new n,v=new i;function y(e,t,n){v.copy(this.matrixWorld).invert(),n.isOrthographicCamera?(n.getWorldDirection(_).negate(),_.transformDirection(v),d.set(_.x,_.y,_.z,0)):(_.setFromMatrixPosition(n.matrixWorld).applyMatrix4(v),d.set(_.x,_.y,_.z,1))}return{material:g,view:y}}var S=`
  float coverage=.0;
  if(fyLayers>.0){
    coverage=1.-pow(max(.0,1.-gl_FragColor.a),fyLayers);
    gl_FragColor.rgb*=coverage;
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if(fyLayers>.0){
    vec3 rgb=gl_FragColor.rgb;
    float peak=max(rgb.r,max(rgb.g,rgb.b));
    float cover=clamp(max(coverage,peak),.0000001,.992);
    float boost=fyLayers>1.0 ? 1.+.179*smoothstep(.21,.93,peak):1.;
    gl_FragColor=vec4(clamp(rgb/cover,.0,1.)*boost,1.-pow(1.-cover,1./fyLayers));
  }
`,C=`
#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
  uniform float logDepthBufFC;
#endif
  uniform mat4 projectionMatrix;
  void writeEyeDepth(float z){
    vec4 clip=projectionMatrix*vec4(0.,0.,-z,1.);
    float depth=clip.z/clip.w;
    #ifndef USE_REVERSED_DEPTH_BUFFER
      depth=.5*depth+.5;
    #endif
    #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
      if(isOrthographic==false)depth=log2(1.+z)*logDepthBufFC*.5;
    #endif
    gl_FragDepth=clamp(depth,0.,1.);
  }
`;function w({viewZToLogarithmicDepth:e,viewZToOrthographicDepth:t,select:n,cameraNear:r,cameraFar:i,cameraProjectionMatrix:a,vec4:o},s,c){if(s.logarithmicDepthBuffer)return n(a.element(2).element(3).equal(-1),e(c,r,i),t(c,r,i));let l=a.mul(o(0,0,c,1)),u=l.z.div(l.w);return(!s.backend?.isWebGPUBackend&&!s.reversedDepthBuffer?u.mul(.5).add(.5):u).clamp(0,1)}var T=`
#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
  vFragDepth=1.+gl_Position.w;
  vIsPerspective=float(projectionMatrix[2][3]==-1.);
#endif
`;async function E({renderer:n,name:r,uniforms:i,field:a,fuel:o,sceneDepth:s,nozzle:c=!1,display:l=!1,march:u,body:d,glVertex:f,nodeVertex:p,options:m={}}){let h=Object.keys(i),g={...i};c&&(g.fyNozzle=null),(s||u)&&(g.fyDepth=null);let _=e=>b(r+`Colour`,u.body,Object.fromEntries(u.keys.map(e=>[e,null])),null,e),v=a&&(a.isData3DTexture?`3D`:`2D`),y={name:r,transparent:!0,depthWrite:!1,side:2,fog:!1,...m},x;if(n?.isWebGPURenderer){let[{NodeMaterial:t},l]=await Promise.all([e(()=>import(`./three.webgpu-H5aKrF68.js`),__vite__mapDeps([0,1,2]),import.meta.url),e(()=>import(`./three.tsl-BvevHEOR.js`),__vite__mapDeps([3,2,1]),import.meta.url)]),f=!!n.backend?.isWebGPUBackend,m=b(r,d,g,v,f,!!o),S=Object.fromEntries(h.map(e=>[e,l.uniform(i[e],`vec4`)]));x=new t;let{point:C,detail:T,position:E,clip:D,viewDepth:O}=p(l,S),k=[l.varying(C),l.varying(T),...Object.values(S)];if(c&&k.push(l.varying(l.attribute(`fyLean`,`vec4`))),s||u){let e=s?l.textureLoad(s,l.screenCoordinate.xy,0).r:1;k.push(l.vec4(e,O?l.varying(O):l.positionView.z.negate(),u?l.screenCoordinate.xy:l.vec2(0)))}if(a){let e=v===`3D`?l.texture3D(a):l.texture(a);f?k.push(e,l.sampler(e)):k.push(e.convert(v===`3D`?`texture3D`:`texture`))}if(o){let e=l.texture3D(o);f?k.push(e,l.sampler(e)):k.push(e.convert(`texture3D`))}E&&(x.positionNode=E),D&&(x.vertexNode=D);let A=f?l.wgslFn:l.glslFn,j=A(m)(...k);u&&(j=j.toVar(),s||(x.depthNode=w(l,n,j.w.negate())),j=A(_(f))(j,j,...u.keys.map(e=>S[e]))),x.fragmentNode=j,Object.assign(x,y)}else{let e=h.map(e=>`uniform vec4 `+e+`;`).join(`
`)+`
varying vec4 vLocal, vDetail;
`+(c?`varying vec4 vNozzle;
`:``),n=b(r,d,g,v,!1,!!o),p=[`vLocal`,`vDetail`,...h],m=Object.fromEntries(h.map(e=>[e,{value:i[e]}]));l&&(m.fyLayers={value:0}),c&&p.push(`vNozzle`),s&&(m.fyOccluders={value:s}),(s||u)&&p.push(`vec4(${s?`texelFetch(fyOccluders,ivec2(gl_FragCoord.xy),0).r`:`1.`},vEyeZ,${u?`gl_FragCoord.xy`:`0.,0.`})`),a&&(m.fyField={value:a},p.push(`fyField`)),o&&(m.fyFuel={value:o},p.push(`fyFuel`));let w=e=>u?``:`#include <logdepthbuf_`+e+`>
`;x=new t({...y,uniforms:m,vertexShader:e+(s||u?`varying float vEyeZ;
`:``)+(u?f:w(`pars_vertex`)+f.trimEnd().slice(0,-1)+T+`}`),fragmentShader:w(`pars_fragment`)+e+(l?`uniform float fyLayers;
`:``)+(s||u?`varying float vEyeZ;
`:``)+(s?`uniform highp sampler2D fyOccluders;
`:``)+(a?`uniform highp sampler`+v+` fyField;
`:``)+(o?`uniform highp sampler3D fyFuel;
`:``)+n+(u?`
`+_(!1)+(s?``:C):``)+`
void main(){
 gl_FragColor = `+r+`(`+p+`);
`+(u?(s?``:`writeEyeDepth(gl_FragColor.w);
`)+`gl_FragColor = `+r+`Colour(`+[`gl_FragColor`,`gl_FragColor`,...u.keys]+`);
`:``)+(l?S:`#include <tonemapping_fragment>
#include <colorspace_fragment>
`)+w(`fragment`)+`}`})}return x.forceSinglePass=!0,x}export{p as a,c,d,u as f,y as g,m as h,o as i,f as l,h as m,E as n,s as o,l as p,x as r,v as s,b as t,g as u};