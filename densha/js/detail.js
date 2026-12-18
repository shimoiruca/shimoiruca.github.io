'use strict';
/* ───────── 機関車の立体部品 ───────── 窓枠、ルーバー、扉、手すり、ワイパ、屋上機器、床下機器を実際の形で作る */
BASE.torus=new THREE.TorusGeometry(1,.17,6,20).toNonIndexed();
BASE.flare=new THREE.CylinderGeometry(1,.42,1,14).toNonIndexed();
BASE.cyl20=new THREE.CylinderGeometry(1,1,1,20).toNonIndexed();
/* 断面の角を丸める */
for(const k in DESIGN){const D=DESIGN[k];let P=D.prof;D.prof0=P;for(let n=0;n<2;n++){const q=[P[0]];for(let i=0;i<P.length-1;i++){const[a,b]=[P[i],P[i+1]];if(i>0)q.push([lerp(a[0],b[0],.24),lerp(a[1],b[1],.24)]);if(i<P.length-2)q.push([lerp(a[0],b[0],i?.76:.9),lerp(a[1],b[1],i?.76:.9)])}q.push(P.at(-1));P=q}D.prof=P}
const hwOf=D=>y=>{const p=D.prof;if(y<=p[0][1])return p[0][0];for(let i=0;i<p.length-1;i++)if(y<=p[i+1][1]+1e-6)return lerp(p[i][0],p[i+1][0],clamp((y-p[i][1])/(p[i+1][1]-p[i][1]),0,1));return 0};
/* 面の向きが近い頂点だけ法線をならし、曲面を滑らかに見せる */
function creaseNormals(g,deg=38){const p=g.attributes.position.array,n=g.attributes.normal.array,M=new Map(),c=Math.cos(deg*Math.PI/180),N=n.length/3,o=new Float32Array(n.length),key=i=>`${Math.round(p[i*3]*500)},${Math.round(p[i*3+1]*500)},${Math.round(p[i*3+2]*500)}`;for(let i=0;i<N;i++){const k=key(i);(M.get(k)||M.set(k,[]).get(k)).push(i)}
  for(const L of M.values())for(const i of L){let x=0,y=0,z=0;for(const j of L){const d=n[i*3]*n[j*3]+n[i*3+1]*n[j*3+1]+n[i*3+2]*n[j*3+2];if(d>c){x+=n[j*3];y+=n[j*3+1];z+=n[j*3+2]}}const l=Math.hypot(x,y,z)||1;o[i*3]=x/l;o[i*3+1]=y/l;o[i*3+2]=z/l}g.attributes.normal.array.set(o);return g}
