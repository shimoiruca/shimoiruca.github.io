'use strict';
/* 頂点カラーの部品をひとつのメッシュにまとめるビルダー */
const V3=THREE.Vector3,M4=THREE.Matrix4,_c=new THREE.Color();
const BASE={
  box:new THREE.BoxGeometry(1,1,1).toNonIndexed(),
  cyl:new THREE.CylinderGeometry(1,1,1,14).toNonIndexed(),
  cyl8:new THREE.CylinderGeometry(1,1,1,7).toNonIndexed(),
  cone:new THREE.ConeGeometry(1,1,8).toNonIndexed(),
  ball:new THREE.SphereGeometry(1,18,12).toNonIndexed(),
  ico:new THREE.IcosahedronGeometry(1,1)
};
class Geo{
  constructor(){this.p=[];this.n=[];this.c=[];this.m=new M4();this.t=new M4();this.e=new THREE.Euler();this.q=new THREE.Quaternion()}
  at(m){this.m.copy(m);return this}
  add(g,x,y,z,sx,sy,sz,col,rx=0,ry=0,rz=0,fn){
    this.t.compose(new V3(x,y,z),this.q.setFromEuler(this.e.set(rx,ry,rz)),new V3(sx,sy,sz)).premultiply(this.m);
    const e=this.t.elements,P=g.attributes.position.array,N=g.attributes.normal.array;_c.set(col);let r=_c.r,gg=_c.g,b=_c.b;
    const nm=new THREE.Matrix3().getNormalMatrix(this.t).elements;
    for(let i=0;i<P.length;i+=3){const a=P[i],d=P[i+1],f=P[i+2];
      this.p.push(e[0]*a+e[4]*d+e[8]*f+e[12],e[1]*a+e[5]*d+e[9]*f+e[13],e[2]*a+e[6]*d+e[10]*f+e[14]);
      const u=N[i],v=N[i+1],w=N[i+2];let X=nm[0]*u+nm[3]*v+nm[6]*w,Y=nm[1]*u+nm[4]*v+nm[7]*w,Z=nm[2]*u+nm[5]*v+nm[8]*w;const l=Math.hypot(X,Y,Z)||1;
      this.n.push(X/l,Y/l,Z/l);const k=fn?fn(a,d,f):1;this.c.push(r*k,gg*k,b*k)}
    return this}
  box(w,h,d,x,y,z,c,rx,ry,rz){return this.add(BASE.box,x,y,z,w,h,d,c,rx,ry,rz)}
  cyl(r,h,x,y,z,c,rx,ry,rz,r2){return this.add(BASE.cyl,x,y,z,r,h,r2||r,c,rx,ry,rz)}
  rod(a,b,r,c,g){const d=new V3().subVectors(b,a),l=d.length(),q=new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize()),e=new THREE.Euler().setFromQuaternion(q);
    return this.add(g||BASE.cyl8,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,l,r,c,e.x,e.y,e.z)}
  quad(a,b,c,d,col,k=[1,1,1,1]){const n=new V3().crossVectors(new V3().subVectors(b,a),new V3().subVectors(c,a)).normalize();_c.set(col);
    for(const[q,w]of[[a,0],[b,1],[c,2],[a,0],[c,2],[d,3]]){this.p.push(q.x,q.y,q.z);this.n.push(n.x,n.y,n.z);this.c.push(_c.r*k[w],_c.g*k[w],_c.b*k[w])}}
  build(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));this.p=this.n=this.c=null;return g}
  get empty(){return!this.p.length}
}
/* s,d,y の地点に進行方向を +z, 左を +x とする行列 */
const _p={x:0,z:0};
function frame(s,d,y){pos(s,d,_p);const h=at(TR.h,s);return new M4().makeBasis(new V3(Math.cos(h),0,-Math.sin(h)),new V3(0,1,0),new V3(Math.sin(h),0,Math.cos(h))).setPosition(_p.x,y,_p.z)}
const wp=(s,d,y)=>{pos(s,d,_p);return new V3(_p.x,railY(s)+y,_p.z)};
function canvasTex(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}

const CH=300,NCH=Math.ceil((ROUTE.end-ROUTE.s0)/CH);
const W={chunks:[],smoke:[],cross:[],sig:[],mats:{},gridS:[],gridY:null,cols:[]};
{const c=[0,3,6,9,12,16,21,27,34,43,54,68,85,106,132,165,205,255,320,400,500,630,800,1000];W.cols=[...c.slice(1).reverse().map(v=>-v),...c]}
const chunkOf=s=>clamp(Math.floor((s-ROUTE.s0)/CH),0,NCH-1);

/* メッシュ上の実際の地面高さ(絶対値) */
function gridY(s,d){const S=W.gridS,C=W.cols,nc=C.length;let a=0,b=S.length-1;while(b-a>1){const m=a+b>>1;S[m]<=s?a=m:b=m}
  let j=0;while(j<nc-2&&C[j+1]<=d)j++;const u=clamp((s-S[a])/(S[b]-S[a]),0,1),v=clamp((d-C[j])/(C[j+1]-C[j]),0,1),Y=W.gridY;
  return lerp(lerp(Y[a*nc+j],Y[a*nc+j+1],v),lerp(Y[b*nc+j],Y[b*nc+j+1],v),u)}

