import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { loadMine, MY } from './mine.js';
import { makeFX } from './fx.js';
import { makeHunt } from './treasure.js';

// ---------------------------------------------------------------- 基本
const $ = id => document.getElementById(id), { sin, cos, abs, min, max, PI, hypot, floor, random, exp } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'moss-pyramid-v1'; let save = { guide: true, picked: [], placed: [], hour: 14.5, mist: 45, sens: 100, quality: 0, sound: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
document.body.classList.toggle('touch', touch);
// 操作の案内: キーの形と絵だけで示す(読み上げ用の名前は付ける)
const svg = (d, w = 24) => `<svg viewBox="0 0 ${w} 24" width="${w}" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PIC = {
  walk: svg('<circle cx="13" cy="4" r="1.9" fill="currentColor"/><path d="M12.5 8l-1 6 3.5 3 .8 4.5M11.5 14l-1.6 4-3 3M12.5 8.3L8.6 10.4 8 14M12.8 8.6l2.4 3 3.2.8"/>'),
  look: svg('<path d="M2 12s3.8-6 10-6 10 6 10 6-3.800 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/>'),
  run: svg('<circle cx="16" cy="4" r="1.9" fill="currentColor"/><path d="M14 8l-3 5 4 2.500-1 5.500M11 13l-2 3.500H5M14 8l-4-.5-2.500 3M14.300 8.500l2.200 3h3.500M2 8h3M1 12h3"/>'),
  jump: svg('<path d="M12 16V4M7 9l5-5 5 5M4 21h16"/>'),
  climb: svg('<path d="M4 2v20M4 7h4M4 12h4M4 17h4" /><circle cx="14" cy="6.500" r="1.800" fill="currentColor"/><path d="M8.500 5.500l3.500 4.500 3.500 1.500.500 4.500-3 1-3.500-1M13 17l1 4.500M20.500 12V4M18.500 6l2-2 2 2"/>'),
  flower: svg('<g fill="currentColor" stroke="none"><circle cx="12" cy="4.600" r="2.700"/><circle cx="16.300" cy="7.700" r="2.700"/><circle cx="14.700" cy="12.600" r="2.700"/><circle cx="9.300" cy="12.600" r="2.700"/><circle cx="7.700" cy="7.700" r="2.700"/></g><circle cx="12" cy="9" r="2.100" fill="#f2b33d" stroke="none"/><path d="M12 15v7M12 20c2 0 4-1 4.500-3"/>'),
  drone: svg('<path d="M7 8l3 3M17 8l-3 3M7 17l3-3M17 17l-3-3"/><rect x="9.500" y="10.500" width="5" height="4" rx="1" fill="currentColor"/><ellipse cx="5.500" cy="6.800" rx="3.700" ry="1.500"/><ellipse cx="18.500" cy="6.800" rx="3.700" ry="1.500"/><ellipse cx="5.500" cy="18.200" rx="3.700" ry="1.500"/><ellipse cx="18.500" cy="18.200" rx="3.700" ry="1.500"/>'),
  lamp: svg('<path d="M8 7h8l1 10H7zM6.500 20.500h11M9 7V5h6v2M8.500 5a3.500 3 0 017 0"/><path d="M12 10c1.600 1.900 1.600 4.500 0 4.500s-1.600-2.600 0-4.500z" fill="#f2b33d" stroke="none"/>'),
  chest: svg('<path d="M3 11V9a4 4 0 014-4h10a4 4 0 014 4v2M3 11h18v8H3zM3 11h18"/><rect x="10" y="9.500" width="4" height="4.500" rx="1" fill="#f2b33d" stroke="none"/>'),
  menu: svg('<path d="M3 6h18M3 12h18M3 18h18"/><g fill="#141c10"><circle cx="8" cy="6" r="2.200"/><circle cx="16" cy="12" r="2.200"/><circle cx="10" cy="18" r="2.200"/></g>'),
  hide: svg('<path d="M2 12s3.800-6 10-6 10 6 10 6-3.800 6-10 6S2 12 2 12zM4 20L20 4"/>'),
  up: svg('<path d="M12 20V5M6 11l6-6 6 6"/>'), down: svg('<path d="M12 4v15M6 13l6 6 6-6"/>'),
  mouse: svg('<rect x="10" y="3" width="12" height="18" rx="6"/><path d="M16 3v6M5 9l-3 3 3 3M27 9l3 3-3 3"/>', 32), drag: svg('<path d="M9 12V5.500a1.500 1.500 0 013 0V11l5.500 1.200c1 .3 1.500 1 1.300 2L18 20h-7l-4-5.500c-.7-1.200 1-2.300 2-1.300z"/>'), stick: svg('<circle cx="12" cy="12" r="9.500"/><circle cx="12" cy="12" r="3.800" fill="currentColor"/>')
};
const cap = (t, code, c = '') => `<kbd class="${c}" data-k="${code}">${t}</kbd>`, HOLD = '<i class="hold"></i>';
const SHIFT = svg('<path d="M12 4l8 8h-4.500v7h-7v-7H4z"/>'), SPACE = svg('<path d="M3 10v5h34v-5"/>', 40);
const ROWS = [['歩く', `<span class="wasd">${cap('W', 'KeyW')}${cap('A', 'KeyA')}${cap('S', 'KeyS')}${cap('D', 'KeyD')}</span>`, PIC.walk], ['見回す', PIC.mouse, PIC.look], ['走る', cap(SHIFT, 'ShiftLeft', 'wide'), PIC.run], ['ジャンプ', cap(SPACE, 'Space', 'space'), PIC.jump], ['長押しで壁を登る', cap(SPACE, 'Space', 'space held'), PIC.climb], ['花を摘む、供える、調べる', cap('E', 'KeyE'), PIC.flower], ['ドローン', cap('F', 'KeyF'), PIC.drone, 'fly'], ['ランタン', cap('L', 'KeyL'), PIC.lamp, 'lamp'], ['宝の手帳', cap('T', 'KeyT'), PIC.chest], ['メニュー', cap('M', 'KeyM'), PIC.menu], ['表示を隠す', cap('H', 'KeyH'), PIC.hide]];
const FLY = [['上昇', cap(SPACE, 'Space', 'space'), PIC.up], ['下降', cap('C', 'KeyC'), PIC.down]], rows = r => r.map(([n, k, p, s]) => `<li role="img" aria-label="${n}" title="${n}"${s ? ` data-s="${s}"` : ''}>${k}<span>${p}</span></li>`).join('');
$('keys').innerHTML = touch ? `<li role="img" aria-label="左の丸で歩く">${PIC.stick}<span>${PIC.walk}</span></li><li role="img" aria-label="画面をなぞって見回す">${PIC.drag}<span>${PIC.look}</span></li>` : rows(ROWS); $('guide').innerHTML = rows(ROWS) + `<li class="sep"></li>` + rows(FLY); $('help').innerHTML = `<span class="marks">${$('keys').innerHTML}</span>`;

// 世界の寸法(Blenderのシーンと同じ。yが上、ピラミッドの正面は +z)
const TIERS = 6, TH = 2.9, TOP = TIERS * TH, BASE = 15, SET = 2, SW = 2.2, Z0 = 18.4, Z1 = 5.2, ALTAR = { z: 3.75, y: TOP + 1.5 }, EYE = 1.65;

// ---------------------------------------------------------------- データの読み込み
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
async function load() {
  const r = await fetch('scene.json'); if (!r.ok) throw Error('scene ' + r.status);
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; const p = min(99, n / 131950); $('bar').firstChild.style.width = p + '%'; $('go').textContent = `読み込み中 ${floor(p)}%`; }
  return JSON.parse(await new Blob(parts).text());
}

// ---------------------------------------------------------------- 質感(石・苔・葉)のシェーダ
function noiseTexture(N = 256) {              // 継ぎ目のない4種類のノイズを1枚に
  const d = new Uint8Array(N * N * 4), lat = (P, s) => { const a = new Float32Array(P * P); let x = s * 7919 + 13; for (let i = 0; i < a.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; a[i] = (x >> 8 & 65535) / 65535; } return a; };
  [[4, 6], [8, 5], [6, 4], [16, 4]].forEach(([p0, oct], c) => {
    const f = new Float32Array(N * N); let amp = 1, P = p0;
    for (let o = 0; o < oct && P <= N; o++, P *= 2, amp *= .56) {
      const L = lat(P, c * 10 + o + 1);
      for (let y = 0; y < N; y++) { const v = y * P / N, y0 = floor(v), fy = v - y0, wy = fy * fy * (3 - 2 * fy), a = y0 % P * P, b = (y0 + 1) % P * P; for (let x = 0; x < N; x++) { const u = x * P / N, x0 = floor(u), fx = u - x0, wx = fx * fx * (3 - 2 * fx), i = x0 % P, j = (x0 + 1) % P; f[y * N + x] += amp * mix(mix(L[a + i], L[a + j], wx), mix(L[b + i], L[b + j], wx), wy); } }
    }
    let lo = 1e9, hi = -1e9; for (const q of f) { lo = min(lo, q); hi = max(hi, q); }
    for (let i = 0; i < f.length; i++) d[i * 4 + c] = 255 * (f[i] - lo) / (hi - lo);
  });
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const G = { uN: { value: noiseTexture() }, uT: { value: 0 }, uBack: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uWind: { value: calm ? .25 : 1 } };
const PART = {
  stone: `vec4 A=tri(vW*.055,N),B=tri(vW*.23,N),D=tri(vW*1.1,N);float side=1.-abs(N.y);
    float st=texture2D(uN,vec2((vW.x+vW.z)*.22,vW.y*.028)).g;
    vec3 c=vT.rgb*mix(.5,1.22,smoothstep(.25,.75,D.r));c=mix(c,vec3(.028,.030,.024),smoothstep(.50,.72,st)*.86*side);
    c=mix(c,vec3(.50,.51,.42),smoothstep(.66,.78,B.b)*.35);
    float f=N.y*.22+A.r*.62+D.g*.42,t=1.06-vT.a*.62;float m=smoothstep(t,t+.2,f);
    c=mix(c,mix(vec3(.020,.032,.008),vec3(.115,.145,.030),D.b),m);gH=D.r*.5+D.g*.35+m*(.2+D.b*.5);diffuseColor.rgb=c;`,
  relic: `vec4 B=tri(vW*.35,N),D=tri(vW*1.9,N);vec3 c=vT.rgb*mix(.25,1.5,smoothstep(.2,.8,D.r));c=mix(c,vec3(.17,.066,.022),smoothstep(.52,.75,B.g)*.4*step(.1,vT.r-vT.g));
    float m=smoothstep(.96,1.12,N.y*.3+B.r*.55+vT.a*.5);c=mix(c,vec3(.06,.08,.017),m);gH=D.r*.4+D.b*.3;diffuseColor.rgb=c;`,
  veg: `vec3 c=vT.rgb;if(vT.a>.5){float q=texture2D(uN,vec2((vW.x+vW.z)*.9,vW.y*.22)).r;vec4 B=tri(vW*.3,N);c*=mix(.4,1.5,q);c=mix(c,vec3(.04,.06,.013),smoothstep(.5,.68,B.r)*.8);gH=q;}
    else{c*=.82+.36*fract(sin(dot(floor(vI*3.),vec3(12.9,78.2,37.7)))*437.5);gLeaf=1.;}diffuseColor.rgb=c*1.15;`,
  ground: `vec4 A=tri(vW*.08,vec3(0,1,0)),B=tri(vW*.45,vec3(0,1,0)),D=tri(vW*1.7,vec3(0,1,0));vec3 so=mix(vec3(.022,.016,.011),vec3(.105,.072,.044),D.r),mo=mix(vec3(.020,.034,.008),vec3(.090,.120,.026),D.b);
    float m=smoothstep(.36,.56,A.r*.55+B.g*.45-vT.a*.28+.04);vec3 c=mix(so,mo,m);c*=1.-.35*vT.a*smoothstep(.5,.6,B.b);gH=D.r*.6+D.g*.5;diffuseColor.rgb=c;`,
  prop: `vec4 B=tri(vW*.5,N),D=tri(vW*2.7,N),E=tri(vW*vec3(7.,.8,7.),N);vec3 c=vT.rgb*mix(.45,1.4,D.r)*mix(.75,1.15,B.g)*mix(.7,1.2,E.g);gH=D.r*.5+E.g*.5;diffuseColor.rgb=c;`,
  crystal: `vec3 V=normalize(vW-cameraPosition);float f=pow(1.-abs(dot(N,V)),2.);diffuseColor.rgb=vT.rgb;gGlow=.10+.40*f+.18*pow(.5+.5*sin(uT2*.8+vW.x*1.3+vW.z),4.);`,
  rock: `vec4 A=tri(vW*.07,N),B=tri(vW*.33,N),D=tri(vW*1.25,N);vec3 c=vT.rgb*mix(.38,1.5,D.r)*mix(.65,1.25,B.g);float y=vW.y+60.+(A.r-.5)*1.1,sm=smoothstep(.70,.86,y)*(1.-smoothstep(1.55,1.72,y));
    float zone=max(smoothstep(-9.,-15.,vW.x),.75*smoothstep(.52,.62,A.g));c=mix(c,vec3(.016,.016,.019)*(1.+2.*D.b)+vec3(.30,.33,.40)*pow(D.g,9.)*1.6,sm*zone*(1.-abs(N.y)*.7));
    float fl=smoothstep(.5,.85,N.y);c=mix(c,mix(vec3(.060,.038,.022),vec3(.26,.185,.105),D.g)*mix(.7,1.15,B.r),fl*.85);gAO=vT.a;gH=D.r*.6+D.g*.45+B.g*.8;diffuseColor.rgb=c;`,
  felt: `vec4 D=tri(vO*3.,N),E=tri(vO*9.,N);diffuseColor.rgb=vT.rgb*mix(.55,1.35,D.r)*mix(.6,1.3,E.g);gH=E.g*.35;`,
  plain: `diffuseColor.rgb=vT.rgb;`
};
function material(kind, opt = {}) {
  const { sway = 0, bump = .03, gloss, ...o } = opt, M = gloss ? new THREE.MeshStandardMaterial({ roughness: .12, metalness: 0, ...o }) : new THREE.MeshLambertMaterial(o);
  M.onBeforeCompile = s => {
    Object.assign(s.uniforms, G); s.uniforms.uT2 = G.uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 tint;varying vec4 vT;varying vec3 vW,vWN,vO,vI;uniform float uT,uWind;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vT=vec4(tint.rgb*tint.rgb,tint.a);mat4 wm=modelMatrix;
      #ifdef USE_INSTANCING
      wm=modelMatrix*instanceMatrix;
      #endif
      vO=position;vI=wm[3].xyz;vec3 w0=(wm*vec4(transformed,1.)).xyz;
      ${sway ? `float k=(1.-tint.a)*uWind*${sway.toFixed(3)};vec3 sw=k*vec3(sin(uT*1.1+w0.x*.45+w0.y*.3)+.45*sin(uT*3.1+w0.z*2.1+w0.x*1.7),.5*sin(uT*2.3+w0.x*1.3+w0.z),cos(uT*.9+w0.z*.5)+.4*sin(uT*3.7+w0.y*2.+w0.x));transformed+=(transpose(mat3(wm))*sw)/dot(wm[0].xyz,wm[0].xyz);w0+=sw;` : ''}
      vW=w0;vWN=normalize(mat3(wm)*normal);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uN;uniform vec3 uBack,uSun;uniform float uT2;varying vec4 vT;varying vec3 vW,vWN,vO,vI;
      vec4 tri(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return texture2D(uN,p.zy)*w.x+texture2D(uN,p.xz)*w.y+texture2D(uN,p.xy)*w.z;}`)
      .replace('#include <color_fragment>', `vec3 N=normalize(vWN);float gH=0.,gLeaf=0.,gAO=1.,gGlow=0.;{${PART[kind]}}`)
      .replace('#include <normal_fragment_maps>', bump ? `{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float fade=1.-smoothstep(12.,45.,length(vViewPosition));vec3 r1=cross(dy,normal),r2=cross(normal,dx);float de=dot(dx,r1);vec3 g=sign(de)*(dFdx(gH)*r1+dFdy(gH)*r2)*${bump.toFixed(3)}*fade;normal=normalize(abs(de)*normal+g);}` : '')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {vec3 a=abs(vW-vec3(0.,${(TOP + 1.6).toFixed(2)},-.5));float room=(1.-smoothstep(3.0,3.5,a.x))*(1.-smoothstep(1.5,2.3,a.z))*(1.-smoothstep(1.8,2.1,a.y));
      float low=mix(.60,1.,smoothstep(-1.,9.,vW.y));reflectedLight.indirectDiffuse*=low*mix(1.,.10,room)*gAO;reflectedLight.directDiffuse*=mix(.30,1.,gAO);reflectedLight.indirectDiffuse+=diffuseColor.rgb*gGlow;
      if(gLeaf>.5){vec3 V=normalize(vW-cameraPosition);reflectedLight.indirectDiffuse+=diffuseColor.rgb*uBack*(.10+.9*pow(max(dot(V,uSun),0.),5.))*low;}}`);
  };
  M.customProgramCacheKey = () => kind + sway + bump + !!gloss; return M;
}
const MAT = {
  stone: material('stone', { bump: .05 }), relic: material('relic', { bump: .02, side: THREE.DoubleSide }), ground: material('ground', { bump: .07 }), felt: material('felt', { bump: .012 }),
  veg: material('veg', { bump: 0, sway: .022, side: THREE.DoubleSide }), still: material('veg', { bump: .03, side: THREE.DoubleSide }), fuzz: material('plain', { bump: 0, side: THREE.DoubleSide }),
  flower: material('plain', { bump: 0, side: THREE.DoubleSide }), gloss: material('plain', { bump: 0, gloss: 1 }), glass: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.75, .62) })
};

// ---------------------------------------------------------------- 描画の土台
const cv = $('view'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .08, 600); cam.rotation.order = 'YXZ'; S.fog = new THREE.FogExp2(0x889999, .012); S.add(cam);
const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x333322, 1), lamp = new THREE.PointLight(0xffc27a, 0, 18, 1.6), fire = new THREE.PointLight(0xffa860, 0, 8, 1.5);
sun.castShadow = true; sun.shadow.autoUpdate = false; sun.shadow.normalBias = .07; sun.shadow.bias = -.0004; Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 1, far: 190 });
S.add(sun, sun.target, hemi, lamp, fire);
let Q = 2, scale = 1; const LV = { 1: { r: .9, s: 1024, d: .62, f: .25 }, 2: { r: 1.25, s: 2048, d: 1, f: .6 }, 3: { r: 2, s: 4096, d: 1.5, f: 1 } };
const size = () => { const w = innerWidth, h = innerHeight; R.setPixelRatio(min(devicePixelRatio || 1, LV[Q].r) * scale); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
function setQ(q) { Q = q; scale = 1; sun.shadow.mapSize.set(LV[q].s, LV[q].s); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } size(); dirty = shadowDirty = true; }
let dirty = true, shadowDirty = true;

// 空
const skyU = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, cl: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: G.uSun, night: { value: 0 }, uN: G.uN, uT: G.uT };
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 zen,hor,cl,sunC,sunD;uniform float night,uT;uniform sampler2D uN;
  void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(hor,zen,pow(h,.55));float s=max(dot(v,sunD),0.);
  vec2 p=v.xz/(h+.12);float n=texture2D(uN,p*.055+uT*.0006).r*.65+texture2D(uN,p*.19+uT*.0011).g*.35;float k=smoothstep(.44,.68,n)*smoothstep(.02,.22,h);
  vec2 q=floor(v.xz/(abs(v.y)+.6)*210.);float st=step(.9975,fract(sin(dot(q,vec2(12.98,78.23)))*43758.5))*night*smoothstep(.05,.3,h);c+=st*(1.-k)*.8;
  c=mix(c,cl,k*.85);c+=sunC*(pow(s,900.)*8.*(1.-k*.7)+pow(s,14.)*.22);c=mix(hor,c,smoothstep(-.02,.20,v.y));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` })); sky.renderOrder = -1; sky.frustumCulled = false; S.add(sky);

