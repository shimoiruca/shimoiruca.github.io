/* 3D表示の共通部。モデルは MODELS3D に登録し、見る人が初めて開いたときに組み立てる。
   モデルの x 軸は軸または流れの方向。断面表示では手前(z > 0)を切り取る。 */
const MODELS3D = {};
let three;
const loadThree = () => three ||= new Promise((ok, ng) => {
  if (self.THREE) return ok();
  const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
  s.onload = ok; s.onerror = () => { three = null; s.remove(); ng(new Error('load')); }; document.head.append(s);
});

/* 形を作る道具 */
function kit(INFO, root) {
  const T = THREE, mats = [], pick = [], G3 = {}, k = { T, mats, pick, G3, e: 0, dm: new T.Object3D() };
  for (const n in INFO) { G3[n] = new T.Group(); root.add(G3[n]); }
  k.M = (c, o = {}) => { const { cut, ...r } = o, m = new T.MeshStandardMaterial({ color: c, roughness: .5, metalness: .12, side: T.DoubleSide, ...r }); m.userData = { op: r.opacity ?? 1, cut: !!cut }; mats.push(m); return m; };
  k.add = (n, g, m, f, parent) => { const x = new T.Mesh(g, m); f && f(x); (parent || G3[n]).add(x); x.userData.k = n; pick.push(x); return x; };
  k.lathe = (p, n = 64) => { const g = new T.LatheGeometry(p.map(a => new T.Vector2(a[0], a[1])), n); g.rotateZ(-Math.PI / 2); return g; };
  k.latheY = (p, n = 48) => new T.LatheGeometry(p.map(a => new T.Vector2(a[0], a[1])), n);
  k.cyl = (n, r, a, b, m, s = 40, r2 = r, par) => k.add(n, k.lathe([[0, a], [r, a], [r2, b], [0, b]], s), m, null, par);
  k.tube = (n, ri, ro, a, b, m, s = 64, par) => k.add(n, k.lathe([[ri, a], [ro, a], [ro, b], [ri, b], [ri, a]], s), m, null, par);
  k.tubeY = (n, ri, ro, a, b, m, x = 0) => k.add(n, k.latheY([[ri, a], [ro, a], [ro, b], [ri, b], [ri, a]]), m, o => o.position.x = x);
  k.box = (n, w, h, d, x, y, z, m, par) => k.add(n, new T.BoxGeometry(w, h, d), m, o => o.position.set(x, y, z), par);
  k.bolts = (n, r, x, c, len, m, par) => { for (let i = 0; i < c; i++) { const a = (i + .5) / c * 6.2832; k.add(n, new T.CylinderGeometry(.055, .055, len, 6).rotateZ(Math.PI / 2), m, o => o.position.set(x, r * Math.cos(a), r * Math.sin(a)), par); } };
  k.boltsY = (n, r, y, c, len, m, x0 = 0) => { for (let i = 0; i < c; i++) { const a = (i + .5) / c * 6.2832; k.add(n, new T.CylinderGeometry(.055, .055, len, 6), m, o => o.position.set(x0 + r * Math.cos(a), y, r * Math.sin(a))); } };
  /* 条件に合う三角形を除いて穴をあける */
  k.hole = (g, f) => { const p = g.attributes.position, s = g.index.array, o = []; for (let i = 0; i < s.length; i += 3) { const c = d => (p.array[s[i] * 3 + d] + p.array[s[i + 1] * 3 + d] + p.array[s[i + 2] * 3 + d]) / 3; if (!f(c(0), c(1), c(2))) o.push(s[i], s[i + 1], s[i + 2]); } g.setIndex(o); return g; };
  k.wire = (pts, r, n = 60) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a => new T.Vector3(...a))), n, r, 10);
  k.coil = (r, len, turns, w = .03) => { const q = []; for (let i = 0; i <= turns * 14; i++) { const a = i / 14 * 6.2832; q.push([len * i / (turns * 14), r * Math.cos(a), r * Math.sin(a)]); } return k.wire(q, w, turns * 28); };
  return k;
}

