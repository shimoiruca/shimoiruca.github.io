/* シーケンスの共通エンジン。
   ・図: 座標で描いた線・接点・負荷がそのまま結線データになり、節点方程式を解いて電圧と電流を求める
   ・3D: 盤内機器の部品集（mods）と視点操作   ・進行: 案内、自由操作、タイムチャート
   回路ごとの定義は machines.js（補機）と control.js（制御電源）にある。 */
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const X0 = 16, X1 = 388;

/* ================= 図の部品 ================= */
const A = (dev, x, label, fn, kind = '') => ({ t: 'a', dev, x, label, fn, kind }), B = (dev, x, label, fn, kind = '') => ({ t: 'b', dev, x, label, fn, kind });
const L = (dev, x, kind = 'coil', label = dev, g = kind === 'coil' || kind === 'sol' ? 1 : .3) => ({ t: 'l', dev, x, kind, label, g });
const act = { pb: 'M-8-22H8M0-22V-7', sel: 'M-8-22H8V-17M-8-22V-27M0-22V-7', fl: 'M0-13V-7M-7-20A7 7 0 1 0 7-20A7 7 0 1 0-7-20', th: 'M-9-20H-4V-26H4V-20H9M0-20V-7', pr: 'M-8-14H8V-22H-8ZM0-14V-7', tm: 'M-9-20A9 9 0 0 0 9-20M-3-12V-7M3-12V-7', '': '' };
const T = (x, y, t, a = 'middle', c = '') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${t}</text>`;
class Dia {
  constructor(y0, y1, title, right = '') { this.y0 = y0; this.y1 = y1; this.w = []; this.c = []; this.l = []; this.f = []; this.e = []; this.m = []; this.mc = []; this.x = T(X0 + 8, y0 - 24, title, 'start', 'b') + (right ? T(X1, y0 - 24, right, 'end') : ''); this.wire([X0, y0], [X0, y1]); this.wire([X1, y0], [X1, y1]); }
  wire(...p) { for (let i = 1; i < p.length; i++) if (p[i - 1][0] !== p[i][0] || p[i - 1][1] !== p[i][1]) this.w.push([p[i - 1], p[i]]); return this; }
  put(els, y, from, home = y) { let p = from; els.forEach(e => { e.home = home; const h = e.t === 'l' ? 16 : 12; this.wire(p, [e.x - h, y]); (e.t === 'l' ? this.l : this.c).push({ ...e, y, a: [e.x - h, y], b: [e.x + h, y] }); p = [e.x + h, y]; }); return p; }
  row(y, els, o = {}) { const p = this.put(els, y, o.from || [X0, y], o.to ? o.to[1] : y); o.to ? this.wire(p, [o.to[0], y], o.to) : this.wire(p, [X1, y]); return this; }
  par(y0, x1, x2, y, els) { this.wire([x1, y0], [x1, y]); const p = this.put(els, y, [x1, y], y0); this.wire(p, [x2, y], [x2, y0]); return this; }
  earth(x, y) { this.e.push([x, y]); return this; }
  fault(x, y, fn) { this.f.push({ x, y, fn, a: [x, y] }); return this; }
  mw(d, fn) { this.m.push([d, fn]); return this; }
  mcon(dev, x, y, fn) { this.mc.push({ dev, x, y, fn }); return this; }
  hit(dev, x, y, w, h, inner, id = '') { this.x += `<g class="dv" data-dev="${dev}"${id ? ` id="sc-${id}"` : ''}><rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}"/>${inner}</g>`; return this; }
  /* 主回路: 三相3線 */
  main3(run, on = s => s.MC) {
    this.x += T(16, 20, '主回路　三相200V', 'start', 'b') + '<path class="s dash" d="M82 36V84M166 36V84"/>';
    [44, 66, 88].forEach((y, i) => { this.x += T(26, y + 5, 'RST'[i], 'end'); this.mw(`M34 ${y}H70`, s => [s.p, run(s)]).mw(`M94 ${y}H154`, s => [s.p, run(s)]).mw(`M178 ${y}H236M264 ${y}H${[318, 312, 318][i]}`, s => [run(s), run(s)]).mcon('MCCB', 82, y, s => s.p).mcon('MC', 166, y, on); });
    this.hit('MCCB', 60, 28, 46, 88, T(82, 112, 'MCCB')).hit('MC', 142, 28, 48, 88, T(166, 112, 'MC 主接点')).hit('THR', 226, 28, 50, 88, [44, 66, 88].map(y => `<path class="s" d="M236 ${y}V${y - 8}H250V${y + 8}H264V${y}"/>`).join('') + T(250, 112, 'THR ヒータ'))
      .hit('M', 306, 30, 72, 72, `<circle class="load" cx="342" cy="66" r="30"/>${T(342, 64, 'M', 'middle', 'b')}${T(342, 81, '3〜')}`, 'mM'); return this;
  }
  /* 主回路: 単線図で2台 */
  main1(list) {
    this.x += T(16, 20, '主回路　三相200V（単線図）', 'start', 'b');
    list.forEach(([mc, th, m, name, run], i) => { const y = 50 + i * 46; this.mw(`M16 50V${y}H70`, s => [s.p, run(s)]).mw(`M94 ${y}H154`, s => [s.p, run(s)]).mw(`M178 ${y}H236M264 ${y}H322`, s => [run(s), run(s)]).mcon('MCCB', 82, y, s => s.p).mcon(mc, 166, y, s => s[mc]);
      this.x += `<path class="s" d="M36 ${y + 6}l6-12M42 ${y + 6}l6-12M48 ${y + 6}l6-12"/>`; this.hit(mc, 142, y - 14, 48, 38, T(166, y + 20, mc)).hit(th, 226, y - 14, 50, 38, `<path class="s" d="M236 ${y}V${y - 7}H250V${y + 7}H264V${y}"/>` + T(250, y + 22, th)).hit(m, 318, y - 20, 70, 40, `<circle class="load" cx="340" cy="${y}" r="17"/>${T(340, y + 5, 'M', 'middle', 'b')}${T(386, y + 5, name, 'end')}`, 'm' + m); }); return this;
  }
  /* 端子番号: MC・補助継電器は□3-□4(a)/□1-□2(b)、形MYは9-5-1など、タイマは□7-□8/□5-□6 */
  number(m) {
    const by = {}; this.c.forEach(c => (by[c.dev] ||= []).push(c)); const pb = m.push.map(p => p[0]), rl = Object.fromEntries(m.relays.map(r => [r.k, r])); this.kind = {};
    const iec = (l, a, b, one) => l.forEach((c, i) => { const p = one && l.length === 1 ? '' : i + 1; c.n = (c.t === 'a' ? a : b).map(d => p + '' + d); });
    for (const d in by) { const l = by[d];
      if (/^MC/.test(d) || (rl[d] && !rl[d].timer && l.length > 4)) { iec(l, [3, 4], [1, 2]); this.kind[d] = 'mc'; } else if (/^THR/.test(d)) l.forEach(c => c.n = c.t === 'b' ? ['95', '96'] : ['97', '98']);
      else if (rl[d]?.timer) { iec(l, [7, 8], [5, 6]); this.kind[d] = 'tm'; } else if (rl[d]) { this.kind[d] = 'my'; l.forEach((c, i) => { const k = l.length < 3 ? [1, 4][i] : i + 1; c.n = [8 + k + '', (c.t === 'a' ? 4 : 0) + k + '']; }); }
      else if (d === 'COS') iec(l, [3, 4], [1, 2]); else if (pb.includes(d)) iec(l, [3, 4], [1, 2], 1); }
    this.l.forEach(l => { const k = this.kind[l.dev]; l.n = l.kind === 'lamp' ? ['X1', 'X2'] : k === 'my' ? ['13', '14'] : k || l.kind === 'coil' && !/^[CT]52$/.test(l.dev) ? ['A1', 'A2'] : null; });
    const at = {}; this.l.forEach(l => (at[l.home] ||= []).push(l)); this.c.forEach(c => { let h = c.home; const o = this.c.find(q => q.y === h && q !== c); if (!at[h] && o) h = o.home; c.feeds = at[h] || []; }); return this;
  }
  terms(d) { return { con: this.c.filter(c => c.dev === d), load: this.l.filter(l => l.dev === d) }; }
  compile() {
    const P = new Map(), key = p => p[0] + ',' + p[1], add = p => P.set(key(p), p), id = new Map(); this.w.forEach(w => w.forEach(add)); [...this.c, ...this.l].forEach(c => { add(c.a); add(c.b); }); [...this.f].forEach(f => add(f.a)); this.e.forEach(add);
    const seen = new Set(); this.seg = [];
    this.w.forEach(([a, b]) => { const h = a[1] === b[1], q = [...P.values()].filter(p => h ? p[1] === a[1] && p[0] >= Math.min(a[0], b[0]) && p[0] <= Math.max(a[0], b[0]) : p[0] === a[0] && p[1] >= Math.min(a[1], b[1]) && p[1] <= Math.max(a[1], b[1])).sort((u, v) => u[0] - v[0] || u[1] - v[1]);
      for (let i = 1; i < q.length; i++) { const k = key(q[i - 1]) + '|' + key(q[i]); if (!seen.has(k)) { seen.add(k); this.seg.push([q[i - 1], q[i]]); } } });
    const n = p => { const k = typeof p === 'string' ? p : key(p); if (!id.has(k)) id.set(k, id.size); return id.get(k); };
    this.ed = [...this.seg.map(([a, b]) => ({ a: n(a), b: n(b), g: () => 1e4 })), ...this.c.map(c => ({ a: n(c.a), b: n(c.b), g: s => c.fn(s) ? 1e3 : 0 })), ...this.l.map(l => ({ a: n(l.a), b: n(l.b), g: s => l.gf ? l.gf(s) : l.g })), ...this.f.map(f => ({ a: n(f.a), b: n('E'), g: s => f.fn(s) ? 1e3 : 0 })), ...this.e.map(e => ({ a: n(e), b: n('E'), g: () => 1e4 }))];
    this.src = n([X0, this.y0]); this.ret = n([X1, this.y0]); this.N = id.size; this.key = ''; this.fx = [];
    this.pts = [{ x: X0, y: this.y0, t: '左の母線（上端）' }, { x: X1, y: this.y0, t: '右の母線（上端）' }, ...[...this.c, ...this.l].flatMap(e => [e.a, e.b].map((p, i) => ({ x: p[0], y: p[1], e, i })))].map(p => ({ ...p, n: n([p.x, p.y]) })); return this;
  }
  /* 節点方程式（電源=1V、右母線=0V）。状態が変わったときだけ解き直す */
  gs(S) { const g = this.ed.map(e => e.g(S)); this.fx.forEach(f => g[f.i] = f.g); return g; }
  volts(g, fixes, ex) {
    const N = this.N, M = Array.from({ length: N }, () => new Float64Array(N + 1));
    [...this.ed, ...(ex ? [ex] : [])].forEach((e, i) => { const c = i < g.length ? g[i] : ex.v; if (!c) return; M[e.a][e.a] += c; M[e.b][e.b] += c; M[e.a][e.b] -= c; M[e.b][e.a] -= c; }); for (let i = 0; i < N; i++) M[i][i] += 1e-8;
    const fix = (i, v) => { M[i].fill(0); M[i][i] = 1; M[i][N] = v; }; fixes.forEach(([i, v]) => fix(i, v));
    for (let c = 0; c < N; c++) { let p = c; for (let r = c + 1; r < N; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = c + 1; r < N; r++) { const f = M[r][c] / M[c][c]; if (f) for (let j = c; j <= N; j++) M[r][j] -= f * M[c][j]; } }
    const V = new Float64Array(N); for (let i = N - 1; i >= 0; i--) { let s = M[i][N]; for (let j = i + 1; j < N; j++) s -= M[i][j] * V[j]; V[i] = s / M[i][i]; } return V;
  }
  /* テスター。電圧は高抵抗の計器をつないで解き、浮いた電線は0Vと読む。導通は2点間に電圧をかけて抵抗を求める */
  meterV(S, live, a, b) { if (!live || a === b) return 0; const V = this.volts(this.gs(S), [[this.src, 1], [this.ret, 0]], { a, b, v: 1e-4 }); return V[a] - V[b]; }
  meterR(S, a, b) { if (a === b) return 0; const g = this.gs(S), V = this.volts(g, [[a, 1], [b, 0]]); let I = 0; this.ed.forEach((e, i) => { if (e.a === a) I += g[i] * (V[e.a] - V[e.b]); if (e.b === a) I += g[i] * (V[e.b] - V[e.a]); }); return I < 1e-5 ? Infinity : 1 / I; }
  solve(S, live) {
    const g = this.gs(S), k = (live ? 1 : 0) + g.join(); if (k === this.key) return this.net; this.key = k; const V = this.volts(g, [[this.src, live ? 1 : 0], [this.ret, 0]]);
    const I = this.ed.map((e, i) => g[i] * (V[e.a] - V[e.b])), on = {}, lum = {}, o = this.seg.length + this.c.length; this.l.forEach((l, i) => { const v = Math.abs(I[o + i] / l.g); lum[l.dev] = v; on[l.dev] = v > .6; });
    return this.net = { con: this.c.map((_, i) => Math.abs(I[this.seg.length + i]) > .025), on, lum, short: Math.max(0, ...this.f.map((_, i) => Math.abs(I[o + this.l.length + i]))), seg: this.seg.map((_, i) => [V[this.ed[i].a] > .25, Math.abs(I[i]) > .025]) };
  }
  html() {
    const ld = l => { const c = l.x, y = l.y, coil = l.kind === 'coil' || l.kind === 'sol'; return `<g class="dv" data-dev="${l.dev}" id="sc-${l.dev}"><rect class="hit" x="${c - 26}" y="${y - 20}" width="52" height="40"/>${coil ? `<rect class="load" x="${c - 18}" y="${y - 13}" width="36" height="26"/>${l.kind === 'sol' ? `<path class="s" d="M${c - 18} ${y + 13}L${c + 18} ${y - 13}"/>` : ''}` : l.kind === 'bz' ? `<path class="load" d="M${c - 14} ${y + 12}V${y - 12}A14 12 0 0 1 ${c + 14} ${y - 12}V${y + 12}Z"/>` : l.kind === 'bell' ? `<path class="load" d="M${c - 15} ${y + 9}A15 17 0 0 1 ${c + 15} ${y + 9}Z"/><circle class="load" cx="${c}" cy="${y + 13}" r="3"/>` : `<circle class="load" cx="${c}" cy="${y}" r="14"/><path class="s" d="M${c - 10} ${y - 10}l20 20M${c + 10} ${y - 10}l-20 20"/>`}${l.kind === 'coil' ? T(c, y + 5, l.label, 'middle', 'in') : l.x > 300 ? T(c - 22, y - 7, l.label, 'end') : T(c, y - 19, l.label)}${l.n && l.x > 300 ? T(c - 21, y + 13, l.n[0], 'end', 'tn') + T(c + 20, y + 13, l.n[1], 'start', 'tn') : ''}</g>`; };
    const gnd = (x, y) => `<path class="s" d="M${x} ${y}v9M${x - 10} ${y + 9}h20M${x - 6} ${y + 13}h12M${x - 3} ${y + 17}h6"/>`;
    return this.x + this.m.map(([d]) => `<path class="wi mw" d="${d}"/>`).join('') + this.seg.map(([a, b]) => `<path class="wi sw" d="M${a}L${b}"/>`).join('') + this.e.map(e => gnd(...e)).join('')
      + this.mc.map((s, i) => `<path class="s bl" id="mb${i}"/>`).join('') + this.c.map((s, i) => `<g class="dv ct" data-dev="${s.dev}"><rect class="hit" x="${s.x - 24}" y="${s.y - (s.kind ? 28 : 14)}" width="48" height="${s.kind ? 57 : 43}"/><path class="s bl" id="b${i}"/>${s.t === 'b' ? `<path class="s" d="M${s.x + 12} ${s.y}V${s.y - 9}"/>` : ''}${s.kind ? `<path class="s" transform="translate(${s.x} ${s.y})" d="${act[s.kind]}"/>` : ''}${T(s.x, s.y + 24, s.label)}${s.n ? T(s.x - 13, s.y + 11, s.n[0], 'end', 'tn') + T(s.x + 14, s.y + 11, s.n[1], 'start', 'tn') : ''}</g>`).join('') + this.l.map(ld).join('')
      + this.f.map((f, i) => `<g class="flt" id="fl${i}"><path d="M${f.x} ${f.y}v12" stroke="#ff4a3a" stroke-width="3"/><path transform="translate(${f.x + 1} ${f.y + 22}) scale(.62)" d="M4-20-12 3H-2L-6 21 12-5H2Z" fill="#ff4a3a"/>${gnd(f.x, f.y + 32)}</g>`).join('');
  }
  update(S, net, extra) {
    const cl = this.c.map(c => !!c.fn(S)), mcl = this.mc.map(c => !!c.fn(S)), mw = this.m.map(m => m[1](S)), key = this.key + cl + mcl + mw + JSON.stringify(extra); if (key === this.shown) return; this.shown = key;
    const k = ([v, i]) => 'wi ' + (i ? 'i' : v ? 'v' : ''); $$('#dia .sw').forEach((e, i) => e.setAttribute('class', k(net.seg[i]) + ' sw')); $$('#dia .mw').forEach((e, i) => e.setAttribute('class', k(mw[i]) + ' mw'));
    const bl = (el, s, c, b) => { el.setAttribute('d', !b ? `M${s.x - 12} ${s.y}L${s.x + 12} ${s.y - (c ? 0 : 11)}` : `M${s.x - 12} ${s.y}L${s.x + (c ? 14 : 11)} ${s.y + (c ? -6 : 9)}`); el.classList.toggle('cl', c); };
    this.c.forEach((s, i) => bl($('#b' + i), s, cl[i], s.t === 'b')); this.mc.forEach((s, i) => bl($('#mb' + i), s, mcl[i])); this.f.forEach((f, i) => $('#fl' + i).style.display = f.fn(S) ? '' : 'none');
    const lit = { ...net.lum, ...extra }; for (const d in lit) { const e = $('#sc-' + d); if (!e) continue; const v = +lit[d]; e.classList.toggle('lit', v > .6); e.classList.toggle('dim', v > .3 && v <= .6); }
  }
}