// 遠くの樹海(霧の中の影)
const farU = { fogC: { value: new THREE.Color() }, tree: { value: new THREE.Color() }, uN: G.uN };
for (const [r, hh, k] of [[125, 30, .30], [98, 23, .55]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hh + 12, 64, 1, true), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, uniforms: { ...farU, k: { value: k }, hh: { value: hh } }, vertexShader: 'varying vec2 u;varying float y;void main(){u=uv;y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;varying float y;uniform vec3 fogC,tree;uniform float k,hh;uniform sampler2D uN;void main(){float h=y+(hh+12.)*.5;float n=texture2D(uN,vec2(u.x*2.,k)).r*.7+texture2D(uN,vec2(u.x*9.,k+.3)).g*.3;float top=hh*(.62+.7*n);float a=1.-smoothstep(top-.5,top+.2,h);if(a<.02)discard;float d=texture2D(uN,vec2(u.x*14.,h*.05)).g;gl_FragColor=vec4(mix(fogC,tree*(.5+d),k*smoothstep(0.,16.,h)),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` })); m.position.y = hh / 2; m.frustumCulled = false; m.renderOrder = -.5; S.add(m); }

// 時刻ごとの光  [時, 太陽光, 強さ, 空の光, 強さ, 霧, 天頂, 雲, 露出]
const KF = [[0, '#8fb0ff', .55, '#5f7fb4', .62, '#0d1720', '#050b18', '#141d2b', 1.15], [4.6, '#8fb0ff', .5, '#5f7fb4', .62, '#121d27', '#081122', '#1b2634', 1.15], [5.9, '#ffb27a', 1.1, '#9fb0c4', .9, '#6f7a80', '#31507c', '#c99a8a', 1.1], [7.5, '#ffd3a0', 2.9, '#c4d8de', 1.35, '#93a7a4', '#3d74ae', '#f5e2cf', 1.02], [11, '#fff2dc', 4.0, '#cfe2e4', 1.6, '#90a6a2', '#3f72a6', '#ffffff', 1], [14.5, '#ffedcc', 3.9, '#cfe2e4', 1.55, '#8ba09a', '#44739c', '#fbfbf6', 1], [16.8, '#ffc88a', 3.3, '#cdd3cc', 1.3, '#a39c86', '#3f6a9c', '#ffe0ba', 1.02], [18, '#ff8a48', 1.9, '#b79aa0', 1.0, '#8a6658', '#33406e', '#f08c66', 1.08], [19, '#a08cc0', .5, '#7280b0', .75, '#2c3046', '#141c3a', '#4c4258', 1.15], [20.3, '#8fb0ff', .55, '#5f7fb4', .62, '#0f1923', '#060c1a', '#172130', 1.15], [24, '#8fb0ff', .55, '#5f7fb4', .62, '#0d1720', '#050b18', '#141d2b', 1.15]];
const c1 = new THREE.Color(), c2 = new THREE.Color(); let night = 0;
function setSky() {
  if (P.mine) { hemi.color.set('#5a6f94'); hemi.groundColor.set('#5a3a20'); hemi.intensity = .62; S.fog.color.set('#0b0d12'); S.fog.density = .030 + .00025 * save.mist; R.toneMappingExposure = 1.35; R.setClearColor(0x0b0d12); night = 0; return; }
  const h = save.hour; let i = 1; while (KF[i][0] < h && i < KF.length - 1) i++; const a = KF[i - 1], b = KF[i], t = clamp((h - a[0]) / (b[0] - a[0])), C = k => c1.set(a[k]).lerp(c2.set(b[k]), t), n = k => mix(a[k], b[k], t);
  const day = h > 5.4 && h < 18.7, th = (h - 6) / 12 * PI; G.uSun.value.set(...(day ? [cos(th), max(.07, sin(th) * 1.0), .58] : [.45, .75, .55])).normalize();
  sun.color.copy(C(1)); sun.intensity = n(2) * (day ? ss(5.4, 6.1, h) * (1 - ss(18.1, 18.7, h)) : 1) + .02; hemi.color.copy(C(3)); hemi.intensity = n(4) * mix(1.75, 2.7, day ? 0 : 1); hemi.groundColor.set('#4b4f30').multiplyScalar(.75);
  G.uBack.value.copy(sun.color).multiplyScalar(sun.intensity * .42); S.fog.color.copy(C(5)); skyU.hor.value.copy(S.fog.color); farU.fogC.value.copy(S.fog.color); farU.tree.value.set('#4d6b33').multiplyScalar(day ? .25 + .2 * n(2) / 4 : .05); skyU.zen.value.copy(C(6)); skyU.cl.value.copy(C(7)); skyU.sunC.value.copy(sun.color).multiplyScalar(day ? 1 : .35);
  S.fog.density = .002 + .00022 * save.mist + (day ? 0 : .003); R.toneMappingExposure = n(8) * (day ? 1.14 : 1.65); night = h < 12 ? 1 - ss(4.8, 6.2, h) : ss(18.2, 19.8, h); skyU.night.value = night; shadowDirty = true;
}

// ---------------------------------------------------------------- 組み立て
const REC = await load().catch(e => { $('go').textContent = '読み込めませんでした。再読み込みしてください'; throw e; });
const geo = {}, lib = {}, groups = []; let TER, WORLD; const plush = new THREE.Group(), fuzz = [];
function geometry(r) {
  const g = new THREE.BufferGeometry(), q = new Uint16Array(bytes(r.pos)), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = q[i] * r.sc[i % 3] + r.lo[i % 3];
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const n4 = new Int8Array(bytes(r.nrm)), n = new Int8Array(r.nv * 3); for (let i = 0; i < r.nv; i++) { n[i * 3] = n4[i * 4]; n[i * 3 + 1] = n4[i * 4 + 1]; n[i * 3 + 2] = n4[i * 4 + 2]; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(bytes(r.col)), 4, true));
  g.setIndex(new THREE.BufferAttribute(r.nv < 65536 ? new Uint16Array(bytes(r.idx)) : new Uint32Array(bytes(r.idx)), 1)); g.computeBoundingSphere(); return g;
}
// 植物ごとの表示距離  [詳細の境目…, 最大]
const DIST = { Trees: [12, 33, 400], IvyPatches: [11, 75], HangingVines: [11, 75], Bushes: [8, 55], Ferns: [7, 42], Palms: [10, 62], Grass: [8, 28], Litter: [15], Overhang: [22, 60], Rocks: [60] };
for (const r of REC) {
  if (r.type === 'mesh') {
    const g = geo[r.name] = geometry(r);
    if (r.asset) { ((lib[r.asset] ??= [])[r.variant] ??= [])[r.lod] = g; if (r.kind === 'stone') lib[r.asset].stone = 1; }
    else if (r.name !== 'Daisy') { const pl = r.name.startsWith('Plush'), m = new THREE.Mesh(g, r.kind === 'veg' ? MAT.still : MAT[r.kind]); m.castShadow = m.receiveShadow = true; (pl ? plush : S).add(m); }
  } else if (r.type === 'terrain') TER = { n: r.n, ext: r.ext, s: r.hs, h: new Int16Array(bytes(r.h)), w: new Uint8Array(bytes(r.w)) };
  else if (r.type === 'world') WORLD = r;
}
plush.position.set(...WORLD.plush); plush.rotation.y = WORLD.plushYaw; S.add(plush);
{ // 地面
  const n = TER.n, p = new Float32Array(n * n * 3), t = new Uint8Array(n * n * 4), ix = new Uint32Array((n - 1) ** 2 * 6); let k = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i; p[q * 3] = -TER.ext + i * 2 * TER.ext / (n - 1); p[q * 3 + 1] = TER.h[q] * TER.s; p[q * 3 + 2] = -TER.ext + j * 2 * TER.ext / (n - 1); t[q * 4 + 3] = TER.w[q]; if (i < n - 1 && j < n - 1) { ix.set([q, q + n, q + 1, q + 1, q + n, q + n + 1], k); k += 6; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('tint', new THREE.BufferAttribute(t, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); const m = new THREE.Mesh(g, MAT.ground); m.receiveShadow = true; S.add(m);
}
const ground = (x, z) => { const n = TER.n, k = (n - 1) / 2 / TER.ext, u = clamp((x + TER.ext) * k, 0, n - 1.001), v = clamp((z + TER.ext) * k, 0, n - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, q = j * n + i, h = TER.h; return TER.s * mix(mix(h[q], h[q + 1], a), mix(h[q + n], h[q + n + 1], a), b); };
const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), tp = new THREE.Vector3(), ts = new THREE.Vector3();
for (const r of REC) if (r.type === 'inst') {
  const a = new Int16Array(bytes(r.data)), n = r.n, fz = r.asset.startsWith('Fuzz'), M = new Float32Array(n * 16), sc = new Float32Array(n), vr = new Uint8Array(n), num = {};
  for (let i = 0; i < n; i++) { const o = i * 9, s = sc[i] = (a[o + 7] + 32500) * r.ss; vr[i] = a[o + 8]; num[vr[i]] = (num[vr[i]] || 0) + 1; tq.set(a[o + 3], a[o + 4], a[o + 5], a[o + 6]).normalize(); tp.set(a[o] * r.ps, a[o + 1] * r.ps, a[o + 2] * r.ps); tm.compose(tp, tq, ts.set(s, s, s)).toArray(M, i * 16); }
  if (fz) { const m = new THREE.InstancedMesh(lib[r.asset][0][0], MAT.fuzz, n); m.instanceMatrix.array.set(M); m.frustumCulled = false; m.receiveShadow = true; m.userData.n = n; plush.add(m); fuzz.push(m); continue; }
  const L = lib[r.asset], D = DIST[r.asset], meshes = L.map((lods, v) => lods.map((g, l) => { const m = new THREE.InstancedMesh(g, L.stone ? MAT.stone : MAT.veg, num[v] || 1); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !['Grass', 'Litter', 'Ferns', 'Rocks'].includes(r.asset); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); S.add(m); return m; }));
  groups.push({ name: r.asset, n, M, sc, vr, D, meshes, rad: L.map(v => v[0].boundingSphere.radius + v[0].boundingSphere.center.length()) });
}
// 見える範囲・距離に応じて植物を選び直す
const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere();
function select(all) {
  cam.updateMatrixWorld(); pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); const d = LV[Q].d, { x, y, z } = cam.position;
  for (const g of groups) {
    const { M, D, meshes } = g, far = D[D.length - 1] * (g.name === 'Trees' ? 1 : d), small = g.name === 'Grass' || g.name === 'Litter' || g.name === 'Ferns';
    for (const v of meshes) for (const m of v) m.count = 0;
    for (let i = 0; i < g.n; i++) {
      const o = i * 16, a = M[o + 12], b = M[o + 13], c = M[o + 14], e = hypot(a - x, b - y, c - z); if (e > far) continue; if (small && e > far * .55 && i % 5 < 2) continue;
      if (e > 12 || !all) { sp.center.set(a, b, c); sp.radius = g.rad[g.vr[i]] * g.sc[i] + 1.4 + e * .10; if (!(all && e < 46) && !fr.intersectsSphere(sp)) continue; }
      const L = meshes[g.vr[i]]; let l = 0, w = g.name === 'Trees' ? e / min(1.2, g.sc[i] + .25) : e; while (l < L.length - 1 && w > D[l] * d) l++;
      const m = L[l], A = m.instanceMatrix.array, k = m.count++ * 16; for (let j = 0; j < 16; j++) A[k + j] = M[o + j];
      if (small) { const f = 1 - ss(far * .75, far, e); for (let j = 0; j < 11; j++) A[k + j] *= f; }
    }
    for (const v of meshes) for (const m of v) { m.visible = m.count > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; }
  }
  const e = cam.position.distanceTo(plush.position); for (const m of fuzz) { m.visible = e < 13; m.count = floor(m.userData.n * LV[Q].f * (1 - .6 * ss(4, 12, e))); }
}

