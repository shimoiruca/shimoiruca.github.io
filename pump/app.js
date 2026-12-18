{
const $ = i => document.getElementById(i), fx = (x, d = 1) => (Math.abs(x) < .5 * 10 ** -d ? 0 : x).toFixed(d).replace('-', '−');
const css = v => `var(--${v})`;
const DEF = { Q:.4, T:20, hz:50, hs:3, sD:80, sL:6, sFoot:1, sElb:1, sGate:0, hd:18, dD:65, dL:45, dElb:5, dGate:1, dChk:1, dGlobe:0,
  ps:0, pd:0, alt:0, mat:'used', m:10, nm:.5, pm:15, z:{ ...ZETA0 }, pid:null, side:'d', valve:100, speed:100, units:'1', step:0, fault:0, p3:'cf', vt:'swing', dec:3, th:null, mV:200, mv:100, mk:7, mm:'dol', mt:5, mtr:100, mvs:'c', tpf:95, mtap:65, mph:'s' };
const dia = PIPES.map(p => [p[0], p[0] + 'A']);
/* key: [ラベル, 単位, 最小, 最大, 刻み] または選択肢 */
const F = {
  Q:['流量','m³/min',.05,7,.01], T:['水温','℃',0,95,1], hz:['電源周波数',,[[50,'50 Hz'],[60,'60 Hz']]],
  hs:['吸上げ高さ(押込みは負)','m',-10,9,.1], sD:['吸込管の口径',,dia], sL:['吸込管の長さ','m',0,200,.5], sFoot:['フート弁',,[[1,'あり'],[0,'なし']]], sElb:['90°エルボ(吸込)','個',0,30,1], sGate:['仕切弁(吸込)','個',0,10,1],
  hd:['吐出水面の高さ','m',-5,80,.5], dD:['吐出し管の口径',,dia], dL:['吐出し管の長さ','m',0,2000,1], dElb:['90°エルボ(吐出し)','個',0,60,1], dGate:['仕切弁(吐出し)','個',0,10,1], dChk:['逆止弁','個',0,5,1], dGlobe:['玉形弁','個',0,5,1],
  ps:['吸込水面の圧力','kPa',-80,500,5], pd:['吐出水面の圧力','kPa',-80,600,5], alt:['標高','m',0,3000,50], mat:['管の内面',,Object.entries(ROUGH).map(([k,v]) => [k, v[0]])],
  m:['損失水頭の余裕','%',0,50,1], nm:['NPSHの余裕','m',0,3,.1], pm:['電動機の余裕','%',0,50,1] };
const SETS = {
  select:['#流量と液体','Q','T','hz','#吸込側','hs','sD','sL','sElb','sGate','sFoot','ps','#吐出側','hd','dD','dL','dElb','dGate','dChk','dGlobe','pd','#共通と余裕','mat','alt','m','nm','pm'],
  head:['~hs','~hd','~Q','pd'], npsh:['~T','~alt','~hs'], lossd:['~Q','~dL','dD','mat','T','dElb','dGate','dChk','dGlobe'], losss:['~Q','~sL','sD','mat','T','sElb','sGate','sFoot'] };
const PRE = [['屋上水槽への揚水',{}],['冷却水の循環',{Q:1.6,T:32,hs:-3,hd:3,sD:150,sL:10,sFoot:0,sElb:2,sGate:1,dD:125,dL:160,dElb:12,dGate:2,dChk:1,pd:50}],['深い水槽から吸上げ',{Q:.56,hs:6,hd:8,sD:80,sL:12,sElb:2,dD:80,dL:30,dElb:3}],['80℃の温水',{Q:.56,T:80,hs:-2,hd:12,sFoot:0,sGate:1,sD:100,dD:80,dL:60}],['農業用水',{Q:4.5,hs:2.5,hd:12,sD:250,sL:8,dD:200,dL:250,dElb:4}]];
const clone = o => JSON.parse(JSON.stringify(o));
let S = clone(DEF), R, SEL, C, OP;

function load(d) {
  if (!d || typeof d !== 'object') return;
  for (const k in DEF) if (k in d && typeof d[k] === typeof DEF[k] || k === 'pid' && typeof d[k] === 'string') S[k] = k === 'z' ? { ...ZETA0, ...d.z } : d[k];
}
try { load(JSON.parse(localStorage.getItem('pumpsel1'))); } catch {}

/* ---------- 入力 ---------- */
function fields(box, name) {
  box.innerHTML = SETS[name].map(k => {
    if (k[0] === '#') return `<h3>${k.slice(1)}</h3>`;
    const r = k[0] === '~', key = r ? k.slice(1) : k, f = F[key], id = `${name}-${key}`;
    if (Array.isArray(f[2])) return `<div class="f wide"><label for="${id}">${f[0]}</label><select id="${id}" data-k="${key}">${f[2].map(o => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select></div>`;
    const a = `data-k="${key}" min="${f[2]}" max="${f[3]}"`;
    return `<div class="f"><label for="${id}">${f[0]}</label><input type="number" inputmode="decimal" step="any" id="${id}" ${a}><u>${f[1]}</u>${r ? `<input type="range" step="${f[4]}" id="${id}-r" ${a} aria-label="${f[0]}">` : ''}</div>`;
  }).join('');
  sync();
}
function sync() { for (const e of document.querySelectorAll('[data-k]')) if (e !== document.activeElement || e.type === 'range') e.value = S[e.dataset.k]; }
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset?.k;
  if (k) {
    const f = F[k];
    if (k === 'mat') S.mat = t.value;
    else { if (t.value === '' || !t.checkValidity()) return; S[k] = +t.value; }
    if (Array.isArray(f[2]) === false && /Elb|Gate|Chk|Globe/.test(k)) S[k] = Math.round(S[k]);
  } else if (t.dataset?.z) { if (t.value === '' || !t.checkValidity()) return; S.z[t.dataset.z] = +t.value; }
  else if (t.id === 'cv-valve') S.valve = +t.value; else if (t.id === 'cv-speed') S.speed = +t.value; else if (t.dataset?.t) S.th = { ...TH(), [t.dataset.t]: +t.value }; else if (t.dataset?.m && t.type === 'range') S[t.dataset.m] = +t.value; else if (t.id === 'mc-valve') S.valve = +t.value; else if (t.id === 'mc-volt') S.mv = +t.value; else if (t.id === 'mc-tpf') S.tpf = +t.value; else if (t.id === 'dec') S.dec = +t.value; else return;
  sync(); draw();
});
document.addEventListener('focusout', e => { if (e.target.dataset?.k) setTimeout(sync); });

/* ---------- グラフ ---------- */
const nice = m => { const e = 10 ** Math.floor(Math.log10(m)), q = m / e; return (q <= 1 ? 1 : q <= 2 ? 2 : q <= 2.5 ? 2.5 : q <= 5 ? 5 : 10) * e; };
const ticks = (m, n) => { const s = nice(m / n), o = []; for (let v = 0; v <= m * 1.0001; v += s) o.push(+v.toPrecision(6)); return o; };
function chart(id, o) {
  const el = $(id), W = el.clientWidth, H = +el.getAttribute('height'); if (!W) return;
  const L = 46, T = 14, Rr = 14, B = 40, X = x => L + x / o.x * (W - L - Rr), Y = y => H - B - y / o.y * (H - T - B), cid = id + 'cp';
  let h = `<defs><clipPath id="${cid}"><rect x="${L}" y="${T}" width="${W - L - Rr}" height="${H - T - B}"/></clipPath></defs>`;
  if (o.band) h += `<rect x="${X(o.band[0])}" y="${T}" width="${X(Math.min(o.x, o.band[1])) - X(o.band[0])}" height="${H - T - B}" fill="${css('pump')}" opacity=".1"/><text x="${X(o.band[0]) + 6}" y="${H - B - 8}">${o.band[2]}</text>`;
  for (const v of ticks(o.y, H > 250 ? 6 : 4)) h += `<path d="M${L} ${Y(v)}H${W - Rr}" stroke="${css('line')}"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  for (const v of ticks(o.x, W > 480 ? 7 : 4)) h += `<text x="${X(v)}" y="${H - B + 18}" text-anchor="middle">${v}</text>`;
  h += `<text x="${W - Rr}" y="${H - 5}" text-anchor="end">${o.xl || '流量 m³/min'}</text>` + (o.yl ? `<text x="${L + 6}" y="${T + 10}">${o.yl}</text>` : '');
  for (const s of o.s) {
    const n = o.n || 90, a = s.from || 0, b = Math.min(s.to ?? o.x, o.x); let d = '';
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = s.f(x); if (isFinite(y)) d += (d ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(Math.max(-o.y, Math.min(2 * o.y, y))).toFixed(1); }
    h += `<path d="${d}" clip-path="url(#${cid})" fill="none" stroke="${css(s.c)}" stroke-width="${s.w || 2.5}" opacity="${s.o ?? 1}" ${s.d ? 'stroke-dasharray="6 5"' : ''}/>`;
  }
  for (const p of o.p || []) if (p && p.x <= o.x && p.y <= o.y) {
    const px = X(p.x), py = Y(p.y), r = px > W * .62;
    if (p.drop) h += `<path d="M${L} ${py}H${px}V${H - B}" fill="none" stroke="${css('mut')}" stroke-dasharray="3 4"/>`;
    h += `<circle cx="${px}" cy="${py}" r="${p.r || 6}" fill="${p.hollow ? css('bg') : css(p.c || 'ink')}" stroke="${p.hollow ? css('ink') : css('bg')}" stroke-width="2"/>`;
    if (p.t) h += `<text x="${px + (r ? -10 : 10)}" y="${py + (p.dy ?? -10)}" text-anchor="${r ? 'end' : 'start'}" style="fill:var(--ink);font-weight:600;paint-order:stroke;stroke:var(--bg);stroke-width:4px">${p.t}</text>`;
  }
  el.innerHTML = h + `<path id="${id}x" stroke="${css('ink')}" stroke-width="1"/>`;
  hover(el, (mx) => {
    const x = (mx - L) / (W - L - Rr) * o.x; if (x < 0 || x > o.x) return null;
    return [X(x), `${o.xn || '流量'} ${fx(x, 2)}\n` + o.s.filter(s => s.n && x >= (s.from || 0) && x <= (s.to ?? o.x)).map(s => `${s.n} ${fx(s.f(x), s.k ?? 1)}`).join('\n'), T, H - B];
  }, $(id + 'x'));
}
function hover(el, f, line) {
  let t = el.parentNode.querySelector('.tip'); if (!t) { t = document.createElement('div'); t.className = 'tip'; t.hidden = true; el.parentNode.append(t); }
  el.onpointermove = el.onpointerdown = e => {
    const b = el.getBoundingClientRect(), r = f(e.clientX - b.left, e.clientY - b.top); t.hidden = !r; line.setAttribute('d', r ? `M${r[0]} ${r[2]}V${r[3]}` : 'M0 0');
    if (r) { t.textContent = r[1]; t.style.left = Math.max(0, r[0] > b.width / 2 ? r[0] - t.offsetWidth - 12 : r[0] + 12) + 'px'; }
  };
  el.onpointerleave = () => { t.hidden = true; line.setAttribute('d', 'M0 0'); };
}

/* ---------- 模式図 ---------- */
function schem(id) {
  const el = $(id), W = el.clientWidth, H = 380; if (!W) return;
  const y0 = R.sys, zs = -S.hs, zd = S.hd, pz = y0.hp, top = Math.max(zd, zs + R.Hreq, 1), bot = Math.min(zs, zd, -1.5);
  const Y = z => 44 + (top - z) / (top - bot) * (H - 44 - 74), bar = W - (W > 560 ? 190 : 108), big = W > 560, tw = big ? 84 : 56, tx = bar - (big ? 112 : 66), px = big ? bar * .42 : (tw + tx) / 2 - 10, gy = Y(0) + 26;
  const ysuc = Y(zs), yd = Y(zd), sk = '#fff', pipe = (d, c = sk) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round"/>`;
  const tank = (x, y, w, name) => `<rect x="${x}" y="${y}" width="${w}" height="46" fill="#39a9dc"/><path d="M${x} ${y - 14}V${y + 46}H${x + w}V${y - 14}" fill="none" stroke="#fff" stroke-width="3"/><path d="M${x + 4} ${y}h${w - 8}" stroke="#d9f3ff" stroke-width="2"/><text x="${x + w / 2}" y="${y + 26}" dx="${big ? -8 : 0}" text-anchor="middle" style="fill:#04223c;font-weight:600">${name}</text>`;
  let h = `<path d="M0 ${gy}H${bar - 8}" stroke="#7ea6d0" stroke-width="2"/>`;
  if (yd + 46 < gy) h += `<path d="M${tx + 12} ${yd + 46}V${gy}M${tx + tw - 12} ${yd + 46}V${gy}" stroke="#7ea6d0" stroke-width="4"/>`;
  if (ysuc + 46 < gy) h += `<path d="M18 ${ysuc + 46}V${gy}M${tw - 6} ${ysuc + 46}V${gy}" stroke="#7ea6d0" stroke-width="4"/>`;
  h += tank(6, ysuc, tw, big ? '吸込水槽' : '吸込') + tank(tx, yd, tw, big ? '吐出水槽' : '吐出');
  h += S.hs > 0 ? pipe(`M${tw - 4} ${ysuc + 34}V${Y(0)}H${px}`) : pipe(`M${tw + 6} ${Math.min(ysuc + 38, H - 12)}H${(tw + px) / 2 - 8}V${Y(0)}H${px}`);
  h += pipe(`M${px + 20} ${Y(0) - 10}V${Math.max(8, yd + 36)}H${tx}`);
  h += `<circle cx="${px + 4}" cy="${Y(0)}" r="23" fill="#fff"/><path d="M${px + 4} ${Y(0) - 23}h23v-12h-16z" fill="#fff"/><g stroke="#0c3f7c" stroke-width="3" fill="none">${[0,1,2,3,4].map(i => `<path transform="rotate(${i * 72} ${px + 4} ${Y(0)})" d="M${px + 4} ${Y(0) - 4}q11 -2 11 -13"/>`).join('')}</g><text x="${px + 4}" y="${gy + 18}" text-anchor="middle">ポンプ</text>`;
  /* 右の柱: 高さと同じ縮尺の全揚程 */
  let z = zs; const bw = W > 560 ? 46 : 30, lab = [];
  const seg = (v, c, n) => { if (Math.abs(v) < 1e-6) return; const a = Y(z), b = Y(z + v); h += `<rect x="${bar + 14}" y="${Math.min(a, b) + 1}" width="${bw}" height="${Math.max(1, Math.abs(a - b) - 2)}" fill="${c}"/>`; lab.push([(a + b) / 2, n, v]); z += v; };
  h += `<path d="M${tw + 6} ${ysuc}H${bar + 14}M${tx + tw} ${yd}H${bar + 14}" stroke="#9cc4ea" stroke-dasharray="3 5"/>`;
  seg(y0.ha, '#39a9dc', '実揚程'); seg(pz, '#b9c9f2', '圧力差'); seg(y0.S.h, '#ff9a85', '吸込損失'); seg(y0.D.h, '#f2664c', '吐出損失'); seg(R.Hreq - y0.H, '#ffd9d1', '余裕');
  lab.sort((a, b) => b[0] - a[0]); let last = H + 20;
  for (const l of lab) { l[0] = Math.min(l[0] + 5, last - 17); last = l[0]; }
  if (last < 34) { let u = 34; for (const l of lab.reverse()) { l[0] = Math.max(l[0], u); u = l[0] + 17; } }
  for (const l of lab) h += `<text x="${bar + 20 + bw}" y="${l[0]}" style="fill:#fff">${W > 560 ? l[1] + ' ' : l[1].slice(0, 2) + ' '}${fx(l[2])}</text>`;
  h += `<text x="${bar + 14}" y="18" style="fill:#fff;font-weight:600;font-size:15px">全揚程 m</text>`;
  el.innerHTML = h;
}

/* ---------- 共通の再計算 ---------- */
const save = () => { try { localStorage.setItem('pumpsel1', JSON.stringify(S)); } catch {} window.claude?.hot?.snapshot?.(() => S); };
function pick() {
  R = select(S); SEL = R.all.find(a => a.p.id === S.pid);
  if (!SEL || (SEL.why.length && R.ok.length)) SEL = R.ok[0] || R.ng[0];
  C = SEL.c; OP = SEL.op;
}
function draw() {
  pick(); const v = cur(); ({ select: vSelect, head: vHead, loss: vLoss, curve: vCurve, care: vCare, pump: vPump, valve: vValve, theory: vTheory, motor: vMotor, movie: () => {} })[v](); save();
}
const kpi = a => a.map(([n, v, u]) => `<div><span>${n}</span><b>${v}<i>${u}</i></b></div>`).join('');
const trio = (pre, c, o) => {
  const x = o.x, mk = o.op ? o.op.Q : null, mult = o.q || (q => q);
  chart(pre + 'eta', { x, y: 100, band: o.band, s: [{ f: q => c.eta(mult(q)) * 100, c: 'pump', n: '効率', to: o.to }], p: mk != null && [{ x: mk, y: c.eta(mult(mk)) * 100, t: fx(c.eta(mult(mk)) * 100, 0) + '%' }] || [] });
  const pf = q => c.P(mult(q), R.sys.w.rho);
  chart(pre + 'pow', { x, y: Math.max(pf(0), pf(o.to)) * 1.2, s: [{ f: pf, c: 'pump', n: '軸動力', k: 2, to: o.to }], p: mk != null && [{ x: mk, y: pf(mk), t: fx(pf(mk), 1) + ' kW' }] || [] });
  const nr = q => c.npshr(mult(q)), na = q => system(S, q, o.mod).npsha;
  chart(pre + 'nps', { x, y: Math.max(4, na(0) * 1.15, nr(o.to)), s: [{ f: nr, c: 'pump', n: '必要NPSH', to: o.to }, { f: na, c: 'sys', n: '有効NPSH' }], p: mk != null && [{ x: mk, y: na(mk), c: 'sys', t: '有効' }, { x: mk, y: nr(mk), c: 'pump', t: '必要' }] || [] });
};

