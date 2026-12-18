'use strict';
/* ───────── 山越えルート ───────── 川と早瀬、登山道・登山者・つり橋・道標、峠の駅と山小屋、湖畔の終着駅 */
function buildYamaRiver(C,M){
  if(!M.flow){const o={deep:'#1f5f5c',shallow:'#8ba37f',bank:'#3c5a26',str:.62,rapid:.72,clear:.78};M.flow=mkWater({...o,flow:.22});M.flow2=mkWater({...o,flow:-.22});M.tarn=mkWater({deep:'#0c4152',shallow:'#5b9488',bank:'#3f5c34',str:.42,clear:.65,bankK:.7})}
  const fl=s=>{const h=rivW(s)+4,c=riv(s),o=[];for(let i=-6;i<=6;i++)o.push(c+h*i/6);o.mid=c;return o};
  waterStrip(6150,8525,5,fl,s=>railY(s)-6.1,M.flow,7);waterStrip(9085,10640,5,fl,s=>railY(s)-6.1,M.flow2,7);
  const ly=railY(11000)-5.4;waterStrip(10560,12460,15,()=>[14,18,22,26,30,34,40,55,90,160,300,460,620],()=>ly,M.tarn,10,1);
  /* 早瀬・岩 */
  const r=rng(81);for(let s=6220;s<10480;s+=2.6){if(s>8515&&s<9100)continue;const w=rivW(s),d=riv(s)+(r()*2-1)*w,y=railY(s)-6.1,k=(.22+r()*r()*1.5)*Math.min(1,w/6);if(y-gridY(s,d)<.2)continue;
    if(r()<.7){C(s).B.at(frame(s,d,y)).add(BASE.ico,0,-.1*k,0,k*1.3,k*.75,k,pick3(r,['#8f897f','#7a746b','#a29b8e','#6d6a62']),0,r()*6);const q=s<8800?-1:1;foamMark(s+q*k*1.5,d,y+.05,k*3.6,k*7,(q<0?Math.PI:0)+(r()-.5)*.3)}}}
const pick3=(r,a)=>a[r()*a.length|0];