const DETAIL={};
function locoDetail(T){if(DETAIL[T])return DETAIL[T];
  const D=DESIGN[T],F=D.front,hw=hwOf(D),tw=D.twin||0,half=LOCOS[T].len/2-.6,P=new Geo(),K=new Geo(),S=new Geo(),P2=new Geo(),K2=new Geo(),S2=new Geo(),PI=Math.PI,V=(x,y,z)=>new V3(x,y,z);
  const R=new M4().makeRotationY(PI),FR=tw?[new M4().makeTranslation(0,0,tw),new M4().makeTranslation(0,0,-tw).multiply(R)]:[new M4(),R.clone()],BD=tw?FR:[new M4()];
  const rub='#14181b',chr='#d5d9da',gl='#2b3f4b',body=D.body,dark=D.grille[0],rail=D.deck?'#cfc6b0':'#ece8dc',old=T=='ed',silver=T=='mt'||old;
  const line=(g,f,n,r,c)=>{let a=f(0);for(let i=1;i<=n;i++){const b=f(i/n);g.rod(a,b,r,c,BASE.box);a=b}};
  const all=m=>{for(const g of[P,K,S,P2,K2,S2])g.at(m)};
  /* ── 側面 ── */
  for(const m of BD){all(m);for(const x of[1,-1]){const Z=z=>D.one?z:-x*z,X=(y,o=0)=>x*(hw(y)+o);
      const rect=(z,w,y1,y2,r,c,g=P,o=.015)=>{const a=Z(z)-w/2,b=Z(z)+w/2;for(const y of[y1,y2])g.box(r*1.5,r,w+r,X(y,o),y,(a+b)/2,c);for(const q of[a,b])line(g,t=>V(X(lerp(y1,y2,t),o),lerp(y1,y2,t),q),2,r/1,c)};
      const pane=(z,w,y1,y2)=>{const a=Z(z)-w/2,b=Z(z)+w/2,A=V(X(y1,.008),y1,x>0?b:a),B=V(X(y1,.008),y1,x>0?a:b),c=V(X(y2,.008),y2,x>0?a:b),d=V(X(y2,.008),y2,x>0?b:a);const q=[A,B,c,d].map(v=>v.applyMatrix4(S.m));S.quad(q[0],q[1],q[2],q[3],gl,[.8,.8,1.6,1.6])};
      /* ルーバー */
      for(let z=D.gz[0];z<D.gz[1]-.3;z+=D.gz[2]){const w=D.gz[2]*.82,[yt,h]=D.gy,zc=z+w/2;rect(zc,w+.08,yt-h-.03,yt+.03,.05,D.nose?'#c3cacd':body,P,.02);const n=Math.max(4,Math.round(h/.1));for(let k=0;k<n;k++){const y=yt-h+(k+.5)*h/n;P.box(.07,.018,w,X(y,.012),y,Z(zc),D.grille[1],0,0,x*-.75)}P.box(.012,h,w,X(yt-h/2,-.002),yt-h/2,Z(zc),D.grille[2]);for(const q of[-.17,.17])P.box(.05,h,.03,X(yt-h/2,.03),yt-h/2,Z(zc)+q*w,D.nose?'#c3cacd':body)}
      /* 丸窓と旧型機の側窓 */
      const py=T=='mt'?1.75:2.35;for(const z of D.ports){K.add(BASE.torus,X(py,.02),py,Z(z),.16,.16,.2,chr,0,PI/2);S.add(BASE.cyl20,X(py,.008),py,Z(z),.13,.02,.13,gl,0,0,PI/2)}
      for(const z of D.wins||[]){rect(z,.86,2.48,3.12,.045,'#7b4c36');pane(z,.82,2.5,3.1);P.box(.03,.03,.82,X(2.82,.02),2.82,Z(z),'#7b4c36')}
      for(const q of D.one?[1]:[1,-1]){
        /* 乗務員室の側窓と扉 */
        const cz=q*D.cabz,y2=D.small?3.15:3.35,y1=y2-(D.small?.68:.84),fc=D.nose?'#0d2238':silver?'#cfcabb':'#c9c9c2';rect(cz,.92,y1,y2,.05,fc,P,.018);pane(cz,.88,y1+.02,y2-.02);K.box(.03,.84*.96,.03,X((y1+y2)/2,.025),(y1+y2)/2,Z(cz),fc);
        P.box(.1,.03,1.04,X(y2+.07,.05),y2+.07,Z(cz),D.nose?'#c3cacd':body,0,0,x*-.25);
        const d=q*D.door;rect(d,.74,1.32,3.45,.022,'#15181a',P,.004);rect(d,.4,2.68,3.28,.035,fc,P,.014);pane(d,.36,2.7,3.26);K.box(.05,.04,.16,X(2.2,.03),2.2,Z(d)+.24,chr).box(.02,.14,.1,X(2.2,.012),2.2,Z(d)+.24,chr);P.box(.05,.04,.86,X(3.5,.05),3.5,Z(d),D.nose?'#c3cacd':body);
        for(const e of[-.48,.48]){const z=Z(d)+e;K.rod(V(x*(hw(2.2)+.085),1.42,z),V(x*(hw(2.2)+.085),2.95,z),.018,rail);for(const y of[1.42,2.95])K.rod(V(X(y,0),y,z),V(x*(hw(2.2)+.085),y,z),.016,rail)}
        /* 昇降用の踏段 */
        for(const e of[-.3,.3])P.box(.03,.72,.05,x*1.3,.86,Z(d)+e,'#26282a');for(const y of[.54,.86]){P.box(.22,.03,.62,x*1.24,y,Z(d),'#5b6063');for(let k=-2;k<3;k++)P.box(.2,.012,.02,x*1.24,y+.02,Z(d)+k*.11,'#8c9295')}}
      /* 雨どい・すそ・台枠 */
      const L=2*(D.hl-(D.nose?1.35:.35)),zc=0;if(!D.nose)P.box(.05,.045,L,X(3.46,.02),3.46,zc,old?'#4a2b1d':D.roof);P.box(.06,.09,2*D.hl-.5,X(1.22,.01),1.22,zc,D.skirt);
      if(!old)for(let z=-D.hl+2.6;z<D.hl-2.2;z+=2){const c=Math.abs(z)<1.7&&!D.one;P.box(.012,c?1.5:2.0,.02,X(2.3,.002),c?2.55:2.3,z,'#1a1d1f')}
      if(old){/* リベット */for(let z=-5.95;z<6;z+=.21)for(const y of[3.3,2.26,1.36])P.box(.022,.03,.03,X(y,.006),y,z,'#6f4632');for(let z=-6;z<6.1;z+=1.5)for(let y=1.46;y<3.25;y+=.14)P.box(.022,.03,.03,X(y,.006),y,z,'#6f4632');for(let z=-5.25;z<6;z+=1.5)P.box(.014,1.98,.1,X(2.3,.003),2.3,z+.75-.75,'#543120')}}
    /* 屋根の点検ぶた・歩み板 */
    const top=hw(3.7)>.9?3.88:3.82;for(const x of[.98,-.98]){if(D.nose)continue;for(let z=-D.hl+1.9;z<D.hl-1.8;z+=.9)P.box(.06,.1,.05,x,3.8,z,'#3d4244');for(const e of[-.13,0,.13])P.box(.09,.025,2*D.hl-3.6,x+e*.9,3.87-Math.abs(x+e*.9-x)*.1,0,'#8b9092')}
    for(const q of D.one?[1]:[1,-1]){const z=q*(D.hl-(D.nose?3.2:1.9));P.cyl(.16,.09,-.35,top+.07,z,'#e9ebea').box(.5,.06,.5,-.35,top+.02,z,'#6a6f71');K.rod(V(.0,top,z-.3*q),V(.0,top+.75,z-.55*q),.012,'#22262a')}}
  /* ── 屋上機器 ── */
  all(new M4());const ins=old?'#e2dccd':'#8a4526',insul=(x,y,z,h=.3,r=.1)=>{P.cyl(r*.55,h,x,y+h/2,z,ins);const n=Math.max(3,Math.round(h/.07));for(let i=0;i<n;i++)P.cyl(r*(i%2?.85:1.1),.026,x,y+(i+.6)*h/n,z,ins);K.cyl(r*.5,.05,x,y+h+.02,z,'#aeb4b7')};
  for(const p of D.pans){for(const[x,e]of[[.55,-.7],[-.55,-.7],[.55,.7],[-.55,.7]])insul(x,3.86,p+e,.28,.13);for(const x of[.6,-.6])K.box(.07,.07,1.75,x,4.17,p,'#9aa1a4');for(const e of[-.82,.82])K.box(1.3,.07,.07,0,4.17,p+e,'#9aa1a4');K.cyl(.06,.5,.3,4.24,p-.35*Math.sign(p),'#c1c6c8',PI/2);P.box(.34,.14,.5,-.2,4.24,p-.3*Math.sign(p),'#55595b')}
  const pz=Math.abs(D.pans[0]),fan=(x,y,z,r)=>{P.cyl(r*1.04,.1,x,y,z,'#4d5355');K.add(BASE.torus,x,y+.06,z,r,r,.35,'#a3aaad',PI/2);P.cyl(r*.94,.02,x,y+.052,z,'#111416');for(let k=0;k<7;k++)P.box(r*.82,.02,r*.3,x+Math.cos(k*PI*2/7)*r*.5,y+.075,z+Math.sin(k*PI*2/7)*r*.5,'#6f777a',.35,-k*PI*2/7);for(const a of[0,PI/2])K.box(r*1.96,.018,.03,x,y+.105,z,'#aab1b4',0,a);P.cyl(r*.17,.07,x,y+.09,z,'#787f82')};
  if(tw){for(const c of[tw+1.7,-tw-1.7])for(const e of[-.55,.55])fan(0,4.2,c+e,.48)}
  else{const s=D.hl/9.8;for(const e of old?[0]:[-1.1,0,1.1])fan(0,4.4,e*s*1.05,.44);for(const x of[.81,-.81])for(let z=-2*s;z<2.05*s;z+=.2)P.box(.03,.24,.1,x,4.0,z,'#4a5053')}
  for(const q of[1,-1]){/* 真空遮断器・避雷器・母線 */const z=q*(pz-(tw?1.55:1.95));insul(-.55,3.86,z,.34,.13);insul(-.55,3.86,z+q*-.62,.34,.13);K.rod(V(-.55,4.25,z),V(-.55,4.25,z-.62*q),.06,'#b9bfc2');P.cyl(.12,.5,-.55,4.36,z-.31*q,ins,PI/2);insul(.62,3.86,z,.5,.11);K.cyl(.09,.05,.62,4.42,z,'#c8cdd0');
    const B=[V(.25,4.36,q*(pz-.9)),V(.25,4.5,z),V(-.1,4.5,z-.5*q),V(-.55,4.28,z-.6*q)];for(let i=0;i<3;i++)K.rod(B[i],B[i+1],.026,'#b5733a');K.rod(V(.62,4.44,z),V(.25,4.5,z),.016,'#b5733a')}
  /* ── 床下機器 ── */
  for(const c of tw?[tw,-tw]:D.bog.length==3?[D.bog[0]/2,-D.bog[0]/2]:[0])for(const x of[1,-1]){const n=x>0;if(n){K.add(BASE.cyl20,x*1.14,.62,c-.5,.2,1.0,.2,'#7b8285',PI/2);K.add(BASE.cyl20,x*1.14,.62,c+.62,.16,.8,.16,'#7b8285',PI/2);for(const z of[-.8,-.2,.4,.84])P.box(.43,.43,.035,x*1.14,.62,c+z,'#2c3032')}
      else{P.box(.1,.5,.8,x*1.24,.72,c-.5,'#565d60').box(.1,.5,.8,x*1.24,.72,c+.5,'#4b5255');for(const z of[-.5,.5]){for(let k=0;k<5;k++)P.box(.03,.02,.6,x*1.3,.56+k*.08,c+z,'#7f878a');for(const e of[-.32,.32])K.box(.04,.08,.05,x*1.3,.94,c+z+e,chr)}}
      K.rod(V(x*1.2,1.06,c-1.6),V(x*1.2,1.06,c+1.6),.028,'#9a9f9c');K.rod(V(x*1.13,1.07,c-1.6),V(x*1.13,1.07,c+1.6),.02,'#a36b3e')}
  /* ── 前面(運転台から見るときは隠す) ── */
  for(const m of FR){all(m);const f=(x,y,o=0)=>V(x,y,F(x,y)+o),fc=D.mask?rub:silver?'#cfcabb':rub;
    for(const[a,b,c,d]of D.win){const n=b-a>1.6?8:4;for(const y of[c,d])line(P2,t=>f(lerp(a,b,t),y,.018),n,.05,fc);for(const x of[a,b])line(P2,t=>f(x,lerp(c,d,t),.018),3,.05,fc);
      for(let i=0;i<n;i++)for(let j=0;j<3;j++){const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,v])=>f(lerp(a,b,u/n),lerp(c,d,v/3),.01).applyMatrix4(S2.m));S2.quad(q[0],q[1],q[2],q[3],gl,[1,1,1,1].map((_,k)=>(j+(k>1?1:0))/3*.9+.7))}
      /* ワイパ */const wx=b-a>1.6?[[-.75,.3],[.75,-.3]]:b-a<.65&&(a+b)==0?[]:[[(a+b)/2+.14*Math.sign(a+b||1),-.22*Math.sign(a+b||1)]];for(const[x,e]of wx){const A=f(x,c-.03,.05),B=f(x+e*.8,lerp(c,d,.5),.06);K2.cyl(.035,.07,A.x,A.y,A.z,'#2a2d2f',PI/2);K2.rod(A,B,.011,'#202326');K2.rod(f(x+e*.8-.05,lerp(c,d,.12),.045),f(x+e*.8+.05,lerp(c,d,.86),.045),.013,'#0c0e0f')}}
    if(D.mask&&!D.one&&!D.nose){/* 中央の柱 */line(P2,t=>f(0,lerp(2.42,3.44,t),.03),3,.07,rub)}
    /* 前照灯の枠と尾灯 */
    const ly=D.lamp[1]-.15;if(!D.small)for(const q of[1,-1]){const x=q*D.lamp[0],p=f(x,ly,0);for(const[y,w,h]of[[ly+.15,.58,.035],[ly-.15,.58,.035]])P2.box(w,h,.07,x,y,F(x,y)+.02,D.nose?'#c3cacd':'#dcdcd4');for(const e of[-.28,.28])P2.box(.035,.32,.07,x+e,ly,F(x+e,ly)+.02,D.nose?'#c3cacd':'#dcdcd4');for(const e of[-.1,.1])K2.add(BASE.torus,x+e,ly,F(x+e,ly)+.035,.098,.098,.2,'#f0f2f2');if(!D.nose){K2.add(BASE.torus,x,ly-.29,F(x,ly-.29)+.02,.07,.07,.2,chr);S2.add(BASE.ball,x,ly-.29,F(x,ly-.29)+.01,.058,.058,.035,'#8c1a14')}}
    else{const z=D.hl+.28;K2.add(BASE.torus,0,3.98,z,.235,.235,.45,'#c9b98f');for(const q of[1,-1]){const x=q*1.12,y=1.62;P2.cyl(.1,.16,x,y,F(x,y)+.07,'#2b2622',PI/2);K2.add(BASE.torus,x,y,F(x,y)+.16,.09,.09,.2,'#c9b98f');S2.add(BASE.ball,x,y,F(x,y)+.15,.08,.08,.04,'#8c1a14')}}
    /* 貫通扉 */
    if(D.gang){for(const y of[1.28,3.45])line(P2,t=>f(lerp(-.42,.42,t),y,.03),2,.06,silver&&!old?'#1d3c5c':'#4a2b1d');for(const x of[-.42,.42])line(P2,t=>f(x,lerp(1.28,3.45,t),.03),3,.06,silver&&!old?'#1d3c5c':'#4a2b1d');for(const y of[1.6,2.4,3.2])K2.box(.08,.12,.05,.46,y,F(.46,y)+.05,chr);K2.box(.12,.03,.05,-.3,2.28,F(-.3,2.28)+.06,chr);P2.box(1.0,.05,.16,0,3.55,F(0,3.55)+.06,D.roof)}
    /* 手すり・渡り板 */
    const hy=T=='eh'?2.3:T=='em'?2.25:2.3;if(!D.nose&&!old){for(const[a,b]of D.gang?[[-1.2,-.52],[.52,1.2]]:[[-1.15,1.15]]){line(K2,t=>f(lerp(a,b,t),hy,.085),6,.016,rail);for(const x of[a,(a+b)/2,b])K2.rod(f(x,hy),f(x,hy,.085),.014,rail)}P2.box(2.1,.035,.26,0,1.2,F(0,1.2)+.12,'#4a5053');for(let k=-9;k<10;k++)P2.box(.02,.014,.24,k*.105,1.225,F(0,1.2)+.12,'#8d9497')}
    /* 番号板の縁、V字の帯 */
    if(D.v){const q=[[-.62,2.2],[-.4,1.5],[.4,1.5],[.62,2.2]];for(let i=0;i<3;i++)line(K2,t=>f(lerp(q[i][0],q[i+1][0],t),lerp(q[i][1],q[i+1][1],t),.022),4,.03,'#f7f1df')}
    if(old){for(const y of[1.72,2.0])K2.box(.88,.025,.04,0,y,F(0,y)+.07,'#d9c88f');for(const x of[.44,-.44])K2.box(.025,.3,.04,x,1.86,F(x,1.86)+.07,'#d9c88f')}
    if(D.nose){/* 流線形: 連結器ふたの継ぎ目と空力フィン */line(P2,t=>f(lerp(-.55,.55,t),1.62,.006),6,.014,'#0b1d30');for(const x of[.55,-.55])line(P2,t=>f(x,lerp(1.1,1.62,t),.006),3,.014,'#0b1d30');line(K2,t=>f(lerp(-1.25,1.25,t),2.34,.012),10,.022,'#e4572e')}
    /* 連結器まわり */
    const z=half+.15-tw;K2.box(.5,.16,.2,0,1.12,z+.2,'#3b3834').box(.16,.5,.2,.22,.9,z+.86,'#6f6a60',0,.25).box(.16,.42,.2,-.22,.9,z+.8,'#6f6a60',0,-.5).cyl(.07,.5,.2,.9,z+.92,'#8c867a');K2.rod(V(-.2,1.18,z+.6),V(-1.15,1.02,z+.12),.016,'#c8c4b6');K2.rod(V(-1.15,1.02,z+.12),V(-1.15,.72,z+.16),.016,'#c8c4b6');
    for(const[x,c]of[[.55,'#c33a2c'],[-.55,'#e6e2d6'],[.8,'#e6e2d6'],[-.8,'#c33a2c']]){const A=V(x,.86,z+.06);K2.box(.07,.09,.12,x,.88,z+.08,c);const B=V(x*1.02,.6,z+.24),Q=V(x*.98,.36,z+.2),W=V(x*.92,.28,z+.06);K2.rod(A,B,.026,'#1b1b1b');K2.rod(B,Q,.026,'#1b1b1b');K2.rod(Q,W,.026,'#1b1b1b').cyl(.035,.07,W.x,W.y,W.z,'#a9a397',PI/2)}
    for(const x of[1.18,-1.18]){P2.box(.28,.03,.24,x,.46,z+.08,'#5b6063').box(.03,.3,.04,x+.12,.6,z,'#2c2f31').box(.03,.3,.04,x-.12,.6,z,'#2c2f31');for(const y of[.62,.86])for(const e of[-.1,.1])K2.cyl(.018,.02,x*.8+e,y,z+.02,'#9ba1a3',PI/2)}
    const tp=F(0,3.6);for(const x of[.5,.28]){K2.add(BASE.flare,x,old?4.02:3.99,tp-.48,.105,.2,.105,'#c8a24a',PI/2);P2.box(.07,.12,.07,x,3.9,tp-.85,'#55595b')}
    if(!D.nose&&!old)P2.box(2.3,.03,.3,0,3.585,F(0,3.5)+.1,D.roof,.2)}
  const o={};for(const[k,g]of Object.entries({P,K,S,P2,K2,S2}))o[k]=g.build();return DETAIL[T]=o}