/* ---------- 選定 ---------- */
function vSelect() {
  schem('schem'); const y = R.sys;
  $('kpi').innerHTML = kpi([['必要な全揚程', fx(R.Hreq), 'm'], ['損失水頭', fx(y.hl), 'm'], ['吸込管の流速', fx(y.S.v, 2), 'm/s'], ['吐出し管の流速', fx(y.D.v, 2), 'm/s'], ['有効NPSH', fx(y.npsha), 'm']]);
  const w = [];
  if (y.S.v > 2.5) w.push('吸込管の流速が速めです。口径を上げると、損失が減ってNPSHに余裕が出ます。');
  if (y.D.v > 3.5) w.push('吐出し管の流速が速めです。口径を上げると揚程と電気代が下がります。');
  if (y.hl > y.ha + y.hp && y.hl > 5) w.push('損失水頭が、持ち上げる高さと圧力差の合計を超えています。配管から見直す余地があります。');
  if (y.npsha < 2) w.push('有効NPSHが小さく、キャビテーションの危険があります。吸上げ高さ、水温、吸込管を見直してください。');
  if (R.Hreq <= 0) w.push('必要な全揚程が0以下です。水は高低差だけで流れるので、ポンプは不要かもしれません。');
  $('warn').hidden = !w.length; $('warn').innerHTML = '<ul style="padding:0">' + w.map(t => `<li>${t}</li>`).join('') + '</ul>';
  const row = a => `<tr data-id="${a.p.id}" class="${a === SEL ? 'on' : ''}"><td><button aria-pressed="${a === SEL}">${a.p.id}</button></td><td class="n">${a.p.bs}×${a.p.bd}</td><td class="n">${fx(a.op.Q, 2)} m³/min<br>${fx(a.op.H)} m</td><td class="n">${fx(a.op.eta * 100, 0)} %</td><td class="n">${fx(a.op.P, 2)} kW</td><td class="n">${a.op.motor ? a.op.motor + ' kW' : '標準外'}</td><td class="n">${fx(a.op.npsha - a.op.npshr)} m</td></tr>`;
  $('candnote').textContent = R.ok.length ? `${PUMPS.length}機種のうち${R.ok.length}機種が条件を満たしました。弁全開での軸動力が小さい順に、上位${Math.min(5, R.ok.length)}機種を表示しています。形式は「極数-最高効率流量×100-定格揚程」で、数値は50 Hz基準です。` : '条件を満たす機種がありません。配管や高さを見直すか、低流量で高い揚程なら多段ポンプ、大流量なら台数分割を検討します。';
  $('cand').innerHTML = R.ok.slice(0, 5).map(row).join('');
  $('ng').innerHTML = `<table class="stack"><thead><tr><th>形式</th><th>必要流量での揚程</th><th>理由</th></tr></thead><tbody>${R.ng.slice(0, 5).map(a => `<tr><td class="n">${a.p.id}</td><td class="n">${a.hq > 0 ? fx(a.hq) + ' m(必要 ' + fx(R.Hreq) + ' m)' : '送水できない'}</td><td>${a.why.join('、')}</td></tr>`).join('')}</tbody></table>`;
  const ok = !SEL.why.length;
  $('selname').textContent = `${SEL.p.id} の運転点` + (ok ? '' : '(参考：条件を満たしていません)');
  $('seltext').textContent = OP ? `弁を全開にすると ${fx(OP.Q, 2)} m³/min、${fx(OP.H)} m で運転します。要求の ${fx(S.Q, 2)} m³/min より${OP.Q >= S.Q ? '多く流れるので、弁か回転速度で調整します' : '流量が足りません'}。最高効率点の流量に対して ${fx(OP.ratio * 100, 0)} % の位置です。` : 'このポンプでは揚程が足りず、水が上がりません。';
  const sysH = q => system(S, q).H, xm = C.Qmax * 1.04, ym = Math.max(C.H0, R.Hreq) * 1.15;
  const band = [C.Qb * .8, C.Qb * 1.1, '高効率域'];
  chart('c-sel', { x: xm, y: ym, yl: '揚程 m', band, s: [{ f: C.H, c: 'pump', n: 'ポンプ揚程', to: C.Qmax }, { f: sysH, c: 'sys', n: '管路抵抗' }],
    p: [OP && { x: OP.Q, y: OP.H, t: '運転点', drop: 1, dy: -12 }, { x: S.Q, y: R.Hreq, t: '要求点(余裕込み)', hollow: 1, dy: 24 }] });
  trio('c-', C, { x: xm, to: C.Qmax, op: OP });
}
$('cand').onclick = e => { const r = e.target.closest('tr'); if (r) { S.pid = r.dataset.id; draw(); } };
$('presets').innerHTML = PRE.map((p, i) => `<button data-i="${i}">${p[0]}</button>`).join('');
const setS = o => { const z = S.z; S = { ...clone(DEF), z, ...o }; sync(); draw(); };
$('presets').onclick = e => { const i = e.target.dataset.i; if (i) setS(PRE[i][1]); };
$('reset').onclick = () => { S.z = { ...ZETA0 }; setS({}); };
$('copy').onclick = async () => {
  const y = R.sys, t = [`ポンプ選定結果(学習用の概算)`, `流量 ${S.Q} m³/min、水温 ${S.T} ℃、${S.hz} Hz`, `実揚程 ${fx(y.ha)} m(吸上げ ${fx(S.hs)} m、吐出し ${fx(S.hd)} m)、圧力差 ${fx(y.hp)} m`,
    `吸込管 ${S.sD}A × ${S.sL} m、流速 ${fx(y.S.v, 2)} m/s、損失 ${fx(y.S.h, 2)} m`, `吐出し管 ${S.dD}A × ${S.dL} m、流速 ${fx(y.D.v, 2)} m/s、損失 ${fx(y.D.h, 2)} m`,
    `計算全揚程 ${fx(y.H)} m、余裕込み ${fx(R.Hreq)} m、有効NPSH ${fx(y.npsha)} m`, OP ? `候補 ${SEL.p.id}${SEL.why.length ? '(条件を満たさない)' : ''}：運転点 ${fx(OP.Q, 2)} m³/min、${fx(OP.H)} m、効率 ${fx(OP.eta * 100, 0)} %、軸動力 ${fx(OP.P, 2)} kW、電動機 ${OP.motor || '標準外'} kW、必要NPSH ${fx(OP.npshr)} m` : '候補なし', '※ポンプは架空の機種です'].join('\n');
  try { await navigator.clipboard.writeText(t); $('copied').textContent = 'コピーしました'; } catch { $('copied').textContent = 'この環境ではコピーできませんでした'; }
  setTimeout(() => $('copied').textContent = '', 2500);
};

/* ---------- 揚程 ---------- */
const step = (n, v, x, p = '', c = '') => `<div class="${c}"><span>${n}</span><b class="n">${v}</b>${x ? `<span class="n x">${x}</span>` : ''}${p ? `<p>${p}</p>` : ''}</div>`;
function wf(id, rows, max) { const t = v => Math.max(0, Math.min(100, v / max * 100)); $(id).innerHTML = rows.map(([n, a, b, c, v]) => `<div><span>${n}</span><span class="t"><i style="left:${t(Math.min(a, b))}%;width:${t(Math.max(a, b)) - t(Math.min(a, b))}%;background:${css(c)}"></i></span><span class="n">${v}</span></div>`).join(''); }
function vHead() {
  schem('schem2'); const y = R.sys, w = y.w;
  $('hcalc').innerHTML = step('実揚程 hₐ', fx(y.ha) + ' m', `${fx(S.hd)} ${S.hs < 0 ? '−' : '+'} ${fx(Math.abs(S.hs))}`, S.hs > 0 ? '水面がポンプより低い「吸上げ」なので、吸上げ高さを足します。' : S.hs < 0 ? '水面がポンプより高い「押込み」なので、その分だけ引きます。' : '吸込水面とポンプが同じ高さです。')
    + step('圧力水頭の差', fx(y.hp) + ' m', `(${S.pd} − ${S.ps}) × 1000 ÷ (${fx(w.rho)} × 9.81)`, '両方とも大気に開放していれば0。100 kPa は水で約 10.2 m にあたります。')
    + step('吸込側の損失水頭', fx(y.S.h, 2) + ' m', `直管 ${fx(y.S.hf, 2)} + 継手・弁 ${fx(y.S.hm, 2)}`)
    + step('吐出側の損失水頭', fx(y.D.h, 2) + ' m', `直管 ${fx(y.D.hf, 2)} + 継手・弁・出口 ${fx(y.D.hm, 2)}`, '求め方は「損失水頭」のページにあります。')
    + step('全揚程 H', fx(y.H) + ' m', `${fx(y.ha)} + ${fx(y.hp)} + ${fx(y.S.h, 2)} + ${fx(y.D.h, 2)}`, '', 'sum')
    + step(`損失に ${S.m} % の余裕を見た要求揚程`, fx(R.Hreq) + ' m', '', '余裕を取りすぎると流量が出すぎ、弁で絞ることになって電気を捨てます。', 'sum');
  const a = y.hatm, b = a - y.hpv, c = b - S.hs, d = y.npsha, q = OP ? OP.npshr : 0, m = Math.max(a, c, 1);
  wf('npwf', [['水面の絶対圧力', 0, a, 'pump', '+' + fx(a, 2)], ['飽和蒸気圧', a, b, 'sys', fx(-y.hpv, 2)], [S.hs >= 0 ? '吸上げ高さ' : '押込み高さ', b, c, S.hs >= 0 ? 'sys' : 'pump', (S.hs < 0 ? '+' : '') + fx(-S.hs, 2)], ['吸込管の損失', c, d, 'sys', fx(-y.S.h, 2)], ['有効NPSH', 0, d, 'pump', fx(d, 2)]], m);
  const qr = C.npshr(S.Q), mg = d - qr; $('npjudge').innerHTML = `選定中の <b>${SEL.p.id}</b> は、流量 ${fx(S.Q, 2)} m³/min で必要NPSHが <b class="n">${fx(qr)} m</b>。有効NPSH <b class="n">${fx(d)} m</b> との差は <b class="n">${fx(mg)} m</b> で、${mg >= S.nm ? '余裕の基準を満たしています。' : '<b style="color:var(--sysink)">余裕が足りません。</b>吸上げ高さを下げる、吸込管を太く短くする、水温を下げる、といった対策が要ります。'}`;
  const pw = w.rho * G * S.Q / 60 * R.Hreq / 1000, e = C.eta(S.Q);
  $('pcalc').innerHTML = e > .05 && C.H(S.Q) > 0 ? `流量 ${fx(S.Q, 2)} m³/min は ${(S.Q / 60).toFixed(5)} m³/s。要求揚程 ${fx(R.Hreq)} m での水動力は <b class="n">${fx(pw, 2)} kW</b>、${SEL.p.id} の効率 ${fx(e * 100, 0)} % で割ると軸動力は <b class="n">${fx(pw / e, 2)} kW</b> です。` + (OP ? `弁全開では流量も揚程も増えて ${fx(OP.P, 2)} kW になるので、電動機はこちらに ${S.pm} % の余裕を見て <b class="n">${OP.motor || '標準外'} kW</b> を選びます。` : '') : '選定中のポンプでは、この流量を送れません。';
}

/* ---------- 損失 ---------- */
const eps = () => ROUGH[S.mat][1];
function vLoss() {
  const d = S.side === 'd', p = d ? R.sys.D : R.sys.S, A = d ? S.dD : S.sD, Len = d ? S.dL : S.sL, D = innerD(A), w = R.sys.w;
  const kind = p.Re < 2300 ? '層流' : p.Re < 4000 ? '遷移域' : '乱流';
  $('lcalc').innerHTML = step('内径 D', fx(D * 1000) + ' mm', `${A}A 配管用炭素鋼鋼管(SGP)`, S.mat === 'pvc' ? '樹脂管やステンレス管は内径が違います。ここではSGPの内径で概算しています。' : '')
    + step('平均流速 v', fx(p.v, 2) + ' m/s', `(${fx(S.Q, 2)} ÷ 60) ÷ (π × ${D.toFixed(4)}² ÷ 4)`)
    + step('レイノルズ数 Re', Math.round(p.Re).toLocaleString(), `ρvD ÷ μ = ${fx(w.rho, 0)} × ${fx(p.v, 2)} × ${D.toFixed(4)} ÷ ${w.mu.toExponential(2)}`, `2300以下なら層流、4000以上なら乱流。いまは${kind}です。`)
    + step('相対粗さ ε/D', p.rr.toFixed(5), `${eps()} mm ÷ ${fx(D * 1000)} mm`) + step('管摩擦係数 λ', p.lam.toFixed(4), kind === '層流' ? '64 ÷ Re' : kind === '乱流' ? 'コールブルックの式' : '補間による目安')
    + step('直管の損失 h<sub>f</sub>', fx(p.hf, 2) + ' m', `${p.lam.toFixed(4)} × (${Len} ÷ ${D.toFixed(4)}) × ${p.hv.toFixed(3)}`, `速度水頭 v²/2g = ${p.hv.toFixed(3)} m`)
    + step('継手・弁の損失 h<sub>m</sub>', fx(p.hm, 2) + ' m', `Σζ ${fx(p.K, 2)} × ${p.hv.toFixed(3)}`, p.lam ? `直管に置き換えると ${fx(p.K * D / p.lam)} m 分です。` : '') + step('合計', fx(p.h, 2) + ' m', '', '', 'sum');
  const set = PIPES.map(([a]) => { const q = pipeLoss(S.Q, innerD(a), Len, eps(), p.K, w); return [a, q]; }).filter(([a, q]) => q.v < 7 && q.v > .25 || a === +A);
  const mx = Math.max(...set.map(x => x[1].h), .001);
  $('dbars').innerHTML = set.map(([a, q]) => `<button data-a="${a}" aria-pressed="${a === +A}"><span>${a}A</span><span class="t"><i style="width:${q.h / mx * 100}%"></i></span><span>${fx(q.h, 2)} m、${fx(q.v, 1)} m/s</span></button>`).join('');
  moody(p);
  for (const e of document.querySelectorAll('[data-z]')) if (e !== document.activeElement) e.value = S.z[e.dataset.z];
}
function moody(p) {
  const el = $('moody'), W = el.clientWidth, H = 430; if (!W) return;
  const L = 50, B = 42, Rr = W > 600 ? 74 : 54, T = 12, x0 = Math.log10(600), x1 = 8, y0 = Math.log10(.0055), y1 = -1, X = r => L + (Math.log10(r) - x0) / (x1 - x0) * (W - L - Rr), Y = l => H - B - (Math.log10(l) - y0) / (y1 - y0) * (H - T - B);
  let h = `<rect x="${X(2300)}" y="${T}" width="${X(4000) - X(2300)}" height="${H - T - B}" fill="${css('sys')}" opacity=".13"/>`;
  for (const l of [.006,.008,.01,.015,.02,.03,.04,.05,.07,.1]) h += `<path d="M${L} ${Y(l)}H${W - Rr}" stroke="${css('line')}"/><text x="${L - 7}" y="${Y(l) + 4}" text-anchor="end">${l}</text>`;
  for (let e = 3; e <= 8; e++) h += `<path d="M${X(10 ** e)} ${T}V${H - B}" stroke="${css('line')}"/><text x="${X(10 ** e)}" y="${H - B + 18}" text-anchor="middle">10<tspan dy="-5" font-size="10">${e}</tspan></text>`;
  const line = (f, a, b, c, w) => { let d = ''; for (let i = 0; i <= 70; i++) { const r = 10 ** (a + (b - a) * i / 70); d += (i ? 'L' : 'M') + X(r).toFixed(1) + ' ' + Y(Math.max(.0055, Math.min(.1, f(r)))).toFixed(1); } return `<path d="${d}" fill="none" stroke="${css(c)}" stroke-width="${w}"/>`; };
  h += line(r => 64 / r, Math.log10(640), Math.log10(2300), 'pump', 2.5);
  for (const rr of [0,1e-4,5e-4,2e-3,5e-3,.01,.02,.05]) { h += line(r => lambda(r, rr), Math.log10(4000), 8, 'pump', 1.3); h += `<text x="${W - Rr + 5}" y="${Y(Math.max(.0056, lambda(1e8, rr))) + (rr ? 4 : 2)}">${rr || '平滑'}</text>`; }
  h += line(r => lambda(r, p.rr), Math.log10(4000), 8, 'sys', 2.5);
  const cx = X(Math.max(600, Math.min(1e8, p.Re))), cy = Y(Math.max(.0055, Math.min(.1, p.lam)));
  h += `<path d="M${L} ${cy}H${cx}V${H - B}" fill="none" stroke="${css('mut')}" stroke-dasharray="3 4"/><circle cx="${cx}" cy="${cy}" r="7" fill="${css('sys')}" stroke="${css('bg')}" stroke-width="2"/><text x="${cx + 10}" y="${cy - 12}" style="fill:var(--ink);font-weight:600;paint-order:stroke;stroke:var(--bg);stroke-width:4px">λ = ${p.lam.toFixed(4)}</text>`;
  h += `<text x="${X(750)}" y="${Y(.05)}">層流</text><text x="${W - Rr + 5}" y="${T + 10}">ε/D</text><text x="${(L + W - Rr) / 2}" y="${H - 4}" text-anchor="middle">レイノルズ数 Re</text><text x="${X(4000) + 10}" y="${T + 16}">縦軸：管摩擦係数 λ</text>`;
  el.innerHTML = h + `<path id="moodyx" stroke="${css('ink')}"/>`;
  hover(el, x => { const r = 10 ** (x0 + (x - L) / (W - L - Rr) * (x1 - x0)); return r < 600 || r > 1e8 ? null : [x, `Re ${r.toExponential(1)}\nε/D ${p.rr.toFixed(5)} で λ ${lambda(r, p.rr).toFixed(4)}`, T, H - B]; }, $('moodyx'));
}
const sideBtn = () => { for (const b of $('side').children) b.setAttribute('aria-pressed', b.dataset.s === S.side); fields($('lossf'), 'loss' + S.side); };
$('side').onclick = e => { const s = e.target.dataset.s; if (s) { S.side = s; sideBtn(); draw(); } };
$('dbars').onclick = e => { const b = e.target.closest('button'); if (b) { S[S.side + 'D'] = +b.dataset.a; sync(); draw(); } };
const ZN = { in:'管の入口(角端)', foot:'フート弁(ストレーナ付き)', elb:'90°エルボ(ねじ込み)', gate:'仕切弁(全開)', chk:'逆止弁(初期値はスイング式)', globe:'玉形弁(全開)', out:'管の出口' };
$('zt').innerHTML = Object.entries(ZN).map(([k, n]) => `<tr><td><label for="z-${k}">${n}</label></td><td><input type="number" step="any" min="0" max="100" inputmode="decimal" id="z-${k}" data-z="${k}"></td></tr>`).join('');
$('zreset').onclick = () => { S.z = { ...ZETA0 }; draw(); };

