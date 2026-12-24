/* 画面の制御：3Dビューア、事故シミュレーション、特性グラフ、一覧、確認問題 */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const press = (btns, on) => btns.forEach(b => b.setAttribute('aria-pressed', b === on));

/* ================= 3Dビューア ================= */
const INFO = {
  hinge: { tab: '制御リレー（形MY2相当）', name: 'ヒンジ形の制御リレー', role: 'すべてのリレーの基本形。小さな電流で電磁石を働かせ、別の回路を開閉します。保護継電器の信号を受けて、警報や遮断器の回路へ中継する役目でも使われます。', modes: ['電流を切る', '電流を流す'], start: 1, note: 'オムロン形MY2（28×21.5×36mm）の仕様を参考に、しくみが見えるよう配置を整理した模式モデルです。' },
  disc: { tab: '誘導円板形OCR', name: '誘導円板形 過電流継電器', role: '電流が大きいほど速く回る円板で、「大きな事故ほど早く切る」反限時特性を機械だけで実現した継電器。発電所や変電所の古い盤で今も見かけます。', modes: ['0.8倍', '2倍', '5倍', '10倍'], start: 1, note: '一般的な誘導円板形の模式モデルです。特定の製品の寸法や配置ではありません。' },
  ocr: { tab: 'デジタル形OCR（形K2OC相当）', name: 'デジタル形 過電流継電器', role: '過負荷と短絡を見張る継電器。CTの2次電流を計測し、過負荷なら時間をかけて、短絡なら瞬時に、遮断器を切る指令を出します。', modes: ['正常 3.5A', '過負荷 10A', '短絡 60A'], start: 1, note: '外形はデータシートの寸法（前面φ142mm）を参考にしています。内部の配置は公開ブロック図から起こした推定で、実物の基板とは異なります。' },
  dgr: { tab: 'デジタル形DGR（形K2DG相当）', name: 'デジタル形 地絡方向継電器', role: '電気が大地へ漏れる地絡を見張る継電器。電流の「大きさ」だけでなく「向き」を調べ、自分の構内の事故のときだけ動作します。', modes: ['健全', '構内で地絡', 'よそで地絡'], start: 1, note: '外形は丸胴埋込形を参考にしています。内部の配置は公開ブロック図から起こした推定で、実物の基板とは異なります。' },
  zct: { tab: '零相変流器 ZCT', name: '零相変流器（ZCT）', role: '地絡継電器の「目」にあたる検出器。三相をまとめて鉄心に通し、大地へ漏れたわずかな電流だけを取り出します。', modes: ['健全', '地絡'], start: 1, note: '貫通形ZCTの模式モデルです。' },
  zpd: { tab: '零相電圧検出装置 ZPD', name: '零相電圧検出装置（ZPD）', role: '地絡で三相電圧のバランスが崩れたことを検出し、地絡方向継電器に「向き」を判定する基準を渡します。', modes: ['健全', 'R相が地絡'], start: 1, note: 'コンデンサ形ZPDの模式モデルです。需要家の受電設備では、接地形計器用変圧器（EVT）の代わりにこの方式が一般的です。' },
};
let cur = null, id = null, mode = 0, sel = null, ex = 0, exNow = 0, names = innerWidth > 860, view = {}, viewer = null;
const stage = $('#stage');
$('#pick').innerHTML = Object.keys(INFO).map(k => `<button data-m="${k}">${INFO[k].tab}</button>`).join('');
$('#pick').onclick = e => { const m = e.target.dataset.m; if (m) location.hash = m; };

try {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); stage.prepend(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .5, 200);
  const env = new THREE.Scene(); env.background = new THREE.Color(0x77797a);
  [[0, 12, 0, 14, .5, 14, 5], [-12, 3, 5, .5, 10, 8, 3], [10, 2, 9, 5, 8, .5, 2.4], [0, -10, 0, 20, .5, 20, .25]].forEach(([x, y, z, w, h, d, i]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i) })); m.position.set(x, y, z); env.add(m); });
  scene.environment = new THREE.PMREMGenerator(r).fromScene(env, .03).texture;
  const sun = new THREE.DirectionalLight(0xfff4e2, 1.5); sun.position.set(-8, 14, 12); scene.add(sun);
  viewer = { r, scene, cam, w: 1, h: 1 };
  new ResizeObserver(() => { viewer.w = stage.clientWidth || 1; viewer.h = stage.clientHeight || 1; r.setSize(viewer.w, viewer.h, false); cam.aspect = viewer.w / viewer.h; cam.updateProjectionMatrix(); }).observe(stage);
  $('#wait').remove();
} catch (e) { $('#wait').textContent = 'この端末では3D表示（WebGL）を利用できません。説明と、ほかのページはそのまま使えます。'; console.error(e); }

