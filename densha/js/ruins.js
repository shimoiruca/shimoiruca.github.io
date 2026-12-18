'use strict';
/* ───────── 古代遺跡 ───────── 参道・大門・ピラミッド神殿(内部は焼き込み照明)・出口の門 */
function buildRuins(C,M){
  const r=rng(2024),pick=a=>a[r()*a.length|0],ST=['#a89c7c','#9b8f71','#b3a788','#8f8569','#a39675'],MOSS='#6f7a4a',GOLD='#d8a930',TEAL='#3f9c8c',RED='#a3452f';
  const st=()=>r()<.12?MOSS:pick(ST),Y=railY(6760),HY=Math.PI/2;
  const at0=(s,d)=>C(s).B.at(frame(s,d,railY(s)-.7));
  const torch=(s,d,y,sz,col=0xffa040)=>{const p=wp(s,d,y),q=sprite(W.glow,col,sz,p.x,p.y,p.z,.9);q.userData.sz=sz;C(s).g.add(q);W.torch.push([chunkOf(s),q,W.torch.length])};
  /* 石柱 */
  const column=(g,x,z,h,R,broken)=>{const n=Math.max(2,Math.round(h/2.4)),hh=h/n;g.box(R*2.9,.8,R*2.9,x,.4,z,st());for(let i=0;i<n;i++)g.add(BASE.cyl,x+(r()-.5)*.1,.8+hh*(i+.5),z,R*(1-.02*i),hh*.97,R*(1-.02*i),i==n-2&&!broken?TEAL:st());
    if(!broken)g.box(R*2.5,.7,R*2.5,x,h+1.1,z,st()).box(R*3.2,.6,R*3.2,x,h+1.7,z,st())};
  /* 座像 */
  const statue=(g,x,z,k,ry,cols)=>{const c=cols||ST,m=g.m.clone();g.at(m.clone().multiply(frameL(x,0,z,ry)));const q=()=>pick(c);
    g.box(5.4*k,1.4*k,6.4*k,0,.7*k,0,q()).box(4.6*k,3.4*k,3*k,0,3*k,-1.2*k,q());for(const s of[1,-1]){g.box(1.5*k,1.4*k,3.8*k,s*1.25*k,4*k,.9*k,q()).box(1.4*k,3.4*k,1.3*k,s*1.25*k,2.7*k,2.4*k,q()).box(1.1*k,3.4*k,1.3*k,s*2.5*k,6.2*k,-.9*k,q(),-.25).box(1*k,.9*k,3*k,s*2*k,4.9*k,.7*k,q())}
    g.box(3.8*k,4*k,2.3*k,0,6.4*k,-1.2*k,q()).box(4*k,.7*k,2.5*k,0,7.7*k,-1.1*k,GOLD).box(2.5*k,2.9*k,2.4*k,0,9.8*k,-.9*k,q()).box(4.2*k,2.2*k,1.2*k,0,10*k,-1.6*k,TEAL).box(3.4*k,.9*k,3*k,0,11.6*k,-.9*k,GOLD).box(2.4*k,1.6*k,2*k,0,12.8*k,-1*k,q()).box(.6*k,1*k,.6*k,0,9.6*k,.45*k,q()).box(1.4*k,.3*k,.3*k,0,8.8*k,.35*k,'#4d4636');for(const s of[1,-1])g.box(.6*k,.4*k,.2*k,s*.65*k,10.2*k,.35*k,'#2fe0b8');g.at(m)};
  const frameL=(x,y,z,ry)=>new M4().makeRotationY(ry).setPosition(x,y,z);

  /* 参道の石畳・列柱 */
  for(const[a,b]of[[6345,6636],[6884,7086]])for(let s=a;s<b;s+=4.2)for(const q of[1,-1])for(let k=0;k<4;k++){if(r()<.13)continue;at0(s,q*(5.2+k*3.1)).box(2.9,.3,4,0,.02+r()*.12,0,r()<.2?MOSS:pick(ST),(r()-.5)*.03,(r()-.5)*.05,(r()-.5)*.04)}
  for(const[a,b]of[[6402,6624],[6900,7080]])for(let s=a,i=0;s<b;s+=13,i++)for(const q of[1,-1]){const br=r()<.22,h=br?3+r()*4:10.5,g=at0(s,q*9.5);column(g,0,0,h,1,br);
      if(br){g.add(BASE.cyl,q*3.2,.9,2,1,4,1,st(),HY*.96,.5,0)}else if(s+13<b&&hash(i,q+5)<.7)g.box(2.2,1.3,13.2,0,13,6.5,st());
      if(i%4==2){statue(at0(s+6,q*18),0,0,.72,q>0?-HY:HY);torch(s+6,q*14,2.2,2.6);at0(s+6,q*14).cyl(.5,1.6,0,.8,0,'#7d7256').cyl(.8,.4,0,1.8,0,'#4d4434')}}
  /* 大門と出口の門 */
  const gate=(s,full)=>{const g=at0(s,0);for(const q of[1,-1]){const H=full||q>0?24:11;for(let k=0;k<H/3;k++){const w=13-k*.55;g.box(w,3.02,9-k*.35,q*(6.6+w/2),1.5+k*3,0,st())}if(H>20)g.box(10.4,1.2,7.6,q*11.6,24.6,0,GOLD)}
    if(full){g.box(17,5,6.5,0,13.8,0,pick(ST)).box(19,1.3,7.6,0,17,0,TEAL).box(12,5.5,5,0,20.2,0,pick(ST)).box(13,1,6,0,23.4,0,GOLD);for(const z of[-1,1]){for(const x of[2.4,-2.4])C(s).L.at(g.m).cyl(.95,.3,x,20.8,z*2.6,'#41f0c4',HY);g.box(1.2,2.4,1,0,19.9,z*2.8,pick(ST));for(const x of[2.4,-2.4])g.box(2.9,.6,1,x,22.2,z*2.7,RED,0,0,x>0?.18:-.18);g.box(5,.7,.8,0,18.5,z*2.7,'#4d4636')}}
    for(const q of[1,-1]){const o=at0(s-13,q*13);o.box(3.6,1.4,3.6,0,.7,0,st());for(let k=0;k<6;k++)o.box(2.2-k*.2,2.8,2.2-k*.2,0,2.8+k*2.8,0,k==3?RED:st());o.add(new THREE.ConeGeometry(1,1,4).toNonIndexed(),0,19.1,0,.9,1.8,.9,GOLD,0,Math.PI/4);torch(s-13,q*9,3.6,3.4);at0(s-13,q*9).cyl(.35,2.6,0,1.3,0,'#7d7256').cyl(.9,.5,0,2.9,0,'#4d4434')}};
  gate(6362,true);gate(7322,false);
  for(let i=0;i<70;i++){const s=6345+r()*720,d=(r()<.5?-1:1)*(12+r()*60);if(s>6620&&s<6900)continue;const k=.6+r()*1.7;at0(s,d).box(k*1.6,k,k*1.2,0,k*.3,0,st(),r()*.6,r()*6,r()*.6)}
  for(const[s,d,h]of[[6425,34,1],[6560,42,1.25],[6590,-36,1],[6930,38,1.1],[7040,-34,1]]){const g=at0(s,d);for(let i=0;i<4;i++)column(g,(i%2)*12-6,(i>>1)*14-7,9*h,.9,r()<.3);g.box(17,1,20,0,.3,0,st()).box(8,6,9,0,3.5,0,st()).box(9.4,1,10.4,0,7,0,st()).box(6,2.4,7,0,8.6,0,TEAL);}

  /* ── ピラミッド外観 ── z=-120 が入口 */
  const B=C(6760).B,F0=frame(6760,0,Y-.7);B.at(F0);const wallBlocks=(i,L,Wd)=>{const y=i*9;for(const q of[1,-1]){for(let z=-L+4;z<L;z+=8)B.box(1,8.5,7.7,q*(Wd+.15+r()*.35),y+4.4,z,st());for(let x=-Wd+4;x<Wd;x+=8){if(i==0&&Math.abs(x)<9)continue;B.box(7.7,8.5,1,x,y+4.4,q*(L+.15+r()*.35),st())}B.box(1.8,1.1,2*L+2.6,q*(Wd+.5),y+8.7,0,i%3==1?TEAL:pick(ST)).box(2*Wd+2.6,1.1,1.8,0,y+8.7,q*(L+.5),i%3==1?TEAL:pick(ST))}};
  for(let i=0;i<9;i++){const L=120-i*10,Wd=100-i*9,y=i*9+4.5,c=ST[i%5];
    if(i<3){for(const q of[1,-1]){if(i==0)for(const x of[1,-1])B.box(Wd-6,9,L-60,x*(6+Wd)/2,y,q*(60+L)/2,c);else B.box(2*Wd,9,L-60,0,y,q*(60+L)/2,c);B.box(Wd-22,9,120,q*(22+Wd)/2,y,0,c)}}else B.box(2*Wd,9,2*L,0,y,0,c);wallBlocks(i,L,Wd)}
  for(const q of[1,-1]){for(let k=0;k<64;k++){const y=18+k,z=q*(120-y/9*10+1.6);B.box(13,1.05,3.4,0,y+.5,z,k%9==8?GOLD:ST[k%2])}for(const x of[7.6,-7.6])for(let i=2;i<9;i++)B.box(2.2,10.4,6,x,i*9+3.5,q*(120-i*10+1),i%2?RED:pick(ST))}
  B.box(44,4,60,0,83,0,ST[0]).box(34,11,46,0,90,0,ST[2]).box(38,2,50,0,96.4,0,GOLD).box(26,7,36,0,100.5,0,ST[1]).box(30,1.4,40,0,104.5,0,TEAL).box(10,9,28,0,109,0,RED).box(12,1.2,30,0,113.6,0,GOLD);for(const q of[1,-1])for(const x of[-10,0,10])B.box(5,7,.6,x,88.5,q*23.1,'#26221a');
  /* 石の顔の口が入口 */
  for(const q of[1,-1]){const z=q*121.4,L=C(6760).L.at(F0);for(const x of[7.6,-7.6])B.box(3.2,11,3.6,x,5.5,z,st());B.box(20,2.4,3.6,0,10.4,z,'#8c5a3c');for(let k=-4;k<=4;k++)if(k)B.add(BASE.cone,k*1.28,8.5,z+q*.8,.55,2,.55,'#e8dcbc',Math.PI);for(const x of[5.4,-5.4])B.add(BASE.cone,x,7.6,z+q,.8,3.8,.8,'#e8dcbc',Math.PI);
    B.box(26,9,3,0,16,z-q*8,ST[1]);for(const x of[6.4,-6.4]){B.add(BASE.cyl,x,16,z-q*6.2,3,1,3,'#4a4231',HY);L.cyl(2,.5,x,16,z-q*5.6,'#36e8b6',HY);B.add(BASE.cyl,x,16,z-q*5.3,.7,.4,.7,'#1d1a14',HY);B.box(8.4,1.5,2.6,x,19.6,z-q*6.2,RED,0,0,x>0?.2:-.2);B.add(BASE.cyl,x*2.1,13.6,z-q*6,2.2,1,2.2,GOLD,HY)}B.box(3.6,5,3,0,14.2,z-q*5.6,ST[2])}
  /* ツタ */
  for(let i=0;i<90;i++){const t=r()*6|0,L=120-t*10+.9,Wd=100-t*9+.9,h=3+r()*7,q=r()<.5?1:-1;if(r()<.5){const x=(r()*2-1)*Wd;if(Math.abs(x)>12)B.box(1+r()*2.4,h,.35,x,t*9+9.2-h/2,q*L,pick(['#4d7330','#5f8a38','#3f6629']))}else B.box(.35,h,1+r()*2.4,q*Wd,t*9+9.2-h/2,(r()*2-1)*L,pick(['#4d7330','#5f8a38','#3f6629']))}

  /* ── 内部 ── */
  const I=new Geo();I.at(new M4());const lights=[],lamp=(x,y,z,c,i,R)=>lights.push([x,y,z,c,i,R]);
  const tile=(a,u,v,nu,nv,w,h,skip)=>{for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const o=(j%2)*.5,p=a.clone().addScaledVector(u,(i+.5)*w).addScaledVector(v,(j+.5)*h);if(skip&&skip(p))continue;const e=.985,A=p.clone().addScaledVector(u,-w/2*e).addScaledVector(v,-h/2*e),B2=A.clone().addScaledVector(u,w*e),C2=B2.clone().addScaledVector(v,h*e),D=A.clone().addScaledVector(v,h*e);I.quad(A,B2,C2,D,st())}};
  const X=new V3(1,0,0),Yv=new V3(0,1,0),Z=new V3(0,0,1),nX=X.clone().negate(),nZ=Z.clone().negate();
  for(const q of[1,-1]){const z0=q>0?60:-120;tile(new V3(5.9,.1,z0+60),nZ,Yv,20,3,3,3);tile(new V3(-5.9,.1,z0),Z,Yv,20,3,3,3);tile(new V3(-6,8.95,z0),X,Z,4,20,3,3);tile(new V3(-6,.12,z0+60),X,nZ,4,20,3,3,p=>Math.abs(p.x)<2.9)
    for(let k=0;k<4;k++){const z=q*(67+k*14);for(const x of[5.5,-5.5]){I.box(.9,9,1.6,x,4.5,z,ST[2]);lamp(x*.82,4.4,z+2.4,[1,.55,.2],1.5,5);torch(6760+z+2.4,x*.88,3.9,1.9)}I.box(12,1,1.6,0,8.5,z,ST[3])}}
  tile(new V3(21.9,.1,60),nZ,Yv,30,9,4,3);tile(new V3(-21.9,.1,-60),Z,Yv,30,9,4,3);
  const hole=[-34,0,34];tile(new V3(-22,26.95,-60),X,Z,11,30,4,4,p=>Math.abs(p.x)<4.5&&hole.some(h=>Math.abs(p.z-h)<4.5));tile(new V3(-22,.12,60),X,nZ,11,30,4,4,p=>Math.abs(p.x)<3);
  for(const q of[1,-1])for(let k=0;k<30;k++){const z=-58+k*4;I.box(1.5,.06,3.9,q*3.4,.14,z,st())}
  for(const q of[1,-1])tile(q>0?new V3(22,.1,59.9).clone():new V3(-22,.1,-59.9),q>0?nX:X,Yv,11,9,4,3,p=>Math.abs(p.x)<6&&p.y<9);
  for(const q of[1,-1]){I.box(1.4,10,1.2,6.6,5,q*59.4,GOLD).box(1.4,10,1.2,-6.6,5,q*59.4,GOLD).box(15,1.5,1.2,0,10.2,q*59.4,GOLD)}
  /* 採光口と光の柱 */
  const ray=new Geo();for(const h of hole){C(6760).L.at(F0).box(8,.1,8,0,27.4,h,'#fff6da');lamp(0,22,h,[.75,.78,.72],3.6,12);lamp(-3,4,h+3,[.6,.6,.5],1.6,7);for(const a of[0,HY/2,HY,HY*1.5]){const c=Math.cos(a)*3.6,s=Math.sin(a)*3.6;ray.quad(new V3(-c,27,h-s),new V3(c,27,h+s),new V3(c*1.5-5,.2,h+s*1.5+5),new V3(-c*1.5-5,.2,h-s*1.5+5),'#ffffff',[.075,.075,.006,.006])}}
  M.ray=M.ray||new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});const rm=new THREE.Mesh(ray.build(),M.ray);rm.applyMatrix4(F0);rm.renderOrder=5;C(6760).g.add(rm);
  /* 広間の列柱・座像・燭台 */
  for(let z=-52;z<=52;z+=13){for(const q of[1,-1]){if(Math.abs(z)<10)continue;const x=q*13.2;I.box(5,1.2,5,x,.6,z,st());for(let i=0;i<9;i++)I.add(BASE.cyl,x,1.2+2.5*(i+.5),z,1.7,2.46,1.7,i==2||i==7?TEAL:i==4?RED:st());I.box(4.4,1,4.4,x,24.2,z,GOLD).box(5.4,2.4,5.4,x,25.9,z,st());lamp(q*10.3,6,z,[1,.52,.18],2.6,7);torch(6760+z,q*11,6.2,3);I.box(1,.3,.3,q*11.3,5,z,'#3b3226').cyl(.4,.6,q*11,5.2,z,'#4d4434')}}
  for(const z of[-39,39])for(const q of[1,-1])statue(I,q*18.4,z+6.5,1.15,q>0?-HY:HY);
  /* 左: 巨大な石の顔 */
  I.at(frameL(21.6,0,0,-HY));for(let k=0;k<5;k++)I.box(24-k*2.4,.9,9-k*1.5,0,.45+k*.9,(9-k*1.5)/2,k%2?ST[1]:ST[2]);
  I.box(15,15,4,0,12,1.4,ST[0]).box(17.5,3,4.6,0,20.4,1.4,TEAL).box(14,3,4,0,23.2,1.2,GOLD).box(3,5.5,3.2,0,11.6,3.6,ST[2]).box(8,1.3,2,0,7.1,3.6,'#3a3326').box(8.6,.7,2.4,0,8.1,3.6,RED).box(8.6,.7,2.4,0,6.1,3.6,RED);for(let k=-3;k<=3;k++)I.box(.8,.9,.5,k*1.15,7.4,4.5,'#eee2c0');
  for(const x of[4,-4]){I.box(4.4,2.6,1,x,14.6,3.2,'#3a3326').box(5.2,1,1.8,x,16.6,3.4,ST[3],0,0,x>0?.14:-.14);I.add(BASE.cyl,x*2.3,11.6,2.4,2,1.4,2,GOLD,HY);I.add(BASE.cyl,x*2.3,11.6,3.2,.9,.4,.9,TEAL,HY)}
  for(const z of[4,-4]){C(6760).L.at(F0).box(.3,1.5,3.1,17.7,14.6,z,'#37f5c0').box(.3,1.5,.9,17.5,14.6,z,'#0a2a22');torch(6760+z,16.4,13.9,5.5,0x2affc0);lamp(16.5,14,z,[.15,1,.75],2.2,6)}
  /* 右: 黄金の太陽円盤 */
  I.at(frameL(-21.6,0,0,HY));for(let k=0;k<4;k++)I.box(20-k*3,1,8-k*1.6,0,.5+k,(8-k*1.6)/2,ST[k%3]);I.add(BASE.cyl,0,13,.8,6.2,1,6.2,GOLD,HY);I.add(BASE.cyl,0,13,1.4,4.2,.6,4.2,RED,HY);I.add(BASE.cyl,0,13,1.8,2.9,.6,2.9,'#f2cf5a',HY);for(let k=0;k<16;k++){const a=k/16*Math.PI*2;I.box(1.1,k%2?3:4.6,.6,Math.cos(a)*8,13+Math.sin(a)*8,.7,GOLD,0,0,a-HY)}
  for(let k=0;k<34;k++)I.add(BASE.ico,(r()-.5)*12,4.2+r()*.8,1+r()*2.4,.3+r()*.4,.25+r()*.3,.3+r()*.4,pick([GOLD,'#f2cf5a',GOLD,TEAL]));lamp(-16,13,0,[1,.8,.35],3,9);lamp(-16,5,0,[1,.75,.3],2,6);I.at(new M4());
  /* ホームと発掘道具 */
  I.box(2.6,1.3,66,3.4,.95,18,'#8f846a').box(.35,.08,66,2.25,1.62,18,'#e8dcbc');for(let k=0;k<9;k++)I.box(.9+r(),.8+r()*.6,.9+r()*.6,-5.6-r()*3,.6,-24+k*5.6,pick(['#8a6a3e','#6f5634','#4f6a58']),0,r());
  for(let k=0;k<26;k++){const h=hole[k%3],a=r()*6.28,L=3+r()*9;I.box(.16,L,.16,Math.cos(a)*4.3,27-L/2,h+Math.sin(a)*4.3,'#5f8f3c').box(.9,.5,.9,Math.cos(a)*4.3,27-L,h+Math.sin(a)*4.3,'#6fa344')}
  /* 照明の焼き込み(局所座標のまま計算してから配置) */
  const P=I.p,N=I.n,K=I.c,e=F0.elements;for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2],a=N[i],b=N[i+1],c=N[i+2];let R=.07,G=.075,Bb=.09;
    const out=Math.abs(z)>100?(Math.abs(z)-100)/20:0;R+=out*out*.55;G+=out*out*.56;Bb+=out*out*.55;
    for(const[lx,ly,lz,q,k,rr]of lights){const dx=lx-x,dy=ly-y,dz=lz-z,d2=dx*dx+dy*dy+dz*dz;if(d2>rr*rr*14)continue;const d=Math.sqrt(d2)||1,nl=Math.max(0,(a*dx+b*dy+c*dz)/d)*.8+.2,v=k*.56*nl/(1+3*d2/(rr*rr))*(1-d2/(rr*rr*14));R+=q[0]*v;G+=q[1]*v;Bb+=q[2]*v}
    K[i]*=Math.min(1.5,R);K[i+1]*=Math.min(1.5,G);K[i+2]*=Math.min(1.5,Bb);
    P[i]=e[0]*x+e[4]*y+e[8]*z+e[12];P[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];P[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}
  C(6760).I=I;
  /* 光に舞う塵 */
  const pp=[];for(let i=0;i<420;i++){const q=wp(6702+r()*116,(r()-.5)*24,.5+r()*22);pp.push(q.x,q.y,q.z)}const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));C(6760).g.add(new THREE.Points(pg,new THREE.PointsMaterial({color:0xffe2a8,size:.09,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending})));
}
