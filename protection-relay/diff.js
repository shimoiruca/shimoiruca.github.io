/* 比率差動リレー87: 3D（循環電流方式）、比率特性、波形、CT回路の故障探し。電流は定格の倍数で計算する */
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const PICK = .3, INR = .4;
const SC = {
  normal: { n: '平常運転', I: 1, r: [.2, 1.5], e: 3, x: '入った電流が、そのまま出ていきます。2つのCTの2次電流は輪の中を回るだけで、真ん中の動作コイルには流れません。' },
  ext: { n: '外で短絡', I: 8, r: [2, 12], e: 5, x: '保護区間の外の事故です。大きな電流が通り抜けますが、入口と出口で同じなので、動いてはいけない場面です。' },
  sat: { n: '外で短絡＋CTの誤差大', I: 8, r: [2, 12], e: 20, x: '事故電流でCTの鉄心が飽和し、出口側の2次電流が小さく出ました。区間の中は正常なのに、見かけの差電流が流れます。' },
  int: { n: '中で短絡', I: 6, r: [1, 10], x: '保護区間の中の事故です。両側から事故点へ電流が流れ込むので、2つのCTの電流が合わさって動作コイルに流れます。' },
  light: { n: '中で軽い短絡', I: 1, r: [.2, 1.5], x: '巻線の一部だけが短絡した、始まりかけの事故です。差は定格の0.5倍しかありません。比率を大きくしすぎると見逃します。' },
  inrush: { n: '変圧器の電源投入', I: 5, r: [1, 8], x: '電源を入れた瞬間、鉄心を磁化する大きな電流が片側だけに流れます。事故ではないのに、差電流はとても大きくなります。' },
  pol: { n: 'CTの極性まちがい', I: .6, r: [.05, 1.5], x: '出口側CTの2次線を逆につないだ状態です。打ち消し合うはずの電流が足し算になり、負荷電流の2倍が差電流として流れます。' },
};
const st = { k: 'normal', eq: 'gen', I: 1, e: 3, sl: 30, ratio: true, h2: true, t: 0, trip: false };
function calc(o = st) {
  let a = o.I, b = -o.I, h = 0;
  if (o.k === 'normal' || o.k === 'ext' || o.k === 'sat') b = -o.I * (1 - o.e / 100); else if (o.k === 'int') b = o.I * .6; else if (o.k === 'light') a = o.I + .5; else if (o.k === 'inrush') { b = 0; h = INR; } else if (o.k === 'pol') b = o.I;
  const d = Math.abs(a + b), r = (Math.abs(a) + Math.abs(b)) / 2, th = o.ratio ? Math.max(PICK, o.sl / 100 * r) : PICK, blk = h > .15 && o.h2, over = d > th;
  return { a, b, d, r, th, h, blk, over, trip: over && !blk, should: o.k === 'int' || o.k === 'light' };
}
const f2 = v => v < 9.95 ? v.toFixed(2) : v.toFixed(1);
function verdict(c) {
  const t = st.k;
  if (c.trip && c.should) return ['ok', '動作して遮断', `差電流${f2(c.d)}倍が、動作に必要な${f2(c.th)}倍を超えました。両側の遮断器を切り、86にも指令を出します。`];
  if (!c.trip && c.should) return ['ng', '事故なのに動かない', `差電流${f2(c.d)}倍が、動作に必要な${f2(c.th)}倍に届きません。比率を下げるか、機械的な検出器（変圧器の衝撃圧力継電器など）と組み合わせて補います。`];
  if (c.trip) return ['ng', '誤動作', t === 'pol' ? `正常な負荷電流だけで差電流が${f2(c.d)}倍になり、遮断器が切れてしまいました。負荷が軽いうちは動かないので、発見が遅れることもあります。` : t === 'inrush' ? '電源を入れるたびに切れてしまい、変圧器を使えません。「第2高調波で止める」を入れてください。' : st.ratio ? `見かけの差電流${f2(c.d)}倍が、必要な${f2(c.th)}倍を超えました。比率を上げると止まります。` : `差が${PICK}倍を超えたら動く、という単純な決め方では、CTの誤差だけで切れてしまいます。「比率あり」にして比べてください。`];
  if (c.blk) return ['ok', '動かない（正しい）', '差電流は大きいですが、第2高調波を40%含むため「電源投入だ」と見分け、動作を止めています。判定の目安は15%程度です。'];
  return ['ok', '動かない（正しい）', t === 'pol' ? '負荷が軽いので、まだ動きません。電流を増やすと誤動作します。接続の間違いは、差電流の測定で見つけます。' : c.d > PICK ? `差電流${f2(c.d)}倍は0.3倍を超えていますが、通り抜ける電流も大きいので、必要な差が${f2(c.th)}倍まで上がっています。これが「比率」の働きです。` : `差電流は${f2(c.d)}倍。動作に必要な${f2(c.th)}倍より小さいので動きません。`];
}
/* ---------------- 特性グラフ ---------------- */
const N = (x, y, n) => `<circle cx="${x}" cy="${y}" r="10" fill="#0a0904" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${y + 4.5}" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:13px">${n}</text>`;
function graph(c) {
  const X = v => 52 + v / 12 * 390, Y = v => 290 - v / 6 * 262, k = st.sl / 100, kx = PICK / k, e = st.ratio ? Math.min(12, 6 / k) : 12, top = st.ratio ? k * 12 : PICK, line = st.ratio ? `M${X(0)} ${Y(PICK)}H${X(Math.min(12, kx))}L${X(e)} ${Y(Math.min(6, k * e))}` : `M${X(0)} ${Y(PICK)}H${X(12)}`, px = X(Math.min(12, c.r)), py = Y(Math.min(6, c.d)), out = c.d > 6;
  const col = c.trip ? '#ff6a3a' : '#5ff0a0', dots = ['normal', 'ext', 'sat', 'int', 'light', 'inrush', 'pol'].filter(q => q !== st.k && (q !== 'inrush' || st.eq === 'tr')).map(q => { const z = calc({ ...st, k: q, I: SC[q].I, e: SC[q].e }); return `<circle cx="${X(Math.min(12, z.r))}" cy="${Y(Math.min(6, z.d))}" r="4" fill="none" stroke="#a5a28e" stroke-width="1.5"/>`; }).join('');
  $('#dfg').innerHTML = `${[0, 2, 4, 6].map(v => `<path d="M52 ${Y(v)}H442" stroke="#35311a"/><text x="44" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('')}${[0, 3, 6, 9, 12].map(v => `<path d="M${X(v)} 28V290" stroke="#35311a"/><text x="${X(v)}" y="309" text-anchor="middle">${v}</text>`).join('')}
  <path d="${line}V28H52Z" fill="#ffe81f" opacity=".13"/><path d="${line}" fill="none" stroke="#ffe81f" stroke-width="3" style="filter:drop-shadow(0 0 4px #ffe81f)"/><text x="66" y="50" style="font-weight:700;fill:#ffe81f">動作する範囲</text><text x="430" y="${st.ratio ? 280 : 272}" text-anchor="end">動作しない範囲</text>
  ${dots}<path d="M${px} 290V${py}H52" fill="none" stroke="${col}" stroke-dasharray="3 4"/><circle cx="${px}" cy="${py}" r="8" fill="${col}" stroke="#000" stroke-width="2"/>${out ? `<path d="M${px - 7} ${py - 11}l7-10 7 10z" fill="${col}"/><text x="${px + 14}" y="${py - 6}">実際は${f2(c.d)}倍</text>` : ''}
  <text x="442" y="328" text-anchor="end">抑制電流（通り抜ける電流の大きさ・倍）</text><text x="8" y="18">差電流（倍）</text>${N(130, 322, 1)}${N(112, 13, 2)}${N(X(.35), Y(PICK) - 17, 3)}${st.ratio ? N(X(Math.min(10, e * .85)) - 12, Y(Math.min(6, e * .85 * k, 10 * k)) - 18, 4) : ''}${out ? '' : N(px + 20, Math.min(276, Math.max(40, (py + Y(Math.min(6, c.th))) / 2)), 5)}`;
}
/* ---------------- 波形 ---------------- */
function waves(c) {
  const N = 180, w = [[], [], []], half = Math.max(Math.abs(c.a), Math.abs(c.b), .001);
  for (let i = 0; i <= N; i++) { const t = i / N * 6 * Math.PI, s = Math.sin(t); let a = c.a * s, b = c.b * s; if (st.k === 'inrush') a = c.a * Math.max(0, Math.sin(t) - .25) / .75 * (1 - i / N * .25); if (st.k === 'sat') { const q = Math.abs(((t / Math.PI) % 1)); b = -c.a * s * (q > .55 ? Math.max(0, 1 - (q - .55) / .12) : 1); } w[0].push(a); w[1].push(b); w[2].push(a + b); }
  const nm = ['入口の電流 i₁', '出口の電流 i₂', '差電流 i₁＋i₂'], cl = ['#ffe81f', '#58aefc', c.trip ? '#ff6a3a' : '#5ff0a0'];
  $('#dfw').innerHTML = w.map((p, j) => { const y = 62 + j * 102; return `<text x="12" y="${y - 36}" style="font-weight:700;fill:${cl[j]}">${nm[j]}</text><path d="M12 ${y}H448" stroke="#4a4521"/><path d="${p.map((v, i) => `${i ? 'L' : 'M'}${(12 + i / N * 436).toFixed(1)} ${(y - v / Math.max(half, ...w[2].map(Math.abs)) * 34).toFixed(1)}`).join('')}" fill="none" stroke="${cl[j]}" stroke-width="2.6" style="filter:drop-shadow(0 0 3px ${cl[j]})"/>`; }).join('');
  $('#dfwx').textContent = { inrush: '片側だけに寄ったとがった波形です。このゆがみに第2高調波が多く含まれるので、事故の電流と見分けられます。', sat: 'CTが飽和すると、波形の後ろ側が欠けます。欠けた分が見かけの差電流です。', int: '2つの波形の向きがそろい、差電流は足し算で大きくなります。', pol: '本来は逆向きになるはずの2つの波形が、同じ向きになっています。' }[st.k] || '2つの波形は大きさがほぼ同じで向きが逆なので、足すと打ち消し合います。';
}
/* ---------------- 3D ---------------- */
let V = null, run = false;
function build() {
  const { M, std, box, cyl, rbox, tube, winding, kit, at, envScene } = window.RK, TH = THREE, stage = $('#dfs'); let r; try { r = new TH.WebGLRenderer({ antialias: true, alpha: true }); } catch { $('#dfwait').textContent = 'この端末では3D表示を利用できません。グラフと波形はそのまま使えます。'; return; }
  $('#dfwait').remove(); r.outputEncoding = TH.sRGBEncoding; r.toneMapping = TH.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setPixelRatio(Math.min(devicePixelRatio, 2)); stage.prepend(r.domElement);
  const sc = new TH.Scene(), cam = new TH.PerspectiveCamera(32, 1, .5, 200); sc.environment = new TH.PMREMGenerator(r).fromScene(envScene(), .03).texture; const sun = new TH.DirectionalLight(0xfff4e2, 1.4); sun.position.set(-6, 12, 16); sc.add(sun);
  const k = kit(), root = k.root, no = [0, 0, 0], add = (...o) => { const p = k.part('p' + k.parts.length, '', '', no, ...o.flat(3)); return p.g; }, y0 = 2.6; sc.add(root); const an = [];
  const fl = (p, o) => { const f = k.flow(p.map(q => ['', ...q]), o); f.rebuild(); return f; };
  /* 1次側の導体と遮断器 */
  add([[-12.6, -10.3], [-8.3, -3.2], [3.2, 8.3], [10.3, 12.6]].map(([a, b]) => cyl(.17, b - a, M.copper, (a + b) / 2, y0, 0, 'x')));
  const zone = box(14.4, 6.6, 4.6, new TH.MeshBasicMaterial({ color: 0xffe81f, transparent: true, opacity: .045, depthWrite: false }), 0, 2.9, 0), ed = new TH.LineSegments(new TH.EdgesGeometry(zone.geometry), new TH.LineBasicMaterial({ color: 0xffe81f, transparent: true, opacity: .55 })); ed.position.copy(zone.position); root.add(zone, ed);
  const cbs = [-9.3, 9.3].map(x => { const a = at(new TH.Group(), x - 1, y0, 0); a.add(box(2, .22, .5, M.copper, 1, 0, 0)); add(box(2.4, 2.6, 1.8, M.glass, x, y0, 0), box(2.4, .3, 1.8, std(0x7a2f28), x, y0 - 1.45, 0), box(.4, .5, .7, M.brass, x - 1, y0, 0), box(.4, .5, .7, M.brass, x + 1, y0, 0), a); return a; });
  /* CT: 鉄心の輪と巻線 */
  [-6, 6].forEach(x => { const t = new TH.Mesh(new TH.TorusGeometry(1.15, .34, 16, 48), M.lami); t.rotation.y = Math.PI / 2; t.position.set(x, y0, 0); add(t, [...Array(14)].map((_, i) => { const a = i / 14 * Math.PI * 2, w = new TH.Mesh(new TH.TorusGeometry(.44, .08, 8, 20), M.copper); w.position.set(x, y0 + Math.sin(a) * 1.15, Math.cos(a) * 1.15); w.rotation.set(-a + Math.PI / 2, 0, 0); return w; })); });
  /* 守る機器: 発電機と変圧器 */
  const gen = new TH.Group(), rot = new TH.Group(); rot.add(cyl(.95, 4, M.dark, 0, 0, 0, 'x'), cyl(.24, 7.4, M.steel, 0, 0, 0, 'x'), box(3.8, .12, .3, M.red, 0, .95, 0)); rot.position.y = y0; gen.add(rot, cyl(1.95, 4.4, M.glass, 0, y0, 0, 'x'), [...Array(16)].map((_, i) => { const a = i / 16 * Math.PI * 2; return box(4.4, .22, .3, M.copper, 0, y0 + Math.sin(a) * 1.5, Math.cos(a) * 1.5); }), [-2.2, 2.2].map(x => cyl(2.05, .25, M.dark, x, y0, 0, 'x')), box(4.6, .5, 3, M.dark, 0, .4, 0)); const gx = new TH.Group(); gen.children.flat(); add(gen);
  const tr = new TH.Group(); tr.add(box(4.6, .7, 1, M.lami, 0, y0 + 1.8, 0), box(4.6, .7, 1, M.lami, 0, y0 - 1.8, 0), box(.8, 3, 1, M.lami, -1.4, y0, 0), box(.8, 3, 1, M.lami, 1.4, y0, 0), winding(.85, 2.5, 13, M.copper, -1.4, y0, 0), winding(.85, 2.5, 7, std(0xd8893a, .7, .35), 1.4, y0, 0), box(6, 4.9, 3.4, M.glass, 0, y0, 0), box(6, .3, 3.4, M.dark, 0, y0 - 2.55, 0)); add(tr);
  /* 継電器: 抑制コイル2つと動作コイル */
  const flag = new TH.MeshStandardMaterial({ color: 0x141414 }); add(rbox(8.4, 4.6, 2.2, .2, M.glass, 0, -4.4, 0), box(8.4, 4.6, .15, M.black, 0, -4.4, -1.1), winding(.42, 1.7, 9, std(0x2f6fd0, .5, .35), -2.5, -3, 0, 'x'), winding(.42, 1.7, 9, std(0x2f6fd0, .5, .35), 2.5, -3, 0, 'x'), winding(.52, 1.5, 9, std(0xd8452a, .5, .35), 0, -4.5, 0), box(1.2, .5, .1, flag, 3, -5.4, 1.12));
  const wire = std(0xd8d3c6, 0, .7); add(tube([[-6, y0 - 1.5, 0], [-6, -3, 0], [-3.4, -3, 0]], .07, wire), tube([[6, y0 - 1.5, 0], [6, -3, 0], [3.4, -3, 0]], .07, wire), tube([[-1.6, -3, 0], [1.6, -3, 0]], .07, wire), tube([[0, -3, 0], [0, -3.7, 0]], .07, wire), tube([[0, -5.3, 0], [0, -6, 0]], .07, wire), tube([[-6.6, y0 - 1.4, 0], [-6.6, -6, 0], [6.6, -6, 0], [6.6, y0 - 1.4, 0]], .07, wire));
  /* 粒の流れ */
  const b2 = 0x58aefc, rd = 0xff6a3a, L1 = [[-6.6, y0 - 1.2, 0], [-6.6, -6, 0]], P = {
    left: fl([[-12.6, y0, .3], [0, y0, .3]], { n: 20, speed: .2, size: .17 }), right: fl([[0, y0, .3], [12.6, y0, .3]], { n: 20, speed: .2, size: .17 }), back: fl([[12.6, y0, .3], [0, y0, .3]], { n: 20, speed: .2, size: .17 }),
    loop: fl([[-6, y0 - 1.2, .1], [-6, -3, .1], [0, -3, .1], [6, -3, .1], [6, y0 - 1.2, .1], [6.6, y0 - 1.2, .1], [6.6, -6, .1], [0, -6, .1], [-6.6, -6, .1], [-6.6, y0 - 1.2, .1]], { n: 46, closed: true, color: b2, size: .13, speed: .08 }),
    d1: fl([[-6, y0 - 1.2, .3], [-6, -3, .3], [0, -3, .3], [0, -6, .3], [-6.6, -6, .3], [-6.6, y0 - 1.2, .3]], { n: 28, color: rd, size: .15, speed: .14 }), d2: fl([[6, y0 - 1.2, .3], [6, -3, .3], [0, -3, .3], [0, -6, .3], [6.6, -6, .3], [6.6, y0 - 1.2, .3]], { n: 28, color: rd, size: .15, speed: .14 }) };
  const am = new TH.MeshBasicMaterial({ color: 0xffd9a0 }), arc = [0, 1, 2].map(j => { const m = tube([...Array(7)].map((_, i) => [(i % 2) * .4 - .2 + j * .16, i * .38 - 1.1, j * .2 - .2]), .08, am, false, 40), g = new TH.Group(); g.add(m); root.add(g); return g; });
  const TG = [[-9.3, 4.6, 0, '遮断器'], [9.3, 4.6, 0, '遮断器'], [-6, 4.6, 0, 'CT 1'], [6, 4.6, 0, 'CT 2'], [0, 5.6, 0, ''], [-2.5, -1.9, 0, '抑制コイル'], [2.5, -1.9, 0, '抑制コイル'], [1.75, -4.6, 0, '動作コイル'], [-4.6, -7.1, 0, '87 比率差動リレー']]; $('#dft').innerHTML = TG.map(t => `<span>${t[3]}</span>`).join('');
  V = { r, sc, cam, az: 0, el: .1, w: 1, h: 1 }; new ResizeObserver(() => { V.w = stage.clientWidth || 1; V.h = stage.clientHeight || 1; r.setSize(V.w, V.h, false); cam.aspect = V.w / V.h; cam.updateProjectionMatrix(); }).observe(stage);
  let dn = null; stage.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY]; stage.setPointerCapture(e.pointerId); }); stage.addEventListener('pointermove', e => { if (!dn) return; V.az = Math.max(-1.1, Math.min(1.1, V.az - (e.clientX - dn[0]) * .006)); V.el = Math.max(-.2, Math.min(1.1, V.el + (e.clientY - dn[1]) * .006)); dn = [e.clientX, e.clientY]; }); ['pointerup', 'pointercancel'].forEach(n => stage.addEventListener(n, () => dn = null));
  const v = new TH.Vector3(); let open = 0, tt = 0;
  V.frame = dt => {
    const c = calc(), live = !(st.trip && st.t > 1.3), sp = Math.min(.42, .07 + Math.max(Math.abs(c.a), Math.abs(c.b)) * .04), t = st.k; tt += dt; st.t += dt;
    if (c.trip && !st.trip && st.t > 1) { st.trip = true; Snd.play('relayOn'); } if (st.trip && !st.snd && st.t > 1.3) { st.snd = 1; Snd.play('cbOff'); say(); }
    gen.visible = st.eq === 'gen'; tr.visible = !gen.visible; rot.rotation.x += dt * (st.trip ? Math.max(.5, 6 - st.t) : 6); open += ((st.trip && st.t > 1.3 ? 1 : 0) - open) * Math.min(1, dt * 14); cbs.forEach(a => a.rotation.z = open * .75); flag.color.set(st.trip ? 0xff6a13 : 0x141414);
    P.left.on = live; P.right.on = live && !['int', 'inrush'].includes(t); P.back.on = live && t === 'int'; P.loop.on = live && !['int', 'inrush', 'pol'].includes(t); P.d1.on = live && c.d > .1; P.d2.on = live && ['int', 'pol'].includes(t); ['left', 'right', 'back'].forEach(q => P[q].speed = sp); P.loop.speed = sp * .4; P.d1.speed = P.d2.speed = Math.min(.3, .04 + c.d * .05); Object.values(P).forEach(f => f.step(dt));
    const fx = ['ext', 'sat'].includes(t) ? 11.6 : ['int', 'light'].includes(t) ? st.eq === 'gen' ? .3 : 1.4 : null; arc.forEach((g, j) => { g.visible = live && fx != null && (tt * 15 + j * .37) % 1 < .6; if (fx != null) g.position.set(fx, y0 + (t === 'light' ? .3 : 0), 1.7); g.scale.setScalar(t === 'light' ? .55 : 1); });
    const d = Math.max(31, 45 * V.h / V.w * 1.02), ty = -.7; cam.position.set(Math.sin(V.az) * Math.cos(V.el) * d, ty + Math.sin(V.el) * d, Math.cos(V.az) * Math.cos(V.el) * d); cam.lookAt(0, ty, 0); r.render(sc, cam);
    $$('#dft span').forEach((s, i) => { v.set(...TG[i].slice(0, 3)).project(cam); s.style.left = Math.max(34, Math.min(V.w - 34, (v.x + 1) / 2 * V.w)) + 'px'; s.style.top = (1 - v.y) / 2 * V.h + 'px'; if (i === 4) s.textContent = `保護区間（${st.eq === 'gen' ? '発電機' : '変圧器'}）`; });
  };
}
function say() { const c = calc(), [k, h, x] = verdict(c), wait = c.trip && !st.snd && V; $('#dfv').className = 'dfv ' + (wait ? '' : k); $('#dfv').innerHTML = wait ? '<b>判定中…</b>' : `<b>${h}</b><p>${x}</p>`; }
function draw(re) {
  const c = calc(), s = SC[st.k]; if (re) { st.t = 0; st.trip = false; st.snd = 0; }
  $('#dfx').textContent = s.x; $('#dfr').innerHTML = [['入口 i₁', Math.abs(c.a)], ['出口 i₂', Math.abs(c.b)], ['差電流', c.d], ['動作に必要な差', c.th]].map(([n, v]) => `<div><small>${n}</small><b>${f2(v)}<i>倍</i></b></div>`).join('');
  $('#dfk').innerHTML = Object.entries(SC).filter(([k]) => k !== 'inrush' || st.eq === 'tr').map(([k, q]) => `<button data-k="${k}" aria-pressed="${k === st.k}">${q.n}</button>`).join(''); $$('#dfo [data-eq]').forEach(b => b.setAttribute('aria-pressed', b.dataset.eq === st.eq)); $$('#dfo [data-ra]').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.ra === st.ratio)); $$('#dfo [data-h]').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.h === st.h2));
  const i = $('#dfi'); i.min = s.r[0]; i.max = s.r[1]; i.value = st.I; $('#dfio').textContent = f2(st.I) + '倍'; $('#dfel').hidden = s.e == null; $('#dfe').value = st.e; $('#dfeo').textContent = st.e + '%'; $('#dfsl').hidden = !st.ratio; $('#dfp').value = st.sl; $('#dfpo').textContent = st.sl + '%'; $('#dfh').hidden = st.eq !== 'tr'; graph(c); waves(c); say();
}
const pickS = k => { st.k = k; st.I = SC[k].I; st.e = SC[k].e ?? st.e; Snd.play('button'); draw(1); };
$('#dfk').onclick = e => e.target.dataset.k && pickS(e.target.dataset.k);
$('#dfo').onclick = e => { const { eq, ra, h, re } = e.target.dataset; if (eq) { st.eq = eq; if (eq === 'gen' && st.k === 'inrush') return pickS('normal'); } else if (ra) st.ratio = !!+ra; else if (h) st.h2 = !!+h; else if (!re) return; Snd.play('button'); draw(1); };
$('#dfo').oninput = e => { const v = +e.target.value; ({ dfi: () => st.I = v, dfe: () => st.e = v, dfp: () => st.sl = v })[e.target.id]?.(); draw(1); };
let last = 0; const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); last = t; if (!window.__pause && !$('#df').hidden && !$('#curves').hidden) V?.frame(dt); };
window.DiffPage = { st, calc, pickS, draw, verdict, frame: dt => V?.frame(dt), show() { if (!run) { run = true; build(); requestAnimationFrame(loop); } draw(1); } };

/* ================= 故障探索: 87のCT回路 ================= */
const PH = ['R', 'S', 'T'], BASE = [-30, -150, 90], KEY = 'relay-trouble', CS = {
  p1: { n: '入口側CTの極性が逆', ph: 1, w: p => `${p}相の i₁ だけ、位相が正しい向きから180°ずれています。打ち消し合うはずの電流が足し算になり、${p}相の差電流が負荷電流の2倍になりました。`, f: 'CTのk・lの接続を入れ替えます。直したら、負荷をかけて差電流がほぼ0になることを必ず確かめます。' },
  p2: { n: '出口側CTの極性が逆', ph: 1, w: p => `${p}相の i₂ だけ、位相が正しい向きから180°ずれています。i₁ と同じ向きになったので、差電流が負荷電流の2倍になりました。`, f: 'CTのk・lの接続を入れ替えます。負荷が軽いと動作しないので、差電流を測らないと見つけられません。' },
  sh: { n: '出口側CTの短絡片の外し忘れ', ph: 1, w: p => `${p}相の i₂ が0Aです。試験のときに入れた短絡片が残り、CTの電流が継電器まで届いていません。`, f: '継電器側の接続を確かめてから、短絡片を外します。順番を逆にすると、CTの2次側が開いて危険です。<a href="#ctvt">CTとVTの注意を見る</a>' },
  sw: { n: '出口側CTのR相とS相の入れ違い', w: () => 'i₂ の大きさは3相とも正しいのに、R相とS相の位相が入れ替わっています。T相だけは差電流がほぼ0です。', f: '2次配線の線番号と相の色を、CTの端子から継電器まで追って直します。' },
  tp: { n: '出口側の変流比（タップ）の設定違い', w: () => 'i₂ の位相は3相とも正しく、大きさだけが同じ割合で小さくなっています。1相だけの故障ではないので、配線ではなく設定を疑います。', f: '変圧器の両側の定格電流とCT比から、正しいタップ値を計算し直して整定します。' },
  ok: { n: '異常なし', w: () => '3相とも i₁ と i₂ の大きさがそろい、位相が180°ずれています。差電流もほぼ0Aで、正しく接続されています。', f: 'この値を記録に残し、次の点検で比べます。「正常だと言い切れる」ことも大切な技術です。' } };
let q = null;
const vec = (m, d) => [m * Math.cos(d * Math.PI / 180), m * Math.sin(d * Math.PI / 180)], nrm = d => { d = Math.round(d); while (d > 180) d -= 360; while (d <= -180) d += 360; return d; };
function val(ph, c) { const x = q.c, me = q.ph === ph; let a = [3, BASE[ph]], b = [2.97, BASE[ph] + 180]; if (x === 'p1' && me) a[1] += 180; if (x === 'p2' && me) b[1] += 180; if (x === 'sh' && me) b[0] = 0; if (x === 'sw' && ph < 2) b[1] = BASE[1 - ph] + 180; if (x === 'tp') b[0] *= .6; if (!c) return a; if (c === 1) return b; const u = vec(...a), v = vec(...b); return [Math.hypot(u[0] + v[0], u[1] + v[1]), null]; }
function fresh() { const k = Object.keys(CS); let c; do c = k[Math.floor(Math.random() * k.length)]; while (q && c === q.c); q = { c, ph: Math.floor(Math.random() * 3), seen: {}, cur: null, ans: null, aph: null, done: false, msg: '', bad: 0 }; quiz(); }
function quiz() {
  const X = [150, 262, 374], Y = [96, 156, 216], nm = ['i₁ 入口', 'i₂ 出口', '差電流'], cur = q.cur && val(...q.cur), all = Object.keys(q.seen).length;
  const arrow = (ph, c, col) => { if (!q.seen[ph + '' + c]) return ''; const [m, d] = val(ph, c); if (m < .1) return ''; const cx = 72 + ph * 138, [x, y] = vec(m * 15, d); return `<path d="M${cx} 326L${cx + x} ${326 - y}" stroke="${col}" stroke-width="${c ? 4 : 11}"/><circle cx="${cx + x}" cy="${326 - y}" r="${c ? 5 : 8}" fill="${col}"/>`; };
  $('#ctb').innerHTML = `<div class="tg"><div><div class="ctm"><div class="lcd"><b>${cur ? cur[0].toFixed(2) : '- - -'}</b><span>A</span></div><div class="lcd"><b>${cur && cur[1] != null && cur[0] > .1 ? nrm(cur[1]) : '- - -'}</b><span>位相 °</span></div><p>${q.cur ? `${PH[q.cur[0]]}相の${nm[q.cur[1]]}をはさんで測っています。${q.cur[1] === 2 ? '差電流は大きさだけを見ます。' : ''}` : '丸い測定点を押すと、クランプメータで電流と位相を測ります。'}</p></div>
  <svg class="bench" viewBox="0 0 420 400" role="img" aria-label="比率差動リレーのCT2次回路の測定点"><text x="14" y="28" style="font-weight:700">CT2次側の測定点</text>${nm.map((n, i) => `<text x="${X[i]}" y="58" text-anchor="middle">${n}</text>`).join('')}${PH.map((p, i) => `<text x="40" y="${Y[i] + 5}" style="font-weight:700">${p}相</text><path class="w" d="M76 ${Y[i]}H400"/>`).join('')}${PH.flatMap((_, i) => X.map((x, j) => { const s = q.seen[i + '' + j]; return `<g class="mp" data-m="${i}${j}" tabindex="0" role="button" aria-label="${PH[i]}相 ${nm[j]}を測る"><rect x="${x - 50}" y="${Y[i] - 25}" width="100" height="50" fill="transparent"/><circle cx="${x}" cy="${Y[i]}" r="${s ? 23 : 13}" fill="#0b0b08" stroke="${q.cur && q.cur[0] === i && q.cur[1] === j ? '#fff' : '#ffe81f'}" stroke-width="3"/>${s ? `<text x="${x}" y="${Y[i] + 5}" text-anchor="middle" style="font:700 14px var(--mono);fill:#ffe81f">${val(i, j)[0].toFixed(1)}</text>` : ''}</g>`; })).join('')}
  ${PH.map((p, i) => `<circle cx="${72 + i * 138}" cy="326" r="48" fill="#0b0b08" stroke="#4a4521"/><path d="M${24 + i * 138} 326h96M${72 + i * 138} 278v96" stroke="#35311a"/><text x="${22 + i * 138}" y="284">${p}</text>`).join('')}${PH.map((_, i) => arrow(i, 0, '#ffe81f') + arrow(i, 1, '#58aefc')).join('')}<text x="14" y="394" style="fill:#ffe81f">● i₁</text><text x="66" y="394" style="fill:#58aefc">● i₂</text><text x="406" y="394" text-anchor="end">右向きがR相電圧（0°）</text></svg></div>
  <div class="stp" aria-live="polite">${q.done ? `<h3>${q.gave ? '答え' : '<span class="mk" aria-hidden="true">◎</span>正解'}：${CS[q.c].ph ? PH[q.ph] + '相、' : ''}${CS[q.c].n}</h3><p style="margin-top:8px">${CS[q.c].w(PH[q.ph])}</p><p style="margin-top:8px"><b>直し方</b>　${CS[q.c].f}</p><div class="row" style="margin-top:14px"><button class="main" data-a="new">別の故障で解く</button><a class="btn2" href="#diff">87のしくみを見る</a></div>`
    : `<h3>症状</h3><p style="margin-top:6px">変圧器の更新工事が終わり、負荷をかけて最後の確認をしています。負荷電流はCT2次側で約3Aです。87のCT回路は正しくつながっているでしょうか。</p>${q.msg ? `<p class="tmsg">${q.msg}</p>` : ''}<ol class="hints"><li>まず3相の「差電流」を測ります。正常ならほぼ0Aです。</li><li>差が出た相の i₁ と i₂ の大きさを比べます。</li><li>大きさが同じなら位相を見ます。正常な i₁ はR相−30°、S相−150°、T相90°で、i₂ はそれぞれ180°ずれます。</li></ol><h3 style="margin-top:16px;font-size:16px">答える</h3><div class="ca">${Object.entries(CS).map(([k, c]) => `<button data-c="${k}" aria-pressed="${q.ans === k}">${c.n}</button>`).join('')}</div>${CS[q.ans]?.ph ? `<div class="row" style="margin-top:10px;align-items:center"><b>どの相？</b>${PH.map((p, i) => `<button data-p="${i}" aria-pressed="${q.aph === i}">${p}相</button>`).join('')}</div>` : ''}<div class="row" style="margin-top:14px"><button class="main" data-a="go"${q.ans && (!CS[q.ans].ph || q.aph != null) ? '' : ' disabled'}>この答えで決める</button>${q.bad > 1 ? '<button data-a="give">答えを見る</button>' : ''}</div>`}</div></div>`;
}
$('#ctb').onclick = e => {
  const mp = e.target.closest('.mp'), d = (e.target.closest('button') || { dataset: {} }).dataset; if (mp) { q.cur = [+mp.dataset.m[0], +mp.dataset.m[1]]; q.seen[mp.dataset.m] = 1; Snd.play('probe'); quiz(); return $(`[data-m="${mp.dataset.m}"]`).focus({ preventScroll: true }); }
  if (d.c) { q.ans = d.c; q.aph = null; quiz(); } else if (d.p) { q.aph = +d.p; quiz(); } else if (d.a === 'new') fresh(); else if (d.a === 'give') { q.done = q.gave = true; quiz(); }
  else if (d.a === 'go') { if (Object.keys(q.seen).length < 3) { q.msg = 'まだ測定が足りません。少なくとも3相の差電流を測ってから答えてください。'; Snd.play('ng'); return quiz(); } if (q.ans === q.c && (!CS[q.c].ph || q.aph === q.ph)) { q.done = true; maru(); try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; o.ctq = (o.ctq || 0) + 1; localStorage.setItem(KEY, JSON.stringify(o)); } catch {} } else { q.bad++; Snd.play('ng'); q.msg = q.ans === q.c ? '原因は合っていますが、相が違います。差電流が出ている相を見直してください。' : `「${CS[q.ans].n}」では、この測定値になりません。大きさと位相のどちらが変わっているかを見直してください。`; } quiz(); }
};
$('#ctb').onkeydown = e => { const m = e.target.closest?.('.mp'); if (m && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); m.dispatchEvent(new MouseEvent('click', { bubbles: true })); } };
window.CtQuiz = { show() { if (!q) fresh(); }, get q() { return q; }, fresh, set(c, ph) { fresh(); q.c = c; q.ph = ph; quiz(); } };

/* ================= ポンピングとチャタリングの違い ================= */
const pulse = (a, on = 0) => 'M' + [0, ...a].map((t, i) => `${70 + t * 3.4} ${'@'}`).join(''), W = {
  pump: ['ポンピング', '約10秒間', [['投入指令', [5, 95]], ['保護リレー', [16, 21, 38, 43, 60, 65, 82, 87]], ['遮断器', [10, 19, 32, 41, 54, 63, 76, 85]]], '投入指令が残ったまま、保護リレーが切り続けています。遮断器は毎回、最後まで入り、最後まで切れます。', '指令どうしのぶつかり合い', '52Yで、1回の操作につき投入を1回だけにする'],
  chat: ['チャタリング', '約0.1秒間', [['コイル電圧', [5, 98]], ['接点', [12, 24, 26, 31, 34, 36, 39, 47, 49, 52, 56, 58, 61, 70, 73, 75, 78, 98]], ['フィルタ後', [30, 98]]], '指令は変わっていないのに、接点が細かくついたり離れたりしています。振動、コイル電圧の不足、接点の汚れなどが原因です。', '接点が安定しない', '電圧や取付けを直す。入力側では、短い変化をタイマやフィルタで無視する'],
  bounce: ['バウンス', '約20ミリ秒間', [['コイル電圧', [5, 98]], ['接点', [28, 34, 38, 42, 45, 47, 49, 98]], ['フィルタ後', [72, 98]]], '接点が閉じた瞬間に、ぶつかって跳ね返っています。どの機械式の接点にも起き、すぐに収まります。チャタリングに含めて呼ぶこともあります。', '接点が閉じるときの跳ね返り', '数えたり記憶したりする回路では、フィルタを入れる'],
  hunt: ['頻繁起動（ハンチング）', '数分間', [['水位', null], ['ポンプ', [14, 26, 38, 50, 62, 74, 86, 98]]], '始動水位と停止水位が近すぎるため、水面が少し動くだけでポンプが始動と停止を繰り返します。', '設定値の差が小さい', '始動と停止の水位に十分な差をつける。サイト内の排水ポンプは、FS-HとFS-Lでこの差を作っている'] };
function cht(k = 'pump') {
  const [n, sc, rows, x, why, fix] = W[k]; $('#cht').innerHTML = `<div class="row" role="group" aria-label="現象を選ぶ">${Object.entries(W).map(([i, w]) => `<button data-w="${i}" aria-pressed="${i === k}">${w[0]}</button>`).join('')}</div><svg class="bench" style="margin-top:12px" viewBox="0 0 420 ${rows.length * 62 + 44}" role="img" aria-label="${n}の波形">${rows.map(([t, a], i) => { const b = 56 + i * 62, h = 32; if (!a) return `<text x="8" y="${b - 10}">${t}</text><path d="M78 ${b - 10}H412" stroke="#ff8f5a" stroke-dasharray="4 4"/><path d="M78 ${b - 6}${[...Array(80)].map((_, j) => `L${78 + j * 4.2} ${b - 10 + Math.cos(j / 80 * 100 / 24 * 2 * Math.PI) * 11}`).join('')}" fill="none" stroke="#58aefc" stroke-width="3"/>`; let on = 0, d = `M78 ${b}`; a.forEach(t => { d += `H${78 + t * 3.34}V${on ? b : b - h}`; on = !on; }); d += 'H412'; return `<text x="8" y="${b - 10}">${t}</text><path d="${d}" fill="none" stroke="${i === (k === 'pump' ? 2 : 1) ? '#ffe81f' : '#9fb4c4'}" stroke-width="3" style="filter:drop-shadow(0 0 3px #ffe81f55)"/>`; }).join('')}<text x="412" y="${rows.length * 62 + 34}" text-anchor="end">横幅は${sc}</text></svg><p style="margin-top:12px">${x}</p><dl class="cdl"><dt>原因</dt><dd>${why}</dd><dt>対策</dt><dd>${fix}</dd></dl><p class="mut">見分けるポイントは、機器が指令どおりに動いているか。ポンピングでは機器は正しく動き、指令のほうがぶつかっています。波形は特徴を強調した例です。</p>`;
}
$('#cht').onclick = e => { const w = e.target.dataset.w; if (w) { Snd.play('button'); cht(w); } }; cht();
})();