const cache = {}, HL = new Map();
const hl = m => { if (!HL.has(m)) { const c = m.clone(); if (c.emissive) { c.emissive.set(0xffe000); c.emissiveIntensity = .34; } HL.set(m, c); } return HL.get(m); };
function select(pid) {
  if (!cur) return; sel = pid;
  cur.parts.forEach(p => p.g.traverse(o => { if (!o.isMesh || o.userData.skipHl || (o.userData.m0 || o.material).transparent) return; o.userData.m0 ||= o.material; o.material = p.id === pid ? hl(o.userData.m0) : o.userData.m0; }));
  const p = cur.parts.find(p => p.id === pid);
  $('#part h3').textContent = p ? p.name : '部品をタップすると説明が出ます'; $('#part p').textContent = p ? p.text : 'ドラッグで回転、ピンチやホイールで拡大。下の「分解」を動かすと中身が見えます。';
  $$('#plist button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === pid));
}
function setMode(i) { mode = i; cur?.reset?.(); press($$('#modes button'), $$('#modes button')[i]); }
const home = () => { if (cur) view = { r: cur.view.r, az: cur.view.az, el: cur.view.el }; };
function load(k) {
  if (id === k) return; id = k; tp0 = null; const I = INFO[k];
  press($$('#pick button'), $(`#pick [data-m=${k}]`)); const pb = $(`#pick [data-m=${k}]`); $('#pick').scrollLeft = pb.offsetLeft - 16;
  $('#mname').textContent = I.name; tsel = null; $('#mrole').textContent = I.role; $('#mnote').textContent = I.note;
  $('#modes').innerHTML = I.modes.map((m, i) => `<button data-i="${i}">${m}</button>`).join('');
  if (!viewer) return;
  if (cur) viewer.scene.remove(cur.root);
  cur = cache[k] ||= window.RelayModels[k](); viewer.scene.add(cur.root);
  $('#plist').innerHTML = cur.parts.map(p => `<button data-p="${p.id}">${p.name}</button>`).join('');
  $('#labels').innerHTML = cur.parts.map(p => `<button data-p="${p.id}">${p.name}</button>`).join('');
  exNow = ex = cur.view.x0 || 0; $('#explode').value = ex * 100; explode(); home(); select(null); setMode(I.start); termList(); if (mt === 'term') termView();
}
function explode() { cur.parts.forEach(p => p.g.position.set(...p.move.map(v => v * exNow))); cur.flows.forEach(f => f.rebuild()); }
$('#modes').onclick = e => { if (e.target.dataset.i) setMode(+e.target.dataset.i); };
$('#plist').onclick = $('#labels').onclick = e => { const p = e.target.dataset.p; if (!p) return; if (mt === 'run') mtab('parts'); select(p === sel ? null : p); };
$('#explode').oninput = e => ex = e.target.value / 100;
$('#vhome').onclick = () => { home(); };
$('#names').onclick = () => { names = !names; $('#names').setAttribute('aria-pressed', names); };
$('#names').setAttribute('aria-pressed', names);

/* 端子の表示 */
let mt = 'run', tsel = null, tline = null;
const TK = window.TERMK, tcol = k => TK[k][1];
function mtab(v) { mt = v; press($$('#mtab button'), $(`#mtab [data-v=${v}]`)); $$('#side [data-p]').forEach(e => e.hidden = e.dataset.p !== v); $('#tms').hidden = v !== 'term'; if (v === 'term') { select(null); termView(); } else if (tsel != null) { tsel = null; termPaint(); } }
$('#mtab').onclick = e => { if (e.target.dataset.v) { const back = mt === 'term'; mtab(e.target.dataset.v); if (back && mt !== 'term') { ex = cur?.view.x0 || 0; $('#explode').value = ex * 100; home(); } } };
function termView() { const t = window.TERMS[id]; if (!cur) return; const [az, el, r, x] = t.v; view = { az, el, r }; ex = Math.max(0, x); $('#explode').value = ex * 100; }
function termList() {
  const t = window.TERMS[id]; $('#tkind').innerHTML = [...new Set(t.list.map(x => x.k))].map(k => `<span style="--k:${tcol(k)}">${TK[k][0]}</span>`).join('');
  $('#tms').innerHTML = t.list.map((x, i) => `<button data-i="${i}" style="--k:${tcol(x.k)}">${x.n}</button>`).join('') + ''; $('#tms').hidden = mt !== 'term'; termPaint();
}
function termPaint() {
  const t = window.TERMS[id]; $('#tlist').innerHTML = t.list.map((x, i) => `<li><button data-i="${i}" style="--k:${tcol(x.k)}" aria-pressed="${i === tsel}"><i>${x.n}</i><span>${x.t}${x.no ? `<small>　${'①②③④⑤⑥⑦⑧⑨⑩'[x.no - 1]}</small>` : ''}</span><em></em>${i === tsel ? `<span class="d">${x.m}<br><b>使い道</b>　${x.u}</span>` : ''}</button></li>`).join('') + `<li><small style="display:block;padding:10px 0">${t.note}</small></li>`;
  $$('#tms button').forEach((b, i) => b.setAttribute('aria-pressed', i === tsel)); termLine();
}
function termLine() {
  if (!viewer) return; if (tline) { tline.parent?.remove(tline); tline.geometry.dispose(); tline = null; } if (tsel == null || !cur) return;
  const x = window.TERMS[id].list[tsel], g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(x.r.map(([p, a, b, c]) => new THREE.Vector3(a, b, c).add(cur.parts.find(q => q.id === p).g.position)), false, 'catmullrom', .1), 60, .11, 8);
  tline = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: tcol(x.k), depthTest: false, transparent: true, opacity: .95 })); tline.renderOrder = 10; tline.userData.skip = true; cur.root.add(tline);
}
$('#tlist').onclick = $('#tms').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; tsel = tsel === +b.dataset.i ? null : +b.dataset.i; termPaint(); };
function termTags(trip) {
  if (mt !== 'term') return ''; let svg = ''; const L = window.TERMS[id].list, bs = $$('#tms button'), used = [];
  L.map((x, i) => { const [p, a, b, c] = x.p; v3.set(a, b, c).add(cur.parts.find(q => q.id === p).g.position).project(viewer.cam); return { i, k: x.k, x: (v3.x + 1) / 2 * viewer.w, y: (1 - v3.y) / 2 * viewer.h }; }).sort((a, b) => a.x - b.x).forEach(o => {
    const b = bs[o.i], w = b.offsetWidth / 2 + 3; let y = o.y - 24, x = Math.max(w + 6, Math.min(viewer.w - w - 6, o.x)); while (used.some(u => Math.abs(u.x - x) < u.w + w && Math.abs(u.y - y) < 23)) y -= 24; used.push({ x, y, w }); b.style.left = x + 'px'; b.style.top = y + 'px'; svg += `<path d="M${o.x} ${o.y}L${x} ${y + 11}" stroke="${tcol(o.k)}" stroke-width="${o.i === tsel ? 3 : 1.4}"/><circle cx="${o.x}" cy="${o.y}" r="4" fill="${tcol(o.k)}"/>`; });
  $$('#tlist em').forEach((e, i) => { const t = L[i].s(trip, mode); if (e.textContent !== t) { e.textContent = t; e.className = /^(閉じ|a接点側|DC|電流が|零相|信号が)/.test(t) ? 'on' : ''; } }); return svg;
}

/* 回転・拡大・タップ */
const pts = new Map(); let moved = 0, pinch = 0;
stage.addEventListener('pointerdown', e => { if (e.target.closest('#bar,#labels')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (pts.size === 1) { view.az -= dx * .008; view.el = Math.max(-1.2, Math.min(1.45, view.el + dy * .008)); }
  else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; moved = 99; }
});
const up = e => {
  if (!pts.delete(e.pointerId)) return; pinch = 0;
  if (e.type === 'pointerup' && moved < 8 && !pts.size && cur) {
    const b = stage.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, viewer.cam);
    const hits = rc.intersectObject(cur.root, true).filter(h => !h.object.userData.skip && h.object.userData.part && h.object.visible);
    /* 透明な外装ごしに中の部品を選べるようにする */
    const solid = hits.find(h => !(h.object.userData.m0 || h.object.material).transparent); const q = (solid || hits[0])?.object.userData.part ?? null; if (mt === 'run' && q) mtab('parts'); if (mt !== 'term') select(q);
  }
};
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
const zoom = f => view.r = Math.max(9, Math.min(60, view.r * f));
stage.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, { passive: false });

