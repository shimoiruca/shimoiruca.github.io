'use strict';
/* ───────── 機関車展示館 ───────── 5形式を車庫に並べ、回して眺める・部位を調べる・動かす */
const Gallery=(()=>{
  const ORDER=['em','eh','mt','ep','ed'];
  const INFO={
    em:{ax:'Bo-Bo-Bo(6軸)',ct:'VVVFインバータ',yr:'本線の主力',t:'赤い車体に白帯を巻いた標準機。2軸台車を3つ並べ、重さを6軸に分けて線路への負担を抑えています。引張力、出力、ブレーキのどれも中庸で、単機回送から鉱石列車までこなします。',
      p:[['台車と主電動機','台車3台に、6つの車軸それぞれを回すモーターが付いています。中央の台車は、カーブで左右にずれて曲がりやすくする役目もあります。']]},
    eh:{ax:'(Bo-Bo)+(Bo-Bo)(8軸)',ct:'VVVFインバータ(高周波)',yr:'重量貨物用',t:'2つの車体をつないで1両として使う大出力機。8軸すべてにモーターがあり、レールをしっかりつかんで重い列車を引き出します。運転室は両端にだけあり、つなぎ目は蛇腹で行き来できます。',
      p:[['車体のつなぎ目','2つの車体を結ぶ蛇腹の通路です。長い車体を2つに分けることで、急なカーブでもはみ出しにくくなります。',[1.2,2.5,0],[1,0,0]],['台車と主電動機','台車4台、8軸すべてを駆動します。軸が多いほど車輪とレールの間の摩擦を広く使え、空転しにくくなります。']]},
    mt:{ax:'Bo-Bo-Bo(6軸)',ct:'電機子チョッパ',yr:'急勾配用',t:'66.7‰の峠のために作られた機関車。6軸で108トンと重く、車輪が滑りにくいのが武器です。下り坂では強力な電気ブレーキで列車を支えます。渓谷ルートでは補機として後ろから押し上げます。',
      p:[['貫通扉','正面中央の扉です。補機としてつないだとき、機関車どうしを行き来できます。',[0,2.7,'F'],[0,0,1]],['警戒色のスカート','黄と黒のしま模様は、連結作業をする係員への注意喚起です。',[.9,.75,'E'],[0,0,1]],['台車と主電動機','108トンの重さを6軸に均等にかけ、粘着力(車輪がレールをつかむ力)を稼ぎます。砂をまく装置も付いています。']]},
    ep:{ax:'Bo-Bo(4軸)',ct:'VVVFインバータ(GTO)',yr:'高速列車用',t:'空気抵抗を減らす流線形の高速機。軽い車体に5,000 kWの出力を積み、高い速度でも力が落ちにくいのが特徴です。発車のとき、インバータの音が音階のように上がっていきます。',
      p:[['流線形の先頭','上へいくほど後ろに傾いた顔で、空気を滑らかに流します。走行抵抗の大半は、高速では空気抵抗です。',[.5,2.2,'F'],[0,.3,1]],['屋根の覆い','屋上機器の両脇を覆い、乱れた風を抑えて騒音も減らします。',[1.2,3.9,-1],[1,.6,0]],['台車と主電動機','軸は4つだけですが、1つのモーターの出力は5形式で最大です。']]},
    ed:{ax:'Bo-Bo(4軸)',ct:'抵抗制御・つりかけ駆動',yr:'旧型の古参機',t:'前後に手すり付きのデッキを持つ小さな古参機。リベットで組んだ茶色の車体、ひし形のパンタグラフ、屋根上の大きな前照灯が時代を物語ります。つりかけ駆動ならではの低いうなりを響かせて走ります。',
      p:[['デッキ','乗務員が乗り降りや連結作業をした場所です。',[1,1.9,'E'],[0,.2,1]],['リベット','鋼板をつなぐ鋲です。溶接が広まる前の組み立て方の名残です。',[1.42,2.3,1.2],[1,0,0]],['台車と主電動機','モーターの重さの一部を車軸に直接かける「つりかけ式」。丈夫で簡単なかわりに、うなり音が大きめです。']]}
  };
  /* 貨車と車掌車 */
  const WAG={
    container:{n:'コンテナ車',yr:'箱を積み替えて運ぶ',len:CARGO.container.len,m:CARGO.container.m,bz:7,S:[['車輪','2軸台車×2'],['積み荷','12フィートコンテナ 5個'],['つなげる両数','6、12、18両']],t:'床だけの長い貨車に、同じ大きさのコンテナを5個まで並べて積みます。荷物を入れたままトラックや船へ積み替えられるので、荷造りのやり直しがいりません。',
      p:[['コンテナ','12フィートの鉄の箱です。四隅の金具を、クレーンやフォークリフトでつかみます。',[1.25,2.5,0],[1,0,0]],['緊締装置','コンテナの四隅を床に固定し、走行中のずれを防ぎます。',[1.25,1.35,1.85],[1,0,0]],['扉のロック棒','縦の棒を回すと、上下の爪が外れて扉が開きます。',[.4,2.3,9.25],[0,.1,1]],['枕ばね付き台車','コイルばねで荷物への衝撃をやわらげます。',[1.15,.6,7],[1,0,0]],['手ブレーキ','止めておくとき、ハンドルを回して車輪を締めます。',[1.3,1.02,-7.7],[1,0,0]]]},
    tank:{n:'タンク車',yr:'燃料を運ぶ',len:CARGO.tank.len,m:CARGO.tank.m,bz:4.6,S:[['車輪','2軸台車×2'],['積み荷','石油類'],['つなげる両数','6、12、18両']],t:'丸い筒の形をした貨車です。筒は内側からの圧力に強く、液体が四隅にたまりません。上のふたから積み込み、下の弁から抜き取ります。',
      p:[['マンホール','液体を積み込む口です。ふたをボルトで締めて密閉します。',[0,4.15,0],[0,1,0]],['屋根の歩み板','積み込み作業をする人が歩く足場と手すりです。',[.5,4.3,2.2],[.3,1,0]],['はしご','屋根の足場へ上がるためのはしごです。',[1.45,2.4,1.35],[1,0,0]],['吐き出し弁','下から液体を抜き取る弁です。赤いハンドルで開け閉めします。',[.5,.75,0],[1,-.1,0]],['台車','重い液体を4つの車軸で支えます。',[1.15,.6,4.6],[1,0,0]]]},
    ore:{n:'鉱石ホッパ車',yr:'鉱石を下から落とす',len:CARGO.ore.len,m:CARGO.ore.m,bz:4,S:[['車輪','2軸台車×2'],['積み荷','鉄鉱石'],['つなげる両数','6、12、18両']],t:'上から鉱石を流し込み、着いたら底の扉を開けて一気に落とします。3種類の貨車でいちばん重いので、急勾配では補機の助けが欠かせません。',
      p:[['鉱石','水より5倍ほど重い鉄鉱石です。満杯に見えなくても重さは限度いっぱいです。',[0,3.5,1],[0,1,0]],['底の扉','両側へ開いて鉱石を落とす扉です。',[.9,.75,1.7],[1,-.1,0]],['側面の補強','鉱石が押し広げる力に耐えるための柱と筋交いです。',[1.42,2.4,-2.5],[1,0,0]],['台車','1軸に約15トンがかかります。',[1.15,.6,4],[1,0,0]]]},
    van:{n:'車掌車',yr:'列車のいちばん後ろ',len:VANL,m:VANM,bz:2.1,S:[['車輪','2軸'],['乗る人','車掌'],['連結位置','貨物列車の最後部']],t:'車掌が乗り込み、後ろから列車を見守るための小さな車両です。前後の出入り台、長椅子、執務机、石炭ストーブを備えます。運転中の「車掌車」視点では、この中からの眺めを楽しめます。',
      p:[['出入り台','車掌が立って後ろを確認する場所です。',[0,1.9,-4.0],[0,.1,-1]],['尾灯','赤い灯りで、ここが列車の終わりだと知らせます。',[1.02,2.0,-4.1],[0,0,-1]],['手ブレーキ','赤いハンドルを回し、車掌室からも車輪を締められます。',[.78,2.35,-3.7],[.3,.5,-1]],['ストーブの煙突','冬の長い乗務を支えた石炭ストーブの煙突です。',[-.72,4.4,-1.1],[-.3,.7,0]],['窓','側面の窓から身を乗り出し、列車全体を見渡します。',[1.35,2.6,.6],[1,0,0]]]}};
  const WO=['container','tank','ore','van'],isW=k=>k in WAG,lenOf=k=>isW(k)?WAG[k].len:LOCOS[k].len;
  const VIEWS=[['全体','all'],['正面','front'],['側面','side'],['屋根','roof'],['足回り','bogie'],['運転台','cab'],['勢ぞろい','line']];
  let gs=null,cam=null,L={},cur='em',view='all',mood='day',light=true,pan=1,panH=1,run=0,rt=0,v=0,auto=true,t=0,label=null,M={},dots=[],env=null,spot=null,sunL=null,hemi=null,fill=null,busy=false;
  const c={az:.75,el:.16,r:26,tx:0,ty:2,tz:0},g={...c};let look={y:0,p:0};

  function hall(){
    gs=new THREE.Scene();cam=new THREE.PerspectiveCamera(36,1,.1,400);
    const brick=canvasTex(512,512,(x,w)=>{x.fillStyle='#9c8d7c';x.fillRect(0,0,w,w);const r=rng(21);for(let j=0;j<32;j++)for(let i=-1;i<9;i++){const k=r()*40;x.fillStyle=`rgb(${128+k|0},${62+k*.6|0},${46+k*.45|0})`;x.fillRect(i*64+(j%2)*32+1.5,j*16+1.5,61,13)}},1);brick.repeat.set(12,5);
    const floor=canvasTex(1024,1024,(x,w)=>{x.fillStyle='#6f6c66';x.fillRect(0,0,w,w);const r=rng(5);for(let i=0;i<5200;i++){const k=80+r()*60|0;x.fillStyle=`rgba(${k},${k-3},${k-8},.16)`;const q=4+r()*40;x.beginPath();x.ellipse(r()*w,r()*w,q,q*.6,r()*3,0,7);x.fill()}x.strokeStyle='rgba(50,48,44,.5)';x.lineWidth=3;for(let i=0;i<=4;i++){x.strokeRect(i*256,0,0,w);x.strokeRect(0,i*256,w,0)}},1);floor.repeat.set(5,6);
    const fm=new THREE.Mesh(new THREE.PlaneGeometry(100,120),new THREE.MeshStandardMaterial({map:floor,roughness:.3,metalness:.08,color:0xb9b5ad}));fm.rotation.x=-Math.PI/2;fm.receiveShadow=true;gs.add(fm);
    M.brick=new THREE.MeshLambertMaterial({map:brick});M.win=new THREE.MeshBasicMaterial({vertexColors:true});M.steel=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.3});M.lamp=new THREE.MeshBasicMaterial({color:0xfff2d0});
    /* 壁とアーチ窓 */
    const wall=(w,x,z,ry,n,door)=>{const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,19);s.lineTo(-w/2,19);const a=new Geo();for(let i=0;i<n;i++){const cx=-w/2+w*(i+.5)/n,hw=2.6,y0=3.4,y1=11;const h=new THREE.Path();h.moveTo(cx-hw,y0);h.lineTo(cx-hw,y1);for(let k=1;k<14;k++){const q=Math.PI*(1-k/14);h.lineTo(cx+Math.cos(q)*hw,y1+Math.sin(q)*hw)}h.lineTo(cx+hw,y1);h.lineTo(cx+hw,y0);h.closePath();s.holes.push(h);
        a.box(5.6,11,.1,cx,8.6,-.9,'#ffffff')}
      const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.8,bevelEnabled:false}),M.brick);const u=m.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.018,u.getY(i)*.05);const G=new THREE.Group();G.add(m,new THREE.Mesh(a.build(),M.win));const b=new Geo();for(let i=0;i<n;i++){const cx=-w/2+w*(i+.5)/n;for(const q of[-1.3,0,1.3])b.box(.1,10.4,.12,cx+q,8.4,.3,'#2f3a3d');for(let y=4.6;y<13.4;y+=1.5)b.box(5.2,.08,.1,cx,y,.3,'#2f3a3d');b.box(6,.4,1.1,cx,3.2,.6,'#c9bda4');for(let k=0;k<=12;k++){const q=Math.PI*k/12;b.box(.5,.8,.3,cx+Math.cos(q)*2.95,11+Math.sin(q)*2.95,.9,k%2?'#c9bda4':'#b0583f',0,0,q-Math.PI/2)}}
      b.box(w,.7,1.2,0,.35,.6,'#6d675d').box(w,.5,1.2,0,16.6,.7,'#c9bda4');G.add(new THREE.Mesh(b.build(),M.steel));G.position.set(x,0,z);G.rotation.y=ry;gs.add(G)};
    wall(120,-44,0,Math.PI/2,11);wall(120,44,0,-Math.PI/2,11);wall(88,0,-56,0,8);wall(88,0,56,Math.PI,8);
    /* 小屋組・天窓・照明 */
    const s=new Geo(),sk=new Geo();for(let z=-50;z<=50;z+=10){for(const q of[1,-1]){s.rod(new V3(0,25,z),new V3(q*44,18.5,z),.22,'#3c4a4e',BASE.box);for(let k=0;k<8;k++){const x0=k*5.5,x1=x0+5.5,y=x=>25-x*6.5/44;s.rod(new V3(q*x0,y(x0),z),new V3(q*x1,18.2,z),.08,'#46565a').rod(new V3(q*x1,y(x1),z),new V3(q*x1,18.2,z),.08,'#46565a')}}s.box(88,.35,.35,0,18.2,z,'#3c4a4e')}
    for(const q of[1,-1])for(let k=0;k<5;k++){const x=q*(5+k*9),y=25-Math.abs(x)*6.5/44+.4;if(k%2==0)sk.box(6,.12,104,x,y,0,'#ffffff',0,0,-q*.147);s.box(k%2?9.4:3.4,.16,108,x+(k%2?0:q*4.6),y+.1-(k%2?0:.68),0,'#59625f',0,0,-q*.147)}
    gs.add(new THREE.Mesh(s.build(),M.steel),new THREE.Mesh(sk.build(),M.win));
    const lp=new Geo(),lb=new Geo();for(let z=-40;z<=40;z+=16)for(const x of[-24,-8,8,24]){lp.cyl(.03,4,x,16,z,'#222').add(BASE.cone,x,13.9,z,1,.7,1,'#2f5a4a');lb.add(BASE.ball,x,13.5,z,.35,.25,.35,'#fff')}gs.add(new THREE.Mesh(lp.build(),M.steel),new THREE.Mesh(lb.build(),M.lamp));
    /* 展示線路: 床に埋めた軌条と点検ピット */
    const tr=new Geo();for(let i=0;i<5;i++){const x=(i-2)*6.6;for(const q of[.57,-.57])tr.box(.075,.05,104,x+q,.02,0,'#b9b3a8').box(.16,.02,104,x+q*.86,.008,0,'#3a3835');tr.box(.7,.015,60,x,.008,0,'#2b2a28');for(const q of[2.5,-2.5])tr.box(.12,.012,60,x+q,.006,0,'#e2b92e');for(const z of[31,-31]){tr.box(1.9,.5,.5,x,.9,z,'#b3262b').box(.3,1.1,.5,x+.8,.5,z,'#55524c').box(.3,1.1,.5,x-.8,.5,z,'#55524c')}}
    /* 工具棚・ベンチ・消火バケツ */
    for(const[x,z]of[[-38,-30],[-38,14],[38,-18],[38,30]]){tr.box(2,2.4,8,x,1.2,z,'#4a6a5c').box(2.1,.12,8.1,x,2.44,z,'#39524a');for(let k=-3;k<=3;k++)tr.box(1.4,.5+Math.abs(k)%2*.4,.8,x,2.8,z+k,['#b3262b','#c99a2e','#3f6f8c'][(k+3)%3])}
    for(const z of[-12,0,12])for(const q of[1,-1])tr.box(1,.12,4,q*31,.8,z,'#8a6238').box(.9,.8,.2,q*31,.4,z+1.7,'#3a3f41').box(.9,.8,.2,q*31,.4,z-1.7,'#3a3f41');
    const tm=new THREE.Mesh(tr.build(),M.steel);tm.receiveShadow=true;gs.add(tm);
    hemi=new THREE.HemisphereLight(0xffffff,0x8a8378,1);sunL=new THREE.DirectionalLight(0xffffff,2);sunL.position.set(26,34,22);sunL.castShadow=true;sunL.shadow.mapSize.set(2048,2048);Object.assign(sunL.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:5,far:90});sunL.shadow.bias=-.0005;sunL.shadow.normalBias=.04;fill=new THREE.DirectionalLight(0xffffff,.6);fill.position.set(-26,12,18);spot=new THREE.SpotLight(0xffeccb,0,70,.32,.7,1.2);gs.add(hemi,sunL,sunL.target,fill,fill.target,spot,spot.target)}

  const MD={day:{win:'#e9f2f6',hemi:[0xf4f7fa,0x9a9388,1.5],sun:[0xfff1d8,2.6],fill:[0xcfe2f2,.9],ex:1,lamp:.9,env:['#cfdfe8','#8d877c',5]},dusk:{win:'#f4a868',hemi:[0xf2c9a8,0x6b5648,1.05],sun:[0xffa35c,3],fill:[0x8fa0d0,.6],ex:1,lamp:1.3,env:['#d99a6c','#54453c',5]},night:{win:'#16233c',hemi:[0x8fa0c0,0x4a484a,1],sun:[0xffdca8,2.4],fill:[0x6f86b8,.35],ex:1.05,lamp:2.4,env:['#2a3448','#2b2724',3]}};
  function setMood(k){mood=k;const m=MD[k];M.win.color.set(m.win);hemi.color.set(m.hemi[0]);hemi.groundColor.set(m.hemi[1]);hemi.intensity=m.hemi[2];sunL.color.set(m.sun[0]);sunL.intensity=m.sun[1];fill.color.set(m.fill[0]);fill.intensity=m.fill[1];M.lamp.color.set(0xfff0cc).multiplyScalar(m.lamp);gs.background=new THREE.Color(m.env[1]).multiplyScalar(.3);
    const e=new THREE.Scene(),b=new Geo();b.box(30,.2,30,0,-6,0,m.env[1]);const mk=(w,h,d,x,y,z,s)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(m.env[0]).multiplyScalar(s)}));q.position.set(x,y,z);e.add(q)};e.background=new THREE.Color(m.env[0]).multiplyScalar(.32);e.add(new THREE.Mesh(b.build(),new THREE.MeshBasicMaterial({vertexColors:true})));for(const x of[-7,0,7])mk(2.4,.2,26,x,9,0,m.env[2]);for(let z=-10;z<=10;z+=5)for(const x of[14,-14])mk(.2,8,2.6,x,3,z,m.env[2]*.6);
    const pm=new THREE.PMREMGenerator(GAME.R);if(gs.environment)gs.environment.dispose();gs.environment=pm.fromScene(e,.02).texture;pm.dispose();sync()}

  function load(k){if(L[k])return L[k];if(isW(k)){let h;if(k=='van'){h=makeVan();h.van=1}else{const g=new Geo(),m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.14});wagonGeo(k,g,rng(k=='container'?93:6),true);const q=new THREE.Mesh(g.build(),m),G=new THREE.Group();q.castShadow=q.receiveShadow=true;G.add(q);h={G,mats:[m],wheels:[]}}h.k=k;h.G.position.set(X(k),.02,0);gs.add(h.G);return L[k]=h}
    const h=makeLoco(k);h.k=k;h.G.position.set((ORDER.indexOf(k)-2)*6.6,.02,0);for(const m of h.mats)m.envMapIntensity=1;gs.add(h.G);return L[k]=h}
  const X=k=>((isW(k)?WO:ORDER).indexOf(k)-2)*6.6,wide=()=>cam.aspect<1?1.75:cam.aspect<1.35?1.25:1;
  function setView(w,inst){view=w;auto=w=='all'||w=='line';label=null;const W0=isW(cur),D=W0?{bog:[WAG[cur].bz]}:DESIGN[cur],x=X(cur),l=lenOf(cur);look={y:0,p:0};if(W0&&w=='cab'&&cur!='van')w=view='all';
    const V={all:[.78,.14,l*1.12+5,x,1.9,0],front:[.02,.06,8.6,x,2.1,l/2-.8],side:[Math.PI/2,.05,l*1.22+3,x,2.3,0],roof:[.95,.62,l*.62+4,x,3.7,0],bogie:[1.3,.03,6.6,x,.85,D.bog[0]],cab:[0,0,1,x,3,0],line:[.5,.26,W0?38:47,W0?-3.3:0,1.6,W0?2:5]}[w];
    [g.az,g.el,g.r,g.tx,g.ty,g.tz]=V;if(w!='cab'&&w!='line')g.r*=w=='front'||w=='bogie'?Math.sqrt(wide()):wide();if(w=='line')g.r*=cam.aspect<1?1.35:1;for(const k of[...ORDER,...WO])if(L[k])L[k].G.visible=w=='line'&&isW(k)==W0||k==cur;if(inst)Object.assign(c,g);showPart();sync()}
  function select(k,inst){cur=k;const w=isW(k);for(const i of['ga_pan','ga_horn','ga_run'])$(i).hidden=w;$('ga_light').hidden=w&&k!='van';$('ga_light').textContent=w?'尾灯':'前照灯';$('gv_cab').hidden=w&&k!='van';$('gv_cab').textContent=w?'車内':'運転台';$('gv_front').textContent=w?'妻面':'正面';$('gRide').textContent=k=='van'?'車掌車つきの列車で走る':w?'この貨車で走る':'この機関車で走る';
    if(w){load(k);stop();const I=WAG[k];$('gN').textContent=I.n;$('gN').style.fontSize='34px';$('gN').style.whiteSpace='nowrap';$('gK').textContent=I.yr;$('gT').textContent=I.t;$('gS').innerHTML=[['長さ',I.len.toFixed(1)+' m'],[k=='van'?'重さ':'重さ(積載時)',I.m+' t'],...I.S].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');show(I.p.map(([n,s,p,nr])=>({n,s,p:new V3(...p),nr:new V3(...nr).normalize()})));setView(view=='line'?'all':view,inst);return}
    setLoco(k);load(k);stop();const q=LOCOS[k],D=DESIGN[k],I=INFO[k];
    $('gN').textContent=q.name;$('gN').style.fontSize='';$('gK').textContent=I.yr;$('gT').textContent=I.t;
    const ax=D.bog.length*2;$('gS').innerHTML=[['長さ',q.len.toFixed(1)+' m'],['重さ',q.m+' t'],['軸配置',I.ax],['軸重',(q.m/ax).toFixed(1)+' t'],['制御方式',I.ct],['最大引張力',q.te/1e3+' kN'],['出力',(q.p/1e3).toLocaleString()+' kW'],['電気ブレーキ',q.re/1e3+' kN'+(q.rg?'(回生)':'(発電)')],['最高速度',q.vmax+' km/h']].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    parts();setView(view=='line'?'all':view,inst)}
  /* 各部の解説: 番号を機関車の上に重ねる */
  function parts(){const D=DESIGN[cur],q=LOCOS[cur],E=q.len/2-.3,F=(D.twin||0)+D.front(0,2.7),z=v=>v==='F'?F+.1:v==='E'?E+.1:v,I=INFO[cur],sp=I.p.at(-1);
    const A=[['パンタグラフ',D.dia?'架線から電気を取り入れる、ひし形の集電装置です。左右対称で丈夫ですが、部品が多く重くなります。':'架線から電気を取り入れる、くの字形のシングルアーム式。部品が少なく、軽くて架線によく追従します。走行中は後ろ側だけを上げます。',[0,4.2+panH*.9,D.pans[1]],[0,.5,0]],
      ['がいしと屋上配線','茶色や白の筒は、高い電圧を車体から絶縁するがいしです。銅色の棒は、前後のパンタグラフをつなぐ母線です。',[.3,4.4,Math.abs(D.pans[0])-1],[0,1,0]],
      ['通風口','モーターや電気機器を冷やす空気の取り入れ口です。出力が大きいほど多くの風が必要になります。',[1.5,D.gy[0]-D.gy[1]/2,(D.twin||0)+(D.gz[0]+D.gz[1])/2],[1,0,0]],
      ['前照灯',D.small?'屋根の上に1灯だけ載せた、昔ながらの大きな前照灯です。':'左右2灯ずつの前照灯です。後ろ向きに走るときは反対側を使います。',[D.small?0:D.lamp[0],D.small?4:D.lamp[1],D.small?D.hl+.5:F+.1],[0,.2,1]],
      ['自動連結器','貨車や補機をつなぐ装置です。押し当てるだけでかみ合い、列車の重さをすべてここで受けます。',[0,.95,E+.8],[0,0,1]],
      [sp[0],sp[1],[1.25,.75,D.bog[0]],[1,0,0]],...I.p.slice(0,-1)];
    show(A.map(([n,s,p,nr],i)=>({n,s,p:new V3(p[0],p[1],z(p[2])),nr:new V3(...nr).normalize()})))}
  function show(a){dots=a;label=null;$('gD').innerHTML=dots.map((d,i)=>`<button type="button" data-i="${i}" aria-label="${d.n}">${i+1}</button>`).join('');
    $('gP').innerHTML=dots.map((d,i)=>`<li><button type="button" data-i="${i}"><b>${i+1}</b><span>${d.n}</span></button></li>`).join('');for(const b of document.querySelectorAll('#gD button,#gP button'))b.onclick=()=>pick(+b.dataset.i);showPart()}
  function pick(i){label=label===i?null:i;showPart();if(label==null)return;const d=dots[i],a=Math.atan2(d.nr.x,d.nr.z);auto=false;if(view=='cab'||view=='line')setView('all');label=i;const top=d.nr.y>.7;g.az=top?.9:a+(Math.abs(d.nr.z)>.5?.5:-.42);g.el=top?.55:d.p.y<1.4?.04:d.p.y>3.8?.3:.12;g.r=(top||d.p.y>4?10:7.4)*Math.sqrt(wide());g.tx=X(cur)+d.p.x*.8;g.ty=d.p.y;g.tz=d.p.z;showPart()}
  function showPart(){const d=label==null?null:dots[label];$('gX').hidden=!d;if(d){$('gXn').textContent=d.n;$('gXt').textContent=d.s}for(const b of document.querySelectorAll('#gD button,#gP button'))b.classList.toggle('on',+b.dataset.i===label)}
  function stop(){run=0;rt=0;v=0;sync()}
  function sync(){for(const[k,id]of VIEWS.map(q=>[q[1],'gv_'+q[1]]))$(id)&&$(id).classList.toggle('on',view==k);for(const k of[...ORDER,...WO])$('gl_'+k)&&$('gl_'+k).classList.toggle('on',k==cur);for(const k in MD)$('gm_'+k)&&$('gm_'+k).classList.toggle('on',k==mood);const S=(i,o)=>$(i)&&$(i).classList.toggle('on',!!o);S('ga_light',light);S('ga_pan',pan);S('ga_run',run);S('ga_auto',auto)}
  function ui(){const B=(id,t)=>`<button type="button" id="${id}">${t}</button>`;$('gL').innerHTML=ORDER.map(k=>B('gl_'+k,`<b>${LOCOS[k].name}</b><span>${LOCOS[k].kind}</span>`)).join('')+WO.map(k=>B('gl_'+k,`<b>${WAG[k].n}</b>`).replace('<button','<button class="w"')).join('');$('gV').innerHTML=VIEWS.map(([n,k])=>B('gv_'+k,n)).join('');$('gA').innerHTML=B('ga_light','前照灯')+B('ga_pan','パンタ')+B('ga_horn','警笛')+B('ga_run','走行音')+B('ga_auto','自動回転');$('gM').innerHTML=B('gm_day','昼')+B('gm_dusk','夕方')+B('gm_night','夜');
    for(const k of[...ORDER,...WO])$('gl_'+k).onclick=()=>select(k);for(const[,k]of VIEWS)$('gv_'+k).onclick=()=>{if(k=='line')for(const q of isW(cur)?WO:ORDER)load(q);setView(k)};for(const k in MD)$('gm_'+k).onclick=()=>setMood(k);
    $('ga_light').onclick=()=>{light=!light;sync()};$('ga_pan').onclick=()=>{pan=1-pan;sync()};$('ga_auto').onclick=()=>{auto=!auto;sync()};$('ga_run').onclick=()=>{SND.start();if(run)stop();else{run=1;rt=0;pan=1}sync()};const h=$('ga_horn');h.onpointerdown=()=>{SND.start();SND.horn(1)};h.onpointerup=h.onpointerleave=()=>SND.horn(0);h.onkeydown=e=>{if(/Enter|Space/.test(e.code)&&!e.repeat){SND.start();SND.horn(1)}};h.onkeyup=()=>SND.horn(0);
    $('gX').querySelector('button').onclick=()=>{label=null;showPart()}}
  function open(k){if(!gs){hall();ui()}sunL.castShadow=!GAME.low;setMood(mood);cam.aspect=$('view').clientWidth/$('view').clientHeight;view='all';select(k||cur,true);c.r*=1.5;c.az+=.7}
  function close(){stop();SND.horn(0);if(SND.ctx)SND.update({v:0},.01,false,false,false)}
  function drag(dx,dy){auto=false;if(view=='cab'){look.y=clamp(look.y+dx*.004,-2.4,2.4);look.p=clamp(look.p+dy*.004,-.7,.6)}else{g.az-=dx*.006;c.az-=dx*.006;g.el=clamp(g.el+dy*.005,-.04,1.35);c.el=g.el}sync()}
  function zoom(q){if(view!='cab')g.r=clamp(g.r*q,3.2,60)}
  function frame(dt){const R=GAME.R,h=L[cur];t+=dt;R.toneMappingExposure=MD[mood].ex;
    /* 走行音の試聴: 加速 → 惰行 → 減速 */
    let F=0;if(run){rt+=dt;const q=LOCOS[cur]||LOCOS.em,mx=Math.min(78,q.vmax)/3.6;if(rt<13){v=mx*Math.pow(rt/13,.9);F=q.te*Math.min(1,9/Math.max(v,1))*.8}else if(rt<17)F=q.te*.06;else if(rt<27){v=mx*(1-(rt-17)/10);F=-q.re*.7}else stop();$('gSp').textContent=run?Math.round(v*3.6)+' km/h':''}else $('gSp').textContent='';
    if(SND.ctx)SND.update({v,F,TE:(LOCOS[cur]||LOCOS.em).te,notch:run?(rt<13?1+Math.min(7,rt/1.6|0):0):0,mcb:true,line:panH>.8?1500:0,bc:0,wet:()=>0,warn:false,over:0},dt,view=='cab',false,true);
    panH=lerp(panH,pan?.98:.16,1-Math.exp(-dt*2.2));
    for(const k of ORDER){const q=L[k];if(!q||!q.G.visible)continue;q.setPan(panH);const on=light;for(const s of q.lamps){s.visible=on&&view!='cab';s.material.opacity=mood=='night'?.95:.6;s.scale.setScalar(mood=='night'?3:1.9)}for(const m of q.head)m.material.color.set(on?0xfff6dc:0x6b6a62);q.spark.visible=false;q.cab.visible=view=='cab'&&k==cur;if(k==cur){for(const w of q.wheels)w.rotation.x+=v*dt/.56;q.l1.rotation.x=run&&rt<13?-.4:0;q.l2.rotation.x=.35;q.wiper.rotation.z=1.52}q.G.position.y=.02+(k==cur?Math.sin(t*38)*v*.00006:0)}
    const W0=isW(cur),x=X(cur),D=W0?{}:DESIGN[cur],l=lenOf(cur);if(L.van&&L.van.G.visible){for(const s of L.van.tails){s.visible=light&&view!='cab';s.material.opacity=mood=='night'?.9:.5}L.van.im.emissiveIntensity=mood=='night'?.06:0}spot.intensity=light&&!W0?(mood=='night'?260:40):0;spot.position.set(x,D.small?4:2,l/2+.2);spot.target.position.set(x,.2,l/2+24);sunL.position.set(x+20,30,20);sunL.target.position.set(view=='line'?0:x,0,0);const sc=view=='line'?30:18;if(sunL.shadow.camera.right!=sc){Object.assign(sunL.shadow.camera,{left:-sc,right:sc,top:sc,bottom:-sc});sunL.shadow.camera.updateProjectionMatrix()}
    if(auto)g.az+=dt*.11;const e=1-Math.exp(-dt*3.2);for(const k in c)c[k]=lerp(c[k],g[k],e);
    const w=$('view').clientWidth,H=$('view').clientHeight;cam.aspect=w/H;
    if(view=='cab'&&W0){cam.fov=68;cam.position.set(x+.55,2.5,1.75);const a=Math.PI-.2+look.y;cam.lookAt(x+.55+Math.sin(a)*10,2.3+look.p*8,1.75+Math.cos(a)*10)}
    else if(view=='cab'){const z=7.6+LOCOS[cur].cz;cam.fov=70;cam.position.set(x+.6,3.0,z-.15);cam.lookAt(x+.6+Math.sin(look.y)*10,2.35+look.p*8,z+Math.cos(look.y)*10)}
    else{cam.fov=36;const r=c.r;let px=c.tx+Math.sin(c.az)*Math.cos(c.el)*r,pz=c.tz+Math.cos(c.az)*Math.cos(c.el)*r,py=Math.max(.35,c.ty+Math.sin(c.el)*r);cam.position.set(clamp(px,-41.5,41.5),Math.min(py,17),clamp(pz,-53.5,53.5));cam.lookAt(c.tx,c.ty,c.tz)}
    if(w>820-390&&innerWidth>820)cam.setViewOffset(w,H,0,view=='cab'?0:44,w,H);else cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();R.render(gs,cam);
    const show=view!='cab'&&view!='line',bs=$('gD').children,p=new V3(),d=new V3();dots.forEach((q,i)=>{p.copy(q.p);if(i==0&&!W0)p.y=4.2+panH*.95;p.x+=x;d.subVectors(cam.position,p).normalize();const f=d.dot(q.nr)>(q.nr.y>.4?-.15:.08)||i==0&&!W0;p.project(cam);const b=bs[i],ok=show&&f&&p.z<1&&Math.abs(p.x)<.97&&Math.abs(p.y)<.95;b.hidden=!ok;if(ok)b.style.transform=`translate(${(p.x*.5+.5)*w-14}px,${(-p.y*.5+.5)*H-14}px)`})}
  return{open,close,frame,drag,zoom,select,setView,setMood,get cur(){return cur},pick,set pan(v){pan=v},load,ORDER,ALL:[...ORDER,...WO],isW,skip(){Object.assign(c,g)},stopAuto(){auto=false}}})();