// ---------------------------------------------------------------- 当たり判定
let boxes = [], mineBoxes = []; const box = (x, z, hx, hz, y0, y1, yaw = 0) => boxes.push({ x, z, hx, hz, y0, y1, c: cos(yaw), s: sin(yaw) });
for (let i = 0; i < TIERS; i++) { const h = BASE - SET * i + .12; box(0, 0, h, h, -2, (i + 1) * TH + (i === TIERS - 1 ? .07 : 0)); }
box(0, ALTAR.z, 1.75, .88, TOP, TOP + .26); box(0, ALTAR.z, 1.6, .78, TOP, ALTAR.y); box(0, ALTAR.z, 1.1, .5, ALTAR.y, ALTAR.y + 1.3);
const T5 = TOP + 4.95; box(-2.28, 1.48, 1.48, .38, TOP, T5); box(2.28, 1.48, 1.48, .38, TOP, T5); box(0, 1.48, .8, .38, TOP + 2.55, T5); box(-3.53, -1, .38, 2.86, TOP, T5); box(3.53, -1, .38, 2.86, TOP, T5); box(0, -2.98, 3.9, .88, TOP, T5); box(0, -1, 3.9, 2.86, TOP + 3.4, T5);
for (const [, x, z, hx, hz, yaw, a, b] of WORLD.box) box(x, z, hx, hz, a, b, yaw);
const cells = new Map(); for (const c of WORLD.cyl) { const k = floor(c[0] / 4) + ',' + floor(c[1] / 4); (cells.get(k) || cells.set(k, []).get(k)).push(c); }
const ramp = (x, z) => { if (P.mine) return -999; const a = abs(x); if (a > 3.06 || z < Z1 - .1 || z > Z0 + .25) return -9; const h = clamp((Z0 - z) / (Z0 - Z1)) * TOP + .2; return a < SW ? min(h, TOP + .07) : h + .42; };
const RAD = .28, STEP = .5, TALL = 1.75;
const inside = (b, x, z, r) => { const dx = x - b.x, dy = -(z - b.z); return abs(b.c * dx + b.s * dy) < b.hx + r && abs(-b.s * dx + b.c * dy) < b.hz + r; };
function floorAt(x, z, y) { let f = P.mine ? MY + .05 : ground(x, z); const r = ramp(x, z); if (r <= y + .62) f = max(f, r); for (const b of P.mine ? mineBoxes : boxes) if (b.y1 <= y + STEP && b.y1 > f && inside(b, x, z, .1)) f = b.y1; return f; }
function wallAt(x, z, y) { const r = ramp(x, z); if (r > y + .62) return 1; for (const b of P.mine ? mineBoxes : boxes) if (b.y1 > y + STEP && b.y0 < y + TALL && inside(b, x, z, RAD)) return b.y0 > y + .6 ? 2 : 1; return 0; }
const ceilAt = (x, z, y) => { if (P.mine) return MY + (MINE.net(x, z) > 3 ? 4.2 : 2.9); let c = 1e9; for (const b of boxes) if (b.y0 > y + .9 && b.y0 < c && inside(b, x, z, RAD * .7)) c = b.y0; return c; };