/* 部品名は左右の端に並べ、引出し線で結ぶ */
const bx = new THREE.Box3(), v3 = new THREE.Vector3(); let tp0 = null, anchors = {}, lastMsg = '', tripNow = false;
function labels() {
  const bs = $$('#labels button'), W = viewer.w, H = viewer.h, items = [];
  bs.forEach((b, i) => {
    const p = cur.parts[i], show = mt !== 'term' && (names || p.id === sel); b.style.display = show ? '' : 'none'; b.setAttribute('aria-pressed', p.id === sel); if (!show) return;
    const k = id + p.id; if (!anchors[k]) { bx.setFromObject(p.g); bx.getCenter(v3).sub(p.g.position); anchors[k] = v3.clone(); }
    v3.copy(anchors[k]).add(p.g.position).project(viewer.cam); items.push({ b, on: p.id === sel, x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H });
  });
  items.sort((a, b) => a.x - b.x); const half = Math.ceil(items.length / 2), top = 62, bot = H - 88; let svg = '';
  [items.slice(0, half), items.slice(half)].forEach((s, side) => {
    s.sort((a, b) => a.y - b.y); const gap = Math.min(34, (bot - top) / Math.max(1, s.length - 1)); let y = top - gap;
    s.forEach(o => { o.ly = y = Math.max(y + gap, Math.min(bot, o.y)); });
    let lim = bot; for (let i = s.length - 1; i >= 0; i--) { s[i].ly = Math.min(s[i].ly, lim); lim = s[i].ly - gap; }
    s.forEach(o => { o.b.style.top = o.ly + 'px'; o.b.style.left = side ? 'auto' : '10px'; o.b.style.right = side ? '10px' : 'auto';
      const x = side ? W - 10 - o.b.offsetWidth : 10 + o.b.offsetWidth; svg += `<path d="M${x} ${o.ly}L${o.x} ${o.y}" stroke="${o.on ? '#ffe81f' : 'currentColor'}" stroke-width="${o.on ? 2.5 : 1}" opacity="${o.on ? 1 : .55}" fill="none"/><circle cx="${o.x}" cy="${o.y}" r="3" fill="${o.on ? '#ffe81f' : 'currentColor'}"/>`; });
  });
  $('#lines').innerHTML = svg + termTags(tripNow);
}
function frame(dt) {
  if (Math.abs(ex - exNow) > .001) { exNow += (ex - exNow) * Math.min(1, dt * 9); explode(); termLine(); }
  const s = cur.update(dt, mode); const tk = s.trip ? 1 : 0; if (tp0 && tp0.id === id && tp0.t !== tk && id !== 'zct' && id !== 'zpd') Snd.play(id === 'disc' && !tk ? 'button' : tk ? 'relayOn' : 'relayOff'); tp0 = { id, t: tk }; Snd.loops({}); tripNow = !!s.trip; cur.flows.forEach(f => { if (cur.view.inner && exNow < .15) f.on = false; f.step(dt); });
  const w = cur.view, asp = viewer.w / viewer.h, d = view.r * (1 + (w.spread - 1) * exNow) * Math.max(1.2, 1.3 / asp), ty = w.y + (w.ey || 0) * exNow, tz = (w.z || 0) + (w.ez || 0) * exNow * .2;
  const az = view.az + (w.xaz || 0) * exNow;
  viewer.cam.setViewOffset(viewer.w, viewer.h, 0, 16, viewer.w, viewer.h);
  viewer.cam.position.set(Math.sin(az) * Math.cos(view.el) * d, ty + Math.sin(view.el) * d, tz + Math.cos(az) * Math.cos(view.el) * d); viewer.cam.lookAt(0, ty, tz);
  viewer.r.render(viewer.scene, viewer.cam); labels();
  const h = s.rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); if (h !== lastMsg) { lastMsg = h; $('#read').innerHTML = h; }
  if ($('#msg').textContent !== s.msg) $('#msg').textContent = s.msg;
  $('#prog').hidden = s.prog == null; $('#prog i').style.width = (s.prog || 0) * 100 + '%';
  $('#lamp').className = s.trip ? 'on' : ''; const lt = s.trip ? s.tripText : '動作していない'; if ($('#lamp span').textContent !== lt) $('#lamp span').textContent = lt;
}
let last = 0; const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); last = t; if (cur && !$('#models').hidden && !window.__pause) frame(dt); };
if (viewer) requestAnimationFrame(loop);
window.__frame = frame;

