'use strict';
/* ───────── 秘宝の坑道: 線路と走行の計算 ───────── 描画から独立。1mごとの点列。左が正 */
const MSEC=[{n:'古い坑道',a:0,b:400,t:'mine'},{n:'水晶の洞窟',a:400,b:850,t:'cry'},{n:'分かれ道',a:850,b:1110,t:'fork'},{n:'溶岩の大空洞',a:1110,b:1680,t:'lava'},{n:'地下神殿',a:1680,b:2120,t:'temple'},{n:'大岩の抜け道',a:2120,b:2665,t:'boul'},{n:'滝つぼの間',a:2665,b:2925,t:'fall'},{n:'出口',a:2925,b:2985,t:'mine2'},{n:'密林の谷',a:2985,b:3415,t:'sky'}];
const mSec=s=>MSEC.find(q=>s<q.b)||MSEC.at(-1);
const MP=(()=>{const SG=[[70,0,4],[60,0,11],[70,75,9],[70,95,9],[50,0,-3],[80,100,10],[130,45,7],[170,75,13],[150,60,5],[260,15,20],[100,35,5],[120,50,11],[110,0,9],[130,60,8],[110,40,-4],[130,0,5],[90,60,7],[90,60,6],[130,0,5],[90,0,17],[90,85,17],[75,100,14],[90,90,16],[80,80,13],[120,0,9],[260,20,14],[60,0,4],[140,30,7],[180,25,5],[110,0,0]],
    SN=[0,0,.83,-1,0,.95,-1.12,1,-1.17,1,-1.07,1,0,-1,.73,0,-1,1.1,0,0,-1,1,-1.12,1,0,-1,0,1,-1,0],K=[],D=[];
  SG.forEach(([l,a,d],i)=>{for(let k=0;k<l;k++){K.push(SN[i]*a*Math.PI/180/l);D.push(-d/l)}});
  const box=(A,w)=>A.map((_,i)=>{let s=0,n=0;for(let j=-w;j<=w;j++){const q=A[i+j];if(q!=null){s+=q;n++}}return s/n}),k=box(K,10),g=box(box(D,10),8),n=K.length,x=[0],y=[0],z=[0],h=[0];
  for(let i=0;i<n;i++){h.push(h[i]+k[i]);x.push(x[i]+Math.sin(h[i+1]));z.push(z[i]+Math.cos(h[i+1]));y.push(y[i]+g[i])}k.push(0);g.push(0);return{n,x,y,z,h,k,g}})();