function buildYama(C,M){
  const{r,pick,F,lamp,name,gable}=kitOf(C,909,'#2f7d4f');
  const G=(s,d)=>C(s).B.at(frame(s,d,gridY(s,d))),gy=(s,d)=>gridY(s,d)-railY(s);
  const ok=s=>s>6230&&s<8640||s>9120&&s<10460,TD=s=>s>8330&&s<8640?lerp(trailD(s),30,smooth(8330,8500,s)):trailD(s);
  /* ── 登山道 ── */
  for(let s=6230;s<10460;s+=3){if(!ok(s))continue;const a=TD(s),b=TD(s+3),w=.95,q=(s,d)=>wp(s,d,gy(s,d)+.16);C(s).B.at(new M4());
    C(s).B.quad(q(s,a+w),q(s,a-w),q(s+3,b-w),q(s+3,b+w),pick(['#b89a6c','#ab8d60','#c2a678']));
    /* 急な所は丸太の段 */if(Math.round(s/3)%2==0&&Math.abs(gy(s+3,b)-gy(s,a)+3*at(TR.g,s))>.16)G(s,a).cyl(.1,1.9,0,.2,0,'#7a5a3a',0,0,Math.PI/2);
    if(Math.round(s/3)%34<14){const e=a-Math.sign(a-riv(s))*1.5;G(s,e).cyl(.06,1.05,0,.5,0,'#8a6a45');const e2=b-Math.sign(b-riv(s))*1.5,A=wp(s,e,gy(s,e)+.95),B=wp(s+3,e2,gy(s+3,e2)+.95);C(s).B.at(new M4()).rod(A,B,.045,'#a07e54')}}
  /* 登山者 */
  const hiker=(g,x,z,ry,k=1)=>{const m=g.m.clone();g.at(m.clone().multiply(new M4().makeRotationY(ry).setPosition(x,0,z)));const j=pick(['#d8432f','#2d6fb0','#e6a526','#3c8f5a','#8a4fa0','#e2723a']),pk=pick(['#31506b','#b5432f','#4b6b3a','#d89b2a']),st=r()*.35+.1;
    for(const q of[1,-1])g.box(.14*k,.82*k,.17*k,q*.1*k,.42*k,q*st*.35,'#3d3f42',q*st).box(.15*k,.12*k,.3*k,q*.1*k,.08*k,q*st*.75,'#6b4a30');
    g.box(.42*k,.6*k,.26*k,0,1.1*k,0,j,-.08).box(.36*k,.58*k,.26*k,0,1.18*k,-.25*k,pk).box(.4*k,.14*k,.2*k,0,1.52*k,-.25*k,'#cfc6ac');g.add(BASE.ball,0,1.56*k,.02,.13*k,.15*k,.14*k,'#e2b48f');g.cyl(.24*k,.03,0,1.64*k,.02,'#d9c59a').cyl(.13*k,.13*k,0,1.71*k,.02,'#d9c59a');
    const up=r()<.3;g.box(.11*k,.55*k,.12*k,.27*k,(up?1.6:1.08)*k,(up?.02:.12)*k,j,up?0:-.5,0,up?-.35:.1).box(.11*k,.55*k,.12*k,-.27*k,1.08*k,.12*k,j,-.5,0,-.1);g.rod(new V3(-.33*k,.95*k,.28*k),new V3(-.36*k,0,.42*k),.014,'#333');g.at(m)};
  for(let s=6260;s<10440;s+=24+r()*46){if(!ok(s))continue;const n=1+(r()*3|0);for(let i=0;i<n;i++){const q=s+i*1.6,d=TD(q)+(r()-.5)*.7;hiker(G(q,d),0,0,r()<.5?0:Math.PI,.95+r()*.15)}}
  /* 道標 */
  const post=(s,d,t)=>{G(s,d).box(.14,2.2,.14,0,1.1,0,'#7a5a3a');t.forEach((x,i)=>{const b=board(s,d,gy(s,d)+1.95-i*.42,1.5,.36,(g,w,h)=>{g.fillStyle='#d8bd8c';g.fillRect(0,0,w,h);g.strokeStyle='#6b4a2a';g.lineWidth=4;g.strokeRect(2,2,w-4,h-4);g.fillStyle='#3a2614';g.font=`700 ${h*.6}px ${JF}`;g.textAlign='center';g.textBaseline='middle';g.fillText(x,w/2,h*.54,w*.92)});b.rotateY(i%2?.12:-.12)})};
  post(6290,TD(6290)-1.8,['星見峠 4.2km','樹海口']);post(7080,TD(7080)-1.9,['星見峠','つり橋']);post(7900,TD(7900)-1.9,['星見峠 1.1km','滝見台']);post(8560,28,['星見峠','山小屋']);post(9300,TD(9300)-1.8,['翠湖 2.2km','星見峠']);post(10200,TD(10200)-1.8,['翠湖','湖畔の道']);
  /* ── つり橋 ── */
  for(const s of[6456,7180,7800,10050]){const c=riv(s),w=rivW(s)+6,d0=c-w,d1=c+w,h=Math.max(gy(s,d0),gy(s,d1))+1.1,n=26,g=C(s).B;const P=(t,y)=>wp(s,lerp(d0,d1,t),h+y),sag=t=>-1.1*(1-(2*t-1)**2),cb=t=>3.4*(2*t-1)**2+.95+sag(t)*.2;
    for(const q of[0,1]){const b=frame(s,q?d1:d0,railY(s)+h);g.at(b);for(const z of[.75,-.75])g.box(.26,5.6,.26,0,1.9,z,'#8c3b2a');g.box(.22,.22,1.9,0,4.3,0,'#8c3b2a').box(1.6,1.4,2.2,q?.7:-.7,-.75,0,'#9c968a')}
    g.at(new M4());for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n,A=P(t,sag(t)),B=P(u,sag(u)),f=at(TR.h,s),o=new V3(Math.sin(f)*.6,0,Math.cos(f)*.6);g.quad(A.clone().add(o),A.clone().sub(o),B.clone().sub(o),B.clone().add(o),i%2?'#a98558':'#96744a');g.quad(A.clone().sub(o),A.clone().add(o),B.clone().add(o),B.clone().sub(o),'#7a5c3a');for(const z of[1,-1]){const O=o.clone().multiplyScalar(z*1.2);C(s).lines.push(P(t,cb(t)).add(O),P(u,cb(u)).add(O),A.clone().add(O),P(t,cb(t)).add(O))}}
    hiker(g.at(frame(s,c+1.5,railY(s)+h+sag(.55))),0,0,Math.PI/2);hiker(g.at(frame(s,c-1,railY(s)+h+sag(.45))),0,0,-Math.PI/2)}
  /* 滝と源流 */
  const fall=(s,d0,d1,w)=>{const q=d1>d0?1:-1,P=[];for(let d=d1;(d-d0)*q>0;d-=q*2.4){const k=w*(.8+.5*(1-(d-d0)/(d1-d0))),y=gy(s,d)+.4;P.push([wp(s-k,d,y),wp(s+k,d,y)])}waterfall(C(s),M,P)};
  fall(7720,-38,-92,1.6);fall(8330,39,105,1.3);fall(8522,28,70,1.6);fall(9480,-38,-86,1.5);
  /* あずまやとキャンプ場 */
  for(const s of[7045,9900]){const d=TD(s)+4.5,g=G(s,d);g.box(4.4,.3,4.4,0,.1,0,'#9c968a');for(const x of[1.7,-1.7])for(const z of[1.7,-1.7])g.box(.2,2.6,.2,x,1.4,z,'#7a5a3a');g.add(new THREE.ConeGeometry(1,1,4).toNonIndexed(),0,3.5,0,4,1.7,4,'#4e6b54',0,Math.PI/4);g.box(2.6,.12,.5,0,.65,1.3,'#a98558').box(2.6,.12,.5,0,.65,-1.3,'#a98558').box(1.6,.1,.8,0,.9,0,'#a98558');hiker(g,.6,2.5,2);hiker(g,-.8,-2.4,.4)}
  for(let i=0;i<7;i++){const s=6390+i*9+r()*3,d=riv(s)-rivW(s)-7-r()*6,g=G(s,d),c=pick(['#e2723a','#2d7fb0','#e6b02a','#5a9a4a','#c8402f']);for(const q of[1,-1])g.box(2.1,.06,2.9,q*.62,.78,0,c,0,0,-q*.92);for(const z of[1.4,-1.4])g.box(1.2,.8,.05,0,.45,z,'#f1e6cc');if(i%3==0)hiker(g,2.4,.4,r()*6)}
  {const g=G(6424,riv(6424)-19);for(let k=0;k<7;k++)g.add(BASE.ico,Math.cos(k*.9)*.6,.12,Math.sin(k*.9)*.6,.22,.16,.22,'#8d877c');C(6420).L.at(g.m).add(BASE.cone,0,.45,0,.3,.8,.3,'#ff9a3c')}
  /* 雪崩よけの覆い */
  for(let s=8480;s<8570;s+=5){const g=C(s).B.at(frame(s+2.5,0,railY(s+2.5)));g.box(9.2,.5,5.05,0,7.3,0,'#a7a399',0,0,-.07).box(.7,9,5.05,-4.4,2.8,0,'#98948a').box(.6,8.4,.8,4.3,2.9,0,'#a7a399').box(.8,.7,5.05,4.3,6.7,0,'#8f8b81')}
  /* ── 星見峠 ── */
  for(let s=8745;s<8915;s+=5)C(s).B.at(frame(s+2.5,3.5,railY(s+2.5))).box(3.4,1.5,5.05,0,.2,0,'#9c9484').box(.4,.06,5.05,-1.4,.98,0,'#f0e9d6');
  gable(8800,11.5,7.4,3.8,17,'#7d5c3e','#8c2f26');name(8770,4.7,'星見峠');name(8890,4.7,'星見峠');for(let s=8750;s<8920;s+=40)lamp(s,5,5.2);
  gable(8850,30,9,5,16,'#8a6546','#b23a2c');gable(8872,42,6,3.4,9,'#9a7450','#3f5a68');{const g=G(8835,26);g.cyl(.07,8,0,4,0,'#ddd');g.box(1.8,1.1,.04,.95,7.3,0,'#d8432f').box(1.2,.7,.04,.65,6,0,'#f3d23b')}
  board(8862,5.2,2.5,3.4,1.3,(g,w,h)=>{g.fillStyle='#6b4a2a';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font=`900 ${h*.36}px ${JF}`;g.fillText('星見峠',w/2,h*.32);g.font=`700 ${h*.2}px ${JF}`;g.fillText('この線路の最高地点',w/2,h*.72)});
  for(let i=0;i<9;i++)hiker(C(8830).B.at(frame(8760+i*15+r()*6,3.4+r(),railY(8800)+.95)),0,0,r()*6);for(let i=0;i<8;i++)hiker(G(8825+r()*30,19+r()*8),0,0,r()*6);
  for(const[s,d]of[[8700,22],[8940,24],[8760,-24],[9010,20]]){const g=G(s,d);for(let k=0;k<9;k++)g.add(BASE.ico,(r()-.5)*.8*(1-k/10),.2+k*.2,(r()-.5)*.8*(1-k/10),.6-k*.05,.22,.55-k*.05,pick(['#9a948a','#b0aa9e','#857f76']))}
  /* ── 翠湖 ── */
  terminal(C,kitOf(C,910,'#2f7d4f'),'翠湖',['#eee6d2','#3d6f7c'],1);
  const ly=railY(11000)-5.4;for(let s=10790;s<11380;s+=5)C(s).B.at(frame(s+2.5,17.5,railY(s+2.5))).box(.7,2.6,5.05,0,-1.5,0,'#a39d90').box(.12,.9,.12,0,.2,0,'#e8e4d8').box(.07,.07,5.05,0,.62,0,'#e8e4d8');
  for(const s of[10900,11160]){const g=C(s).B.at(frame(s,32,ly));g.box(28,.3,3,0,.9,0,'#a98558');for(let x=-12;x<14;x+=5)for(const z of[1.3,-1.3])g.cyl(.16,4,x,-.7,z,'#6f5436')}
  const boat=(s,d,k,c)=>{const g=C(s).B.at(frame(s,d,ly).multiply(new M4().makeRotationY(r()*6)));g.box(2.2*k,.9*k,6*k,0,.35*k,0,c).add(BASE.cone,0,.35*k,3.9*k,1.1*k,1.9*k,.45*k,c,Math.PI/2).box(1.7*k,1*k,2.4*k,0,1.2*k,-.6*k,'#f4f1e6').box(1.8*k,.14*k,2.6*k,0,1.8*k,-.6*k,'#c8402f')};
  for(const[s,d,k,c]of[[10896,39,1,'#f4f1e6'],[10906,46,.8,'#2d7fb0'],[11155,40,1,'#f4f1e6'],[11030,120,1.2,'#f4f1e6'],[10760,170,1,'#c8402f']])boat(s,d,k,c);
  {const g=C(11010).B.at(frame(11010,210,ly));g.box(8,2.4,34,0,.8,0,'#f6f3ea').box(8.2,.6,34.2,0,-.2,0,'#2f7d8c').box(6.6,2.4,24,0,3.2,-1,'#ffffff').box(5,2,12,0,5.4,-2,'#f6f3ea').cyl(.9,3,0,7.6,-4,'#c8402f');for(let z=-11;z<11;z+=2)for(const x of[3.35,-3.35])g.box(.05,1,1.2,x,3.4,z,'#28414d')}
  for(const[s,d,h]of[[10880,-26,9],[10940,-30,11],[10800,-25,8]])gable(s,d,10,h*.55,14,pick(['#eee6d2','#d8c8a4','#c9d3cf']),pick(['#3d6f7c','#8c2f26','#4d5a52']));
}