/* ================= 事故シミュレーション ================= */
const bolt = (x, y) => `<path transform="translate(${x} ${y})" d="M4-20-12 3H-2L-6 21 12-5H2Z"/>`;
const rl = (i, x, y, a, b) => `<g class="rl" id="r-${i}"><rect x="${x}" y="${y}" width="84" height="46" rx="5"/><text class="b" x="${x + 42}" y="${y + 20}" text-anchor="middle">${a}</text><text x="${x + 42}" y="${y + 37}" text-anchor="middle">${b}</text></g>`;
const drawSld = () => $('#sld').innerHTML = `
<path class="w" d="M20 44H380M60 44V92"/><text class="b" x="380" y="30" text-anchor="end">電力会社の配電線 6.6kV</text>
<rect class="eq" x="14" y="92" width="92" height="34" rx="4"/><text x="60" y="114" text-anchor="middle">隣の需要家</text>
<path class="w" d="M200 44V246"/><path class="w" id="down" d="M200 286V500M110 500H290M150 500V528M250 500V528"/>
<path class="w" d="M200 96H236"/><circle class="eq" cx="248" cy="96" r="12"/><circle class="eq" cx="264" cy="96" r="12"/><text x="242" y="76">VT</text>
<path class="w" d="M200 158H164"/><path class="w" d="M164 146V170M156 146V170"/><text x="142" y="140">ZPD</text>
<ellipse class="eq" cx="200" cy="206" rx="24" ry="9" style="fill:none"/><text x="232" y="211">ZCT</text>
<rect class="eq" x="182" y="246" width="36" height="40" rx="3"/><path class="w" id="blade" d="M200 252V280"/><text class="b" x="226" y="262">遮断器</text><text x="226" y="279">VCB</text>
<circle class="eq" cx="200" cy="330" r="13" style="fill:none"/><text x="164" y="335">CT</text>
<circle class="eq" cx="200" cy="410" r="20" style="fill:none"/><circle class="eq" cx="200" cy="436" r="20" style="fill:none"/><text x="230" y="428">変圧器</text>
<rect class="eq" x="118" y="528" width="64" height="34" rx="4"/><text x="150" y="550" text-anchor="middle">電動機</text><rect class="eq" x="218" y="528" width="64" height="34" rx="4"/><text x="250" y="550" text-anchor="middle">照明</text>
<path class="sg" id="s-vt" d="M276 96H342V120"/><path class="sg" id="s-zpd" d="M156 158H86V206"/><path class="sg" id="s-zct" d="M176 206H140V222H100"/><path class="sg" id="s-ct" d="M213 330H296"/>
<path class="sg tr" id="t-uvr" d="M330 166V230H268L218 256"/><path class="sg tr" id="t-dgr" d="M100 240H140L182 262"/><path class="sg tr" id="t-ocr" d="M330 306V296H250L218 274"/>
${rl('uvr', 300, 120, 'UVR・OVR', '27・59')}${rl('dgr', 16, 206, 'DGR', '67G')}${rl('ocr', 296, 306, 'OCR', '50・51')}
<g class="fa" id="f-short">${bolt(200, 372)}</g><g class="fa" id="f-over">${bolt(150, 512)}</g><g class="fa" id="f-gin">${bolt(200, 372)}</g><g class="fa" id="f-gout">${bolt(60, 146)}</g><g class="fa" id="f-out">${bolt(330, 44)}</g>`;
drawSld();
const F = {
  short: ['短絡', () => ({ ev: [[0, '変圧器の手前で短絡。CTの2次側に60Aが流れる', ['s-ct'], 'ocr'], [.05, 'OCRの瞬時要素（整定40A）が動作', ['t-ocr'], 'ocr!'], [.1, '遮断器が開き、短絡電流が止まる', [], 'ocr!', 1]], v: ['OCRの瞬時要素が切る', '短絡は機器を焼損させるため、時間をかけずに遮断します。上位の変電所OCRより先に切れば、配電線全体の停電を防げます。'] })],
  over: ['過負荷', () => ({ ev: [[0, '負荷が増え続け、CT2次電流が整定5Aの2倍、10Aに', ['s-ct'], 'ocr'], [2.7, 'OCRの限時要素（強反限時・時間整定2）が動作', ['t-ocr'], 'ocr!'], [2.75, '遮断器が開く', [], 'ocr!', 1]], v: ['OCRの限時要素が切る', '電動機の始動電流のような一時的な増加では切らないよう、わざと時間を数えます。電流が大きいほど待ち時間は短くなります。'] })],
  gin: ['構内で地絡', g => ({ ev: [[0, '構内のケーブルが地絡。I₀＝0.8A、V₀＝100%', g ? ['s-zct', 's-zpd'] : ['s-zct'], 'dgr'], [.2, g ? 'DGRが大きさ・電圧・向きの3条件を確認して動作' : 'GRがI₀の大きさ（整定0.2A）だけで動作', ['t-dgr'], 'dgr!'], [.25, '遮断器が開き、地絡点が切り離される', [], 'dgr!', 1]], v: ['地絡継電器が切る', '地絡電流は1A前後と小さいので、OCRでは気づけません。零相電流だけを取り出すZCTと地絡継電器が必要です。'] })],
  gout: ['隣で地絡', g => ({ ev: [[0, '隣の需要家で地絡。自分のケーブルの対地静電容量を通り、I₀＝0.3Aが逆向きに流れる', g ? ['s-zct', 's-zpd'] : ['s-zct'], 'dgr'], ...(g ? [[.2, 'DGRは「向きが逆」と判定。動作しない', [], '']] : [[.2, 'GRは0.2Aを超えたので動作してしまう', ['t-dgr'], 'dgr!'], [.25, '遮断器が開き、自分の構内まで停電', [], 'dgr!', 1]])], v: g ? ['動作しないのが正解', 'V₀を基準にI₀の向きを調べ、よその事故と判別しました。ケーブルが長い構内ほど、方向を見るDGRが必要です。'] : ['もらい事故が発生', '事故は隣なのに、自分の構内が停電しました。上の切替をDGRにして、もう一度比べてみてください。'] })],
  out: ['停電', () => ({ ev: [[0, '配電線が停電。VTの2次電圧が110Vから0Vに', ['s-vt'], 'uvr'], [2, 'UVR（整定85V・2秒）が動作', ['t-uvr'], 'uvr!'], [2.05, '遮断器が開く', [], 'uvr!', 1]], v: ['UVRが切る', '停電したまま放置すると、復電の瞬間に全負荷が一斉に始動して危険です。2秒待つのは、一瞬の電圧低下で切らないためです。'] })],
};
$('#faults').innerHTML = Object.entries(F).map(([k, v]) => `<button data-f="${k}">${v[0]}</button>`).join('');
let fk = 'gout', dg = true, tm = [];
function runFault() {
  tm.forEach(clearTimeout); tm = []; drawSld(); press($$('#faults button'), $(`#faults [data-f=${fk}]`));
  const s = F[fk][1](dg), v = $('#verdict'); $('#f-' + fk).classList.add('on'); $('#log').innerHTML = ''; v.innerHTML = '<b>判定中…</b>検出器からの信号を継電器が調べています。';
  if (!dg) { const t = $$('#r-dgr text'); t[0].textContent = 'GR'; t[1].textContent = '51G'; $('#s-zpd').style.display = 'none'; }
  s.ev.forEach(([t, txt, on, r, open], i) => tm.push(setTimeout(() => {
    $$('#sld .sg').forEach(e => e.classList.toggle('on', on.includes(e.id))); $$('#sld .rl').forEach(e => e.classList.remove('see', 'on'));
    if (r) $('#r-' + r.replace('!', '')).classList.add(r.endsWith('!') ? 'on' : 'see');
    if (r.endsWith('!') && !open) Snd.play('relayOn'); if (open) { Snd.play('cbOff'); $('#blade').setAttribute('d', 'M200 280L186 256'); $('#down').classList.add('dead'); if (fk !== 'gout' && fk !== 'out') $('#f-' + fk).style.opacity = .35; }
    $('#log').insertAdjacentHTML('beforeend', `<li><b>${t.toFixed(2)}秒</b><span>${txt}</span></li>`);
    if (i === s.ev.length - 1) v.innerHTML = `<b>${s.v[0]}</b>${s.v[1]}`;
  }, i * 1300)));
}
$('#faults').onclick = e => { if (e.target.dataset.f) { fk = e.target.dataset.f; runFault(); } };
$('#grsel').onclick = e => { if (e.target.dataset.v) { dg = e.target.dataset.v === 'dgr'; press($$('#grsel button'), e.target); if (fk[0] !== 'g') fk = 'gout'; runFault(); } };

