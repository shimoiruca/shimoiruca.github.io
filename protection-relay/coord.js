/* 保護協調の練習: 受電と構内フィーダのOCRを整定し、事故ごとに停電の範囲を採点する */
(() => {
const $ = s => document.querySelector(s), KEY = 'relay-coord', INF = Infinity;
const TAP = [3, 3.5, 4, 4.5, 5, 6], INST = [10, 15, 20, 25, 30, 40, 50, 60, 80], DD = [.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], DL = [0, .3, .6], K = { EI: m => 80 / (m * m - 1), VI: m => 13.5 / (m - 1), NI: m => .14 / (m ** .02 - 1) }, KN = { NI: '反限時（NI）', VI: '強反限時（VI）', EI: '超反限時（EI）' };
/* 動作時間と、限時・瞬時のどちらで動いたか */
const act = (r, I) => { if (!r || !I) return { t: INF }; const i = I * 5 / r.ct, m = i / r.tap, a = m > 1.0001 ? Math.max(.05, K[r.k](m) * r.d / 10) : INF, b = i >= r.inst ? .05 + r.dl : INF; return b <= a ? { t: b, by: 'i' } : { t: a, by: 't' }; };
const UP = { ct: 400, tap: 6, k: 'VI', d: 10, inst: 20, dl: .65 }, COL = { A: '#6cb8ff', B: '#ffe81f', C: '#ff8fd0' }, NM = { A: '変電所', B: '受電', C: '構内' };
/* 場面: [名前, 変電所と受電の電流, 構内フィーダの電流, 時間の条件, 先に切れるべき所, 事故の場所] */
const LV = [
  { n: '1　受電のOCR', B: 75, info: '契約電力500kW（最大の負荷46A）、変圧器の合計500kVA。受電のOCRだけを整定します。', load: { B: 46 }, init: { B: { tap: 3, k: 'VI', d: 1, inst: 15, dl: 0 } }, ans: { B: { tap: 4, k: 'VI', d: 5, inst: 40, dl: 0 } },
    S: [['普段の最大負荷', 46, 0, 1e9, ''], ['変圧器の投入（突入電流）', 437, 0, .1, ''], ['過負荷150%が続く', 69, 0, 300, 'B', 'b'], ['構内の短絡（小さい電流）', 700, 0, 1, 'B', 'b'], ['構内の短絡（大きい電流）', 4000, 0, .4, 'B', 'b']] },
  { n: '2　受電と構内フィーダ', B: 150, C: 50, info: '契約電力1,000kW（最大の負荷92A）。その中の1回線（負荷40A、変圧器500kVA）に、もう1台のOCRが付きました。', load: { B: 92, C: 40 }, init: { B: { tap: 4, k: 'VI', d: 5, inst: 25, dl: 0 }, C: { tap: 6, k: 'VI', d: 1, inst: 40, dl: 0 } }, ans: { B: { tap: 4, k: 'NI', d: 5, inst: 40, dl: .3 }, C: { tap: 5, k: 'VI', d: 3, inst: 60, dl: 0 } },
    S: [['普段の最大負荷', 92, 40, 1e9, ''], ['フィーダの変圧器を投入', 489, 437, .1, ''], ['停電の後、全部を投入', 875, 437, .1, ''], ['フィーダの過負荷150%', 112, 60, 300, 'C', 'c'], ['受電全体の過負荷150%', 138, 40, 300, 'B', 'b'], ['フィーダの短絡（小さい電流）', 950, 900, 1, 'C', 'c'], ['フィーダの短絡（大きい電流）', 4000, 4000, .5, 'C', 'c'], ['母線の短絡（小さい電流）', 1500, 40, 1, 'B', 'b'], ['母線の短絡（大きい電流）', 4000, 0, .4, 'B', 'b']] },
  { n: '3　大きなモータの始動', B: 200, C: 75, info: '契約電力1,500kW（最大の負荷138A）。フィーダの先は高圧モータです。定格53A、始動電流318Aが4秒続きます。回転子が動かないときは、8秒以内に切らないとモータが焼けます。', load: { B: 138, C: 53 }, start: [318, 4], init: { B: { tap: 4.5, k: 'VI', d: 2, inst: 40, dl: .3 }, C: { tap: 5, k: 'EI', d: 3, inst: 30, dl: 0 } }, ans: { B: { tap: 4.5, k: 'NI', d: 9, inst: 30, dl: .3 }, C: { tap: 5, k: 'NI', d: 10, inst: 40, dl: 0 } },
    S: [['普段の最大負荷', 138, 53, 1e9, ''], ['モータの始動（4秒）', 403, 318, 4, ''], ['停電の後、変圧器を投入', 875, 0, .1, ''], ['モータが回らない（拘束）', 403, 318, 8, 'C', 'c'], ['受電全体の過負荷150%', 207, 53, 300, 'B', 'b'], ['フィーダの短絡（小さい電流）', 740, 700, 1, 'C', 'c'], ['フィーダの短絡（大きい電流）', 4000, 4000, .5, 'C', 'c'], ['母線の短絡（小さい電流）', 2000, 53, 1, 'B', 'b'], ['母線の短絡（大きい電流）', 4000, 0, .4, 'B', 'b']] }
];
let lv = 0, set = [], sc = 0, done = false, shown = false, best = {}; try { best = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const ini = () => set = LV.map(l => JSON.parse(JSON.stringify(l.init))); ini();
const rly = q => q === 'A' ? UP : LV[lv][q] ? { ...set[lv][q], ct: LV[lv][q], dl: q === 'C' ? 0 : set[lv][q].dl } : null;
const sec = t => t === INF ? '動作しない' : t < .1 ? '0.05秒' : t < 10 ? t.toFixed(2) + '秒' : t < 600 ? Math.round(t) + '秒' : Math.round(t / 60) + '分';
/* 1つの場面を判定する */
function judge([n, ib, ic, lim, w, at]) {
  const T = { A: act(UP, ib), B: act(rly('B'), ib), C: act(rly('C'), ic) }, by = q => T[q].by === 'i' ? '瞬時' : '限時', first = ['C', 'B', 'A'].reduce((a, q) => T[q].t < T[a].t - 1e-9 ? q : a, 'C'), t0 = T[first].t, open = t0 === INF || (!w && t0 > lim) ? [] : ['C', 'B', 'A'].filter(q => T[q].t <= t0 + .1 + 1e-9); let ok, msg;
  if (!w) { ok = t0 > lim; msg = ok ? (t0 === INF ? 'どのOCRも動作しません。' : `いちばん早い${NM[first]}でも${sec(t0)}なので、動作する前に終わります。`) : `事故ではないのに、${NM[first]}が${sec(t0)}で切ってしまいました。${T[first].by === 'i' ? '瞬時電流が小さすぎます。' : '限時電流か動作時間が小さすぎます。'}`; }
  else {
    const u = w === 'C' ? 'B' : 'A', d = T[u].t - T[w].t; ok = T[w].t <= lim && d >= .3 - 1e-6;
    msg = T[w].t === INF ? `${NM[w]}が動作しません。限時電流が大きすぎます。` : d <= 0 ? `${NM[u]}が${sec(T[u].t)}で${d === 0 ? '同時に' : '先に'}切れました。${u === 'A' ? '近所まで停電する波及事故です。' : '関係のない設備まで止まりました。'}${u === 'B' ? T.B.by === 'i' ? '受電の瞬時に、時間の遅れが必要です。' : '受電の限時の曲線が低すぎます。' : T.B.t > .4 ? '受電が遅すぎます。' : ''}` : d < .3 - 1e-6 ? `${NM[w]}は${sec(T[w].t)}で先に動作しますが、${NM[u]}との差が${d.toFixed(2)}秒しかありません。${d <= .1 ? '遮断器が切り終わる前に、上位も切れます。' : 'ばらつきを考えると不十分です。'}${u === 'B' ? `受電の${by('B')}を遅くします。` : ''}` : T[w].t > lim ? `${NM[w]}が${sec(T[w].t)}で、遅すぎます（${sec(lim)}以内）。${lim >= 8 ? '限時電流か動作時間を下げます。' : T[w].by === 'i' ? '瞬時の遅れが長すぎます。' : '瞬時電流を下げて、すぐ切れるようにします。'}` : `${NM[w]}が${by(w)}要素で、${sec(T[w].t)}で切りました。${T[u].t === INF ? `${NM[u]}は動作しません。` : `${NM[u]}との差は${d < 10 ? d.toFixed(2) + '秒' : '十分'}です。`}`;
  }
  return { n, T, ok, msg, open, at, w, ib, ic };
}
const all = () => LV[lv].S.map(judge);
/* 単線図。停電した範囲は灰色 */
function sld(j) {
  const g = $('#cosld'), W = g.clientWidth; if (!W) return; g.setAttribute('viewBox', `0 0 ${W} 190`); const c = !!LV[lv].C, y = 62, X = c ? [.06, .2, .34, .48, .62, .76, .93] : [.07, .25, .42, .59, .78], x = i => X[i] * W, op = q => j.open.includes(q), on = [true, !op('A'), !op('A') && !op('B'), !op('A') && !op('B') && !op('C')], Y = 'var(--flag)', G = '#5b584a', col = b => b ? Y : G, tx = (s, a, b, f = 'var(--ink)', w = 400) => `<text x="${a}" y="${b}" text-anchor="middle" style="fill:${f};font-weight:${w}">${s}</text>`;
  const ln = (a, b, e) => `<path d="M${a} ${y}H${b}" stroke="${col(e)}" stroke-width="4"/>`, sw = (q, a) => { const o = op(q); return `<rect x="${a - 13}" y="${y - 13}" width="26" height="26" fill="#0d0c07" stroke="${COL[q]}" stroke-width="2.5"/><path d="${o ? `M${a - 8} ${y + 7}L${a + 5} ${y - 9}` : `M${a - 9} ${y}H${a + 9}`}" stroke="${o ? '#ff6a58' : COL[q]}" stroke-width="4"/>` + tx('52', a, y - 22, COL[q], 700) + tx(NM[q], a, y + 34, COL[q]) + (o ? tx('切れた', a, y + 52, '#ff8a7c', 700) : ''); }, box = (a, e, t, u) => `<path d="M${a} ${y}V${y + 34}" stroke="${col(e)}" stroke-width="4"/><rect x="${a - 23}" y="${y + 34}" width="46" height="30" rx="3" fill="${e ? '#3a350c' : '#15140f'}" stroke="${col(e)}" stroke-width="2"/>` + tx(e ? '○' : '停電', a, y + 54, e ? Y : '#ff8a7c', 700) + tx(t, a, y + 82) + (u ? tx(u, a, y + 98) : '');
  let s = ln(x(0), x(1), true) + ln(x(1), x(3), on[1]) + ln(x(3), c ? x(5) : x(4), on[2]) + tx('電源', x(0), y + 24) + `<circle cx="${x(0)}" cy="${y}" r="9" fill="${Y}"/>` + box(x(2), on[1], 'よその', '需要家');
  s += box(x(4), on[2], c ? 'ほかの' : '構内', '設備'); if (c) s += ln(x(5), x(6), on[3]) + box(x(6), on[3], lv === 2 ? 'モータ' : 'フィーダ', lv === 2 ? '' : 'の負荷') + sw('C', x(5)); s += sw('A', x(1)) + sw('B', x(3));
  const fx = j.at === 'c' ? (x(5) + x(6)) / 2 + 6 : j.at === 'b' ? (x(3) + x(4)) / 2 + 2 : 0; if (fx) s += `<path d="M${fx + 5} ${y - 30}L${fx - 6} ${y - 12}H${fx + 5}L${fx - 5} ${y + 5}" fill="none" stroke="#ff5a40" stroke-width="3.5"/>` + tx('事故', fx, y - 38, '#ff8a7c', 700);
  g.innerHTML = s;
}
/* 協調曲線。横軸は高圧側の電流 */
function graph(j) {
  const g = $('#cosvg'), W = g.clientWidth, H = 460; if (!W) return; g.setAttribute('viewBox', `0 0 ${W} ${H}`); const L = 52, R = 14, Tp = 34, Bt = 50, i0 = 30, i1 = 6000, t0 = .03, t1 = 1000, x = i => L + Math.log(i / i0) / Math.log(i1 / i0) * (W - L - R), y = t => Tp + Math.log(t1 / t) / Math.log(t1 / t0) * (H - Tp - Bt), l = LV[lv];
  let s = [50, 100, 500, 1000, 5000].map(v => `<path d="M${x(v)} ${Tp}V${H - Bt}" stroke="var(--line)"/><text x="${x(v)}" y="${H - Bt + 19}" text-anchor="middle">${v.toLocaleString()}</text>`).join('') + [.1, 1, 10, 100, 1000].map(v => `<path d="M${L} ${y(v)}H${W - R}" stroke="var(--line)"/><text x="${L - 7}" y="${y(v) + 5}" text-anchor="end">${v.toLocaleString()}</text>`).join('') + `<text x="${(L + W - R) / 2}" y="${H - 10}" text-anchor="middle">高圧側の電流（A）</text><text x="8" y="20">動作時間（秒）</text>`;
  if (l.start) { const [a, t] = l.start; s += `<path d="M${x(a)} ${y(.05)}V${y(t)}H${x(l.load.C)}V${Tp}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 4"/><text x="${x(l.load.C) + 5}" y="${y(t) + 17}" style="fill:#fff">始動 4秒</text>`; }
  for (const q of ['A', 'B', 'C']) { const r = rly(q); if (!r) continue; let p = '', pen = 0, pt = 0; for (let n = 0; n <= 700; n++) { const I = i0 * (i1 / i0) ** (n / 700), t = act(r, I).t; if (t > t1) { pen = 0; continue; } p += `${pen ? 'L' : 'M'}${x(I).toFixed(1)} ${y(t).toFixed(1)}`; pen = 1; } s += `<path d="${p}" fill="none" stroke="${COL[q]}" stroke-width="${q === 'A' ? 2.5 : 3.5}"${q === 'A' ? ' stroke-dasharray="7 5"' : ''}/>`; const lo = r.tap * r.ct / 5, a = Math.min(x(lo) + 8, W - 70); s += `<text x="${a}" y="${Tp + (q === 'C' ? 16 : q === 'B' ? 34 : 16)}" style="fill:${COL[q]};font-weight:700;paint-order:stroke;stroke:#0a0904;stroke-width:4px">${NM[q]}</text>`; }
  [...new Set(l.S.filter(v => !v[4] && v[3] === .1).flatMap(v => [v[1], v[2]]))].filter(Boolean).forEach(v => { const a = x(v), b = y(.1); s += `<path d="M${a} ${b - 8}l8 14h-16z" fill="#fff"/>`; });
  const mk = (I, t, q) => { if (!I || t > t1) return ''; return `<circle cx="${x(I)}" cy="${y(t)}" r="7" fill="${COL[q]}" stroke="#fff" stroke-width="2"/>`; }; s += `<path d="M${x(Math.max(i0, j.ib))} ${Tp}V${H - Bt}" stroke="#ff8a7c" stroke-width="1.5" stroke-dasharray="4 4"/>` + mk(j.ib, j.T.A.t, 'A') + mk(j.ib, j.T.B.t, 'B') + mk(j.ic, j.T.C.t, 'C'); g.innerHTML = s;
}
const opt = (a, v, f) => a.map(o => `<option value="${o}"${o == v ? ' selected' : ''}>${f(o)}</option>`).join('');
function form() {
  $('#cof').innerHTML = ['B', 'C'].filter(q => LV[lv][q]).map(q => { const r = set[lv][q], ct = LV[lv][q], i = LV[lv].load[q] * 5 / ct; return `<fieldset data-q="${q}" style="border-color:${COL[q]}"><legend style="color:${COL[q]}">${q === 'B' ? '受電のOCR' : '構内フィーダのOCR'}</legend><p class="mut">CT比 ${ct}/5A。最大負荷${LV[lv].load[q]}Aは、2次側で${i.toFixed(2)}Aです。</p><div class="two"><label>限時電流<select data-k="tap">${opt(TAP, r.tap, v => `${v}A（${v * ct / 5}A）`)}</select></label><label>瞬時電流<select data-k="inst">${opt(INST, r.inst, v => `${v}A（${(v * ct / 5).toLocaleString()}A）`)}</select></label></div><div class="two"><label>限時特性<select data-k="k">${opt(Object.keys(KN), r.k, v => KN[v])}</select></label><label>動作時間整定<select data-k="d">${opt(DD, r.d, v => v)}</select></label></div>${q === 'B' ? `<label>瞬時の遅れ<select data-k="dl">${opt(DL, r.dl, v => v ? v + '秒' : 'なし')}</select></label>` : ''}</fieldset>`; }).join('');
}
function draw() {
  const l = LV[lv], J = all(), j = J[sc]; document.querySelectorAll('#colv button').forEach((b, i) => { b.setAttribute('aria-pressed', i === lv); b.textContent = LV[i].n + (best[i] === 100 ? '　◎' : best[i] ? `　${best[i]}点` : ''); }); $('#coi').textContent = l.info;
  $('#cos').innerHTML = J.map((v, i) => `<button data-s="${i}" aria-pressed="${i === sc}" class="${done ? v.ok ? 'ok' : 'ng' : ''}"><b>${done ? v.ok ? '○' : '×' : i + 1}</b><span>${v.n}<small>${v.w ? `${NM[v.w]}だけが切れるべき` : '切れてはいけない'}</small></span></button>`).join('');
  $('#com').className = 'dfv ' + (j.ok ? 'ok' : 'ng'); const off = j.open.includes('A') ? 'よその需要家を含む全体' : j.open.includes('B') ? '構内の全部' : j.open.includes('C') ? 'このフィーダだけ' : 'なし';
  $('#com').innerHTML = `<b>${j.ok ? '○ 良い' : '× 直す'}　${j.n}</b><p>電流 ${j.ib.toLocaleString()}A${LV[lv].C && j.ic && j.ic !== j.ib ? `（フィーダは${j.ic.toLocaleString()}A）` : ''}。${j.msg}</p><p>停電の範囲：${off}</p>`; sld(j); graph(j);
}
const save = p => { if (p > (best[lv] || 0)) best[lv] = p; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch {} };
$('#colv').innerHTML = LV.map((_, i) => `<button data-l="${i}"></button>`).join(''); $('#colv').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; lv = +b.dataset.l; sc = 0; done = shown = false; $('#cor').textContent = ''; form(); draw(); };
$('#cos').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; sc = +b.dataset.s; const j = all()[sc]; if (j.open.length) Snd.play('cbOff'); draw(); if (innerWidth < 861) $('#cosld').scrollIntoView({ block: 'center' }); };
$('#cof').addEventListener('change', e => { const q = e.target.closest('[data-q]')?.dataset.q, k = e.target.dataset.k; if (!q || !k) return; set[lv][q][k] = k === 'k' ? e.target.value : +e.target.value; done = false; $('#cor').textContent = ''; Snd.play('button'); draw(); });
$('#cog').onclick = () => { const J = all(), n = J.filter(v => v.ok).length, p = Math.round(n / J.length * 100); done = true; if (n < J.length) sc = J.findIndex(v => !v.ok); if (!shown) save(p); $('#cor').innerHTML = `<b>${p}点</b>　${J.length}場面のうち${n}場面が良い整定です。${p === 100 ? shown ? 'お手本の整定です。' : 'すべての事故で、必要な所だけが切れます。' : '×の場面を1つずつ選び、理由を読んで直してください。'}`; draw(); if (p === 100) { Snd.play('ok'); window.maru?.(); } else Snd.play('ng'); };
$('#coh').onclick = () => { shown = true; set[lv] = JSON.parse(JSON.stringify(LV[lv].ans)); done = false; $('#cor').textContent = 'お手本を入れました。答えは1つではありません。値を動かして、どこまで変えても大丈夫か確かめてください。点数を残したいときは「最初に戻す」から始めます。'; form(); draw(); };
$('#co0').onclick = () => { shown = done = false; sc = 0; set[lv] = JSON.parse(JSON.stringify(LV[lv].init)); $('#cor').textContent = ''; form(); draw(); };
new ResizeObserver(() => { if (!$('#co').hidden) draw(); }).observe($('#co')); form();
window.CoordPage = { show: () => draw(), LV, all, set: (l, s) => { lv = l; set[l] = s; form(); } };
})();