async function buildWorld(scene,tick){
  const M=W.mats;
  for(const x of W.extra||[]){scene.remove(x);x.traverse(o=>o.geometry&&!o.isSprite&&o.geometry.dispose())}W.extra=[];W.trees=[];W.lineMap=null;W.scene=scene;
  for(const c of W.chunks){scene.remove(c.g);c.g.traverse(o=>{if(o.geometry&&!o.isSprite)o.geometry.dispose();if(o.isInstancedMesh)o.dispose()})}
  Object.assign(W,{chunks:[],smoke:[],cross:[],sig:[],torch:[],mist:[],anim:[],neon:[],bld:new Map(),gridS:[]});
  const grit=canvasTex(256,256,(g,w)=>{const im=g.createImageData(w,w);for(let i=0;i<w*w;i++){const x=i%w,y=i/w|0;let q=0;for(const[f,a]of[[8,.3],[32,.35],[128,.35]]){const u=x/w*f,v=y/w*f,i0=u|0,j0=v|0,p=u-i0,r=v-j0,H=(m,n)=>hash(m%f+f*9,n%f+f*5);q+=a*lerp(lerp(H(i0,j0),H(i0+1,j0),p),lerp(H(i0,j0+1),H(i0+1,j0+1),p),r)}const k=165+q*90;im.data.set([k,k,k,255],i*4)}g.putImageData(im,0,0)},1);
  const stone=canvasTex(256,256,(g,w)=>{g.fillStyle='#6b6560';g.fillRect(0,0,w,w);const r=rng(4);for(let i=0;i<2600;i++){const k=70+r()*120|0,x=r()*w,y=r()*w,a=2+r()*4;g.fillStyle=`rgb(${k+8},${k+3},${k-4})`;g.beginPath();g.ellipse(x,y,a,a*.7,r()*3,0,7);g.fill();g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x-a*.6,y+a*.5,a*1.2,1)}},1);
  M.ground=M.ground||new THREE.MeshLambertMaterial({vertexColors:true,map:grit});
  M.ballast=M.ballast||new THREE.MeshLambertMaterial({vertexColors:true,map:stone});
  M.prop=M.prop||new THREE.MeshLambertMaterial({vertexColors:true});
  M.leaf=M.leaf||new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  M.rail=M.rail||new THREE.MeshStandardMaterial({color:0x9a8f86,metalness:.75,roughness:.38});
  M.lit=M.lit||new THREE.MeshBasicMaterial({vertexColors:true});
  M.tube=M.tube||new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  M.wire=M.wire||new THREE.LineBasicMaterial({color:0x2b2a28});
  M.water=M.water||mkWater({deep:'#16434f',shallow:'#4d7f7a',bank:'#7c8a8c',str:.62,clear:.55,bankK:.35});
  M.mud=M.mud||mkWater({deep:'#3c4426',shallow:'#7c7746',bank:'#2c4a1e',str:.52,flow:.03,clear:.5});
  M.lake=M.lake||mkWater({deep:'#0f5a5e',shallow:'#5fae9a',bank:'#35552a',str:.52,clear:.72});
  const glow=canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
  const puff=canvasTex(128,128,(g)=>{const r=rng(8);for(let i=0;i<46;i++){const a=r()*7,q=r()*34,x=64+Math.cos(a)*q,y=64+Math.sin(a)*q,R=12+r()*16,d=g.createRadialGradient(x,y,0,x,y,R);d.addColorStop(0,'rgba(255,255,255,.17)');d.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=d;g.fillRect(0,0,128,128)}});
  W.glow=W.glow||glow;W.puff=W.puff||puff;

  for(let i=0;i<NCH;i++){const g=new THREE.Group();g.visible=false;scene.add(g);W.chunks.push({g,near:new THREE.Group(),B:new Geo(),L:new Geo(),lines:[],inst:{}});g.add(W.chunks[i].near)}
  const C=s=>W.chunks[chunkOf(s)];

  /* ── 地形 ── */
  const S=W.gridS;for(let s=ROUTE.s0;s<=ROUTE.end;s+=10){S.push(s)}
  for(const[a,b]of ROUTE.tunnels)S.push(a-.3,b+.3);S.sort((a,b)=>a-b);
  const cols=W.cols,nc=cols.length,nr=S.length,P=new Float32Array(nr*nc*3),N=new Float32Array(nr*nc*3),K=new Float32Array(nr*nc*3),U=new Float32Array(nr*nc*2);W.gridY=new Float32Array(nr*nc);
  for(let i=0;i<nr;i++){const y0=railY(S[i]);for(let j=0;j<nc;j++){const q=i*nc+j;pos(S[i],cols[j],_p);const y=y0+groundRel(S[i],cols[j]);P[q*3]=_p.x;P[q*3+1]=y;P[q*3+2]=_p.z;W.gridY[q]=y;}
    let L=0;for(let j=1;j<nc;j++){const q=i*nc+j;L+=Math.hypot(cols[j]-cols[j-1],P[q*3+1]-P[q*3-2]);U[q*2]=L;}const L0=U[(i*nc+(nc>>1))*2];for(let j=0;j<nc;j++){const q=(i*nc+j)*2;U[q]=(U[q]-L0)/9;U[q+1]=S[i]/9}
    if(i%200==0){tick(.05+.3*i/nr,'地形を造成しています');await 0;await new Promise(r=>setTimeout(r))}}
  const grass=new THREE.Color('#5f7a3a'),grass2=new THREE.Color('#8a8f4c'),rock=new THREE.Color('#857d74'),rock2=new THREE.Color('#5e5853'),snow=new THREE.Color('#f3f6fa'),jg=new THREE.Color('#42692a'),jg2=new THREE.Color('#6c8a36'),mud=new THREE.Color('#6a4b30'),sand=new THREE.Color('#a39468'),con=new THREE.Color('#96938f'),con2=new THREE.Color('#77736e'),grav=new THREE.Color('#857a6c'),pv1=new THREE.Color('#a9a8a4'),pv2=new THREE.Color('#8c8b88'),yg1=new THREE.Color('#6f9440'),yg2=new THREE.Color('#96ad52'),yg3=new THREE.Color('#a3b06a'),yg4=new THREE.Color('#a9a08c'),ds1=new THREE.Color('#c8a878'),ds2=new THREE.Color('#b58b5c'),ds3=new THREE.Color('#b0714a'),ds4=new THREE.Color('#b8a868'),ds5=new THREE.Color('#a9593a'),au1=new THREE.Color('#7d7a3a'),au2=new THREE.Color('#a8793a'),au3=new THREE.Color('#9a4a28'),rk1=new THREE.Color('#a89c8e'),rk2=new THREE.Color('#857b70'),q4=new THREE.Color(),q5=new THREE.Color(),q1=new THREE.Color(),q2=new THREE.Color(),q3=new THREE.Color();
  for(let i=0;i<nr;i++)for(let j=0;j<nc;j++){const q=i*nc+j,a=Math.max(0,i-1)*nc+j,b=Math.min(nr-1,i+1)*nc+j,l=i*nc+Math.max(0,j-1),r=i*nc+Math.min(nc-1,j+1);
    const ax=P[b*3]-P[a*3],ay=P[b*3+1]-P[a*3+1],az=P[b*3+2]-P[a*3+2],bx=P[r*3]-P[l*3],by=P[r*3+1]-P[l*3+1],bz=P[r*3+2]-P[l*3+2];
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const L=Math.hypot(nx,ny,nz)||1;nx/=L;ny/=L;nz/=L;N.set([nx,ny,nz],q*3);
    const x=P[q*3],z=P[q*3+2],rel=P[q*3+1]-railY(S[i]),w=zoneW(S[i]),n=fbm(x/60,z/60,3),m=noise(x/11,z/11);
    q1.copy(grass).lerp(grass2,clamp(n*1.6-.4,0,1));const st=smooth(.86,.66,ny+(m-.5)*.16);q2.copy(rock).lerp(rock2,m);q1.lerp(q2,st);
    q1.lerp(snow,smooth(95,150,rel+(n-.5)*90)*smooth(.42,.68,ny));
    q2.copy(jg).lerp(jg2,clamp(n*1.8-.5,0,1)).lerp(mud,smooth(.6,.8,m)*.6);if(ROUTE.ruin)q2.lerp(sand,ruinMask(S[i],cols[j])*(1-smooth(20,120,Math.abs(cols[j])))*(.35+.5*n));
    q3.copy(con).lerp(con2,clamp(n*2-.6,0,1)).lerp(grass2,smooth(.6,.72,n)*.4);
    if(w[3]>0&&isY()){q4.copy(yg1).lerp(yg2,clamp(n*2-.5,0,1));const al=smooth(8200,8600,S[i])*(1-smooth(9050,9450,S[i]));q4.lerp(yg3,al*.7);const dr=Math.abs(cols[j]-riv(S[i]))-rivW(S[i]);q4.lerp(yg4,rivOn(S[i])*(1-smooth(2,9,dr)));if(S[i]>10550&&cols[j]>17)q4.lerp(yg4,(1-smooth(30,60,cols[j]))*.8);q5.copy(rk1).lerp(rk2,m);q4.lerp(q5,smooth(.68,.48,ny+(m-.5)*.2));q4.lerp(snow,smooth(.6,.68,fbm(x/34+3,z/34,3)+al*.09+smooth(40,170,rel)*.22)*Math.max(al,smooth(70,130,rel))*smooth(.45,.7,ny))}
    else if(isD()){q4.copy(ds1).lerp(ds2,clamp(n*2-.5,0,1)).lerp(ds3,smooth(.56,.72,fbm(x/150+9,z/150,2))*.75).lerp(ds4,smooth(.52,.7,noise(x/31+4,z/31))*.55);q5.copy(ds5).lerp(ds2,smooth(.35,.65,noise(P[q*3+1]*.9,3)));q4.lerp(q5,smooth(.93,.72,ny))}
    else if(w[3]>0){q4.copy(au1).lerp(au2,clamp(n*2-.55,0,1)).lerp(au3,smooth(.62,.8,m)*.5);q5.copy(rk1).lerp(rk2,m);q4.lerp(q5,smooth(.8,.56,ny+(m-.5)*.2))}
    if(isC()&&w[2]>0){q3.copy(pv1).lerp(pv2,clamp(n*1.6-.3,0,1))}
    q1.multiplyScalar(w[0]);q1.r+=q2.r*w[1]+q3.r*w[2];q1.g+=q2.g*w[1]+q3.g*w[2];q1.b+=q2.b*w[1]+q3.b*w[2];
    if(w[3]>0){q1.r+=q4.r*w[3];q1.g+=q4.g*w[3];q1.b+=q4.b*w[3]}
    q1.lerp(grav,(1-smooth(4,flatW(S[i])+3,Math.abs(cols[j])))*(inTunnel(S[i])?0:isD()?.35:.8));
    const k=.9+.35*m;K[q*3]=q1.r*k;K[q*3+1]=q1.g*k;K[q*3+2]=q1.b*k}
  for(let c=0;c<NCH;c++){const a=ROUTE.s0+c*CH;let i0=0;while(S[i0]<a)i0++;let i1=i0;while(i1<nr-1&&S[i1]<a+CH)i1++;
    const ix=[];for(let i=i0;i<i1;i++){const face=S[i+1]-S[i]<1&&ROUTE.tunnels.some(t=>Math.abs(S[i]-t[0])<1||Math.abs(S[i]-t[1])<1);
      for(let j=0;j<nc-1;j++){if(face&&Math.abs(cols[j]+cols[j+1])/2<(isAlt()&&S[i]>6000?9:12))continue;const p=(i-i0)*nc+j;ix.push(p,p+nc,p+1,p+1,p+nc,p+nc+1)}}
    const g=new THREE.BufferGeometry(),sl=(A,n)=>new THREE.BufferAttribute(A.slice(i0*nc*n,(i1+1)*nc*n),n);
    g.setAttribute('position',sl(P,3));g.setAttribute('normal',sl(N,3));g.setAttribute('color',sl(K,3));g.setAttribute('uv',sl(U,2));g.setIndex(ix);
    const m=new THREE.Mesh(g,M.ground);m.receiveShadow=true;W.chunks[c].g.add(m)}
  tick(.4,'線路を敷設しています');await new Promise(r=>setTimeout(r));

  /* ── 線路 ── */
  const slp=new Geo();slp.box(2.1,.2,.24,0,-.3,0,'#a9a69d').box(.26,.05,.3,.58,-.19,0,'#4a4038').box(.26,.05,.3,-.58,-.19,0,'#4a4038');const slpG=slp.build();
  const ribbon=(a,b,off,prof,step,uvk)=>{const p=[],n=[],c=[],u=[],ix=[],m=prof.length;let r=0;for(let s=a;;s=Math.min(b,s+step)){const o=off(s),dk=inTunnel(s)?.22:inTemple(s)?.4:1;
      for(let j=0;j<m;j++){const q=wp(s,o+prof[j][0],prof[j][1]);p.push(q.x,q.y,q.z);const k=(prof[j][2]||1)*dk;c.push(k,k*.97,k*.93);u.push(prof[j][0]/1.6,s/1.6);
        if(r&&j){const v=(r-1)*m+j-1;ix.push(v,v+1,v+m,v+1,v+m+1,v+m)}}r++;if(s>=b)break}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g};
  for(const T of TRACKS)for(let c=0;c<NCH;c++){const a=Math.max(T.a,ROUTE.s0+c*CH),b=Math.min(T.b,ROUTE.s0+(c+1)*CH);if(b-a<2)continue;const K0=W.chunks[c];
    /* 面の表裏: 左→右の順に並べると上向き */
    const bal=new THREE.Mesh(ribbon(a,b,T.off,[[3.1,-.82,.75],[1.75,-.26,1],[0,-.25,.8],[-1.75,-.26,1],[-3.1,-.82,.75]],10),M.ballast);bal.receiveShadow=true;K0.g.add(bal);
    const rl=[];for(const e of[.57,-.57]){const m=new THREE.Mesh(ribbon(a,b,T.off,[[e+.07,-.17],[e+.036,-.13],[e+.036,0],[e-.036,0],[e-.036,-.13],[e-.07,-.17]],10),M.rail);m.receiveShadow=true;K0.g.add(m)}
    const n=Math.floor((b-a)/.65),im=new THREE.InstancedMesh(slpG,M.prop,n);for(let i=0;i<n;i++){const s=a+i*.65;im.setMatrixAt(i,frame(s,T.off(s),railY(s)));const k=(inTunnel(s)?.22:inTemple(s)?.4:1)*(.85+hash(i,c)*.25);im.setColorAt(i,_c.setRGB(k,k,k))}
    im.receiveShadow=true;K0.near.add(im)}
  tick(.5,'架線を張っています');await new Promise(r=>setTimeout(r));

  /* ── 架線・電柱 ── */
  const steel='#8f979a',conc='#a7a59c',ins='#7b3f22';
  const pole=(s,d0,arm,gnd)=>{const c=C(s),g=c.B.at(frame(s,0,railY(s))),q=Math.sign(arm);
    g.cyl(.17,9.1,d0,3.6,0,conc);g.rod(new V3(d0,6.35,0),new V3(d0+arm,6.35,0),.05,steel);g.rod(new V3(d0,5.2,0),new V3(d0+arm*.9,6.35,0),.045,steel);g.rod(new V3(d0+arm*.35,5.65,0),new V3(d0+arm,5.15,0),.03,steel);
    g.cyl(.09,.4,d0+q*.4,6.35,0,ins,0,0,Math.PI/2);g.cyl(.09,.4,d0+q*.38,5.35,0,ins,0,0,Math.PI/2);g.box(1.6,.1,.1,d0,7.9,0,steel);g.cyl(.07,.3,d0+.7,8.1,0,ins);g.cyl(.07,.3,d0-.7,8.1,0,ins)};
  const wire=(T,a,b)=>{for(let s=a;s<b;s+=50){const e=Math.min(b,s+50),ln=C(s).lines,tn=inTunnel(s+25)||inTemple(s+25),top=tn?.45:1.25;let pc,pm;
      for(let k=0;k<=5;k++){const t=k/5,q=lerp(s,e,t),o=T.off(q),cw=wp(q,o+.2*(((s/50|0)+t)%2<1?1-2*t:2*t-1)*((s/50|0)%2?1:-1),5.12),ms=wp(q,o,5.12+lerp(.35,top,(2*t-1)**2));
        if(k){ln.push(pc,cw,pm,ms)}ln.push(cw,ms);pc=cw;pm=ms}
      if(!tn)for(const d of[-3.9,-2.5])if(T==TRACKS[0]){let z;for(let k=0;k<=4;k++){const t=k/4,q=lerp(s,e,t),w=wp(q,d,8.25-.9*(1-(2*t-1)**2));if(z)ln.push(z,w);z=w}}}};
  for(const T of TRACKS)wire(T,Math.ceil(T.a/50)*50,T.b-20);
  for(let s=-50;s<11390;s+=50){if(inTunnel(s)||inTemple(s))continue;
    const yd=s>ROUTE.yard+140;if(yd||s>5280&&s<5940||s>120&&s<650||ROUTE.halt&&s>ROUTE.halt[0]+30&&s<ROUTE.halt[1]-25){const l=yd?8.6:3.4,r=yd&&!isAlt()?-18.2:-8.3,g=C(s).B.at(frame(s,0,railY(s)));
      for(const x of[l,r]){g.cyl(.2,8.8,x,3.5,0,steel)}for(const y of[6.6,7.5])g.box(l-r,.12,.12,(l+r)/2,y,0,steel);for(let x=r;x<l-1;x+=1.6)g.rod(new V3(x,6.6,0),new V3(x+.8,7.5,0),.03,steel).rod(new V3(x+.8,7.5,0),new V3(x+1.6,6.6,0),.03,steel);
      for(const T of TRACKS)if(s>T.a&&s<T.b){const o=T.off(s);g.cyl(.08,.5,o,6.3,0,ins);g.rod(new V3(o-.8,5.9,0),new V3(o+.1,5.15,0),.03,steel);g.rod(new V3(o-.8,5.9,0),new V3(o-.8,6.6,0),.03,steel)}}
    else pole(s,-3.2,3.2)}
  /* ── トンネル ── */
  const arch=[];for(let k=0;k<=12;k++){const a=Math.PI*k/12;arch.push([Math.cos(a)*3.1,3.3+Math.sin(a)*3.1])}arch.unshift([3,-.9]);arch.push([-3,-.9]);
  for(const[a,b]of ROUTE.tunnels){const BR=isAlt()&&a>6000;for(let s=a;s<b;s+=5){const g=(C(s).T||(C(s).T=new Geo())),s5=Math.min(5,b-s);
      for(let j=0;j<arch.length-1;j++){const f=q=>{const e=Math.min(q-a,b-q),l=.5+.5*Math.cos((q%40)/40*Math.PI*2);return .16+.34*l*l+.75*Math.exp(-e/14)},n=.85+.3*hash(s/5|0,j),A=arch[j],B2=arch[j+1],k0=f(s)*n,k1=f(s+s5)*n;
        g.quad(wp(s,A[0],A[1]),wp(s+s5,A[0],A[1]),wp(s+s5,B2[0],B2[1]),wp(s,B2[0],B2[1]),BR&&isG()?(j%6==5?'#54332a':'#694035'):j%6==5?'#7b746a':'#8d877c',[k0,k1,k1,k0])}
      if(s%40==0)C(s).L.at(frame(s,0,railY(s))).box(.12,.25,1.3,2.75,4.1,0,'#fff3cf')}
    if(BR){for(const[e,dir]of[[a,-1],[b,1]])brickPortal(C(e),M,e,dir,arch);continue}
    for(const[e,dir]of[[a,-1],[b,1]]){const sh=new THREE.Shape();sh.moveTo(-14.5,-3);sh.lineTo(14.5,-3);sh.lineTo(14.5,9);sh.lineTo(10,13.5);sh.lineTo(-10,13.5);sh.lineTo(-14.5,9);const ho=new THREE.Path();arch.forEach((p,i)=>i?ho.lineTo(p[0],p[1]):ho.moveTo(p[0],p[1]));sh.holes.push(ho);
      const g=new THREE.ExtrudeGeometry(sh,{depth:7,bevelEnabled:false}),G=C(e).B.at(frame(e,0,railY(e)));
      G.add(g,0,0,dir<0?-.6:-6.4,1,1,1,'#938c80',0,0,0,(x,y)=>.72+.35*noise(x*.7+9,y*.5)+(y>12.9?.15:0)-(y<1?.15:0));
      const z=dir<0?-.8:.8;for(let k=0;k<=12;k++){const t=Math.PI*k/12;G.box(.62,.75,.5,Math.cos(t)*3.45,3.3+Math.sin(t)*3.45,z,k%2?'#b5ad9f':'#a39b8c',0,0,t)}
      G.box(21,.6,.9,0,13.6,z*.9,'#b5ad9f');G.box(3.4,.9,.2,0,8.6,z,'#3b3a37')}}
  /* ── 橋 ── */
  for(const b of ROUTE.bridges){if(b.kind=='brick'){brickBridge(C,M,b);continue}const red=isD()?(b.kind=='deck'?'#4d5a5c':'#8c5a3a'):b.kind=='deck'?'#a8382a':b.a>9000?'#3f7f8c':'#8a4b2c';
    for(let s=b.a;s<b.b;s+=10){const g=C(s).B,e=Math.min(b.b,s+10),R=(d0,y0,d1,y1,r,c=red,s0=s,s1=e)=>g.rod(wp(s0,d0,y0),wp(s1,d1,y1),r,c);g.at(new M4());
      g.at(frame(s+5,0,railY(s+5)).multiply(new M4().makeRotationX(-at(TR.g,s+5)))).box(6.4,.5,10.1,0,-1.05,0,'#7d7a74');for(const x of[3.15,-3.15]){g.box(.06,.06,10,x,.45,0,'#cfc9b8').box(.06,.06,10,x,0,0,'#cfc9b8');for(const z of[-4,-1,2])g.box(.06,1.2,.06,x,-.2,z,'#cfc9b8')}g.at(new M4());
      const up=((s-b.a)/10|0)%2;
      if(b.kind=='stone'){const f=frame(s+5,0,railY(s+5)),st=q=>['#a59a7c','#978c70','#b0a587'][(hash(s|0,q)*3)|0];g.at(f);g.box(7.4,1.5,10.05,0,-1.5,0,st(1));
        for(const x of[3.5,-3.5]){g.box(.7,1.5,10.05,x,-.1,0,st(2)).box(.95,.3,10.1,x,.75,0,st(3));if(up)g.box(1.2,2.6,1.2,x,.5,0,st(4)).add(BASE.cone,x,2.4,0,.75,1.2,.75,'#c9a13a')}
        if(up){const gy=gridY(s,0)-railY(s)-3;g.at(frame(s,0,railY(s)));g.box(7.6,-1-gy,3.6,0,(gy-1)/2,0,st(5)).box(8.6,1,4.6,0,-5.2,0,st(6)).box(9,2,5.4,0,gy+3.6,0,st(7))}
        else{g.at(frame(s,0,railY(s)));for(let k=0;k<=8;k++){const a=Math.PI*(k+.5)/9;g.box(7.4,2.6,3.2,0,-10.2+Math.sin(a)*8.6,Math.cos(a)*8.3,k%2?st(8+k):'#8c8268',Math.PI/2-a)}}
        continue}
      if(b.kind=='deck'){for(const x of[2.4,-2.4]){R(x,-6.5,x,-6.5,.22);R(x,-1.4,x,-1.4,.2);up?R(x,-6.5,x,-1.4,.15):R(x,-1.4,x,-6.5,.15);R(x,-6.5,x,-1.4,.12,red,s,s)}R(-2.4,-6.5,2.4,-6.5,.1,red,s,s)}
      else{const in0=s>b.a+15&&s<b.b-25;if(s>=b.a+10&&s<b.b-10)for(const x of[3.6,-3.6]){R(x,-1.3,x,-1.3,.24);const lo=s<b.a+19,hi=s>=b.b-20;if(lo)R(x,-1.3,x,8.2,.22);else if(hi)R(x,8.2,x,-1.3,.22);else{R(x,8.2,x,8.2,.22);up?R(x,8.2,x,-1.3,.14):R(x,-1.3,x,8.2,.14)}if(!lo)R(x,-1.3,x,8.2,.11,red,s,s)}
        if(in0){R(-3.6,8.2,3.6,8.2,.13,red,s,s);R(-3.6,8.2,3.6,8.2,.07)}}
      if(b.kind=='deck'?(s-b.a)%40==30:(s-b.a)%60==40){const gy=gridY(s,0)-railY(s)-4,tp=b.kind=='deck'?-6.7:-1.4,h=tp-gy;g.at(frame(s,0,railY(s)));g.box(6.6,1,2.6,0,tp-.4,0,'#b3aea2');
        if(b.kind=='deck'){for(const x of[2,-2])for(const z of[.8,-.8])g.rod(new V3(x,tp,z*.8),new V3(x*1.7,gy,z*2.4),.28,red);for(let y=tp-7;y>gy;y-=8){const k=1+.7*(tp-y)/h;g.box(4.2*k,.22,.22,0,y,0,red)}g.box(10,5,7,0,gy+2.5,0,'#a09a8c')}
        else g.box(5,h,2.4,0,(tp+gy)/2,0,'#a39d91')}}
    if(b.low||isD())continue;
    const ym=railY((b.a+b.b)/2)-b.depth+(b.kind=='deck'?1.2:2.2);waterStrip(b.a+4,b.b-2,6,()=>cols,()=>ym,b.a==4950?M.mud:b.kind=='stone'?M.lake:M.water,9,1)}
  if(isG())buildRiver(C,M);else if(isY())buildYamaRiver(C,M);else if(!isD())waterStrip(ROUTE.seaA,12500,20,()=>[-1000,-700,-450,-300,-220,-185,-172,-166,-160,-155,-150],()=>YF-5,M.water,9,1);
  tick(.6,'木を植えています');await new Promise(r=>setTimeout(r));

  /* ── 樹木 ── */
  const blob=(g,x,y,z,r,sy,col,seed)=>{const P=BASE.ico.attributes.position.array;_c.set(col);const rr=_c.r,gg=_c.g,bb=_c.b;for(let i=0;i<P.length;i+=3){const a=P[i],b=P[i+1],c=P[i+2],k=.8+.45*hash(Math.round(a*50)+seed*31,Math.round(b*50)*7+Math.round(c*50));g.p.push(x+a*r*k,y+b*r*sy*k,z+c*r*k);const l=Math.hypot(a,b+.35,c);g.n.push(a/l,(b+.35)/l,c/l);const t=.5+.42*(b+1)*.75*k;g.c.push(rr*t,gg*t,bb*t)}};
  const coni=(h,c1,sn)=>{const g=new Geo();g.add(BASE.cyl8,0,h*.12,0,.16,h*.26,.16,'#4d3a2a');for(let k=0;k<5;k++){const t=k/5,r=h*.2*(1-t*.85);g.add(BASE.cone,hash(k,3)*.2-.1,h*(.24+t*.66),0,r,h*.3,r,c1,0,k*1.3,0,(x,y)=>(y<0?.62:1.15)+(sn&&y>0?.9:0))}return g.build()};
  const broad=(h,c1,c2,n,sp,tc='#6b5a45')=>{const g=new Geo();g.add(BASE.cyl8,0,h*.33,0,h*.026,h*.7,h*.026,tc);for(let k=0;k<4;k++){const a=k*1.57+.4;g.rod(new V3(0,h*.1,0),new V3(Math.cos(a)*h*.07,-.6,Math.sin(a)*h*.07),h*.014,tc);g.rod(new V3(0,h*.5,0),new V3(Math.cos(a)*h*.17*sp,h*.75,Math.sin(a)*h*.17*sp),h*.011,tc)}
    for(let k=0;k<n;k++){const a=k*2.4,r=k?h*.2*sp:0;blob(g,Math.cos(a)*r,h*(.8+hash(k,n)*.12),Math.sin(a)*r,h*.19*(1+.3*hash(k,7)),.62,k%2?c1:c2,k+n)}return g.build()};
  const palm=(h)=>{const g=new Geo();let a=new V3(0,-.5,0);for(let k=1;k<=5;k++){const t=k/5,b=new V3(t*t*h*.16,h*t,0);g.rod(a,b,.2-.02*k,k%2?'#8a7558':'#7c684d');a=b}
    for(let k=0;k<10;k++){const t=k/10*6.283+.2,L=h*.36*(.85+.3*hash(k,2)),dx=Math.cos(t),dz=Math.sin(t);let p0=null;for(let q=0;q<=4;q++){const u=q/4,r=L*u,y=a.y+L*(.42*u-1.0*u*u*(.7+.5*hash(k,5))),w=L*.15*Math.sin(Math.PI*(u*.85+.12)),c=new V3(a.x+dx*r,y,dz*r),l=new V3(c.x-dz*w,y-w*.45,c.z+dx*w),R=new V3(c.x+dz*w,y-w*.45,c.z-dx*w);if(p0){g.quad(p0[1],l,c,p0[0],'#7aa83a',[.7,1,1.15,1]);g.quad(p0[0],c,R,p0[2],'#659434',[.8,1.1,.9,.7])}p0=[c,l,R]}}return g.build()};
  const fern=()=>{const g=new Geo();for(let k=0;k<9;k++){const t=k*.7,L=1.1+hash(k,1)*.9,dx=Math.cos(t),dz=Math.sin(t);let p0=null;for(let q=0;q<=3;q++){const u=q/3,w=.24*Math.sin(Math.PI*(u*.8+.15)),c=new V3(dx*L*u,L*(1.1*u-.85*u*u)-.1,dz*L*u),l=new V3(c.x-dz*w,c.y-.05,c.z+dx*w),R=new V3(c.x+dz*w,c.y-.05,c.z-dx*w);if(p0)g.quad(p0[0],l,c,p0[0],'#5d8f33',[.6,1,1,.6]),g.quad(p0[1],l,R,p0[2],'#4e8230',[.7,1.1,1.1,.7]);p0=[c,l,R]}}return g.build()};
  const rockG=()=>{const g=new Geo();blob(g,0,0,0,1,.7,'#8b857c',3);return g.build()};
  const bushG=(()=>{const g=new Geo();blob(g,0,.4,0,1,.8,'#4f7530',5);blob(g,.8,.2,.3,.7,.8,'#5d8238',6);return g.build()})();
  const KT={coniA:coni(11,'#2f5436'),coniB:coni(15,'#274a35',1),oak:broad(8,'#6f8a35','#8a9a3c',4,.9),big:broad(24,'#4a8236','#5c953c',6,1.25),mid:broad(14,'#55903a','#79a843',4,1.1),palm:palm(10),palm2:palm(6.5),fern:fern(),bush:bushG,rock:rockG(),mr:broad(8.5,'#b5321f','#cf4a26',4,1),mo:broad(10,'#d0702a','#dd9136',5,1),my:broad(11,'#d9a92f','#c9b445',4,.95),bir:broad(10,'#8fb84a','#a9c95e',4,.75,'#e4e0d4'),gr:broad(11,'#5f9440','#7caa48',5,1.05),flw:(()=>{const g=new Geo();for(let k=0;k<26;k++){const x=(hash(k,1)-.5)*3,z=(hash(k,2)-.5)*3,h=.25+hash(k,3)*.3;g.box(.03,h,.03,x,h/2,z,'#5c8a3a').box(.16,.1,.16,x,h,z,['#f2d33c','#ffffff','#c76fd0','#ef7a6b'][k%4],.3,k)}return g.build()})(),mg:broad(9.5,'#7f8a3a','#9c9a40',4,1),sus:(()=>{const g=new Geo();for(let k=0;k<16;k++){const a=k*.4,L=1+hash(k,9)*.9;g.rod(new V3(0,0,0),new V3(Math.cos(a)*.5,L,Math.sin(a)*.5),.02,'#b59a5a');g.add(BASE.cone,Math.cos(a)*.56,L+.15,Math.sin(a)*.56,.07,.5,.07,'#eadfc0')}return g.build()})()};
  if(isD())Object.assign(KT,westKinds(blob));
  const put=(k,s,d,sc,tint)=>{const c=C(s);(c.inst[k]||(c.inst[k]=[])).push([s,d,sc,tint])};
  const keepOut=(s,d)=>{const a=Math.abs(d);if(a<flatW(s)+2.5)return 1;if(ROUTE.ruin&&s>6335&&s<7060&&(a<24||s>6615&&s<6905&&a<112))return 1;if(inBridge(s)||inBridge(s+12)||inBridge(s-12))return 1;if(ROUTE.crossings.some(c=>Math.abs(s-c)<7))return 1;if(ROUTE.tunnels.some(t=>(Math.abs(s-t[0])<9||Math.abs(s-t[1])<9)&&a<22))return 1;return 0};
  for(let c=0;c<NCH;c++){const r=rng(c*77+3),a=ROUTE.s0+c*CH;if(isD()){westPlants(put,r,a,keepOut);continue}for(let i=0;i<620;i++){const s=a+r()*CH,w=zoneW(s),z=r(),u=r(),sg=r()<.5?-1:1;
      if(w[3]>0&&r()<w[3]){const d=sg*(9+Math.pow(u,1.6)*290);if(i>(isY()?560:470)||keepOut(s,d))continue;const y=gridY(s,d)-railY(s),sl=Math.abs(gridY(s,d+3)-gridY(s,d-3))/6,ad=Math.abs(d);if(y<-44.5||sl>2.1)continue;
        if(isY()){const dr=Math.abs(d-riv(s)),hw=rivW(s),al=smooth(8230,8560,s)*(1-smooth(9080,9420,s)),q=r();if(rivOn(s)>.3&&dr<hw+9){if(dr>hw-1&&q<.3)put('rock',s,d,.4+r()*1.3);continue}if(s>10520&&d>15&&d<430)continue;if(s>10780&&ad<52)continue;
          if(sl>1.7){if(q<.4)put('rock',s,d,.7+r()*2);continue}if(r()<al*.86){put(q<.5?'flw':q<.75?'bush':'rock',s,d,.5+r()*.9);continue}if(ad<14){put(q<.5?'flw':'bush',s,d,.6+r()*.6);continue}put(q<.4?'coniA':q<.62?'bir':q<.9?'gr':'mg',s,d,.6+r()*.7);continue}
        if(ROUTE.tunnels.some(t=>s>t[0]-3&&s<t[1]+3)&&ad<13&&y<5)continue;const pt=pos(s,d,{x:0,z:0}),n=fbm(pt.x/55,pt.z/55,2),q=r();if(sl>1.5||i%17==0){put('rock',s,d,.7+r()*2);continue}
        if(ad<14+flatW(s)-6.5){put(q<.5?'sus':'bush',s,d,.6+r()*.6);continue}put(n<.38?(q<.75?'coniA':'mg'):q<.3?'mr':q<.6?'mo':q<.82?'my':q<.92?'mg':'coniA',s,d,.6+r()*.65)}
      else if(z<w[0]){const d=sg*(10+Math.pow(u,1.7)*330);if(keepOut(s,d)||i>400)continue;const y=gridY(s,d)-railY(s),sl=Math.abs(gridY(s,d+4)-gridY(s,d-4))/8;if(sl>.95||y>125||y<-60)continue;const pt=pos(s,d,{x:0,z:0}),n=fbm(pt.x/70,pt.z/70,2);if(i%13==0)put('rock',s,d,.6+r()*2.4);else if(n>.44)put(y>55?'coniB':r()<.8?'coniA':'oak',s,d,.6+r()*.7);else if(i%3==0)put('bush',s,d,.5+r()*.8)}
      else if(z<w[0]+w[1]){const d=sg*(9.5+Math.pow(u,2)*230),q=r();if(keepOut(s,d))continue;const ad=Math.abs(d);
        if(ad<26&&q<.62)put(q<.4?'fern':'bush',s,d,.8+r()*1.3);else if(ad<15)put(q<.8?'palm2':'fern',s,d,.8+r()*.5);else{const k=q<.28?'palm':q<.36?'palm2':q<.68?'mid':'big',e=ad-flatW(s);put(k=='big'&&e<24?(e<13?'palm':'mid'):k=='mid'&&e<13?'palm':k,s,d,.75+r()*.55)}}
      else if(isC()){if(i<26&&s>6350&&s<9600){const q=ROUTE.s0+Math.round((s-ROUTE.s0)/12)*12;if(!(s>7930&&s<8260))put('gr',q,sg>0?24.6:-10.5,.42+r()*.14)}}
      else if(i<46&&w[2]>.5){const d=sg*(14+u*60);if(!keepOut(s,d)&&d>-140)put(r()<.6?'bush':'oak',s,d,.6+r()*.5)}}}
  const dm=new M4(),dq=new THREE.Quaternion(),ds=new V3(),up=new V3(0,1,0),dr=rng(5);
  for(const c of W.chunks)for(const k in c.inst){const L=c.inst[k],im=new THREE.InstancedMesh(KT[k],/palm|fern/.test(k)?M.leaf:M.prop,L.length);
    L.forEach(([s,d,sc],i)=>{pos(s,d,_p);dm.compose(new V3(_p.x,gridY(s,d)-.15*sc,_p.z),dq.setFromAxisAngle(up,dr()*6.28),ds.set(sc,sc*(.88+dr()*.28),sc));im.setMatrixAt(i,dm);const t=.78+dr()*.42;im.setColorAt(i,_c.setRGB(t*(.92+dr()*.2),t,t*.9))});
    im.castShadow=k!='rock';im.receiveShadow=false;im.userData.n=L.length;W.trees.push(im);(/fern|bush|sus|flw/.test(k)?c.near:c.g).add(im)}
  tick(.75,'工場と駅を建てています');await new Promise(r=>setTimeout(r));
  buildStructures(C,M,W.glow,W.puff);if(ROUTE.ruin)buildRuins(C,M);if(isG())buildGorge(C,M);if(isY())buildYama(C,M);if(isC())buildCity(C,M);if(isD())buildWest(C,M);
  tick(.9,'仕上げています');await new Promise(r=>setTimeout(r));

  for(const c of W.chunks){
    if(!c.B.empty){const m=new THREE.Mesh(c.B.build(),M.prop);m.castShadow=m.receiveShadow=true;c.g.add(m)}
    if(!c.L.empty)c.g.add(new THREE.Mesh(c.L.build(),M.lit));
    if(c.T)c.g.add(new THREE.Mesh(c.T.build(),M.tube));
    buildFoam(c,M);if(c.tw)c.tw.forEach((g,i)=>{if(g.p.length){const m=new THREE.Mesh(g.build(),M.tw[i]);m.castShadow=m.receiveShadow=true;c.g.add(m)}});c.tw=null;if(c.pts&&c.pts.length)c.g.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(c.pts),M.glowPts));c.pts=null;
    if(c.I){const m=new THREE.Mesh(c.I.build(),M.tube);c.g.add(m);c.I=null}
    if(c.lines.length)c.g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(c.lines),M.wire));
    c.B=c.L=c.T=c.lines=c.inst=null}
}

