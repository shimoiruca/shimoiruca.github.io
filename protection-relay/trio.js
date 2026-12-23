/* スターデルタ始動、ゲートの開閉（正転・逆転）、遮断器と断路器の操作順序 */
(() => {
const { MC, Dia, A, B, L, T, heat } = window.SQ, pc = v => Math.round(v * 100) + '%', clampTo = (v, g, d) => v + Math.sign(g - v) * Math.min(Math.abs(g - v), d);
const thrBox = (x, y) => `<path class="s" d="M${x} ${y}V${y - 8}H${x + 14}V${y + 8}H${x + 28}V${y}"/>`, mBox = (x, y) => `<circle class="load" cx="${x}" cy="${y}" r="26"/>${T(x, y + 6, 'M', 'middle', 'b')}`;

/* ================= スターデルタ始動 ================= */
const Id = n => Math.max(.9, 6 * Math.sqrt(Math.max(0, 1 - n ** 4)));
MC.stardelta = {
  id: 'stardelta', name: 'スターデルタ始動', h: 812, intro: '大きなモータを始動するとき、コイルのつなぎ方を最初だけ「スター（Y）」にして電流を減らし、速くなったら「デルタ（Δ）」に切り替える回路。3台の電磁接触器を、限時リレーで決まった順に動かします。',
  note: 'オープン切替方式（切替のときに一度電源が離れる方式）の代表的な回路です。電流と速度は学習用の簡略計算で、時間も短くしています。始動電流と始動トルクがじか入れの33%になることは<a href="https://www.mitsubishielectric.co.jp/fa/ssl/learn/el/eln/course/fa_0236/cha_3/03010002.html">三菱電機の始動方法の比較</a>、速度が80%以上になってから切り替えるのが一般的なことは<a href="https://www.mitsubishielectric.co.jp/fa/ssl/learn/el/eln/course/fa_0136/cha_3/03030004.html">同社の電磁接触器の選定</a>を参考にしました。MCMを使わない2接触器方式などもあります。',
  fresh: o => ({ p: true, ON: false, OFF: false, MCM: false, MCS: false, MCD: false, T1: false, trip: false, th: .4, n: 0, I: 0, pk: 0, dir: false, hv: 0, jam: 0, ...o }), live: s => s.p, relays: [{ k: 'MCM' }, { k: 'MCS' }, { k: 'MCD', d: .2 }, { k: 'T1', d: 7, timer: 1 }],
  sense: s => { if (!s.jam) s.weld = false; else if (s.MCS) s.weld = true; if (s.weld) s.MCS = true; },
  phys(s, on, dt) {
    const y = s.p && s.MCM && s.MCS, d = s.p && s.MCM && s.MCD && !s.MCS, top = d ? .985 : y ? (s.hv ? .38 : .92) : 0; s.n += (top - s.n) * Math.min(1, dt * (d ? 1.1 : y ? .42 : .25)); if (!top && s.n < .01) s.n = 0;
    s.I = d ? Id(s.n) : y ? Math.max(.5, Id(s.n) / 3) : 0; s.pk = Math.max(s.pk, s.I); heat(s, '', s.I, dt * .15);
  },
  diagram() {
    const d = new Dia(212, 784, '制御回路　交流200V'), P = s => s.p, on = s => s.p && s.MCM, m = A('MCM', 66, 'MCM', s => s.MCM), i = s => s.I > 0; d.x += T(16, 20, '主回路　三相200V（単線図）', 'start', 'b');
    d.mw('M16 56H70', s => [s.p, i(s)]).mw('M94 56H150', s => [s.p, i(s)]).mw('M174 56H226M254 56H316', s => [on(s), i(s)]).mw('M120 56V108H150', s => [s.p, i(s) && s.MCD]).mw('M174 108H342V84', s => [on(s) || (s.p && s.MCD), i(s)]).mw('M236 108V152H258', s => [on(s), i(s) && s.MCS]).mw('M282 152H312', s => [i(s) && s.MCS, i(s) && s.MCS])
      .mcon('MCCB', 82, 56, s => s.p).mcon('MCM', 162, 56, s => s.MCM).mcon('MCD', 162, 108, s => s.MCD).mcon('MCS', 270, 152, s => s.MCS);
    d.hit('MCCB', 60, 38, 44, 40, T(82, 78, 'MCCB')).hit('MCM', 142, 38, 44, 40, T(162, 78, 'MCM')).hit('MCD', 142, 90, 44, 40, T(162, 130, 'MCD')).hit('MCS', 248, 134, 44, 40, T(270, 174, 'MCS')).hit('THR', 220, 38, 42, 40, thrBox(226, 56) + T(240, 80, 'THR')).hit('M', 314, 28, 58, 58, mBox(342, 57), 'mM');
    d.x += T(318, 157, '中性点', 'start') + T(300, 50, 'U1') + T(362, 100, 'U2'); [['gY', 16, 'Y 始動'], ['gD', 68, 'Δ 運転']].forEach(([g, x, t]) => d.hit('CW', x - 2, 130, 50, 30, `<rect class="load" x="${x}" y="132" width="46" height="26"/>${T(x + 23, 150, t, 'middle', 'in')}`, g));
    return d.row(236, [B('OFF', 52, '停止', s => !s.OFF, 'pb'), A('ON', 122, '始動', s => s.ON, 'pb'), B('THR', 240, 'THR', s => !s.trip, 'th'), L('MCM', 340)]).par(236, 88, 160, 288, [A('MCM', 122, 'MCM 自己保持', s => s.MCM)])
      .row(360, [m, B('T1', 150, 'T1 限時 b', s => !s.T1 && !s.dir, 'tm'), B('MCD', 236, 'MCD b', s => !s.MCD), L('MCS', 340)]).row(424, [m, A('T1', 150, 'T1 限時 a', s => s.T1 || s.dir, 'tm'), B('MCS', 236, 'MCS b', s => !s.MCS), L('MCD', 340)]).row(488, [m, L('T1', 340)])
      .row(552, [A('MCS', 122, 'MCS a', s => s.MCS), L('YL', 340, 'lamp', '始動中')]).row(606, [A('MCD', 122, 'MCD a', s => s.MCD), L('RL', 340, 'lamp', '運転')]).row(660, [B('MCM', 122, 'MCM b', s => !s.MCM), L('GL', 340, 'lamp', '停止')]).row(720, [A('THR', 122, 'THR 97-98', s => s.trip, 'th'), L('OL', 340, 'lamp', '過負荷')]);
  },
  lit: s => ({ mM: s.I > 0, gY: s.p && s.MCM && s.MCS, gD: s.p && s.MCM && s.MCD && !s.MCS }), read: s => [['電流', '定格の' + s.I.toFixed(1) + '倍'], ['最大', s.pk.toFixed(1) + '倍'], ['速度', pc(s.n)], ['つなぎ方', s.MCS ? 'スター' : s.MCD ? 'デルタ' : '開放']],
  rows: [['MCM 主', s => s.MCM], ['MCS スター', s => s.MCS], ['MCD デルタ', s => s.MCD], ['T1 限時', s => s.T1], ['電流', s => s.I / 6.5, 1], ['速度', s => s.n, 1]],
  dev: { MCCB: ['配線用遮断器 MCCB', '盤の元電源です。始動電流で切れない大きさを選びます。'], MCM: ['主接触器 MCM', 'モータの片側（U1・V1・W1）へ電源を送ります。運転中はずっと入っています。'], MCS: ['スター用接触器 MCS', 'モータの反対側（U2・V2・W2）の3本を1点にまとめ、スター結線にします。始動の間だけ入ります。'], MCD: ['デルタ用接触器 MCD', '反対側の3本を電源へつなぎ、デルタ結線にします。'], T1: ['限時リレー T1', 'スターで加速する時間を数えます。ここでは7秒。早すぎると大きな電流が流れ、遅すぎるとモータが熱くなります。'], THR: ['サーマルリレー THR', '過負荷になると、MCMのコイルを切ります。'], ON: ['始動ボタン', '押している間だけ閉じます。'], OFF: ['停止ボタン', '押している間だけ開きます。'], M: ['三相誘導モータ', 'スターデルタ始動には、コイルの両端（6本）が外に出ているモータが必要です。'], CW: ['コイルのつなぎ方', 'スターでは、1つのコイルにかかる電圧が200Vの√3分の1、約115Vに下がります。デルタでは200Vがそのままかかります。'], AM: ['電流計', '定格電流を1として表します。'], YL: ['始動中表示灯', 'スターの間、点灯します。'], RL: ['運転表示灯', 'デルタに切り替わると点灯します。'], GL: ['停止表示灯', 'MCMが離れていると点灯します。'], OL: ['過負荷表示灯', 'THRが動作すると点灯します。'] },
  push: [['ON', '始動'], ['OFF', '停止']], extra: [['THR0', 'THRを復帰'], ['PK', '最大値を消す']], act: { THR0: s => { s.trip = false; s.th = Math.min(s.th, .8); return 'THRを復帰しました。'; }, PK: s => { s.pk = 0; return '最大値の記録を消しました。'; } },
  ops: [['dir', '始動のしかた', [[false, 'スターデルタ'], [true, 'じか入れ（比較用）']]], ['hv', '負荷', [[0, '軽い'], [1, '重い']]], ['jam', '故障', [[0, 'なし'], [1, 'MCSの接点が溶着']]], ['p', 'MCCB', [[true, '入'], [false, '切']], 'MCCB']],
  why(s) { if (!s.p) return 'MCCBが切れています。'; if (s.trip) return 'サーマルリレーが動作しました。'; if (s.weld && s.T1) return 'MCSが離れないので、b接点が開いたままです。MCDは入れず、短絡を防いでいます。停止してMCSを交換します。'; if (s.MCD) return s.pk > 5.5 ? `デルタで運転中。始動のとき、定格の${s.pk.toFixed(1)}倍の電流が流れました。` : `デルタで運転中。最大の電流は定格の${s.pk.toFixed(1)}倍でした。`; if (s.MCM) return s.MCS ? s.hv ? 'スターでは回す力が3分の1なので、重い負荷を加速しきれません。' : 'スターで加速しています。電流はじか入れの3分の1です。' : 'スターからデルタへ切り替えています。'; return '停止中。「始動」を押してください。「じか入れ」と電流の最大値を比べられます。'; },
  cams: { mot: [-7.6, .2, 0, 20, .2, .1], sw: [4.8, .4, 0, 15, .35, .12] }, tags: [['CW', -7.8, 6.2, 0, 'コイルのつなぎ方'], ['M', -8, -2.4, 1.6, 'モータ'], ['MCM', 3.3, 3.2, 1, 'MCM'], ['MCS', 6.35, 3.2, 1, 'MCS'], ['MCD', 6.35, .1, 1, 'MCD'], ['T1', 6.4, 5.9, 1, 'T1'], ['AM', 3.4, -3.1, 1, '電流計']],
  G: {
    start: { name: '始動する', init: {}, steps: [
      ['スターで始動する', '主接触器MCMとスター用MCSが入りました。コイル1つにかかる電圧は200Vの約58%になり、電源から流れる電流は、じか入れの3分の1（定格の約2倍）で済みます。', { do: s => s.ON = true, rel: 'MCM MCS', until: s => s.n > .1, hl: 'MCM MCS CW AM', cam: 'mot' }],
      ['加速を待つ', '限時リレーT1が数える間に、速度が上がります。速くなるにつれて電流も減っていきます。', { do: s => s.ON = false, rel: 'MCM MCS', until: s => s.n > .86, hl: 'T1 AM M', cam: 'mot' }],
      ['MCSを先に切る', 'T1が動作し、b接点がMCSを切りました。まだMCDは入りません。MCSのb接点が閉じるのを待っているからです。', { rel: 'MCM MCS T1', until: s => s.T1 && !s.MCS, hl: 'MCS T1 MCD', cam: 'sw' }],
      ['MCDが入り、デルタになる', 'MCSが離れたことを確かめてMCDが入りました。コイルに200Vがそのままかかり、本来の力が出ます。切替のときに電流が少し跳ね上がるのは、この方式の弱点です。', { rel: '*', until: s => s.MCD && s.n > .97, hl: 'MCD MCS CW', cam: 'mot' }],
      ['運転中', 'デルタのまま運転を続けます。MCMとMCDが入り、MCSは離れています。', { rel: '*', hl: 'MCM MCD RL', cam: 'all' }] ] },
    direct: { name: 'じか入れと比べる', init: { dir: true }, steps: [
      ['最初からデルタで入れる', '比較のため、最初から200Vをそのままかけました。定格の約6倍の電流が流れます。同じ電源につながるほかの機器の電圧が下がり、照明がちらついたり、電磁接触器が離れたりします。', { do: s => s.ON = true, rel: '*', until: s => s.pk > 5.5, hl: 'AM MCD CW', cam: 'mot' }],
      ['加速は早い', '回す力も3倍あるので、すぐに定格速度になります。小さなモータや、電源に余裕がある所では、じか入れで十分です。', { do: s => s.ON = false, rel: '*', until: s => s.n > .96, hl: 'M AM', cam: 'mot' }],
      ['使い分ける', 'スターデルタは電流を減らせますが、回す力も3分の1になります。弁を閉めて始動するポンプや、空気を吸い込ませずに始動する圧縮機のように、始動のとき軽い負荷に向いています。', { hl: 'CW M', cam: 'all' }] ] },
    lock: { name: 'MCSとMCDの同時投入を防ぐ', init: { jam: 1, MCM: true, MCS: true, n: .9, I: .7 }, steps: [
      ['もし両方が入ったら', 'MCDは反対側の3本を電源につなぎ、MCSはその3本を1点（中性点）にまとめています。両方が入ると、電源の三相がMCSの所で直接つながり、短絡します。', { hl: 'MCS MCD', cam: 'sw' }],
      ['MCSの接点が溶着した', '7秒たってMCSのコイルは切れましたが、接点が溶けてくっつき、離れません。', { rel: '*', until: s => s.T1, hl: 'MCS T1', cam: 'sw' }],
      ['MCDは入らない', 'MCSが離れないとb接点も閉じません。T1のa接点が閉じても、MCDのコイルには電流が流れず、短絡を防ぎました。コイルではなく「接点が実際に動いたか」で判断することが大切です。', { rel: '*', hl: 'MCD MCS', cam: 'sw' }],
      ['止めて、交換する', '停止ボタンでMCMを切ります。スターのまま運転を続けると、力が足りずに電流が増え、モータが焼けるおそれがあります。', { do: s => s.OFF = true, rel: '*', until: s => !s.MCM, hl: 'OFF MCM MCS', cam: 'sw' }] ] },
  },
  build(X) {
    const { M, std, box, cyl, winding, at, P, ap, an } = X, TH = THREE; X.panel(); X.wires(3.3, .6, [[6.4, 5.7], [4.1, 3], [.8, -.3], [-2.1, -6]]); X.MCCB('MCCB', 3.1, 4.9, .7); X.relay('T1', 6.4, 4.7, .8, 1); X.MC('MCM', 3.3, 1.9, .56); X.MC('MCS', 6.35, 1.9, .5); X.MC('MCD', 6.35, -1.1, .5); X.THR('THR', 3.3, -1.2, .56); X.label('MCM 主', 3.3, .68, 1.4, .9); X.label('MCS スター', 6.35, .75, 1.7, .9); X.label('MCD デルタ', 6.35, -2.25, 1.7, .9);
    X.gauge('AM', 3.4, -4.6, 1.5, 7, 'I', 1.2); X.label('電流', 3.4, -6.1, 1); X.lamp('YL', 8.6, 1, 0xffc83a, '始動中', .95); X.lamp('RL', 9.6, 1, 0xff2a1a, '運転', .95); X.lamp('GL', 10.6, 1, 0x25d060, '停止', .95); X.lamp('OL', 11.6, 1, 0xff8a1e, '過負荷', .95); X.push('ON', 9, -2, 0xc23a2c, '始動'); X.push('OFF', 11, -2, 0x2e9a57, '停止');
    const r = X.motor('M', -8.4, -4.4, 0, 1.25), wh = at(new TH.Group(), -4.7, -4.4, 0); for (let i = 0; i < 6; i++) { const g = new TH.Group(); g.add(box(.35, 1.1, .16, M.brass, 0, .8, 0)); g.rotation.x = i * Math.PI / 3; wh.add(g); } wh.add(cyl(.35, .5, M.brass, 0, 0, 0, 'x')); P('M', wh, cyl(1.7, .9, M.glass, -4.7, -4.4, 0, 'x'), cyl(.5, 1.8, M.glass, -4.7, -2.5, 0), box(8, .3, 3, M.dark, -7.3, -6.6, 0));
    /* 3つのコイルが、スターとデルタの形に動く */
    const col = [0xb3261e, 0xd8d8d0, 0x2f6fd0], cs = [0, 1, 2].map(i => { const m = std(col[i], .3, .4); m.emissive = new TH.Color(0xffb030); m.emissiveIntensity = 0; const g = new TH.Group(), w = winding(.42, 1.7, 9, m, 0, 0, 0, 'x'); w.children[0].userData.skipHl = true; g.add(w, cyl(.08, 2.5, M.copper, 0, 0, 0, 'x')); g.userData.m = m; return g; }), cw = at(new TH.Group(), -7.8, 2.6, 0); cw.add(...cs); const nb = new TH.Mesh(new TH.SphereGeometry(.24, 18, 12), M.brass); cw.add(nb); P('CW', cw, cyl(3.35, .15, std(0x1b1a10, 0, .9), -7.8, 2.6, -1, 'z')); let k = 0;
    X.power(3.3, [[0, -6.3, .6], [-3, -6.2, 2.4], [-7.6, -5.4, 2]], s => s.p && s.MCM && (s.MCS || s.MCD), .6);
    an.push((dt, S) => { k = ap(k, S.MCD && !S.MCS ? 1 : 0, 6, dt); cs.forEach((g, i) => { const a = Math.PI / 2 + i * Math.PI * 2 / 3, b = a + Math.PI / 3, x0 = Math.cos(a) * 1.35, y0 = Math.sin(a) * 1.35, x1 = Math.cos(b) * .82, y1 = Math.sin(b) * .82; g.position.set(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 0); g.rotation.z = a + k * Math.PI * 5 / 6; g.userData.m.emissiveIntensity = S.I ? Math.min(1.3, .15 + S.I * .2) : 0; }); nb.visible = k < .5; r.rotation.x += S.n * 15 * dt; wh.rotation.x = r.rotation.x; });
  }
};

/* ================= ゲートの開閉 ================= */
MC.gatehoist = {
  id: 'gatehoist', name: 'ゲートの開閉', h: 902, intro: '取水口や水門のゲートを、1台のモータで上げ下げする回路。三相のうち2本を入れ替えるとモータは逆に回ります。開く側と閉じる側が同時に入らないこと、行き過ぎないこと、挟まったら止まることを、接点で守ります。',
  note: 'ワイヤロープで巻き上げる開閉装置を想定した代表的な考え方の回路で、動く速さは実際よりずっと速くしています。実際のゲートには、開度計、極限リミットスイッチ、ロープのゆるみ検出、手動ハンドルや予備動力なども付きます。洪水時に閉まらない・開かないことは災害につながるため、操作の規則と定期的な動作確認が決められています。',
  fresh: o => ({ p: true, OP: false, CL: false, ST: false, MCO: false, MCC: false, trip: false, th: .4, g: 0, tq: 0, to: false, tc: false, jam: 0, lsf: false, ...o }), live: s => s.p, relays: [{ k: 'MCO' }, { k: 'MCC' }],
  sense: s => { s.lo = s.g > .995 && !s.lsf; s.lc = s.g < .005; },
  phys(s, on, dt) {
    const up = s.p && s.MCO, dn = s.p && s.MCC && !s.MCO, block = (dn && ((s.jam === 1 && s.g <= .35 && s.g > .3) || s.g <= 0)) || (up && ((s.jam === 2 && s.g < .02) || s.g >= 1.04)); s.up = up; s.dn = dn;
    if (block) s.tq = Math.min(1.6, s.tq + dt * 1.1); else s.tq += ((up ? .55 : dn ? .3 : 0) - s.tq) * Math.min(1, dt * 6); if (!block) s.g = Math.max(0, Math.min(1.04, s.g + (up ? 1 : dn ? -1 : 0) * dt * .13));
    if (s.tq > 1.2) { if (up) s.to = true; if (dn) s.tc = true; } if (up && s.tq < .9) s.tc = false; if (dn && s.tq < .9) s.to = false; heat(s, '', up || dn ? (block ? 2 : .9) : 0, dt);
  },
  diagram() {
    const d = new Dia(180, 874, '制御回路　交流200V'), r = s => s.up || s.dn; d.x += T(16, 20, '主回路　三相200V（単線図）', 'start', 'b') + T(166, 132, 'R相とT相を入れ替える');
    d.mw('M16 70H70', s => [s.p, r(s)]).mw('M94 70H130', s => [s.p, r(s)]).mw('M130 70V48H154', s => [s.p, s.up]).mw('M130 70V96H154', s => [s.p, s.dn]).mw('M178 48H214V70', s => [r(s), s.up]).mw('M178 96H214V70', s => [r(s), s.dn]).mw('M214 70H236M264 70H316', s => [r(s), r(s)]).mcon('MCCB', 82, 70, s => s.p).mcon('MCO', 166, 48, s => s.MCO).mcon('MCC', 166, 96, s => s.MCC);
    d.hit('MCCB', 60, 52, 44, 42, T(82, 92, 'MCCB')).hit('MCO', 144, 28, 88, 34, T(186, 45, 'MCO 開', 'start')).hit('MCC', 144, 80, 44, 36, T(166, 116, 'MCC 閉')).hit('THR', 228, 52, 44, 42, thrBox(236, 70) + T(250, 94, 'THR')).hit('M', 314, 42, 58, 58, mBox(342, 70), 'mM');
    d.row(210, [B('ST', 42, '停止', s => !s.ST, 'pb'), B('THR', 92, 'THR', s => !s.trip, 'th'), A('OP', 146, '開', s => s.OP, 'pb'), B('MCC', 194, 'MCC b', s => !s.MCC), B('LSO', 242, 'LS全開', s => !s.lo, 'fl'), B('TSO', 291, '開トルク', s => !s.to, 'pr'), L('MCO', 345)]).par(210, 122, 170, 262, [A('MCO', 146, 'MCO', s => s.MCO)]);
    d.wire([122, 210], [122, 350]).row(350, [A('CL', 146, '閉', s => s.CL, 'pb'), B('MCO', 194, 'MCO b', s => !s.MCO), B('LSC', 242, 'LS全閉', s => !s.lc, 'fl'), B('TSC', 291, '閉トルク', s => !s.tc, 'pr'), L('MCC', 345)], { from: [122, 350] }).par(350, 122, 170, 402, [A('MCC', 146, 'MCC', s => s.MCC)]);
    return d.row(476, [A('MCO', 100, 'MCO a', s => s.MCO), L('BK', 340, 'sol', 'ブレーキ解放')]).par(476, 60, 150, 528, [A('MCC', 100, 'MCC a', s => s.MCC)]).row(594, [A('MCO', 122, 'MCO a', s => s.MCO), L('L1', 340, 'lamp', '開動作中')]).row(646, [A('MCC', 122, 'MCC a', s => s.MCC), L('L2', 340, 'lamp', '閉動作中')]).row(698, [A('LSO', 122, 'LS全開 a', s => s.lo, 'fl'), L('L3', 340, 'lamp', '全開')]).row(750, [A('LSC', 122, 'LS全閉 a', s => s.lc, 'fl'), L('L4', 340, 'lamp', '全閉')]).row(810, [A('TSO', 122, '開トルク a', s => s.to, 'pr'), L('OL', 340, 'lamp', '過トルク')]).par(810, 80, 164, 856, [A('TSC', 122, '閉トルク a', s => s.tc, 'pr')]);
  },
  lit: s => ({ mM: s.up || s.dn }), read: s => [['ゲート開度', pc(s.g)], ['動き', s.up ? '開' : s.dn ? '閉' : '停止'], ['トルク', pc(s.tq)], ['ブレーキ', s.up || s.dn ? '解放' : '制動']],
  rows: [['開ボタン', s => s.OP], ['閉ボタン', s => s.CL], ['MCO 開', s => s.MCO], ['MCC 閉', s => s.MCC], ['ゲート開度', s => s.g, 1], ['トルク', s => s.tq / 1.6, 1], ['LS全開', s => s.lo], ['LS全閉', s => s.lc]],
  dev: { MCCB: ['配線用遮断器 MCCB', '盤の元電源です。'], MCO: ['開用接触器 MCO', 'R・S・Tの順にモータへつなぎ、ゲートを巻き上げます。b接点がMCCのコイルの手前に入っています。'], MCC: ['閉用接触器 MCC', 'R相とT相を入れ替えてつなぎ、モータを逆に回します。b接点がMCOのコイルの手前に入っています。'], THR: ['サーマルリレー THR', '過負荷が長く続くと、両方向とも止めます。'], OP: ['開ボタン', 'ゲートを上げます。'], CL: ['閉ボタン', 'ゲートを下げます。'], ST: ['停止ボタン', 'どちらの動きも止めます。途中の開度で止めることもできます。'], LSO: ['全開リミットスイッチ', 'ゲートが上がり切ると押され、MCOを切ります。閉じる側は切らないので、戻すことができます。'], LSC: ['全閉リミットスイッチ', '下がり切ると押され、MCCを切ります。'], TSO: ['開側トルクスイッチ', '上げる力が大きくなりすぎると動作します。リミットスイッチが故障したときの備えにもなります。'], TSC: ['閉側トルクスイッチ', '下げる途中で何かが挟まると動作します。'], BK: ['電磁ブレーキ', '通電している間だけブレーキがゆるみます。停電したら必ずかかるので、ゲートが落ちません。'], M: ['開閉装置のモータ', '減速機を通してドラムを回し、ロープを巻き取ります。'], GT: ['ゲート（扉体）', '水を止めたり、流したりする鋼の板です。'], TQ: ['トルク計', '普段の力に対する割合です。100%を大きく超えると、トルクスイッチが動作します。'], L1: ['開動作中', 'MCOが入ると点灯します。'], L2: ['閉動作中', 'MCCが入ると点灯します。'], L3: ['全開表示灯', '全開で点灯します。'], L4: ['全閉表示灯', '全閉で点灯します。'], OL: ['過トルク表示灯', 'トルクスイッチが動作すると点灯します。反対に動かすと消えます。'] },
  push: [['OP', '開'], ['ST', '停止'], ['CL', '閉']], extra: [['THR0', 'THRを復帰']], act: { THR0: s => { s.trip = false; s.th = Math.min(s.th, .8); return 'THRを復帰しました。'; } }, ops: [['jam', '故障', [[0, 'なし'], [1, '流木が挟まる'], [2, 'ゲートが固着']]], ['lsf', '全開リミットスイッチ', [[false, '正常'], [true, '動かない']]], ['p', 'MCCB', [[true, '入'], [false, '切・停電']], 'MCCB']],
  why(s) { if (!s.p) return '電源がありません。ブレーキがかかり、ゲートはその位置で止まっています。'; if (s.trip) return 'サーマルリレーが動作しました。原因を除いて復帰します。'; if (s.MCO && s.CL) return '開いている途中なので、「閉」を押してもMCCは入りません。先に停止を押します。'; if (s.MCC && s.OP) return '閉じている途中なので、「開」を押してもMCOは入りません。先に停止を押します。'; if (s.up) return 'ゲートを上げています。'; if (s.dn) return 'ゲートを下げています。'; if (s.tc) return '閉じる途中で力が大きくなりすぎ、止まりました。「開」で少し戻し、挟まった物を除きます。'; if (s.to) return s.g > .9 ? '全開リミットスイッチが働かず、トルクスイッチが止めました。' : '上げる力が大きくなりすぎ、止まりました。固着や凍結を疑います。'; if (s.lo) return '全開です。「閉」だけが働きます。'; if (s.lc) return '全閉です。「開」だけが働きます。'; return `${pc(s.g)}の開度で止まっています。`; },
  cams: { gate: [-7.8, -1, 0, 24, .35, .16], top: [-7.8, 5, 0, 13, .3, .22], sw: [4.8, 1, 0, 14, .35, .12] }, tags: [['M', -10.9, 7.2, 1, 'モータ'], ['BK', -8.6, 7.4, 1, 'ブレーキ'], ['GT', -7.8, -1.6, 1, 'ゲート'], ['LSO', -2.6, 3.4, 1, 'LS全開'], ['LSC', -2.6, -3.4, 1, 'LS全閉'], ['MCO', 3.4, 3.3, 1, 'MCO'], ['MCC', 6.4, 3.3, 1, 'MCC'], ['TQ', 4.6, -3.2, 1, 'トルク']],
  G: {
    open: { name: '開く・閉じる', init: {}, steps: [
      ['開ボタンを押す', '停止 → THR → 開ボタン → MCCのb接点 → 全開リミット → 開トルクと道がつながり、MCOが入って自己保持しました。同時にブレーキがゆるみます。', { do: s => s.OP = true, rel: '*', until: s => s.g > .05, hl: 'MCO OP BK', cam: 'gate' }],
      ['全開で止まる', '上がり切ると全開リミットスイッチが押され、MCOを切りました。人が見ていなくても、行き過ぎません。', { do: s => s.OP = false, rel: '*', until: s => s.lo && !s.MCO, hl: 'LSO MCO GT', cam: 'gate' }],
      ['もう一度「開」を押しても動かない', '全開リミットのb接点が開いたままなので、MCOには電流が流れません。切っているのは「開く側」だけなので、「閉」は働きます。', { do: s => s.OP = true, rel: '*', hl: 'MCO LSO MCC', cam: 'sw' }],
      ['閉じる', 'MCCが入ると、R相とT相が入れ替わります。三相モータは、3本のうちどれか2本を入れ替えると逆に回ります。', { do: s => { s.OP = false; s.CL = true; }, rel: '*', until: s => s.g < .6, hl: 'MCC M GT', cam: 'gate' }],
      ['全閉で止まる', '全閉リミットスイッチがMCCを切り、ブレーキがかかりました。', { do: s => s.CL = false, rel: '*', until: s => s.lc && !s.MCC, hl: 'LSC MCC BK', cam: 'gate' }] ] },
    lock: { name: '逆転のインタロック', init: { MCO: true, g: .3 }, steps: [
      ['開いている途中で「閉」を押す', 'MCOが入っているので、MCOのb接点が開いています。「閉」を押してもMCCは入りません。', { do: s => s.CL = true, rel: '*', hl: 'MCC MCO CL', cam: 'sw' }],
      ['もし両方が入ったら', 'MCOはRをR、TをTにつなぎ、MCCはRをT、TをRにつなぎます。両方が入ると、R相とT相が接触器の所で直接つながり、短絡します。', { rel: '*', hl: 'MCO MCC', cam: 'sw' }],
      ['先に止めてから、逆に動かす', '停止を押すとMCOが離れ、b接点が閉じて、やっとMCCが入れる状態になります。急な逆転は、モータや歯車にも大きな力をかけます。', { do: s => { s.CL = false; s.ST = true; }, rel: '*', until: s => !s.MCO, hl: 'ST MCO BK', cam: 'sw' }],
      ['閉じる', '今度はMCCが入りました。接触器どうしにも、同時に入らない機械的インタロックが付いた「可逆形」を使います。', { do: s => { s.ST = false; s.CL = true; }, rel: '*', until: s => s.MCC && s.g < .3, hl: 'MCC MCO GT', cam: 'gate' }] ] },
    jam: { name: '流木が挟まる', init: { g: .7, jam: 1 }, steps: [
      ['閉じる途中', 'ゲートを下げています。水の中に流木があることには、気づいていません。', { do: s => s.CL = true, rel: '*', until: s => s.g < .45, hl: 'MCC GT', cam: 'gate' }],
      ['挟まって、力が急に増える', 'ゲートが流木に当たって動けなくなりました。モータは回そうとするので、トルクが上がり続けます。', { do: s => s.CL = false, rel: 'MCO', until: s => s.tc, hl: 'TQ TSC GT', cam: 'gate' }],
      ['トルクスイッチがMCCを切る', '閉側トルクスイッチが動作して止まりました。THRは熱くなるまで時間がかかるので、すぐに止めたいときはトルクスイッチが先に働きます。', { rel: '*', hl: 'TSC MCC OL', cam: 'sw' }],
      ['少し戻してから、取り除く', '切れているのは「閉じる側」だけです。「開」で少し上げ、流木を除いてから、もう一度閉じます。無理に閉じ直すと、ロープや扉体を傷めます。', { do: s => s.OP = true, rel: '*', until: s => s.g > .55, hl: 'MCO TSC GT', cam: 'gate' }] ] },
    ls: { name: 'リミットスイッチが故障', init: { g: .8, lsf: true }, steps: [
      ['全開になっても止まらない', '全開リミットスイッチがさびて動きません。ゲートは上がり切っても、まだ上がろうとします。', { do: s => s.OP = true, rel: '*', until: s => s.g > 1.02, hl: 'LSO MCO GT', cam: 'gate' }],
      ['トルクスイッチが止める', '上の枠に当たってトルクが増え、開側トルクスイッチがMCOを切りました。大事な動きには、違う方法の停止を重ねておきます。', { do: s => s.OP = false, rel: '*', until: s => s.to && !s.MCO, hl: 'TSO MCO OL', cam: 'sw' }],
      ['止まり方のちがいに気づく', '全開の表示灯がつかず、過トルクの表示灯がついています。「止まったから大丈夫」ではなく、どのスイッチで止まったかを確かめると、故障を早く見つけられます。', { rel: '*', hl: 'L3 OL LSO', cam: 'all' }] ] },
  },
  build(X) {
    const { M, std, box, cyl, tube, at, k, P, ap, an, flow } = X, TH = THREE, conc = std(0x9b988d, 0, .9); X.panel(); X.wires(3.4, .6, [[6.4, 5.7], [4.1, 3], [.8, -.6], [-2.4, -6]]); X.MCCB('MCCB', 3.2, 4.9, .7); X.MC('MCO', 3.4, 1.9, .55); X.MC('MCC', 6.4, 1.9, .5); X.THR('THR', 3.4, -1.4, .56); X.label('MCO 開', 3.4, .7, 1.4, .9); X.label('MCC 閉', 6.4, .75, 1.4, .9); X.gauge('TQ', 5.2, -4.7, 1.4, 1.6, 'tq', 1.3); X.label('トルク', 5.2, -6.35, 1.2);
    X.lamp('L1', 8.6, 1.2, 0xff2a1a, '開中', .95); X.lamp('L2', 9.6, 1.2, 0x25d060, '閉中', .95); X.lamp('L3', 10.6, 1.2, 0xf4f0c0, '全開', .95); X.lamp('L4', 11.6, 1.2, 0xf4f0c0, '全閉', .95); X.lamp('OL', 10, -.9, 0xff8a1e, '過トルク', 1.2); X.push('OP', 8.7, -3.4, 0xc23a2c, '開', 1); X.push('ST', 10, -3.4, 0xe0b020, '停止', 1); X.push('CL', 11.3, -3.4, 0x2e9a57, '閉', 1);
    const gx = -7.8, gy = g => -4.1 + g * 5.4; P('w', box(1.4, 11.6, 3, conc, gx - 4.6, -.9, 0), box(1.4, 11.6, 3, conc, gx + 4.6, -.9, 0), box(10.6, .6, 3.4, conc, gx, 5.2, -.2), box(7.8, .5, 5, conc, gx, -6.5, -.4));
    /* 扉体、ロープ、水 */
    const leaf = at(new TH.Group(), gx, 0, 0); leaf.add(box(7.6, 4.2, .35, std(0x3f6f8c, .3, .5), 0, 0, 0), [-1.4, 0, 1.4].map(y => box(7.6, .25, .45, std(0x34596f, .3, .5), 0, y, .3)), [-2.5, 0, 2.5].map(x => box(.25, 4.2, .4, std(0x34596f, .3, .5), x, 0, .28)), [-2.4, 2.4].map(x => box(.5, .5, .5, M.dark, x, 2.3, 0))); P('GT', leaf); const rp = [-2.4, 2.4].map(x => { const c = cyl(.06, 1, M.steel, gx + x, 0, 0); c.userData.part = 'GT'; k.root.add(c); return c; });
    const wm = new TH.MeshPhysicalMaterial({ color: 0x3f8fb0, transparent: true, opacity: .36, roughness: .1, depthWrite: false }), up = box(7.8, 6.4, 3.4, wm, gx, -3.1, -2.1), dw = box(7.8, .9, 2.4, wm, gx, -5.9, 1.5); [up, dw].forEach(o => { o.userData.skip = true; k.root.add(o); }); const fl = [-3, -1.8, -.6, .6, 1.8, 3].map((v, i) => flow([['', gx + v, -4.4, -3], ['', gx + v, -5.7, -.4], ['', gx + v, -5.8, .6], ['', gx + v, -5.7, 3 + (i % 2) * .5]], { n: 12, color: 0x7fd4ff, size: .17, speed: .4 }));
    const log = cyl(.42, 4.4, std(0x6d4a2a, 0, .9), gx - .6, -4.3, .1, 'x'); log.rotation.x = .3; log.userData.part = 'GT'; k.root.add(log);
    /* 巻上機 */
    const r = X.motor('M', gx - 3.1, 6.5, .2, .55), dr = at(new TH.Group(), gx + 1, 6.6, .1); dr.add(cyl(.62, 4.6, M.steel, 0, 0, 0, 'x'), [-2.3, 2.3].map(x => cyl(.8, .18, M.dark, x, 0, 0, 'x')), box(4.4, .1, .14, M.red, 0, .62, 0)); P('M', dr, box(8.6, .2, 2, M.dark, gx, 5.6, .1)); const bs = [-1, 1].map(v => box(.5, .22, .7, M.red, gx - 1.75, 6.5 + v * .72, .2)); P('BK', bs, cyl(.55, .4, M.steel, gx - 1.75, 6.5, .2, 'x'), box(.7, .5, .9, M.grey, gx - 1.75, 7.7, .2));
    /* リミットスイッチ */
    const ls = (id, y, key) => { const a = at(new TH.Group(), gx + 4.6, y, 1.75); a.add(box(1.1, .12, .14, M.steel, -.5, 0, 0), cyl(.18, .2, M.black, -1.05, 0, 0, 'z')); P(id, box(.8, 1.1, .6, std(0xe0b020, 0, .5), gx + 4.8, y, 1.75), a); let v = 0; an.push((dt, S) => { v = ap(v, S[key] ? 1 : 0, 12, dt); a.rotation.z = -.5 + v * .5; }); }; ls('LSO', 2.6, 'lo'); ls('LSC', -4.1, 'lc'); let b = 0, pg = 0;
    X.power(3.4, [[.4, -6.3, .6], [-1.6, -6, 2.2], [-2.2, 4.8, 2.2], [gx - 2.4, 5.9, 1.4]], s => s.up || s.dn, .6);
    an.push((dt, S) => { const y = gy(S.g); leaf.position.y = y; rp.forEach(c => { const h = 6.3 - (y + 2.3); c.scale.y = h; c.position.y = y + 2.3 + h / 2; }); const v = S.g - pg; pg = S.g; dr.rotation.x += v * 26; r.rotation.x += v * 160; b = ap(b, S.up || S.dn ? 1 : 0, 12, dt); bs.forEach((o, i) => o.position.y = 6.5 + (i ? 1 : -1) * (.68 + b * .16)); fl.forEach(f => { f.on = S.g > .03; f.speed = .25 + S.g * .5; }); dw.scale.y = .4 + S.g * 1.5; dw.position.y = -6.3 + dw.scale.y * .45; log.visible = S.jam === 1; });
  }
};

/* ================= 遮断器と断路器 ================= */
const cur = s => s.ac && s.DA && s.DB && (s.CB || s.weld);
MC.dsorder = {
  id: 'dsorder', name: '遮断器と断路器の順序', h: 908, intro: '遮断器（52）は電流を切るための機器、断路器（89）は電流が流れていない回路を切り離すための機器です。断路器で負荷電流を切ると、アークが飛んで大事故になります。順番をまちがえても動かないように、接点でお互いを縛ります。',
  note: '電動操作の断路器を想定した代表的な考え方の回路です。手動操作の断路器では、52が切れているときだけ外れる鎖錠装置（インタロック）で同じ働きをさせます。遮断器を先に、断路器を後に開放することと、逆にした「生切り」が重大事故につながることは<a href="https://ohm-web-magazine.vercel.app/post/denkisyuninngijyutsusyateidens">OHMの年次点検の解説</a>を参考にしました。操作は、必ず職場の操作手順と指令に従ってください。',
  fresh: o => ({ p: true, ac: true, DA: true, DB: true, CB: true, ES: false, CI: false, CO: false, AO: false, AC: false, BO: false, BC: false, EI: false, EO: false, byp: false, arc: 0, burn: false, a: 1, b: 1, e: 0, ...o }), live: s => s.p, relays: [],
  step(s, n, dt, can) {
    const o = n.on; if (can('CB')) { if (o.T52) s.CB = false; else if (o.C52) s.CB = true; } const i = cur(s);
    if (can('DB')) { if (o.KBO && s.DB) { if (i) { s.arc = s.arc || .01; s.at = 'b'; } s.DB = false; } else if (o.KBC) s.DB = true; } if (can('DA')) { if (o.KAO && s.DA) { if (i) { s.arc = s.arc || .01; s.at = 'a'; } s.DA = false; } else if (o.KAC) s.DA = true; } if (can('ES')) { if (o.KEO) s.ES = false; else if (o.KEC) s.ES = true; }
  },
  phys(s, on, dt) { s.a = clampTo(s.a, s.DA ? 1 : 0, dt * 1.2); s.b = clampTo(s.b, s.DB ? 1 : 0, dt * 1.2); s.e = clampTo(s.e, s.ES ? 1 : 0, dt * 1.4); if (s.arc) { s.arc += dt; if (s.arc > 2.2) { s.arc = 0; s.burn = true; s.ac = false; } } },
  diagram() {
    const d = new Dia(196, 880, '直流制御回路　DC110V　P（＋）', 'N（−）'), I = s => cur(s) || s.arc > 0, b52 = (x, l = '52 b') => B('CB', x, l, s => !s.CB || s.byp), v1 = s => s.ac && (s.DA || s.arc > 0), v2 = s => v1(s) && s.CB, v3 = s => v2(s) && (s.DB || s.arc > 0);
    d.x += T(16, 20, '主回路（単線図）', 'start', 'b') + T(16, 50, '電源', 'start') + '<path class="s" d="M352 124H376M357 130H371M361 136H367M364 112V124"/>';
    d.mw('M16 66H70', s => [s.ac, I(s)]).mw('M94 66H154', s => [v1(s), I(s)]).mw('M178 66H238', s => [v2(s), I(s)]).mw('M262 66H342', s => [v3(s), I(s)]).mw('M300 66V112H318', s => [v3(s), false]).mw('M342 112H364', () => [0, 0]).mcon('DA', 82, 66, s => s.DA).mcon('CB', 166, 66, s => s.CB).mcon('DB', 250, 66, s => s.DB).mcon('ES', 330, 112, s => s.ES);
    d.hit('DA', 58, 42, 48, 52, T(82, 90, '89A') + T(82, 106, '電源側')).hit('CB', 142, 42, 48, 52, `<rect class="s" x="150" y="50" width="32" height="24"/>` + T(166, 90, '52')).hit('DB', 226, 42, 48, 52, T(250, 90, '89B') + T(250, 106, '負荷側')).hit('ES', 306, 94, 44, 40, T(318, 134, 'ES')).hit('LD', 340, 54, 46, 26, `<rect class="load" x="342" y="54" width="44" height="24"/>${T(364, 71, '負荷', 'middle', 'in')}`, 'gL');
    return d.row(222, [A('CO', 80, '52 切', s => s.CO, 'pb'), A('CB', 200, '52 a', s => s.CB), L('T52', 340, 'coil', '52T')]).row(284, [A('CI', 66, '52 入', s => s.CI, 'pb'), A('DA', 126, '89A a', s => s.DA && s.a > .98), A('DB', 188, '89B a', s => s.DB && s.b > .98), B('CB', 252, '52 b', s => !s.CB), L('C52', 340, 'coil', '52C')])
      .row(362, [A('BO', 80, '89B 開', s => s.BO, 'pb'), b52(180), A('DB', 256, '89B a', s => s.DB), L('KBO', 340, 'coil', 'B開')]).row(424, [A('BC', 66, '89B 閉', s => s.BC, 'pb'), b52(130), A('DA', 194, '89A a', s => s.DA), B('ES', 258, 'ES b', s => !s.ES), L('KBC', 340, 'coil', 'B閉')])
      .row(502, [A('AO', 66, '89A 開', s => s.AO, 'pb'), b52(130), B('DB', 194, '89B b', s => !s.DB || s.byp), A('DA', 258, '89A a', s => s.DA), L('KAO', 340, 'coil', 'A開')]).row(564, [A('AC', 66, '89A 閉', s => s.AC, 'pb'), b52(130), B('DB', 194, '89B b', s => !s.DB || s.byp), B('ES', 258, 'ES b', s => !s.ES), L('KAC', 340, 'coil', 'A閉')])
      .row(642, [A('EI', 66, 'ES 入', s => s.EI, 'pb'), B('DA', 138, '89A b', s => !s.DA && s.a < .02), B('DB', 214, '89B b', s => !s.DB && s.b < .02), L('KEC', 340, 'coil', 'ES入')]).row(704, [A('EO', 80, 'ES 切', s => s.EO, 'pb'), A('ES', 200, 'ES a', s => s.ES), L('KEO', 340, 'coil', 'ES切')])
      .row(770, [A('CB', 122, '52 a', s => s.CB), L('RL', 340, 'lamp', '52 入')]).row(820, [B('CB', 122, '52 b', s => !s.CB), L('GL', 340, 'lamp', '52 切')]).row(866, [B('CB', 122, '52 b', s => !s.CB), L('WL', 340, 'lamp', '89 操作可')]);
  },
  lit: s => ({ gL: cur(s) || s.arc > 0 }), read: s => [['電源', s.ac ? 'あり' : '停電'], ['89A', s.DA ? '入' : '切'], ['52', s.CB ? '入' : '切'], ['89B', s.DB ? '入' : '切'], ['負荷電流', s.arc > 0 ? 'アーク' : cur(s) ? '流れている' : 'なし']],
  rows: [['電源', s => s.ac], ['89A 電源側', s => s.DA], ['52 遮断器', s => s.CB], ['89B 負荷側', s => s.DB], ['ES 接地', s => s.ES], ['負荷電流', s => cur(s) || s.arc > 0], ['アーク', s => s.arc > 0]],
  dev: { CB: ['遮断器 52', '真空の中などでアークを消し、負荷電流や短絡電流を切ることができます。b接点が、断路器を動かす4つの回路すべてに入っています。'], DA: ['電源側断路器 89A', '電源と遮断器の間を、目に見える形で切り離します。アークを消すしくみがないので、電流は切れません。89は断路器の器具番号です。'], DB: ['負荷側断路器 89B', '遮断器と負荷の間を切り離します。負荷側から電気が戻ってくる（逆送）のも防ぎます。'], ES: ['接地開閉器 ES', '停電した部分を大地につなぎます。誤って電気が来ても、作業している人を守ります。89Aと89Bの両方が開いていないと入りません。'], LD: ['負荷', '変圧器などです。'], CO: ['52 切', '遮断器を切る指令です。断路器の状態に関係なく、いつでも切れます。'], CI: ['52 入', '断路器が2つとも入り切っているときだけ、投入できます。'], AO: ['89A 開', '52と89Bが切れているときだけ働きます。'], AC: ['89A 閉', '52と89Bが切れ、接地も外れているときだけ働きます。'], BO: ['89B 開', '52が切れているときだけ働きます。'], BC: ['89B 閉', '52が切れ、89Aが入っているときだけ働きます。'], EI: ['ES 入', '断路器が2つとも開いているときだけ働きます。'], EO: ['ES 切', '接地を外します。'], T52: ['52の引外しコイル', '遮断器を切ります。'], C52: ['52の投入コイル', '遮断器を入れます。'], KBO: ['89B 開操作', '89Bを開きます。'], KBC: ['89B 閉操作', '89Bを閉じます。'], KAO: ['89A 開操作', '89Aを開きます。'], KAC: ['89A 閉操作', '89Aを閉じます。'], KEC: ['ES 入操作', '接地します。'], KEO: ['ES 切操作', '接地を外します。'], RL: ['52「入」表示灯', '赤は「入」、充電中を表します。'], GL: ['52「切」表示灯', '緑は「切」を表します。'], WL: ['89 操作可', '52が切れ、断路器を動かしてよいことを示します。'] },
  push: [['CO', '52 切'], ['CI', '52 入'], ['BO', '89B 開'], ['BC', '89B 閉'], ['AO', '89A 開'], ['AC', '89A 閉'], ['EI', 'ES 入'], ['EO', 'ES 切']], extra: [['RS', '最初の状態に戻す']], act: { RS: s => { Object.assign(s, MC.dsorder.fresh({ byp: s.byp })); return '運転中の状態に戻しました。'; } },
  ops: [['byp', 'インタロック', [[false, '有効'], [true, '解除（してはいけない例）']]]],
  why(s) { if (s.arc) return '断路器の間にアークが飛んでいます。空気の中では消えません。'; if (s.burn) return '上位の遮断器が切れ、周りまで停電しました。「最初の状態に戻す」でやり直せます。'; if ((s.BO || s.AO) && s.CB && !s.byp) return '52が入っているので、断路器は動きません。52のb接点が道を切っています。'; if (s.AO && s.DB && !s.byp) return '89Bが入っているので、89Aは動きません。負荷側から先に開きます。'; if (s.BC && !s.DA) return '89Aが切れているので、89Bは閉じられません。電源側から先に閉じます。'; if (s.EI && (s.DA || s.DB)) return '断路器が2つとも開いていないので、接地できません。'; if (s.CI && !(s.DA && s.DB)) return '断路器が入り切っていないので、52は投入できません。'; if ((s.AC || s.BC) && s.ES) return '接地したままなので、断路器は閉じられません。先にESを切ります。'; if (s.byp) return 'インタロックを解除しています。負荷電流が流れたまま断路器を開くと、何が起きるか試せます。'; if (s.CB) return '運転中です。停電するには「52 切」から始めます。'; if (s.DB) return '52が切れました。次は「89B 開」です。'; if (s.DA) return '次は「89A 開」です。送電するなら「89B 閉」です。'; return s.ES ? '停電し、接地しました。検電の後に作業を始めます。戻すときは「ES 切」からです。' : '断路器が両方開きました。「ES 入」で接地できます。'; },
  cams: { up: [-7.6, 4, 0, 13, .3, .08], mid: [-7.6, .2, 0, 14, .3, .1], low: [-6.6, -4, 0, 14, .3, .1] }, tags: [['DA', -9.9, 4, .6, '89A 電源側'], ['CB', -10.4, .6, 1.2, '52 遮断器'], ['DB', -9.9, -2.6, .6, '89B 負荷側'], ['ES', -2.2, -4.2, .6, 'ES 接地'], ['LD', -10.4, -6, 1, '負荷']],
  G: {
    off: { name: '停電の順序（切る）', init: {}, steps: [
      ['運転中', '電源 → 89A → 52 → 89B → 負荷と、電流が流れています。この状態では、断路器の4つの操作回路は、52のb接点で全部切れています。', { hl: 'CB DA DB', cam: 'all' }],
      ['① 遮断器52を切る', '負荷電流を切るのは、必ず遮断器の役目です。アークは遮断器の中で消えました。', { do: s => s.CO = true, rel: '*', hl: 'T52 CB', cam: 'mid' }],
      ['② 負荷側の89Bを開く', '52のb接点が閉じ、断路器を動かせるようになりました。電流が流れていないので、火花も出ません。', { do: s => { s.CO = false; s.BO = true; }, rel: '*', until: s => s.b === 0, hl: 'KBO DB CB', cam: 'low' }],
      ['③ 電源側の89Aを開く', '負荷側を先に開くのは、もし52が切れていなかったときに備えるためです。89Bで事故になっても、52より負荷側の事故なので、52で切ることができます。89Aで起きると、上位の遮断器まで切れて停電が広がります。', { do: s => { s.BO = false; s.AO = true; }, rel: '*', until: s => s.a === 0, hl: 'KAO DA', cam: 'up' }],
      ['④ 検電して、接地する', '電気が来ていないことを検電器で確かめ、残っている電気を逃がしてから接地します。89Aと89Bが両方開いていないと、ESは入りません。', { do: s => { s.AO = false; s.EI = true; }, rel: '*', until: s => s.e === 1, hl: 'KEC ES DA DB', cam: 'low' }],
      ['停電の作業へ', '断路器が開いていることは、目で見て確かめられます。遮断器は中の接点が見えないので、「切」の表示だけでは安全とは言えません。だから2種類の機器を組み合わせます。', { do: s => s.EI = false, rel: '*', hl: 'DA DB ES', cam: 'all' }] ] },
    on: { name: '送電の順序（入れる）', init: { CB: false, DA: false, DB: false, ES: true, a: 0, b: 0, e: 1 }, steps: [
      ['接地を外す前は、入れられない', 'ESが入ったまま「89A 閉」を押しました。ESのb接点が開いているので動きません。接地したまま電気を送ると、そのまま地絡や短絡になります。', { do: s => s.AC = true, rel: '*', hl: 'KAC ES', cam: 'low' }],
      ['① 接地を外す', '作業した人が全員離れ、工具や接地器具が残っていないことを確かめてから外します。', { do: s => { s.AC = false; s.EO = true; }, rel: '*', until: s => s.e === 0, hl: 'KEO ES', cam: 'low' }],
      ['② 電源側の89Aを入れる', '切るときとは逆に、電源側から入れます。', { do: s => { s.EO = false; s.AC = true; }, rel: '*', until: s => s.a === 1, hl: 'KAC DA', cam: 'up' }],
      ['③ 負荷側の89Bを入れる', '89Aのa接点が閉じていないと、89Bは入りません。順番が接点で決められています。', { do: s => { s.AC = false; s.BC = true; }, rel: '*', until: s => s.b === 1, hl: 'KBC DB DA', cam: 'low' }],
      ['④ 最後に遮断器52を入れる', '断路器が2つとも入り切ってから、52を投入します。もし事故が残っていても、52なら保護リレーで切ることができます。', { do: s => { s.BC = false; s.CI = true; }, rel: '*', until: s => s.CB, hl: 'C52 CB DA DB', cam: 'all' }] ] },
    lock: { name: '順番をまちがえたら', init: {}, steps: [
      ['先に断路器を開こうとする', '運転中に「89B 開」を押しました。52が入っているのでb接点が開いていて、操作コイルには電流が流れません。断路器は動きませんでした。', { do: s => s.BO = true, rel: '*', hl: 'KBO CB DB', cam: 'low' }],
      ['89Aでも同じ', '「89A 開」には、52と89Bの2つの条件が入っています。どちらもそろっていません。', { do: s => { s.BO = false; s.AO = true; }, rel: '*', hl: 'KAO CB DB', cam: 'up' }],
      ['「動かない」には理由がある', '押しても動かないとき、鎖錠装置を外したり、手で無理に動かしたりしてはいけません。まず52の状態と、操作する機器をまちがえていないかを確かめます。', { do: s => s.AO = false, rel: '*', hl: 'CB WL', cam: 'all' }] ] },
    arc: { name: '生切りの危険', init: { byp: true }, steps: [
      ['インタロックを外してしまった', '点検のために接点を短絡し、そのまま戻し忘れた状態です。52が入っていても、断路器を動かせてしまいます。', { hl: 'KBO CB', cam: 'low' }],
      ['負荷電流が流れたまま、89Bを開く', '断路器の刃が離れても、電流は空気の中を流れ続けます。これがアークです。温度は数千度を超え、広がって隣の相や鉄の枠に触れると、短絡や地絡になります。', { do: s => s.BO = true, rel: '*', until: s => s.arc > .9, hl: 'DB KBO', cam: 'low' }],
      ['上位の遮断器が切れ、停電が広がる', 'やっとアークが消えましたが、上位の遮断器が切れて、周りの設備まで停電しました。操作した人が大やけどを負うおそれもあります。', { do: s => s.BO = false, rel: '*', until: s => s.burn, hl: 'DB LD', cam: 'all' }],
      ['防ぐために', 'インタロックを戻したことを必ず確かめる。操作の前に、機器の名前と番号を指さして声に出す。二人で確かめる。操作手順の順番どおりに進める。この4つが基本です。', { hl: 'CB DA DB', cam: 'all' }] ] },
  },
  build(X) {
    const { M, std, box, cyl, at, k, P, ap, an, flow } = X, TH = THREE, x0 = -7.6, por = std(0x8c4a2e, .1, .35); X.panel(); X.lamp('RL', 3.2, 4.6, 0xff2a1a, '52入'); X.lamp('GL', 5, 4.6, 0x25d060, '52切'); X.lamp('WL', 6.8, 4.6, 0xf4f0c0, '89操作可', 1.4);
    [['CI', 'CO', .9, '52'], ['BC', 'BO', -1.2, '89B'], ['AC', 'AO', -3.3, '89A'], ['EI', 'EO', -5.4, 'ES']].forEach(([a, b, y, n]) => { X.push(a, 9.1, y, 0xc23a2c, n + '入', 1.2); X.push(b, 11, y, 0x2e9a57, n + '切', 1.2); });
    /* 盤面の模擬母線: 機器の位置を色で示す */
    const mm = [['DA', 1.6, '89A'], ['CB', -.6, '52'], ['DB', -2.8, '89B'], ['ES', -5, 'ES']].map(([id, y, n]) => { const m = new TH.MeshStandardMaterial({ color: 0x222, emissive: 0xff3020, emissiveIntensity: 0 }), b = box(1, 1, .2, m, 4.2, y, -1.1); b.userData.skipHl = true; P(id, b); X.label(n, 6, y, 1.3, -1.2); return [id, m]; }); P('w', box(.14, 7.6, .1, M.black, 4.2, -1.5, -1.3));
    /* 断路器: 上の固定接触子、下の回転軸 */
    const arcs = {}, am = new TH.MeshBasicMaterial({ color: 0xffe9c0 }), hc = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), hx = hc.getContext('2d'), hg = hx.createRadialGradient(64, 64, 0, 64, 64, 64); hg.addColorStop(0, 'rgba(255,225,160,.9)'); hg.addColorStop(.35, 'rgba(255,150,50,.4)'); hg.addColorStop(1, 'rgba(255,110,20,0)'); hx.fillStyle = hg; hx.fillRect(0, 0, 128, 128); const halo = new TH.SpriteMaterial({ map: new TH.CanvasTexture(hc), transparent: true, blending: TH.AdditiveBlending, depthWrite: false });
    const ds = (id, y, key) => { const bl = at(new TH.Group(), x0, y - 1.15, .5); bl.add(box(.2, 2.35, .16, M.copper, -.16, 1.15, 0), box(.2, 2.35, .16, M.copper, .16, 1.15, 0), box(.6, .2, .3, M.steel, 0, 2.2, .1)); P(id, bl, box(1, .5, .7, M.brass, x0, y + 1.25, .4), box(1, .5, .7, M.brass, x0, y - 1.25, .4), [1.25, -1.25].map(v => [cyl(.34, 1.2, por, x0, y + v, -.6, 'z'), cyl(.5, .12, por, x0, y + v, -.35, 'z'), cyl(.5, .12, por, x0, y + v, -.75, 'z')]), box(1.6, 3.6, .25, M.grey, x0, y, -1.3)); let v = 1; an.push((dt, S) => { bl.rotation.z = (1 - S[key]) * -1.05; }); const g = new TH.Group(); for (let j = 0; j < 4; j++) { const m = X.tube([[0, 0, 0], [.1, .1, 0], [.2, .2, 0]], .05, am, false, 6); g.add(m); } const h = at(new TH.Sprite(halo), x0 + 1, y + 1, .5); g.userData.skip = true; h.userData.skip = true; k.root.add(g, h); arcs[key] = [g, h, y]; }; ds('DA', 4.1, 'a'); ds('DB', -2.7, 'b');
    /* 遮断器 */
    const mv = at(new TH.Group(), x0, 0, .3); mv.add(cyl(.2, 1.5, M.copper, 0, -.55, 0), cyl(.42, .16, M.silver, 0, .24, 0)); const cl = std(0x7a2f28, .1, .5); P('CB', box(3, 3, .3, cl, x0, .7, -1), box(3, 3, 2.3, X.clear, x0, .7, .2), cyl(.95, 1.9, X.clear, x0, .7, .3), cyl(.2, 1, M.copper, x0, 1.55, .3), cyl(.42, .16, M.silver, x0, 1, .3), mv); let c = 1; an.push((dt, S) => { c = ap(c, S.CB ? 1 : 0, 16, dt); mv.position.y = .66 - (1 - c) * .5; });
    /* 電線、負荷、接地開閉器 */
    P('w', cyl(.12, 1.2, M.copper, x0, 6.1, .4), cyl(.12, .7, M.copper, x0, 2.5, .4), cyl(.12, .6, M.copper, x0, -1.2, .4), cyl(.12, 1.1, M.copper, x0, -4.5, .4), cyl(.12, 3.4, M.copper, x0 + 1.7, -4.6, .4, 'x')); X.label('電源', x0 + 1.4, 6.4, 1.3, .6); P('LD', box(3, 1.6, 1.8, std(0x55606a, .3, .5), x0, -5.9, .2), [-.8, 0, .8].map(v => cyl(.16, .5, por, x0 + v, -4.9, .3)));
    const eb = at(new TH.Group(), x0 + 3.4, -6, .4); eb.add(box(.18, 1.5, .14, std(0x2e9a57, .3, .4), 0, .7, 0)); P('ES', eb, box(.5, .4, .5, M.brass, x0 + 3.4, -4.6, .4), box(.6, .35, .5, M.dark, x0 + 3.4, -6.1, .4), [1.2, .8, .4].map((w, i) => box(w, .07, .3, std(0x2e9a57), x0 + 3.4, -6.45 - i * .17, .4))); an.push((dt, S) => eb.rotation.z = (1 - S.e) * -1);
    const f = flow([['', x0, 6.7, .8], ['', x0, 2, .8], ['', x0, .7, .8], ['', x0, -4, .8], ['', x0, -5.2, .8]], { n: 34, size: .15, speed: .14 }); let t = 0;
    an.push((dt, S) => { t += dt; f.on = cur(S); mm.forEach(([id, m]) => { m.emissiveIntensity = S[id] ? .9 : 0; m.emissive.setHex(id === 'ES' ? 0x25d060 : 0xff3020); });
      for (const q in arcs) { const [g, h, y] = arcs[q], on = S.arc > 0 && S.at === q; g.visible = h.visible = on; if (!on) continue; const w = (1 - S[q]) * -1.05, bx = x0 - Math.sin(w) * 2.35, bY = y - 1.15 + Math.cos(w) * 2.35, r = i => Math.sin(t * 61 + i * 7.3) * .28 + Math.sin(t * 37 + i * 3.1) * .22; g.children.forEach((m, j) => { m.geometry.dispose(); const p = []; for (let i = 0; i <= 6; i++) { const u = i / 6, e = Math.sin(u * Math.PI); p.push(new TH.Vector3(x0 + (bx - x0) * u + e * r(i + j * 5) * 1.4, y + 1.2 + (bY - y - 1.2) * u + e * (.9 + r(i * 2 + j) * 1.2), .5 + e * r(i + j * 11))); } m.geometry = new TH.TubeGeometry(new TH.CatmullRomCurve3(p), 20, .05 + .03 * (j % 2), 5); }); h.position.set((x0 + bx) / 2, (y + 1.2 + bY) / 2 + .5, .6); h.scale.setScalar(4 + Math.sin(t * 50) * .5 + S.arc); } });
  }
};
})();
