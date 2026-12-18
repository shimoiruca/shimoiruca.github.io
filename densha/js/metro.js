'use strict';
/* ───────── 大都会のほかの鉄道 ───────── 線路座標(s,d)の制御点から路線を作り、電車を駅に停めながら走らせる */
const LINES=[
  {k:'loop',name:'環状線',col:'#3fae5a',desc:'都心をぐるりと回る高架の通勤電車。内回りと外回りが走ります',h:21,closed:1,w:10.5,off:2.2,car:'emu',n:8,cl:20,v:18,trains:8,
    p:[[6900,225],[7300,262],[7900,262],[8500,262],[8880,205],[9035,70],[9035,-50],[8900,-140],[8500,-152],[7900,-152],[7350,-150],[6960,-130],[6790,-30],[6780,110]],st:[[7300,262,'新都心'],[8180,262,'学園通り'],[9040,20,'湾岸公園'],[8500,-152,'港町'],[7800,-152,'電波塔前'],[6790,30,'緑が丘']]},
  {k:'fast',name:'高速線',col:'#2f6fc0',desc:'高架の上を高速で駆け抜ける、流線形の長距離列車です',h:12.4,w:11.5,off:2.5,car:'bullet',n:10,cl:25,v:58,trains:4,gate:1,
    p:[[6240,430],[6500,330],[7000,212],[7480,208],[7720,262],[7930,303],[8260,303],[8470,262],[8720,210],[9300,208],[10200,208],[12460,214]],st:[]},
  {k:'com',name:'通勤線',col:'#e0782a',desc:'ビルの谷間の地上を走る通勤電車。始発駅と終着駅で折り返します',h:0,w:10,off:2.1,car:'emu',n:6,cl:20,v:23,trains:5,bounce:1,
    p:[[6420,-104],[7000,-101],[7800,-100],[8500,-100],[9110,-96]],st:[[6490,-104,'西口'],[7180,-101,'市場前'],[7960,-100,'中央南'],[8600,-100,'運河'],[9040,-97,'東口']]},
  {k:'mono',name:'モノレール',col:'#c43a6a',desc:'1本の桁にまたがって走り、都心中央駅と湾岸の倉庫街を結びます',h:12.6,w:5,off:1.9,car:'mono',n:4,cl:14,v:14,trains:3,bounce:1,
    p:[[8030,-21],[8300,-23],[8700,-25],[9090,-34],[9320,-84],[9480,-137],[9800,-134],[10230,-130]],st:[[8075,-21,'都心中央'],[8700,-25,'美術館前'],[9430,-124,'観覧車前'],[10185,-131,'倉庫街']]},
  {k:'tram',name:'路面電車',col:'#c9a227',desc:'大通りの真ん中を、車と並んでのんびり走ります',h:-.28,w:6,off:1.55,car:'tram',n:2,cl:11,v:9,trains:6,bounce:1,
    p:[[6430,17.2],[7400,17.2],[8300,17.2],[9300,17.2],[10140,17.2]],st:[[6460,17.2,'並木口'],[6980,17.2,'高架下'],[7560,17.2,'銀幕通り'],[8180,17.2,'都心中央'],[8780,17.2,'本の森前'],[9440,17.2,'公園前'],[10110,17.2,'港口']]},
  {k:'cross',name:'横断線',col:'#7d52b8',desc:'地上31 mの高架で、ほかの路線と高速道路の上を2回またぎます',h:31,w:10,off:2.1,car:'emu',n:6,cl:20,v:20,trains:3,bounce:1,
    p:[[6890,-330],[7230,-300],[7410,-205],[7490,-10],[7550,180],[7690,318],[7980,352],[8340,340],[8530,240],[8610,60],[8680,-130],[8800,-255],[9040,-305]],st:[[6985,-325,'坂の上'],[8010,352,'大劇場'],[8945,-290,'海見台']]}
];
const Metro=(()=>{
  let on=false;
  /* 10mごとに等間隔の点列へ */
  function plan(){for(const L of LINES){const P=L.p,n=P.length,raw=[],cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),seg=L.closed?n:n-1;
      for(let i=0;i<seg;i++){const g=j=>L.closed?P[(j+n)%n]:P[clamp(j,0,n-1)],A=g(i-1),B=g(i),C=g(i+1),D=g(i+2);for(let k=0;k<60;k++){const t=k/60,s=cr(A[0],B[0],C[0],D[0],t),d=cr(A[1],B[1],C[1],D[1],t);raw.push([s,d])}}if(!L.closed)raw.push(P[n-1]);
      const W3=raw.map(([s,d])=>{pos(s,d,_p);return{x:_p.x,z:_p.z,y:railY(s)+L.h,s,d}});if(L.closed)W3.push({...W3[0]});
      const S=[W3[0]];let acc=0,next=10;for(let i=1;i<W3.length;i++){const a=W3[i-1],b=W3[i],l=Math.hypot(b.x-a.x,b.z-a.z);while(acc+l>=next){const t=(next-acc)/l,q={};for(const k of['x','y','z','s','d'])q[k]=lerp(a[k],b[k],t);S.push(q);next+=10}acc+=l}
      L.S=S;L.L=L.closed?S.length*10:(S.length-1)*10;L.stu=L.st.map(([s,d,nm])=>{let b=0,m=1e9;S.forEach((q,i)=>{const e=(q.s-s)**2+(q.d-d)**2;if(e<m){m=e;b=i}});return{u:b*10,nm}})}}
  const at3=(L,u,o)=>{const n=L.S.length;if(L.closed)u=((u%L.L)+L.L)%L.L;const f=clamp(u/10,0,L.closed?n:n-1.001),i=f|0,t=f-i,a=L.S[i%n],b=L.S[(i+1)%n];o.x=lerp(a.x,b.x,t);o.y=lerp(a.y,b.y,t);o.z=lerp(a.z,b.z,t);o.s=lerp(a.s,b.s,t);o.d=lerp(a.d,b.d,t);return o};
  const A={},B={};
  /* 点uでの行列(x=左, z=進行方向) */
  const mat=(L,u,lat=0,hl=1)=>{at3(L,u-hl,A);at3(L,u+hl,B);let tx=B.x-A.x,tz=B.z-A.z;const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;return new M4().makeBasis(new V3(tz,0,-tx),new V3(0,1,0),new V3(tx,0,tz)).setPosition((A.x+B.x)/2+tz*lat,(A.y+B.y)/2,(A.z+B.z)/2-tx*lat)};
  /* 建物を置いてよいか */
  const clear=(s,d,w)=>{for(const L of LINES){if(L.k=='tram')continue;const r=w/2+L.w/2+4;for(const q of L.S)if(Math.abs(q.d-d)<r&&Math.abs(q.s-s)<r+2)return false;for(const q of L.st)if(Math.abs(q[0]-s)<(L.car=='mono'?38:95)+12&&Math.abs(q[1]-d)<w/2+12)return false}return true};

  const near=(s,d)=>{let m=1e9;for(const L of LINES)if(L.k!='tram')for(let i=0;i<L.S.length;i+=3){const q=L.S[i],e=Math.max(Math.abs(q.d-d),Math.abs(q.s-s)*.8);if(e<m)m=e}return m};
  /* 全景用の色分け路線図: 路線に沿った帯と名札 */
  function map(){const G=new THREE.Group(),own={name:'貨物線',col:'#b3262b',S:[],own:1};for(let s=6000;s<=11400;s+=20){pos(s,0,_p);own.S.push({x:_p.x,y:railY(s),z:_p.z,s,d:0})}
    for(const L of[...LINES,own]){const p=[],ix=[],n=L.S.length,w=L.car=='mono'||L.car=='tram'?4.5:6;for(let i=0;i<n+(L.closed?1:0);i++){const a=L.S[(i-1+n)%n],b=L.S[(i+1)%n],q=L.S[i%n],A0=L.closed||i?a:q,B0=L.closed||i<n-1?b:q;let x=B0.x-A0.x,z=B0.z-A0.z;const l=Math.hypot(x,z)||1;x/=l;z/=l;p.push(q.x+z*w,q.y+6.5,q.z-x*w,q.x-z*w,q.y+6.5,q.z+x*w);if(i){const v=i*2;ix.push(v-2,v-1,v,v,v-1,v+1)}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);const mk=(o,dt)=>{const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:L.col,transparent:true,opacity:o,depthTest:dt,depthWrite:false,side:THREE.DoubleSide,fog:false,toneMapped:false}));m.renderOrder=8;m.frustumCulled=false;G.add(m)};mk(.5,false);mk(.55,true);
      const ts={loop:8560,fast:7500,com:7560,mono:8640,tram:8900,cross:8180}[L.k]||8060,q=L.S.reduce((a,b)=>Math.abs(b.s-ts)+(L.k=='loop'&&b.d<0?900:0)<Math.abs(a.s-ts)+(L.k=='loop'&&a.d<0?900:0)?b:a),t=canvasTex(384,96,(x,w,h)=>{x.fillStyle=L.col;x.beginPath();x.roundRect(4,4,w-8,h-8,20);x.fill();x.strokeStyle='#fff';x.lineWidth=6;x.stroke();x.fillStyle='#fff';x.font=`900 ${h*.5}px ${JF}`;x.textAlign='center';x.textBaseline='middle';x.fillText(L.name,w/2,h*.53)}),sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,fog:false,toneMapped:false}));sp.position.set(q.x,q.y+46,q.z);sp.scale.set(112,28,1);sp.renderOrder=9;G.add(sp)}
    G.visible=false;W.scene.add(G);W.extra.push(G);W.lineMap=G}
  function build(C,M,reg){map();const r=rng(404),pick=a=>a[r()*a.length|0];
    for(const L of LINES){const up=L.h>5,G=(u,o=0)=>{const m=mat(L,u,o,5);at3(L,u,A);return C(A.s).B.at(m)},N=L.S.length-(L.closed?0:1);
      for(let i=0;i<N;i++){const u=i*10+5,g=G(u),q=L.S[i],S0=A.s;
        if(L.car=='mono'){for(const x of[L.off,-L.off])g.box(.85,1.5,10.1,x,-.75,0,'#c9c7bf');if(i%3==0){const gy=-L.h-.7;g.box(1.6,L.h-1.4,1.6,0,(gy-2.1)/2,0,'#b3b1a8').box(5.4,1,1.5,0,-2,0,'#b3b1a8')}continue}
        if(L.car=='tram'){for(const x of[L.off,-L.off])for(const e of[.53,-.53])g.box(.07,.03,10.05,x+e,-.02,0,'#c9c5ba');if(i%4==0){g.cyl(.08,6.6,0,3.2,0,'#4d5a5c').box(4.6,.08,.08,0,6.2,0,'#4d5a5c')}C(A.s).lines.push(...[L.off,-L.off].flatMap(x=>[new V3(x,5.9,-5).applyMatrix4(g.m),new V3(x,5.9,5).applyMatrix4(g.m)]));continue}
        if(up){g.box(L.w,1.1,10.1,0,-.95,0,'#b5b3ab').box(.3,1.5,10.1,L.w/2,-.1,0,'#c7c5bd').box(.3,1.5,10.1,-L.w/2,-.1,0,'#c7c5bd').box(L.w-.8,.1,10.1,0,-.36,0,L.k=='fast'?'#8f8c86':'#6e645a').box(.32,.22,10.1,L.w/2+.03,.3,0,L.col).box(.32,.22,10.1,-L.w/2-.03,.3,0,L.col)}
        else{g.box(L.w,.4,10.1,0,-.5,0,'#8a8378');for(const x of[L.w/2+.6,-L.w/2-.6])g.box(.1,1.5,10.1,x,.2,0,'#9aa3a6')}
        for(const x of[L.off,-L.off]){for(const e of[.57,-.57])g.box(.08,.14,10.1,x+e,-.08,0,'#a39a90');g.box(2.2,.12,10.1,x,-.26,0,'#9a958b')}
        /* 橋脚: 道路・線路・ハイウェイを避ける */
        if(up&&i%3==1){const H=L.h,p0=L.S[Math.max(0,i-1)],p1=L.S[Math.min(N,i+1)%L.S.length],ll=Math.hypot(p1.s-p0.s,p1.d-p0.d)||1,ns=-(p1.d-p0.d)/ll,nd=(p1.s-p0.s)/ll,ok=x=>{const s=A.s+ns*x,d=A.d+nd*x,hw=hwyD(s);if(Math.abs(d)<9||d>9&&d<26||Math.abs(d-hw)<14)return false;for(const O of LINES)if(O!=L&&O.h<H&&O.k!='tram')for(const z of O.S)if(Math.abs(z.s-s)<12&&Math.hypot(z.s-s,z.d-d)<O.w/2+4.5)return false;return true};
          const leg=x=>g.box(1.9,H-1.2,1.9,x,-(H+2)/2-.3,0,'#aeaca4');if(ok(0)){leg(0);g.box(L.w*.86,1.3,2,0,-2.1,0,'#aeaca4')}
          else{/* 下に線路や道路があれば門形の橋脚で避ける */for(const w of[8,11,14,18]){if(ok(w)&&ok(-w)){leg(w);leg(-w);g.box(w*2+2.4,1.9,2.2,0,-2.4,0,'#aeaca4');break}}}}
        if(i%4==0){for(const x of[L.w/2,-L.w/2])g.cyl(.13,7,x,2.9,0,'#7f898d');g.box(L.w,.2,.2,0,6.2,0,'#7f898d')}
        C(S0).lines.push(...[L.off,-L.off].flatMap(x=>[new V3(x,5.1,-5),new V3(x,5.1,5),new V3(x,5.9,-5),new V3(x,5.9,5)].map(v=>v.applyMatrix4(g.m))));
        if(up&&i%2==0)reg(q.s,q.d,10,20,L.h+8)}
      /* 駅 */
      L.stu.forEach(({u,nm},si)=>{const TL=L.n*L.cl+8;if(L.car=='tram'){for(const x of[L.off+1.75,-L.off-1.75]){const g=G(u,x);g.box(.9,.3,26,0,.12,0,'#c9c7bf').box(.1,2.3,.1,0,1.3,8,'#5c6468').box(.1,2.3,.1,0,1.3,-8,'#5c6468').box(1.3,.1,18,0,2.5,0,'#3f6f6a')}return}
        const mono=L.car=='mono',pw=mono?3:4.6,px=mono?L.off+3.2:L.w/2+pw/2-1.6;for(let z=-TL/2;z<TL/2;z+=10){for(const q of[1,-1]){const g=G(u+z+5,q*px);g.box(pw,up?1.6:1.5,10.1,0,mono?-.2:.3,0,'#cfccc3').box(.35,.05,10.1,-q*(pw/2-.5),mono?.62:1.08,0,'#f0c832').box(pw+1.2,.25,10.1,q*.2,5.1+(mono?-.6:0),0,'#e6e9ea').box(.2,4,.2,q*(pw/2-.4),3,0,'#8f999d');C(A.s).L.at(g.m).box(.3,.1,6,0,4.9+(mono?-.6:0),0,'#fff3d6');if(r()<.75)for(let k=0;k<3;k++){const c=pick(['#33475b','#8a2f3a','#c9b38a','#2f6b58','#55606a','#d8d4c8']),x=(r()-.5)*(pw-1.6),zz=(r()-.5)*9,y=mono?.6:1.06;g.box(.46,.66,.28,x,y+1.1,zz,c).box(.34,.8,.24,x,y+.4,zz,'#2b2e33').add(BASE.ball,x,y+1.6,zz,.13,.16,.14,'#e2b48f')}}}
        const g=G(u);if(up){g.box(L.w+10,.5,16,0,-3.4,0,'#d7dadb').box(L.w+9,L.h-4,15,0,-(L.h+3)/2-.2,0,'#c9cdcf');C(A.s).L.at(g.m).box(L.w+9.2,1.6,13,0,-L.h+2.4,0,'#ffe8b8')}else if(L.bounce&&(si==0||si==L.stu.length-1)){const e=si?1:-1;for(let z=-70;z<70;z+=20)G(u+z+10).box(24,.8,20.1,0,8.6,0,'#d9dedf').box(1,9,1,11.4,4,0,'#aab2b5').box(1,9,1,-11.4,4,0,'#aab2b5');G(u+e*62).box(30,14,10,0,6.4,0,'#c9b59a').box(31,1,11,0,13.8,0,'#e6e2d8')}
        W.neon.push((()=>{const t=canvasTex(512,96,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle=L.col;x.fillRect(0,h*.78,w,h*.22);x.fillStyle='#15181a';x.font=`900 ${h*.56}px ${JF}`;x.textAlign='center';x.textBaseline='middle';x.fillText(nm,w/2,h*.4,w*.92)}),m=new THREE.Mesh(new THREE.PlaneGeometry(11,2.06),new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,side:THREE.DoubleSide}));m.applyMatrix4(mat(L,u,L.w/2+(mono?5:4.2),5).multiply(new M4().makeRotationY(Math.PI/2).setPosition(0,6.6,0)));C(A.s).g.add(m);return m})())});
      if(L.gate)for(const u of[0,L.L]){const g=G(clamp(u,5,L.L-5));g.box(26,26,16,0,2,u?6:-6,'#a7a399').box(12,9,1,0,4,u?-2.4:2.4,'#1c1d1e')}}
    trains(M)}

  /* ── 車両 ── */
  function carGeo(ty,col,end){const g=new Geo(),l=new Geo(),win=(L0,L1,st,y,h,x,w=1.1)=>{for(let z=L0;z<=L1;z+=st)for(const q of[1,-1]){g.box(.04,h,w,q*x,y,z,'#1d262c');l.box(.03,h*.86,w*.86,q*(x+.025),y,z,'#ffe9b8')}};
    if(ty=='emu'){g.box(2.85,2.5,19.4,0,2.2,0,'#d3d9dc').box(2.6,.3,19.2,0,3.55,0,'#eef1f2').box(1.25,.34,19.1,0,3.56,0,col).box(2.89,.5,19.4,0,1.35,0,col).box(2.89,.2,19.4,0,3.22,0,col).box(2.3,.6,17,0,.7,0,'#3a3f42').box(1.7,.4,4,0,3.85,4,'#c9d0d3').box(1.7,.4,4,0,3.85,-4,'#c9d0d3');win(-7.9,8,2.65,2.35,.85,1.44,1.5);for(const z of[6.6,-6.6])for(const q of[1.05,-1.05])for(const x of[.62,-.62])g.cyl(.42,.12,x,.42,z+q,'#5c5a56',0,0,Math.PI/2);if(end){g.box(2.7,1.3,.1,0,2.55,9.72,'#15191c').box(2.86,.5,.12,0,1.35,9.72,col);l.box(.3,.22,.06,.95,1.7,9.8,'#fffbe8').box(.3,.22,.06,-.95,1.7,9.8,'#fffbe8')}}
    else if(ty=='bullet'){if(end){const Z=[12.2,10.6,8.4,5.6,2],H=[.75,1.35,2.1,2.75,3.25],w=[1.3,2.1,2.7,3,3.1];for(let i=0;i<5;i++){const z0=i?Z[i-1]:12.6,z1=Z[i];g.box(w[i],H[i],z0-z1+.4,0,.5+H[i]/2,(z0+z1)/2,i>2?'#f4f6f7':'#f4f6f7',0,0,0)}g.box(2.2,.5,2.2,0,2.95,6.4,'#1a2227',.34);g.box(3.1,3.25,14.4,0,2.12,-5.2,'#f4f6f7');g.box(3.14,.34,16,0,1.5,-4.2,col).box(2.8,.34,5,0,1.2,6.4,col);win(-11,1,1.9,2.6,.62,1.56,.9);l.box(.4,.2,.1,.8,1.2,12.2,'#fffbe8').box(.4,.2,.1,-.8,1.2,12.2,'#fffbe8')}else{g.box(3.1,3.25,24.6,0,2.12,0,'#f4f6f7').box(3.14,.34,24.6,0,1.5,0,col).box(2.5,.3,24.4,0,3.85,0,'#ffffff').box(.7,.34,24.4,.95,3.85,0,col).box(.7,.34,24.4,-.95,3.85,0,col);win(-11,11,1.9,2.6,.62,1.56,.9)}g.box(2.7,.6,23,0,.5,-.6,'#4a5053')}
    else if(ty=='mono'){g.box(2.7,2.7,13.4,0,1.75,0,'#f2f0ea').box(2.74,.6,13.4,0,.9,0,col).box(2.4,.25,13.2,0,3.2,0,'#ffffff').box(1.3,.3,13.1,0,3.2,0,col).box(.5,1.5,13,1.1,-.5,0,'#e4e1d8').box(.5,1.5,13,-1.1,-.5,0,'#e4e1d8');win(-5.4,5.5,1.8,2.15,1.05,1.36,1.4);if(end){g.box(2.4,1.4,.1,0,2.15,6.75,'#15191c');l.box(.3,.2,.06,.85,1,6.8,'#fffbe8').box(.3,.2,.06,-.85,1,6.8,'#fffbe8')}}
    else{g.box(2.3,2.3,10.6,0,1.8,0,'#f0e7cf').box(2.34,.8,10.6,0,1.05,0,'#2f6b52').box(2.1,.25,10.3,0,3.1,0,'#2f8a62').box(1.2,.3,2.4,0,3.4,0,'#6b7276');win(-4.2,4.3,1.4,2.15,.9,1.16,1.05);for(const z of[3,-3])for(const x of[.55,-.55])g.cyl(.33,.12,x,.33,z,'#444',0,0,Math.PI/2);if(end){g.box(1.9,1,.08,0,2.2,5.34,'#15191c');l.box(.34,.34,.06,0,1.15,5.4,'#fffbe8')}}
    return[g.build(),l.build()]}
  function trains(M){const Z=new M4().makeScale(0,0,0),T=new M4().makeRotationY(Math.PI);
    for(const L of LINES){const TL=L.n*L.cl;L.T=[];for(let i=0;i<L.trains;i++){const dir=i%2?-1:1,u=L.closed?i/L.trains*L.L:lerp(TL+20,L.L-TL-20,(i+.5)/L.trains);L.T.push({dir,u,v:L.v*.6,dw:0,lat:dir*-L.off,skip:-1})}
      const nm=Math.max(1,L.trains*(L.n-2)),ne=L.trains*2,[g0,l0]=carGeo(L.car,L.col,0),[g1,l1]=carGeo(L.car,L.col,1),mk=(g,l,n)=>{const a=new THREE.InstancedMesh(g,M.prop,n),b=new THREE.InstancedMesh(l,M.lit,n);a.castShadow=true;a.frustumCulled=b.frustumCulled=false;W.scene.add(a,b);W.extra.push(a,b);return[a,b]};L.mid=mk(g0,l0,nm);L.end=mk(g1,l1,ne);
      W.anim.push((t,dt,s0)=>{const vis=s0>5200&&(!GAME.low||s0>6100)||GAME.city;for(const m of[...L.mid,...L.end])m.visible=vis;if(!vis)return;let im=0,ie=0;const h=Math.min(dt,.25);
        for(const q of L.T){/* 運転: 次の駅までの距離と先行列車で速度を決める */
          if(q.dw>0){q.dw-=h;q.v=0;if(q.dw<=0&&q.turn){q.turn=0;q.u-=q.dir*TL;q.dir=-q.dir}}
          else{let tgt=L.v,go=1e9,si=-1;L.stu.forEach((s,i)=>{if(i===q.skip)return;let x=(s.u+q.dir*TL/2-q.u)*q.dir;if(L.closed)x=((x%L.L)+L.L)%L.L;if(x>-1&&x<go){go=x;si=i}});
            if(si>=0&&go<600)tgt=Math.min(tgt,Math.sqrt(1.5*Math.max(0,go))+.25);for(const o of L.T)if(o!=q&&o.dir==q.dir){let x=(o.u-q.u)*q.dir-TL;if(L.closed)x=(((o.u-q.u)*q.dir%L.L)+L.L)%L.L-TL;if(x>-TL&&x<260)tgt=Math.min(tgt,Math.sqrt(1.2*Math.max(0,x-40)))}
            q.v+=clamp(tgt-q.v,-1.6*h,(L.gate?1.4:.9)*h);q.u+=q.v*q.dir*h;
            if(si>=0&&go<.6+q.v*h){q.dw=L.car=='tram'?6:L.bounce?10:9;q.skip=si;q.v=0;if(L.bounce&&(q.dir>0?si==L.stu.length-1:si==0))q.turn=1}
            if(q.skip>=0){let x=Math.abs(L.stu[q.skip].u+q.dir*TL/2-q.u);if(L.closed)x=Math.min(x,L.L-x);if(x>60)q.skip=-1}
            if(L.gate&&(q.u-q.dir*TL)*q.dir>(q.dir>0?L.L+60:60)){q.u=q.dir>0?-40:L.L+40;}if(L.closed)q.u=((q.u%L.L)+L.L)%L.L}
          q.lat=lerp(q.lat,-q.dir*L.off,1-Math.exp(-h*1.2));
          for(let i=0;i<L.n;i++){const u=q.u-q.dir*(i+.5)*L.cl,hid=L.gate&&(u<6||u>L.L-6),e=i==0||i==L.n-1;let m=Z;if(!hid){m=mat(L,u,q.lat,L.cl*.36);if((q.dir<0)!=(i==L.n-1&&i>0))m.multiply(T)}const[a,b]=e?L.end:L.mid,k=e?ie++:im++;a.setMatrixAt(k,m);b.setMatrixAt(k,m)}}
        for(const m of[...L.mid,...L.end])m.instanceMatrix.needsUpdate=true})}}
  return{plan,clear,near,build,at3,mat}})();

