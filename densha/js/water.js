'use strict';
/* ───────── 水面 ───────── さざ波の法線・空と岸の映り込み・水深による色と透け・岸辺の泡・早瀬の白波・太陽のきらめき */
const WU={t:{value:0},sd:{value:new THREE.Vector3(0,1,0)},sc:{value:new THREE.Color()},hor:{value:new THREE.Color()},top:{value:new THREE.Color()},amb:{value:1},glit:{value:1},wet:{value:0},
  fogC:{value:new THREE.Color()},fn:{value:10},ff:{value:1000},tN:{value:null},hl:{value:new THREE.Vector3()},hd:{value:new THREE.Vector3(0,0,1)},hi:{value:0}};
function waterNoise(){if(WU.tN.value)return;
  /* 継ぎ目のない波の高さ → rgb=法線, a=泡用のむら */
  const n=256,H=new Float32Array(n*n),A=new Float32Array(n*n),per=(x,y,f,s)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*u*(u*(u*6-15)+10),b=v*v*v*(v*(v*6-15)+10),h=(p,q)=>hash(((p%f)+f)%f+s*97,((q%f)+f)%f+s*31);return lerp(lerp(h(i,j),h(i+1,j),a),lerp(h(i,j+1),h(i+1,j+1),a),b)};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n;let h=0,a=.5;const wx=per(u*5,v*5,5,1)*.12,wy=per(u*5,v*5,5,2)*.12;for(const f of[6,12,24,48]){const q=per((u+wx)*f,(v+wy)*f,f,f);h+=a*(1-Math.abs(2*q-1));a*=.52}H[y*n+x]=h;
    let b=0;a=.5;for(const f of[8,16,32,64]){b+=a*per((u+wy)*f,(v+wx)*f,f,f+3);a*=.55}A[y*n+x]=b/.92}
  const D=new Uint8Array(n*n*4),g=(x,y)=>H[((y+n)%n)*n+(x+n)%n];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(g(x-1,y)-g(x+1,y))*5,dy=(g(x,y-1)-g(x,y+1))*5,l=Math.hypot(dx,dy,1),i=(y*n+x)*4;D[i]=127.5+127.5*dx/l;D[i+1]=127.5+127.5*dy/l;D[i+2]=127.5+127.5/l;D[i+3]=255*clamp(A[y*n+x],0,1)}
  const t=new THREE.DataTexture(D,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;WU.tN.value=t}
