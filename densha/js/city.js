'use strict';
/* ───────── 大都会ルート ───────── 高層ビル街、高架ハイウェイと車、斜張橋、都心の駅、湾岸コンテナターミナル */
const bldKey=(s,d)=>((s/20|0)+5000)*10000+Math.floor(d/20)+5000;
const bldH=(s,d)=>W.bld.get(bldKey(s,d))||0;
function facadeMats(M){if(M.tw)return;const mk=(draw,lit,o)=>{const a=canvasTex(512,512,(g,w)=>draw(g,w,rng(3)),1),b=canvasTex(512,512,(g,w)=>{g.fillStyle='#000';g.fillRect(0,0,w,w);lit(g,w,rng(8))},1);return new THREE.MeshLambertMaterial({vertexColors:true,map:a,emissive:0xffffff,emissiveMap:b,emissiveIntensity:0,...o})};
  const win=(p,f)=>(g,w,r)=>{const c=w/8;for(let j=0;j<8;j++)for(let i=0;i<8;i++)if(r()<p)f(g,i*c,j*c,c,r)},L=['#ffe2a0','#fff1cf','#ffd27a','#cfe6ff'];
  M.tw=[
    /* ガラスのカーテンウォール */
    mk((g,w,r)=>{const c=w/8;for(let j=0;j<8;j++)for(let i=0;i<8;i++){const k=g.createLinearGradient(i*c,j*c,i*c+c,j*c+c),q=r()*30|0;k.addColorStop(0,`rgb(${150+q},${190+q},${212+q})`);k.addColorStop(1,`rgb(${72+q},${104+q},${130+q})`);g.fillStyle=k;g.fillRect(i*c,j*c,c,c)}g.fillStyle='#dfe6ea';for(let i=0;i<8;i++){g.fillRect(i*c,0,4,w);g.fillStyle=i%2?'#dfe6ea':'#e6ecef'}g.fillStyle='#8fa0aa';for(let j=0;j<8;j++)g.fillRect(0,j*c+c*.8,w,c*.2)},win(.42,(g,x,y,c,r)=>{g.fillStyle=L[r()*4|0];g.globalAlpha=.45+r()*.55;g.fillRect(x+5,y+2,c-6,c*.76);g.globalAlpha=1})),
    /* 石張りのオフィス */
    mk((g,w,r)=>{const c=w/8;g.fillStyle='#e8e3d8';g.fillRect(0,0,w,w);for(let j=0;j<8;j++)for(let i=0;i<8;i++){const q=r()*36|0;g.fillStyle=`rgb(${44+q},${58+q},${70+q})`;g.fillRect(i*c+c*.2,j*c+c*.18,c*.6,c*.62);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(i*c+c*.2,j*c+c*.18,c*.6,c*.16);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(i*c+c*.2,j*c+c*.8,c*.64,3)}},win(.38,(g,x,y,c,r)=>{g.fillStyle=L[r()*3|0];g.globalAlpha=.5+r()*.5;g.fillRect(x+c*.2,y+c*.18,c*.6,c*.62);g.globalAlpha=1})),
    /* ベランダのあるマンション */
    mk((g,w,r)=>{const c=w/8;g.fillStyle='#ded6c8';g.fillRect(0,0,w,w);for(let j=0;j<8;j++){g.fillStyle='#6b6d70';g.fillRect(0,j*c,w,c*.56);for(let i=0;i<8;i++){const q=r()*40|0;g.fillStyle=`rgb(${70+q},${84+q},${96+q})`;g.fillRect(i*c+c*.14,j*c+c*.08,c*.72,c*.46);if(r()<.3){g.fillStyle=['#d8d0c0','#b5c4cf','#d9b5a0'][r()*3|0];g.fillRect(i*c+c*.2,j*c+c*.2,c*.3,c*.3)}g.fillStyle='#cfc6b6';g.fillRect(i*c,j*c,c*.07,c)}g.fillStyle='#f1ebdf';g.fillRect(0,j*c+c*.56,w,c*.34);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(0,j*c+c*.9,w,c*.1)}},win(.46,(g,x,y,c,r)=>{g.fillStyle=L[r()*3|0];g.globalAlpha=.4+r()*.6;g.fillRect(x+c*.14,y+c*.08,c*.72,c*.46);g.globalAlpha=1}))]}
