// 4種類のクレーン: 3Dモデル、周囲の景色、作業の手順
window.CRANES = (() => {
  const { T, M, B, tex, el, make, rope, plate, group, mk } = K;
  const at = (g, x, y, z, ry = 0) => { g.position.set(x, y, z); g.rotation.y = ry; return g; };
  const part = (g, id) => { g.userData.part = id; return g; };
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  // ---------------------------------------------------------------- 景色の共通部
  function indoor(len, half, h, warm) {
    const W = new T.Scene(); W.background = new T.Color(warm ? '#2b2522' : '#b9c2bd'); W.fog = new T.Fog(W.background, warm ? 50 : 60, warm ? 150 : 170);
    W.add(new T.HemisphereLight(warm ? '#ffdcc0' : '#f4f7f2', warm ? '#4a3527' : '#77796f', warm ? .55 : .75));
    const s = new T.DirectionalLight(warm ? '#ffe6cf' : '#fff8ea', warm ? .9 : 1.25); s.position.set(-9, h * 2.2, 16); sun(s, Math.max(half * 1.9, 26)); W.add(s, s.target);
    const b = new B();
    b.box(M.concrete, half * 2 + 10, .4, len + 10, 0, -.2, 0);
    for (let z = -len / 2; z <= len / 2; z += 10) for (const x of [-1, 1]) {
      b.box(warm ? M.dark : M.green, .7, h + 3, .9, x * (half + 1), (h + 3) / 2, z).box(warm ? M.dark : M.green, 1.6, .5, 1, x * (half + .5), h - 1.5, z);
      b.beam(warm ? M.dark : M.grey, [x * (half + 1), h + 3, z], [0, h + 5.5, z], .35, .5);
    }
    for (const x of [-1, 1]) {
      b.box(M.wall, .2, h + 3, len + 10, x * (half + 1.6), (h + 3) / 2, 0);
      b.box(warm ? M.iron : M.yellow, .55, 1.1, len + 4, x * half, h - .75, 0).box(M.steel, .1, .14, len + 4, x * half, h - .07, 0);
    }
    b.box(M.wall, half * 2 + 3.4, h + 5, .2, 0, (h + 5) / 2, -len / 2 - 5);
    W.add(b.done());
    const l = new B(); for (let z = -len / 2 + 5; z < len / 2; z += 10) for (const x of [-.5, .5]) l.box(M.lamp, 2.4, .1, .35, x * half, h + 4.2, z);
    W.add(l.done(false)); return W;
  }
  function sun(s, r) { s.castShadow = true; s.shadow.mapSize.set(2048, 2048); const c = s.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 260; s.shadow.bias = -.0005; s.shadow.normalBias = .06; }
  function port() {
    const W = new T.Scene(); W.fog = new T.Fog('#cfe0e4', 130, 520); W.background = new T.Color('#cfe0e4');
    const sky = new T.Mesh(new T.SphereGeometry(480, 24, 12), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;void main(){vec3 a=vec3(.86,.91,.90),b=vec3(.30,.55,.72);gl_FragColor=vec4(mix(a,b,smoothstep(-.02,.65,h)),1.);}' }));
    W.add(sky, new T.HemisphereLight('#eaf6ff', '#8b8a7c', .8));
    const s = new T.DirectionalLight('#fff3dd', 1.5); s.position.set(-45, 90, 70); sun(s, 62); W.add(s, s.target);
    const sea = new T.Mesh(new T.PlaneGeometry(900, 900), mk('#2f6674', .22, .25)); sea.rotation.x = -Math.PI / 2; sea.position.y = -4; sea.receiveShadow = true; W.add(sea);
    const b = new B();
    b.box(M.concrete, 170, 6, 320, -82, -3.02, 0).box(M.dark, .6, 1.2, 320, 3.2, -.8, 0);
    for (const x of [0, -24]) b.box(M.steel, .14, .06, 150, x, .02, 0);
    for (let z = -70; z <= 70; z += 10) b.cyl(M.rubber, .6, 2.4, 3.7, -1.6, z, 'y').cyl(M.dark, .25, .7, 2, .3, z + 5);
    const r = rng(11);
    for (let i = 0; i < 26; i++) { const h = 6 + r() * 14; b.box(i % 3 ? M.wall : M.grey, 14 + r() * 22, h, 14 + r() * 20, -110 - r() * 40, h / 2, -150 + i * 12); }
    for (const z of [-120, -95]) b.cyl(M.white, 1.6, 46, -125, 23, z, 'y', 1.1).cyl(M.red, 1.25, 4, -125, 44, z, 'y', 1.12);
    W.add(b.done()); return W;
  }
  const wheelRow = (b, x, y, z, r, n, gap) => { for (let i = 0; i < n; i++) b.cyl(M.steel, r, .18, x, y, z + (i - (n - 1) / 2) * gap, 'x').cyl(M.dark, r * .5, .34, x, y, z + (i - (n - 1) / 2) * gap, 'x'); };

  // 作業帯の目標マーカー
  function marker(w, d) {
    const m = new T.MeshBasicMaterial({ color: '#e2231a', transparent: true, opacity: .9, depthTest: false });
    const b = new B(), t = .14;
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(m, w * .28, .04, t, s * w * .36, 0, q * d / 2).box(m, t, .04, d * .28, s * w / 2, 0, q * d * .36);
    const g = b.done(false); g.renderOrder = 5; return g;
  }

  // ================================================================ 1. 天井クレーン
  function overheadModel() {
    const root = new T.Group(), p = {};
    p.girder = part(make(b => {
      for (const z of [-1.1, 1.1]) {
        b.box(M.yellow, 19.4, 1.15, .46, 0, 10, z).box(M.steel, 19.4, .1, .08, 0, 10.63, z).box(M.grey, 19.4, .05, .6, 0, 10.56, z);
        for (let x = -9; x <= 9; x += 1.5) b.box(M.yellow, .05, 1.05, .56, x, 10, z);
      }
      b.box(M.grey, 19.4, .06, .8, 0, 10.45, -1.8).rail(M.yellow, [-9.7, 10.45, -2.2], [9.7, 10.45, -2.2]);
    }), 'girder');
    for (const s of [1]) p.girder.add(at(plate('定格荷重 20t', 3.4, .62), 0, 10, 1.1 + .29 * s));
    p.saddle = part(make(b => { for (const x of [-10, 10]) { b.box(M.yellow, .5, .7, 4.6, x, 9.62, 0); for (const z of [-1.8, 1.8]) b.add(M.steel, new T.CylinderGeometry(.32, .32, .16, 24), x, 9.34, z, 0, 0, Math.PI / 2); for (const z of [-2.4, 2.4]) b.cyl(M.rubber, .14, .3, x, 9.62, z, 'z'); } }), 'saddle');
    p.travel = part(make(b => { for (const x of [-9.35, 9.35]) { b.cyl(M.green, .2, .55, x, 9.75, 2.25, 'x').box(M.green, .3, .5, .5, x + Math.sign(x) * .3, 9.6, 2.1).cyl(M.red, .16, .12, x - Math.sign(x) * .36, 9.75, 2.25, 'x'); } }), 'travel');
    p.cab = part(make(b => { b.box(M.yellow, 1.8, .12, 1.7, 7.4, 8.9, 1.9).box(M.yellow, 1.8, .7, 1.7, 7.4, 7.2, 1.9).box(M.glass, 1.76, 1.35, 1.66, 7.4, 8.2, 1.9).box(M.dark, .5, .7, .5, 7.5, 7.5, 2.2); for (const a of [-1, 1]) for (const c of [-1, 1]) b.box(M.yellow, .08, 2, .08, 7.4 + a * .86, 8, 1.9 + c * .8); b.box(M.grey, .3, .6, .3, 7.4, 9.2, 1.4); }), 'cab');
    p.power = part(make(b => { b.box(M.dark, 2.4, 1.2, .5, -6.5, 11.1, -1.85).box(M.grey, 1.1, 1.05, .04, -7.05, 11.1, -1.58).box(M.grey, 1.1, 1.05, .04, -5.95, 11.1, -1.58); b.beam(M.steel, [-9.4, 11.5, 1.9], [9.4, 11.5, 1.9], .05); for (let i = 0; i < 9; i++) b.beam(M.rubber, [-9 + i * 1.6, 11.45, 1.9], [-8.2 + i * 1.6, 10.8, 1.9], .05, .16).beam(M.rubber, [-8.2 + i * 1.6, 10.8, 1.9], [-7.4 + i * 1.6, 11.45, 1.9], .05, .16); }), 'power');
    const trolley = new T.Group();
    p.trolley = part(make(b => {
      for (const z of [-1.1, 1.1]) { b.box(M.orange, 2.8, .26, .3, 0, 10.98, z); for (const x of [-1, 1]) b.cyl(M.steel, .18, .12, x, 10.82, z, 'z'); }
      for (const x of [-1.25, -.5, 1.25]) b.box(M.orange, .22, .24, 2.2, x, 10.98, 0); b.cyl(M.green, .14, .4, -1.25, 11.25, .9, 'x');
    }), 'trolley');
    p.hoist = part(group(at(make(b => el.drum(b, .34, 1.5)), .5, 11.5, .0, Math.PI / 2), at(make(b => el.reducer(b, .9, .8, .42)), -.15, 11.48, -.98, Math.PI / 2), at(make(b => el.motor(b, .26, .75)), -.85, 11.45, -.1, Math.PI / 2), at(make(b => el.brake(b, .16)), -.85, 11.45, .62, Math.PI / 2)), 'hoist');
    trolley.add(p.trolley, p.hoist); const bridge = group(p.girder, p.saddle, p.travel, p.cab, p.power, trolley);
    p.hook = part(hookBlock(.16, M.red), 'hook');
    root.add(bridge, p.hook); return { root, bridge, trolley, hook: p.hook, parts: p };
  }
  function hookBlock(ri, mt, k = 1) {
    const s = ri / .16;
    return make(b => {
      b.ext(M.iron, el.hookShape(ri, ri * 2.1, ri * 5), ri * .9, 0, 0, 0, 0, 0, 0, ri * .18).cyl(M.iron, ri * .42, ri * 3, 0, ri * 6, 0);
      b.box(M.dark, .62 * s, .2 * s, .4 * s, 0, 1.12 * s, 0);
      for (const z of [-.26, .26]) b.box(mt, .74 * s, .74 * s, .05 * s, 0, 1.5 * s, z * s);
      for (const z of [-.13, .13]) b.cyl(M.orange, .34 * s, .09 * s, 0, 1.62 * s, z * s, 'z');
      b.cyl(M.steel, .06 * s, .6 * s, 0, 1.62 * s, 0, 'z');
    });
  }
  const ohLoads = [
    { name: '鋼帯コイル', m: 12, w: 1.7, h: 1.7, d: 1.5, x: -5, z: -14, base: .25, dest: { x: 5, z: -5, top: 1.35, name: 'トレーラの荷台' } },
    { name: 'H形鋼の束', m: 8, w: 1.2, h: .9, d: 6, x: -5, z: 3, base: .2, dest: { x: 5.2, z: 11, top: .6, name: '鋼材ラック' } },
    { name: '電動機(大型)', m: 18, w: 2.2, h: 2, d: 2.6, x: 5.2, z: 20, base: .2, dest: { x: -4.5, z: 17, top: .5, name: '据付け基礎' } },
  ];
  function overheadWorld() {
    const W = indoor(60, 10, 9, false), C = overheadModel(); W.add(C.root);
    const b = new B();
    // 通路の白線、機械、トレーラ、ラック、基礎
    for (const x of [-1.6, 1.6]) b.box(M.white, .12, .02, 60, x, .012, 0);
    const mach = [[-6, -5, 3.4, 2.6, 4], [6.6, 2.8, 2.6, 2.9, 3], [-7, 9.5, 2.4, 2.2, 3.6], [6.5, -20, 4, 2.4, 3]];
    for (const [x, z, w, h, d] of mach) { b.box(M.green, w, h * .7, d, x, h * .35, z).box(M.white, w * .7, h * .3, d * .5, x, h * .85, z - d * .12).box(M.dark, w * .3, h * .32, .06, x, h * .5, z + d / 2 + .02).box(M.hazard, w + .4, .02, d + .4, x, .012, z); }
    b.box(M.blue, 2.6, .18, 9, 5, 1.22, -6).box(M.dark, .9, .4, 8.6, 5, .95, -6); for (const z of [-9.4, -8.3, -2.9]) for (const x of [-1.05, 1.05]) b.cyl(M.rubber, .48, .34, 5 + x, .48, z, 'x');
    b.box(M.white, 2.4, 2.3, 1.9, 5, 1.75, -11.8).box(M.glass, 2.2, .8, .05, 5, 2.2, -12.77).cyl(M.rubber, .5, .34, 4, .5, -12, 'x').cyl(M.rubber, .5, .34, 6, .5, -12, 'x');
    for (const z of [8.8, 11, 13.2]) b.box(M.yellow, 2.2, .6, .25, 5.2, .3, z).box(M.yellow, .14, 1.5, .14, 6.25, .75, z).box(M.yellow, .14, 1.5, .14, 4.15, .75, z);
    b.box(M.concrete, 3, .5, 3.4, -4.5, .25, 17); for (const [x, z] of [[-5.6, 15.8], [-3.4, 15.8], [-5.6, 18.2], [-3.4, 18.2]]) b.cyl(M.steel, .05, .3, x, .6, z);
    for (const l of ohLoads) for (const s of [-.3, .3]) b.box(M.brown, l.w * 1.1, l.base, .2, l.x, l.base / 2, l.z + s * l.d);
    W.add(b.done());
    const mesh = [make(b => b.ring(M.steel, .85, .36, 1.5, 0, .85, 0, 'z', 40).ring(M.dark, .862, .85, .06, 0, .85, -.4, 'z').ring(M.dark, .862, .85, .06, 0, .85, .4, 'z')),
    make(b => { for (const x of [-.42, 0, .42]) for (const y of [.22, .67]) b.box(M.iron, .38, .04, 6, x, y - .2, 0).box(M.iron, .38, .04, 6, x, y + .2, 0).box(M.iron, .03, .4, 6, x, y, 0); for (const z of [-2, 2]) b.box(M.yellow, 1.24, .92, .06, 0, .45, z); }),
    group(at(make(b => el.motor(b, .82, 1.9, M.blue)), 0, .98, .15, -Math.PI / 2))];
    mesh.forEach(m => W.add(m));
    const slings = [0, 1, 2, 3].map(() => rope(W, .022, M.steel)), ropes = [0, 1, 2, 3].map(() => rope(W, .02)), mk1 = marker(2.6, 2.6); W.add(mk1);
    const stat = [[4, -6.6, -4.2, 2.6], [5.4, 6, 2.8, 2.9], [6.5, -20, 4, 3]];
    const solid = [box(5, -6, 2.6, 9, 1.31, .4, 'トレーラの荷台'), box(5, -11.8, 2.4, 1.9, 2.9, 0, 'トレーラの運転台'), box(-4.5, 17, 3, 3.4, .5, 0, '据付け基礎')];
    for (const [x, z, w, h, d] of mach) solid.push(box(x, z, w, d, h * .7, 0, '工作機械'), box(x, z - d * .12, w * .7, d * .5, h, h * .7, '工作機械'));
    for (const z of [8.8, 11, 13.2]) { solid.push(box(5.2, z, 2.2, .25, .6, 0, '鋼材ラック')); for (const x of [4.15, 6.25]) solid.push(box(x, z, .14, .14, 1.5, 0, 'ラックの支柱')); }
    return {
      scene: W, C, mesh, slings, ropes, mk: mk1, solid,
      draw(S) {
        C.bridge.position.z = S.z.p; C.trolley.position.x = S.x.p; C.hook.position.copy(S.P); C.hook.rotation.set(S.thz * .8, 0, -S.thx * .8);
        ropes.forEach((r, i) => { const a = i & 1 ? .3 : -.3, c = i & 2 ? .13 : -.13; r.set(S.x.p + a, 10.95, S.z.p + c * 4, S.P.x + a, S.P.y + 1.6, S.P.z + c); });
        S.d.loads.forEach((l, i) => mesh[i].position.set(l.px, l.py, l.pz));
        const L = S.d.loads[S.d.i], on = S.load;
        slings.forEach((r, i) => { r.visible = on; if (on) r.set(S.P.x, S.P.y - .1, S.P.z, S.P.x + (i & 1 ? .42 : -.42) * L.w, S.P.y - 1.6, S.P.z + (i & 2 ? .36 : -.36) * L.d); });
      },
    };
  }
  // 当たり判定用の直方体。y0〜top が高さの範囲、n は名前、own はクレーンと一緒に動く物
  const box = (x, z, w, d, top, y0 = -30, n = '障害物', own) => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top, y0, n, own });
  // 橋形クレーンの脚・桁(走行位置 z に付いて動く)
  const frameBoxes = (z, land, zl, portal, y) => {
    const a = []; for (const x of [0, land]) { for (const s of [-zl, zl]) a.push(box(x, z + s, 1.3, 1.1, y - 1, 0, 'クレーンの脚', 1)); a.push(box(x, z, 1.1, zl * 2 + 4, 2.95, 1.45, '脚の下桁', 1), box(x, z, 1.1, zl * 2, portal + .75, portal - .75, '脚の中桁', 1)); }
    for (const s of [-zl, zl]) { a.push(box(land / 2, z + s, -land, 1, portal + .65, portal - .65, '脚の中桁', 1)); for (let i = 0; i < 8; i++) { const k = (i + .5) / 8, h = (y - 1.5 - portal) / 8; a.push(box(land * k, z + s, -land / 8, .7, portal + .5 + h * (i + 1), portal + .5 + h * i, '斜材', 1)); } }
    return a;
  };
  const overhead = {
    id: 'overhead', name: '天井クレーン', tag: '工場の中で、重い部品や鋼材を運ぶ', plateText: '20t', place: '機械工場',
    rated: 20, hookMass: .6, top: 10.95, wind: false, jig: '玉掛け', auxName: null,
    mission: '鋼帯コイル、H形鋼、大型電動機の3つを、それぞれの置き場へ運びます。',
    x: { min: -7.6, max: 7.6, v: .83, a: .35, n: '横行' }, z: { min: -24, max: 24, v: 1.5, a: .4, n: '走行' }, y: { min: .5, max: 8.1, v: .25, v0: .5, a: .25, n: '巻上' },
    start: [0, -8, 6.5], cab: S => [7.4, 8.3, S.z.p + 1.9], cam: { yaw: .55, pitch: .3, d: 17 }, hard: .17, jikiri: true, eta: .85,
    world: overheadWorld,
    reset(S) { S.d = { i: 0, loads: ohLoads.map(l => ({ ...l, px: l.x, py: l.base, pz: l.z, done: false })), err: [] }; },
    mass(S) { return S.load ? S.d.loads[S.d.i].m : 0; },
    box(S) { const l = S.d.loads[S.d.i], k = { n: 'フック', y0: -.35, y1: 1.95, hw: .37, hd: .3 }; return S.load ? { off: 1.6 + l.h, parts: [{ n: 'つり荷', y0: -1.6 - l.h, y1: -1.6, hw: l.w / 2 - .02, hd: l.d / 2 - .02 }, k] } : { off: .35, parts: [k] }; },
    obs(S, W) { const a = W.solid.concat(S.d.loads.filter((l, i) => !(S.load && i === S.d.i)).map(l => box(l.px, l.pz, l.w, l.d, l.py + l.h, l.py, l.name))); a.push(box(7.4, S.z.p + 1.9, 1.8, 1.7, 9, 6.85, '運転室', 1)); return a; },
    tick(S) { if (S.load) { const l = S.d.loads[S.d.i]; l.px = S.P.x; l.pz = S.P.z; l.py = S.P.y - 1.6 - l.h; } },
    goal(S) {
      const l = S.d.loads[S.d.i]; if (!l) return null;
      if (!S.load) return { x: l.px, z: l.pz, y: l.py + l.h + 1.6, safe: 6.4, act: '玉掛け', text: `${l.name}(${l.m}t)の真上へ動かし、フックを下ろして玉掛けする`, floor: l.py + l.h };
      return { x: l.dest.x, z: l.dest.z, y: l.dest.top + 1.6 + l.h, safe: 6.9, act: '荷を外す', text: `${l.name}を${l.dest.name}の赤枠に下ろし、ロープがゆるんだら外す`, floor: l.dest.top };
    },
    act(S) {
      const l = S.d.loads[S.d.i], g = this.goal(S); if (!g) return;
      if (!S.load) {
        if (Math.hypot(S.P.x - l.px, S.P.z - l.pz) > .5) return S.say('フックが荷の真上にありません', 1);
        if (Math.abs(S.P.y - g.y) > .4) return S.say('フックの高さを吊り点に合わせてください', 1);
        S.grab(l.px, l.pz, l.py); return S.say('玉掛けしました。少し巻き上げて、地切りで一度止めます');
      }
      if (!S.rest) return S.say('荷が着床していません。外せません', 1);
      const e = Math.hypot(l.px - l.dest.x, l.pz - l.dest.z); S.load = false; S.rest = null;
      if (e < .6 && Math.abs(l.py - l.dest.top) < .2) { S.d.err.push(e); S.d.i++; S.done(1, 3); S.say(`置き場に下ろしました(ずれ ${(e * 100).toFixed(0)} cm)`); }
      else S.say('赤枠から外れています。吊り直してください', 1);
    },
    final: S => ['置き場とのずれ(平均)', (S.d.err.reduce((a, b) => a + b, 0) / Math.max(1, S.d.err.length) * 100).toFixed(0) + ' cm'],
  };

  // ================================================================ 2. レードルクレーン
  const LIP = [2.05, 1.95], MOUTH = new T.Vector3(7.2, 11, 15);
  function ladleBody(cut) {
    const g = make(b => {
      const a = cut ? Math.PI * 1.5 : Math.PI * 2, L = (mt, pts) => b.add(mt, new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 48, 0, a), 0, 0, 0, 0, cut ? Math.PI * .75 : 0, 0);
      L(M.iron, [[0, -2.6], [1.78, -2.6], [2.05, 2], [1.98, 2], [1.72, -2.45], [0, -2.45]]);
      L(M.brick, [[0, -2.1], [1.45, -2.1], [1.7, 1.9], [1.97, 1.95]]);
      for (const y of [-1.4, .55, 1.6]) b.ring(M.iron, 2.12 + (y - .5) * .05, 1.8, .16, 0, y, 0, 'y', 48);
      for (const s of [-1, 1]) b.box(M.iron, 1.1, 1.2, .3, 0, 0, s * 2.02).cyl(M.steel, .34, .8, 0, 0, s * 2.5, 'z').cyl(M.steel, .46, .1, 0, 0, s * 2.92, 'z');
      b.box(M.iron, .7, .2, 1, 2.1, 1.86, 0, 0, 0, .25).box(M.iron, .3, .8, .5, -1.95, -2, 0);
    }); return g;
  }
  function ladleModel() {
    const root = new T.Group(), p = {};
    p.girder = part(make(b => {
      for (const [z, h, w] of [[-3.7, 2.5, 1], [3.7, 2.5, 1], [-1.5, 1.7, .6], [1.5, 1.7, .6]]) {
        b.box(M.orange, 25, h, w, 0, 21.4, z).box(M.steel, 25, .12, .12, 0, 21.4 + h / 2 + .06, z);
        for (let x = -12; x <= 12; x += 2) b.box(M.orange, .07, h * .94, w + .12, x, 21.4, z);
      }
      for (const s of [-1, 1]) b.rail(M.yellow, [-12.4, 22.65, s * 4.5], [12.4, 22.65, s * 4.5]).box(M.grey, 25, .06, .7, 0, 22.62, s * 4.3);
    }), 'girder');
    p.girder.add(at(plate('主巻 300t / 補巻 80t', 7, .95, '#f4efe2'), 0, 21.5, 4.23));
    p.bogie = part(make(b => { for (const x of [-13, 13]) { b.box(M.orange, 1.1, 1.3, 8.6, x, 21.2, 0); for (const z of [-5.3, 5.3]) { b.box(M.dark, .8, .6, 3.8, x, 20.75, z); for (const q of [-1.4, -.45, .45, 1.4]) b.cyl(M.steel, .42, .2, x, 20.42, z + q, 'x'); } for (const z of [-7.4, 7.4]) b.cyl(M.rubber, .25, .5, x, 20.8, z, 'z'); } }), 'bogie');
    p.cab = part(make(b => { b.box(M.white, 2.6, 2.6, 2.6, -9.6, 18.4, 5.4).box(M.glass, 2.66, 1.2, 2.2, -9.55, 18.6, 5.4).box(M.glass, 2.2, 1.2, 2.66, -9.6, 18.6, 5.4).box(M.steel, 2.9, .06, 2.9, -9.6, 16.9, 5.4).box(M.dark, 1.2, .6, 1, -9.6, 20, 5.4); for (const x of [-10.6, -8.6]) b.beam(M.orange, [x, 19.7, 5], [x, 21, 4.1], .14); }), 'cab');
    p.electric = part(make(b => { b.box(M.white, 6, 2, 1.3, 7.5, 23.7, -5); for (let i = 0; i < 6; i++) b.box(M.grey, .9, 1.7, .05, 5 + i, 23.7, -4.33); b.box(M.dark, 6.2, .2, 1.6, 7.5, 22.6, -5); }), 'electric');
    const trolley = new T.Group();
    p.main = part(group(make(b => { for (const z of [-3.7, 3.7]) { b.box(M.yellow, 5.6, .55, .7, 0, 23.15, z); for (const x of [-2.2, -1, 1, 2.2]) b.cyl(M.steel, .3, .2, x, 22.95, z, 'z'); } for (const x of [-2.5, 0, 2.5]) b.box(M.yellow, .6, .5, 7.2, x, 23.2, 0); }),
      at(make(b => el.drum(b, .75, 2.4)), .9, 24.3, 2.2, Math.PI / 2), at(make(b => el.drum(b, .75, 2.4)), .9, 24.3, -2.2, Math.PI / 2), at(make(b => el.reducer(b, 3.4, 1.9, 1)), -.2, 24.2, 0, Math.PI / 2),
      at(make(b => el.motor(b, .5, 1.5)), -1.5, 24.2, 1.75, Math.PI / 2), at(make(b => el.motor(b, .5, 1.5)), -1.5, 24.2, -1.75, -Math.PI / 2)), 'main');
    p.aux = part(group(make(b => { b.box(M.red, 2.4, .35, 3.4, -4.6, 22.65, 0); for (const z of [-1.5, 1.5]) for (const x of [-5.4, -3.8]) b.cyl(M.steel, .22, .16, x, 22.48, z, 'z'); }), at(make(b => el.drum(b, .4, 1.5)), -4.2, 23.35, 0, Math.PI / 2), at(make(b => el.motor(b, .3, .9)), -5.2, 23.2, .3, Math.PI / 2)), 'aux');
    trolley.add(p.main, p.aux); const bridge = group(p.girder, p.bogie, p.cab, p.electric, trolley);
    p.beam = part(make(b => {
      b.box(M.yellow, 1, 1.5, 6.1, 0, 5.4, 0).box(M.yellow, 1.5, .12, 6.2, 0, 4.62, 0).box(M.yellow, 1.5, .12, 6.2, 0, 6.16, 0).box(M.steel, 1.9, .06, 5, 0, 4.4, 0);
      for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) b.ext(i % 2 ? M.iron : M.dark, el.hookShape(.38, 1.0, 4.7), .09, 0, 0, s * (2.5 + (i - 1.5) * .1)); b.cyl(M.steel, .2, 1, 0, 4.9, s * 2.5, 'z'); for (const q of [-.35, .35]) b.cyl(M.orange, .62, .14, 0, 6.6, s * 2.4 + q, 'z'); b.box(M.dark, .9, .7, .1, 0, 6.5, s * 2.4); }
    }), 'beam');
    p.auxhook = part(hookBlock(.2, M.red), 'auxhook');
    root.add(bridge, p.beam, p.auxhook); return { root, bridge, trolley, hook: p.beam, auxhook: p.auxhook, parts: p };
  }
  function ladleWorld() {
    const W = indoor(84, 13, 20, true), C = ladleModel(); W.add(C.root);
    const hot = M.hot, b = new B();
    // 受鋼台車と軌道
    for (const x of [-4.9, -2.3]) b.box(M.steel, .14, .08, 26, x, .04, -22);
    b.box(M.dark, 4.4, .6, 6.4, -3.6, .75, -20); for (const x of [-4.9, -2.3]) for (const z of [-22.2, -17.8]) b.cyl(M.steel, .42, .2, x, .46, z, 'x');
    for (const s of [-1, 1]) b.box(M.iron, 3.6, .7, .5, -3.6, 1.2, -20 + s * 1.3);
    // 転炉まわりの架構
    b.box(M.dark, 8, .4, 15, 10, 7.2, 15); for (const z of [8.2, 21.8]) for (const x of [6.4, 13]) b.box(M.dark, .6, 7.2, .6, x, 3.6, z);
    b.rail(M.yellow, [6.1, 7.4, 8], [6.1, 7.4, 11.6]).rail(M.yellow, [6.1, 7.4, 18.4], [6.1, 7.4, 22]);
    for (const z of [11.2, 18.8]) b.box(M.iron, 2.4, 9, 1, 10.2, 4.6, z).cyl(M.steel, .7, 1.4, 10.2, 9, z, 'z');
    b.box(M.iron, .5, 8, 15, 13.2, 11.2, 15).add(M.iron, new T.CylinderGeometry(1.6, 3, 5, 20, 1, true), 11, 17, 15);
    for (const [x, z] of [[-9, 2], [-9, 8], [9, -14]]) b.cyl(M.iron, 1.7, 3.6, x, 1.8, z, 'y', 1.95).cyl(M.dark, 1.5, .1, x, 3.62, z);
    b.box(M.hazard, 5.4, .02, 8, -3.6, .012, -20);
    W.add(b.done());
    const conv = make(b => b.lathe(M.iron, [[0, -4.2], [1.8, -4], [3, -2.6], [3.1, 1], [1.9, 4.6], [1.6, 4.6], [2.7, 1], [2.6, -2.4], [0, -3.6]], 0, 0, 0, 'y', 40).ring(M.dark, 3.45, 3.1, 1, 0, 0, 0, 'y', 40).lathe(M.brick, [[1.62, 4.55], [2.65, 1], [2.5, -2]], 0, 0, 0, 'y', 40));
    const bath = new T.Mesh(new T.CircleGeometry(2.2, 32), hot); bath.rotation.x = -Math.PI / 2; bath.position.y = 1.4; conv.add(bath);
    conv.position.set(10.2, 7.45, 15); conv.rotation.z = .7; W.add(conv);
    const glow = new T.PointLight('#ff8a2b', 1.6, 26, 1.6); glow.position.set(6.6, 12.2, 15); W.add(glow);
    const lad = ladleBody(); W.add(lad);
    const melt = new T.Mesh(new T.CircleGeometry(1.62, 40), hot), mh = new T.Group(); melt.rotation.x = -Math.PI / 2; mh.add(melt); lad.add(mh);
    const ll = new T.PointLight('#ff9540', 1.5, 13, 1.6); ll.position.y = 3; lad.add(ll);
    const stream = rope(W, .2, hot); stream.castShadow = false;
    const sp = sparks(W, 260, '#ffc06a', .13);
    const ropes = [0, 1, 2, 3, 4, 5].map(() => rope(W, i6(.035))), mk1 = marker(5, 6); W.add(mk1); function i6(r) { return r; }
    const lp = new T.Vector3();
    return {
      scene: W, C, mk: mk1, solid: [box(10, 15, 8, 15, 7.4, 7, '作業床'), ...[8.2, 21.8].flatMap(z => [6.4, 13].map(x => box(x, z, .6, .6, 7.2, 0, '作業床の柱'))), box(6.1, 9.8, .1, 3.6, 8.4, 7.4, '手すり'), box(6.1, 20.2, .1, 3.6, 8.4, 7.4, '手すり'),
        ...[11.2, 18.8].map(z => box(10.2, z, 2.4, 1, 9.1, 0, '転炉の支え')), ...[[-2.6, 2.1], [-.8, 2.5], [1, 2.5], [2.8, 1.9], [4.1, 1.15]].map(([t, q]) => box(10.2 - .644 * t, 15, q * 2, q * 2, 7.45 + .765 * t + q, 7.45 + .765 * t - q, '転炉')), box(11, 15, 4.8, 4.8, 19.5, 14.5, '排ガスフード'), box(13.2, 15, .5, 15, 15.2, 7.2, '転炉の背面壁'),
        box(-3.6, -20, 4.4, 6.4, 1.2, 0, '受鋼台車'), box(-9, 2, 3.8, 3.8, 3.7, 0, '置き鍋'), box(-9, 8, 3.8, 3.8, 3.7, 0, '置き鍋'), box(9, -14, 3.8, 3.8, 3.7, 0, '置き鍋')], lad,
      lip(S) { const a = S.aux.p * Math.PI / 180; return lp.set(S.d.px + LIP[0] * Math.cos(a) + LIP[1] * Math.sin(a), S.d.py + LIP[1] * Math.cos(a) - LIP[0] * Math.sin(a), S.d.pz); },
      draw(S, dt) {
        const D = S.d; C.bridge.position.z = S.z.p; C.trolley.position.x = S.x.p; C.hook.position.copy(S.P); C.hook.rotation.set(S.thz, 0, -S.thx);
        const a = S.aux.p * Math.PI / 180; lad.position.set(D.px, D.py, D.pz); lad.rotation.z = -a;
        // 湯面は常に水平に保つ
        const f = D.fill, c = Math.min(a, 1.08), base = -2.05 + 3.75 * f, lipd = LIP[1] - Math.tan(c) * 1.7, y = Math.max(-2, Math.min(base, lipd));
        mh.visible = f > .01; mh.position.set(0, y, 0); mh.rotation.z = c * .98; const k = 1 / Math.cos(c); melt.scale.set(Math.min(k, 2), 1, 1); ll.intensity = f > .01 ? 1.5 : 0;
        const l = this.lip(S), on = D.flow > .002;
        stream.visible = on; if (on) { const ty = D.good ? MOUTH.y - 1.5 : 0; stream.userData.r = .2; stream.set(l.x, l.y, l.z, l.x + .5, Math.min(l.y - .1, ty), l.z); stream.scale.x = stream.scale.z = .09 + Math.min(.26, D.flow * 6); if (Math.random() < .9) for (let i = 0; i < 4; i++) sp.emit(l.x + .5, ty + 1, l.z, 2.4, 4.5); }
        glow.intensity = on ? 3.4 : 1.5; sp.step(dt);
        [[0, 2.4], [0, -2.4]].forEach(([, z], i) => { for (const j of [0, 1]) ropes[i * 2 + j].set(S.x.p + (j ? .6 : -.6), 24, S.z.p + z, S.P.x + (j ? .6 : -.6), S.P.y + 6.6, S.P.z + z); });
        // 補巻フックは鍋の底のラグにつながる
        let ax = S.P.x - 4.6, ay = S.P.y + 3, az = S.P.z;
        if (S.load) { const lx = -2.15, ly = -2.1; ax = D.px + lx * Math.cos(a) + ly * Math.sin(a); ay = D.py + ly * Math.cos(a) - lx * Math.sin(a); az = D.pz; }
        C.auxhook.position.set(ax, ay, az); for (const j of [0, 1]) ropes[4 + j].set(S.x.p - 4.2, 23.2, S.z.p + (j ? .2 : -.2), ax, ay + 2, az + (j ? .12 : -.12));
      },
    };
  }
  const ladle = {
    id: 'ladle', name: 'レードルクレーン', tag: '溶銑の入った鍋を運び、転炉へ注ぐ', plateText: '300t', place: '製鋼工場',
    rated: 300, hookMass: 38, top: 24, wind: false, jig: 'フック掛け', auxName: '傾動(補巻)',
    mission: '台車の溶銑鍋を吊り、転炉の炉口へ注いでから、空の鍋を台車へ戻します。',
    x: { min: -8.6, max: 8.6, v: .67, a: .16, n: '横行' }, z: { min: -34, max: 34, v: 1.33, a: .18, n: '走行' }, y: { min: 2.6, max: 14.3, v: .25, v0: .4, a: .12, n: '主巻' }, aux: { min: 0, max: 112, v: 3, a: 2.4, n: '傾動' },
    start: [-1, -12, 9], cab: S => [-9.6, 18.5, S.z.p + 5.4], cam: { yaw: .35, pitch: .12, d: 30 }, hard: .14, jikiri: true, eta: .85,
    world: ladleWorld,
    reset(S) { S.d = { px: -3.6, py: 3.8, pz: -20, fill: 1, flow: 0, spill: 0, good: false, t: 0 }; },
    mass(S) { return S.load ? 75 + 215 * S.d.fill : 0; },
    box(S) {
      const parts = [{ n: 'つりビーム', y0: 4.4, y1: 6.2, hw: .75, hd: 3.1 }, { n: '板フック', y0: -1, y1: 4.4, hw: .95, hd: .22, cz: -2.5 }, { n: '板フック', y0: -1, y1: 4.4, hw: .95, hd: .22, cz: 2.5 }]; if (!S.load) return { off: 1, parts };
      // 鍋は上下2つに分け、傾きに合わせて回す
      const a = S.aux.p * Math.PI / 180, q = Math.sin(a), k = Math.cos(a), f = a > .02 ? .9 : 1;
      for (const [y, h, w] of [[-1.45, 1.15, 1.85], [.85, 1.15, 2.05]]) { const hx = (w * Math.abs(k) + h * Math.abs(q)) * f, hy = (h * Math.abs(k) + w * Math.abs(q)) * f; parts.push({ n: '溶銑鍋', cx: y * q, y0: y * k - hy, y1: y * k + hy, hw: hx, hd: 2 }); }
      return { off: a > .02 ? -Math.min(parts[3].y0, parts[4].y0) : 2.6, parts };
    },
    obs(S, W) { const D = S.d, a = W.solid.slice(); if (!S.load) a.push(box(D.px, D.pz, 3.9, 3.9, D.py + 2, D.py - 2.6, '溶銑鍋')); a.push(box(-9.6, S.z.p + 5.4, 2.9, 2.9, 20.3, 16.9, '運転室', 1)); return a; },
    tick(S, dt, W) {
      const D = S.d; D.flow = 0;
      if (S.load) { D.px = S.P.x; D.py = S.P.y; D.pz = S.P.z; }
      const st = 24 + (1 - D.fill) * 78;
      if (D.fill > 0 && S.aux.p > st) {
        D.flow = Math.min(.05, (S.aux.p - st) * .0045); D.flow = Math.min(D.flow, D.fill / dt); const l = W.lip(S);
        D.good = Math.abs(l.x + .5 - MOUTH.x) < 1.35 && Math.abs(l.z - MOUTH.z) < 1.3 && l.y > MOUTH.y - .2 && l.y < MOUTH.y + 5;
        D.fill = Math.max(0, D.fill - D.flow * dt); if (!D.good) { D.spill += D.flow * dt * 215; S.warn('炉口から外れて注いでいます'); }
        if (D.fill < .004) { D.fill = 0; if (!D.told) { D.told = 1; S.done(1, 2); S.say('注ぎ終わりました。鍋を水平に戻します'); } }
      }
      if (D.fill > .85 && S.swing > .55 && S.load && !S.rest) { D.spill += dt * .8; S.warn('振れが大きく、湯がこぼれています'); }
    },
    auxLimit(S, r) { if (!S.load) return 0; if (r > 0 && S.P.y < 9.5) { if (!S.auto) S.warn('高さ 9.5 m 未満では傾動できません(インターロック)'); return 0; } return r; },
    goal(S) {
      const D = S.d; if (D.end) return null;
      if (!S.load) return { x: D.px, z: D.pz, y: 3.8, safe: 7.6, act: 'フック掛け', text: 'つりビームを鍋の真上へ動かし、フックをトラニオンの高さまで下ろして掛ける', floor: .1 };
      if (D.fill > 0) return { x: MOUTH.x - 2.85, z: MOUTH.z, y: 14, safe: 14, aux: 112, text: '高さ 14 m まで巻き上げ、転炉の前で止めてから鍋を傾けて注ぐ', floor: 7.5, noact: 1 };
      if (S.aux.p > .5) return { x: MOUTH.x - 2.85, z: MOUTH.z, y: 14, safe: 14, aux: 0, text: '鍋を水平(0°)に戻す', floor: 7.5, noact: 1 };
      return { x: -3.6, z: -20, y: 3.8, safe: 13.4, act: 'フック外し', text: '空の鍋を台車へ戻し、着床したらフックを外す', floor: .1 };
    },
    act(S) {
      const D = S.d, g = this.goal(S); if (!g) return;
      if (!S.load) {
        if (Math.hypot(S.P.x - D.px, S.P.z - D.pz) > .4) return S.say('つりビームが鍋の中心に合っていません', 1);
        if (Math.abs(S.P.y - D.py) > .3) return S.say('フックの高さをトラニオンに合わせてください', 1);
        S.grab(D.px, D.pz, 1.2); return S.say('両側のトラニオンに掛かりました。地切りで止めて確認します');
      }
      if (D.fill > 0) return S.say(S.P.y < 9.5 ? 'まだ注いでいません' : '傾動レバーで鍋を傾けます', 1);
      if (!S.rest) return S.say('鍋が着床していません。外せません', 1);
      if (Math.hypot(D.px + 3.6, D.pz + 20) > .45) return S.say('台車の受け台から外れています', 1);
      S.load = false; S.rest = null; D.end = 1; S.done(2, 2);
    },
    final: S => ['こぼした溶銑', S.d.spill.toFixed(1) + ' t'], penalty: S => Math.min(40, S.d.spill * 4),
  };
  function sparks(W, n, color, size, g = 9) {
    const P = new Float32Array(n * 3).fill(-999), V = new Float32Array(n * 3), life = new Float32Array(n); let k = 0;
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3));
    const m = new T.Points(geo, new T.PointsMaterial({ color, size, sizeAttenuation: true })); m.frustumCulled = false; W.add(m);
    return {
      emit(x, y, z, sh, sv, l = .9) { const i = k = (k + 1) % n; P.set([x, y, z], i * 3); V.set([(Math.random() - .5) * 2 * sh, (Math.random() - .1) * sv, (Math.random() - .5) * 2 * sh], i * 3); life[i] = l; },
      step(dt) { for (let i = 0; i < n; i++) if (life[i] > 0) { life[i] -= dt; V[i * 3 + 1] -= g * dt; for (let j = 0; j < 3; j++) P[i * 3 + j] += V[i * 3 + j] * dt; if (life[i] <= 0) P[i * 3 + 1] = -999; } geo.attributes.position.needsUpdate = true; },
    };
  }

  // ---------------------------------------------------------------- 岸壁クレーンの共通骨組み
  function quayFrame(b, c, { land, boom, back, y, h, zl, portal }) {
    for (const z of [-zl, zl]) {
      for (const x of [0, land]) b.box(c, 1.3, y - 1.5, 1.1, x, (y - 1.5) / 2 + 1.5, z);
      b.box(c, -land + 1.3, 1.3, 1, land / 2, portal, z).beam(c, [0, portal + .5, z], [land, y - 1, z], .7).box(c, -land, 1, .8, land / 2, y - .5, z);
    }
    for (const x of [0, land]) b.box(c, 1.1, 1.5, zl * 2 + 4, x, 2.2, 0).box(c, 1.1, 1.5, zl * 2, x, portal, 0).box(c, 1.1, 1.4, zl * 2, x, y - .4, 0);
    for (const z of [-zl, zl]) b.beam(c, [0, y, z], [-2, h, z * .35], .9);
    b.box(c, .9, .9, zl * .9, -2, h, 0);
    for (const z of [-zl, zl]) { b.beam(c, [-2, h, z * .35], [land, y, z], .5); for (const x of [boom * .5, boom * .92]) b.beam(c, [-2, h, z * .35], [x, y + 1, Math.sign(z) * 3], .22); }
    for (const x of [0, land]) for (const z of [-zl, zl]) { b.box(M.dark, .9, .7, 3.6, x, 1.15, z); wheelRow(b, x, .42, z, .4, 4, .95); }
    for (let i = 0; i < 6; i++) { const y0 = 2 + i * (y - 4) / 6, y1 = 2 + (i + 1) * (y - 4) / 6, s = i % 2 ? 1 : -1; b.beam(M.grey, [land - 1.6, y0, zl + s * 2], [land - 1.6, y1, zl - s * 2], .7, .12); }
  }
  function boomGirder(c, x0, x1, y, hz, zs = 3) {
    return make(b => { const L = x1 - x0, m = (x0 + x1) / 2; for (const s of [-1, 1]) { b.box(c, L, 1.9, .8, m, y + .9, s * zs).box(M.steel, L, .12, .1, m, y - .12, s * (zs - .55)).box(c, L, .12, .5, m, y - .2, s * (zs - .5)); b.box(M.grey, L, .06, .9, m, y + .2, s * (zs + .9)).rail(M.yellow, [x0, y + .2, s * (zs + 1.3)], [x1, y + .2, s * (zs + 1.3)]); } for (let x = x0 + 1; x <= x1; x += 8) b.box(c, .5, .9, zs * 2, x, y + 1.5, 0); });
  }
  function ship(W, o) {
    const b = new B(), s = new T.Shape(), hw = o.w / 2, l = o.l / 2;
    s.moveTo(-hw, l); s.lineTo(hw, l); s.lineTo(hw, -l * .62); s.quadraticCurveTo(hw * .9, -l * .9, 0, -l); s.quadraticCurveTo(-hw * .9, -l * .9, -hw, -l * .62); s.closePath();
    const layer = (mt, y0, y1, k = 1, hole) => { const q = s.clone(); if (hole) { const h = new T.Path(); h.moveTo(hole[0], hole[2]); h.lineTo(hole[1], hole[2]); h.lineTo(hole[1], hole[3]); h.lineTo(hole[0], hole[3]); h.closePath(); q.holes.push(h); } const g = new T.ExtrudeGeometry(q, { depth: y1 - y0, bevelEnabled: false, curveSegments: 16 }); g.rotateX(Math.PI / 2); g.scale(k, 1, k); g.translate(o.x, y1, 0); b.add(mt, g); };
    layer(M.antifoul, -6, -2.6, 1, o.hole); layer(M.hull, -2.6, o.deck - .3, 1, o.hole); layer(M.deck, o.deck - .3, o.deck, .985, o.hole);
    const z = l - 10; b.box(M.white, o.w * .8, 16, 8, o.x, o.deck + 8, z).box(M.white, o.w * 1.02, 2.8, 5, o.x, o.deck + 17.3, z - .6).box(M.dark, o.w * .96, 1.1, .1, o.x, o.deck + 17.6, z - 3.16).cyl(M.orange, 2, 6, o.x, o.deck + 19, z + 5.5, 'y', 1.7);
    for (let i = 0; i < 4; i++) b.box(M.dark, o.w * .7, .7, .08, o.x, o.deck + 3 + i * 3.4, z - 4.05);
    for (const q of [-1, 1]) b.rail(M.white, [o.x + q * (hw - .4), o.deck, -l * .6], [o.x + q * (hw - .4), o.deck, l - 2]);
    W.add(b.done());
  }

  // ================================================================ 3. ガントリークレーン
  const CW = 2.44, CL = 12.19, CH = 2.59;
  const cMats = ['#b8452f', '#2f6ea3', '#4b8b6b', '#d8a02c', '#7b848a', '#8c3f5f'].map(c => mk(c, .65, .1, { map: tex.corr }));
  const container = (mt) => make(b => { b.box(mt, CW - .1, CH - .12, CL - .1, 0, CH / 2, 0); for (const x of [-1, 1]) { for (const z of [-1, 1]) b.box(mt, .16, CH, .16, x * (CW / 2 - .08), CH / 2, z * (CL / 2 - .08)); for (const y of [.08, CH - .08]) b.box(mt, .14, .16, CL, x * (CW / 2 - .07), y, 0); } for (const x of [-.5, .5]) b.box(M.steel, .05, CH * .86, .05, x, CH / 2, CL / 2); });
  function gantryModel() {
    const root = new T.Group(), p = {}, c = M.blue, y = 40;
    p.legs = part(make(b => quayFrame(b, c, { land: -24, boom: 47, y, h: 62, zl: 9, portal: 13 })), 'legs');
    p.legs.add(at(plate('40.6t', 7, 2.2), -12, 13, 9.56)); p.legs.getObjectById;
    p.girder = part(boomGirder(c, -38, 2, y, 9), 'girder');
    p.boom = part(boomGirder(c, 2.6, 47, y, 9), 'boom');
    p.house = part(make(b => { b.box(M.white, 13, 5, 8, -29, y + 4.6, 0).box(M.grey, 13.6, .3, 8.6, -29, y + 7.2, 0); for (let i = 0; i < 5; i++) b.box(M.dark, 1.2, 1, .1, -34 + i * 2.5, y + 5.4, 4.03); b.box(M.grey, 1.4, 2.4, .1, -24, y + 3.4, 4.04); }), 'house');
    p.reel = part(make(b => { b.ring(M.orange, 2, 1.7, .5, -25.8, 5, -6, 'x', 36).ring(M.rubber, 1.7, .8, .4, -25.8, 5, -6, 'x', 36).cyl(M.dark, .5, .9, -25.6, 5, -6, 'x'); for (let i = 0; i < 6; i++) b.beam(M.orange, [-25.5, 5, -6], [-25.5, 5 + 1.8 * Math.cos(i * 1.047), -6 + 1.8 * Math.sin(i * 1.047)], .1); }), 'reel');
    const trolley = new T.Group();
    p.trolley = part(make(b => { b.box(M.yellow, 6, .5, 4.2, 0, y - .9, 0); for (const x of [-2.4, 2.4]) { b.box(M.yellow, .5, .7, 5.2, x, y - .5, 0); for (const z of [-2.45, 2.45]) b.cyl(M.steel, .36, .2, x, y + .25, z, 'z'); } for (const x of [-1.8, 1.8]) for (const z of [-1, 1]) b.cyl(M.orange, .5, .16, x, y - .8, z * 1.2, 'z'); }), 'trolley');
    p.cab = part(make(b => { b.box(M.white, 2.6, .3, 2.4, -4.4, y - 1.6, 0).box(M.white, 2.6, .25, 2.4, -4.4, y - 4.2, 0).box(M.glass, 2.5, 2.4, 2.3, -4.4, y - 2.9, 0).box(M.dark, .7, 1, .7, -4.8, y - 3.6, 0).box(M.yellow, .4, 1, .4, -4.4, y - 1, 0); for (const a of [-1, 1]) for (const q of [-1, 1]) b.box(M.white, .1, 2.6, .1, -4.4 + a * 1.25, y - 2.9, q * 1.15); }), 'cab');
    trolley.add(p.trolley, p.cab); const bridge = group(p.legs, p.girder, p.boom, p.house, p.reel, trolley);
    p.spreader = part(make(b => spreaderGeo(b)), 'spreader'); root.add(bridge, p.spreader);
    return { root, bridge, trolley, hook: p.spreader, parts: p };
  }
  function spreaderGeo(b) {
    b.box(M.yellow, 1.5, .45, 5, 0, .55, 0).box(M.yellow, .5, .34, 11.6, -.4, .4, 0).box(M.yellow, .5, .34, 11.6, .4, .4, 0);
    for (const s of [-1, 1]) { b.box(M.yellow, 2.4, .34, .4, 0, .3, s * 5.9); for (const x of [-1.13, 1.13]) b.box(M.steel, .16, .34, .16, x, -.02, s * 5.9).box(M.red, .34, .7, .08, x * 1.04, -.02, s * 6.2); }
    b.box(M.dark, 1.4, .6, 1.2, 0, 1, 1.5).box(M.orange, 1.7, .5, 2.8, 0, 1.6, 0); for (const x of [-.9, .9]) for (const z of [-1.2, 1.2]) b.cyl(M.orange, .42, .14, x, 2, z, 'z');
    for (const z of [-1.1, 1.1]) b.box(M.steel, .2, .7, .2, 0, 1.2, z);
  }
  function gantryWorld() {
    const W = port(), C = gantryModel(); W.add(C.root); ship(W, { x: 23, w: 33, l: 150, deck: 6, hole: null });
    const r = rng(5), hold = [], byMat = cMats.map(() => []), deckTop = 7;
    const hb = new B(); for (const z of [-54.4, -40.8, -27.2, -13.6, 0, 13.6, 27.2, 40.8]) hb.box(M.hull, 29.5, 1, 12.6, 23, 6.5, z); W.add(hb.done());
    const X = i => 9.5 + i * 2.7, targets = [[2, 0], [6, 0], [4, 1]];
    [-54.4, -40.8, -27.2, -13.6, 0, 13.6, 27.2, 40.8].forEach((z, bi) => {
      const bay = bi - 4; for (let i = 0; i < 11; i++) {
        const n = bay === 0 ? (targets.some(t => t[0] === i && t[1] === 0) ? 2 : [3, 2, 0, 2, 3, 2, 0, 1, 2, 3, 3][i]) : bay === 1 ? (i === 4 ? 1 : [2, 3, 2, 2, 0, 2, 3, 3, 2, 3, 2][i]) : 2 + (r() * 3 | 0);
        for (let k = 0; k < n; k++) byMat[(r() * 6) | 0].push([X(i), deckTop + k * CH, z]);
        if (n && Math.abs(bay) < 3) hold.push(box(X(i), z, CW - .2, CL - .3, deckTop + n * CH, 6, '隣のコンテナ'));
      }
    });
    byMat.forEach((l, i) => { const src = container(cMats[i]); src.children.forEach(m => { const I = new T.InstancedMesh(m.geometry, m.material, l.length), M4 = new T.Matrix4(); l.forEach((p, j) => I.setMatrixAt(j, M4.setPosition(...p))); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; W.add(I); }); });
    const items = targets.map(([i, bay], k) => { const g = container(mk(['#e8e4d8', '#e36a2c', '#3aa0b0'][k], .6, .1, { map: tex.corr })); const pl = plate('陸揚げ ' + (k + 1), 5, 1.4, '#ffffff', '#c8281e'); pl.rotation.y = Math.PI / 2; pl.position.set(CW / 2 + .03, 1.3, 0); const q = pl.clone(); q.rotation.y = -Math.PI / 2; q.position.x *= -1; g.add(pl, q); W.add(g); return g; });
    const truck = make(b => { b.box(M.dark, 1.2, .3, 12.6, 0, 1.2, 0).box(M.dark, 2.4, .2, .3, 0, 1.4, -5.8).box(M.dark, 2.4, .2, .3, 0, 1.4, 5.8); for (const z of [3.6, 4.8, -3.6]) for (const x of [-1, 1]) b.cyl(M.rubber, .5, .4, x, .5, z, 'x'); b.box(M.orange, 2.4, 2.4, 2.2, 0, 1.9, -8).box(M.glass, 2.2, .9, .06, 0, 2.5, -9.12); for (const z of [-8.4, -6.6]) for (const x of [-1, 1]) b.cyl(M.rubber, .5, .4, x, .5, z, 'x'); }); W.add(truck);
    const lb = new B(); for (const x of [-5.8, -10.2, -14.4]) lb.box(M.white, .15, .02, 140, x, .012, 0); W.add(lb.done());
    const ropes = [0, 1, 2, 3].map(() => rope(W, .05)), mk1 = marker(CW + .5, CL + .5); W.add(mk1);
    hold.push(box(23, 0, 33, 150, 6, -30, '船体')); for (const z of [-27.2, -13.6, 0, 13.6, 27.2]) hold.push(box(23, z, 29.5, 12.6, 7, 6, 'ハッチカバー'));
    return {
      scene: W, C, mk: mk1, items, truck, hold, targets: targets.map(([i, bay]) => ({ x: X(i), z: bay * 13.6, y: deckTop + (bay ? 0 : 2) * CH })),
      draw(S) {
        C.bridge.position.z = S.z.p; C.trolley.position.x = S.x.p; C.hook.position.copy(S.P); C.hook.rotation.set(S.thz * .6, 0, -S.thx * .6);
        ropes.forEach((q, i) => { const a = i & 1 ? 1 : -1, c = i & 2 ? 1 : -1; q.set(S.x.p + a * 1.8, 39.2, S.z.p + c * 1.44, S.P.x + a * .9, S.P.y + 2.1, S.P.z + c * 1.2); });
        S.d.items.forEach((o, i) => { items[i].position.set(o.px, o.py, o.pz); items[i].visible = !o.gone; }); truck.position.set(-8, 0, S.d.tz);
      },
    };
  }
  const gantry = {
    id: 'gantry', name: 'ガントリークレーン', tag: '船からコンテナを下ろし、シャーシに載せる', plateText: '40.6t', place: 'コンテナ埠頭',
    rated: 40.6, hookMass: 10, top: 39.2, wind: true, area: 34, jig: 'ロック', auxName: null,
    mission: '「陸揚げ 1〜3」のコンテナを、岸壁で待つシャーシへ順番に載せます。',
    x: { min: -20, max: 42, v: 3, a: .6, n: '横行' }, z: { min: -18, max: 18, v: .75, a: .25, n: '走行' }, y: { min: 1, max: 32, v: 1.25, v0: 2.2, a: .7, n: '巻上' },
    start: [-4, 0, 22], cab: S => [S.x.p - 4.4, 36.9, S.z.p], cam: { yaw: .35, pitch: .16, d: 44 }, hard: .85, eta: .88,
    world: gantryWorld,
    reset(S, W) { S.d = { i: 0, items: W.targets.map((t, i) => ({ px: t.x, py: t.y, pz: t.z, m: [24, 30.4, 18][i] })), tz: 60, want: 60, err: [], out: 0 }; },
    mass(S) { return S.load ? S.d.items[S.d.i].m : 0; },
    box(S) { const k = { n: 'スプレッダ', y0: 0, y1: 2.4, hw: CW / 2 - .1, hd: CL / 2 - .15 }; return S.load ? { off: CH, parts: [{ ...k, n: 'コンテナ', y0: -CH, y1: 0 }, k] } : { off: 0, parts: [k] }; },
    obs(S, W) { const D = S.d, a = W.hold.concat(frameBoxes(S.z.p, -24, 9, 13, 40)); D.items.forEach((o, i) => { if (!(S.load && i === D.i) && !o.gone) a.push(box(o.px, o.pz, CW - .2, CL - .3, o.py + CH, o.py, '別のコンテナ')); }); a.push(box(-8, D.tz, 2.4, 12.6, 1.5, 0, 'シャーシ'), box(-8, D.tz - 8, 2.4, 2.3, 3.1, 0, 'トラクタの運転台')); return a; },
    tick(S, dt) {
      const D = S.d, o = D.items[D.i];
      if (S.load) { o.px = S.P.x; o.pz = S.P.z; o.py = S.P.y - CH; D.want = S.z.p; D.out = 0; }
      if (D.out) { D.want = -90; const q = D.items[D.out - 1]; if (S.P.y > 5.5) { D.tz -= Math.min(9 * dt, D.tz + 90); } q.pz = D.tz; if (D.tz < -80) { q.gone = 1; D.out = 0; D.tz = 60; D.want = 60; } }
      else if (S.load) { const d = D.want - D.tz; D.tz += Math.sign(d) * Math.min(Math.abs(d), (S.P.y < 9 ? 0 : 9) * dt); }
    },
    goal(S) {
      const D = S.d, o = D.items[D.i]; if (!o) return null;
      if (!S.load) return { x: o.px, z: o.pz, y: o.py + CH, safe: Math.max(17.5, o.py + CH + 3), act: 'ロックする', text: `「陸揚げ ${D.i + 1}」(${o.m}t)の真上に合わせ、スプレッダを載せてロックする`, floor: o.py + CH };
      return { x: -8, z: D.tz > 50 ? S.z.p : D.tz, y: 1.5 + CH, safe: 18.5, act: 'ロックを外す', text: 'シャーシの上へ運び、静かに載せてからロックを外す', floor: 1.5 };
    },
    act(S) {
      const D = S.d, o = D.items[D.i]; if (!o) return;
      if (!S.load) {
        if (D.out) return S.say('シャーシの退出を待っています', 1);
        if (!S.rest) return S.say('スプレッダが着床していません', 1);
        if (Math.abs(S.P.x - o.px) > .45 || Math.abs(S.P.z - o.pz) > .5 || Math.abs(S.P.y - o.py - CH) > .15) return S.say('ツイストロックが隅金具に入っていません', 1);
        S.grab(o.px, o.pz, o.py); return S.say('4隅ともロックしました');
      }
      const ex = Math.abs(o.px + 8), ez = Math.abs(o.pz - D.tz);
      if (!S.rest) return S.say('コンテナが着床していません。外せません', 1);
      if (Math.abs(o.py - 1.5) > .15 || ex > .45 || ez > .55) return S.say('シャーシの位置とずれています', 1);
      o.px = -8; o.pz = D.tz; o.py = 1.5; S.load = false; S.rest = null; D.err.push(Math.hypot(ex, ez)); D.i++; D.out = D.i; S.done(D.i, 3); S.say('ロックを外しました。シャーシが出発します');
    },
    final: S => ['1時間あたりの荷役(換算)', (3 / Math.max(.01, S.t / 3600)).toFixed(0) + ' 本'],
  };

  // ================================================================ 4. アンローダ
  const HX = -8, N = 37, HO = { x0: 12, x1: 32, z0: -10, z1: 10 }, CAP = 20, TARGET = 100;
  function grabGeo() {
    const g = new T.Group(), sh = [];
    for (const s of [-1, 1]) {
      const m = make(b => {
        const pts = [[0, 0], [0, -2.5], [1.1, -2.25], [2.15, -1.5], [2.55, -.4], [2.3, .25]].map(p => [p[0] * s, p[1]]);
        for (const z of [-1.75, 1.75]) b.ext(M.red, pts, .1, 0, 0, z);
        for (let i = 1; i < pts.length - 1; i++) b.beam(M.red, [pts[i][0], pts[i][1], 0], [pts[i + 1][0], pts[i + 1][1], 0], 3.5, .1);
        b.box(M.steel, .14, .5, 3.6, .07 * s, -2.35, 0); for (let i = -3; i <= 3; i++) b.box(M.steel, .12, .34, .22, .05 * s, -2.6, i * .52);
      }); m.position.set(.06 * s, 2.7, 0); sh.push(m); g.add(m);
    }
    const low = make(b => { b.box(M.dark, .9, .6, 3.2, 0, 2.8, 0); for (const z of [-.5, .5]) b.cyl(M.orange, .42, .14, 0, 3.1, z, 'z'); });
    const upb = make(b => { b.box(M.red, 1.3, .7, 3.2, 0, 0, 0); for (const z of [-.5, .5]) b.cyl(M.orange, .42, .14, 0, .35, z, 'z'); });
    g.add(low, upb); const rods = [0, 1, 2, 3].map(() => rope(g, .09, M.red));
    const ore = make(b => b.add(M.ore, new T.SphereGeometry(1.9, 18, 10, 0, 6.283, 0, 1.57), 0, 2.2, 0)); ore.scale.set(1, .5, .85); g.add(ore);
    g.userData.pose = (o, f) => { // o:開度 0〜1
      const a = o * .95; sh[0].rotation.z = -a; sh[1].rotation.z = a; const y = 6 + o * .7; upb.position.y = y;
      rods.forEach((r, i) => { const s = i & 1 ? 1 : -1, z = i & 2 ? 1.5 : -1.5, q = s * a, px = 2.3 * s, py = .25; r.set(.5 * s, y, z, .06 * s + px * Math.cos(q) - py * Math.sin(q), 2.7 + px * Math.sin(q) + py * Math.cos(q), z); });
      ore.visible = f > .02 && o < .5; ore.position.y = 0; return y;
    };
    g.userData.parts = { sh, low, upb, rods }; return g;
  }
  function unloaderModel() {
    const root = new T.Group(), p = {}, c = M.green, y = 36;
    p.legs = part(make(b => quayFrame(b, c, { land: -18, boom: 38, y, h: 54, zl: 8.5, portal: 10 })), 'legs'); p.legs.add(at(plate('アンローダ 36t', 8, 1.7), -9, 10, 9.06));
    p.girder = part(boomGirder(c, -27, 2, y, 8), 'girder'); p.boom = part(boomGirder(c, 2.6, 38, y, 8), 'boom');
    p.house = part(make(b => b.box(M.white, 11, 4.6, 7.6, -20, y + 4.4, 0).box(M.grey, 11.6, .3, 8.2, -20, y + 6.8, 0).box(M.dark, 8, 1, .1, -20, y + 5, 3.83)), 'house');
    p.hopper = part(make(b => {
      b.add(M.grey, new T.CylinderGeometry(5.4, 1.7, 6, 4, 1, true), HX, 14.5, 0, 0, Math.PI / 4, 0).add(M.iron, new T.CylinderGeometry(5.3, 1.6, 6, 4, 1, true).scale(-1, 1, 1), HX, 14.5, 0, 0, Math.PI / 4, 0);
      for (const s of [-1, 1]) b.box(M.hazard, 7.9, .5, .25, HX, 17.6, s * 3.85).box(M.hazard, .25, .5, 7.9, HX + s * 3.85, 17.6, 0).box(M.green, 1, 1, 17, HX + s * 4, 11, 0);
      for (const a of [-1, 1]) for (const z of [-1, 1]) b.beam(M.green, [HX + a * 4, 11, z * 3.4], [HX + a * 3.7, 17.2, z * 3.7], .4);
    }), 'hopper');
    p.feeder = part(make(b => { b.box(M.orange, 3, .5, 5.4, HX, 10.4, -1.2).box(M.dark, 2.4, 1.4, 1.6, HX, 9.3, -3.4).box(M.dark, 2.2, 2, 2, HX, 7.2, -3.4); b.cyl(M.green, .4, 1.1, HX + 2.2, 10.4, 1, 'x'); }), 'feeder');
    p.cab = part(make(b => { b.box(M.white, 2.4, .25, 2.4, 2.6, 31.2, 6.2).box(M.white, 2.4, .25, 2.4, 2.6, 28.8, 6.2).box(M.glass, 2.3, 2.2, 2.3, 2.6, 30, 6.2).box(M.dark, .6, .9, .6, 2.3, 29.3, 6.2); for (const a of [-1, 1]) for (const q of [-1, 1]) b.box(M.white, .1, 2.4, .1, 2.6 + a * 1.15, 30, 6.2 + q * 1.15); b.beam(M.green, [0, 34, 8], [2.6, 31.3, 6.2], .4); }), 'cab');
    const trolley = new T.Group();
    p.trolley = part(make(b => { b.box(M.yellow, 5, .45, 4.2, 0, y - .9, 0); for (const x of [-2, 2]) { b.box(M.yellow, .5, .7, 5.2, x, y - .5, 0); for (const z of [-2.45, 2.45]) b.cyl(M.steel, .34, .2, x, y + .23, z, 'z'); } for (const x of [-.8, .8]) for (const z of [-.5, .5]) b.cyl(M.orange, .45, .14, x, y - .7, z, 'z'); }), 'trolley');
    trolley.add(p.trolley); const bridge = group(p.legs, p.girder, p.boom, p.house, p.hopper, p.feeder, p.cab, trolley);
    p.grab = part(grabGeo(), 'grab'); p.grab.userData.pose(.6, 0); root.add(bridge, p.grab);
    return { root, bridge, trolley, hook: p.grab, parts: p };
  }
  function unloaderWorld() {
    const W = port(), C = unloaderModel(); W.add(C.root); ship(W, { x: 22, w: 31, l: 150, deck: 5, hole: [HO.x0 - 22, HO.x1 - 22, HO.z0, HO.z1] });
    const b = new B(), cx = 22; // ハッチコーミングと倉内壁
    for (const s of [-1, 1]) b.box(M.antifoul, 21, 1.6, .5, cx, 5.6, s * 10.25).box(M.antifoul, .5, 1.6, 21, cx + s * 10.25, 5.6, 0).box(M.antifoul, 20, 12, .2, cx, -1, s * 10.1).box(M.antifoul, .2, 12, 20, cx + s * 10.1, -1, 0);
    for (const z of [-46, -23, 23, 43]) b.box(M.antifoul, 21, 1.4, 17, cx, 5.7, z * 1).box(M.deck, 21.6, .3, 8.4, cx, 6.55, z - 4.4).box(M.deck, 21.6, .3, 8.4, cx, 6.55, z + 4.4);
    // 地上ベルトコンベヤ
    b.box(M.dark, 2.2, .3, 150, HX, 3.6, 0).box(M.rubber, 1.6, .06, 150, HX, 3.8, 0); for (let z = -72; z <= 72; z += 6) for (const s of [-1, 1]) b.box(M.grey, .2, 3.5, .2, HX + s, 1.75, z);
    W.add(b.done());
    const geo = new T.PlaneGeometry(20, 20, N - 1, N - 1); geo.rotateX(-Math.PI / 2); const heap = new T.Mesh(geo, M.ore); heap.position.set(cx, 0, 0); heap.receiveShadow = true; W.add(heap);
    const sp = sparks(W, 420, '#8a4a34', .34, 9.8), ropes = [0, 1, 2, 3].map(() => rope(W, .05)), mk1 = marker(5.6, 4.4); W.add(mk1);
    const bh = make(b => b.add(M.ore, new T.ConeGeometry(4, 3, 4), 0, 0, 0, 0, Math.PI / 4)); C.bridge.add(bh);
    const flow = make(b => { for (let z = 0; z < 24; z++) b.add(M.ore, new T.SphereGeometry(.55, 8, 5, 0, 6.283, 0, 1.57), 0, 0, -z * 1.1); }); W.add(flow);
    const hm = C.hook.userData.pose;
    return {
      scene: W, C, mk: mk1,
      solid: [box(9, 0, 5, 150, 5, -30, '甲板'), box(35, 0, 5, 150, 5, -30, '甲板'), box(22, -42.75, 21, 64.5, 5, -30, '甲板'), box(22, 42.75, 21, 64.5, 5, -30, '甲板'),
        ...[-1, 1].flatMap(s => [box(22, s * 10.25, 21, .5, 6.4, 4.8, 'ハッチの縁'), box(22 + s * 10.25, 0, .5, 21, 6.4, 4.8, 'ハッチの縁'), box(22, s * 23, 21.6, 17.2, 6.7, 5, 'ハッチカバー')]), box(HX, 0, 2.2, 150, 3.85, 3.4, 'ベルトコンベヤ')],
      syncHeap(h) { const p = geo.attributes.position; for (let i = 0; i < N * N; i++) p.setY(i, h[i]); p.needsUpdate = true; geo.computeVertexNormals(); },
      draw(S, dt) {
        const D = S.d; C.bridge.position.z = S.z.p; C.trolley.position.x = S.x.p; const o = S.aux.p, uy = hm(o, D.load / CAP);
        C.hook.position.set(S.P.x, S.P.y - o * 1.0, S.P.z); C.hook.rotation.set(S.thz * .7, 0, -S.thx * .7);
        ropes.forEach((q, i) => { const a = i & 1 ? .8 : -.8, c = i & 2 ? .5 : -.5; q.set(S.x.p + a, 35.3, S.z.p + c, S.P.x + a * .4, S.P.y - o + uy + .35, S.P.z + c); });
        if (D.dirty) { this.syncHeap(D.h); D.dirty = 0; }
        if (D.drop > 0) for (let i = 0; i < 8; i++) sp.emit(S.P.x + (Math.random() - .5) * 2.4, S.P.y + .8, S.P.z + (Math.random() - .5) * 3, .5, -1, .55); sp.step(dt);
        const f = D.hop / 60; bh.visible = f > .01; bh.scale.set(.3 + f * .7, .4 + f * .5, .3 + f * .7); bh.position.set(HX, 12.4 + f * 3.4, 0);
        flow.visible = D.hop > .1; flow.position.set(HX, 3.75, S.z.p - 4 - (S.clock * 2.5 % 1.1));
      },
    };
  }
  const cell = (x, z) => { const i = Math.round((x - HO.x0) / 20 * (N - 1)), j = Math.round((z - HO.z0) / 20 * (N - 1)); return [Math.max(0, Math.min(N - 1, i)), Math.max(0, Math.min(N - 1, j))]; };
  const ht = (h, x, z) => { const [i, j] = cell(x, z); let s = 0, n = 0; for (let a = -2; a <= 2; a += 2) for (let b = -2; b <= 2; b += 2) { const I = i + a, J = j + b; if (I >= 0 && J >= 0 && I < N && J < N) { s += h[J * N + I]; n++; } } return s / n; };
  function reshape(h, x, z, vol) { // 掘る(+)/落とす(-)。体積 m³
    const [ci, cj] = cell(x, z), a = 20 / (N - 1), w = []; let t = 0;
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const I = ci + i, J = cj + j; if (I < 0 || J < 0 || I >= N || J >= N) continue; const g = Math.exp(-((i * a) ** 2 / 3.2 + (j * a) ** 2 / 2.4)); w.push([J * N + I, g]); t += g; }
    for (const [k, g] of w) h[k] = Math.max(-7, h[k] - vol * g / t / (a * a));
    const lim = a * .8; for (let n = 0; n < 26; n++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (const [p, q] of [[1, 0], [0, 1]]) { if (i + p >= N || j + q >= N) continue; const A = j * N + i, C = (j + q) * N + i + p, d = h[A] - h[C]; if (Math.abs(d) > lim) { const m = (Math.abs(d) - lim) * .25 * Math.sign(d); h[A] -= m; h[C] += m; } }
  }
  const unloader = {
    id: 'unloader', name: 'アンローダ', tag: 'グラブで船倉の鉄鉱石をつかみ、ホッパへ落とす', plateText: '36t', place: '原料岸壁',
    rated: 36, hookMass: 16, top: 35.3, wind: true, area: 22, jig: null, auxName: 'グラブ開閉',
    mission: `船倉の鉄鉱石を、ホッパへ合計 ${TARGET} t 運びます。つかんで、運んで、開くの繰り返しです。`,
    x: { min: -13, max: 33, v: 3, a: .7, n: '横行' }, z: { min: -18, max: 18, v: .5, a: .2, n: '走行' }, y: { min: -7, max: 27, v: 2, v0: 2.3, a: .9, n: '支持・巻上' }, aux: { min: 0, max: 1, v: .25, a: .5, n: '開閉' },
    start: [-2, 0, 22], cab: S => [2.6, 30.1, S.z.p + 6.2], cam: { yaw: .45, pitch: .62, d: 40 }, hard: 99, eta: .88,
    world: unloaderWorld,
    reset(S) { const h = new Float32Array(N * N), r = rng(3); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i / (N - 1) - .5) * 2, z = (j / (N - 1) - .5) * 2; h[j * N + i] = 1.6 - 2.4 * (x * x + z * z) + .9 * Math.sin(x * 4 + 1) * Math.cos(z * 3) + (r() - .5) * .25; } S.d = { h, dirty: 1, load: 0, hop: 0, sum: 0, spill: 0, drop: 0, cyc: 0, bite: 0, prev: 1 }; S.aux.p = 1; },
    mass(S) { return S.d.load; },
    box() { return { off: 0, parts: [{ n: 'グラブ', y0: 0, y1: 3.2, hw: 2.5, hd: 1.75 }, { n: 'グラブの上部', y0: 3.2, y1: 6.8, hw: 1, hd: 1.6 }] }; },
    obs(S, W) {
      const D = S.d, a = W.solid.concat(frameBoxes(S.z.p, -18, 8.5, 10, 36)), P = S.P, z = S.z.p;
      for (const [y0, top, h] of [[15.5, 17.85, 3.8], [13.5, 15.5, 2.9], [11.5, 13.5, 2]]) for (const s of [-1, 1]) a.push(box(HX, z + s * h, h * 2 + .3, .3, top, y0, 'ホッパ', 1), box(HX + s * h, z, .3, h * 2, top, y0, 'ホッパ', 1));
      for (const s of [-1, 1]) a.push(box(HX + s * 4, z, 1, 17, 11.5, 10.5, 'ホッパの受け桁', 1));
      a.push({ ...box(HX, z, 6, 6, 12 + D.hop / 60 * 4, 10.5, 'ホッパの中', 1) }, box(2.6, z + 6.2, 2.4, 2.4, 31.4, 28.6, '運転室', 1));
      if (P.x > HO.x0 - .5 && P.x < HO.x1 + .5 && Math.abs(P.z) < 10.4) a.push({ x0: HO.x0, x1: HO.x1, z0: -10, z1: 10, y0: -30, top: ht(D.h, P.x, P.z) - .35, soft: 1, n: '鉱石の山' }); return a;
    },
    tick(S, dt) {
      const D = S.d, o = S.aux.p, P = S.P; D.drop = 0; D.out = 5.5; const q = Math.min(D.hop, D.out * dt); D.hop -= q;
      const inHold = P.x > HO.x0 && P.x < HO.x1 && Math.abs(P.z) < 10;
      if (S.rest && S.rest.soft && S.aux.v < -.01 && !D.bite && o > .6 && D.load < .1) { D.bite = CAP; }
      if (D.bite && (!S.rest) && o > .12) { D.bite = 0; if (!S.auto) S.say('閉じきる前に巻き上げたため、つかめていません', 1); }
      if (D.bite && o < .04) { const floor = ht(D.h, P.x, P.z) + 7, t = Math.min(D.bite, floor * 8); D.load = t; D.bite = 0; reshape(D.h, P.x, P.z, t / 2.3); D.dirty = 1; S.say(`${t.toFixed(1)} t つかみました`); }
      if (D.load > 0 && o > .12 && S.aux.v > 0) {
        const m = Math.min(D.load, 13 * dt); D.load -= m; D.drop = m; if (D.load < .05) D.load = 0;
        if (Math.abs(P.x - HX) < 2.9 && Math.abs(P.z - S.z.p) < 2.9 && P.y > 12) { D.hop += m; D.sum += m; if (D.hop > 60) { S.warn('ホッパがいっぱいです'); D.hop = 60; D.spill += m; D.sum -= m; } if (D.load === 0) { D.cyc++; S.done(Math.min(TARGET, D.sum) / TARGET, 1); } }
        else if (inHold) { D.back = (D.back || 0) + m; if (D.load === 0 || D.back > 3) { reshape(D.h, P.x, P.z, -D.back / 2.3); D.back = 0; D.dirty = 1; } }
        else { D.spill += m; S.warn('ホッパの外にこぼれています'); }
      }
      if (D.sum >= TARGET - .5 && !D.load) D.end = 1;
    },
    goal(S) {
      const D = S.d; if (D.end) return null;
      if (D.load > 0 || D.drop > 0) { const here = Math.abs(S.P.x - HX) < 1 && S.P.y > 17.5; return { x: HX, z: S.z.p, y: 18.6, safe: 18.6, aux: here ? 1 : 0, text: 'ホッパの真上へ運び、グラブを開いて落とす', floor: 17.8, noact: 1 }; }
      if (!D.aim || S.P.y > 15) { let b = -99; for (let j = 7; j < N - 7; j += 2) for (let i = 7; i < N - 7; i += 2) { const x = HO.x0 + i / (N - 1) * 20, z = HO.z0 + j / (N - 1) * 20, v = ht(D.h, x, z) - Math.abs(z - S.z.p) * .35 - Math.abs(x - 19) * .05; if (v > b) { b = v; D.aim = [x, z]; } } }
      const [x, z] = D.aim, y = ht(D.h, x, z);
      return { x, z, y: y - .6, safe: 18.6, aux: S.rest && S.rest.soft && Math.hypot(S.P.x - x, S.P.z - z) < 1.5 ? 0 : 1, text: '開いたグラブを鉱石の上へ下ろし、着いたら閉じてつかむ', floor: y, noact: 1 };
    },
    act(S) { S.say('グラブは「開閉」レバーで動かします', 1); },
    final: S => ['こぼした鉱石', S.d.spill.toFixed(1) + ' t'], penalty: S => Math.min(40, S.d.spill * 2),
  };

  return { list: [overhead, ladle, gantry, unloader], models: { overhead: overheadModel, ladle: ladleModel, gantry: gantryModel, unloader: unloaderModel }, hookBlock, ladleBody, grabGeo, spreaderGeo, container, cMats };
})();