/* 分かれ道: br=1 左(宝の道), br=-1 右 */
const MFORK=[{a:868,b:1096,w:13,yl:[0,3.5],t:['宝の道','安全な道']},{a:2684,b:2912,w:15,yl:[1,-4],t:['朽ちた橋','水辺の道']}];
const mOff=(s,br)=>{if(!br)return 0;for(const f of MFORK)if(s>f.a&&s<f.b){const u=(s-f.a)/(f.b-f.a);return br*f.w*smooth(0,.32,u)*(1-smooth(.68,1,u))}return 0};
const mRise=(s,br)=>{if(!br)return 0;for(const f of MFORK)if(s>f.a&&s<f.b){const u=(s-f.a)/(f.b-f.a);return f.yl[br>0?0:1]*smooth(.1,.45,u)*(1-smooth(.55,.9,u))}return 0};
const mA=(A,s)=>{const q=clamp(s,0,MP.n-.001),i=q|0;return A[i]+(A[i+1]-A[i])*(q-i)};
const mHead=(s,br)=>mA(MP.h,s)+(br?Math.atan((mOff(s+1,br)-mOff(s-1,br))/2):0);
function mPos(s,br,d,y,o){const h=mA(MP.h,s),e=mOff(s,br)+(d||0);o.x=mA(MP.x,s)+Math.cos(h)*e;o.z=mA(MP.z,s)-Math.sin(h)*e;o.y=mA(MP.y,s)+mRise(s,br)+(y||0);return o}
const mK=(s,br)=>mA(MP.k,s)+(br?(mOff(s+3,br)-2*mOff(s,br)+mOff(s-3,br))/9:0);
const mG=(s,br)=>mA(MP.g,s)+(br?(mRise(s+1,br)-mRise(s-1,br))/2:0);
/* 仕掛け。side: その側に障害物 (1=左)。br: 分かれ道のどちら側にあるか */
const MOB=[{s:165,k:'beam'},{s:245,k:'rock',side:1},{s:305,k:'beam'},{s:362,k:'rock',side:-1},{s:470,k:'rock',side:1},{s:585,k:'beam'},{s:690,k:'rock',side:-1},{s:762,k:'beam'},
  {s:955,k:'beam',br:1},{s:985,k:'rock',side:1,br:1},{s:1015,k:'rock',side:-1,br:1},{s:985,k:'beam',br:-1},
  {s:1185,k:'rock',side:1},{s:1290,k:'beam'},{s:1385,k:'gap',len:12,v:14},{s:1500,k:'rock',side:1},{s:1620,k:'beam'},
  {s:1735,k:'blade',side:1},{s:1770,k:'blade',side:-1},{s:1803,k:'blade',side:1},{s:1868,k:'fire',side:1},{s:1925,k:'beam'},{s:1975,k:'fire',side:-1},{s:2022,k:'blade',side:-1},{s:2050,k:'blade',side:1},{s:2078,k:'blade',side:-1},
  {s:2290,k:'beam'},{s:2420,k:'rock',side:1},{s:2510,k:'beam'},{s:2600,k:'rock',side:-1},
  {s:2755,k:'beam',br:1},{s:2796,k:'gap',len:13,v:15,br:1},{s:2790,k:'rock',side:-1,br:-1},{s:2840,k:'beam',br:-1},{s:2955,k:'beam'},{s:3070,k:'rock',side:-1},{s:3165,k:'rock',side:1}];
const MCHK=[0,405,850,1115,1415,1685,2120,2665,2930];
/* 宝石: p=0 中央, 1 左へ体を傾けると届く, -1 右 */
const MGEM=(()=>{const G=[],row=(s,n,p,br,st=5)=>{for(let i=0;i<n;i++)G.push({s:s+i*st,p,br:br||0})};
  row(60,6,0);row(120,5,1);row(195,4,0);row(262,5,-1);row(325,4,1);row(425,6,1);row(495,6,0);row(545,5,-1);row(625,7,1);row(720,7,-1);row(815,5,0);
  row(905,7,0,1);row(1035,6,0,1);row(1062,4,1,1);row(920,5,0,-1);row(1030,5,0,-1);row(1130,6,1);row(1215,7,-1);row(1320,6,0);row(1425,6,0);row(1530,8,-1);row(1640,5,1);
  row(1700,5,0);row(1830,5,1);row(1890,5,0);row(1990,5,0);row(2140,7,0);row(2215,9,0);row(2330,9,0);row(2445,7,0);row(2540,7,0);
  row(2715,6,0,1);row(2850,7,0,1);row(2715,5,0,-1);row(2855,5,0,-1);row(3000,8,1);row(3085,9,0);row(3190,10,-1);row(3255,6,0);
  for(const[s,p,br]of[[1000,0,1],[1560,-1,0],[2826,0,1]])G.push({s,p,br:br||0,big:1});return G})();