/* ================= 3Dの部品集 ================= */
const TRIP = 1.32;
function makeMods(dia) {
  const R = window.RK, { M, std, box, cyl, rbox, winding, kit, lamp, at, tube } = R, TH = THREE, k = kit(), an = [], no = [0, 0, 0], PH = [std(0xb3261e, 0, .5), std(0xe8e8e2, 0, .5), std(0x2458a6, 0, .5)];
  const P = (id, ...o) => k.part(id, '', '', no, ...o), ap = (v, g, r, dt) => v + (g - v) * Math.min(1, r * dt), xs = [2.7, 3.7, 4.7], C = M.glass;
  /* 元の座標で組んだ部品を、中心(cx,cy)基準で(x,y)へ縮尺sで置く */
  const place = (id, x, y, s, cx, cy, ...o) => { const i = new TH.Group(), g = new TH.Group(); i.position.set(-cx, -cy, 0); i.add(...o.flat(3)); g.add(i); g.position.set(x, y, 0); g.scale.setScalar(s); P(id, g); return (a, b, c) => ['', x + (a - cx) * s, y + (b - cy) * s, c * s]; };
  const flow = (p, o) => { const f = k.flow(p, o); f.rebuild(); an.push(dt => f.step(dt)); return f; };
  const label = (t, x, y, w = 1.3, z = 1.25) => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f4f4ee'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#1b1c1c'; g.font = '600 40px "BIZ UDPGothic","Noto Sans CJK JP","Hiragino Sans",sans-serif'; g.textAlign = 'center'; g.fillText(t, 128, 47, 246); const m = new TH.CanvasTexture(c); m.encoding = TH.sRGBEncoding; const p = at(new TH.Mesh(new TH.PlaneGeometry(w, w / 4), new TH.MeshBasicMaterial({ map: m, toneMapped: false })), x, y, z); p.userData.skip = true; k.root.add(p); };
  const terms = {}, mark = (id, o) => terms[id] = { ...terms[id], ...o };
  const X = { terms, mark, M, std, box, cyl, rbox, winding, tube, at, k, an, P, ap, PH, flow, label, lampMat: lamp, clear: C,
    phase: (x, s = 1) => xs.map(v => x + (v - 4.55) * s),
    panel(plate = true) { P('box', box(11.4, 13.4, .3, M.cream, 7, -.2, -1.6), box(.25, 13.4, 3, M.cream, 1.3, -.2, -.1), box(.25, 13.4, 3, M.cream, 12.7, -.2, -.1), box(11.6, .25, 3, M.cream, 7, 6.5, -.1), box(11.6, .25, 3, M.cream, 7, -6.9, -.1)); if (plate) P('plate', box(4.2, 8.6, .25, M.grey, 10, -2.3, 1.1), box(1, 5, .3, M.grey, 10, -2.3, -.1)); },
    wires(x, s, ys) { P('wires', X.phase(x, s).flatMap((q, i) => ys.map(([a, b]) => cyl(.12 * s, a - b, PH[i], q, (a + b) / 2, 0)))); },
    MCCB(id, x, y, s = 1, key = 'p') { const lv = box(.7, .9, .5, M.white, 3.7, 4.6, 1.15); place(id, x, y, s, 3.7, 4.6, rbox(3.4, 2.2, 1.9, .12, M.black, 3.7, 4.6, 0), box(1.1, 1.6, .1, M.grey, 3.7, 4.6, .98), lv); an.push((dt, S) => lv.position.y = 4.6 + (S[key] ? .3 : -.3)); const q = {}; [2.7, 3.7, 4.7].forEach((v, i) => { q[`${i * 2 + 1}/L${i + 1}`] = [x + (v - 3.7) * s, y + 1.15 * s, .6]; q[`${i * 2 + 2}/T${i + 1}`] = [x + (v - 3.7) * s, y - 1.15 * s, .6]; }); mark(id, { at: [x, y, 0, 11 * s], p: q }); },
    MC(id, x, y, s = 1) {
      const mov = new TH.Group(); mov.add(box(4.5, .5, .4, M.white, 4.4, .8, .75), ...xs.map(q => box(.45, 1.5, .1, M.copper, q, .8, .42)), ...xs.flatMap(q => [.3, 1.3].map(v => cyl(.16, .16, M.silver, q, v, .33, 'z'))), box(1.5, 1.7, .4, M.steel, 6.05, .8, .75), box(.4, .5, .5, M.white, 5, .8, .75));
      const f = place(id, x, y, s, 4.55, .8, rbox(5.6, 3.6, 2.6, .15, C, 4.55, .8, .1), box(5.6, 3.6, .2, M.black, 4.55, .8, -1.2), xs.flatMap(q => [box(.42, 1.4, .14, M.copper, q, 1.95, .02), box(.42, 1.4, .14, M.copper, q, -.35, .02), cyl(.16, .14, M.silver, q, 1.3, .14, 'z'), cyl(.16, .14, M.silver, q, .3, .14, 'z')]), winding(.62, .9, 9, M.copper, 6.05, .8, -.5, 'z'), cyl(.36, 1.3, M.steel, 6.05, .8, -.45, 'z'), box(1.5, 1.7, .2, M.steel, 6.05, .8, -1.05), mov);
      const tm = dia.terms(id), q = {}, scr = [], P3 = (n, a, b, c) => { q[n] = f(a, b, c).slice(1); scr.push(cyl(.13, .12, M.brass, a, b, c, 'z')); }; xs.forEach((v, i) => { q[`${i * 2 + 1}/L${i + 1}`] = f(v, 2.6, .2).slice(1); q[`${i * 2 + 2}/T${i + 1}`] = f(v, -1, .2).slice(1); });
      P3('A1', 5.75, 2.35, 1.5); P3('A2', 6.75, 2.35, 1.5); tm.con.forEach((c, i) => { P3(c.n[0], 5.55 + i * .55, -.25, 1.75); P3(c.n[1], 5.55 + i * .55, -.8, 1.75); }); place(id, x, y, s, 4.55, .8, box(2.5, 1.15, .3, M.black, 6.35, -.52, 1.52), scr); mark(id, { at: [x, y, 0, 11 * s], p: q });
      const fx = flow([f(6.05, .8, -1), f(6.05, .8, .7), f(6.05, 1.55, .7), f(6.05, 1.55, -1)], { n: 12, closed: true, color: 0x2f7dff, size: .1 * s, speed: .5 }); let a = 0; an.push((dt, S, on) => { a = ap(a, S[id] ? 1 : 0, 16, dt); mov.position.z = .3 - .24 * a; fx.on = on[id]; }); return f;
    },
    THR(id, x, y, s = 1, q = '') {
      const hm = std(0x8a5a3a, .4, .5); hm.emissive = new TH.Color(0xff3a08); hm.emissiveIntensity = 0;
      const st = xs.map(v => { const g = at(new TH.Group(), v, -2.15, .35); g.add(box(.09, 2, .5, M.brass, -.045, -1, 0), box(.09, 2, .5, M.steel, .045, -1, 0)); return g; }), ht = xs.map(v => { const o = winding(.33, 1.3, 7, hm, 0, 0, 0).children[0]; o.userData.skipHl = true; const g = at(new TH.Group(), v, -3, .35); g.add(o); return g; });
      const sl = box(3.4, .22, .3, M.white, 4.35, -4.25, .8), lv = at(new TH.Group(), 6.2, -4.3, .8); lv.add(box(.16, 1.5, .25, M.dark, 0, .75, 0), cyl(.14, .3, M.silver, .1, 1.35, 0, 'x')); const fg = box(.5, .25, .1, new TH.MeshStandardMaterial({ color: 0x1b1b1b }), 5.8, -4.55, 1.5); fg.userData.skipHl = true;
      const f = place(id, x, y, s, 4.55, -3.25, [5.55, 5.98, 6.5, 6.93].map(v => cyl(.13, .12, M.brass, v, -1.95, 1.5, 'z')), rbox(5.6, 3.1, 2.6, .15, C, 4.55, -3.25, .1), box(5.6, 3.1, .2, M.black, 4.55, -3.25, -1.2), st, ht, sl, lv, box(.12, .6, .3, M.brass, 5.75, -2.9, .8), cyl(.13, .2, M.silver, 5.9, -2.95, .8, 'x'), box(.12, .6, .3, M.brass, 6.95, -2.9, .8), cyl(.13, .2, M.silver, 6.83, -2.95, .8, 'x'), cyl(.28, .5, std(0x2458a6, 0, .4), 6.7, -4.35, 1.5, 'z'), fg);
      const tp = {}; ['95', '96', '97', '98'].forEach((n, i) => tp[n] = f([5.55, 5.98, 6.5, 6.93][i], -1.95, 1.5).slice(1)); xs.forEach((v, i) => { tp[`${i * 2 + 1}/L${i + 1}`] = f(v, -1.75, .5).slice(1); tp[`${i * 2 + 2}/T${i + 1}`] = f(v, -4.8, .5).slice(1); }); mark(id, { at: [x, y, 0, 11 * s], p: tp });
      let a = 0; an.push((dt, S) => { const th = S['th' + q], tr = S['trip' + q], b = Math.min(TRIP, th) * .3; a = ap(a, tr ? 1 : 0, 18, dt); st.forEach(o => o.rotation.z = b * .75); sl.position.x = 4.1 + b * 1.3; lv.rotation.z = (tr ? 0 : .08) - a * .3; fg.material.color.set(tr ? 0xff6a13 : 0x1b1b1b); hm.emissiveIntensity = Math.max(0, th - .6) * 2.2; });
    },
    relay(id, x, y, s = 1, timer = 0) {
      const arm = at(new TH.Group(), 9.05, 5.35, 0); arm.add(box(1.7, .12, .8, M.dark, .8, 0, 0), box(.7, .08, .4, M.brass, 1.9, .05, 0), cyl(.1, .16, M.silver, 2.15, .02, 0)); const hand = at(new TH.Group(), 10, 4.6, 1.05); hand.add(box(.1, .7, .06, M.red, 0, .35, 0));
      const tm = dia.terms(id), q = {}, ns = [...new Set([...(tm.load[0]?.n || []), ...tm.con.flatMap(c => c.n)])], scr = ns.map((n, i) => { const a = 8.75 + (i % 6) * .5, b = i < 6 ? 3.42 : 3.15; q[n] = [x + (a - 10) * s, y + (b - 4.6) * s, 1 * s]; return cyl(.1, .1, M.brass, a, b, .98, 'z'); }); mark(id, { at: [x, y - .4 * s, 0, 9 * s], p: q });
      place(id, x, y, s, 10, 4.6, scr, rbox(3, 2.6, 1.9, .12, C, 10, 4.6, 0), box(3, .3, 1.9, M.black, 10, 3.3, 0), winding(.42, 1.3, 9, M.copper, 9.8, 4.35, 0), cyl(.2, 1.7, M.steel, 9.8, 4.4, 0), box(.14, 1.9, .8, M.steel, 8.95, 4.4, 0), cyl(.1, .16, M.silver, 11.2, 5.2, 0), box(.1, 1.8, .3, M.brass, 11.2, 4.3, 0), arm, timer ? [cyl(.85, .06, M.white, 10, 4.6, 1, 'z'), hand] : []);
      const fx = flow([[9.8, 3.6], [9.8, 5.3], [8.95, 5.3], [8.95, 3.6]].map(([a, b]) => ['', x + (a - 10) * s, y + (b - 4.6) * s, .3]), { n: 9, closed: true, color: 0x2f7dff, size: .09, speed: .5 }); let a = 0; an.push((dt, S, on, lum, prog) => { a = ap(a, S[id] ? 1 : 0, 16, dt); arm.rotation.z = .16 * (1 - a); fx.on = on[id]; if (timer) hand.rotation.z = -(S[id] ? 1 : prog[id] || 0) * 5.4; });
    },
    lamp(id, x, y, col, t, w = 1.15) { const m = lamp(col), l = cyl(.42, .35, m, x, y, 1.45, 'z', .36); l.userData.skipHl = true; P(id, l, cyl(.55, .2, M.steel, x, y, 1.25, 'z')); if (t) label(t, x, y - .85, w); an.push((dt, S, on, lum) => m.emissiveIntensity = 1.7 * (lum[id] || 0)); },
    knob(id, x, y, names, pos) { const n = at(new TH.Group(), x, y, 1.5); n.add(cyl(.62, .4, M.black, 0, 0, 0, 'z'), box(.2, 1.15, .3, M.white, 0, .1, .3)); P(id, n, cyl(.8, .15, M.steel, x, y, 1.28, 'z')); names.forEach(([t, dx]) => label(t, x + dx, y + (dx ? .35 : .98), dx ? 1.05 : .8)); let a = 0; an.push((dt, S) => { a = ap(a, pos(S), 12, dt); n.rotation.z = a; }); },
    push(id, x, y, col, t, w = 1.3) { const b = cyl(.5, .5, std(col, 0, .4), x, y, 1.55, 'z'); P(id, b, cyl(.66, .2, M.steel, x, y, 1.28, 'z')); label(t, x, y - .92, w); let a = 0; an.push((dt, S) => { a = ap(a, S[id] ? 1 : 0, 18, dt); b.position.z = 1.55 - a * .22; }); },
    bz(id, x, y) { const b = cyl(.62, .4, M.black, x, y, 1.4, 'z'); P(id, b, [-.25, 0, .25].map(v => box(.7, .07, .05, M.cream, x, y + v, 1.62))); an.push((dt, S, on) => b.position.x = x + (on[id] ? Math.sin(performance.now() / 18) * .04 : 0)); },
    /* 横置きモータ。軸は+x側に出る。戻り値を回すと回転子が回る */
    motor(id, x, y, z = 0, s = 1) { const r = at(new TH.Group(), x, y, z), g = at(new TH.Group(), x, y, z), w = winding(.95, 1.8, 12, M.copper, 0, 0, 0, 'x'); w.remove(w.children[1]); r.add(cyl(.55, 1.9, M.dark, 0, 0, 0, 'x'), cyl(.15, 4.2, M.steel, .7, 0, 0, 'x'), box(1.9, .06, .2, M.red, 0, .55, 0)); g.add(cyl(1.3, 2.8, C, 0, 0, 0, 'x'), cyl(1.38, .25, M.dark, -1.4, 0, 0, 'x'), cyl(1.38, .25, M.dark, 1.4, 0, 0, 'x'), box(2.4, .3, 2, M.dark, 0, -1.45, 0), w); r.scale.setScalar(s); g.scale.setScalar(s); P(id, g, r); return r; },
    gauge(id, x, y, z, max, key, r = 1) { const n = at(new TH.Group(), x, y, z + .2); n.add(box(.08 * r, .75 * r, .05, M.red, 0, .3 * r, 0)); const tk = [...Array(11)].map((_, i) => { const a = (225 - i * 27) * Math.PI / 180, b = box(.05 * r, .18 * r, .03, M.black, x + Math.cos(a) * .78 * r, y + Math.sin(a) * .78 * r, z + .14); b.rotation.z = a - Math.PI / 2; return b; }); P(id, cyl(r, .2, M.dark, x, y, z, 'z'), cyl(.92 * r, .06, M.white, x, y, z + .1, 'z'), tk, n); an.push((dt, S) => n.rotation.z = (135 - Math.min(1, S[key] / max) * 270) * Math.PI / 180); },
    power(from, tail, fn, s = 1) { X.phase(from, s).forEach((x, i) => { const f = flow([['', x, 6.4, .3], ['', x, 2.2, .3], ['', x, 1.3, .45], ['', x, -2, .3], ['', x, -4.6, .5], ['', x, -6, .4], ...tail.map(t => ['', t[0], t[1], t[2] + i * .12])], { n: 30, size: .12, speed: .1 }); an.push((dt, S, on) => f.on = fn(S, on) && !S.blind && S.oph !== i); }); },
  };
  return X;
}
/* サーマルの熱モデル: 時定数300秒。過負荷12倍・冷却45倍で表示 */
const heat = (S, q, i, dt) => { S['th' + q] += (i * i - S['th' + q]) * dt * (i > 3 ? 1 : i ? 12 : 45) / 300; if (S['th' + q] >= TRIP && !S['trip' + q]) { S['trip' + q] = true; S['th' + q] = TRIP; } };