/* o: deep, shallow, bank(岸の映り込み色), flow(uv/秒), str(波の強さ), rapid(白波の量), clear(透明度) */
function mkWater(o){waterNoise();const C=c=>({value:new THREE.Color().setStyle(c,THREE.LinearSRGBColorSpace)});
  return new THREE.ShaderMaterial({transparent:true,uniforms:{...WU,deep:C(o.deep),shal:C(o.shallow),bank:C(o.bank),flow:{value:o.flow||0},str:{value:o.str||.5},rapid:{value:o.rapid||0},clear:{value:o.clear||.8},bankK:{value:o.bankK??1}},
  vertexShader:`attribute float depth;varying vec3 w;varying vec2 u;varying float dp,fz;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;u=uv;dp=depth;vec4 m=viewMatrix*p;fz=-m.z;gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying vec3 w;varying vec2 u;varying float dp,fz;uniform sampler2D tN;uniform float t,amb,glit,wet,fn,ff,flow,str,rapid,clear,bankK,hi;uniform vec3 sd,sc,hor,top,fogC,deep,shal,bank,hl,hd;
  void main(){
    float T=t;vec2 f=vec2(0.,flow*T);
    vec4 a=texture2D(tN,u*.55+f*.55+vec2(T*.008,0.)),b=texture2D(tN,u.yx*vec2(.93,1.07)*1.35+f.yx*1.5+vec2(0.,T*.02)),c=texture2D(tN,u*3.1+f*2.6-vec2(T*.03,T*.017)),l=texture2D(tN,u*.11+f*.12+vec2(T*.004));
    float far=smoothstep(30.,420.,fz);
    vec2 n=(a.xy-.5)*.9+(b.yx-.5)*.75+(c.xy-.5)*(.55+wet)*(1.-far)+(l.xy-.5)*.6;
    float S=str*mix(1.,.42,far)*smoothstep(0.,.5,dp+.15);
    vec3 N=normalize(vec3(n.x*S*1.7,1.,n.y*S*1.7)),V=normalize(cameraPosition-w);
    float nv=max(dot(N,V),0.),F=.02+.98*pow(1.-nv,5.);F=min(F,.92);
    vec3 R=reflect(-V,N);R.y=abs(R.y);
    vec3 sky=mix(hor,top,pow(smoothstep(0.,.62,R.y),.62));
    vec3 bk=bank*amb*(.75+.5*l.a);vec3 rf=mix(bk,sky,mix(1.,smoothstep(.10,.46,R.y+(a.a-.5)*.22),bankK));
    float dd=max(dp,0.);
    vec3 body=mix(shal,deep,1.-exp(-dd*1.05))*amb*(.9+.25*a.a);
    /* 太陽のきらめき */
    float rs=max(dot(R,sd),0.);vec3 sp=sc*glit*(pow(rs,420.)*3.2+pow(rs,50.)*.2);
    /* 白波: 流れ方向に伸びた筋を二重に重ねる */
    float s1=texture2D(tN,vec2(u.x*.9+.07*sin(u.y*1.7+T*.4),u.y*.21)+vec2(0.,flow*T*.34)).a,s2=texture2D(tN,vec2(u.x*1.9,u.y*.52)+vec2(.37,flow*T*.85)).a,s3=c.a;
    float zone=smoothstep(.44,.66,texture2D(tN,vec2(u.x*.12+.2,u.y*.07)).a+rapid*.12);
    float st=smoothstep(.56,.74,s1*.62+s2*.38+.05*zone)*smoothstep(.34,.6,s3*.55+s2*.45);
    float fo=st*zone*rapid*smoothstep(.1,.6,dp);
    float sh=(1.-smoothstep(.02,.42,dp+(s2-.5)*.4))*smoothstep(.40,.62,s3*.6+s1*.4+.06*sin(T*1.3+u.y*3.));
    fo=clamp(fo+sh*(.45+.4*rapid),0.,1.);
    vec3 co=mix(body,rf,F)+sp*(1.-fo);
    vec3 foam=mix(vec3(.93,.97,.98),hor+.25,.25)*amb*(.8+.28*s3);co=mix(co,foam,fo*.9);
    /* 前照灯 */
    vec3 L=w-hl;float ld=length(L);co+=vec3(1.,.9,.7)*hi*smoothstep(.95,.995,dot(L/ld,hd))*(.12+.5*fo+F*.3)*exp(-ld*.012);
    float al=mix(1.-clear,1.,1.-exp(-dd*1.5));al=max(al,max(F,fo));al*=smoothstep(-.02,.16,dp);
    co=mix(co,fogC,smoothstep(fn,ff,fz));
    gl_FragColor=vec4(co,al);}`})}
/* 線路座標で帯状の水面を張る。各頂点に水深を持たせる */
function waterStrip(a,b,st,Ds,Y,mat,uk,world){for(let c=chunkOf(a);c<=chunkOf(b);c++){const s0=Math.max(a,ROUTE.s0+c*CH),s1=Math.min(b,ROUTE.s0+(c+1)*CH);if(s1-s0<1)continue;const p=[],ix=[],uv=[],dp=[];let r=0;
    for(let s=s0;;s=Math.min(s1,s+st)){const D=Ds(s),m=D.length,y=Y(s);D.forEach((d,j)=>{pos(s,d,_p);p.push(_p.x,y,_p.z);world?uv.push(_p.x/uk,_p.z/uk):uv.push((d-(D.mid||0))/uk,s/uk);dp.push(y-gridY(s,d));if(r&&j){const v=(r-1)*m+j-1;ix.push(v,v+m,v+1,v+1,v+m,v+m+1)}});r++;if(s>=s1)break}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('depth',new THREE.Float32BufferAttribute(dp,1));g.setIndex(ix);g.computeBoundingSphere();const M=new THREE.Mesh(g,mat);M.renderOrder=1;W.chunks[c].g.add(M)}}
