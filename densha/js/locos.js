'use strict';
/* ───────── 機関車5形式の外観 ───────── z=前方, x=左, 原点=レール面中央 */
const box6=[[1.45,1.15],[1.45,3.3],[1.4,3.52],[1.22,3.72],[.8,3.86],[0,3.9]],flat6=[[1.42,1.15],[1.42,3.42],[1.36,3.6],[1.1,3.74],[.6,3.83],[0,3.86]],old6=[[1.4,1.2],[1.4,3.3],[1.36,3.42],[1.0,3.62],[.5,3.74],[0,3.78]],slk6=[[1.42,1.0],[1.48,2.1],[1.4,3.1],[1.18,3.52],[.7,3.76],[0,3.84]];
const DESIGN={
  em:{hl:9.8,prof:box6,front:(x,y)=>9.8-Math.max(0,y-2.3)*.42-.16*(x/1.45)**2-Math.max(0,1.5-y)*.25,
    body:'#9c2430',roof:'#54585a',skirt:'#3a3c3e',bands:[[1.98,.26,'#f0e6cf']],grille:['#5e151d','#b4404a','#2a0c10'],gz:[-5.8,6,1.95],gy:[3.45,.82],ports:[-4,-.1,3.8],cabz:8.75,door:7.6,num:'#f4ecd8',
    win:[[-1.26,-.07,2.46,3.4],[.07,1.26,2.46,3.4]],mask:[-1.36,1.36,2.32,3.5],v:['#f0e6cf','#7c1a24'],lamp:[1.0,2.1],bog:[6.7,0,-6.7],pans:[5.7,-5.7]},
  eh:{hl:6.15,twin:6.75,prof:box6,front:(x,y)=>6.15-Math.max(0,y-2.1)*.6-.22*(x/1.45)**2-Math.max(0,1.5-y)*.3,
    body:'#1f3f7d',roof:'#4c5560',skirt:'#2b2f35',bands:[[3.62,.3,'#e9ecef'],[1.62,.47,'#e9ecef'],[1.7,.09,'#e07b1f']],grille:['#122750','#3f64a8','#0a1733'],gz:[-5.3,3.4,1.75],gy:[3.2,1.0],ports:[-2.6],cabz:5.05,door:3.95,one:1,num:'#ffffff',
    win:[[-1.28,1.28,2.5,3.42]],mask:[-1.38,1.38,2.36,3.52],v:null,lamp:[.98,2.02],bog:[10.1,3.5,-3.5,-10.1],pans:[4.1,-4.1]},
  mt:{hl:9,prof:flat6,front:(x,y)=>9-Math.max(0,y-2.2)*.1-.05*(x/1.42)**2,
    body:'#24476b',roof:'#5b5f61',skirt:'#33373a',bands:[[2.02,.87,'#efe4c4']],lower:1,grille:['#173149','#4a6d92','#0d1d2d'],gz:[-6.2,6.3,1.55],gy:[3.35,1.15],ports:[-4.7,-1.55,1.55,4.7],cabz:8.0,door:7.0,num:'#24476b',numY:1.5,
    win:[[-1.26,-.5,2.46,3.28],[.5,1.26,2.46,3.28]],gang:1,v:null,lamp:[.95,2.02],bog:[6,0,-6],pans:[4.9,-4.9],chev:1},
  ep:{hl:10.3,prof:slk6,front:(x,y)=>{const u=Math.max(0,y-1.5);return 10.3-u*.28-u*u*.36-.5*(x/1.48)**2-Math.max(0,1.5-y)*.35},
    body:'#e4e8ea',roof:'#8c959b',skirt:'#39434c',bands:[[2.28,.16,'#e4572e'],[2.06,.9,'#14304f']],grille:['#b3bbc0','#f4f6f7','#8b949a'],gz:[-5.6,5.8,2.2],gy:[3.1,.5],ports:[],cabz:8.15,door:6.9,num:'#ffffff',numY:1.5,
    win:[[-1.2,1.2,2.52,3.4]],mask:[-1.36,1.36,2.4,3.6],v:null,lamp:[1.0,1.9],bog:[7.2,-7.2],big:1,pans:[5.2,-5.2],nose:1},
  ed:{hl:6.25,deck:1.35,prof:old6,front:(x,y)=>6.25-.03*(x/1.4)**2,
    body:'#5a3524',roof:'#3d3a38',skirt:'#26231f',bands:[],rivet:1,grille:['#3c2317','#7a4b34','#21120b'],gz:[-2.7,2.8,1.8],gy:[2.1,.7],ports:[],wins:[-2.2,-.7,.8,2.3],cabz:5.35,door:4.45,num:'#e9d9a8',numY:1.75,
    win:[[-1.2,-.5,2.5,3.15],[-.3,.3,2.5,3.15],[.5,1.2,2.5,3.15]],gang:1,v:null,lamp:[1.0,1.75],small:1,bog:[3.9,-3.9],pans:[2.9,-2.9],dia:1}
};
function locoTex(T){const D=DESIGN[T],nm=LOCOS[T].name;return canvasTex(2048,1024,(g,w,h)=>{
  const sx=2048/(2*D.hl),sy=480/2.75,X=z=>(z+D.hl)*sx,Y=y=>(3.9-y)*sy,fx=x=>360+x*240,fy=y=>500+(3.95-y)*182;
  const glass=(x,y,a,b)=>{const k=g.createLinearGradient(x,y,x+a*.6,y+b);k.addColorStop(0,'#6d8fa0');k.addColorStop(.35,'#2c424f');k.addColorStop(1,'#131c22');g.fillStyle=k;g.beginPath();g.roundRect(x,y,a,b,Math.min(14,b/5));g.fill()};
  /* 側面 */
  g.fillStyle=D.body;g.fillRect(0,0,w,h);for(const[y,t,c]of D.bands){g.fillStyle=c;g.fillRect(0,Y(y),w,t*sy)}
  g.fillStyle=D.roof;g.fillRect(0,0,w,Y(3.62));g.fillStyle=D.skirt;g.fillRect(0,Y(D.nose?1.16:1.27),w,70);
  const gr=g.createLinearGradient(0,0,0,480);gr.addColorStop(0,'rgba(255,255,255,.10)');gr.addColorStop(.5,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(20,10,0,.34)');g.fillStyle=gr;g.fillRect(0,0,w,480);
  g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=2;for(let z=-D.hl+2.6;z<D.hl-2.6;z+=2)g.strokeRect(X(z),Y(3.6),2*sx,2.3*sy);
  if(D.rivet){g.fillStyle='rgba(0,0,0,.4)';for(let z=-6.1;z<6.2;z+=.17)for(const y of[3.28,2.28,1.36])g.fillRect(X(z),Y(y),5,5);for(let z=-6;z<6.1;z+=1.5)for(let y=1.4;y<3.3;y+=.12)g.fillRect(X(z),Y(y),5,5)}
  for(let z=D.gz[0];z<D.gz[1]-.3;z+=D.gz[2]){const x=X(z),a=D.gz[2]*.82*sx,y=Y(D.gy[0]),b=D.gy[1]*sy;g.fillStyle=D.grille[0];g.fillRect(x-4,y-4,a+8,b+8);for(let k=0;k<b-5;k+=9){g.fillStyle=D.grille[1];g.fillRect(x,y+k,a,3);g.fillStyle=D.grille[2];g.fillRect(x,y+k+4,a,4)}}
  for(const z of D.ports){g.fillStyle='#ddd';g.beginPath();g.arc(X(z),Y(T=='mt'?1.75:2.35),21,0,7);g.fill();g.fillStyle='#1b262c';g.beginPath();g.arc(X(z),Y(T=='mt'?1.75:2.35),16,0,7);g.fill()}
  for(const z of D.wins||[])glass(X(z)-.42*sx,Y(3.12),.84*sx,.62*sy);
  for(const q of D.one?[1]:[1,-1]){const z=q*D.cabz,y=Y(D.small?3.15:3.35),ch=(D.small?.68:.84)*sy;g.fillStyle=D.nose?'#14304f':'#c9c9c2';g.fillRect(X(z)-.48*sx,y-5,.96*sx,ch+10);glass(X(z)-.44*sx,y,.88*sx,ch);
    const d=X(q*D.door);g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=4;g.strokeRect(d-.36*sx,Y(3.45),.72*sx,2.15*sy);glass(d-.2*sx,Y(3.28),.4*sx,.6*sy);g.fillStyle='#e8e2d0';g.fillRect(d-.48*sx,Y(2.9),5,1.4*sy);g.fillRect(d+.45*sx,Y(2.9),5,1.4*sy)}
  g.fillStyle=D.num;g.font='700 46px "Barlow Condensed",Arial,sans-serif';g.textAlign='center';if(!D.one)g.fillText(nm+'-7',X(0),Y(D.numY||1.42)+6);
  /* 前面 */
  g.fillStyle=D.body;g.fillRect(0,488,720,536);for(const[y,t,c]of D.bands){g.fillStyle=c;g.fillRect(0,fy(y),720,t*182)}g.fillStyle=D.roof;g.fillRect(0,488,720,fy(3.66)-488);
  if(D.lower){g.fillStyle='#24476b';g.beginPath();g.moveTo(0,fy(1.5));g.lineTo(360,fy(1.15));g.lineTo(720,fy(1.5));g.lineTo(720,1024);g.lineTo(0,1024);g.fill()}
  if(D.nose){g.fillStyle='#e4572e';g.beginPath();g.moveTo(0,fy(2.28));g.quadraticCurveTo(360,fy(1.6),720,fy(2.28));g.lineTo(720,fy(2.1));g.quadraticCurveTo(360,fy(1.4),0,fy(2.1));g.fill()}
  if(D.mask){const[a,b,c,d]=D.mask;g.fillStyle='#15191c';g.beginPath();g.roundRect(fx(a),fy(d),(b-a)*240,(d-c)*182,26);g.fill()}
  if(D.gang){g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=6;g.strokeRect(fx(-.4),fy(3.45),192,2.2*182);if(!D.rivet)glass(fx(-.27),fy(3.28),130,.8*182)}
  for(const[a,b,c,d]of D.win){const x=fx(a),W=(b-a)*240;if(!D.mask){g.fillStyle='#c9c4b4';g.fillRect(x-6,fy(d)-6,W+12,(d-c)*182+12)}glass(x,fy(d),W,(d-c)*182);g.strokeStyle='#0a0c0d';g.lineWidth=5;g.beginPath();g.moveTo(x+W*.55,fy(c));g.lineTo(x+W*.35,fy(lerp(c,d,.7)));g.stroke()}
  if(D.v){g.fillStyle=D.v[0];g.beginPath();g.moveTo(fx(-.62),fy(2.2));g.lineTo(fx(.62),fy(2.2));g.lineTo(fx(.4),fy(1.5));g.lineTo(fx(-.4),fy(1.5));g.fill();g.fillStyle=D.v[1];g.font='700 50px "Barlow Condensed",Arial,sans-serif';g.fillText(nm,fx(0),fy(1.86)+8);g.font='700 44px "Barlow Condensed",Arial,sans-serif';g.fillText('7',fx(0),fy(1.6)+4)}
  else{g.fillStyle=T=='eh'?'#1f3f7d':T=='ep'?'#fff':D.num;if(T=='ed'){g.fillStyle='#1c1512';g.fillRect(fx(-.42),fy(2.0),202,52);g.fillStyle=D.num}g.font='700 46px "Barlow Condensed",Arial,sans-serif';g.fillText(nm+(T=='ed'?'':'-7'),fx(0),fy(T=='ed'?1.8:T=='ep'?1.32:T=='mt'?1.72:1.42)+8)}
  if(!D.small)for(const q of[-1,1]){g.fillStyle='#c9c9c2';g.beginPath();g.roundRect(fx(q*D.lamp[0])-66,fy(D.lamp[1]),132,62,16);g.fill();g.fillStyle='#101314';g.beginPath();g.roundRect(fx(q*D.lamp[0])-60,fy(D.lamp[1])+6,120,50,12);g.fill()}
})}
/* 断面を前後に伸ばした車体。twin では後端が平らな連結面 */
function bodyGeo(D){
  const prof=D.prof,F=D.front,Rz=D.twin?()=>D.hl-.15:F,p=[],n=[],u=[];
  const tri=(a,b,c,ua,ub,uc)=>{const N=new V3().crossVectors(new V3().subVectors(b,a),new V3().subVectors(c,a)).normalize();for(const[q,t]of[[a,ua],[b,ub],[c,uc]]){p.push(q.x,q.y,q.z);n.push(N.x,N.y,N.z);u.push(t[0],t[1])}};
  const quad=(a,b,c,d,U)=>{tri(a,b,c,U[0],U[1],U[2]);tri(a,c,d,U[0],U[2],U[3])};
  const su=(z,y)=>[clamp((z+D.hl)/(2*D.hl),.001,.999),1-clamp((3.9-y)*480/2.75,2,478)/1024],fu=(x,y)=>[(360+x*240)/2048,1-(500+(3.95-y)*182)/1024];
  const full=[...prof,...prof.slice(0,-1).reverse().map(([x,y])=>[-x,y])],hf=prof.length-1;
  for(let i=0;i<full.length-1;i++){const[a,b]=full[i],[c,d]=full[i+1],za=F(a,b),zc=F(c,d),ya=-Rz(a,b),yc=-Rz(c,d),Q=(i>=hf?-1:1),s=D.one?(z,y)=>su(z,y):(z,y)=>su(-z*Q,y);
    quad(new V3(a,b,za),new V3(a,b,ya),new V3(c,d,yc),new V3(c,d,zc),[s(za,b),s(ya,b),s(yc,d),s(zc,d)])}
  const ys=[...new Set([prof[0][1],1.5,1.9,2.3,2.6,2.9,3.2,3.4,...prof.slice(1).map(q=>q[1])])].filter(y=>y>=prof[0][1]).sort((a,b)=>a-b),hw=y=>{for(let i=0;i<prof.length-1;i++)if(y<=prof[i+1][1]+1e-6)return lerp(prof[i][0],prof[i+1][0],clamp((y-prof[i][1])/(prof[i+1][1]-prof[i][1]),0,1));return 0},nx=14;
  for(const q of[1,-1])for(let j=0;j<ys.length-1;j++)for(let i=0;i<nx;i++){const E=q>0?F:Rz,P=(i,y)=>{const x=lerp(-1,1,i/nx)*hw(y);return new V3(x*q,y,E(x,y)*q)},dkU=[.9,.02],T=(i,y)=>q<0&&D.twin?dkU:fu(lerp(-1,1,i/nx)*hw(y),y);
    quad(P(i,ys[j]),P(i+1,ys[j]),P(i+1,ys[j+1]),P(i,ys[j+1]),[T(i,ys[j]),T(i+1,ys[j]),T(i+1,ys[j+1]),T(i,ys[j+1])])}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));return creaseNormals(g)}