// ---------------------------------------------------------------- 散策者
const P = { x: 19, y: 0, z: 42, vx: 0, vy: 0, vz: 0, yaw: .4843, pitch: .028, eye: 0, ground: true, fly: false, lamp: false, climb: false, mine: false }; P.y = ground(P.x, P.z); P.eye = P.y + 1.95;
const K = {}, stick = { x: 0, y: 0 }; let playing = false, jumpHeld = false, downHeld = false, bob = 0, stepAcc = 0, fov = 50;
function move(dt) {
  const run = K.ShiftLeft || K.ShiftRight; let f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - stick.y, r = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + stick.x;
  const l = hypot(f, r); if (l > 1) { f /= l; r /= l; } const up = K.Space || jumpHeld, sy = sin(P.yaw), cy = cos(P.yaw);
  if (P.fly) {
    const v = run ? 20 : 8, cp = cos(P.pitch), a = 1 - exp(-dt * 4), dy = (up ? 1 : 0) - (K.KeyC || K.ControlLeft || downHeld ? 1 : 0);
    P.vx += ((-sy * f * cp + cy * r) * v - P.vx) * a; P.vz += ((-cy * f * cp - sy * r) * v - P.vz) * a; P.vy += ((sin(P.pitch) * f + dy) * v - P.vy) * a; P.x = clamp(P.x + P.vx * dt, -80, 80); P.z = clamp(P.z + P.vz * dt, -80, 80); P.y = clamp(P.y + P.vy * dt, ground(P.x, P.z) - .9, 70); P.eye = P.y + EYE; return;
  }
  const sl = P.ground && ramp(P.x, P.z) > -1 ? .82 : 1, v = (run || hypot(stick.x, stick.y) > .97 ? 5.6 : 2.9) * sl, a = 1 - exp(-dt * (P.ground ? 11 : 2.5)); P.vx += ((-sy * f + cy * r) * v - P.vx) * a; P.vz += ((-cy * f - sy * r) * v - P.vz) * a;
  let hit = false; const stuck = wallAt(P.x, P.z, P.y) === 1; const nx = P.x + P.vx * dt, nz = P.z + P.vz * dt;
  if (stuck || !wallAt(nx, P.z, P.y)) P.x = nx; else { hit = wallAt(nx, P.z, P.y) === 1; P.vx = 0; }
  if (stuck || !wallAt(P.x, nz, P.y)) P.z = nz; else { hit = hit || wallAt(P.x, nz, P.y) === 1; P.vz = 0; }
  if (P.mine) { MINE.keep(P); hunt.push(P); } else if (P.y < 8) { const i = floor(P.x / 4), j = floor(P.z / 4); for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) for (const c of cells.get((i + q) + ',' + (j + w)) || []) { const dx = P.x - c[0], dz = P.z - c[1], d = hypot(dx, dz), m = c[2] + RAD; if (d < m && d > .001) { P.x = c[0] + dx / d * m; P.z = c[1] + dz / d * m; } } }
  const far = hypot(P.x, P.z); if (far > 60 && !P.mine) { P.x *= 60 / far; P.z *= 60 / far; if (l > .1) say('密林の奥', 'この先は木々が深く、進めそうにありません。'); }
  P.climb = hit && up && l > .1;
  if (P.climb) { P.vy = 2.3; P.ground = false; } else if (up && P.ground) { P.vy = 4.9; P.ground = false; }
  P.vy -= P.climb ? 0 : 13 * dt; P.vy = max(P.vy, -22); const fl = floorAt(P.x, P.z, P.y), ce = ceilAt(P.x, P.z, P.y); P.y += P.vy * dt; if (P.y + TALL > ce && P.vy > 0) { P.y = max(fl, ce - TALL); P.vy = 0; }
  if (P.y <= fl || (P.ground && P.vy <= 0 && P.y - fl < .45)) { if (!P.ground && P.vy < -4) footstep(1.6); P.y = fl; P.vy = 0; P.ground = true; } else P.ground = false;
  const sp = hypot(P.vx, P.vz); if (P.ground && sp > .4) { stepAcc += sp * dt; bob += sp * dt; if (stepAcc > (sp > 4 ? 1.5 : .82)) { stepAcc = 0; footstep(sp > 4 ? 1.1 : .7); } }
  if (P.climb) { stepAcc += dt; if (stepAcc > .42) { stepAcc = 0; footstep(.6); } }
  P.eye += (P.y + EYE - P.eye) * (1 - exp(-dt * (abs(P.y + EYE - P.eye) > 1 ? 25 : 13)));
}