const MEND=3392,MBOUL=[2128,2648];
class MineSim{
  constructor(o={}){this.easy=!!o.easy;this.auto=!!o.auto;this.s=14;this.v=0;this.br=0;this.lean=0;this.tilt=0;this.over=0;this.duck=0;this.life=3;this.t=0;this.gem=0;this.big=0;this.hits=0;this.got=new Set();this.done=null;this.ev=[];this.inv=0;this.chk=0;this.air=0;this.in={l:0,r:0,up:0,dn:0,duck:0};this.boul=null;this.dead=0;this.passed=new Set();this.maxV=0;this.go=false;this.want=0}
  say(k,o){this.ev.push({k,...o})}
  hit(why){if(this.inv>0)return;this.life--;this.hits++;this.inv=2.2;this.v*=.62;this.say('hit',{why});if(this.life<=0)this.done='over'}
  crash(why){if(this.dead)return;this.life--;this.hits++;this.dead=1.5;this.say('crash',{why});if(this.life<=0)this.lost=1}
  /* この先で出してよい速さ: 体を傾ければ耐えられる上限 */
  safeV(a=0,lean=1){let v=99;for(let d=0;d<=a;d+=4){const k=Math.abs(mK(this.s+d,this.br));if(k>.002)v=Math.min(v,Math.sqrt((9.3*.92+6*lean)/k+2*5.2*Math.max(0,d-4)))}return v}
  next(k){let b=null;for(const o of MOB)if(o.s>this.s-1&&!this.passed.has(o)&&(!o.br||o.br==this.br||!this.br&&0)&&(!k||o.k==k)&&(!b||o.s<b.s))b=o;return b}
  pilot(){const I=this.in,k=mK(this.s+this.v*.35,this.br);let l=clamp(k*this.v*this.v/6.5,-1,1);if(Math.abs(l)<.25)l=0;const o=this.next();I.duck=0;if(o){const t=(o.s-this.s)/Math.max(this.v,3);if(o.k=='beam'&&t<.75)I.duck=1;else if(o.side&&t<.85)l=-o.side*Math.max(.8,Math.abs(l))}
    if(!l){const g=MGEM.find(g=>g.p&&g.s>this.s&&g.s<this.s+this.v*.6&&!this.got.has(g)&&(!g.br||g.br==this.br));if(g)l=g.p*.7}
    for(const f of MFORK)if(this.s>f.a-40&&this.s<f.a+4)l=1;I.l=l>0?l:0;I.r=l<0?-l:0;const vs=this.safeV(46,.8)*.96,gp=this.next('gap'),need=gp&&gp.s-this.s<120?gp.v+2.5:0;I.dn=this.v>Math.max(vs,need*.0)&&!(need>this.v)?1:0;I.up=this.v<Math.min(vs-1,Math.max(20,need))?1:0}
  step(dt){if(this.done)return;this.t+=dt;if(this.auto){this.go=true;this.pilot()}const I=this.in;
    if(this.dead){this.dead-=dt;if(this.dead<=0){this.dead=0;if(this.lost){this.done='over';return}this.s=MCHK[this.chk]+(this.chk?0:14);this.v=this.chk?9:0;this.br=0;this.tilt=this.over=this.lean=this.air=0;this.inv=2.5;this.passed=new Set([...this.passed].filter(o=>o.s<this.s-2));this.boul=null;this.say('back')}else{this.v*=Math.exp(-dt*3);return}}
    if(!this.go){if(I.up)this.go=true;else return}
    this.inv=Math.max(0,this.inv-dt);const s=this.s,g=mG(s,this.br);
    if(this.air<=0){let a=-9.81*g*.92-.0022*this.v*this.v-.12;if(I.up)a+=3.4*Math.max(0,1-this.v/21);if(I.dn&&s<MEND-90)a-=6.2;if(this.v<3.2&&!I.dn)a+=1.6;if(s>MEND-86)a=this.v>1.2?-(this.v*this.v-1)/(2*Math.max(MEND-s,1)):.4;this.v=clamp(this.v+a*dt,0,27)}
    this.maxV=Math.max(this.maxV,this.v);const s1=this.s+=this.v*dt;
    /* 体の傾きと、トロッコの傾き */
    const k=mK(s1,this.br),need=clamp(k*this.v*this.v/6.4,-1,1);let L=(I.l||0)-(I.r||0);if(this.easy)L=clamp(L+need*.95,-1,1);this.lean+=(L-this.lean)*Math.min(1,dt*7);this.duck+=((I.duck?1:0)-this.duck)*Math.min(1,dt*11);
    const T=(-k*this.v*this.v+this.lean*6)/9.3;this.tilt+=(clamp(T,-1.6,1.6)-this.tilt)*Math.min(1,dt*3.4);if(this.air<=0&&Math.abs(this.tilt)>1){this.over+=dt;if(this.over>(this.easy?1.1:.55)){this.crash('曲がりきれず脱線');return}}else this.over=Math.max(0,this.over-dt*2);
    /* 分かれ道 */
    for(const f of MFORK){if(s<=f.a&&s1>f.a){const q=this.want||(I.l>I.r?1:I.r>I.l?-1:0);this.br=q||-1;this.say('fork',{f,br:this.br});this.want=0}if(s<f.b&&s1>=f.b)this.br=0}
    /* 仕掛け */
    for(const o of MOB){if(o.br&&o.br!=this.br||this.passed.has(o))continue;
      if(o.k=='gap'){if(s1>=o.s&&s<o.s+o.len&&this.air<=0&&!o.j){if(this.v<o.v*(this.easy?.8:1)){this.passed.add(o);this.crash('線路の切れ目に落下');return}this.passed.add(o);this.air=o.len;this.say('jump')}continue}
      if(s1>=o.s){this.passed.add(o);if(s1-o.s>3)continue;if(o.k=='beam'){if(this.duck<.45)this.hit('低い梁に衝突');else this.say('dodge')}else if(-this.lean*o.side<(this.easy?.12:.3))this.hit(o.k=='blade'?'刃の罠':o.k=='fire'?'炎の罠':'岩に接触');else this.say('dodge')}}
    if(this.air>0){this.air-=this.v*dt;if(this.air<=0)this.say('land')}
    for(const q of MGEM){if(q.s>s1)continue;if(q.s<=s-1||this.got.has(q)||q.br&&q.br!=this.br)continue;if(!q.p||this.lean*q.p>(this.easy?.2:.32)){this.got.add(q);if(q.big)this.big++;else this.gem++;this.say(q.big?'big':'gem')}}
    /* 大岩 */
    if(s1>MBOUL[0]&&s1<MBOUL[1]){if(this.boul==null){this.boul=s1-34;this.bv=11;this.say('boulder')}const gap=s1-this.boul;this.bv+=(Math.max((this.easy?13.5:16.4)+(gap<9?-.8:0),gap>19?this.v+(gap-19)*.35:0)-this.bv)*Math.min(1,dt*1.2);this.boul+=this.bv*dt;if(s1-this.boul<3.4){this.crash('大岩に追いつかれた');return}}else if(this.boul!=null&&s1>=MBOUL[1]){this.boul=null;this.say('safe')}
    for(let i=this.chk+1;i<MCHK.length;i++)if(s1>=MCHK[i]){this.chk=i;this.say('check')}
    if(s1>=MEND-1.2||s1>MEND-8&&this.v<.4){this.v=0;this.done='ok'}}
  static get G(){return MGEM.filter(g=>!g.big&&(!g.br||g.br>0)).length}
  points(){const L=[['速さ',300,this.done=='ok'?1-(this.t-MineSim.par)/110:0,'標準時間との差'],['宝石',300,this.gem/MineSim.G,'集めた宝石'],['秘宝のかけら',150,this.big/3,'3つ隠されています'],['無傷',250,1-this.hits/4,'衝突と脱線の少なさ']].map(([n,m,q,d])=>({n,m,p:Math.round(m*clamp(q,0,1)),d}));const sum=L.reduce((a,q)=>a+q.p,0);return{sum,L,rank:rankOf(sum)}}}
MineSim.par=190;
