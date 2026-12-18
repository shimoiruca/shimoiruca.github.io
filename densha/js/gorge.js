'use strict';
/* ───────── 渓谷ルート ───────── れんがの坑門・アーチ橋・変電所、渓流、紅葉沢、雲見高原 */
function brickMat(M){if(isY())return M.ashlar||(M.ashlar=new THREE.MeshLambertMaterial({map:canvasTex(256,256,(g,w)=>{g.fillStyle='#6f6b62';g.fillRect(0,0,w,w);const r=rng(9);for(let j=0;j<8;j++)for(let i=-1;i<5;i++){const k=150+r()*46|0;g.fillStyle=`rgb(${k},${k-5},${k-18})`;g.fillRect(i*64+(j%2)*32+2,j*32+2,60,28)}},1)}),M.ashlar.map.repeat.set(.3,.3),M.ashlar);if(M.brick)return M.brick;const t=canvasTex(256,256,(g,w)=>{g.fillStyle='#b9a894';g.fillRect(0,0,w,w);const r=rng(7),h=16;for(let j=0;j<16;j++)for(let i=-1;i<9;i++){const L=j%2?32:16,x=i*32+(j%4>1?8:0),k=r();for(let q=0;q<32;q+=L){g.fillStyle=`rgb(${148+k*46+r()*18|0},${72+k*26+r()*10|0},${52+k*18|0})`;g.fillRect(x+q+1,j*h+1,L-2,h-2)}}g.fillStyle='rgba(40,40,20,.10)';for(let i=0;i<14;i++)g.fillRect(r()*w,r()*w,20+r()*60,10+r()*50)},1);t.repeat.set(.42,.42);return M.brick=new THREE.MeshLambertMaterial({map:t})}
const TRIM='#cfc3a8',TRIM2='#b8ab90';
function brickMesh(c,M,g,m){const o=new THREE.Mesh(g,brickMat(M));o.applyMatrix4(m);o.castShadow=o.receiveShadow=true;c.g.add(o)}
function brickPortal(c,M,e,dir,arch){
  const sh=new THREE.Shape();sh.moveTo(-10.5,-3);sh.lineTo(10.5,-3);sh.lineTo(10.5,10.6);sh.lineTo(4.4,12.2);sh.lineTo(-4.4,12.2);sh.lineTo(-10.5,10.6);const ho=new THREE.Path();arch.forEach((p,i)=>i?ho.lineTo(p[0],p[1]):ho.moveTo(p[0],p[1]));sh.holes.push(ho);
  const F=frame(e,0,railY(e));brickMesh(c,M,new THREE.ExtrudeGeometry(sh,{depth:6,bevelEnabled:false}),F.clone().multiply(new M4().makeTranslation(0,0,dir<0?-.6:-5.4)));
  const z=dir<0?-.75:.75,G=c.B.at(F);for(let k=0;k<=14;k++){const t=Math.PI*k/14;G.box(k==7?.9:.62,k==7?1.15:.8,.45,Math.cos(t)*3.5,3.3+Math.sin(t)*3.5,z,k%2?TRIM:TRIM2,0,0,t)}
  for(const x of[5.6,-5.6]){G.box(1.5,14,.9,x,4.4,z,isY()?'#9c9788':'#8d4634').box(1.9,.6,1.2,x,11.4,z,TRIM).box(1.9,.8,1.2,x,-.4,z,TRIM2)}G.box(21.4,.5,1,0,9.4,z*.9,TRIM).box(9.4,.6,1.3,0,12.4,z*.7,TRIM).box(6.4,.5,1.3,7.6,11.7,z*.7,TRIM,0,0,-.26).box(6.4,.5,1.3,-7.6,11.7,z*.7,TRIM,0,0,.26)}
