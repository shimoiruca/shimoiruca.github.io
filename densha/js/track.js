'use strict';
/* 線路データ: 距離程 s[m] に沿った平面線形・縦断勾配・地形断面。d は左が正 [m] */
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)}
const fbm=(x,y,o=4)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*noise(x,y);t+=a;a*=.5;x=x*2.03+17;y=y*2.03+5}return s/t};
function rng(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

const ROUTE={
  s0:-900,end:12500,trackA:-600,trackB:11400,
  zones:[{name:'山岳地帯',a:0,b:4200},{name:'ジャングル',a:4200,b:7800},{name:'工場地帯',a:7800,b:11400}],
  /* [始, 終, 半径m] 正=左カーブ */
  curves:[[900,1250,400],[1350,1650,-400],[2300,2550,500],[2850,3100,-300],[3450,3700,350],[3800,4050,-450],
    [4300,4700,600],[4750,4900,-600],[6250,6600,-500],[6700,7000,600],[7100,7500,-700],
    [8000,8300,500],[8700,9000,-600],[9100,9400,800],[10450,10700,1000]],
  /* [始, 終, 勾配‰] */
  grades:[[700,1900,22],[2100,4100,-25],[4100,4700,-8],[6100,7000,12],[7000,7700,-8],[7700,9000,-2],[9000,9600,10],[9850,10400,-10]],
  /* [始点, 制限km/h] */
  limits:[[-900,45],[700,70],[2300,75],[2800,55],[3150,65],[4100,85],[4900,75],[5200,45],[6000,85],[7700,75],[9000,65],[10300,45],[10850,25]],
  tunnels:[[-600,-80],[1700,2250],[3150,3420]],
  bridges:[{a:2590,b:2810,depth:46,kind:'deck'},{a:4950,b:5130,depth:11,kind:'truss'},{a:9600,b:9850,depth:13.5,kind:'truss'}],
  stops:[{s:5850,name:'樹海口'},{s:11050,name:'臨海貨物ターミナル'}],
  signals:[700,3040,4600,5200,5930,8500,10300,11110],
  dead:[7740,7890], rain:[6050,7200], crossings:[4480,8420],
  siding:[5250,5960]
};
const DS=5,TN=Math.round((ROUTE.end-ROUTE.s0)/DS)+1;
const TR={x:new Float64Array(TN),z:new Float64Array(TN),y:new Float64Array(TN),h:new Float64Array(TN),hs:new Float64Array(TN),k:new Float64Array(TN),g:new Float64Array(TN)};
/* ルート切替: 樹海口の先 6.1〜7.7km の線形だけが異なる */
const MAIN={curves:ROUTE.curves,grades:ROUTE.grades,limits:ROUTE.limits,bridges:ROUTE.bridges,stops:ROUTE.stops,rain:ROUTE.rain,ruin:null,temple:null,dead:ROUTE.dead,signals:ROUTE.signals,zones:ROUTE.zones,tunnels:ROUTE.tunnels,crossings:ROUTE.crossings,yard:10280,seaA:8300,dw:700,halt:null};
const cut=(L,a,b,add)=>[...L.filter(q=>q[0]<a),...add,...L.filter(q=>q[0]>=b)];
const RUINS={curves:cut(MAIN.curves,6100,7700,[[6130,6330,-450],[7360,7620,-750]]),grades:cut(MAIN.grades,6100,7700,[[6060,6340,10],[7320,7620,8]]),
  limits:cut(MAIN.limits,6000,7700,[[6000,60],[6340,35],[7310,75]]),bridges:[MAIN.bridges[0],MAIN.bridges[1],{a:7090,b:7290,depth:15,kind:'stone'},MAIN.bridges[2]],
  stops:[MAIN.stops[0],{s:6790,name:'神殿大広間',dwell:14},MAIN.stops[1]],rain:[-900,-900],
  ruin:[6340,7330],temple:{a:6640,b:6880,h0:6700,h1:6820}};
/* 渓谷ルート: 樹海口から先が別線。66.7‰・れんがトンネル・れんがアーチ橋 */
const GORGE={curves:cut(MAIN.curves,6000,99999,[[6060,6300,-400],[6480,6720,300],[6820,7060,-300],[7150,7420,350],[8050,8300,-320],[8680,8900,300],[8930,9040,-300],[9200,9460,-320],[9500,9720,350],[10260,10550,-600],[10620,10800,700]]),
  grades:cut(MAIN.grades,6000,99999,[[6080,6380,20],[6380,7560,66.7],[8010,9700,66.7],[9700,10160,15]]),
  limits:cut(MAIN.limits,6000,99999,[[6000,60],[6380,45],[7560,35],[8000,45],[9760,60],[10800,35],[11080,25]]),
  bridges:[MAIN.bridges[0],MAIN.bridges[1],{a:6740,b:6806,depth:20,kind:'brick',n:3},{a:7084,b:7134,depth:15,kind:'brick',n:2},{a:8478,b:8646,depth:44,kind:'brick',n:6},{a:9064,b:9160,depth:30,kind:'brick',n:4}],
  tunnels:[...MAIN.tunnels,[6510,6690],[6850,7010],[7180,7290],[7340,7430],[8070,8200],[8240,8300],[8385,8466],[8662,8770],[8820,8890],[9180,9330],[9380,9445],[9560,9650],[9790,10190]],
  stops:[MAIN.stops[0],{s:7930,name:'紅葉沢',dwell:10},{s:11250,name:'雲見高原'}],rain:[-900,-900],ruin:null,temple:null,dead:[99990,99999],
  signals:[700,3040,4600,5200,5930,8000,10600,11320],zones:[MAIN.zones[0],{name:'ジャングル',a:4200,b:6150},{name:'渓谷',a:6150,b:11400}],crossings:[4480],yard:10760,halt:[7630,7995],maxg:.0725,top:222};
/* 山越えルート: 川沿いを45‰で登り、峠の駅を越えて湖へ下る */
const YAMA={curves:cut(MAIN.curves,6000,99999,[[6060,6300,-400],[6420,6640,350],[6700,6860,-300],[7010,7260,-350],[7300,7500,300],[7640,7860,320],[7900,8060,-350],[8210,8420,-300],[8460,8640,350],[9040,9260,300],[9320,9570,-320],[9690,9900,350],[9960,10200,-400],[10300,10480,700],[10560,10740,-700]]),
  grades:cut(MAIN.grades,6000,99999,[[6080,6400,15],[6400,8600,45],[8600,8680,15],[8960,10760,-40]]),
  limits:cut(MAIN.limits,6000,99999,[[6000,60],[6400,50],[8600,35],[8960,45],[10250,55],[10780,35],[11080,25]]),
  bridges:[MAIN.bridges[0],MAIN.bridges[1],...[6930,7575,8140,9630].map(c=>({a:c-30,b:c+30,depth:8,kind:'truss',low:1}))],
  tunnels:[...MAIN.tunnels,[7330,7425],[9390,9530]],stops:[MAIN.stops[0],{s:8900,name:'星見峠',dwell:12},{s:11250,name:'翠湖'}],rain:[-900,-900],ruin:null,temple:null,dead:[99990,99999],
  signals:[700,3040,4600,5200,5930,8970,10600,11320],zones:[MAIN.zones[0],{name:'ジャングル',a:4200,b:6150},{name:'山越え',a:6150,b:11400}],crossings:[4480],yard:10760,halt:[8670,8985],maxg:.0505,top:125};
/* 大都会ルート: 高架ハイウェイの下を通り、都心を抜けて湾岸のコンテナターミナルへ */
const CITY={curves:cut(MAIN.curves,6000,99999,[[6060,6300,-400],[6640,6900,400],[7780,7950,-500],[8330,8600,500],[9180,9440,-500],[9800,9980,900]]),grades:cut(MAIN.grades,6000,99999,[]),
  limits:cut(MAIN.limits,6000,99999,[[6000,70],[7880,45],[8260,75],[10250,45],[10850,25]]),bridges:MAIN.bridges.slice(0,2),
  stops:[MAIN.stops[0],{s:8150,name:'都心中央',dwell:12},{s:11050,name:'湾岸コンテナターミナル'}],rain:[-900,-900],ruin:null,temple:null,dead:[6420,6560],dw:380,
  signals:[700,3040,4600,5200,5930,7000,8240,9300,10300,11110],zones:[MAIN.zones[0],{name:'ジャングル',a:4200,b:6150},{name:'大都会',a:6150,b:11400}],crossings:[4480],halt:[7960,8230],seaA:9150};
/* 荒野ルート: 起点から終点まで乾いた大平原。ゆるい曲線と勾配で、ハイウェイと並ぶ */
const WEST={curves:[[1500,2100,2600],[2700,3250,-2400],[4250,4750,3000],[6300,6900,-2600],[7150,7600,2400],[9000,9560,-2800],[9900,10200,3200]],grades:[[900,1900,6],[2500,3300,-6],[3700,4300,5],[6200,7200,-5],[9300,10200,5]],
  limits:[[-900,45],[700,80],[1150,100],[4950,75],[5250,45],[6000,100],[7750,60],[8600,100],[10150,45],[10850,25]],tunnels:[],bridges:[{a:2900,b:3040,depth:11,kind:'truss'},{a:9180,b:9380,depth:17,kind:'deck'}],
  stops:[{s:5850,name:'ラストウェル'},{s:8480,name:'ダスティベル',dwell:12},{s:11050,name:'レッドメサ貨物駅'}],signals:[700,3200,4600,5200,5930,7700,8560,9600,10300,11110],zones:[{name:'大平原',a:0,b:4200},{name:'油田地帯',a:4200,b:7700},{name:'荒野の町',a:7700,b:11400}],
  rain:[-900,-900],ruin:null,temple:null,dead:[99990,99999],crossings:[2250,7880],halt:[8170,8600],top:62};
const isD=()=>ROUTE.kind=='west';
const isC=()=>ROUTE.kind=='city';
/* 高架ハイウェイの横位置 */
const HWY=[[6300,330],[6560,150],[7030,0],[7720,0],[8350,86],[12500,92]];
function hwyD(s){let i=0;while(i<HWY.length-2&&HWY[i+1][0]<s)i++;const[a,b]=HWY[i],[c,d]=HWY[i+1];return lerp(b,d,smooth(a,c,s))}
const underHwy=s=>isC()&&s>7000&&s<7750;
const isG=()=>ROUTE.kind=='gorge',isY=()=>ROUTE.kind=='yama',isAlt=()=>isG()||isY();
/* 山越えの川: 線路からの横位置・半幅・有無・水面高 */
const RIV=[[6040,-30],[6878,-25],[6982,26],[7523,27],[7627,-26],[8090,-25],[8190,25],[8540,30],[9060,-30],[9578,-27],[9682,28],[10500,34],[10760,90],[12600,90]];
function riv(s){let i=0;while(i<RIV.length-2&&RIV[i+1][0]<s)i++;const[a,b]=RIV[i],[c,d]=RIV[i+1];return lerp(b,d,smooth(a,c,s))}
const rivW=s=>s<8800?lerp(8.5,2.2,smooth(7900,8520,s)):lerp(1.6,9,smooth(9080,9900,s));
const rivOn=s=>isY()?smooth(6130,6260,s)*(1-smooth(8500,8530,s))+smooth(9075,9110,s):0;
const trailD=s=>riv(s)+rivW(s)+5.5;
let YF=0;
let setRoute=function(k){
  Object.assign(ROUTE,MAIN,k=='ruins'?RUINS:k=='gorge'?GORGE:k=='yama'?YAMA:k=='city'?CITY:k=='west'?WEST:null);ROUTE.kind=k;
  const box=(src,r)=>{const p=new Float64Array(TN+1),o=new Float64Array(TN);for(let i=0;i<TN;i++)p[i+1]=p[i]+src[i];
    for(let i=0;i<TN;i++){const a=Math.max(0,i-r),b=Math.min(TN-1,i+r);o[i]=(p[b+1]-p[a])/(b-a+1)}return o};
  const k0=new Float64Array(TN),g0=new Float64Array(TN);
  for(let i=0;i<TN;i++){const s=ROUTE.s0+i*DS;
    for(const[a,b,r]of ROUTE.curves)if(s>=a&&s<b)k0[i]=1/r;
    for(const[a,b,g]of ROUTE.grades)if(s>=a&&s<b)g0[i]=g/1000}
  TR.k.set(box(k0,7));TR.g.set(box(box(g0,10),6));
  let x=0,z=0,y=34,h=0;
  for(let i=0;i<TN;i++){TR.x[i]=x;TR.z[i]=z;TR.y[i]=y;TR.h[i]=h;
    const hm=h+TR.k[i]*DS/2;x+=Math.sin(hm)*DS;z+=Math.cos(hm)*DS;y+=TR.g[i]*DS;h+=TR.k[i]*DS}
  TR.hs.set(box(TR.h,100));
};
const at=(arr,s)=>{const f=clamp((s-ROUTE.s0)/DS,0,TN-1.001),i=f|0;return arr[i]+(arr[i+1]-arr[i])*(f-i)};
/* 線路座標 → 世界座標 (xz) */
function pos(s,d,o){const a=Math.abs(d),h=a>40?lerp(at(TR.h,s),at(TR.hs,s),smooth(40,300,a)):at(TR.h,s);
  o.x=at(TR.x,s)+Math.cos(h)*d;o.z=at(TR.z,s)-Math.sin(h)*d;return o}
const railY=s=>at(TR.y,s);
const inTunnel=s=>ROUTE.tunnels.some(t=>s>t[0]&&s<t[1]);
const inTemple=s=>!!ROUTE.temple&&s>ROUTE.temple.a&&s<ROUTE.temple.b;
const inRuin=s=>!!ROUTE.ruin&&s>ROUTE.ruin[0]&&s<ROUTE.ruin[1];
/* 神殿内で通れる半幅 */
function templeW(s){const T=ROUTE.temple;if(!T||s<T.a-40||s>T.b+40)return 999;if(s<T.a)return lerp(4.4,22,(T.a-s)/40);if(s>T.b)return lerp(4.4,22,(s-T.b)/40);return lerp(4.4,10.4,smooth(T.h0+2,T.h0+14,s)*(1-smooth(T.h1-14,T.h1-2,s)))}
/* ピラミッド外形の高さ */
function pyramid(s,d){const T=ROUTE.temple;if(!T)return 0;const k=Math.min((120-Math.abs(s-6760))/10,(100-Math.abs(d))/9);return k<=0?0:Math.min(9,Math.ceil(k))*9}
const inBridge=s=>ROUTE.bridges.some(t=>s>t.a&&s<t.b);
const limV=v=>Math.min(v+(v>=60?LOCO.vp:0),LOCO.vmax);
const limitAt=s=>{let v=45;for(const[a,l]of ROUTE.limits)if(s>=a)v=l;return limV(v)};
const zoneAt=s=>s<ROUTE.zones[0].b?0:s<ROUTE.zones[1].b?1:2;
const zoneW=s=>{if(isD())return[0,0,0,1];const j=smooth(4000,4450,s);if(isAlt()){const g=smooth(6010,6230,s);return[1-j,j*(1-g),0,g]}const f=isC()?smooth(6020,6330,s):smooth(7680,7960,s);return[1-j,j*(1-f),f,0]};
/* 並走線の左右オフセット */
const sideOff=(a,b,w)=>s=>w*smooth(a,a+70,s)*(1-smooth(b-70,b,s));
const SIDING=sideOff(ROUTE.siding[0],ROUTE.siding[1],-5);
let TRACKS=[];const setTracks=()=>{TRACKS=[{a:ROUTE.trackA,b:ROUTE.trackB,off:()=>0},{a:ROUTE.siding[0],b:ROUTE.siding[1],off:SIDING},
  {a:60,b:690,off:sideOff(60,690,-5)},
  ...(isAlt()?[{a:ROUTE.halt[0],b:ROUTE.halt[1],off:sideOff(ROUTE.halt[0],ROUTE.halt[1],-5)},...[-5,5.4].map((w,i)=>({a:10760+i*40,b:11400,off:s=>w*smooth(10760+i*40,10860+i*40,s)}))]:[...(isC()||isD()?[{a:ROUTE.halt[0],b:ROUTE.halt[1],off:sideOff(ROUTE.halt[0],ROUTE.halt[1],-5)}]:[]),...[-5,-10,-15,5.4].map((w,i)=>({a:10330+i*40,b:11400,off:s=>w*smooth(10330+i*40,10440+i*40,s)}))])]};setTracks();
const _setRoute=setRoute;setRoute=k=>{_setRoute(k);if(isD())westInit();YF=railY(9000)+.2;setTracks()};setRoute('main');
const flatW=s=>Math.max(6.5,15*smooth(20,120,s)*(1-smooth(680,760,s)),17*smooth(5200,5290,s)*(1-smooth(5950,6040,s)),isAlt()?Math.max(17*smooth(ROUTE.halt[0]-40,ROUTE.halt[0]+10,s)*(1-smooth(ROUTE.halt[1]-10,ROUTE.halt[1]+35,s)),isG()?27*smooth(6080,6150,s)*(1-smooth(6330,6380,s)):0,(isG()?30:17)*smooth(10700,10800,s)):Math.max(isC()?17*smooth(7920,7970,s)*(1-smooth(8220,8265,s)):isD()?17*smooth(8120,8180,s)*(1-smooth(8590,8640,s)):0,60*smooth(10280,10420,s)));
const shortTunnel=s=>ROUTE.tunnels.some(t=>s>t[0]&&s<t[1]&&t[1]-t[0]<190);
const ruinMask=(s,d)=>ROUTE.ruin?smooth(6290,6360,s)*(1-smooth(7030,7090,s))*(1-smooth(125,220,Math.abs(d))):0;
/* 地盤高 (レール面からの相対) */
function groundRel(s,d){
  const p=pos(s,d,{x:0,z:0}),x=p.x,z=p.z,w=zoneW(s),e=Math.max(0,Math.abs(d)-flatW(s)),ry=railY(s);
  let r=0;
  if(w[0]>0){
    let t=0;for(const[a,b]of ROUTE.tunnels)t=Math.max(t,smooth(a-170,a,s)*(1-smooth(b,b+170,s)));
    const side=Math.sin(s/520+.6)*1.7,up=Math.max(t,clamp(.5+.5*Math.sign(d)*side,0,1));
    const n=fbm(x/230,z/230),rg=1-Math.abs(2*fbm(x/420+9,z/420)-1),f=noise(x/28,z/28)-.5;
    const hu=370*(1-Math.exp(-e/340))*(.3+.95*rg*n*1.7)+f*13*smooth(4,50,e);
    const hd=-72*smooth(0,170,e)+400*smooth(210,950,e)*(.25+rg*.9)+f*9*smooth(4,50,e);
    r+=w[0]*lerp(hd,hu,up);
    const tn=ROUTE.tunnels.find(q=>s>=q[0]&&s<=q[1]);
    if(tn){const u=(s-tn[0])/(tn[1]-tn[0]);r=Math.max(r,15+55*Math.sin(Math.PI*clamp(u,0,1))*(.6+.6*n)+f*5)}
  }
  if(w[1]>0)r+=w[1]*(1-ruinMask(s,d))*(smooth(0,55,e)*((fbm(x/120,z/120)-.42)*34+(noise(x/22,z/22)-.5)*4)+smooth(260,950,e)*130*fbm(x/300,z/300));
  if(w[2]>0){let q=(YF-ry)*smooth(0,20,e);if(s>ROUTE.seaA)q=lerp(q,YF-8-ry,smooth(ROUTE.seaA,ROUTE.seaA+300,s)*smooth(150,172,-d));r+=w[2]*q}
  if(w[3]>0&&isY()){
    const n=fbm(x/190,z/190),rg=1-Math.abs(2*fbm(x/300+3,z/300)-1),f=noise(x/19,z/19)-.5,rc=riv(s),hw=rivW(s),on=rivOn(s),a=Math.abs(d),pl=smooth(8330,8720,s)*(1-smooth(8980,9330,s)),lk=smooth(10500,10680,s);
    const rise=v=>(260-170*pl)*(1-Math.exp(-Math.max(0,v)/(265+60*pl)))*(.35+1.2*n*rg*1.5)+f*8*smooth(0,30,v);
    const side=clamp(.5+.5*Math.sign(d)*rc/16+Math.max(0,1-Math.abs(rc)/24),0,1)*Math.max(on,lk);
    let g=lerp(rise(d<0&&lk>0?lerp(e-2,a-62,lk):e-2),-3*smooth(0,9,e)+rise(a-(Math.abs(rc)+hw+14)),side);
    if(on>0)g=lerp(g,lerp(-8.2,Math.min(g,lerp(-4.2,g,smooth(hw+8,hw+18,Math.abs(d-rc)))),smooth(hw-1.5,hw+4,Math.abs(d-rc))),on*smooth(3,9,e+(ROUTE.bridges.some(b=>b.low&&s>b.a&&s<b.b)?9:0)));
    if(lk>0&&d>17)g=lerp(g,lerp(-1,-10,smooth(19,34,d))+smooth(420,900,d)*170*(.4+rg),lk);
    const tn=ROUTE.tunnels.find(q=>s>=q[0]&&s<=q[1]);
    if(tn&&tn[0]>6000){const u=clamp((s-tn[0])/(tn[1]-tn[0]),0,1),sp=11+18*Math.sin(Math.PI*u)+f*3;g=side>.5&&Math.sign(d)==Math.sign(rc)?Math.max(g,lerp(sp,g,smooth(10,19,a))):Math.max(g,sp)}
    r+=w[3]*g}
  else if(isD())r+=westGround(s,d,x,z,ry);
  else if(w[3]>0){
    /* 左は断崖、右は渓流の谷。終盤は高原へ */
    const n=fbm(x/170,z/170),rg=1-Math.abs(2*fbm(x/260+5,z/260)-1),f=noise(x/17,z/17)-.5,pl=smooth(9700,10350,s),gd=smooth(6230,6460,s)*(1-smooth(9480,9760,s));
    const hu=(250-190*pl)*(1-Math.exp(-e/(115+200*pl)))*(.4+1.15*n*rg*1.5)+f*9*smooth(3,30,e),hd=-48*gd*smooth(2,48,e)+lerp(300,90,pl)*smooth(92,430,e)*(.3+rg*.9)+f*7*smooth(3,30,e)*(1-gd*smooth(38,48,e)*(1-smooth(84,96,e)));
    let g=d>0?hu:hd;const tn=ROUTE.tunnels.find(q=>s>=q[0]&&s<=q[1]);
    if(tn&&tn[0]>6000){const L=tn[1]-tn[0],u=clamp((s-tn[0])/L,0,1),sp=11+Math.min(45,L*.2)*Math.sin(Math.PI*u)*(.6+.6*n)+f*4;g=d>0?Math.max(g,sp):Math.max(g,lerp(sp,g,smooth(13,56,e)))}
    r+=w[3]*g}
  for(const b of ROUTE.bridges)if(b.low&&s>b.a&&s<b.b){const f=smooth(b.a,b.a+14,s)*(1-smooth(b.b-14,b.b,s))*(1-smooth(9,24,Math.abs(d)));r=lerp(r,Math.min(r,-7.2),f)}
    else if(s>b.a&&s<b.b){const E=Math.min(42,(b.b-b.a)*.36),f=smooth(b.a,b.a+E,s)*(1-smooth(b.b-E,b.b,s)),ym=railY((b.a+b.b)/2);
    r=lerp(r,ym-b.depth-ry+(b.kind=='deck'?Math.abs(d)*.1+noise(x/20,z/20)*5:b.kind=='brick'?(d>0?d*.55:(b.depth-48)*smooth(8,60,e)+(e>90?smooth(90,400,e)*200:0))+noise(x/14,z/14)*3:0),f)}
  return r-.72;
}

/* ───────── 走行シミュレーション(描画から独立) ───────── */
const CARGO={none:{name:'単機回送',m:0,len:0},container:{name:'コンテナ',m:42,len:19.4},tank:{name:'タンク車',m:56,len:14.4},ore:{name:'鉱石ホッパ',m:62,len:12.8}};
/* 機関車5形式: 長さm, 質量t, 引張力N, 出力W, 電気ブレーキN/W, 最高速度km/h, 粘着加算, 制限加算, 回生有無 */
const LOCOS={
  em:{name:'EM800',kind:'標準機',desc:'クセがなく、どの列車もこなす万能機',len:20.4,hb:6.7,cz:0,m:100,te:290e3,p:4.0e6,re:190e3,rp:3.2e6,vmax:110,mu:0,vp:0,rg:1,snd:'vvvf'},
  eh:{name:'EH900',kind:'二車体の大出力機',desc:'8軸で重い貨物もぐいぐい引く',len:26.4,hb:9.4,cz:2.95,m:134,te:385e3,p:5.6e6,re:270e3,rp:4.6e6,vmax:110,mu:0,vp:0,rg:1,snd:'igbt'},
  mt:{name:'EV660',kind:'峠の専用機',desc:'滑りにくく、下り坂の電気ブレーキが強い',len:18.8,hb:6,cz:-.8,m:108,te:350e3,p:3.0e6,re:310e3,rp:3.8e6,vmax:90,mu:.05,vp:0,rg:1,snd:'chop'},
  ep:{name:'EP700',kind:'流線形の高速機',desc:'高速が得意。制限60以上の区間は+10 km/h',len:21.4,hb:7.2,cz:-.75,m:90,te:210e3,p:5.0e6,re:160e3,rp:4.0e6,vmax:120,mu:0,vp:10,rg:1,snd:'gto'},
  ed:{name:'ED400',kind:'旧型デッキ機',desc:'小柄で非力な古参機。回生ブレーキなし',len:15.6,hb:4.1,cz:-3.55,m:60,te:150e3,p:1.4e6,re:50e3,rp:.9e6,vmax:65,mu:0,vp:0,rg:0,snd:'old'}
};
const LOCO={};const setLoco=k=>Object.assign(LOCO,LOCOS[k]||LOCOS.em,{key:LOCOS[k]?k:'em'});setLoco('em');
const HELP=LOCOS.mt;
const RANK=[[950,'S','名運転士'],[880,'A','見事な運転'],[760,'B','安定した運転'],[600,'C','合格'],[0,'D','もう一度挑戦']],rankOf=n=>RANK.find(q=>n>=q[0]);
const VANL=8.8,VANM=13;
class Sim{
  constructor(o){
    this.o=o;setLoco(o.loco);const c=CARGO[o.cargo];this.cars=o.cargo=='none'?0:o.cars;this.carLen=c.len;this.carM=c.m;
    /* 22‰を登れる両数だけ重連にする */
    const W=this.cars*c.m;this.nu=1;while(this.nu<4&&(W+this.nu*LOCO.m)*9810*.0236>this.nu*LOCO.te)this.nu++;
    this.van=this.cars?1:0;/* 最後部の車掌車 */this.vanL=this.van*VANL;this.len=LOCO.len*this.nu+this.cars*c.len+this.vanL;this.m=LOCO.m*this.nu+W+this.van*VANM;
    this.dwell=0;this.easy=!!o.easy;this.dir=0;this.s=[520,4300,7960,6060,6060][o.start||0];this.s00=this.s;this.v=0;this.notch=0;this.brake=4;this.bc=.5;this.rev=1;
    this.mode=this.s>ROUTE.dead[1]?'DC':'AC';this.mcb=true;this.mcbT=0;this.sand=false;this.slip=0;this.t=0;this.kwh=0;this.regen=0;
    this.F=0;this.line=0;this.I=0;this.a=0;this.ded={};this.ev=[];this.stopI=ROUTE.stops.findIndex(q=>q.s>this.s);this.stopRes=[];
    this.needH=0;if(isAlt()&&this.cars){this.needH=isG()?2:0;while(this.needH<5&&(this.m+this.needH*HELP.m)*9810*ROUTE.maxg>.9*(this.nu*LOCO.te+this.needH*HELP.te))this.needH++}this.hn=0;this.hgap=null;if(this.needH&&this.s>6000)this.couple();
    this.hold=0;this.go=false;this.opp=null;this.oppDone=false;this.done=null;this.ats=0;this.over=0;this.warn=false;this.maxV=0;this.seen={};this.deadIn=false;this.auto=false;this.autoT=0;
    this.autoS=0;this.rough=0;this.jk=0;this.pa=0;this.need0=ROUTE.stops.length-this.stopI;
  }
  couple(){this.hn=this.needH;this.hgap=0;this.m+=this.hn*HELP.m;this.len+=this.hn*HELP.len}
  sum(k){return this.nu*LOCO[k]+this.hn*HELP[k]}
  get TE(){return this.sum('te')}
  get ez(){return this.easy&&!this.auto}
  say(m,k='info'){this.ev.push({m,k})}
  lose(why,p){if(this.easy)return;this.ded[why]=(this.ded[why]||0)+p}
  get score(){let x=100;for(const k in this.ded)x-=this.ded[k];return Math.max(0,Math.round(x))}
  /* 運転スコア(1000点満点)。P=標準の時分と電力量。走行中は、まだ決まらない項目を満点として数える */
  points(P,fin=!!this.done){
    let bad=0;for(const k in this.ded)if(!/停止位置|通過|遅延/.test(k))bad+=this.ded[k];
    const E=this.easy?25:15,T=this.easy?3:1,each=e=>e==null?0:1-.9*clamp((Math.abs(e)-T)/(E-T),0,1),got=this.stopRes.reduce((a,q)=>a+each(q.e),0),left=this.need0-this.stopRes.length,
      late=this.t-P.t,net=this.kwh-this.regen,ex=(net-P.net)/Math.max(P.kwh,1),crash=this.done=='crash';
    const L=[['安全',300,crash?0:1-bad/50,'速度、信号、電源の扱い'],['停止位置',250,(got+(fin?0:left))/this.need0,'停車駅の停止目標とのずれ'],['定時運転',200,crash?0:1-(late-10)/180,'標準時分からの遅れ'],['乗り心地',150,1-(this.rough-P.rough*1.15-.4)/Math.max(4,P.rough*1.6),'急な加速とブレーキ'],['省エネ',100,crash?0:fin?1-(ex-.04)/.4:1,'消費と回生の差し引き']].map(([n,m,q,d])=>({n,m,p:Math.round(m*clamp(q,0,1)),d}));
    const sum=L.reduce((a,q)=>a+q.p,0);return{sum,L,rank:rankOf(sum),auto:this.autoS/Math.max(this.t,1)}}
  limit(){let l=999;for(let q=this.s-this.len;q<this.s;q+=40)l=Math.min(l,limitAt(q));return Math.min(l,limitAt(this.s))}
  nextLimit(){const l=limitAt(this.s);for(const[a,w]of ROUTE.limits)if(a>this.s&&a<this.s+1000){const v=limV(w);return v<l?{d:a-this.s,v}:null}return null}
  aspect(q){if(q==ROUTE.signals.at(-1))return'R';if(q==5930)return this.go?'G':'R';if(q==4600||q==5200)return this.go?'G':'Y';if(q==ROUTE.signals.at(-2))return'Y';if(q==700)return'G';return'G'}
  wet(){return smooth(ROUTE.rain[0],ROUTE.rain[0]+120,this.s)*(1-smooth(ROUTE.rain[1]-150,ROUTE.rain[1],this.s))}
  line0(){const s=this.s-5;return s<ROUTE.dead[0]?'AC':s>ROUTE.dead[1]?'DC':''}
  once(k,f){if(!this.seen[k]){this.seen[k]=1;f()}}
  toggleMode(){this.mode=this.mode=='AC'?'DC':'AC';this.say('交直切替: '+(this.mode=='AC'?'交流 20kV':'直流 1500V'))}
  toggleRev(){if(this.v>.1){this.say('逆転ハンドルは停車中に操作します','warn');return}this.rev*=-1;this.notch=0;this.say(this.rev>0?'逆転ハンドル: 前進':'逆転ハンドル: 後進')}
  setBrake(b){b=clamp(b,0,8);if(b==8&&this.brake<8&&this.v>3){this.lose('非常ブレーキ使用',5);this.say('非常ブレーキ!','bad')}this.brake=b;if(b>0&&this.notch>0)this.notch=0}
  step(dt){
    if(this.done)return;
    if(this.auto)this.pilot(dt);else if(this.easy)this.easyCtl(dt);
    this.t+=dt;const v=this.v,vk=v*3.6,g=9.81;
    /* 架線・主回路 */
    let ln=this.line0();const K=this.nu+this.hn;
    if(this.ez){if(ln)this.mode=ln;else ln=this.mode;this.mcb=true}
    if(!ln&&!this.deadIn){this.deadIn=true;if(this.notch){this.mcb=false;this.lose('セクションでノッチオフせず',8);this.say('主回路遮断! ノッチを N に戻してください','bad')}}
    if(ln)this.deadIn=false;
    if(ln&&ln!=this.mode&&this.mcb){this.mcb=false;this.say('電源方式が不一致です。[V] で交直を切り替えてください','bad')}
    if(!this.mcb&&this.notch==0&&ln==this.mode){this.mcbT+=dt;if(this.mcbT>1.2){this.mcb=true;this.say('主回路 復帰')}}else this.mcbT=0;
    const pw=this.mcb&&ln&&ln==this.mode;
    /* 引張力・回生 */
    const wet=this.wet(),mu=lerp(.36,.215,wet)/(1+.004*vk)+(this.sand?.1:0),ad=(this.nu*LOCO.m*(mu+LOCO.mu)+this.hn*HELP.m*(mu+HELP.mu))*1000*g;
    let F=0;
    if(pw&&this.notch>0){const n=this.notch/8;F=Math.min(this.TE*n,this.sum('p')*n/Math.max(v,.5));
      if(F>ad||this.slip>.3&&F>ad*.75){this.slip=Math.min(1,this.slip+dt*1.5);F=ad*(1-.45*this.slip);this.lose('空転',dt*.15);this.once('slip',()=>this.say('空転! ノッチを下げるか [X] で砂をまきます','bad'))}
      else this.slip=Math.max(0,this.slip-dt*1.2)}
    else this.slip=Math.max(0,this.slip-dt*2);
    let R=0;if(pw&&this.notch<0)R=Math.min(this.sum('re'),this.sum('rp')/Math.max(v,1),ad)*(-this.notch/4)*smooth(1.2,4,v);
    this.F+=((F-R)-this.F)*Math.min(1,dt*3);
    const P=this.F*v+(this.F>0?this.F*1.1:0);
    if(P>0)this.kwh+=P/.88*dt/3.6e6;else this.regen+=-P*.82*dt/3.6e6*(this.nu*LOCO.re*LOCO.rg+this.hn*HELP.re)/this.sum('re');
    const vn=ln=='AC'?20400:ln=='DC'?1560:0;this.line+=((vn?vn-P*(ln=='AC'?3.1e-4/K:5.2e-5):0)-this.line)*Math.min(1,dt*9);
    this.I=Math.abs(this.F)/this.TE*760;
    /* 空気ブレーキ(編成が長いほど遅れる) */
    let bt=this.brake==8?1.45:this.brake/7;if(this.ats)bt=Math.max(bt,this.ats==2?1.45:.75);
    const tau=(bt>this.bc?.7:1)+this.cars*.17;this.bc+=(bt-this.bc)*Math.min(1,dt/tau);
    const B=this.bc<.015?0:this.bc*.78*this.m*1000;
    /* 抵抗 */
    let G=0,n=0;const L0=LOCO.len*this.nu;for(let i=0;i<=this.cars;i++){const q=this.s-(i?L0+(i-.5)*this.carLen:L0/2),m=i?this.carM:LOCO.m*this.nu;
      G+=m*1000*g*at(TR.g,q);n+=m*g*6e2*Math.abs(at(TR.k,q))}
    if(this.van)G+=VANM*1000*g*at(TR.g,this.s-L0-this.cars*this.carLen-VANL/2);
    for(let i=0;i<this.hn;i++){G+=HELP.m*1000*g*at(TR.g,this.s-this.len+(i+.5)*HELP.len);n+=HELP.m*g*4}
    const RR=LOCO.m*this.nu*g*(2.2+.02*vk+.0011*vk*vk)+(this.cars*this.carM+this.van*VANM)*g*(1.4+.008*vk+.00022*vk*vk)+n;
    /* 車速は進行方向を正とする */
    const drive=this.F>0?this.F:0,ret=(this.F<0?-this.F:0)+B+RR,gr=-G*this.rev;
    let f=drive+gr-ret;
    if(v<.02&&drive+gr<ret){ if(-(drive+gr)>B+RR){/* 逆行防止: 転動 */this.s-=this.rev*dt*.3}this.v=0;this.a=0}
    else{const a=f/(this.m*1060);this.a+=(a-this.a)*Math.min(1,dt*6);this.v=Math.max(0,v+a*dt)}
    /* 乗り心地: 加速度の急な変化(ジャーク)を積算する */
    if(this.auto)this.autoS+=dt;this.jk+=((this.a-this.pa)/dt-this.jk)*Math.min(1,dt*3);this.pa=this.a;const J=Math.abs(this.jk);if(J>.45)this.rough+=(J-.45)*dt;
    this.s+=this.v*this.rev*dt;this.maxV=Math.max(this.maxV,this.v*3.6);
    this.rules(dt);
  }
  rules(dt){
    const s=this.s,vk=this.v*3.6,L=this.limit();
    if(this.easy){this.over=0}else if(vk>L+3){this.over+=dt;this.lose('速度超過',dt*.6);if(this.over-dt<=0||this.over%5<dt)this.say(`速度超過! 制限 ${L} km/h`,'bad')}else this.over=0;
    if(!this.easy&&vk>L+15&&!this.ats){this.ats=1;this.say('ATS 動作: 自動ブレーキ','bad');this.lose('ATS動作',5)}
    if(this.ats==1&&vk<L)this.ats=0;
    if(this.ats==2&&this.v<.05){if((this.atsT=(this.atsT||0)+dt)>4){this.ats=0;this.atsT=0;this.say('ATS 復帰')}}
    /* 信号 */
    this.warn=false;
    for(const q of ROUTE.signals){if(this.aspect(q)!='R')continue;const d=q-s;
      if(d>0&&d<700&&this.v**2/(2*Math.max(d-12,.1))>.62&&this.v>1)this.warn=true;
      if(d<=0&&d>-4&&this.v>0&&this.rev>0&&this.ats!=2){this.ats=2;this.lose('停止信号 冒進',25);this.say('停止信号を越えました! 非常停止','bad')}}
    /* 停車 */
    if(this.ez&&this.stopI<ROUTE.stops.length-1&&s-ROUTE.stops[this.stopI].s>30){this.stopRes.push({name:ROUTE.stops[this.stopI].name,e:null});this.stopI++}
    const st=ROUTE.stops[this.stopI];
    if(st){const e=s-st.s;
      if(this.v<.02&&this.brake>0&&Math.abs(e)<=25){this.hold+=dt;if(this.hold>.8){
        const p=Math.abs(e)<1?0:Math.min(10,Math.abs(e)*.5);if(p)this.lose('停止位置のずれ',p);
        this.stopRes.push({name:st.name,e});this.say(`${st.name} 停車 ${e>=0?'+':'−'}${Math.abs(e).toFixed(1)} m`,'good');this.stopI++;this.hold=0;
        if(st.dwell)this.dwell=st.dwell;if(this.stopI>=ROUTE.stops.length)this.done='ok'}}else this.hold=0;
      if(e>70&&this.ats==2&&this.v<.05&&this.stopI==0){this.lose('停車駅 通過',15);this.stopRes.push({name:st.name,e:null});this.stopI++}
    }
    if(this.stopI==1&&ROUTE.stops.length==3&&s-ROUTE.stops[1].s>70){this.lose('停車駅 通過',10);this.stopRes.push({name:ROUTE.stops[1].name,e:null});this.stopI++;this.say(ROUTE.stops[1].name+'を通過しました','warn')}
    if(this.dwell>0&&(this.dwell-=dt)<=0)!this.ez&&this.say('出発できます','good');
    if(ROUTE.ruin){if(s>6200)this.once('r1',()=>s<6600&&this.say('古代遺跡の参道に入ります。制限 35 km/h','warn'));if(s>6560)this.once('r2',()=>s<6780&&this.say('神殿の大広間で停車します'));if(s>7040)this.once('r3',()=>s<7300&&this.say('聖なる湖の石橋を渡ります'))}
    /* 補機の連結 */
    if(this.needH&&!this.hn&&(this.hgap!=null||this.v<.02&&s>5750&&s<6100&&this.stopI>=1)){if(this.hgap==null){this.hgap=75;this.say(`後部に補機 ${this.needH} 両を連結します`)}this.hgap=Math.max(0,this.hgap-Math.max(.35,Math.min(6,this.hgap*.35))*dt);if(!this.hgap){this.couple();this.say(`補機 ${this.hn} 両を連結しました。${isG()?'碓氷なみの 66.7‰':'45‰の山越え'}に挑みます`,'good')}}
    if(isY()){if(s>6280)this.once('y1',()=>s<6600&&this.say('川沿いの登り。45‰、制限 50 km/h','warn'));if(s>8420)this.once('y2',()=>s<8800&&this.say('まもなく峠の駅、星見峠です'));if(s>8985)this.once('y3',()=>s<9300&&this.say('ここから下り 40‰。電気ブレーキで抑速します','warn'));if(s>10480)this.once('y4',()=>this.say('湖が見えてきました','good'))}
    if(isG()){if(s>6250)this.once('g1',()=>s<6500&&this.say('この先 66.7‰ の急勾配。制限 45 km/h','warn'));if(s>8420)this.once('g2',()=>s<8600&&this.say('れんがの六連アーチ橋を渡ります'));if(s>10200)this.once('g3',()=>this.say('峠のトンネルを抜けて高原に出ました','good'))}
    /* 対向列車 */
    if(s>5200&&s<5990&&!this.opp&&!this.oppDone){this.opp={s:6950,v:20};this.say(ROUTE.stops[0].name+'で対向列車と行き違いします')}
    const o=this.opp;if(o){const tg=s<5690&&o.s<6120&&o.s>5990?0:20;o.v+=clamp(tg-o.v,-1.4*dt,.8*dt);if(tg==0&&o.s<6010)o.v=0;o.s-=o.v*dt;
      if(!this.go&&o.s<5790&&this.stopI>=1&&this.hn==this.needH){this.go=true;this.say('出発進行! 信号が青になりました','good')}
      if(o.s<3300&&this.go){this.opp=null;this.oppDone=true}}
    /* 案内 */
    if(s>ROUTE.dead[0]-ROUTE.dw)this.once('d1',()=>s<ROUTE.dead[1]&&this.say('この先 交直セクション。手前でノッチを N に','warn'));
    if(this.deadIn)this.once('d2',()=>this.say('無電圧区間です。[V] で直流に切り替え','warn'));
    if(s>6050)this.once('rn',()=>s<ROUTE.rain[1]&&this.say('スコールでレールが濡れています。空転に注意','warn'));
    if(s>1980)this.once('dn',()=>!isD()&&s<4100&&this.say('25‰の下り勾配。回生ブレーキで抑速します','warn'));
    if(s>7960)this.once('f',()=>!isAlt()&&!isC()&&!isD()&&this.say('工場地帯に入りました'));
    if(isC()){if(s>6900)this.once('c1',()=>s<7300&&this.say('ハイウェイの下に入ります'));if(s>7780)this.once('c2',()=>s<8100&&this.say('まもなく都心中央、制限 45 km/h','warn'));if(s>7560)this.once('tw',()=>s<8100&&this.say('右手の奥に、高さ428 mの峰港タワーがそびえています。飛行船からよく見えます'));if(s>10150)this.once('c3',()=>this.say('湾岸コンテナターミナルが見えてきました','good'))}
    if(isD()){if(s>760)this.once('w1',()=>s<1500&&this.say('ハイウェイと並んで走ります'));if(s>4300)this.once('w2',()=>s<5000&&this.say('油田地帯に入りました'));if(s>7500)this.once('w3',()=>s<8000&&this.say('まもなくダスティベル、制限 60 km/h','warn'));if(s>9000)this.once('w4',()=>s<9400&&this.say('赤い峡谷を渡ります'))}
    if(s>4230)this.once('j',()=>!isD()&&s<7000&&this.say('ジャングルに入りました'));
    if(s>11385){this.lose('車止めに衝突',60);this.done='crash';this.v=0}
    if(s<this.s00-60&&this.rev<0&&this.v>0&&s<500){this.v=0;this.brake=7}
  }
  /* 自動運転 */
  pilot(dt){this.sand=this.wet()>0;this.pilot0(dt);if(this.s>ROUTE.dead[0]-50&&this.s<ROUTE.dead[1]+8)this.notch=0}
  /* かんたん操作: dir = 1 前進 / 0 停止 / -1 後進。速度・制動・信号・電源は自動 */
  easyCtl(dt){
    this.sand=this.wet()>0;const d=this.dir<0&&this.opp?0:this.dir;if(this.dir<0&&this.opp)this.once('ro',()=>this.say('対向列車が通過するまで後進できません','warn'));
    const dg=Math.max(0,-at(TR.g,this.s-this.len/2)*this.rev)*9.81;
    if(d!=this.rev){this.notch=this.v>3?-4:0;this.brake=dg>.3?8:5;if(d&&this.v<.05)this.rev=d;return}
    if(d>0){this.pilot0(dt);return}
    if((this.autoT-=dt)>0)return;this.autoT=.3;const e=Math.min(this.limit(),40)/3.6-.8-this.v,up=Math.max(0,-at(TR.g,this.s-this.len/2));
    if(e>.4){this.brake=0;this.notch=this.bc>.12?0:clamp(Math.ceil(e*2.2+up*9.81*this.m*1000/this.TE*8+.6),1,8)}
    else if(e>-.2){this.notch=0;if(e<0&&this.brake<1)this.brake=1}else{this.notch=-3;this.brake=clamp(Math.round(-e*4+dg*5),1,8)}
  }
  pilot0(dt){
    const ez=this.ez;
    const st=ROUTE.stops[this.stopI],s=this.s,ac=this.cars?.38:.5;
    let vt=this.limit()/3.6-1;
    for(const[a,l]of ROUTE.limits)if(a>s&&a<s+1500)vt=Math.min(vt,Math.sqrt((limV(l)/3.6-1)**2+2*ac*.8*Math.max(0,a-s-12)));
    let stop=null;if(st&&st.s-s<1500&&(!ez||this.stopI==ROUTE.stops.length-1))stop=st.s-s;if(!this.go&&5932-s>0&&5920-s<1500&&(ez||this.stopI!=0))stop=Math.min(stop??9e9,5920-s)||5920-s;
    if(stop!=null)vt=Math.min(vt,Math.sqrt(2*ac*Math.max(0,stop-.6)));
    if(this.dwell>0&&!ez){this.notch=0;this.brake=4;return}
    if(this.rev<0)this.toggleRev();
    if(!ez&&s>ROUTE.dead[0]-100&&s<ROUTE.dead[1]+8&&this.line0()!='DC'){this.notch=0;if(this.deadIn&&this.mode=='AC'&&s>ROUTE.dead[0]+25)this.toggleMode();if(this.v<vt)return}
    if((this.autoT-=dt)>0)return;this.autoT=.35;
    if(stop!=null&&stop<1.2||(!ez&&this.stopI==1&&!this.go&&s<5990)){this.notch=0;this.brake=this.v>.3?4:3;return}
    const e=vt-this.v,wr=this.wet()>0;
    const need=stop!=null&&stop<420&&this.v>.5?this.v**2/(2*Math.max(stop-.4,.3)):0;
    if(need>ac*.72){const gr=at(TR.g,s)*9.81;this.notch=0;this.brake=clamp(Math.round((need-gr)/.78*7*1.02),0,7);return}
    if(e>.4){this.brake=0;this.notch=this.bc>.12?0:clamp(Math.ceil(e*2.2+at(TR.g,s-this.len/2)*9.81*this.m*1000/this.TE*8+.6),1,wr?5:8);if(stop!=null&&stop<250)this.notch=Math.min(this.notch,2)}
    else if(e>-.1){if(this.notch>2)this.notch=Math.max(0,this.notch-2);if(e<.15&&this.notch>0)this.notch=0}
    else{this.notch=this.v>4?clamp(Math.floor(e*2.5),-4,-1):0;this.brake=e<-(LOCO.rg?.9:.3)?clamp(Math.round(-e*(LOCO.rg?1.1:2.5)),1,5):0}
  }
}
/* 自動運転で走った結果から、標準時分と標準の電力量を作る */
const parC={};
function parOf(o){const k=[ROUTE.kind,o.loco,o.cargo,o.cars,o.start].join();if(parC[k])return parC[k];const q=new Sim({...o,easy:false});q.auto=true;while(!q.done&&q.t<3000)q.step(.05);return parC[k]={t:Math.ceil(q.t*1.08/10)*10,kwh:q.kwh,net:q.kwh-q.regen,rough:q.rough}}
const parTime=o=>parOf(o).t;
