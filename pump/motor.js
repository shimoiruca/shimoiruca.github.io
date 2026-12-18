/* ポンプを回す三相かご形誘導電動機の計算。単位法(基準: 定格電圧・定格電流)で、
   代表的な効率・力率・滑り・始動電流倍率から等価回路の定数を逆算する学習用モデル。 */
/* [出力 kW, 効率 %, 力率, 定格滑り] 代表値 */
const IM = [[.2,66,.64,.065],[.4,73,.68,.06],[.75,82.5,.73,.05],[1.5,85.3,.78,.045],[2.2,86.7,.80,.04],[3.7,88.5,.82,.037],[5.5,89.6,.83,.033],[7.5,90.4,.84,.03],[11,91.4,.85,.027],[15,92.1,.86,.025],[22,93,.86,.022],[37,93.9,.87,.018],[55,94.6,.87,.015],[110,95.4,.88,.012],[200,96,.89,.01]];
function imRated(kw) {
  let i = 1; while (i < IM.length - 1 && IM[i][0] < kw) i++;
  const a = IM[i-1], b = IM[i], t = Math.max(0, Math.min(1, Math.log(kw / a[0]) / Math.log(b[0] / a[0])));
  return { kw, eta: (a[1] + (b[1] - a[1]) * t) / 100, pf: a[2] + (b[2] - a[2]) * t, sn: a[3] + (b[3] - a[3]) * t };
}
/* V: 線間電圧, f: Hz, p: 極数, k: 始動電流倍率 */
function makeIM(kw, V, f, p, k) {
  const r = imRated(kw), In = kw * 1000 / (Math.sqrt(3) * V * r.eta * r.pf), Po = r.eta * r.pf, L = r.pf - Po;
  /* 小形ほど抵抗分が大きく、始動電流の倍率は上がりにくい。深溝効果は大形ほど強い */
  const lg = Math.log10(kw), sm = Math.max(0, Math.min(1, .75 - lg * .5)), deep = Math.max(0, Math.min(1.2, lg * .7)), mech = (.15 + .05 * sm) * L, g0 = (.25 + .12 * sm) * L; k = Math.min(k, 5.6 + 1.8 * Math.max(-.6, lg));
  const Pag = (Po + mech) / (1 - r.sn), sin = Math.sqrt(1 - r.pf ** 2);
  let R1 = .02, R2 = .02, X = .15, b0 = .4;
  for (let i = 0; i < 60; i++) {
    const ks = Math.max(2, k - b0 * .9), Xs = Math.sqrt(Math.max(1e-4, 1 / ks ** 2 - (R1 + (1 + deep) * R2) ** 2)); X = Xs * 1.35;
    const B = 2 * R1 - 1 / Pag, q = (-B + Math.sqrt(Math.max(0, B * B - 4 * (R1 * R1 + X * X)))) / 2;
    R2 = q * r.sn; const I2 = Pag / q; R1 = Math.max(.002, (r.pf - g0 - Pag) / I2); b0 = Math.max(.12, sin - I2 * X);
  }
  return { ...r, V, f, p, k, deep, In, R1, R2, X, b0, g0, mech, ns: 120 * f / p, Tn: (Po + mech) / (1 - r.sn), Sb: Math.sqrt(3) * V * In / 1000 };
}
/* 滑り s での状態。v: 電圧比, u: 周波数比 */
function imAt(m, s, v = 1, u = 1) {
  s = Math.max(1e-6, s);
  const a = Math.max(0, Math.min(1, s * u - m.sn)), R2 = m.R2 * (1 + m.deep * a), X = m.X * (1 - .26 * a) * u, r = R2 / s, z = (m.R1 + r) ** 2 + X * X, i2 = v * v / z, fl = v / u;
  const P = i2 * (m.R1 + r) + m.g0 * v * v, Q = i2 * X + v * m.b0 * fl * (1 + .6 * Math.max(0, fl * fl - 1)), Pag = i2 * r, I = Math.hypot(P, Q) / v;
  return { I, P, Q, pf: P / Math.hypot(P, Q), T: Pag / u, Pm: Pag * (1 - s) - m.mech * (u * (1 - s)) ** 3, s };
}
/* 負荷トルク TL(w)(w は同期速度1とする角速度)とつり合う滑り。つり合わなければ null */
function imLoad(m, TL, v = 1, u = 1) {
  let sm = .02, tm = 0; for (let s = .004; s <= 1; s *= 1.06) { const t = imAt(m, s, v, u).T; if (t > tm) { tm = t; sm = s; } }
  const g = s => imAt(m, s, v, u).T - TL(u * (1 - s)); if (g(sm) < 0) return null;
  let a = 1e-6, b = sm; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; g(c) < 0 ? a = c : b = c; }
  return { ...imAt(m, b, v, u), Tmax: tm };
}
/* ポンプの軸動力 kW(回転速度 nr のとき)を負荷トルクの関数に直す。機械損も含む */
const pumpLoad = (m, kw, nr) => { const wr = nr / m.ns, c = kw / m.Sb / wr ** 3, mh = m.mech; return w => (c + mh) * Math.max(0, w) ** 2 + .12 * m.Tn * Math.max(0, 1 - w / .08); };
/* リアクトル始動: 停止時の端子電圧が tap 倍になる直列リアクタンス(単位法) */
function reactorFor(m, tap) {
  const x = imAt(m, 1); let a = 0, b = 2; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; 1 / Math.hypot(1 + c * x.Q, c * x.P) > tap ? a = c : b = c; } return b;
}
/* 直列リアクタンス xr を入れたときの端子電圧比 */
const behindX = (m, s, xr) => { const x = imAt(m, s); return 1 / Math.hypot(1 + xr * x.Q, xr * x.P); };
/* 始動の時間変化。rea リアクトル, kon コンドルファ(始動補償器), method: dol 直入れ, sd スターデルタ, soft ソフトスタータ, inv インバータ */
function imStart(m, method, TL, o) {
  const H = .16 + .035 * Math.log(m.kw + 1), dt = .001, out = [], T = o.time, V = o.v ?? 1; const tap = o.tap ?? .65, xr = method === 'rea' ? reactorFor(m, tap) : 0; let w = 0, t = 0, sw = null, peak = 0, done = null, i2t = 0, peak2 = 0;
  const end = method === 'dol' ? 1 : T + 1;
  const lim = Math.max(end * 4, 8); let next = 0, tEnd = lim;
  while (t < tEnd) {
    let v = V, u = 1, ki = 1, on = true;
    if (method === 'sd') { if (t < T) { v = V / Math.sqrt(3); ki = 1 / Math.sqrt(3); } else { sw ??= { t, w }; if (t < T + .05) on = false; } }
    if (method === 'rea' || method === 'kon') { if (t < T) { v = V * (method === 'kon' ? tap : behindX(m, Math.max(1e-4, 1 - w), xr)); if (method === 'kon') ki = tap; } else sw ??= { t, w }; }
    if (method === 'soft') v = V * Math.min(1, .4 + .6 * t / T);
    if (method === 'inv') { u = Math.max(.03, Math.min(1, t / T)); v = V * Math.min(1, u + .03 * (1 - u)); }
    const s = 1 - w / u; let x = on ? imAt(m, Math.max(1e-4, s), v, u) : { I: 0, T: 0 };
    if (method === 'inv') for (let i = 0; i < 6 && x.I > 1.5; i++) x = imAt(m, Math.max(1e-4, s), v *= 1.5 / x.I * .99, u); /* 電流制限 150 % */
    const I = x.I * ki, Tm = (s < 0 ? 0 : x.T) * 1;
    peak = Math.max(peak, I); if (sw && on) peak2 = Math.max(peak2, I); i2t += I * I * dt;
    if (t >= next) { out.push([t, I, w, Tm, TL(w)]); next += Math.max(.004, tEnd / 900); }
    const net = Tm - TL(w); w = Math.max(0, w + net / (2 * H) * dt); t += dt;
    if (done === null && w > 1 - m.sn * 2.2 && (!/sd|rea|kon/.test(method) || (sw && on)) && (method !== 'inv' || u >= 1) && (method !== 'soft' || v >= V)) { done = t; tEnd = Math.min(lim, t + Math.max(.4, t * .25)); }
  }
  return { out, peak, peak2, sw, done, i2t, w, tEnd: out[out.length - 1][0] };
}
if (typeof module !== 'undefined') module.exports = { makeIM, imAt, imLoad, pumpLoad, imStart, reactorFor };