/* ================= 整定と特性 ================= */
const opt = (el, a, v, u = '') => $(el).innerHTML = a.map(x => `<option value="${x}"${x == v ? ' selected' : ''}>${x === 0 ? 'ロック' : x + u}</option>`).join('');
opt('#ot', [3, 3.5, 4, 4.5, 5, 6], 5, 'A'); opt('#os', [0, 10, 15, 20, 25, 30, 40, 50, 60, 80], 40, 'A'); opt('#od', [.25, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 20], 2);
opt('#gsi', [.1, .2, .4, .6, .8, 1], .2, 'A'); opt('#gsv', [2, 2.5, 3, 4, 5, 7, 7.5, 10, 12.5, 15], 5, '%'); opt('#gsp', [20, 30, 40, 50, 60], 40, '°');
const K = { EI: m => 80 / (m * m - 1), VI: m => 13.5 / (m - 1), NI: m => .14 / (Math.pow(m, .02) - 1), DT: () => 2 };
const tt = (k, tap, d, inst, i) => inst && i >= inst ? .05 : i > tap * 1.0001 ? K[k](i / tap) * d / 10 : Infinity;
const fmt = t => t === Infinity ? '動作しない' : t < .1 ? '約0.05秒' : t < 10 ? t.toFixed(2) + '秒' : t.toFixed(1) + '秒';
const num = (x, y, n) => `<circle cx="${x}" cy="${y}" r="10" fill="#0a0904" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${+y + 4.5}" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:13px">${n}</text>`;
function ocDraw() {
  const g = $('#ocsvg'), W = g.clientWidth, H = 460; if (!W) return; g.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const L = 58, R = 14, Tp = 34, B = 50, i0 = 2, i1 = 100, t0 = .02, t1 = 100, x = i => L + Math.log(i / i0) / Math.log(i1 / i0) * (W - L - R), y = t => Tp + Math.log(t1 / t) / Math.log(t1 / t0) * (H - Tp - B);
  const k = $('#ok').value, tap = +$('#ot').value, inst = +$('#os').value, d = +$('#od').value, i = i0 * Math.pow(i1 / i0, $('#oi').value / 1000);
  const path = f => { let s = '', pen = 0; for (let n = 0; n <= 500; n++) { const I = i0 * Math.pow(i1 / i0, n / 500), t = f(I); if (t > t1 * 1.02 || t < t0) { pen = 0; continue; } s += `${pen ? 'L' : 'M'}${x(I).toFixed(1)} ${y(t).toFixed(1)}`; pen = 1; } return s; };
  const me = I => tt(k, tap, d, inst, I), upr = I => tt('VI', 6, 5, 0, I), T = me(i), U = upr(i);
  let s = [2, 5, 10, 20, 50, 100].map(v => `<path d="M${x(v)} ${Tp}V${H - B}" stroke="var(--line)"/><text x="${x(v)}" y="${H - B + 19}" text-anchor="${v === 100 ? 'end' : 'middle'}">${v}</text>`).join('') + [.1, 1, 10, 100].map(v => `<path d="M${L} ${y(v)}H${W - R}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 5}" text-anchor="end">${v}</text>`).join('');
  s += `<text x="${(L + W - R) / 2}" y="${H - 10}" text-anchor="middle">CT2次電流（A）</text><text x="12" y="20">動作時間（秒）</text>`;
  s += `<path d="${path(upr)}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-dasharray="7 5"/><path d="${path(me)}" fill="none" stroke="var(--flag)" stroke-width="4"/>`;
  s += `<text x="${x(34)}" y="${y(upr(34)) - 14}" style="fill:var(--blue);font-weight:700">上位OCR</text><path d="M${x(i)} ${Tp}V${H - B}" stroke="var(--ink)" stroke-dasharray="3 4"/>`;
  if (T < t1) s += `<circle cx="${x(i)}" cy="${y(T)}" r="7" fill="var(--flag)" stroke="var(--ink)" stroke-width="2"/>`; if (U < t1) s += `<circle cx="${x(i)}" cy="${y(U)}" r="5" fill="var(--blue)"/>`;
  const lo = window.OCLOAD; if (lo >= 2) s += `<path d="M${x(lo)} ${Tp}V${H - B}" stroke="#5ff0a0" stroke-width="2" stroke-dasharray="8 4"/><text x="${x(lo) + 6}" y="${H - B - 10}" style="fill:#5ff0a0;font-weight:700">負荷電流 ${lo.toFixed(1)}A</text>`;
  const vm = inst ? Math.sqrt(tap * 1.5 * inst) : tap * 4, tm2 = tt(k, tap, d, 0, vm); s += num(W - R - 14, H - B - 14, 1) + num(x(tap * 1.04) - 14, Tp + 26, 2) + (tm2 > t0 * 1.5 && tm2 < t1 ? num(x(vm) - 4, y(tm2) + 24, 3) : '') + (inst ? num(x(inst) + 17, y(.09), 4) : '') + num(x(60), y(upr(60)) - 20, 5);
  g.innerHTML = s; $('#oiO').textContent = i.toFixed(1) + 'A'; $('#oct').textContent = fmt(T);
  $('#ocm').textContent = T === Infinity ? '限時電流の整定値以下なので、始動しません。' : U === Infinity ? `上位OCRはまだ始動していません。整定値の${(i / tap).toFixed(1)}倍です。` : U - T >= .3 ? `上位OCRは${fmt(U)}。${(U - T).toFixed(2)}秒の差があり、自分が先に切れます。` : U > T ? `上位OCRは${fmt(U)}。差が${(U - T).toFixed(2)}秒しかなく、協調が不十分です。` : `上位OCRが${fmt(U)}で先に動作します。配電線全体が停電する整定です。`;
}
function dgDraw() {
  const g = $('#dgsvg'), W = g.clientWidth, H = 460; if (!W) return; g.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const i = $('#gi').value / 100, v = $('#gv').value / 2, ph = +$('#gp').value, si = +$('#gsi').value, sv = +$('#gsv').value, a = +$('#gsp').value;
  const R = Math.min(W / 2 - 46, 180), cx = W / 2, cy = H / 2 + 4, P = (r, d) => [cx + r * Math.cos(d * Math.PI / 180), cy - r * Math.sin(d * Math.PI / 180)].map(n => n.toFixed(1)).join(' ');
  const r = i / 1.2 * R, rs = si / 1.2 * R, ci = i >= si, cv = v >= sv, cp = ph > -a && ph < 180 - a, ok = ci && cv && cp;
  const e = P(r, ph).split(' ').map(Number), an = -ph;
  g.innerHTML = `<path d="M${P(R, -a)}A${R} ${R} 0 0 0 ${P(R, 180 - a)}L${P(rs, 180 - a)}A${rs} ${rs} 0 0 1 ${P(rs, -a)}Z" fill="var(--flag)" opacity=".28"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--line)"/><circle cx="${cx}" cy="${cy}" r="${rs}" fill="none" stroke="var(--ink)" stroke-dasharray="4 4"/>
<path d="M${P(R, 180)}L${P(R, 0)}M${P(R, 90)}L${P(R, -90)}" stroke="var(--line)"/><path d="M${P(R, -a)}L${P(R, 180 - a)}" stroke="var(--flag)" stroke-width="2"/>
<path d="M${cx} ${cy}H${cx + R}" stroke="var(--blue)" stroke-width="4"/><text x="${cx + R + 6}" y="${cy + 5}" style="fill:var(--blue);font-weight:700">V₀</text>
<text x="${cx}" y="${cy - R - 12}" text-anchor="middle">進み90°（構内の地絡）</text><text x="${cx}" y="${cy + R + 22}" text-anchor="middle">遅れ90°（よその地絡）</text>
<text x="${cx + R * .42}" y="${cy - R * .62}" text-anchor="middle" style="font-weight:700">動作域</text><text x="${cx - R * .45}" y="${cy + R * .62}" text-anchor="middle">不動作域</text>
<path d="M${cx} ${cy}L${e[0]} ${e[1]}" stroke="var(--ink)" stroke-width="5"/><path transform="translate(${e[0]} ${e[1]}) rotate(${an})" d="M10 0-8-9V9Z" fill="var(--ink)"/><text x="${e[0] + 14}" y="${e[1] + (ph < 0 ? 18 : 0)}" style="font-weight:700">I₀</text>` + num(cx + R - 16, cy + 18, 1) + num((cx + e[0]) / 2 + 14, (cy + e[1]) / 2 + 14, 2) + num(...P(rs, 215).split(' ').map(Number), 3) + num(...P(R * .82, 25).split(' ').map(Number), 4) + num(...P(R * .8, 180 - a).split(' ').map(Number), 5);
  $('#giO').textContent = i.toFixed(2) + 'A'; $('#gvO').textContent = v.toFixed(1) + '%'; $('#gpO').textContent = ph ? (ph > 0 ? '進み' : '遅れ') + Math.abs(ph) + '°' : '同相';
  $('#dgt').textContent = ok ? '動作する' : '動作しない';
  $('#dgc').innerHTML = [[ci, `電流 ${i.toFixed(2)}A と整定 ${si}A`], [cv, `電圧 ${v.toFixed(1)}% と整定 ${sv}%`], [cp, `位相は遅れ${a}°〜進み${180 - a}°の${cp ? '中' : '外'}`]].map(([b, t]) => `<li><b>${b ? '○' : '×'}</b>　${t}</li>`).join('');
}
$('#oc').addEventListener('input', ocDraw); $('#dg').addEventListener('input', dgDraw);
$('#dgin').onclick = () => { $('#gi').value = 80; $('#gv').value = 60; $('#gp').value = 90; dgDraw(); };
$('#dgout').onclick = () => { $('#gi').value = 30; $('#gv').value = 60; $('#gp').value = -90; dgDraw(); };
$('#csel').onclick = e => { const v = e.target.dataset.v; if (!v) return; press($$('#csel button'), e.target); $('#oc').hidden = v !== 'oc'; $('#dg').hidden = v !== 'dg'; $('#df').hidden = v !== 'df'; $('#co').hidden = v !== 'co'; if (v === 'co') CoordPage.show(); if (v === 'df') DiffPage.show(); ocDraw(); dgDraw(); };
new ResizeObserver(() => { ocDraw(); dgDraw(); }).observe($('#curves'));