/* れんがアーチ橋: 側面形を押し出す。勾配に合わせて上端を傾ける */
function brickBridge(C,M,b){
  const L=b.b-b.a,mid=(b.a+b.b)/2,y0=railY(b.a),Y=z=>railY(b.a+z)-y0,gy=z=>gridY(b.a+z,0)-y0-4,n=b.n,W=3.7,pier=b.depth>35?6.4:4.2,span=(L-10)/n,R=(span-pier)/2;
  const sh=new THREE.Shape();sh.moveTo(-6,Y(0)-7);sh.lineTo(-6,Y(0)-.7);for(let z=0;z<=L;z+=10)sh.lineTo(z,Y(z)-.75);sh.lineTo(L+6,Y(L)-.7);sh.lineTo(L+6,Y(L)-7);for(let z=L;z>=0;z-=6)sh.lineTo(z,gy(z)-2);
  const g0=C(mid),F=frame(b.a,0,y0);const p0=wp(b.a,0,0),p1=wp(b.b,0,0),h=Math.atan2(p1.x-p0.x,p1.z-p0.z);F.makeBasis(new V3(Math.cos(h),0,-Math.sin(h)),new V3(0,1,0),new V3(Math.sin(h),0,Math.cos(h))).setPosition(p0.x,y0,p0.z);
  const B=g0.B.at(F);
  for(let i=0;i<n;i++){const c=5+span*(i+.5),sp=Y(c)-2.6-R,bt=Math.min(gy(c-R),gy(c),gy(c+R))-1;if(bt>sp-1)continue;const ho=new THREE.Path();
    /* 橋脚は下ほど太い */const tp=Math.min(1.4,(sp-bt)*.035);ho.moveTo(c-R+tp,bt);ho.lineTo(c-R,sp);for(let k=1;k<16;k++){const a=Math.PI*(1-k/16);ho.lineTo(c+Math.cos(a)*R,sp+Math.sin(a)*R)}ho.lineTo(c+R,sp);ho.lineTo(c+R-tp,bt);ho.closePath();sh.holes.push(ho);
    for(const x of[W+.08,-W-.08]){for(let k=0;k<=18;k++){const a=Math.PI*k/18;B.box(.3,.95,R*.17,x,sp+Math.sin(a)*(R+.42),c+Math.cos(a)*(R+.42),k%2?TRIM:'#a65642',Math.PI/2-a)}B.box(.5,.5,pier+.8,x,sp-.2,c+R+pier/2,TRIM).box(.5,.5,pier+.8,x,sp-.2,c-R-pier/2,TRIM)}}
  const m=F.clone().multiply(new M4().makeBasis(new V3(0,0,1),new V3(0,1,0),new V3(-1,0,0)).setPosition(W,0,0));brickMesh(g0,M,new THREE.ExtrudeGeometry(sh,{depth:W*2,bevelEnabled:false}),m);
  for(let s=b.a-4;s<b.b+4;s+=6){const q=C(s).B.at(frame(s+3,0,railY(s+3)).multiply(new M4().makeRotationX(-Math.atan(at(TR.g,s+3)))));for(const x of[W,-W]){q.box(.55,1.2,6.05,x,-.2,0,'#97503c').box(.85,.28,6.05,x,.5,0,TRIM).box(.7,.4,6.05,x*1.02,-.95,0,TRIM2)}}}
function buildRiver(C,M){
  M.stream=M.stream||mkWater({deep:'#1d5650',shallow:'#7d9a78',bank:'#6d5230',str:.6,flow:.2,rapid:.72,clear:.74});
  const D=s=>{const m=-74-Math.sin(s/90)*6,o=[-104,-98,-92,-86,-80,-74,-68,-62,-57,-52,-48,-44,-40];o.mid=m;return o};waterStrip(6100,9760,6,D,s=>railY(s)-46.4,M.stream,8);
  /* 早瀬の岩と泡 */
  const r=rng(61);for(let s=6420;s<9480;s+=3.4){const d=-55-r()*34,y=railY(s)-46.4;if(y-gridY(s,d)<.3)continue;const g=C(s).B.at(frame(s,d,y)),k=.4+r()*r()*2;g.add(BASE.ico,0,-.12*k,0,k*1.25,k*.75,k,pick3(r,['#857d72','#766f66','#948b7e']),0,r()*6);foamMark(s-k*1.5,d,y+.05,k*3.6,k*7,Math.PI+(r()-.5)*.3)}}
