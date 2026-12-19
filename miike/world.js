// 動かない景色(地面・建物・線路・坑道)を組み立てる。単位はメートル、x=東、z=南、y=上。
'use strict';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), PI=Math.PI;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), lerp=(a,b,f)=>a+(b-a)*f;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, rr=(a,b)=>a+(b-a)*rnd();
const scene=new THREE.Scene();
const DEEP=-264, DOCK=-2;                       // 坑底の深さ、船渠の水位
const trackZ=x=>lerp(-75,-107,smooth(-380,-20,x)); // 専用鉄道の中心線

/* ---------- 手描きテクスチャ ---------- */
function tex(w,h,draw,meters){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  if(meters){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/meters,1/meters)}
  return t;
}
const g=(v,a=1)=>`rgba(${v},${v},${v},${a})`;
function speck(c,w,h,n,a){for(let i=0;i<n;i++){c.fillStyle=g(rnd()<.5?0:255,rnd()*a);c.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1+rnd()*3)}}
const T={
  brick:tex(256,256,(c,w,h)=>{c.fillStyle='#b9a796';c.fillRect(0,0,w,h);
    for(let r=0;r<16;r++)for(let i=-1;i<(r%2?8:16);i++){const bw=r%2?32:16,v=rr(-16,16);c.fillStyle=`rgb(${160+v|0},${78+v*.7|0},${58+v*.6|0})`;c.fillRect(i*bw+(r%2?0:8)+1,r*16+1,bw-2,14)}speck(c,w,h,900,.14)},2),
  plank:tex(256,256,(c,w,h)=>{for(let i=0;i<10;i++){const v=rr(-14,14);c.fillStyle=`rgb(${176+v|0},${160+v|0},${142+v|0})`;c.fillRect(0,i*25.6,w,26);c.fillStyle='rgba(30,20,12,.55)';c.fillRect(0,i*25.6,w,2)}
    for(let i=0;i<160;i++){c.fillStyle='rgba(50,35,20,.12)';c.fillRect(rnd()*w,rnd()*h,20+rnd()*60,1)}},2.4),
  tile:tex(256,256,(c,w,h)=>{c.fillStyle='#8d9299';c.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=130+rr(-14,14);const q=c.createLinearGradient(x*32,0,x*32+32,0);q.addColorStop(0,g(v-55|0));q.addColorStop(.45,g(v+32|0));q.addColorStop(1,g(v-50|0));c.fillStyle=q;c.fillRect(x*32,y*32,32,29);c.fillStyle='rgba(15,18,24,.7)';c.fillRect(x*32,y*32+29,32,3)}},2.4),
  tin:tex(128,128,(c,w,h)=>{for(let x=0;x<w;x+=8){const q=c.createLinearGradient(x,0,x+8,0);q.addColorStop(0,'#8e8c88');q.addColorStop(.5,'#c9c6c0');q.addColorStop(1,'#8e8c88');c.fillStyle=q;c.fillRect(x,0,8,h)}for(let i=0;i<40;i++){c.fillStyle='rgba(120,60,25,.18)';c.fillRect(rnd()*w,rnd()*h,3+rnd()*6,10+rnd()*40)}},3),
  stone:tex(256,256,(c,w,h)=>{c.fillStyle='#6f6d68';c.fillRect(0,0,w,h);for(let r=0;r<5;r++)for(let i=-1;i<4;i++){const v=172+rr(-18,18)|0;c.fillStyle=`rgb(${v},${v-3},${v-9})`;c.fillRect(i*64+(r%2)*32+2,r*51+2,60,47)}speck(c,w,h,1400,.15)},4),
  coal:tex(128,128,(c,w,h)=>{c.fillStyle='#4b4b50';c.fillRect(0,0,w,h);for(let i=0;i<420;i++){const v=rnd()<.12?170:30+rnd()*75|0;c.fillStyle=g(v);c.beginPath();const x=rnd()*w,y=rnd()*h,s=3+rnd()*8;c.moveTo(x,y);c.lineTo(x+s,y+rnd()*s);c.lineTo(x+rnd()*s,y+s);c.fill()}},2.5),
  rock:tex(256,256,(c,w,h)=>{c.fillStyle='#8b8175';c.fillRect(0,0,w,h);for(let i=0;i<500;i++){const v=85+rnd()*90|0;c.fillStyle=`rgba(${v+8},${v},${v-10},.5)`;c.beginPath();const x=rnd()*w,y=rnd()*h,s=8+rnd()*30;c.moveTo(x,y);c.lineTo(x+s,y+rnd()*s*.4);c.lineTo(x+rnd()*s,y+s*.6);c.fill()}},4),
  plain:tex(64,64,(c,w,h)=>{c.fillStyle='#e8e8e8';c.fillRect(0,0,w,h);speck(c,w,h,260,.1)},2)
};
const std=(o)=>new THREE.MeshStandardMaterial({roughness:.9,vertexColors:true,...o});
const M={brick:std({map:T.brick}),plank:std({map:T.plank}),tile:std({map:T.tile,roughness:.65}),tin:std({map:T.tin,roughness:.6,metalness:.25}),
  stone:std({map:T.stone}),coal:std({map:T.coal,roughness:.55}),rock:std({map:T.rock}),plain:std({map:T.plain}),
  steel:std({map:T.plain,roughness:.55,metalness:.35}),
  glow:std({roughness:.4,emissive:0xffb45c,emissiveIntensity:0}),
  deepglow:std({roughness:.4,emissive:0xffc36b,emissiveIntensity:2.2})};

/* ---------- 形をためて材質ごとに1つのメッシュへ ---------- */
const bins=new Map(), base=[new THREE.Matrix4()];
const _c=new THREE.Color();
function add(geo,mat,color=0xffffff,m){
  const ge=geo.index?geo.toNonIndexed():geo;if(m)ge.applyMatrix4(m);ge.applyMatrix4(base[base.length-1]);
  if(!bins.has(mat))bins.set(mat,{p:[],n:[],u:[],c:[]});const b=bins.get(mat);
  const P=ge.attributes.position.array,N=ge.attributes.normal.array,U=ge.attributes.uv?ge.attributes.uv.array:null;_c.set(color);
  for(let i=0;i<P.length;i++){b.p.push(P[i]);b.n.push(N[i])}
  for(let i=0;i<P.length/3;i++){b.u.push(U?U[i*2]:0,U?U[i*2+1]:0);b.c.push(_c.r,_c.g,_c.b)}
}
function flush(){for(const[mat,b]of bins){const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));q.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));const m=new THREE.Mesh(q,mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;(flush.to||scene).add(m)}bins.clear()}
function group(fn){flush();const o=new THREE.Group();flush.to=o;fn();flush();flush.to=null;return o}   // 動く物は別グループに
function at(x,y,z,ry,fn){const m=new THREE.Matrix4().makeRotationY(ry).setPosition(x,y,z);base.push(base[base.length-1].clone().multiply(m));fn();base.pop()}
function boxG(w,h,d){const q=new THREE.BoxGeometry(w,h,d),u=q.attributes.uv,s=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let i=0;i<24;i++){const f=s[i>>2];u.setXY(i,u.getX(i)*f[0],u.getY(i)*f[1])}return q}
const mtx=(x,y,z,rx=0,ry=0,rz=0)=>new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).setPosition(x,y,z);
const box=(w,h,d,x,y,z,mat,col,rx,ry,rz)=>add(boxG(w,h,d),mat,col,mtx(x,y,z,rx,ry,rz));       // yは中心
const bx=(w,h,d,x,y0,z,mat,col)=>box(w,h,d,x,y0+h/2,z,mat,col);                                // y0は底
const cyl=(r1,r2,h,x,y0,z,mat,col,seg=12)=>{const q=new THREE.CylinderGeometry(r1,r2,h,seg),u=q.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*2*PI*r2,u.getY(i)*h);add(q,mat,col,mtx(x,y0+h/2,z))};
function beam(a,b,t,mat,col){const d=b.clone().sub(a),L=d.length(),q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize());add(boxG(t,L,t),mat,col,new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q,V(1,1,1)))}
function tri(a,b,c,mat,col){const q=new THREE.BufferGeometry().setFromPoints([a,b,c]);q.setAttribute('uv',new THREE.Float32BufferAttribute([a.x+a.z,a.y,b.x+b.z,b.y,c.x+c.z,c.y],2));q.computeVertexNormals();add(q,mat,col)}
function gable(w,d,y,rh,over,wall,wcol,roof,rcol){ // 棟がx方向の切妻屋根
  const half=d/2+over,s=Math.hypot(half,rh*half/(d/2)),a=Math.atan2(rh,d/2),yy=y+rh-rh*half/(d/2)/2;
  box(w+over*2,.16,s,0,yy+.08, half/2,roof,rcol,a);box(w+over*2,.16,s,0,yy+.08,-half/2,roof,rcol,-a);
  bx(w+over*2,.28,.4,0,y+rh,0,roof,rcol);
  for(const e of[1,-1]){const x=e*w/2,p=V(x,y,-d/2*-e),q=V(x,y,d/2*-e),r=V(x,y+rh,0);tri(p,q,r,wall,wcol)}
}
const colliders=[];const solid=(x,z,w,d)=>colliders.push([x-w/2-.4,x+w/2+.4,z-d/2-.4,z+d/2+.4]);
function sign(text,w,h,x,y,z,ry,bg,fg,vert){
  const c=document.createElement('canvas'),k=Math.min(160,900/Math.max(w,h));c.width=w*k;c.height=h*k;const q=c.getContext('2d');q.fillStyle=bg;q.fillRect(0,0,c.width,c.height);q.strokeStyle=fg;q.lineWidth=k*.04;q.strokeRect(k*.05,k*.05,c.width-k*.1,c.height-k*.1);q.fillStyle=fg;q.textAlign='center';q.textBaseline='middle';
  const n=text.length,s=vert?Math.min(c.width*.72,c.height*.86/n):Math.min(c.height*.72,c.width*.88/n);q.font=`${s}px "Zen Antique","Hiragino Mincho ProN","Noto Serif CJK JP","Yu Mincho",serif`;
  [...text].forEach((t,i)=>vert?q.fillText(t,c.width/2,c.height/2+(i-(n-1)/2)*s*1.04):q.fillText(t,c.width/2+(i-(n-1)/2)*s*1.04,c.height/2));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.6}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);
}
const lamps=[];const lamp=(x,y,z,c=0xffb866,p=1)=>lamps.push({p:V(x,y,z),c:new THREE.Color(c),k:p}); // 夜に灯る明かり
function lampPost(x,z){cyl(.08,.1,5.4,x,0,z,M.plank,0x6b5847,6);bx(1,.07,.07,x+.4,5.2,z,M.steel,0x333333);cyl(.34,.06,.22,x+.8,5,z,M.steel,0xdddddd,10);bx(.16,.16,.16,x+.8,4.86,z,M.glow,0xfff2d8);lamp(x+.8,4.7,z)}

