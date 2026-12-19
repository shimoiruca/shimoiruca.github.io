// 動くもの(人・ケージ・炭車・電車・船・閘門・潮・煙)と、時刻・カメラ・操作。
'use strict';
{
const $=id=>document.getElementById(id), calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const canvas=$('view');
const R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;
const cam=new THREE.PerspectiveCamera(52,1,.1,6000);
const S={t:13.5,v:0,rate:1,play:true,crowd:1,hoist:1,mode:'orbit',place:'shaft',cut:false,trams:0,loads:0};
const H=()=>((S.t%24)+24)%24;

/* ---------- 空と光 ---------- */
const sky={top:new THREE.Color(),hor:new THREE.Color(),sun:V(0,1,0),sc:new THREE.Color(),night:0};
const keys=[[0,0x0a1022,0x1c2740,0x8fa6d8,.35,.5],[4.8,0x111a34,0x35405c,0x8fa6d8,.35,.55],[5.8,0x40598c,0xe0a184,0xff9a5c,1.1,.9],[7.2,0x5d8fc4,0xe6d3b8,0xffd2a0,2.5,1.4],[10,0x4d8ccb,0xc9dbe4,0xfff1dc,3.2,1.7],[15,0x4f8ac4,0xd2d9d6,0xffeccb,3.1,1.6],[16.9,0x5f80ad,0xeec796,0xffb873,2.6,1.3],[17.9,0x474f80,0xe88a5a,0xff7c40,1.2,.9],[18.9,0x1c2548,0x5c4c66,0x8fa6d8,.3,.65],[20,0x0a1022,0x1f2942,0x8fa6d8,.35,.5],[24,0x0a1022,0x1c2740,0x8fa6d8,.35,.5]].map(k=>[k[0],new THREE.Color(k[1]),new THREE.Color(k[2]),new THREE.Color(k[3]),k[4],k[5]]);
const sun=new THREE.DirectionalLight(0xffffff,3),hemi=new THREE.HemisphereLight(0xcfe0f0,0x7a6a55,1.5);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.25;scene.add(sun,sun.target,hemi);
const fog=new THREE.FogExp2(0xffffff,.00095);scene.fog=fog;
const FOGC='float fd=length(vW-cameraPosition);c=mix(c,hor,1.-exp(-fd*fd*dens*dens));';
const uS={top:{value:sky.top},hor:{value:sky.hor},sun:{value:sky.sun},sc:{value:sky.sc},night:{value:0},time:{value:0},dens:{value:.00095},px:{value:1},li:{value:1}};
const dome=new THREE.Mesh(new THREE.SphereGeometry(4500,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:uS,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 top,hor,sun,sc;uniform float night,time;varying vec3 d;
 float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i.xyx),h((i+vec2(1,0)).xyx),f.x),mix(h((i+vec2(0,1)).xyx),h((i+1.).xyx),f.x),f.y);}
 void main(){vec3 v=normalize(d);float e=max(v.y,0.);vec3 c=mix(hor,top,pow(e,.48));
 float s=max(dot(v,sun),0.);c+=sc*(pow(s,900.)*6.+pow(s,24.)*.22)*(1.-night*.85);
 if(v.y>.02){vec2 p=v.xz/(v.y+.12)*2.2+time*.004;float q=n2(p)*.55+n2(p*2.3)*.3+n2(p*5.1)*.15;c=mix(c,mix(hor*1.12+sc*.08,vec3(1.),.25)*(1.-night*.75),smoothstep(.52,.8,q)*.62*smoothstep(.02,.2,v.y));}
 vec3 g=floor(v*260.);c+=step(.9986,h(g))*night*smoothstep(.05,.3,v.y)*.9;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);
// 有明海の向こうの雲仙
const unzen=(()=>{const p=[[-1900,0]];for(let i=0;i<=60;i++){const x=-1900+i*63,f=i/60;p.push([x,20+330*Math.exp(-(((f-.46)/.13)**2))+210*Math.exp(-(((f-.6)/.1)**2))+150*Math.exp(-(((f-.3)/.12)**2))+12*Math.sin(i*1.9)])}p.push([1900,0]);
 const m=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(p.map(a=>new THREE.Vector2(...a)))),new THREE.MeshBasicMaterial({fog:false}));m.rotation.y=PI/2;m.position.set(-3600,-10,60);scene.add(m);return m})();