/* 岩の下流にできる泡の尾 */
function foamMark(s,d,y,w,l,ry=0){const c=W.chunks[chunkOf(s)];(c.foam||(c.foam=[])).push(frame(s,d,y).multiply(new M4().makeRotationY(ry)).multiply(new M4().makeScale(w,1,l)))}
function buildFoam(c,M){if(!c.foam)return;
  M.foam=M.foam||new THREE.MeshLambertMaterial({transparent:true,depthWrite:false,opacity:.85,map:canvasTex(128,256,(g,w,h)=>{const r=rng(12);const dot=(x,y,R,a)=>{const k=g.createRadialGradient(x,y,0,x,y,R);k.addColorStop(0,`rgba(255,255,255,${a})`);k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(x-R,y-R,2*R,2*R)};
    for(let i=0;i<60;i++){const a=Math.PI*(1+i/59);dot(64+Math.cos(a)*38+(r()-.5)*8,62+Math.sin(a)*34+(r()-.5)*8,6+r()*7,.4)}for(let i=0;i<260;i++){const t=Math.pow(r(),1.3),q=r()<.5?1:-1;dot(64+q*(36-16*t+(r()-.5)*(12+26*t)),62+t*180,2+r()*7*(1-t*.5),.34*(1-t))}for(let i=0;i<70;i++){const t=r();dot(64+(r()-.5)*44,80+t*140,2+r()*4,.26*(1-t))}})});
  const pl=M.foamG=M.foamG||new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),m=new THREE.InstancedMesh(pl,M.foam,c.foam.length);c.foam.forEach((q,i)=>m.setMatrixAt(i,q));m.renderOrder=2;c.g.add(m);c.foam=null}
/* 滝: 落ちる水の筋としぶき。pts=[中心点,半幅]の列 */
function waterfall(c,M,pts){
  M.fall=M.fall||(waterNoise(),new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,uniforms:{...WU},
    vertexShader:'varying vec2 u;varying float fz;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);fz=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader:`varying vec2 u;varying float fz;uniform sampler2D tN;uniform float t,amb,fn,ff;uniform vec3 fogC,hor;void main(){float x=u.x*2.-1.;float a=texture2D(tN,vec2(u.x*.55,u.y*.045-t*.42)).a,b=texture2D(tN,vec2(u.x*1.5+.3,u.y*.11-t*.75)).a,c=texture2D(tN,vec2(u.x*3.,u.y*.3-t*1.3)).a;float k=a*.45+b*.35+c*.3;float e=1.-smoothstep(.45,1.,abs(x)+(b-.5)*.7);vec3 co=mix(vec3(.55,.68,.72),vec3(.98,1.,1.),smoothstep(.38,.68,k))*mix(vec3(1.),hor+.2,.2)*amb;float al=e*smoothstep(.22,.6,k+.12);gl_FragColor=vec4(mix(co,fogC,smoothstep(fn,ff,fz)),al*.95);}`}));
  const p=[],uv=[],ix=[];let v=0;pts.forEach(([A,B],i)=>{if(i){const[a0,b0]=pts[i-1];v+=A.distanceTo(a0)}p.push(A.x,A.y,A.z,B.x,B.y,B.z);uv.push(0,-v,1,-v);if(i){const q=i*2;ix.push(q-2,q-1,q,q,q-1,q+1)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);const m=new THREE.Mesh(g,M.fall);m.renderOrder=3;c.g.add(m);
  const[A,B]=pts.at(-1);for(let i=0;i<5;i++){const q=sprite(W.puff,0xffffff,5+i%3*2,lerp(A.x,B.x,i/4),(A.y+B.y)/2+.8+i%2,lerp(A.z,B.z,i/4),.3,false);q.userData.mist=i;c.g.add(q);W.mist.push([chunkOf(W.chunks.indexOf(c)*CH+ROUTE.s0+1),q])}}