/* ---------- ほかの坑口の位置 ---------- */
// 斜坑は z=SZ で地表を離れ、北(-z)へ約15度で下る。SP だけ掘割を進んだ所に坑門がある
const SZ=-158,SP=17.5,SG=.27,SEND=460,MIYA=[[-112,-160],[-50,-160]];
const SLOPES=[{id:'mikawa2',x:-545,w:6.06,h:4.35,len:530},{id:'mikawa1',x:-578,w:6.06,h:4.35,len:70},{id:'miyaura',x:-318,w:6,h:4.3,len:70},{id:'oura',x:165,w:3.6,h:3,len:60}];
const soft=s=>{const a=5;return s<-a?0:s>a?s:(s+a)*(s+a)/(4*a)};
const slopeY=s=>-SG*soft(s)+SG*soft(s-SEND);        // 坑口からの水平距離 → 高さ

/* ---------- 地面 ---------- */
const X0=-640,X1=260,Z0=-200,Z1=240;
const streetX=k=>-99-30*k, rowX=k=>-84-30*k;
const ground=(()=>{
  const S=new THREE.Shape([[X0,Z0],[X1,Z0],[X1,Z1],[X0,Z1],[X0,10],[-600,10],[-600,60],[-400,60],[-400,-60],[-600,-60],[-600,-10],[X0,-10]].map(p=>new THREE.Vector2(p[0],-p[1])));
  for(const[x,z]of[[0,0],[100,0],...MIYA]){const h=new THREE.Path();h.absarc(x,-z,3,0,PI*2);S.holes.push(h)}
  for(const q of SLOPES){const h=new THREE.Path(),a=q.x-q.w/2,b=q.x+q.w/2;h.moveTo(a,-SZ);h.lineTo(b,-SZ);h.lineTo(b,-SZ+SP);h.lineTo(a,-SZ+SP);h.closePath();S.holes.push(h)}
  const q=new THREE.ShapeGeometry(S,20);q.rotateX(-PI/2);const p=q.attributes.position,u=q.attributes.uv;
  for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)-X0)/(X1-X0),1-(p.getZ(i)-Z0)/(Z1-Z0));
  const k=3,map=tex((X1-X0)*k,(Z1-Z0)*k,(c,w,h)=>{
    const R=(x0,z0,x1,z1,col)=>{c.fillStyle=col;c.fillRect((x0-X0)*k,(z0-Z0)*k,(x1-x0)*k,(z1-z0)*k)};
    const blot=(n,x0,z0,x1,z1,cols,s0,s1,a)=>{c.globalAlpha=a;for(let i=0;i<n;i++){c.fillStyle=cols[rnd()*cols.length|0];c.beginPath();c.ellipse((rr(x0,x1)-X0)*k,(rr(z0,z1)-Z0)*k,rr(s0,s1)*k,rr(s0,s1)*k*.6,rnd()*3,0,7);c.fill()}c.globalAlpha=1};
    c.fillStyle='#8d8a5c';c.fillRect(0,0,w,h);blot(1500,X0,Z0,X1,Z1,['#7c8450','#9c9566','#a08d63','#6f7a48'],3,13,.35);
    for(let x=-620;x<250;x+=26)for(const z of[-190,-168,-146]){if(rnd()<.8)R(x,z,x+24,z+20,['#a99a56','#8f9a4e','#b7a75f','#7f8a4b'][rnd()*4|0]);for(let i=0;i<8;i++)R(x,z+i*2.5,x+24,z+i*2.5+.5,'rgba(60,55,25,.25)')}
    R(-395,-40,-60,232,'#a5947a');blot(700,-395,-40,-60,232,['#b3a38a','#8f7f68','#9d8c70'],1,7,.3);
    R(-45,-125,178,84,'#6d655c');blot(3200,-45,-125,178,84,['#4c4845','#857c6f','#5f5952','#8d8476'],1,6,.1);blot(700,110,-120,175,-40,['#2e2d2e'],2,8,.1);
    R(-640,-110,-385,100,'#77726a');blot(500,-640,-110,-385,100,['#5a5651','#8b857b','#474543'],2,9,.35);
    R(-400,25,-45,35,'#b8a78a');for(let i=0;i<9;i++)R(streetX(i)-3,-45,streetX(i)+3,185,'#b3a286');R(streetX(3)-3,-198,streetX(3)+3,-40,'#b3a286');
    for(const z of[26.8,28.4,31.6,33.2])R(-400,z,-45,z+.35,'rgba(90,75,55,.4)');
    for(const[a,b]of[[-636,-478],[-385,-212],[-152,14],[112,250]]){R(a,-197,b,-112,'#7d7368');blot(1100,a+3,-194,b-3,-115,['#5c554e','#948a7c','#6a6259','#9b907f'],1,6,.12)}
    for(const a of[-545,-318,-80,165])R(a-3,-125,a+3,trackZ(a)-5,'#8f8270');
    R(-308,52,-250,112,'#bba88a');R(-368,118,-309,172,'#c4b393');
    for(let i=0;i<9;i++)for(let j=0;j<4;j++){R(-340+i*30,-64+j*5,-318+i*30,-61+j*5,'#5f7a3c')}
    c.fillStyle='#6a6259';for(let x=-590;x<190;x+=1)c.fillRect((x-X0)*k,(trackZ(x)-6-Z0)*k,k+1,12*k);
    speck(c,w,h,50000,.1)});
  const det=tex(256,256,(c,w,h)=>{c.fillStyle='#808080';c.fillRect(0,0,w,h);speck(c,w,h,6000,.28)},1);det.colorSpace=THREE.NoColorSpace;
  const m=new THREE.MeshStandardMaterial({map,roughness:.97});
  m.onBeforeCompile=s=>{s.uniforms.det={value:det};s.fragmentShader='uniform sampler2D det;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=.62+.76*texture2D(det,vMapUv*vec2(180.,88.)).g;')};
  const o=new THREE.Mesh(q,m);o.receiveShadow=true;scene.add(o);return o;
})();
// 周りの丘
const woodsMesh=[];
const noise=(x,z)=>Math.sin(x*.011+1.3)*Math.cos(z*.013)+.55*Math.sin(x*.027+z*.019)+.3*Math.sin(z*.05-x*.031);
const hillY=(x,z)=>{const d=Math.hypot(Math.max(X1-5-x>0?0:x-X1,0),Math.max(Z0-z,z-Z1,0));const e=smooth(0,260,d)*smooth(X0-10,X0+230,x);return e*(34+22*noise(x,z)+d*.05)};
{const P=[],C=[],cs=[0x7d8a4c,0x66783f,0x8f8f55,0x56693a].map(v=>new THREE.Color(v)),s=20;
 for(let x=X0;x<900;x+=s)for(let z=-800;z<840;z+=s){if(x>=X0&&x<X1&&z>=Z0&&z<Z1)continue;
  const a=[x,hillY(x,z),z],b=[x+s,hillY(x+s,z),z],c=[x+s,hillY(x+s,z+s),z+s],d=[x,hillY(x,z+s),z+s];P.push(...a,...d,...c,...a,...c,...b);for(const v of[a,d,c,a,c,b]){const n=.5+.25*Math.sin(v[0]*.031+v[2]*.023)+.25*Math.sin(v[0]*.07-v[2]*.052),q=cs[0].clone().lerp(cs[1],n).lerp(cs[3],.5*smooth(8,60,v[1]));C.push(q.r,q.g,q.b)}}
 const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('color',new THREE.Float32BufferAttribute(C,3));q.computeVertexNormals();const m=new THREE.Mesh(q,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));m.receiveShadow=true;scene.add(m);
 const N=1500,ico=new THREE.IcosahedronGeometry(1,1),pp=ico.attributes.position;for(let i=0;i<pp.count;i++){const f=1+.16*Math.sin(pp.getX(i)*9+pp.getY(i)*7+pp.getZ(i)*5);pp.setXYZ(i,pp.getX(i)*f,pp.getY(i)*f,pp.getZ(i)*f)}ico.computeVertexNormals();
 const L=new THREE.InstancedMesh(ico,new THREE.MeshStandardMaterial({roughness:1}),N),K=new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.28,1,5),new THREE.MeshStandardMaterial({color:0x5b4634}),N),mm=new THREE.Matrix4(),qq=new THREE.Quaternion();
 const tree=(i,x,y,z,s)=>{mm.compose(V(x,y+s*1.5,z),qq,V(s,s*1.25,s));L.setMatrixAt(i,mm);L.setColorAt(i,_c.set([0x4c6132,0x5d7038,0x3f5530,0x8a7a3a,0x9a6a34][rnd()**1.6*5|0]));mm.compose(V(x,y+s*.45,z),qq,V(1,s,1));K.setMatrixAt(i,mm)};
 let i=0;const near=[[-38,-70],[-32,-74],[-14,-72],[-42,-62],[-252,108],[-306,108],[-366,120],[-312,170],[-340,172],[-376,-14],[-322,-16],[-376,14],[-320,14],[60,74],[-66,60],[-66,90],[-66,130],[190,30],[200,-20],[195,60],[-488,-188],[-470,-160],[-230,-190],[-380,-190],[-206,-150],[6,-188],[-146,-188],[248,-168],[204,-190],[118,-193],[218,-199],[233,-203]];
 for(const[x,z]of near)tree(i++,x,0,z,rr(2.2,3.4));
 while(i<N){const x=rr(X0+60,700),z=rr(-640,660);if(x<X1+6&&z>Z0-6&&z<Z1+6)continue;tree(i++,x,hillY(x,z)-.4,z,rr(2.4,5.2))}L.castShadow=true;L.frustumCulled=K.frustumCulled=false;scene.add(L,K);woodsMesh.push(L,K)}