/* ================= 進行 ================= */
const MC = {}, GROUP = { sequence: ['sequence', 'jetpump', 'compressor', 'oilpump', 'cooling', 'stardelta', 'gatehoist', 'unit', 'genset'], control: ['dc', 'antipump', 'dsorder', 'lockout', 'genprot', 'reclose', 'ac', 'alarm'], trouble: ['trouble', 'trouble-dc', 'trouble-unit'] };
const three3 = () => three[m.base || m.id];
let m = null, S = null, net = null, rel = '*', wait = {}, V = null, three = {}, cam = [0, 0, 0, 38, .12, .2], goal = [...cam], hot = [], pick = null, tab = null, si = 0, frozen = false, snaps = [], hist = [], tNow = 0, press = 0, held = null, note = '', prog = {};
const can = k => rel === '*' || rel.split(' ').includes(k), CAMS = { all: [0, 0, 0, 38, .12, .2], panel: [7, -.2, 0, 24, .22, .1], left: [-6.5, -.3, 0, 23, .18, .16] };
const camOf = c => [...((m.cams || {})[c] || CAMS[c])];
const solve = () => { m.sense?.(S); return net = m.dia.solve(S, !!m.live(S)); };
function tick(dt, fz) {
  solve();
  m.relays.forEach(({ k, d = .12, timer }) => { const want = net.on[k] || (Q?.stuck === k && S[k]); if (want === S[k] || !can(k)) { wait[k] = 0; prog[k] = 0; return; } wait[k] = (wait[k] || 0) + dt; const need = timer && want ? d : .12; prog[k] = timer && want ? Math.min(1, wait[k] / need) : 0; if (wait[k] >= need) { S[k] = want; wait[k] = 0; } });
  solve(); m.step?.(S, net, dt, can); if (!fz && (!m.T || (S.flow && S.fix == null))) m.phys?.(S, net.on, dt); return solve();
}
const HL = new Map(), hl = x => { if (!HL.has(x)) { const c = x.clone(); if (c.emissive) { c.emissive.set(0xffe000); c.emissiveIntensity = .28; } HL.set(x, c); } return HL.get(x); };
/* 選んだ機器の端子一覧。役割は図の結線から読み取る */
const TC = { a: '#ffe81f', b: '#5ff0c0', coil: '#6fb6ff', main: '#ff8f5a', lamp: '#6fb6ff' };
let trows = [], tpick = null;
function termTable() {
  const t = m.dia.terms(pick), k = m.dia.kind[pick], R = trows = [], nm = l => l.label.replace(/^[A-Z]+\d? /, '') || l.dev, mainDev = /^(MC\d?|THR\d?|MCCB)$/.test(pick);
  if (mainDev) { R.push({ n: '1・3・5', c: 'main', t: '主回路の電源側（L1・L2・L3）', u: pick === 'MCCB' ? '受電したR・S・T相をつなぐ。' : /^MC/.test(pick) ? 'MCCBから来るR・S・T相をつなぐ。' : 'MCの負荷側からモータの電流を受ける。' }); R.push({ n: '2・4・6', c: 'main', t: '主回路の負荷側（T1・T2・T3）', u: pick === 'MCCB' ? 'MCと制御回路へ電源を渡す。' : /^MC/.test(pick) ? 'サーマルリレーを通ってモータへ。' : 'モータのU・V・Wへ。2本を入れ替えると逆に回る。' }); }
  t.load.forEach(l => R.push({ n: l.n ? l.n.join('-') : '2本', c: l.kind === 'lamp' ? 'lamp' : 'coil', l: l.dev, t: l.kind === 'lamp' ? '表示灯の端子' : l.kind === 'bz' || l.kind === 'bell' ? '警報器の端子' : 'コイルの端子', u: l.kind === 'lamp' ? '電圧がかかると点灯する。' : l.kind === 'bz' || l.kind === 'bell' ? '電圧がかかると鳴る。' : 'ここに電圧がかかると動作する。' + (k === 'my' ? '形MYでは13・14がコイル。' : '') }));
  t.con.forEach(c => { const self = c.t === 'a' && c.feeds.some(l => l.dev === pick) , tm = k === 'tm', f = c.feeds.map(l => l.kind === 'lamp' ? `表示灯「${nm(l)}」をつける` : l.kind === 'bz' ? 'ブザーを鳴らす' : l.kind === 'bell' ? 'ベルを鳴らす' : l.kind === 'sol' ? '電磁弁を動かす' : c.t === 'a' ? `${l.dev}のコイルに電流を流す条件` : `動作すると${l.dev}のコイルを切る`);
    R.push({ n: c.n ? c.n.join('-') : '2本', c: c.t, i: m.dia.c.indexOf(c), t: (tm ? '限時' : '') + (c.t === 'a' ? 'a接点（動作で閉じる）' : 'b接点（動作で開く）'), u: self ? '自己保持。自分のコイルへ電流を流し続ける。' : [...new Set(f)].join('。') + '。', g: tm ? '時間差をつけて始動・停止・切替をする回路にも使えます。' : c.t === 'a' ? 'ほかに、運転表示、次の機器の始動条件、監視装置への信号にも使えます。' : 'ほかに、停止表示、同時運転を防ぐインタロック、停止指令にも使えます。' }); });
  if (/^(M|M1|M2|FB)$/.test(pick) && !t.con.length && !t.load.length) R.push({ n: 'U・V・W', c: 'main', t: 'モータの端子', u: 'サーマルリレーの2・4・6からつなぐ。外箱は接地端子から大地へ。' });
  if (!R.length) return ''; const z = three3()?.terms[pick];
  return `<div class="row" style="align-items:center;margin:12px 0 2px"><h3 style="font-size:16px">この機器の端子</h3>${z ? '<button id="tz" style="font-size:14px;min-height:38px">3Dで端子を拡大</button>' : ''}</div><ul class="tl">${R.map((r, i) => `<li><button data-r="${i}" style="--k:${TC[r.c]}"><i>${r.n}</i><span>${r.t}</span><em></em><span class="d"><b>この回路では</b>　${r.u}${r.g ? `<br><small>${r.g}</small>` : ''}</span></button></li>`).join('')}</ul>`;
}
function termLive() { $$('#dev .tl button').forEach((b, i) => { const r = trows[i], e = b.querySelector('em'); let t = ''; if (r.i != null) t = m.dia.c[r.i].fn(S) ? net.con[r.i] ? '閉・電流あり' : '閉・電流なし' : '開いている'; else if (r.l) t = net.on[r.l] ? '電圧あり' : (net.lum[r.l] || 0) > .3 ? '半分の電圧' : '電圧なし'; if (e.textContent !== t) { e.textContent = t; e.className = /電流あり|電圧あり/.test(t) ? 'on' : ''; } }); }
$('#dev').onclick = e => { if (e.target.id === 'tz') { const a = three3().terms[pick].at; goal = [a[0], a[1], a[2], Math.max(7, a[3]), .25, .12]; $('#sstage').scrollIntoView({ block: 'nearest' }); return; } const b = e.target.closest('[data-r]'); if (!b) return; const i = +b.dataset.r, r = trows[i]; tpick = tpick === i ? null : i; $$('#dev .tl button').forEach((q, j) => q.setAttribute('aria-pressed', j === tpick)); const ct = $$('#dia .ct'); ct.forEach(q => q.classList.remove('pt')); if (tpick != null && r.i != null) ct[r.i].classList.add('pt'); const ns = r.n.split(/[-・]/); $$('#stm button').forEach(q => q.setAttribute('aria-pressed', tpick != null && ns.some(n => q.dataset.n === n || q.dataset.n.startsWith(n + '/')))); };
const vtab = v => { $$('#vtab button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); ['dev', 'tcb', 'cmp', 'cht', 'nt'].forEach(i => $('#' + i).hidden = i !== v); }; $('#vtab').onclick = e => e.target.dataset.v && vtab(e.target.dataset.v);
$('#numb').onclick = e => { const o = $('#dia').classList.toggle('nonum'); e.target.setAttribute('aria-pressed', !o); };
function paint() {
  tpick = null; $$('#dia .pt').forEach(e => e.classList.remove('pt')); const tp = three3()?.terms[pick]?.p || {}; $('#stm').innerHTML = Object.keys(tp).map(n => `<button data-n="${n}" style="--k:${/\//.test(n) ? TC.main : TC[m.dia.terms(pick).con.find(c => c.n?.includes(n))?.t || 'coil']}">${n.split('/')[0]}</button>`).join('');
  const on = pick ? [pick] : hot; $$('#dia .dv').forEach(e => e.classList.toggle('hl', on.includes(e.dataset.dev))); $$('#tags button').forEach(e => e.setAttribute('aria-pressed', on.includes(e.dataset.dev)));
  three3()?.k.parts.forEach(p => p.g.traverse(o => { if (!o.isMesh || o.userData.skipHl || (o.userData.m0 || o.material).transparent) return; o.userData.m0 ||= o.material; o.material = pick === p.id ? hl(o.userData.m0) : o.userData.m0; }));
  const d = m.dev[pick]; $('#dev').innerHTML = d ? `<h3>${d[0]}</h3><p>${d[1]}</p>${termTable()}` : '<h3>機器をタップすると説明が出ます</h3><p>図の記号と3Dの機器は同じものを指しています。どちらをタップしても、両方が光ります。</p>';
}
const choose = d => { pick = pick === d || !m.dev[d] ? null : d; paint(); if (pick) vtab('dev'); };
function init3() {
  const st = $('#sstage'); let r;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { $('#swait').textContent = 'この端末では3D表示を利用できません。シーケンス図はそのまま使えます。'; return; }
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setPixelRatio(Math.min(devicePixelRatio, 2)); st.prepend(r.domElement); $('#swait').remove();
  const scene = new THREE.Scene(), c = new THREE.PerspectiveCamera(32, 1, .5, 250); scene.environment = new THREE.PMREMGenerator(r).fromScene(window.RK.envScene(), .03).texture; const sun = new THREE.DirectionalLight(0xfff4e2, 1.4); sun.position.set(-6, 12, 16); scene.add(sun); V = { r, scene, c, w: 1, h: 1 };
  new ResizeObserver(() => { V.w = st.clientWidth || 1; V.h = st.clientHeight || 1; r.setSize(V.w, V.h, false); c.aspect = V.w / V.h; c.updateProjectionMatrix(); }).observe(st);
  const pts = new Map(); let mv = 0, pin = 0;
  st.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); mv = pin = 0; st.setPointerCapture(e.pointerId); });
  st.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); mv += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 1) { goal[4] = cam[4] = Math.max(-1.3, Math.min(1.3, goal[4] - dx * .007)); goal[5] = cam[5] = Math.max(-.3, Math.min(1.4, goal[5] + dy * .007)); } else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) goal[3] = cam[3] = Math.max(7, Math.min(60, goal[3] * pin / d)); pin = d; mv = 99; } });
  const up = e => { if (!pts.delete(e.pointerId)) return; pin = 0; if (e.type !== 'pointerup' || mv > 8 || pts.size) return; const b = st.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, c);
    const h = rc.intersectObject(three3().k.root, true).find(h => m.dev[h.object.userData.part] && h.object.visible); operate(h?.object.userData.part); };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up); st.addEventListener('wheel', e => { e.preventDefault(); goal[3] = cam[3] = Math.max(7, Math.min(60, goal[3] * Math.exp(e.deltaY * .001))); }, { passive: false });
}
function draw3(dt) {
  if (!V) return; const onv = m.T && !Q?.done ? { ...net.on, MC: false, X1: false, C52: false, T52: false, R4: false, R5: false, T48: false, GS: false } : net.on; three3().an.forEach(f => f(dt, S, onv, net.lum, prog)); const tq = three3().terms[pick]?.p; cam = cam.map((v, i) => v + (goal[i] - v) * Math.min(1, dt * 4));
  const [x, y, z, r0, az, el] = cam, d = r0 * Math.max(1, 1.75 * V.h / V.w); V.c.position.set(x + Math.sin(az) * Math.cos(el) * d, y + Math.sin(el) * d, z + Math.cos(az) * Math.cos(el) * d); V.c.lookAt(x, y, z); V.r.render(V.scene, V.c);
  const v = new THREE.Vector3(); $$('#tags button').forEach((b, i) => { const t = m.tags[i]; v.set(t[1], t[2], t[3]).project(V.c); const X = (v.x + 1) / 2 * V.w, Y = (1 - v.y) / 2 * V.h; b.style.display = X > 20 && X < V.w - 20 && Y > 38 && Y < V.h - 12 ? '' : 'none'; b.style.left = X + 'px'; b.style.top = Y + 'px'; if (tq && m.tags[i][0] === pick) b.style.display = 'none'; });
  $$('#stm button').forEach(b => { const p = tq?.[b.dataset.n]; if (!p) return b.style.display = 'none'; v.set(...p).project(V.c); b.style.display = ''; b.style.left = (v.x + 1) / 2 * V.w + 'px'; b.style.top = (1 - v.y) / 2 * V.h + 'px'; });
}
function step(i) {
  const g = m.G[tab], [t, x, o] = g.steps[i]; si = i; snaps[i] = { ...S }; pick = null; o.do?.(S); rel = o.rel ?? ''; wait = {}; frozen = !o.until; hot = o.hl.split(' '); goal = camOf(o.cam || 'all');
  $('#gt').textContent = t; $('#gx').textContent = x; $('#gn').textContent = `${i + 1}／${g.steps.length}`; $('#prev').disabled = !i; $('#next').textContent = i === g.steps.length - 1 ? '最初から' : '次へ'; paint(); follow();
}
/* 縦に長い図では、説明中の機器が見える位置まで図の枠の中をスクロールする */
const follow = () => { const b = $('#dsc'); if (!b.classList.contains('tall') || !b.clientHeight) return; const e = $('#sc-' + CSS.escape(hot[0])) || $$('#dia .dv').find(x => x.dataset.dev === hot[0]); if (e) { const r = e.getBoundingClientRect(), q = b.getBoundingClientRect(); b.scrollTo({ top: b.scrollTop + r.top - q.top - b.clientHeight / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } };
const settle = () => { const o = m.G[tab].steps[si][2]; if (o.until) for (let n = 0; n < 1600 && !frozen; n++) { tick(.05, false); if (o.until(S)) frozen = true; } for (let n = 0; n < 14; n++) tick(.05, true); };
function mode(id) {
  sp = null;
  if (m.T) return tstart(id);
  tab = id; hist = []; note = ''; held = null; const f = id === 'free'; $$('#smode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === id)); $('#guide').hidden = f; $('#ops').hidden = !f;
  if (f) { S = m.fresh(m.free || {}); rel = '*'; frozen = false; hot = []; pick = null; goal = camOf('all'); paint(); ops(); } else { S = m.fresh(m.G[id].init); snaps = []; step(0); }
}
$('#next').onclick = () => { if (si === m.G[tab].steps.length - 1) return mode(tab); settle(); step(si + 1); }; $('#prev').onclick = () => { sp = null; S = { ...snaps[si - 1] }; step(si - 1); };
const reset = q => { if (!S['trip' + q]) return 'サーマルリレーはトリップしていません。'; if (S['th' + q] > .7) return 'まだ熱く、バイメタルが曲がったままなので復帰できません。少し待ってください。'; const b = { ...net.on }; S['trip' + q] = false; solve(); const go = m.relays.some(r => /^MC/.test(r.k) && net.on[r.k] && !b[r.k]); return go ? '復帰と同時に動き出しました。運転の条件が残っていたためです。先に切換を「切」にするのが安全な手順です。' : '復帰しました。'; };
function operate(d) {
  if (m.T) return tpress(d); if (!d) return choose(null); if (tab !== 'free') return choose(d); note = ''; if (m.act?.[d]) { note = m.act[d](S) || ''; pick = null; choose(d); return ops(); } const o = m.ops.find(o => o[0] === d || o[3] === d);
  if (m.push.some(p => p[0] === d)) { if (held) S[held] = false; S[d] = true; held = d; press = .7; } else if (/^THR/.test(d)) note = reset(d.slice(3)); else if (o) { const i = o[2].findIndex(v => v[0] === S[o[0]]); S[o[0]] = o[2][(i + 1) % o[2].length][0]; } pick = null; choose(d); ops();
}
const ops = () => $('#opb').innerHTML = m.ops.map(([k, l, a], i) => `<div><b>${l}</b><div class="row">${a.map(([v, t], j) => `<button data-o="${i}" data-j="${j}" aria-pressed="${S[k] === v}">${t}</button>`).join('')}</div></div>`).join('') + `<div><b>押しボタン・操作</b><div class="row">${[...m.push, ...(m.extra || [])].map(([d, t]) => `<button data-d="${d}">${t}</button>`).join('')}</div></div>`;
$('#opb').onclick = e => { const { o, j, d } = e.target.dataset; if (m.T) return tops(e.target); if (d) return m.act?.[d] ? (note = m.act[d](S) || '', ops()) : operate(d); if (o == null) return; note = ''; S[m.ops[o][0]] = m.ops[o][2][j][0]; ops(); };
$('#smode').onclick = e => e.target.dataset.m && mode(e.target.dataset.m); $('#dia').onclick = e => { if (m.T) return tclick(e); const g = e.target.closest('.dv'); g && operate(g.dataset.dev); }; $('#tags').onclick = e => e.target.dataset.dev && operate(e.target.dataset.dev);
$('#sview').onclick = () => goal = camOf(m.T ? 'panel' : tab === 'free' ? 'all' : m.G[tab].steps[si][2].cam || 'all'); $('#sall').onclick = () => goal = camOf('all');

/* ================= 故障探索 ================= */
let tbeep = false, Q = null, red = null, blk = null, act2 = 'red', meter = 'V', cand = null, moves = 0;
const DN = 'relay-trouble', done = () => { try { return JSON.parse(localStorage.getItem(DN)) || {}; } catch { return {}; } };
/* ---- 主回路（三相）の測定。欠相はどこか1相の1区間が切れた状態 ---- */
const PHN = ['R', 'S', 'T'], LK = ['MCCB', 'w1', 'MC', 'w2', 'THR', 'w3'], LKN = { MCCB: 'MCCBの接点', w1: 'MCCBとMCの間の電線', MC: 'MCの主接点', w2: 'MCとTHRの間の電線', THR: 'サーマルリレーのヒータ', w3: 'モータへ行く電線' };
const POS = [[70, 'MCCB電源側', 'L'], [94, 'MCCB負荷側', 'T'], [154, 'MC電源側', 'L'], [178, 'MC負荷側', 'T'], [236, 'THR電源側', 'L'], [264, 'THR負荷側', 'T'], [0, 'モータ端子', 'U']];
const MP = PHN.flatMap((p, ph) => POS.map(([x, t, k], pos) => ({ main: true, ph, pos, x: x || [314, 308, 314][ph], y: [44, 66, 88][ph], t: `${p}相 ${t}（${k === 'U' ? 'UVW'[ph] : k === 'L' ? `${ph * 2 + 1}/L${ph + 1}` : `${ph * 2 + 2}/T${ph + 1}`}）` })));
const lkOK = (ph, i) => !(Q.mf && Q.mf.ph === ph && Q.mf.el === LK[i]) && (LK[i] === 'MCCB' ? S.p : LK[i] === 'MC' ? S.MC : true), span = (ph, a, b) => { for (let i = Math.min(a, b); i < Math.max(a, b); i++) if (!lkOK(ph, i)) return false; return true; };
const mrun = () => S.p && S.MC, EV = ph => [Math.cos(ph * 2.0944), -Math.sin(ph * 2.0944)];
function pot(p) { if (span(p.ph, 0, p.pos)) return EV(p.ph); if (mrun() && span(p.ph, p.pos, 6)) return EV(p.ph).map(v => v * (S.spin ? .85 : -.5)); return null; } // 切れた相には、回転中は発電電圧、停止中は中性点の電圧が現れる
const mainV = (a, b) => { const p = pot(a), q = pot(b); return p && q ? Math.hypot(p[0] - q[0], p[1] - q[1]) / 1.7321 * 200 : 0; };
const mainR = (a, b) => a.ph === b.ph ? span(a.ph, a.pos, b.pos) ? 0 : Infinity : span(a.ph, a.pos, 6) && span(b.ph, b.pos, 6) ? 1.2 : Infinity;
const mainI = ph => !mrun() ? 0 : Q.mf ? ph === Q.mf.ph ? 0 : S.spin ? 26 : 78 : [15, 22.5, 90][S.jam || 0];
function tmain(dt) { if (!m.T.main) return; S.blind = !Q.done; S.oph = Q.done && Q.mf ? Q.mf.ph : -1; if (!mrun()) S.spin = false; else if (!Q.mf) S.spin = true; S.stall = mrun() && !!Q.mf && !S.spin; S.weak = mrun() && !!Q.mf && !!S.spin; if (Q.hot) { const i = mrun() ? Math.max(mainI(0), mainI(1)) / 15 : 0; heat(S, '', i, dt * (i > 1.05 ? .4 : 1)); } }
const ptName = p => !p ? '未設定' : p.t || `${p.e.label} の${p.e.n ? p.e.n[p.i] + '番' : p.i ? '右側' : '左側'}`;
const segAt = ([x, y]) => m.dia.seg.findIndex(([a, b]) => a[1] === b[1] ? a[1] === y && x > a[0] && x < b[0] : a[0] === x && y > a[1] && y < b[1]);
/* 接点を通さず電線だけでつながった範囲 */
function wireGroup(i) { const g = new Set([i]), k = p => p + ''; for (let grew = true; grew;) { grew = false; m.dia.seg.forEach((s, j) => { if (!g.has(j) && [...g].some(q => m.dia.seg[q].some(p => s.some(r => k(p) === k(r))))) { g.add(j); grew = true; } }); } return g; }
function tstart(id, keep) {
  sp = null; tbeep = false;
  tab = id; const g = m.T.G[id], d = m.dia, n = g.causes.length; let i = Math.floor(Math.random() * n); if (Q && Q.id === id && n > 1) while (i === Q.i) i = Math.floor(Math.random() * n);
  const c = g.causes[i], so = d.seg.length; Q = { id, i, c, hint: 0, wrong: 0, stuck: c.stuck, mf: c.mf, hot: g.hot }; d.fx = [];
  if (c.c) { Q.k = so + d.c.map((x, j) => x.dev === c.c[0] ? j : -1).filter(j => j >= 0)[c.c[1]]; d.fx = [{ i: Q.k, g: c.short ? 1e3 : 0 }]; } else if (c.l) { Q.k = so + d.c.length + d.l.findIndex(l => l.dev === c.l); d.fx = [{ i: Q.k, g: 0 }]; } else if (c.at) { Q.k = segAt(c.at); d.fx = [{ i: Q.k, g: 0 }]; }
  S = m.fresh({ inflow: 0, ...g.init, ...(c.jam ? { jam: c.jam } : {}) }); S.spin = !!S.MC; prog = {}; $('#dsc').scrollTop = 0; $('#tst [data-mt=A]').hidden = !m.T.main; d.key = ''; d.shown = ''; rel = '*'; wait = {}; hist = []; held = null; note = ''; hot = []; pick = null; red = null; blk = d.pts[1]; act2 = 'red'; meter = 'V'; cand = null; moves = 0; goal = camOf(id === 'chat' ? 'all' : 'panel');
  $('#guide').hidden = true; $('#ops').hidden = false; $('#why').hidden = true; $('#dia').classList.add('blind'); $('#dia').classList.remove('ans'); $('#dia').querySelector('#tly')?.remove(); paint(); tlayer(); tpanel(); topsDraw(); tsync();
}
function tlayer() { // 測定点と、答えるときに押せる太い電線
  const E = document.createElementNS('http://www.w3.org/2000/svg', 'g'); E.id = 'tly'; const X = POS.map(p => p[0] || 306), mm = m.T.main ? PHN.flatMap((_, ph) => LK.map((k, i) => `<rect class="mq" data-q="${k}${ph}" x="${X[i]}" y="${[34, 56, 78][ph]}" width="${X[i + 1] - X[i]}" height="20"/>`)).join('') + '<circle class="mq" data-q="M" cx="342" cy="66" r="32"/>' + MP.map(p => `<circle class="tp" cx="${p.x}" cy="${p.y}" r="3.4"/>`).join('') : ''; E.innerHTML = mm + m.dia.seg.map(([a, b], i) => `<path class="wh" data-s="${i}" d="M${a}L${b}"/>`).join('') + m.dia.pts.map(p => `<circle class="tp" cx="${p.x}" cy="${p.y}" r="3.4"/>`).join('') + '<g id="pb"></g>'; $('#dia').append(E);
}
function probes() { $('#pb').innerHTML = [[blk, '#9fb4c4', '黒', 1], [red, '#ff4a3a', '赤', -1]].map(([p, c, t, d]) => p ? `<g pointer-events="none"><circle cx="${p.x}" cy="${p.y}" r="7" fill="none" stroke="${c}" stroke-width="3"/><path d="M${p.x} ${p.y + 7 * d}v${9 * d}" stroke="${c}" stroke-width="3"/><rect x="${p.x - 9}" y="${p.y + (d > 0 ? 16 : -33)}" width="18" height="17" rx="2" fill="${c}"/><text x="${p.x}" y="${p.y + (d > 0 ? 29 : -20)}" text-anchor="middle" style="fill:#111;font-weight:700">${t}</text></g>` : '').join(''); }
const elName = k => { const d = m.dia, a = d.seg.length; return k < a ? '選んだ電線' : k < a + d.c.length ? d.c[k - a].label + (d.c[k - a].n ? `（${d.c[k - a].n.join('-')}）` : '') : (l => l.label + (l.kind === 'coil' ? 'のコイル' : l.label.length < 4 ? ' 表示灯' : ''))(d.l[k - a - d.c.length]); };
function tpanel(msg) {
  const g = m.T.G[tab], ok = done(); $$('#smode button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.m === tab); const n = ok[m.id + b.dataset.m]; b.textContent = m.T.G[b.dataset.m].name + (n ? ` ✓${n}` : ''); });
  const ans = $('#dia').classList.contains('ans');
  $('#trb').innerHTML = Q.done ? `<h3>${Q.gave ? '答え' : '<span class="mk" aria-hidden="true">◎</span>正解'}：${Q.c.n}</h3><p>${Q.c.w}</p><p style="margin-top:8px"><b>直し方</b>　${Q.c.f}</p><p class="mut" style="margin-top:8px">測定 ${moves}回${Q.wrong ? `・まちがい ${Q.wrong}回` : ''}${Q.gave ? '・答えを見ました' : ''}。図の色分けを戻しました。</p><div class="row" style="margin-top:12px">${Q.fixed ? '<span>修理済みです。操作して正常に動くか確かめてください。</span>' : '<button data-t="fix">修理して確かめる</button>'}<button data-t="again" class="main">別の故障で解く</button></div>`
    : `<h3>症状</h3><p>${g.sym}</p>${msg ? `<p class="tmsg">${msg}</p>` : ''}${Q.hint ? `<ol class="hints">${[...g.h, Q.mf ? `${PHN[Q.mf.ph]}相だけを、電源側からモータへ向かって調べてください。` : Q.c.jam ? '3相の電流がそろって多いので、回路は正常です。モータとポンプを疑ってください。' : `${elName(Q.k ?? 0).replace('選んだ電線', '接点ではなく「電線」')}${Q.stuck ? '' : 'のあたり'}を疑ってください。`].slice(0, Q.hint).map((h, i) => `<li>${i === 2 && Q.stuck ? 'コイルではなく、MC本体の接点を疑ってください。' : h}</li>`).join('')}</ol>` : ''}
    ${ans ? (cand == null ? '<p class="tmsg">図の中で、故障していると思う接点・コイル・表示灯・電線を押してください。</p><div class="row" style="margin-top:12px"><button data-t="back">測定に戻る</button></div>' : `<p class="tmsg">「${cand.t}」が故障だと答えますか？</p><div class="row" style="margin-top:12px"><button data-t="yes" class="main">答える</button><button data-t="back">測定に戻る</button></div>`)
      : `<div class="row" style="margin-top:12px"><button data-t="ans" class="main">故障箇所を答える</button><button data-t="hint"${Q.hint > 2 ? ' disabled' : ''}>ヒント${Q.hint ? `（${Q.hint}／3）` : ''}</button>${Q.hint > 2 ? '<button data-t="give">答えを見る</button>' : ''}</div>`}
    <details style="margin-top:12px"${msg || Q.hint ? '' : ' open'}><summary>調べ方の基本</summary><ol class="hints"><li>スイッチを操作して、症状が出る状態にする。</li><li>黒を右の母線に置き、赤を左から右へ動かす。</li><li>電圧が${m.volt}Vから0Vに変わったら、その2点の間が怪しい。</li><li>電源を切り、「導通」で確かめてから答える。</li>${m.T.main ? '<li>主回路は「電流」で3相を比べ、0Aの相を見つけてから、その相の電圧を調べる。</li>' : ''}</ol></details>`;
}
function topsDraw() { $('#opb').innerHTML = m.T.ops.map(([k, l, a], i) => `<div><b>${l}</b><div class="row">${a.map(([v, t], j) => `<button data-o="${i}" data-j="${j}" aria-pressed="${S[k] === v}">${t}</button>`).join('')}</div></div>`).join('') + `<div><b>押しボタン（もう一度押すと離れる）</b><div class="row">${m.T.push.map(([d, t]) => `<button data-d="${d}" aria-pressed="${!!S[d]}">${t}${S[d] ? '：押している' : ''}</button>`).join('')}${m.T.main ? '<button data-d="THR">サーマル復帰</button>' : ''}${m.T.again ? '<button data-d="AGAIN">症状の状態に戻す</button>' : ''}</div></div>`; }
function tpress(d) { if (m.T.push.some(p => p[0] === d)) S[d] = !S[d]; else if (d === 'MCCB') S.p = !S.p; else if (d === 'COS') S.COS = { O: 'A', A: 'M', M: 'O' }[S.COS]; else return; topsDraw(); }
function tops(b) { const { o, j, d } = b.dataset; if (d === 'AGAIN') { Snd.play('button'); S = m.fresh({ ...m.T.G[tab].init }); wait = {}; prog = {}; return topsDraw(); } if (d === 'THR') { Snd.play('button'); return tpanel(reset('')); } if (d) return tpress(d); if (o == null) return; S[m.T.ops[o][0]] = m.T.ops[o][2][j][0]; topsDraw(); }
function tclick(e) {
  if ($('#dia').classList.contains('ans')) { const mq = e.target.closest('.mq'); if (mq) { const k = mq.dataset.q, ph = +k.slice(-1); $$('#dia .cand').forEach(x => x.classList.remove('cand')); mq.classList.add('cand'); cand = k === 'M' ? { q: k, t: 'モータとポンプ' } : { q: k, dev: k.slice(0, -1), t: `${PHN[ph]}相の${LKN[k.slice(0, -1)]}` }; tpanel(); if (innerWidth < 861) $('#trb').scrollIntoView({ block: 'center' }); return; } const w = e.target.closest('.wh'), g = e.target.closest('.dv'), so = m.dia.seg.length; $$('#dia .cand').forEach(x => x.classList.remove('cand')); cand = null;
    if (g) { const i = $$('#dia .ct').indexOf(g); if (i >= 0) cand = { k: so + i, dev: g.dataset.dev, t: elName(so + i) }; else { const l = m.dia.l.findIndex(x => 'sc-' + x.dev === g.id); cand = l >= 0 ? { k: so + m.dia.c.length + l, t: elName(so + m.dia.c.length + l) } : { k: -1, dev: g.dataset.dev, t: (m.dev[g.dataset.dev] || ['主回路の機器'])[0] }; } g.classList.add('cand'); }
    else if (w) { const s = wireGroup(+w.dataset.s); cand = { s, t: 'この範囲の電線' }; $$('#dia .wh').forEach((x, i) => s.has(i) && x.classList.add('cand')); } tpanel(); if (cand && innerWidth < 861) $('#trb').scrollIntoView({ block: 'center' }); return; }
  const p = $('#dia').createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform($('#dia').getScreenCTM().inverse()); let b = null, bd = 26; [...m.dia.pts, ...(m.T.main ? MP : [])].forEach(t => { const d = Math.hypot(t.x - q.x, t.y - q.y); if (d < bd) { bd = d; b = t; } }); if (!b) return; act2 === 'red' ? red = b : blk = b; const o2 = act2 === 'red' ? blk : red; if (b.main && !o2?.main && meter !== 'A') { const z = MP.find(p => p.pos === b.pos && p.ph === (b.ph + 1) % 3); act2 === 'red' ? blk = z : red = z; } else if (!b.main && o2?.main) act2 === 'red' ? blk = m.dia.pts[1] : red = null; moves++; Snd.play('probe'); probes(); tread();
}
function finish() { Q.done = true; $('#dia').classList.remove('blind', 'ans'); m.dia.shown = ''; $$('#dia .cand').forEach(x => x.classList.remove('cand')); const so = m.dia.seg.length; if (Q.k != null && Q.k < so) wireGroup(Q.k).forEach(i => { if (i === Q.k) $$('#dia .wh')[i].classList.add('bad'); }); else if (Q.k != null) (Q.k < so + m.dia.c.length ? $$('#dia .ct')[Q.k - so] : $('#sc-' + m.dia.l[Q.k - so - m.dia.c.length].dev)).classList.add('bad'); else if (Q.mf || Q.c.jam) $(`#dia .mq[data-q=${Q.mf ? Q.mf.el + Q.mf.ph : 'M'}]`).classList.add('bad'); else $$('#dia [data-dev=MC]').forEach(x => x.classList.add('bad')); if (!Q.gave) maru(); if (!Q.gave) try { const o = done(), k = m.id + tab; o[k] = (o[k] || 0) + 1; localStorage.setItem(DN, JSON.stringify(o)); } catch {} tpanel(); }
$('#trb').onclick = e => { const t = e.target.dataset.t; if (!t) return;
  if (t === 'ans' || t === 'back') { $('#dia').classList.toggle('ans', t === 'ans'); cand = null; $$('#dia .cand').forEach(x => x.classList.remove('cand')); tpanel(); if (t === 'ans' && innerWidth < 861) $('#dia').scrollIntoView({ block: 'start' }); }
  if (t === 'hint') { Q.hint++; tpanel(); } if (t === 'give') { Q.gave = true; finish(); } if (t === 'again') { $$('#dia .bad').forEach(x => x.classList.remove('bad')); tstart(tab); }
  if (t === 'fix') { m.dia.fx = []; m.dia.key = ''; Q.stuck = null; Q.mf = null; S.jam = 0; Q.fixed = true; $$('#dia .bad').forEach(x => x.classList.remove('bad')); tpanel(); }
  if (t === 'yes') { const right = Q.mf ? cand.q === Q.mf.el + Q.mf.ph : Q.c.jam ? cand.q === 'M' : Q.stuck ? cand.dev === 'MC' : Q.k < m.dia.seg.length ? cand.s?.has(Q.k) : cand.k === Q.k; if (right) return finish(); Q.wrong++; Snd.play('ng'); const n = cand.t; cand = null; $('#dia').classList.remove('ans'); $$('#dia .cand').forEach(x => x.classList.remove('cand')); tpanel(`${n}は正常です。もう一度、電圧が消える場所を絞ってみてください。`); } };
const tsync = () => { $$('#tst [data-mt]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mt === meter)); $$('#tst [data-pb]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pb === act2)); };
$('#tst').onclick = e => { const { mt: t, pb } = e.target.dataset; if (t) meter = t; if (pb) act2 = pb; tsync(); };
function tread() {
  if (!$('#pb').firstChild) probes(); const live = !!m.live(S), txt = (i, t) => text($(i), t); let v = '- - -', u = meter === 'V' ? m.unit : meter === 'A' ? 'A（クランプ）' : 'Ω', n = '図の測定点（丸）を押すと、選んだ色のテスター棒を当てます。';
  if (meter === 'A') { if (red?.main) { v = mainI(red.ph) + ''; n = `${PHN[red.ph]}相の電線をはさんで測っています。${mrun() ? '' : 'MCが入っていないので0Aです。'}`; } else n = '主回路（図の上側）の測定点を押すと、その相の電流を測ります。'; }
  else if (red?.main && blk?.main) { if (meter === 'V') { v = Math.round(mainV(red, blk)) + ''; n = red.ph === blk.ph ? '同じ相どうしを測っています。' : v === '0' ? 'どちらかの側に電圧が来ていません。' : +v < 195 ? '200Vより低い値です。切れた相に、モータを通った電圧が現れることがあります。' : ''; } else if (S.p) { v = 'Err'; n = '電圧がかかったまま導通は測れません。先に電源を切ってください。'; } else if (!red.pos || !blk.pos) { v = 'Err'; n = 'MCCBの電源側は、MCCBを切っても電圧が残っています。触れても測ってもいけません。'; } else { const r = mainR(red, blk); v = r === Infinity ? 'OL' : r + ''; n = r === Infinity ? 'OL（∞）：つながっていません。MCの主接点は、電源を切ると開きます。' : r ? 'モータの巻線を通った抵抗です。' : '0Ω：つながっています。'; } }
  else if (red && blk) { if (meter === 'V') { const x = m.dia.meterV(S, live, red.n, blk.n) * m.volt; v = (m.volt === 110 ? Math.round(x) || 0 : Math.abs(Math.round(x))) + ''; n = !live ? '電源が切れているので0Vです。' : ''; } else if (live) { v = 'Err'; n = '電圧がかかったまま導通は測れません。先に電源を切ってください。'; } else { const r = m.dia.meterR(S, red.n, blk.n) * 330; v = r === Infinity || r > 2e5 ? 'OL' : r < 2 ? '0' : Math.round(r) + ''; n = v === 'OL' ? 'OL（∞）：つながっていません。' : v === '0' ? '0Ω：つながっています。' : 'コイルや表示灯を通った抵抗です。別の道からの回り込みに注意します。'; } }
  if ((v === '0' && meter === 'R') !== tbeep) { tbeep = !tbeep; if (tbeep) Snd.play('beep'); } txt('#tv', v); txt('#tu', u); txt('#tn', n); txt('#tr', ptName(red)); txt('#tb2', ptName(blk));
}

let hT = 0;
function chart(dt) {
  if (m.T) return;
  tNow += dt; hT += dt; if (hT < .08) return; hT = 0; hist.push([tNow, ...m.rows.map(r => +r[1](S, net.on))]); while (hist[0][0] < tNow - 40) hist.shift();
  const cv = $('#tc'), r = Math.min(devicePixelRatio, 2), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const g = cv.getContext('2d'), ink = getComputedStyle(cv).color, L = 86; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.font = '13px "BIZ UDPGothic","Noto Sans JP",sans-serif'; g.textBaseline = 'middle'; const u = (h - 6) / m.rows.reduce((a, x) => a + (x[2] ? 1.5 : 1), 0), X = t => w - 8 - (tNow - t) / 40 * (w - L - 8); let y = 4;
  m.rows.forEach(([n, , an], i) => { const H = u * (an ? 1.5 : 1), b = y + H - 5, hh = H - 11; g.fillStyle = ink; g.globalAlpha = 1; g.fillText(n, 4, y + H / 2, L - 8); g.strokeStyle = ink; g.globalAlpha = .2; g.lineWidth = 1; g.beginPath(); g.moveTo(L, b); g.lineTo(w - 8, b); g.stroke(); g.globalAlpha = 1; g.strokeStyle = an ? '#58aefc' : '#ffe81f'; g.lineWidth = 2.5; g.beginPath(); let p = null; hist.forEach(s => { const yy = b - Math.max(0, Math.min(1, s[i + 1])) * hh, x = X(s[0]); if (p === null) g.moveTo(x, yy); else { if (!an) g.lineTo(x, p); g.lineTo(x, yy); } p = yy; }); g.stroke(); y += H; });
}
const text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
function frame(dt, lo) {
  if (tab === 'free' && held && (press -= dt) <= 0) { S[held] = false; held = null; }
  tick(dt, m.T ? false : frozen); if (m.T) tmain(dt); if (!m.T && tab !== 'free' && !frozen && m.G[tab].steps[si][2].until(S)) frozen = true;
  if (!lo) draw3(dt); m.dia.update(S, net, m.lit?.(S, net.on) || {}); chart(dt); const st = m.read(S, net.on).map(([a, b]) => `<span>${a} <b>${b}</b></span>`).join(''); if ($('#sread').innerHTML !== st) $('#sread').innerHTML = st; termLive();
  if (m.T) return tread(); if (tab === 'free') text($('#why'), note || m.why(S, net.on)); else text($('#run'), frozen ? '' : '時間が進んでいます…');
}
function show(id) {
  if (m?.id === id) return; if (V && m) V.scene.remove(three3().k.root); else if (!m) init3();
  m = MC[id]; pick = null; const grp = SeqPage.group(id); m.dia ||= m.diagram().compile().number(m); m.dia.shown = '';
  const b3 = m.base || id; if (V) { if (!three[b3]) { const X = makeMods(m.dia); m.build(X); three[b3] = X; } V.scene.add(three[b3].k.root); }
  $('#sequence').classList.toggle('trb', !!m.T); $('#stitle').textContent = grp === 'trouble' ? 'テスターで故障の場所を探す' : grp === 'control' ? '制御電源・保護・警報のしくみ' : '発電所の機器で学ぶシーケンス制御'; $('#smach').innerHTML = GROUP[grp].map(i => `<a href="#${i}"${i === id ? ' aria-current="true"' : ''}>${MC[i].name}</a>`).join('') + (grp === 'trouble' ? '<a href="#ctq">87のCT回路</a>' : ''); $('#sintro').textContent = m.intro; $('#snote').innerHTML = m.note; $('#vtab [data-v=cmp]').hidden = grp !== 'control' || ['lockout', 'antipump', 'dsorder', 'genprot', 'reclose'].includes(id); $('#vtab [data-v=cht]').hidden = id !== 'antipump'; $('#sbar').dataset.code = grp === 'trouble' ? 'TROUBLESHOOT' : grp === 'control' ? 'CONTROL POWER' : 'SEQUENCE'; vtab('dev');
  const GG = m.T ? m.T.G : m.G; $('#smode').innerHTML = Object.entries(GG).map(([k, g]) => `<button data-m="${k}">${g.name}</button>`).join('') + (m.T ? '' : '<button data-m="free">自由に操作</button>'); ['tst', 'trb'].forEach(i => $('#' + i).hidden = !m.T); $('#tabv').hidden = !!m.T; if (!m.T) { $('#dia').classList.remove('blind', 'ans'); Q = null; } $('#dia').setAttribute('viewBox', `0 0 404 ${m.h}`); $('#dia').innerHTML = m.dia.html(); $('#dsc').classList.toggle('tall', m.h > 900); $('#dsc').scrollTop = 0; $('#tags').innerHTML = m.tags.map(t => `<button data-dev="${t[0]}">${t[4]}</button>`).join(''); $('#tc').style.height = m.rows.reduce((a, r) => a + (r[2] ? 48 : 32), 8) + 'px'; $('#tc').width = 0;
  cam = camOf('all'); mode(Object.keys(GG)[0]);
  const ac = $('#smach a[aria-current]'); $('#smach').scrollLeft = ac.offsetLeft - $('#smach').offsetLeft - 40;
}
/* 状態の変化を見て、接点・遮断器・モータの音を鳴らす */
let sp = null; const SW = { p: 'lever', pw: 'lever', ac: 'lever', bat: 'lever', COS: 'button', flt: 'button', TST: 'button', RST: 'button', STP: 'button', ON: 'button', OFF: 'button', CI: 'button', CO: 'button', S1: 'button', SP: 'button', BR: 'cb', BG: 'cb', DA: 'cb', DB: 'cb', ES: 'cb', burn: 'trip', K79: 'trip', asy: 'trip', R27: 'relay', R79: 'relay', RI: 'relay', CBG: 'cb', MC: 'mc', R861: 'trip', R862: 'trip', OP: 'button', CL: 'button', ST: 'button', lo: 'relay', lc: 'relay', to: 'trip', tc: 'trip', T1: 'relay', RE: 'relay', R48: 'relay', T27: 'relay', T84: 'relay', S88: 'mc', SG: 'button', RST: 'button', XJ: 'relay', ac: 'lever', E5: 'lever', cov: 'button', R51: 'relay', R87: 'relay', R64: 'relay', fQL: 'relay', R86: 'mc', F41: 'cb', noY: 'button', f87: 'trip', trip: 'trip', trip1: 'trip', trip2: 'trip', F: 'trip', CB: 'cb' };
function sounds() {
  const now = {}; m.relays.forEach(r => now[r.k] = [/^MC/.test(r.k) ? 'mc' : 'relay', S[r.k]]); for (const k in SW) if (k in S) now[k] = [SW[k], S[k]];
  if (sp) for (const k in now) if (sp[k] && sp[k][1] !== now[k][1]) { const [t, v] = now[k]; Snd.play(/^(mc|relay|cb)$/.test(t) ? t + (v ? 'On' : 'Off') : t); } sp = now;
  const on = net.on; Snd.loops({ hum: !!S.stall, motor: m.id === 'lockout' || m.id === 'genprot' || m.id === 'reclose' || m.id === 'unit' || m.base === 'unit' || m.id === 'genset' ? S.n > .3 : !S.stall && m.live(S) && m.relays.some(r => /^MC/.test(r.k) && S[r.k]), bz: on.BZ, bell: on.BL });
}
let last = 0, run = false; const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); last = t; if (m && !$('#sequence').hidden && !window.__pause) { frame(dt); sounds(); } };
$$('#cmp tbody tr').forEach(r => ['比べる点', '直流', '交流'].forEach((t, i) => r.cells[i].dataset.l = t));
window.SeqPage = { sounds, I: ph => mainI(ph), mv: (a, b) => { const g = q => MP.find(p => p.ph === q[0] && p.pos === q[1]); return Math.round(mainV(g(a), g(b))); }, mr: (a, b) => { const g = q => MP.find(p => p.ph === q[0] && p.pos === q[1]); return mainR(g(a), g(b)); }, start: id => tstart(id), volt: d => { const l = m.dia.pts.filter(p => p.e?.dev === d && p.e.t === 'l'); return m.dia.meterV(S, !!m.live(S), l[0].n, l[1].n); }, ids: Object.values(GROUP).flat(), get Q() { return Q; }, group: id => Object.keys(GROUP).find(g => GROUP[g].includes(id)), show(id) { show(id); if (!run) { run = true; requestAnimationFrame(loop); } }, frame, get S() { return S; }, get on() { return net.on; }, MC };
window.SQ = { MC, Dia, A, B, L, T, heat, TRIP };
})();