/* ---------- 性能曲線 ---------- */
const STEPS = [['揚程曲線','青い線がポンプの実力です。流量が増えるほど揚程は下がります。流量0のときの値を締切揚程と呼び、弁を閉めたときに出る圧力がわかります。'],
  ['抵抗曲線','赤い線は配管側の都合です。流量0で必要なのは実揚程と圧力差だけ。そこから先は、流量のほぼ2乗で損失が積み上がります。配管が細いほど急に立ち上がります。'],
  ['運転点','2本が交わる点で流量が落ち着きます。ポンプの銘板の流量が出るとは限りません。弁を絞ると赤い線が立ち、回転速度を下げると青い線が下がります。'],
  ['効率','山の頂上が最高効率点(BEP)です。運転点をこの近くに置くと、電気代が下がるだけでなく、軸を押す力や振動も小さくなって長持ちします。'],
  ['軸動力','渦巻ポンプは流量が増えるほど軸動力が増えます。だから始動は吐出し弁を閉めて行い、電動機は流量が出すぎた場合まで見込んで選びます。軸流ポンプは逆に締切りで最大になるので、弁を開けて始動します。'],
  ['NPSH','必要NPSHは流量とともに増え、有効NPSHは吸込損失で減ります。2本が近づく大流量側ほどキャビテーションが起きやすくなります。']];
const Kv = o => 10 * ((100 / o) ** 2 - 1);
function vCurve() {
  const r0 = S.hz / 50, r = S.speed / 100, u = S.units, c = pumpAt(SEL.p, r0 * r), par = u === 'p', ser = u === 's', mod = { Kd: Kv(S.valve) };
  const HQ = (c) => q => (ser ? 2 : 1) * c.H(par ? q / 2 : q), hs = q => system(S, q, mod).H, hs0 = q => system(S, q).H, to = c.Qmax * (par ? 2 : 1), op = operate(HQ(c), hs, to), st = S.step;
  const full = pumpAt(SEL.p, r0), xm = full.Qmax * (par ? 2 : 1) * 1.04, ym = Math.max(full.H0 * (ser ? 2 : 1), hs0(0)) * 1.15, dim = (...a) => a.includes(st) ? 1 : .28;
  $('o-valve').textContent = S.valve + ' %'; $('o-speed').textContent = `${fx(c.n, 0)} min⁻¹(${S.speed} %)`; $('cv-valve').value = S.valve; $('cv-speed').value = S.speed;
  for (const b of $('multi').querySelectorAll('[data-u]')) b.setAttribute('aria-pressed', b.dataset.u === u);
  [...$('steps').children].forEach((b, i) => b.setAttribute('aria-pressed', i === st)); $('stext').textContent = STEPS[st][1];
  $('cvname').innerHTML = `選定ページで選んだ <b>${SEL.p.id}</b> と、入力した配管で描いています。読む順番を押すと、見るべき線が濃くなります。`;
  $('cvlg').innerHTML = `<span style="--c:var(--pump)">ポンプの揚程</span><span style="--c:var(--sys)">管路の抵抗</span>` + (S.valve < 100 || r < 1 || u !== '1' ? '<span class="d" style="--c:var(--mut)">操作前(1台、弁全開、100 %)</span>' : '');
  const s = [{ f: HQ(c), c: 'pump', n: 'ポンプ揚程', to, o: dim(0, 2), w: 3 }, { f: hs, c: 'sys', n: '管路抵抗', o: dim(1, 2), w: 3 }];
  if (r < 1 || u !== '1') s.unshift({ f: full.H, c: 'mut', d: 1, w: 1.5, to: full.Qmax }); if (S.valve < 100) s.unshift({ f: hs0, c: 'mut', d: 1, w: 1.5 });
  const pts = [op && { x: op.Q, y: op.H, t: st === 2 ? `運転点 ${fx(op.Q, 2)} m³/min、${fx(op.H)} m` : '運転点', drop: st === 2 }];
  if (st === 0) pts.push({ x: 0, y: c.H0 * (ser ? 2 : 1), c: 'pump', t: `締切揚程 ${fx(c.H0 * (ser ? 2 : 1))} m` }); if (st === 1) pts.push({ x: 0, y: hs(0), c: 'sys', t: `実揚程＋圧力差 ${fx(hs(0))} m`, dy: 20 });
  chart('c-main', { x: xm, y: ym, yl: '揚程 m', band: st === 3 ? [c.Qb * .8 * (par ? 2 : 1), c.Qb * 1.1 * (par ? 2 : 1), '高効率域'] : null, s, p: pts });
  trio('m-', c, { x: xm, to, op, q: q => par ? q / 2 : q, mod });
  ['m-eta', 'm-pow', 'm-nps'].forEach((id, i) => $(id).closest('.panels>div').style.opacity = st < 3 || st === i + 3 ? 1 : .35);
  const q1 = op ? (par ? op.Q / 2 : op.Q) : 0, P = op ? c.P(q1, R.sys.w.rho) * (u === '1' ? 1 : 2) : 0;
  $('cvkpi').innerHTML = op ? kpi([['流量', fx(op.Q, 2), 'm³/min'], ['揚程', fx(op.H), 'm'], ['効率', fx(c.eta(q1) * 100, 0), '%'], ['軸動力の合計', fx(P, 2), 'kW']]) : '';
  const n = []; if (!op) n.push('この状態では締切揚程が実揚程に届かず、水が流れません。ポンプは締切運転になります。');
  else { const npa = system(S, op.Q, mod).npsha; if (npa < c.npshr(q1) + S.nm) n.push('NPSHの余裕が足りず、キャビテーションの危険があります。'); if (op.over) n.push('曲線の右端を超える過大流量です。'); else if (q1 / c.Qb < .5) n.push('最高効率点から大きく左に外れています。長時間の運転は避けます。');
    if (par && OP) n.push(`並列にしても流量は2倍にならず、1台のときの ${fx(op.Q / OP.Q, 2)} 倍です。抵抗曲線が右上がりだからです。`); if (ser) n.push('直列では同じ流量での揚程が2倍になります。2台目の耐圧に注意します。'); }
  $('cvnote').textContent = n.join('');
  const H = R.sys.H, ph = C.H(S.Q), rr = ph > H ? speedFor(SEL.p, r0, S.Q, H) : 1, Pv = C.P(S.Q, R.sys.w.rho), Pi = pumpAt(SEL.p, r0 * rr).P(S.Q, R.sys.w.rho);
  if (ph > H && OP) { const mx = Math.max(OP.P, Pv); $('vfdtext').innerHTML = `要求の ${fx(S.Q, 2)} m³/min ちょうどに合わせる場合の軸動力です。弁で絞ると ${fx(ph - H)} m 分の揚程を弁で捨てます。回転速度を ${fx(rr * 100, 0)} % に下げれば捨てずに済み、軸動力は弁より <b class="n">${fx((1 - Pi / Pv) * 100, 0)} %</b> 減ります。`;
    $('cmp').innerHTML = [['調整なし', OP.P, fx(OP.Q, 2)], ['弁で絞る', Pv], ['回転速度を下げる', Pi]].map(a => `<div><span>${a[0]}</span><span><i style="width:${a[1] / mx * 100}%"></i></span><b class="n">${fx(a[1], 2)} kW</b></div>`).join(''); }
  else { $('vfdtext').textContent = '選定中のポンプは要求流量で揚程が足りないため、比較できません。'; $('cmp').innerHTML = ''; }
}
$('aff').innerHTML = [100, 90, 80, 70, 50].map(n => `<tr><td>${n} %</td><td>${n} %</td><td>${Math.round(n * n / 100)} %</td><td>${Math.round(n ** 3 / 1e4)} %</td></tr>`).join('');
$('steps').innerHTML = STEPS.map((s, i) => `<button data-i="${i}">${s[0]}</button>`).join('');
$('steps').onclick = e => { if (e.target.dataset.i) { S.step = +e.target.dataset.i; draw(); } };
$('multi').onclick = e => { if (e.target.id === 'cv-reset') Object.assign(S, { valve: 100, speed: 100, units: '1' }); else if (e.target.dataset.u) S.units = e.target.dataset.u; draw(); };

/* ---------- 保守 ---------- */
const FA = [
  ['ライナリングの摩耗', { leak: .16 }, {}, 'すき間が広がり、吐き出した水の一部が吸込側へ戻ります。', '締切揚程はあまり変わらず、流量が出ている領域で揚程が落ちる。同じ流量を送るのに余計な電力がかかる。', '分解してすき間を測り、ライナリングと羽根車を交換する。性能の推移を毎月記録しておくと、交換時期を判断できる。'],
  ['吸込ストレーナの詰まり', {}, { Ks: 28 }, 'ごみで吸込側の損失が増え、有効NPSHが下がります。', '吸込圧力計(連成計)の負圧が深くなり、流量が減る。進むと砂利をかむような音が出て、キャビテーションになる。', 'ストレーナを掃除する。吸込側の差圧か連成計の値に管理値を決めておく。'],
  ['配管内のさび・スケール', {}, { eps: 1.5, shrink: .9 }, '管が細く粗くなり、抵抗曲線が立ち上がります。', '流量が減るのに吐出圧力は上がる。電流は減る。', '配管の洗浄か更新。ポンプを大きくする前に配管を疑う。'],
  ['逆回転', { kh: .45, kq: .6, ke: .6 }, {}, '電源の2線が入れ替わると起きます。実揚程が低い設備では水が少し出るので、見逃しやすい異常です。', '流量も吐出圧力も大きく足りない。更新工事や電動機の修理の直後に多い。', '元電源を切り、3線のうち2線を入れ替える。確認は呼び水をしてから、一瞬だけ電源を入れて行う。'],
  ['空気の吸込み', { kh: .78, kq: .85, ke: .8 }, {}, '吸込管の継手や軸封部から空気が入り、羽根車が水をつかめなくなります。', '圧力計と電流計の針がふらつき、流量が落ちる。ひどいと揚水が止まる。', '吸込水位、継手、グランド部を点検する。吸込管はポンプに向かって上り勾配にし、空気だまりを作らない。'],
  ['吐出し弁の閉め忘れ', {}, { Kd: 60000 }, 'ほぼ締切運転です。動力がすべて熱に変わり、ケーシング内の水温が上がり続けます。', '吐出圧力は締切揚程まで上がり、電流は小さい。ケーシングが熱くなる。', 'すぐに弁を開けるか停止する。小流量になり得る設備には逃がし配管を付ける。']];
function vCare() {
  [...$('faults').children].forEach((b, i) => b.setAttribute('aria-pressed', i === S.fault));
  const f = FA[S.fault], c = pumpAt(SEL.p, S.hz / 50, f[1]), hs = q => system(S, q, f[2]).H, op = operate(c.H, hs, c.Qmax), h0 = q => system(S, q).H, w = R.sys.w;
  chart('c-fault', { x: C.Qmax * 1.04, y: Math.max(C.H0, h0(0)) * 1.15, yl: '揚程 m', s: [{ f: C.H, c: 'mut', d: 1, w: 1.5, to: C.Qmax }, { f: h0, c: 'mut', d: 1, w: 1.5 }, { f: c.H, c: 'pump', n: 'ポンプ揚程', to: c.Qmax }, { f: hs, c: 'sys', n: '管路抵抗' }], p: [OP && { x: OP.Q, y: OP.H, t: '健全時', hollow: 1 }, op && { x: op.Q, y: op.H, t: '異常時', dy: 24 }] });
  const g = (o, c, m) => { const y = system(S, o ? o.Q : 0, m), H = o ? o.H : c.H0, ps = (-S.hs - y.S.h - y.S.hv) * w.rho * G / 1000 + S.ps; return { Q: o ? o.Q : 0, ps, pd: ps + H * w.rho * G / 1000, P: c.P(o ? o.Q : 0, w.rho), n: y.npsha - c.npshr(o ? o.Q : 0) }; };
  const a = g(OP, C, {}), b = g(op, c, f[2]), bo = op ? '' : '(揚水せず)';
  $('ftab').innerHTML = [['流量', 'Q', 2, 'm³/min'], ['吸込圧力(連成計)', 'ps', 0, 'kPa'], ['吐出圧力', 'pd', 0, 'kPa'], ['軸動力(電流の目安)', 'P', 2, 'kW'], ['NPSHの余裕', 'n', 1, 'm']].map(([n, k, d, u]) => { const r = b[k] - a[k], z = Math.abs(r) < .02 * Math.max(Math.abs(a[k]), 1 / 10 ** d * 5); return `<tr><td>${n}</td><td class="n">${fx(a[k], d)} ${u}</td><td class="n">${fx(b[k], d)} ${u} ${z ? '→' : r > 0 ? '↑' : '↓'}${k === 'Q' ? bo : ''}</td></tr>`; }).join('');
  $('ftext').innerHTML = `<p>${f[3]}</p><p><b>見え方</b>　${f[4]}</p><p><b>対処</b>　${f[5]}</p>` + (b.n < 0 ? '<p class="sev">NPSHの余裕が負になり、キャビテーションが起きる状態です。</p>' : '');
}
$('faults').innerHTML = FA.map((f, i) => `<button data-i="${i}">${f[0]}</button>`).join('');
$('faults').onclick = e => { if (e.target.dataset.i) { S.fault = +e.target.dataset.i; draw(); } };
const cards = a => a.map(([t, x]) => `<div><h3>${t}</h3><p class="s">${x}</p></div>`).join('');
$('donts').innerHTML = cards([['空運転','水が軸封部を冷やし、潤しています。水なしで回すと、短時間でもメカニカルシールが焼けて割れます。'],['締切運転','吐出し弁を閉めたまま1分以上回さないのが目安です。水温が上がり、シールや軸受を傷めます。'],['吸込弁で流量調整','吸込側を絞ると有効NPSHが減り、キャビテーションを招きます。調整は必ず吐出し側か回転速度で行います。'],['頻繁な入切','始動電流で電動機が過熱します。7.5 kW以下で1時間に6回以下、11〜22 kWで4回以下という例があります。'],['50 Hz用を60 Hzでそのまま使う','回転速度が1.2倍になり、軸動力は約1.7倍。電動機が過負荷になります。'],['急な停止や弁の急閉','長い配管では水撃が起きます。弁はゆっくり閉め、緩閉式の逆止弁やフライホイールで和らげます。']]);
const li = a => a.map(t => `<li>${t}</li>`).join('');
$('start').innerHTML = li(['吸込弁を全開にし、水位とストレーナを確かめる。','呼び水口から水を入れ、空気抜きから水があふれるまで満たす。','元電源を切った状態で軸を手で回し、重さにむらがないことを確かめる。','吐出し弁を閉める(渦巻ポンプの場合)。','一瞬だけ電源を入れ、回転方向を確かめる。多くの機種は電動機側から見て右回り。','始動し、規定の回転速度に達したら吐出し弁をゆっくり開ける。','圧力、電流、音、振動、軸封部の漏れを見て、運転日誌に残す。']);
$('stop').innerHTML = li(['逆止弁がない設備では、吐出し弁をゆっくり閉めてから電源を切る。','止まるときに逆回転しないかを見る。逆回転するなら逆止弁かフート弁の不良を疑う。','凍結のおそれがあれば水を抜く。','3か月以上止めるなら、水を抜いて防錆し、1〜2週間ごとに手で回す。予備機は週1回ほど運転する。']);
$('lims').innerHTML = [['室温＋40 ℃以下','軸受の温度。上限は80 ℃とする例があります。'],['1 MΩ以上','電動機の絶縁抵抗。超えていても、急に下がったら異常です。'],['0.05 mm以内','軸継手の外周の段違い。面間のすき間の差は0.1 mm以内。'],['定格電流以下','銘板の値と比べます。多すぎれば過大流量や接触、少なすぎれば空気や閉塞。'],['ほぼ漏れなし','メカニカルシールの場合。運転初期のわずかな漏れは数時間で止まります。'],['滴下が続く程度','グランドパッキンの場合。漏れを止めるまで締めると、冷却できずに焼けます。']].map(a => `<div><b class="n">${a[0]}</b><span class="s">${a[1]}</span></div>`).join('');
const tr = a => a.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('');
$('insp').innerHTML = tr([['毎日','吸込圧力・吐出圧力、電流、音、振動、軸受温度、軸封部の漏れ、油面','いつもの値からのずれ。針のふらつき、砂利をかむような音、触れないほどの熱'],['毎月','絶縁抵抗、予備機の切替運転、ストレーナの差圧、ボルトのゆるみ','絶縁抵抗の急な低下、吸込負圧の増加'],['6か月','潤滑油の交換(初回は300時間後)、軸継手のゴムと芯ずれ','油の白濁や金属粉、ゴムの片減り、軸方向の振動'],['1年','性能の確認(締切圧力、運転点)、計器の校正、軸封の交換、塗装','曲線から下がった揚程、電力の増加'],['数年ごと','分解点検。羽根車、ライナリング、主軸、軸受','羽根入口のあばた(キャビテーション)、すき間の拡大、軸の曲がりや段付き摩耗']]);
$('cons').innerHTML = tr([['メカニカルシール','約1年、または連続8000時間','漏れが増えた'],['玉軸受','2〜3年(15000時間とする例)','音が大きくなった、温度が上がった'],['軸継手のゴム','約1年','摩耗、ひび、片減り'],['Oリング・ガスケット','分解するたび','再使用しない'],['羽根車・ライナリング','状態による','要求の流量や揚程が出なくなった']]);