/* ---------- 坑口 ---------- */
const STEEL=0x7a4a3c, RED=0xffffff;
function headframe(x,H,k,hx,z0=0,ms=M.steel,fc=STEEL){ // 櫓。東(+x)に控え脚、その先に巻揚機室
  at(x,0,z0,0,()=>{const b=3.6*k,t=1.5*k,top=H-3,n=5,pt=(sx,sz,f)=>V(sx*lerp(b,t,f),top*f,sz*lerp(b,t+.5,f));
    for(const a of[-1,1])for(const c of[-1,1])beam(pt(a,c,0),pt(a,c,1),.34*k,ms,fc);
    for(let i=0;i<n;i++){const f=i/n,e=(i+1)/n;for(const c of[-1,1]){beam(pt(-1,c,e),pt(1,c,e),.2*k,ms,fc);beam(pt(c,-1,e),pt(c,1,e),.2*k,ms,fc);
      beam(pt(-1,c,f),pt(1,c,e),.13*k,ms,fc);beam(pt(1,c,f),pt(-1,c,e),.13*k,ms,fc);if(i){beam(pt(c,-1,f),pt(c,1,e),.13*k,ms,fc);beam(pt(c,1,f),pt(c,-1,e),.13*k,ms,fc)}}}
    for(const c of[-1,1]){beam(V(t,top,c*(t+.4)),V(14*k,0,c*3.2*k),.36*k,ms,fc);beam(V(t,top*.55,c*(t+1)),V(8.6*k,top*.43,c*2.6*k),.16*k,ms,fc)}
    beam(V(8.6*k,top*.43,-2.6*k),V(8.6*k,top*.43,2.6*k),.2*k,ms,fc);
    bx(5.4*k,.16,5.2*k,.9*k,top,0,ms,0x5c3a30);
    for(const c of[-1,1]){for(let i=0;i<5;i++)bx(.06,1,.06,(-1.8+i*1.35)*k,top,c*2.6*k,ms,fc);bx(5.4*k,.06,.06,.9*k,top+1,c*2.6*k,ms,fc);bx(1.2,.5,.3,1.6*k,top,c*1.15+.5,ms,fc);bx(1.2,.5,.3,1.6*k,top,c*1.15-.5,ms,fc)}
    for(const a of[-1,1])for(const c of[-1,1])bx(1,.5,1,a*b,0,c*b,M.stone);
    for(const c of[-1,1])bx(1.6,.9,1.4,14*k,0,c*3.2*k,M.stone);
  });
}
function arch(x,y,z,w,h,ry){at(x,y,z,ry,()=>{bx(w,h,.12,0,0,0,M.glow,0x9fb0b4);add(new THREE.CylinderGeometry(w/2,w/2,.12,14,1,false,PI/2,PI),M.glow,0x9fb0b4,mtx(0,h,0,PI/2,0,0).multiply(new THREE.Matrix4().makeRotationY(PI)));
  bx(w+.3,.18,.3,0,-.18,.02,M.stone);bx(.07,h+w*.4,.16,0,0,.02,M.plain,0xf0efe6);for(let i=1;i<4;i++)bx(w,.06,.16,0,h*i/3.2,.02,M.plain,0xf0efe6);
  for(let i=0;i<7;i++){const a=PI*(i+.5)/7;box(.26,.34,.2,Math.cos(a)*(w/2+.16),h+Math.sin(a)*(w/2+.16),.02,M.stone,0xd8c9b8,0,0,a-PI/2)}})}
function brickHall(x,z,w,d,h,rh,ry=0,nw=4,roof=M.tile,rc=0x8a8f96){
  at(x,0,z,ry,()=>{bx(w,h,d,0,0,0,M.brick);bx(w+.3,.6,d+.3,0,0,0,M.stone);bx(w+.3,.3,d+.3,0,h-.3,0,M.brick,0xe8c8b8);gable(w,d,h,rh,.6,M.brick,0xffffff,roof,rc);
    const fl=h>7?2:1;for(let f=0;f<fl;f++)for(let i=0;i<nw;i++){const px=(i-(nw-1)/2)*w/nw,y=1.6+f*h/2;arch(px,y,d/2+.02,1.3,1.7,0);arch(px,y,-d/2-.02,1.3,1.7,PI)}
    for(let f=0;f<fl;f++)for(const e of[-1,1])for(const c of[-1,1])arch(e*(w/2+.02),1.6+f*h/2,c*d/4,1.3,1.7,e*PI/2);
    for(let i=0;i<=nw;i++)for(const c of[-1,1])bx(.5,h,.2,(i-nw/2)*(w-.5)/nw,0,c*(d/2+.08),M.brick,0xe6d2c8)});
  const c=Math.abs(Math.sin(ry))>.5;solid(x,z,c?d:w,c?w:d);
}
function chimney(x,z,h,r){bx(r*3.2,3,r*3.2,x,0,z,M.brick);cyl(r*.68,r,h-3,x,3,z,M.brick,0xffffff,18);cyl(r*.86,r*.72,1.2,x,h-1,z,M.brick,0xcaa,18);for(const f of[.35,.6,.82])cyl(r*lerp(1,.68,f)+.07,r*lerp(1,.68,f)+.07,.22,x,h*f,z,M.steel,0x444444,18);solid(x,z,r*3.2,r*3.2)}
headframe(0,18.9,1,32);headframe(100,27,1.35,42);
brickHall(34,0,17,12.2,9.6,4,0,4);brickHall(146,0,20,15,11,4.6,0,5);
for(const[x,k,z0]of[[0,1,0],[100,1.35,0],[-112,1,-160],[-50,1.1,-160]]){ // 坑口の建屋と信号所
  at(x,0,z0,0,()=>{for(const a of[-1,1])bx(1,4.6,9*k,a*-5.6*k*(a>0?1:1),0,0,M.brick);box(13*k,.2,6*k,0,5.2*k,6*k,M.tin,0xb8aaa0,.16);for(const a of[-1,1])bx(.22,4.7*k,.22,a*6*k,0,8.6*k,M.plank,0x8a735c);
    for(const s of[-1,1]){bx(6.6,.5,.4,0,0,s*3.2,M.stone);bx(.4,.5,6.6,s*3.2,0,0,M.stone);for(let i=0;i<4;i++)bx(.06,1.5,.06,-3+i*2,.5,s*3.3,M.steel,0xc9a227)}bx(1.5,2.4,1.5,-3.9,0,6.4*k,M.plank,0xc8b7a0);bx(1.2,.8,.06,-3.9,1.2,6.4*k+.78,M.glow,0xc6cfcc)});lamp(x,4.4,z0+6,0xffc070,1.6);lamp(x-5,5,z0-4)}
