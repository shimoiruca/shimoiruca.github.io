'use strict';
/* ───────── 大都会のネオン ───────── 1枚の絵に看板をまとめ、点滅の違う4つの材質で光らせる */
const Neon=(()=>{
  const WIDE=[['銀幕座','#ff3d7f','#ffe14a','star'],['喫茶ランプ','#ffb13d','#ff5a3d','cup'],['カラオケ月','#b45cff','#ffe14a','moon'],['寿司 海原','#3dd6ff','#ff5a5a','fish'],['HOTEL 星空','#5a8bff','#ffffff','star'],['BAR みなと','#ff4fd8','#3dffd0','glass'],['峰港ビール','#ffd23d','#ff8a2a','glass'],['でんき街','#3dffa0','#3dc8ff','bolt'],
      ['麺屋 龍華','#ff4a2a','#ffd23d','bowl'],['大劇場','#ffd86b','#ff3d5a','star'],['スター遊技場','#ff3df0','#3df0ff','star'],['24時間営業','#4dff7a','#ffffff','moon'],['湯の花温泉','#ff6a4a','#7fd8ff','bowl'],['珈琲 汽笛','#ffcf8a','#ff7a3d','cup'],['レコード盤','#3df0ff','#ff4fa0','note'],['夜行便旅行','#8a7bff','#ffd23d','moon']],
    TALL=[['星空ホテル','#5a8bff','#ffffff'],['麻雀東風','#4dff7a','#ffe14a'],['居酒屋 峠','#ff5a3d','#ffd23d'],['占いの館','#c45cff','#ff8ad8'],['中華 龍華','#ff3d3d','#ffd23d'],['喫茶ランプ','#ffb13d','#ffffff'],['純喫茶 港','#ff8ad8','#3df0ff'],['楽器のオト','#3dffd0','#ffe14a'],['焼鳥 番頭','#ffd23d','#ff4a2a'],['銀幕シネマ','#ff3d7f','#ffffff'],['音楽喫茶','#3dc8ff','#ff4fd8'],['本の森','#4dffa8','#ffffff'],['ダンス館','#ff3df0','#ffe14a'],['鉄道酒場','#ff9a3d','#3df0ff'],['夜間薬局','#4dff7a','#ffffff'],['貸衣装 蝶','#ff7ad0','#ffe9a0']];
  let mats=null,halo=null,edge=null,screen=null;
  function tube(g,c,w,f){g.lineJoin=g.lineCap='round';g.shadowColor=c;g.shadowBlur=w*5;g.strokeStyle=c;g.lineWidth=w*1.5;f();f();g.shadowBlur=w*1.5;g.lineWidth=w;f();g.shadowBlur=0;g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=w*.42;f()}
  function icon(g,k,x,y,r,c,w){tube(g,c,w,()=>{g.beginPath();if(k=='star')for(let i=0;i<=10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.42:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}
    else if(k=='moon'){g.arc(x,y,r*.9,.6,5.2);g.quadraticCurveTo(x-r*.1,y,x+Math.cos(.6)*r*.9,y+Math.sin(.6)*r*.9)}
    else if(k=='cup'){g.rect(x-r*.7,y-r*.3,r*1.1,r*.95);g.moveTo(x+r*.4,y-r*.1);g.arc(x+r*.45,y+r*.15,r*.3,-1.4,1.4);for(const q of[-.4,0])(g.moveTo(x+q*r,y-r*.55),g.quadraticCurveTo(x+(q+.25)*r,y-r*.8,x+q*r,y-r))}
    else if(k=='fish'){g.ellipse(x-r*.1,y,r*.75,r*.42,0,0,6.3);g.moveTo(x+r*.6,y);g.lineTo(x+r,y-r*.4);g.lineTo(x+r,y+r*.4);g.closePath();g.moveTo(x-r*.5,y-r*.1);g.arc(x-r*.52,y-r*.08,r*.05,0,6.3)}
    else if(k=='glass'){g.moveTo(x-r*.7,y-r*.8);g.lineTo(x+r*.7,y-r*.8);g.lineTo(x,y+r*.05);g.closePath();g.moveTo(x,y+r*.05);g.lineTo(x,y+r*.8);g.moveTo(x-r*.4,y+r*.8);g.lineTo(x+r*.4,y+r*.8)}
    else if(k=='bolt'){g.moveTo(x+r*.2,y-r);g.lineTo(x-r*.5,y+r*.1);g.lineTo(x,y+r*.1);g.lineTo(x-r*.2,y+r);g.lineTo(x+r*.5,y-r*.15);g.lineTo(x,y-r*.15);g.closePath()}
    else if(k=='bowl'){g.moveTo(x-r*.9,y);g.lineTo(x+r*.9,y);g.arc(x,y,r*.8,0,Math.PI);for(const q of[-.4,0,.4])(g.moveTo(x+q*r,y-r*.25),g.quadraticCurveTo(x+(q+.25)*r,y-r*.55,x+q*r,y-r*.9))}
    else{g.ellipse(x-r*.3,y+r*.6,r*.32,r*.24,-.3,0,6.3);g.moveTo(x,y+r*.5);g.lineTo(x,y-r*.9);g.quadraticCurveTo(x+r*.7,y-r*.6,x+r*.5,y)}
    g.stroke()})}
  const panel=(g,x,y,w,h,c)=>{g.fillStyle='#0b0d14';g.fillRect(x,y,w,h);tube(g,c,5,()=>{g.beginPath();g.roundRect(x+17,y+17,w-34,h-34,18);g.stroke()})};
  const FN='"Zen Kaku Gothic New","Hiragino Sans","Yu Gothic","Noto Sans CJK JP",sans-serif';
  function init(){if(mats)return;
    const at=canvasTex(2048,1536,g=>{g.textAlign='center';g.textBaseline='middle';
      WIDE.forEach(([t,c,c2,k],i)=>{const x=i%4*512,y=(i/4|0)*256;g.save();g.beginPath();g.rect(x,y,512,256);g.clip();panel(g,x,y,512,256,c2);icon(g,k,x+82,y+128,44,c2,6);g.font=`900 ${Math.min(104,370/t.length*1.04)|0}px ${FN}`;tube(g,c,6,()=>g.strokeText(t,x+302,y+134,356));g.restore()});
      TALL.forEach(([t,c,c2],i)=>{const x=i*128,y=1024;g.save();g.beginPath();g.rect(x,y,128,512);g.clip();panel(g,x,y,128,512,c2);const n=[...t].filter(q=>q!=' '),q=Math.min(86,440/n.length);g.font=`900 ${q*.94|0}px ${FN}`;n.forEach((s,j)=>tube(g,c,4.5,()=>g.strokeText(s,x+64,y+256+(j-(n.length-1)/2)*q)));g.restore()})});
    mats=[0,1,2,3].map(()=>new THREE.MeshBasicMaterial({map:at}));halo=new THREE.MeshBasicMaterial({map:W.glow,vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});edge=new THREE.MeshBasicMaterial({vertexColors:true});
    /* 大型ビジョン: 4つの映像が順に切り替わる */
    const sc=canvasTex(2048,512,g=>{const P=[['#1a2a6c','#b21f1f','#fdbb2d'],['#00416a','#00d2ff','#e4ffe0'],['#42047e','#ff0f7b','#f89b29'],['#0b3d2e','#1fd17a','#fff275']],N=[['峰港タワー','展望台 営業中'],['湾岸線','夜景クルーズ'],['銀幕座','今夜 初演'],['機関車展','入場無料']];P.forEach((p,i)=>{const x=i*512,k=g.createLinearGradient(x,0,x+512,512);p.forEach((c,j)=>k.addColorStop(j/2,c));g.fillStyle=k;g.fillRect(x,0,512,512);const r=rng(i+3);for(let j=0;j<26;j++){g.fillStyle=`rgba(255,255,255,${.06+r()*.16})`;g.beginPath();g.arc(x+r()*512,r()*512,8+r()*70,0,7);g.save();g.restore();g.fill()}g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#000';g.shadowBlur=18;g.font=`900 88px ${FN}`;g.fillText(N[i][0],x+256,210,460);g.font=`700 52px ${FN}`;g.fillText(N[i][1],x+256,330,440);g.shadowBlur=0});for(let y=0;y<512;y+=4){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,y,2048,1)}},1);sc.repeat.set(1,1);screen=new THREE.MeshBasicMaterial({map:sc})}
  class Q{constructor(){this.p=[];this.u=[];this.c=[]}
    quad(m,w,h,[u0,v0,u1,v1],col){const P=[[-w/2,-h/2,u0,v0],[w/2,-h/2,u1,v0],[w/2,h/2,u1,v1],[-w/2,h/2,u0,v1]];for(const i of[0,1,2,0,2,3]){const[x,y,u,v]=P[i],e=m.elements;this.p.push(e[0]*x+e[4]*y+e[12],e[1]*x+e[5]*y+e[13],e[2]*x+e[6]*y+e[14]);this.u.push(u,v);if(col)this.c.push(col.r,col.g,col.b)}}
    mesh(mat){if(!this.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));if(this.c.length)g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));return new THREE.Mesh(g,mat)}}
  const wideUV=i=>[i%4*.25+.002,1-((i/4|0)+1)/6+.002,i%4*.25+.248,1-(i/4|0)/6-.002],tallUV=i=>[i/16+.001,.002,(i+1)/16-.001,1/3-.002];
  function build(C,BL){init();const r=rng(777),pick=a=>a[r()*a.length|0],CH=new Map(),get=s=>{const k=chunkOf(s);return CH.get(k)||CH.set(k,{q:[0,1,2,3].map(()=>new Q()),h:new Q(),s:new Q(),e:new Geo(),s0:s}).get(k)},RY=a=>new M4().makeRotationY(a),Tz=z=>new M4().makeTranslation(0,0,z);let n=0;
    /* 表裏2面の看板。m=中心の行列 */
    const sign=(s,m,w,h,uv,c,two=true,th=.34)=>{const k=get(s),q=k.q[r()*4|0],col=new THREE.Color(c);C(s).B.at(m).box(w+.16,h+.16,th,0,0,0,'#23262b');for(const a of two?[0,Math.PI]:[0]){const f=m.clone().multiply(RY(a)).multiply(Tz(th/2+.03));q.quad(f,w,h,uv);k.h.quad(f.clone().multiply(Tz(.25)),w*2.1,h*(h>w?1.45:2.3),[0,0,1,1],col)}n++};
    for(const b of BL){const{s,d,w,l,h,nt}=b,side=d>0?-1:1,front=Math.abs(d)<64,face=d+side*(w/2);
      const F=(ds,dd,y,a)=>frame(s+ds,d+dd,railY(s)-.7+y).multiply(RY(a));
      if(front){/* 通りに突き出す縦看板 */
        if(h>16&&r()<.85){const i=r()*16|0,H=Math.min(8.4,h*.42),y=5.4+H/2+r()*Math.max(0,h-H-12)*.45;sign(s,F(-l/2+1.4,side*(w/2+H/8+.35),y,Math.PI),H/4,H,tallUV(i),TALL[i][1])}
        if(h>26&&r()<.5){const i=r()*16|0,H=7.6,y=6+H/2+r()*6;sign(s,F(l/2-1.6,side*(w/2+1.3),y,Math.PI),H/4,H,tallUV(i),TALL[i][1])}
        /* 壁面の横看板と大型ビジョン */
        if(h>30&&r()<.2){const k=get(s),z=Math.min(13,l*.5),y=h*.5,m=F(0,side*(w/2+.2),y,side*Math.PI/2);C(s).B.at(m).box(z+.7,z+.7,.4,0,0,0,'#1c1f23');k.s.quad(m.clone().multiply(Tz(.24)),z,z,[0,0,.25,1]);k.h.quad(m.clone().multiply(Tz(.6)),z*2.3,z*2.3,[0,0,1,1],new THREE.Color('#7fa8ff'))}
        else if(r()<.62){const i=r()*16|0,W2=Math.min(l*.62,12);sign(s,F((r()-.5)*l*.25,side*(w/2+.25),Math.min(h-3,6.2+r()*5),side*Math.PI/2),W2,W2/2,wideUV(i),WIDE[i][1],false)}}
      /* 屋上の広告塔 */
      if(r()<(front?.6:h>34?.34:.2)){const i=r()*16|0,W2=clamp(w*nt*.92,7,17),H=W2/2,a=front&&r()<.45?side*Math.PI/2:Math.PI,m=F(0,0,h+2.1+H/2,a);sign(s,m,W2,H,wideUV(i),WIDE[i][1]);const g=C(s).B.at(m);for(const x of[-.42,-.14,.14,.42])g.box(.16,2.4,.16,x*W2,-H/2-1.1,0,'#50575a').box(.1,H+2,.1,x*W2,-.8,-.3,'#50575a')}
      /* 建物の角を縁取る光の線 */
      if(h>38&&r()<(front?.4:.22)){const g=get(s).e.at(F(0,0,0,0)),c=pick(['#ff3d7f','#3dd6ff','#b45cff','#3dffa0','#ffb13d','#5a8bff']),o=.22;if(nt==1){for(const x of[1,-1])for(const z of[1,-1])g.box(.24,h-6,.24,x*(w/2+o),h/2+2,z*(l/2+o),c);for(const y of[h-.6])g.box(w+.9,.26,.26,0,y,l/2+o,c).box(w+.9,.26,.26,0,y,-l/2-o,c).box(.26,.26,l+.9,w/2+o,y,0,c).box(.26,.26,l+.9,-w/2-o,y,0,c)}else for(let q=0;q<3;q++){const k=[1,.8,.58][q],y=[b.a,h*.82,h][q]+.9;g.box(w*k+.9,.3,.3,0,y,l*k/2+.4,c).box(w*k+.9,.3,.3,0,y,-l*k/2-.4,c).box(.3,.3,l*k+.9,w*k/2+.4,y,0,c).box(.3,.3,l*k+.9,-w*k/2-.4,y,0,c)}}}
    for(const[,k]of CH){const g=C(k.s0).g;k.q.forEach((q,i)=>{const m=q.mesh(mats[i]);m&&g.add(m)});for(const[q,m]of[[k.s,screen],[k.h,halo]]){const x=q.mesh(m);if(x){x.renderOrder=m==halo?4:0;g.add(x)}}if(!k.e.empty)g.add(new THREE.Mesh(k.e.build(),edge))}
    W.neonCount=n;
    W.anim.push((t,dt,s0)=>{const N=W.night||0,day=.62,f=Math.sin(t*37)*Math.sin(t*23)>.82?.55:1,P=[1,.72+.28*Math.sin(t*2.1),t%2.4<1.75?1:.22,(Math.floor(t*3)%6<4?1:.45)*f];mats.forEach((m,i)=>m.color.setScalar(lerp(day,1.18*P[i],Math.min(1,N*1.6))));halo.opacity=N>.8?.5:N*.4;halo.visible=N>.05&&!GAME.low;edge.color.setScalar(lerp(.3,1.5+.3*Math.sin(t*1.3),Math.min(1,N*1.5)));
      const k=t/5,q=Math.floor(k),e=smooth(.88,1,k-q);screen.map.offset.x=((q+e)%4)*.25;screen.color.setScalar(lerp(.85,1.35,N))})}

  /* ───── 峰港タワーの夜の光 ───── 壁面全体の光の模様、塔頂の回る光線、色の変わる輪 */
  function towerShow(G,P,H){const p=[],u=[],n=64,D=H/60;for(let j=2;j<60;j++)for(let i=0;i<n;i++){const A=(a,b)=>{const q=P(a/n*48,b*D,1.016);p.push(...q);u.push(a/n,b/60)};A(i,j);A(i+1,j+1);A(i+1,j);A(i,j);A(i,j+1);A(i+1,j+1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,uniforms:{t:{value:0},N:{value:0},ff:{value:3000}},vertexShader:'varying vec2 u;varying float z;void main(){u=uv;vec4 q=modelViewMatrix*vec4(position,1.);z=-q.z;gl_Position=projectionMatrix*q;}',
      fragmentShader:`varying vec2 u;varying float z;uniform float t,N,ff;
      vec3 hsv(float h,float s,float v){vec3 k=abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.)-1.;return v*mix(vec3(1.),clamp(k,0.,1.),s);}
      float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec3 pat(float k,vec2 c,vec2 w){
        if(k<.5){float b=.5+.5*sin((w.x*4.+w.y*5.-t*.55)*6.2832);return hsv(w.x+w.y*1.6-t*.12,.9,.12+pow(b,2.5));}
        if(k<1.5){float a=fract(w.y*2.5-t*.45),q=pow(1.-a,5.)+.35*pow(a,9.);return mix(vec3(.1,.2,1.),vec3(1.,.75,.3),pow(1.-a,9.))*q*1.5+hsv(.62+.1*sin(t*.4),.8,.1);}
        if(k<2.5){float r=hs(vec2(floor(c.x/2.),3.)),y=fract(w.y+t*(.12+.22*r)+r*7.);return hsv(.5+.35*r+t*.03,.65,pow(1.-y,7.)*1.6)+vec3(1.)*step(y,.02)+vec3(.02,.03,.1);}
        if(k<3.5){float q=hs(c+floor(t*4.)*vec2(7.,3.)),e=step(.93,q);return vec3(1.,.93,.8)*e*1.3+hsv(w.y*.5+t*.07,.85,.2+.12*sin(w.y*20.-t*2.));}
        float b=floor(w.x*16.),h=.18+.75*abs(sin(t*(1.2+hs(vec2(b,1.))*2.)+b*2.4))*(.55+.45*sin(t*.7+b*.8));return hsv(.36-w.y*.42,.95,step(w.y,h)*1.1)+vec3(1.,.4,.8)*step(abs(w.y-h-.015),.008);}
      void main(){vec2 gr=vec2(96.,118.),c=floor(u*gr),f=fract(u*gr),w=(c+.5)/gr;float d=smoothstep(.0,.16,f.x)*smoothstep(1.,.84,f.x)*smoothstep(.0,.2,f.y)*smoothstep(1.,.7,f.y);float far=smoothstep(500.,1500.,z);d=mix(d,.62,far);
        float T=t/9.,k=mod(floor(T),5.),e=smoothstep(.86,1.,fract(T));vec3 q=mix(pat(k,c,w),pat(mod(k+1.,5.),c,w),e);gl_FragColor=vec4(q*d*N*1.5*(1.-.75*smoothstep(ff*.35,ff,z)),1.);}`}),me=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=3;G.add(me);
    /* 塔頂の回る光線 */
    const cg=new THREE.CylinderGeometry(30,1.3,760,20,12,true);cg.translate(0,380,0);const cp=cg.attributes.position,cc=[];for(let i=0;i<cp.count;i++){const k=Math.pow(1-cp.getY(i)/760,1.7);cc.push(k,k,k)}cg.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));
    const beams=[...Array(8)].map((_,i)=>{const b=new THREE.Mesh(cg,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false}));b.position.y=H+24;b.rotation.order='YXZ';b.frustumCulled=false;b.renderOrder=5;G.add(b);return b});
    /* 色の変わる輪と後光 */
    const rm=new THREE.MeshBasicMaterial({color:0xffffff}),rings=[[232,1.36],[241.6,1.36],[330,1.4],[337.6,1.4],[H+27,.9]].map(([y,k])=>{const q=Math.hypot(...[0,2].map(i=>P(0,Math.min(y,H),1)[i]))*k,r=new THREE.Mesh(new THREE.TorusGeometry(q,.55,6,48),rm.clone());r.rotation.x=Math.PI/2;r.position.y=y;G.add(r);return r});
    const au=sprite(W.glow,0xffffff,300,0,H+10,0,0);au.material.fog=false;const foot=sprite(W.glow,0xffffff,190,0,18,0,0);foot.material.fog=false;G.add(au,foot);
    W.anim.push((t,dt,s0)=>{if(!G.visible)return;const N=W.night||0,on=N>.1;W.twm.emissiveIntensity=N>.8?.3:N*.8;W.twm.color.setScalar(N>.8?.3:1-N*.4);me.visible=on;m.uniforms.t.value=t;m.uniforms.N.value=N>.8?1:N*1.1;m.uniforms.ff.value=GAME.scene.fog.far*1.15;beams.forEach((b,i)=>{b.visible=on&&!(GAME.low&&i%2);if(!b.visible)return;const up=i%2,a=i*Math.PI/4+t*(up?.32:-.21);b.rotation.set(up?.42+.2*Math.sin(t*.5+i):1.2+.22*Math.sin(t*.37+i),a,0);b.material.color.setHSL((i/8+t*.04)%1,.85,.6);b.material.opacity=.3*Math.min(1,N*1.1)*(.75+.25*Math.sin(t*1.7+i*2))});
      rings.forEach((r,i)=>{if(on)r.material.color.setHSL((t*.11+i*.17)%1,1,.62).multiplyScalar(1.3);else r.material.color.set(0xe9ecea)});au.visible=foot.visible=on;au.material.color.setHSL((t*.05)%1,.8,.6);au.material.opacity=.5*N;foot.material.color.setHSL((t*.05+.4)%1,.8,.6);foot.material.opacity=.4*N})}
  return{build,towerShow}})();
