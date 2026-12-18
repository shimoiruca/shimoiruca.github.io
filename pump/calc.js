/* ポンプ選定の計算部。単位は断りがない限り 流量 m³/min、長さ・水頭 m、圧力 kPa。 */
const G = 9.80665;

/* JIS G 3452 配管用炭素鋼鋼管(SGP)の内径 [mm] */
const PIPES = [[25,27.6],[32,35.7],[40,41.6],[50,52.9],[65,67.9],[80,80.7],[100,105.3],[125,130.8],
  [150,155.2],[200,204.7],[250,254.2],[300,304.7],[350,339.8]];
const innerD = a => PIPES.find(p => p[0] === +a)[1] / 1000;

/* 管内面の絶対粗さ [mm](代表値) */
const ROUGH = { new:['鋼管(新しい)',0.05], used:['鋼管(使用中)',0.15], rust:['鋼管(さび)',0.5], pvc:['樹脂・ステンレス',0.0015] };

/* 損失係数 ζ の初期値(画面で変更できる) */
const ZETA0 = { in:0.5, foot:2.0, elb:0.75, gate:0.15, chk:2.0, globe:8.0, out:1.0 };

/* 水の物性。T: ℃ */
const water = T => ({
  rho: 1000 * (1 - (T + 288.9414) / (508929.2 * (T + 68.12963)) * (T - 3.9863) ** 2),
  mu: 2.414e-5 * 10 ** (247.8 / (T + 133.15)),
  pv: 0.61121 * Math.exp((18.678 - T / 234.5) * (T / (257.14 + T)))
});
const patm = z => 101.325 * (1 - 2.25577e-5 * z) ** 5.25588;

/* 管摩擦係数 λ。層流 64/Re、乱流 Colebrook、その間は対数補間の目安 */
function colebrook(Re, rr) {
  let x = -1.8 * Math.log10((rr / 3.7) ** 1.11 + 6.9 / Re);
  for (let i = 0; i < 12; i++) x = -2 * Math.log10(rr / 3.7 + 2.51 * x / Re);
  return 1 / (x * x);
}
function lambda(Re, rr) {
  if (Re <= 0) return 0;
  if (Re < 2300) return 64 / Re;
  if (Re >= 4000) return colebrook(Re, rr);
  const t = Math.log(Re / 2300) / Math.log(4000 / 2300);
  return (64 / 2300) ** (1 - t) * colebrook(4000, rr) ** t;
}

/* 管路1本の損失。Q m³/min, D m, L m, eps mm, K ζの合計 */
function pipeLoss(Q, D, L, eps, K, w) {
  const v = Q / 60 / (Math.PI * D * D / 4), Re = w.rho * v * D / w.mu, rr = eps / 1000 / D;
  const lam = lambda(Re, rr), hv = v * v / (2 * G);
  return { v, Re, rr, lam, hv, hf: lam * L / D * hv, hm: K * hv, K, h: (lam * L / D + K) * hv };
}

/* 管路全体。mod は故障再現や弁操作で加える変更 */
function system(s, Q, mod = {}) {
  const w = water(s.T), z = s.z;
  const Ks = z.in + s.sFoot * z.foot + s.sElb * z.elb + s.sGate * z.gate + (mod.Ks || 0);
  const Kd = s.dElb * z.elb + s.dGate * z.gate + s.dChk * z.chk + s.dGlobe * z.globe + z.out + (mod.Kd || 0);
  const eps = ROUGH[s.mat][1];
  const S = pipeLoss(Q, innerD(s.sD), s.sL, eps, Ks, w);
  const D = pipeLoss(Q, innerD(s.dD) * (mod.shrink || 1), s.dL, mod.eps || eps, Kd, w);
  const ha = s.hd + s.hs, hp = (s.pd - s.ps) * 1000 / (w.rho * G);
  const hatm = (patm(s.alt) + s.ps) * 1000 / (w.rho * G), hpv = w.pv * 1000 / (w.rho * G);
  return { w, S, D, ha, hp, hl: S.h + D.h, H: ha + hp + S.h + D.h, hatm, hpv, npsha: hatm - hpv - s.hs - S.h };
}

/* ---- 学習用の架空ポンプ群(50Hz 基準)。実在製品ではない ---- */
const QS = [.1,.14,.2,.28,.4,.56,.8,1.12,1.6,2.24,3.15,4.5,6.3], HS = [8,10,12.5,16,20,25,32,40,50,63,80];
const ETA = [[.1,47],[.2,56],[.4,63],[.8,69],[1.6,74],[3.15,78],[6.3,81]];
function etaBase(Q) {
  for (let i = 1; i < ETA.length; i++) if (Q <= ETA[i][0] * 1.0001) {
    const [a, ya] = ETA[i-1], [b, yb] = ETA[i];
    return ya + (yb - ya) * Math.log(Q / a) / Math.log(b / a);
  }
  return 81;
}
const nsOf = (n, Q, H) => n * Math.sqrt(Q) / H ** 0.75;
const PUMPS = [];
for (const p of [2, 4]) for (const Q of QS) for (const H of HS) {
  const n = p === 2 ? 2900 : 1450, ns = nsOf(n, Q, H);
  if (ns < 95 || ns > 600 || (p === 2 && Q > 3.2) || (p === 4 && Q < .2)) continue;
  const bore = v => PIPES.reduce((a, b) => Math.abs(b[1] - v) < Math.abs(a[1] - v) ? b : a)[0];
  const d = u => Math.sqrt(4 * Q / 60 / Math.PI / u) * 1000;
  PUMPS.push({ id: `${p}P-${String(Math.round(Q * 100)).padStart(3, '0')}-${H}`, p, Q, H, n, ns,
    eta: (etaBase(Q) - 35 * Math.max(0, (250 - ns) / 250) ** 2) / 100, bs: bore(d(2)), bd: bore(d(3)),
    npsh: (n * Math.sqrt(Q) / 1200) ** (4 / 3) });
}