brickHall(66,32,20,10,6.2,2.8,0,5);sign('ポンプ室',3.4,.8,66,5.1,37.2,0,'#f5f3ea','#1b1b1b');
brickHall(-20,-22,19,10,5,2.6,0,5);sign('安全燈室 浴室',5,.8,-20,4.2,-16.85,0,'#f5f3ea','#1b1b1b');
brickHall(-16,54,18,10,5.4,2.6,0,5);sign('事務所',3,.8,-16,4.5,48.85,PI,'#f5f3ea','#1b1b1b');
brickHall(96,52,44,14,7.4,4,0,9,M.tin,0x8d8078);sign('汽罐場',3.4,.9,96,6.5,44.85,PI,'#f5f3ea','#1b1b1b');
const stacks=[[80,66,46,2.2],[98,66,50,2.4],[116,66,42,2.1]],stacks2=[[-284,-150,31.2,2.15],[-28,-141,30,1.7],[196,-168,20,1.1]];stacks2.forEach(s=>chimney(...s));stacks.forEach(s=>chimney(...s));
for(let i=0;i<5;i++){cyl(1.1,1.1,5,78+i*9,7,44.2,M.steel,0x4a4a4c,12)}
// 選炭場と桟橋
at(100,0,-107,0,()=>{for(const x of[-18,-9,0,9,18])for(const z of[-10,-5.2,0,5.2,10])if(Math.abs(z)!=0||true)bx(.5,7,.5,x,0,z,M.steel,0x5e4b42);bx(40,.4,24,0,7,0,M.steel,0x5e4b42);bx(38,8,22,0,7.4,0,M.tin,0xb7a89c);gable(38,22,15.4,5,.6,M.tin,0xb7a89c,M.tin,0x8f7f74);bx(30,2.6,5,0,20,0,M.tin,0xa99a8e);box(31,.2,3.4,0,23.2,1.5,M.tin,0x8f7f74,.4);box(31,.2,3.4,0,23.2,-1.5,M.tin,0x8f7f74,-.4);
  for(let i=0;i<9;i++)for(const s of[-1,1]){bx(2.6,1.7,.14,-16+i*4,10,s*11.05,M.glow,0xaab4b2);bx(.08,1.7,.2,-16+i*4,10,s*11.06,M.plain,0x54463c);bx(2.6,.08,.2,-16+i*4,10.8,s*11.06,M.plain,0x54463c)}
  for(let i=0;i<6;i++)for(const z of[-2.5,2.5])cyl(1.2,.5,2,-15+i*6,5,z,M.steel,0x4a4340,4)});
for(const z of[-2.5,2.5])lamp(100,6.5,-107+z,0xffd08a,1.5);sign('選炭場',5,1.5,80.9,13.2,-107,-PI/2,'#f5f3ea','#1b1b1b');
for(const x of[90.5,109.5]){for(let z=-12;z>-97;z-=7){bx(.3,7.4,.3,x-1.4,0,z,M.plank,0x7a6754);bx(.3,7.4,.3,x+1.4,0,z,M.plank,0x7a6754);beam(V(x-1.4,.2,z),V(x+1.4,7.2,z),.14,M.plank,0x7a6754)}bx(3.6,.3,90,x,7.4,-51,M.plank,0x9a866f);for(const s of[-1,1]){bx(.08,.12,90,x+s*.4,7.7,-51,M.steel,0x777777);bx(.06,.06,90,x+s*1.7,8.7,-51,M.plank,0x7a6754)}}
bx(22.6,.3,4,100,7.4,-8,M.plank,0x9a866f);
// 石炭山・坑木・積み荷
const heap=(x,z,r,h)=>{const q=new THREE.ConeGeometry(r,h,22,5),p=q.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),f=1+.1*Math.sin(a*5+p.getY(i));p.setXYZ(i,p.getX(i)*f,p.getY(i)-(p.getY(i)>h*.3?h*.12:0),p.getZ(i)*f)}q.computeVertexNormals();const u=q.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*r*5,u.getY(i)*h*1.4);add(q,M.coal,0x8a8a90,mtx(x,h/2,z));solid(x,z,r*1.5,r*1.5)};
heap(152,-68,13,9);heap(134,-58,8,5);heap(163,-50,8,5.4);heap(-560,-96,12,7);heap(-530,-98,13,8);heap(-500,-96,11,6.4);
for(let k=0;k<4;k++)at(26+k*9,0,-58,0,()=>{for(let r=0;r<5;r++)for(let i=0;i<8-r;i++)add(new THREE.CylinderGeometry(.3,.3,5.4,7),M.plank,[0xb08d63,0xa07c52,0xc29c70][rnd()*3|0],mtx((i-(7-r)/2)*.62,.3+r*.54,0,PI/2));solid(26+k*9,-58,5,5.4)});
brickHall(50,-34,14,9,4.6,2.4,0,3,M.tin,0x8d8078);sign('鍛冶場',2.6,.7,50,3.8,-29.35,0,'#f5f3ea','#1b1b1b');
// 塀と正門、山ノ神
const wall=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),h=x0!=x1;bx(h?L:.4,2.2,h?.4:L,(x0+x1)/2,0,(z0+z1)/2,M.brick);bx(h?L:.6,.16,h?.6:L,(x0+x1)/2,2.2,(z0+z1)/2,M.stone);solid((x0+x1)/2,(z0+z1)/2,h?L:.4,h?.4:L)};
wall(-45,-90,-45,24);wall(-45,36,-45,84);wall(-45,84,178,84);wall(178,84,178,-90);
for(const z of[24,36]){bx(1.4,3.6,1.4,-45,0,z,M.brick);bx(1.7,.3,1.7,-45,3.6,z,M.stone);bx(.5,.5,.5,-45,3.9,z,M.glow,0xfff0d0);lamp(-45,4.4,z)}
sign('三井三池 万田坑',.8,2.8,-45.72,2,36,-PI/2,'#f4f1e6','#141414',true);
at(-26,0,-58,0,()=>{bx(9,.5,8,0,0,0,M.stone);for(const s of[-1,1]){cyl(.2,.24,4,s*1.8,.0,7,M.stone,0xffffff,10);bx(.7,.6,.7,s*2.6,.5,1.6,M.stone);bx(.3,1,.3,s*2.6,1.1,1.6,M.stone);bx(.8,.5,.8,s*2.6,2.1,1.6,M.glow,0xd8d0bc)}bx(5.4,.35,.4,0,4,7,M.stone);bx(4.2,.26,.3,0,3.2,7,M.stone);bx(2.2,1.8,1.8,0,.9,-1.4,M.stone);at(0,0,-1.4,0,()=>gable(2.2,1.8,2.7,.8,.4,M.stone,0xffffff,M.stone,0xbbbbbb));bx(3,.1,.14,0,3.0,7.2,M.plank,0xe9ddb4)});lamp(-26,2.6,-56,0xffa850,.7);
[[-34,20],[-30,40],[-8,16],[14,20],[48,20],[78,20],[120,24],[160,30],[20,-40],[70,-44],[120,-40],[66,-84],[130,-88]].forEach(p=>lampPost(...p));

/* ---------- 専用鉄道 ---------- */
for(let x=-585;x<185;x+=10)for(const o of[-2.5,2.5])for(const r of[-.53,.53]){beam(V(x,.36,trackZ(x)+o+r),V(x+10.05,.36,trackZ(x+10)+o+r),.13,M.steel,0x8c8078)}
{const n=Math.floor(770/.9),q=new THREE.InstancedMesh(new THREE.BoxGeometry(.22,.16,2.1),new THREE.MeshStandardMaterial({color:0x564536,roughness:1}),n*2),m=new THREE.Matrix4();for(let i=0;i<n;i++)for(const s of[0,1]){const x=-585+i*.9;m.makeTranslation(x,.2,trackZ(x)+(s?2.5:-2.5));q.setMatrixAt(i*2+s,m)}q.receiveShadow=true;q.frustumCulled=false;scene.add(q)}
for(let x=-580;x<80;x+=30){if(Math.abs(x+189)<4)continue;for(const s of[-1,1])bx(.26,7.2,.26,x,0,trackZ(x)+s*5.6,M.plank,0x5d4b3b);bx(.16,.2,11.4,x,6.9,trackZ(x),M.plank,0x5d4b3b);for(const s of[-2.5,2.5]){bx(.14,.5,.14,x,6.4,trackZ(x)+s,M.plain,0xeeeeee);beam(V(x,6.15,trackZ(x)+s),V(x+30,6.15,trackZ(x+30)+s),.045,M.steel,0x3a3026)}}
bx(6,.12,9.5,-189,.28,trackZ(-189),M.plank,0x9a866f);

/* ---------- 宮原坑(竪坑) ---------- */
headframe(-112,22,1,32,-160);headframe(-50,26.5,1.1,36,-160,M.plank,0xb0906a);
brickHall(-78,-160,17,11,6.6,3.6,0,4);brickHall(-10,-160,15,11,6.6,3.6,0,4);
brickHall(-84,-184,26,11,10,4,0,6);sign('デビーポンプ室',5.4,.9,-84,8.9,-178.3,0,'#f5f3ea','#1b1b1b');
brickHall(-46,-137,24,10,6,3,0,5,M.tin,0x8d8078);sign('宮原坑',.8,2.6,-148,2,-128,PI/2,'#f4f1e6','#141414',true);bx(1,4,1,-148.6,0,-128,M.brick);
for(const[x,z]of MIYA){const m=new THREE.Mesh(new THREE.CylinderGeometry(3,3,40,24,1,true),new THREE.MeshStandardMaterial({color:0x6a4a3c,side:THREE.BackSide}));m.position.set(x,-20,z);scene.add(m)}

