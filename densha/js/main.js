'use strict';
window.gridY0=gridY;
const GAME=(()=>{
const cv=$('view'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'});
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(58,1,.3,7000);scene.fog=new THREE.Fog(0xffffff,50,1800);
const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:10,far:520});sun.shadow.bias=-.0004;sun.shadow.normalBias=.08;scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xffffff,0x888888,1);scene.add(hemi);
const spot=new THREE.SpotLight(0xffeccb,0,330,.2,.7,1.1);scene.add(spot,spot.target);

/* 時間帯の色 (sRGB) */
const TOD={
  day:{top:'#2f74bd',hor:['#b9d3e4','#c3d6c8','#cfd3d0','#cdd8dc'],sun:'#fff3dc',si:3.3,sky:'#cfe3f5',gnd:'#8a8468',hi:1.55,dir:[.55,.72,-.42],ex:.95,night:0,mt:'#7f9bb3'},
  dusk:{top:'#3b4f86',hor:['#f0b189','#e9b27e','#e5a57f','#efb892'],sun:'#ffb780',si:3.6,sky:'#c9c3d6',gnd:'#94806f',hi:2.1,dir:[.62,.24,.5],ex:1,night:.45,mt:'#7d6b86'},
  night:{top:'#070d1f',hor:['#1b2942','#152a2c','#322c33','#1c2740'],sun:'#9db8ee',si:1.5,sky:'#6f86b8',gnd:'#3a3d48',hi:2.1,dir:[.5,.6,-.3],ex:1.15,night:1,mt:'#101a2d'}};