function kitOf(C,seed,col='#a3391f'){
  const r=rng(seed),pick=a=>a[r()*a.length|0],glow=W.glow;
  const F=(s,d)=>frame(s,d,railY(s)-.7);
  const lamp=(s,d,h=6)=>{const g=C(s).B.at(F(s,d));g.cyl(.08,h,0,h/2,0,'#3e4340').box(.5,.6,.5,0,h,0,'#2c2f2d');C(s).L.at(F(s,d)).box(.34,.4,.34,0,h,0,'#ffe2a6');const p=wp(s,d,h-.7),sp=sprite(glow,0xffd48a,6,p.x,p.y,p.z,0);sp.userData.lamp=1;C(s).g.add(sp)};
  const name=(s,d,t)=>{C(s).B.at(F(s,d)).box(.12,3,.12,1.5,1.5,0,'#6b5640').box(.12,3,.12,-1.5,1.5,0,'#6b5640');board(s,d,2.1,3.4,1.15,(g,w,h)=>{g.fillStyle='#fbf8ee';g.fillRect(0,0,w,h);g.fillStyle=col;g.fillRect(0,h*.76,w,h*.1);g.fillStyle='#111';g.textAlign='center';g.textBaseline='middle';g.font=`700 ${h*.42}px ${JF}`;g.fillText(t,w/2,h*.42,w*.92)})};
  const gable=(s,d,w,h,l,wall,roof,win='#ffe2a0')=>{const g=C(s).B.at(F(s,d)),L=C(s).L;g.box(w+.6,1.6,l+.6,0,-.1,0,'#8d877b').box(w,h,l,0,h/2+.6,0,wall);const a=.62,sl=(w/2+.9)/Math.cos(a);for(const q of[1,-1])g.box(sl,.28,l+1.8,q*(w/4+.2),h+.6+Math.tan(a)*(w/4),0,roof,0,0,-q*a);for(const z of[l/2,-l/2])for(let k=0;k<4;k++){const ww=w*(1-k/4);g.box(ww,Math.tan(a)*w/8+.05,.3,0,h+.6+Math.tan(a)*w/8*(k+.5),z*.985,wall)}
    L.at(F(s,d));for(let z=-l/2+1.4;z<l/2-.8;z+=2.2)for(const x of[1,-1])L.box(.08,1.3,1.1,x*(w/2+.02),h*.55+.6,z,r()<.75?win:'#4d565c')};
  return{r,pick,F,lamp,name,gable}}