/* 回転速度比 r(50Hz定格を1)での特性。相似則を使う */
function pumpAt(p, r = 1, f = {}) {
  const s0 = 1.12 + .0004 * p.ns, leak = (f.leak || 0) * p.Q * r, kh = f.kh || 1, kq = f.kq || 1, Qb = p.Q * r * kq;
  const H = Q => kh * p.H * r * r * (s0 - (s0 - 1) * ((Q + leak) / Qb) ** 2);
  const eta = Q => { const q = (Q + leak) / Qb; return Math.max(0, p.eta * (2 * q - q * q) * (f.ke || 1) * (leak ? Q / (Q + leak) : 1)); };
  /* 軸動力は Q→0 でも有限になる形で計算する */
  const P = (Q, rho = 998) => rho * G * (Qb / 60) * H(Q) / (p.eta * (f.ke || 1) * Math.max(.3, 2 - (Q + leak) / Qb)) / 1000;
  const npshr = Q => p.npsh * r * r * (.6 + .4 * (Q / Qb) ** 2);
  return { H, eta, P, npshr, Qb, Hb: p.H * r * r * kh, n: p.n * r, Qmax: Qb * 1.5 - leak, H0: H(0) };
}

/* 運転点: ポンプ揚程 = 管路抵抗 となる流量 */
function operate(hPump, hSys, Qmax) {
  if (hPump(0) <= hSys(0)) return null;
  let a = 0, b = Qmax;
  if (hPump(b) > hSys(b)) return { Q: b, H: hPump(b), over: true };
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2; hPump(m) > hSys(m) ? a = m : b = m; }
  return { Q: a, H: hPump(a) };
}

const MOTORS = [.2,.4,.75,1.5,2.2,3.7,5.5,7.5,11,15,18.5,22,30,37,45,55,75,90,110,132,160,200];
const motorFor = kw => MOTORS.find(m => m >= kw) || null;

/* 1機種の判定 */
function judge(s, p, req) {
  const c = pumpAt(p, s.hz / 50), hs = Q => system(s, Q).H, why = [];
  const hq = c.H(s.Q), op = operate(c.H, hs, c.Qmax);
  if (s.Q > c.Qmax || hq < req.Hreq) why.push('揚程不足');
  if (op) {
    op.ratio = op.Q / c.Qb; op.eta = c.eta(op.Q); op.P = c.P(op.Q, req.sys.w.rho);
    op.npsha = system(s, op.Q).npsha; op.npshr = c.npshr(op.Q);
    if (op.over || op.ratio > 1.2) why.push('過大流量');
    if (c.Qb > 1.7 * s.Q || op.Q > 1.5 * s.Q) why.push('能力が大きすぎる');
    if (op.ratio < .7) why.push('流量が少なすぎる');
    if (op.npsha < op.npshr + s.nm) why.push('NPSH不足');
    op.motor = motorFor(op.P * (1 + s.pm / 100));
  } else why.push('揚水できない');
  return { p, c, op, why, hq, ex: hq - req.Hreq, Pq: c.P(s.Q, req.sys.w.rho) };
}
function select(s) {
  const sys = system(s, s.Q), req = { sys, Hreq: sys.ha + sys.hp + sys.hl * (1 + s.m / 100) };
  const all = PUMPS.map(p => judge(s, p, req));
  const ok = all.filter(a => !a.why.length).sort((a, b) => a.op.P - b.op.P);
  const near = a => Math.abs(Math.log(a.c.Qb / s.Q)) + 1.5 * Math.abs(Math.log(a.c.H(a.c.Qb) / Math.max(1, req.Hreq)));
  const ng = all.filter(a => a.why.length).sort((a, b) => near(a) - near(b));
  return { ...req, ok, ng, all };
}
/* 目標流量にするための回転速度比 */
function speedFor(p, r0, Q, H) {
  let a = .2, b = 1.5;
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2; pumpAt(p, r0 * m).H(Q) < H ? a = m : b = m; }
  return b;
}
if (typeof module !== 'undefined') module.exports = { water, patm, lambda, pipeLoss, system, PUMPS, pumpAt, operate, select, speedFor, ZETA0, nsOf };