/* ================= 種類一覧 ================= */
const TY = [
  ['電流', '過電流継電器 OCR', '51（限時）・50（瞬時）', 'CTの2次電流', '過負荷と短絡から電線・変圧器を守る。もっとも基本の保護', '瞬時は契約電力相当の500〜1,500%が目安', 'ocr', '3Dで見る'],
  ['電流', '地絡継電器 GR', '51G', 'ZCTの零相電流', '漏れ電流の大きさだけで地絡を検出。構内ケーブルが短い設備向け', '0.2A', 'zct', 'ZCTを見る'],
  ['電流', '逆相過電流継電器', '46', '三相の不平衡で現れる逆相電流', '発電機の回転子の過熱を防ぐ', '回転子が耐えられる熱で決める', 'genprot', '発電機で見る'],
  ['方向', '地絡方向継電器 DGR', '67G', '零相電流・零相電圧と両者の位相', '構内の地絡だけを選んで遮断し、もらい事故を防ぐ', '0.2A・5%・0.2秒', 'dgr', '3Dで見る'],
  ['電圧', '不足電圧継電器 UVR', '27', 'VTの2次電圧の低下', '停電や電圧低下を検出。負荷の切離しや非常用発電機の始動に使う', '85V・2秒', 'reclose', '停電で見る'],
  ['電圧', '過電圧継電器 OVR', '59', 'VTの2次電圧の上昇', '発電機の電圧上昇などから機器の絶縁を守る', '125V・2秒', 'system', '系統で見る'],
  ['電圧', '地絡過電圧継電器 OVGR', '64', '零相電圧', '系統側で地絡が続いていることを検出し、発電設備を切り離す', '10%・5秒', 'zpd', 'ZPDを見る'],
  ['方向', '逆電力継電器 RPR', '67P', '電力の向き（構内から系統へ）', '停電した系統へ発電機が電気を送り続ける単独運転を防ぐ', '発電機容量の10%・0.5秒', '', ''],
  ['方向', '逆電力継電器（発電機用）', '67P', '電力の向き（系統から発電機へ）', '水や蒸気が止まり、発電機が電動機として回されるのを検出する', '原動機の種類で決める', 'genprot', '発電機で見る'],
  ['方向', '短絡方向継電器 DSR', '67S', '短絡電流の大きさと向き', '同期発電機がある設備で、系統側の短絡を見分ける', '0.7秒', '', ''],
  ['電力・周波数', '不足電力継電器 UPR', '91L', '受電電力の低下', '逆潮流をしない設備で、単独運転の兆候をとらえる', '契約電力の10%・0.5秒', '', ''],
  ['電力・周波数', '周波数継電器 OFR・UFR', '95H・95L', '周波数の上昇・低下', '発電と消費のバランスの崩れを検出し、発電機を切り離す', '定格±1Hz・1秒', '', ''],
  ['差・距離', '比率差動継電器', '87', '機器の入口と出口の電流の差', '発電機や大形変圧器の内部事故を素早く検出。外の事故では動かない', '最小0.3倍・比率30%など', 'diff', '3Dで見る'],
  ['差・距離', '界磁喪失継電器', '40', '発電機から見た電圧と電流の比（インピーダンス）', '回転子の磁力がなくなり、同期が外れるのを防ぐ', '発電機のリアクタンスで決める', 'genprot', '発電機で見る'],
  ['差・距離', '距離継電器', '44', '電圧と電流の比（インピーダンス）', '送電線の事故点までの電気的な距離を測り、受け持ち区間だけを遮断', '—', '', ''],
];
const types = f => { press($$('#tf button'), $$('#tf button').find(b => b.textContent === f)); $('#tb').innerHTML = TY.filter(t => f === 'すべて' || t[0] === f).map(t => `<tr>${['名称', '番号', '見張るもの', '役割', '整定の例'].map((l, i) => `<td data-l="${l}">${t[i + 1]}</td>`).join('')}<td data-l="図">${t[6] ? `<a href="#${t[6]}">${t[7]}</a>` : ''}</td></tr>`).join(''); };
$('#tf').innerHTML = ['すべて', '電流', '電圧', '方向', '電力・周波数', '差・距離'].map(x => `<button>${x}</button>`).join(''); $('#tf').onclick = e => { if (e.target.matches('button')) types(e.target.textContent); }; types('すべて');
$('#tq tbody').innerHTML = window.TERMQ.map(r => `<tr>${r.map((c, i) => `<td data-l="${['記号', '表すもの', '使い道', '機器'][i]}">${c}</td>`).join('')}</tr>`).join('');