function buildGorge(C,M){
  const{r,pick,F,lamp,name,gable}=kitOf(C,667);
  /* ふもとのれんが変電所 */
  for(const s of[6190,6222]){const l=24,w=11,h=8.4,f=F(s,20);const sh=new THREE.Shape();sh.moveTo(-l/2,0);sh.lineTo(l/2,0);sh.lineTo(l/2,h);sh.lineTo(-l/2,h);for(let i=0;i<5;i++){const c=-l/2+2.6+i*4.7,p=new THREE.Path();p.moveTo(c-1.1,1.4);p.lineTo(c-1.1,5);for(let k=1;k<9;k++){const a=Math.PI*(1-k/9);p.lineTo(c+Math.cos(a)*1.1,5+Math.sin(a)*1.1)}p.lineTo(c+1.1,5);p.lineTo(c+1.1,1.4);p.closePath();sh.holes.push(p)}
    for(const q of[1,-1])brickMesh(C(s),M,new THREE.ExtrudeGeometry(sh,{depth:.7,bevelEnabled:false}),f.clone().multiply(new M4().makeBasis(new V3(0,0,1),new V3(0,1,0),new V3(-1,0,0)).setPosition(q*w/2+(q>0?0:.7),0,0)));
    const es=new THREE.Shape();es.moveTo(-w/2,0);es.lineTo(w/2,0);es.lineTo(w/2,h);es.lineTo(0,h+3.6);es.lineTo(-w/2,h);for(const q of[1,-1])brickMesh(C(s),M,new THREE.ExtrudeGeometry(es,{depth:.7,bevelEnabled:false}),f.clone().multiply(new M4().makeTranslation(0,0,q*l/2-(q>0?.7:0))));
    const g=C(s).B.at(f);for(const q of[1,-1])g.box(7.4,.3,l+1.4,q*3.1,h+1.75,0,'#4b4f52',0,0,-q*.58);g.box(1.6,1,l*.7,0,h+4,0,'#5a5f62').box(w+.6,.5,l+.6,0,h-.1,0,TRIM);C(s).L.at(f).box(w-2,5.2,l-2,0,3.8,0,'#f2c676')}
  for(const s of[6252,6264,6276]){const g=C(s).B.at(F(s,19));g.box(3.4,3.2,4.4,0,1.9,0,'#7c8a86').box(4.4,.4,5.4,0,.2,0,'#9a958a');for(let k=-3;k<=3;k++)g.box(.7,2.6,.12,2,1.9,k*.6,'#68756f').box(.7,2.6,.12,-2,1.9,k*.6,'#68756f');for(const z of[-1.2,0,1.2]){g.cyl(.16,1.3,.6,4.1,z,'#7b3f22').cyl(.26,.1,.6,4.1,z,'#8e4b2b').cyl(.26,.1,.6,4.5,z,'#8e4b2b');g.cyl(.6,.1,-.8,4,z,'#68756f')}g.cyl(.45,2.4,-.9,4.3,0,'#8d9a96',Math.PI/2)}
  for(const s of[6244,6284]){const g=C(s).B.at(F(s,19));for(const x of[6,-6])g.box(.35,9,.35,x,4.5,0,'#8f979a');g.box(13,.4,.4,0,9,0,'#8f979a');for(const x of[-3,0,3])g.cyl(.12,1.1,x,8.3,0,'#7b3f22')}
  /* アプト式のラックレール跡 */
  for(let s=6400;s<9700;s+=1.3){if(inBridge(s)&&0)continue;const k=inTunnel(s)?.25:1;const g=C(s).B.at(frame(s,0,railY(s)));g.box(.05,.07,1.25,.06,-.12,0,k<1?'#26221f':'#6f655c').box(.05,.07,1.25,-.06,-.12,0,k<1?'#26221f':'#6f655c')}
  /* 紅葉沢 */
  for(let s=7790;s<7945;s+=5)C(s).B.at(frame(s+2.5,3.5,railY(s+2.5))).box(3.4,1.5,5.05,0,.2,0,'#9c9484').box(.4,.06,5.05,-1.4,.98,0,'#e6dfcb');
  gable(7850,10.5,6.4,3.6,15,'#8a6748','#5a3327');gable(7760,11,5,3,8,'#a58a63','#45504f');name(7880,4.7,'紅葉沢');name(7925,4.7,'紅葉沢');for(let s=7800;s<7950;s+=35)lamp(s,5,5.2);
  for(const s of[7700,7716,7990])C(s).B.at(F(s,-12)).box(1.4,2.2,1.4,0,1.1,0,'#8d4634').box(1.8,.3,1.8,0,2.3,0,TRIM);
  for(let i=0;i<26;i++){const s=7650+r()*330,q=F(s,8+r()*7);C(s).B.at(q).box(.5+r()*.8,.06,.4+r()*.6,0,.05,0,pick(['#c0492a','#d8892f','#d9b23a']),0,r()*3)}
  /* 沢に落ちる滝 */
  for(const b of ROUTE.bridges)if(b.kind=='brick'&&b.depth>25){const s=(b.a+b.b)/2,P=[];for(let d=96;d>12;d-=3){const w=1.3+(96-d)*.018,y=gridY(s,d)-railY(s)+.45;P.push([wp(s-w,d,y),wp(s+w,d,y)])}waterfall(C(s),M,P)}
  terminal(C,kitOf(C,667),'雲見高原',['#e6dcc4','#7d3a2a']);
}
function terminal(C,{r,pick,F,lamp,name,gable},nm,[W0,R0],lake){
  /* 終着駅: ホーム、時計塔のある駅舎、町並み、留置線 */
  for(let s=11020;s<11290;s+=5)C(s).B.at(frame(s+2.5,-9.4,railY(s+2.5))).box(4.6,1.5,5.05,0,.2,0,'#a39b8b').box(.4,.06,5.05,2,.98,0,'#e6dfcb');
  for(let s=11090;s<11230;s+=10){const g=C(s).B.at(frame(s+5,-10,railY(s+5)));g.box(5.4,.2,10.1,0,4.4,0,R0).box(.22,3.6,.22,-1.4,2.6,0,'#6b5640')}
  gable(11150,-19,11,5.4,30,W0,R0);gable(11150,-19.5,14,7.2,10,W0,R0);gable(11210,-21,7,4,12,'#b98f62','#4c3a30');gable(11080,-22,7,4,11,'#8fa39a','#5a3327');if(!lake){gable(11040,23,7,4,12,'#c9a36a','#5a3327');gable(11120,25,8,4.4,13,'#d8cfb6','#48555a');gable(11200,23,7,4,10,'#a9664a','#4c3a30')}
  {const g=C(11150).B.at(F(11150,-19.5));g.box(3.2,6,3.2,0,12.5,0,W0).add(BASE.cone,0,17.5,0,2.9,4.4,2.9,R0);C(11150).L.at(g.m).cyl(.95,.1,0,13.6,-1.65,'#fff3cf',Math.PI/2).cyl(.95,.1,0,13.6,1.65,'#fff3cf',Math.PI/2)}
  name(11120,-8.6,nm);name(11235,-8.6,nm);for(let s=11030;s<11300;s+=45)lamp(s,-10.6,5.6);
  for(let i=0;i<2;i++){const t=TRACKS.filter(t=>t.a>10700)[i];for(let s=i?10960:11290;s<(i?11160:11350);s+=19.6)wagonGeo(i?'container':'ore',C(s).B.at(frame(s,t.off(s),railY(s))),r)}
  {const g=C(11392).B;for(const t of TRACKS)if(t.b==11400){g.at(frame(11396,t.off(11396),railY(11396)));g.box(2.6,.5,.5,0,1,0,'#c8201a');for(const x of[.8,-.8])g.box(.25,1.6,.3,x,.2,0,'#8a8a85')}}
}