/* ---------- 斜坑 ---------- */
function slope({x,w,h,len},col,face,fcol){
  const pf=[[-w/2,0],[-w/2,h*.52]];for(let i=1;i<10;i++){const a=PI-PI*i/10;pf.push([Math.cos(a)*w/2,h*.52+Math.sin(a)*h*.48])}pf.push([w/2,h*.52],[w/2,0]);
  const P=(s,q)=>V(x+q[0],slopeY(s)+q[1],SZ-s),quad=(a,b,c,d,u0,u1,v0,v1,mat,c0)=>{for(const[t,uv]of[[[a,b,c],[u0,v0,u1,v0,u1,v1]],[[a,c,d],[u0,v0,u1,v1,u0,v1]]]){const g0=new THREE.BufferGeometry().setFromPoints(t);g0.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g0.computeVertexNormals();add(g0,mat,c0)}};
  for(let s=SP;s<len;s+=5){const e=Math.min(len,s+5);let v=0;for(let i=0;i<pf.length-1;i++){const a=pf[i],b=pf[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1]);quad(P(s,a),P(e,a),P(e,b),P(s,b),s,e,v,v+d,face,col);v+=d}}
  for(let s=-8;s<len;s+=s<30?1.5:5){const e=Math.min(len,s+(s<30?1.5:5));if(s>=0)quad(P(s,[-w/2,.0]),P(s,[w/2,0]),P(e,[w/2,0]),P(e,[-w/2,0]),0,w,s,e,M.stone,0x8d867b)}
  quad(P(len,[-w/2,0]),P(len,[w/2,0]),P(len,[w/2,h]),P(len,[-w/2,h]),0,w,0,h,M.rock,0x221f1c);
  const y=slopeY(SP),S=new THREE.Shape([[-w/2-1.6,y-1],[w/2+1.6,y-1],[w/2+1.6,2.6],[-w/2-1.6,2.6]].map(p=>new THREE.Vector2(...p))),H=new THREE.Path();pf.forEach((p,i)=>H[i?'lineTo':'moveTo'](p[0],p[1]+y));H.closePath();S.holes.push(H);
  add(new THREE.ShapeGeometry(S),face,fcol,mtx(x,0,SZ-SP+.02));bx(w+3.2,2.6,.7,x,0,SZ-SP-.36,face,fcol);bx(w+3.8,.35,1.1,x,2.6,SZ-SP-.3,M.stone);
  for(let i=0;i<=8;i++){const a=PI*i/8;box(.55,.8,.3,x+Math.cos(a)*(w/2+.35),y+h*.52+Math.sin(a)*(h*.48+.35),SZ-SP+.12,M.stone,0xe0d8ca,0,0,a-PI/2)}
  for(const s of[-1,1]){bx(.6,7,SP+.4,x+s*(w/2+.3),-6,SZ-SP/2,face,fcol);bx(.8,.2,SP+.6,x+s*(w/2+.3),1,SZ-SP/2,M.stone)}
  solid(x,SZ-SP/2-1,w+1,SP+2);
  for(let s=30;s<len-2;s+=20){const ly=slopeY(s)+h-.45;at(x,ly,SZ-s,0,()=>bx(.3,.16,.3,0,0,0,M.deepglow,0xfff0d0));lamp(x,ly-.3,SZ-s,0xffd08a,1.2)}lamp(x,2.2,SZ-SP+1,0xffd08a,1.2);
}
function slopeRail(x,s0,s1,g0=.4){for(let s=s0;s<s1;){const d=s>-8&&s<10||Math.abs(s-SEND)<9?2:8,e=Math.min(s1,s+d);for(const r of[-g0,g0])beam(V(x+r,slopeY(s)+.14,SZ-s),V(x+r,slopeY(e)+.14,SZ-e),.1,M.steel,0x9a948c);s=e}for(let s=s0;s<s1;s+=1.4)box(g0*2+.8,.1,.2,x,slopeY(s)+.05,SZ-s,M.plank,0x55432f)}
const CONC=0xcbc6ba;
slope(SLOPES[0],0xa9a498,M.plain,CONC);slope(SLOPES[1],0xa9a498,M.plain,CONC);slope(SLOPES[2],0xc0a090,M.brick,0xffffff);slope(SLOPES[3],0xb0a494,M.rock,0xffffff);
slopeRail(-545,-30,515);slopeRail(-579.4,-26,70);slopeRail(-576.6,-26,70);slopeRail(-316.4,-30,70);slopeRail(165,-14,60,.33);
// 三川坑
const shed=(x,z,w,d,h,rh,name,fz,mat=M.plain,col=0xe3ddcd)=>{at(x,0,z,0,()=>{bx(w,h,d,0,0,0,mat,col);bx(w+.1,.9,d+.1,0,0,0,M.stone);gable(w,d,h,rh,.6,mat,col,M.tile,0x7d828a);const n=Math.max(2,Math.round(w/3.4));for(let i=0;i<n;i++)for(const s of[-1,1]){const px=(i-(n-1)/2)*w/n;bx(1.9,1.5,.1,px,1.5,s*(d/2+.03),M.glow,0xc3cfd0);bx(.07,1.5,.16,px,1.5,s*(d/2+.03),M.plank,0x5a4a3c);bx(1.9,.07,.16,px,2.2,s*(d/2+.03),M.plank,0x5a4a3c)}});if(name)sign(name,name.length*.8+.6,.9,x,h-.75,z+fz*(d/2+.12),fz>0?0:PI,'#1f3466','#fff');solid(x,z,w,d)};
shed(-545,-119.5,13,8,6,2.6,'巻揚機室',-1);shed(-578,-119.5,13,8,6,2.6,'巻揚機室',-1);
shed(-503,-130,26,11,4.6,2.8,'労務事務所',-1);shed(-503,-176,24,12,5,3,'浴場 更衣室',1);
bx(3,.75,22,-540.6,0,-143,M.stone);for(let z=-154;z<=-132;z+=5.5)bx(.18,3.6,.18,-539.5,0,z,M.plank,0x7a6654);box(4.6,.12,24,-541,3.8,-143,M.tin,0x9a8d82,0,0,-.08);solid(-540.6,-143,3,22);
for(let x=-537;x<-492;x+=4.5)for(const z of[-146,-143])bx(.16,2.9,.16,x,0,z,M.plank,0x7a6654);box(46,.12,2.6,-515,3.15,-145.5,M.tin,0x9a8d82,.28);box(46,.12,2.6,-515,3.15,-143.4,M.tin,0x9a8d82,-.28);
at(-610,0,-140,0,()=>{for(const a of[-6,0,6])for(const b of[-5,5])bx(.5,7,.5,a,0,b,M.steel,0x5e4b42);bx(15,9,13,0,7,0,M.tin,0xb7a89c);gable(15,13,16,3.4,.6,M.tin,0xb7a89c,M.tin,0x8f7f74);for(let i=0;i<4;i++)bx(2,1.6,.1,-5.2+i*3.5,11,6.55,M.glow,0xaab4b2)});sign('三川坑 選炭場',7,1.2,-610,14.6,-133.3,0,'#f5f3ea','#1b1b1b');
beam(V(-578,2,-146),V(-604,11.5,-141),2.2,M.tin,0xa99a8e);bx(5,4.4,6,-578,0,-143,M.tin,0xa99a8e);beam(V(-592,0,-143.4),V(-592,6.4,-143.4),.4,M.steel,0x5e4b42);
// 宮浦坑
for(let s=-9;s<70;s+=3){beam(V(-320.1,slopeY(s)+.62,SZ-s),V(-320.1,slopeY(s+3)+.62,SZ-s-3),.5,M.steel,0x4a4a4c);box(1.3,.08,3.1,-320.1,slopeY(s+1.5)+.95,SZ-s-1.5,M.coal,0x6a6a70,s>0?-Math.atan(SG):0)}
shed(-322,-143,9,9,6.4,2.4,'',1,M.tin,0xa99a8e);shed(-312,-121,13,8,6,2.6,'巻揚機室',-1,M.brick,0xffffff);beam(V(-325,5,-141),V(-346,12.5,-117),2.3,M.tin,0xa99a8e);
at(-350,0,-113,0,()=>{for(const a of[-5,0,5])for(const b of[-4,4])bx(.5,7.4,.5,a,0,b,M.steel,0x5e4b42);bx(13,8,11,0,7.4,0,M.tin,0xb7a89c);gable(13,11,15.4,3,.6,M.tin,0xb7a89c,M.tin,0x8f7f74);for(let i=0;i<3;i++)bx(2,1.6,.1,-4+i*4,11,5.55,M.glow,0xaab4b2)});beam(V(-350,8.5,-107),V(-350,5.2,-82),1.7,M.tin,0xa99a8e);
brickHall(-262,-150,26,12,7,3.6,0,5,M.tin,0x8d8078);sign('汽罐場',3,.9,-262,6,-143.8,0,'#f5f3ea','#1b1b1b');shed(-248,-176,30,11,4.8,2.8,'宮浦坑 繰込場',1);
bx(3,.75,24,-311.6,0,-144.5,M.stone);solid(-311.6,-144.5,3,24);for(let z=-156;z<=-133;z+=5.5)bx(.18,3.6,.18,-310.5,0,z,M.plank,0x7a6654);box(4.6,.12,25,-312,3.8,-144.5,M.tin,0x9a8d82,0,0,-.08);
at(-356,0,-178,0,()=>{bx(7,3.6,1,0,0,0,M.brick);bx(7.6,.3,1.3,0,3.6,0,M.stone);bx(2.6,2.4,.1,0,0,.5,M.plain,0x0c0b0a)});sign('材料降下坑',2.8,.7,-356,3,-177.45,0,'#f5f3ea','#1b1b1b');for(const a of[-.4,.4])bx(.1,.12,40,-356+a,.06,-157,M.steel,0x8c8078);
// 大浦坑(明治のはじめ)と、その前の時代の横穴
brickHall(184,-168,12,9,4.6,2.6,0,3);sign('汽力巻揚機',3.2,.7,184,3.9,-163.35,0,'#f5f3ea','#1b1b1b');
for(const[x,z]of[[134,-182],[134,-166],[134,-150]])at(x,0,z,0,()=>{bx(17,2.6,6,0,0,0,M.plank,0x8f7a64);gable(17,6,2.6,2.4,.8,M.plank,0x8f7a64,M.plank,0xa08a5a);for(let i=0;i<4;i++)bx(1.5,1.5,.1,-6+i*4,.5,3.04,M.glow,0xd8cdb0);solid(x,z,17,6)});
for(const s of[-1,1])bx(.35,3.4,.35,165+s*2.4,0,-142,M.plank,0x8a6d4b);bx(6,.35,.35,165,3.4,-142,M.plank,0x8a6d4b);sign('大浦坑',2.2,.75,165,3.0,-141.7,0,'#b79a6c','#1b1208');
heap(206,-140,9,5);
{const q=new THREE.SphereGeometry(1,28,12,0,PI*2,0,PI/2),p0=q.attributes.position;for(let i=0;i<p0.count;i++){const a=p0.getX(i),b=p0.getZ(i),f=1+.09*Math.sin(a*6+b*4)+.06*Math.sin(b*11);p0.setXYZ(i,a*21*f,p0.getY(i)*10*f,Math.min(b*17*f,7.6))}q.computeVertexNormals();add(q,M.plain,0x7d8a50,mtx(226,-.1,-196));solid(226,-197,40,18);
 at(226,0,-188.2,0,()=>{bx(13,4.6,.8,0,0,0,M.rock,0xc0b09a);bx(8,2,.7,0,4.4,-.1,M.rock,0xb5a58e);bx(1.7,1.55,.12,0,0,.4,M.plain,0x090807);for(const a of[-1,1])cyl(.13,.15,1.7,a*.95,0,.5,M.plank,0x9a7a54,7);box(2.3,.22,.25,0,1.75,.5,M.plank,0x9a7a54);bx(1.4,.1,3,0,0,2,M.plank,0x8a6d4b);for(const[a,b]of[[2.4,1.6],[3,2.3],[2.2,2.6]])add(new THREE.IcosahedronGeometry(.45,0),M.coal,0xffffff,mtx(a,.25,b))})}
