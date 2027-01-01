import{$i as e,Fs as t,Hn as n,Is as r,Jr as i,Po as a,R as o,Un as s,Yr as c,Zr as l,jn as u,pn as d}from"./three.core-BkCwB-2w.js";import{a as f,d as p,g as m,h,i as g,l as _,n as v,o as y,p as b,s as x}from"./shader-Rn_0TtUY.js";import{n as S,r as C,t as ee}from"./presets-CMpMYTkj.js";import{a as w,i as te,r as ne,t as T}from"./particles-DzA01xLX.js";var E=`
  float h = localPos.y;
  vec2 xz = localPos.xz * 2.0;
  float history=floor(detail.x/128.0)*step(1.5,fyY.x);
  float phase=detail.x-history*128.0;
  float power = clamp(detail.y * fyTime.y, 0.0, 2.0);
  float t = fyTime.x + phase;
  float lift = clamp(h / (0.32 + 0.68 * sqrt(power)), 0.0, 1.3);
  float v = lift;
  float heat = 0.0;
  float density = 0.0;
  float flow = 0.0;
  float blue = 0.0;
  float veil = 0.0;
  float shell = 0.0;
  float offset = phase * 0.061;
`,D=`
  // A dark fuel-rich core and a hot sheath above the wick. The short
  // blue skirt travels with the foot. A gust can tear the tip of a match
  // whilst the chimney of a lamp keeps the lower contour almost still.
  xz=xz/(.39+.61*sqrt(min(1.0,power)));
  float rush=fyWind.z;
  float matchHead=smoothstep(.86,1.28,rush);
  float shield=1.0-smoothstep(.22,.31,rush);
  float lighter=smoothstep(.52,.74,rush)*(1.0-matchHead);
  float draft=length(fyWind.xy);
  // A match gives off a brief hot cloud as its head catches. After
  // ignition only a thin moving layer remains on the char line.
  float catchUp=fyX.x;
  float flare=catchUp*(.158+matchHead*.842);
  float intake=fyX.y;
  float wrinkle=sin(14.07*t-11.82*v+phase)*(.28+.72*matchHead);
  float slip=matchHead*(1.0-smoothstep(.04,.39,v));
  xz.x=xz.x-.158*slip;
  xz=xz/(1.0+.187*flare+.034*slip+.056*intake);
  vec3 center=vec3(offset+v*.061,(v*.29-t*.38),offset*.76+t*.056);
  vec4 surge=fieldAt(vec3(offset*.51,t*.169,offset*.32),0.0)-vec4(.5);
  vec4 rushes=fieldAt(center+vec3(xz.x*.093,.0,xz.y*.093),0.0)-vec4(.5);
  vec4 fold=fieldAt(center*1.95+vec3(xz.x*.266,.0,xz.y*.266)+rushes.yzx*.13,0.0)-vec4(.5);
  float head=clamp(v,.0,1.0);
  float pull=smoothstep(.12,.42,abs(surge.z));
  float flutter=(.192+.731*rush+.577*draft)*(.72+.529*pull+.279*flare);
  // A rising perturbation narrows the waist before lifting the tip. It
  // passes the sheltered blue foot of the flame with almost no lateral pull.
  float strain=(.28*fold.x+.84*rushes.z+.61*surge.w)*flutter;
  vec2 lean=(surge.xy*1.75+vec2(.17*sin(3.83*t),.096*sin(4.79*t)))*head*head*(.22+1.12*rush);
  float pulse=sin(t*5.31-v*6.66+1.4*surge.w);
  lean=lean+rushes.yx*flutter*head*1.672+fold.xy*.381*head*matchHead;
  lean=lean+vec2(.39*strain,.119*strain)*head*head;
  lean.x=lean.x+(.139*intake+.043*wrinkle-.167*slip)*head*head;
  lean.x=lean.x+(.057+.214*rush)*pulse*head*head+.036*rush*sin(t*11.31-v*15.46)*head;
  vec2 stretch=vec2(1.0-shield*.138,1.0+.45*shield+.11*matchHead);
  float r=length((xz-lean)*stretch);
  float y=v*(1.098+.016*sin(10.43*t)+.119*surge.w+strain*.466+.102*pull*matchHead-.061*intake-.139*flare);
  float cap=clamp(1.0-y,.0,1.0);
  float radius=sqrt(max(.0,1.0-pow(1.0-clamp(y/.336,.0,1.0),2.0)));
  float foot=radius*(.84+.027*matchHead+.096*shield-.131*lighter);
  float curl=(.52*fold.z+1.17*rushes.w)*flutter*(.038+.25*y);
  float undulation=.115*sin(y*7.39-.497)+.031*sin(t*7.639-y*8.14);
  float width=foot*pow(cap,1.43+.164*shield)+undulation*cap+curl;
  width=width*(1.0+.68*strain*smoothstep(.04,.37,y));
  width=width+matchHead*(.047*wrinkle+.195*fold.y+.122*rushes.z+.043*slip)*smoothstep(.0,.139,y)*cap;
  width=width+.057*shield*(1.0-smoothstep(.24,.51,y));
  width=width*(1.0+(.033+.223*matchHead)*sin(t*12.98-y*14.19+1.714*surge.w)*smoothstep(.21,.89,y));
  float skin=width-r;
  float mantle=smoothstep(.012,.097,y)*(1.0-smoothstep(.76,1.0,y))*(1.0-smoothstep(.77,1.0,length(xz)));
  float rich=.164+.073*lighter-.047*matchHead;
  float pocket=smoothstep(.015,.24,y)*(1.0-smoothstep(.247,.534,y+.316*r+.083*strain));
  float soot=.142*matchHead+.103*shield+.368*lighter;
  float dark=pocket*(1.0-smoothstep(.148,.381,r+.069*fold.z));
  float root=y+.238*r-.156+flutter*.147*fold.y+.064*rushes.x;
  float footShape=root-rich+.171*r+.149*y*y;
  float opening=1.0-smoothstep(.0,.267,r);
  float unburnt=opening*(.062+.069*(1.0-matchHead));
  float oxygen=smoothstep(-.032,.084,footShape-unburnt-.021+flare*.117);
  float hot=smoothstep(.0,.176,skin)*smoothstep(.068,.34,root+.24*r);
  float boundary=skin-.051-.079*rushes.y-.037*strain;
  shell=1.0-smoothstep(.003,.084,abs(boundary));
  float film=smoothstep(-.021,.096,skin);
  float bright=pow(clamp(1.0-abs(skin-.116)*4.84,.0,1.0),2.0);
  float core=.009+.113*oxygen+.186*bright;
  float crown=.887+.186*surge.x+.11*pull*matchHead;
  float blueJet=1.0-smoothstep(.018,.157,abs(skin-.077));
  float gap=1.0-smoothstep(.151,.418+soot*.187,y+.318*r+flare*.051);
  float gas=1.0-smoothstep(-.035,.037,footShape-.037-.148*opening);
  float contact=(1.0-smoothstep(.007,.094,abs(footShape+.086)))*shell;
  float edge=smoothstep(-.021,.18,skin);
  float tear=1.0-matchHead*smoothstep(.267,.695,y)*smoothstep(.098,.371,fold.x+2.25*rushes.z-.085);
  float burning=(film*core+shell*(.112+.558*oxygen)+bright*.154)*(.019+.981*oxygen)*crown;
  float oxygenBand=smoothstep(.071,.386,y+.26*rushes.z+.092*strain);
  density=mantle*tear*(burning*(.42+.47*oxygenBand)+blueJet*gas*(.159+.209*lighter+.024*shield)*(.56+.81*gap)+contact*.077);
  density=density*(1.0-.878*dark)*(1.0+.448*flare);
  density=density+mantle*tear*(.029+.108*lighter)*blueJet*(1.0-smoothstep(.08,.286,y));
  float taper=.116*smoothstep(.559,.936,y);
  heat=clamp(.035+.151*hot+.192*bright+.092*edge+.286*oxygen+.095*shell+
    .111*oxygenBand-taper+.158*fold.z*rush+.114*rushes.x+.137*surge.y,.0,1.0);
  // A near-tangential path passes through a much longer length of
  // luminous gas. The view along the axis sees a short path instead.
  // Resolve this thin, fuel-rich opening even below the slice spacing.
  float sinView=length(rayStep.xz);
  vec2 edgeAxis=vec2(rayStep.z,-rayStep.x)/max(.0001,sinView);
  float span=abs(dot((xz-lean)*stretch,edgeAxis));
  float notch=max(.0,(.36+.046*matchHead+.021*shield)*(1.0-smoothstep(.066,.396+.027*shield,y+.102*strain+.053*fold.z)));
  float oxygenGap=(1.0-smoothstep(notch*.089,notch+.136,span))*smoothstep(.067,.186,y)
    *(1.0-smoothstep(.38,.487,y))*smoothstep(.22,.96,sinView);
  float waist=smoothstep(.223,.45,y);
  heat=clamp(heat+.053*shell+.035*oxygen+.1*flare-.166*dark-(.219-.083*matchHead)*oxygenGap,0.0,1.0)*(1.0-.945*gap);
  density=density*(1.0-.347*gap)*(1.0-(.764-.272*matchHead)*oxygenGap)*(.88+.102*waist);
  blue=gas*(.988+.011*lighter);
  flow=1.0-r;
  veil=exp(-r*5.49)*mantle*.007;
`,O=`
  // Pressure first drives the jet out of the side of the burner. It
  // rounds the lip and turns upwards as the surrounding air is entrained.
  vec4 flowGas=fieldAt(vec3(offset,.44*v-t*.276,offset*.831+t*.046),0.0)-vec4(.5);
  vec4 jetRipple=fieldAt(vec3(phase*.142+xz.x*.2,.87*v-t*.525,offset+xz.y*.2),0.0)-vec4(.5);
  float surge=sin(t*7.77-v*6.67)*.035+flowGas.z*.227+.114*jetRipple.y+.026*sin(fyTime.x*5.13);
  float y=v*(1.027+surge+.041*sin(phase*6.419));
  vec2 lip=fyNozzle.xy*(.751*(1.0-exp(-14.17*v))*max(.0,1.0-v));
  vec2 lean=lip+flowGas.xy*v*(.284+.712*v)+jetRipple.zw*.369*v*v;
  vec2 crossJet=xz-lean;
  float opening=dot(crossJet,fyNozzle.xy);
  float r=sqrt(dot(crossJet,crossJet)+.86*opening*opening);
  float base=smoothstep(.003,.051,y-.019*abs(r-.225))*(1.0-smoothstep(.57,.991,y));
  // A rounded fuel-rich interior and a blue edge. The aperture has
  // little motion. Most of the flutter lives outside the primary cone.
  float neck=smoothstep(.007,.147,y);
  float cone=max(.0,.309+.097*neck-.955*y+.032*flowGas.x+.047*jetRipple.x);
  float diff=abs(r-cone);
  shell=(1.0-smoothstep(.003,.128,diff))*(1.0-smoothstep(.312,.449,y));
  float envelope=.523*max(.0,1.0-y)+.091+.089*flowGas.w+.173*jetRipple.x*y;
  float rim=1.0-smoothstep(.013,.158,abs(r-envelope*.741));
  float sheath=smoothstep(-.068,.217,envelope-r)*(1.0-smoothstep(.46,.961,y));
  float blueCore=smoothstep(.017,.341,y)*(1.0-smoothstep(.343,.696,y));
  float sinView=length(rayStep.xz);
  vec2 edgeAxis=vec2(rayStep.z,-rayStep.x)/max(.0001,sinView);
  float path=abs(dot(crossJet,edgeAxis));
  float grazing=smoothstep(.29,1.02,sinView)*smoothstep(.087,.994,path/(cone+.046));
  float feather=.5+.5*smoothstep(-.129,.226,flowGas.x+.117-jetRipple.z);
  float edge=shell*(.861+grazing*.886)*(.69+.31*neck);
  density=base*(edge+sheath*(.039+.173*blueCore)+rim*(.114+.111*jetRipple.z)*feather);
  heat=clamp(.104+.672*shell*(.661+.312*grazing)+.29*blueCore-.19*y+.198*flowGas.x+.163*jetRipple.w,0.0,1.0);
  flow=sheath;
`,k=`
  // Convect the fine folds with the same travel time as the fuel. The
  // two transverse coordinates mix faster than the long axis. Keep the
  // smallest eddies out of the vertical displacement at the tips.
  float age=(sqrt(.5329+5.0*max(.0,v))-.73)*.4;
  vec3 advect=vec3(xz.x*.391,(age-t)*.582,xz.y*.391);
  advect=advect+vec3(offset,.253*offset,offset*.831);
  vec4 roll=fieldAt(advect+vec3(t*.031,.0,-t*.023),0.0)-vec4(.5);
  vec4 curl=fieldAt(advect*vec3(2.417,1.72,2.417)+roll.zwy*.255,0.0)-vec4(.5);
  vec4 folds=fieldAt(advect*vec3(4.67,2.487,4.67)+curl.zyx*.149+roll.xyz*.28,0.0)-vec4(.5);
  // Radiative losses overtake fresh fuel near the top. Cooler pockets
  // open in the sheet before the last hot strands separate.
  float chimney=smoothstep(.204,.872,v);
  float shear=.428+1.049*smoothstep(.022,.49,v);
  vec3 q=vec3(.5+.5*xz.x,v,.5+.5*xz.y);
  vec3 warp=(roll.xyz*.341+curl.zxy*.139+folds.zxy*.041)*shear;
  q=q+warp*vec3(1.0,.613,1.0);
  q.x=q.x+sin(phase*3.1+age*7.61-t*7.61)*v*.042;
  q.z=q.z+cos(phase*1.72+age*6.37-t*6.37)*v*.043;
  q.y=max(.008,q.y);
  q.z=(history+clamp(q.z,fyY.y,1.0-fyY.y))/fyY.x;
  vec2 parcel=fuelAt(q,0.0).rg;
  float mixture=parcel.r*(1.0+.937*curl.w+.519*folds.w+.47*roll.w);
  float oxygen=parcel.g+.257*roll.w+.126*curl.y+.071*folds.x;
  float bottom=smoothstep(.0,.072,v+.027*curl.x);
  // Expose separate vent tips before the sheet fills out.
  float catchUp=1.0-smoothstep(.08,.94,fyY.w);
  bottom=bottom*(1.0-catchUp*(1.0-smoothstep(-.17,.23,curl.w+roll.y+.42*folds.z)));
  float gate=bottom*(1.0-smoothstep(.786,.985,v))*(1.0-smoothstep(.729,.989,length(xz)));
  // Integrate a narrow reaction layer between consecutive scalar
  // samples. The difference of the antiderivatives also covers crossings
  // entirely between samples. No jitter, staircase or camera history.
  float gas=mixture;
  float shallow=smoothstep(-.19,.25,.78*curl.w+.31*folds.w-.74*roll.y);
  float surface=.155+.093*v+.059*roll.z+chimney*(.071-.054*shallow);
  float front=gas-surface;
  float band=.019+.007*smoothstep(.076,.65,v);
  float here=front*inversesqrt(front*front+band*band);
  float old=prev.x;
  vec4 last=prev;
  prev=vec4(front,here,gas,oxygen);
  if(i==0){continue;}
  float diff=abs(front-old);
  float sheet=band*abs(here-last.y)/max(.00001,diff);
  float tangent=1.0/(1.0+front*front/(band*band));
  sheet=mix(tangent*sqrt(tangent),sheet,smoothstep(.0,.002,diff));
  // Suppress the small analytic tail in empty voxels. Without this
  // gate the integral colours the whole bounding box behind a flame.
  sheet=sheet*smoothstep(.002,.059,max(gas,last.z));
  float localGas=.5*(gas+last.z);
  float fresh=.5*(oxygen+last.w);
  float flash=smoothstep(.478,.957,fresh+.582*curl.x+.47*roll.w+.097*folds.x-.064*v-.092*chimney);
  float reactive=smoothstep(.023,.224,localGas-.11*v);
  float rich=smoothstep(.25,.579,localGas);
  float corona=1.0-smoothstep(.013,.133,abs(localGas-.39-.11*roll.y));
  float oxygenDebt=smoothstep(.541,.749,localGas);
  float mantle=reactive*(1.0-.71*oxygenDebt);
  shell=sheet;
  float bright=mantle*(.011+.107*flash)+corona*(.043+.078*flash);
  density=gate*(sheet*(1.29+4.76*flash)+bright)*(1.0-chimney*(.719-.339*shallow));
  heat=clamp(.063+.153*reactive+.171*rich+.215*sheet+.187*corona+.589*flash-.229*v+.371*curl.z-.115*chimney,0.0,1.0);
  flow=mixture;
  veil=gate*reactive*.004;
  blue=(1.0-smoothstep(.016,.099,v))*(1.0-rich)*smoothstep(.0,.24,roll.w+.172)*.37;
`,A=`
  // Contract the footprint of a weak, short-lived tongue with its
  // height. This keeps small ignitions attached to one opening or limb.
  xz=xz/(.446+.554*sqrt(min(1.0,power)));
  float lag=(sqrt(.4225+3.976*max(.0,v))-.65)*.697;
  float gust=fyTime.x*2.081-lag*3.59;
  float loft=smoothstep(.058,.746,v);
  // A pair of lobes competes for the same fuel. Bend the contact sheet
  // around the hotter one and let the next pulse break through elsewhere.
  float release=t-lag;
  vec3 q=vec3(xz.x*.297,-release*.592,xz.y*.297)+vec3(offset,.0,offset*.66);
  vec4 a=fieldAt(q*.565+vec3(.039*t,.0,.026*t),0.0)-vec4(.5);
  vec4 b=fieldAt(q*vec3(1.34,1.05,1.34)+a.zxy*.213,0.0)-vec4(.5);
  vec4 c=fieldAt(q*vec3(2.94,1.88,2.94)+a.wyx*.251+b.xyz*.166,0.0)-vec4(.5);
  vec2 deflect=vec2(sin(gust),cos(.861*gust))*v*.22+a.xy*(.421+v*1.398)+b.xz*(.244+.348*loft);
  vec2 u=xz+deflect+c.zw*.138;
  vec2 axis=vec2(cos(phase),sin(phase));
  vec2 p=vec2(dot(u,axis),dot(u,vec2(-axis.y,axis.x)));
  float swell=.489*sin(phase*1.38+5.011*release)+.354*sin(phase+9.13*release)+1.146*a.z;
  float thick=.837+.997*fract(phase*.927);
  float span=.279-.091*v+.15*a.z;
  float billow=.147*swell+.163*b.z;
  float core=.347-length((p+vec2(span,.081))*vec2(.746,thick))-.452*v+billow;
  float wing=.316-length((p-vec2(span,.047))*vec2(.793,1.027))-.49*v-billow*.814;
  float seam=.271-abs(p.y+.181*sin(5.8*p.x+4.17*release+phase)-a.x*.33)-abs(p.x)*.529-.443*v;
  // A crest rolls out and pinches off as the air between gusts rises.
  // Leave quiet gaps on the lee side instead of a forest of sharp peaks.
  float pulse=.51*sin(phase*3.746+8.381*release)+.36*cos(3.43*release+phase)-a.x;
  float neck=loft*(.135*pulse+.421*b.w-.169*max(.0,v-.33));
  float body=max(seam,max(core,wing))+a.w*.361+b.y*.384+c.x*.219+neck;
  float base=smoothstep(.001,.131,v+.054*b.w);
  float mask=(1.0-smoothstep(.667,.992,length(xz)))*(1.0-smoothstep(.694,.99,v))*base;
  float tongue=smoothstep(-.041,.103,body);
  shell=1.0-smoothstep(.006,.057,abs(body-.027+b.w*.136));
  float luminance=smoothstep(-.125,.214,a.z+b.w*.84+c.y*.57-.044*v);
  float foldLight=1.0-smoothstep(.009,.058,abs(body-.129+c.z*.239));
  float rich=smoothstep(.138,.336,body);
  density=mask*(tongue*(.049+.149*luminance)*(1.0-.71*rich)+shell*(.226+1.021*luminance)+foldLight*.466);
  heat=clamp(.065+smoothstep(-.09,.24,body)*.528+.177*shell+.171*foldLight+.222*luminance+a.z*.387+c.y*.171-v*.221,0.0,1.0);
  flow=.5+body;
  veil=mask*tongue*.022;
`,j=`
  // A pair of relatively steady burner jets and a much larger,
  // intermittent breath. A faster centre entrains cooler air along
  // its boundary. Torn sheets lag behind the pressure pulse.
  float blast=fyWind.z;
  float radius=length(xz);
  float shear=(.63+.37*blast)*smoothstep(.06,.68,radius);
  // Reconstruct the fuel column from four successive valve readings.
  // The leading flame curls back at the rim. At cutoff the detached
  // sleeve travels onward even after the inlet is dark.
  float transit=clamp(h*(.783+.301*h+.357*shear),0.0,1.0)*3.0;
  float supply=mix(fyX.x,fyX.y,smoothstep(.0,1.0,transit));
  supply=mix(supply,fyX.z,smoothstep(1.0,2.0,transit));
  supply=mix(supply,fyX.w,smoothstep(2.0,3.0,transit));
  float pilot=(1.0-blast)*(1.0-smoothstep(.096,.548,power*supply));
  v=v/((.69+.31*sqrt(power))*(1.0-.842*pilot));
  power=power*(supply+.086*pilot);
  float delay=(.681*v+.27*v*v)*(1.0+.61*shear);
  float convect=t-delay;
  float pulse=sin(7.31*convect+.53*sin(convect*4.316))+.437*sin(12.74*convect+offset);
  float knot=.48+.34*sin(11.13*convect+sin(2.71*convect))+.18*sin(5.36*convect);
  vec3 q=vec3(xz.x*.625,delay-t*.84,xz.y*.624)+vec3(offset);
  vec4 eddy=fieldAt(q*.56,0.0)-vec4(.5);
  vec4 tendril=fieldAt(q*1.182+eddy.yzx*.391,0.0)-vec4(.5);
  vec4 detailJet=fieldAt(q*vec3(3.84,2.38,3.84)+tendril.xzy*.16+eddy.zyx*.41,0.0)-vec4(.5);
  float micro=detailJet.g;
  vec2 section=xz+eddy.xy*v*.83+tendril.zy*.26*v+vec2(blast*v*v*.394,.0);
  section=section+vec2(.107*sin(7.13*convect),.076*cos(4.73*convect))*blast*v;
  float d=length(section);
  float mouth=mix(.161,.122,blast)+smoothstep(.001,.69,v)*(.33+.154*blast)+pulse*(.012+.113*v)*blast;
  mouth=mouth*(.869+.242*knot)*(.72+.286*supply);
  float noise=eddy.w+.581*tendril.z+.232*micro;
  float f=mouth-d+(.079+v*1.49)*noise;
  f=f+blast*(.056+.291*v)*(tendril.x+.53*detailJet.w)*knot;
  float tail=1.0-smoothstep(.355,1.04,v+noise*.145);
  float base=(1.0-smoothstep(.681,.991,radius))*smoothstep(.0,.027,v);
  float layer=f-.029;
  float primitive=layer*inversesqrt(layer*layer+.001764);
  vec4 last=prev;
  prev=vec4(layer,primitive,.0,.0);
  if(i==0){continue;}
  float diff=abs(layer-last.x);
  float area=.042*abs(primitive-last.y)/max(.00001,diff);
  float tangent=1.0/(1.0+566.89*layer*layer);
  shell=mix(tangent*sqrt(tangent),area,smoothstep(.0,.002,diff))*smoothstep(-.097,-.02,f);
  float seam=1.0-smoothstep(.008,.127,abs(f-.193));
  float ignition=eddy.w+tendril.y*.78+micro*.482+.26*detailJet.w;
  float entrainment=smoothstep(-.184,.257,ignition+.076*pulse);
  float lean=smoothstep(.011,.214,f)*(1.0-.84*smoothstep(.21,.57,f));
  float core=(1.0-smoothstep(.04,.19,d))*(1.0-smoothstep(.091,.54,v));
  density=(lean*(.294+.437*entrainment)+shell*(1.421+.66*knot)+seam*.441+core*.386);
  density=density*tail*base*(1.0-.951*blast*(1.0-entrainment)*smoothstep(.021,.186,v));
  heat=clamp(.128+.11*knot+core*.427+shell*.251+.413*tail+micro*.24+.49*tendril.y+.221*entrainment-v*.644-blast*.16,0.0,1.0);
  blue=(1.0-smoothstep(.022,.294-.18*blast+eddy.w*.081,v))*(.968-.749*blast);
  density=density*mix(1.0,2.4,pilot)*(1.0-pilot*smoothstep(.039,.213,d));
  blue=mix(blue,.98,pilot);
  veil=core*base*.008;
  flow=eddy.w+.5;
`,M=`
  // A crest travels up each braid from the lens. One arm narrows as
  // the other opens. Both share the timing of the turning armillary.
  float born=fyTime.x-v*(.624+.213*v);
  float crest=sin(born*4.673+.783*sin(1.389*born));
  float charge=.5+.5*crest;
  float angle=t*3.86-v*10.51+.65*sin(5.3*v-t*2.7)+.573*crest;
  float arm=(.096+sin(v*3.14159)*(.332+.102*crest))*(1.0-v*.72);
  vec2 orbit=vec2(cos(angle),sin(angle))*arm;
  vec3 q=vec3(xz.x*.423,v*.75-t*.419,xz.y*.427)+vec3(offset);
  vec4 curl=fieldAt(q,0.0)-vec4(.5);
  vec4 fil=fieldAt(q*2.62+curl.xyz*.291,0.0)-vec4(.5);
  vec2 p=xz+curl.xz*.529+fil.zy*.142;
  float sideA=length(p-orbit)+.046*crest;
  float sideB=length(p+orbit)-.046*crest;
  float dist=min(sideA,sideB);
  float radius=length(p);
  float f=dist+v*.214-.256+curl.w*.241+fil.y*.094;
  float fade=smoothstep(.0,.136,v)*(1.0-smoothstep(.69,.999,v))*(1.0-smoothstep(.762,.989,length(xz)));
  float primitive=f*inversesqrt(f*f+.001089);
  vec4 last=prev;
  prev=vec4(f,primitive,.0,.0);
  if(i==0){continue;}
  float diff=abs(f-last.x);
  float area=.033*abs(primitive-last.y)/max(.00001,diff);
  float tangent=1.0/(1.0+918.27*f*f);
  shell=mix(tangent*sqrt(tangent),area,smoothstep(.0,.002,diff))*fade;
  float spark=smoothstep(-.214,.192,curl.x+.76*fil.z);
  float filament=1.0-smoothstep(.02,.076,abs(f+.063));
  density=shell*(.52+.71*spark+.259*charge)+(1.0-smoothstep(-.166,.021,f))*.118*fade;
  density=density+filament*fade*pow(charge,3.0)*.463;
  heat=clamp(.006+shell*.378+curl.y*.69+(1.0-radius)*.528-v*.48+.297*spark+.151*charge,0.0,1.0);
  veil=exp(-radius*4.32)*fade*.068;
  flow=curl.y+.5;
`,re=`
  // The white point of contact is at the surface. The surrounding
  // violet-blue lobe is wider and runs only part way to the nozzle.
  float pulse=.93+.057*sin(t*16.19)+.047*cos(t*9.21);
  vec2 p=xz+vec2(.062-.336*h,.016*sin(t*21.27));
  float r=length(vec3(p.x,(h-.079)*2.87,p.y));
  float pool=exp(-r*r*16.7);
  float discharge=exp(-r*5.49);
  float haze=exp(-r*2.98)*(1.0-smoothstep(.57,.981,length(xz)));
  density=(pool*3.47+discharge*1.54+haze*.47)*pulse;
  heat=smoothstep(.012,.769,discharge+.739*pool)*pulse;
  shell=haze;
  flow=density;
`,N=e=>`
  float influence = smoothstep(0.0,0.36,power) * (0.69 + power*0.31);
  if(fyY.z>-.2 || fyY.w<1.09){
    float roll=h+.061*(flow-.4)+.036*(heat-.51);
    influence=influence*smoothstep(fyY.z-.09,fyY.z+.105,roll)*(1.0-smoothstep(fyY.w-.15,fyY.w+.09,roll));
  }
  vec3 tint = mix(fyEdge.rgb, fyBody.rgb, smoothstep(0.0,0.55,heat));
  tint = mix(tint, fyCore.rgb, pow(smoothstep(0.47,1.0,heat),1.6));
  ${e===`wick`?`tint = mix(tint * mix(vec3(1.0),vec3(.978,1.067,1.23),fyWind.w*heat),vec3(.027,.37,2.79),blue);`:`tint = mix(tint, vec3(0.051,0.22,1.76), blue);`}
  float alpha = 1.0 - exp(-fyTime.z * (density + veil) * influence);
  vec3 radiance = tint * (0.58 + heat*0.77) * (0.7 + power*0.3);
  if (fyTime.w == 1.0) { radiance = vec3(density); }
  if (fyTime.w == 2.0) { radiance = vec3(heat,heat*heat,1.0-heat); }
  if (fyTime.w == 3.0) { radiance = vec3(flow,0.13,1.0-flow); }
  if (fyTime.w == 4.0) { radiance = vec3(shell,0.22*shell,0.045); }
  if (fyTime.w == 5.0) { radiance = vec3(0.05,0.64,1.0); alpha = fyTime.z*0.045; }
  return vec4(radiance,alpha);
`,P=`
  vec3 voxel=localPos.xyz+vec3(.5,.0,.5);
  vec4 field=fuelAt(voxel,.0);
  vec3 pos=voxel*fySpan.xyz;
  vec3 source=fyHead.xyz;
  vec3 offset=fyOffset.xyz;
  vec2 heading=fyZ.xy;
  vec3 viewDir=normalize(rayStep*fySpan.xyz);
  float thickness=fyTime.z*length(normalize(rayStep)*fySpan.xyz);
  float t=fyTime.x;
  vec3 pigment=fyEdge.rgb;
  float dust=.0;
  float light=.0;
  float base=.0;
  vec4 billows=vec4(.0);
  if(field.r>.005){
    // Curl backwards at the top of the head. Lower material is moving
    // with the path. Entrained ash rises through the slower wake.
    vec3 delta=pos-source;
    float along=dot(delta.xz,heading);
    float nose=smoothstep(-1.21,.08,along);
    float roll=exp(-4.38*dot(delta.xz,delta.xz));
    float lift=field.a/max(.144,field.r);
    float loft=clamp(.546*lift+.68*(1.0-nose),.0,1.0);
    float scoop=sin(5.62*along+.72*t)*.061*nose;
    vec3 moving=pos+offset-(source+offset)*.623;
    vec2 shift=heading*(.292*delta.y-.107*roll+.049*sin(t*1.41+4.3*delta.y))*nose;
    vec3 wake=pos+offset-vec3(.039*t,.139*t,.0);
    vec3 coord=moving+vec3(shift.x,scoop-.106*t,shift.y);
    vec4 dry=fieldAt(wake*.544,.0)-vec4(.5);
    vec4 wet=fieldAt(coord*.579,.0)-vec4(.5);
    billows=mix(wet,dry,loft);
    vec3 swirl=billows.xxy*vec3(.154,-.118,.039);
    vec4 folds=mix(fieldAt(coord*1.498+swirl,.0),fieldAt(wake*1.635+swirl,.0),loft)-vec4(.5);
    vec4 grit=fieldAt((pos+offset)*2.718+folds.zxy*.091+vec3(.0,-t*.217,.0),.0)-vec4(.5);
    vec3 foldOffset=(.258*billows.xyx+.119*folds.yzx+.043*grit.yxz)/fySpan.xyz;
    vec3 folded=voxel+foldOffset;
    vec4 lobe=fuelAt(folded,.0);
    float erosion=1.018*billows.r+.694*folds.r+.251*grit.r;
    float media=mix(field.r,lobe.r,.556)-.393+erosion;
    dust=smoothstep(-.042,.142,media)*smoothstep(.0,.251,field.r);
    float depth=max(.0,media);
    float rim=1.0-smoothstep(.04,.561,depth);
    vec3 sun=vec3(-.571,.774,-.266);
    vec4 occluder=fuelAt(folded+sun*.163/fySpan.xyz,.0);
    vec3 facets=billows.gba*1.237+1.31*folds.gba+.606*grit.gba;
    float gradient=clamp(.267+(lobe.r-occluder.r)*1.738+.97*dot(facets,sun),.0,1.0);
    float direct=clamp(field.g*.213+lobe.g*.602+occluder.g*.185,.0,1.0);
    float phase=pow(max(.0,-dot(viewDir,sun)),3.0);
    float scatter=direct*(.11+.513*gradient+phase*.18+.05*rim);
    float diffuse=.06+.238*sqrt(direct)+.052*loft-.082*field.b;
    light=clamp(diffuse+scatter+.072*billows.r+.18*folds.r+.099*grit.r,.0,1.0);
    pigment=mix(fyEdge.rgb,fyBody.rgb,smoothstep(.056,.657,light));
    pigment=mix(pigment,fyCore.rgb,smoothstep(.49,1.0,light)*.971);
    base=smoothstep(.116,.522,field.b)*smoothstep(-.032,.384,.691*folds.x+.397*grit.r+.391*billows.r);
    pigment=pigment+vec3(.531,.069,.009)*base*fyTime.y*(1.0-.846*direct);
  }
  if(fyTime.w==1.0){pigment=vec3(dust);}
  if(fyTime.w==2.0){pigment=vec3(base,.03,.35*light);}
  if(fyTime.w==3.0){pigment=vec3(.5)+billows.xyz;}
  if(fyTime.w==4.0){pigment=vec3(light);}
  if(fyTime.w==5.0){pigment=vec3(.06,.41,.69);dust=.24;}
  return vec4(pigment,1.0-exp(-dust*thickness*detail.y*1.74*fyTime.y));
`;function F(e,t,n,r){let i=r>=38,a=r>73?`.0109`:r<34?`.0279`:`.0172`,o=e===`ash`?r>73?831:r<34?368:633:e===`front`?i?60:39:e===`arc`?28:e===`wood`||e===`jet`||e===`magic`?i?118:76:i?128:86,s=t.replaceAll(`localPos.`,`atCell.`).replaceAll(`detail.x`,`localPos.w`).replaceAll(`detail.y`,`detail.w`).replace(`return vec4(`,`vec4 transfer=vec4(`);return`
  float eyeLength=max(.00001,length(detail.xyz));
  vec3 rayStep=-detail.xyz/eyeLength;
  vec3 q=localPos.xyz+vec3(.5,.0,.5);
  vec3 way=step(vec3(.0),rayStep);
  vec3 hit=mix(q,vec3(1.0)-q,way)/max(abs(rayStep),vec3(.0000001));
  float span=min(hit.x,min(hit.y,hit.z));
  float nearClip=fyClip.x;
  float farClip=fyClip.y;
  float receiver=nearClip/(1.0-fyDepth.x*(1.0-nearClip/farClip));
  float scale=eyeLength/max(.000001,fyDepth.y);
  if(fyEye.w>.5){
    receiver=mix(nearClip,farClip,fyDepth.x);
    scale=eyeLength;
  }
  float lost=max(.0,(fyDepth.y-receiver)*scale);
  span=min(span,(fyDepth.y-nearClip)*scale);
  float travel=span-lost;
  if(travel<.00002){return vec4(.0);}
  vec3 entrance=localPos.xyz+span*rayStep;
  vec3 direction=-rayStep;
  // Skip the empty corners of the proxy. The effect masks already go to
  // zero at the outer edge, except for the slice diagnostic.
  float a=dot(direction.xz,direction.xz);
  if(${e===`ash`?`false`:`true`} && a>.000001 && fyTime.w!=5.0){
    float b=dot(entrance.xz,direction.xz);
    float disc=b*b-a*(dot(entrance.xz,entrance.xz)-.25);
    if(disc<=.0){return vec4(.0);}
    float skip=max(.0,(-b-sqrt(disc))/a);
    travel=min(travel,(-b+sqrt(disc))/a)-skip;
    if(travel<.00002){return vec4(.0);}
    entrance=entrance+direction*skip;
  }
  vec3 integrated=vec3(.0);
  float transmit=1.0;
  float segment=${e===`ash`?`max(span/${o}.0,${a}/length(rayStep*fySpan.xyz))`:`travel/${o}.0`};
  ${e===`ash`?`float fromEye=.0;`:``}
  float opticalStep=segment*fyTime.z;
  ${n?`vec4 prev=vec4(.0);`:``}
  for(int i=0;i<${n?o+1:o};i++){
    ${e===`ash`?`
    if(fromEye>=travel){break;}
    float lastStep=min(travel-fromEye,segment);
    vec3 atCell=entrance+direction*(fromEye+.5*lastStep);
    opticalStep=lastStep*fyTime.z;
    fromEye=fromEye+segment;`:`
    vec3 atCell=entrance+direction*(segment*(float(i)+${n?`0.0`:`.5`}));`}
    ${s}
    ${e===`ash`?`if(field.r<.0003){fromEye=fromEye+segment*4.0;}`:``}
    integrated=integrated+transfer.rgb*(transmit*transfer.a);
    transmit=transmit*(1.0-transfer.a);
    if(transmit<.004){break;}
  }
  return vec4(integrated/max(.00001,1.0-transmit),1.0-transmit);
  `}function I(e,t=1,n=0){let r=(e===`ash`?P:E+(e===`wood`||e===`front`||e===`wick`?`  xz=xz-fyZ.xy*(h*(1.0-h));
`:``)+{wood:k,front:A,wick:D,gas:O,jet:j,magic:M,arc:re}[e]+N(e)).replaceAll(`fyTime.z`,`opticalStep`),i=`vec3 rayStep=vec3(localPos.w,detail.zw); float opticalStep=fyTime.z*min(1.73,length(rayStep));`,a=e===`wood`||e===`jet`||e===`magic`;if(n)return F(e,r,a,n);if(t===1&&!a)return i+r;let o=r.replaceAll(`localPos.`,`atCell.`).replace(`return vec4(`,`vec4 transfer=vec4(`);return`
  ${i}
  vec3 direction=rayStep*fyZ.w;
  vec3 integrated=vec3(0.0);
  float opacity=0.0;
  ${a?`vec4 prev=vec4(0.0);`:``}
  for(int i=0;i<${a?t+1:t};i++){
    vec3 atCell=localPos.xyz+direction*((float(i)+${a?`0.0`:`.5`})/${t}.0-.5);
    ${a?``:`if(atCell.y<0.0 || atCell.y>1.0 || dot(atCell.xz,atCell.xz)>`+(e===`ash`?`.512`:`.272`)+`){continue;}`}
    ${o}
    integrated=mix(integrated,transfer.rgb,transfer.a);
    opacity=opacity+(1.0-opacity)*transfer.a;
  }
  return vec4(integrated/max(.00001,opacity),opacity);
  `}var L=`
  attribute vec4 fyPort, fyExtent, fyLean;
  void main() {
    vec3 p = position + vec3(0.,0.5,0.);
    vec3 shift = vec3(fyLean.x,0.,fyLean.y);
    vec3 world = fyPort.xyz + p * fyExtent.xyz + shift * (p.y*fyExtent.y);
    vec3 ray = world * (1.-fyX.w) - fyX.xyz;
    vDetail = vec4((ray - shift * ray.y) / fyExtent.xyz,fyExtent.w);
    vLocal = vec4(p,fyPort.w);
    // When the eye is inside, the only proxy fragments lie at the
    // far exit. Move the proxy forward on the very same rays so the
    // opaque faceplate cannot erase all the plasma in front of it.
    vec3 boxEye=abs(p-vDetail.xyz-vec3(0.,.5,0.));
    if(fyX.w<.5 && max(max(boxEye.x,boxEye.z),boxEye.y)<.5)world=mix(fyX.xyz,world,.19);
    gl_Position = projectionMatrix*modelViewMatrix*vec4(world,1.);
  }`;function ie({attribute:e,vec3:t,vec4:n,select:r,positionGeometry:i},a){let o=e(`fyPort`,`vec4`),s=e(`fyExtent`,`vec4`),c=e(`fyLean`,`vec4`),l=i.add(t(0,.5,0)),u=t(c.x,0,c.y),d=o.xyz.add(l.mul(s.xyz)).add(u.mul(l.y.mul(s.y))),f=d.mul(a.fyX.w.oneMinus()).sub(a.fyX.xyz),p=f.sub(u.mul(f.y)).div(s.xyz),m=i.sub(p).abs(),h=m.x.max(m.y).max(m.z).lessThan(.5).and(a.fyX.w.lessThan(.5));return{point:n(l,o.w),detail:n(p,s.w),position:r(h,d.mul(.19).add(a.fyX.xyz.mul(.81)),d)}}var ae=`
  vec3 ray=normalize(detail.xyz);
  vec3 origin=localPos.xyz;
  vec3 eye=origin-detail.xyz;
  if(fyX.w<.5 && max(max(abs(eye.x),abs(eye.z)),abs(eye.y-.5))<.5) { origin=eye; }
  vec3 b=vec3(.5,1.0,.5)-origin;
  vec3 d=step(vec3(0.0),ray);
  vec3 hit=(d*b+(vec3(1.0)-d)*(vec3(1.0)-b))/max(abs(ray),vec3(.0000001));
  float span=min(hit.x,min(hit.y,hit.z));
  // Integrate only the visible side of the receiving plane. With no
  // floor, the uniform (0,0,0,1) leaves the optical interval untouched.
  float entry=dot(fyY.xyz,origin)+fyY.w;
  float slope=dot(fyY.xyz,ray);
  if(entry<0.0){
    if(slope<.000001){return vec4(0.0);}
    float skip=-entry/slope;
    origin=origin+ray*skip;
    span=span-skip;
  }else if(slope<-.000001){
    span=min(span,-entry/slope);
  }
  if(span<.00003){return vec4(0.0);}
  float t=fyTime.x;
  float throttle=clamp(fyTime.y*detail.w,0.0,1.35);
  float pressure=fyWind.z;
  float phase=localPos.w*.034;
  float stretch=.135+.865*sqrt(throttle);
  float alive=smoothstep(.0,.11,throttle);
  float flicker=.964+.056*fyZ.x+.172*fyZ.y;
  // Clip the march to a conservative cylinder. In the first cells
  // a box can be three times the width of the luminous jet.
  float a=dot(ray.xz,ray.xz);
  if(a>.000001 && fyTime.w!=5.0){
    float farY=max(origin.y,origin.y+span*ray.y)/stretch;
    float cutoff=min(.5,.217+farY*(.362+.411*(1.0-pressure)));
    float projection=dot(origin.xz,ray.xz);
    float discriminant=projection*projection-a*(dot(origin.xz,origin.xz)-cutoff*cutoff);
    if(discriminant<=0.0){return vec4(0.0);}
    float reach=sqrt(discriminant);
    float first=max(0.0,(-projection-reach)/a);
    span=min(span,(-projection+reach)/a)-first;
    if(span<.00003){return vec4(0.0);}
    origin=origin+first*ray;
  }
  // Move samples towards the hot exit where the mean free path is
  // shortest. The Jacobian below keeps the total optical path intact,
  // whichever way the camera faces.
  float nearExit=min(origin.y,origin.y+span*ray.y);
  float skew=clamp(1.34*ray.y*span/stretch,-.78,.78)*(1.0-smoothstep(.0,.32,nearExit/stretch));
  float absorption=5.6*alive*(.31+.8*throttle);
  vec3 integral=vec3(0.0);
  float transmit=1.0;
  for(int i=0;i<COUNT;i++){
    float node=(float(i)+.5)/STEPS;
    float segment=(span/STEPS)*(1.0+skew*(2.0*node-1.0));
    float optical=absorption*segment;
    vec3 sampleAt=origin+ray*(node*(1.0-skew*(1.0-node))*span);
    float y=sampleAt.y/stretch;
    vec2 p=sampleAt.xz*2.0;
    float radius=length(p);
    if(y>=1.0 || radius>=1.0){continue;}
    float gate=(1.0-smoothstep(.61,1.0,y))*(1.0-smoothstep(.78,.999,radius));
    gate=gate*smoothstep(.0,.164,dot(fyY.xyz,sampleAt)+fyY.w);
    vec3 coord=vec3(p.x*.62+phase,y*1.24-t*.814,p.y*.62);
    vec4 shear=fieldAt(coord*.71,0.0)-vec4(.5);
    vec4 vortices=fieldAt(coord*1.94+shear.zxy*.26,0.0)-vec4(.5);
    vec4 detailEddy=fieldAt(coord*4.43+vortices.xyz*.128,0.0)-vec4(.5);
    float noise=shear.g*.62+vortices.z*.32+detailEddy.y*.19;
    float density=0.0;
    float energy=0.0;
    float shock=0.0;
    float skirt=0.0;
    float aperture=0.0;
    vec3 tint=vec3(0.0);
`;function oe(e){return`
    float fuel=${e?`1.0`:`0.0`};
    // A pressure train fixed to the lip, inside a faster moving shear
    // layer. The two sides of a compression occupy different fractions
    // of the cell. Smearing each fold by its projected sample length
    // avoids a rippled moire at low angles and at reduced quality.
    float expansion=1.0-pressure;
    float unstable=y*(.27+.73*y);
    float cell=mix(.174,.216,fuel)*(.81+.24*throttle)+expansion*.108;
    // The leading compression stays attached. Weak pressure waves
    // are convected through the rest of the jet, pulling the outer
    // sheet with them. High-frequency fluctuations are exposure averaged.
    float convected=t-(.286+.217*radius)*y;
    float wavelet=sin(convected*13.41+1.18*sin(convected*4.77)+phase*31.37);
    float eddy=.62*wavelet+.38*sin(convected*21.37-phase*14.23);
    float shearPulse=.73*eddy+.27*fyZ.x;
    float station=y/cell;
    float travel=station*(1.0+.034*station-.036*shearPulse-.081*fyZ.y)+.03+.032*shear.y+unstable*noise*.352;
    float place=fract(travel);
    float wave=.5-.5*cos(6.28318*place);
    float decay=exp(-y*(2.29-.39*fuel));
    float bell=mix(.332,.282,fuel)*(1.0+(.34-wave)*.138*decay*pressure)+y*(mix(-.121,.031,fuel)+.442*expansion);
    bell=bell*(1.0+(.013+.092*unstable)*shearPulse+.049*fyZ.y);
    aperture=bell;
    vec2 u=p+(.012+.185*unstable)*(shear.xw+vortices.xy*.47);
    float normalized=length(u)/bell;
    float mantle=normalized+noise*(.043+1.41*unstable)+detailEddy.y*(.018+unstable*.39);
    float spine=exp(-normalized*normalized*4.67);
    float core=(1.0-smoothstep(.35,1.0,mantle))*exp(-y*2.39);
    float outer=1.0-smoothstep(.86,1.1+unstable*.52,mantle);
    float lean=place-.584;
    float axial=abs(lean)*mix(1.712,2.404,step(0.0,lean));
    float blur=segment*(length(ray.xz)/bell+abs(ray.y)/(cell*stretch));
    float spread=.049+.189*y+blur*.39;
    float foldAt=(normalized-axial+noise*.047)/spread;
    float fold=exp(-foldAt*foldAt)*(.089+.16*y)/spread;
    float falloff=abs(lean+.046)*mix(1.66,1.31,fuel)+normalized*mix(1.09,1.32,fuel);
    float throat=1.0-smoothstep(.054,.68+blur*.12,falloff+noise*.079);
    float disk=exp(-abs(lean-.046+normalized*.134)*12.0)*exp(-normalized*normalized*1.35);
    float lift=mix(.29,.262,fuel);
    shock=(fold*lift+throat*mix(.493,.926,fuel)+disk*mix(.337,.104,fuel))*decay*pressure*(1.0-smoothstep(.63,.98,normalized));
    float layer=(mantle-.909)/(.091+unstable*.214);
    float rim=exp(-layer*layer);
    // Filaments trace individual nozzle sectors and are carried away
    // as surrounding air mixes in. No 2-D noise is attached to camera.
    vec4 threads=fieldAt(vec3(u*3.31,phase*.83+y*1.04-t*.527)+vortices.wxy*.081,0.0)-vec4(.5);
    float grain=(threads.x+threads.y*.438)*.802;
    float fuelAir=clamp(.441+grain*.93+noise*.917+vortices.w*.56+detailEddy.w*.29,.04,1.0);
    skirt=rim*clamp(.669+grain*1.76+noise*.77+.188*shearPulse,.08,1.31);
    // The tight combustion wave packet is strongest in the first
    // few diameters. Afterburner light lives along the shear boundary,
    // a methalox jet has a long cyan core and shorter hot knots.
    float induction=1.0-smoothstep(.26,.86,y);
    float natural=fyWind.w;
    float burning=clamp(.37+vortices.x*.57+noise*1.52+detailEddy.y*.43,.02,1.0);
    float blend=smoothstep(.081,.57,y)*outer*burning;
    float stem=exp(-y*15.61)*(1.0-smoothstep(.73,.982,mantle));
    float lip=(1.0-smoothstep(.04,.143,y))*exp(-abs(normalized-.756)*6.26);
    float stream=.373+.574*fuelAir+.752*grain+(.103+.176*unstable)*shearPulse;
    float turbulent=mix(1.0,clamp(.827+1.663*noise+.86*detailEddy.y,.08,1.4),smoothstep(.211,.78,y));
    float contact=mix(.763,.389,fuel);
    float layerHeat=skirt*contact+core*mix(.221,.097,fuel)+outer*.046;
    density=(layerHeat+stem*.751+lip*(.271+grain*.59))*max(.23,stream)
      +shock*(.95+.118*eddy)+blend*mix(.184,.439,fuel)*(1.0+.327*shearPulse);
    density=density*gate*mix(.38,1.0,induction)*turbulent;
    energy=clamp(core*.12+shock*.852+spine*.05+stem*.148+fuelAir*.114+lip*.117,0.0,1.0);
    vec3 inside=mix(fyBody.rgb,fyCore.rgb,smoothstep(.17,.761,energy));
    vec3 film=mix(fyEdge.rgb,fyBody.rgb,.19+skirt*.65);
    tint=mix(film,inside,clamp(.18+core*.27+shock*1.78+spine*.28,0.0,1.0));
    vec3 hot=mix(vec3(6.7,2.12,.667),vec3(3.43,.57,.291),fuel);
    float chem=smoothstep(.04,.413,shock+core*.179)*(1.0-skirt*.61)*induction;
    float mixHeat=clamp((.59+fuelAir*.39)*chem*(1.0-fuel)+
      smoothstep(.12,.77,y+noise*.43)*(.19+.58*burning)*fuel*(1.0-skirt*.51),0.0,.73);
    tint=mix(tint,hot,natural*mixHeat);
    tint=tint*(.501+energy*.394+shock*.92+fuelAir*.47+grain*.32+stem*.31+.061*shearPulse);
  `}var R=`
  // Geometry at the nozzle exit defines the fans. In vacuum they open
  // immediately. Weak inner and outer sheets spread apart, gas density
  // falls off and the only flicker is carried downstream from the bell.
  float fan=1.0-pressure;
  float release=fyZ.y*(1.0-smoothstep(.22,.96,y));
  float gradient=.29+.518*fan+release*.11;
  aperture=.28+y*gradient;
  vec2 u=(p+shear.xy*.076*y)/aperture;
  float d=length(u);
  float angle=atan2(p.y,p.x+.00001);
  float age=t-y*.62;
  float shove=.52*sin(age*17.82+sin(7.86*age))+.48*fyZ.x;
  vec4 ribbons=fieldAt(vec3(u*.861,phase*.83-age*.28)+shear.zxy*.035,0.0)-vec4(.5);
  float filament=ribbons.x*.652+ribbons.y*.661+vortices.x*.18;
  float mottling=clamp(.65+filament*1.24+noise*.65,.064,1.3);
  // Match the footprint of a ray interval, especially when looking
  // into the bell. Sampling a sheet thinner than the interval produces
  // false compression rings. Preserve the integrated light of each fan.
  vec2 normalFan=u/max(d,.0001);
  float arc=dot(vec2(-normalFan.y,normalFan.x),ray.xz)*segment/max(radius,.015);
  float modulation=exp(-87.0*arc*arc);
  float sections=1.0+(.153*cos(angle*17.0+.84*sin(age*1.96)+.746*noise)+.074*cos(angle*29.0))*modulation;
  float slopeFan=(2.0*dot(normalFan,ray.xz)-d*gradient*ray.y/stretch)/aperture;
  float deltaFan=slopeFan*segment;
  float variance=deltaFan*deltaFan*.316;
  float off=d+(noise*.17+filament*.057-shove*.038)*(.137+y);
  float width0=.061+.233*y;
  float width1=.132+.191*y;
  float peak0=inversesqrt(width0*width0+variance);
  float peak1=inversesqrt(width1*width1+variance);
  float wall=(off-.925)*peak0;
  float shoulder=(off-.583)*peak1;
  skirt=exp(-wall*wall)*sections*width0*peak0;
  float plenum=exp(-shoulder*shoulder)*width1*peak1;
  float primary=exp(-off*off*3.48);
  float fringe=exp(-d*d*.93)*mottling*sections;
  float taper=exp(-y*4.86)*(1.0-smoothstep(.724,1.0,radius));
  float lip=(1.0-smoothstep(.31,1.0,off))*exp(-y*25.4);
  shock=pressure*exp(-y*4.31)*smoothstep(.0,.91,.5+.5*cos(y*39.0))*primary;
  density=(primary*.281+skirt*.473+fringe*.157+plenum*.367+lip*.952+shock)*taper*gate;
  density=density*clamp(.67+.48*mottling+.09*shove,.4,1.41);
  energy=clamp(primary*.348+plenum*.376+exp(-y*9.72)*.51+skirt*.199+filament*.228,0.0,1.0);
  tint=mix(fyEdge.rgb,fyBody.rgb,smoothstep(.068,.738,energy));
  tint=mix(tint,fyCore.rgb,pow(smoothstep(.353,.982,energy+lip*.264),1.87));
  tint=tint*(.414+.362*mottling+plenum*.297+lip*.362+skirt*.147);
`,z=`
  // Rotating, diffuse excitation in the annular channel. The cathode
  // is mounted above the outer ring. Its thin jet bends towards the
  // main discharge while the axial core remains almost stationary.
  float turn=atan2(p.y,p.x+.00001);
  float rotation=turn*3.0-6.64*t+1.17*sin(turn+3.99*t)+phase*4.7;
  float spokes=.83+.139*sin(rotation-13.0*y)+.037*cos(13.0*turn+rotation*1.36);
  vec2 vent=vec2(-.373,.101)*exp(-9.43*y);
  float plume=length(p-vent+shear.zw*y*.096)/(.017+.307*y);
  float neutral=exp(-plume*plume*1.072)*exp(-11.89*y)*smoothstep(.013,.029,y);
  float d=length(p+(shear.xw*.091+vortices.zy*.043)*y);
  float nearRing=.282-.253*smoothstep(.0,.32,y);
  float thickness=.032+.486*y;
  float stepSize=segment*(2.0*length(ray.xz)+.61*abs(ray.y)/stretch);
  float filtered=inversesqrt(thickness*thickness+stepSize*stepSize*.278);
  float x=(d-nearRing+noise*.061*y)*filtered;
  float annulus=exp(-x*x*1.37)*thickness*filtered;
  float halo=exp(-x*x*.35);
  float jet=exp(-abs(d-.276)*14.31)*exp(-y*12.7);
  aperture=.028+.249*y;
  float center=d*inversesqrt(aperture*aperture+stepSize*stepSize*.16);
  float beam=exp(-center*center);
  float glow=exp(-d*d*8.46);
  skirt=annulus*(spokes+noise*.278);
  density=((skirt*.69+halo*.146+glow*.097+jet*.211)*exp(-y*12.47)+
    (beam*.855+glow*.083)*exp(-y*7.61)+neutral*1.86)*gate*(1.0-smoothstep(.71,.95,d));
  density=density*clamp(.964+noise*.313+vortices.z*.179,.54,1.25);
  energy=clamp(annulus*.62+jet*.64+beam*.93+noise*.059+neutral,0.0,1.0);
  tint=mix(fyEdge.rgb,fyBody.rgb,clamp(energy+beam*.43,0.0,1.0));
  tint=mix(tint,fyCore.rgb,smoothstep(.59,1.14,energy+.3*jet)*exp(-y*10.61));
  tint=tint*(.48+skirt*.93+jet*.63+beam*.94+neutral*.72);
`,B=`
    float alpha=1.0-exp(-optical*density);
    vec3 color=tint*(.33+throttle*.71)*flicker;
    if(fyTime.w==1.0){color=vec3(density);}
    if(fyTime.w==2.0){color=vec3(energy,shock,skirt);}
    if(fyTime.w==3.0){color=vec3(.5)+shear.xyz;}
    if(fyTime.w==4.0){color=vec3(shock,skirt,aperture);}
    if(fyTime.w==5.0){color=vec3(.06,.41,.81);alpha=optical*.09;}
    integral=integral+color*(transmit*alpha);
    transmit=transmit*(1.0-alpha);
    if(transmit<.004){break;}
  }
  return vec4(integral/max(.0001,1.0-transmit),1.0-transmit);
`,se=Object.freeze({afterburner:oe(!1),methalox:oe(!0),vacuum:R,hall:z});function ce(e,t){let n=e===`hall`||e===`vacuum`,r=t<24?n?29:22:t<48?n?46:38:64;return(ae+se[e]+B).replaceAll(`STEPS`,r+`.0`).replaceAll(`COUNT`,String(r))}function V(e,t,r){let i=new s,c=[],l=[];for(let t=0;t<e;t++){let n=(t+.5)/e-.5;c.push(-.5,-.5,n,.5,-.5,n,.5,.5,n,-.5,.5,n);let r=t*4;l.push(r,r+1,r+2,r,r+2,r+3)}if(r){let e=new o;i.setIndex(e.index),i.setAttribute(`position`,e.attributes.position)}else i.setIndex(l),i.setAttribute(`position`,new d(c,3));for(let e of[`fyPort`,`fyExtent`,`fyLean`])i.setAttribute(e,new n(new Float32Array(t*4),4));return i.instanceCount=0,i.boundingSphere=new a,i}var H=(e,t)=>`
  attribute vec4 fyPort, fyExtent, fyLean;
  void main() {
    ${t?`vNozzle=fyLean;`:``}
    float perspective=1.-fyEye.w;
    vec3 shift=vec3(fyLean.x+fyWind.x,0.,fyLean.y+fyWind.y);
    vec3 middle=fyPort.xyz+(shift+vec3(0.,1.,0.))*fyExtent.y*.5;
    vec3 eye=fyEye.xyz-middle*perspective;
    vec2 slope=fyLean.zw/fyExtent.xz;
    float dy=(eye.y-dot(slope,eye.xz))/max(.12,1.-dot(shift.xz,slope));
    vec3 local=(vec3(eye.x,dy,eye.z)-shift*dy)/fyExtent.xyz;
    ${e?`vec3 q=position;`:`
    vec3 a=abs(local);
    float major=max(a.x,max(a.y,a.z));
    vec3 q;
    if(a.x>=a.y && a.x>=a.z)q=vec3(position.z*sign(local.x),position.y,position.x);
    else if(a.y>=a.z)q=vec3(position.x,position.z*sign(local.y),position.y);
    else q=vec3(position.x,position.y,position.z*sign(local.z));
    `}
    vec3 p=q+vec3(0.,.5,0.);
    vec3 world=fyPort.xyz+p*fyExtent.xyz+shift*(p.y*fyExtent.y);
    world.y+=dot(p.xz,fyLean.zw);
    ${e?`
    vLocal=vec4(p,fyPort.w);
    vDetail=vec4(q*perspective-local,fyExtent.w);
    vEyeZ=-(modelViewMatrix*vec4(world,1.)).z;
    `:`
    vec3 ray=clamp((local-q*perspective)/max(.0001,abs(major-position.z*perspective)),-2.,2.);
    vLocal=vec4(p,ray.x);
    vDetail=vec4(fyPort.w,fyExtent.w,ray.yz);
    `}
    gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
  }`;function le({attribute:e,vec3:t,vec4:n,select:r,positionGeometry:i},a){let o=e(`fyPort`,`vec4`),s=e(`fyExtent`,`vec4`),c=e(`fyLean`,`vec4`),l=a.fyEye.w.oneMinus(),u=t(c.x.add(a.fyWind.x),0,c.y.add(a.fyWind.y)),d=o.xyz.add(u.add(t(0,1,0)).mul(s.y.mul(.5))),f=a.fyEye.xyz.sub(d.mul(l)),p=c.zw.div(s.xz),m=f.y.sub(p.dot(f.xz)).div(u.xz.dot(p).oneMinus().max(.12)),h=t(f.x,m,f.z).sub(u.mul(m)).div(s.xyz),g=h.abs(),_=g.x.max(g.y).max(g.z),v=a.fyClip?i:r(g.x.greaterThanEqual(_),t(i.z.mul(h.x.sign()),i.y,i.x),r(g.y.greaterThanEqual(g.z),t(i.x,i.z.mul(h.y.sign()),i.y),t(i.x,i.y,i.z.mul(h.z.sign())))),y=v.add(t(0,.5,0)),b=o.xyz.add(y.mul(s.xyz)).add(u.mul(y.y.mul(s.y))).add(t(0,y.xz.dot(c.zw),0));if(a.fyClip)return{point:n(y,o.w),position:b,detail:n(v.mul(l).sub(h),s.w)};let x=h.sub(v.mul(l)).div(_.sub(i.z.mul(l)).abs().max(1e-4)).clamp(-2,2);return{point:n(y,x.x),position:b,detail:n(o.w,s.w,x.yz)}}async function ue({renderer:e,kind:n,capacity:a,count:o,preset:s,seed:u,groundY:d,sceneDepth:f,medium:p}){let m=se[n];if(m&&(f=null),f&&!f.isDepthTexture)throw TypeError(`Expected an opaque scene DepthTexture`);let h=!!f,g=n===`gas`,_=m||[`wood`,`front`,`jet`,`magic`,`wick`,`gas`].includes(n)?ne():null,y=n===`wood`?te({seed:u,preset:s,count:o,capacity:a}):null,b={...p?.uniforms};for(let e of[`fyTime`,`fyWind`,`fyX`,`fyY`,`fyZ`,`fyEdge`,`fyBody`,`fyCore`])b[e]=new r;m||(b.fyEye=new r),h&&(b.fyClip=new r);let{fyX:x,fyZ:S,fyTime:C,fyWind:ee}=b;y&&b.fyY.set(y.layers,y.margin,0,0);let w=n===`arc`||a>12&&n===`wood`||n===`front`&&o<=12?1:n===`front`||n===`ash`||o<20?2:3,T=V(m||h?0:o,a,m||h),{fyPort:E,fyExtent:D,fyLean:O}=T.attributes,k;try{k=await v({renderer:e,name:`fy`+n+(h?`Chord`:``),uniforms:b,field:p?.detail??_?.map,fuel:p?.texture??y?.texture,sceneDepth:f,nozzle:g,display:n!==`ash`,options:h?{side:1,depthTest:!1}:void 0,body:m?ce(n,o):I(n,w,h?o:0),glVertex:m?L:H(h,g),nodeVertex:m?ie:le})}catch(e){throw _?.release(),y?.dispose(),T.dispose(),e}let A=new l(T,k);A.name=`FireyJS • `+n,A.renderOrder=5;let j=new t,M=new c,re=new i,N=T.boundingSphere.center,P=n===`wood`?6.37:n===`gas`?4.78:n===`arc`?13:7;C.z=h?P:P/(o*w),S.w=1/o;let F=k.isShaderMaterial&&k.uniforms.fyLayers,ae=m||h?1:Math.max(1,o*.262);A.onBeforeRender=(e,t,n)=>{if(F&&(F.value=e?.isWebGLRenderer&&e.outputColorSpace===`srgb`&&e.getRenderTarget()===null&&C.w===0?ae:0),m&&d!=null){let e=A.matrixWorld.elements,t=e[1],n=e[5],r=e[9];b.fyY.set(t*D.getX(0),(n+t*O.getX(0)+r*O.getY(0))*D.getY(0),r*D.getZ(0),e[13]-d+t*E.getX(0)+n*E.getY(0)+r*E.getZ(0))}M.copy(A.matrixWorld).invert(),h&&b.fyClip.set(n.near,n.far,0,0),n.isOrthographicCamera?(n.getWorldDirection(j).negate(),h?j.applyMatrix3(re.setFromMatrix4(M)):j.transformDirection(M)):j.setFromMatrixPosition(n.matrixWorld).applyMatrix4(M),(m?x:b.fyEye).set(j.x,j.y,j.z,+!!n.isOrthographicCamera)};function oe(e,t,n,r,i,a,o,s,c,l=0,u=0,d=0,f=0){y?.layers>1&&(s=e%y.layers*128+(s%128+128)%128),E.setXYZW(e,t,n,r,s),D.setXYZW(e,i,a,o,c),O.setXYZW(e,l,u,d,f)}function R(e,t,n,r){x.set(e,t,n,r)}function z(e,t){let n=D.getY(0)*1.84;S.x=Math.tanh(n*e/Math.max(1e-5,D.getX(0)))*1.32,S.y=Math.tanh(n*t/Math.max(1e-5,D.getZ(0)))*1.32}function B(e,t){S.x=e,S.y=t}function ue(e,t){x.set(e,t,0,0)}function de(e,t){D.setW(e,t),e===0&&(D.needsUpdate=!0)}function fe(e){if(T.instanceCount=e,A.visible=e>0,!e)return;E.needsUpdate=D.needsUpdate=O.needsUpdate=!0,N.set(0,0,0);for(let t=0;t<e;t++)N.x+=E.getX(t),N.y+=E.getY(t)+D.getY(t)*.5,N.z+=E.getZ(t);N.multiplyScalar(1/e);let t=0;for(let n=0;n<e;n++){let e=Math.hypot(E.getX(n)-N.x,E.getY(n)-N.y,E.getZ(n)-N.z),r=Math.hypot(O.getX(n),O.getY(n));t=Math.max(t,e+D.getY(n)*(2.1+r)+D.getX(n)+D.getZ(n))}T.boundingSphere.radius=t}function U(e){b.fyEdge.fromArray(e.edge),b.fyEdge.w=1,b.fyBody.fromArray(e.body),b.fyBody.w=1,b.fyCore.fromArray(e.core),b.fyCore.w=1}function W(e,t,n,r,i,a=1,o=!0,s=-1,c=2){return C.set(e,t,C.z,i),ee.set(n,r,a,+!!o),m||(b.fyY.z=s,b.fyY.w=c),A.visible=T.instanceCount>0&&t>0&&i!==6,A.visible&&y?y.update(e):1}function pe(){y?.dispose(),_?.release(),T.dispose(),k.dispose(),A.removeFromParent()}return{mesh:A,write:oe,wick:ue,feed:R,bend:z,chamber:B,gain:de,commit:fe,tint:U,update:W,dispose:pe,center:y?.center}}var de=Object.freeze({final:0,density:1,heat:2,flow:3,sheet:4,slices:5,particles:6}),fe=16761447,U=(e,t,n,r)=>_(e,t,n,r),W=e=>p(e)()*37;function pe(e){return e===`gas`?Array.from({length:28},(e,t)=>{let n=t*g/28,r=Math.cos(n),i=Math.sin(n);return{position:[r*.042,0,i*.042],tilt:[r*.564,i*.564],gain:.97+.047*Math.sin(5.638*t)}}):e===`wall`?Array.from({length:9},(e,t)=>({position:[(t-4)*.79,0,Math.sin(t*3.1)*.07],height:2.55+.33*Math.sin(t*2.7)})):[{}]}function me(e,t,n,r,i){let a=h(t.position??[0,0,0],3,`position`),o=h(t.tilt??[0,0],2,`tilt`);return e.x=a[0],e.y=a[1],e.z=a[2],e.tiltX=o[0],e.tiltZ=o[1],e.width=U(t.width??n.width,`width`,1e-5,1e5),e.height=U(t.height??n.height,`height`,1e-5,1e5),e.depth=U(t.depth??n.depth??e.width,`depth`,1e-5,1e5),e.gain=U(t.gain??1,`gain`,0,2),e.phase=U(t.phase??W(i+r*173),`phase`),e}async function G({renderer:t,preset:n=`campfire`,quality:r=`balanced`,seed:i=6138,ports:a=pe(n),capacity:o=a.length,light:s=!0,wind:c=[0,0],intensity:l=1,palette:d,smoke:p,sparks:g=1,debug:_=`final`,width:v,height:te,depth:ne,pressure:E,groundY:D,particles:O=!0,initialBurst:k=!0,coldStart:A=!1,repeat:j=!1,sparkPattern:M=`flare`,sceneDepth:re}={}){if(f(n,ee,`preset`),f(r,C,`quality`),U(i,`seed`),!Number.isInteger(o)||o<1||o>4096||a.length>o)throw RangeError(`Invalid port capacity`);if(![`flare`,`scale`,`electrode`].includes(M))throw RangeError(`Invalid sparkPattern`);let N=n===`spark`&&M===`electrode`,P=ee[n],F=C[r],I=[`afterburner`,`methalox`,`vacuum`,`hall`].includes(n),L=o>1&&(n===`gas`||n===`wall`),ie=!!A&&![`spark`,`ember`,`arc`].includes(P.kind),ae=ie?0:-1/0,oe={...P,width:v??P.width,height:te??P.height,depth:ne};if(D!=null&&(U(D,`groundY`),!I||o!==1))throw RangeError(`groundY applies to a single exhaust port`);let R=n===`vacuum`||n===`hall`?0:1,z=new u;z.name=`FireyJS • `+n;let B={time:0,power:0,windX:0,windZ:0,draftX:0,draftZ:0,palette:null,fracture:null,burstAt:null,radiance:1,ash:0,soot:0,debug:0,lit:!0};n===`embers`&&(B.center={x:0,y:.064,z:0});let se=Array.from({length:o},()=>({})),ce=Array.from({length:o},()=>({})),V=[],H=s?new e(16745268,0,1,2):null,le=k&&n===`spark`?0:-1/0,W,G,he=!1,K=le;B.burstStrength=1;let q=-1/0,J=ae,Y=1,ge=``,_e=0,X=P.kind===`wood`,Z=P.kind===`wick`,ve=X||Z?m(!0):null,ye=(Z?.173:.528)/P.speed,be=P.kind===`jet`,xe=P.kind===`magic`,Se=P.kind===`arc`?.106:X?.532:n===`lighter`?.109:Z?.238:P.kind===`gas`?.145:.35,Q=I?n===`afterburner`?.78:n===`hall`?.774:n===`vacuum`?.51:.48:P.kind===`arc`?.048:X?.69:Z?.215:P.kind===`gas`?.131:.27,Ce=X?.066:n===`lighter`?.107:0,$=+!ie,we=0,Te=!1;function Ee(e){return B.lit?$+(1-$)*b(Ce,Q,e-J):$*(1-b(0,Se,e-q))}let De=e=>Math.max(0,(B.lit?e:Math.min(e,q))-J),Oe=(e,t)=>e.residual+(1-e.residual)*b(0,n===`gas`?.08:.228,t-e.delay),ke=0,Ae=0;function je(e={}){let t=f(e.palette??(ge||P.palette),S,`palette`),r=S[t],i=e.wind;i!==void 0&&h(i,2,`wind`);let a=U(e.pressure??R,`pressure`,0,1),o=U(e.intensity??Y,`intensity`,0,2),s=U(e.smoke??_e,`smoke`,0,2),c=U(e.sparks??B.ash,`sparks`,0,2),l=e.debug===void 0?B.debug:de[f(e.debug,de,`debug`)];if(i){let e=I?0:n===`stove`?.009:n===`lamp`?.031:P.kind===`gas`?.035:P.kind===`wick`?.12:.085;B.windX=y(i[0]*e,-1.1,1.1),B.windZ=y(i[1]*e,-1.1,1.1)}return R=a,Y=o,B.ash=c,B.soot=_e=s,B.debug=l,ge!==t&&(B.palette=r,ge=t,W?.tint(r),H?.color.set(N?10267391:n===`spark`?fe:r.light)),z}function Me(e){if(!Array.isArray(e)||e.length>o)throw RangeError(`Port capacity exceeded`);for(let t=0;t<e.length;t++)me(ce[t],e[t],oe,t,i);V.length=e.length,ke=0,Ae=0;for(let t=0;t<e.length;t++){let r=V[t]=Object.assign(se[t],ce[t]);L&&(r.residual??=0,r.delay=n===`gas`?Math.acos(y((-.591*r.x+.8066*r.z)/Math.max(1e-4,Math.hypot(r.x,r.z)),-1,1))*.082:Math.abs(2*t+1-e.length)/e.length*.39),W?.write(t,r.x,r.y,r.z,r.width,r.height,r.depth,r.phase,r.gain,r.tiltX,r.tiltZ),H&&r.gain*r.height>Ae&&(Ae=r.gain*r.height,ke=r.height,H.position.set(r.x+r.tiltX*r.height*.27,r.y+r.height*.28,r.z+r.tiltZ*r.height*.27),H.distance=r.height*(P.kind===`wick`?20:5.8))}H&&V.length===1&&[`campfire`,`barrel`,`stove`,`brazier`].includes(n)&&(H.position.y=V[0].y+V[0].height*.405),H&&(n===`wall`||n===`gas`)&&V.length>1&&Ne(),W?.commit(V.length)}function Ne(){let e=V.length,t=0,r=0,i=0,a=0,o=0,s=0;for(let n=0;n<e;n++){let e=V[n];t+=e.x,r+=e.y,i+=e.z,a+=e.height,o+=e.width}if(t/=e,r/=e,i/=e,n===`wall`)H.position.set(t,r+a/e*.261,i);else{for(let n=0;n<e;n++)s=Math.max(s,Math.hypot(V[n].x-t,V[n].y-r,V[n].z-i));H.position.set(t,r+a/e*.933,i),H.distance=(s+o/e*.5)*5.92}}function Pe(e){if(he)return B;let t=B.time=U(e,`time`,0),r=t-K;B.burstAt=n===`spark`&&r>=0&&Number.isFinite(K)?K:null;let a=B.burstAt==null?0:B.burstStrength*(N?.93*Math.exp(-r*15)+.346*Math.exp(-((r-.104)**2)/421e-6):Math.exp(-r*(M===`scale`?18:8))),o=Y*(n===`spark`?a:Ee(t));if(B.power=o,be){let e=n===`dragon`?.281:.179,r=j?w(n,t):1,i=j?w(n,t-e):1,a=j?w(n,t-2*e):1,s=j?w(n,t-3*e):1;B.valve=o*r,B.supply=j?o:null,B.power=o*(.413*r+.327*i+.183*a+.077*s),W.feed(r,i,a,s)}let s=t-q,c=t-J;B.cutAge=B.lit?null:Math.max(0,s),B.ignitionAge=B.lit&&Number.isFinite(c)?c:null;let l=1;if(L&&(B.frontAge=Math.min(1,De(t))),L&&W&&V.length&&(Te||B.frontAge<.851)){l=0;let e=n===`gas`;for(let t=0;t<V.length;t++){let n=V[t],r=B.frontAge-n.delay,i=Oe(n,B.frontAge),a=e?.27*b(0,.07,r)*(1-b(.067,.18,r)):0;W.gain(t,n.gain*(i+a*(1-n.residual))),l+=i}l/=V.length,Te=B.frontAge<.851}let u=B.lit?-1:b(0,Se,s)*(X?.67:.47)-.13,d=B.lit&&c<Q?.058+1.12*($+(1-$)*b(X?Ce:0,Q,c)):2,f=P.kind===`wick`?n===`match`?1.36:n===`lighter`?.77:n===`lamp`?.21:.35:P.kind===`jet`?+(n===`dragon`):R,p=X||Z?x(t,Z?.121:.328,i*.017):1;B.draftX=B.windX*p,B.draftZ=B.windZ*p;let m=B.draftX,h=B.draftZ;if(ve){ve.begin(B.instantWind?0:t,B.windX,B.windZ);let e=ve.over(ye),n=x(t,ye,i*.017);m=e.x*n,h=e.z*n;let r=ve.over(ye*.218),a=x(t,ye*.218,i*.017);W.bend(a*r.x-m,a*r.z-h)}if(B.aloftX=m,B.aloftZ=h,B.radiance=W?.update(t*P.speed,B.power>0?o:0,m,h,B.debug,f,ge===P.palette,u,d)??1,Z){let e=t*P.speed+i*.013,r=(.57*Math.sin(5.41*e+.83*Math.sin(2.07*e))+.32*Math.sin(11.57*e+.47)+.126*Math.cos(21.3*e))*(.291+.523*f),a=$===1||!B.lit?0:(1-$)*b(.032,.16,c)*(1-b(.22,.91,c));W.wick(a,r),B.radiance=1+r*.142+a*(n===`match`?1.17:.16)}if(B.radiance*=l,xe){let e=t*P.speed;B.radiance=.99+.157*Math.sin(e*4.673+.783*Math.sin(1.389*e))}if(be){let e=t*P.speed+i*.016;B.radiance=.979+.087*Math.sin(7.31*e+.53*Math.sin(4.316*e))+.062*Math.cos(12.74*e)}if(I){let e=t*P.speed+i*.016,r=n===`methalox`,a=n===`hall`,o=Math.sin(e*6.38+.71*Math.sin(1.412*e))*.459+Math.sin(e*15.353+.938*Math.sin(2.46*e))*.317+Math.cos(22.116*e)*.224,l=B.lit?(1-$)*b(.08,Q,c)*(1-b(Q,1.53*Q,c)):0;B.radiance=1+o*(r?.073:a?.029:.057)+l*(a?.09:.26),B.linerHeat=B.lit?0:we*b(0,.36,s)*(1-b(.36,2.04,s)),W.chamber(o,l)}if(n===`embers`){let e=t*(1.12+.773*Math.hypot(B.draftX,B.draftZ)),n=.617*e-.977*Math.sin(e);B.radiance=.92+.157*Math.sin(e)+.118*Math.sin(n),B.center.x=.128*Math.sin(e-1.42)+.074*Math.sin(n),B.center.y=.049+.023*B.radiance,B.center.z=.137*Math.cos(n)+.058*Math.cos(e)}if(G?.update(t,V,B,B.debug,r,s,c,we),H){let e=t*P.speed+i*.001,r=Math.sin(e*7)*.078+Math.sin(e*13.4)*.052+Math.sin(e*23.1)*.041,a=P.kind===`arc`?.48+.52*Math.abs(Math.sin(t*37)):X||Z||I||be||xe||n===`embers`?B.radiance:l*(1+r*(P.kind===`gas`?.1:1)),o=N?.091:P.kind===`wick`?.062:P.kind===`arc`?.021:P.kind===`gas`?.035:.008;H.intensity=P.light*Math.max(o,ke*ke)*(Ae/Math.max(1e-6,ke))*B.power*a}return B}function Fe(e=B.time){U(e,`time`,0);let t=Ee(e);if(L)for(let n of V)n.residual=t*Oe(n,De(e));$=t,J=e,B.lit=!0,k&&(K=J,B.burstStrength=1)}function Ie(e=B.time){B.lit&&(U(e,`time`,0),$=Ee(e),we=$*Y,q=e,B.lit=!1,K=-1/0)}function Le(){if(B.burstStrength=1,L)for(let e of se)e.residual=0;return q=-1/0,J=ae,we=0,K=le,B.lit=!0,$=+!ie,Pe(0)}function Re(){he||(he=!0,W?.dispose(),G?.dispose(),H?.dispose(),H?.removeFromParent(),z.removeFromParent())}je({wind:c,intensity:l,palette:d,smoke:p??P.smoke,sparks:g,debug:_,pressure:E}),Me(a);try{if(![`spark`,`ember`].includes(P.kind)){let e=o>12&&P.kind!==`gas`?Math.max(12,Math.round(F.slices*.69)):F.slices;W=await ue({renderer:t,kind:n===`city`||n===`forest`?`front`:P.kind,capacity:o,count:e,preset:n,seed:i,groundY:D,sceneDepth:re}),W.center&&(B.center=W.center),W.tint(B.palette),z.add(W.mesh),Me(a)}O&&(G=await T({renderer:t,seed:i,profile:P,tier:F,preset:n,sparkPattern:M}),G.sparks&&z.add(G.sparks.mesh),G.vapor&&z.add(G.vapor.mesh)),H&&z.add(H),Pe(0)}catch(e){throw Re(),e}return{object:z,light:H,profile:P,preset:n,quality:r,state:B,capacity:o,setPorts:Me,set:je,update:Pe,ignite:Fe,extinguish:Ie,reset:Le,burst(e=B.time,t=1){U(e,`time`,0),B.burstStrength=U(t,`strength`,0,1),K=e},get portCount(){return V.length},get needsFrame(){return!he&&V.length>0&&(B.lit&&Y>0&&(n!==`spark`||B.time-K<1)||B.time-q<2.1)},dispose:Re}}export{de as n,ue as r,G as t};