/* ================= 確認問題 ================= */
const Q = [
  ['構内で短絡が起き、整定値を大きく超える電流が流れました。最初に動作するのはどれ？', ['過電流継電器の瞬時要素', '過電流継電器の限時要素', '地絡方向継電器の電流要素'], 0, '瞬時要素は時間を数えずに動作します。限時要素は、過負荷のように待つ余裕がある異常を受け持ちます。', 'system'],
  ['ZCTに三相3本の電線をまとめて通すのはなぜ？', ['電流が3倍になり、検出しやすくなるから', '負荷電流が打ち消し合い、漏れた分だけが残るから', '三相の電圧を足し合わせて、測ることができるから'], 1, '平衡した三相電流の合計はゼロ。大地へ漏れた分だけ合計がずれ、鉄心に磁束が生じます。', 'zct'],
  ['隣の需要家の地絡で自分の遮断器が切れる「もらい事故」。防ぐために見るべき量は？', ['零相電流をさらに細かく見た値', '線間電圧がどれだけ下がったか', '零相電圧と零相電流の位相差'], 2, '構内の地絡とよその地絡では零相電流の向きが逆になります。零相電圧を基準に位相を比べれば判別できます。', 'curves'],
  ['誘導円板形継電器で、制動磁石が受け持つ役割は？', ['円板を電流に見合った一定の速さで回す', '動作した後に円板を始動位置へ戻す', '円板に最初の回転力を与えて始動させる'], 0, '速さに比例した制動力を与えるので、円板が加速し続けずに時間を正確に刻みます。始動位置へ戻すのは渦巻きばねです。', 'disc'],
  ['制御リレーのb接点の説明として正しいものは？', ['コイルに電流を流すと閉じる接点', 'コイルに電流を流すと開く接点', 'コイルの電流に関係なく閉じた接点'], 1, 'b接点は平常時に閉じ、動作すると開きます。平常時に開いているのがa接点です。', 'hinge'],
  ['過電流継電器の保護協調がとれている状態は？', ['上位の継電器が、必ず先に動作する', '上位と下位の継電器が、同時に動作する', '事故点に近い下位の継電器が、先に動作する'], 2, '事故点に近い遮断器だけが切れれば、停電の範囲は最小で済みます。上位には時間の余裕を持たせます。', 'curves'],
  ['ZCTの2次側k・lを逆につないだDGRでは、何が起きる？', ['構内の地絡で動かず、よその地絡で動く', '構内でもよそでも、地絡なら必ず動く', '零相電流が検出できず、全く動かない'], 0, '零相電流の向きが180°反転して見えるため、判定が逆になります。竣工時の位相試験で必ず確かめる項目です。', 'zct'],
  ['電磁接触器の端子「31-32」が表すものは？', ['3個目の接点で、種類はa接点', '3個目の接点で、種類はb接点', '3相目の主回路で、負荷側の端子'], 1, '1けた目は何個目の接点か、2けた目は種類を表します。1-2ならb接点、3-4ならa接点です。', 'types'],
  ['始動ボタンから指を離しても、ポンプが回り続けるのはなぜ？', ['始動ボタンが、押された位置のまま固定されるから', '並列につないだMCのa接点が、電流の道を保つから', 'モータが回る勢いで、MCのコイルに電気を送るから'], 1, 'MCが自分の接点で自分のコイルに電流を流し続ける「自己保持」です。停止ボタンを押すと道が切れ、離しても元には戻りません。', 'sequence'],
  ['サーマルリレーがトリップしたとき、モータの電流を実際に切るのは？', ['サーマルリレーのヒータ', 'サーマルリレーのb接点', '電磁接触器MCの主接点'], 2, 'b接点が切るのはMCのコイルの小さな電流です。その結果MCが離れ、主接点がモータの大きな電流を切ります。', 'sequence'],
  ['遮断器の操作に、蓄電池から取る直流を使ういちばんの理由は？', ['停電や事故のときでも、確実に切れるようにするため', '交流よりも電圧が低く、触れても感電しないようにするため', '交流よりもアークが切れやすく、接点が長持ちするため'], 0, '事故のときは所内の交流も失われることがあります。蓄電池があれば、その瞬間にも引外しコイルへ電流を流せます。', 'dc'],
  ['遮断器のポンピング防止リレー52Yの働きとして正しいものは？', ['投入スイッチを入れたままでも、投入を1回だけにする', '投入スイッチを入れたままなら、事故があっても切れなくする', '投入スイッチを離したあとも、投入コイルに電流を流し続ける'], 0, '事故が残ったまま投入すると、保護で切れます。52Yがないと、スイッチが「入」の間は投入と遮断を繰り返してしまいます。', 'antipump'],
  ['発電機の内部短絡で、52と一緒に41（界磁遮断器）も切るのはなぜ？', ['系統から流れ込む事故電流を、2台で分けて切るため', '発電機自身が事故点へ流す電流を、電圧をなくして止めるため', '回転を急に止めて、ガイドベーンが閉じる時間を短くするため'], 1, '52を切っても、回っている発電機は発電を続けます。界磁電流を切って電圧を下げると、事故電流が止まります。', 'lockout'],
  ['比率差動リレー87が、差の大きさだけでなく「比率」で判定するのはなぜ？', ['外の大きな事故で、CTの誤差による見かけの差が出ても動かないため', '負荷電流が小さいときに、わずかな差でもすばやく動けるようにするため', '事故電流の大きさに合わせて、動作時間を自動で変えられるようにするため'], 0, '通り抜ける電流が大きいほど、CTの誤差も大きくなります。必要な差を電流に合わせて引き上げ、誤動作を防ぎます。', 'diff'],
  ['変圧器に電源を入れた瞬間の電流を、87が事故と見分ける手がかりは？', ['差電流に第2高調波が多く含まれること', '両側のCTに同じ大きさの電流が流れること', '電流が流れる時間が、事故のときより短いこと'], 0, '励磁突入電流は片側だけに流れるため差電流は大きくなりますが、波形がゆがみ、第2高調波を多く含みます。', 'diff'],
  ['緊急停止盤の非常停止スイッチを、押し込んだまま固定される形にするのはなぜ？', ['押し続けなくても、主機がゆっくり止まるようにするため', '人が確かめて戻すまで、停止の指令を残しておくため', '停電したときに、自動で元の位置へ戻るようにするため'], 1, '指令が残っている間は86を復帰できず、再運転もできません。原因を確かめた人が、スイッチを戻してから86を復帰します。', 'lockout'],
  ['通電中に過電流継電器を取り外します。CTの2次回路で最初にすることは？', ['CT側の2次端子を短絡する', 'CT側の2次端子を開放する', 'CT側の2次回路のヒューズを抜く'], 0, '1次電流が流れたまま2次側を開放すると、高い電圧が出て危険です。先に短絡して、電流の道を残します。CTの2次側にはヒューズを入れません。', 'ctvt'],
  ['VT（計器用変圧器）の2次側を短絡してはいけないのはなぜ？', ['鉄心が飽和して、2次側に高い電圧が出るから', '大きな電流が流れて、巻線が焼損するから', '1次側の電流が止まり、負荷が停電するから'], 1, 'VTの2次電圧は1次電圧で決まるため、短絡すると大きな電流が流れます。高い電圧が出るのは、CTを開放したときです。', 'ctvt'],
  ['所内が停電しても、排水ジェットポンプが動くのはなぜ？', ['大きな蓄電池でモータを回しているから', '水圧鉄管の水の勢いで、ピットの水を吸い上げるから', '停電すると、ピットの水が自然に流れ出るから'], 1, '動力は駆動水の圧力です。電気は弁を開ける分だけで済むので、蓄電池の直流で足ります。', 'jetpump'],
  ['水車発電機を普段どおり止めるとき、52を切る前に負荷を下げるのはなぜ？', ['負荷があるまま切ると、回転速度と水圧が上がるため', '負荷があるまま切ると、発電機の電圧がすぐに0になるため', '負荷があるまま切ると、ブレーキが自動でかかってしまうため'], 0, '出力があるまま切ると、水車を回す力の行き場がなくなり、回転が跳ね上がります。無負荷まで絞ってから切れば、機械にも遮断器にも負担がかかりません。', 'unit'],
  ['非常用発電機の遮断器52Gの投入回路に、商用側52Rのb接点を入れるのはなぜ？', ['商用側が切れていることを確かめ、2つの電源がつながるのを防ぐため', '商用側が入っていることを確かめ、発電機の電圧をそろえるため', '商用側の停電を見つけて、エンジンを自動で始動させるため'], 0, '同期をとらずに2つの電源をつなぐと、大きな電流で機器が壊れます。停電中の電力会社の線へ電気が流れ出ると、作業している人が感電するおそれもあります。', 'genset'],
  ['停電作業で、遮断器52より先に断路器89を開いてはいけないのはなぜ？', ['断路器には、負荷電流のアークを消すしくみがないため', '断路器を開くと、遮断器の引外しコイルに電流が流れないため', '断路器を先に開くと、負荷側に高い電圧が残ってしまうため'], 0, '断路器は、電流が流れていない回路を切り離す機器です。負荷電流を切ると、アークが飛び続けて短絡や地絡になります。', 'dsorder'],
  ['スターデルタ始動で、スターの間の始動電流はじか入れの何倍？', ['約2分の1', '約3分の1', '約√3分の1'], 1, '始動電流も、回す力（始動トルク）も3分の1になります。そのため、始動のときに軽い負荷に向いています。', 'stardelta'],
  ['ゲートの開閉回路で、MCO（開）のコイルの手前にMCC（閉）のb接点を入れるのはなぜ？', ['開く動きを、閉じる動きより優先させるため', '全開になったとき、MCOを自動で切るため', '両方が同時に入り、2つの相が短絡するのを防ぐため'], 2, 'MCCはR相とT相を入れ替えてつなぎます。MCOと同時に入ると、2つの相が接触器の所で直接つながってしまいます。', 'gatehoist'],
  ['発電機の界磁がなくなると、無効電力はどうなる？', ['系統へ送る量が、普段より増える', '系統から大きな量を吸い込む', '有効電力と同じ大きさになる'], 1, '足りない磁力を補うため、系統から無効電力を吸い込みます。40（界磁喪失リレー）は、この変化から異常を見つけます。', 'genprot'],
  ['送電線の1相が切れて46（逆相過電流）が動作しました。発電機のどこを守っている？', ['固定子の中性点', '水車のガイドベーン', '回転子の表面'], 2, '逆相電流は、逆向きに回る磁界を作ります。回転子の表面に渦電流が流れ、短い時間で過熱します。', 'genprot'],
  ['落雷で切れた送電線を、すぐに入れ直さず少し待つのはなぜ？', ['遮断器のコイルが冷えるのを待つため', 'アークの跡のイオンが散るのを待つため', '雷雲が線路から離れるのを待つため'], 1, 'イオンが残っているうちに電気を送ると、同じ所でもう一度アークが出て、再閉路に失敗します。', 'reclose'],
  ['再閉路の前に、構内の発電機を線路から切り離しておくのはなぜ？', ['発電機の燃料を節約し、長く運転を続けるため', '27が動作しても、停電警報を鳴らさないため', 'ずれた位相でつながり、発電機が壊れるのを防ぐため'], 2, '停電中に発電機の位相は電力会社とずれていきます。そのまま52が入ると、大きな電流と力がかかります。', 'reclose'],
  ['構内フィーダの短絡で、受電のOCRも同時に切れてしまいます。正しい直し方は？', ['受電の動作を、フィーダより0.3秒以上遅くする', '構内フィーダの動作を、受電より0.3秒以上遅くする', '受電の瞬時電流を、最大負荷と同じ大きさに下げる'], 0, '事故に近い方を先に切ります。受電を遅らせれば、フィーダだけが切れて、ほかの設備は止まりません。', 'coord'],
  ['図面の「63QH」が表すものは？', ['油圧が下がったことを知らせるスイッチ', '油圧が上がったことを知らせるスイッチ', '水が流れていることを知らせるスイッチ'], 1, '63は圧力スイッチ、Qは油、Hは高いことを表します。水の流れなら、流量スイッチの69Wです。', 'words'],
  ['直流制御回路で地絡が1か所見つかりました。正しい対応は？', ['大きな電流が流れるので、すぐに全停止させる', '運転を続けながら、早めに場所を探して直す', '非接地なので影響はなく、次の定期点検まで待つ'], 1, '1か所なら動作に影響はありませんが、2か所目が加わると、事故がないのに遮断器が切れることがあります。', 'dc'],
  ['警報停止ボタンを押すと、どうなる？', ['音も表示も消え、記憶が元に戻る', '表示だけが消え、音は鳴り続ける', '音だけが止まり、表示は残り続ける'], 2, '気づいたら音を止め、表示を見ながら調べます。表示は、原因を取り除いて復帰ボタンを押すまで残ります。', 'alarm'],
];
let qi = 0, sc = 0;
function quiz() {
  if (qi >= Q.length) { $('#qn').textContent = '結果'; $('#q').innerHTML = `<h2 style="margin-top:6px">${Q.length}問中${sc}問正解</h2><button id="again" style="width:auto">もう一度解く</button>`; $('#qx').innerHTML = ''; $('#again').onclick = () => { qi = sc = 0; quiz(); }; return; }
  const [t, o, a, x, h] = Q[qi]; $('#qn').textContent = `${qi + 1}問目（全${Q.length}問）`; $('#qx').innerHTML = '';
  $('#q').innerHTML = `<h2 style="margin:6px 0 12px;font-size:22px">${t}</h2>` + o.map(s => `<button>${s}</button>`).join('');
  $$('#q button').forEach((b, i) => b.onclick = () => { $$('#q button').forEach((c, j) => { c.disabled = true; if (j === a) c.className = 'ok'; else if (j === i) c.className = 'ng'; }); if (i === a) { sc++; maru(); } else Snd.play('ng');
    $('#qx').innerHTML = `<h3>${i === a ? '<span class="mk" aria-hidden="true">◎</span>正解' : '不正解'}</h3><p>${x}</p><p style="margin:8px 0 14px"><a href="#${h}">図で確かめる</a></p><button id="nx">${qi < Q.length - 1 ? '次の問題' : '結果を見る'}</button>`; $('#nx').onclick = () => { qi++; quiz(); }; });
}
quiz();