function viewer({ view, sfx, first }) {
  const $ = n => document.getElementById(n + sfx), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let key = first, sel, on = false, busy = false, api;
  const D = () => MODELS3D[key];
  function info() { const i = D().INFO[sel]; $('info').innerHTML = `<h3>${i[0]}</h3><p>${i[1]}</p><p><b>点検の要点</b>　${i[2]}</p>`; for (const b of $('parts').children) b.setAttribute('aria-pressed', b.dataset.p === sel); for (const t of $('tags').children) t.classList.toggle('on', t.dataset.p === sel); }
  function lists() {
    sel = D().first; const e = Object.entries(D().INFO);
    $('parts').innerHTML = e.map(([k, v]) => `<button data-p="${k}">${v[0]}</button>`).join('');
    $('tags').innerHTML = e.map(([k, v]) => `<button class="tag" tabindex="-1" data-p="${k}">${v[0].replace(/\(.*/, '')}</button>`).join(''); info();
  }
  const choose = k => { sel = k; info(); api?.mark(); };
  $('parts').onclick = $('tags').onclick = e => { if (e.target.dataset.p) choose(e.target.dataset.p); }; lists();
  addEventListener('model', e => { if (e.detail.view !== view || e.detail.key === key) return; key = e.detail.key; lists(); api?.swap(); });
  addEventListener('view', async e => {
    on = e.detail === view; if (!on) return; if (api) return api.wake(); if (busy) return; busy = true;
    const fail = t => { $('load').hidden = false; $('load').textContent = t; $('tags').hidden = true; };
    try { await loadThree(); } catch { busy = false; return fail('3D表示の部品を読み込めませんでした。通信を確かめて、ページを開き直してください。'); }
    try { api = build(); $('load').hidden = true; $('tags').hidden = false; api.wake(); } catch (x) { console.error(x); fail('この端末では3D表示(WebGL)を使えませんでした。部品の説明は下で読めます。'); }
  });

  function build() {
    const T = THREE; T.ColorManagement.enabled = true;
    const cv = $('c'), stage = $('stage'), re = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    re.outputEncoding = T.sRGBEncoding; re.localClippingEnabled = true; re.setPixelRatio(Math.min(2, devicePixelRatio));
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 120), clip = [new T.Plane(new T.Vector3(0, 0, -1), .001)];
    sc.add(new T.HemisphereLight(0xffffff, 0x7d8f98, .62)); const sun = new T.DirectionalLight(0xffffff, .8); sun.position.set(5, 8, 7); sc.add(sun); const bk = new T.DirectionalLight(0xbfe0ff, .35); bk.position.set(-6, 2, -5); sc.add(bk);
    const NP = 340, done = {}; let m, mode = 'cut', ex = 0, spd, flow = true, tags = innerWidth > 640, az, el, dist, dirty = true, raf = 0, last = 0;
    $('tg').setAttribute('aria-pressed', tags);
    const lo = new T.Color(0x1aa7f0), hi = new T.Color(0xe2381d), cc = new T.Color();
    function get() {
      if (done[key]) return done[key];
      const d = D(), root = new T.Group(), k = kit(d.INFO, root), r = d.build(k), hl = new Map();
      k.blob = new T.InstancedMesh(new T.SphereGeometry(d.dot || .045, 8, 6), new T.MeshBasicMaterial(), NP); k.blob.frustumCulled = false; root.add(k.blob);
      k.ps = [...Array(NP)].map((_, i) => ({ t: i / NP, a: Math.random() * 6.2832, b: Math.sqrt(Math.random()), c: Math.random() * 6.2832, x: Math.random() }));
      sc.add(root); return done[key] = { d, root, k, r, hl };
    }
    const reset = () => { az = m.d.az ?? .42; el = m.d.el ?? .2; dist = 1; ex = 0; $('ex').value = 0; dirty = true; };
    function look() {
      for (const x of m.k.mats) { const c = x.userData.cut, gl = mode === 'glass' && c; x.clippingPlanes = mode === 'cut' && c ? clip : []; x.transparent = gl || x.userData.op < 1; x.opacity = gl ? .2 * x.userData.op : x.userData.op; x.depthWrite = !x.transparent; x.needsUpdate = true; }
      dirty = true;
    }
    function mark() {
      for (const o of m.k.pick) { const s = o.userData.k === sel; o.userData.o ||= o.material; const b = o.userData.o; if (!s) { o.material = b; continue; } let c = m.hl.get(b); if (!c) { c = b.clone(); c.userData = b.userData; c.emissive.set(0x5a1206); m.k.mats.push(c); m.hl.set(b, c); } o.material = c; } look();
    }
    function swap() { if (m) m.root.visible = false; m = get(); m.root.visible = true; spd = still && !m.d.valve ? 0 : m.d.spd ?? 35; $('sp').value = spd; reset(); mark(); wake(); }
    const v = new T.Vector3();
    function frame(dt) {
      const w = stage.clientWidth, h = stage.clientHeight, pr = re.getPixelRatio(); if (cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) { re.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
      const { d, root, k, r } = m, s = spd / 100, mv = r.tick(still ? 0 : dt, s, ex, still);
      for (const n in d.INFO) { const q = d.DX[n] ?? 0; Array.isArray(q) ? k.G3[n].position.set(q[0] * ex, q[1] * ex, q[2] * ex) : k.G3[n].position.x = q * ex; }
      const a = root.rotation.z = d.rot ? d.rot * (cam.aspect > 1.25 ? 1 - Math.min(1, ex * 2) : 1) : 0, L = d.size(ex), C = Math.abs(Math.cos(a)), S = Math.abs(Math.sin(a)), sx = L[0] * C + L[1] * S, sy = L[0] * S + L[1] * C, t = Math.tan(cam.fov * Math.PI / 360);
      v.set(L[2], L[3], 0).applyAxisAngle(new T.Vector3(0, 0, 1), a); const tx = v.x, ty = v.y, fit = Math.max(sx / 2 / (t * cam.aspect), sy / 2 / t) * 1.12 * dist;
      cam.position.set(tx + fit * Math.sin(az) * Math.cos(el), ty + fit * Math.sin(el), fit * Math.cos(az) * Math.cos(el)); cam.lookAt(tx, ty, 0);
      k.blob.visible = flow && ex < .03; r.show?.(flow && ex < .03);
      if (k.blob.visible) { k.ps.forEach((p, i) => { p.t = ((p.t + dt * mv * (still ? 0 : 1)) % 1 + 1) % 1; r.place(p, s); k.dm.updateMatrix(); k.blob.setMatrixAt(i, k.dm.matrix); k.blob.setColorAt(i, cc.copy(lo).lerp(hi, k.e)); }); k.blob.instanceMatrix.needsUpdate = k.blob.instanceColor.needsUpdate = true; }
      re.render(sc, cam);
      const put = [...$('tags').children].filter(g => !(g.hidden = !(tags || g.dataset.p === sel))).map(g => { const n = g.dataset.p; v.set(...d.AN[n]).add(k.G3[n].position).applyMatrix4(root.matrixWorld).project(cam); return { g, w: g.offsetWidth, h: g.offsetHeight, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h }; });
      let lines = '';
      if (Math.abs(a) > .5 && put.length > 1) { /* 縦置きの機種は左右の欄に並べ、引出し線でつなぐ */
        const hw = Math.min(w / 2 - 8, sx / 2 / (fit * t) * h / 2 * .72 + 150); put.sort((p, q) => p.x - q.x);
        [put.slice(0, Math.ceil(put.length / 2)), put.slice(Math.ceil(put.length / 2))].forEach((c, right) => { c.sort((p, q) => p.y - q.y); const gap = Math.min(c[0].h + 10, (h - 8) / c.length); let y = 4; c.forEach((q, i) => { y = Math.max(y, Math.min(h - 4 - (c.length - i) * gap, q.y - q.h / 2)); const x = right ? w / 2 + hw - q.w : w / 2 - hw; q.g.style.transform = `translate(${x}px,${y}px)`; lines += `<path d="M${right ? x : x + q.w} ${y + q.h / 2}L${q.x} ${q.y}"/><circle cx="${q.x}" cy="${q.y}" r="3"/>`; y += gap; }); });
      } else { const box = []; for (const q of put) { let x = Math.max(4, Math.min(w - q.w - 4, q.x - q.w / 2)), y = Math.max(4, Math.min(h - q.h - 4, q.y - q.h / 2)); for (let i = 0; i < 8; i++) { const c = box.find(b => x < b[0] + b[2] && x + q.w > b[0] && y < b[1] + b[3] && y + q.h > b[1]); if (!c) break; y = c[1] + c[3] + 3; } box.push([x, y, q.w, q.h]); q.g.style.transform = `translate(${x}px,${y}px)`; } }
      $('lead').innerHTML = lines;
      return mv;
    }
    function loop(n) { raf = 0; if (!on || document.hidden) return; const dt = Math.min(.05, (n - last) / 1000 || 0); last = n; if ((spd !== 0 && !still) || dirty || m.r.busy?.()) { dirty = false; frame(dt); } if (!window.__still) raf = requestAnimationFrame(loop); }
    const wake = () => { dirty = true; if (!raf) raf = requestAnimationFrame(loop); };
    document.addEventListener('visibilitychange', wake); const sz = new ResizeObserver(() => on && wake()); sz.observe(stage);

    const pt = new Map(); let moved = 0, pin = 0;
    cv.onpointerdown = e => { pt.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; try { cv.setPointerCapture(e.pointerId); } catch {} };
    cv.onpointermove = e => { const o = pt.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
      if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) dist = Math.max(.35, Math.min(1.8, dist * pin / d)); pin = d; } else { az -= dx * .008; el = Math.max(-.5, Math.min(1.35, el + dy * .006)); } dirty = true; };
    cv.onpointerup = cv.onpointercancel = e => { pt.delete(e.pointerId); pin = 0; if (e.type === 'pointerup' && moved < 5) { const b = cv.getBoundingClientRect(), rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const h = rc.intersectObjects(m.k.pick).find(i => !(mode === 'cut' && i.object.material.userData.cut && i.point.z > 0) && !(mode === 'glass' && i.object.material.userData.cut)); if (h) choose(h.object.userData.k); } };
    cv.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(.35, Math.min(1.8, dist * Math.exp(e.deltaY * .001))); dirty = true; }, { passive: false });
    $('mode').onclick = e => { if (!e.target.dataset.m) return; mode = e.target.dataset.m; for (const b of $('mode').children) b.setAttribute('aria-pressed', b.dataset.m === mode); look(); };
    $('ex').oninput = e => { ex = e.target.value / 100; dirty = true; }; $('sp').oninput = e => { spd = +e.target.value; dirty = true; };
    const tog = (n, f) => $(n).onclick = e => { e.target.setAttribute('aria-pressed', f()); dirty = true; }; tog('fl', () => flow = !flow); tog('tg', () => tags = !tags); $('rs').onclick = reset;
    swap(); (window.__v3 ||= {})[view] = { frame, set: o => { if ('az' in o) az = o.az; if ('el' in o) el = o.el; if ('ex' in o) ex = o.ex; if ('dist' in o) dist = o.dist; if ('spd' in o) spd = o.spd; if (o.mode) { mode = o.mode; look(); } } };
    return { wake, mark, swap };
  }
}