/* ---------- 水 ---------- */
const water=(w,d,x,z,y)=>{const q=new THREE.PlaneGeometry(w,d);q.rotateX(-PI/2);const m=new THREE.Mesh(q,new THREE.ShaderMaterial({uniforms:uS,vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform vec3 top,hor,sun,sc;uniform float time,dens,night,li;varying vec3 vW;void main(){vec2 p=vW.xz;float a=1./(1.+length(vW-cameraPosition)*.006);
 vec2 g=vec2(cos(p.x*.55+p.y*.2+time*1.3)+.7*cos(p.x*1.3-p.y*.9+time*2.1)+.5*cos(p.x*3.1+p.y*2.3-time*2.9),sin(p.y*.6-p.x*.25+time*1.1)+.7*sin(p.y*1.5+p.x*.8-time*1.9)+.5*sin(p.y*2.9-p.x*2.4+time*3.1))*.07*a;
 vec3 n=normalize(vec3(g.x,1.,g.y)),v=normalize(cameraPosition-vW),r=reflect(-v,n);float f=.04+.96*pow(1.-max(dot(n,v),0.),5.);
 vec3 c=mix(vec3(.10,.17,.17)*(hor*.9+.06)*li,mix(hor,top,pow(max(r.y,0.),.5)),clamp(f+.12,0.,1.));c+=sc*pow(max(dot(r,sun),0.),180.)*2.4*(1.-night*.6);${FOGC}gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));m.position.set(x,y,z);scene.add(m);return m};
const sea=water(3400,3600,-2300,20,-4),dockW=water(200,120,-500,0,DOCK);

/* ---------- 煙と湯気 ---------- */
const smokeN=1700,src=[...stacks.map(s=>[s[0],s[2]+1,s[1],1.5,.16]),[-226,19.6,52,.6,.45],[-622,6,18,.35,.6],...stacks2.map(s=>[s[0],s[2]+.8,s[1],s[3]*.6,.3])];
const smoke=(()=>{const O=[],A=[];for(let i=0;i<smokeN;i++){const s=src[[0,1,2,0,1,2,0,1,2,3,4,5,6,7,5,6][i%16]];O.push(s[0],s[1],s[2]);A.push(rnd(),s[3],s[4],rnd())}
 const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(O,3));q.setAttribute('a',new THREE.Float32BufferAttribute(A,4));
 const m=new THREE.Points(q,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:uS,vertexShader:`attribute vec4 a;uniform float time,px;varying float o,w;void main(){float l=fract(time*.028+a.x);vec3 p=position;p.y+=a.y*(34.*pow(l,.55)+3.*l);p.x+=a.y*(62.*l*l+16.*l)+sin(a.w*40.+l*7.)*5.*l*a.y;p.z+=a.y*(-14.*l*l)+cos(a.w*70.+l*6.)*7.*l*a.y;vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=a.y*(2.2+17.*l)*px/-v.z;gl_Position=projectionMatrix*v;o=smoothstep(0.,.04,l)*pow(1.-l,1.6);w=a.z;}`,
 fragmentShader:`uniform vec3 hor;uniform float li;varying float o,w;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;vec3 c=mix(vec3(.13,.12,.12),vec3(.8),w)*(hor*.6+.3)*(li*.8+.12);gl_FragColor=vec4(c,o*(1.-r*r)*.36);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));m.frustumCulled=false;m.renderOrder=5;scene.add(m);return m})();
// 夜の灯りのにじみ
const halo=(()=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(lamps.flatMap(l=>l.p.toArray()),3));q.setAttribute('color',new THREE.Float32BufferAttribute(lamps.flatMap(l=>l.c.toArray()),3));q.setAttribute('k',new THREE.Float32BufferAttribute(lamps.map(l=>l.k),1));
 const m=new THREE.Points(q,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true,uniforms:uS,vertexShader:'attribute float k;uniform float px,night;varying vec3 c;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float u=position.y<-5.5?.55:night;c=color*u;gl_PointSize=min(clamp(k,.6,2.)*3.4*px/-v.z,220.);gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*pow(max(1.-r,0.),2.4)*.75,1.);}'}));m.frustumCulled=false;m.renderOrder=6;scene.add(m);return m})();
const PL=[...Array(6)].map(()=>{const l=new THREE.PointLight(0xffffff,0,42,1.6);scene.add(l);return l});let plT=0;
function placeLights(dt){const c=focus(),und=under(),n=und?1:sky.night;plT-=dt;if(plT<0){plT=.4;const a=lamps.filter(l=>und?l.p.y<-5:l.p.y>-5).map(l=>[l,l.p.distanceToSquared(c)/l.k]).sort((a,b)=>a[1]-b[1]);PL.forEach((p,i)=>{const l=a[i][0];p.position.copy(l.p);p.color.copy(l.c);p.userData=l.k})}PL.forEach((p,i)=>{if(und&&i==5){p.position.copy(c);p.position.y-=.2;p.color.set(0xffe6c0);p.intensity=7;return}const d=p.position.distanceTo(c);p.intensity=n*(und?34:70)*p.userData*smooth(130,60,d)})}

/* ---------- 動く機械 ---------- */
const rope=()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,1,6),new THREE.MeshStandardMaterial({color:0x2c2a28}));scene.add(m);return m};
const span=(m,a,b)=>{const d=b.clone().sub(a),L=d.length();m.position.copy(a).add(b).multiplyScalar(.5);m.scale.set(1,L,1);m.quaternion.setFromUnitVectors(V(0,1,0),d.divideScalar(L))};
function shaft(x,H0,k,house,hy,coal,z0=0,D=DEEP){
  const r=1.55*k,top=H0-r,o={x,cages:[],sheaves:[],ropes:[]};
  for(const s of[-1,1]){
    const w=group(()=>{add(new THREE.TorusGeometry(r,.1,8,36),M.steel,0x3b3230);for(let i=0;i<8;i++)box(.08,r,.1,Math.cos(i*PI/4)*r/2,Math.sin(i*PI/4)*r/2,0,M.steel,0x6a4a3e,0,0,i*PI/4+PI/2);cyl(.2,.2,.5,0,-.25,0,M.steel,0x3b3230)});w.position.set(x+r,top,z0+s*1.15);scene.add(w);o.sheaves.push(w);
    const c=group(()=>{const C=0x9b5a3c;bx(2.1,.14,1.9,0,0,0,M.plank,0x8a735c);bx(2.2,.12,2,0,2.35,0,M.steel,C);for(const a of[-1,1])for(const b of[-1,1])bx(.1,2.35,.1,a*1,0,b*.92,M.steel,C);for(const b of[-1,1]){for(const y of[.5,1.0])bx(2,.06,.05,0,y,b*.92,M.steel,C);for(let i=0;i<7;i++)bx(.035,1,.035,-.85+i*.283,0,b*.92,M.steel,C)}beam(V(-.9,2.45,0),V(0,3.3,0),.08,M.steel,C);beam(V(.9,2.45,0),V(0,3.3,0),.08,M.steel,C);
      if(coal){bx(1.7,.8,1,0,.5,0,M.steel,0x5a4a40);bx(1.5,.3,.85,0,1.2,0,M.coal)}else bx(.14,.14,.14,0,2.15,0,M.deepglow,0xfff0d0)});scene.add(c);o.cages.push(c);
    const a=rope(),b=rope();b.material.color.set(0x3a3734);span(b,V(x+r+.3,top+r,z0+s*1.15),V(house,hy,z0+s*.8));o.ropes.push(a)}
  o.set=(f,spin)=>{[f,1-f].forEach((q,i)=>{const y=q*D+(q<.001?.12:0),z=z0+(i?1.15:-1.15);o.cages[i].position.set(x,y,z);span(o.ropes[i],V(x,y+3.3,z),V(x,top,z));o.sheaves[i].rotation.z=(i?1:-1)*spin})};
  o.top=top;o.r=r;return o}
const sh2=shaft(0,18.9,1,25.6,9,false),sh1=shaft(100,27,1.35,136,11,true),sh3=shaft(-112,22,1,-86.5,5.5,false,-160,-160),sh4=shaft(-50,26.5,1.1,-17.5,5.5,true,-160,-150);
const TR=44,DW=13;let hv=DW*.4; // ケージの片道と乗り降り(秒)。実際は約1分
const cagePos=t=>{const P2=2*(TR+DW),p=((t%P2)+P2)%P2;const e=u=>{const a=.12;return u<a?u*u/(2*a*(1-a)):u>1-a?1-(1-u)**2/(2*a*(1-a)):(u-a/2)/(1-a)};return p<DW?0:p<DW+TR?e((p-DW)/TR):p<2*DW+TR?1:1-e((p-2*DW-TR)/TR)};

const ez=u=>{const a=.18;return u<a?u*u/(2*a*(1-a)):u>1-a?1-(1-u)**2/(2*a*(1-a)):(u-a/2)/(1-a)};
// 炭車(第一竪坑→桟橋→選炭場→戻り)
const inst=(fn,n)=>{const o=group(fn),r=o.children.map(m=>{const i=new THREE.InstancedMesh(m.geometry,m.material,n);i.castShadow=i.receiveShadow=true;i.frustumCulled=false;scene.add(i);return i});return{m:r,set(i,x,y,z,ry,sy=1){mA.makeRotationY(ry).setPosition(x,y,z);if(sy!=1)mA.scale(vS.set(1,sy,1));for(const k of r)k.setMatrixAt(i,mA)},done(){for(const k of r)k.instanceMatrix.needsUpdate=true}}};
const mA=new THREE.Matrix4(),vS=V(1,1,1);
const NT=20,NU=14,body=()=>{bx(1,.75,1.6,0,.42,0,M.steel,0x77604e);bx(1.08,.1,1.68,0,1.12,0,M.steel,0x54453a);for(const a of[-1,1])for(const b of[-1,1])add(new THREE.CylinderGeometry(.22,.22,.1,10),M.steel,0x333333,mtx(a*.42,.22,b*.5,0,0,PI/2))};
const tubs=inst(body,NT+NU),tubCoal=inst(()=>{bx(.9,.3,1.45,0,1.05,0,M.coal);bx(.6,.18,1,0,1.33,0,M.coal)},NT+NU);
const loopP=[[90.5,-8],[90.5,-99],[109.5,-99],[109.5,-8]],loopL=[91,19,91,19],loopT=220;
const onLoop=s=>{s=((s%loopT)+loopT)%loopT;for(let i=0;i<4;i++){if(s<loopL[i]){const a=loopP[i],b=loopP[(i+1)%4],f=s/loopL[i];return[lerp(a[0],b[0],f),lerp(a[1],b[1],f),Math.atan2(b[0]-a[0],b[1]-a[1]),i]}s-=loopL[i]}};

// 斜坑の人車・炭車・ベルト、大浦坑の馬
const MC=4,ML=5.4,TILT=s=>Math.atan((slopeY(s+.5)-slopeY(s-.5))),mE=new THREE.Euler();
const manCar=()=>{const o=group(()=>{const C=0x3f5f4a;bx(1.7,.22,5,0,.34,0,M.steel,0x2c2a2a);bx(1.8,.6,.1,0,.55,2.45,M.plain,C);bx(1.8,.6,.1,0,.55,-2.45,M.plain,C);bx(1.9,.1,5.1,0,2.1,0,M.plain,C);for(const a of[-1,1])for(let i=0;i<4;i++)bx(.08,1.6,.08,a*.86,.5,-2.4+i*1.6,M.steel,C);for(let i=0;i<3;i++){bx(1.6,.1,.5,0,.95,-1.5+i*1.6,M.plank,0x9a7a54);bx(1.6,.6,.08,0,1,-1.22+i*1.6,M.plank,0x9a7a54)}for(const a of[-1,1])for(const b of[-1.5,1.5])add(new THREE.CylinderGeometry(.24,.24,.12,12),M.steel,0x222222,mtx(a*.44,.26,b,0,0,PI/2))});scene.add(o);return o};
const man={a:[...Array(MC)].map(manCar),b:[...Array(MC)].map(manCar),s:0,t:0},mRope=rope(),yRope=rope();
const seat=(o,x,s)=>{o.position.set(x,slopeY(s)+.02,SZ-s);o.rotation.x=TILT(s)};
const MT={up:16,run:42,low:12},manPos=t=>{const P2=MT.up+MT.low+2*MT.run;t=((t%P2)+P2)%P2;const A=-3,B=SEND+38;return t<MT.up?A:t<MT.up+MT.run?lerp(A,B,ez((t-MT.up)/MT.run)):t<MT.up+MT.run+MT.low?B:lerp(B,A,ez((t-MT.up-MT.run-MT.low)/MT.run))};
const sTub=inst(body2,36),sCoal=inst(()=>{bx(.85,.28,1.3,0,1.05,0,M.coal)},36),lump=inst(()=>{add(new THREE.IcosahedronGeometry(.3,0),M.coal,0xffffff,mtx(0,0,0));add(new THREE.IcosahedronGeometry(.2,0),M.coal,0xdddddd,mtx(.35,-.05,.3))},60);
function body2(){bx(1,.75,1.5,0,.42,0,M.steel,0x77604e);bx(1.08,.1,1.6,0,1.12,0,M.steel,0x54453a);for(const a of[-1,1])for(const b of[-1,1])add(new THREE.CylinderGeometry(.22,.22,.1,10),M.steel,0x333333,mtx(a*.42,.22,b*.48,0,0,PI/2))}
const tilt=(m,i,x,s,on=1)=>{mE.set(TILT(s),0,0);mA.makeRotationFromEuler(mE).setPosition(x,on?slopeY(s)+.08:-900,SZ-s);for(const k of m.m)k.setMatrixAt(i,mA)};
const horses=[0,1].map(()=>{const o=new THREE.Group(),B=0x6a4630,b=group(()=>{add(new THREE.SphereGeometry(1,14,10),M.plain,B,new THREE.Matrix4().makeScale(.34,.4,.85).setPosition(0,1.22,0));beam(V(0,1.35,.6),V(0,1.95,1.12),.32,M.plain,B);beam(V(0,1.98,1.02),V(0,1.72,1.55),.24,M.plain,B);for(const a of[-.08,.08])bx(.05,.16,.06,a,2.02,1.05,M.plain,B);beam(V(0,1.5,.52),V(0,2.08,.98),.12,M.plain,0x1c1614);beam(V(0,1.35,-.8),V(0,.7,-1),.1,M.plain,0x1c1614);bx(.74,.3,.2,0,1.2,.5,M.plank,0x3a2a1c)});o.add(b);o.legs=[[-.2,.55],[.2,.55],[-.2,-.55],[.2,-.55]].map(([x,z])=>{const l=group(()=>{bx(.15,1,.17,0,-1,0,M.plain,0x53372a)});l.position.set(x,1,z);o.add(l);return l});scene.add(o);return o});
const hPath={p:[[165,-145],[166,-133],[176,-125],[200,-125]]};{const L=[0];for(let i=1;i<4;i++)L.push(L[i-1]+Math.hypot(hPath.p[i][0]-hPath.p[i-1][0],hPath.p[i][1]-hPath.p[i-1][1]));hPath.L=L;hPath.len=L[3]}
function slopes(){
  if(S.mode!='man')man.t=S.v;else man.t+=S.dt;const s=man.s=manPos(man.t);man.a.forEach((o,i)=>seat(o,-545,s-i*ML));
  const q=man.q=manPos(S.v+60),sb=Math.min(q,78);man.b.forEach((o,i)=>{const p=sb-i*ML;seat(o,-316.4,p);o.visible=p<66});
  const up=s-MC*ML+2.4,ue=Math.min(up,0);span(mRope,V(-545,slopeY(up)+.5,SZ-up),V(-545,2.2,-123.4));mRope.visible=up<2;
  // 第一斜坑:実車が上がると空車が下がる
  const w=cagePos(S.v*1.2+5);for(let n=0;n<16;n++){const a=n<8,p=(a?lerp(4,86,w):lerp(86,4,w))-(n%8)*1.9,x=a?-579.4:-576.6,on=p<68;tilt(sTub,n,x,p,on);tilt(sCoal,n,x,p,on&&!(a?w>0&&cagePos(S.v*1.2+5.2)>w:cagePos(S.v*1.2+5.2)<w))}
  const u=cagePos(S.v*1.3+20);for(let n=0;n<4;n++){const p=lerp(3,76,u)-n*1.9,on=p<58;tilt(sTub,16+n,165,p,on);tilt(sCoal,16+n,165,p,on)}
  for(let n=0;n<60;n++){const p=68-((n*1.3+S.v*2.2)%78);lump.set(n,-320.1+.2*Math.sin(n*7),slopeY(p)+1.08,SZ-p,n)}lump.done();
  horses.forEach((o,k)=>{const d=(S.v*1.15+k*hPath.len)%(2*hPath.len),b=d>hPath.len,f=b?2*hPath.len-d:d,a=follow(hPath,f),yw=a[2]+(b?PI:0);o.position.set(a[0]+(k?2:0),0,a[1]);o.rotation.y=yw;o.legs.forEach((l,i)=>l.rotation.x=Math.sin(d*2.6+[0,PI,PI*.5,PI*1.5][i])*.42);for(let n=0;n<3;n++){const t=2.6+n*1.8,x=o.position.x-Math.sin(yw)*t,z=o.position.z-Math.cos(yw)*t;sTub.set(20+k*3+n,x,.05,z,yw);sCoal.set(20+k*3+n,x,b?-900:.05,z,yw)}});
  for(let n=26;n<36;n++){sTub.set(n,0,-900,0,0);sCoal.set(n,0,-900,0,0)}sTub.done();sCoal.done()}

// 電車
const NW=10,wagon=inst(()=>{bx(2.3,.3,5.5,0,.85,0,M.steel,0x3a3532);bx(2.4,1.35,5.2,0,1.15,0,M.plank,0x6f5a4c);for(let i=0;i<5;i++)bx(2.5,1.4,.1,0,1.13,-2.4+i*1.2,M.steel,0x3a3532);for(const a of[-1,1])for(const b of[-1.6,1.6])add(new THREE.CylinderGeometry(.43,.43,.14,14),M.steel,0x2c2a2a,mtx(a*.53,.43,b,0,0,PI/2));bx(.3,.2,6.2,0,.75,0,M.steel,0x2c2a2a)},NW*2),wcoal=inst(()=>{bx(2.2,.5,5,0,0,0,M.coal);bx(1.5,.34,4.1,0,.5,0,M.coal)},NW*2);
const locos=[0,1].map(()=>{const l=group(()=>{const C=0x31507a;bx(2.4,.35,11,0,.85,0,M.steel,0x2c2a2a);bx(2.5,2.6,3.6,0,1.2,0,M.plain,C);bx(2.8,.16,4.1,0,3.8,0,M.plain,0x4a4e55);for(const s of[-1,1]){bx(2,1.5,3.3,0,1.2,s*3.5,M.plain,C);bx(2.02,.16,3.32,0,1.75,s*3.5,M.plain,0xe8dcb8);bx(2.6,1,.12,0,.6,s*5.5,M.plain,0xc8a23c);add(new THREE.CylinderGeometry(.2,.2,.2,12),M.glow,0xfff6dd,mtx(0,2.9,s*1.95,PI/2));for(const b of[-.7,.7]){bx(.75,.85,.06,b,2.6,s*1.82,M.glow,0xbfd0d4);bx(.06,.85,.9,s*1.26,2.6,b*1.2,M.glow,0xbfd0d4)}for(const b of[2.3,4.3])add(new THREE.CylinderGeometry(.5,.5,.16,16),M.steel,0x2c2a2a,mtx(s*.53,.5,b,0,0,PI/2)),add(new THREE.CylinderGeometry(.5,.5,.16,16),M.steel,0x2c2a2a,mtx(s*.53,.5,-b,0,0,PI/2));for(let i=0;i<6;i++)bx(.04,.8,.16,s*1.02,1.5,2.2+i*.42,M.plain,0x22395a)}
  beam(V(0,4,-1),V(0,5,.7),.08,M.steel,0x555555);beam(V(0,5,.7),V(0,6.05,-.3),.07,M.steel,0x555555);bx(1.7,.07,.3,0,6.05,-.3,M.steel,0x333333)});scene.add(l);return l});
const TP={load:22,run:74,un:20},TC=TP.load+TP.un+2*TP.run,XL=56,XU=-562;
const train=t=>{let p=((t%TC)+TC)%TC;if(p<TP.load)return{x:XL,f:p/TP.load,w:1};p-=TP.load;if(p<TP.run)return{x:lerp(XL,XU,ez(p/TP.run)),f:1,w:1};p-=TP.run;if(p<TP.un)return{x:XU,f:1-p/TP.un,w:p>TP.un*.6?-1:1};p-=TP.un;return{x:lerp(XU,XL,ez(p/TP.run)),f:0,w:-1}};
const headOf=x=>Math.atan2(-2,trackZ(x-1)-trackZ(x+1)); // 西向き
const tr=[{},{}];
// 踏切
const bars=[-1,1].map(s=>{const o=group(()=>{for(let i=0;i<7;i++)bx(.9,.14,.1,.5+i*.9,-.07,0,M.plain,i%2?0x222222:0xf2c230);bx(.9,.5,.2,-.5,-.25,0,M.steel,0x444444)});const z=trackZ(-189)+s*7;o.position.set(-189-s*3.6,1.15,z);if(s<0)o.rotation.y=PI;scene.add(o);const p=group(()=>bx(.3,1.3,.3,0,0,0,M.steel,0x444444));p.position.set(-189-s*3.6,0,z);scene.add(p);return o});let barA=0;

// 船・閘門
const ship=(L,col)=>group(()=>{const n=16,B=5,hw=f=>B*Math.pow(clamp(1-Math.pow(Math.abs(f*2-1),f>.5?3.2:5)),.6),pt=(f,s,y)=>V((f-.5)*-L,y+(y>0?Math.pow(Math.abs(f*2-1),3)*1.1:0),s*hw(f)*(y<-1?.86:1));
  for(const s of[-1,1])for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;for(const[y0,y1,c]of[[-5,-.5,0x8a3a2c],[-.5,2.6,col],[2.6,3.4,0xe8e4d8]]){const q=[pt(a,s,y0),pt(b,s,y0),pt(b,s,y1),pt(a,s,y1)];if(s>0)q.reverse();tri(q[0],q[1],q[2],M.plain,c);tri(q[0],q[2],q[3],M.plain,c);if(y1>3){tri(q[2],q[1],q[0],M.plain,c);tri(q[3],q[2],q[0],M.plain,c)}}}
  for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,q=[pt(a,1,2.6),pt(b,1,2.6),pt(b,-1,2.6),pt(a,-1,2.6)];tri(q[2],q[1],q[0],M.plank,0xa08c70);tri(q[3],q[2],q[0],M.plank,0xa08c70)}
  bx(9,4.4,7.4,0,2.6,0,M.plain,0xf1efe6);bx(6,2.6,8.4,-.5,7,0,M.plain,0xf1efe6);bx(6.6,.2,9,-.5,9.6,0,M.plain,0x8a7a64);for(let i=0;i<5;i++)for(const s of[-1,1]){bx(.8,.7,.1,-3.4+i*1.7,4.4,s*3.72,M.glow,0x9fb0b4);if(i<4)bx(.9,.8,.1,-2.8+i*1.5,8,s*4.22,M.glow,0x9fb0b4)}cyl(1.1,1.2,7,2.4,7,0,M.plain,0x2a2a2c,16);cyl(1.16,1.18,1.4,2.4,11,0,M.plain,0xc9301c,16);
  for(const x of[-17,16]){bx(11,.9,5.4,x,2.6,0,M.steel,0x6a5a4c);bx(10,.1,4.6,x,3.45,0,M.plain,0x2a2624)}for(const x of[-25,-9,9,24]){cyl(.22,.3,13,x,2.6,0,M.plank,0xc8a468,8);if(Math.abs(x)<24||x==24)for(const s of[-1,1])beam(V(x,5,0),V(x+(x>0?1:-1)*6*(Math.abs(x)>20?-1:1),11,s*2.4),.16,M.plank,0xc8a468)}});
const shipA=ship(60,0x26303c),shipB=ship(56,0x33463f);scene.add(shipA,shipB);
const pileA=[-17,16].map(x=>{const m=group(()=>{bx(9.6,1,4.4,0,0,0,M.coal);bx(6.5,.7,2.8,0,1,0,M.coal)});m.position.set(x,2.7,0);shipA.add(m);return m});
const tug=group(()=>{bx(11,1.8,3.6,0,-.4,0,M.plain,0x28303a);add(new THREE.CylinderGeometry(1.8,1.8,1.8,14),M.plain,0x28303a,mtx(-5.4,.5,0));bx(4,2.2,2.6,-1,1.4,0,M.plain,0xefe9da);cyl(.45,.5,2.8,2,1.4,0,M.plain,0xc9301c,12)});scene.add(tug);
const crane=group(()=>{bx(18,2.4,11,0,-1,0,M.steel,0x4a4038);bx(7,4,6,3,1.4,0,M.tin,0xd8b040);for(const s of[-1,1]){beam(V(-5,1.4,s*3),V(-15,20,s*.5),.5,M.steel,0xe0b23a);beam(V(5,1.4,s*3),V(-1,15,s*1),.4,M.steel,0xe0b23a);beam(V(-1,15,s),V(-15,20,s*.5),.2,M.steel,0xe0b23a)}for(let i=1;i<7;i++){const f=i/7;bx(.25,.25,lerp(6,1,f),lerp(-5,-15,f),lerp(1.4,20,f),0,M.steel,0xe0b23a)}beam(V(-15,20,0),V(-15,7,0),.08,M.steel,0x222222);cyl(.7,.7,4,4,5.4,0,M.steel,0x333333)});crane.position.set(-430,DOCK,30);crane.rotation.y=.5;scene.add(crane);
const boats=inst(()=>{bx(7,.8,1.7,0,-.2,0,M.plank,0x9a7a56);tri(V(-3.5,.6,-.85),V(-5.4,1,0),V(-3.5,.6,.85),M.plank,0x9a7a56);tri(V(-3.5,-.2,.85),V(-5.4,1,0),V(-3.5,-.2,-.85),M.plank,0x8a6a48);tri(V(-3.5,-.2,.85),V(-3.5,.6,.85),V(-5.4,1,0),M.plank,0x8a6a48);tri(V(-3.5,.6,-.85),V(-3.5,-.2,-.85),V(-5.4,1,0),M.plank,0x8a6a48);cyl(.08,.1,7,-.4,.4,0,M.plank,0xc0a070,6);bx(.06,5,3.4,-.2,1.7,.5,M.plain,0xf3ead2)},14);
const gates=[-1,1].map(s=>{const o=group(()=>{bx(12.17,8.84,1.2,6.08,-8.84,0,M.steel,0x3f4a46);for(let i=0;i<5;i++)bx(.3,8.84,1.5,1+i*2.5,-8.84,0,M.steel,0x56625c);for(let i=0;i<3;i++)bx(12.17,.3,1.5,6.08,-2.2-i*2.8,0,M.steel,0x56625c);bx(12.17,.16,1.7,6.08,0,0,M.plank,0x9a866f);for(const b of[-1,1]){bx(12.17,.05,.05,6.08,1.1,b*.75,M.steel,0xe8e4d8);for(let i=0;i<6;i++)bx(.05,1.1,.05,.4+i*2.3,0,b*.75,M.steel,0xe8e4d8)}});o.position.set(-599.6,-.2,s*10);scene.add(o);return o});
const CY=12.42,tideP=t=>(((t-9.3)%CY)+CY)%CY,KF=[[4.9,-490,-51.5,PI],[5.2,-530,-16,2.85],[5.4,-575,-1,3.1],[5.7,-660,0,PI],[6.1,-1500,0,PI],[6.101,-1500,0,2*PI],[6.7,-660,0,2*PI],[6.95,-560,0,2*PI],[7.1,-500,0,2*PI],[7.3,-494,-10,1.2*PI],[7.5,-490,-51.5,PI]];
const kf=p=>{if(p<=4.9||p>=7.5)return KF[0].slice(1);let i=0;while(p>KF[i+1][0])i++;const a=KF[i],b=KF[i+1],f=(p-a[0])/(b[0]-a[0]);return[1,2,3].map(j=>lerp(a[j],b[j],f))};
// 落ちる石炭
const fall=(()=>{const n=420,q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));const m=new THREE.Points(q,new THREE.PointsMaterial({color:0x1c1c1f,size:.34}));m.frustumCulled=false;scene.add(m);const s=[...Array(n)].map(()=>[Math.random(),Math.random()-.5,Math.random()-.5]);
 return list=>{const p=q.attributes.position;for(let i=0;i<n;i++){const e=list.length?list[i%list.length]:null;if(!e){p.setXYZ(i,0,-900,0);continue}const u=(S.v*1.1+s[i][0])%1;p.setXYZ(i,e[0]+s[i][1]*1.1,lerp(e[1],e[2],u*u),e[3]+s[i][2]*1.1)}p.needsUpdate=true}})();

/* ---------- 人びと ---------- */
const capG=(w,h,d,ox,oy,oz=0)=>{const q=new THREE.BoxGeometry(w,h,d);q.translate(ox,oy,oz);return q};
const MAXP=900,pm=()=>new THREE.MeshStandardMaterial({roughness:.9});
const torsoG=new THREE.CylinderGeometry(.2,.17,.64,8);torsoG.scale(1.12,1,.72);torsoG.translate(0,1.12,0);
const headG=new THREE.SphereGeometry(.125,10,8);headG.translate(0,1.58,.01);
const hatG=new THREE.CylinderGeometry(.1,.17,.12,10);hatG.translate(0,1.69,0);
const hairG=new THREE.SphereGeometry(.14,10,7,0,PI*2,0,PI*.55);hairG.translate(0,1.59,-.02);
const parts=[[torsoG,0],[headG,0],[hatG,0],[hairG,0],[capG(.15,.82,.17,-.1,-.41),.82],[capG(.15,.82,.17,.1,-.41),.82],[capG(.1,.6,.12,-.27,-.28),1.4],[capG(.1,.6,.12,.27,-.28),1.4],[capG(.06,.06,.05,0,1.7,.17),0]].map(([q,pv],i)=>{const mat=pm();if(i==8){mat.emissive.set(0xffe2a0);mat.emissiveIntensity=3}const m=new THREE.InstancedMesh(q,mat,MAXP);m.castShadow=i<8;m.frustumCulled=false;m.pv=pv;scene.add(m);return m});
const E=new THREE.Color(),paint=(i,top,leg,skin,hat)=>{const s=(p,c)=>parts[p].setColorAt(i,E.set(c));s(0,top);s(1,skin);s(2,hat||0);s(3,0x1d1a18);s(4,leg);s(5,leg);s(6,top);s(7,top);s(8,0xffffff)};
function put(m,i,x,y,z,yw,pt,s,sy=s){const e=m.instanceMatrix.array,o=i*16,c=Math.cos(yw),n=Math.sin(yw),cp=Math.cos(pt),sp=Math.sin(pt);e[o]=c*s;e[o+1]=0;e[o+2]=-n*s;e[o+3]=0;e[o+4]=n*sp*sy;e[o+5]=cp*sy;e[o+6]=c*sp*sy;e[o+7]=0;e[o+8]=n*cp*s;e[o+9]=-sp*s;e[o+10]=c*cp*s;e[o+11]=0;e[o+12]=x;e[o+13]=y+m.pv*sy;e[o+14]=z;e[o+15]=1}
const hide=i=>{for(const m of parts){const e=m.instanceMatrix.array,o=i*16;for(let k=0;k<15;k++)e[o+k]=0;e[o+13]=-500;e[o+15]=1}};
// pose: w=歩みの位相, sw=振り, al/ar=腕の角度, lean, hat, lampOn
function person(i,x,y,z,yw,o){const s=o.s||1.06,sw=o.sw===undefined?.55:o.sw,w=Math.sin(o.w||0)*sw,bob=Math.abs(Math.cos(o.w||0))*.03*(sw?1:0),l=o.lean||0;y+=bob;
  const f=Math.sin(l)*.82*s,fx=-Math.sin(yw)*f,fz=-Math.cos(yw)*f,Y=y+.82*s*(1-Math.cos(l)); // 腰を軸に前傾
  put(parts[0],i,x+fx,Y,z+fz,yw,l,s);put(parts[1],i,x+fx,Y,z+fz,yw,l,s);put(parts[2],i,x+fx,Y,z+fz,yw,l,o.hat?s:0);put(parts[3],i,x+fx,Y,z+fz,yw,l,o.hat?0:s);
  put(parts[4],i,x,y,z,yw,o.sit?-1.35:w,s,o.sit?s*.62:s);put(parts[5],i,x,y,z,yw,o.sit?-1.35:-w,s,o.sit?s*.62:s);const ax=x+Math.sin(yw)*Math.sin(l)*.55*s,az=z+Math.cos(yw)*Math.sin(l)*.55*s,ay=y-.12*l*s;
  put(parts[6],i,ax,ay,az,yw,o.al===undefined?-w*.8-l:o.al,s);put(parts[7],i,ax,ay,az,yw,o.ar===undefined?w*.8-l:o.ar,s);put(parts[8],i,x+fx,Y,z+fz,yw,l,o.lamp?s:0)}
const skins=[0xd9a883,0xc99470,0xe0b491,0xb98560],work=[0x5d6470,0x6f6657,0x4a5a72,0x7c7a70,0x84745c],kim=[0x40588c,0x8a4a4a,0x9a8a6a,0x4f6f5c,0x7a5a7e,0xc9b48a,0xb5584a,0x5a6a7a,0xe4dac4,0xd08a8a];
const pick=a=>a[Math.random()*a.length|0],N=(a,b)=>a+(b-a)*Math.random();
const mkPath=p=>{const L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return{p,L,len:L[L.length-1]}},o3=[0,0,0];
const follow=(q,d)=>{d=clamp(d,0,q.len);let i=1;while(i<q.L.length-1&&d>q.L[i])i++;const a=q.p[i-1],b=q.p[i],f=(d-q.L[i-1])/(q.L[i]-q.L[i-1]||1);o3[0]=lerp(a[0],b[0],f);o3[1]=lerp(a[1],b[1],f);o3[2]=Math.atan2(b[0]-a[0],b[1]-a[1]);return o3};
const folk=[];const addP=(n,fn)=>{for(let i=0;i<n;i++){const id=folk.length,o=fn(i,n);o.id=id;o.k=Math.random();paint(id,o.top,o.leg,pick(skins),o.hat);folk.push(o)}};
let deepCount=0;
addP(330,i=>{const k=1+(Math.random()*7|0),j=N(-2.6,2.6),l=N(-3.4,3.4),hz=62+16*(Math.random()*7|0),q=mkPath([[streetX(k)+j,hz],[streetX(k)+j,30+l],[-45,30+l],[-30,22+l],[-12+j*.6,-8+l*.4],[-8+l*.8,12+j*.8]]);
 return{top:pick(work),leg:pick([0x3b3d44,0x55503f,0x44413c]),hat:pick([0xe8dfc8,0x5a4636,0xcfc2a0]),crew:i%3,j:Math.random(),q,step(h){const st=6+8*this.crew,u=((h-st+1.15)%24+24)%24; // u=0 は始業1時間9分前
   const go=u-this.j*.6,bk=u-9.15-this.j*.7;if(go>0&&go<.5)return this.walk(go/.5*this.q.len,1);if(go>=.5&&go<.8&&u<9){const n=this.id%110;person(this.id,-11.5+(n%8)*1.05,.02,8.6+(n>>3)*1.05,PI+Math.sin(S.v*.4+this.j*30)*.5,{sw:0,hat:1,lamp:h<6.3||h>17.8});return 1}if(go>=.5&&u<9.15+this.j*.7){deepCount++;return 0}if(bk>=0&&bk<.5)return this.walk(this.q.len*(1-bk/.5),-1);return 0},
   walk(d,s){const a=follow(this.q,d);person(this.id,a[0],.02,a[1],a[2]+(s<0?PI:0),{w:d*2.1+this.j*9,hat:1,lamp:H()<6.3||H()>17.8});return 1}}});
// 町の人
const day=(h,a,b,k)=>h>a+k*1.5&&h<b-k*2.5;
addP(96,i=>{const main=i%3,k=Math.random()*8|0,L=main?mkPath([[-385,30],[-55,30]]):mkPath([[streetX(k),30],[streetX(k),182]]),sp=N(.9,1.5),ph=N(0,900),of=N(-3.4,3.4),wm=Math.random()<.55,kid=i%9==4,c=pick(kim);return{top:c,leg:wm?c:pick([0x4a463f,0x3c4450,0x6b6250]),s:kid?.72:wm?1:1.06,
 step(h){if(!day(h,5.3,23.4,this.k))return 0;const s=(S.v*sp*(kid?1.8:1)+ph)%(L.len*2),b=s>L.len,a=follow(L,b?2*L.len-s:s);const x=main?a[0]:a[0]+of*.75,z=main?a[1]+of:a[1];person(this.id,x,0,z,a[2]+(b?PI:0),{w:s*2.3,s:this.s,sw:wm?.34:.55});return 1}}});
addP(60,i=>{const k=i%5,s=i%2?1:-1,x=rowX(k)+N(-10,10),z=30+s*N(3.4,4.1),yw=(s>0?0:PI)+N(-.7,.7),c=pick(kim),ph=N(0,9);return{top:c,leg:Math.random()<.5?c:0x44423c,step(h){if(!day(h,6.5,23,this.k))return 0;const g=Math.sin(S.v*1.3+ph);person(this.id,x,0,z,yw+Math.sin(S.v*.3+ph)*.3,{sw:0,s:i%7==3?.75:1.03,ar:g>.2?-1.1*g:0,al:0,lean:g<-.6?.12:0});return 1}}});
addP(22,i=>{const a0=i*.7,r=N(7,14),sp=N(.16,.3)*(i%2?1:-1);return{top:pick([0xf1ede2,0x40588c,0xd8b4a8,0x2c3a52]),leg:0x2c3442,step(h){const sc=(h>10&&h<10.6)||(h>12&&h<13.5)||(h>14.6&&h<15.4),pl=h>15.4&&h<17.4;if(!sc&&!pl)return 0;const cx=sc?-339:SQ.x,cz=sc?138:SQ.z,a=a0+S.v*sp,R=r+2*Math.sin(S.v*.7+i);person(this.id,cx+Math.cos(a)*R*1.4,0,cz+Math.sin(a)*R,sp>0?-a:PI-a,{w:S.v*9+i,s:.74,sw:.8});return 1}}});
// 盆踊り
const fest=h=>h>18.4&&h<21.8;
addP(76,(i,n)=>{const r=i%2,m=n/2,a0=(i>>1)/m*PI*2,c=pick([0xf2eee4,0x40588c,0xdfe6ee,0xb5584a,0xe9d7b0]);return{top:c,leg:c,step(h){if(!fest(h)||h<18.4+this.k*.5||h>21.8-this.k*.4)return 0;const d=r?1:-1,b=S.v*.9,st=Math.floor(b)+smooth(.2,.8,b%1),a=a0+d*st*.055,R=r?12.5:8;const p=b%4,up=p<2?-2.5:-.6,ar=-1.4+Math.sin(b*PI)*1.1;person(this.id,SQ.x+Math.cos(a)*R,0,SQ.z+Math.sin(a)*R,d>0?-a:PI-a,{w:b*PI,sw:.28,al:lerp(ar,up,.5),ar:lerp(up,ar,.35),s:1.02});return 1}}});
addP(44,i=>{const a=N(0,7),R=N(16,21),c=pick(kim);return{top:c,leg:c,step(h){if(!fest(h))return 0;person(this.id,SQ.x+Math.cos(a)*R,0,SQ.z+Math.sin(a)*R,Math.atan2(-Math.cos(a),-Math.sin(a)),{sw:0,s:i%5?1.02:.74,al:-1.2-.25*Math.sin(S.v*5.6),ar:-1.2+.25*Math.sin(S.v*5.6)});return 1}}});
// 構内・港・坑内の働き手
addP(26,i=>{const sp=[[30,-50,62,-48],[60,-66,126,-70],[74,40.5,120,40.5],[130,-74,148,-52],[40,14,86,16],[-600,-68,-420,-68],[-590,66,-410,66],[-540,-84,-500,-84]][i%8],L=mkPath([[sp[0],sp[1]+i*.12],[sp[2],sp[3]+i*.12]]),ph=N(0,300);return{top:pick(work),leg:0x3b3d44,hat:0xe8dfc8,step(){const s=(S.v*1.1+ph)%(L.len*2),b=s>L.len,a=follow(L,b?2*L.len-s:s);person(this.id,a[0],.1,a[1],a[2]+(b?PI:0),{w:s*2.2,hat:1});return 1}}});
addP(40,i=>{const z=(i-19.5)*2.8+(i<20?-3:3),ph=N(0,9),sh=i%3==2;return{top:pick([0xa87c5c,0x8a6a50,0x6b5d4e,0x7a7468]),leg:0x3a3530,hat:0xcfc2a0,step(){const q=S.v*(sh?1.5:2.1)+ph,a=sh?-.9-.5*Math.sin(q):-1.2-1.1*Math.max(Math.sin(q),-.5);person(this.id,sh?203.9:205.2,DEEP+.05,z,PI/2+(sh?.4:0),{sw:0,hat:1,lamp:1,lean:sh?.6+.2*Math.sin(q):.3+.12*Math.sin(q),al:a,ar:a-.2});put(pickG,i,sh?204.1:205.4,DEEP,z,PI/2+(sh?.4:0),a,1.06);pickG.instanceMatrix.needsUpdate=true;return 1}}});
const pickG=new THREE.InstancedMesh((()=>{const a=new THREE.BoxGeometry(.05,.05,.95);a.translate(0,-.58,.38);return a})(),new THREE.MeshStandardMaterial({color:0xb08d63}),40);pickG.frustumCulled=false;pickG.pv=1.4;scene.add(pickG);
addP(18,i=>{const L=mkPath([[8,i%2?2.1:-2.1],[197,i%2?2.1:-2.1]]),ph=N(0,380);return{top:pick(work),leg:0x3a3530,hat:0xcfc2a0,step(){const s=(S.v*1.2+ph)%(L.len*2),b=s>L.len,a=follow(L,b?2*L.len-s:s);person(this.id,a[0],DEEP+.06,a[1],a[2]+(b?PI:0),{w:s*2.1,hat:1,lamp:1});return 1}}});
addP(10,i=>{const c=i<5?0:1,p=[[-.7,-.5],[.65,-.55],[-.7,.5],[.6,.5],[0,.6]][i%5];return{top:pick(work),leg:0x3a3530,hat:0xcfc2a0,must:1,step(){if(!c&&S.mode=='cage'&&i!=1&&i!=3)return 0;const g=sh2.cages[c].position;person(this.id,g.x+p[0],g.y+.14,g.z+p[1],p[0]>0?PI/2:-PI/2,{sw:0,hat:1,lamp:1,s:1.03});return 1}}});
// ほかの坑口の人
const riders=(cars,n)=>addP(n,i=>{const c=i/6|0,row=(i%6)/2|0,x=i%2?.42:-.42;return{top:pick(work),leg:0x3a3530,hat:0xcfc2a0,must:1,step(){const o=cars[c];if(!o.visible)return 0;if(S.mode=='man'&&cars==man.a&&c==0&&row<1)return 0;const z=-1.5+row*1.6,a=o.rotation.x;person(this.id,o.position.x+x,o.position.y+.22-z*Math.sin(a),o.position.z+z*Math.cos(a),PI,{sw:0,sit:1,hat:1,lamp:1,al:-.75,ar:-.75});return 1}}});
riders(man.a,24);riders(man.b,24);
addP(54,i=>{const sp=[[-539.8,-153,-539.8,-133,.75],[-535,-144.5,-495,-144.5,0],[-565,-150,-565,-128,0],[-520,-160,-490,-160,0],[-310.9,-156,-310.9,-134,.75],[-305,-135,-240,-135,0],[-335,-150,-335,-128,0],[-290,-166,-235,-166,0],[-130,-150,-95,-150,0],[-104,-172,-20,-172,0],[-64,-148,-36,-148,0],[155,-150,158,-130,0],[146,-160,146,-135,0],[176,-155,205,-150,0]][i%14],L=mkPath([[sp[0],sp[1]],[sp[2],sp[3]]]),ph=N(0,300),of=N(-.5,.5);return{top:pick(work),leg:0x3b3d44,hat:0xe8dfc8,step(){const s=(S.v*1.1+ph)%(L.len*2),b=s>L.len,a=follow(L,b?2*L.len-s:s);person(this.id,a[0]+of,sp[4]+.02,a[1]+of,a[2]+(b?PI:0),{w:s*2.2,hat:1});return 1}}});
addP(14,i=>{const x=-545+(i%2?2.5:-2.5),s=SEND+22+i*2.4;return{top:pick(work),leg:0x3a3530,hat:0xcfc2a0,step(){person(this.id,x,slopeY(s)+.02,SZ-s,(i%2?-PI/2:PI/2)+Math.sin(S.v*.4+i)*.4,{sw:0,hat:1,lamp:1});return 1}}});
addP(3,i=>({top:0x6b5d4e,leg:i?0xb98560:0x3a3530,step(){const s=(S.v*.55+i*7)%20,b=s>10,d=b?20-s:s;if(d<1)return 0;person(this.id,226+(i-1)*.5+d*.1,0,-188+d*.9,b?PI:0,{w:s*3,lean:d<4?.95:.45,al:-.9,ar:-.9,s:1});return 1}}));
parts.forEach(m=>{m.count=folk.length;m.instanceColor.needsUpdate=true});

/* ---------- カメラ ---------- */
const O={t:V(0,8,0),yaw:0,p:-.2,d:80},W={x:-105,z:30,y:0,yaw:-PI/2,p:0},ride={yaw:0,p:0},under=()=>cam.position.y<-5.2&&!S.cut,dirOf=(y,p)=>V(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p));
const focus=()=>S.mode=='orbit'?O.t:cam.position;
const places={
 all:['全景',{t:[-165,0,-35],yaw:-1.13,p:-.34,d:430}],
 shaft:['万田坑',{t:[-9,6.5,7],yaw:-.86,p:-.2,d:66}],
 sort:['選炭場',{t:[88,8,-92],yaw:2.3,p:-.24,d:78}],
 town:['炭鉱町',{t:[-165,3,30],yaw:-1.53,p:-.17,d:62}],
 port:['三池港',{t:[-512,3,-34],yaw:-2.08,p:-.2,d:150}],
 miyahara:['宮原坑',{t:[-82,8,-160],yaw:2.62,p:-.2,d:88}],
 miyaura:['宮浦坑',{t:[-303,8,-164],yaw:3.1,p:-.42,d:72}],
 mikawa:['三川坑',{t:[-556,0,-162],yaw:2.98,p:-.42,d:56}],
 oura:['大浦坑',{t:[186,3,-164],yaw:2.75,p:-.26,d:74}],
 fest:['盆踊りの夜',{t:[-279,3,82],yaw:.7,p:-.26,d:50,h:19.6}],
 face:['坑内',{walk:[202.3,-1],yaw:.3}],
 cut:['断面',{t:[92,-128,0],yaw:PI,p:.0,d:1380}],
 train:['電車に乗る',{ride:1}],cage:['ケージに乗る',{ride:1}],man:['人車に乗る',{ride:1}],walk:['歩く',{walk:[-100,30],yaw:PI/2}]};
const info={
 all:['昭和のはじめの三池','東の万田坑から西の三池港まで、石炭と人の流れを一つの土地に縮めて並べた模型です。線路の北には、宮原坑・宮浦坑・三川坑・大浦坑も並びます。下の時刻を動かすと、交代時間の人波も、潮も、灯りも変わります。',[['出炭','最盛期の1970年度に657万トン']]],
 shaft:['万田坑 第二竪坑','人の昇り降りを受け持った鋼鉄の櫓です。始業前になると、社宅から来た坑夫が安全燈室に寄り、ここからケージで地下へ降りていきます。',[['完成','1908年(明治41年)'],['櫓の高さ','18.9m'],['坑底まで','264m、約1分']]],
 sort:['第一竪坑と選炭場','石炭は大きい方の第一竪坑から上がります。炭車は桟橋を渡って選炭場へ入り、石やくずを除かれて、真下の貨車へ落とされます。',[['万田坑の操業','1902〜1951年']]],
 town:['炭鉱町','店の裏に長屋の社宅が並びます。三井鉱山は「坑夫納屋」を1919年に「坑夫長屋」、翌年に「鉱夫社宅」と呼び改めました。',[['見どころ','朝夕の通り、共同浴場の煙突']]],
 port:['三池港','有明海は干満の差が大きいため、閘門で船渠の水位を保ち、大きな船を岸に着けました。満潮の前後だけ門が開き、船が入れ替わります。',[['開港','1908年(明治41年)'],['閘門の幅','20.12m'],['門扉1枚','長さ12.17m、重さ91.3トン'],['船渠の水深','8.5m以上を保つ']]],
 miyahara:['宮原坑','万田坑より先に開かれた竪坑です。手前左が鋼鉄の第二竪坑櫓、右奥が木造だった第一竪坑の櫓です。当時世界最大級のデビーポンプで坑内の水をくみ上げました。囚人が働かされ、「修羅坑」と呼ばれた坑口でもあります。',[['操業','1898〜1931年'],['第二竪坑櫓','高さ約22m、深さ約160m']]],
 miyaura:['宮浦坑の大斜坑','横から斜めに入っていく坑口です。ベルトコンベアで石炭を途切れなく上げ、坑夫は隣の線路の人車で出入りしました。赤れんがの煙突と坑口は今も残っています。',[['開坑','1888年、大斜坑は1920年代'],['煙突','高さ31.2m、根元の直径4.3m'],['採炭終了','1968年']]],
 mikawa:['三川坑の2本の斜坑','左が石炭を上げる第一斜坑、右が人を運ぶ第二斜坑です。海の下の炭層へ向けて、約2kmの坑道が斜めに下りていました。1963年の炭じん爆発は、この第一斜坑で起きました。',[['開坑','1940年'],['坑道の断面','幅6.06m、高さ4.35m'],['深さ','海面下520m']]],
 oura:['大浦坑と昔の横穴','明治のはじめ、蒸気の巻揚機で炭車を引き上げた斜坑です。地上と坑内の平らな所では馬が炭車を引きました。右奥の小さな横穴は、それより前の手掘りの時代を想像したものです。',[['開坑','幕末の安政年間'],['新しい斜坑','1878年、蒸気巻揚機']]],
 fest:['盆踊りの夜','広場の櫓を囲んで踊りの輪が回ります。炭鉱の仕事唄から生まれた「炭坑節」は、三池でも親しまれました。',[['時間','18時半から21時半ごろ']]],
 face:['地下264mの坑内','坑道の先の切羽で、坑夫がつるはしをふるいます。坑木が天井を支え、炭車が竪坑の下まで石炭を運びます。W A S D か矢印キーで歩けます。',[]],
 cut:['竪坑の断面','地上の櫓と地下の坑道を同じ縮尺で見ています。18.9mの櫓の下に、その14倍の深さの竪坑が続きます。',[['左の竪坑','第二竪坑、人用'],['右の竪坑','第一竪坑、石炭用']]],
 train:['炭鉱電車','坑口・港・工場・社宅を結んだ専用鉄道です。西へ向かうときは満載、帰りは空の貨車を押して戻ります。ドラッグで見回せます。',[['はじまり','1878年、馬が引く2.7km'],['三池港まで','1905年に延長'],['全線電化','1923年']]],
 cage:['ケージで坑底へ','鉄のかごに乗って264mを下ります。もう一方のかごが釣り合いで上がってきます。坑底に着いたら「坑内」を押すと歩けます。',[['実際の所要','約1分(ここでは44秒)']]],
 man:['人車で斜坑へ','三川坑の第二斜坑を、坑夫を乗せた人車で下ります。傾きは約15度です。約2kmの坑道は、ここでは約0.5km、深さ124mに縮めました。',[['実際の深さ','520m'],['切羽まで','乗り換えを重ね、1990年代には片道2時間']]],
 walk:['町を歩く','W A S D か矢印キーで歩き、ドラッグで見回します。Shiftで早足。スマートフォンでは左下の丸を動かします。',[]]};
let tween=null,trainBase=0;
function go(id,quick){const pl=places[id],c=pl[1];S.place=id;const wasCut=S.cut;S.cut=id=='cut';tween=null;
  if(c.h!==undefined&&!fest(H()))S.t=Math.floor(S.t/24)*24+c.h;
  if(c.ride){S.mode=id;ride.yaw=0;ride.p=id=='train'?-.1:-.04;if(id=='cage')hv=DW*.45,ride.yaw=PI/2;if(id=='man')man.t=MT.up-6,ride.yaw=PI,ride.p=-.14}
  else if(c.walk){S.mode='walk';W.x=c.walk[0];W.z=c.walk[1];W.y=id=='face'?DEEP:0;W.yaw=c.yaw;W.p=0}
  else{const from=S.mode=='orbit'&&!wasCut&&!S.cut&&!quick&&!calm;S.mode='orbit';const a={x:O.t.x,y:O.t.y,z:O.t.z,yaw:O.yaw,p:O.p,d:O.d},wide=innerWidth/innerHeight<.8?1.35:1,b={x:c.t[0],y:c.t[1],z:c.t[2],yaw:c.yaw,p:c.p,d:c.d*wide};if(from){let dy=b.yaw-a.yaw;while(dy>PI)dy-=2*PI;while(dy<-PI)dy+=2*PI;b.yaw=a.yaw+dy;tween={a,b,u:0}}else setO(b)}
  const n=info[id];$('card').innerHTML=`<h2>${n[0]}</h2><p>${n[1]}</p>${n[2].length?`<dl>${n[2].map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>`:''}`;$('card').scrollTop=0;if(S.ready)fit();
  document.querySelectorAll('#places button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id==id));
  $('stick').style.display=S.mode=='walk'&&matchMedia('(pointer:coarse)').matches?'block':'none';S.hintT=7;plT=0}
const setO=b=>{O.t.set(b.x,b.y,b.z);O.yaw=b.yaw;O.p=b.p;O.d=b.d};
const free=(x,z)=>{if(W.y<-9)return(x>-13&&x<205.9&&Math.abs(z)<2.5)||(x>200.6&&x<204.6&&Math.abs(z)<58);if(x<-638||x>258||z<-198||z>238||(x<-398&&Math.abs(z)<61.5&&x>-602)||(x<-598&&Math.abs(z)<11.5))return false;if([[0,0],[100,0],...MIYA].some(q=>Math.hypot(x-q[0],z-q[1])<3.4))return false;return!colliders.some(c=>x>c[0]&&x<c[1]&&z>c[2]&&z<c[3])};
const key={},joy={x:0,y:0};
function camera(dt){
  if(tween){tween.u=Math.min(1,tween.u+dt/1.8);const f=smooth(0,1,tween.u),o={};for(const k in tween.a)o[k]=lerp(tween.a[k],tween.b[k],f);o.d+=Math.sin(f*PI)*60*Math.min(1,Math.hypot(tween.a.x-tween.b.x,tween.a.z-tween.b.z)/150);setO(o);if(tween.u>=1)tween=null}
  const kx=(key.KeyD||key.ArrowRight?1:0)-(key.KeyA||key.ArrowLeft?1:0)+joy.x,ky=(key.KeyW||key.ArrowUp?1:0)-(key.KeyS||key.ArrowDown?1:0)+joy.y;
  if(S.mode=='orbit'){if(kx||ky){const s=O.d*.7*dt;tween=null;pan(kx*s,ky*s)}const d=dirOf(O.yaw,O.p);cam.position.copy(O.t).addScaledVector(d,-O.d);if(!S.cut)cam.position.y=Math.max(cam.position.y,hillSafe(cam.position.x,cam.position.z)+1.5);cam.lookAt(O.t)}
  else if(S.mode=='walk'){const s=(key.ShiftLeft||key.ShiftRight?8:3.4)*dt,fx=Math.sin(W.yaw),fz=Math.cos(W.yaw),mx=(fx*ky-fz*kx)*s,mz=(fz*ky+fx*kx)*s;if(free(W.x+mx,W.z))W.x+=mx;if(free(W.x,W.z+mz))W.z+=mz;W.b=(W.b||0)+Math.hypot(mx,mz)*2.4;cam.position.set(W.x,W.y+1.62+(calm?0:Math.sin(W.b)*.03),W.z);cam.lookAt(cam.position.clone().add(dirOf(W.yaw,W.p)))}
  else if(S.mode=='cage'){const p=sh2.cages[0].position;cam.position.set(p.x-.8,p.y+1.7,p.z+.1);cam.lookAt(cam.position.clone().add(dirOf(ride.yaw,ride.p)))}
  else if(S.mode=='man'){const o=man.a[0].position,s=man.s;cam.position.set(o.x+.1,o.y+1.75,o.z-1.95);cam.lookAt(cam.position.clone().add(dirOf(ride.yaw,ride.p+TILT(s))))}
  else{const a=tr[0],want=a.w>0?0:PI;trainBase+=(want-trainBase)*Math.min(1,dt*1.2);const z=trackZ(a.x)-2.5;cam.position.set(a.x-2.4*Math.cos(trainBase),4.75,z+1);cam.lookAt(cam.position.clone().add(dirOf(headOf(a.x)+trainBase+ride.yaw,ride.p)))}
}
const hillSafe=(x,z)=>x<X0?-2:(x>X0&&x<X1&&z>Z0&&z<Z1)?0:hillY(x,z);
function pan(x,y){const f=V(Math.sin(O.yaw),0,Math.cos(O.yaw));O.t.x=clamp(O.t.x+f.x*y-f.z*x,-900,300);O.t.z=clamp(O.t.z+f.z*y+f.x*x,-260,300)}

/* ---------- 1コマ進める ---------- */
const lab=[['第二竪坑櫓',0,20,0,'shaft'],['第一竪坑櫓',101,29,0,'sort'],['選炭場',100,25,-107,'sort'],['安全燈室・浴室',-20,9,-22,'shaft'],['汽罐場',96,14,52,'shaft'],['山ノ神',-26,5,-52,'shaft'],['専用鉄道',-110,8,-100,'train'],['商店街',-130,9,30,'town'],['社宅',-190,7,140,'town'],['共同浴場',-234,12,43,'town'],['小学校',-339,11,164,'town'],['盆踊りの広場',-279,10,82,'fest'],['三井港倶楽部',-352,15,2,'port'],['船積機',-490,22,-64,'port'],['閘門',-600,4,0,'port'],['宮原坑',-112,24,-160,'miyahara'],['デビーポンプ室',-84,15,-184,'miyahara'],['宮浦坑 大斜坑',-318,4,-175,'miyaura'],['宮浦坑の煙突',-284,33,-150,'miyaura'],['第一斜坑',-578,4,-175,'mikawa'],['第二斜坑',-545,4,-175,'mikawa'],['大浦坑',165,5,-160,'oura'],['手掘りの横穴',226,7,-188,'oura'],['雲仙',-3400,330,-120,'all']].map(a=>{const b=document.createElement('button');b.textContent=a[0];b.onclick=()=>go(a[4]);$('labels').append(b);return{b,p:V(a[1],a[2],a[3])}});
const vp=V(0,0,0);let lastTram=0,spin=0,hintShown='';
function step(dt){
  S.dt=dt;  S.v+=dt;hv+=dt*(S.mode=='cage'?1:S.hoist);if(S.play)S.t+=dt*S.rate/60;const h=H();
  // 空
  let i=0;while(h>=keys[i+1][0])i++;const a=keys[i],b=keys[i+1],f=(h-a[0])/(b[0]-a[0]);sky.top.lerpColors(a[1],b[1],f);sky.hor.lerpColors(a[2],b[2],f);sky.sc.lerpColors(a[3],b[3],f);sky.night=h<12?1-smooth(5,6.4,h):smooth(17.3,18.8,h);
  const isDay=h>5.4&&h<18.4;if(isDay){const g=(h-5.4)/13*PI;sky.sun.set(Math.cos(g),Math.max(Math.sin(g)*.85,.05),.42+.2*Math.sin(g)).normalize()}else sky.sun.set(-.3,.75,.45).normalize();
  const dayI=lerp(a[4],b[4],f);uS.night.value=sky.night;uS.time.value=S.v;uS.li.value=clamp(1-sky.night*.8);
  // 竪坑
  const c2=cagePos(hv),c1=cagePos(hv*1.35+31);sh2.set(c2,c2*DEEP/sh2.r);sh1.set(c1,c1*DEEP/sh1.r);{const a=cagePos(hv*1.5+12),b=cagePos(hv*1.6+50);sh3.set(a,-a*160/sh3.r);sh4.set(b,-b*150/sh4.r)}slopes();
  S.tub=(S.tub||0)+dt*2.6*S.hoist;const ts=S.tub;for(let n=0;n<NT;n++){const s=ts+n*loopT/NT,q=onLoop(s);tubs.set(n,q[0],7.75,q[1],q[2]);tubCoal.set(n,q[0],q[3]==0?7.75:-900,q[1],q[2])}
  const tc=Math.floor((ts+91)/(loopT/NT));if(tc>lastTram){if(lastTram)S.trams+=tc-lastTram;lastTram=tc}
  {const s=(S.v*3)%190,out=s<95;for(let n=0;n<NU;n++){const tt=n<7,x=tt?(out?104+lerp(0,84,ez(s/95)):104+lerp(84,0,ez((s-95)/95)))-(n*1.9)+2:198-((n-7)*1.9)-lerp(0,84,out?ez(s/95):1-ez((s-95)/95)),z=tt?-1.1:1.1;tubs.set(NT+n,x,DEEP+.1,z,PI/2);tubCoal.set(NT+n,x,(tt?!out:out)?DEEP+.1:-900,z,PI/2)}}
  tubs.done();tubCoal.done();
  // 電車
  const drops=[];let near=0;for(const k of[0,1]){const q=train(S.v+30+k*TC/2);Object.assign(tr[k],q);const s=k?2.5:-2.5,L=locos[k],hd=headOf(q.x);L.position.set(q.x,.42,trackZ(q.x)+s);L.rotation.y=hd;for(let n=0;n<NW;n++){const x=q.x+9.1+n*6.35;wagon.set(k*NW+n,x,.42,trackZ(x)+s,headOf(x));wcoal.set(k*NW+n,x,q.f>.02?1.5+q.f*.75:-900,trackZ(x)+s,headOf(x),1);if(Math.abs(x+189)<70)near=1}if(Math.abs(q.x+189)<80)near=1;
    if(q.x==XL&&q.f<.97)for(let n=0;n<5;n++)drops.push([85+n*6,5.4,2.6,-107+s]);const pf=tr[k].pf;if(pf<.95&&q.f>=.95&&q.x<=XL)S.loads+=NW;tr[k].pf=q.f}
  wagon.done();wcoal.done();barA+=((near?0:1.35)-barA)*Math.min(1,dt*2);bars.forEach(o=>o.rotation.z=barA);S.near=near;
  // 港
  const p=tideP(S.t),lv=-4.5-2.5*Math.cos(2*PI*p/CY),open=smooth(4.6,4.88,p)*(1-smooth(7.55,7.85,p));sea.position.y=lv;const dk=lerp(DOCK,lv,open);dockW.position.y=dk;
  gates.forEach((o,n)=>{const s=n?1:-1,cl=Math.atan2(10,7)*s,op=-s*1.5;o.rotation.y=lerp(cl,op,open)});
  const k=kf(p),moor=p<4.9||p>7.5,fill=moor?clamp(((p>7.5?p-7.5:p+CY-7.5))/9):p<6.1?1:0,wl=k[0]<-605?lv:dk;shipA.position.set(k[0],wl+1.6-fill*1.5+Math.sin(S.v*.6)*.05,k[1]);shipA.rotation.y=PI-k[2];shipA.rotation.x=Math.sin(S.v*.5)*.006;pileA.forEach(m=>{m.visible=fill>.03;m.scale.y=Math.max(fill,.05)*1.3});shipA.visible=k[0]>-1480;
  if(moor&&fill<1)for(const x of[-507,-473])drops.push([x,11.4,4+fill,-52]);
  shipB.position.set(-505,dk+.8+Math.sin(S.v*.55)*.05,50.5);if(moor)tug.position.set(-450,dk,-20),tug.rotation.y=.4;else{const s=Math.cos(k[2]);tug.position.set(k[0]+s*42,wl,k[1]+3);tug.rotation.y=s<0?0:PI}crane.position.y=dk;
  for(let n=0;n<14;n++){const far=n<9,x=far?-760-((n*97+S.v*(.8+n*.07))%900):0,z=far?(n%2?-1:1)*(120+n*38):0;if(far){const gy=lv+Math.sin(S.v+n)*.12;boats.set(n,x,gy,z,0)}else boats.set(n,-420+(n-9)*3.6,dk,-8+(n-9)*1.4,PI/2)}boats.done();
  fall(drops);
  // 人
  deepCount=0;const eye=S.mode=='walk'?1.2:0;for(const o of folk){if((o.k>S.crowd&&!o.must)||!o.step(h))hide(o.id);else if(eye){const e=parts[1].instanceMatrix.array,q=o.id*16;if(Math.hypot(e[q+12]-W.x,e[q+14]-W.z)<eye&&Math.abs(e[q+13]-W.y)<3)hide(o.id)}}parts.forEach(m=>m.instanceMatrix.needsUpdate=true);
  camera(dt);
  // 明るさは居場所で切り替え
  const U=under(),cut=S.cut;dome.position.copy(cam.position);dome.visible=!U;strata.visible=cut;woodsMesh.forEach(m=>m.visible=!cut);fog.color.copy(U?black:sky.hor);fog.density=U?.018:cut?.0001:.00095;uS.dens.value=fog.density;scene.background=U?black:null;
  sky.sunI=U?0:cut?1.6:dayI;sun.intensity=sky.sunI;sun.color.copy(sky.sc);hemi.intensity=U?.34:cut?2.4:lerp(a[5],b[5],f)*lerp(1.75,.9,sky.night);hemi.color.copy(U||cut?warm:sky.top).lerp(white,.45);hemi.groundColor.set(0x94826c);
  const fc=focus(),sp=S.mode=='orbit'?clamp(O.d*.95,55,330):75;const sc=sun.shadow.camera;if(Math.abs(sc.right-sp)>1){sc.left=sc.bottom=-sp;sc.right=sc.top=sp;sc.near=10;sc.far=900;sc.updateProjectionMatrix()}const q=sp/256;sun.target.position.set(Math.round(fc.x/q)*q,0,Math.round(fc.z/q)*q);sun.position.copy(sun.target.position).addScaledVector(sky.sun,420);
  M.glow.emissiveIntensity=U?0:sky.night*1.5;smoke.visible=!U;halo.material.uniforms=uS;unzen.material.color.copy(sky.hor).lerp(sky.top,.42);unzen.visible=!cut&&!U;
  R.toneMappingExposure=lerp(.82,1.15,sky.night)*(U?1.35:1);placeLights(dt);
  ui(h,p,open,lv)}
const black=new THREE.Color(0x030303),white=new THREE.Color(0xffffff),warm=new THREE.Color(0xffe6c4);
let uiT=0,labelsOn=true;
function ui(h,p,open,lv){
  const on=labelsOn&&S.mode=='orbit'&&!S.cut&&!tween;const used=[];if(on)cam.updateMatrixWorld();const top=$('head').getBoundingClientRect(),lim=innerHeight-$('dock').offsetHeight;
  for(const l of lab){let ok=on;if(ok){vp.copy(l.p).project(cam);const d=cam.position.distanceTo(l.p);const x=(vp.x+1)/2*innerWidth,y=(1-vp.y)/2*innerHeight-44,w=l.b.textContent.length*13+28;ok=vp.z<1&&(d<O.d*2.2||l.p.x<-3000)&&x>w/2&&x<innerWidth-w/2-70&&y>8&&y<lim-40&&!(x-w/2<top.right+4&&y<top.bottom+6)&&!used.some(u=>Math.abs(u[0]-x)<(u[2]+w)/2+4&&Math.abs(u[1]-y)<38);if(ok){used.push([x,y,w]);l.b.style.transform=`translate(${x|0}px,${y|0}px) translateX(-50%)`}}l.b.style.display=ok?'':'none'}
  if(performance.now()-uiT<250)return;uiT=performance.now();
  const m=Math.floor(h*60);$('clock').textContent=`${m/60|0}:${String(m%60).padStart(2,'0')}`;if(document.activeElement!=$('hour')||!S.drag)$('hour').value=m;
  const on2=[6,14,22],s=h>=6&&h<14?'一番方':h>=14&&h<22?'二番方':'三番方',ch=on2.some(t=>{const d=((h-t+12)%24+24)%24-12;return d>-1.1&&d<1.1});
  const st=[['番方',s+(ch?'(交代中)':'')],['揚げた炭車',S.trams+'両'],['積んだ貨車',S.loads+'両'],['潮',(lv>-3?'満ち潮':lv<-6?'引き潮':p<CY/2?'上げ潮':'下げ潮')+(open>.5?'、閘門は開':'、閘門は閉')]];
  if(S.mode=='cage'||S.mode=='man')st.unshift(['深さ',Math.round(-Math.min(0,S.mode=='man'?man.a[0].position.y:sh2.cages[0].position.y))+'m']);$('state').innerHTML=st.map(r=>`<span>${r[0]} <b>${r[1]}</b></span>`).join('');
  S.hintT-=.25;const t=S.hintT>0?{orbit:S.cut?'':'ドラッグで回す、ホイールやピンチで拡大、右ドラッグか2本指で移動',walk:matchMedia('(pointer:coarse)').matches?'左下の丸で歩き、ドラッグで見回す':'W A S D か矢印キーで歩き、ドラッグで見回す',cage:'まもなくケージが動きます。ドラッグで見回せます',man:'まもなく人車が動きます。ドラッグで見回せます',train:'ドラッグで見回せます'}[S.mode]:'';if(t!=hintShown)$('hint').textContent=hintShown=t}

/* ---------- 操作 ---------- */
$('places').innerHTML=Object.keys(places).map(k=>`<button data-id="${k}" class="${['train','cage','man','walk'].includes(k)?'ride':''}">${places[k][0]}</button>`).join('');
$('places').onclick=e=>{const b=e.target.closest('button');if(b){go(b.dataset.id);b.scrollIntoView({block:'nearest',inline:'center',behavior:calm?'auto':'smooth'})}};
const ptr=new Map();let pin=0;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);pin=0;canvas.focus({preventScroll:true})};
canvas.onpointerup=canvas.onpointercancel=e=>{ptr.delete(e.pointerId);pin=0};canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointermove=e=>{const o=ptr.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);tween=null;
  if(S.mode=='orbit'){if(ptr.size>1){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pin)zoom(pin/d);pin=d;pan(-dx*O.d*.0007,dy*O.d*.0007)}else if(e.buttons&2||e.shiftKey)pan(-dx*O.d*.0014,dy*O.d*.0014);else{O.yaw-=dx*.005;O.p=clamp(O.p-dy*.004,-1.45,S.cut?.5:.12)}}
  else{const o2=S.mode=='walk'?W:ride;o2.yaw-=dx*.0045;o2.p=clamp(o2.p+dy*.004,-1.3,1.3)}};
const zoom=f=>{tween=null;O.d=S.cut?clamp(O.d*f,250,2200):clamp(O.d*f,9,900)};
canvas.addEventListener('wheel',e=>{e.preventDefault();if(S.mode=='orbit')zoom(Math.exp(clamp(e.deltaY,-120,120)*.0014))},{passive:false});
const typing=()=>/INPUT|SELECT/.test(document.activeElement.tagName)||$('about').open;
addEventListener('keydown',e=>{if(typing()||e.ctrlKey||e.metaKey)return;key[e.code]=1;if(/^Arrow/.test(e.code))e.preventDefault()});addEventListener('keyup',e=>{key[e.code]=0});addEventListener('blur',()=>{for(const k in key)key[k]=0});
const stick=$('stick'),knob=stick.firstElementChild,sm=e=>{const r=stick.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/46,y=(e.clientY-r.top-r.height/2)/46;const l=Math.max(1,Math.hypot(x,y));joy.x=x/l;joy.y=-y/l;knob.style.transform=`translate(${joy.x*34}px,${-joy.y*34}px)`};
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);sm(e);stick.onpointermove=sm};stick.onpointerup=stick.onpointercancel=()=>{stick.onpointermove=null;joy.x=joy.y=0;knob.style.transform=''};
$('hour').oninput=e=>{S.drag=1;S.t=Math.floor(S.t/24)*24+e.target.value/60};$('hour').onchange=()=>{S.drag=0;$('hour').blur()};
$('play').onclick=()=>{S.play=!S.play;$('play').textContent=S.play?'止める':'進める'};$('speed').onchange=e=>{S.rate=+e.target.value;e.target.blur()};
$('crowd').oninput=e=>S.crowd=e.target.value/100;$('hoist').oninput=e=>S.hoist=e.target.value/100;
const tog=(id,fn)=>$(id).onclick=()=>{const on=$(id).getAttribute('aria-pressed')!='true';$(id).setAttribute('aria-pressed',on);fn(on)};
tog('tLabel',v=>labelsOn=v);tog('tOld',v=>canvas.classList.toggle('old',v));
$('tAbout').onclick=()=>$('about').showModal();$('closeAbout').onclick=()=>$('about').close();
const shut=v=>{$('head').classList.toggle('shut',v);$('fold').textContent=v?'説明を開く':'説明をたたむ';$('fold').setAttribute('aria-expanded',!v);if(S.ready)fit()};$('fold').onclick=()=>shut(!$('head').classList.contains('shut'));if(innerHeight<620||innerWidth<600)shut(true);

/* ---------- 音(すべて合成) ---------- */
let A=null;
tog('tSound',on=>{if(!A&&on)A=makeSound();if(A)on?A.c.resume():A.c.suspend()});
function makeSound(){const c=new (window.AudioContext||window.webkitAudioContext)(),out=c.createGain();out.gain.value=.5;out.connect(c.destination);
  const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const bed=(type,f,q)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),v=c.createGain();s.buffer=nb;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;v.gain.value=0;s.connect(b).connect(v).connect(out);s.start();return v};
  const hum=c.createOscillator(),hg=c.createGain();hum.type='sawtooth';hum.frequency.value=46;const hf=c.createBiquadFilter();hf.frequency.value=180;hg.gain.value=0;hum.connect(hf).connect(hg).connect(out);hum.start();
  const hit=(f,len,v,type='sine',drop=.5)=>{const o=c.createOscillator(),e=c.createGain(),t=c.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*drop,t+len);e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.0005,t+len);o.connect(e).connect(out);o.start();o.stop(t+len)};
  const siren=()=>{const o=c.createOscillator(),e=c.createGain(),f=c.createBiquadFilter(),t=c.currentTime;o.type='sawtooth';f.frequency.value=900;o.frequency.setValueAtTime(150,t);o.frequency.linearRampToValueAtTime(430,t+2);o.frequency.setValueAtTime(430,t+5);o.frequency.linearRampToValueAtTime(140,t+8);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(.13,t+1.5);e.gain.setValueAtTime(.13,t+5);e.gain.linearRampToValueAtTime(0,t+8);o.connect(f).connect(e).connect(out);o.start();o.stop(t+8)};
  return{c,hit,siren,wind:bed('lowpass',420,.4),crowd:bed('bandpass',720,.9),seaN:bed('lowpass',900,.3),roll:bed('lowpass',240,.8),hum:hg,beat:0,clack:0,hr:H()}}
function sound(dt){if(!A||A.c.state!='running')return;const p=cam.position,U=under(),nearTo=(x,z,r)=>clamp(1-Math.hypot(p.x-x,p.z-z)/r)*(U?0:1)*clamp(1-p.y/220),set=(n,v)=>n.gain.setTargetAtTime(v,A.c.currentTime,.3),h=H();
  set(A.wind,U?.05:.07);set(A.hum,Math.max(nearTo(30,0,170)*.12,U?.03:0));set(A.seaN,nearTo(-620,0,330)*.14*(1+.4*Math.sin(S.v*.6)));set(A.crowd,nearTo(-170,50,200)*.05*(1-sky.night*.5));
  const q=tr.reduce((a,b)=>Math.abs(a.x-p.x)<Math.abs(b.x-p.x)?a:b),mv=q.x!=XL&&q.x!=XU,tn=S.mode=='train'?1:nearTo(q.x,trackZ(q.x),150);set(A.roll,mv?tn*.34:0);A.clack-=dt;if(mv&&tn>.05&&A.clack<0){A.hit(170,.07,.12*tn,'triangle');setTimeout(()=>A.hit(150,.07,.1*tn,'triangle'),110);A.clack=.95}
  if(S.near&&nearTo(-189,-88,120)>.1){A.bell=(A.bell||0)-dt;if(A.bell<0){A.hit(1150,.4,.07*nearTo(-189,-88,120),'sine',.98);A.bell=.5}}
  if(fest(h)){const n=nearTo(SQ.x,SQ.z,170);A.beat+=dt;if(n>.03&&A.beat>.555){A.beat=0;A.n=(A.n||0)+1;const pat=[1,0,1,1,1,0,1,.5][A.n%8];if(pat)A.hit(92,.5,.5*n*pat,'sine',.55);else A.hit(700,.05,.1*n,'square',.9)}}
  if(S.mode=='man'){const v=Math.abs(man.s-(A.ms||man.s))/Math.max(dt,.01);A.ms=man.s;A.roll.gain.setTargetAtTime(Math.min(.4,v*.035),A.c.currentTime,.1)}
  if(U&&cam.position.x>150){A.pk=(A.pk||0)-dt;if(A.pk<0){A.hit(1500+Math.random()*900,.09,.05,'triangle',.8);A.pk=.15+Math.random()*.5}}
  for(const t of[6,14,22])if((A.hr<t&&h>=t&&h-t<1))A.siren();A.hr=h}

/* ---------- 画面 ---------- */
let pr=Math.min(devicePixelRatio||1,innerWidth<700?1.75:2);
const fit=()=>{const w=innerWidth,h2=innerHeight;R.setPixelRatio(pr);R.setSize(w,h2,false);cam.aspect=w/h2;cam.fov=S.cut?18:S.mode=='cage'||S.mode=='man'?72:w/h2<.8?62:52;const bot=$('dock').offsetHeight,hd=$('head'),open=!hd.classList.contains('shut'),side=w>=860&&open,tp=side||!open?0:hd.getBoundingClientRect().bottom;cam.setViewOffset(w,h2,side?-165:0,Math.round((bot-tp)/2*.8),w,h2);cam.updateProjectionMatrix();uS.px.value=h2*pr/(2*Math.tan(cam.fov*PI/360));$('stick').style.bottom=bot+16+'px';$('hint').style.bottom=bot+12+'px'};
addEventListener('resize',fit);
let last=0,slow=0,cnt=0;
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.1,(t-last)/1000||0);const raw=t-last;last=t;step(dt);sound(dt);R.render(scene,cam);
  if(raw<250){slow+=raw;if(++cnt==60){const avg=slow/60;if(avg>30&&pr>.8){pr=Math.max(.75,pr*.8);if(pr<1.1)sun.shadow.mapSize.set(1024,1024),sun.shadow.map&&(sun.shadow.map.dispose(),sun.shadow.map=null);fit()}cnt=slow=0}}}
const start=d=>{if(d&&d.t){S.t=d.t;S.crowd=d.crowd||1;S.hoist=d.hoist||1;$('crowd').value=S.crowd*100;$('hoist').value=S.hoist*100}go(d&&places[d.place]?d.place:'shaft',true);if(d&&d.t)S.t=d.t;step(0);$('labels').style.zIndex=0;fit();$('load').remove();S.ready=1;requestAnimationFrame(frame)};
window.sim={S,O,W,step,go,fit,R,cam,ride,render:()=>R.render(scene,cam)};
const hot=window.claude&&window.claude.hot;if(hot&&hot.snapshot)hot.snapshot(()=>({t:S.t,place:S.place,crowd:S.crowd,hoist:S.hoist}));
hot&&hot.ready?hot.ready(start):start(hot&&hot.data||{});
}
