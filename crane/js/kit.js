// 共通部品: 材質、形状の組み立て、機械要素(電動機・歯車・ドラムなど)
window.K = (() => {
  const T = THREE;
  T.ColorManagement.legacyMode = false; // 色指定をsRGBとして扱う

  // ---- 手描きテクスチャ ----
  function canvasTex(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry);
    t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    return t;
  }
  const speckle = (base, n, dark, light) => (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? dark : light;
      const s = 1 + (i * 7919 % 5);
      g.fillRect((i * 9301 + 49297) % 233280 / 233280 * w, (i * 4099 + 1237) % 104729 / 104729 * h, s, s);
    }
  };
  const tex = {
    concrete: canvasTex(512, 512, (g, w, h) => {
      speckle('#9a9a94', 5200, 'rgba(60,60,55,.10)', 'rgba(255,255,255,.10)')(g, w, h);
      g.strokeStyle = 'rgba(50,50,45,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
    }, 10, 10),
    hazard: canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#f3c300'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b19';
      for (let i = -1; i < 3; i++) { g.beginPath(); g.moveTo(i * 64, h); g.lineTo(i * 64 + 32, h); g.lineTo(i * 64 + 160, 0); g.lineTo(i * 64 + 128, 0); g.fill(); }
    }, 1, 1),
    corr: canvasTex(256, 64, (g, w, h) => {
      for (let x = 0; x < w; x += 16) {
        const q = g.createLinearGradient(x, 0, x + 16, 0);
        q.addColorStop(0, '#fff'); q.addColorStop(.45, '#fff'); q.addColorStop(.6, '#a9a9a9'); q.addColorStop(1, '#e2e2e2');
        g.fillStyle = q; g.fillRect(x, 0, 16, h);
      }
    }, 2, 1),
    wall: canvasTex(256, 64, (g, w, h) => {
      for (let x = 0; x < w; x += 32) { g.fillStyle = '#c8ccc6'; g.fillRect(x, 0, 32, h); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + 24, 0, 5, h); }
    }, 12, 1),
    ore: canvasTex(256, 256, speckle('#7c4632', 7000, 'rgba(40,14,8,.4)', 'rgba(214,140,104,.28)'), 5, 5),
    brick: canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#5c5048'; g.fillRect(0, 0, w, h); g.fillStyle = '#8d7a6b';
      for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) g.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
    }, 8, 4),
  };

  // ---- 材質 ----
  const mk = (color, rough = .6, metal = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o });
  const M = {
    yellow: mk('#f2bd00', .5, .1), orange: mk('#e2621b', .5, .1), red: mk('#c8281e', .5, .1), blue: mk('#2b62a8', .5, .1),
    green: mk('#4f7f72', .55, .1), white: mk('#eceae2', .6), grey: mk('#8b908f', .6, .2), dark: mk('#33373a', .65, .2),
    steel: mk('#c3c7c9', .28, .9), iron: mk('#6d7274', .45, .8), rope: mk('#4a4d4e', .5, .7), copper: mk('#c8743a', .35, .85),
    brass: mk('#cfa24a', .35, .85), rubber: mk('#1d1e1f', .9), hazard: mk('#ffffff', .6, 0, { map: tex.hazard }),
    concrete: mk('#ffffff', .95, 0, { map: tex.concrete }), wall: mk('#dfe3dc', .9, .0, { map: tex.wall }),
    glass: mk('#9fc6cf', .08, .2, { transparent: true, opacity: .38 }), ghost: mk('#8fa9a4', .35, .1, { transparent: true, opacity: .28, depthWrite: false, side: T.DoubleSide }),
    brick: mk('#ffffff', .95, 0, { map: tex.brick, side: T.DoubleSide }), ore: mk('#ffffff', 1, 0, { map: tex.ore }),
    hot: new T.MeshBasicMaterial({ color: '#ff9a2e' }), lamp: new T.MeshBasicMaterial({ color: '#fff6da' }),
    redLamp: new T.MeshBasicMaterial({ color: '#ff3b24' }), lining: mk('#b9a38c', .95), brown: mk('#8a5a34', .85),
    hull: mk('#27394a', .6, .2), antifoul: mk('#8e2f25', .75, .1), deck: mk('#6b7b6f', .85, .1),
  };

  // ---- 材質ごとに1メッシュへまとめるビルダー ----
  const _o = new T.Object3D(), _e = new T.Euler(), _q = new T.Quaternion(), _m = new T.Matrix4(), _one = new T.Vector3(1, 1, 1);
  class B {
    constructor() { this.m = new Map(); }
    add(mt, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      g.applyMatrix4(_m.compose(new T.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _one));
      if (!this.m.has(mt)) this.m.set(mt, []);
      this.m.get(mt).push(g); return this;
    }
    box(mt, w, h, d, x, y, z, rx, ry, rz) { return this.add(mt, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
    cyl(mt, r, len, x, y, z, ax = 'y', r2 = r, seg = 24) {
      return this.add(mt, new T.CylinderGeometry(r2, r, len, seg), x, y, z, ax === 'z' ? Math.PI / 2 : 0, 0, ax === 'x' ? -Math.PI / 2 : 0);
    }
    // 中空円筒
    ring(mt, ro, ri, len, x, y, z, ax = 'y', seg = 32) {
      const p = [[ri, -len / 2], [ro, -len / 2], [ro, -len / 2], [ro, len / 2], [ro, len / 2], [ri, len / 2], [ri, len / 2], [ri, -len / 2]].map(a => new T.Vector2(...a));
      return this.lathe(mt, p, x, y, z, ax, seg);
    }
    lathe(mt, pts, x, y, z, ax = 'y', seg = 32) {
      return this.add(mt, new T.LatheGeometry(pts.map(p => p.isVector2 ? p : new T.Vector2(...p)), seg), x, y, z, ax === 'z' ? Math.PI / 2 : 0, 0, ax === 'x' ? -Math.PI / 2 : 0);
    }
    beam(mt, a, b, w, h = w) {
      const A = new T.Vector3(...a), C = new T.Vector3(...b), g = new T.BoxGeometry(w, h, A.distanceTo(C));
      _o.position.copy(A).add(C).multiplyScalar(.5); _o.up.set(0, 1, 0);
      if (Math.abs(A.x - C.x) + Math.abs(A.z - C.z) < 1e-4) _o.up.set(1, 0, 0);
      _o.lookAt(C); _o.updateMatrix(); g.applyMatrix4(_o.matrix);
      if (!this.m.has(mt)) this.m.set(mt, []);
      this.m.get(mt).push(g); return this;
    }
    ext(mt, pts, depth, x, y, z, rx, ry, rz, bevel = 0) {
      const s = pts instanceof T.Shape ? pts : new T.Shape(pts.map(p => new T.Vector2(...p)));
      const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 20 });
      g.translate(0, 0, -depth / 2);
      return this.add(mt, g, x, y, z, rx, ry, rz);
    }
    // 手すり
    rail(mt, a, b, h = 1) {
      const A = new T.Vector3(...a), C = new T.Vector3(...b), n = Math.max(1, Math.round(A.distanceTo(C) / 2));
      for (let i = 0; i <= n; i++) { const p = A.clone().lerp(C, i / n); this.box(mt, .05, h, .05, p.x, p.y + h / 2, p.z); }
      for (const k of [.5, 1]) this.beam(mt, [A.x, A.y + h * k, A.z], [C.x, C.y + h * k, C.z], .05);
      return this;
    }
    done(shadow = true) {
      const G = new T.Group();
      for (const [mt, gs] of this.m) {
        let n = 0, ni = 0;
        for (const g of gs) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
        const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), I = new Uint32Array(ni);
        let o = 0, i = 0;
        for (const g of gs) {
          const c = g.attributes.position.count;
          P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2);
          if (g.index) for (const k of g.index.array) I[i++] = k + o; else for (let k = 0; k < c; k++) I[i++] = k + o;
          o += c; g.dispose();
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3));
        g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(I, 1));
        const me = new T.Mesh(g, mt); me.castShadow = shadow && !mt.transparent; me.receiveShadow = shadow; G.add(me);
      }
      return G;
    }
  }
  const make = (f, ...a) => { const b = new B(); f(b, ...a); return b.done(); };

  // ---- 機械要素。軸はすべてx方向、原点は軸中心 ----
  const el = {
    motor(b, r = .4, len = 1, mt = M.green) {
      b.cyl(mt, r, len, 0, 0, 0, 'x');
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; if (Math.sin(a) < -.75) continue; b.box(mt, len * .86, r * .14, r * .05, 0, Math.cos(a - Math.PI / 2) * r * 1.05, Math.sin(a - Math.PI / 2) * r * 1.05, -(a - Math.PI / 2) , 0, 0); }
      b.cyl(M.dark, r * .96, len * .16, -len * .56, 0, 0, 'x').cyl(mt, r * .9, len * .08, len * .53, 0, 0, 'x', r * .6);
      b.box(mt, len * .34, r * .5, r * .6, 0, r * 1.2, 0).box(mt, len * .8, r * .25, r * 1.8, 0, -r * 1.08, 0);
      b.cyl(M.steel, r * .18, len * .35, len * .72, 0, 0, 'x');
    },
    coupling(b, r = .2, len = .3) {
      b.cyl(M.iron, r, len * .4, -len * .28, 0, 0, 'x').cyl(M.iron, r, len * .4, len * .28, 0, 0, 'x').cyl(M.orange, r * .9, len * .18, 0, 0, 0, 'x');
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.cyl(M.steel, r * .1, len * 1.04, 0, Math.cos(a) * r * .72, Math.sin(a) * r * .72, 'x', undefined, 8); }
    },
    reducer(b, w = 1.4, h = .9, d = .7, mt = M.green) {
      b.box(mt, d, h * .55, w, 0, -h * .1, 0).box(mt, d * 1.15, h * .08, w * 1.06, 0, h * .18, 0).box(mt, d * .86, h * .3, w * .8, 0, h * .36, 0).box(mt, d * 1.1, h * .1, w * 1.1, 0, -h * .42, 0);
      for (const k of [-.34, 0, .34]) b.cyl(M.iron, h * .17, d * 1.2, 0, h * .05, k * w, 'x');
      b.box(M.glass, .02, h * .22, .06, d * .52, -h * .18, w * .42);
    },
    brake(b, r = .34) {
      b.cyl(M.steel, r, r * .5, 0, 0, 0, 'x');
      for (const s of [-1, 1]) b.box(M.red, r * .46, r * 1.5, r * .2, 0, 0, s * r * 1.14).beam(M.red, [0, -r * 1.2, s * r * 1.3], [0, r * 1.35, s * r * 1.3], r * .2);
      b.beam(M.iron, [0, r * 1.3, -r * 1.3], [0, r * 1.3, r * 1.9], r * .12).box(M.dark, r * .6, r * 2.1, r * .6, 0, -.1 * r, r * 2).box(M.red, r * .7, r * .14, r * 4, 0, -r * 1.25, r * .4);
    },
    drum(b, r = .4, len = 2, mt = M.iron) {
      const p = [], n = Math.round(len / .07);
      for (let i = 0; i <= n * 2; i++) p.push([r + (i % 2 ? -.016 : .006), -len / 2 + i / (n * 2) * len]);
      b.lathe(mt, p, 0, 0, 0, 'x', 28);
      for (const s of [-1, 1]) b.cyl(M.yellow, r * 1.22, .06, s * len / 2, 0, 0, 'x').cyl(M.steel, r * .22, .3, s * (len / 2 + .14), 0, 0, 'x');
      b.ring(M.rope, r + .035, r, len * .28, -len * .33, 0, 0, 'x').ring(M.rope, r + .035, r, len * .28, len * .33, 0, 0, 'x');
    },
    wheel(b, r = .3, w = .16) {
      b.lathe(M.steel, [[0, -w * .7], [r * 1.16, -w * .7], [r * 1.16, -w * .5], [r, -w * .45], [r, w * .45], [r * 1.16, w * .5], [r * 1.16, w * .7], [0, w * .7]], 0, 0, 0, 'x', 32);
      b.cyl(M.iron, r * .3, w * 2, 0, 0, 0, 'x');
    },
    sheave(b, r = .35, w = .1, mt = M.orange) {
      b.lathe(mt, [[r * .25, -w / 2], [r, -w / 2], [r * .9, 0], [r, w / 2], [r * .25, w / 2]], 0, 0, 0, 'x', 32).cyl(M.steel, r * .22, w * 1.4, 0, 0, 0, 'x');
    },
    gear(b, r, teeth, w, mt = M.steel, x = 0, y = 0, z = 0) {
      const s = new T.Shape(), m = r * 2 / teeth;
      for (let i = 0; i < teeth; i++) for (const [k, q] of [[0, -1.15], [.22, 1], [.5, 1], [.72, -1.15]]) {
        const a = (i + k) / teeth * Math.PI * 2, R = r + q * m; s[i || k ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R);
      }
      b.ext(mt, s, w, x, y, z, 0, Math.PI / 2, 0);
    },
    bearing(b, r = .2, w = .1) {
      b.ring(M.steel, r, r * .82, w, 0, 0, 0, 'x').ring(M.steel, r * .62, r * .44, w, 0, 0, 0, 'x');
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.add(M.brass, new T.SphereGeometry(r * .11, 10, 8), 0, Math.cos(a) * r * .72, Math.sin(a) * r * .72); }
    },
    // J形フック。原点=掛け位置の中心、xy平面
    hookShape(ri, ro, up) {
      const s = new T.Shape(), n = 24, a0 = Math.PI, a1 = Math.PI * 2 + .55;
      s.moveTo(-ri * .45, up); s.lineTo(-ri * .45, ri * 2.1); s.quadraticCurveTo(-ro, ri * 1.3, -ro, 0);
      for (let i = 1; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, k = i / n, R = ro - (ro - ri) * k * k * .55; s.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
      for (let i = n; i >= 0; i--) { const a = a0 + (a1 - .1 - a0) * i / n; s.lineTo(Math.cos(a) * ri, Math.sin(a) * ri); }
      s.quadraticCurveTo(-ri, ri * 1.2, ri * .45, ri * 2.1); s.lineTo(ri * .45, up); s.closePath(); return s;
    },
  };

  // ---- ロープ(2点間の円柱) ----
  const ropeGeo = new T.CylinderGeometry(1, 1, 1, 8); ropeGeo.translate(0, .5, 0);
  const up = new T.Vector3(0, 1, 0), dv = new T.Vector3();
  function rope(parent, r = .03, mt = M.rope) {
    const m = new T.Mesh(ropeGeo, mt); m.castShadow = true; m.userData.r = r; parent.add(m);
    m.set = (ax, ay, az, bx, by, bz) => {
      dv.set(bx - ax, by - ay, bz - az); const l = dv.length() || .001;
      m.position.set(ax, ay, az); m.scale.set(r, l, r); m.quaternion.setFromUnitVectors(up, dv.divideScalar(l));
    };
    return m;
  }
  // 文字入りの板
  function plate(text, w, h, bg = '#f2bd00', fg = '#171713') {
    const t = canvasTex(512, Math.round(512 * h / w), (g, W, H) => {
      g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let s = H * .74; do { g.font = `800 ${s}px "M PLUS 1p","Hiragino Sans","Noto Sans JP",sans-serif`; s *= .93; } while (g.measureText(text).width > W * .92);
      g.fillText(text, W / 2, H * .53);
    });
    return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .6 }));
  }
  const group = (...c) => { const g = new T.Group(); c.forEach(x => g.add(x)); return g; };
  return { T, M, B, tex, el, make, rope, plate, group, mk, canvasTex };
})();