/* ---------- 3Dページの比速度 ---------- */
const NS = [['渦巻', 100, 700], ['斜流', 700, 1200], ['軸流', 1200, 2500]];
function vNs() {
  const x = n => Math.log(n / 80) / Math.log(2800 / 80) * 100, n = (R.Hreq > 0 ? [2900, 1450].map(v => nsOf(v * S.hz / 50, S.Q, R.Hreq)) : []);
  $('nsbar').innerHTML = NS.map(([t, a, b]) => `<div class="nsr"><span>${t}ポンプ<small>${a}〜${b}</small></span><span class="trk"><i style="left:${x(a)}%;width:${x(b) - x(a)}%"></i>${n.map(v => v > 80 && v < 2800 ? `<em style="left:${x(v)}%"></em>` : '').join('')}</span></div>`).join('');
  $('nsnow').innerHTML = n.length ? `赤い線が、選定ページの要求点(${fx(S.Q, 2)} m³/min、${fx(R.Hreq)} m)の比速度です。2極で <b class="n">${fx(n[0], 0)}</b>、4極で <b class="n">${fx(n[1], 0)}</b>。100を下回るほど小流量・高揚程なら、羽根車を重ねた多段ポンプで1段あたりの揚程を下げます。` : '';
}
$('types').innerHTML = cards([['渦巻ポンプ','遠心力で揚程を出す、最も一般的な形式。給水、空調、工場用水に。小〜中流量で、揚程は広い範囲。'],['多段ポンプ','羽根車を直列に重ねて高い揚程を出します。高層ビルの給水やボイラ給水に。'],['斜流ポンプ','遠心力と羽根の揚力を両方使います。雨水排水や農業用水など、大流量で中くらいの揚程に。'],['軸流ポンプ','プロペラのように水を押します。大流量で低揚程の排水機場に。締切りで動力が最大になるので弁を開けて始動します。'],['容積式ポンプ','歯車、ねじ、ピストンで一定量ずつ押し出します。油や高粘度の液、薬液の定量注入に。締切りは圧力が上がり続けて危険なので、逃がし弁が必須です。'],['自吸式・水中','自吸式はケーシングに水を残し、吸込管の空気を自分で抜きます。水中ポンプは水に沈めるので、吸上げの限界がありません。']]);
const PT = {
  cf: ['羽根車が水に速度を与え、ケーシングが圧力に変える', '横軸の片吸込渦巻ポンプです。ドラッグで回転、ホイールか2本指で拡大。部品を押すと、役割と点検の要点が出ます。', [['吸込口から羽根車の目へ','回転軸の方向にまっすぐ入ります。ポンプの中で圧力が最も低くなり、キャビテーションが起きるのはこの入口です。'],['羽根の間を外へ','回る羽根に押され、外周へ飛び出します。ここで圧力と速度の両方をもらいます。羽根は回転方向と逆に反った後ろ向きが普通です。'],['渦巻ケーシングで減速','通路は吐出し口に向かって広がります。水は遅くなり、その分の速度が圧力に変わります。'],['吐出し口から配管へ','圧力の高い水が配管へ出ます。軸の根元は軸封が受け持ち、外へ漏れるのを防ぎます。']]],
  sub: ['モータごと水に沈めれば、吸上げの限界がなくなる', '排水・汚水用の据置き形の水中ポンプです。上がモータ、下が羽根車で、1本の短い軸でつながっています。分解すると、広い画面では横に寝かせて順に並べます。', [['下から吸い込む','ストレーナを通った水が、真下から羽根車に入ります。初めから水に浸かっているので、呼び水はいりません。'],['羽根車から渦巻へ','働きは地上の渦巻ポンプと同じです。吐出しは横に出て、曲管で上へ向かいます。'],['水がモータを冷やす','モータの熱は、フレームから周りの水へ逃げます。だから運転できる最低水位が決まっています。'],['油室が水を止める','軸は上下2段のメカニカルシールと油室を通ってモータに入ります。油の濁りが、浸水の早い知らせになります。']]] };
function vPump() {
  const t = PT[S.p3] || PT.cf; $('ph').textContent = t[0]; $('pintro').textContent = t[1]; $('path').innerHTML = cards(t[2]);
  for (const b of $('pmodel').children) b.setAttribute('aria-pressed', b.dataset.v === S.p3);
  dispatchEvent(new CustomEvent('model', { detail: { view: 'pump', key: S.p3 } })); vNs();
}
$('pmodel').onclick = e => { if (e.target.dataset.v) { S.p3 = e.target.dataset.v; draw(); } };
$('cmpsub').innerHTML = tr([['吸上げ','大気圧の分だけ。実用は6〜7 m 程度まで','制限なし。水に押し込まれて入る'],['呼び水','必要。落水すると揚水できない','不要'],['設置','ポンプ室と基礎、芯出しが必要','槽の中に収まり、芯出しは不要。騒音も小さい'],['点検','目で見て、触って確かめられる','引き上げるまで見えない。電流と絶縁抵抗が頼り'],['弱点','キャビテーション、軸封からの漏れ','モータへの浸水、水位低下による過熱'],['向く用途','給水、空調、工場用水','雨水・汚水槽、工事排水、深井戸']]);
const dl = a => a.map(([t, x]) => `<dt>${t}</dt><dd>${x}</dd>`).join('');
$('subtypes').innerHTML = dl([['排水用(雑排水・湧水)','3Dモデルの形式。ビルの湧水槽や雑排水槽に2台置き、交互に運転します。'],['汚水・汚物用','固形物を通すため、通路の広いノンクログ形や、羽根が奥に引っ込んだボルテックス形を使います。効率は下がりますが詰まりにくくなります。'],['工事排水用','持ち運ぶ前提で軽く、砂に強い作りです。モータの外側に水を通して冷やす形式なら、低い水位でも使えます。'],['深井戸用','細長いモータを下、羽根車を何段も重ねたポンプを上に置きます。吸込口は中間にあり、井戸の中に吊り下げます。']]);
$('subcare').innerHTML = dl([['毎日','電流の値と針の振れ、電源電圧(定格の±5 %以内)。定格内でも振れが大きければ、異物のかみ込みを疑います。'],['毎月','絶縁抵抗。1 MΩ以上が目安ですが、前回より大きく下がっていれば点検します。'],['6か月〜1年','油室の油を交換。白濁や黒ずみ、水の混入があれば、メカニカルシールも交換します。チェーンの腐食も見ます。'],['1〜2年','メカニカルシールを交換。総運転5000時間のほうが早ければ、そちらに合わせます。'],['2〜5年','引き上げて分解点検。羽根車の摩耗と破損、異物、ボルトのゆるみ。'],['止めている間も','沈めたままなら週1回以上、絶縁抵抗を測ってから短時間動かし、固着とさびを防ぎます。'],['槽に入る前に','酸欠と硫化水素の危険があります。元電源を切り、換気と濃度測定をし、監視人を置いてから入ります。']]);

/* ---------- 逆止弁 ---------- */
/* [名前, ζの目安, 閉じ遅れ s(仮定), 仕組み, 向く場所, 注意] */
const VT = {
  swing:['スイング式', 2, .25, '扉のように開く弁体です。構造が簡単で、全開時の抵抗が小さめです。', '一般の給水、空調、工場用水。流れが急に止まらない、揚程の低い設備。', '閉じ遅れやすく、揚程が高いと「ガン」と音が出ます。流速が低いと弁体が揺れて、ピンが減ります。'],
  lift:['リフト式', 8, .12, '弁体がまっすぐ上下します。玉形弁に似た流路で、損失は大きめです。', '小口径の配管、蒸気、確実に止めたい所。', '水平の管に、ふたを上にして付けます。ごみがかむと固着するので、汚れた水には向きません。'],
  dual:['デュアルプレート式', 1, .07, '2枚の半円板がばねで閉じます。薄く軽い弁箱を、フランジの間に挟みます。', '中〜大口径、狭い機械室、重量を減らしたい配管。', '開いた弁体が下流の管へ出るので、次の弁とぶつからないか確かめます。固形物の多い水は避けます。'],
  spring:['スプリング急閉式', 2.7, .03, '軽い弁体がばねに押されて、短い距離を軸方向に動きます。逆流が始まる前に閉じます。', '高層ビルの揚水、揚程が高く水撃が問題になる設備。', '損失はやや大きめ。案内部にごみが絡むと動きが悪くなるので、きれいな水に使います。'],
  ball:['ボール式', 1, .3, 'ゴムで覆った球が転がって逃げ、全開では管の中に何も残りません。', '汚水、雑排水、スラリー。水中ポンプの吐出し側。', '球が重く、動く距離も長いので閉じ遅れます。揚程が高い設備や並列運転では水撃に注意します。'],
  foot:['フート弁', 2, null, '吸込管の下端に付ける逆止弁です。管に水を残して、呼び水を保ちます。', 'ポンプが水面より上にある、吸上げの設備。', '水中にあって点検しにくく、漏れると落水します。詰まると有効NPSHが減ります。'] };
const spike = t => { const v = Math.min(3, S.dec * t); return [v, 1200 * v / G]; };
function vValve() {
  const k = VT[S.vt] ? S.vt : 'swing', t = VT[k], on = k === 'foot' ? 'foot' : 'chk';
  $('vtypes').innerHTML = Object.entries(VT).map(([n, x]) => `<button data-v="${n}" aria-pressed="${n === k}">${x[0]}</button>`).join('');
  dispatchEvent(new CustomEvent('model', { detail: { view: 'valve', key: k } }));
  $('vname').textContent = t[0] + (k === 'foot' ? '' : '逆止弁'); $('vspec').innerHTML = cards([['仕組み', t[3]], ['向く場所', t[4]], ['注意', t[5]]]);
  const v = R.sys[on === 'foot' ? 'S' : 'D'].hv, same = S.z[on] === t[1]; $('vuse').textContent = `損失係数 ζ = ${t[1]} を選定に使う`; $('vuse').disabled = same;
  $('vused').textContent = same ? `計算に使用中です。いまの流速での損失は1個あたり ${fx(t[1] * v, 2)} m。値は全開時の目安です。` : `いまは ζ = ${S.z[on]} で計算しています。切り替えると、1個あたりの損失は ${fx(S.z[on] * v, 2)} m から ${fx(t[1] * v, 2)} m になります。値は全開時の目安です。`;
  $('dec').value = S.dec; $('o-dec').textContent = fx(S.dec) + ' m/s²';
  const ty = Object.entries(VT).filter(a => a[1][2]), mx = Math.max(...ty.map(a => spike(a[1][2])[1]));
  $('tau').innerHTML = ty.map(([n, x]) => `<button data-v="${n}" aria-pressed="${n === k}"><span>${x[0]}</span><span><i style="width:${spike(x[2])[1] / mx * 100}%"></i></span><span class="n">${fx(spike(x[2])[1], 0)} m</span></button>`).join('');
  const s = k === 'foot' ? VT.swing : t, [vr, dh] = spike(s[2]);
  $('hamtext').innerHTML = (k === 'foot' ? 'フート弁は吸込側の弁なので、吐出し側に付けるスイング式で表示しています。' : '') + `${s[0]}では <b class="n">${fx(s[2], 2)} 秒</b>遅れて閉じ、逆流 <b class="n">${fx(vr, 2)} m/s</b> を急に止めるので、約 <b class="n">${fx(dh, 0)} m</b>(${fx(dh * G / 1000, 2)} MPa)の圧力が上乗せされます。`;
  const el = $('c-ham'), W = el.clientWidth, H = 300; if (!W) return;
  const v0 = Math.max(.5, Math.min(4, R.sys.D.v)), tz = v0 / S.dec, tc = tz + vr / S.dec, te = Math.max(tc * 1.25, tz + .35), lo = -Math.max(.4, vr * 1.35), hi = v0 * 1.15, X = x => 46 + (x + te * .12) / (te * 1.12) * (W - 60), Y = y => 14 + (hi - y) / (hi - lo) * (H - 54);
  let h = ''; const st = nice((hi - lo) / 5); for (let y = Math.ceil(lo / st) * st; y <= hi; y += st) h += `<path d="M46 ${Y(y)}H${W - 14}" stroke="${css(Math.abs(y) < 1e-9 ? 'ink' : 'line')}"/><text x="39" y="${Y(y) + 4}" text-anchor="end">${fx(y, st < .2 ? 2 : 1)}</text>`;
  for (const x of ticks(te, W > 480 ? 6 : 4)) if (x <= te) h += `<text x="${X(x)}" y="${H - 20}" text-anchor="middle">${x}</text>`;
  h += `<path d="M${X(-te * .12)} ${Y(v0)}H${X(0)}L${X(tc)} ${Y(-vr)}V${Y(0)}H${X(te)}" fill="none" stroke="${css('pump')}" stroke-width="3" stroke-linejoin="round"/><path d="M${X(tc)} ${Y(-vr)}V${Y(0)}" stroke="${css('sys')}" stroke-width="5"/><circle cx="${X(tc)}" cy="${Y(-vr)}" r="6" fill="${css('sys')}" stroke="${css('bg')}" stroke-width="2"/>`;
  const lab = (x, y, s, a = 'start') => `<text x="${x}" y="${y}" text-anchor="${a}" style="fill:var(--ink);font-weight:600;paint-order:stroke;stroke:var(--fill);stroke-width:4px">${s}</text>`;
  h += lab(X(0) + 8, Y(v0) - 2, 'ポンプ停止') + lab(X(tc) - 10, Y(-vr) + 5, '弁が閉じる', 'end') + `<text x="${W - 14}" y="${H - 4}" text-anchor="end">停止してからの時間 秒</text><text x="52" y="${Y(lo) - 4}">流速 m/s</text>`;
  el.innerHTML = h;
}
$('vtypes').onclick = $('tau').onclick = e => { const b = e.target.closest('button'); if (b) { S.vt = b.dataset.v; draw(); } };
$('vuse').onclick = () => { S.z[S.vt === 'foot' ? 'foot' : 'chk'] = VT[S.vt][1]; draw(); };
$('vflow').onclick = e => { if (e.target.dataset.f) { $('spV').value = e.target.dataset.f; $('spV').dispatchEvent(new Event('input')); } };
$('vpick').innerHTML = dl([['迷ったら','きれいな水で揚程が低く、流れがゆっくり止まるならスイング式。安く、損失も小さくて済みます。'],['揚程が高い、停止時に音がする','スプリング急閉式。すでに音が出ているなら、弁の交換が最も効くことが多くあります。'],['汚水や固形物','ボール式か、清掃しやすいスイング式。ばねや細い案内がある形式は避けます。'],['場所がない','デュアルプレート式。面間が短く、軽くなります。'],['長い送水管','急いで閉じるだけでは水柱分離を防げません。緩閉式(油圧でゆっくり閉じる形式)、フライホイール、空気槽を組み合わせて、水撃解析で決めます。']]);
$('vinst').innerHTML = dl([['並べる順番','ポンプ、逆止弁、仕切弁の順に付けます。仕切弁を閉めれば、配管の水を抜かずに逆止弁とポンプを点検できます。'],['姿勢','リフト式は水平の管にふたを上にして。スイング式は水平か、上向きの流れに使います。下向きの流れの管では閉じません。'],['距離','ポンプの吐出し口や曲がりのすぐ後ろは流れが乱れ、弁体がばたつきます。できるだけ直管を挟みます。'],['口径','大きすぎる弁は開ききらず、揺れて摩耗します。通常の流量で全開になる口径を選びます。'],['漏れの見つけ方','停止中のポンプが逆に回る、予備機の吐出し圧力が上がる、自動給水がすぐ再始動する。どれも逆止弁の漏れを疑います。'],['点検','年1回ほど、停止時の音、逆転、弁体とピンの摩耗、弁座の異物を確かめます。開ける前に両側の圧力を抜きます。']]);