[[-560,-140],[-525,-158],[-590,-160],[-500,-150],[-300,-165],[-335,-158],[-270,-168],[-365,-160],[-130,-146],[-66,-146],[-20,-176],[150,-146],[180,-146],[214,-170]].forEach(p=>lampPost(...p));

/* ---------- 炭鉱町 ---------- */
const woods=[0xa58d74,0x8f7a64,0xb29a80,0x7f6c59], cloths=[0xf4f1e8,0x9fb4cf,0xd8b4a8,0x40588c,0xe8dcae,0xb84a3c,0xffffff];
function tenement(x,z){at(x,0,z,0,()=>{const wc=woods[rnd()*4|0],w=23,d=6.4;bx(w,2.9,d,0,0,0,M.plank,wc);gable(w,d,2.9,1.9,.7,M.plain,0xd9d0bd,M.tile,[0x7f858d,0x8f949a,0x757a83][rnd()*3|0]);
  for(let i=0;i<5;i++){const px=(i-2)*4.6;bx(1.5,1.9,.1,px-1.1,.25,d/2+.03,M.plank,0x6d5745);bx(1.9,1.2,.1,px+.95,.95,d/2+.03,M.glow,0xe9e2cf);bx(.06,1.2,.14,px+.95,.95,d/2+.04,M.plank,0x55432f);bx(1.9,.05,.14,px+.95,1.5,d/2+.04,M.plank,0x55432f);bx(1.6,1,.1,px,1.1,-d/2-.03,M.glow,0xe4ddc9);
    if(rnd()<.5)cyl(.32,.26,.75,px-2.1,0,d/2+.5,M.plank,0x8a6d4b,9);if(rnd()<.4)bx(.8,.5,.5,px+.9,0,d/2+.5,M.plank,0xa98a62)}
  box(w,.08,1.1,0,2.5,d/2+.6,M.tile,0x888d94,.25);
  if(rnd()<.8){const x0=rr(-9,2),n=5+(rnd()*4|0);for(const e of[0,1])bx(.07,2.3,.07,x0+e*(n*.95+.3),0,d/2+3.4,M.plank,0x9a8358);bx(n*.95+.6,.06,.06,x0+n*.475+.15,2.1,d/2+3.4,M.plank,0xbfa66a);for(let i=0;i<n;i++)bx(.7,rr(.7,1.15),.03,x0+.6+i*.95,1.02,d/2+3.4,M.plain,cloths[rnd()*7|0])}
  });solid(x,z,23,6.4)}
const skip=(k,z)=>(k==5&&z<60)||((k==6||k==7)&&z>48&&z<114)||(k>=8&&z>108&&z<176)||(k>=8&&z<20);
for(let k=0;k<10;k++){for(let z=56;z<200;z+=16)if(!skip(k,z)&&!(k>7&&z>180))tenement(rowX(k),z);for(const z of[6,-10,-26])if(!skip(k,z)&&k>0)tenement(rowX(k),z)}
const shops=[['酒','酒屋'],['米','米穀店'],['呉服','呉服店'],['魚','鮮魚店'],['菓子','菓子店'],['豆腐','豆腐店'],['理髪','理髪店'],['下駄','履物店'],['食堂','大衆食堂'],['写真','写真館'],['薬','薬局'],['八百屋','青果店'],['時計','時計店'],['書籍','書店'],['荒物','荒物店'],['うどん','うどん屋'],['傘','雨具店'],['茶','茶舗'],['売店','鉱業所売店'],['映画','映画館']];
let si=0;for(let k=0;k<5;k++)for(const s of[1,-1])for(const o of[5.75,-5.75]){const sh=shops[si++],x=rowX(k)+o,z=30+s*9.6,tall=si%3!=0||sh[0]=='映画',h=tall?5.6:3.4;
  at(x,0,z,s>0?PI:0,()=>{bx(10.6,h,7.4,0,0,0,M.plank,woods[si%4]);gable(10.6,7.4,h,2,.6,M.plain,0xe2d9c6,M.tile,0x858a92);bx(8.6,2.3,.1,0,.2,3.73,M.glow,0xead9b4);for(let i=0;i<5;i++)bx(.1,2.4,.16,-4.3+i*2.15,.1,3.76,M.plank,0x4c3a2a);
    box(10.4,.1,1.7,0,2.95,4.4,M.tile,0x8c9097,.3);const nc=[0x24407c,0xb03a2c,0x3c6b4c,0x6a3550][si%4];for(let i=0;i<4;i++)bx(1.02,.85,.03,-1.6+i*1.07,1.85,4.1,M.plain,nc);
    if(tall)for(const e of[-1,1]){bx(3,1.3,.1,e*2.5,3.6,3.73,M.glow,0xeadfc6);for(let i=0;i<4;i++)bx(.06,1.3,.14,e*2.5-1.1+i*.73,3.6,3.75,M.plank,0x4c3a2a)}
    for(let i=0;i<4;i++){const gx=rr(-4,4);bx(.8,.5,.55,gx,0,4.5,M.plank,0xb59468);bx(.7,.16,.45,gx,.5,4.5,M.plain,[0xd87c2c,0xc83a2c,0x8aa04a,0xe8d9a0,0x7a5a8a][rnd()*5|0])}
    cyl(.2,.2,.5,4.7,2.1,4.3,M.glow,0xff8a5a,10)});
  sign(sh[1],4.6,.9,x,tall?3.35:3.5,z-s*(tall?4.0:4.15),s>0?PI:0,si%2?'#1f3466':'#f3efe2',si%2?'#fff':'#1c1c1c');sign(sh[0],.7,sh[0].length*.75+.3,x+5,4.3,z-s*4.6,PI/2,'#b5301f','#fff',true);solid(x,z,10.6,7.4);if(o>0)lamp(x,2.6,z-s*5,0xffa860,1.1)}