/* ───────── 大都会の鉄道を上から眺めるカメラ ───────── */
const CW=(()=>{
  const V=[{k:'all',name:'都心の全景',desc:'7つの路線が、地上と高架を重なり合って走っています'},{k:'x2',name:'三層交差',desc:'下から高速線、環状線、横断線。3本の高架が重なります'},{k:'x3',name:'大交差',desc:'貨物線、路面電車、モノレール、通勤線の上を、横断線がひとまたぎします'},{k:'x',name:'湾岸交差',desc:'貨物線、通勤線、モノレールの上を、環状線が越えていきます'},...LINES.map(L=>({k:L.k,name:L.name,desc:L.desc,L})),{k:'own',name:'貨物線',desc:'あなたの機関車が走る路線です。湾岸コンテナターミナルへ向かいます'},{k:'tower',name:'峰港タワー',desc:'高さ428 m。ねじれながら空へ伸びる、都心でいちばん高い建物です'}];
  let i=0,auto=true,t=0,az=.6,el=.7,zm=1,u=null,tr=null;const X={x:[9020,-30,8],x2:[8500,262,14],x3:[8650,-45,12]},AZ={all:.9,x:2.2,x2:-2.5,x3:.75,loop:2.75,fast:-.3,com:2.85,mono:.32,tram:-2.8,cross:2.7,own:.3,tower:2.7};const P=new V3(),Q=new V3(),c={x:0,y:0,z:0,s:8000,d:0},e1={},e2={};let hl=0,th=0;let ok=false,h=300,spd=0;
  const R={all:[1150,.86],x:[230,.72],x2:[235,.66],x3:[270,.62],cross:[200,.5],loop:[185,.62],fast:[235,.5],com:[150,.66],mono:[112,.6],tram:[82,.62],own:[190,.58],tower:[740,.22]};
  function go(n){i=(n+V.length)%V.length;t=0;az=AZ[V[i].k];el=R[V[i].k][1];zm=1;ok=false;const L=V[i].L,rs={tram:8780,loop:8300,mono:8800}[V[i].k]||8000;if(L){const T=L.T.slice().sort((a,b)=>Math.abs(Metro.at3(L,a.u,{}).s-rs)-Math.abs(Metro.at3(L,b.u,{}).s-rs));tr=T[0]}else tr=null;
    /* 立体交差: 環状線の電車がこれから渡ってくる位置にそろえる */
    if(X[V[i].k]){const O=LINES[0],[xs,xd]=X[V[i].k];let u0=0,bm=1e9;O.S.forEach((q,n)=>{const e=Math.hypot(q.s-xs,q.d-xd);if(e<bm){bm=e;u0=n*10}});const q=O.T.filter(o=>o.dir>0).sort((a,b)=>Math.abs(a.u-u0)-Math.abs(b.u-u0))[0],k=u0-60-q.u;for(const o of O.T){o.u=((o.u+k)%O.L+O.L)%O.L;o.dw=0;o.skip=-1;o.v=O.v*.6}}}
  function focus(S){const k=V[i].k,L=V[i].L;spd=0;if(L){const q=tr;Metro.at3(L,q.u-q.dir*L.n*L.cl/2,c);spd=q.v;Metro.at3(L,q.u-q.dir*L.n*L.cl/2-15,e1);Metro.at3(L,q.u-q.dir*L.n*L.cl/2+15,e2);th=Math.atan2(e2.x-e1.x,e2.z-e1.z);if(L.gate&&(c.s>11900||c.s<6420)){const n=L.T.find(o=>{const a=Metro.at3(L,o.u,{});return a.s>6500&&a.s<11000});if(n&&n!=q){tr=n;ok=false;return focus(S)}}return}
    if(k=='own'){c.s=S.s-S.len/3;c.d=0;spd=S.v}else if(X[k]){c.s=X[k][0];c.d=X[k][1]}else{c.s=8150+260*Math.sin(t*.03);c.d=20}pos(c.s,c.d,_p);c.x=_p.x;c.z=_p.z;if(k=='tower'){pos(c.s=TWR.s,c.d=TWR.d,_p);c.x=_p.x;c.z=_p.z}c.y=railY(c.s)+(X[k]?X[k][2]:k=='tower'?240:2);th=at(TR.h,c.s)}
  function cam(dt,real,S,cp,ct){t+=real;if(auto&&t>(V[i].k=='all'?20:24))go(i+1);focus(S);const wd=/^(all|x|x2|x3|tower)$/.test(V[i].k);az+=real*(V[i].k=='tower'?.022*Math.cos(t*.13):wd?.03:.009*Math.cos(t*.2));hl=ok?hl+Math.atan2(Math.sin(th-hl),Math.cos(th-hl))*(1-Math.exp(-dt*1.2)):th;const r=R[V[i].k][0]*zm*(innerWidth<innerHeight?1.35:1),hd=hl,rl=hl-at(TR.hs,c.s),dx=Math.cos(az)*Math.cos(el)*r,dz=Math.sin(az)*Math.cos(el)*r;
    let y=c.y+Math.sin(el)*r;if(!/^(all|tower)$/.test(V[i].k))for(let q=.08;q<=1.06;q+=.07){const s=c.s+(dx*Math.cos(rl)-dz*Math.sin(rl))*q,d=c.d+(dx*Math.sin(rl)+dz*Math.cos(rl))*q,b=Math.hypot(dx,dz)*q<16?0:bldH(s,d);if(b)y=Math.max(y,c.y+(railY(s)+b+6-c.y)/Math.min(q,1))}y=Math.min(y,c.y+r*1.35+40);
    Q.set(c.x+Math.sin(hd)*dx+Math.cos(hd)*dz,0,c.z+Math.cos(hd)*dx-Math.sin(hd)*dz);if(!ok){P.set(c.x,c.y,c.z);h=y;ok=true}else{P.lerp(new V3(c.x,c.y,c.z),1-Math.exp(-dt*6));h=lerp(h,y,1-Math.exp(-real*.7))}
    cp.set(Q.x+P.x-c.x,h,Q.z+P.z-c.z);ct.copy(P)}
  return{V,go,cam,next:()=>go(i+1),get i(){return i},get auto(){return auto},set auto(v){auto=v;t=0},get s(){return c.s},get p(){return P},lines:true,get far(){return V[i].k=='all'?5200:V[i].k=='tower'?2100:3000},get wide(){return V[i].k=='all'},get cap(){return[V[i].name,V[i].desc+(spd>.5||tr?`、${Math.round(spd*3.6)} km/h`:'')]},
    drag(dx,dy){az-=dx*.005;el=clamp(el+dy*.004,.35,1.45);t=Math.min(t,8)},zoom(q){zm=clamp(zm*q,.35,1.8);t=Math.min(t,8)}}})();
