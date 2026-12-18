'use strict';
const $=i=>document.getElementById(i);
const EKEYS=[['↑ ・ W','前進'],['Space ・ N','停止'],['↓ ・ S','後進'],['H','警笛(動物も逃げます)'],['C ・ 1〜8','視点: 1運転台 2追尾 3沿線 4空撮 5運転士目線 6飛行船 7車掌車 8真後ろ'],['G','飛行船・車掌車の眺めを切り替え'],['Q','メインメニューに戻る'],['ドラッグ ・ ホイール','見回す ・ ズーム'],['L ・ T ・ M','前照灯 ・ 早送り ・ 消音'],['P','一時停止']];
const KEYS=[['W / S ・ ↑ / ↓','マスコン(P1〜P8 力行、D1〜D4 回生)'],['D / A ・ → / ←','ブレーキを強める/緩める'],['N','ノッチオフ'],['Space','非常ブレーキ'],['H','警笛(動物も逃げます)'],['X','砂まき(空転を止める)'],['V','交流/直流の切替'],['R','前進/後進(停車中)'],['C ・ 1〜8','視点: 1運転台 2追尾 3沿線 4空撮 5運転士目線 6飛行船 7車掌車 8真後ろ'],['G','飛行船・車掌車の眺めを切り替え'],['Q','メインメニューに戻る'],['ドラッグ ・ ホイール','見回す ・ ズーム'],['L','前照灯'],['T','早送り ×1 / ×2 / ×4'],['O','自動運転'],['P ・ M','一時停止 ・ 消音']];
const setKeys=e=>{for(const k of['keys','keys2'])$(k).innerHTML=(e?EKEYS:KEYS).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')};
function fit(c){const d=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;if(c.width!=(w*d|0)||c.height!=(h*d|0)){c.width=w*d|0;c.height=h*d|0}const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return[g,w,h]}
const NF='"Barlow Condensed","Arial Narrow",sans-serif';
/* 丸形計器 */
function dial(g,x,y,r,o){const A=v=>(.75+1.5*clamp((v-o.min)/(o.max-o.min),0,1))*Math.PI;
  g.fillStyle='#55665c';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='#d9d6c8';g.beginPath();g.arc(x,y,r*.96,0,7);g.fill();g.fillStyle='#111516';g.beginPath();g.arc(x,y,r*.91,0,7);g.fill();
  if(o.zone)for(const[a,b,c]of o.zone){g.strokeStyle=c;g.lineWidth=r*.05;g.beginPath();g.arc(x,y,r*.84,A(a),A(b));g.stroke()}
  g.strokeStyle=g.fillStyle='#f2efe4';g.textAlign='center';g.textBaseline='middle';g.font=`700 ${r*(o.fs||.21)}px ${NF}`;const n=(o.max-o.min)/o.step;
  for(let i=0;i<=n*(o.sub||2);i++){const v=o.min+i*o.step/(o.sub||2),a=A(v),M=i%(o.sub||2)==0;g.lineWidth=M?2:1;g.beginPath();g.moveTo(x+Math.cos(a)*r*.87,y+Math.sin(a)*r*.87);g.lineTo(x+Math.cos(a)*r*(M?.74:.8),y+Math.sin(a)*r*(M?.74:.8));g.stroke();if(M)g.fillText(Math.round(v*(o.k||1)),x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58)}
  if(o.lim!=null){const a=A(o.lim);g.fillStyle='#ff4a32';g.beginPath();g.moveTo(x+Math.cos(a)*r*.78,y+Math.sin(a)*r*.78);g.lineTo(x+Math.cos(a-.06)*r*.96,y+Math.sin(a-.06)*r*.96);g.lineTo(x+Math.cos(a+.06)*r*.96,y+Math.sin(a+.06)*r*.96);g.fill()}
  g.fillStyle='#c9d1cb';g.font=`700 ${Math.max(10,r*.165)}px "Zen Kaku Gothic New",sans-serif`;g.fillText(o.t,x,y+r*.74);
  for(const[v,c,l]of o.nd){const a=A(v);g.strokeStyle=c;g.lineCap='round';g.lineWidth=r*.05;g.beginPath();g.moveTo(x-Math.cos(a)*r*.16,y-Math.sin(a)*r*.16);g.lineTo(x+Math.cos(a)*r*(l||.78),y+Math.sin(a)*r*(l||.78));g.stroke()}
  g.fillStyle='#8d9690';g.beginPath();g.arc(x,y,r*.08,0,7);g.fill();
  if(o.big){g.fillStyle='#fff';g.font=`700 ${r*.36}px ${NF}`;g.fillText(o.big,x,y+r*.42)}}
function drawGauges(S){const[g,w,h]=fit($('gauge'));const nar=w<480,R=Math.min(h/2-1,w/(nar?5.5:7.6)),r=nar?R*.8:R*.82,vk=S.v*3.6;
  const sp=[{t:'km/h',min:0,max:100,step:20,sub:4,lim:S.limit(),nd:[[vk,'#fff']],big:String(Math.round(vk))},R],
    am=[{t:'主電動機 A',min:-800,max:800,step:400,zone:[[-800,0,'#2f9e78'],[560,800,'#c93a2a']],nd:[[S.F<0?-S.I:S.I,'#ffd34d']]},r],
    ac=S.mode=='AC',vo=[ac?{t:'架線 kV',min:0,max:25,step:5,zone:[[16,23,'#2f9e78']],nd:[[S.line/1000,'#fff']]}:{t:'架線 V',min:0,max:2000,step:500,zone:[[1200,1800,'#2f9e78']],nd:[[S.line,'#fff']]},r],
    br=[{t:'ブレーキ kPa',min:0,max:600,step:200,nd:[[490-Math.min(1,S.bc)*150-(S.bc>1.05?340*Math.min(1,(S.bc-1)*2.5):0),'#fff'],[S.bc*300,'#ff5a42',.62]]},r];
  if(S.easy){const q=Math.min(w,h)/2-1;sp[0].lim=null;dial(g,w/2,h/2,q,sp[0]);return}
  const L=nar?[am,sp,br]:[vo,am,sp,br],tot=L.reduce((a,q)=>a+q[1]*2,0),gap=Math.min(26,(w-tot)/(L.length-1)),lamp=w-tot-gap*(L.length)>150;let x=(w-tot-gap*(L.length-1)-(lamp?140:0))/2;
  for(const[o,q]of L){dial(g,x+q,h/2,q,o);x+=q*2+gap}
  if(lamp){const P=[['主回路',S.mcb,'#35d08a'],['交流',S.mode=='AC','#ffd34d'],['直流',S.mode=='DC','#5fb4ff'],['空転',S.slip>.05,'#ff5a42'],['砂',S.sand,'#ffd34d'],['ATS',S.ats||S.warn,'#ff5a42'],['回生',S.F<-2000,'#35d08a'],['後進',S.rev<0,'#ff5a42']];P.forEach(([t,on,c],i)=>{const X=x+4+(i%2)*64,Y=h/2-66+(i>>1)*34;g.fillStyle=on?c:'#39463f';g.fillRect(X,Y,60,29);g.fillStyle=on?'#10150f':'#93a39a';g.font='700 14px "Zen Kaku Gothic New",sans-serif';g.fillText(t,X+30,Y+15)})}
}
let rBase=null;
function drawRoute(S){const[g,w,h]=fit($('route'));const a=0,b=11400,X=s=>8+(s-a)/(b-a)*(w-16),y0=-2,y1=ROUTE.top||66,Y=s=>h-18-(railY(s)-y0)/(y1-y0)*(h-40);
  const c=['#6c8a5b','#2f7a3f',isG()?'#a8582c':isY()?'#5d8f4a':isC()?'#54677f':'#8a7f74'];if(isD())c.splice(0,3,'#b08a55','#8f6a42','#a85a38');ROUTE.zones.forEach((z,i)=>{g.fillStyle=c[i];g.beginPath();g.moveTo(X(z.a),h-16);for(let s=z.a;s<=z.b;s+=100)g.lineTo(X(s),Y(s));g.lineTo(X(z.b),h-16);g.fill();g.fillStyle='#fff';g.font='700 13px "Zen Kaku Gothic New",sans-serif';g.textAlign='center';g.textBaseline='alphabetic';g.fillText(z.name,X((z.a+z.b)/2),h-3)});
  if(ROUTE.ruin){const[p,q]=ROUTE.ruin;g.fillStyle='#d9a92e';g.beginPath();g.moveTo(X(p),h-16);for(let s=p;s<=q;s+=60)g.lineTo(X(s),Y(s));g.lineTo(X(q),h-16);g.fill();g.beginPath();g.moveTo(X(6640),Y(6640));g.lineTo(X(6760),Y(6760)-15);g.lineTo(X(6880),Y(6880));g.fill();g.fillText('遺跡',X(6760)+24,Y(6760)-6)}
  g.strokeStyle='#f6efdd';g.lineWidth=2;g.beginPath();for(let s=a;s<=b;s+=60)g.lineTo(X(s),Y(s));g.stroke();
  g.strokeStyle='#111';g.lineWidth=5;for(const[p,q]of ROUTE.tunnels){if(q<0)continue;g.beginPath();g.moveTo(X(p),Y(p));g.lineTo(X(q),Y(q));g.stroke()}
  if(!isAlt()&&!isD()){g.strokeStyle='#ff6b57';g.lineWidth=4;g.beginPath();g.moveTo(X(ROUTE.dead[0]),Y(ROUTE.dead[0]));g.lineTo(X(ROUTE.dead[1]),Y(ROUTE.dead[1]));g.stroke()}
  for(const q of ROUTE.stops){g.fillStyle='#fff';g.fillRect(X(q.s)-2,Y(q.s)-12,4,12);g.beginPath();g.arc(X(q.s),Y(q.s)-13,4,0,7);g.fill()}
  for(const q of ROUTE.signals){g.fillStyle={G:'#35e08f',Y:'#ffc233',R:'#ff4432'}[S.aspect(q)];g.beginPath();g.arc(X(q),Y(q)+6,2.6,0,7);g.fill()}
  if(S.opp){g.fillStyle='#8fd0ff';g.fillRect(X(S.opp.s)-2,Y(clamp(S.opp.s,0,11400))-5,5,5)}
  const s=S.s;g.strokeStyle='#ffd34d';g.lineWidth=5;g.lineCap='butt';g.beginPath();for(let q=s-Math.max(S.len,90);q<=s;q+=20)g.lineTo(X(q),Y(q)-3);g.stroke();g.fillStyle='#ffd34d';g.beginPath();g.moveTo(X(s),Y(s)-7);g.lineTo(X(s)-6,Y(s)-18);g.lineTo(X(s)+6,Y(s)-18);g.fill();
  const gr=at(TR.g,s)*1000;g.textAlign=isG()?'left':'right';g.font=`700 16px ${NF}`;g.fillText((Math.abs(gr)<.6?'平坦':(gr>0?'上り ':'下り ')+(Math.abs(gr)>60?gr.toFixed(1):Math.abs(gr).toFixed(0))+'‰')+`   ${(Math.max(0,s)/1000).toFixed(2)} km`,isG()?(w>560?X(4300):X(1900)):w-10,17)}
const clock=t=>`${t/60|0}:${String(t%60|0).padStart(2,'0')}`;
function showMsg(m,k){const d=document.createElement('div');d.className=k;d.textContent=m;const b=$('msg');for(const e of[...b.children])if(e.textContent==m)e.remove();b.append(d);while(b.children.length>3)b.firstChild.remove();setTimeout(()=>d.remove(),k=='info'?3200:5200)}
/* レバー */
function lever(el,list,get,set){const tks=list.map(([v,l],i)=>{const t=document.createElement('div');t.className='tk';t.textContent=l;el.append(t);return t}),hd=document.createElement('div');hd.className='hd';el.append(hd);
  const top=40,bot=20,Y=i=>`calc(${top}px + (100% - ${top+bot}px) * ${i/(list.length-1)})`;tks.forEach((t,i)=>t.style.top=Y(i));
  const pick=e=>{const r=el.getBoundingClientRect(),i=clamp(Math.round((e.clientY-r.top-top)/(r.height-top-bot)*(list.length-1)),0,list.length-1);if(list[i][0]!==get())set(list[i][0])};
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);pick(e)});el.addEventListener('pointermove',e=>{if(el.hasPointerCapture(e.pointerId))pick(e)});
  let last;return()=>{const v=get();if(v===last)return;last=v;const i=list.findIndex(q=>q[0]===v);hd.style.top=Y(i);tks.forEach((t,j)=>{t.classList.toggle('cur',j==i);t.style.opacity=j==i||Math.abs(j-i)>1&&(list.length<10||list[j][0]%2==0)?1:0});el.setAttribute('aria-valuenow',v);el.setAttribute('aria-valuetext',list[i][1])}}