/* ================= ページ切替 ================= */
let ran = false;
function route() {
  const h = location.hash.slice(1), seq = SeqPage.ids.includes(h), tab = seq ? 'sequence' : h === 'diff' || h === 'coord' ? 'curves' : h === 'ctvt' ? 'test' : h === 'words' ? 'types' : h.startsWith('design=') ? 'design' : ['home', 'test', 'system', 'curves', 'ctq', 'design', 'types', 'quiz'].includes(h) ? h : INFO[h] ? 'models' : 'home';
  ['home', 'models', 'sequence', 'test', 'system', 'curves', 'ctq', 'design', 'types', 'quiz'].forEach(t => $('#' + t).hidden = t !== tab);
  $('#mbar').hidden = tab !== 'models'; $$('nav a').forEach(a => a.dataset.t === (seq ? SeqPage.group(h) : tab === 'ctq' ? 'trouble' : tab) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (tab === 'models') load(INFO[h] ? h : id || 'hinge'); else tm.length && tab !== 'system' && (tm.forEach(clearTimeout), ran = false);
  if (tab === 'system' && !ran) { ran = true; runFault(); }
  if (seq) SeqPage.show(h); if (tab === 'test') TestPage.show(h === 'ctvt' ? 'cv' : ''); if (h === 'diff') $('#csel [data-v=df]').click(); if (h === 'coord') $('#csel [data-v=co]').click(); if (tab === 'design') DesignPage.show(h); if (tab === 'types') WordsPage.show(h === 'words'); if (tab === 'ctq') { $('#cts').innerHTML = [['trouble', SeqPage.MC.trouble.name], ['trouble-dc', SeqPage.MC['trouble-dc'].name], ['trouble-unit', SeqPage.MC['trouble-unit'].name], ['ctq', '87のCT回路']].map(([i, n]) => `<a href="#${i}"${i === 'ctq' ? ' aria-current="true"' : ''}>${n}</a>`).join(''); CtQuiz.show(); }
  scrollTo(0, 0);
}
addEventListener('hashchange', route); route();
}