/* ───────── 駅・工場・信号・踏切 ───────── */
function sprite(tex,col,sc,x,y,z,op=1,add=true){const m=new THREE.SpriteMaterial({map:tex,color:col,transparent:true,opacity:op,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});const s=new THREE.Sprite(m);s.position.set(x,y,z);s.scale.setScalar(sc);return s}
function board(s,d,y,w,h,draw,face=-1,res=128){const t=canvasTex(w*res|0,h*res|0,draw),m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.18}));const bk=new THREE.Mesh(m.geometry,new THREE.MeshLambertMaterial({color:0x8a8f8c,side:THREE.BackSide}));m.add(bk);
  m.applyMatrix4(frame(s,d,railY(s)+y));if(face<0)m.rotateY(Math.PI);W.chunks[chunkOf(s)].g.add(m);return m}
const JF='"Zen Kaku Gothic New","Hiragino Sans","Yu Gothic","Noto Sans CJK JP",sans-serif';
function buildStructures(C,M,glow,puff){
  const r=rng(99),pick=a=>a[r()*a.length|0];
  const F=(s,d,y)=>frame(s,d,y==null?gridY(s,d):y);
  const lamp=(s,d,h=9)=>{const g=C(s).B.at(F(s,d));g.cyl(.09,h,0,h/2,0,'#6d7478');g.box(1.6,.1,.16,.7,h,0,'#6d7478');C(s).L.at(F(s,d)).box(.8,.08,.22,1.2,h-.1,0,'#fff0c8');pos(s,d+1.2,_p);const sp=sprite(glow,0xffe0a0,7,_p.x,gridY(s,d)+h-.2,_p.z,.0);sp.userData.lamp=1;C(s).g.add(sp)};
  /* 信号機(左側) */
  for(const q of ROUTE.signals){const d=q>10000?(isAlt()?7.6:7.1):q>5900&&q<6e3?2.9:3.4,g=C(q).B.at(frame(q,d,railY(q)));g.cyl(.1,6,0,2.2,0,'#d9d6cc');g.box(.75,1.75,.14,0,5.2,0,'#17191a');g.box(.5,.04,.5,0,4.2,.25,'#4a4d4f');const L={};[['G',5.72,0x2bffa0],['Y',5.2,0xffb52b],['R',4.68,0xff2a1c]].forEach(([k,y,c])=>{const w=wp(q,d,y),h=at(TR.h,q),m=new THREE.Mesh(new THREE.CircleGeometry(.17,16),new THREE.MeshBasicMaterial({color:c}));m.position.set(w.x-Math.sin(h)*.1,w.y,w.z-Math.cos(h)*.1);m.rotation.y=h+Math.PI;const sp=sprite(glow,c,2.6,w.x-Math.sin(h)*.35,w.y,w.z-Math.cos(h)*.35,.85);C(q).g.add(m,sp);L[k]=[m,sp,c]});W.sig.push({s:q,L})}
  /* 速度制限標・交直標 */
  ROUTE.limits.slice(1).forEach(([s,v])=>{C(s).B.at(frame(s,2.75,railY(s))).cyl(.05,2.4,0,.6,.05,'#ddd');board(s,2.75,2.1,.9,.9,(g,w,h)=>{g.fillStyle='#f4c51d';g.fillRect(0,0,w,h);g.fillStyle='#111';g.font=`900 ${h*.72}px ${JF}`;g.textAlign='center';g.textBaseline='middle';g.fillText(v,w/2,h*.55)})});
  const sgn=(s,t,bg,fg)=>{C(s).B.at(frame(s,2.75,railY(s))).cyl(.05,3,0,.9,.05,'#ddd');board(s,2.75,2.7,1.5,.75,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=`900 ${h*.42}px ${JF}`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,h*.54)})};
  if(isD()){}else if(!isAlt()){sgn(ROUTE.dead[0]-450,'切替予告','#fff','#b3261e');sgn(ROUTE.dead[0],'交直切替','#b3261e','#fff');sgn(ROUTE.dead[1],'直流区間','#1b5fa8','#fff')}else for(const[s,t]of isG()?[[6384,'66.7‰'],[8014,'66.7‰'],[9704,'15‰']]:[[6404,'45‰'],[8620,'峠 15‰'],[8966,'下り 40‰']])sgn(s,t,'#fff','#111');
  for(const q of ROUTE.stops){C(q.s).B.at(frame(q.s,2.8,railY(q.s))).cyl(.06,2.6,0,.6,.05,'#ddd');board(q.s,2.8,2.4,1.1,1.1,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#c8201a';g.beginPath();g.moveTo(w/2,h*.06);g.lineTo(w*.94,h/2);g.lineTo(w/2,h*.94);g.lineTo(w*.06,h/2);g.fill();g.fillStyle='#fff';g.font=`900 ${h*.36}px ${JF}`;g.textAlign='center';g.textBaseline='middle';g.fillText('停',w/2,h*.53)})}
  /* 踏切 */
  for(const s of ROUTE.crossings){const g=C(s).B;for(let d=-70;d<70;d+=5)if(Math.abs(d)>1){const a=d-2.5,b=d+2.5,Y=x=>Math.abs(x)<5?-.12:gridY(s,x)-railY(s)+.1;const n=s<5000?'#7d6346':'#4b4b4d';g.at(new M4());g.quad(wp(s-3,b,Y(b)),wp(s-3,a,Y(a)),wp(s+3,a,Y(a)),wp(s+3,b,Y(b)),n)}else g.quad(wp(s-3,d+2.5,-.06),wp(s-3,d-2.5,-.06),wp(s+3,d-2.5,-.06),wp(s+3,d+2.5,-.06),'#6a5c4a');
    const X={s,arms:[],red:[]};for(const q of[1,-1]){const y=railY(s)-.2,f=frame(s-q*3.8,q*4.6,y);g.at(f);g.cyl(.09,3.6,0,1.8,0,'#222');for(let k=0;k<6;k++)g.cyl(.095,.3,0,.3+k*.6,0,'#f2c21a');g.box(1.5,.22,.06,0,3.4,0,'#f2c21a',0,0,.6).box(1.5,.22,.06,0,3.4,.01,'#222',0,0,-.6);g.box(1.3,.12,.12,0,2.6,0,'#222');g.box(.4,1.1,.4,0,.4,.5*q,'#f2c21a');
      const p=new THREE.Group();p.applyMatrix4(frame(s-q*3.8,q*4.6,y+1));const ag=new Geo();for(let k=0;k<8;k++)ag.box(.07,.07,.8,0,0,q*(.5+k*.8),k%2?'#222':'#f5c518');p.add(new THREE.Mesh(ag.build(),M.prop));C(s).g.add(p);X.arms.push([p,q]);
      for(const e of[.5,-.5]){const w=new V3(e,2.6,0).applyMatrix4(f),sp=sprite(glow,0xff2010,1.8,w.x,w.y,w.z,0);C(s).g.add(sp);X.red.push(sp)}}
    for(const q of[1,-1]){for(let k=0;k<(s<5000||isD()?1:2);k++){const d=q*(9+k*6),c=pick(['#d8dadb','#b7372c','#2d5f96','#e0b23a','#39423f']);g.at(F(s+q*1.4,d));g.box(4.2,.7,1.7,0,.75,0,c).box(2.3,.6,1.55,.1,1.35,0,'#20262b').box(2.1,.1,1.5,.1,1.68,0,c);for(const x of[1.3,-1.3])for(const z of[.8,-.8])g.cyl(.33,.2,x,.33,z,'#161616',Math.PI/2)}}W.cross.push(X)}

  if(isD())return;
  /* 駅: 峠沢信号場 / 樹海口 / ターミナル */
  const name=(s,d,y,t,sub)=>board(s,d,y,3.6,1.15,(g,w,h)=>{g.fillStyle='#fdfdf8';g.fillRect(0,0,w,h);g.fillStyle='#0f6b4f';g.fillRect(0,h*.74,w,h*.1);g.fillStyle='#111';g.textAlign='center';g.textBaseline='middle';g.font=`700 ${h*.4}px ${JF}`;g.fillText(t,w/2,h*.4,w*.92)});
  const house=(s,d,w,h,l,wall,roof)=>{const g=C(s).B.at(F(s,d)),L=C(s).L;g.box(w,h+1,l,0,h/2-.5,0,wall);g.box(w*.62,.18,l+1.2,w*.27,h+w*.13,0,roof,0,0,-.45).box(w*.62,.18,l+1.2,-w*.27,h+w*.13,0,roof,0,0,.45);L.at(F(s,d));for(let z=-l/2+1.2;z<l/2-.6;z+=2)for(const x of[1,-1])L.box(.06,1,1.1,x*(w/2+.02),h*.55,z,'#ffe2a0')};
  house(430,11,6,3.2,14,'#b89b72','#6b3b2e');house(300,14,5,3,9,'#8c9a8d','#3f4a50');name(455,6.6,2.6,'峠沢信号場');for(let s=180;s<650;s+=70)lamp(s,8);
  {const g0=s=>C(s).B.at(frame(s,0,railY(s)));for(let s=5560;s<5860;s+=5)g0(s).box(4.2,1.5,5.05,3.9,.2,0,'#a49a86').box(.5,.06,5.05,2.15,.98,0,'#e8c733');
   for(let s=5680;s<5800;s+=10){const g=g0(s);g.box(5,.18,10.1,4.1,4.25,0,'#7a3b2a');g.box(.18,3.4,.18,5.2,2.6,0,'#8b7a5c')}
   house(5740,13,7,3.6,16,'#d8c9a2','#7a3b2a');house(5660,22,6,3,9,'#c98f5a','#5c4a35');house(5610,17,5,2.8,8,'#86a39a','#4d4034');name(5740,5.6,2.9,'樹海口');name(5835,5.6,2.4,'樹海口');for(let s=5570;s<5870;s+=45)lamp(s,6.2,6)}
  /* 密林の遺跡 */
  for(const[s,d,k]of ROUTE.ruin?[[4700,-62,1],[6440,74,1.2],[6520,-80,1.5],[6985,78,1.3],[6960,-84,1.1]]:isAlt()||isC()?[[4700,-62,1]]:[[4700,-62,1],[6480,70,1.25],[7330,-58,.9]]){const g=C(s).B.at(F(s,d));for(let i=0;i<7;i++){const w=(26-i*3.3)*k;g.box(w,2.3*k,w,0,(i*2.2+.2)*k,0,i%2?'#8e8a72':'#7c7a62')}g.box(6*k,4*k,6*k,0,17*k,0,'#99957c').box(7.4*k,1*k,7.4*k,0,19.4*k,0,'#7c7a62').box(2*k,2.8*k,6.2*k,0,16.6*k,0,'#23211a');for(const q of[0,Math.PI/2])g.box(4.6*k,.9*k,20*k,0,7.6*k,q?0:-10.2*k,'#a5a087',q?0:-.93,0,0);for(let i=0;i<14;i++)g.add(BASE.ico,(r()-.5)*24*k,r()*13*k,(r()-.5)*24*k,1.5,1,1.5,'#4b6b2c')}

  if(isAlt()||isC())return;
  /* 工場 */
  const PAL=['#8fa1a5','#b9b3a3','#a7b6ad','#c2a489','#7d8c96','#b5695a'];
  const win=(L,x,y,z,w,h,ry)=>L.box(w,h,.08,x,y,z,pick(['#ffdf9a','#ffe9b8','#bfe4ff','#4a5158','#4a5158']),0,ry||0,0);
  const T={
    shed(g,L){const w=24+r()*14|0,l=36+r()*18|0,h=9+r()*5,c=pick(PAL);g.box(w,h,l,0,h/2,0,c);for(let z=-l/2+3;z<l/2;z+=6){g.box(w,.25,6.6,0,h+1.3,z,'#5d6468',-.42);g.box(w-.2,2.6,.3,0,h+1.25,z+2.85,'#6f7a80');for(let x=-w/2+2;x<w/2-1;x+=4)L.box(3,1.5,.1,x+1,h+1.5,z+3.06,r()<.6?'#ffe4a8':'#68757c')}for(let z=-l/2+2;z<l/2;z+=2)for(const x of[1,-1])g.box(.16,h,.2,x*(w/2+.06),h/2,z,'#6d777b');for(const x of[1,-1]){g.box(.2,5,6,x*(w/2+.1),2.5,0,'#4c5b66');for(let z=-l/2+3;z<l/2-2;z+=4)win(L,x*(w/2+.12),h*.72,z,2.4,1.1,Math.PI/2)}},
    stacks(g,L,s,d){const n=1+(r()*3|0),B=Math.random;g.box(26,12,20,0,6,0,pick(PAL));g.box(14,20,12,4,10,0,'#7f8a8e');for(let y=4;y<20;y+=3.5)for(let z=-5;z<6;z+=2.5){win(L,-3.06,y,z,1.4,.9,Math.PI/2);win(L,11.06,y,z,1.4,.9,Math.PI/2)}
      for(let k=0;k<n;k++){const h=46+r()*28,x=-8+k*8,R=1.5+r()*.8;for(let q=0;q<10;q++)g.add(BASE.cyl,x,h*(q+.5)/10,-5,R*(1.25-q*.03),h/10,R*(1.25-q*.03),q>5?(q%2?'#c4402f':'#e9e4d8'):'#b7b1a5');const w=new V3(x,h,-5).applyMatrix4(g.m);smoke(s,w,k)}},
    spheres(g){for(let k=0;k<3;k++){const z=-18+k*18;g.add(BASE.ball,0,9,z,6.4,6.4,6.4,k%2?'#dfe4e2':'#cfd8d6');for(let a=0;a<8;a++){const t=a*.785;g.cyl(.22,9,Math.cos(t)*5.6,4.5,z+Math.sin(t)*5.6,'#8a9397')}g.add(BASE.cyl,0,9,z,6.6,.25,6.6,'#c25a36');g.box(.8,.2,8,4,15.4,z,'#8a9397')}},
    tanks(g){for(let k=0;k<4;k++){const x=k%2?9:-9,z=k<2?-11:11,h=10+r()*4;g.add(BASE.cyl,x,h/2,z,7.6,h,7.6,pick(['#e2dfd3','#c9d3d2','#d9c7a5']));g.add(BASE.cone,x,h+.8,z,7.6,1.6,7.6,'#a9aca8');for(let a=0;a<14;a++){const t=a*.3;g.box(1.4,.12,.9,x+Math.cos(t)*8,h*(a+1)/15,z+Math.sin(t)*8,'#8c9396',0,-t)}}},
    refinery(g,L,s){for(let k=0;k<5;k++){const x=-14+k*7,h=16+r()*26,R=1.2+r()*1.3;g.cyl(R,h,x,h/2,-3,pick(['#c9cdc9','#b7bfc0','#d6cdb8']));g.add(BASE.ball,x,h,-3,R,R*.7,R,'#aab2b3');for(let y=6;y<h;y+=6){g.cyl(R+.8,.15,x,y,-3,'#8f7a3a');L.box(.22,.22,.22,x+R+.8,y+1,-3,'#fff2c0')}if(k)g.rod(new V3(x-7,8+k,-3),new V3(x,9+k,-3),.35,'#a05a3c')}
      for(let y=4;y<15;y+=3.6){g.box(34,.3,9,0,y,6,'#6d7579');for(let x=-16;x<17;x+=5)L.box(.3,.2,.2,x,y-.3,1.6,'#ffeab0')}for(let x=-17;x<18;x+=5.6)for(const z of[2,10])g.box(.35,15,.35,x,7.5,z,'#6d7579');for(let k=0;k<6;k++)g.cyl(.4,34,0,4.8+k%3*3.6,3+k*1.2,pick(['#b4553a','#c9b15a','#8fa5a8']),0,0,Math.PI/2);const h=52;g.rod(new V3(20,0,0),new V3(20,h,0),.45,'#a39a8a');for(const a of[0,2,4])g.rod(new V3(20+Math.cos(a)*7,0,Math.sin(a)*7),new V3(20,h*.8,0),.08,'#777');const w=new V3(20,h+1,0).applyMatrix4(g.m);flare(s,w)},
    cooling(g,L,s){for(const z of[-16,16]){const n=12;for(let k=0;k<n;k++){const t=k/n,R=q=>13*(.62+.75*(q-.72)**2);const y0=44*t,y1=44*(k+1)/n;for(let a=0;a<20;a++){const A=a/20*6.2832,B=(a+1)/20*6.2832,f=(R,A,y)=>new V3(Math.cos(A)*R,y,z+Math.sin(A)*R).applyMatrix4(g.m);const m=g.m.clone();g.quad(f(R(t),A,y0),f(R((k+1)/n),A,y1),f(R((k+1)/n),B,y1),f(R(t),B,y0),'#bdb9ae',[.8+.2*t,1,1,.8+.2*t])}}smoke(s,new V3(0,44,z).applyMatrix4(g.m),0,2.4)}},
    silo(g){for(let k=0;k<8;k++){const x=(k%2)*8-4,z=(k>>1)*8-12;g.cyl(3.8,24,x,12,z,'#d0c8b5');g.add(BASE.cone,x,25,z,3.9,2,3.9,'#a59c88')}g.box(5,4,36,0,27.5,0,'#8b5a44');g.rod(new V3(0,28,18),new V3(0,3,52),1.1,'#8b5a44',BASE.box);for(const z of[28,40])g.box(.5,20-z*.35,.5,0,(20-z*.35)/2,z,'#666')}
  };
  function smoke(s,w,k,sc=1){for(let i=0;i<7;i++){const sp=sprite(puff,0xffffff,6,w.x,w.y,w.z,.5,false);sp.userData={o:w,t:(i+k*.3)/7,sc};C(s).g.add(sp);W.smoke.push([chunkOf(s),sp])}}
  function flare(s,w){const a=sprite(glow,0xff8a2a,7,w.x,w.y+1,w.z,1);a.userData.fl=1;C(s).g.add(a);W.smoke.push([chunkOf(s),a])}
  const ks=Object.keys(T);let li=0;
  const lot=(s,d,k,ry)=>{const m=F(s,d,YF-.4).multiply(new M4().makeRotationY(ry||0));const g=C(s).B.at(m),L=C(s).L.at(m);T[k](g,L,s,d)};
  for(const q of[1,-1])for(let s=8010;s<12300;s+=66+r()*16){if(ROUTE.crossings.some(c=>Math.abs(s-c)<34)||s>9570&&s<9890)continue;const base=s>10250?(q>0?64:72):40;lot(s,q*(base+r()*10),ks[li++%ks.length],q>0?0:Math.PI)}
  for(let s=8040;s<12300;s+=85){if(s>9570&&s<9890)continue;lot(s,130+r()*30,pick(['stacks','shed','refinery','cooling','tanks']),r()*6);if(s<8300)lot(s,-135,pick(['stacks','cooling']),0);if(r()<.6)lot(s+30,230+r()*60,pick(['stacks','cooling','spheres']),0)}
  /* パイプラック・街灯・塀 */
  for(let s=7960;s<10250;s+=10){if(s>9570&&s<9880||ROUTE.crossings.some(c=>Math.abs(s-c)<12))continue;const y=YF-railY(s),g=C(s).B;g.at(frame(s+5,0,railY(s+5)));g.box(.2,1.8,10,-15,y+.7,0,'#9b9a92');
    g.at(frame(s+5,19,YF));if(s%20==0)for(const x of[1.6,-1.6])g.box(.3,6.4,.3,x,3,0,'#6f7a5f');if(s%20==0)g.box(4,.3,.3,0,5.8,0,'#6f7a5f');[[-1.2,'#c0563a',.34],[-.3,'#d3c9ae',.28],[.5,'#5f8d93',.3],[1.3,'#c9a338',.22]].forEach(([x,c,R])=>g.cyl(R,10.1,x,6.2+R,0,c,Math.PI/2));if(s%80==0)lamp(s,-13)}
  /* 高圧鉄塔 */
  {let pv=null;for(let s=7950;s<12300;s+=230){const d=100,y=gridY(s,d)-railY(s),g=C(s).B.at(F(s,d)),h=44;for(const x of[4,-4])for(const z of[4,-4])g.rod(new V3(x,0,z),new V3(x*.12,h,z*.12),.16,'#9ba3a6');for(let k=0;k<5;k++){const a=1-k*.17,b=a-.17,y0=k*8,y1=y0+8;for(const z of[4,-4])g.rod(new V3(4*a,y0,z*a),new V3(-4*b,y1,z*b),.07,'#9ba3a6').rod(new V3(-4*a,y0,z*a),new V3(4*b,y1,z*b),.07,'#9ba3a6')}
      const now=[];for(const yy of[30,36,42]){g.box(15,.3,.4,0,yy,0,'#9ba3a6');for(const x of[7,-7])now.push(wp(s,d+x,y+yy-1.5))}if(pv)now.forEach((b,i)=>{let a=pv[i];for(let k=1;k<=8;k++){const t=k/8,q=new V3().lerpVectors(pv[i],b,t);q.y-=9*(1-(2*t-1)**2);C(s-230*(1-t)).lines.push(a,q);a=q}});pv=now}}
  /* 港湾クレーンと船 */
  for(let s=8720;s<12200;s+=290){if(s>9500&&s<9950)continue;const g=C(s).B.at(F(s,-140,YF-.5)),c=pick(['#c8402e','#2f6fa3','#d98b2b']);for(const x of[8,-8])for(const z of[9,-9])g.box(1.1,34,1.1,x,17,z,c);for(const z of[9,-9])g.box(17,1.2,1.1,0,33,z,c).box(17,1,1,0,14,z,c);g.box(2.4,2,62,0,35,0,c,0,Math.PI/2);g.box(1,24,1,8,46,0,c);g.rod(new V3(8,58,0),new V3(-29,36,0),.2,c).rod(new V3(8,58,0),new V3(28,36,0),.2,c);g.box(5,4,5,4,38,0,'#e5e2d8');C(s).L.at(g.m).box(.6,.6,.6,8,58.6,0,'#ff4030')
    }
  for(const s of[9080,10560,11500]){const g=C(s).B.at(F(s,-200,YF-5));g.box(24,9,130,0,3,0,'#23384d').box(24.2,2,130,0,-1,0,'#8d2f28').box(16,16,14,0,15,-52,'#eceae1').box(5,7,5,0,26,-55,'#c8402e');for(let z=-36;z<56;z+=13)for(let x=-9;x<10;x+=3.1)for(let y=0;y<1+r()*4;y++)g.box(2.9,2.6,12.2,x,8.8+y*2.65,z,pick(['#b5452f','#2f6b8f','#d0a13a','#4d7a55','#8a8f93']))}
  /* 貨物ターミナル */
  const cc=['#b5452f','#2f6b8f','#4d7a55','#8a8f93','#7a3f5e','#cfa13c','#d8d5c9'];
  for(let s=10480;s<11370;s+=13){const g=C(s).B;for(const d of[-27,-30.2,-33.4])for(let y=0;y<1+r()*3;y++)if(r()<.86)g.at(F(s,d,railY(s)-.6)).box(2.9,2.6,12,0,1.3+y*2.62,0,pick(cc)).box(2.95,.12,12.05,0,2.55+y*2.62,0,'#555')}
  for(const s of[10700,10960,11220]){const g=C(s).B.at(F(s,-21,railY(s)-.6));for(const x of[13,-17])for(const z of[7,-7])g.box(.9,15,.9,x,7.5,z,'#e0a526');for(const z of[7,-7])g.box(32,1.4,1,-2,15.4,z,'#e0a526');g.box(4,2.4,15,-4,16.6,0,'#e8e4d8');g.box(3,.5,6,-4,9,0,'#333');for(const x of[-5,-3])g.box(.06,6,.06,x,12,0,'#222')}
  {const T3=TRACKS.filter(t=>t.a>10300&&t.off(11000)<0);T3.forEach((t,i)=>{for(let s=10620+i*60;s<11330;s+=15){if(r()<.2&&i!=0)continue;const m=frame(s,t.off(s),railY(s)),c=C(s).B;if(i==1)wagonGeo('tank',c.at(m),r);else if(i==2)wagonGeo('ore',c.at(m),r);else{wagonGeo('container',c.at(m),r);s+=5}}})}
  for(let s=10440;s<11390;s+=60){lamp(s,11,14);lamp(s+30,-23,14)}
  lot(11110,38,'shed',0);name(11020,9.6,3,'臨海貨物ターミナル');
  {const g=C(11392).B;for(const t of TRACKS)if(t.b==11400){g.at(frame(11396,t.off(11396),railY(11396)));g.box(2.6,.5,.5,0,1,0,'#c8201a');for(const x of[.8,-.8])g.rod(new V3(x,1,0),new V3(x,-.4,3),.12,'#8a8a85').box(.25,1.6,.3,x,.2,0,'#8a8a85')}}
}