// ---------------------------------------------------------------- 花、名所
const FL = [[17.0, 33.6, null, 'クレーンのそば'], [13.4, 24.4, null, '崩れた壁のそば'], [-23, 8, null, '西の森'], [3, -24.5, null, 'ピラミッドの裏手'], [12.05, -2, 2 * TH, '二段目の東'], [-6.0, 1.5, 5 * TH, '五段目の西'], [2.35, -1.2, TOP + .07, '神殿の中']];
const flowers = FL.map(([x, z, y, where], i) => { const g = new THREE.Group(), m = new THREE.Mesh(geo.Daisy, MAT.flower); m.castShadow = true; g.add(m); g.rotation.y = i * 1.3 + .4; S.add(g); return { g, m, x, z, y: y ?? ground(x, z) - .03, where, fly: [] }; });
const wingG = new THREE.BufferGeometry(); wingG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.015, .055, 0, -.05, .065, 0, .004, .04, 0, .042, 0, 0, .018], 3)); wingG.setIndex([0, 1, 2, 0, 2, 4, 4, 2, 3]);
const wingM = [0xf6f2d8, 0x8fd0e8].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
for (const f of flowers) for (let k = 0; k < 2; k++) { const b = new THREE.Group(), l = new THREE.Mesh(wingG, wingM[k]), r = new THREE.Mesh(wingG, wingM[k]); r.scale.x = -1; b.add(l, r); S.add(b); f.fly.push({ b, l, r, p: k * 3 + f.x }); }
function layout() {
  flowers.forEach((f, i) => { const pl = save.placed.indexOf(i), held = save.picked.includes(i); f.g.visible = pl >= 0 || !held; if (pl >= 0) { const s = pl - 3; f.g.position.set(s * .40 + (s > 0 ? .06 : 0), ALTAR.y - .02, ALTAR.z + .60 + .05 * (pl % 2)); f.g.scale.setScalar(.27 + .04 * (pl % 3)); f.g.rotation.y = s * .06; } else { f.g.position.set(f.x, f.y, f.z); f.g.scale.setScalar(.72); f.g.rotation.y = i * 1.3 + .4; } f.state = pl >= 0 ? 2 : held ? 1 : 0; });
  hud(); shadowDirty = true; drawMapBase();
}
function hud() {
  if (P.mine) { const b = document.createElement('b'), L = hunt.sense(P); b.textContent = hunt.H().got.length; $('count').replaceChildren('見つけた宝 ', b, ' / 8'); $('sense').hidden = false; [...$('sense').children].forEach((e, i) => e.classList.toggle('on', L * 5 > i + .02)); $('sense').setAttribute('aria-label', `宝の反応 ${Math.ceil(L * 5)} / 5`); return; }
  $('sense').hidden = true; const held = save.picked.length - save.placed.length, b = document.createElement('b'); b.textContent = save.placed.length; $('count').replaceChildren('供えた花 ', b, ' / 7'); if (held) $('count').append(document.createElement('br'), `手元に ${held}輪`);
}
function book() { $('hints').replaceChildren(...hunt.hints().map(h => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = h.got ? h.name : '？'; s.textContent = h.hint + (h.bury && !h.got ? ' 土に埋もれています。' : ''); li.className = h.got ? 'got' : ''; li.append(b, s); return li; })); $('bookEnd').textContent = hunt.H().final ? '黄金のイルカまで、すべて見つけました。' : hunt.H().got.length === 8 ? '灯りのない脇道の奥で、封印の扉が待っています。' : '八つそろうと、どこかの扉が開きます。宝が近いほど、音が速く、印が多く灯ります。'; }
function openBook(o) { if (o) { menu(false); book(); } $('book').hidden = !o; if (o && locked()) document.exitPointerLock(); if (!o) cv.focus(); }
const at = k => WORLD.places[k];
const PLACES = [
  [0, TOP, 4.2, 2.6, '頂上の祭壇', '苔に覆われたイルカの親子が、淡い光を放ちながら密林を見下ろしています。'], [0, TOP, -.5, 2.3, '神殿の中', 'ひんやりと暗い石の部屋。奥の床に、地下へ続く古い板の蓋があります。'],
  [at('MineCart_body')[0], 0, at('MineCart_body')[2], 3, '錆びたトロッコ', '石を運んでいたのでしょうか。今は草と蔦がいっぱいに積まれています。'], [at('Crane_base')[0], 0, at('Crane_base')[2], 3.6, '巻き上げクレーン', '木の腕と鉄の滑車。綱はまだ、空に向かって張られています。'],
  [at('Ruined_frame')[0], 0, at('Ruined_frame')[2], 2.8, '崩れた門', '二本の柱と梁だけが残っています。'], [0, 0, 19.5, 3, '大石段', '頂上まで四十六段。両脇の斜めの石も歩けます。'], [0, 0, -18, 5, 'ピラミッドの裏手', '石段はありません。壁に向かってジャンプを長押しすると、蔦を登れます。'], [WORLD.adit[0] + 1.8, 0, WORLD.adit[2], 3.4, '炭坑の入口', '線路が、苔むした岩山の中へ続いています。そのまま歩いて入れます。'],
  [0, MY, -8, 4, '炭坑の親子', 'ランタンのそばで、イルカの親子が線路を枕に休んでいます。'], [-24, MY, -30, 4.2, '切羽', '黒く光る石炭の層が、壁にそのまま残っています。'], [3, MY, -76, 11.5, '大採掘場', '木の柱が高い天井を支えています。かつて炭坑でいちばんにぎやかだった広間です。'], [-44, MY, -41, 5.5, '資材置き場', '樽と木箱が、使われないまま積まれています。'], [52, MY, -48, 7.5, '水晶の洞', '紫の結晶が、ランタンなしでも淡く光っています。'], [17.7, MY, -15.6, 3.2, '封印の扉', '輪の上に八つのくぼみがあります。宝を見つけるたびに、一つずつ灯るようです。'], [27, MY, -35, 8, '地底湖', '大空洞の底に、青く光る水がたまっています。'], [3, MY, -46, 4, '立坑', 'はるか上から光が差しています。籠に乗ると、神殿へ上がれます。']];