/* ---------- 理論 ---------- */
const TS = { D:['羽根車の外径 D₂','mm',80,500,1,0], b:['出口幅 b₂','mm',3,60,.5,1], be:['羽根の出口角 β₂','°',15,120,1,0], Z:['羽根の枚数 Z','枚',3,12,1,0], n:['回転速度 n','min⁻¹',900,3600,10,0], Q:['流量 Q','m³/min',0,12,.01,2] };
/* 選定中のポンプの定格から、揚程係数1.0、流量係数0.12として寸法を見積もる */
function fitTH() {
  const p = SEL.p, n = C.n, Q = C.Qb, u = Math.sqrt(2 * G * C.Hb), D = 60 * u / Math.PI / n, b = Q / 60 / (Math.PI * D * .12 * u), cl = (v, k) => Math.max(TS[k][2], Math.min(TS[k][3], v));
  return { D: cl(Math.round(D * 1000), 'D'), b: cl(Math.round(b * 2000) / 2, 'b'), be: 25, Z: 6, n: cl(Math.round(n / 10) * 10, 'n'), Q: cl(+Q.toFixed(2), 'Q') };
}
const TH = () => { const f = fitTH(), o = {}; for (const k in TS) o[k] = Number.isFinite(S.th?.[k]) ? S.th[k] : f[k]; return o; };
$('t-sl').innerHTML = Object.entries(TS).map(([k, f]) => `<label><span>${f[0]} <b class="n" id="to-${k}"></b></span><input type="range" id="th-${k}" data-t="${k}" min="${f[2]}" max="${f[3]}" step="${f[4]}"></label>`).join('');
$('t-fit').onclick = () => { S.th = null; draw(); };
const TOC = [['energy','エネルギーの式'],['euler','オイラーの式'],['eff','効率'],['sim','相似則と比速度'],['cav','キャビテーション'],['stab','安定性と力'],['ham','水撃'],['ex','例題と記号']];
$('toc').innerHTML = TOC.map(t => `<button data-g="${t[0]}">${t[1]}</button>`).join('');
$('toc').onclick = e => { if (e.target.dataset.g) $('t-' + e.target.dataset.g).scrollIntoView({ block: 'start' }); };
function vTheory() {
  const t = TH(), D = t.D / 1000, b = t.b / 1000, be = t.be * Math.PI / 180, u = Math.PI * D * t.n / 60, A = Math.PI * D * b, sg = 1 - Math.sqrt(Math.sin(be)) / t.Z ** .7, cot = Math.cos(be) / Math.sin(be);
  const Qd = A * .12 * u * 60, xm = Qd * 1.8; $('th-Q').max = Math.max(.05, +xm.toFixed(2)); t.Q = Math.min(t.Q, xm);
  for (const k in TS) { $('th-' + k).value = t[k]; $('to-' + k).textContent = fx(t[k], TS[k][5]) + ' ' + TS[k][1]; }
  const cm = q => q / 60 / A, Hi = q => u * (u - cm(q) * cot) / G, Ht = q => u * (sg * u - cm(q) * cot) / G, Hd = Ht(Qd), H = q => Ht(q) - .08 * Hd * (q / Qd) ** 2 - .22 * Ht(0) * (1 - q / Qd) ** 2;
  const c = cm(t.Q), cu = sg * u - c * cot, h = H(t.Q);
  $('t-name').textContent = S.th ? '寸法を手で変えています。' : `${SEL.p.id} の定格から逆算した概略寸法です。`;
  chart('t-hq', { x: xm, y: Math.max(Hi(0), Hi(xm)) * 1.12, yl: '揚程 m', s: [{ f: Hi, c: 'mut', d: 1, n: '無限枚数', w: 2 }, { f: Ht, c: 'mut', n: '理論揚程', w: 2 }, { f: H, c: 'pump', n: '実際の揚程', w: 3 }], p: [{ x: t.Q, y: Ht(t.Q), c: 'mut', t: `理論 ${fx(Ht(t.Q))} m`, r: 5 }, { x: t.Q, y: Math.max(0, h), t: `実際 ${fx(h)} m`, dy: 22, drop: 1 }] });
  $('t-txt').innerHTML = `周速 u₂ は <b class="n">${fx(u)} m/s</b>、半径方向の速度 c<sub>m2</sub> は <b class="n">${fx(c, 2)} m/s</b>、滑り係数 σ は <b class="n">${fx(sg, 2)}</b>。周方向の速度 c<sub>u2</sub> は <b class="n">${fx(cu)} m/s</b> で、理論揚程は ${fx(u)} × ${fx(cu)} ÷ 9.81 ＝ <b class="n">${fx(u * cu / G)} m</b> です。` + (h <= 0 ? 'この条件では損失が上回り、揚程が出ません。' : '');
  impeller(t, u, c, cu);
  /* 圧力計の例 */
  if (OP) { const y = system(S, OP.Q), w = y.w, as = innerD(S.sD) ** 2 * Math.PI / 4, ad = innerD(S.dD) ** 2 * Math.PI / 4, vs = OP.Q / 60 / as, vd = OP.Q / 60 / ad, ps = (-S.hs - y.S.h - vs * vs / 2 / G) * w.rho * G / 1000 + S.ps, pd = ps + (OP.H - (vd * vd - vs * vs) / 2 / G) * w.rho * G / 1000;
    $('t-gauge').innerHTML = `選定中の設備では、吸込側 <b class="n">${fx(ps, 0)} kPa</b>、吐出し側 <b class="n">${fx(pd, 0)} kPa</b> を指します。圧力差が ${fx((pd - ps) * 1000 / w.rho / G)} m、速度水頭の差が ${fx((vd * vd - vs * vs) / 2 / G, 2)} m で、合わせて全揚程 <b class="n">${fx(OP.H)} m</b> です(両方の計器が同じ高さの場合)。`;
    const e = OP.eta, P = OP.P, a = P * e ** .3, v = a * e ** .2; $('t-effh').textContent = `${SEL.p.id} の軸動力の行き先`;
    wf('t-effb', [['軸動力', 0, P, 'pump', fx(P, 2) + ' kW'], ['機械損失', P, a, 'sys', fx(a - P, 2)], ['漏れ損失', a, v, 'sys', fx(v - a, 2)], ['水力損失', v, P * e, 'sys', fx(P * e - v, 2)], ['水動力', 0, P * e, 'pump', fx(P * e, 2) + ' kW']], P); }
  else { $('t-gauge').textContent = ''; $('t-effh').textContent = '選定中のポンプは揚水できないため、内訳を表示できません'; $('t-effb').innerHTML = ''; }
  const ns = nsOf(C.n, C.Qb, C.Hb), nr = C.npshr(C.Qb);
  $('t-ns').innerHTML = `${SEL.p.id} の最高効率点では、${fx(C.n, 0)} × √${fx(C.Qb, 2)} ÷ ${fx(C.Hb)}<sup>0.75</sup> ＝ <b class="n">${fx(ns, 0)}</b> です。`;
  $('t-s').innerHTML = `${SEL.p.id} の最高効率点では、必要NPSHは (${fx(C.n, 0)} × √${fx(C.Qb, 2)} ÷ 1200)<sup>4/3</sup> ＝ <b class="n">${fx(nr)} m</b>、トーマの係数は <b class="n">${fx(nr / C.Hb, 3)}</b> です。`;
  const T0 = { 25:3.2, 32:3.5, 40:3.5, 50:3.8, 65:4.2, 80:4.2, 100:4.5, 125:4.5, 150:5, 200:5.8, 250:6.6, 300:6.9, 350:7.9 }[S.dD], Di = innerD(S.dD) * 1000, w = R.sys.w, v = R.sys.D.v, aa = Math.sqrt(2.2e9 / w.rho / (1 + 2.2e9 / 206e9 * Di / T0)), tr = 2 * S.dL / aa, dh = aa * v / G;
  $('t-hcalc').innerHTML = step('圧力波の速さ a', fx(aa, 0) + ' m/s', `${S.dD}A、内径 ${fx(Di)} mm、厚さ ${T0} mm`, '鋼管(E = 206 GPa)、K = 2.2 GPa として計算。管が柔らかいほど遅く、水撃も小さくなります。') + step('波の往復時間 2L/a', fx(tr, 3) + ' 秒', `2 × ${S.dL} ÷ ${fx(aa, 0)}`, 'これより短い時間で止めると急閉鎖です。') + step('急閉鎖での上昇', fx(dh, 0) + ' m', `${fx(aa, 0)} × ${fx(v, 2)} ÷ 9.81`, `約 ${fx(dh * w.rho * G / 1e6, 2)} MPa。流速 1 m/s あたり約 ${fx(aa * w.rho / 1e6, 1)} MPa にあたります。`) + step('5秒かけて閉じた場合', fx(Math.min(dh, 2 * S.dL * v / G / 5), 1) + ' m', tr < 5 ? `2 × ${S.dL} × ${fx(v, 2)} ÷ (9.81 × 5)` : '', tr < 5 ? '' : '管が長く、5秒でもまだ急閉鎖です。', 'sum');
}
function impeller(t, u, c, cu) {
  const el = $('t-imp'), W = el.clientWidth, H = 340; if (!W) return;
  const r2 = Math.min(W * .3, 128), cx = W / 2, cy = H - r2 - 12, r1 = r2 * .42, cot = 1 / Math.tan(t.be * Math.PI / 180), P = (r, a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)], k = Math.min((W * .46 - 34) / u, (H - 2 * r2 - 40) / Math.max(c, .1), Math.abs(cu) > 1 ? (W * .5 - 30) / Math.abs(cu) : 1e9);
  let h = `<circle cx="${cx}" cy="${cy}" r="${r2}" fill="var(--bg)" stroke="var(--mut)" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r1}" fill="var(--fill)" stroke="var(--mut)"/>`;
  for (let i = 0; i < t.Z; i++) { const a0 = Math.PI / 2 + i * 2 * Math.PI / t.Z; let d = ''; for (let j = 0; j <= 24; j++) { const r = r2 - (r2 - r1) * j / 24, p = P(r, a0 + Math.log(r2 / r) * cot); d += (j ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } h += `<path d="${d}" fill="none" stroke="var(--pump)" stroke-width="${i ? 4 : 6}" stroke-linecap="round" opacity="${i ? .45 : 1}"/>`; }
  /* 上端の羽根先に三角形。回転は左回りなので、周速は左向き */
  const x0 = cx, y0 = cy - r2, uy = [x0 - u * k, y0], cc = [x0 - cu * k, y0 - c * k], arr = (a, b, col, w = 3) => { const g = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 4) return ''; const q = s => `${b[0] - 11 * Math.cos(g + s)} ${b[1] - 11 * Math.sin(g + s)}`; return `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="var(--${col})" stroke-width="${w}"/><path d="M${b[0]} ${b[1]}L${q(.4)}L${q(-.4)}Z" fill="var(--${col})"/>`; };
  h += arr([x0, y0], uy, 'ink') + arr(uy, cc, 'pump') + arr([x0, y0], cc, 'sys', 4);
  h += `<path d="M${cc[0]} ${cc[1]}V${y0}" stroke="var(--mut)" stroke-dasharray="3 4"/>`;
  const lab = (x, y, s, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" style="fill:var(--ink);font-weight:600;font-size:14px;paint-order:stroke;stroke:var(--fill);stroke-width:4px">${s}</text>`;
  h += lab(uy[0] - 6, y0 + 18, 'u₂', 'end') + lab((uy[0] + cc[0]) / 2 - 10, (y0 + cc[1]) / 2 - 2, 'w₂', 'end') + lab((x0 + cc[0]) / 2 + 12, (y0 + cc[1]) / 2 - 8, 'c₂', 'start');
  let ar = ''; for (let i = 0; i <= 20; i++) { const p = P(30, -.5 + i / 20 * 4); ar += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
  h += `<path d="${ar}" fill="none" stroke="var(--mut)" stroke-width="2"/>` + arr(P(30, 3.3), P(30, 3.72), 'mut', 2) + lab(cx, cy + 5, '回転');
  el.innerHTML = h;
}
$('exs').innerHTML = [
  ['揚水ポンプの電動機出力', '毎分 12 m³ の水を、実揚程 20 m の水槽へ上げる。損失水頭は実揚程の 10 %、ポンプ効率は 80 %、余裕係数は 1.1 とする。電動機に必要な出力は何 kW か。', ['流量を秒に直す。Q = 12 ÷ 60 = 0.2 m³/s', '全揚程 H = 20 × 1.1 = 22 m', 'P = 9.8 × 0.2 × 22 ÷ 0.8 × 1.1 = 59.3 kW'], '約 59.3 kW'],
  ['管の摩擦損失', '内径 100 mm、長さ 200 m の直管に、毎分 0.9 m³ の水を流す。管摩擦係数を 0.025 とするとき、損失水頭は何 m か。', ['v = (0.9 ÷ 60) ÷ (π × 0.1² ÷ 4) = 1.91 m/s', '速度水頭 v²/2g = 1.91² ÷ 19.6 = 0.186 m', 'h = 0.025 × (200 ÷ 0.1) × 0.186 = 9.3 m'], '約 9.3 m'],
  ['実揚程のない設備の回転速度制御', '実揚程が 0 の循環設備で、軸動力 30 kW のポンプを 1500 min⁻¹ から 1200 min⁻¹ に下げた。流量と軸動力はどうなるか。効率は変わらないとする。', ['速度比 1200 ÷ 1500 = 0.8', '抵抗曲線が原点を通るので、相似則がそのまま使える。流量は 0.8 倍', '軸動力は 0.8³ = 0.512 倍。30 × 0.512 = 15.4 kW'], '流量は 80 %、軸動力は約 15.4 kW'],
  ['実揚程のある設備の回転速度制御', '定格を1とする単位法で、ポンプの揚程が h = 1.2n² − 0.2q²、管路の抵抗が r = 0.5 + 0.5q² と表せる。流量を 0.8 にするための回転速度と、弁で絞る場合に対する軸動力の比を求めよ。ポンプ効率は同じとする。', ['必要な揚程 r = 0.5 + 0.5 × 0.64 = 0.82', '1.2n² − 0.2 × 0.64 = 0.82 より n² = 0.79、n = 0.889', '弁で絞る場合の揚程は 1.2 − 0.128 = 1.072。0.252 を弁で捨てている', '流量と効率が同じなら動力の比は揚程の比。0.82 ÷ 1.072 = 0.765'], '回転速度は約 0.89。軸動力は弁制御の約 76 %(約24 % 減)'],
  ['吸上げ高さの限界', '大気圧が水頭で 10.33 m、飽和蒸気圧が 0.24 m、吸込管の損失が 0.8 m、必要NPSHが 3.5 m のとき、0.5 m の余裕を見て許される吸上げ高さは何 m か。', ['有効NPSHは 3.5 + 0.5 = 4.0 m 以上必要', 'h = 10.33 − 0.24 − 0.8 − 4.0 = 5.29 m'], '約 5.3 m']
].map(e => `<div class="ex"><h3>${e[0]}</h3><p>${e[1]}</p><details><summary>解き方と答え</summary><div>${e[2].map(x => `<p>${x}</p>`).join('')}<p><b>答え　${e[3]}</b></p></div></details></div>`).join('');
$('t-sym').innerHTML = tr([['Q','流量','m³/s、m³/min'],['H','全揚程','m'],['h<sub>l</sub>','損失水頭','m'],['p','圧力','Pa'],['ρ','密度','kg/m³'],['g','重力加速度','9.81 m/s²'],['v、c','流速','m/s'],['u','周速','m/s'],['w','相対速度','m/s'],['β','羽根の角度','°'],['σ','滑り係数','なし'],['n','回転速度','min⁻¹'],['D','羽根車外径、管内径','m'],['P','軸動力','W、kW'],['η','効率','なし'],['N<sub>s</sub>','比速度','慣用単位'],['λ','管摩擦係数','なし'],['ζ','損失係数','なし']]);

/* ---------- 電動機 ---------- */
const MM = { dol:'直入れ', sd:'スターデルタ', rea:'リアクトル', kon:'コンドルファ', soft:'ソフトスタータ', inv:'インバータ' };
let MS, mRaf = 0, needle = 0;
$('msl').innerHTML = [['mk','始動電流の倍率','倍',5,9,.5],['mt','始動・切替えの時間','秒',1,15,.5],['mtap','リアクトル・補償器のタップ','%',50,80,5],['mtr','電源変圧器の容量','kVA',20,1000,10]].map(f => `<label><span>${f[1]} <b class="n" id="mo-${f[0]}"></b></span><input type="range" id="mc-${f[0]}" data-m="${f[0]}" min="${f[3]}" max="${f[4]}" step="${f[5]}"></label>`).join('');
/* 電流計: 左3/4は定格付近まで等間隔、右1/4は始動電流用に詰めた延長目盛 */
function meter(I, In) {
  const FS = nice(In * 1.15), mx = FS * 3, fr = i => i <= FS ? i / FS * .74 : Math.min(1.035, .74 + (i - FS) / (mx - FS) * .26), an = i => (-52 + 104 * fr(i)) * Math.PI / 180, cx = 215, cy = 318, P = (r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  let h = `<rect x="8" y="8" width="414" height="384" rx="22" fill="#1b242c"/><rect x="26" y="26" width="378" height="348" rx="8" fill="#fbfbf6"/>`;
  const p0 = P(212, an(0)), p1 = P(212, an(FS)), p2 = P(212, an(mx)); h += `<path d="M${p0}A212 212 0 0 1 ${p1}" fill="none" stroke="#14202b" stroke-width="3"/><path d="M${p1}A212 212 0 0 1 ${p2}" fill="none" stroke="#d4351c" stroke-width="5"/>`;
  for (let i = 0; i <= 20; i++) { const v = FS * i / 20, a = an(v), b = i % 4 === 0, s = P(212, a), e = P(b ? 192 : 201, a); h += `<path d="M${s}L${e}" stroke="#14202b" stroke-width="${b ? 3 : 1.5}"/>`; if (b) { const t = P(172, a); h += `<text x="${t[0]}" y="${t[1] + 6}" text-anchor="middle" style="font-size:19px;font-weight:600">${+v.toPrecision(3)}</text>`; } }
  for (const v of [FS * 2, mx]) { const a = an(v), s = P(214, a), e = P(196, a), t = P(176, a); h += `<path d="M${s}L${e}" stroke="#d4351c" stroke-width="3"/><text x="${t[0]}" y="${t[1] + 5}" text-anchor="middle" style="font-size:14px;fill:#b02812;font-weight:600">${+v.toPrecision(3)}</text>`; }
  const r = P(222, an(In)), rr = P(190, an(In)); h += `<path d="M${r}L${rr}" stroke="#d4351c" stroke-width="5"/>`; const rt = P(238, an(In)); h += `<text x="${rt[0]}" y="${rt[1] + 2}" text-anchor="middle" style="font-size:15px;fill:#b02812;font-weight:700">定格</text>`;
  const n = P(206, an(I)), g = an(I) + Math.PI / 2, o = [4 * Math.sin(g), -4 * Math.cos(g)]; h += `<text x="66" y="280" text-anchor="middle" style="font-size:34px;font-weight:600">A</text><path d="M${cx - o[0]} ${cy - o[1]}L${n}L${cx + o[0]} ${cy + o[1]}Z" fill="#14202b"/><path d="M26 300H404V366a8 8 0 0 1 -8 8H34a8 8 0 0 1 -8 -8Z" fill="#2a353f"/><text x="${cx}" y="347" text-anchor="middle" style="font-size:29px;font-weight:600;fill:#fff">${fx(I, I < 10 ? 1 : 0)} A</text>`;
  $('meter').innerHTML = h;
}
function mSetup() {
  const p = SEL.p, P = OP ? OP.P : C.P(S.Q, R.sys.w.rho), kw = OP?.motor || motorFor(P * (1 + S.pm / 100)) || 200, rho = R.sys.w.rho, m = makeIM(kw, S.mV, S.hz, p.p, S.mk), v = S.mv / 100;
  const hs = q => system(S, q, { Kd: Kv(S.valve) }).H, op = operate(C.H, hs, C.Qmax), ld = kw => pumpLoad(m, kw, C.n), run = q => imLoad(m, ld(C.P(q, rho)), v);
  return { m, v, op, ld, run, rho, now: run(op ? op.Q : 0), P: C.P(op ? op.Q : 0, rho) };
}
const mStart = (x, k) => imStart(x.m, k, x.ld(C.P(S.mvs === 'c' || !OP ? 0 : OP.Q, x.rho)), { time: S.mt, v: x.v, tap: S.mtap / 100 });
function vMotor() {
  cancelAnimationFrame(mRaf); mRaf = 0; $('mgo').textContent = '始動する';
  const x = mSetup(), { m, v, now } = x, A = i => i * m.In, I = now ? A(now.I) : A(m.k); MS = x; needle = I;
  for (const [b, k] of [['mmeth', 'mm'], ['mvst', 'mvs'], ['mvolt', 'mV']]) for (const e of $(b).children) e.setAttribute('aria-pressed', e.dataset.v === String(S[k]));
  $('mo-mtap').textContent = S.mtap + ' %'; for (const k of ['mk', 'mt', 'mtr', 'mtap']) $('mc-' + k).value = S[k]; $('mc-valve').value = S.valve; $('mc-volt').value = S.mv; $('mc-tpf').value = S.tpf;
  const st1 = imAt(m, 1, v); $('mo-mk').textContent = fx(m.k) + ' 倍'; $('mo-mt').textContent = fx(S.mt) + ' 秒'; $('mo-mtr').textContent = S.mtr + ' kVA'; $('mo-valve').textContent = S.valve + ' %'; $('mo-volt').textContent = `${fx(S.mV * v, 0)} V(${S.mv} %)`; $('mo-tpf').textContent = S.tpf + ' %';
  meter(I, m.In); $('mstat').textContent = now ? '定常運転中の値です' : 'トルクが足りず、回せない状態です';
  $('mhead').innerHTML = `選定中の ${SEL.p.id} を、${m.kw} kW・${m.p}極・${m.V} V・${m.f} Hz の電動機で回しています。始動方式を選んで「始動する」を押すと、針が振れます。`;
  $('mkpi').innerHTML = now ? kpi([['定格電流', fx(m.In), 'A'], ['運転電流', fx(I), 'A'], ['滑り', fx(now.s * 100, 2), '%'], ['回転速度', fx(m.ns * (1 - now.s), 0), 'min⁻¹'], ['力率', fx(now.pf * 100, 0), '%'], ['電動機効率', fx(now.Pm / now.P * 100, 0), '%']]) : kpi([['定格電流', fx(m.In), 'A']]);
  /* 始動 */
  const res = {}; for (const k in MM) res[k] = mStart(x, k); x.r = res[S.mm]; mDraw(null);
  const r = x.r, mx = Math.max(...Object.values(res).map(a => a.peak));
  $('mcmp').innerHTML = Object.entries(MM).map(([k, n]) => `<div><span>${n}</span><span><i style="width:${res[k].peak / mx * 100}%;${k === S.mm ? '' : 'opacity:.45'}"></i></span><b class="n">${fx(A(res[k].peak), 0)} A</b></div>`).join('');
  const Sst = r.peak * m.Sb * v, dv = 4 * Sst / S.mtr, T = { dol:'最も簡単で確実ですが、電流が最大になります。', sd:`スター結線の間は、電流もトルクも直入れの3分の1です。切替え時の回転速度は ${r.sw ? fx(r.sw.w * 100, 0) : '—'} % でした。`, rea:`始動の間だけ直列リアクトルを入れて、電動機の電圧を ${S.mtap} % に落とします。加速して電流が減ると電圧が自然に上がるので、切替えのショックは小さめです。`, kon:`単巻変圧器で電圧を ${S.mtap} % に下げます。電源側の電流はタップの2乗で減り、電動機を電源から切り離さずに全電圧へ移れます。`, soft:'電圧を少しずつ上げて電流を抑えます。トルクは電圧の2乗で下がるので、軽い負荷向きです。', inv:'周波数を低いところから上げるので、滑りが小さいまま加速できます。' };
  $('mtxt').innerHTML = `${MM[S.mm]}では、最大 <b class="n">${fx(A(r.peak), 0)} A</b>(定格の <b class="n">${fx(r.peak)} 倍</b>)。${T[S.mm]}` + (r.done ? `加速は約 <b class="n">${fx(r.done, r.done < 2 ? 2 : 1)} 秒</b>で終わります。` : '<b style="color:var(--sysink)">この条件では、定格速度まで加速できません。</b>') + `変圧器の容量が ${S.mtr} kVA、インピーダンスが4 % なら、始動時の電圧降下は大きく見積もって約 <b class="n">${fx(dv)} %</b> です。` + (dv > 10 ? '10 % を超えると、ほかの機器や電磁接触器への影響が心配です。始動方式か変圧器を見直します。' : '');
  const Tp = (w, vv) => imAt(m, Math.max(1e-4, 1 - w / 100), vv).T / m.Tn * 100, lo = x.ld(C.P(OP ? OP.Q : S.Q, x.rho)), lc = x.ld(C.P(0, x.rho)); let tm = 0; for (let w = 0; w < 100; w += 2) tm = Math.max(tm, Tp(w, v));
  chart('m-tn', { x: 100, y: tm * 1.12, n: 200, xl: '回転速度 %', xn: '回転速度', yl: '定格トルク比 %', s: [{ f: w => Tp(w, v), c: 'pump', n: '全電圧', k: 0 }, { f: w => Tp(w, v / Math.sqrt(3)), c: 'pump', d: 1, n: 'スター', k: 0, w: 2 }, { f: w => lo(w / 100) / m.Tn * 100, c: 'sys', n: 'ポンプ(弁開)', k: 0 }, { f: w => lc(w / 100) / m.Tn * 100, c: 'sys', d: 1, n: 'ポンプ(弁閉)', k: 0, w: 2 }] });
  circuits(x);
  /* 定常 */
  const xm = C.Qmax, N = 24, tb = Array.from({ length: N + 1 }, (_, i) => x.run(xm * i / N)), ip = (q, g) => { const t = Math.min(N - 1e-9, q / xm * N), i = Math.floor(t), a = tb[i], b = tb[i + 1]; return a && b ? g(a) + (g(b) - g(a)) * (t - i) : NaN; }, qn = x.op ? x.op.Q : 0, top = Math.max(1, ...tb.map(t => t ? t.I : 0)) * m.In * 1.15;
  chart('m-iq', { x: xm, y: top, s: [{ f: () => m.In, c: 'sys', d: 1, n: '定格電流', w: 2 }, { f: q => ip(q, t => t.I) * m.In, c: 'pump', n: '電流' }], p: [now && { x: qn, y: I, t: fx(I) + ' A', dy: 22 }] });
  chart('m-pf', { x: xm, y: 100, s: [{ f: q => ip(q, t => t.Pm / t.P) * 100, c: 'pump', n: '効率' }, { f: q => ip(q, t => t.pf) * 100, c: 'sys', n: '力率' }], p: [now && { x: qn, y: now.Pm / now.P * 100, c: 'pump', t: '効率' }, now && { x: qn, y: now.pf * 100, c: 'sys', t: '力率', dy: 22 }] });
  chart('m-nq', { x: xm, y: m.ns * 1.15, s: [{ f: () => m.ns, c: 'mut', d: 1, n: '同期速度', k: 0, w: 2 }, { f: q => ip(q, t => 1 - t.s) * m.ns, c: 'pump', n: '回転速度', k: 0 }], p: [now && { x: qn, y: (1 - now.s) * m.ns, t: fx((1 - now.s) * m.ns, 0), dy: 24 }] });
  const nl = imLoad(m, w => m.mech * w * w, v);
  $('mstxt').innerHTML = now ? `いまの開度では流量 <b class="n">${fx(qn, 2)} m³/min</b>、ポンプの軸動力 <b class="n">${fx(x.P, 2)} kW</b>。電流は <b class="n">${fx(I)} A</b> で、定格の <b class="n">${fx(now.I * 100, 0)} %</b> です。` + (now.I > 1 ? '<b style="color:var(--sysink)">定格電流を超えています。</b>このまま続けるとサーマルリレーが動作します。' : '定格以内に収まっています。') + (nl ? `ポンプを切り離した無負荷でも、約 ${fx(A(nl.I))} A 流れます。` : '') : 'この電圧では、ポンプを回すトルクを出せません。';
  $('mcalc').innerHTML = step('定格電流', fx(m.In) + ' A', `${m.kw} × 1000 ÷ (√3 × ${m.V} × ${fx(m.eta, 3)} × ${fx(m.pf, 2)})`, '出力 ÷ (√3 × 電圧 × 効率 × 力率)。内線規程の規約電流は、電線や遮断器を選ぶための値で、これより大きめです。') + (now ? step('いまの入力電力', fx(now.P * m.Sb, 2) + ' kW', `√3 × ${fx(m.V * v, 0)} × ${fx(I)} × ${fx(now.pf, 2)} ÷ 1000`) + step('いまの回転速度', fx(m.ns * (1 - now.s), 0) + ' min⁻¹', `${fx(m.ns, 0)} × (1 − ${fx(now.s, 4)})`, `同期速度は 120 × ${m.f} ÷ ${m.p} = ${fx(m.ns, 0)} min⁻¹ です。`) : '');
  /* 異常 */
  const base = OP ? C.P(OP.Q, x.rho) : x.P, cur = (kw, vv = 1, u = 1) => imLoad(m, x.ld(kw), vv, u)?.I, n0 = cur(base), k0 = imAt(m, 1, 1).I, idle = imLoad(m, x.ld(C.P(0, x.rho) * .35))?.I;
  const ab = [['正常(弁全開)', n0, '比べる基準です。始動直後の値を、新品のうちに記録しておきます。'], ['吐出し弁の閉め忘れ', cur(C.P(0, x.rho)), '電流は下がり、吐出し圧力は上がる。ケーシングが熱くなります。'], ['落水・空気の吸込み', idle, '無負荷に近い値まで下がるか、針がふらつく。圧力も下がります(軸動力が締切時の35 % に減ったと仮定)。'], ['流量の出すぎ', cur(C.P(C.Qmax, x.rho)), '配管の抵抗が想定より小さいときに起きます。弁を絞れば下がります。'], ['電圧の10 % 低下', cur(base, .9), '同じ仕事をするために電流が増えます。3相とも同じように増えるのが特徴です。'], ['回転部の接触・軸受の異常', cur(base * 1.3), '流量と圧力は変わらないのに電流だけ増え、音や熱を伴います(軸動力が30 % 増えたと仮定)。'], ...(S.hz === 50 ? [['50 Hz用を60 Hzで運転', cur(base, 1, 1.2), '軸動力が約1.7倍になります。流量と圧力も上がるので、能力が上がったと誤解しがちです。']] : []), ['1線の断線(欠相)', n0 && n0 * 1.8, '残る2線の電流が1.7〜2倍ほどに増え、1線は0になります(1.8倍として表示)。運転中は止まらずに焼けることがあり、停止後は始動できず、うなります。'], ['拘束(異物のかみ込み)', k0, '始動電流が流れ続けます。数秒から十数秒で焼損に至るので、サーマルで切ります。']];
  const am = Math.max(1.6, ...ab.slice(0, -1).map(a => a[1] || 0)) * 1.08;
  $('mab').innerHTML = ab.map(([n, i, t]) => `<div><span>${n}</span><span class="t" style="background:var(--fill)"><i class="${!i || i > 1 ? 'o' : ''}" style="width:${Math.min(100, (i || am) / am * 100)}%"></i><em style="left:${100 / am}%"></em></span><b class="n">${i ? fx(i * 100, 0) + ' %' : '停止'}</b><small>${t}</small></div>`).join('');
  /* 力率改善 */
  if (now) { const P1 = now.P * m.Sb, t1 = Math.tan(Math.acos(now.pf)), c2 = S.tpf / 100, t2 = Math.tan(Math.acos(c2)), Qc = P1 * (t1 - t2); $('mcap').innerHTML = Qc > 0 ? `力率 ${fx(now.pf * 100, 0)} % を ${S.tpf} % にするには、${fx(P1, 2)} × (${fx(t1, 3)} − ${fx(t2, 3)}) ＝ <b class="n">${fx(Qc, 2)} kvar</b> のコンデンサが要ります。電源側の電流は ${fx(I)} A から <b class="n">${fx(I * now.pf / c2)} A</b> に減りますが、電動機自体の電流は変わりません。` + (Qc > m.b0 * m.Sb * .9 ? '<b style="color:var(--sysink)">励磁分に近いか超える容量です。</b>電動機に直結すると、電源を切った後に自己励磁で電圧が上がるおそれがあります。' : '') : `いまの力率は ${fx(now.pf * 100, 0)} % で、すでに目標以上です。`; } else $('mcap').textContent = '';
}
/* ---------- 結線図と等価回路 ---------- */
const CT = {
  dol: { seq:[['MCを閉じ、全電圧をそのまま加える。','加速が終わっても、結線は変わらない。']], s:'全電圧がそのままかかるので、電流を抑えるのは電動機自身のインピーダンスだけです。', r:'滑りが小さくなり r₂′/s が大きくなるので、電流は定格付近まで下がります。', tab:['1','1','1','小容量、電源に余裕がある設備。電圧降下を確かめる'] },
  sd: { seq:[['MCMとMCSを閉じ、巻線をスター結線にして始動。','80 %以上まで加速したら、MCSを開く。','一瞬の間を置いてMCDを閉じ、デルタ結線にする。']], s:'巻線1相の電圧が 1/√3 になります。Y換算で見ると、インピーダンスがデルタのときの3倍になったのと同じで、線電流もトルクも3分の1です。', r:'デルタ結線に戻り、巻線に線間電圧 V がかかります。巻線の電流は線電流の 1/√3 です。', tab:['1/√3(巻線)','1/3','1/3','5.5〜数十 kW のポンプ、ファン。口出線が6本必要'] },
  rea: { seq:[['MCMを閉じ、リアクトルを通して始動。','加速したらMCRを閉じ、リアクトルを短絡する。']], s:'直列のリアクタンス jX<sub>R</sub> が電圧を分担します。線電流は電圧比 a に比例しますが、トルクは a² で減るので、トルクの落ち方が大きい方式です。', r:'MCRがリアクトルを短絡し、全電圧になります。', tab:['a','a','a²','ポンプ、ファンなど、トルクが速度の2乗で増える負荷'] },
  kon: { seq:[['MCNとMCSを閉じ、単巻変圧器のタップから低い電圧で始動。','加速したらMCNを開く。巻線の一部が直列リアクトルとして残る。','MCRを閉じて全電圧にし、MCSを開いて変圧器を切り離す。']], s:'電動機の電流は a 倍、それが変圧器でさらに a 倍になって電源に現れるので、線電流は a² 倍です。トルクも a² 倍で、同じ線電流ならリアクトル始動より大きなトルクが出ます。', r:'変圧器は切り離され、直入れと同じ回路になります。途中で電源から切り離さないので、突入電流が起きにくい方式です。', tab:['a','a²','a²','大容量のポンプ、消火ポンプ。装置は大きく高価'] },
  soft: { seq:[['サイリスタの点弧角を絞り、低い電圧から始動。','点弧角を進めて、電圧を連続的に上げる。','全電圧になったらMCBで側路し、サイリスタの損失をなくす。']], s:'逆並列のサイリスタが波形の一部だけを通し、基本波の電圧を k 倍に絞ります。電流は k 倍、トルクは k² 倍。周波数は変わらないので、滑りは大きいままです。', r:'側路用のMCBが閉じ、サイリスタには電流が流れません。', tab:['k(連続可変)','k','k²','始動・停止の衝撃や水撃を和らげたいポンプ。高調波が出る'] },
  inv: { seq:[['交流を整流して直流にする。','低い周波数と電圧の三相交流を作って始動。','V/f をほぼ一定に保ちながら、周波数を上げる。']], s:'周波数を u 倍にすると同期速度も下がり、滑り周波数を小さく保ったまま加速できます。二次抵抗が r₂′/s と大きく見えるので、低い電圧でも力率のよい電流で必要なトルクが出ます。', r:'周波数 u = 1 で運転しています。流量に合わせて u を下げれば、そのまま省エネ運転になります。', tab:['u(周波数に比例)','定格の1〜1.5倍に制限','必要な分だけ','流量を変える設備。高調波と漏れ電流に注意'] } };
const FRA = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`;
function circuits({ m, v, ld, rho }) {
  const k = S.mm, run = S.mph === 'r', st = !run, d = CT[k], a = S.mtap / 100;
  $('w-meth').innerHTML = Object.entries(MM).map(([i, n]) => `<button data-v="${i}" aria-pressed="${i === k}">${n}</button>`).join('');
  for (const b of $('w-ph').children) b.setAttribute('aria-pressed', b.dataset.v === S.mph);
  $('w-t1').textContent = `${MM[k]}始動の主回路(${run ? '運転中' : '始動中'})`; $('w-t2').textContent = '1相分の等価回路(Y換算)';
  $('w-txt').innerHTML = run ? d.r : d.s; $('w-seq').innerHTML = li(d.seq[0]);
  $('w-tab').innerHTML = Object.entries(CT).map(([i, c]) => `<tr${i === k ? ' style="background:color-mix(in srgb,var(--pump) 14%,transparent)"' : ''}><td>${MM[i]}</td>${c.tab.map((t, n) => `<td${n < 3 ? ' class="n"' : ''}>${t}</td>`).join('')}</tr>`).join('');
  $('w-wire').innerHTML = wiring(k, st); const e = equiv(k, st, m, v, a, ld, rho); $('w-eq').innerHTML = e.svg; $('w-form').innerHTML = e.form;
}
const LV = on => on ? 'var(--sys)' : 'var(--mut)', ln = (p, on = 1, w) => `<path d="${p}" fill="none" stroke="${LV(on)}" stroke-width="${w || (on ? 3 : 2)}" stroke-linejoin="round"/>`, dot = (x, y, on = 1) => `<circle cx="${x}" cy="${y}" r="4" fill="${LV(on)}"/>`, tx = (x, y, s, o = '') => `<text x="${x}" y="${y}" ${o}>${s}</text>`;
/* 接点(上下に端子)。開いているときは斜めに離す */
const ctc = (x, y0, y1, on) => { const c = (y0 + y1) / 2; return ln(`M${x} ${y0}V${c - 11}`, on) + ln(on ? `M${x} ${c - 11}V${c + 11}` : `M${x} ${c + 11}L${x - 13} ${c - 10}`, on) + ln(`M${x} ${c + 11}V${y1}`, on) + `<circle cx="${x}" cy="${c - 11}" r="3" fill="var(--bg)" stroke="${LV(on)}" stroke-width="2"/><circle cx="${x}" cy="${c + 11}" r="3" fill="var(--bg)" stroke="${LV(on)}" stroke-width="2"/>`; };
const coilV = (x, y0, y1, on, n = 4) => { const h = (y1 - y0) / n; let p = `M${x} ${y0}`; for (let i = 0; i < n; i++) p += `a${h / 2} ${h / 2} 0 0 1 0 ${h}`; return ln(p, on); };
const coilH = (x0, x1, y, on, n = 4) => { const h = (x1 - x0) / n; let p = `M${x0} ${y}`; for (let i = 0; i < n; i++) p += `a${h / 2} ${h / 2} 0 0 1 ${h} 0`; return ln(p, on); };
function wiring(k, st) {
  let h = ''; const P = ['R', 'S', 'T'], each = (xs, f) => xs.map(f).join(''), motor = (cx, cy, y0, xs) => each(xs, (x, i) => ln(`M${x} ${y0}V${y0 + 12}L${cx + (i - 1) * 24} ${cy - 38}`)) + `<circle cx="${cx}" cy="${cy}" r="42" fill="var(--bg)" stroke="var(--ink)" stroke-width="3"/>` + tx(cx, cy - 4, 'IM', 'text-anchor="middle" style="font-weight:600;font-size:19px"') + tx(cx, cy + 18, '3〜 Δ', 'text-anchor="middle"');
  const head = xs => each(xs, (x, i) => tx(x, 18, P[i], 'text-anchor="middle" style="font-weight:600"') + ln(`M${x} 26V40`) + ctc(x, 40, 78, 1)), thr = (xs, y) => each(xs, x => `<rect x="${x - 11}" y="${y}" width="22" height="22" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/>` + ln(`M${x} ${y}v6h6v10h-6v6`));
  const L = (x, y, s) => tx(x, y, s);
  if (k === 'sd') {
    const xs = [80, 160, 240], B = [322, 334, 346], R = [320, 365, 410], TP = [236, 224, 212], to = [1, 2, 0]; h += head(xs) + L(262, 64, 'MCCB');
    h += each(xs, x => ln(`M${x} 78V92`) + ctc(x, 92, 130, 1) + ln(`M${x} 130V148`)) + L(262, 116, 'MCM') + thr(xs, 148) + L(262, 164, 'THR') + each(xs, x => ln(`M${x} 170V250`));
    h += each(xs, (x, i) => coilV(x, 250, 306, 1) + ln(`M${x} 306V${B[i]}`) + ln(`M${x} ${B[i]}V366`, st) + ctc(x, 366, 406, st) + ln(`M${x} 406V424`, st) + tx(x - 20, 262, 'UVW'[i], 'text-anchor="middle"') + tx(x - 20, 306, 'XYZ'[i], 'text-anchor="middle"'));
    h += ln('M80 424H240', st) + L(256, 392, 'MCS(スター)') + (st ? L(256, 430, '中性点') : '');
    h += each(xs, (x, i) => ln(`M${x} ${B[i]}H${R[i]}V296`, !st) + ctc(R[i], 256, 296, !st) + ln(`M${R[i]} 256V${TP[i]}H${xs[to[i]]}`, !st) + dot(x, B[i], !st) + dot(xs[to[i]], TP[i], !st)) + L(318, 200, 'MCD(デルタ)') + L(80, 466, st ? '巻線の端 X・Y・Z をMCSで短絡' : 'XとV、YとW、ZとUがつながる');
    return h;
  }
  if (k === 'kon') {
    const xs = [60, 115, 170], A = [275, 330, 385], TL = [104, 114, 124], BL = [344, 356, 368]; h += head(xs) + L(190, 64, 'MCCB');
    h += each(xs, (x, i) => ln(`M${x} 78V${TL[i]}`) + ln(`M${x} ${TL[i]}V206`, !st) + ctc(x, 206, 246, !st) + ln(`M${x} 246V${BL[i]}`, !st) + ln(`M${x} ${BL[i]}V384`) + dot(x, TL[i], st) + dot(x, BL[i], st)) + L(6, 232, 'MCR');
    h += each(A, (x, i) => ln(`M${xs[i]} ${TL[i]}H${x}V136`, st) + ctc(x, 136, 174, st) + coilV(x, 174, 262, st, 6) + ctc(x, 262, 300, st) + ln(`M${x} 300V312`, st) + dot(x, 218, st) + ln(`M${x} 218H${x - 18}V${BL[i]}H${xs[i]}`, st)) + ln(`M${A[0]} 312H${A[2]}`, st) + L(400, 160, 'MCS') + L(400, 222, '単巻') + L(400, 240, '変圧器') + L(400, 286, 'MCN');
    return h + thr(xs, 384) + L(190, 400, 'THR') + motor(115, 452, 406, xs).replace(/r="42"/, 'r="35"');
  }
  const xs = [90, 180, 270]; h += head(xs) + L(292, 64, 'MCCB');
  if (k === 'inv') {
    h += each(xs, x => ln(`M${x} 78V112`)) + `<rect x="50" y="112" width="260" height="214" rx="6" fill="var(--bg)" stroke="var(--ink)" stroke-width="3"/><path d="M50 182H310M50 254H310" stroke="var(--ink)" stroke-width="2"/>` + tx(180, 142, '整流器(コンバータ)', 'text-anchor="middle"') + tx(180, 165, '交流 → 直流', 'text-anchor="middle" class="v"') + ln('M110 218H165M195 218H250') + ln('M165 198V238M195 198V238', 1, 5) + tx(180, 250, '', '') + tx(262, 223, '平滑') + tx(180, 284, 'インバータ', 'text-anchor="middle"') + tx(180, 307, '直流 → 可変電圧・可変周波数', 'text-anchor="middle" class="v"') + L(322, 150, '電源周波数') + L(322, 292, st ? '低い周波数' : '運転周波数');
    return h + each(xs, x => ln(`M${x} 326V372`)) + motor(180, 440, 360, xs);
  }
  if (k === 'dol') h += each(xs, x => ln(`M${x} 78V150`) + ctc(x, 150, 190, 1) + ln(`M${x} 190V316`)) + L(292, 175, 'MC');
  if (k === 'rea') h += each(xs, x => ln(`M${x} 78V96`) + ctc(x, 96, 134, 1) + ln(`M${x} 134V166`) + ln(`M${x} 166V182`, st) + coilV(x, 182, 246, st) + ln(`M${x} 246V268`, st) + ln(`M${x} 268V316`) + ln(`M${x} 166H${x + 40}V194`, !st) + ctc(x + 40, 194, 234, !st) + ln(`M${x + 40} 234V268H${x}`, !st) + dot(x, 166) + dot(x, 268)) + L(292, 120, 'MCM') + L(326, 219, 'MCR(短絡)') + tx(x0(xs), 219, 'L', 'text-anchor="end" style="font-weight:600"');
  if (k === 'soft') h += each(xs, x => { const c = LV(st), tri = (cx, up) => up ? `<path d="M${cx - 10} 224H${cx + 10}L${cx} 204ZM${cx - 10} 202H${cx + 10}" fill="none" stroke="${c}" stroke-width="2.5"/>` : `<path d="M${cx - 10} 204H${cx + 10}L${cx} 224ZM${cx - 10} 226H${cx + 10}" fill="none" stroke="${c}" stroke-width="2.5"/>`; return ln(`M${x} 78V96`) + ctc(x, 96, 134, 1) + ln(`M${x} 134V166`) + ln(`M${x} 166V184M${x - 13} 204V184H${x + 13}V202M${x - 13} 226V246H${x + 13}V224M${x} 246V268`, st) + tri(x - 13, 0) + tri(x + 13, 1) + ln(`M${x} 268V316`) + ln(`M${x} 166H${x + 44}V194`, !st) + ctc(x + 44, 194, 234, !st) + ln(`M${x + 44} 234V268H${x}`, !st) + dot(x, 166) + dot(x, 268); }) + L(292, 120, 'MCM') + L(330, 219, 'MCB(側路)') + L(8, 162, 'サイリスタ');
  return h + thr(xs, 316) + L(292, 332, 'THR') + motor(180, 420, 338, xs);
}
const x0 = xs => xs[0] - 10;
function equiv(k, st, m, v, a, ld, rho) {
  const Zb = m.V / Math.sqrt(3) / m.In, Vp = m.V * v / Math.sqrt(3), star = k === 'sd' && st ? 3 : 1, inv = k === 'inv', u = inv && st ? .5 : 1, lo = ld(C.P(0, rho)), op = imLoad(m, ld(MS.op ? C.P(MS.op.Q, rho) : 0), v);
  /* 各状態の滑り・電流・トルク */
  let x, I, vm = v, s = 1; const I1 = imAt(m, 1, v), xr = k === 'rea' ? reactorFor(m, a) : 0, ks = .4;
  if (!st) { x = op; s = op ? op.s : 1; I = op ? op.I : I1.I; } else if (inv) { vm = v * .515; x = imLoad(m, lo, vm, .5); s = x ? x.s : 1; I = x ? x.I : 1; } else { vm = { dol:v, sd:v / Math.sqrt(3), rea:v * a, kon:v * a, soft:v * ks }[k]; x = imAt(m, 1, vm); I = x.I * ({ sd:1 / Math.sqrt(3), kon:a }[k] || 1); }
  const dp = Math.max(0, Math.min(1, s * u - m.sn)), r1 = m.R1 * Zb * star, X = m.X * (1 - .26 * dp) * u * Zb * star, r2 = m.R2 * (1 + m.deep * dp) * Zb * star, fo = z => fx(z, z < 1 ? 3 : 2) + ' Ω', A = fx(I * m.In, I * m.In < 100 ? 1 : 0), Tq = x ? x.T / m.Tn * 100 : 0;
  const y = 80, b = 240, res = (x0, x1, yy) => `<rect x="${x0}" y="${yy - 10}" width="${x1 - x0}" height="20" fill="var(--bg)" stroke="var(--sys)" stroke-width="3"/>`, mid = 'text-anchor="middle"';
  let ext = ln(`M50 ${y}H222`), src = { dol:'V/√3', sd:'V/√3', rea:'V/√3', kon:'V/√3', soft:'V/√3', inv: st ? 'uV/√3' : 'V/√3' }[k], sv = fx(Vp * (inv && st ? .515 : 1), 0) + ' V';
  if (st && k === 'rea') ext = ln(`M50 ${y}H110`) + coilH(110, 180, y, 1) + ln(`M180 ${y}H222`) + tx(145, 106, 'X<tspan dy="4" font-size="11">R</tspan>', mid + ' style="font-weight:600"') + tx(145, 126, fo(xr * Zb), mid + ' class="v"');
  if (st && k === 'kon') ext = ln(`M50 ${y}H108V118`) + coilV(108, 118, 202, 1, 5).replace(/0 0 1/g, '0 0 1') + ln(`M108 202V${b}`) + ln(`M222 ${y}H150V118`) + coilV(150, 118, 202, 1, 5).replace(/0 0 1/g, '0 0 0') + ln(`M150 202V${b}`) + `<path d="M126 112V208M132 112V208" stroke="var(--ink)" stroke-width="2"/>` + tx(132, 262, `1 : a`, mid + ' style="font-weight:600"') + tx(132, 281, `a = ${fx(a, 2)}`, mid + ' class="v"');
  if (st && k === 'soft') ext = ln(`M50 ${y}H112M178 ${y}H222`) + `<rect x="112" y="${y - 22}" width="66" height="44" rx="4" fill="var(--bg)" stroke="var(--sys)" stroke-width="3"/>` + tx(145, 77, '電圧', mid) + tx(145, 95, `×k`, mid) + tx(145, 122, `k=${ks}`, mid + ' class="v"');
  let h = ext + `<path d="M50 ${b}H${st && k === 'kon' ? 108 : 560}" stroke="var(--sys)" stroke-width="3"/>` + (st && k === 'kon' ? ln(`M150 ${b}H560`) : '') + ln(`M50 ${y}V136M50 184V${b}`) + `<circle cx="50" cy="160" r="24" fill="var(--bg)" stroke="var(--ink)" stroke-width="3"/><path d="M37 160q6.500 -14 13 0t13 0" fill="none" stroke="var(--ink)" stroke-width="2.5"/>` + tx(50, 262, src, mid + ' style="font-weight:600"') + tx(50, 281, sv, mid + ' class="v"');
  /* 線電流の矢印 */
  h += `<path d="M62 60H92M84 54L93 60L84 66" fill="none" stroke="var(--ink)" stroke-width="2"/>` + tx(62, 46, `I = ${A} A`, 'style="font-weight:600"');
  /* 励磁回路 */
  h += dot(222, y) + dot(222, b) + ln(`M222 ${y}V108M204 108H242M204 108V134M242 108V130M204 186V212M242 190V212M204 212H242M222 212V${b}`, 0, 2.5) + `<rect x="196" y="134" width="16" height="52" fill="var(--bg)" stroke="var(--mut)" stroke-width="2.5"/>` + coilV(242, 130, 190, 0, 4) + tx(192, 166, 'g₀', 'text-anchor="end"') + tx(258, 166, 'b₀');
  h += ln(`M222 ${y}H300M356 ${y}H392M462 ${y}H540V124M540 196V${b}H560`) + res(300, 356, y) + coilH(392, 462, y, 1) + `<rect x="530" y="124" width="20" height="72" fill="var(--bg)" stroke="var(--sys)" stroke-width="3"/>`;
  const S3 = star === 3 ? '3' : ''; h += tx(328, 58, S3 + 'r₁', mid + ' style="font-weight:600"') + tx(328, 112, fo(r1), mid + ' class="v"') + tx(427, 50, S3 + (inv && st ? 'ux' : 'x'), mid + ' style="font-weight:600"') + tx(427, 112, fo(X), mid + ' class="v"');
  const still = st && !inv; h += tx(520, 148, S3 + (still ? 'r₂′' : 'r₂′/s'), 'text-anchor="end" style="font-weight:600"') + tx(520, 168, fo(r2 / s), 'text-anchor="end" class="v"') + tx(520, 188, still ? '(s = 1)' : `(s = ${fx(s * 100, 1)} %)`, 'text-anchor="end" class="v"') + tx(400, 276, `トルク 定格の ${fx(Tq, 0)} %`, mid + ' style="font-weight:600"');
  h = h.replace(`M540 196V${b}H560`, `M540 196V${b}`).replace(/H560/g, 'H540');
  const Zs = '√((r₁ + r₂′)² + x²)', Vs = 'V/√3', I0 = 'I<sub>全</sub>', n = (t, s) => t + `<small>${s}</small>`;
  const form = !st ? n('I ≒ ' + FRA(Vs, '√((r₁ + r₂′/s)² + x²)'), '全方式に共通の運転時の式です(励磁電流を除く)。図の I は励磁電流を含めた値です。') : {
    dol: n(I0 + ' ≒ ' + FRA(Vs, Zs), '始動時は s = 1。この電流を I<sub>全</sub>、トルクを T<sub>全</sub> として、ほかの方式と比べます。'),
    sd: n('I = ' + FRA(Vs, '3' + Zs) + ' = ' + FRA('1', '3') + I0 + ' , 　T = ' + FRA('1', '3') + 'T<sub>全</sub>', '巻線1相の電流はデルタの 1/√3。デルタの線電流は巻線電流の √3 倍なので、比べると 1/√3 × 1/√3 = 1/3 になります。'),
    rea: n('a = ' + FRA('|Z|', '|Z + jX<sub>R</sub>|') + ' , 　I = a' + I0 + ' , 　T = a²T<sub>全</sub>', `Z は s = 1 での電動機のインピーダンス。a = ${fx(a, 2)} なら、線電流は ${fx(a * 100, 0)} %、トルクは ${fx(a * a * 100, 0)} % です。`),
    kon: n('I = a · aI<sub>全</sub> = a²' + I0 + ' , 　T = a²T<sub>全</sub>', `a = ${fx(a, 2)} なら、線電流もトルクも ${fx(a * a * 100, 0)} % です。変圧器の励磁電流は無視しています。`),
    soft: n('I = k' + I0 + ' , 　T = k²T<sub>全</sub>', `k は基本波電圧の比。始動直後の k = ${ks} では、電流 ${ks * 100} %、トルク ${fx(ks * ks * 100, 0)} % です。`),
    inv: n('I ≒ ' + FRA('uV/√3', '√((r₁ + r₂′/s)² + (ux)²)') + ' , 　s = ' + FRA('uN<sub>s</sub> − N', 'uN<sub>s</sub>'), 'u = 0.5(電源周波数の半分)まで加速した時点の値です。低速では r₁ の電圧降下が無視できないため、電圧を少し高めに補償しています。') }[k];
  return { svg: h, form };
}
$('w-meth').onclick = e => { const b = e.target.dataset.v; if (b) { S.mm = b; draw(); } };
$('w-ph').onclick = e => { const b = e.target.dataset.v; if (b) { S.mph = b; draw(); } };
/* 始動の2つのグラフ。t があれば現在位置を打つ */
function mDraw(t) {
  const { m, r } = MS, o = r.out, te = r.tEnd, at = (x, k) => { let a = 0, b = o.length - 1; while (b - a > 1) { const c = (a + b) >> 1; o[c][0] <= x ? a = c : b = c; } const u = Math.max(0, Math.min(1, (x - o[a][0]) / (o[b][0] - o[a][0] || 1))); return o[a][k] + (o[b][k] - o[a][k]) * u; };
  const base = { x: te, n: 420, xl: '時間 秒', xn: '時間' }, Ii = at(t ?? 0, 1) * m.In;
  chart('m-it', { ...base, y: r.peak * m.In * 1.12, s: [{ f: () => m.In, c: 'sys', d: 1, w: 2, n: '定格電流' }, { f: x => at(x, 1) * m.In, c: 'pump', n: '電流' }], p: t == null ? [] : [{ x: t, y: Ii }] });
  chart('m-wt', { ...base, y: 110, s: [{ f: x => at(x, 2) * 100, c: 'pump', n: '回転速度' }], p: t == null ? [] : [{ x: t, y: at(t, 2) * 100 }] });
  return Ii;
}
$('mgo').onclick = () => {
  if (mRaf) { vMotor(); return; }
  const { r, m } = MS, rate = Math.min(1, r.tEnd / 4); let t0 = null, last = 0; needle = 0; $('mgo').textContent = '止める';
  const f = n => { t0 ??= n; const t = (n - t0) / 1000 * rate; if (cur() !== 'motor') { mRaf = 0; return; }
    if (t >= r.tEnd) { mRaf = 0; $('mgo').textContent = 'もう一度始動する'; mDraw(null); const e = r.out[r.out.length - 1][1] * m.In; meter(e, m.In); $('mstat').textContent = `最大 ${fx(r.peak * m.In, 0)} A、落ち着いた後は ${fx(e)} A`; return; }
    const I = mDraw(t), dt = Math.min(.1, (n - (last || n)) / 1000); last = n; needle += (I - needle) * Math.min(1, dt * 14); meter(needle, m.In); $('mstat').textContent = `${fx(t, 2)} 秒` + (rate < .95 ? `(実際の ${fx(1 / rate, 0)} 分の1の速さで再生)` : ''); mRaf = requestAnimationFrame(f); };
  mRaf = requestAnimationFrame(f);
};
for (const [b, k] of [['mmeth', 'mm'], ['mvst', 'mvs'], ['mvolt', 'mV']]) $(b).onclick = e => { const v = e.target.dataset.v; if (v) { S[k] = k === 'mV' ? +v : v; draw(); } };
$('mprot').innerHTML = dl([['サーマルリレー(過負荷)','電流が定格を超えた大きさと時間に応じて動作します。整定は電動機の定格電流に合わせます。始動電流では動作せず、拘束では焼ける前に切れることが条件です。'],['欠相・反相の保護','2E は過負荷と欠相、3E はさらに反相を検出します。水中ポンプのように回転方向を目で確かめにくい設備では、反相の検出が役立ちます。'],['配線用遮断器','短絡電流を切る役目です。始動電流で不要動作しないものを選びます。過負荷の保護はサーマルと分担します。'],['漏電遮断器と接地','水まわりの電動機には欠かせません。絶縁抵抗の低下を、感電や地絡の前に捉えます。'],['始動の回数','始動のたびに、巻線と回転子に熱がたまります。自動運転では、水槽の水位差を広げて始動回数を減らします。']]);
$('minv').innerHTML = dl([['回転速度を下げると','ポンプの動力は速度のほぼ3乗で減り、電流も大きく減ります。ただし励磁電流は残るため、電流は3乗では減りません。'],['低速では','電動機自身のファンも遅くなり、冷えにくくなります。ポンプは低速で負荷が軽いので、問題になりにくい組合せです。'],['してはいけないこと','インバータの出力側に進相コンデンサを付けないこと。充電電流と高調波で、両方を壊すおそれがあります。'],['高効率モータへの更新','効率が上がると滑りが小さくなり、回転速度が少し上がります。ポンプの動力も増えるので、弁や速度の再調整が要ります。始動電流も大きくなる傾向があり、遮断器の見直しも必要です。']]);
const exam = a => a.map(e => `<div class="ex"><h3>${e[0]}</h3><p>${e[1]}</p><details><summary>解き方と答え</summary><div>${e[2].map(x => `<p>${x}</p>`).join('')}<p><b>答え　${e[3]}</b></p></div></details></div>`).join('');
$('mex').innerHTML = exam([
  ['滑りと二次銅損', '4極、50 Hz の三相誘導電動機が滑り 4 % で運転している。二次入力が 16 kW のとき、回転速度、二次銅損、機械出力を求めよ。', ['同期速度 = 120 × 50 ÷ 4 = 1500 min⁻¹', '回転速度 = 1500 × (1 − 0.04) = 1440 min⁻¹', '二次銅損 = 0.04 × 16 = 0.64 kW、機械出力 = 16 − 0.64 = 15.36 kW'], '1440 min⁻¹、0.64 kW、15.36 kW'],
  ['定格電流', '定格出力 15 kW、200 V、効率 90 %、力率 85 % の三相誘導電動機の定格電流は何 A か。', ['入力 = 15 ÷ 0.9 = 16.67 kW', 'I = 16670 ÷ (√3 × 200 × 0.85) = 56.6 A'], '約 56.6 A'],
  ['スターデルタ始動', '全電圧始動で、始動電流が定格の 6 倍、始動トルクが定格の 150 % の電動機がある。スターデルタ始動ではそれぞれいくらか。', ['スター結線では相電圧が 1/√3 になり、相電流も 1/√3。線電流はデルタのときの 1/3', 'トルクは電圧の2乗に比例するので 1/3'], '始動電流は定格の 2 倍、始動トルクは 50 %'],
  ['力率改善', '入力 16.67 kW、力率 85 % の電動機の力率を 95 % にするコンデンサの容量は何 kvar か。', ['tan θ₁ = 0.620、tan θ₂ = 0.329', 'Q = 16.67 × (0.620 − 0.329) = 4.85 kvar'], '約 4.9 kvar']]);

/* ---------- 紹介動画 ---------- */
const CH = [[0.0, "はじめに", "ポンプは、どうやって選べばよいのでしょうか。このシミュレータは、計算から保守まで、渦巻ポンプの選び方をひととおり学べるサイトです。"],
  [11.767, "選定", "最初は、選定のページです。流量や高さ、配管の条件を入力すると、必要な揚程を計算し、条件に合うポンプを探します。設備の例を押すだけでも、試せます。候補を選ぶと、その下に性能曲線と運転点が表示されます。"],
  [33.133, "渦巻ポンプの3D", "次は、3Dで見るポンプです。断面にすると、羽根車から吐出し口へ向かう、水の流れが見えます。分解のスライダーを動かすと、部品が軸に沿って並びます。"],
  [48.167, "水中ポンプの3D", "水中ポンプにも、切り替えられます。モータごと水に沈むので、軸を守る2段のシールと油室が、大切な役割を持ちます。"],
  [60.233, "逆止弁", "続いて、逆止弁のページでは、6つの形式を比べられます。流れを逆向きにすると、弁が閉じて、水の戻りを止めます。閉じるのが遅い弁ほど、水撃が大きくなることも、グラフで確かめられます。"],
  [77.667, "理論", "理論のページは、ベルヌーイの定理とオイラーの式から始まります。羽根の角度を変えると、速度三角形と揚程曲線が、一緒に変わります。"],
  [90.3, "揚程と損失水頭", "揚程と損失水頭のページでは、いまの条件の計算を、一段ずつ追えます。摩擦による損失は、ダルシー・ワイスバッハの式とムーディー線図で求めます。"],
  [104.367, "性能曲線", "性能曲線のページでは、弁の開き具合や回転速度を変えて、運転点の動きを見られます。流量を絞るなら、弁より回転速度を下げるほうが、電力を節約できます。"],
  [120.5, "保守と診断", "最後は、保守と診断です。異常の種類を選ぶと、圧力や電力の値がどう動くかを、正常なときと比べられます。始動と停止の手順や、点検の目安も、まとめています。"],
  [136.1, "使うときの注意", "ポンプの機種は、すべて学習用の架空のものです。実際の選定では、メーカーの資料で確認してください。まずは、設備の例を一つ選んで、動かしてみましょう。"]];
$('chap').innerHTML = CH.map(c => `<button data-t="${c[0]}"><span class="n">${Math.floor(c[0] / 60)}:${String(Math.floor(c[0] % 60)).padStart(2, '0')}</span>${c[1]}</button>`).join('');
$('tran').innerHTML = CH.map(c => `<dt>${c[1]}</dt><dd>${c[2]}</dd>`).join('');
$('chap').onclick = e => { const b = e.target.closest('button'); if (b) { $('mov').currentTime = +b.dataset.t; $('mov').play().catch(() => {}); } };
addEventListener('hashchange', () => { if (cur() !== 'movie') $('mov').pause(); });

/* ---------- ページ切替 ---------- */
const V = ['select', 'pump', 'valve', 'theory', 'head', 'loss', 'curve', 'motor', 'care', 'movie'];
const cur = () => { const h = location.hash.slice(1); return V.includes(h) ? h : 'select'; };
function route(first) {
  const v = cur(); for (const k of V) $('v-' + k).hidden = k !== v;
  for (const a of document.querySelectorAll('nav a')) a.hash.slice(1) === v ? (a.setAttribute('aria-current', 'page'), a.parentNode.scrollLeft = a.offsetLeft - a.parentNode.offsetLeft - 60) : a.removeAttribute('aria-current');
  draw(); if (!first) scrollTo(0, 0); dispatchEvent(new CustomEvent('view', { detail: v }));
}
addEventListener('hashchange', () => route());
let rw = innerWidth; const ro = new ResizeObserver(() => { if (innerWidth !== rw) { rw = innerWidth; draw(); } }); ro.observe(document.documentElement);
function boot(d) { load(d); for (const b of document.querySelectorAll('[data-fields]')) fields(b, b.dataset.fields); sideBtn(); route(true); }
boot(); window.claude?.hot?.ready?.(d => { if (d && d.Q) boot(d); });
window.addEventListener('load', () => dispatchEvent(new CustomEvent('view', { detail: cur() })));
}