class Tower{constructor(){this.p=[];this.n=[];this.c=[];this.u=[]}
  /* m: 底面中心の行列 */
  box(m,w,h,d,y,col,cell=3.6){_c.set(col);const e=m.elements,P=(x,yy,z)=>[e[0]*x+e[8]*z+e[12],e[13]+yy,e[2]*x+e[10]*z+e[14]],x=w/2,z=d/2,ou=Math.floor(hash(w*9|0,h*7|0)*8)/8;
    for(const[A,B,nx,nz,L]of[[[x,z],[x,-z],1,0,d],[[-x,-z],[-x,z],-1,0,d],[[-x,z],[x,z],0,1,w],[[x,-z],[-x,-z],0,-1,w]]){const a=P(A[0],y,A[1]),b=P(B[0],y,B[1]),c=P(B[0],y+h,B[1]),q=P(A[0],y+h,A[1]),U=Math.max(1,Math.round(L/cell))/8,V=Math.round(h/cell)/8,N=[e[0]*nx+e[8]*nz,0,e[2]*nx+e[10]*nz];
      for(const[v,s,t]of[[a,0,0],[b,U,0],[c,U,V],[a,0,0],[c,U,V],[q,0,V]]){this.p.push(...v);this.n.push(...N);this.u.push(s+ou,t);const k=.82+.18*Math.min(1,(v[1]-e[13])/40);this.c.push(_c.r*k,_c.g*k,_c.b*k)}}}
  build(){const g=new THREE.BufferGeometry();for(const[k,a,n]of[['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.u,2]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));return g}}

/* 峰港タワー: ねじれながら細くなる超高層ビル。地上372m、塔頂428m */
const TWR={s:8250,d:-222,h:428};
function buildLandmark(M){
  const T=new Tower(),g=new Geo(),L=new Geo(),H=372,N=48,tw=y=>y/H*2.15,R=y=>25.5-9*Math.pow(y/H,.8)-2.5*smooth(250,H,y)+1.6*Math.sin(y/H*Math.PI),
    P=(i,y,k=1)=>{const a=i/N*Math.PI*2,c=Math.cos(a),s=Math.sin(a),r=R(y)*k/Math.pow(Math.pow(Math.abs(c),4.5)+Math.pow(Math.abs(s),4.5),1/4.5),b=a+tw(y);return[Math.cos(b)*r,y,Math.sin(b)*r]},V=q=>new V3(...q),D=7.2;
  for(let y=12;y<H-.1;y+=D){const y2=Math.min(H,y+D),dk=[.94,1.02][Math.round(y/D)%2];for(let i=0;i<N;i++){const a=P(i,y),b=P(i+1,y),c=P(i+1,y2),q=P(i,y2),e1=V(b).sub(V(a)),e2=V(q).sub(V(a)),n=e2.cross(e1).normalize(),u=i/N*6,u2=(i+1)/N*6,v=y/28.8,v2=y2/28.8,k=dk*(.86+.14*Math.min(1,y/70));
      for(const[p,s,w]of[[a,u,v],[c,u2,v2],[b,u2,v],[a,u,v],[q,u,v2],[c,u2,v2]]){T.p.push(...p);T.n.push(n.x,n.y,n.z);T.u.push(-s,w);T.c.push(k*.93,k*1.0,k*1.04)}}}
  /* 四隅をらせんに登る白い柱と光の帯 */
  for(let c=0;c<4;c++)for(let y=0;y<H+26;y+=D){const i=N/8+c*N/4,f=q=>q>H?V([P(i,H,1.03)[0]*(1-(q-H)/90),q,P(i,H,1.03)[2]*(1-(q-H)/90)]).applyAxisAngle(new V3(0,1,0),-(tw(q)-tw(H))):V(P(i,q,1.02)),a=f(y),b=f(Math.min(y+D,H+26));g.rod(a,b,1.5-.7*y/H,'#f4f5f3');const o=q=>q.clone().multiply(new V3(1.05,1,1.05));L.rod(o(a),o(b),.42,'#ffd98a')}
  /* 展望台、屋上の輪、塔 */
  for(const[y,r,h]of[[232,1.16,9],[330,1.2,7]]){const q=R(y)*r*1.14;g.cyl(q,1.6,0,y,0,'#f1f2f0').cyl(q,1.6,0,y+h,0,'#f1f2f0').cyl(q*.97,h-1.6,0,y+h/2,0,'#2a4252');L.cyl(q*1.004,.7,0,y+1.3,0,'#ffe9b8').cyl(q*1.004,.7,0,y+h-1.3,0,'#ffe9b8')}
  g.cyl(R(H)*1.02,1.4,0,H,0,'#c9cfd1').cyl(5,20,0,H+9,0,'#dfe3e4',0,0,0).cyl(1.6,28,0,H+32,0,'#eef0ef').cyl(.55,14,0,H+49,0,'#e0533a');
  for(let i=0;i<32;i++){const a=i/32*Math.PI*2,b=(i+1)/32*Math.PI*2,r=R(H)*.82,A=new V3(Math.cos(a)*r,H+26,Math.sin(a)*r),B=new V3(Math.cos(b)*r,H+26,Math.sin(b)*r);g.rod(A,B,1.1,'#f4f5f3');L.rod(A.clone().setY(H+27.3),B.clone().setY(H+27.3),.45,'#8fe6ff')}
  /* 足元: 円形の低層階、広場、池、並木 */
  for(const[r,h,y]of[[46,.5,0],[36,7,.4],[31,6,7.4]])g.cyl(r,h,0,y+h/2,0,r>40?'#d5cfc2':'#e6e3da');L.cyl(36.15,2.6,0,3.4,0,'#ffe7b2').cyl(31.15,1.8,0,10.6,0,'#ffe7b2');
  for(let i=0;i<28;i++){const a=i/28*Math.PI*2,c=Math.cos(a),s=Math.sin(a);g.box(1,7,1,c*37,3.6,s*37,'#f4f5f3');if(i%2){g.cyl(.22,3.4,c*43,1.9,s*43,'#6b5a45').add(BASE.ico,c*43,4.6,s*43,2.1,1.8,2.1,i%4==1?'#6da648':'#5c9440')}}
  for(const a of[.5,2.1,3.7,5.3])g.cyl(3.1,.3,Math.cos(a)*40.5,.6,Math.sin(a)*40.5,'#4f9fb8');
  const G=new THREE.Group();G.applyMatrix4(frame(TWR.s,TWR.d,railY(TWR.s)-.7));const a=new THREE.Mesh(T.build(),W.twm=M.twL||(M.twL=M.tw[0].clone())),b=new THREE.Mesh(g.build(),M.prop),c=new THREE.Mesh(L.build(),M.lit);for(const m of[a,b]){m.castShadow=true;m.receiveShadow=true}G.add(a,b,c);
  const r1=new Geo();for(const y of[H+56.5,H+20])r1.box(1.6,1.6,1.6,y>H+50?0:R(H),y,0,'#ff2a1c');const red=new THREE.Mesh(r1.build(),M.lit);G.add(red);W.scene.add(G);W.extra.push(G);W.anim.push((t,dt,s0)=>{G.visible=s0>5200||!!GAME.city;red.visible=t%1.6<.9});Neon.towerShow(G,P,H)}

function buildCity(C,M){
  facadeMats(M);M.glowPts=M.glowPts||new THREE.PointsMaterial({map:W.glow,color:0xffdca0,size:7,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  const r=rng(2030),pick=a=>a[r()*a.length|0],ry=railY,F=(s,d,y=-.7)=>frame(s,d,ry(s)+y),pt=(s,d,y)=>{const c=C(s);(c.pts||(c.pts=[])).push(wp(s,d,y))};
  const tw=(s,i)=>{const c=C(s);c.tw=c.tw||[new Tower(),new Tower(),new Tower()];return c.tw[i]};
  const GL=['#ffffff','#e3f0f5','#d5e6ee','#cfdde0'],OF=['#ffffff','#f1e6d4','#d9d2c8','#e9d6c2','#c9cfd2'],AP=['#ffffff','#f4e9db','#e6ddd2','#ecd2be'];
  const reg=(s,d,w,l,h)=>{for(let a=s-l/2-10;a<=s+l/2+10;a+=10)for(let b=d-w/2-10;b<=d+w/2+10;b+=10){const k=bldKey(a,b);if((W.bld.get(k)||0)<h)W.bld.set(k,h)}};
  Metro.plan();
  /* ── ビル ── */
  const tall=s=>.3+.95*Math.exp(-(((s-8250)/1050)**2))+.35*Math.exp(-(((s-10700)/700)**2));
  const BL=[];
  const tower=(s,d,w,l,h)=>{let ba=0;const nr=Metro.near(s,d);h=Math.min(h,20+nr*1.05);const m=F(s,d),g=C(s).B.at(m),L=C(s).L,ty=h>70?(r()<.72?0:1):h>38?(r()<.35?0:r()<.6?1:2):r()<.5?1:2,col=pick([GL,OF,AP][ty]),T=tw(s,ty);let nt=1;
    if(h>60&&r()<.6){/* 段々にすぼまる */const a=h*(.45+r()*.2),b=h*.82;nt=.58;ba=a;T.box(m,w,a,l,0,col);T.box(m,w*.8,b-a,l*.8,a,col);T.box(m,w*.58,h-b,l*.58,b,col);g.box(w+.4,.8,l+.4,0,a,0,'#b9bec0').box(w*.8+.4,.8,l*.8+.4,0,b,0,'#b9bec0').box(w*.58+.4,.8,l*.58+.4,0,h,0,'#a5abad')}
    else{T.box(m,w,h,l,0,col);g.box(w+.5,.9,l+.5,0,h,0,'#aeb2b2').box(w*.45,3.2,l*.35,w*.1,h+1.6,-l*.12,'#8e9496');for(let k=0;k<3;k++)g.box(2.4,1.5,2.4,(r()-.5)*w*.7,h+1,(r()-.5)*l*.7,'#c6cac9')}
    g.box(w+.8,4.4,l+.8,0,2.2,0,pick(['#6d7378','#8d857a','#545b61']));L.at(m);for(const q of[1,-1])L.box(.1,2.4,l*.8,q*(w/2+.46),2,0,r()<.8?'#ffe6b4':'#b8d8ea');
    if(h>80){g.cyl(.35,16,0,h+8,0,'#d8d8d4');L.box(.8,.8,.8,0,h+16.2,0,'#ff3a28');if(r()<.5)L.box(w*nt+.1,1,.3,0,h-3,-l*nt/2-.2,pick(['#7fe0ff','#ffd36b','#ff8fb0']))}BL.push({s,d,w,l,h,nt,a:ba});reg(s,d,w,l,h+4)};
  const free=(s,d,w)=>{const h=hwyD(s);return Math.hypot(s-TWR.s,d-TWR.d)>w*.62+50&&Metro.clear(s,d,w)&&!(Math.abs(d-h)<w/2+15)&&!(Math.abs(s-9700)<30)&&!(s>7560&&s<7740&&d<-170&&d>-250)};
  for(let s=6340;s<12400;s+=44){const t=tall(s);
    for(const[d0,sp]of[[41,0],[84,.15],[128,.3],[176,.45],[230,.6],[290,.8],[360,.9]]){const w=22+r()*13,l=26+r()*13,d=d0+(r()-.5)*6+w*.1;if(s>7930&&s<8270&&d0<60)continue;if(!free(s,d,w)||r()<.06)continue;tower(s+(r()-.5)*4,d,Math.min(w,30),Math.min(l,37),(14+r()*26+Math.pow(r(),1.6)*150*t)*(1+sp*.25*t))}
    if(s<9330)for(const[d0,sp]of[[-33,0],[-78,.15],[-124,.3],[-172,.5],[-226,.7],[-290,.9]]){if(s>9080&&d0<-100)continue;const w=22+r()*13,l=26+r()*13;if(!free(s,d0,w)||r()<.06)continue;tower(s+(r()-.5)*4,d0-w*.1,Math.min(w,30),Math.min(l,37),(14+r()*24+Math.pow(r(),1.6)*140*t)*(1+sp*.25*t))}}
  /* 空き地を低い建物と小さな公園で埋める */
  for(let s=6350;s<12380;s+=33)for(let d=-300;d<390;d+=31){if(Math.abs(d)<30||d<0&&(s>9330||s>9080&&d<-60))continue;const a=s+(r()-.5)*6,b=d+(r()-.5)*5;if(bldH(a,b)||bldH(a+9,b)||bldH(a-9,b)||bldH(a,b+9)||bldH(a,b-9)||!free(a,b,20)||s>7930&&s<8270&&Math.abs(d)<60)continue;
    if(r()<.68)tower(a,b,15+r()*5,17+r()*7,7+r()*17);else{const g=C(a).B.at(F(a,b));g.box(20,.2,22,0,.1,0,'#7a9c58').box(2.2,.24,22,0,.11,0,'#d0c6ac');for(let k=0;k<6;k++){const x=(r()<.5?-1:1)*(3.5+r()*5),z=(r()-.5)*18,q=.7+r()*.5;g.cyl(.18*q,3*q,x,1.5*q,z,'#6b5a45').add(BASE.ico,x,4*q,z,2*q,1.7*q,2*q,pick(['#5c9440','#78a848','#4c8238']))}}}
  /* ── 道路(線路の左、高架の下を通る) ── */
  const road=(a,b,D,w,y,st=10)=>{for(let s=a;s<b;s+=st){const g=C(s).B;g.at(new M4());const A=D(s),B2=D(s+st),Y=y;g.quad(wp(s,A+w/2,Y),wp(s,A-w/2,Y),wp(s+st,B2-w/2,Y),wp(s+st,B2+w/2,Y),'#4a4c50')}};
  const ln=(s,D,o,y,l,c='#e9e7da')=>{const g=C(s).B;g.at(new M4());const A=D(s)+o,B2=D(s+l)+o;g.quad(wp(s,A+.1,y),wp(s,A-.1,y),wp(s+l,B2-.1,y),wp(s+l,B2+.1,y),c)};
  const ST=()=>17.2;road(6330,10200,ST,12,-.36);for(let s=6330;s<10190;s+=10){ln(s,ST,0,-.33,10,'#e2b33a');for(const o of[3,-3])ln(s,ST,o,-.33,5);const g=C(s).B.at(F(s+5,0));g.box(3,.34,10,24.8,.32,0,'#a9a7a0').box(.4,.36,10,23.1,.34,0,'#c9c7bf').box(.4,.36,10,11,.34,0,'#c9c7bf');g.box(.12,1.1,10,9.6,.75,0,'#9aa3a6').box(.12,1.1,10,-8.4,.75,0,'#9aa3a6');if(s<9330)g.box(3.4,.3,10,-10.6,.3,0,'#a9a7a0')}
  for(let s=6350;s<10180;s+=40){const g=C(s).B.at(F(s,10.6));g.cyl(.09,8,0,4,0,'#5c6468').box(2,.1,.2,1,8,0,'#5c6468');C(s).L.at(g.m).box(.9,.1,.3,1.8,7.9,0,'#fff0c8');pt(s,12.4,7.1)}
  /* 交差点の横断歩道と信号 */
  for(const s of[6700,7360,7640,8420,8860,9240]){for(let k=0;k<9;k++)ln(s+k*.0,()=>12+k*1.2,0,-.32,3.4);const g=C(s).B.at(F(s-1,23.6));g.cyl(.1,6,0,3,0,'#5c6468').box(5,.1,.1,-2.5,5.9,0,'#5c6468').box(1.5,.5,.3,-4,5.9,0,'#2b2f31');C(s).L.at(g.m).box(.34,.34,.1,-4.4,5.9,-.2,'#37e6a0')}
  /* ── 高架ハイウェイ ── */
  const HY=12.6,deck=(s,e)=>{const g=C(s).B;g.at(new M4());const a=hwyD(s),b=hwyD(e),Q=(x,y,t)=>wp(t?e:s,(t?b:a)+x,y),c='#a9a79f',q=(p1,p2,p3,p4,k)=>g.quad(p1,p2,p3,p4,k);
      q(Q(11,HY,0),Q(-11,HY,0),Q(-11,HY,1),Q(11,HY,1),'#515357');q(Q(-11,HY-1.7,0),Q(11,HY-1.7,0),Q(11,HY-1.7,1),Q(-11,HY-1.7,1),'#8b8a84');
      for(const z of[1,-1]){const o=z*11,f=z*11.5;const A=[Q(f,HY+1.1,0),Q(f,HY-1.7,0),Q(f,HY-1.7,1),Q(f,HY+1.1,1)],I=[Q(o,HY+1.1,0),Q(o,HY,0),Q(o,HY,1),Q(o,HY+1.1,1)];if(z>0){q(A[0],A[1],A[2],A[3],c);q(I[3],I[2],I[1],I[0],c);q(A[0],A[3],I[3],I[0],'#c9c7be')}else{q(A[3],A[2],A[1],A[0],c);q(I[0],I[1],I[2],I[3],c);q(I[0],I[3],A[3],A[0],'#c9c7be')}}};
  for(let s=6310;s<12380;s+=10){deck(s,s+10);ln(s,hwyD,0,HY+.04,10,'#e8e6dc');if(s%20<10)for(const o of[4,7.6,-4,-7.6])ln(s,hwyD,o,HY+.04,6)}
  for(let s=6320;s<12380;s+=30){const h=hwyD(s),g=C(s).B.at(F(s,0));
    if(Math.abs(h)<9){/* 線路をまたぐ門形の橋脚 */for(const x of[10.4,-10.4])g.box(1.5,12,1.9,x,5.4,0,'#b3b1a8').box(1.9,1,2.3,x,.3,0,'#8f8d86');g.box(23.5,1.6,2.2,0,10.9,0,'#b3b1a8');for(const x of[10.4,-10.4])for(let k=0;k<4;k++)g.box(1.56,.28,1.96,x,.9+k*.56,0,k%2?'#e8c22a':'#222')}
    else if(!(h>8&&h<26)&&!(h<-6&&h>-9)){g.box(2.4,10.8,2,h,5,0,'#b3b1a8').box(17,1.5,2.2,h,10.9,0,'#b3b1a8')}
    if(s%60==20)for(const x of[11.3,-11.3]){g.cyl(.08,7,h+x,HY+4.2,0,'#6b7276');C(s).L.at(g.m).box(1.6,.1,.3,h+x*.93,HY+7.6,0,'#ffe0a0');pt(s,h+x*.9,HY+6.4)}}
  /* 高架の案内標識 */
  for(const[s,a,b]of[[6980,'都心中央','1km'],[7600,'湾岸線','直進'],[8700,'コンテナターミナル','2km'],[9900,'港口','出口']]){const h=hwyD(s);C(s).B.at(F(s,h)).box(.3,6.4,.3,11.2,HY+3.8,0,'#8f979a').box(.3,6.4,.3,-11.2,HY+3.8,0,'#8f979a').box(22.6,.4,.4,0,HY+7,0,'#8f979a');W.neon.push(board(s-.3,h+5,HY+5.6,7.4,2.5,(g,w,H)=>{g.fillStyle='#126b4a';g.fillRect(0,0,w,H);g.strokeStyle='#fff';g.lineWidth=6;g.strokeRect(8,8,w-16,H-16);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font=`900 ${H*.34}px ${JF}`;g.fillText(a,w/2,H*.36,w*.9);g.font=`700 ${H*.24}px ${JF}`;g.fillText(b,w/2,H*.72)},-1,64))}
  /* ── 縦看板 ── */
  const SG=['星空ホテル','港湾信金','喫茶ランプ','鉄道模型','みなと食堂','カラオケ月','本の森','中華 龍華','銭湯 湯の花','電気街','映画 銀幕','寿司 海原','時計店','楽器のオト','パン工房','薬局 みどり'];let si=0;
  for(let s=6480;s<9260;s+=62){if(s>7900&&s<8280)continue;for(const d of[25.6,-12.6]){if(r()<.2)continue;const n=SG[si++%SG.length],c=pick([['#c8202c','#fff'],['#0f4fa8','#fff'],['#f2c21a','#1a1a1a'],['#fff','#b3202a'],['#0d7a5a','#fff'],['#3b1f63','#ffd86b']]),h=1.15*n.length+.8;W.neon.push(board(s,d,6+h/2+r()*4,1.5,h,(g,w,H)=>{g.fillStyle=c[0];g.fillRect(0,0,w,H);g.strokeStyle=c[1];g.lineWidth=5;g.strokeRect(6,6,w-12,H-12);g.fillStyle=c[1];g.textAlign='center';g.textBaseline='middle';g.font=`900 ${w*.66}px ${JF}`;[...n].forEach((x,i)=>g.fillText(x,w/2,(i+.5)*(H-20)/n.length+12))},-1,64))}}
  /* ── 都心中央駅 ── */
  for(let s=7975;s<8215;s+=5){const g=C(s).B.at(frame(s+2.5,0,ry(s)));g.box(4.8,1.5,5.05,4.3,.2,0,'#b5b1a7').box(.4,.06,5.05,2.1,.98,0,'#f0c832');if(s>=8000){g.box(6,.22,5.1,4.5,4.6,0,'#dfe4e6');if(s%10==0)g.box(.25,3.6,.25,5.9,2.8,0,'#8a9296')}}
  {const g=C(8080).B.at(F(8080,0));g.box(44,.8,30,5,8.6,0,'#c9cdcf').box(45,.9,31,5,14.4,0,'#e4e8ea');tw(8080,0).box(F(8080,5),43,5,29,8.9,'#e3f0f5',2.5);for(const x of[-11,10,24])for(const z of[12,-12])g.box(1.2,8.6,1.2,x,4.2,z,'#b3b1a8');g.box(40,.5,.5,5,15.2,-15.4,'#1f6fb0')}
  W.neon.push(board(8064,5,12.2,16,2.4,(g,w,H)=>{g.fillStyle='#123a63';g.fillRect(0,0,w,H);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font=`900 ${H*.62}px ${JF}`;g.fillText('都心中央駅',w/2,H*.54)},-1,48));
  for(const s of[8020,8140])W.neon.push(board(s,6.2,2.9,3.4,1.1,(g,w,H)=>{g.fillStyle='#fff';g.fillRect(0,0,w,H);g.fillStyle='#1f6fb0';g.fillRect(0,H*.76,w,H*.12);g.fillStyle='#111';g.textAlign='center';g.textBaseline='middle';g.font=`700 ${H*.44}px ${JF}`;g.fillText('都心中央',w/2,H*.42)}));
  const person=(g,x,y,z)=>{const c=pick(['#33475b','#8a2f3a','#c9b38a','#2f6b58','#55606a','#d8d4c8']);g.box(.34,.8,.24,x,y+.4,z,'#2b2e33').box(.46,.66,.28,x,y+1.12,z,c);g.add(BASE.ball,x,y+1.62,z,.13,.16,.14,'#e2b48f')};
  for(let k=0;k<46;k++){const s=7985+r()*215;person(C(s).B.at(frame(s,0,ry(s))),3+r()*3,.96,0)}for(let k=0;k<130;k++){const s=6400+r()*2900;person(C(s).B.at(F(s,0)),r()<.6?24+r()*2:-9.6-r()*2,.46,0)}
  /* ── 峰港タワー ── */
  buildLandmark(M);reg(TWR.s,TWR.d,44,44,TWR.h+6);
  W.neon.push(board(TWR.s-39,TWR.d,10.6,17,3,(g,w,H)=>{g.fillStyle='#17324a';g.fillRect(0,0,w,H);g.fillStyle='#ffe6ac';g.textAlign='center';g.textBaseline='middle';g.font=`900 ${H*.66}px ${JF}`;g.fillText('峰港タワー',w/2,H*.54)},-1,48));
  /* ── 電波塔 ── */
  {const g=C(7650).B.at(F(7650,-210)),L=C(7650).L,H=235,R=y=>17*Math.pow(1-y/H,1.5)+1.1;for(let k=0;k<16;k++){const a=k*H/16,b=(k+1)*H/16,c=k%2?'#f2efe8':'#d8432f';for(let i=0;i<4;i++){const t=i*Math.PI/2+.785,u=t+Math.PI/2,P=(q,y)=>new V3(Math.cos(q)*R(y),y,Math.sin(q)*R(y));g.rod(P(t,a),P(t,b),.5*(1-k/24),c).rod(P(t,a),P(u,b),.2,c).rod(P(u,a),P(t,b),.2,c).rod(P(t,b),P(u,b),.22,c)}}g.box(16,5,16,0,96,0,'#e9ecee').box(9,4,9,0,158,0,'#e9ecee');L.at(g.m).box(16.3,1.8,16.3,0,96.6,0,'#ffe3a0').box(9.3,1.4,9.3,0,158.4,0,'#ffe3a0').box(1.4,1.4,1.4,0,H+1,0,'#ff3a28');for(const y of[60,125,190])L.box(.9,.9,.9,R(y),y,0,'#ff6a3a');reg(7650,-210,30,30,238)}
  /* ── 湾をまたぐ斜張橋 ── */
  {const s=9700,Y=27,c='#eceeee';for(let d=-800;d<420;d+=20){const g=C(s).B.at(F(s,d+10,0));g.box(20.2,1.6,17,0,Y,0,'#b9bdbd').box(20.2,1.2,.3,0,Y+1.3,8.5,c).box(20.2,1.2,.3,0,Y+1.3,-8.5,c).box(20.2,.06,15.6,0,Y+.83,0,'#515357').box(9,.05,.2,0,Y+.88,0,'#e8e6dc');if((d>-30||d<-470)&&Math.abs(d+10)>14&&Math.abs(d+10-17)>9&&Math.abs(d+10-90)>15&&Math.abs(d+10-209)>14&&Math.abs(d+10+134)>10&&d%40==0)g.box(3,Y+8,4,0,Y/2-4.5,0,'#b3b1a8');if(d%60==0)pt(s,d,Y+7)}
    for(const d0 of[-70,-430]){const g=C(s).B.at(F(s,d0,0));for(const q of[1,-1]){g.rod(new V3(0,-9,q*12),new V3(0,Y+18,q*10),1.9,c,BASE.box).rod(new V3(0,Y+18,q*10),new V3(0,Y+74,q*1.6),1.6,c,BASE.box)}g.box(3,2.4,24,0,Y-3,0,c).box(2.6,6,5,0,Y+74,0,c);C(s).L.at(g.m).box(1,1,1,0,Y+78,0,'#ff3a28');for(let k=1;k<=9;k++)for(const q of[1,-1])for(const z of[8,-8])C(s).lines.push(wp(s+z,d0+q*k*18.5,Y+1),wp(s+z*.12,d0,Y+38+k*3.8));reg(s,d0,10,26,Y+82)}}
  /* ── 観覧車 ── */
  {const s=9440,d=-104,R=34,f=F(s,d),root=new THREE.Group();root.applyMatrix4(f);const sg=new Geo();for(const z of[3,-3])for(const q of[1,-1])sg.rod(new V3(q*15,0,z*2),new V3(0,R+5,z),.6,'#f2f2ee');sg.box(26,1,14,0,.3,0,'#a9a7a0');const st=new THREE.Mesh(sg.build(),M.prop);st.castShadow=true;root.add(st);const wh=new THREE.Group();wh.position.y=R+5;const wg=new Geo(),lg=new Geo();for(let k=0;k<24;k++){const a=k/24*Math.PI*2,b=(k+1)/24*Math.PI*2;for(const z of[1.6,-1.6]){wg.rod(new V3(Math.cos(a)*R,Math.sin(a)*R,z),new V3(Math.cos(b)*R,Math.sin(b)*R,z),.28,'#e8ecee');if(k%2==0)wg.rod(new V3(0,0,z),new V3(Math.cos(a)*R,Math.sin(a)*R,z),.14,'#e8ecee')}lg.box(.7,.7,.4,Math.cos(a)*R*.97,Math.sin(a)*R*.97,2,['#ff5a7a','#ffd24a','#4ad6ff','#7dff9a'][k%4])}wg.cyl(1.6,5,0,0,0,'#c8402f',Math.PI/2);wh.add(new THREE.Mesh(wg.build(),M.prop),new THREE.Mesh(lg.build(),M.lit));
    const cb=[];for(let k=0;k<16;k++){const g=new Geo();g.cyl(1.5,2.6,0,-1.9,0,['#e2483a','#2f7fc0','#f0b92a','#3f9a5a'][k%4]).cyl(1.54,1,0,-1.5,0,'#25323a').cyl(1.6,.2,0,-.5,0,'#f2f2ee');const m=new THREE.Mesh(g.build(),M.prop);wh.add(m);cb.push(m)}root.add(wh);W.scene.add(root);W.extra.push(root);W.anim.push((t,dt,s0)=>{root.visible=Math.abs(s0-s)<(GAME.city?3000:1500);if(!root.visible)return;wh.rotation.z=t*.05;cb.forEach((m,k)=>{const a=k/16*Math.PI*2;m.position.set(Math.cos(a)*R,Math.sin(a)*R,0);m.rotation.z=-wh.rotation.z})});reg(s,d,14,74,80)}

  /* ── 湾岸の倉庫街と公園 ── */
  let no=1;for(let s=9540;s<10250;s+=66){if(Math.abs(s-9700)<38)continue;for(const d of[-42,-92]){if(!Metro.clear(s,d,30))continue;const f=F(s,d),g=C(s).B.at(f),c=pick(['#d9d4c6','#c4ced4','#b86a4a','#8fa6ad']),h=11+r()*4,w=34,l=50;g.box(w,h,l,0,h/2,0,c).box(w+1,.5,l+1,0,h+.2,0,'#e6e8e6').box(w+1.4,.4,l*.96,0,4.6,0,'#8e9496');for(let z=-l/2+3;z<l/2;z+=3.2)for(const q of[1,-1])g.box(.2,h,.24,q*(w/2+.06),h/2,z,'#8f979a');for(let z=-l/2+6;z<l/2-3;z+=8)for(const q of[1,-1])g.box(.25,3.8,5.4,q*(w/2+.12),2,z,'#50606a');for(let z=-18;z<=18;z+=12)g.box(5,1.2,2.4,0,h+.9,z,'#b9bebe');C(s).L.at(f);for(let z=-l/2+6;z<l/2-3;z+=16)C(s).L.box(.3,.2,1.2,w/2+.3,4.9,z,'#ffe3a6');reg(s,d,w,l,h+3);
      if(d>-50)W.neon.push(board(s-l/2-.3,d,h*.62,9,3.4,(g,W2,H)=>{g.fillStyle=c;g.fillRect(0,0,W2,H);g.fillStyle='#1d3c5c';g.textAlign='center';g.textBaseline='middle';g.font=`900 ${H*.6}px ${JF}`;g.fillText('湾岸倉庫 '+(no++),W2/2,H*.54,W2*.94)},-1,40))}}
  for(let s=9356;s<9520;s+=4)C(s).B.at(F(s+2,-80)).box(122,.16,4.05,0,.12,0,'#7fa35a');for(let s=9356;s<9520;s+=4)C(s).B.at(F(s+2,-38)).box(6,.2,4.05,0,.16,0,'#d8cdb0');
  for(let i=0;i<40;i++){const s=9362+r()*150,d=-24-r()*116;if(Math.hypot(s-9440,d+104)<24||Math.abs(d+38)<5)continue;const g=C(s).B.at(F(s,d)),k=.8+r()*.5;g.cyl(.2*k,3.4*k,0,1.7*k,0,'#6b5a45');for(let j=0;j<4;j++)g.add(BASE.ico,(r()-.5)*2*k,(3.8+r())*k,(r()-.5)*2*k,1.5*k,1.1*k,1.5*k,pick(['#5c9440','#78a848','#4c8238']))}
  for(let i=0;i<34;i++){const s=9360+r()*155;person(C(s).B.at(F(s,0)),-36-r()*5,.2,0)}

  /* ── 湾岸コンテナターミナル ── */
  const CC=['#b5452f','#2f6b8f','#4d7a55','#8a8f93','#7a3f5e','#cfa13c','#e4e1d6','#c8742a','#2b4f86'];
  for(let s=10290;s<11385;s+=10)C(s).B.at(F(s+5,-88)).box(124,.2,10.05,0,.3,0,s%20?'#8a8c8c':'#868888');
  const block=(s,l)=>{for(let i=0;i<6;i++){const h=1+(r()*4.6|0);for(let y=0;y<h;y++)C(s).B.at(F(s,l-i*2.75)).box(2.5,2.55,12.1,0,1.75+y*2.6,0,pick(CC))}};
  for(let s=10330;s<11380;s+=12.9){if(((s-10330)/12.9|0)%16>13)continue;for(const l of[-29,-58,-87])block(s,l)}
  /* タイヤ式の門形クレーン */
  const rtg=(s,l,y0)=>{const f=F(s,l-6.9),g=C(s).B.at(f);for(const x of[10.6,-10.6]){for(const z of[4.6,-4.6])g.box(.8,18,.8,x,9.4,z,'#e9edf0');g.box(1.2,1,11,x,18.4,0,'#e9edf0').box(1.1,1.4,12,x,1.1,0,'#2f6fb0');for(const z of[4.6,-4.6])g.cyl(.7,.6,x,.9,z,'#1d1f21',0,0,Math.PI/2)}for(const z of[3.6,-3.6])g.box(22,1.3,.9,0,19,z,'#2f6fb0');g.box(3.4,2,8,-3+r()*8,20.4,0,'#f0c12a');const tx=-4+r()*8;g.box(2.5,.4,11.8,tx,y0,0,'#f0c12a').box(2.5,2.55,12.1,tx,y0-1.5,0,pick(CC));for(const z of[3,-3])g.box(.07,19-y0,.07,tx,(19+y0)/2,z,'#222');C(s).L.at(f).box(.6,.3,.6,9,17.6,0,'#fff3cf').box(.6,.3,.6,-9,17.6,0,'#fff3cf');pt(s,l-6.9,16.5)};
  for(const[s,l,y]of[[10420,-29,15],[10760,-29,12],[11130,-29,16],[10540,-58,14],[10930,-58,11],[11280,-58,15],[10660,-87,13],[11040,-87,16]])rtg(s,l,y);
  /* 岸壁の大型クレーン */
  for(let s=10360;s<11380;s+=118){const f=F(s,-138),g=C(s).B.at(f),c=['#2f6fb0','#d8432f','#f0f2f2'][(s/118|0)%3],k='#e9edf0';for(const x of[11,-9])for(const z of[9,-9])g.box(1.4,42,1.4,x,21,z,c);for(const z of[9,-9])g.box(21,1.5,1.4,1,41,z,c).box(21,1.2,1.2,1,15,z,c).rod(new V3(11,15,z),new V3(-9,41,z),.45,c);for(const x of[11,-9])g.box(1.3,1.5,19,x,41,0,c).box(1.3,1.2,19,x,15,0,c);const up=(s/118|0)%4==2;
    if(up){g.rod(new V3(-9,43,3.5),new V3(-26,92,3.5),.9,c,BASE.box).rod(new V3(-9,43,-3.5),new V3(-26,92,-3.5),.9,c,BASE.box)}else for(const z of[3.5,-3.5])g.box(62,1.9,1.1,-38,43.4,z,c);for(const z of[3.5,-3.5])g.box(34,1.9,1.1,9,43.4,z,c);g.rod(new V3(-9,42,0),new V3(-4,66,0),.8,c,BASE.box).rod(new V3(11,42,0),new V3(-4,66,0),.6,c,BASE.box);if(!up)for(const x of[-36,-60])g.rod(new V3(-4,66,0),new V3(x,44,0),.16,k);g.rod(new V3(-4,66,0),new V3(24,44,0),.16,k).box(9,4.4,8,14,46.4,0,k);const tx=up?-2:-28-r()*20;g.box(3.4,1.6,6,tx,41.6,0,'#f0c12a').box(2.4,2.4,2.2,tx+3.4,40.4,0,'#25323a');if(!up){const y=22+r()*12;g.box(2.5,.4,11.8,tx,y,0,'#f0c12a').box(2.5,2.55,12.1,tx,y-1.5,0,pick(CC));for(const z of[3,-3])g.box(.08,41-y,.08,tx,(41+y)/2,z,'#222')}
    C(s).L.at(f).box(.9,.9,.9,-4,67,0,'#ff3a28').box(1,.4,1,-20,42,0,'#fff3cf').box(1,.4,1,5,42,0,'#fff3cf');pt(s,-160,40);pt(s,-134,39);reg(s,-140,60,24,68)}
  /* コンテナ船 */
  const vessel=(s0,hc)=>{const f=F(s0,-181,-5.4),g=C(s0).B.at(f);g.box(34,15,250,0,4.6,0,hc).box(34.3,3.4,250,0,-2.2,0,'#8d2f28').box(34.2,.7,250.4,0,11.6,0,'#e9e6dc');g.add(BASE.cyl,0,5.2,125,17,13.8,20,hc).add(BASE.cyl,0,11.9,125,17.1,.7,20.1,'#e9e6dc');g.box(32,27,13,0,25,-88,'#f1f0ea').box(38,3.4,9,0,37,-88,'#f1f0ea').box(10,14,10,0,24,-106,'#2b4f86').box(5,6,5,0,33,-106,'#d8432f').cyl(.4,14,0,46,-88,'#ddd');C(s0).L.at(f).box(38.2,1.3,9.2,0,37.4,-88,'#ffe9b0');for(let k=0;k<6;k++)C(s0).L.box(32.2,.8,10,0,16+k*3.4,-88,'#b98f4a');
    for(let z=-70;z<112;z+=13){const hh=3+(r()*4|0);for(let x=0;x<12;x++){const h=Math.max(2,hh-(r()*2|0));for(let y=0;y<h;y++)if(y>=h-2||x==0||x==11)g.box(2.5,2.55,12.2,-15.2+x*2.76,13.3+y*2.6,z,pick(CC))}}reg(s0,-181,36,250,44)};
  vessel(10560,'#1d3557');vessel(11090,'#25604a');
  {const f=F(10830,-430,-5.4),g=C(10830).B.at(f.clone().multiply(new M4().makeRotationY(.9)));g.box(20,9,120,0,3,0,'#8c2f2a').box(16,12,12,0,13,-44,'#f1f0ea');for(let z=-28;z<50;z+=13)for(let x=-7;x<8;x+=2.8)for(let y=0;y<3;y++)g.box(2.5,2.5,12,x,8.9+y*2.6,z,pick(CC))}
  /* 留置中の貨車・照明塔・管理棟・車止め */
  TRACKS.filter(t=>t.a>10300&&t.off(11000)<0).forEach((t,i)=>{for(let s=10640+i*50;s<11330;s+=20){if(r()<.18)continue;wagonGeo('container',C(s).B.at(frame(s,t.off(s),ry(s))),r)}});
  for(let s=10340;s<11390;s+=105)for(const d of[-22,-114]){const g=C(s).B.at(F(s,d));g.cyl(.4,32,0,16,0,'#aab0b2').cyl(2,.8,0,31,0,'#6b7276');C(s).L.at(g.m).cyl(2.1,.4,0,30.4,0,'#fff3cf');pt(s,d,29.5);pt(s,d+1,29)}
  for(let s=10260;s<11390;s+=10)C(s).B.at(F(s+5,0)).box(.15,2,10,10,1.2,0,'#9aa3a6').box(3,.3,10,24.8,.3,0,'#a9a7a0');road(10200,11400,ST,12,-.36);for(let s=10200;s<11390;s+=10)ln(s,ST,0,-.33,10,'#e2b33a');
  W.neon.push(board(10330,-10.5+4,9.6,15,2.4,(g,w,H)=>{g.fillStyle='#0f4f7a';g.fillRect(0,0,w,H);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font=`900 ${H*.58}px ${JF}`;g.fillText('湾岸コンテナターミナル',w/2,H*.54,w*.94)},-1,48));{const g=C(10331).B.at(F(10330.4,0));for(const x of[9.4,-20.6])g.box(.7,12,.7,x,6,0,'#8f979a');g.box(30.7,.7,.7,-5.6,11.9,0,'#8f979a')}
  {const g=C(11392).B;for(const t of TRACKS)if(t.b==11400){g.at(frame(11396,t.off(11396),ry(11396)));g.box(2.6,.5,.5,0,1,0,'#c8201a');for(const x of[.8,-.8])g.rod(new V3(x,1,0),new V3(x,-.4,3),.12,'#8a8a85').box(.25,1.6,.3,x,.2,0,'#8a8a85')}}

  Neon.build(C,BL);
  Metro.build(C,M,reg);
  /* ── 走る車 ── */
  const car=(c,ty)=>{const g=new Geo(),l=new Geo();if(ty=='car'){g.box(1.75,.62,4.3,0,.72,0,'#fff').box(1.55,.55,2.3,0,1.28,-.2,'#1e272d').box(1.5,.08,2,0,1.58,-.25,'#fff')}else if(ty=='bus'){g.box(2.4,2.5,10.5,0,1.75,0,'#fff').box(2.44,.9,9.6,0,2.2,.1,'#1e272d').box(2.42,.3,10.52,0,1.1,0,'#d8432f')}else{g.box(2.35,2.5,2.2,0,1.75,5.6,'#f2f2ee').box(2.2,.9,.1,0,2.2,6.72,'#1e272d').box(1,.3,13,0,.85,-.8,'#333').box(2.45,2.55,12.1,0,2.35,-1.4,'#fff')}
    const L=ty=='car'?2.15:ty=='bus'?5.26:6.72,B2=ty=='car'?-2.15:ty=='bus'?-5.26:-7.4;for(const x of[.82,-.82])for(const z of ty=='car'?[1.35,-1.35]:ty=='bus'?[3.6,-3]:[5.4,-.5,-5,-6.2])g.cyl(.34,.24,x*(ty=='car'?1:1.25),.34,z,'#17181a',0,0,Math.PI/2);for(const x of[.62,-.62]){l.box(.36,.2,.08,x,.78,L,'#fff6da');l.box(.36,.18,.08,x,.82,B2,'#e02a18')}return[g.build(),l.build()]};
  const V=[],add=(n,ty,f)=>{for(let i=0;i<n;i++)V.push({ty,...f(i)})},CL=['#e9ebec','#1f2326','#b9bec2','#b3282c','#2c5f9e','#e8b92e','#3d6b4f','#f2f2f0'];
  const hw=ty=>i=>{const q=r()<.5?1:-1;return{P:1,o:q*(r()<.5?3.2:7.4),dir:q<0?1:-1,v:17+r()*9,s:6320+r()*6040,a:6320,b:12360}},st2=ty=>i=>{const q=r()<.5?1:-1;return{P:0,o:17.2+q*4.45,dir:q<0?1:-1,v:8+r()*6,s:6340+r()*5040,a:6340,b:11380}},xb=ty=>i=>{const q=r()<.5?1:-1;return{P:2,o:q*(r()<.5?2.4:5.8),dir:q,v:16+r()*8,s:-790+r()*1200,a:-790,b:410}},yd=ty=>i=>{const q=r()<.5?1:-1;return{P:3,o:pick([-48.5,-51.5,-77.5,-80.5]),dir:q,v:6+r()*4,s:10320+r()*1050,a:10320,b:11370}};
  add(84,'car',hw());add(30,'truck',hw());add(8,'bus',hw());add(72,'car',st2());add(9,'bus',st2());add(14,'truck',st2());add(16,'car',xb());add(9,'truck',xb());add(18,'truck',yd());
  for(const ty of['car','bus','truck']){const L=V.filter(v=>v.ty==ty),[g,l]=car(0,ty),a=new THREE.InstancedMesh(g,M.prop,L.length),b=new THREE.InstancedMesh(l,M.lit,L.length);a.castShadow=ty!='car';a.frustumCulled=b.frustumCulled=false;L.forEach((v,i)=>a.setColorAt(i,_c.set(ty=='truck'?pick(CC):ty=='bus'?'#f2f2ee':pick(CL))));W.scene.add(a,b);W.extra.push(a,b);const z0=new M4().makeScale(0,0,0),tu=new M4().makeRotationY(Math.PI),o={x:0,z:0};
    W.anim.push((t,dt,s0)=>{const on=s0>5300||GAME.city;a.visible=b.visible=on;if(!on)return;L.forEach((v,i)=>{v.s+=v.dir*v.v*dt;if(v.s>v.b)v.s=v.a;if(v.s<v.a)v.s=v.b;const S=v.P==2?9700:v.s;if(Math.abs(S-s0)>(GAME.city?2600:1300)){a.setMatrixAt(i,z0);b.setMatrixAt(i,z0);return}
      let m;if(v.P==2){m=frame(9700+v.o,v.s,ry(9700)+27.85).multiply(new M4().makeRotationY(v.dir>0?Math.PI/2:-Math.PI/2))}else{const d=v.P==1?hwyD(v.s)+v.o:v.o,y=ry(v.s)+(v.P==1?HY+.02:v.P==3?-.3:-.35);m=frame(v.s,d,y);if(v.P==1){const sl=(hwyD(v.s+4)-hwyD(v.s-4))/8;if(Math.abs(sl)>.01)m.multiply(new M4().makeRotationY(Math.atan(sl)))}if(v.dir<0)m.multiply(tu)}
      a.setMatrixAt(i,m);b.setMatrixAt(i,m)});a.instanceMatrix.needsUpdate=b.instanceMatrix.needsUpdate=true})}
}
/* 空に浮かぶ飛行船 */
function airship(){const g=new Geo(),G=new THREE.Group();g.add(BASE.ball,0,0,0,7.2,7.2,24,'#f1efe6',0,0,0,(x,y,z)=>Math.abs(z)<.14?.62:1);g.add(BASE.ball,0,0,0,7.26,1.5,24.06,'#c8402f');for(const a of[0,Math.PI/2,Math.PI,-Math.PI/2])g.box(.4,7,6,Math.sin(a)*5.4,Math.cos(a)*5.4,-20,'#c8402f',0,0,-a);g.box(2.8,2.4,9,0,-8,2,'#e9e6da').box(2.9,1,8.4,0,-7.7,2,'#26333b').box(1.2,1.2,3,3.4,-7.4,-2,'#555').box(1.2,1.2,3,-3.4,-7.4,-2,'#555').box(8,.3,.6,0,-7.2,-2,'#555');const m=new THREE.Mesh(g.build(),W.mats.prop);G.add(m);G.visible=false;return G}