let sayT = 0, lastPlace = null; const say = (t, s, sec = 5) => { $('say').children[0].textContent = t; $('say').children[1].textContent = s; $('say').classList.add('on'); sayT = sec; };
let act = null, busy = false;
function look() {
  act = null; let best = 2.3; if (P.mine) { act = hunt.act(P); if (!act && hypot(P.x - 3, P.z + 46) < 2.3) act = ['籠で神殿へ上がる', () => jumpTo(['', 1.1, 'f', -1.5, PI - .5, 0])]; else if (P.z > 4.5) jumpTo(OUT); } else flowers.forEach((f, i) => { if (f.state === 0) { const d = hypot(f.x - P.x, (f.y - P.y) * .8, f.z - P.z); if (d < best) { best = d; act = ['花を摘む', () => { save.picked.push(i); store(); layout(); chime(i); say(`${f.where}の花`, save.picked.length < 7 ? `白い花を摘みました。残りは${7 - save.picked.length}輪です。` : '七輪そろいました。頂上の祭壇へ持っていきましょう。'); }]; } } });
  if (!P.mine && !P.fly && abs(P.x - WORLD.adit[0] + 1.4) < 1.5 && abs(P.z - WORLD.adit[2]) < 1.1 && P.y < 2) jumpTo(IN);
  const hd = hypot(P.x, P.z + 1.75); if (!P.mine && hd < 1.25 && (!act || hd < hypot(P.x - 2.35, P.z + 1.2)) && abs(P.y - TOP) < 1) act = ['地下へ降りる', () => jumpTo(['', 3, 'm', -43.2, 0, .06])];
  const near = !P.mine && abs(P.x) < 2.9 && abs(P.z - ALTAR.z) < 3.6 && P.y > TOP - 2.6 && P.y < TOP + 2;
  if (!act && near && save.placed.length === 7 && (big.t < 0 || big.t > 14)) act = ['もう一度咲かせる', startBloom];
  if (!act && save.picked.length > save.placed.length && abs(P.x) < 2.9 && abs(P.z - ALTAR.z) < 3.6 && P.y > TOP - 2.6 && P.y < TOP + 2) act = ['花を供える', () => { save.placed = [...save.picked]; store(); layout(); chime(8); if (save.placed.length === 7) { startBloom(); } else say('花を供えました', `祭壇の花は${save.placed.length}輪になりました。`); }];
  $('act').hidden = !act; if (act) $('act').textContent = act[0] + (touch ? '' : '(E)');
  const p = PLACES.find(q => hypot(q[0] - P.x, q[2] - P.z) < q[3] && abs(q[1] - P.y) < 2.6); if (p !== lastPlace) { lastPlace = p; if (p && !P.fly) say(p[4], p[5]); }
}
for (const [x, o] of [[-.35, .45], [-.9, .6], [-1.5, .8], [-2.2, 1]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.75), new THREE.MeshBasicMaterial({ color: 0x030303, transparent: o < 1, opacity: o, fog: false, side: THREE.DoubleSide, depthWrite: o === 1 })); m.position.set(WORLD.adit[0] + x, WORLD.adit[1] + 1.28, WORLD.adit[2]); m.rotation.y = PI / 2; S.add(m); }
const FXK = makeFX({ THREE, G, cam, calm }), big = FXK.bloom(plush), halo = new THREE.PointLight(0xffe7b0, 0, 11, 1.4), glowA = FXK.glow(plush, [geo.Plush_Parent, geo.Plush_Baby], new THREE.Vector3(-.1, .85, 0), 2.6, '#ffe9b4'); let glowB = null, gaze = 0; S.add(halo);
function startBloom() { big.start(); party = 16; gaze = calm ? 0 : 6; say('子イルカの花', '七輪の花に応えて、子イルカの頭に大きな白い花が咲きました。', 14); if (AC) { const t = AC.currentTime; tone(130, 262, t, 3.2, .05); tone(196, 392, t + .4, 3, .04); [0, 4, 7, 11, 12, 16, 19, 24].forEach((k, i) => tone(392 * 2 ** (k / 12), 392 * 2 ** (k / 12) * .998, t + 3 + i * .16, 2.6, .05, i / 4 - 1)); } }
const toward = (x, z, tx, tz) => Math.atan2(x - tx, z - tz);
const SPOTS = [['密林の入口', 19, null, 42, .4843, .03], ['大石段の下', 0, null, 21.8, 0, .42], ['祭壇の前', 2.2, 'f', 5.35, toward(2.2, 5.35, 0, 3.75), .10], ['神殿の中', 1.9, 'f', -1.3, toward(1.9, -1.3, -.6, 3), .02], ['トロッコ', 16.9, null, 36.2, toward(16.9, 36.2, 14.2, 38.2), -.12], ['クレーン', 16.2, null, 35.6, toward(16.2, 35.6, 19, 32.6), .32], ['裏手の森', 3, null, -20.5, PI + .25, .5], ['炭坑の入口', WORLD.adit[0] + 6, null, WORLD.adit[2], PI / 2, .02], ['地下の炭坑', .5, 'm', -2.6, .04, -.10], ['地底湖', 22.6, 'm', -35.2, toward(22.6, -35.2, 30, -36.8), -.10], ['水晶の洞', 46.4, 'm', -43.4, toward(46.4, -43.4, 53, -49), .06], ['大採掘場', 4.9, 'm', -65.5, toward(4.9, -65.5, 2, -77), .14], ['空から見る', 24, 'd', 27, toward(24, 27, 0, 0), -.16]];
const hunt = makeHunt({ THREE, G, MY, save, store, say, halo, calm, changed: () => { hud(); book(); }, tone: (a, b, d, l, g) => { if (AC) tone(a, b, AC.currentTime + d, l, g); }, thud: v => footstep(1.4 * v) });
const OUT = ['', WORLD.adit[0] + 2.8, null, WORLD.adit[2], -PI / 2, .02], IN = ['', 0, 'm', 2.9, 0, -.02]; let MINE = null, mineWait = null;
function setMode(m) { P.mine = m; W.visible = !m; MINE && (MINE.g.visible = m); sun.visible = fire.visible = !m; if (MINE) { for (const l of MINE.lights) l.visible = m; if (m) MINE.key.shadow.needsUpdate = true; } setSky(); if (!m) { layout(); dirty = shadowDirty = true; } else hud(); if (AC) echo.gain.setTargetAtTime(m ? .38 : 0, AC.currentTime, .3); $('hour').disabled = m; }
async function jumpTo([, x, m, z, yaw, pitch]) {
  if (busy) return; busy = true; $('fade').classList.add('on'); const wait = new Promise(r => setTimeout(r, 290)); if (m === 'm' && !MINE) { try { await (mineWait ??= prepMine()); } catch (e) { mineWait = null; busy = false; $('fade').classList.remove('on'); say('炭坑', '読み込めませんでした。もう一度お試しください。'); return; } } await wait;
  P.mine = m === 'm'; P.fly = m === 'd'; Object.assign(P, { x, z, yaw, pitch, vx: 0, vy: 0, vz: 0, ground: true }); P.y = m === 'm' ? MY + .05 : m === 'd' ? 23 : m === 'f' ? floorAt(x, z, TOP + .3) : ground(x, z); P.eye = P.y + EYE; gaze = 0; setMode(P.mine); dirty = shadowDirty = true; lastPlace = null; act = null; $('act').hidden = true; $('say').classList.remove('on'); sw(); drawMap(); setTimeout(() => { $('fade').classList.remove('on'); busy = false; }, 120);
}
async function prepMine() { const M = await loadMine({ THREE, geometry, material, MAT, G, cam }); for (const l of M.lights) l.visible = false; S.add(M.g); const bx = M.D.box.map(([, x, z, hx, hz, yaw, a, b]) => ({ x, z, hx, hz, y0: a + MY, y1: b + MY, c: cos(yaw), s: sin(yaw) })); const p = n => M.pair.children.find(q => q.name === n).geometry; glowB = FXK.glow(M.pair, [p('M_Parent'), p('M_Baby')], new THREE.Vector3(0, .8, 0), 2.5, '#ffdf9c'); hunt.setup(M, bx); mineBoxes = bx; MINE = M; hud(); }

// 火、蛍
const flame = new THREE.Mesh(new THREE.ConeGeometry(.10, .34, 10, 4, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: G.uT }, vertexShader: 'varying float h;uniform float uT;void main(){vec3 p=position;h=p.y/.34+.5;p.x+=sin(uT*9.+h*5.)*.02*h;p.z+=cos(uT*7.+h*6.)*.02*h;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'varying float h;void main(){gl_FragColor=vec4(mix(vec3(1.,.75,.3),vec3(1.,.25,.05),h)*1.4,(1.-h)*.85);}' }));
{ const pts = [[0, 0], [.16, 0], [.13, .08], [.09, .45], [.24, .62], [.26, .68], [.20, .66], [.02, .60]].map(p => new THREE.Vector2(...p)), g = new THREE.LatheGeometry(pts, 20), n = g.attributes.position.count, t = new Uint8Array(n * 4); for (let i = 0; i < n; i++) t.set([165, 157, 138, 60], i * 4); g.setAttribute('tint', new THREE.BufferAttribute(t, 4, true)); const m = new THREE.Mesh(g, MAT.stone); m.position.set(-2.3, TOP + .05, -1.2); m.receiveShadow = true; S.add(m); flame.position.set(-2.3, TOP + .88, -1.2); fire.position.set(-2.1, TOP + 1.15, -1.0); S.add(flame); }
const NF = 240, ffp = new Float32Array(NF * 3), ffs = new Float32Array(NF); for (let i = 0; i < NF; i++) ffs[i] = random() * 100; const ffg = new THREE.BufferGeometry(); ffg.setAttribute('position', new THREE.BufferAttribute(ffp, 3)); ffg.setAttribute('s', new THREE.BufferAttribute(ffs, 1));
const ffu = { uT: G.uT, a: { value: 0 }, px: { value: 1 } }, ff = new THREE.Points(ffg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: ffu, vertexShader: 'attribute float s;uniform float uT,px;varying float b;void main(){b=pow(.5+.5*sin(uT*(1.+fract(s)*1.2)+s),3.);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(px*.11/-m.z,1.5,34.);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float a;varying float b;void main(){float d=length(gl_PointCoord-.5)*2.;float g=exp(-d*d*9.)+.35*exp(-d*d*3.);gl_FragColor=vec4(vec3(.78,1.,.32)*g,g*b*a*smoothstep(1.,.7,d));}' })); ff.frustumCulled = false; S.add(ff);
const seeds = [...Array(NF)].map(() => [random() * 44 - 22, random(), random() * 44 - 22, random() * 6.3]); let party = 0;
function critters(t, dt) {
  party = max(0, party - dt); const gather = party > 0 ? ss(0, 2, party) : 0, vis = max(night, gather); ffu.a.value = vis; ff.visible = vis > .02 && !P.mine;
  if (ff.visible) { for (let i = 0; i < NF; i++) { const q = seeds[i], w = v => ((v % 44) + 66) % 44 - 22; let x = P.x + w(q[0] - P.x) + sin(t * .4 + q[3]) * .8, z = P.z + w(q[2] - P.z) + cos(t * .33 + q[3] * 2) * .8, y = (P.y > 3 ? P.y : ground(x, z)) + .3 + q[1] * 2.4 + sin(t * .7 + q[3] * 3) * .25; const a = t * .5 + i * 2.4, r = .9 + q[1] * 2.6; x = mix(x, cos(a) * r, gather); z = mix(z, ALTAR.z + sin(a) * r, gather); y = mix(y, ALTAR.y + .2 + (i % 40) * .055 + sin(a * 1.7) * .2, gather); ffp.set([x, y, z], i * 3); } ffg.attributes.position.needsUpdate = true; }
  for (const f of flowers) for (const b of f.fly) { const d = f.state === 0 && night < .5 && hypot(f.x - P.x, f.z - P.z) < 40; b.b.visible = d; if (!d) continue; const a = t * .8 + b.p; b.b.position.set(f.x + cos(a) * .45 + sin(a * 2.3) * .15, f.y + .65 + sin(a * 1.9) * .2, f.z + sin(a) * .45); b.b.rotation.y = -a; const k = sin(t * 17 + b.p) * .95; b.l.rotation.z = k; b.r.rotation.z = -k; }
  fire.intensity = 2.6 + sin(t * 11) * .25 + sin(t * 17.3) * .2; flame.rotation.y = t; lamp.intensity = P.lamp ? (P.mine ? 6 : 13) : 0;
  big.update(dt); const bo = big.boost(), n7 = save.placed.length / 7, hpx = R.domElement.height; glowA((.55 + .45 * n7) * (1 + .9 * bo) * mix(1, .8, night), hpx); glowB?.(.62, hpx);
  if (P.mine) { MINE.update(P, t, hpx); halo.color.set(0xffe7b0); halo.position.set(-.25, MY + 1.15, -8.2); halo.intensity = 1.5 + .2 * sin(t * 1.7); hunt.update(P, dt, t); } else { halo.color.set(0xffe7b0); halo.position.set(0, ALTAR.y + 1.3 + bo * .8, ALTAR.z + 1.3); halo.intensity = (1.8 + 1.4 * n7) * (1 + 1.1 * bo) + .3 * sin(t * 1.7); }
  if (gaze > 0) { gaze -= dt; const dx = plush.position.x - P.x, dz = plush.position.z - P.z, w = 1 - exp(-dt * 1.8); let ya = Math.atan2(-dx, -dz) - P.yaw; ya = Math.atan2(sin(ya), cos(ya)); P.yaw += ya * w; P.pitch += (Math.atan2(plush.position.y + 1.45 - P.eye, hypot(dx, dz)) - P.pitch) * w; }
}