const GEOC={};
function makeLoco(T,tex){
  const D=DESIGN[T],L=LOCOS[T].len/2,half=L-.6,G=new THREE.Group(),mats=[],std=o=>{const m=new THREE.MeshStandardMaterial(o);mats.push(m);return m};
  const bm=std({map:tex||locoTex(T),roughness:T=='ed'?.62:T=='ep'?.24:.36,metalness:T=='ep'?.3:.12}),bg0=bodyGeo(D),body=new THREE.Mesh(bg0,bm);G.add(body);body.receiveShadow=true;
  if(D.twin){body.position.z=D.twin;const b2=new THREE.Mesh(bg0,bm);b2.rotation.y=Math.PI;b2.position.z=-D.twin;b2.receiveShadow=true;G.add(b2);
    const nt=canvasTex(256,64,(g,w,h)=>{g.fillStyle='#1f3f7d';g.font='700 56px "Barlow Condensed",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(LOCOS[T].name+'-7',w/2,h/2+3)}),nm=std({map:nt,transparent:true,roughness:.4});for(const x of[1,-1])for(const c of[D.twin,-D.twin]){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.29),nm);m.position.set(x*1.456,1.4,c);m.rotation.y=x*Math.PI/2;G.add(m)}}
  const vm=std({vertexColors:true,roughness:.6,metalness:.25}),g=new Geo(),cz=(q,f)=>f(q),brass='#b08d3a',ins=T=='ed'?'#d8d2c4':'#7b3f22';
  /* 床下・連結器・スカート */
  for(const c of D.twin?[D.twin,-D.twin]:[0]){const h=D.hl;const fr=Math.max(1.5,(D.twin?1.6:Math.abs(D.bog[0]-(D.bog[1]||0))-4.5));g.box(2.5,.2,2*h-1,0,1.14,c,'#2f3234');const spots=D.twin?[c]:D.bog.length==3?[D.bog[0]/2,-D.bog[0]/2]:[0];for(const z of spots){const l=Math.min(fr,5.4);g.box(2.4,.62,l,0,.76,z,'#3f4447').box(2.46,.05,l+.04,0,1.04,z,'#555b5e');for(let k=-.5;k<.55;k+=1/Math.max(2,Math.round(l/.7)))for(const x of[1.22,-1.22])g.box(.03,.48,.04,x,.76,z+k*l,'#5c6265');g.box(1.6,.2,l*.7,0,.38,z,'#2b2e30')}}
  if(D.twin){g.box(2.2,2.2,1.3,0,2.4,0,'#1c1e20');for(let k=-4;k<=4;k++)g.box(2.3,2.3,.05,0,2.4,k*.13,'#33373a')}
  for(const q of[1,-1]){const z=q*(half+.15);
    g.box(2.7,D.nose?.7:.62,.12,0,.74,z-.05*q,D.deck?'#2b2420':'#3b3e40');if(!D.deck)g.box(2.2,.3,.5,0,.42,z+.02*q,D.nose?'#39434c':'#c9c3b0',q*.5);g.box(.34,.34,.7,0,.9,z+.32*q,'#55524c').box(.5,.42,.26,0,.9,z+.66*q,'#6a655c');
    for(const x of[.55,-.55])g.cyl(.04,.5,x,.62,z+.22*q,'#1c1c1c',.3*q);
    if(!D.deck&&!D.nose){const f=D.hl+(D.twin||0)+.1;for(const x of[1.28,-1.28])g.rod(new V3(x,1.2,q*f),new V3(x,2.0,q*f),.022,'#e8e2d0');const ry=T=='eh'?1.27:1.42;g.rod(new V3(-1.28,ry,q*(f+.04)),new V3(1.28,ry,q*(f+.04)),.02,'#e8e2d0')}
    const top=(D.twin||0)+D.front(0,3.6);if(!D.nose)g.box(2.5,.07,.24,0,3.62,q*(top+.06),D.roof);
    for(const x of[.5,.28])g.cyl(.08,.46,x,3.98,q*(top-.75),brass,Math.PI/2);
    if(D.deck){/* デッキと手すり */const d0=D.hl,d1=half+.1;g.box(2.7,.14,d1-d0+.1,0,1.2,q*(d0+d1)/2,'#3a2c24');for(const x of[1.28,.5,-.5,-1.28])g.rod(new V3(x,1.2,q*d1),new V3(x,2.15,q*d1),.025,'#cfc6b0');for(const y of[1.7,2.15])for(const s of[1,-1])g.rod(new V3(s*1.28,y,q*d1),new V3(s*.5,y,q*d1),.022,'#cfc6b0').rod(new V3(s*1.28,y,q*d1),new V3(s*1.28,y,q*(d0+.1)),.022,'#cfc6b0');for(const s of[1,-1])for(const y of[.45,.85])g.box(.5,.05,.4,s*1.1,y,q*(d1-.25),'#4a3a30');
      g.cyl(.24,.42,0,3.98,q*(d0+.05),'#2b2622',Math.PI/2).box(.12,.2,.2,0,3.78,q*d0,'#2b2622')}
    if(D.chev)for(let k=-5;k<=5;k++)g.box(.2,.5,.03,k*.25,.76,z+.03*q,k%2?'#e8c22a':'#1c1c1c',0,0,.5)}
  /* 屋上 */
  const roof=c=>{const s=D.hl/9.8;g.box(1.6,.34,4.6*s,0,4.0,c,'#6a6f71').box(1.2,.2,3.4*s,0,4.25,c,'#595e60');for(let z=-1.6*s;z<1.8*s;z+=.5)g.box(1.3,.05,.1,0,4.37,c+z,'#808688')};
  if(D.twin){for(const c of[D.twin+1.1,-D.twin-1.1]){g.box(1.5,.3,2.4,0,3.98,c+Math.sign(c)*.6,'#6a6f71');for(let k=-2;k<3;k++)g.box(1.3,.05,.1,0,4.15,c+Math.sign(c)*.6+k*.45,'#808688')}}else roof(0);
  for(const q of[1,-1]){const pz=Math.abs(D.pans[0]);for(const[x,z]of[[.55,pz-.7],[-.55,pz-.7],[.55,pz+.7],[-.55,pz+.7]])g.cyl(.08,.28,x,4.0,q*z,ins).cyl(.12,.04,x,4.04,q*z,ins);g.box(1.3,.07,1.7,0,4.15,q*pz,'#8f9497');g.rod(new V3(.25,4.35,q*(pz-1)),new V3(.25,4.48,q*.8),.03,'#b5773a');for(const z of[pz-1.2,(pz+.6)/2])g.cyl(.06,.28,.25,4.26,q*z,ins)}
  if(D.nose)for(const x of[.95,-.95])g.box(.12,.42,13,x,3.86,0,'#aeb7bc',0,0,x>0?-.35:.35);
  const misc=new THREE.Mesh(g.build(),vm);G.add(misc);
  /* 立体部品: 塗装、金属、ガラス。前面の分は運転台視点で隠す */
  const dt=locoDetail(T),pm2=std({vertexColors:true,roughness:T=='ed'?.6:.4,metalness:.12}),km=std({vertexColors:true,roughness:.34,metalness:.55}),sm=std({vertexColors:true,roughness:.06,metalness:.75}),ext=new THREE.Group();const fine=new THREE.Group();fine.add(new THREE.Mesh(dt.P,pm2),new THREE.Mesh(dt.K,km),new THREE.Mesh(dt.S,sm));G.add(fine);ext.add(new THREE.Mesh(dt.P2,pm2),new THREE.Mesh(dt.K2,km),new THREE.Mesh(dt.S2,sm));G.add(ext);
  const bg=GEOC.b||(GEOC.b=bogieGeo()),wg=GEOC.w||(GEOC.w=wheelGeo()),bogies=[],wheels=[];for(const z of D.bog){const b=new THREE.Group();b.position.z=z;b.add(new THREE.Mesh(bg,vm));for(const q of[1.25,-1.25]){const w=new THREE.Mesh(wg,vm);w.position.set(0,.56,q);b.add(w);wheels.push(w)}G.add(b);bogies.push(b)}
  /* パンタグラフ: シングルアーム or ひし形 */
  const pm=std({color:0x9aa0a3,roughness:.4,metalness:.5}),pans=[];for(const pz of D.pans){const q=Math.sign(pz),P=new THREE.Group();P.position.set(0,4.2,pz);const rod=r=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,6),pm);P.add(m);return m},A=D.dia?[...Array(10)].map((_,i)=>rod(i<8?.028:.024)):[rod(.05),rod(.04),rod(.04),rod(.025)],hd=new THREE.Group();
    const b1=new THREE.Mesh(new THREE.BoxGeometry(1.5,.05,.1),pm),b2=b1.clone();b1.position.z=.18;b2.position.z=-.18;hd.add(b1,b2);for(const x of[.82,-.82])for(const z of[.18,-.18]){const m=new THREE.Mesh(new THREE.BoxGeometry(.32,.04,.06),pm);m.position.set(x,-.07,z);m.rotation.z=-Math.sign(x)*.5;hd.add(m)}P.add(hd);G.add(P);pans.push({A,hd,q})}
  const link=(m,a,b)=>{m.position.addVectors(a,b).multiplyScalar(.5);const d=new V3().subVectors(b,a);m.scale.y=d.length();m.quaternion.setFromUnitVectors(new V3(0,1,0),d.normalize())};
  const setPan=H=>{for(const{A,hd,q}of pans){const h=q>0&&!D.dia?.16:H;
      if(D.dia){const k=Math.sqrt(Math.max(.05,1.02**2-(h/2)**2));let i=0;for(const s of[1,-1])for(const x of[.5,-.5]){link(A[i++],new V3(x,0,s*.12),new V3(x*1.1,h/2,s*k));link(A[i++],new V3(x*1.1,h/2,s*k),new V3(x*.55,h,s*.1))}for(const s of[1,-1])link(A[i++],new V3(-.55,h/2,s*k),new V3(.55,h/2,s*k));hd.position.set(0,h,0);continue}
      const l1=1.35,l2=1.45,z0=-.6*q,zt=.05*q,dz=zt-z0,E=Math.min(Math.hypot(dz,h),l1+l2-.01),a=Math.atan2(h,Math.abs(dz)),c=Math.acos((l1*l1+E*E-l2*l2)/(2*l1*E)),th=a+c>Math.PI?Math.PI-.02:a+c,k=new V3(0,l1*Math.sin(th),z0+q*l1*Math.cos(th));link(A[0],new V3(0,0,z0),k);link(A[1],k,new V3(.12,h,zt));link(A[2],k,new V3(-.12,h,zt));link(A[3],new V3(.15,0,z0+.25*q),new V3(.08,k.y*.93,k.z));hd.position.set(0,h,zt)}};setPan(.88);
  /* 灯火 */
  const lamps=[],head=[],tw=D.twin||0,ly=D.small?3.98:D.lamp[1]-.15,lz=D.small?D.hl+.28:tw+D.front(D.lamp[0],ly)+.02,LX=D.small?[0]:[D.lamp[0]-.1,D.lamp[0]+.1,-D.lamp[0]+.1,-D.lamp[0]-.1];
  for(const q of[1,-1])for(const x of LX){const m=new THREE.Mesh(new THREE.SphereGeometry(D.small?.2:.085,12,9),new THREE.MeshBasicMaterial({color:q>0?0xfff6dc:0x40100c}));m.position.set(x,ly,q*lz);m.scale.z=.5;G.add(m);if(q>0)head.push(m)}
  for(const x of D.small?[0]:[D.lamp[0],-D.lamp[0]]){const s=sprite(W.glow,0xfff0cc,2.2,x,ly,lz+.25,.9);G.add(s);lamps.push(s)}
  /* 運転室 */
  const cab=new THREE.Group(),cm=std({vertexColors:true,roughness:.8}),c=new Geo(),[pale,dk]={em:['#8fa898','#4c5a54'],eh:['#b9bfc4','#3f464d'],mt:['#8fa898','#4c5a54'],ep:['#d5d9da','#2d3947'],ed:['#8a6b4c','#4b3524']}[T];
  const sh=new THREE.Shape();sh.moveTo(-1.4,1.3);sh.lineTo(1.4,1.3);sh.lineTo(1.4,3.45);sh.lineTo(1.2,3.65);sh.lineTo(-1.2,3.65);sh.lineTo(-1.4,3.45);
  const HW=T=='eh'||T=='ep'?[[-1.27,1.27]]:D.gang?[[-1.27,-.47],[-.3,.12],[.27,1.27]]:[[-1.25,-.08],[.08,1.25]];for(const[a,b]of HW){const h=new THREE.Path();h.moveTo(a,2.38);h.lineTo(b,2.38);h.lineTo(b,3.36);h.lineTo(a,3.36);h.closePath();sh.holes.push(h)}
  c.add(new THREE.ExtrudeGeometry(sh,{depth:.07,bevelEnabled:false}),0,0,9.02,1,1,1,pale);
  c.box(2.7,.75,.75,0,1.72,8.7,dk).box(2.7,.06,.95,0,2.12,8.62,'#3a4540',-.14).box(1.15,.34,.1,.66,2.25,8.95,'#2a302d',-.35);for(const x of[.98,.66,.34]){c.cyl(.12,.03,x,2.27,8.89,T=='ed'?'#c9a040':'#e9e6da',Math.PI/2-.35);c.cyl(.105,.034,x,2.272,8.886,'#15181a',Math.PI/2-.35)}
  for(const x of[1.4,-1.4])c.box(.06,1.15,2.4,x,1.8,7.95,pale).box(.06,.3,2.4,x,3.5,7.95,pale).box(.08,1.1,.16,x,2.9,8.98,pale).box(.08,1.1,.2,x,2.9,7.9,pale);c.box(2.8,.05,2.4,0,3.66,7.95,'#b9c2b8').box(.4,.06,1.2,0,3.62,8.2,'#e8ead8').box(.5,.1,.5,.65,2.0,7.3,'#25282a');
  cab.add(new THREE.Mesh(c.build(),cm));const lvr=(x,col)=>{const p=new THREE.Group();p.position.set(x,2.17,8.5);const q=new Geo();q.cyl(.09,.06,0,.02,0,'#222');q.rod(new V3(0,0,0),new V3(0,.2,-.06),.018,T=='ed'?'#c9a040':'#c9c9c4');q.add(BASE.ball,0,.22,-.07,.045,.035,.045,col);p.add(new THREE.Mesh(q.build(),cm));cab.add(p);return p};
  const l1=lvr(1.12,'#1d1d1d'),l2=lvr(.2,'#b5271f'),wiper=new THREE.Group();wiper.position.set(.66,2.4,9.12);const wr=new THREE.Mesh(new THREE.BoxGeometry(.025,.85,.02),new THREE.MeshBasicMaterial({color:0x111111}));wr.position.y=.42;wiper.add(wr);cab.add(wiper);cab.visible=false;cab.position.z=LOCOS[T].cz;G.add(cab);
  G.traverse(o=>{if(o.isMesh)o.castShadow=true});cab.traverse(o=>o.castShadow=false);{let v=false;Object.defineProperty(cab,'visible',{get:()=>v,set:x=>{v=x;ext.visible=!x}});cab.visible=false}
  const spark=sprite(W.glow,0x9fd8ff,3,0,5.1,D.pans[1],0);G.add(spark);
  return{G,mats,bogies,wheels,setPan,lamps,head,cab,l1,l2,wiper,spark,body,ext,fine}}
