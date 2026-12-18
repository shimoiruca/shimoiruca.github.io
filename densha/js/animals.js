'use strict';
/* ───────── 山の動物 ───────── 走るたびに確率で現れる。近づくと顔を上げ、警笛や列車に驚いて逃げる */
const SPEC={
  deer:{n:'シカ',w:30,g:[1,4],L:1.15,H:.78,W:.36,B:.44,c:'#8f5d36',b:'#e6d9c4',nk:.55,hd:.3,ear:.2,horn:'deer',tail:'#fff',run:9},
  serow:{n:'カモシカ',w:13,g:[1,2],L:1.05,H:.58,W:.44,B:.54,c:'#66615b',b:'#cfc8ba',nk:.34,hd:.3,ear:.16,horn:'goat',tail:'#4d4843',run:7},
  boar:{n:'イノシシ',w:15,g:[1,3],L:1.15,H:.4,W:.46,B:.56,c:'#5f4836',b:'#4b382a',nk:.12,hd:.42,ear:.14,tail:'#3b2c20',snout:1,run:8,kid:1},
  fox:{n:'キツネ',w:14,g:[1,2],L:.68,H:.36,W:.22,B:.24,c:'#cf6f2c',b:'#fff3e4',nk:.16,hd:.2,ear:.17,tail:'bush',run:9,s:1.25},
  tanuki:{n:'タヌキ',w:11,g:[1,3],L:.6,H:.24,W:.3,B:.3,c:'#7d6b58',b:'#3b332c',nk:.1,hd:.2,ear:.1,tail:'bush',run:6,s:1.3},
  monkey:{n:'サル',w:14,g:[3,6],L:.56,H:.36,W:.27,B:.3,c:'#a3917a',b:'#c9bba6',nk:.16,hd:.2,ear:.06,face:'#d8604c',tail:'#a3917a',run:6,s:1.25},
  bear:{n:'クマ',w:7,g:[1,2],L:1.35,H:.5,W:.68,B:.74,c:'#26211f',b:'#3a322e',nk:.2,hd:.38,ear:.13,moon:1,tail:'#26211f',run:8,kid:1},
  hare:{n:'ノウサギ',w:10,g:[1,3],L:.34,H:.16,W:.18,B:.2,c:'#b89a74',b:'#efe6d6',nk:.07,hd:.13,ear:.3,tail:'#fff',run:8,hop:1,s:1.5},
  white:{n:'白いシカ',w:1.2,g:[1,1],L:1.2,H:.82,W:.36,B:.44,c:'#f4f3ee',b:'#ffffff',nk:.58,hd:.3,ear:.2,horn:'deer',tail:'#fff',run:9,rare:1},
  prong:{n:'プロングホーン',r:1,w:30,g:[3,7],L:1.05,H:.72,W:.34,B:.42,c:'#c08a50',b:'#f7efe0',nk:.44,hd:.28,ear:.17,horn:'goat',tail:'#fff',run:13},
  coyote:{n:'コヨーテ',r:1,w:20,g:[1,3],L:.8,H:.48,W:.26,B:.3,c:'#a3835c',b:'#e6d6b8',nk:.2,hd:.23,ear:.18,tail:'bush',run:10,s:1.2},
  jack:{n:'ジャックウサギ',r:1,w:22,g:[1,3],L:.4,H:.2,W:.19,B:.22,c:'#b49a74',b:'#f1e8d6',nk:.08,hd:.14,ear:.42,tail:'#2b2420',run:11,hop:1,s:1.5},
  mule:{n:'ミュールジカ',r:1,w:18,g:[1,4],L:1.2,H:.8,W:.38,B:.46,c:'#9a7a58',b:'#efe4d0',nk:.56,hd:.3,ear:.3,horn:'deer',tail:'#2b2420',run:9}
};
const Zoo=(()=>{
  let ev=[],met={},parts={};let sight='',sightT=0;
  const geos=(k)=>{if(parts[k])return parts[k];const q=SPEC[k],body=new Geo(),neck=new Geo(),leg=new Geo(),h=q.H,dk=0;
    body.add(BASE.ico,0,q.B*.42,0,q.W*.62,q.B*.62,q.L*.58,q.c).add(BASE.ico,0,q.B*.5,q.L*.3,q.W*.56,q.B*.6,q.L*.3,q.c).add(BASE.ico,0,q.B*.44,-q.L*.32,q.W*.6,q.B*.6,q.L*.28,q.c).add(BASE.ico,0,q.B*.12,0,q.W*.46,q.B*.4,q.L*.46,q.b);
    if(q.tail=='bush')body.add(BASE.ico,0,q.B*.45,-q.L*.85,.1,.1,q.L*.42,q.c,.35).add(BASE.ico,0,q.B*.3,-q.L*1.14,.07,.07,.1,k=='fox'?'#fff':'#2e2721');else if(k!='monkey')body.add(BASE.ico,0,q.B*.72,-q.L*.62,.06,.1,.07,q.tail);
    if(k=='deer')for(let i=0;i<14;i++)body.box(.02,.05,.05,(i%2?1:-1)*q.W*.5,q.B*(.55+hash(i,2)*.3),q.L*(hash(i,3)-.5)*.8,'#e9dcc4');
    /* 首と頭(付け根で上下する) */
    const n=q.nk,d=q.hd,a=.75;if(n>.1)neck.add(BASE.cyl8,0,n*.42,n*.28,q.W*.3,n*1.15,q.W*.34,q.c,a*.75);const hy=n*.92,hz=n*.6;neck.add(BASE.ico,0,hy,hz+d*.2,d*.42,d*.42,d*.5,q.face||q.c).add(BASE.ico,0,hy-d*.12,hz+d*(q.face?.48:.66),d*.24,d*.22,d*(q.face?.22:.42),q.face||(k=='fox'?'#fff3e4':q.c));if(q.face)neck.add(BASE.ico,0,hy+d*.12,hz+d*.04,d*.5,d*.46,d*.44,q.c);
    neck.box(d*.16,d*.14,d*.1,0,hy-d*.08,hz+d*(q.face?.68:1.02),'#1d1815');for(const x of[1,-1]){neck.box(d*.1,d*.12,d*.1,x*d*.33,hy+d*.12,hz+d*.46,'#14100e');neck.add(BASE.cone,x*d*.34,hy+d*.36+q.ear*.35,hz-d*.02,q.ear*.28,q.ear,q.ear*.18,q.c,0,0,-x*.4)}
    if(q.snout)neck.cyl(d*.16,d*.12,0,hy-d*.1,hz+d*1.06,'#8a6a5c',Math.PI/2);if(q.moon)neck.box(q.W*.5,.06,.05,0,n*.1,n*.5+.22,'#f0eadc',.3);
    if(q.horn=='goat')for(const x of[1,-1])neck.add(BASE.cone,x*.07,hy+.22,hz-.04,.025,.2,.025,'#2b2622',-.5);
    if(q.horn=='deer')for(const x of[1,-1]){const p=[[0,0,0],[.12,.22,-.1],[.2,.46,-.06],[.18,.66,.06]].map(v=>new V3(x*(.06+v[0]),hy+.12+v[1],hz-.02+v[2]));for(let i=0;i<3;i++)neck.rod(p[i],p[i+1],.02,'#cbb48c');neck.rod(p[1],p[1].clone().add(new V3(x*.02,.1,.16)),.016,'#cbb48c').rod(p[2],p[2].clone().add(new V3(x*.06,.1,.12)),.014,'#cbb48c')}
    const lw=q.W*.15;leg.box(lw*1.5,h*.55,lw*1.9,0,-h*.2,0,q.c).box(lw,h*.55,lw*1.15,0,-h*.68,0,k=='fox'||k=='tanuki'?'#2b211b':q.c).box(lw*1.1,h*.1,lw*1.5,0,-h*.96,.01,'#2a221d');
    return parts[k]={body:body.build(),neck:neck.build(),leg:leg.build()}};
  const make=(k,sc)=>{const q=SPEC[k],G=geos(k),M=W.mats.prop,o=new THREE.Group(),b=new THREE.Mesh(G.body,M),n=new THREE.Mesh(G.neck,M),lg=[];b.position.y=q.H;n.position.set(0,q.H+q.B*.62,q.L*.42);b.castShadow=n.castShadow=true;o.add(b,n);for(const z of[1,-1])for(const x of[1,-1]){const l=new THREE.Mesh(G.leg,M);l.position.set(x*q.W*.34,q.H+.04,z*q.L*.36);l.castShadow=true;o.add(l);lg.push(l)}o.scale.setScalar(1.2*(q.s||1)*sc);W.scene.add(o);return{o,b,n,lg}};
  const zones=()=>isD()?[[760,4100],[6100,7700],[8900,10100]]:isG()?[[560,4000],[6300,11000]]:isY()?[[560,4000],[6280,10700]]:[[560,4000]];
  const okPos=(s,d)=>{const a=Math.abs(d);if(inTunnel(s)||inTunnel(s+12)||inTunnel(s-12)||inBridge(s)||inBridge(s+25)||inBridge(s-25))return false;if(isY()&&s>6100&&rivOn(s)>.1&&Math.abs(d-riv(s))<rivW(s)+3)return false;if(a<4)return true;if(isD()&&d>8&&d<46)return false;if(a<flatW(s)+.5)return false;const y=gridY(s,d)-railY(s);return Math.abs(gridY(s,d+2.5)-gridY(s,d-2.5))/5<.85&&y>-9&&y<16};
  function clear(){for(const e of ev)for(const a of e.A)if(a.m)W.scene.remove(a.m.o);ev=[];met={};sight=''}
  function spawn(p=.5){clear();const R=Math.random,ks=Object.keys(SPEC).filter(k=>!!SPEC[k].r==isD()),tot=ks.reduce((a,k)=>a+SPEC[k].w,0);
    for(const[a,b]of zones())for(let s=a;s<b;s+=190){if(R()>p)continue;let x=R()*tot,k=ks[0];for(const q of ks){x-=SPEC[q].w;if(x<0){k=q;break}}const q=SPEC[k],cross=R()<.2&&k!='hare',n=q.g[0]+Math.floor(R()*(q.g[1]-q.g[0]+1)),s0=s+R()*120,sd=R()<.5?1:-1,A=[];let d0=null;
      for(let t=0;t<14&&d0==null;t++){const c=cross?0:(t%2?-sd:sd)*(flatW(s0)+1.5+R()*13);if(okPos(s0,c))d0=c}if(d0==null)continue;
      for(let i=0;i<n;i++){const sa=s0+(i?(R()-.5)*9:0),da=cross?(i-(n-1)/2)*1.5+(R()-.5)*.5:d0+(i?(R()-.5)*5:0);if(i&&!okPos(sa,da))continue;A.push({s:sa,d:da,h:cross?(sd>0?Math.PI/2:-Math.PI/2)+(R()-.5)*.5:R()*6.28,t:R()*9,kid:q.kid&&i>0&&R()<.75,st:'calm',v:0,al:0,up:R()})}
      ev.push({k,s:s0,cross,A,sd,seen:false,told:false})}}
  function update(dt,S,ls){sightT-=dt;if(sightT<0)sight='';const horn=SND.hon;
    for(const e of ev){const near=Math.abs(e.s-ls)<430;const q=SPEC[e.k];
      if(near&&!e.told&&e.s>ls&&e.s-ls<(e.cross?260:170)&&S.v>.5){e.told=true;const nm=q.n+(e.A.length>1?(e.A.some(a=>a.kid)?'の親子':'の群れ'):'');if(!GAME.watch)showMsg(e.cross?`線路上に${nm}! 警笛(H)で知らせましょう`:q.rare?`めずらしい! ${nm}です`:`${nm}がいます`,e.cross?'warn':q.rare?'good':'info');sight=nm+'がいます';sightT=7}
      if(near&&!e.seen&&ls+10>e.s&&Math.abs(S.v)>.2){e.seen=true;met[q.n]=(met[q.n]||0)+e.A.length}
      for(const a of e.A){if(!near||a.st=='gone'){if(a.m)a.m.o.visible=false;continue}if(!a.m)a.m=make(e.k,a.kid?.5:1);const m=a.m;m.o.visible=true;a.t+=dt;const dist=a.s-ls-LOCO.len/2,ad=Math.abs(dist);
        if(a.st=='calm'){const scare=horn&&ad<300&&dist>-40||(e.cross&&dist<105&&dist>-30&&S.v>1.2)||(ad<26&&S.v>4&&Math.abs(a.d)<13&&a.up<.7);a.al=lerp(a.al,ad<150?1:0,1-Math.exp(-dt*2));if(scare&&(a.wait=(a.wait??a.up*.5)-dt)<0){a.st='run';a.dr=Math.abs(a.d)>3?Math.sign(a.d):e.sd;a.t0=0}
          if(!e.cross&&a.al<.4&&Math.sin(a.t*.35+a.up*9)>.72){a.v=.5;const s=a.s+Math.cos(a.h)*a.v*dt,d=a.d+Math.sin(a.h)*a.v*dt;if(okPos(s,d)){a.s=s;a.d=d}else a.h+=2.2}else a.v=0}
        else{a.t0+=dt;a.v=lerp(a.v,q.run*(a.kid?.85:1),1-Math.exp(-dt*3));const th=a.dr*Math.PI/2*.82+Math.sin(a.t*2+a.up*6)*.22;let dh=Math.atan2(Math.sin(th-a.h),Math.cos(th-a.h));a.h+=dh*Math.min(1,dt*6);const s=a.s+Math.cos(a.h)*a.v*dt,d=a.d+Math.sin(a.h)*a.v*dt;if(isY()&&rivOn(s)>.1&&Math.abs(d-riv(s))<rivW(s)+1.5){a.h=a.s>ls?0:Math.PI;a.s+=Math.cos(a.h)*a.v*dt}else{a.s=s;a.d=d}if(a.t0>9||Math.abs(a.d)>85)a.st='gone'}
        pos(a.s,a.d,_p);const on=Math.abs(a.d)<1.8,y=on?railY(a.s)-.17:Math.max(gridY(a.s,a.d),Math.abs(a.d)<3.2?railY(a.s)-.5:-1e9),hop=q.hop?Math.abs(Math.sin(a.t*9))*.28*Math.min(1,a.v/3):Math.abs(Math.sin(a.t*(5+a.v)))*.05*Math.min(1,a.v/4);m.o.position.set(_p.x,y+hop,_p.z);m.o.rotation.y=at(TR.h,a.s)+a.h;
        /* 歩様 */const f=a.v>3?11:a.v>0?6:0,am=a.v>3?.75:a.v>0?.35:0;m.lg.forEach((l,i)=>l.rotation.x=a.v>3?Math.sin(a.t*f+(i<2?0:2.4)+(i%2)*.4)*am:Math.sin(a.t*f+(i==0||i==3?0:Math.PI))*am);
        const gr=a.st=='calm'?(1-a.al)*(Math.sin(a.t*.22+a.up*7)>-.2?1.5:.2):-.1;m.nr=lerp(m.nr||0,gr,1-Math.exp(-dt*3));m.n.rotation.x=m.nr;m.n.rotation.y=a.st=='calm'&&a.al>.5?clamp(Math.sin(a.t*.6+a.up*5)*.7,-.7,.7):0;m.b.rotation.x=a.v>3?Math.sin(a.t*f)*.07:0}}}
  return{spawn,clear,update,list:()=>Object.entries(met).map(([k,v])=>k+v),get sight(){return sight},get ev(){return ev}}})();
