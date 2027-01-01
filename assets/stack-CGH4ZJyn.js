const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./three.webgpu-H5aKrF68.js","./three.core-BkCwB-2w.js","./three.webgpu-JlT9n-Db.js"])))=>i.map(i=>d[i]);
import"./modulepreload-polyfill-P2Xu9kJm.js";import{n as e}from"./three.module-lGqNQu4f.js";import{At as t,B as n,Fs as r,Ht as i,Is as a,Jr as o,Pn as s,Qt as c,R as l,So as u,V as d,Wt as f,Yi as p,Yr as m,Z as h,Zr as g,et as _,jn as v,ks as y,lo as b,oi as x}from"./three.core-BkCwB-2w.js";import{a as ee,c as te,d as ne,h as S,i as C,l as w,m as re,n as ie,o as ae}from"./shader-Rn_0TtUY.js";import{r as oe}from"./presets-CMpMYTkj.js";import{n as se}from"./ash-field-CmDwgsfz.js";import{t as ce}from"./preload-helper-HclGiUj8.js";function le({exit:e,lift:t,wind:n,updraft:r},i){let a=n+e;return{settle:2.3*i/e*n/(n+.35*e),slow:2*t*i/a+.05,spread:te(.17,.42,n/a)}}function ue(e,t,n,{settle:r,slow:i,spread:a},o={}){let{exit:s,wind:c,updraft:l}=t,u=Math.hypot(e,r),d=u-r,f=u>0?e/u:1,p=(1+e/i)**(-1/3),m=1.5*s*i*((1+e/i)*p-1);o.x=c*d,o.y=m+l*d,o.dx=c*f,o.dy=s*p+l*f;let h=a*m+.012*c*d;return o.growth=h*h/(h+.6*n),o.radius=n+o.growth,o}var de=(e,t)=>1.27*(t+1.24*e.growth)+.43*e.growth,T=(e,t,n)=>`
      l=1.0/sqrt(1.0+max(.0,exp2(${t}+.5)/2.3-.6*size)/(spread*1.5*leave*slow));
      later=slow*(1.0/(l*l*l)-1.0);
      turn=later/sqrt(later*later+settle*settle);
      float ${e}=floor(length(vec2(wind*turn,leave*l+fyAir.w*turn))*${n}*1024.0+.5)/1024.0*(age-fyTime.x);`,fe=(e,t)=>`
  float wind=fyAir.z;
  float leave=fyForm.x;
  float life=fyForm.z;
  float halfA=fyNozzle.x;
  float halfB=fyNozzle.y;
  float size=sqrt(halfA*halfB);
  float larger=max(halfA,halfB);
  float settle=2.3*size/leave*wind/(wind+.35*leave)+.0001;
  float slow=2.0*fyForm.y*size/(wind+leave)+.05;
  float spread=mix(.17,.42,wind/(wind+leave));
  // Ray in a frame with x downwind and z across.
  vec3 far=localPos.xyz-detail.xyz;
  vec3 back=fyEye.xyz;
  if(fyEye.w<.5){back=fyEye.xyz-localPos.xyz;}
  float ahead=max(length(back),.0001);
  vec3 step3=back/(-ahead);
  if(fyEye.w>.5){ahead=fyForm.w;}
  vec3 dir=vec3(step3.x*fyAir.x+step3.z*fyAir.y,step3.y,step3.z*fyAir.x-step3.x*fyAir.y);
  vec3 stop=vec3(far.x*fyAir.x+far.z*fyAir.y,far.y,far.z*fyAir.x-far.x*fyAir.y);
  vec3 start=stop-dir*ahead;
  vec3 sun=vec3(fySun.x*fyAir.x+fySun.z*fyAir.y,fySun.y,fySun.z*fyAir.x-fySun.x*fyAir.y);
  float hc=fyNozzle.z*fyAir.x+fyNozzle.w*fyAir.y;
  float hs=fyNozzle.w*fyAir.x-fyNozzle.z*fyAir.y;
  float lee=sqrt(halfA*halfA*hc*hc+halfB*halfB*hs*hs);
  // Eye depth per unit along the ray.
  float slope=fyDepth.y/ahead;
  if(fyEye.w>.5){slope=fySun.w;}
  float limit=ahead;
  if(fyClip.z>.5){
    float opaque=fyClip.x/(1.0-fyDepth.x*(1.0-fyClip.x/fyClip.y));
    if(fyEye.w>.5){opaque=mix(fyClip.x,fyClip.y,fyDepth.x);}
    limit=min(ahead,ahead-(fyDepth.y-opaque)/slope);
  }
  float root=sqrt(life*life+settle*settle);
  vec2 last=vec2(wind*life/root,leave*pow(1.0+life/slow,-.3333)+fyAir.w*life/root);
  vec2 plane=normalize(last/length(last)+vec2(.0,1.0001));
  float scatter=fySmoke.w;
  float toward=dot(dir,sun);
  float glow=mix(1.0,.55+.45*min(4.5,.51/pow(max(.02,1.49-1.4*toward),1.5)),.25+.6*scatter);
  float jitter=fract(52.9829189*fract(.06711056*fyDepth.z+.00583715*fyDepth.w));
  float t=max(.0,fyClip.w);
  float s=life*.3;
  float open=1.0;
  float light=.0;
  float sky=.0;
  float depthSum=.0;
  float inside=.0;
  float phase=detail.w;
  for(int i=0;i<${e};i++){
    if(t>=limit||open<.012){break;}
    vec3 p=start+dir*t;
    float h=dot(p.xy,plane);
    float l=1.0;
    float drift=.0;
    float climb=.0;
    vec2 way=vec2(.0,1.0);
    if(h<=.0){s=.0;}
    for(int j=0;j<4;j++){
      root=sqrt(s*s+settle*settle);
      l=pow(1.0+s/slow,-.3333333);
      drift=root-settle;
      climb=1.5*leave*slow*((1.0+s/slow)*l-1.0);
      way=vec2(wind*s/root,leave*l+fyAir.w*s/root);
      if(h>.0&&j<3){s=clamp(s+(h-dot(vec2(wind*drift,climb+fyAir.w*drift),plane))/dot(way,plane),.0,life);}
    }
    float speed=length(way);
    way=way/speed;
    float mixing=spread*climb+.012*wind*drift;
    float growth=mixing*mixing/(mixing+.6*size);
    float radius=size+growth;
    vec2 d=p.xy-vec2(wind*drift,climb+fyAir.w*drift);
    float along=dot(d,way);
    // Inside the mouth the relief keeps moving up at the speed of the outlet.
    float age=s;
    if(h<=.0){age=h/(leave*plane.y);along=p.y-leave*age;}
    // Slow meanders belong to the emission time and travel downwind.
    float sway=(.6*sin(fyBeat.x-fyBeat.z*s+phase*17.0)+.4*sin(fyBeat.y-fyBeat.w*s+phase*31.0))*growth;
    float swing=(.6*sin(fyBeat.y-fyBeat.w*s+phase*11.0)+.4*sin(fyBeat.x-fyBeat.z*s+phase*43.0))*growth;
    float n=d.x*(-way.y)+d.y*way.x-.24*sway;
    float z=p.z-.36*swing;
    // The stoker never feeds evenly. Fuller and thinner stretches follow
    // each other, and the plume bulges or necks with them.
    float full=.5*sin(fyBeat.y-fyBeat.w*s+phase*23.0)+.5*sin(1.0+fyBeat.x-fyBeat.z*s+phase*37.0);
    float neck=.5*sin(2.0+fyBeat.y-fyBeat.w*s+phase*53.0)-.5*sin(fyBeat.x-fyBeat.z*s+phase*29.0);
    // The oval of the mouth relaxes into a round section.
    float even=s/(2.0*slow+size/leave);
    even=even*even/(1.0+even*even);
    float axisA=mix(halfA,size,even)+growth*(1.0+.24*full);
    float axisB=mix(halfB,size,even)+growth*(1.0+.24*neck);
    vec2 c=vec2((z*hs-n*hc)/axisA,(n*hs+z*hc)/axisB);
    float r=length(c);
    // The first layers of dense smoke fill the picture. Tread softly there.
    float span=${t}*radius*(.5+1.7*(1.0-open))*(1.0+.012*float(i));
    float gap=sqrt(n*n+z*z)-1.27*(larger+1.24*growth);
    if(s>=life){gap=length(vec3(d,z))-1.27*(larger+1.24*growth);}
    if(r>1.27||s>=life){
      t+=max(span,.72*gap);
      inside=.0;
    }else{
      if(inside<.5){t+=span*(jitter-.5)*.85;inside=1.0;}
      p=start+dir*t;
      float scale=log2(2.3*radius);
      float level=floor(scale);
      float f=scale-level;
      float tile=exp2(-level);
      // Parcels carry the relief. It sinks through the section with age.
      float turn=.0;
      float later=.0;${T(`fineTurn`,`level-1.0`,`2.0*tile`)}${T(`midTurn`,`level`,`tile`)}${T(`wideTurn`,`level+1.0`,`.5*tile`)}
      vec3 q=vec3(along,n-.055*speed*age,z+.04*speed*age)*tile+vec3(phase*3.7,phase*7.3,phase*5.9);
      vec4 a=fieldAt(q*2.0+vec3(fineTurn,.0,.0),.0);
      vec4 b=fieldAt(q+vec3(midTurn+.37,.11,.73),.0);
      vec4 e=fieldAt(q*.5+vec3(wideTurn+.19,.61,.29),.0);
      float wa=.38*(1.0-f);
      float wb=mix(.62,.38,f);
      float we=.62*f;
      float bump=.5+1.45*((a.x*wa+b.x*wb+e.x*we)/(wa+wb+we)-.5);
      vec3 facet=(a.yzw-vec3(.5))*wa+(b.yzw-vec3(.5))*wb+(e.yzw-vec3(.5))*we;
      facet=facet*2.6/(wa+wb+we);
      float ripe=s*leave/size;
      ripe=ripe*ripe/(1.0+ripe*ripe);
      float fray=mix(.34,.86,ripe)*(1.0+.3*s/life);
      float body=1.0-r+(bump-.5)*fray+.13*(1.0-ripe);
      float dense=smoothstep(.0,mix(.18,.4,s*s/(s*s+16.0*slow*slow)),body);
      // No smoke below the rim, except where it folds down in the lee.
      dense=dense*smoothstep(-.1,.08,(p.y+max(.0,p.x-lee)*.8)/size);
      float old=s/life;
      float thin=pow(size*size*leave/(radius*radius*speed),fySmoke.y)*exp(-s*fySmoke.z);
      float mass=fySmoke.x*localPos.w/size*thin*(1.0-smoothstep(.35,1.0,old))*(1.0+.38*full);
      float amount=1.0-exp(-mass*dense*span);
      if(amount>.0002){
        // Way out of the section towards the sun and towards the sky.
        float sn=sun.y*way.x-sun.x*way.y;
        vec2 sc=vec2((sun.z*hs-sn*hc)/axisA,(sn*hs+sun.z*hc)/axisB);
        float qa=max(dot(sc,sc),.08/(radius*radius));
        float qb=dot(c,sc);
        float exitPath=(sqrt(max(.0,qb*qb+qa*(1.0-min(1.0,r*r))))-qb)/qa;
        float shade=mass*exitPath*(.35+.45*bump);
        float direct=mix(exp(-shade),.45*exp(-shade*.16)+.55*exp(-shade*.6),scatter);
        float solid=1.0-exp(-mass*radius*.9);
        float facing=facet.x*dot(sun.xy,way)+facet.y*sn+facet.z*sun.z;
        // Folds hold their own shade. Thin smoke is lit right through.
        float folds=clamp(.6+.95*facing+.75*(bump-.45),.04,1.9);
        direct=direct*mix(1.0,folds,solid*mix(.9,.62,scatter));
        float up=n*way.x/radius;
        float cover=exp(-mass*radius*max(.0,1.0-up)*mix(.5,.22,scatter));
        float above=(.42+.58*cover)*mix(1.0,clamp(.72+.42*(facet.y*way.x+facet.x*way.y)+.9*(bump-.5),.12,1.4),solid*.8);
        float share=open*amount;
        light+=share*direct*glow;
        sky+=share*above;
        depthSum+=share*t;
        open=open*(1.0-amount);
      }
      t+=span;
    }
  }
  float alpha=1.0-open;
  if(alpha<.002){return vec4(.0,.0,.0,fyDepth.y);}
  return vec4(light/alpha,sky/alpha,min(1.0,alpha*1.012),max(.0001,fyDepth.y-(ahead-depthSum/alpha)*slope));
`,pe=`
  vec4 r=localPos;
  vec3 air=mix(fyGround.rgb,fySky.rgb,clamp(r.y*1.25-.15,.0,1.0));
  return vec4(fyTint.rgb*(fyKey.rgb*r.x+air*r.y),r.z);
`,me=`
  attribute vec4 fyPort, fyLean;
  attribute float fyGain;
  void main(){
    vLocal=vec4(position,fyGain);
    vDetail=fyPort;
    vNozzle=fyLean;
    vec4 eye=modelViewMatrix*vec4(position,1.);
    vEyeZ=-eye.z;
    gl_Position=projectionMatrix*eye;
    // The hull may reach past the far plane. Its own depth is never used.
    gl_Position.z=.5*gl_Position.w;
  }`;function he({attribute:e,vec4:t,modelViewMatrix:n,cameraProjectionMatrix:r,positionGeometry:i}){let a=n.mul(t(i,1)),o=r.mul(a);return{point:t(i,e(`fyGain`,`float`)),detail:e(`fyPort`,`vec4`),clip:t(o.xy,o.w.mul(.5),o.w),viewDepth:a.z.negate()}}var ge={coal:{tint:4933443,depth:7,thinning:.8,clearing:0,scatter:.12,lift:1,exit:6},oil:{tint:7170664,depth:3,thinning:.9,clearing:0,scatter:.3,lift:1.1,exit:9},steam:{tint:16054008,depth:4.5,thinning:.7,clearing:7,scatter:1,lift:1.15,exit:7}};Object.freeze(Object.keys(ge));var _e={preview:[40,.3],balanced:[72,.17],high:[128,.095]},ve=20,E=210,ye=(e,t)=>e-t*Math.floor(e/t);function be(e){e.sort((e,t)=>e[0]-t[0]||e[1]-t[1]);let t=e=>{let t=[];for(let n of e){for(;t.length>1;){let[e,r]=t.slice(-2);if((r[0]-e[0])*(n[1]-e[1])-(r[1]-e[1])*(n[0]-e[0])>0)break;t.pop()}t.push(n)}return t.pop(),t};return[...t(e),...t(e.reverse())]}async function xe({renderer:e,stacks:t,kind:i=`coal`,wind:s=[3,0,0],exit:l,rise:u,life:f=45,density:p=1,tint:h,seed:y=1,quality:b=`balanced`,sceneDepth:x,sun:te=[.45,.72,.53],sunColor:ce=16773856,sunIntensity:T=3,skyColor:xe=12177382,groundColor:D=6117970,skyIntensity:O=1.5}={}){if(!Array.isArray(t)||!t.length)throw TypeError(`stacks requires at least one outlet`);let k=ge[ee(i,ge,`kind`)],[A,j]=_e[ee(b,oe,`quality`)];if(x&&!x.isDepthTexture)throw TypeError(`Expected an opaque scene DepthTexture`);w(y,`seed`);let M=ne(y*6151+17),N=t.map(e=>{S(e.position,3,`stack position`);let t=w(e.width??2,`stack width`,.01,200);return{at:[...e.position],a:t/2,b:w(e.depth??t,`stack depth`,.01,200)/2,heading:w(e.heading??0,`stack heading`),gain:w(e.strength??1,`stack strength`,0,4),phase:M()}}),P=N.length,F={exit:k.exit,lift:k.lift,life:45,density:1,sunIntensity:1,skyIntensity:1},I=[0,0,0],L=new r,R={tint:new _(k.tint),sun:new _,sky:new _,ground:new _},z=Object.fromEntries([`fyAir`,`fyTime`,`fyBeat`,`fyForm`,`fySmoke`,`fySun`,`fyEye`,`fyClip`,`fyKey`,`fySky`,`fyGround`,`fyTint`].map(e=>[e,new a])),{fyAir:B,fyTime:Se,fyBeat:V,fyForm:H,fySmoke:U,fySun:Ce,fyEye:we,fyClip:Te,fyKey:Ee,fySky:De,fyGround:Oe,fyTint:ke}=z,W=0,Ae=!1,G=new d,K=(e,t)=>{let r=new n(new Float32Array(P*E*e),e).setUsage(c);return G.setAttribute(t,r),r},je=K(3,`position`),Me=K(4,`fyPort`),Ne=K(4,`fyLean`),Pe=K(1,`fyGain`),q=[];for(let e=0;e<105;e++){let t=(e+1)%105,n=2*e,r=2*t;q.push(n,r,r+1,n,r+1,n+1),e>1&&q.push(0,2*e,2*e-2,1,2*e-1,2*e+1)}let Fe=new n(new Uint32Array(P*q.length),1).setUsage(c);G.setIndex(Fe),N.forEach(({at:e,a:t,b:n,heading:r,gain:i,phase:a},o)=>{let s=Math.cos(r),c=Math.sin(r);for(let r=o*E;r<(o+1)*E;r++)Me.setXYZW(r,...e,a),Ne.setXYZW(r,t,n,s,c),Pe.setX(r,i)});let J=N.map((e,t)=>({i:t,d:0})),Ie=new Int32Array(P).fill(-1);function Le(){let e=!1;for(let t=0;t<P;t++){let n=J[t].i;if(Ie[t]!==n){Ie[t]=n,e=!0;for(let e=0;e<q.length;e++)Fe.array[t*q.length+e]=q[e]+n*E}}e&&(Fe.needsUpdate=!0)}Le();function Re(){let[e,t,n,r]=B.toArray(),i={wind:n,updraft:r,exit:F.exit,lift:F.lift};N.forEach(({at:n,a:r,b:a},o)=>{let s=Math.sqrt(r*a),c=Math.max(r,a),l=le(i,s),u=[],d=[];for(let e=0;e<=ve;e++){let t=ue(F.life*(e/ve)**2,i,s,l),n=1.1*de(t,c);d.push([t.x,t.y,n]);for(let e=0;e<8;e++){let r=C*(e+.5)/8;u.push([t.x+1.083*n*Math.cos(r),t.y+1.083*n*Math.sin(r)])}}let[f,p,m]=d[0],[h,g,_]=d.at(-1),v=Math.max(1e-6,Math.hypot(h-f,g-p)),y=(h-f)/v,b=(g-p)/v,x=ae((_-m)/v,0,.8),ee=Math.hypot(1,x),te=Math.max(...d.map(([e,t,n])=>n*ee-x*((e-f)*y+(t-p)*b))),ne=be(u);for(let r=0;r<105;r++){let[i,a]=ne[Math.min(r,ne.length-1)],s=Math.max(.01,te+x*((i-f)*y+(a-p)*b));for(let c of[0,1]){let l=c?s:-s;je.setXYZ(o*E+2*r+c,n[0]+i*e-l*t,n[1]+a,n[2]+i*t+l*e)}}}),G.computeBoundingSphere(),je.needsUpdate=!0}function ze(e={}){let t={...F};if(e.exit!=null&&(t.exit=w(e.exit,`exit`,.2,100)),e.rise!=null&&(t.lift=k.lift*w(e.rise,`rise`,0,10)),e.life!=null&&(t.life=w(e.life,`life`,1,600)),e.density!=null&&(t.density=w(e.density,`density`,0,4)),e.sunIntensity!=null&&(t.sunIntensity=w(e.sunIntensity,`sunIntensity`,0)),e.skyIntensity!=null&&(t.skyIntensity=w(e.skyIntensity,`skyIntensity`,0)),e.wind!=null){let[t,n,r]=S(e.wind,3,`wind`);if(n<0&&-n>4*Math.hypot(t,r))throw RangeError(`Invalid wind`)}if(e.sun!=null&&Math.hypot(...S(e.sun,3,`sun`))<1e-6)throw RangeError(`Invalid sun`);let n=e.wind!=null||t.exit!==F.exit||t.lift!==F.lift||t.life!==F.life;if(Object.assign(F,t),e.wind!=null)for(let t=0;t<3;t++)I[t]=e.wind[t];e.sun!=null&&L.set(...e.sun).normalize();for(let[t,n]of[[`tint`,`tint`],[`sunColor`,`sun`],[`skyColor`,`sky`],[`groundColor`,`ground`]])e[t]!=null&&R[n].set(e[t]);let{sun:r,sky:i,ground:a,tint:o}=R,s=F.sunIntensity/Math.PI,c=F.skyIntensity/Math.PI;if(Ee.set(r.r*s,r.g*s,r.b*s,0),De.set(i.r*c,i.g*c,i.b*c,0),Oe.set(a.r*c,a.g*c,a.b*c,0),ke.set(o.r,o.g,o.b,0),U.set(F.density*k.depth/2,k.thinning,k.clearing?1/k.clearing:0,k.scatter),H.set(F.exit,F.lift,F.life,H.w),n){let e=Math.hypot(I[0],I[2]);B.set(e>1e-6?I[0]/e:1,e>1e-6?I[2]/e:0,e,I[1]),Re(),H.w=2.2*G.boundingSphere.radius,Be()}Y.visible=F.density>0}function Be(){Se.x=ye(W,1024);let e=C*Math.hypot(B.z,.35*F.exit)/(26*Ve);V.set(ye(W*e,C),ye(W*e*2.37,C),e,e*2.37)}let Ve=N.reduce((e,t)=>e+Math.sqrt(t.a*t.b),0)/P+.6,He=se(),Ue;try{Ue=await ie({renderer:e,name:`fyStack`,uniforms:z,field:He,sceneDepth:x,nozzle:!0,march:{body:pe,keys:[`fyKey`,`fySky`,`fyGround`,`fyTint`]},body:fe(A,j),glVertex:me,nodeVertex:he,options:{side:1,depthTest:!x}})}catch(e){throw He.dispose(),G.dispose(),e}let Y=new g(G,Ue),X=new v;Y.name=`FireyJS • stack plume`,Y.renderOrder=4,X.name=`FireyJS • stack plumes`,X.add(Y);let Z=new m,Q=new o,$=new r;Y.onBeforeRender=(e,t,n)=>{Z.copy(Y.matrixWorld).invert(),Q.setFromMatrix4(Z),n.isOrthographicCamera?n.getWorldDirection($).negate().applyMatrix3(Q).normalize():$.setFromMatrixPosition(n.matrixWorld).applyMatrix4(Z),we.set($.x,$.y,$.z,+!!n.isOrthographicCamera);let r=Y.matrixWorld.getMaxScaleOnAxis();Te.set(n.near,n.far,+!!x,n.near/r),$.copy(L).applyMatrix3(Q).normalize(),Ce.set($.x,$.y,$.z,r)};function We(e,t){if(!Ae&&(W=w(e,`time`),Be(),t&&P>1)){X.updateWorldMatrix(!0,!1),$.setFromMatrixPosition(t.matrixWorld).applyMatrix4(Z.copy(X.matrixWorld).invert());for(let e of J){let t=N[e.i].at;e.d=(t[0]-$.x)**2+(t[1]-$.y)**2+(t[2]-$.z)**2}re(J,`d`),Le()}}function Ge(){Ae||(Ae=!0,X.removeFromParent(),G.dispose(),Ue.dispose(),He.dispose())}try{ze({wind:s,exit:l,rise:u,life:f,density:p,tint:h,sun:te,sunColor:ce,sunIntensity:T,skyColor:xe,groundColor:D,skyIntensity:O})}catch(e){throw Ge(),e}return We(0),{object:X,kind:i,set:ze,update:We,dispose:Ge,get time(){return W}}}var D=new URLSearchParams(location.search),O=(e,t)=>Number(D.get(e)??t),k=D.has(`gpu`)||D.has(`compat`)?new(await(ce(async()=>{let{WebGPURenderer:e}=await import(`./three.webgpu-H5aKrF68.js`);return{WebGPURenderer:e}},__vite__mapDeps([0,1,2]),import.meta.url))).WebGPURenderer({antialias:!0,forceWebGL:D.has(`compat`)}):new e({antialias:!0,logarithmicDepthBuffer:D.has(`log`),reversedDepthBuffer:D.has(`reversed`)});k.init&&await k.init(),document.body.appendChild(k.domElement),k.toneMapping=4;var A=new u,j=new p(42,1,.5,4e3);A.background=new _(10336205);var M={back:[-.35,.3,-.9],low:[.2,.16,.97]}[D.get(`sun`)]??[.5,.7,.6],N=new f(16773336,3),P=new s(12901104,5595242,1.6);N.position.set(...M),A.add(N,P);var F=e=>new x({color:e,roughness:.8}),I=(e,t,n,r,i)=>{let a=new g(e,t);return a.position.set(n,r,i),A.add(a),a},L=D.get(`scene`)===`works`,R=[],z,B;if(L){I(new h(1500,64).rotateX(-Math.PI/2),F(7174741),0,0,0),I(new l(90,14,30),F(9067080),0,7,0);for(let[e,n,r,i]of[[-34,46,2.6,1],[0,58,3.4,.7],[36,40,2,.35]])I(new t(r*.62,r,n,28),F(9391931),e,n/2,-22),R.push({position:[e,n,-22],width:r,strength:i});[z,B]={deck:[[-20,62,10],[-14,62,-22]],below:[[10,1.7,20],[30,62,-22]]}[D.get(`view`)]??[[10,30,190],[70,62,0]]}else{I(new h(3500,64).rotateX(-Math.PI/2),F(3493980),0,0,0),I(new l(230,16,26),F(2303530),0,8,0),I(new l(140,9,22),F(14604748),0,20.5,0);let e=new t(1,1,1,40,1,!0);for(let t=0;t<4;t++){let n=-48+t*31,r=I(e,F(11891772),n,34,0),i=I(e,F(1907739),n,44.5,0);r.material.side=i.material.side=2,r.scale.set(3.75,18,3),i.scale.set(3.78,5,3.03),R.push({position:[n,47,0],width:7.5,depth:6,strength:[1,.8,.9,.3][t]})}I(new t(.3,.5,45,12),F(9071173),85,45,0),[z,B]={deck:[[-48,52,27],[-34,50,0]],below:[[-24,26,10.5],[30,62,-4]],far:[[230,40,720],[230,70,0]],astern:[[300,9,70],[20,60,0]],top:[[60,260,120],[110,50,0]],mouth:[[-60,55,12],[-46,47,0]]}[D.get(`view`)]??[[110,22,300],[110,62,0]]}var Se=[O(`wind`,L?4:11),0,O(`cross`,L?1:1.2)],V=D.has(`depth`)?new b(1,1,{depthTexture:new i(1,1,y)}):null,H=await xe({renderer:k,stacks:R,wind:Se,kind:D.get(`kind`)??`coal`,quality:D.get(`quality`)??`balanced`,density:O(`density`,1),sceneDepth:V?.depthTexture,sun:M,sunColor:N.color,sunIntensity:N.intensity,skyColor:P.color,groundColor:P.groundColor,skyIntensity:P.intensity});A.add(H.object),j.position.set(...z),j.lookAt(...B);function U(){k.setSize(innerWidth,innerHeight),j.aspect=innerWidth/innerHeight,j.updateProjectionMatrix(),V?.setSize(k.domElement.width,k.domElement.height)}addEventListener(`resize`,U),U();function Ce(e){H.update(e,j),V&&(H.object.visible=!1,k.setRenderTarget(V),k.render(A,j),k.setRenderTarget(null),H.object.visible=!0),k.render(A,j),document.body.dataset.ready=`true`}window.plume={plume:H,scene:A,camera:j,renderer:k,frame:Ce},k.setAnimationLoop(e=>{Ce(D.has(`t`)?O(`t`,0):e/1e3),D.has(`t`)&&k.setAnimationLoop(null)});