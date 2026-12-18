// 運転の物理: 各軸の加減速、荷の振れ(長さの変わる振り子)、着床・衝突、安全装置、お手本運転
window.Sim = class Sim {
  constructor(def, world) { this.def = def; this.W = world; this.opt = { anti: true, wind: 0 }; this.P = new THREE.Vector3(); this.prev = new THREE.Vector3(); this.onmsg = () => { }; this.reset(); }
  reset() {
    const d = this.def, [x, z, y] = d.start, ax = p => ({ p, v: 0 });
    this.x = ax(x); this.z = ax(z); this.y = ax(y); this.aux = ax(0);
    Object.assign(this, { thx: 0, thz: 0, wx: 0, wz: 0, rest: null, load: false, slack: 0, hits: 0, hardHits: 0, maxSwing: 0, swing: 0, t: 0, clock: 0, started: false, ended: false, estop: false, prog: 0, lift: null, jOK: 0, jN: 0, cool: 0, kW: 0, warnT: 0, actT: 0, limit: '' });
    d.reset(this, this.W); this.P.set(x, y, z); this.prev.copy(this.P);
    d.tick(this, .001, this.W);
  }
  say(m, bad) { this.onmsg(m, bad); }
  warn(m) { if (this.clock > this.warnT) { this.warnT = this.clock + 2.5; this.onmsg(m, 1); } }
  done(a, n) { this.prog = a / n; }
  // 荷を取る。荷は動かさず、つり具を荷の中心へ寄せる
  grab(x, z, baseY) {
    this.load = true; const b = this.def.box(this); this.rest = { top: baseY, x, z }; this.lift = { y: baseY + b.off, t: 0, ok: false };
    this.P.x = x; this.P.z = z; this.jN++;
  }
  axis(a, c, ref, dt, vmax, anti = 0, tau = .45) {
    let v = ref * vmax; const acc = c.a * (this.estop ? 2 : 1);
    const room = v > 0 ? c.max - a.p : a.p - c.min, cap = Math.sqrt(2 * acc * .7 * Math.max(0, room - .02)); // 端に近づくと自動で減速
    if (Math.abs(v) > cap) { v = Math.sign(v) * cap; if (room < .3) this.limit = `${c.n}の端です。リミットスイッチが働きました`; }
    let q = (v - a.v) / tau + anti; q = Math.max(-acc, Math.min(acc, q)); a.v += q * dt; a.p += a.v * dt;
    if (a.p < c.min) { a.p = c.min; a.v = Math.max(0, a.v); } if (a.p > c.max) { a.p = c.max; a.v = Math.min(0, a.v); }
    return q;
  }
  step(dt, n) {
    const d = this.def, g = 9.81; this.clock += dt; this.limit = '';
    if (!this.ended && (n.x || n.z || n.y || n.aux)) this.started = true;
    if (this.started && !this.ended) this.t += dt;
    if (this.estop) n = { x: 0, z: 0, y: 0, aux: 0 };
    const m = d.mass(this), tot = m + d.hookMass, L = Math.max(1, d.top - this.y.p), k = this.opt.anti ? 1.5 * Math.sqrt(g / L) : 0, tau = this.opt.anti && !this.rest ? Math.max(.8, 1.1 / Math.sqrt(g / L)) : .45;
    let ry = n.y; if (ry < 0 && this.slack > .35) { ry = 0; if (n.y) this.limit = 'ロープのゆるみを検出。巻下げを止めました'; }
    const ax = this.axis(this.x, d.x, n.x, dt, d.x.v, this.rest ? 0 : k * this.wx * L, tau), az = this.axis(this.z, d.z, n.z, dt, d.z.v, this.rest ? 0 : k * this.wz * L, tau);
    const vm = m > 0 && !this.rest ? d.y.v : d.y.v0, ay = this.axis(this.y, d.y, ry, dt, this.rest && ry > 0 ? d.y.v * .6 : vm);
    if (d.aux) { let r = n.aux; if (d.auxLimit) r = d.auxLimit(this, r); this.axis(this.aux, d.aux, r, dt, d.aux.v); }
    // 電動機の出力 = 荷重×速度/効率(巻上)、荷重×速度×効率(巻下=回生)
    const F = (this.rest ? d.hookMass * .3 : tot) * (g + ay), pw = F * this.y.v; this.kW = pw > 0 ? pw / d.eta : pw * d.eta;

    const b = d.box(this), obs = d.obs(this, this.W), P = this.P, pr = this.prev; pr.copy(P);
    const over = (o, x, z) => x + b.hw > o.x0 && x - b.hw < o.x1 && z + b.hd > o.z0 && z - b.hd < o.z1;
    if (this.rest) {
      const r = this.rest, y = r.top + b.off;
      if (r.ref) { const o = obs.find(q => q.soft); if (o) r.top = o.top; }
      this.slack = y - this.y.p;
      if (this.slack < -.01) { this.rest = null; this.slack = 0; this.thx = Math.asin(Math.max(-.9, Math.min(.9, (P.x - this.x.p) / L))); this.thz = Math.asin(Math.max(-.9, Math.min(.9, (P.z - this.z.p) / L))); this.wx = this.wz = 0; }
      else { const lim = 1.2; P.x = Math.max(this.x.p - lim, Math.min(this.x.p + lim, P.x)); P.z = Math.max(this.z.p - lim, Math.min(this.z.p + lim, P.z)); P.y = y; this.thx = this.thz = 0; }
    }
    if (!this.rest) {
      const w = this.opt.wind && d.wind ? this.opt.wind * (1 + .25 * Math.sin(this.clock * .7) + .15 * Math.sin(this.clock * 1.9)) : 0, aw = .5 * 1.2 * d.area * w * w / (tot * 1000) || 0;
      const sw = (th, om, a, f) => -(g / L) * Math.sin(th) - (a * Math.cos(th) - f) / L - (2 * -this.y.v / L + .07) * om;
      const t0 = this.thx, t1 = this.thz;
      this.wx += sw(this.thx, this.wx, ax, aw * .8) * dt; this.wz += sw(this.thz, this.wz, az, aw * .6) * dt; this.thx += this.wx * dt; this.thz += this.wz * dt;
      P.set(this.x.p + L * Math.sin(this.thx), d.top - L * Math.cos(this.thx) * Math.cos(this.thz), this.z.p + L * Math.sin(this.thz));
      let top = -9, hit = null, land = null;
      const bot = P.y - b.off, pb = pr.y - b.off; obs.push({ x0: -300, x1: 5, z0: -300, z1: 300, top: 0 });
      for (const o of obs) if (bot < o.top && over(o, P.x, P.z)) { if (over(o, pr.x, pr.z) && pb >= o.top - .3) { if (o.top > top) { top = o.top; land = o; } } else hit = o; }
      if (hit) {
        const sp = Math.hypot(this.wx * L + this.x.v, this.wz * L + this.z.v); if (this.clock > this.cool) { this.cool = this.clock + 1.5; if (sp > .08) { this.hits++; this.say('つり荷(つり具)が接触しました', 1); this.bump = 1; } }
        P.copy(pr); this.thx = Math.asin(Math.max(-.8, Math.min(.8, (P.x - this.x.p) / L))); this.thz = Math.asin(Math.max(-.8, Math.min(.8, (P.z - this.z.p) / L))); this.wx *= -.2; this.wz *= -.2; this.x.v *= .9; this.z.v *= .9; if (this.y.v < 0) { this.y.p -= this.y.v * dt; this.y.v = 0; }
      } else if (land) {
        if (-this.y.v > d.hard) { this.hardHits++; this.say(`着床が速すぎます(${(-this.y.v * 60).toFixed(0)} m/min)`, 1); this.bump = 1; }
        this.rest = { top, ref: land.soft, soft: land.soft }; P.y = top + b.off; this.slack = Math.max(0, P.y - this.y.p); this.wx = this.wz = 0; this.y.v *= .3;
      }
    }
    this.swing = this.rest ? 0 : Math.hypot(P.x - this.x.p, P.z - this.z.p); if (this.started && !this.ended) this.maxSwing = Math.max(this.maxSwing, this.swing);
    // 地切り確認: 荷が浮いてから0.6 m以内で1秒止まったか
    if (d.jikiri && this.load && this.lift && !this.lift.ok && !this.rest) { const h = this.y.p - this.lift.y; if (h < .6) { this.lift.t = Math.abs(this.y.v) < .02 ? this.lift.t + dt : 0; if (this.lift.t > .8) { this.lift.ok = true; this.jOK++; this.say('地切り確認 よし。荷の安定を確かめました'); } } else { this.lift.ok = true; this.say('地切りで止まらずに巻き上げました', 1); } }
    d.tick(this, dt, this.W);
    if (!this.ended && !d.goal(this)) { this.ended = true; this.prog = 1; this.onend && this.onend(); }
  }
  score() {
    const d = this.def, pen = [['荷の接触', this.hits * 10], ['強い着床', this.hardHits * 8], ['最大の振れ', Math.max(0, Math.round((this.maxSwing - (d.wind ? 2.6 : .75)) * 12))], ['こぼれ', Math.round(d.penalty ? d.penalty(this) : 0)], ['地切りの停止なし', d.jikiri ? (this.jN - this.jOK) * 5 : 0]].filter(p => p[1] > 0);
    return { pen, pt: Math.max(0, 100 - pen.reduce((a, p) => a + p[1], 0)) };
  }
  // お手本運転。つり上げ→水平移動→停止→巻下げ→操作、の順に進む
  pilot() {
    const d = this.def, G = d.goal(this), o = { x: 0, z: 0, y: 0, aux: 0 }; if (!G) return o;
    const om = Math.sqrt(9.81 / Math.max(1, d.top - this.y.p));
    const drive = (e, c, vm = c.v, lim = 1) => { const v = Math.sign(e) * Math.min(vm * lim, Math.sqrt(1.1 * c.a * Math.abs(e)), Math.abs(e) * (c === d.y ? .9 : .32 * om)); return Math.abs(e) < .012 ? 0 : v / vm; };
    const w = d.wind ? this.opt.wind : 0, aw = .6 * (d.area || 0) * w * w / ((d.mass(this) + d.hookMass) * 1000) / 9.81 * Math.max(1, d.top - this.y.p); this.mx = aw * .8; this.mz = aw * .6; // 風による平均の流れを見込む
    const ex = G.x - this.x.p - this.mx, ez = G.z - this.z.p - this.mz, far = Math.hypot(ex, ez), vm = this.load || d.mass(this) ? d.y.v : d.y.v0;
    const near = far < (d.wind ? G.noact ? .9 : .28 : .12) && Math.hypot(this.P.x - this.x.p - this.mx, this.P.z - this.z.p - this.mz) < (d.wind ? G.noact ? .9 : .28 : .12) && Math.abs(this.x.v) + Math.abs(this.z.v) < (d.wind ? G.noact ? .6 : .16 : .06);
    const yy = this.y.p;
    if (this.load && d.jikiri && this.lift && !this.lift.ok) { o.y = drive(this.lift.y + .32 - yy, d.y, vm, .4); if (this.rest) o.y = .4; return o; }
    if (this.hold && far > 1) this.hold = false;
    if (this.rest && G.act && Math.hypot(this.P.x - G.x, this.P.z - G.z) > .42) { this.hold = false; this.redo = true; } else if (this.redo && yy > G.y + 2) this.redo = false;
    if (this.redo) { o.y = .6; return o; } if (near) this.hold = true;
    if (!this.hold) { const up = yy > G.safe - 1.2 && !this.rest; o.y = drive(G.safe + .15 - yy, d.y, vm); if (yy > G.safe) o.y = Math.min(o.y, 0); if (up) { o.x = drive(ex, d.x); o.z = drive(ez, d.z); } if (yy < G.safe - 1.2 || this.rest) o.y = 1; }
    else {
      const e = G.y - .12 - yy; o.x = this.rest ? 0 : drive(ex, d.x); o.z = this.rest ? 0 : drive(ez, d.z);
      const slow = e < 0 && e > (d.id === 'gantry' ? -6.5 : d.wind ? -4.5 : -1.6) ? Math.min(1, d.hard * .6 / vm) : 1; o.y = G.noact && G.y === G.safe ? drive(G.y - yy, d.y, vm) : drive(e, d.y, vm, slow); if (this.rest && !G.noact) o.y = this.slack < .08 ? -.1 : 0;
      if (this.rest && G.aux === 0 && this.aux.p > .02) o.y = this.slack < .25 ? -.2 : 0;
      if (G.act && this.clock > this.actT && (this.rest || (!this.load && Math.abs(G.y - yy) < .14)) && Math.abs(this.y.v) < .12) { this.actT = this.clock + .8; d.act(this); if (this.load !== this._l) { this._l = this.load; this.hold = false; } }
    }
    if (G.aux != null && d.aux) { const e = G.aux - this.aux.p; o.aux = G.aux === 0 && d.id === 'ladle' && this.aux.p > 0 ? -1 : Math.abs(e) < .005 ? 0 : d.id === 'ladle' ? (this.hold && Math.abs(yy - G.y) < .4 ? 1 : 0) : Math.sign(e); }
    return o;
  }
};