// 共同浴場・広場の櫓・学校・港倶楽部
at(rowX(5),0,43,PI,()=>{bx(22,4.6,12,0,0,0,M.plain,0xd9d2c0);bx(22.1,1.6,12.1,0,0,0,M.plank,0x7f6c59);gable(22,12,4.6,3.2,.9,M.plain,0xe4dcc9,M.tile,0x7d828a);bx(6,.1,3.4,0,3.4,7.4,M.tile,0x7d828a);for(const e of[-1,1])bx(.24,3.4,.24,e*2.7,0,8.8,M.plank,0x5a4636);for(let i=0;i<4;i++)bx(1.2,1.1,.04,-1.9+i*1.27,1.9,6.2,M.plain,0x24407c);for(const e of[-1,1])bx(4,1.6,.1,e*7,2,6.04,M.glow,0xe8e2cf);bx(8,1.6,4,0,7.2,0,M.plain,0xe4dcc9)});solid(rowX(5),43,22,12);sign('共同浴場',4.4,1,rowX(5),3.95,34.1,PI,'#24407c','#fff');chimney(-226,52,19,.75);lamp(rowX(5),3,33,0xffb060,1.3);
const SQ=V(-279,0,82);
at(SQ.x,0,SQ.z,0,()=>{bx(5,.3,5,0,3,0,M.plank,0xb59468);for(const a of[-1,1])for(const b of[-1,1]){bx(.26,6.6,.26,a*2.2,0,b*2.2,M.plank,0x9a7a54)}for(const a of[-1,1]){bx(4.6,.7,.1,0,3.3,a*2.3,M.plain,0xc63a2a);bx(.1,.7,4.6,a*2.3,3.3,0,M.plain,0xf6f2ea)}bx(5.4,.2,5.4,0,6.4,0,M.plank,0x8a6d4b);at(0,0,0,0,()=>gable(5,5,6.5,1.5,.5,M.plank,0xb59468,M.plank,0x7a6048));add(new THREE.CylinderGeometry(.7,.7,1.1,16),M.plank,0xa8412c,mtx(0,4.3,0,0,0,PI/2));bx(1.2,.5,.8,0,3.3,0,M.plank,0x6a5238)});solid(SQ.x,SQ.z,5,5);lamp(SQ.x,5.6,SQ.z,0xff9a50,2.6);
for(let i=0;i<10;i++){const a=i/10*PI*2,e=V(SQ.x+Math.cos(a)*24,5,SQ.z+Math.sin(a)*24),s=V(SQ.x,7.4,SQ.z);cyl(.08,.1,5.2,e.x,0,e.z,M.plank,0x8a6d4b,6);beam(s,e,.03,M.steel,0x333333);for(let j=1;j<9;j++){const f=j/9,p=s.clone().lerp(e,f);p.y-=Math.sin(f*PI)*.9;add(new THREE.SphereGeometry(.26,8,6),M.glow,j%2?0xff7a55:0xffead0,new THREE.Matrix4().makeScale(1,1.3,1).setPosition(p.x,p.y-.4,p.z))}if(i%3==0)lamp(SQ.x+Math.cos(a)*14,4.6,SQ.z+Math.sin(a)*14,0xff8a48,1.5)}
for(let i=0;i<5;i++){const x=-304+i*4.4;at(x,0,108,PI,()=>{bx(3.4,.9,1.8,0,0,0,M.plank,0xb59468);for(const a of[-1,1])for(const b of[-1,1])bx(.08,2.5,.08,a*1.6,0,b*.9,M.plank,0x8a6d4b);box(3.9,.08,2.7,0,2.6,.1,M.plain,[0xc63a2a,0xf4efe2,0x24407c,0xe0b040,0x3c7a5c][i],.12)});solid(x,108,3.4,1.8)}
at(-339,0,164,PI,()=>{bx(50,6.6,9,0,0,0,M.plank,0xa89379);gable(50,9,6.6,2.8,.8,M.plank,0xa89379,M.tile,0x80858d);for(let f=0;f<2;f++)for(let i=0;i<13;i++){bx(2.6,1.5,.1,-22.8+i*3.8,1.1+f*3.1,4.55,M.glow,0xc9d3d3);bx(.06,1.5,.14,-22.8+i*3.8,1.1+f*3.1,4.56,M.plain,0xf0efe6);bx(2.6,.06,.14,-22.8+i*3.8,1.8+f*3.1,4.56,M.plain,0xf0efe6)}bx(5,3.4,2.4,0,0,5.4,M.plank,0x8f7a64)});solid(-339,164,50,9);sign('小学校',2.6,.8,-339,3.0,157.3,PI,'#f3efe2','#1c1c1c');
at(-352,0,2,0,()=>{const W=0xf1ebdc,B=0x4a3527;bx(26,4,14,0,0,0,M.brick);bx(26,4,14,0,4,0,M.plain,W);gable(26,14,8,5,.8,M.plain,W,M.tile,0x6e4a42);for(const s of[-1,1]){for(let i=0;i<14;i++)bx(.22,4,.12,-12.9+i*1.985,4,s*7.03,M.plank,B);for(const y of[4,6,7.8])bx(26,.22,.12,0,y,s*7.04,M.plank,B);for(let i=0;i<6;i++){bx(1.5,1.6,.1,-10+i*4,1.3,s*7.04,M.glow,0xcfd6d4);bx(1.5,1.4,.1,-10+i*4,4.9,s*7.06,M.glow,0xcfd6d4)}}
  at(8,0,7,0,()=>{bx(6,8,4,0,0,0,M.plain,W);at(0,0,0,PI/2,()=>gable(4,6,8,3.6,.5,M.plain,W,M.tile,0x6e4a42));bx(2,1.7,.1,0,5,2.03,M.glow,0xcfd6d4);bx(2,2.4,.1,0,0,2.03,M.plank,B);for(const y of[4,7.8])bx(6,.22,.1,0,y,2.04,M.plank,B)});for(const x of[-9,2])bx(1.2,4,1.2,x,11,-2,M.brick)});solid(-352,4,26,18);lamp(-344,3,13,0xffc070,1.2);
for(let k=0;k<9;k++){lampPost(streetX(k)+3.4,24.6);if(k%2==0)for(const z of[80,128,176])lampPost(streetX(k)+3.2,z);else lampPost(streetX(k)+3.2,-18)}
for(let k=0;k<12;k++){const x=-60-k*28;cyl(.12,.16,8,x,0,35.6,M.plank,0x5d4b3b,7);bx(.1,.12,2,x,7.2,35.6,M.plank,0x5d4b3b);if(k<11)for(const o of[-.8,.8]){beam(V(x,7.4,35.6+o),V(x-14,6.9,35.6+o),.03,M.steel,0x222222);beam(V(x-14,6.9,35.6+o),V(x-28,7.4,35.6+o),.03,M.steel,0x222222)}}

/* ---------- 三池港 ---------- */
const quay=(x0,z0,x1,z1)=>{const h=z0==z1,L=h?x1-x0:z1-z0;bx(h?L:1.6,11.2,h?1.6:L,(x0+x1)/2,-11,(z0+z1)/2,M.stone)};
quay(-600,-60.5,-399,-60.5);quay(-600,60.5,-399,60.5);quay(-399.5,-60,-399.5,60);quay(-600.5,-61,-600.5,-11);quay(-600.5,11,-600.5,61);quay(-640,-10.8,-600,-10.8);quay(-640,10.8,-600,10.8);quay(-640.5,-200,-640.5,-10);quay(-640.5,10,-640.5,240);
for(let x=-590;x<-402;x+=18)for(const z of[-61,61])cyl(.35,.45,.8,x,.2,z,M.steel,0x3a3a3c,10);
for(const s of[-1,1]){bx(5,5,5,-622,0,s*18,M.brick);at(-622,0,s*18,0,()=>gable(5,5,5,1.8,.5,M.brick,0xffffff,M.tile,0x808890));solid(-622,s*18,5,5);lamp(-618,5,s*13.5,0xffd08a,1.2);lampPost(-590,s*66);bx(460,5.5,5,-870,-7.4,s*42,M.stone);bx(2.4,6,2.4,-1098,-2,s*42,M.plain,s>0?0xc83a2c:0xf2f2ee);lamp(-1098,5,s*42,s>0?0xff6040:0x80ffb0,.8)}
[[-560,-66],[-530,-66],[-440,-66],[-420,66],[-480,66],[-540,66],[-392,20],[-392,-30]].forEach(p=>lampPost(...p));
for(const x of[-580,-548,-420])at(x,0,82,0,()=>{bx(24,6,16,0,0,0,M.tin,0xc4b2a2);gable(24,16,6,3.6,.6,M.tin,0xc4b2a2,M.tin,0x94837a);bx(5,4.4,.1,0,0,-8.05,M.plank,0x6a5646);solid(x,82,24,16)});sign('三池港',5,1.6,-420,5,73.8,PI,'#1f3466','#fff');
at(-384,0,-44,0,()=>{bx(13,4.2,9,0,0,0,M.plank,0xb9ab94);gable(13,9,4.2,2.6,.6,M.plank,0xb9ab94,M.tile,0x80858d);for(const e of[-1,1])bx(2,1.6,.1,e*4,1.4,4.53,M.glow,0xcfd6d4)});solid(-384,-44,13,9);sign('税関支署',3.2,.8,-384,3.6,-39.35,0,'#f3efe2','#1c1c1c');
function loader(x){at(x,0,-64,0,()=>{const C=0x56606a;for(const a of[-1,1])for(const b of[-1,1]){bx(.6,15,.6,a*4,0,b*2.6,M.steel,C);}
  for(const y of[5,10,15]){for(const b of[-1,1])bx(8.6,.35,.35,0,y,b*2.6,M.steel,C);for(const a of[-1,1])bx(.35,.35,5.6,a*4,y,0,M.steel,C)}for(const b of[-1,1]){beam(V(-4,5,b*2.6),V(4,10,b*2.6),.2,M.steel,C);beam(V(4,5,b*2.6),V(-4,10,b*2.6),.2,M.steel,C);beam(V(-4,10,b*2.6),V(4,15,b*2.6),.2,M.steel,C);beam(V(4,10,b*2.6),V(-4,15,b*2.6),.2,M.steel,C)}
  bx(5,3.4,4,0,15,0,M.tin,0x9aa0a4);at(0,0,0,0,()=>gable(5,4,18.4,1.2,.4,M.tin,0x9aa0a4,M.tin,0x7c8286));for(const b of[-1,1])bx(1.2,1.2,.1,b*1.4,16.2,2.05,M.glow,0xbfc8c8);
  for(const a of[-1,1]){beam(V(a*1.2,14.4,-12),V(a*1.2,12.2,13),.34,M.steel,C);beam(V(a*1.2,19.5,0),V(a*1.2,12.6,12),.12,M.steel,C);beam(V(a*1.2,19.5,0),V(a*1.2,14.5,-11),.12,M.steel,C)}for(let i=0;i<9;i++){const f=i/8;beam(V(-1.2,lerp(14.4,12.2,f),lerp(-12,13,f)),V(1.2,lerp(14.4,12.2,f),lerp(-12,13,f)),.2,M.steel,C)}
  box(2,.14,24,0,13.5,.5,M.coal,0x777777,.088);box(1.8,1.6,1.8,0,11.6,12,M.steel,0x3c444c);for(const a of[-1,1])bx(3,.8,5.6,a*4,0,0,M.steel,0x3c444c);beam(V(0,.8,-9),V(0,14,-11.5),1.4,M.steel,0x46505a)});solid(x,-64,9,5.6);lamp(x,11,-54,0xffe0a0,1.6)}