let T=TOD.day;const col=(s)=>new THREE.Color().setStyle(s,THREE.LinearSRGBColorSpace);
const sky=new THREE.Mesh(new THREE.SphereGeometry(6000,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sc:{value:new THREE.Color()},sd:{value:new V3()},t:{value:0},cl:{value:.5},nt:{value:0},lo:{value:0}},
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 top,hor,sc,sd;uniform float t,cl,nt,lo;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.62));float s=max(dot(v,sd),0.);c+=sc*(pow(s,700.)*1.6+pow(s,24.)*.16*(1.-nt*.6));
  if(nt>.8&&y>.03){vec2 g=v.xz/(y+.35)*90.;float q=h(floor(g));c+=step(.986,q)*smoothstep(.5,.0,length(fract(g)-.5))*.9*smoothstep(.03,.3,y);}
  if(lo<.5&&y>.005){vec2 p=v.xz/(y+.16)*1.35+t*.004;float f=smoothstep(1.-cl,1.25-cl*.6,fb(p)+.22);float l=fb(p+sd.xz*.22);vec3 cc=mix(mix(hor,vec3(1.),.55),mix(top,hor,.55)*.82,smoothstep(.3,.75,l));cc=mix(cc,cc*sc,.25);cc*=mix(1.,.28,nt*nt);c=mix(c,cc,f*smoothstep(.005,.16,y)*.9);}
  gl_FragColor=vec4(c,1.);}`}));sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
/* 遠景の山並み */
const ridges=[[3600,620,3,.35],[2700,430,9,.6]].map(([r,h,sd,k],i)=>{const p=[],ix=[],n=220;for(let a=0;a<=n;a++){const t=a/n*Math.PI*2,c=Math.cos(t),s=Math.sin(t),y=h*(.28+1.05*(1-Math.abs(2*fbm(c*2.6+sd,s*2.6+sd,5)-1))*fbm(c*1.4+sd*2,s*1.4,3)*1.25);p.push(c*r,-260,s*r,c*r,y,s*r);if(a<n){const v=a*2;ix.push(v,v+1,v+2,v+2,v+1,v+3)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,fog:false,toneMapped:false,depthWrite:false}));m.renderOrder=-9+i;m.frustumCulled=false;m.userData.k=k;scene.add(m);return m});
/* 雨 */
const RN=2600,rainP=new Float32Array(RN*6),rainO=[];for(let i=0;i<RN;i++)rainO.push([Math.random()*44-22,Math.random()*26,Math.random()*44-22]);
const rain=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(rainP,3)),new THREE.LineBasicMaterial({color:0xcfdde2,transparent:true,opacity:.35,fog:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);

let helpers=[],leads=[];const pool={};
/* 形式ごとに作った機関車を使い回し、先頭・重連・補機に割り当てる */
function useLocos(){const n={},get=k=>{const P=pool[k]||(pool[k]=[]),i=n[k]=(n[k]??-1)+1;if(!P[i]){P[i]=makeLoco(k,P[0]&&P[0].body.material.map);scene.add(P[i].G)}return P[i]};
  for(const k in pool)for(const h of pool[k])h.G.visible=false;
  loco=get(LOCO.key);leads=[...Array(S.nu-1)].map(()=>get(LOCO.key));helpers=[...Array(S.needH)].map(()=>get('mt'));
  for(const h of[...leads,...helpers]){h.cab.visible=false;for(const q of h.lamps)q.visible=false;for(const q of h.head)q.material.color.set(0x55534c);h.spark.visible=false;h.setPan(.9)}
  loco.G.visible=loco.spark.visible=true;for(const h of loco.head)h.material.color.set(lights?0xfff6dc:0x55534c)}
let yank=null,van=null,vanView=false;let S=null,loco=null,cars=[],emu=null,opt={cargo:'container',cars:12,start:0},tod='day',state='load',camMode=1,yaw=.5,pit=.2,zoom=1,speed=1,lights=true,par=0,time=0,way=null,ready=false,moved=false;
const litBase=[];
function setTod(k){tod=k;T=TOD[k];R.toneMappingExposure=T.ex;sun.color.set(T.sun);hemi.color.set(T.sky);hemi.groundColor.set(T.gnd);sky.material.uniforms.top.value.copy(col(T.top));sky.material.uniforms.sc.value.copy(col(T.sun));sky.material.uniforms.sd.value.set(T.dir[0]*(isG()?-1:1),T.dir[1],T.dir[2]).normalize();sky.material.uniforms.nt.value=T.night;
  const es=new THREE.Scene(),g=new THREE.SphereGeometry(10,24,16),c=[],P=g.attributes.position.array,a=new THREE.Color(T.top),b=new THREE.Color(T.hor[0]),d=new THREE.Color(T.gnd).multiplyScalar(.5);for(let i=0;i<P.length;i+=3){const y=P[i+1]/10;_c.copy(y>0?b:d);if(y>0)_c.lerp(a,Math.min(1,y*1.6));c.push(_c.r,_c.g,_c.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));es.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  const sm=new THREE.Mesh(new THREE.SphereGeometry(1.4,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(T.sun).multiplyScalar(T.night>.9?2:9)}));sm.position.copy(sky.material.uniforms.sd.value).normalize().multiplyScalar(8);es.add(sm);const pm=new THREE.PMREMGenerator(R);if(scene.environment)scene.environment.dispose();scene.environment=pm.fromScene(es,.03).texture;pm.dispose();
  if(W.mats.ray)W.mats.ray.color.set(k=='day'?0xfff0c4:k=='dusk'?0xffb070:0x5f7fc0);
  W.night=T.night;if(W.mats.tw)for(const m of W.mats.tw)m.emissiveIntensity=T.night>.8?1.15:T.night*1.3;if(W.mats.glowPts)W.mats.glowPts.opacity=T.night>.8?.95:T.night*1.2;for(const m of W.neon)m.material.emissiveIntensity=T.night>.8?1:T.night>.2?.7:.16;
  if(W.mats.lit)W.mats.lit.color.setScalar(lerp(.62,1.9,T.night));scene.traverse(o=>{if(o.userData.lamp){o.material.opacity=T.night*.75;o.visible=T.night>.1}});for(const w of W.smoke)w[1].material.color.set(w[1].userData.fl?0xff8a2a:T.night>.8?0x343946:tod=='dusk'?0xd9a58e:0xf1f1ee)}
function buildTrain(){for(const c of cars){scene.remove(c.m);c.m.geometry.dispose();c.m.material.dispose()}cars=[];if(opt.cargo=='none')return;const r=rng(17);for(let i=0;i<opt.cars;i++){const g=new Geo();wagonGeo(opt.cargo,g,r,!low);const m=new THREE.Mesh(g.build(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.12}));m.castShadow=m.receiveShadow=true;scene.add(m);cars.push({m,h:{container:7,tank:4.6,ore:4}[opt.cargo]})}}
const a1=new V3(),a2=new V3();
function place(o,s,h,off){const d1=off?off(s+h):0,d2=off?off(s-h):0;a1.copy(wp(s+h,d1,0));a2.copy(wp(s-h,d2,0));o.position.addVectors(a1,a2).multiplyScalar(.5);o.lookAt(a1)}
const dimAt=s=>{let k=1;for(const[a,b]of ROUTE.tunnels)k=Math.min(k,1-.86*smooth(a-4,a+16,s)*(1-smooth(b-16,b+4,s)));if(ROUTE.temple){const T=ROUTE.temple;k=Math.min(k,1-.45*smooth(T.a-4,T.a+14,s)*(1-smooth(T.b-14,T.b+4,s)))}return k};
function newGame(){S=new Sim(opt);PAR=parOf(opt);par=PAR.t;way=null;camT=null;useLocos();place(loco.G,S.s-LOCO.len/2,LOCO.hb);window.claude?.hot?.snapshot?.(()=>state=='run'||state=='pause'?{watch,opt,tod,s:S.s,v:S.v,t:S.t,ded:S.ded,stopI:S.stopI,sc:{stopRes:S.stopRes,rough:S.rough,kwh:S.kwh,regen:S.regen,autoS:S.autoS,maxV:S.maxV,need0:S.need0},go:S.go,mode:S.mode}:null)}

/* 短いトンネルでは追尾カメラを壁の内側へ寄せる */
function tubeW(s){let w=99;for(const[a,b]of ROUTE.tunnels)if(b-a<190)w=Math.min(w,s<a?2+(a-s)*.32:s>b?2+(s-b)*.32:2);return w}
/* ── カメラ ── */
let airEl=.12,airY=null,airI=0,airT=0;let camT=null;const cp=new V3(),ct=new V3();
function camera(dt){
  const ls=S.s-LOCO.len/2,G=loco.G,hd=at(TR.h,ls),f=new V3(Math.sin(hd),0,Math.cos(hd)),l=new V3(Math.cos(hd),0,-Math.sin(hd));let m=state=='menu'||state=='load'?9:watch?3:camMode,tun=(inTunnel(S.s+6)&&!shortTunnel(S.s+6))||(inTunnel(S.s-34)&&!shortTunnel(S.s-34));
  if(cw){loco.cab.visible=false;for(const q of loco.head)q.visible=true;for(const s of loco.lamps)s.visible=lights;CW.cam(dt,dt/Math.max(1,speed),S,cp,ct);cam.near=8;return aim(CW.wide?42:38,7)}
  if(inVan()){loco.cab.visible=false;for(const q of loco.head)q.visible=true;for(const s of loco.lamps)s.visible=lights;return aim(vanCam(),6)}
  if(inTail()){loco.cab.visible=false;for(const q of loco.head)q.visible=true;for(const s of loco.lamps)s.visible=lights;return aim(tailCam(dt),8)}
  if(m==6||m==8)m=1;
  if(watch&&m==3){loco.cab.visible=false;for(const q of loco.head)q.visible=true;for(const s of loco.lamps)s.visible=lights;heli(dt);cam.near=.8;const sv=shipView;if(sv){cam.near=4;return aim(ship.fov,5)}return aim(nearTemple(ls)||inHwy(ls)?62:50,3)}
  if(m==9){m=1}else if(tun&&m==1)m=0;
  loco.cab.visible=m==0;loco.ext.visible=m!=0&&m!=4;for(const q of loco.head)q.visible=m!=0&&m!=4;for(const s of loco.lamps)s.visible=lights&&m!=0&&m!=4;let fov=56;
  if(m==4){/* 運転士目線: 前面窓のすぐ前から。揺れは運転台と同じ */
    const sw=S.v*.0005,y=2.95+Math.sin(time*9.1)*sw+noise(time*3,1)*sw,z=LOCO.cz+9.3;cp.set(.5+Math.sin(time*2.3)*sw,y,z).applyMatrix4(G.matrixWorld);ct.set(.5+Math.sin(yaw0)*30,y-.9+pit0*25,z+Math.cos(yaw0)*30).applyMatrix4(G.matrixWorld);fov=66;cam.near=.12}
  else if(m==0){const sw=S.v*.0005,y=2.97+Math.sin(time*9.1)*sw+noise(time*3,1)*sw;cp.set(.66+Math.sin(time*2.3)*sw,y,7.75+LOCO.cz).applyMatrix4(G.matrixWorld);const a=camMode==0?yaw0:0,b=camMode==0?pit0:0;ct.set(.66+Math.sin(a)*30,y-.55+b*25,7.75+LOCO.cz+Math.cos(a)*30).applyMatrix4(G.matrixWorld);fov=68;cam.near=.12}
  else{cam.near=.5;
    if(m==1){const r=(19+Math.max(-3,LOCO.len-20.4)*(state=='menu'?1.15:.6))*zoom,a=yaw+Math.PI;cp.copy(G.position).addScaledVector(f,Math.cos(a)*r*Math.cos(pit)+(state=='run'?-2:0)).addScaledVector(l,Math.sin(a)*r*Math.cos(pit));cp.y+=3+Math.sin(pit)*r;ct.copy(G.position).addScaledVector(f,3);ct.y+=2.4;
      if(state=='run'||state=='pause'){ct.addScaledVector(f,Math.cos(a)<0?9*-Math.cos(a):0)}
      const ds=Math.cos(a)*r,dd=Math.sin(a)*r;cp.y=Math.max(cp.y,gridY(ls+ds,dd)+1.5);
      const sw2=tubeW(ls+ds);if(sw2<12){const d2=clamp(dd,-sw2,sw2);const ry=railY(ls+ds),h2=Math.min(cp.y-ry,lerp(4.5,14,smooth(2,12,sw2)));cp.lerp(wp(ls+ds,d2,h2),1-smooth(4,12,sw2)*.999)}
      if(underHwy(ls+ds))cp.y=Math.min(cp.y,G.position.y+10.6);
      const tw=templeW(ls+ds);if(tw<900){const d2=clamp(dd,-tw,tw);cp.addScaledVector(l,d2-dd);cp.y=Math.min(cp.y,G.position.y+lerp(7.2,21,smooth(5,10,tw)))}}
    else if(m==2){if(!way||S.s-way.s>S.len*.35+90||way.s-S.s>400){let s=S.s+(S.v>3?150:45);while(inTunnel(s)||inTunnel(s-25))s+=20;if(ROUTE.ruin){if(s>7255&&s<7405)s=S.s<7215?7262:7410;else if(s>6335&&s<6420)s=6425}const sd=hash(s|0,3)<.5?1:-1;let d=sd*(7.5+hash(s|0,4)*3);if(inRuin(s)){if(Math.abs(s-7322)<16||Math.abs(s-6362)<16)s+=34;d=sd*6.4}if(inBridge(s))d=sd*(inRuin(s)?30:16);const tr=isY()&&rivOn(s)>.5&&s<10440&&!inBridge(s)&&!inTunnel(s);if(tr)d=trailD(s)+.3;const bb=isG()&&ROUTE.bridges.find(b=>b.kind=='brick'&&s>b.a-70&&s<b.b+40);if(bb){s=lerp(bb.a,bb.b,.5);d=bb.depth>35?-80:-52}if(templeW(s)<20)d=sd*Math.min(Math.abs(d),templeW(s)-.2);way={s,d,bb,y:Math.max(gridY(s,d)-railY(s)+(tr?1.95:1.7),tr?-9:bb?(bb.depth>35?-13:-6):inBridge(s)?3:.8)+(tr?0:hash(s|0,6)*2.2)}}cp.copy(wp(way.s,way.d,way.y));ct.copy(G.position);ct.y+=2.2;if(way.bb&&(S.s<way.bb.a||ls>way.bb.b)){ct.copy(wp((way.bb.a+way.bb.b)/2,0,-7))}const tb=!way.bb&&ROUTE.tunnels.find(t=>S.s<t[1]+2&&way.s>t[1]&&S.s>t[0]-400);if(tb)ct.copy(wp(tb[1],0,3));const q=cp.distanceTo(ct);fov=clamp((way.bb?5200:tb?2100:1500)/q*zoom,14,60);if(tun&&inTunnel(S.s)&&Math.abs(way.s-S.s)>400)way=null}
    else if(m==5)fov=shipCam(G.position);
    else if(inHwy(ls)){hwyCam(ls,G.position);fov=62}
    else if(nearTemple(ls)){templeCam(ls,G.position);fov=64}
    else{/* 空撮: ほぼ水平から見る。林や街では線路ぎわの開けた所を飛び、丘があるときだけ上がる */
      const cu=smooth(6150,6500,ls)*(isC()?1:0),zw=zoneW(ls),a=lerp(yaw+Math.PI*.9+.12*Math.sin(time*.06),lerp(-1.3,2.96+.12*Math.sin(time*.05),1-smooth(9350,9800,ls))+(yaw-.5)*.3,cu),r=62*zoom,R=Math.cos(airEl)*r,hi=smooth(.28,.6,airEl),dn=Math.max(zw[0],zw[1],isD()?0:zw[3],cu)*(1-hi),d0=Math.sin(a)*R,X0=Math.cos(a)*R,Z0=lerp(d0,clamp(d0,-8.5,8.5),dn),base=G.position.y+2.4+Math.sin(airEl)*r;
      const need=(dx,dz)=>{let y=base;if(hi<.5){const s=ls+dx;if(inTunnel(s)||inTunnel(ls+dx*.5)||nearTemple(s)||templeW(s)<90)y+=40}for(const u of[.3,.5,.75,1]){const s=ls+dx*u,d=dz*u,b=isC()&&s>6150?bldH(s,d):0,top=gridY(s,d)+pyramid(s,d)+Math.max(b,lerp(2.2,9+31*zw[1],u<1&&dn>.5?0:hi))+(b?6:0);y=Math.max(y,u<1?Math.min(G.position.y+(top-G.position.y)/u,G.position.y+95):top)}return y};
      /* 見通しの悪い側(トンネルや建物)なら、前後左右の空いた側へ回る */
      const C4=[[X0,Z0],[-X0,Z0],[-X0,-Z0],[X0,-Z0],[X0*.42,Z0],[-X0*.42,Z0],[0,Math.sign(Z0||1)*8.5]],n=C4.map(q=>need(...q));airT=Math.max(0,airT-dt);if(n[airI]>base+7||airI&&airT<=0&&n[0]<base+3){let b=0;n.forEach((v,k)=>{if(v<n[b]-3)b=k});if(b!=airI){airI=b;airY=null}airT=5}
      const[dx,dz]=C4[airI],y=n[airI]-(n[airI]>base+39&&hi<.5?40:0);
      airY=airY==null||Math.abs(airY-y)>140||dt==0?y:lerp(airY,y,1-Math.exp(-dt*1.6));cp.copy(G.position).addScaledVector(f,dx).addScaledVector(l,dz);cp.y=Math.max(airY,gridY(ls+dx,dz)+1.8);ct.copy(G.position);ct.y+=1.8;ct.addScaledVector(f,6)}}
  return aim(fov,m)}
function aim(fov,m){
  cam.position.copy(cp);cam.fov=cv.clientWidth<cv.clientHeight&&camMode!=2?fov*1.22:fov;cam.lookAt(ct);
  const w=cv.clientWidth,h=cv.clientHeight,c=!watch&&(state=='run'||state=='pause')?$('con').offsetHeight:0,narrow=w<=620;let ox=0,oy=c/2;if(state=='menu'||state=='load'){if(!narrow) ox=-Math.min(440,w)/2}
  cam.aspect=w/h;cam.setViewOffset(w,h,ox,oy,w,h);cam.updateProjectionMatrix();return m}
let PAR={t:0,kwh:1,net:0,rough:0};let yaw0=0,pit0=0,dist=1;
/* ── ヘリコプター視点 ── 方位az(0=前方), 仰角el, 距離r を滑らかに追従させる */
const SHOT={open:[['右前方から',-.6,.4,60],['真横から',1.5,.3,58],['後方上空から',2.7,.5,82],['左前方から',.5,.3,46],['高空から',-2.4,.95,125],['正面から',.12,.28,66],['反対側から',-1.6,.42,72],['水平目線で',1.3,.05,46]],
  jungle:[['正面上空から',.2,.62,70],['後方上空から',2.95,.62,78],['真上から',1.3,1.3,90],['正面の低空から',-.1,.6,74],['後ろから',-3,.62,76]]};
SHOT.ruinA=[['神殿を望む',3.03,.36,96]];SHOT.ruinB=[['神殿を背に',.1,.4,120]];
SHOT.west=[['道路側の前方から',.75,.2,64],['並走する車とともに',1.35,.1,46],['後方上空から',2.75,.4,92],['平原の高空から',-2.2,.7,170],['水平目線で',.28,.05,66],['反対側から',-1.45,.22,78]];SHOT.city=[['正面上空から',.16,.42,88],['後方上空から',2.97,.44,100],['高空から',-.22,.72,125],['街を見下ろして',2.8,.85,160],['正面の低空から',.28,.3,62],['水平目線で',.13,.08,62]];SHOT.yama=[['川側の前方から',-.65,.42,74],['真横の上空から',-1.5,.5,82],['後方上空から',2.6,.5,92],['正面上空から',.2,.5,88],['高空から',1.3,.9,135],['水平目線で',.3,.07,60]];SHOT.gorge=[['谷側の前方から',-.7,.3,72],['渓谷の対岸から',-1.5,.2,92],['谷側の後方から',-2.45,.42,88],['正面上空から',-.2,.55,84],['高空から',-1.3,.95,130],['水平目線で',-.35,.07,62]];
let cw=false,shipView=false,watch=false,fly={az:-1,el:.5,r:90,lift:0,t:0,i:0,k:'',man:false,u:null},endT=0;
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
function nextShot(){fly.man=false;fly.t=0;fly.i++}
const nearTemple=ls=>ROUTE.temple&&ls>6624&&ls<6852;
/* 大広間の中を漂うカメラ */
function templeCam(ls,G){const u=smooth(6624,6852,ls);cp.copy(wp(lerp(6806,6712,u),lerp(9.6,-9.6,smooth(.15,.8,u))+Math.sin(time*.13)*1.2,lerp(5,14,Math.sin(u*Math.PI))+Math.sin(time*.21)));ct.copy(G);ct.y+=3}
/* 高架ハイウェイの下を並んで飛ぶ */
const inHwy=ls=>isC()&&ls>7000&&ls<7745;
function hwyCam(ls,G){const u=smooth(7000,7745,ls);cp.copy(wp(ls+lerp(48,-40,u),(u<.5?1:-1)*lerp(8.2,6.6,Math.abs(2*u-1))+Math.sin(time*.2)*.5,4.6+Math.sin(time*.3)*.6));cp.lerp(wp(ls+lerp(48,-40,u),8.4*Math.cos(u*Math.PI),8.6),Math.max(0,1-Math.abs(u-.5)*7));ct.copy(G);ct.y+=2.4}
/* 飛行船: 離れた高い所からゆっくり見下ろす */
const ship={p:new V3(),ok:false,g:null,i:0,a:0,e:.555,w:0,k:.35,hot:0,da:0,de:0,L:new V3()};
/* [名前, 種類, 方位]  t=列車を見る位置  l=飛行船から景色を見る向き(0=進行方向, +=左) */
const SV=[['おまかせ','auto'],['左前方から','t',.8],['右前方から','t',-.8],['右後方から','t',-2.35],['左後方から','t',2.35],['真上から','t',Math.PI,1.36],['行く手の景色','l',0],['左の景色','l',1.45,-1.7],['右の景色','l',-1.45,1.7],['ぐるりと見渡す','pan',0]];
function shipGo(n,quiet){ship.i=(n+SV.length)%SV.length;ship.da=ship.de=0;ship.hot=7;ship.pan=0;if(!quiet&&!watch)showMsg('飛行船: '+SV[ship.i][0],'info')}
function shipDrag(dx,dy){const l=SV[ship.i][1]!='t'&&SV[ship.i][1]!='auto';ship.da+=(l?1:-1)*dx*(l?.0025:.005);ship.de=clamp(ship.de+dy*(l?.002:.004),l?-.55:-.4,l?.4:.95);ship.hot=3}
const inShip=()=>!cw&&(watch?shipView:camMode==5)&&state=='run';
function shipMove(dt){const ls=S.s-LOCO.len/2,G=loco.G.position,hd=at(TR.hs,ls),side=isG()||isC()?-1:1,ub=isC()?smooth(6250,6600,ls)*(1-smooth(9300,9750,ls)):0,v=SV[ship.i],look=v[1]=='l'||v[1]=='pan',
    au=lerp((side>0?1.15:-1.15)+.5*Math.sin(time*.021),-2.98+.1*Math.sin(time*.03),ub),T=(v[1]=='auto'?au:look?(v[3]||Math.PI-.12):v[2])+(look?0:ship.da),E=clamp(((!look&&v[3])||.555)+(look?0:ship.de),.2,1.45),q0=ship.ok?1-Math.exp(-dt*1.1):1;
  ship.hot=Math.max(0,ship.hot-dt);ship.a+=wrapA(T-ship.a)*q0;ship.e=lerp(ship.e,E,q0);ship.w=lerp(ship.w,look?1:0,ship.ok?1-Math.exp(-dt*1.3):1);ship.k=lerp(ship.k,ship.hot?2.2:.35,1-Math.exp(-dt*1.5));
  const R0=(330+S.len*.22)*clamp(zoom,.5,1.6)*1.177,R=R0*Math.cos(ship.e),dx=Math.cos(ship.a)*R,dz=Math.sin(ship.a)*R,top=(s,d)=>gridY(s,d)+pyramid(s,d)+(isC()&&s>6150?bldH(s,d):0);
  let y=G.y+R0*Math.sin(ship.e);for(const u of[.25,.45,.7,1]){const s=ls+dx*u,d=dz*u;y=Math.max(y,G.y+(top(s,d)+22-G.y)/u)}y=Math.max(Math.min(y,G.y+Math.max(430,R0*Math.sin(ship.e))),top(ls+dx,dz)+25);
  const q=new V3(G.x+Math.sin(hd)*dx+Math.cos(hd)*dz,y,G.z+Math.cos(hd)*dx-Math.sin(hd)*dz);if(!ship.ok||ship.p.distanceTo(q)>1100){ship.p.copy(q);ship.ok=true}else ship.p.lerp(q,1-Math.exp(-dt*ship.k));
  /* 景色を見る向き */
  if(v[1]=='pan')ship.pan=(ship.pan||0)+dt/Math.max(1,speed)*.09;const b=hd+(look?v[2]:0)+(ship.pan||0)+ship.da*(look?1:0),l=ship.b=ship.b==null||ship.w<.02?b:ship.b+wrapA(b-ship.b)*(1-Math.exp(-dt*2));ship.pt=lerp(ship.pt??-.3,-(v[3]?.46:v[1]=='pan'?.4:.3)-(look?ship.de:0),1-Math.exp(-dt*2.5));ship.L.set(Math.sin(l)*Math.cos(ship.pt),Math.sin(ship.pt),Math.cos(l)*Math.cos(ship.pt));
  if(ship.g){ship.g.position.copy(ship.p);ship.g.rotation.y=hd+Math.sin(time*.05)*.1;ship.g.position.y+=Math.sin(time*.4)*1.2}}
/* ── 車掌車からの眺め ── [名前, 位置x,y,z, 向き(0=前, π=後ろ), 上下, 画角] */
const VV=[['後ろの出入り台',.1,2.86,-2.5,Math.PI,-.15,66],['左の窓から前',1.72,2.72,.6,-.045,-.03,56],['右の窓から後ろ',-1.72,2.72,-.6,Math.PI+.05,-.04,56],['室内の椅子',.55,2.5,1.75,Math.PI-.2,-.07,66]];
const vc={i:0,yaw:0,pit:0};
function vanGo(n,quiet){vc.i=(n+VV.length)%VV.length;vc.yaw=vc.pit=0;if(!quiet&&!watch)showMsg('車掌車: '+VV[vc.i][0],'info')}
const inVan=()=>!cw&&!!S&&!!S.van&&(watch?vanView:camMode==6)&&state!='menu'&&state!='load';
const sideGo=n=>inVan()?vanGo(vc.i+n,1):shipGo(ship.i+n,1);
function vanCam(){const v=VV[vc.i],sw=S.v*.0006,a=v[4]+vc.yaw,b=clamp(v[5]+vc.pit,-.9,.7);let x=v[1];if(Math.abs(x)>1.5&&(tubeW(van.s+v[3])<3.4||S.opp&&Math.abs(S.opp.s-van.s+60)<130&&x>0))x*=.84;cp.set(x+Math.sin(time*2.1)*sw,v[2]+Math.sin(time*8.7)*sw+noise(time*3,5)*sw,v[3]).applyMatrix4(van.G.matrixWorld);ct.set(x+Math.sin(a)*Math.cos(b)*30,v[2]+Math.sin(b)*30,v[3]+Math.cos(a)*Math.cos(b)*30).applyMatrix4(van.G.matrixWorld);cam.near=.06;return v[6]}
/* ── 列車の真後ろ ── 最後尾の少し後ろの高い所から、編成全体を見渡す。トンネルや低い構造物では線路ぎわまで下がる */
let tailView=false;const tl={s:0,x:null,d:0,h:11.5,r:22};
const inTail=()=>!cw&&!!S&&(watch?tailView:camMode==8)&&state!='menu'&&state!='load';
const tailLow=s=>{let w=0;const A=[...ROUTE.tunnels];if(ROUTE.temple)A.push([ROUTE.temple.a-12,ROUTE.temple.b+12]);if(isC())A.push([8058,8104]);for(const[a,b]of A)w=Math.max(w,smooth(a-34,a-7,s)*(1-smooth(b+7,b+34,s)));return w};
function tailCam(dt){const ex=S.hgap!=null&&!S.hn?S.hgap+S.needH*HELP.len:0;tl.x=tl.x==null||dt==0||Math.abs(tl.x-ex)>160?ex:lerp(tl.x,ex,1-Math.exp(-dt*1.5));
  const e=tl.s=S.s-S.len-tl.x,s=Math.max(ROUTE.s0+20,e-tl.r),w=tailLow(s),hw=underHwy(s)?9.3:99,h=lerp(Math.min(tl.h,hw),Math.min(tl.h,4.55),w),d=lerp(tl.d,clamp(tl.d||1.2,-1.7,1.7),w),L=clamp(S.len*.42,14,125);
  cp.copy(wp(s,d,h+Math.sin(time*7.3)*S.v*.0006));if(w<.5)cp.y=Math.max(cp.y,gridY(s,d)+1.6);ct.copy(wp(Math.min(e+L,ROUTE.end-10),0,lerp(1.4,2.6,w)));cam.near=.3;return 50}
/* 飛行船からのカメラ。戻り値は画角 */
const sDir=new V3();function shipCam(G){cp.copy(ship.p);cp.y-=5;sDir.copy(G).sub(cp);const r=sDir.length();sDir.normalize().lerp(ship.L,ship.w).normalize();ct.copy(cp).addScaledVector(sDir,r);cam.near=4;return lerp(clamp(30*(watch?zoom:1),14,50),50,ship.w)}
function heli(dt){
  if(shipView){ship.fov=shipCam(loco.G.position);fly.name='飛行船 '+SV[ship.i][0];return}
  if(inHwy(S.s-LOCO.len/2)){hwyCam(S.s-LOCO.len/2,loco.G.position);fly.name='ハイウェイの下から';fly.ty=null;fly.lift=40;return}
  const ls=S.s-LOCO.len/2,G=loco.G.position;if(nearTemple(ls)){templeCam(ls,G);fly.name='神殿の中から';fly.ty=null;fly.lift=60;return}
  const gridY=(s,d)=>window.gridY0(s,d)+pyramid(s,d),k=ROUTE.ruin&&ls>6390&&ls<6630?'ruinA':ROUTE.ruin&&ls>6850&&ls<7060?'ruinB':zoneW(ls)[3]>.5?(isD()?'west':isY()?'yama':'gorge'):isC()&&ls>6200?'city':zoneW(ls)[1]>.5?'jungle':'open',jn=k!='open'&&k!='gorge'&&k!='yama'&&k!='city'&&k!='west';if(k!=fly.k){fly.k=k;fly.t=0;if(/ruin/.test(k)){fly.man=false;if(k=='ruinB'){fly.az=.3;fly.el=.4;fly.r=100}}fly.i=k=='open'&&S.s>5000?2:0}
  if(!fly.man&&(fly.t+=dt/Math.max(1,speed*.6))>15)nextShot();
  const L=SHOT[k],q=L[fly.i%L.length],e=1-Math.exp(-dt*.5),big=1+S.cars/40;fly.name=fly.man?'手動アングル':q[0];
  const T=fly.man?fly.u:[q[1]+.12*Math.sin(time*.11),q[2],q[3]*big],f2=fly.man?1-Math.exp(-dt*5):e;
  fly.az+=wrapA(T[0]-fly.az)*f2;fly.el=lerp(fly.el,T[1],f2);fly.r=lerp(fly.r,T[2],f2);
  const hd=at(TR.hs,ls),f=new V3(Math.sin(hd),0,Math.cos(hd)),l=new V3(Math.cos(hd),0,-Math.sin(hd)),c=Math.cos(fly.el)*fly.r,dx=Math.cos(fly.az)*c,dz=Math.sin(fly.az)*c;
  /* トンネル内では山の上を飛ぶ */
  const top=(k=='gorge'||k=='yama')&&shortTunnel(ls)?G.y+5:Math.max(G.y,gridY(ls,0)),ty=fly.ty=fly.ty==null?top:lerp(fly.ty,top,1-Math.exp(-dt*.9));
  const back=Math.min(S.len*.22,34)*clamp((fly.r-40)/60,0,1);ct.copy(G).addScaledVector(f,-back);ct.y=ty+2;const rv=fly.rv=lerp(fly.rv||0,k=='ruinA'?1:0,1-Math.exp(-dt*.6));ct.addScaledVector(f,rv*55);ct.y+=rv*16;if(k=='ruinB')ct.y+=8;
  let y=ty+3+Math.sin(fly.el)*fly.r,need=0;
  for(const u of[.18,.3,.45,.65,.85,1,1.15]){const a=ls+dx*u,d=dz*u,tr=Math.abs(d)<flatW(a)+4?3:jn?(Math.abs(d)<flatW(a)+11?13:u>.8?46:36):isC()&&a>6150?(Math.abs(d)<27?(u>.8&&bldH(a,d)?bldH(a,d)+7:5):bldH(a,d)+7):zoneAt(a)==2&&!isAlt()&&!isD()?(Math.abs(d)>30?(u>.8?52:24):9):11;need=Math.max(need,ty+(gridY(a,d)+tr-ty)/Math.min(u,1)-y)}
  need=Math.min(need,130);fly.lift=lerp(fly.lift,need,1-Math.exp(-dt*(need>fly.lift?1.6:.4)));
  cp.copy(G).addScaledVector(f,dx).addScaledVector(l,dz);cp.y=Math.max(y+fly.lift,gridY(ls+dx,dz)+7+41*zoneW(ls+dx)[1]);
  cp.x+=Math.sin(time*.7)*.35;cp.y+=Math.sin(time*.9)*.3}
function caption(){const s=S.s-10,st=S.stopI==1&&S.v<.05&&s<6000;$('capT').textContent=S.done?ROUTE.stops.at(-1).name+' 到着':st?(S.hgap!=null&&!S.hn?ROUTE.stops[0].name+' 補機を連結しています':ROUTE.stops[0].name+' 対向列車を待っています'):S.dwell>0?ROUTE.stops[1].name+'に停車中':inTemple(s)?'神殿の中を通過中':inTunnel(s)?'トンネルを通過中':inBridge(s)?(inRuin(s)?'聖なる湖の石橋を渡っています':isG()&&s>6000?'れんがアーチ橋を渡っています':isY()&&s>6000?'川を渡っています':'鉄橋を渡っています'):S.deadIn?'交直セクションを惰行中':inRuin(s)?'古代遺跡':underHwy(s)?'ハイウェイの下を走っています':ROUTE.zones[zoneAt(s)].name;
  $('capS').textContent=`${Math.round(S.v*3.6)} km/h、${(Math.max(0,S.s)/1000).toFixed(1)} km地点、${inTail()?'列車の真後ろから':inVan()?'車掌車 '+VV[vc.i][0]:fly.name||''}${Zoo.sight?`、${Zoo.sight}`:''}`}

/* ── 1フレーム分の表示更新 ── */
let dingT=0;const lv=[];
function sync(dt){
  time+=dt;const s=S.s,ls=s-LOCO.len/2;place(loco.G,ls,LOCO.hb);loco.G.rotateZ(clamp(-at(TR.k,ls)*S.v*S.v*.02,-.03,.03)+Math.sin(time*5.1)*S.v*.00012);loco.G.updateMatrixWorld();
  loco.bogies.forEach((b,i)=>{b.rotation.y=at(TR.h,ls+b.position.z)-at(TR.h,ls)});for(const w of loco.wheels)w.rotation.x+=(S.v*S.rev+S.slip*9)*dt/.56;
  const tn=inTunnel(ls-5.7);loco.setPan(S.line>50||!S.deadIn?.9+.012*Math.sin(time*13)*Math.min(1,S.v/10):.88);
  const dk=dimAt(ls);for(const m of loco.mats){m.color.setScalar(dk);m.envMapIntensity=(T.night>.8?.7:.9)*dk}
  if(!van){van=makeVan();scene.add(van.G)}van.G.visible=!!S.van;if(S.van){const q=van.s=s-LOCO.len*S.nu-S.cars*S.carLen-VANL/2;place(van.G,q,2.1);van.G.rotateZ(Math.sin(time*4.3)*S.v*.0003);van.G.updateMatrixWorld();const k=dimAt(q);for(const m of van.mats)m.color.setScalar(k);van.im.emissiveIntensity=.055*Math.max(T.night,1-k);for(const w of van.wheels)w.rotation.x+=S.v*S.rev*dt/.42;for(const x of van.tails)x.visible=!inVan(),x.material.opacity=.35+.5*Math.max(T.night,1-k)}
  cars.forEach((c,i)=>{const q=s-LOCO.len*S.nu-(i+.5)*S.carLen;place(c.m,q,c.h);const k=dimAt(q);c.m.material.color.setScalar(k);c.m.material.envMapIntensity=.7*k});
  const unit=(h,q,hb)=>{h.G.visible=true;place(h.G,q,hb);for(const w of h.wheels)w.rotation.x+=S.v*S.rev*dt/.56;h.bogies.forEach(b=>b.rotation.y=at(TR.h,q+b.position.z)-at(TR.h,q));const k=dimAt(q);for(const m of h.mats){m.color.setScalar(k);m.envMapIntensity=.8*k}};
  leads.forEach((h,i)=>unit(h,s-LOCO.len*(i+1.5),LOCO.hb));
  helpers.forEach((h,i)=>{if(S.hgap==null)h.G.visible=false;else unit(h,s-LOCO.len*S.nu-S.cars*S.carLen-S.vanL-S.hgap-(i+.5)*HELP.len,HELP.hb)});
  /* 荒野ではアメリカ風の貨物列車とすれ違う */
  const us=S.opp&&isD();if(us&&!yank){yank=yankTrain();for(const c of yank.L)scene.add(c.G);for(const p of yank.sm)scene.add(p)}
  if(yank){let q=us?S.opp.s:0;for(const c of yank.L){c.G.visible=us;if(us){place(c.G,q+c.len/2,c.h,SIDING);q+=c.len}}yank.sm.forEach((p,i)=>{p.visible=us;if(!us)return;const u=(i/12+time*(.35+S.opp.v*.012))%1,g=yank.L[i%2].G.position;p.position.set(g.x+Math.sin(i*5+time)*.4*u*3,g.y+4.6+u*7,g.z+u*(i%2?1.5:-1));p.scale.setScalar(1.2+u*5);p.material.opacity=(.14+.16*Math.min(1,S.opp.v/12))*(1-u)*(T.night>.8?.5:1)})}
  if(S.opp&&!us){emu.forEach((e,i)=>{e.visible=true;place(e,S.opp.s+10+i*20,6.8,SIDING)})}else emu.forEach(e=>e.visible=false);
  /* レバー・ワイパ・火花 */
  loco.l1.rotation.x=-S.notch*.07;loco.l2.rotation.x=.35-S.brake*.1;const wet=S.wet();loco.wiper.rotation.z=wet>.1?Math.sin(time*4.5)*.75-.1:1.52;
  loco.spark.material.opacity=Math.abs(S.F)>6e4&&S.v>3&&Math.random()<.02+.1*wet?.9:loco.spark.material.opacity*.6;
  if(!ship.g){ship.g=airship();scene.add(ship.g)}shipMove(dt);const m=camera(dt);ship.g.visible=m!=5&&m!=7&&state!='menu';
  Zoo.update(dt,S,ls);if(W.lineMap)W.lineMap.visible=cw&&CW.lines&&CW.wide;for(const f of W.anim)f(time,dt,cw?CW.s:s);
  /* 大気 */
  const cs=m==7?CW.s:m==6?van.s:m==8?tl.s:m==2&&way?way.s:s,w=zoneW(m==7?9000:s),tu=inTunnel(m==6?van.s:m==8?tl.s-tl.r:m==0||m==4?s-2:m==2&&way?way.s:s-25)?1:0;const H=col(T.hor[0]).multiplyScalar(w[0]).add(col(T.hor[1]).multiplyScalar(w[1])).add(col(T.hor[2]).multiplyScalar(w[2])).add(col(T.hor[3]).multiplyScalar(w[3]));const gy=H.r*.35+H.g*.45+H.b*.2;if(isD())H.lerp(col(T.night>.8?'#2a2433':T.night>.2?'#f0a468':'#e6d2ae'),.62);H.lerp(new THREE.Color(gy*.82,gy*.87,gy*.88),wet*.8);
  const far=m==7?CW.far*Math.max(.7,dist):m==5?(1+ship.w*(.65*Math.max(0,Math.cos((ship.b||0)-at(TR.hs,ls)))-.25))*Math.max(1250,dist*lerp(w[0]*2300+w[1]*1400+w[2]*2100+w[3]*(isD()?2700:1900),1250,wet)):dist*lerp(w[0]*2300+w[1]*1050+w[2]*1900+w[3]*(isD()?2700:1500),430,wet);scene.fog.color.setRGB(H.r,H.g,H.b,THREE.SRGBColorSpace);scene.fog.near=far*(w[1]>.5?.04:.12);scene.fog.far=far;
  const U=sky.material.uniforms;U.hor.value.copy(H);U.t.value=time;U.cl.value=lerp(w[0]*.5+w[1]*.56+w[2]*.6+w[3]*(isD()?.3:.5),1,wet);U.top.value.copy(col(T.top)).lerp(H,wet*.8+w[2]*.15);sky.position.copy(cam.position);
  ridges.forEach((r,i)=>{r.position.set(cam.position.x,cam.position.y-30,cam.position.z);r.scale.y=w[0]+w[1]*.42+w[2]*.12+w[3]*(isD()?.07:.85);r.visible=wet<.6;r.material.color.setRGB(...[0,1,2].map(j=>{const a=col(T.mt).toArray()[j];return lerp([H.r,H.g,H.b][j],a,r.userData.k*(1-wet))}),THREE.SRGBColorSpace)});
  sun.intensity=T.si*(1-.78*wet);hemi.intensity=T.hi*(1+.1*wet);if(ROUTE.temple)hemi.intensity=lerp(hemi.intensity,T.night>.8?5.5:2.6,smooth(6636,6660,ls)*(1-smooth(6860,6884,ls)));const d=U.sd.value;sun.target.position.copy(loco.G.position);sun.position.copy(loco.G.position).addScaledVector(d,260);{const sc=m==7?(CW.wide?430:190):75,q=sun.shadow.camera;if(q.right!=sc){Object.assign(q,{left:-sc,right:sc,top:sc,bottom:-sc,far:sc>75?1300:520});q.updateProjectionMatrix();sun.shadow.normalBias=sc>75?.5:.08}if(m==6||m==8){const q=m==6?van.G.position:wp(tl.s+30,0,0);sun.target.position.copy(q);sun.position.copy(q).addScaledVector(d,260)}if(m==7){sun.target.position.copy(CW.p);sun.position.copy(CW.p).addScaledVector(d,600)}}
  const hl=lights?(T.night*420+(1-dk)*160+wet*50):0;spot.intensity=hl;spot.visible=hl>1;spot.position.set(0,2.4,LOCO.len/2+.1).applyMatrix4(loco.G.matrixWorld);spot.target.position.copy(wp(ls+70,0,-.5));for(const l of loco.lamps){l.material.opacity=.75;l.scale.setScalar(2+T.night*2.4)}
  rain.visible=wet>.05&&!tu;if(rain.visible){rain.material.opacity=.6*wet;const f=at(TR.h,s),vx=Math.sin(f)*S.v,vz=Math.cos(f)*S.v,c=cam.position,sw=m==0||m==1||m==4||m==6||m==8?1:0;for(let i=0;i<RN;i++){const o=rainO[i];const wr=(x,n)=>((x%n)+n)%n;const x=wr(o[0]-c.x+22,44)-22,y=wr(o[1]-time*15-c.y,26)-13,z=wr(o[2]-c.z+22,44)-22,q=i*6;let cl=m==0&&Math.hypot(x,z)<3?1:0;rainP[q]=c.x+x;rainP[q+1]=c.y+(cl?-99:y);rainP[q+2]=c.z+z;rainP[q+3]=c.x+x+vx*.012*sw;rainP[q+4]=rainP[q+1]+.7;rainP[q+5]=c.z+z+vz*.012*sw}rain.geometry.attributes.position.needsUpdate=true}
  /* 区画の表示 */
  const c0=chunkOf(cs),n1=Math.ceil(far/CH)+1,nb=m==0||m==4?1:m==6||m==8?n1:m==3||m==5||m==7?n1:Math.min(n1,6);for(let i=0;i<NCH;i++){const k=W.chunks[i];k.g.visible=i>=c0-Math.min(nb,n1)&&i<=c0+n1;k.near.visible=low?i==c0||i==c0+(m==6?-1:1):Math.abs(i-c0)<=1||i==c0+(m==6?-2:2)}
  if(low)for(const h of[...leads,...helpers])h.fine.visible=h.ext.visible=false;
  for(const[c,q]of W.smoke){if(!W.chunks[c].g.visible)continue;const u=q.userData;if(u.fl){q.scale.setScalar(6+2*Math.sin(time*17+q.id)+1.6*Math.sin(time*29));continue}const t=(u.t+time*.045)%1;q.position.set(u.o.x+t*34*u.sc,u.o.y+t*(46-t*14),u.o.z+t*14+Math.sin(t*9+u.t*20)*3);q.scale.setScalar((5+t*30)*u.sc);q.material.opacity=.62*Math.min(1,t*7)*(1-t)}
  for(const[c,q,k]of W.torch){if(!W.chunks[c].g.visible)continue;const f=.8+.2*Math.sin(time*11+k*5)*Math.sin(time*7.3+k);q.scale.setScalar(q.userData.sz*f);q.material.opacity=.95*f}
  const bl=time%1.2<.6;for(const g of W.sig){const a=S.aspect(g.s);if(g.a!=a){g.a=a;for(const k in g.L){const[o,p,c]=g.L[k];o.material.color.set(k==a?c:0x1c1f20);p.visible=k==a}}}
  for(const X of W.cross){const on=s>X.s-420&&s-S.len<X.s+8;X.p=clamp((X.p||0)+(on?dt:-dt)/4,0,1);for(const[p,q]of X.arms)p.rotation.x=q*-1.35*(1-X.p);X.red.forEach((r,i)=>r.material.opacity=on&&(i%2?bl:!bl)?1:0);if(on&&Math.abs(X.s-s)<230&&state=='run'&&(dingT-=dt)<0){dingT=.42;const v=.13*(1-Math.abs(X.s-s)/230);SND.blip(740,.35,v,'triangle');SND.blip(1110,.3,v*.5)}}
  WU.t.value=time;WU.sd.value.copy(d);WU.sc.value.copy(col(T.sun));WU.hor.value.copy(H);WU.top.value.copy(U.top.value);WU.fogC.value.copy(H);WU.fn.value=scene.fog.near;WU.ff.value=far;WU.wet.value=wet;WU.amb.value=(T.night>.8?.2:T.night>.2?.74:1)*(1-.28*wet);WU.glit.value=(T.night>.8?.35:1.1)*(1-.95*wet);
  WU.hi.value=spot.visible?T.night:0;WU.hl.value.copy(spot.position);WU.hd.value.copy(spot.target.position).sub(spot.position).normalize();
  for(const[c,q]of W.mist)if(W.chunks[c].g.visible){const i=q.userData.mist;q.material.opacity=(.22+.12*Math.sin(time*1.7+i*2))*(T.night>.8?.3:1);q.scale.setScalar(6+i%3*2+1.2*Math.sin(time*1.1+i))}
}
let scT=0;function hud(){if(cw){const[a,b]=CW.cap;$('capT').textContent=a;$('capS').textContent=b;for(const[q,f]of cwSt)q.classList.toggle('on',!!f());return}if(watch){caption();for(const[b,f]of skSt)b.classList.toggle('on',!!f());return}for(const f of lv)f();drawGauges(S);drawRoute(S);const L=S.limit(),n=S.nextLimit();$('lim').textContent=L;$('plate').classList.toggle('over',S.v*3.6>L+3);$('nl').textContent=n?`${Math.round(n.d/10)*10}m先 ${n.v}`:'km/h';$('clk').textContent=clock(S.t);$('par').textContent=clock(par);if((scT-=1)<0){scT=12;$('sc').textContent=S.points(PAR).sum}
  const st=ROUTE.stops[S.stopI];if(st){const d=st.s-S.s;$('stn').textContent=S.stopI==ROUTE.stops.length-1?'終点まで':(isD()?'次駅':st.name.slice(0,3).replace('神殿大','神殿'))+'まで';$('nst').textContent=Math.abs(d)<100?d.toFixed(1)+'m':d>3000?(d/1000).toFixed(1)+'km':Math.round(d)+'m'}
  for(const[b,f]of swSt)b.classList.toggle('on',!!f())}

/* ── 操作 ── */
const CN=['運転台','追尾','沿線','空撮','運転士目線','飛行船','車掌車','','列車の真後ろ'];
const act={
  up(){if(S.brake>0&&S.notch>=0){showMsg('先にブレーキを緩めてください','warn');return}S.notch=Math.min(8,S.notch+1);S.auto=false},down(){S.notch=Math.max(-4,S.notch-1);S.auto=false},
  bup(){S.setBrake(Math.min(7,S.brake+1));S.auto=false},bdn(){S.setBrake(S.brake-1);S.auto=false},n(){S.notch=0},eb(){S.auto=false;S.setBrake(8)},
  cam(i){if(i==6&&!S.van){showMsg('車掌車は貨物列車の最後につきます','warn');return}camMode=i??[4,2,3,5,1,S.van?6:8,8,0,0][camMode];tl.x=null;way=null;airY=null;yaw0=pit0=0;showMsg('視点: '+CN[camMode]+(camMode==3?'。上下のドラッグで高さを変えられます':''),'info')},mode(){S.toggleMode()},rev(){S.toggleRev()},light(){lights=!lights;for(const h of loco.head)h.material.color.set(lights?0xfff6dc:0x55534c)},
  ff(){speed=speed==4?1:speed*2;showMsg('早送り ×'+speed,'info');$('bff').textContent=$('kff').textContent=$('cwff').textContent='早送り ×'+speed},auto(){S.auto=!S.auto;S.sand=false;showMsg(S.auto?'自動運転に切り替えました':'手動運転に戻しました','info')},
  pause(){$('pT').textContent='一時停止';$('pause').classList.remove('ask');if(state=='run'){state='pause';$('pause').hidden=false;$('pS').hidden=watch;if(!watch){const P=S.points(PAR);$('pS').innerHTML=`<p>ここまでのスコア <b>${P.sum}</b> / 1000</p>`+bars(P)}$('pResume').focus({preventScroll:true});$('pause').firstElementChild.scrollTop=0}else if(state=='pause'){state='run';$('pause').hidden=true}},mute(){SND.on=!SND.on;showMsg(SND.on?'音を出します':'消音しました','info')}};
const swSt=[];
[['警笛','horn'],['砂','sand'],['交直切替','mode'],['前後進','rev'],['前照灯','light',()=>lights],['視点','cam'],['早送り ×1','ff',()=>speed>1],['自動運転','auto',()=>S&&S.auto],['音','mute',()=>SND.on],['停止','pause']].forEach(([t,k,f])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.id='b'+k;$('sw').append(b);if(f)swSt.push([b,f]);
  if(k=='horn'){b.onpointerdown=()=>SND.horn(1);b.onpointerup=b.onpointerleave=()=>SND.horn(0)}else if(k=='sand'){swSt.push([b,()=>S.sand]);b.onpointerdown=()=>S.sand=true;b.onpointerup=b.onpointerleave=()=>S.sand=false}else b.onclick=()=>{act[k]();b.blur()}});
$('bpause').textContent='一時停止';
lv.push(lever($('mas'),[8,7,6,5,4,3,2,1,0,-1,-2,-3,-4].map(v=>[v,v>0?'P'+v:v?'D'+-v:'N']),()=>S.notch,v=>{S.auto=false;if(v>0&&S.brake>0){showMsg('先にブレーキを緩めてください','warn');v=0}S.notch=v}));
lv.push(lever($('brk'),[0,1,2,3,4,5,6,7,8].map(v=>[v,v==0?'緩':v==8?'非常':'B'+v]),()=>S.brake,v=>{S.auto=false;S.setBrake(v)}));
const EZ=[['後進',-1],['停止',0],['前進',1]].map(([n,d])=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.id='e'+(d+1);$('ezb').append(b);b.onclick=()=>{b.blur();drive(d)};swSt.push([b,()=>S&&S.easy&&S.dir==d]);return b});
function drive(d){if(!S||state!='run')return;S.auto=false;S.dir=d}
const EM={ArrowUp:1,KeyW:1,ArrowRight:1,KeyD:1,ArrowDown:-1,KeyS:-1,ArrowLeft:-1,KeyA:-1,Space:0,KeyN:0};
const KM={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyD:'bup',ArrowRight:'bup',KeyA:'bdn',ArrowLeft:'bdn',KeyN:'n',Space:'eb',KeyC:'cam',KeyV:'mode',KeyR:'rev',KeyL:'light',KeyT:'ff',KeyO:'auto',KeyP:'pause',Escape:'pause',KeyM:'mute'};
const skSt=[];
[['アングル変更','next',()=>0],['自動アングル','autoA',()=>shipView?!ship.i&&!ship.da&&!ship.de:!tailView&&!vanView&&!fly.man],['早送り ×1','ff',()=>speed>1],['音','mute',()=>SND.on],['飛行船','ship',()=>shipView],['車掌車','van',()=>vanView],['真後ろ','tail',()=>tailView],['運転を代わる','take',()=>0]].forEach(([t,k,f])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.id='k'+k;$('skb').append(b);skSt.push([b,f]);
  b.onclick=()=>{b.blur();if(k=='next'){tailView=false;if(inVan())vanGo(vc.i+1);else if(shipView)shipGo(ship.i+1);else nextShot()}else if(k=='van'){vanView=!vanView;shipView=tailView=false}else if(k=='tail'){tailView=!tailView;tl.x=null;shipView=vanView=false}else if(k=='ship'){shipView=!shipView;vanView=tailView=false;zoom=1}else if(k=='autoA'){if(shipView)shipGo(0);else fly.man=false}else if(k=='take'){setWatch(false);S.auto=false;S.dir=1;camMode=1;showMsg(S.easy?'運転を代わりました。前進・停止・後進で操作します':'運転を代わりました。手動運転です','good')}else act[k]()}});
let idleT=0;const wake=()=>{$('sky').classList.remove('idle');clearTimeout(idleT);idleT=setTimeout(()=>$('sky').classList.add('idle'),5000)};for(const n of['pointermove','pointerdown','keydown'])addEventListener(n,wake);
function setWatch(w){watch=w;vanView=tailView=false;$('kvan').hidden=!S||!S.van;cw=GAME.city=false;$('sky').classList.remove('city');shipView=false;GAME.watch=w;$('sky').hidden=!w;$('hud').hidden=w;if(w){fly={az:-1.1,el:.55,r:120,lift:0,t:0,i:0,k:'',man:false,u:null};endT=0;wake()}}
const cwSt=[];CW.V.forEach((v,n)=>{const b=document.createElement('button');b.type='button';b.textContent=v.k=='all'?'全景':v.name;b.id='cw_'+v.k;if(v.L)b.style.boxShadow='inset 0 -4px '+v.L.col;$('cwl').append(b);b.onclick=()=>{b.blur();CW.auto=false;CW.go(n)};cwSt.push([b,()=>CW.i==n])});
const TN={day:'昼',dusk:'夕方',night:'夜'},todNext=()=>{const k=Object.keys(TN);setTod(k[(k.indexOf(tod)+1)%3]);$('cwtod').textContent='時間帯: '+TN[tod]};
[['自動で切り替え','cwauto',()=>CW.auto,()=>CW.auto=!CW.auto],['路線の色分け','cwln',()=>CW.lines,()=>CW.lines=!CW.lines],['時間帯','cwtod',()=>0,todNext],['早送り ×1','cwff',()=>speed>1,()=>act.ff()],['音','cwm',()=>SND.on,()=>act.mute()]].forEach(([n,id,f,g])=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.id=id;$('cwc').append(b);b.onclick=()=>{b.blur();g()};cwSt.push([b,f])});
/* 大都会の鉄道を眺めるモード: 必要なら大都会の景色を作ってから始める */
const toTown=()=>{for(let k=0;k<20000&&S.s<6950;k++)S.step(.05);S.ev.length=0};
async function startCity(){if(!ready)return;if(ROUTE.kind!='city'){$('r4').checked=true;readOpt();await changeRoute()}$('s4').checked=true;readOpt();startFly();toTown();cw=GAME.city=true;$('sky').classList.add('city');$('cwtod').textContent='時間帯: '+TN[tod];CW.auto=true;CW.go(0)}
$('rail').onclick=startCity;
function startFly(){start();setWatch(true);S.auto=true;$('msg').textContent=''}
addEventListener('keydown',e=>{if(e.target.closest?.('#skb')&&/Enter|Space/.test(e.code))return;if(e.code=='KeyQ'&&state=='run'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat){$('home').click();return}
  if(watch&&state=='run'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const k=KM[e.code];
  /* 眺めるモードのキー: ボタンに薄く書いてある文字と同じ */
  if(!e.repeat){const id=cw?({KeyO:'cwauto',KeyL:'cwln',KeyN:'cwtod',KeyF:'cw_own',KeyG:'cw_tower'}[e.code]||/^Digit\d$/.test(e.code)&&$('cwl').children[(+e.code[5]+9)%10]?.id):{Digit1:'kautoA',Digit6:'kship',Digit7:'kvan',Digit8:'ktail',KeyO:'ktake'}[e.code];if(id&&$(id)&&!$(id).hidden){$(id).click();return}}
  if(k=='cam'){if(cw){CW.auto=false;CW.next()}else if(tailView)tailView=false;else if(inVan())vanGo(vc.i+1);else if(shipView)shipGo(ship.i+1);else nextShot();return}
  if(e.code=='KeyG'&&(shipView||inVan())){sideGo(1);return}if(e.code=='KeyH'){SND.horn(1);return}if(/^(ff|mute|light|pause)$/.test(k)&&!e.repeat){e.preventDefault();act[k]()}return}
if(state!='run'&&state!='pause'||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code=='KeyG'&&state=='run'&&(inShip()||inVan())){inVan()?vanGo(vc.i+1):shipGo(ship.i+1);return}const k=KM[e.code];if(state=='pause'){if(k=='pause'){e.preventDefault();act.pause()}return}
  if(S.easy){if(e.code in EM){e.preventDefault();drive(EM[e.code]);return}if(/^Key[XVRO]$/.test(e.code))return}
  if(e.code=='KeyH'){SND.horn(1);return}if(e.code=='KeyX'){S.sand=true;return}if(/^Digit[1-8]$/.test(e.code)){const n=+e.code[5];act.cam(n==8?8:n-1);return}if(k){e.preventDefault();if(e.repeat&&!/^(up|down|bup|bdn)$/.test(k))return;act[k]()}});
addEventListener('keyup',e=>{if(e.code=='KeyH')SND.horn(0);if(e.code=='KeyX'&&S)S.sand=false});addEventListener('blur',()=>SND.horn(0));
const pts=new Map();let pd=0;cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);pd=0});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(cw){if(pts.size==2){const[a,b]=[...pts.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)CW.zoom(pd/q);pd=q}else CW.drag(dx,dy);return}if(state=='mine'){Mine.drag(dx,dy);return}if(state=='gallery'){if(pts.size==2){const[a,b]=[...pts.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)Gallery.zoom(pd/q);pd=q}else Gallery.drag(dx,dy);return}if(pts.size==2){const[a,b]=[...pts.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]);if(inTail()){if(pd)tl.r=clamp(tl.r*pd/q,7,60)}else if(watch&&shipView){if(pd)zoom=clamp(zoom*pd/q,.5,1.6)}else if(watch&&!shipView){fly.man||(fly.man=true,fly.u=[fly.az,fly.el,fly.r]);if(pd)fly.u[2]=clamp(fly.u[2]*pd/q,28,190)}else if(pd)zoom=clamp(zoom*pd/q,.45,3);pd=q;return}if(inTail()){tl.d=clamp(tl.d-dx*.035,-11,11);tl.h=clamp(tl.h+dy*.05,3.2,30);return}if(inVan()){vc.yaw+=dx*.0035;vc.pit=clamp(vc.pit+dy*.003,-.7,.7);return}if(inShip()){shipDrag(dx,dy);return}if(watch){fly.man||(fly.man=true,fly.u=[fly.az,fly.el,fly.r]);fly.u[0]-=dx*.005;fly.u[1]=clamp(fly.u[1]+dy*.004,.02,1.4)}else if((camMode==0||camMode==4)&&state!='menu'){yaw0=clamp(yaw0+dx*.004,-1.3,1.3);pit0=clamp(pit0+dy*.004,-.5,.5)}else if(camMode==3&&state!='menu'){yaw-=dx*.005;airEl=clamp(airEl+dy*.004,-.02,1.35)}else{yaw-=dx*.005;pit=clamp(pit+dy*.004,-.08,1.1)}});
for(const t of['pointerup','pointercancel'])cv.addEventListener(t,e=>{pts.delete(e.pointerId);pd=0});cv.addEventListener('wheel',e=>{e.preventDefault();if(state=='gallery'){Gallery.zoom(Math.exp(e.deltaY*.001));return}if(cw){CW.zoom(Math.exp(e.deltaY*.001));return}if(inTail()){tl.r=clamp(tl.r*Math.exp(e.deltaY*.001),7,60);return}if(watch&&!shipView){fly.man||(fly.man=true,fly.u=[fly.az,fly.el,fly.r]);fly.u[2]=clamp(fly.u[2]*Math.exp(e.deltaY*.001),28,190);return}zoom=clamp(zoom*Math.exp(e.deltaY*.001),.45,3)},{passive:false});

/* ── 画面遷移 ── */
function readOpt(){const f=new FormData($('menu')),solo=f.get('cargo')=='none';$('fCars').hidden=solo;opt={loco:f.get('loco'),easy:f.get('ctl')=='easy',cargo:f.get('cargo'),cars:+f.get('cars'),start:+f.get('start'),route:f.get('route')};setKeys(opt.easy);$('lRuin').hidden=opt.route!='ruins';const alt=/gorge|yama|city/.test(opt.route);$('lGorge').hidden=!alt;$('lGorge').lastChild.textContent=opt.route=='yama'?'山の登り口':opt.route=='city'?'都会の入口':'渓谷の入口';$('lFac').hidden=alt;{const L=opt.route=='west'?['大平原(全線)','油田地帯','町の手前']:['山岳(全線)','ジャングル','工場地帯'];['s0','s1','s2'].forEach((i,k)=>$(i).parentNode.lastChild.textContent=L[k])}if(opt.start==3&&opt.route!='ruins'||opt.start==4&&!alt||opt.start==2&&alt){$('s0').checked=true;opt.start=0}const q=new Sim(opt);if(opt.route!=ROUTE.kind){$('sum').textContent='';return f.get('tod')}$('sum').textContent=`${q.nu>1?`重さに合わせて${q.nu}重連。`:''}全長 ${Math.round(q.len)} m、総重量 ${q.m.toLocaleString()} t、所要約${Math.max(1,Math.round(parTime(opt)/65))}分`;{const b=bests()[bestKey()];$('sum').textContent+=b?`。自己ベスト ${b.n}点 (${b.r})`:''}return f.get('tod')}
function refresh(e){const t=readOpt(),mn=isMine(),M0=$('menu').classList;if(mn!=M0.contains('mine')){M0.toggle('mine',mn);$('k0').nextElementSibling.lastChild.textContent=mn?'曲がりは自動で支えます':'前進・停止・後進だけ';$('k1').nextElementSibling.lastChild.textContent=mn?'自分で体を傾けます':'マスコンとブレーキ';$('fly').textContent=mn?'自動で眺める':'ヘリから眺める'}
  if(!ready)return;if(mn){const b=bests()[`mine-${opt.easy?'easy':'real'}`];$('sum').textContent=`全長 3.4 km、所要約3分${b?`。自己ベスト ${b.n}点 (${b.r})`:''}`;if(!Mine.built){$('go').disabled=true;$('go').textContent='坑道を掘っています';setTimeout(()=>{Mine.ensure();$('go').disabled=false;$('go').textContent='出発する'},60)}return}if(R.toneMappingExposure!=T.ex)R.toneMappingExposure=T.ex;if(opt.route!=ROUTE.kind){changeRoute();return}newGame();if(!e||/cargo|cars/.test(e.target.name))buildTrain();if(t!=tod||!e)setTod(t)}
async function world(){setRoute(opt.route);const bar=$('load').firstChild;$('load').hidden=false;$('go').disabled=$('fly').disabled=$('see').disabled=$('rail').disabled=true;await buildWorld(scene,(p,t)=>{bar.style.width=p*100+'%';$('go').textContent=t});thin();$('load').hidden=true;$('go').disabled=$('fly').disabled=$('see').disabled=$('rail').disabled=false;$('go').textContent='出発する'}
async function changeRoute(){ready=false;await world();ready=true;const k=new FormData($('menu')).get('route');refresh();if(k==ROUTE.kind)setTod(tod)}
function openGallery(){if(!ready||state!='menu')return;state='gallery';$('menu').hidden=true;$('gal').hidden=false;document.body.className='gal';size();Gallery.open($('loco').value);for(const c in GK)keyTip(GK[c],nk(c));keyTip('ga_horn','H');if(location.hash!='#gallery')location.hash='gallery'}
function closeGallery(ride){Gallery.close();$('gal').hidden=true;if(ride){const k=Gallery.cur;if(!Gallery.isW(k)){$('loco').value=k;showLoco()}else if(k!='van'||$('cn').checked)$({tank:'c1',ore:'c2'}[k]||'c0').checked=true}if(location.hash=='#gallery')history.replaceState(null,'','#');R.toneMappingExposure=T.ex;toMenu()}
/* ── ボタンのそばに、対応するキーを薄く書く ── */
const GK={Digit1:'gv_all',Digit2:'gv_front',Digit3:'gv_side',Digit4:'gv_roof',Digit5:'gv_bogie',Digit6:'gv_cab',Digit7:'gv_line',KeyL:'ga_light',KeyP:'ga_pan',KeyR:'ga_run',KeyO:'ga_auto',Digit8:'gm_day',Digit9:'gm_dusk',Digit0:'gm_night'};
const keyTip=(id,k)=>{const b=$(id);if(b){b.dataset.k=k;b.setAttribute('aria-keyshortcuts',k)}},nk=c=>c.replace(/Key|Digit/,'');
for(const[i,k]of Object.entries({bhorn:'H',bsand:'X',bmode:'V',brev:'R',blight:'L',bcam:'C',bff:'T',bauto:'O',bmute:'M',bpause:'P',e0:'S',e1:'Space',e2:'W',home:'Q',svX:'G',pResume:'P',gBack:'Esc',knext:'C',kautoA:'1',kff:'T',kmute:'M',kship:'6',kvan:'7',ktail:'8',ktake:'O',cwauto:'O',cwln:'L',cwtod:'N',cwff:'T',cwm:'M',cw_own:'F',cw_tower:'G'}))keyTip(i,k);
[...$('cwl').children].slice(0,10).forEach((b,i)=>keyTip(b.id,String((i+1)%10)));
for(const[l,L]of[['mas',[['W','top:36px'],['N','nt'],['S','bottom:12px']]],['brk',[['A','top:36px'],['D','top:62%'],['Space','left:2px;right:auto;bottom:16px;font-size:10px']]]])for(const[k,s]of L){const i=document.createElement('i');i.className='ky';i.textContent=k;i.setAttribute('aria-hidden','true');if(s=='nt'){const n=[...$(l).querySelectorAll('.tk')].find(x=>x.textContent=='N');i.style.top=n.style.top;i.style.transform='translateY(-50%)'}else i.style.cssText=s;$(l).append(i)}
$('see').onclick=openGallery;$('gBack').onclick=()=>closeGallery(false);$('gRide').onclick=()=>closeGallery(true);
addEventListener('hashchange',()=>{if(location.hash=='#gallery')openGallery();else if(state=='gallery')closeGallery(false)});
addEventListener('keydown',e=>{if(state!='gallery'||e.ctrlKey||e.metaKey)return;const O=Gallery.ALL,i=O.indexOf(Gallery.cur);if(e.code=='Escape')closeGallery(false);else if(GK[e.code]&&!e.repeat){const b=$(GK[e.code]);if(b&&!b.hidden)b.click()}else if(e.code=='KeyH'&&!e.repeat&&!$('ga_horn').hidden){SND.start();SND.horn(1)}else if(e.code=='ArrowRight'&&e.target.tagName!='BUTTON')Gallery.select(O[(i+1)%O.length]);else if(e.code=='ArrowLeft'&&e.target.tagName!='BUTTON')Gallery.select(O[(i+O.length-1)%O.length])});
function toMenu(){Mine.close();R.toneMappingExposure=T.ex;$('pT').textContent='一時停止';$('pause').classList.remove('ask');Zoo.clear();cw=GAME.city=false;$('sky').classList.remove('city');watch=GAME.watch=false;$('sky').hidden=true;document.body.className='menu';size();state='menu';S=null;$('hud').hidden=$('pause').hidden=$('res').hidden=true;$('hud').hidden=true;$('menu').hidden=false;yaw=-2.45;pit=.1;zoom=innerWidth<=620?1.15:1;speed=1;$('bff').textContent=$('kff').textContent=$('cwff').textContent='早送り ×1';refresh()}
function start(){ship.ok=false;if(camMode==6&&opt.cargo=='none')camMode=1;Zoo.spawn();if(watch)setWatch(false);document.body.className='';size();SND.start();newGame();state='run';$('menu').hidden=$('pause').hidden=$('res').hidden=true;$('hud').hidden=false;$('msg').textContent='';yaw=.5;pit=.26;zoom=1;yaw0=pit0=0;document.activeElement?.blur();$('con').classList.toggle('easy',S.easy);$('top').classList.toggle('easy',S.easy);showMsg(S.easy?'「前進」を押すと走り出します':'出発進行。ブレーキを緩めて、マスコンを P へ','good')}
const LK=Object.keys(LOCOS);function showLoco(){const k=$('loco').value,q=LOCOS[k];$('lcN').textContent=q.name+' '+q.kind;$('lcD').textContent=q.desc;$('lcS').innerHTML=[['引張力',q.te/1e3,385,'kN'],['出力',q.p/1e3,5600,'kW'],['最高速度',q.vmax,120,'km/h']].map(([n,v,m,u])=>`<div><span>${n}</span><i><b style="width:${v/m*100}%"></b></i><em>${v.toLocaleString()} ${u}</em></div>`).join('')}
for(const[b,d]of[['lcP',-1],['lcX',1]])$(b).onclick=()=>{$('loco').value=LK[(LK.indexOf($('loco').value)+d+LK.length)%LK.length];showLoco();refresh({target:{name:'loco'}})};showLoco();
$('menu').addEventListener('change',e=>{if(e.target.name=='gfx')setGfx($('g1').checked,1);else refresh(e)});$('pGfx').onclick=()=>{setGfx(!low,1);if(S)sync(0)};$('menu').addEventListener('submit',e=>{e.preventDefault();if(ready)isMine()?startMine():start()});
/* 運転中は確認をはさみ、眺めるモードではすぐ戻る */
$('home').onclick=()=>{$('home').blur();if(watch)return toMenu();if(state=='run')act.pause();if(state=='pause'){$('pT').textContent='メインメニューに戻りますか？';$('pause').classList.add('ask')}};
setInterval(()=>{const h=$('home'),v=state=='run'&&!!S;if(h.hidden==v)h.hidden=!v;h.classList.toggle('w',!!watch);const g=$('svw');const iv=inVan()&&state=='run',o=inShip()||iv;if(g.hidden==o)g.hidden=!o;g.classList.toggle('w',!!watch);if(!g.hidden){$('svN').textContent=iv?VV[vc.i][0]:SV[ship.i][0];$('svL').textContent=iv?'車掌車の眺め':'飛行船の眺め'}},100);
$('svP').onclick=()=>{$('svP').blur();sideGo(-1)};$('svX').onclick=()=>{$('svX').blur();sideGo(1)};
$('pResume').onclick=act.pause;$('fly').onclick=()=>ready&&(isMine()?startMine(true):startFly());$('pRetry').onclick=()=>watch?startFly():start();$('rRetry').onclick=start;$('pMenu').onclick=$('rMenu').onclick=toMenu;
/* 自己ベストは、ルート・出発地点・操作方法ごとにこの端末へ残す */
const bestKey=()=>[opt.route,opt.start,opt.easy?'easy':'real'].join('-'),bests=()=>{try{return JSON.parse(localStorage.getItem('loco-best')||'{}')||{}}catch(e){return{}}};
const bars=P=>P.L.map(q=>`<div><span>${q.n}<small>${q.d}</small></span><i><u style="width:${q.p/q.m*100}%"></u></i><b>${q.p}<small>/${q.m}</small></b></div>`).join('');
function finish(){state='end';SND.update(S,.01,false,false,false);const P=S.points(PAR,true),n=P.sum,A=P.auto>.02,B=bests(),k=bestKey(),old=B[k];let rec=false;if(!A&&S.done=='ok'&&n>0&&(!old||n>old.n)){rec=true;B[k]={n,r:P.rank[1],l:LOCO.name};try{localStorage.setItem('loco-best',JSON.stringify(B))}catch(e){}}
  $('rT').textContent=S.done=='ok'?ROUTE.stops.at(-1).name+' 到着':'車止めに衝突しました';$('rS').textContent=n;$('rK').textContent=P.rank[1];$('rK').className='k'+P.rank[1];$('rG').textContent=P.rank[2];
  $('rB').textContent=A?`自動運転を${Math.max(1,Math.round(P.auto*100))}%使ったため、自己ベストには残りません`:rec?(old?`自己ベスト更新! これまでは ${old.n}点`:'はじめての記録です'):old?`自己ベスト ${old.n}点 (${old.l})`:'';$('rP').innerHTML=bars(P);
  const row=[['機関車',LOCO.name+(S.nu>1?` ${S.nu}重連`:'')],['所要時間(標準 '+clock(par)+')',clock(S.t)],...S.stopRes.map(q=>[q.name+' 停止位置',q.e==null?'通過':(q.e>=0?'+':'−')+Math.abs(q.e).toFixed(1)+' m']),...(Zoo.list().length?[['出会った動物',Zoo.list().join('、')]]:[]),['消費電力量',S.kwh.toFixed(0)+' kWh'],['回生電力量',S.regen.toFixed(0)+' kWh'],['最高速度',S.maxV.toFixed(0)+' km/h'],...Object.entries(S.ded).filter(q=>q[1]>=.5&&!/停止位置|通過|遅延/.test(q[0])).map(([k,v])=>['安全の減点: '+k,'−'+Math.min(300,Math.round(v*6))])];$('rL').innerHTML=row.map(([a,b])=>`<li><span>${a}</span><b>${b}</b></li>`).join('');$('res').hidden=false;$('res').firstElementChild.scrollTop=0;$('rRetry').focus({preventScroll:true})}

const QUIET={v:0,F:0,TE:1,notch:0,mcb:false,line:0,bc:0,wet:()=>0,warn:false,over:0};
/* ── ループ ── */
/* ── 描画の設定 ── 軽負荷: 影と雲をやめ、解像度と見通しを下げ、1秒30コマに抑える */
let low=false,hint=0;
function thin(){for(const m of W.trees||[])m.count=low?Math.ceil(m.userData.n*.5):m.userData.n}
function setGfx(v,keep){low=GAME.low=v;pr=Math.min(devicePixelRatio||1,v?1:1.75);dist=v?.62:1;R.shadowMap.enabled=sun.castShadow=!v;if(!v&&sun.shadow.mapSize.x!=2048){sun.shadow.mapSize.set(2048,2048);sun.shadow.map?.dispose();sun.shadow.map=null}
  sky.material.uniforms.lo.value=v?1:0;rain.geometry.setDrawRange(0,v?RN*.8|0:Infinity);scene.traverse(o=>{if(o.material)for(const m of[].concat(o.material))m.needsUpdate=true});for(const k in pool)for(const h of pool[k])h.fine.visible=h.ext.visible=true;
  thin();if(ready&&cars.length)buildTrain();$(v?'g1':'g0').checked=true;$('pGfx').textContent=v?'標準の描画にする':'軽負荷にする';size();if(keep)try{localStorage.setItem('loco-gfx',v?'low':'std')}catch(e){}}
let pr=Math.min(devicePixelRatio||1,1.75),ft=16,qT=0,last=0;
function size(){R.setPixelRatio(pr);R.setSize(cv.clientWidth,cv.clientHeight,false)}addEventListener('resize',size);size();
function tickSim(dt){let n=dt*speed;while(n>1e-6){const q=Math.min(n,1/60);S.step(q);n-=q}for(const e of S.ev.splice(0)){if(watch)continue;showMsg(e.m,e.k);if(e.k=='bad')SND.blip(300,.4,.16,'square');if(e.k=='good'){SND.blip(880,.25,.1);setTimeout(()=>SND.blip(1175,.4,.1),160)}}}
/* トロッコのステージ: 列車の世界とは別の景色を使う */
function isMine(){return opt.route=='mine'}
function startMine(auto){if(!ready)return;state='mine';$('menu').hidden=true;document.body.className='';size();Mine.start({easy:opt.easy,auto:!!auto})}
function fpsTune(dt){qT+=dt;if(qT>2.5){qT=0;if(ft>(low?44:30)&&pr>(low?.55:.7)){pr=Math.max(low?.55:.7,pr*.82);size()}}}
Mine.ui({alive:()=>state=='mine',bests:()=>bests(),save:b=>{try{localStorage.setItem('loco-best',JSON.stringify(b))}catch(e){}},menu:()=>toMenu()});
for(const[n,d]of[['keydown',1],['keyup',0]])addEventListener(n,e=>{if(state=='mine')Mine.onKey(e,d)});addEventListener('blur',()=>{if(state=='mine')Mine.pause(true)});
function frameFn(now){requestAnimationFrame(frameFn);if(low&&now-last<30)return;const dt=Math.min(.05,(now-last)/1000||.016);ft=lerp(ft,now-last,.04);last=now;if(!ready||GAME.hold)return;if(state=='gallery'){Gallery.frame(dt);return}if(state=='mine'||state=='menu'&&isMine()){Mine.frame(dt,state=='menu');fpsTune(dt);return}if(!S)return;
  if(state=='run'){tickSim(dt);if(cw&&S.done){newGame();S.auto=true;toTown()}else if(watch&&S.done){if((endT+=dt)>10)startFly()}else if(S.done)setTimeout(()=>state=='run'&&finish(),S.done=='ok'?1800:300)}
  if(state=='menu')yaw+=dt*.05;
  sync(state=='pause'?0:dt*(state=='run'?speed:1));if(state=='run'||state=='pause')hud();SND.update(cw?QUIET:S,dt,!watch&&(camMode==0||camMode==4),inTunnel(S.s-4)||inTemple(S.s-4),state=='run');qT+=dt;if(qT>2.5&&document.visibilityState=='visible'){qT=0;if(ft>(low?44:30)&&pr>(low?.55:.7)){pr=Math.max(low?.55:.7,pr*.82);size()}else if(ft>38&&R.shadowMap.enabled&&sun.shadow.mapSize.x>1024){sun.shadow.mapSize.set(1024,1024);sun.shadow.map?.dispose();sun.shadow.map=null}else if(ft>(low?44:38)&&dist>(low?.42:.6))dist-=low?.1:.15;else if(!low&&ft>42&&!hint&&state=='run'&&!watch){hint=1;showMsg('動きが重いようです。「一時停止」の画面で軽負荷にできます','info')}}
  R.render(scene,cam)}
async function boot(d){try{if(localStorage.getItem('loco-gfx')=='low')setGfx(true)}catch(e){}if(d&&d.opt&&LOCOS[d.opt.loco]){$('loco').value=d.opt.loco;showLoco()}if(d&&d.opt&&d.opt.route)$({ruins:'r1',gorge:'r2',yama:'r3',city:'r4',west:'r5'}[d.opt.route]||'r0').checked=true;readOpt();await world();
  emu=[...Array(7)].map((_,i)=>{const L=new Geo(),e=new THREE.Group(),m=new THREE.Mesh(emuGeo(i==0||i==6,L),W.mats.prop);m.castShadow=true;e.add(m,new THREE.Mesh(L.build(),W.mats.lit));const g=new THREE.Group();e.rotation.y=i==6?0:Math.PI;g.add(e);g.visible=false;scene.add(g);if(i==0)for(const x of[1,-1])g.add(sprite(W.glow,0xfff0c8,2.4,x,1.7,-10,.9));return g});
  try{await Promise.race([document.fonts.load('700 40px "Barlow Condensed"'),new Promise(r=>setTimeout(r,1500))]);await document.fonts.load('900 40px "Zen Kaku Gothic New"')}catch(e){}
  ready=true;toMenu();if(location.hash=='#gallery')openGallery();
  if(d&&d.opt){opt=d.opt;setTod(d.tod);buildTrain();start();Object.assign(S,{s:d.s,v:d.v,t:d.t,ded:d.ded,stopI:d.stopI,go:d.go,mode:d.mode},d.sc||{});if(d.watch){setWatch(true);S.auto=true}act.pause()}}
requestAnimationFrame(frameFn);
const G={startMine,hold:false,boot,todNext,get S(){return S},set(o){if(o.air!=null){airEl=o.air;airY=null}if(o.vv!=null)vanGo(o.vv,1);if(o.tod){setTod(o.tod)}if(o.sv!=null){shipGo(o.sv,1);ship.ok=false}if(o.s!=null)S.s=o.s;if(o.v!=null)S.v=o.v;if(o.cam!=null)camMode=o.cam;if(o.yaw!=null)yaw=o.yaw;if(o.pit!=null)pit=o.pit;if(o.zoom!=null)zoom=o.zoom;way=null},step(dt){camera(dt)},draw(dt=.016){sync(dt);if(state!='menu')hud();R.render(scene,cam);return R.info.render},setGfx,shipGo,shipDrag,tickSim,start,startFly,ship,finish,scene,cam,R};return G})();
const hot=window.claude?.hot;hot?.ready?hot.ready(d=>GAME.boot(d)):GAME.boot(hot?.data);