// ---------------------------------------------------------------- 音(すべて合成)
let AC, echo, master, noiseB, windG, bugG, nextBird = 0;
function audio() {
  if (AC) { AC.resume(); return; } try { AC = new AudioContext(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = save.sound ? .8 : 0; master.connect(AC.destination); { echo = AC.createGain(); echo.gain.value = 0; const d = AC.createDelay(1), f = AC.createGain(), l = AC.createBiquadFilter(); d.delayTime.value = .19; f.gain.value = .46; l.type = 'lowpass'; l.frequency.value = 1900; master.connect(echo).connect(d).connect(l).connect(AC.destination); l.connect(f).connect(d); } noiseB = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
  const loop = (type, f, q, g) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = noiseB; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.value = g; s.connect(b).connect(a).connect(master); s.start(); return a; };
  windG = loop('lowpass', 420, .4, .05); bugG = loop('bandpass', 5200, 14, .02); const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 13; lg.gain.value = .012; l.connect(lg).connect(bugG.gain); l.start();
}
function tone(f0, f1, t, len, g, pan = 0, type = 'sine') { const o = AC.createOscillator(), a = AC.createGain(), p = AC.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + min(.02, len * .3)); a.gain.exponentialRampToValueAtTime(.0001, t + len); p.pan.value = pan; o.connect(a).connect(p).connect(master); o.start(t); o.stop(t + len + .05); }
function footstep(v) { if (!AC) return; const hard = P.y > 1.6, s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime; s.buffer = noiseB; b.type = 'bandpass'; b.frequency.value = (hard ? 900 : 420) * (.85 + random() * .3); b.Q.value = .9; g.gain.setValueAtTime(.16 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + (hard ? .09 : .17)); s.connect(b).connect(g).connect(master); s.start(t, random() * 2, .25); }
const chime = i => { if (AC) [0, 4, 7, 12].forEach((k, j) => tone(523 * 2 ** ((k + i % 5) / 12), 523 * 2 ** ((k + i % 5) / 12) * .999, AC.currentTime + j * .11, 1.3, .07)); };
function ambience(t) {
  if (!AC || t < nextBird) return; nextBird = t + 1 + random() * 4; if (P.mine) { windG.gain.setTargetAtTime(.035, AC.currentTime, 1.5); bugG.gain.setTargetAtTime(0, AC.currentTime, .4); const f = 900 + random() * 1100; tone(f, f * 1.7, AC.currentTime, .07, .05, random() * 1.6 - .8); if (random() < .18) tone(64, 38, AC.currentTime + .5, 1.6, .10, random() - .5); return; }
  windG.gain.setTargetAtTime(.04 + random() * .05 + max(0, P.y) * .0016, AC.currentTime, 1.6); bugG.gain.setTargetAtTime(.008 + night * .03, AC.currentTime, 1); if (night > .6) { if (random() < .4) tone(330, 250, AC.currentTime, .45, .03, random() * 2 - 1); return; }
  const f = 1500 + random() * 2300, n = 2 + floor(random() * 5), pan = random() * 1.8 - .9, g = .012 + random() * .022, u = random() < .5; for (let i = 0; i < n; i++) tone(f * (1 + i * .04), f * (u ? 1.35 : .72), AC.currentTime + i * (.11 + .03 * (i % 2)), .09, g, pan);
}

// ---------------------------------------------------------------- 地図
const mc = $('map'), mx = mc.getContext('2d'), base = document.createElement('canvas'); base.width = base.height = 264; const MS = 264 / 128, mp = (x, z) => [132 + x * MS, 132 + z * MS];
function drawMapBase() {
  const c = base.getContext('2d'); c.fillStyle = '#16210f'; c.fillRect(0, 0, 264, 264); c.fillStyle = '#2c3f1c'; for (const [x, z] of WORLD.cyl) { c.beginPath(); c.arc(...mp(x, z), 3.4, 0, 7); c.fill(); }
  for (let i = 0; i < TIERS; i++) { const h = (BASE - 2 * i) * MS; c.fillStyle = `hsl(48 12% ${34 + i * 7}%)`; c.fillRect(132 - h, 132 - h, 2 * h, 2 * h); } c.fillStyle = '#d9d3bd'; c.fillRect(132 - 2.4 * MS, 132 + 5 * MS, 4.8 * MS, 13.4 * MS); c.fillStyle = '#6f6a58'; c.fillRect(132 - 3.7 * MS, 132 - 3.7 * MS, 7.4 * MS, 5.4 * MS);
  c.fillStyle = '#b0633a'; { const [x, y] = mp(WORLD.adit[0], WORLD.adit[2]); c.fillStyle = '#0d0a07'; c.strokeStyle = '#d9a35a'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y + 3, 6, PI, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#b0633a'; } for (const k of ['MineCart_body', 'Crane_base', 'Ruined_frame']) { const [x, y] = mp(at(k)[0], at(k)[2]); c.fillRect(x - 3, y - 3, 6, 6); }
  for (const f of flowers) if (f.state === 0) { const [x, y] = mp(f.x, f.z); c.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x + 4 * cos(k * 1.047), y + 4 * sin(k * 1.047), 2.6, 0, 7); c.fill(); } c.fillStyle = '#f2b33d'; c.beginPath(); c.arc(x, y, 2.8, 0, 7); c.fill(); }
}
let mBase = null; const MK = 2.12, mq = (x, z) => [132 + (x - 5) * MK, 132 + (z + 39) * MK];
function drawMap() { mx.setTransform(1, 0, 0, 1, 0, 0); if (P.mine && MINE) { const sec = !!(hunt.H().open || hunt.H().final || (save.secret ||= hypot(P.x - 16, P.z + 20) < 3)); if (!mBase || mBase.sec !== sec) { mBase = document.createElement('canvas'); mBase.width = mBase.height = 264; mBase.sec = sec; const c = mBase.getContext('2d'); c.fillStyle = '#14100c'; c.fillRect(0, 0, 264, 264); c.lineCap = 'round'; for (const [k, e] of [['#6b5138', 2], ['#a98a63', 0]]) for (const [i, [a, b, p, q, w0, w1]] of MINE.D.seg.entries()) { if (!sec && MINE.D.secret.includes(i)) continue; c.strokeStyle = k; c.lineWidth = (w0 + w1) * MK + e * 2; c.beginPath(); c.moveTo(...mq(a, b)); c.lineTo(...mq(p, q)); c.stroke(); } const [x, z, r] = MINE.D.pool; c.fillStyle = '#3fb8b2'; c.beginPath(); c.arc(...mq(x, z), r * MK, 0, 7); c.fill(); c.fillStyle = '#ff9d3c'; for (const [a, , b] of MINE.D.lan) { c.beginPath(); c.arc(...mq(a, b), 1.7, 0, 7); c.fill(); } c.fillStyle = '#fff'; for (const [a, b] of [[-.4, -9], [3, -46]]) { c.beginPath(); c.arc(...mq(a, b), 4.2, 0, 7); c.fill(); } }
    mx.drawImage(mBase, 0, 0); for (const c of hunt.list) if (hunt.H().got.includes(c.i)) { const [x, y] = mq(c.x, c.z); mx.fillStyle = '#ffd34d'; mx.strokeStyle = '#1b1406'; mx.lineWidth = 2; mx.beginPath(); mx.moveTo(x, y - 7); mx.lineTo(x + 6, y); mx.lineTo(x, y + 7); mx.lineTo(x - 6, y); mx.closePath(); mx.stroke(); mx.fill(); } arrow(...mq(P.x, P.z)); return; }
  mx.drawImage(base, 0, 0); arrow(...mp(P.x, P.z)); }
function arrow(x, y) { mx.save(); mx.translate(x, y); mx.rotate(-P.yaw); mx.fillStyle = 'rgba(242,179,61,.28)'; mx.beginPath(); mx.moveTo(0, 0); mx.arc(0, 0, 40, -PI / 2 - .5, -PI / 2 + .5); mx.fill(); mx.fillStyle = '#f2b33d'; mx.strokeStyle = '#1b1406'; mx.lineWidth = 2; mx.beginPath(); mx.moveTo(0, -11); mx.lineTo(7.5, 8); mx.lineTo(0, 4); mx.lineTo(-7.5, 8); mx.closePath(); mx.stroke(); mx.fill(); mx.restore(); }

// ---------------------------------------------------------------- 操作
const turn = (dx, dy) => { gaze = 0; const k = .0022 * save.sens / 100; P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.5, 1.5); };
let drag = null; const locked = () => document.pointerLockElement === cv;
const grab = () => { if (touch || !playing) return; try { const p = cv.requestPointerLock(); p?.catch?.(() => { }); } catch (e) { } };
cv.addEventListener('pointerdown', e => { if (!playing) return; menu(false); $('book').hidden = true; cv.focus(); if (!locked()) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (q) { } if (e.pointerType === 'mouse') grab(); } });
cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id || locked()) return; const k = e.pointerType === 'mouse' ? 1.6 : 2.4; turn((e.clientX - drag.x) * k, (e.clientY - drag.y) * k); drag.x = e.clientX; drag.y = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (drag?.id === e.pointerId) drag = null; });
document.addEventListener('mousemove', e => { if (locked() && playing && hypot(e.movementX, e.movementY) < 400) turn(e.movementX, e.movementY); });
addEventListener('keydown', e => {
  if (!playing || e.ctrlKey && e.code !== 'ControlLeft' || e.metaKey) return; const inMenu = e.target.closest?.('#menu,#book'); if (inMenu && e.code !== 'KeyM' && e.code !== 'KeyT' && e.code !== 'Escape') return; if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) { if (e.code === 'Enter') return; e.target.blur(); }
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; K[e.code] = true; lit(e.code, true);
  if (e.code === 'KeyE') act?.[1](); if (e.code === 'KeyF') sw('fly'); if (e.code === 'KeyL') sw('lamp'); if (e.code === 'KeyM') menu($('menu').hidden); if (e.code === 'KeyT') openBook($('book').hidden); if (e.code === 'Escape') { menu(false); $('book').hidden = true; } if (e.code === 'KeyH') document.body.classList.toggle('clean');
});
const lit = (c, on) => { c = { ShiftRight: 'ShiftLeft', ArrowUp: 'KeyW', ArrowLeft: 'KeyA', ArrowDown: 'KeyS', ArrowRight: 'KeyD' }[c] || c; for (const b of $('guide').querySelectorAll(`[data-k="${c}"]`)) b.classList.toggle('on', on); };
addEventListener('keyup', e => { K[e.code] = false; lit(e.code, false); }); addEventListener('blur', () => { for (const k in K) { K[k] = false; lit(k, false); } stick.x = stick.y = 0; jumpHeld = downHeld = false; });
$('act').onclick = () => { act?.[1](); cv.focus(); };
{ const s = $('stick'), n = s.firstElementChild; let id = null; const mv = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left - 58) / 46, y = (e.clientY - r.top - 58) / 46; const l = hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; n.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; s.onpointerdown = e => { id = e.pointerId; s.setPointerCapture(id); mv(e); }; s.onpointermove = e => { if (e.pointerId === id) mv(e); }; s.onpointerup = s.onpointercancel = () => { id = null; stick.x = stick.y = 0; n.style.transform = ''; };
  for (const [b, f] of [['jump', v => jumpHeld = v], ['down', v => downHeld = v]]) { $(b).onpointerdown = e => { $(b).setPointerCapture(e.pointerId); f(true); }; $(b).onpointerup = $(b).onpointercancel = () => f(false); $(b).oncontextmenu = e => e.preventDefault(); } }