loader(-510);loader(-470);
// 干潟
for(const s of[-1,1]){const q=new THREE.PlaneGeometry(420,620,30,30),p=q.attributes.position;q.rotateX(-PI/2);for(let i=0;i<p.count;i++){const x=p.getX(i)-851,z=p.getZ(i)+s*355;p.setXYZ(i,x,-4.1+(x+640)*.0095+.35*Math.sin(x*.09+z*.03)+.25*Math.sin(z*.11),z)}q.computeVertexNormals();const m=new THREE.Mesh(q,new THREE.MeshStandardMaterial({color:0x7a6d5e,roughness:.38}));m.receiveShadow=true;scene.add(m)}

/* ---------- 地下264mの坑道 ---------- */
const lining=tex(256,512,(c,w,h)=>{c.fillStyle='#8a5a48';c.fillRect(0,0,w,h);for(let y=0;y<64;y++)for(let x=-1;x<16;x++){const v=rr(-14,14);c.fillStyle=`rgb(${128+v|0},${76+v|0},${60+v|0})`;c.fillRect(x*16+(y%2)*8,y*8,15,7)}c.fillStyle='#3a3632';c.fillRect(0,0,w,22)},1);lining.repeat.set(6,66);
for(const x of[0,100]){const m=new THREE.Mesh(new THREE.CylinderGeometry(3,3,-DEEP-4,28,1,true),new THREE.MeshStandardMaterial({map:lining,side:THREE.BackSide,roughness:.9}));m.position.set(x,(DEEP+4)/2,0);scene.add(m);for(let y=-20;y>DEEP+6;y-=20){at(x,y,0,0,()=>bx(.2,.2,.2,-2.8,0,0,M.deepglow,0xfff0d0));lamp(x-2.4,y,0,0xffc070,.5)}for(const z of[-2.3,0,2.3])bx(.1,-DEEP,.1,x-1.3,DEEP,z,M.steel,0x55443a)}
const pane=(pts,mat,col)=>{const[a,b,c,d]=pts;for(const t of[[a,b,c],[a,c,d]]){const q=new THREE.BufferGeometry().setFromPoints(t);const n=t.flatMap(p=>{const e=Math.abs(b.y-a.y)<.01&&Math.abs(c.y-b.y)<.01;return e?[p.x,p.z]:[p.x+p.z,p.y]});q.setAttribute('uv',new THREE.Float32BufferAttribute(n,2));q.computeVertexNormals();add(q,mat,col)}};
at(0,DEEP,0,0,()=>{const H=4.2,W=3,wz=(x0,x1,h,w,mat,col)=>{pane([V(x0,0,-w),V(x1,0,-w),V(x1,h,-w),V(x0,h,-w)],mat,col);pane([V(x1,0,w),V(x0,0,w),V(x0,h,w),V(x1,h,w)],mat,col)},fl=(x0,x1,z0,z1,y,up,mat,col)=>pane(up?[V(x0,y,z1),V(x1,y,z1),V(x1,y,z0),V(x0,y,z0)]:[V(x0,y,z0),V(x1,y,z0),V(x1,y,z1),V(x0,y,z1)],mat,col);
  for(let x=-14;x<200;x+=2){const b=x<16||(x>80&&x<118);wz(x,x+2,H,W,b?M.brick:M.rock,b?0xc0a090:0xb0a494);fl(x,x+2,-W,W,0,true,M.rock,0x8a7e70);if(!((x>=-2&&x<2)||(x>=98&&x<102)))fl(x,x+2,-W,W,H,false,b?M.brick:M.rock,0x9a8e80)}
  pane([V(-14,0,W),V(-14,0,-W),V(-14,H,-W),V(-14,H,W)],M.rock,0xb0a494);
  for(let x=20;x<200;x+=3.2){if(x>80&&x<118)continue;for(const s of[-1,1])cyl(.15,.17,3.9,x,0,s*2.6,M.plank,0xa88560,7);add(new THREE.CylinderGeometry(.17,.17,5.6,7),M.plank,0xb08d63,mtx(x,4,0,PI/2))}
  for(const o of[-1.1,1.1])for(const r of[-.35,.35])bx(212,.1,.07,92,.06,o+r,M.steel,0x9a948c);for(let x=-12;x<200;x+=1.1)bx(.2,.07,4.2,x,0,0,M.plank,0x4c3c2e);
  for(let x=-8;x<200;x+=12){bx(.22,.22,.22,x,3.7,1.9,M.deepglow,0xfff0d0);lamp(x,DEEP+3.5,1.6,0xffc070,1)}
  // 切羽
  const h=2.7,x0=200,x1=206.5;for(let z=-60;z<60;z+=3){fl(x0,x1,z,z+3,0,true,M.coal,0x8a8480);fl(x0,x1,z,z+3,h,false,M.rock,0x9a8e80);const j=.5*Math.sin(z*1.7),k=.5*Math.sin((z+3)*1.7);pane([V(x1+j,0,z),V(x1+k,0,z+3),V(x1+k,h,z+3),V(x1+j,h,z)],M.coal,0xd8d8e2);if(Math.abs(z+1.5)>3)pane([V(x0,0,z+3),V(x0,0,z),V(x0,h,z),V(x0,h,z+3)],M.rock,0x9a8e80);if(Math.abs(z)>4)for(const x of[201.4,203.6]){cyl(.13,.15,2.55,x,0,z,M.plank,0xb08d63,7);bx(1.2,.14,.22,x,2.5,z,M.plank,0xa07c52)}if(Math.abs(z%9)<.1){bx(.2,.2,.2,200.4,2.3,z,M.deepglow,0xfff0d0);lamp(201,DEEP+2.2,z,0xffc070,1.1)}}
  pane([V(200,2.7,-3),V(200,2.7,3),V(200,4.2,3),V(200,4.2,-3)].reverse(),M.rock,0x9a8e80);
  pane([V(x0,0,-60),V(x1+1,0,-60),V(x1+1,h,-60),V(x0,h,-60)],M.rock,0x9a8e80);pane([V(x1+1,0,60),V(x0,0,60),V(x0,h,60),V(x1+1,h,60)],M.rock,0x9a8e80);
  for(let i=0;i<24;i++){const z=rr(-55,55);if(Math.abs(z)>4)add(new THREE.IcosahedronGeometry(rr(.2,.6),0),M.coal,0xb0b0ba,mtx(rr(205.2,206.3),.2,z))}
  for(const z of[-31.5,31.5]){bx(.9,.35,52,204.6,.1,z,M.steel,0x5c5c60);bx(.7,.2,52,204.6,.4,z,M.coal,0x9a9aa2)}
});
// 断面で見るときの地層
const strata=new THREE.Mesh(new THREE.PlaneGeometry(1100,330),new THREE.MeshBasicMaterial({map:tex(1024,512,(c,w,h)=>{const col=['#8a6f4e','#9c8462','#7d6b58','#8f8270','#6f655c','#857868','#665f58','#7a6f66','#5d5752'];let y=0;for(let i=0;i<9;i++){const t=h/9+rr(-12,12);c.fillStyle=col[i];c.beginPath();c.moveTo(0,y-12);for(let x=0;x<=w;x+=16)c.lineTo(x,y+7*Math.sin(x*.009+i)+x*.012-8);c.lineTo(w,h);c.lineTo(0,h);c.fill();y+=t}c.fillStyle='#17171a';c.beginPath();const b=h*.797;c.moveTo(0,b-4);for(let x=0;x<=w;x+=16)c.lineTo(x,b+2*Math.sin(x*.02));for(let x=w;x>=0;x-=16)c.lineTo(x,b+13+2*Math.sin(x*.02));c.fill();speck(c,w,h,9000,.1)})}));strata.position.set(90,-165.05,-64);strata.visible=false;scene.add(strata);
flush();