/* ───────── 車掌車 ───────── 二軸、前後に手すり付きの出入り台。z=前方 */
const VAN={len:8.2,m:13};
function makeVan(){const g=new Geo(),I=new Geo(),S=new Geo(),L=new Geo(),G=new THREE.Group(),c='#4b2a22',cr='#efe4c4',fr='#2a2725',V=(x,y,z)=>new V3(x,y,z),hb=2.75,hz=3.95;
  g.box(2.5,.2,7.9,0,1.05,0,fr).box(2.66,.1,7.9,0,1.18,0,'#5a4434');for(const x of[1.1,-1.1])g.box(.14,.3,7.8,x,.92,0,'#332f2c');
  /* 側板: 窓を抜いた壁。外側と内張り */
  const wins=[-1.75,-.6,.6,1.75];for(const x of[1,-1]){for(const[G2,o,t,k,a]of[[g,1.31,.05,c,cr],[I,1.265,.03,'#b98a55','#e8dcbd']]){G2.box(t,1.02,2*hb,x*o,1.74,0,k).box(t,.42,2*hb,x*o,3.19,0,a);let z0=-hb;for(const w of[...wins,9]){const a0=w>5?hb:w-.38;G2.box(t,.75,a0-z0,x*o,2.61,(a0+z0)/2,a);z0=w+.38}}
    for(const w of wins){for(const y of[2.24,2.98])g.box(.1,.05,.84,x*1.32,y,w,'#6d4434');for(const e of[-.4,.4])g.box(.1,.78,.05,x*1.32,2.61,w+e,'#6d4434');g.box(.06,.03,.76,x*1.31,2.61,w,'#6d4434');S.box(.015,.72,.74,x*1.29,2.61,w,'#b9d2da')}
    g.box(.07,.07,2*hb,x*1.33,2.2,0,'#f4ecd6').box(.07,.05,2*hb,x*1.33,1.36,0,'#f4ecd6');for(let z=-2.6;z<2.7;z+=.4)g.box(.02,.95,.015,x*1.34,1.74,z,'#351d17')}
  /* 妻板: 中央に出入り口 */
  for(const q of[1,-1]){const z=q*hb;for(const[G2,o,k,a]of[[g,.02,c,cr],[I,-.03,'#b98a55','#e8dcbd']]){for(const x of[.86,-.86])G2.box(.9,1.02,.05,x,1.74,z+o*q,k).box(.16,.75,.05,x*1.42,2.61,z+o*q,a).box(.16,.75,.05,x*.58,2.61,z+o*q,a);G2.box(2.62,.42,.05,0,3.19,z+o*q,a);for(const x of[.86,-.86])S.box(.5,.72,.015,x,2.61,z,'#b9d2da')}
    /* 開いた扉(後ろ側は開け放し) */if(q>0){g.box(.82,1.75,.05,0,2.1,z,'#6d4434');S.box(.5,.5,.06,0,2.6,z,'#b9d2da')}else g.box(.05,1.75,.8,-.45,2.1,z+.42,'#6d4434');
    /* 出入り台 */g.box(2.6,.04,1.2,0,1.25,q*3.35,'#7b6a52');for(let k=-11;k<12;k++)g.box(.015,.01,1.18,k*.11,1.275,q*3.35,'#4a3f31');
    for(const x of[1.24,.42,-.42,-1.24])g.rod(V(x,1.25,q*hz),V(x,2.18,q*hz),.022,'#e9e3d2');for(const x of[1.24,-1.24]){g.rod(V(x,1.25,q*hz),V(x,3.42,q*hz),.03,'#e9e3d2');for(const y of[1.72,2.18])g.rod(V(x,y,q*hz),V(x*.34,y,q*hz),.02,'#e9e3d2');g.rod(V(x,2.18,q*hz),V(x,2.18,q*3.35),.02,'#e9e3d2').rod(V(x,1.25,q*3.35),V(x,2.18,q*3.35),.02,'#e9e3d2');for(const y of[.5,.86])g.box(.4,.04,.36,x*1.0,y,q*3.05,'#5b5048');g.box(.04,.8,.04,x*1.15,.8,q*3.2,fr).box(.04,.8,.04,x*1.15,.8,q*2.9,fr)}
    g.rod(V(-.42,1.95,q*hz),V(.42,1.95,q*hz),.014,'#c9b98f');
    /* 尾灯 */for(const x of[1.02,-1.02]){g.cyl(.13,.2,x,2.0,q*(hz-.02),'#26211e',Math.PI/2).add(BASE.torus,x,2.0,q*(hz+.09),.115,.115,.25,'#c9b98f');if(q<0)L.add(BASE.ball,x,2.0,-(hz+.08),.1,.1,.05,'#ff2a18')}
    /* 手ブレーキ */g.cyl(.025,1.0,.78,1.75,q*3.7,'#8d8778').add(BASE.torus,.78,2.28,q*3.7,.17,.17,.12,'#c33a2c',Math.PI/2);
    g.box(.3,.3,.5,0,.88,q*4.1,'#4a4540').box(.46,.4,.22,0,.88,q*4.36,'#6a655c')}
  /* 屋根 */const N=12;for(let i=0;i<N;i++){const a=-1+2*i/N,b=-1+2*(i+1)/N,Y=x=>3.78-.36*x*x,q=1.46;const A=V(a*q,Y(a),-4.05),B=V(b*q,Y(b),-4.05),E=V(b*q,Y(b),4.05),H=V(a*q,Y(a),4.05);g.quad(A,H,E,B,'#57595a');g.quad(A.clone().setY(A.y-.06),B.clone().setY(B.y-.06),E.clone().setY(E.y-.06),H.clone().setY(H.y-.06),'#d9cfb4')}
  for(const x of[1.46,-1.46])g.box(.05,.08,8.1,x,3.4,0,'#3c3e3f');for(const q of[1,-1])g.box(2.9,.1,.05,0,3.5,q*4.05,'#3c3e3f');
  g.cyl(.09,.9,-.72,4.05,-1.1,'#2b2b2b').cyl(.16,.06,-.72,4.56,-1.1,'#2b2b2b').cyl(.15,.12,.4,3.86,1.1,'#7d8385').cyl(.15,.12,.4,3.86,-1.4,'#7d8385');
  /* 室内: 長椅子、執務机、ストーブ、ランプ */
  I.box(2.5,.03,5.4,0,1.25,0,'#7c5a38');I.box(.5,.08,2.6,.98,1.72,.9,'#3f6b4d').box(.08,.5,2.6,1.2,2.0,.9,'#3f6b4d').box(.5,.45,2.6,.98,1.48,.9,'#8a643d').box(.55,.05,1.1,-.95,2.02,1.2,'#9a6e42').box(.5,.75,.05,-.95,1.64,.7,'#8a643d').box(.5,.75,.05,-.95,1.64,1.7,'#8a643d').box(.28,.02,.36,-.95,2.06,1.2,'#f4f0e2').box(.34,.06,.34,-.5,1.75,1.2,'#3f6b4d').cyl(.03,.5,-.5,1.5,1.2,'#444');
  I.cyl(.2,.55,-.8,1.55,-1.1,'#26282a').cyl(.22,.04,-.8,1.84,-1.1,'#3a3d40').cyl(.06,2.1,-.72,2.8,-1.1,'#2b2b2b');L.box(.12,.1,.02,-.6,1.5,-1.1,'#ff8a2a');I.cyl(.02,.3,0,3.5,0,'#444').add(BASE.cone,0,3.32,0,.16,.12,.16,'#3f6b4d');L.add(BASE.ball,0,3.22,0,.07,.08,.07,'#ffe2a0');I.box(2.5,.04,5.4,0,3.41,0,'#e9e0c8');
  for(const x of[.98,-.98])for(const z of[2.1,-2.1]){g.box(.14,.4,.34,x,.52,z,'#4d4642');for(let k=0;k<5;k++)g.box(.07,.026,1.3-k*.18,x,.72+k*.03,z,'#6d665c')}
  const sd=o=>new THREE.MeshStandardMaterial(o),m1=sd({vertexColors:true,roughness:.62,metalness:.08}),m2=sd({vertexColors:true,roughness:.8,emissive:0xffa850,emissiveIntensity:0}),m3=sd({vertexColors:true,transparent:true,opacity:.16,roughness:.05,metalness:.3,depthWrite:false}),m4=new THREE.MeshBasicMaterial({vertexColors:true});
  const a=new THREE.Mesh(g.build(),m1),b=new THREE.Mesh(I.build(),m2),d=new THREE.Mesh(S.build(),m3),e=new THREE.Mesh(L.build(),m4);a.castShadow=true;a.receiveShadow=b.receiveShadow=true;G.add(a,b,d,e);const wheels=[];for(const z of[2.1,-2.1]){const w=new THREE.Mesh(wheelGeo(),m1);w.position.set(0,.5,z);w.scale.setScalar(.84);G.add(w);wheels.push(w)}
  const tails=[1.02,-1.02].map(x=>{const s=sprite(W.glow,0xff3018,1.1,x,2.0,-4.2,.8);G.add(s);return s});return{G,mats:[m1,m2,m3],im:m2,wheels,tails}}