function menu(o) { if (o) $('book').hidden = true; $('menu').hidden = !o; $('menuBtn').setAttribute('aria-expanded', o); if (o && locked()) document.exitPointerLock(); if (!o) cv.focus(); }
$('bookBtn').onclick = () => openBook($('book').hidden); $('bookClose').onclick = () => openBook(false); $('huntReset').onclick = () => { hunt.reset(); say('新しい宝探し', '宝箱の隠し場所が変わりました。手がかりは手帳にあります。'); };
$('menuBtn').onclick = () => menu($('menu').hidden);
for (const s of SPOTS) { const b = document.createElement('button'); b.textContent = s[0]; b.onclick = () => { jumpTo(s); if (innerWidth < 760) menu(false); }; $('spots').append(b); }
const SWS = [['fly', 'ドローン', () => P.fly, () => { if (P.mine) { say('ドローン', '坑内は狭いため、地上で飛ばしてください。'); return; } P.fly = !P.fly; P.vy = 0; P.ground = false; if (P.fly) { P.y += 1.2; say('ドローン', touch ? '丸いボタンで上昇と下降ができます。' : 'Spaceで上昇、Cで下降、Shiftで加速します。'); } }], ['lamp', 'ランタン', () => P.lamp, () => { P.lamp = !P.lamp; }], ['sound', '環境音', () => save.sound, () => { save.sound = !save.sound; store(); if (AC) master.gain.setTargetAtTime(save.sound ? .8 : 0, AC.currentTime, .1); }], ['guide', 'キー案内', () => save.guide, () => { save.guide = !save.guide; store(); }], ['clean', '表示を隠す', () => false, () => { document.body.classList.add('clean'); menu(false); if (touch) setTimeout(() => document.body.classList.remove('clean'), 8000); }]];
for (const [k, n] of SWS) { const b = document.createElement('button'); b.id = 'sw-' + k; b.textContent = n; b.onclick = () => sw(k); $('sw').append(b); }
function sw(k) { SWS.find(s => s[0] === k)?.[3](); for (const [n, , f] of SWS) $('sw-' + n).setAttribute('aria-pressed', f()); $('jump').textContent = P.fly ? '上昇' : 'ジャンプ'; $('down').hidden = !(touch && P.fly); $('guide').hidden = touch || !save.guide; $('guide').classList.toggle('fly', P.fly); for (const [k, v] of [['fly', P.fly], ['lamp', P.lamp]]) for (const l of $('guide').querySelectorAll(`[data-s=${k}]`)) l.classList.toggle('act', v); $('sw-guide').hidden = touch; }
function labels() { const m = Math.round(save.hour * 60) % 1440; $('hourOut').textContent = `${floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; $('mistOut').textContent = save.mist + '%'; $('sensOut').textContent = save.sens + '%'; }
for (const k of ['hour', 'mist', 'sens']) { $(k).value = save[k]; $(k).oninput = () => { save[k] = +$(k).value; labels(); if (k !== 'sens') setSky(); }; $(k).onchange = store; }
$('quality').value = save.quality; $('quality').onchange = () => { save.quality = +$('quality').value; store(); setQ(save.quality || (touch ? 1 : 2)); slow = 0; };
$('reset').onclick = () => { save.picked = []; save.placed = []; big.hide(); store(); layout(); say('花集め', '七輪の花が、また森に咲きました。'); menu(false); };
addEventListener('resize', () => { size(); dirty = true; });

// ---------------------------------------------------------------- 毎フレーム
const last = { x: 1e9, y: 0, z: 0, yaw: 0, pitch: 0 }, ls = { x: 1e9, y: 0, z: 0 }; let prev = performance.now(), T = 0, tick = 0, slow = 0, acc = 0, frames = 0, drawn = 0;
function place() { const b = calm || P.fly ? 0 : sin(bob * 4.1) * .022; cam.position.set(P.x, P.eye + b, P.z); cam.rotation.set(P.pitch, P.yaw, 0); lamp.position.set(P.x + cos(P.yaw) * .4 - sin(P.yaw) * .5, P.eye - .25, P.z - sin(P.yaw) * .4 - cos(P.yaw) * .5); sky.position.copy(cam.position); }
function draw() {
  if (P.mine) { R.render(S, cam); drawn++; return; }
  if (hypot(P.x - ls.x, P.y - ls.y, P.z - ls.z) > 5) shadowDirty = true;
  if (shadowDirty) { const d = G.uSun.value, u = 88 / LV[Q].s, f = 8, cx = P.x * .7 - sin(P.yaw) * f, cz = P.z * .7 - cos(P.yaw) * f, cy = min(P.y, 14) * .8; const q = v => Math.round(v / u / 8) * u * 8; sun.target.position.set(q(cx), q(cy), q(cz)); sun.position.copy(sun.target.position).addScaledVector(d, 95); sun.target.updateMatrixWorld(); sun.shadow.needsUpdate = true; select(true); Object.assign(ls, { x: P.x, y: P.y, z: P.z }); shadowDirty = false; dirty = true; last.x = 1e9; }
  else if (dirty || hypot(P.x - last.x, P.eye - last.y, P.z - last.z) > .8 || abs(P.yaw - last.yaw) > .07 || abs(P.pitch - last.pitch) > .07) { select(false); Object.assign(last, { x: P.x, y: P.eye, z: P.z, yaw: P.yaw, pitch: P.pitch }); dirty = false; }
  ffu.px.value = R.domElement.height; R.render(S, cam); drawn++;
}
function frame(now) {
  if (!window.sim?.hold) requestAnimationFrame(frame); const raw = (now - prev) / 1000, dt = min(.05, max(.001, raw)); prev = now; T += dt; G.uT.value = T;
  if (playing) { for (let q = dt; q > 0; q -= .017) move(min(q, .017)); fov += ((innerWidth < innerHeight ? 74 : 62) - fov) * (1 - exp(-dt * 1.6)); if (abs(cam.fov - fov) > .02) { cam.fov = fov; cam.updateProjectionMatrix(); dirty = true; } }
  place(); critters(T, dt); draw(); if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on'); if (playing && ++tick % 6 === 0) { look(); drawMap(); if (P.mine) hud(); ambience(T); }
  // 重いときは解像度、次に画質を自動で下げる
  if (playing && !document.hidden && raw < 1) { acc += raw; frames++; if (acc > 2) { const fps = frames / acc; acc = frames = 0; if (fps < 36) { if (++slow > 0) { if (scale > .62) { scale *= .85; size(); } else if (!save.quality && Q > 1) setQ(Q - 1); } } else { slow = min(slow, 0); if (fps > 56 && scale < 1) { scale = min(1, scale * 1.06); size(); } } } }
}
book(); const W = new THREE.Group(); for (const o of [...S.children]) if (!o.isLight && o !== cam && o !== sun.target && o !== sky) W.add(o); W.add(sky); S.add(W); if (save.placed.length === 7) big.finish();
setQ(save.quality || (touch ? 1 : 2)); setSky(); labels(); layout(); sw(); cam.fov = innerWidth < innerHeight ? 62 : 49.6; fov = cam.fov; size(); place(); critters(0, .01); draw(); window.sim = { hunt, hud, drawMap, openBook, big, startBloom, prepMine, jumpTo, get MINE() { return MINE; }, critters, groups, P, K, save, jumpTo, SPOTS, setSky, menu, move, floorAt, wallAt, place, draw, look, flowers, R, cam, act: () => act, frame, G, critters, setQ, layout, hold: false };
$('bar').style.visibility = 'hidden'; $('go').disabled = false; $('go').textContent = '散策をはじめる'; $('start').classList.add('live');
function begin() { if (playing) return; playing = true; $('start').classList.add('go'); $('hud').hidden = false; for (const k of ['stick', 'jump']) $(k).hidden = !touch; setTimeout(() => { $('start').hidden = true; }, 1200); cv.focus(); prev = performance.now(); sw(); setTimeout(() => { mineWait ??= prepMine().catch(() => { mineWait = null; throw Error('mine'); }); mineWait.catch(() => { }); }, 2500); if (!P.mine) say('密林の入口', '小道の先が大石段、その左手前が炭坑の入口です。', 7); }
$('go').onclick = () => { audio(); begin(); grab(); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ on: playing, P: { ...P } })); hot?.ready?.(d => { if (d?.on) { const q = { ...d.P }; if (q.mine) { Object.assign(P, { yaw: q.yaw, pitch: q.pitch, lamp: q.lamp }); begin(); jumpTo(['', q.x, 'm', q.z, q.yaw, q.pitch]); } else { Object.assign(P, q); begin(); sw(); } } });
requestAnimationFrame(frame);
