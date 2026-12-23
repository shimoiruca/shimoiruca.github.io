/* 制御電源の3回路: 直流制御（遮断器）、交流制御（電磁接触器）、警報回路 */
(() => {
const { MC, Dia, A, B, L, T, heat } = window.SQ;
const bx = (d, dev, x, w, t, y = 34) => d.hit(dev, x - 3, y - 3, w + 6, 40, `<rect class="load" x="${x}" y="${y}" width="${w}" height="34" rx="4"/>${T(x + w / 2, y + 22, t)}`, 'b' + dev);

/* ---------------- 直流制御 ---------------- */
MC.dc = {
  id: 'dc', name: '直流制御（遮断器）', h: 640, intro: '遮断器は「停電や事故のときこそ動かしたい」機器。だから操作の電源を、所内の交流とは切り離された蓄電池から取ります。発電所や変電所ではDC110Vがよく使われます。',
  note: '学習用に簡略化した回路です。実物には投入ばねの蓄勢回路、反復投入を防ぐ回路（ポンピング防止）、引外し回路の断線監視などが加わります。52は交流遮断器の器具番号で、52aは遮断器が「入」のとき、52bは「切」のときに閉じる補助接点です。',
  fresh: o => ({ ac: true, bat: true, CB: true, CI: false, CO: false, R51: false, flt: 0, g1: false, g2: false, t: 0, ...o }), live: s => s.ac || s.bat, relays: [],
  step(s, n, dt, can) { const f = s.flt && s.CB; if (can('R51')) { if (!!f !== s.R51) { s.t += dt; if (s.t > .35) { s.R51 = !!f; s.t = 0; } } else s.t = 0; } if (can('CB')) { if (n.on.T52) { s.k = (s.k || 0) + dt; if (s.k > .15) { s.CB = false; s.k = 0; } } else if (n.on.C52) { s.k = (s.k || 0) + dt; if (s.k > .15) { s.CB = true; s.k = 0; } } else s.k = 0; } },
  diagram() { const d = new Dia(190, 600, '直流制御回路　DC110V　P（＋）', 'N（−）'); d.x += T(16, 20, '電源と主回路', 'start', 'b'); bx(d, 'AC', 16, 74, '所内交流'); bx(d, 'CH', 126, 62, '充電器'); bx(d, 'BAT', 300, 72, '蓄電池');
    d.mw('M90 51H126', s => [s.ac, s.ac]).mw('M188 51H244', s => [s.ac, s.ac]).mw('M244 51H300', s => [s.bat || s.ac, s.bat]).mw('M244 51V84', s => [s.ac || s.bat, s.ac || s.bat]); d.x += T(252, 82, '制御母線 P・Nへ', 'start');
    d.mw('M96 120H190', s => [1, s.CB]).mw('M214 120H310', s => [s.CB, s.CB]).mcon('CB', 202, 120, s => s.CB); d.hit('CB', 178, 100, 48, 46, T(202, 141, '52 主接点')); d.x += T(90, 125, '発電機', 'end') + T(316, 125, '送電線', 'start');
    return d.row(210, [A('CI', 90, 'CS 入', s => s.CI, 'pb'), B('CB', 200, '52b', s => !s.CB), L('C52', 340, 'coil', '52C')]).fault(44, 210, s => s.g1)
      .row(290, [A('CO', 90, 'CS 切', s => s.CO, 'pb'), A('CB', 270, '52a', s => s.CB), L('T52', 340, 'coil', '52T')]).par(290, 44, 150, 342, [A('R51', 90, '51 保護リレー', s => s.R51)]).fault(200, 290, s => s.g2)
      .row(410, [A('CB', 122, '52a', s => s.CB), L('RL', 340, 'lamp', 'RL 入')]).row(464, [B('CB', 122, '52b', s => !s.CB), L('GL', 340, 'lamp', 'GL 切')]).row(540, [L('LP', 110, 'lamp', 'LP', .2), L('LN', 290, 'lamp', 'LN', .2)]).earth(200, 540); },
  lit: s => ({ bAC: s.ac, bCH: s.ac, bBAT: s.bat }), read: (s, on) => [['所内交流', s.ac ? 'あり' : '停電'], ['制御電源', s.ac || s.bat ? 'DC110V' : 'なし'], ['遮断器', s.CB ? '入' : '切']],
  rows: [['所内交流', s => s.ac], ['CS 入', s => s.CI], ['CS 切', s => s.CO], ['51 動作', s => s.R51], ['52C 投入', (s, o) => o.C52], ['52T 引外し', (s, o) => o.T52], ['遮断器 入', s => s.CB], ['事故電流', s => s.flt && s.CB]],
  dev: { AC: ['所内交流電源', '発電所の中で使う交流200V。系統の事故や発電機の停止で失われることがあります。'], CH: ['充電器（整流器）', '交流を直流に変え、ふだんの制御電源を供給しながら蓄電池を満充電に保ちます。この使い方を「浮動充電」と呼びます。'], BAT: ['蓄電池', '停電した瞬間から、切れ目なく制御電源を引き継ぎます。2V前後の電池を直列に多数つないで約110Vにします。'], CB: ['真空遮断器 VCB（52）', '真空の容器の中で接点を開き、大きな事故電流を切ります。補助接点52a・52bは、主接点と一緒に動く小さな接点です。'], C52: ['投入コイル 52C', '電流が流れると機構の留め金が外れ、ばねの力で主接点を閉じます。'], T52: ['引外しコイル 52T', '電流が流れると留め金が外れ、主接点が一気に開きます。保護リレーの指令は、最後に必ずここへ届きます。'], CI: ['操作スイッチ CS（入）', '手を離すと中央に戻るスイッチ。遮断器を入れる指令を出します。操作スイッチの器具番号は3です。'], CO: ['操作スイッチ CS（切）', '遮断器を切る指令を出します。'], R51: ['過電流リレー 51', '短絡や過負荷を検出し、接点を閉じます。中のしくみは「3Dで分解」のデジタル形OCRで見られます。'], RL: ['「入」表示灯（赤）', '52aで点灯します。引外しコイルと同じ52aを使うので、点灯していれば制御電源と52aが生きている目安にもなります。'], GL: ['「切」表示灯（緑）', '52bで点灯します。'], LP: ['地絡検出灯 LP（P側）', 'LPとLNを直列につなぎ、真ん中を大地に接続しています。ふだんは2灯とも半分の明るさです。P側が地絡するとLPが消えます。'], LN: ['地絡検出灯 LN（N側）', 'P側が地絡すると、全部の電圧がかかって明るくなります。N側の地絡では、LPとLNの明るさが逆になります。'] },
  push: [['CI', 'CS 入'], ['CO', 'CS 切']], ops: [['ac', '所内交流', [[true, 'あり'], [false, '停電']]], ['bat', '蓄電池', [[true, '接続'], [false, '切り離し']]], ['flt', '送電線', [[0, '正常'], [1, '短絡事故']]], ['g1', 'P側の地絡', [[false, 'なし'], [true, 'あり']]], ['g2', '引外し線の地絡', [[false, 'なし'], [true, 'あり']]]],
  why(s, on) { if (!s.ac && !s.bat) return s.flt && s.CB ? '交流も蓄電池もないので、保護リレーが働いても遮断器を切れません。もっとも避けたい状態です。' : '制御電源がまったくありません。表示灯も消え、遮断器は操作できません。'; if (s.g1 && s.g2) return s.CB ? '2か所の地絡が大地を通ってつながり、引外しコイルに電流が流れています。' : '2か所が地絡しています。この状態では、遮断器を入れてもすぐに切れてしまいます。'; if (s.g1) return 'P側が1か所地絡。まだ動作に影響はありませんが、もう1か所地絡すると誤動作します。今のうちに場所を探します。'; if (s.g2) return s.CB ? '引外し線が1か所地絡。検出灯の明るさが偏っていますが、誤動作はまだ起きません。' : '引外し線が1か所地絡しています。'; if (s.flt && s.CB) return '短絡電流が流れています。51が動作し、引外しコイルに電流を流します。'; if (!s.ac) return '停電中ですが、蓄電池のおかげで遮断器を操作でき、表示灯も点灯しています。'; return s.CB ? '遮断器は「入」。CS切か保護リレーで切れます。' : `遮断器は「切」。${s.flt ? '送電線に事故が残っています。入れてもまた切れます。' : 'CS入で投入できます。'}`; },
  cams: { vcb: [-6.5, 2, 0, 19, .3, .14], bat: [-6.5, -3.6, 0, 18, .2, .25] }, tags: [['CB', -6.2, 6.6, 1, '遮断器 52'], ['C52', -8.6, -1.2, 1.6, '52C'], ['T52', -4.4, -1.2, 1.6, '52T'], ['BAT', -9.6, -3.5, 2.2, '蓄電池'], ['CH', -2.6, -2.6, 1.6, '充電器'], ['R51', 4.4, 5.9, 1.4, '51'], ['LP', 3.3, -2.1, 1.6, 'LP'], ['LN', 5.5, -2.1, 1.6, 'LN']],
  G: {
    close: { name: '遮断器を入れる・切る', init: { CB: false }, steps: [
      ['「切」の状態で待機', '蓄電池と充電器から、PとNの2本の母線に直流110Vが届いています。52bが閉じているので「切」の緑ランプが点灯中。52aは開いているので、引外しコイルに電流は流れません。', { hl: 'CB GL', cam: 'panel' }],
      ['CSを「入」にひねる', 'CS → 52b → 投入コイル52Cと道がつながりました。', { do: s => s.CI = true, hl: 'CI C52', cam: 'vcb' }],
      ['遮断器が入り、コイルの電流が自動で切れる', '主接点が閉じると同時に52bが開き、52Cの電流が切れました。投入コイルは短時間だけ流す設計なので、流しっぱなしで焼けないよう、遮断器自身の接点で切ります。', { rel: '*', hl: 'CB C52 RL', cam: 'vcb' }],
      ['手を離し、「切」にひねる', '今度は52aが閉じているので、CS切 → 52a → 引外しコイル52Tと道がつながります。', { do: s => { s.CI = false; s.CO = true; }, hl: 'CO T52', cam: 'panel' }],
      ['遮断器が切れる', '主接点が開き、52aも開いて52Tの電流が切れました。投入と引外しで補助接点を使い分けているのが、遮断器回路の特徴です。', { rel: '*', hl: 'CB T52 GL', cam: 'vcb' }] ] },
    trip: { name: '停電中でも事故を切る', init: {}, steps: [
      ['運転中', '遮断器は「入」。制御電源は充電器が供給し、蓄電池は満充電で待っています。', { hl: 'CH BAT', cam: 'bat' }],
      ['短絡事故で所内交流が失われる', '送電線で短絡が起き、電圧が大きく下がって充電器が止まりました。それでも蓄電池があるので、直流の母線は生きたままです。', { do: s => { s.ac = false; s.flt = 1; }, hl: 'AC CH BAT', cam: 'bat' }],
      ['過電流リレー51が動作', '51の接点が閉じ、蓄電池 → 51 → 52a → 引外しコイル52Tと電流が流れました。もし交流の制御電源だけだったら、ここで指令を出せません。', { rel: 'R51', until: s => s.R51, hl: 'R51 T52', cam: 'panel' }],
      ['遮断器が事故を切り離す', '主接点が開いて事故電流が止まりました。51が元に戻っても遮断器は切れたままです。「切」の表示灯も蓄電池で点灯しています。', { rel: '*', hl: 'CB T52 GL', cam: 'vcb' }] ] },
    earth: { name: '直流回路の地絡', init: {}, steps: [
      ['正常なとき', '直流の制御母線は大地につながない「非接地」で使います。検出灯LPとLNは直列で、どちらも半分の明るさです。', { hl: 'LP LN', cam: 'panel' }],
      ['P側が1か所地絡する', '電線の被覆が傷み、P側が大地に触れました。LPが消え、LNが明るくなって知らせます。非接地なので大きな電流は流れず、運転は続けられます。', { do: s => s.g1 = true, rel: 'R51', hl: 'LP LN', cam: 'panel' }],
      ['放置して、もう1か所が地絡する', '引外し線も大地に触れました。P → 大地 → 引外し線 → 52a → 52T。リレーもCSも動いていないのに、引外しコイルに電流が流れています。', { do: s => s.g2 = true, rel: 'R51', hl: 'T52', cam: 'vcb' }],
      ['事故がないのに遮断器が切れる', 'これが「2点地絡による誤動作」です。場所の組合せによっては、逆に切りたいとき切れない「誤不動作」やヒューズ切れにもなります。だから1点目の地絡で場所を探し、直します。', { rel: '*', hl: 'CB T52 LP LN', cam: 'all' }] ] },
  },
  build(X) {
    const { M, std, box, cyl, tube, winding, at, P, ap, an, flow, rbox } = X, TH = THREE, C = M.glass, xs = [-8.6, -6.4, -4.2];
    X.panel(); X.lamp('RL', 8.8, 1, 0xff2a1a, '入'); X.lamp('GL', 11.2, 1, 0x25d060, '切'); X.push('CI', 8.9, -2, 0xc23a2c, 'CS 入'); X.push('CO', 11.1, -2, 0x2e9a57, 'CS 切');
    P('gp', box(5.4, 3.6, .25, M.grey, 4.4, -3, 1.1), box(1, 2, .3, M.grey, 4.4, -3, -.1)); X.lamp('LP', 3.3, -3, 0xffd9a0, 'LP'); X.lamp('LN', 5.5, -3, 0xffd9a0, 'LN'); X.label('直流地絡検出', 4.4, -1.65, 2.6);
    const fm = new TH.MeshStandardMaterial({ color: 0x0c0c0c }), sm = X.lampMat(0xff8a1e), fg = box(.9, .5, .1, fm, 4.4, 2.6, 1.55), led = cyl(.12, .1, sm, 5.4, 4.4, 1.55, 'z'); fg.userData.skipHl = led.userData.skipHl = true; P('R51', cyl(2, 1.6, M.black, 4.4, 3.6, .5, 'z'), cyl(1.8, .1, std(0x2b2d2d), 4.4, 3.6, 1.35, 'z'), [-.9, 0, .9].map(v => cyl(.3, .25, M.grey, 4.4 + v, 3.5, 1.5, 'z')), box(1.4, .5, .06, M.black, 4.1, 4.4, 1.42), fg, led); X.label('51 過電流', 4.4, 1.25, 1.9);
    /* 真空遮断器 */
    const mov = new TH.Group(); P('CB', box(8.2, 2.4, 2.6, std(0xb9b6a8, .1, .5), -6.4, -.9, -.6), xs.map(x => [cyl(.85, 3, C, x, 4, 0), cyl(.9, .2, M.steel, x, 5.5, 0), cyl(.9, .2, M.steel, x, 2.5, 0), cyl(.2, 1.4, M.copper, x, 5, 0), cyl(.5, .22, M.copper, x, 4.35, 0), box(.7, .3, 2.2, M.copper, x, 5.8, -.8), box(.7, .3, 2.2, M.copper, x, 2.1, -.8), box(.25, 5.2, .25, M.cream, x, 3.6, -1.9)]).flat(), mov);
    xs.forEach(x => mov.add(cyl(.5, .22, M.copper, x, 4.1, 0), cyl(.18, 2.2, M.copper, x, 3, 0), cyl(.3, 1.4, std(0xc9a13b, 0, .5), x, 1.3, 0))); mov.add(box(5.6, .25, .4, M.steel, -6.4, .6, 0));
    [['C52', -8.6, M.copper], ['T52', -4.4, std(0xb3261e, .3, .4)]].forEach(([id, x, mt]) => { const pl = cyl(.18, 1.5, M.steel, x, -.6, 1); P(id, winding(.55, 1, 9, mt, x, -1.3, 1), pl, box(1.4, .15, 1.3, M.dark, x, -1.95, 1)); const f = flow([['', x, -1.8, 1], ['', x, -.8, 1], ['', x + .85, -.8, 1], ['', x + .85, -1.8, 1]], { n: 12, closed: true, color: 0x2f7dff, size: .11, speed: .6 }); let a = 0; an.push((dt, S, on) => { f.on = on[id]; a = ap(a, on[id] ? 1 : 0, 16, dt); pl.position.y = -.6 + a * .35; }); });
    const am = new TH.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: .9 }), arcs = xs.map(x => { const a = cyl(.22, .5, am, x, 4.1, 0); a.userData.skip = true; X.k.root.add(a); return a; });
    const fl = xs.map(x => flow([['', x, 5.8, -2], ['', x, 5.8, .3], ['', x, 4.2, .3], ['', x, 2.1, .3], ['', x, 2.1, -2]], { n: 16, size: .13, speed: .15 })); let a = 0, arc = 0, was = null;
    an.push((dt, S) => { if (was && !S.CB) arc = .35; was = S.CB; arc = Math.max(0, arc - dt); arcs.forEach(q => q.visible = arc > 0); a = ap(a, S.CB ? 1 : 0, 14, dt); mov.position.y = -.75 * (1 - a) + .03; fl.forEach(f => { f.on = S.CB; f.speed = S.flt ? .9 : .15; }); fm.color.set(S.R51 || (S.flt && !S.CB) ? 0xff6a13 : 0x0c0c0c); sm.emissiveIntensity = S.flt && S.CB ? 1.6 : 0; });
    /* 蓄電池と充電器 */
    const cell = std(0xe9e6da, 0, .4), acid = new TH.MeshPhysicalMaterial({ color: 0x8fb7c9, transparent: true, opacity: .5, depthWrite: false }), cells = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const x = -12.4 + i * 1.15, z = r * 1.5 - .4; cells.push(box(1, 1.5, 1.3, acid, x, -4.6, z), box(1.02, .18, 1.32, cell, x, -3.8, z), cyl(.12, .3, M.red, x - .25, -3.6, z), cyl(.12, .3, M.blue, x + .25, -3.6, z)); if (i) cells.push(box(.65, .08, .14, M.copper, x - .57, -3.45, z)); }
    P('BAT', cells, box(7.6, .25, 3.2, M.dark, -9.5, -5.5, .35), [-13, -6].flatMap(x => [-1, 1.7].map(z => box(.25, 1.1, .25, M.dark, x, -6.1, z)))); const cm = X.lampMat(0x30e070), cl = cyl(.18, .15, cm, -2.6, -3, 1.55, 'z'); cl.userData.skipHl = true; P('CH', rbox(2.8, 4, 2.6, .12, std(0x8d9a93, .1, .5), -2.6, -4.6, .2), box(1.8, .8, .05, M.black, -2.6, -3.8, 1.55), cl, [0, 1, 2, 3].map(i => box(1.8, .08, .05, M.dark, -2.6, -5 - i * .25, 1.55)));
    const f1 = flow([['', -5.9, -4.6, 1.9], ['', -4.2, -6.7, 2], ['', .6, -6.7, 1.6], ['', 1.6, -6, .6], ['', 4.4, -5, .6]], { n: 18, size: .13, speed: .2 }), f2 = flow([['', -1.3, -4.6, 1.6], ['', -.6, -6.6, 1.6], ['', 1.4, -6, .6], ['', 4.4, -5, .6]], { n: 12, color: 0x25a060, size: .13, speed: .2 }), f3 = flow([['', -1.2, -4.2, 1.7], ['', -1, -2.6, 1.8], ['', -6, -2.8, 2], ['', -6.4, -3.4, 1.8]], { n: 10, color: 0x25a060, size: .1, speed: .15 });
    an.push((dt, S) => { f1.on = S.bat && !S.ac; f2.on = S.ac; f3.on = S.ac && S.bat; cm.emissiveIntensity = S.ac ? 1.6 : 0; });
  }
};

/* ---------------- 交流制御 ---------------- */
MC.ac = {
  id: 'ac', name: '交流制御（電磁接触器）', h: 520, intro: 'ポンプやファンなど「電源が止まれば一緒に止まってよい」機器の回路。動力の交流から制御用変圧器で100Vをつくるだけなので、簡単で安く、数の多い補機に向いています。',
  note: '学習用に簡略化した回路です。瞬間的な電圧低下でもMCが離れることがあるため、止めたくない補機には、電圧が戻ったあと決まった時間差で自動再始動させる回路を加えることがあります。',
  fresh: o => ({ p: true, ac: true, F: true, ON: false, OFF: false, MC: false, trip: false, th: .5, g: false, ...o }), live: s => s.p && s.ac && s.F, relays: [{ k: 'MC' }],
  step(s, n, dt, can) { if (n.short > 5 && can('F')) { s.k = (s.k || 0) + dt; if (s.k > .04) { s.F = false; s.k = 0; } } }, phys(s, on, dt) { heat(s, '', s.p && s.ac && s.MC ? 1 : 0, dt); },
  diagram() { const d = new Dia(190, 460, '交流制御回路　AC100V', '接地側'); d.x += T(16, 20, '電源', 'start', 'b'); bx(d, 'AC', 16, 82, '動力 200V'); bx(d, 'TR', 138, 96, '制御用変圧器'); bx(d, 'F', 278, 72, 'ヒューズ F');
    d.mw('M98 51H138', s => [s.ac && s.p, s.ac && s.p]).mw('M234 51H278', s => [s.ac && s.p, s.ac && s.p && s.F]).mw('M350 51H372V104H16V190', s => [s.ac && s.p && s.F, s.ac && s.p && s.F]);
    d.row(210, [B('OFF', 58, 'PB-OFF', s => !s.OFF, 'pb'), A('ON', 122, 'PB-ON', s => s.ON, 'pb'), B('THR', 256, 'THR 95-96', s => !s.trip, 'th'), L('MC', 340)]).par(210, 90, 160, 258, [A('MC', 122, 'MC 自己保持', s => s.MC)]).fault(204, 210, s => s.g)
      .row(330, [A('MC', 122, 'MC', s => s.MC), L('RL', 340, 'lamp', 'RL 運転')]).row(390, [B('MC', 122, 'MC', s => !s.MC), L('GL', 340, 'lamp', 'GL 停止')]).earth(388, 460); return d; },
  lit: s => ({ bAC: s.ac && s.p, bTR: s.ac && s.p, bF: s.F && s.ac && s.p }), read: s => [['交流電源', s.ac && s.p ? 'あり' : 'なし'], ['ヒューズ', s.F ? '正常' : '溶断'], ['ファン', s.MC && s.ac ? '運転' : '停止']],
  rows: [['交流電源', s => s.ac && s.p], ['ヒューズ', s => s.F], ['PB-ON', s => s.ON], ['PB-OFF', s => s.OFF], ['MCコイル', (s, o) => o.MC], ['MC', s => s.MC], ['RL 運転', (s, o) => o.RL]],
  dev: { AC: ['動力電源（交流200V）', 'モータを回す電源。制御の電源もここから分けてもらいます。'], TR: ['制御用変圧器', '200Vを100Vに下げます。同時に、動力回路と制御回路を電気的に切り離す役目もします。'], F: ['制御回路のヒューズ', '制御回路の短絡や地絡で切れ、火災や誤動作を防ぎます。'], MCCB: ['配線用遮断器 MCCB', '動力と制御の元電源です。'], MC: ['電磁接触器 MC', '交流用のコイル。電流が1秒間に100回または120回ゼロになるので、磁極に銅の輪（くま取りコイル）を付けて、うなりと振動を防ぎます。'], THR: ['サーマルリレー THR', '過負荷でb接点を開き、MCのコイルを切ります。'], ON: ['始動ボタン PB-ON', '押している間だけ閉じます。'], OFF: ['停止ボタン PB-OFF', '押している間だけ開きます。'], RL: ['運転表示灯', 'MCのa接点で点灯します。'], GL: ['停止表示灯', 'MCのb接点で点灯します。停電すると、停止中でも消えます。'], M: ['換気ファン M', '電源が止まれば一緒に止まってかまわない補機の例です。'] },
  push: [['ON', '始動'], ['OFF', '停止']], extra: [['F0', 'ヒューズ交換']], act: { F0: s => { if (s.g) return '地絡が残ったまま交換すると、また切れます。先に原因を直してください。'; s.F = true; return 'ヒューズを交換しました。'; } }, ops: [['p', 'MCCB', [[true, '入'], [false, '切']], 'MCCB'], ['ac', '交流電源', [[true, 'あり'], [false, '停電']], 'AC'], ['g', '制御線の地絡', [[false, 'なし'], [true, 'あり']]]],
  why(s) { if (!s.p) return 'MCCBが切れています。'; if (!s.ac) return '停電中。制御電源も同時に失われ、MCも表示灯も働きません。'; if (!s.F) return s.g ? 'ヒューズが切れました。地絡を直してから交換します。' : 'ヒューズが切れています。交換してください。'; if (s.g && !s.MC) return 'PB-ONの先が地絡していますが、まだ電圧がかかっていないので気づけません。始動した瞬間にヒューズが切れます。'; return s.MC ? '自己保持で運転中。停電させると、復電しても止まったままになります。' : '停止中。始動ボタンを押してください。'; },
  cams: { mc: [4.7, .7, 0, 14, .62, .22], tr: [-7, 1.6, 0, 18, .25, .16] }, tags: [['TR', -8.8, 5, 1.6, '制御用変圧器'], ['F', -3, 4.4, 1.4, 'ヒューズ'], ['M', -8.4, -2.6, 1.6, '換気ファン'], ['MCCB', 3.7, 5.3, 1, 'MCCB'], ['MC', 4.6, 2.2, 1.3, 'MC'], ['THR', 4.6, -2, 1.3, 'THR']],
  G: {
    loss: { name: '停電すると止まる', init: {}, steps: [
      ['交流から制御電源をつくる', '動力の200Vを制御用変圧器で100Vに下げ、ヒューズを通して左の母線へ。電池は使いません。右の母線は大地につないであります。', { hl: 'AC TR F', cam: 'tr' }],
      ['始動ボタンで運転する', 'MCが動作し、自己保持します。ここまでは排水ポンプの手動運転と同じです。', { do: s => s.ON = true, rel: '*', hl: 'ON MC M', cam: 'panel' }],
      ['停電する', '動力と一緒に制御電源もなくなり、MCが離れました。表示灯もすべて消えています。直流制御とのいちばん大きな違いです。', { do: s => { s.ON = false; s.ac = false; }, rel: '*', hl: 'AC MC GL', cam: 'all' }],
      ['復電しても、勝手に動かない', '電源が戻っても自己保持が切れているので、停止したままです。停電中に点検していた人が巻き込まれるのを防ぎます。交流制御の「一緒に止まる」性質が、ここでは安全に働きます。', { do: s => s.ac = true, rel: '*', hl: 'MC GL', cam: 'all' }] ] },
    earth: { name: '地絡するとヒューズが切れる', init: { MC: true, th: 1 }, steps: [
      ['運転中', '交流制御では、変圧器の2次側の片方を大地につなぐのが一般的です。コイルは必ず接地側（右の母線）に置き、接点は反対側にまとめます。', { hl: 'MC TR', cam: 'panel' }],
      ['制御線が地絡する', '接点とコイルの間の電線が大地に触れました。左の母線 → 接点 → 大地 → 右の母線と、コイルを通らない大きな電流が流れます。', { do: s => s.g = true, hl: 'F', cam: 'tr' }],
      ['ヒューズが切れ、止まる', '制御電源が失われ、MCが離れました。地絡は1か所目ですぐにわかり、しかも必ず「止まる側」に働きます。もしコイルを左側に置いていたら、地絡しただけでコイルに電流が流れて動き出すおそれがあります。', { rel: '*', hl: 'F MC M', cam: 'all' }] ] },
  },
  build(X) {
    const { M, std, box, cyl, tube, winding, at, P, ap, an, flow } = X, TH = THREE, C = M.glass; X.panel(); X.wires(4.55, 1, [[6.4, 5.7], [3.5, 2.7], [-1.1, -1.75], [-4.75, -6]]); X.MCCB('MCCB', 3.7, 4.6); X.MC('MC', 4.55, .8); X.THR('THR', 4.55, -3.25); X.lamp('RL', 8.8, 0, 0xff2a1a, '運転'); X.lamp('GL', 11.2, 0, 0x25d060, '停止'); X.push('ON', 8.9, -3, 0xc23a2c, '始動'); X.push('OFF', 11.1, -3, 0x2e9a57, '停止');
    P('TR', box(5, .7, 1.4, M.lami, -8.8, 4.2, 0), box(5, .7, 1.4, M.lami, -8.8, .4, 0), box(.7, 4.4, 1.4, M.lami, -10.95, 2.3, 0), box(.7, 4.4, 1.4, M.lami, -6.65, 2.3, 0), winding(.95, 2.7, 22, M.copper, -10.95, 2.3, 0), winding(.95, 2.7, 11, std(0xe0b64a, .7, .35), -6.65, 2.3, 0), box(6.4, .3, 3, M.dark, -8.8, -.1, 0)); X.label('200V', -10.95, 5.1, 1.3, .8); X.label('100V', -6.65, 5.1, 1.3, .8);
    const fx = flow([['', -10.95, .4, .8], ['', -10.95, 4.2, .8], ['', -6.65, 4.2, .8], ['', -6.65, .4, .8]], { n: 26, closed: true, color: 0x2f7dff, size: .14, speed: .2 });
    const el = cyl(.05, 1.8, M.silver, -3, 2.6, 0), b1 = cyl(.05, .6, M.silver, -3, 3.2, 0), b2 = cyl(.05, .6, M.silver, -3, 2, 0), so = at(new TH.Mesh(new TH.SphereGeometry(.42, 16, 12), new TH.MeshBasicMaterial({ color: 0x5a4a3a, transparent: true, opacity: .55 })), -3, 2.6, 0); P('F', cyl(.42, 1.8, C, -3, 2.6, 0), cyl(.46, .5, M.brass, -3, 3.7, 0), cyl(.46, .5, M.brass, -3, 1.5, 0), box(1.5, 3.4, .3, M.black, -3, 2.6, -.65), el, b1, b2, so);
    P('w', tube([[-5.7, 3, .3], [-4.4, 4.3, .4], [-3, 4.4, .2], [-3, 3.9, 0]], .09, M.wire), tube([[-3, 1.3, 0], [-2.8, .3, .4], [-.6, .2, .6], [1.3, .4, .6]], .09, M.wire)); const cf = flow([['', -5.7, 3, .5], ['', -4.4, 4.3, .6], ['', -3, 4.4, .5], ['', -3, 1.3, .5], ['', -.6, .2, .8], ['', 1.6, .4, .8]], { n: 18, size: .12, speed: .2 });
    const r = X.motor('M', -8.8, -4.6, 0, .95), fan = at(new TH.Group(), -5.9, -4.6, 0); for (let i = 0; i < 4; i++) { const g = new TH.Group(), b = box(.1, 1.3, .7, std(0x4b6a86, .1, .5), 0, .95, 0); b.rotation.y = .6; g.add(b); g.rotation.x = i * Math.PI / 2; fan.add(g); } fan.add(cyl(.32, .5, M.dark, 0, 0, 0, 'x')); P('M', fan, at(new TH.Mesh(new TH.TorusGeometry(1.85, .12, 10, 50), M.dark), -5.9, -4.6, 0).rotateY(Math.PI / 2), box(6, .3, 3, M.dark, -8, -6.6, 0), box(.3, .5, 2, M.dark, -5.9, -6.4, 0));
    X.power(4.55, [[.6, -6.2, .6], [-4, -6.3, 2.2], [-8.6, -6.2, 2.2], [-8.8, -4.8, 1.3]], s => s.p && s.ac && s.MC); const air = [-.9, 0, .9].map(z => flow([['', -5.6, -4.6 + z * .6, z], ['', -1.2, -4.6 + z * .8, z]], { n: 7, color: 0x9fc8ff, size: .11, speed: .6 })); let v = 0;
    an.push((dt, S, on) => { const live = S.p && S.ac, run = live && S.MC; v = ap(v, run ? 14 : 0, 1.6, dt); r.rotation.x += v * dt; fan.rotation.x = r.rotation.x; air.forEach(f => f.on = v > 5); fx.on = live; cf.on = live && S.F; cf.speed = S.g && S.MC ? 1.2 : .2; el.visible = S.F; b1.visible = b2.visible = so.visible = !S.F; });
  }
};

/* ---------------- 警報回路 ---------------- */
MC.alarm = {
  id: 'alarm', name: '警報回路', h: 916, intro: '異常を人に知らせる回路。音で気づかせ、表示で場所を示し、原因を直すまで記録を残します。停電のときこそ必要なので、直流の制御電源を使うのが一般的です。',
  note: '重故障はベル、軽故障はブザーと、音を分ける使い方が広く見られます。ただし区分や音は設備ごとに決めるもので、最近は電子音や監視画面も使われます。30は故障表示、28は警報を表す器具番号です。',
  fresh: o => ({ p: true, FA: false, FB: false, A30: false, B30: false, XA: false, XB: false, STP: false, RST: false, TST: false, ...o }), live: s => s.p, relays: [{ k: 'A30' }, { k: 'B30' }, { k: 'XA' }, { k: 'XB' }],
  diagram() { const d = new Dia(56, 896, '警報回路　DC110V　P（＋）', 'N（−）'); const lat = (y, a, b, l) => d.row(y, [B('RST', 58, 'PB 復帰', s => !s.RST, 'pb'), A(a, 122, l, s => s[a]), L(b, 340, 'coil', b === 'A30' ? '30A' : '30B')]).par(y, 90, 160, y + 46, [A(b, 122, b === 'A30' ? '30A 保持' : '30B 保持', s => s[b])]); lat(84, 'FA', 'A30', '51 短絡'); lat(188, 'FB', 'B30', '49 過負荷');
    const st = (y, r, x) => d.row(y, [A(r, 58, r === 'A30' ? '30A' : '30B', s => s[r]), A('STP', 122, '警報停止', s => s.STP, 'pb'), L(x, 340)]).par(y, 90, 160, y + 46, [A(x, 122, x + ' 保持', s => s[x])]); st(296, 'A30', 'XA'); st(404, 'B30', 'XB');
    d.row(510, [A('A30', 58, '30A', s => s.A30), B('XA', 122, 'XA', s => !s.XA), L('BL', 340, 'bell', 'ベル BL')]).row(566, [A('B30', 58, '30B', s => s.B30), B('XB', 122, 'XB', s => !s.XB), L('BZ', 340, 'bz', 'ブザー BZ')]);
    const lp = (y, r, l, t) => d.row(y, [A(r, 122, r === 'A30' ? '30A' : '30B', s => s[r]), L(l, 340, 'lamp', t)]).par(y, 80, 170, y + 60, [A('TST', 122, 'ランプ試験', s => s.TST, 'pb')]); lp(640, 'A30', 'LA', '重故障 表示'); lp(780, 'B30', 'LB', '軽故障 表示'); return d; },
  read: (s, on) => [['重故障', s.A30 ? '記憶中' : 'なし'], ['軽故障', s.B30 ? '記憶中' : 'なし'], ['音', [on.BL && 'ベル', on.BZ && 'ブザー'].filter(Boolean).join('・') || 'なし']],
  rows: [['51 接点', s => s.FA], ['49 接点', s => s.FB], ['30A 記憶', s => s.A30], ['30B 記憶', s => s.B30], ['ベル', (s, o) => o.BL], ['ブザー', (s, o) => o.BZ], ['重故障表示', (s, o) => o.LA], ['軽故障表示', (s, o) => o.LB], ['警報停止', s => s.STP], ['復帰', s => s.RST]],
  dev: { FA: ['重故障の接点（51 短絡）', '主機や送電を止めるような事故。遮断器を切る指令とは別の接点で、警報回路にも知らせます。'], FB: ['軽故障の接点（49 過負荷）', '予備機で運転を続けられるような異常。すぐには止まりませんが、早めの点検が必要です。'], A30: ['故障表示リレー 30A（重故障）', '一瞬だけの信号でも自己保持で記憶します。復帰ボタンを押すまで表示を残します。'], B30: ['故障表示リレー 30B（軽故障）', '軽故障の信号を記憶します。'], XA: ['ベル停止リレー XA', '警報停止ボタンが押されたことを記憶し、ベルだけを止めます。30Aが復帰すると一緒に戻り、次の故障に備えます。'], XB: ['ブザー停止リレー XB', '警報停止ボタンが押されたことを記憶し、ブザーだけを止めます。'], BL: ['ベル BL（重故障）', 'すぐに対応が必要な故障を知らせます。'], BZ: ['ブザー BZ（軽故障）', '注意が必要な異常を知らせます。'], LA: ['重故障の表示窓', '30Aで点灯。音を止めても、表示は消えません。'], LB: ['軽故障の表示窓', '30Bで点灯します。'], STP: ['警報停止ボタン', '音だけを止めます。「気づきました」という合図です。'], RST: ['表示復帰ボタン', '記憶を消します。原因が残っている間は、押しても消えません。'], TST: ['ランプ試験ボタン', 'すべての表示を点灯させ、球切れがないか確かめます。日常点検で使います。'] },
  push: [['STP', '警報停止'], ['RST', '表示復帰'], ['TST', 'ランプ試験']], ops: [['FA', '重故障 51', [[false, 'なし'], [true, '発生']], 'FA'], ['FB', '軽故障 49', [[false, 'なし'], [true, '発生']], 'FB'], ['p', '制御電源', [[true, 'あり'], [false, 'なし']]]],
  why(s, on) { if (!s.p) return '制御電源がないので、故障が起きても音も表示も出ません。そのため、制御電源がなくなったことは別の電源で知らせるようにします。'; if (on.BL || on.BZ) return `${[on.BL && 'ベル', on.BZ && 'ブザー'].filter(Boolean).join('と')}が鳴っています。警報停止で音を止め、表示窓で場所を確かめます。`; if (s.A30 || s.B30) return s.FA || s.FB ? '音は止まりましたが、原因が残っています。復帰ボタンを押しても表示は消えません。' : '原因はなくなりました。表示復帰ボタンで記憶を消せます。'; return '異常なし。故障を発生させるか、ランプ試験を押してみてください。'; },
  cams: { ann: [5.4, 1.2, 0, 19, .2, .08], eq: [-6.5, 0, 0, 22, .2, .15] }, tags: [['FA', -8, 5.6, 1.4, '変圧器（51）'], ['FB', -8, -2.4, 1.6, 'ポンプ（49）'], ['LA', 3.2, 6.05, 1, '重故障窓'], ['LB', 6.4, 6.05, 1, '軽故障窓'], ['BL', 9, 1.5, 1.6, 'ベル'], ['BZ', 11, 1.5, 1.6, 'ブザー'], ['A30', 3.1, -.5, 1, '30A'], ['B30', 6, -.5, 1, '30B'], ['XA', 3.1, -3.3, 1, 'XA'], ['XB', 6, -3.3, 1, 'XB']],
  G: {
    light: { name: '軽故障の流れ', init: {}, steps: [
      ['ポンプが過負荷になる', 'サーマルリレー（49）が動作し、接点が閉じました。故障表示リレー30Bのコイルに電流が流れます。', { do: s => s.FB = true, hl: 'FB B30', cam: 'eq' }],
      ['ブザーが鳴り、表示窓が点灯', '30Bが動作し、「自己保持」「ブザー」「表示窓」の3つの接点が一度に閉じました。', { rel: '*', hl: 'B30 BZ LB', cam: 'all' }],
      ['警報停止ボタンで音を止める', 'XBが動作してブザーが止まりました。表示窓は消えません。落ち着いて調べられるようにしながら、故障があることは忘れさせないしくみです。', { do: s => s.STP = true, rel: '*', hl: 'STP XB BZ LB', cam: 'ann' }],
      ['原因が残ったまま復帰を押す', '復帰ボタンを押すと表示がいったん消えますが、49の接点が閉じたままなので…', { do: s => { s.STP = false; s.RST = true; }, rel: '*', hl: 'RST B30', cam: 'ann' }],
      ['手を離すと、また警報が出る', '30Bがもう一度動作し、ブザーも鳴り直しました。原因を直さない限り、警報は消せません。', { do: s => s.RST = false, rel: '*', hl: 'B30 BZ LB', cam: 'ann' }],
      ['原因を取り除く', 'もう一度音を止め、ポンプを直してサーマルリレーを復帰させました。49の接点は開きましたが、30Bの自己保持で表示は残っています。いつの間にか直った故障も見逃しません。', { do: s => { s.FB = false; s.STP = true; }, rel: '*', hl: 'FB B30 LB', cam: 'all' }],
      ['表示を復帰させる', '復帰ボタンで自己保持が切れ、30B・XB・表示がすべて元に戻りました。次の故障に備えます。', { do: s => { s.STP = false; s.RST = true; }, rel: '*', hl: 'RST B30 XB LB', cam: 'ann' }] ] },
    heavy: { name: '軽故障の途中で重故障', init: { FB: true, B30: true, XB: true }, steps: [
      ['軽故障の対応中', '軽故障が出て、ブザーはすでに止めてあります。表示窓だけが点灯しています。', { hl: 'XB LB', cam: 'ann' }],
      ['短絡事故が起きる', '51が動作し、30Aのコイルに電流が流れました。遮断器の引外しは、これとは別の直流回路で同時に進みます。', { do: s => s.FA = true, hl: 'FA A30', cam: 'eq' }],
      ['ベルが鳴る', 'ブザーを止めたXBとベルを止めるXAは別のリレーなので、ベルは必ず鳴ります。音を止めるリレーが共用だと、後から起きた重故障に気づけません。', { rel: '*', hl: 'A30 XA BL LA', cam: 'all' }],
      ['事故は一瞬で切り離される', '遮断器が切れて51の接点はすぐに開きました。30Aが記憶しているので、何が起きたかは表示窓でわかります。', { do: s => s.FA = false, rel: '*', hl: 'FA A30 LA', cam: 'ann' }],
      ['警報停止で音を止める', 'ベルが止まり、2つの表示が残りました。このあと原因を調べ、記録してから復帰します。', { do: s => s.STP = true, rel: '*', hl: 'STP XA BL', cam: 'ann' }] ] },
    test: { name: 'ランプ試験', init: {}, steps: [
      ['ランプ試験ボタンを押す', '30A・30Bと並列の接点が閉じ、すべての表示窓が点灯しました。球切れがあれば、ここで見つかります。ベルやブザーの回路には影響しません。', { do: s => s.TST = true, rel: '*', hl: 'TST LA LB', cam: 'ann' }],
      ['指を離すと消える', '自己保持がないので、離せば消えます。「点灯していない」のが正常なのか球切れなのかを、毎日の点検で確かめます。', { do: s => s.TST = false, rel: '*', hl: 'TST LA LB', cam: 'ann' }] ] },
  },
  build(X) {
    const { M, std, box, cyl, tube, at, P, ap, an, flow } = X, TH = THREE; X.panel(); X.push('STP', 9, -1.7, 0xe6b721, '警報停止', 1.6); X.push('RST', 11, -1.7, 0x2458a6, '表示復帰', 1.6); X.push('TST', 10, -4.3, 0xe8e8e2, 'ランプ試験', 1.7);
    const win = (id, x, y, t, col) => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#111'; g.textAlign = 'center'; g.font = '700 44px "BIZ UDPGothic","Noto Sans CJK JP","Hiragino Sans",sans-serif'; t.forEach((s, i) => g.fillText(s, 128, t.length > 1 ? 56 + i * 52 : 80, 240)); const mp = new TH.CanvasTexture(c); mp.encoding = TH.sRGBEncoding; const mt = new TH.MeshStandardMaterial({ map: mp, color: 0x9a978c, emissive: col, emissiveMap: mp, emissiveIntensity: 0, roughness: .5 }), w = box(2.5, 1.25, .2, mt, x, y, .75); w.userData.skipHl = !!id; P(id || 'win', w); if (id) an.push((dt, S, on, lum) => { mt.emissiveIntensity = 1.1 * (lum[id] || 0); }); };
    P('frame', box(6.2, 4.7, .5, M.black, 4.8, 3.85, .4)); win('LA', 3.4, 5.3, ['重故障', '短絡'], 0xff4030); win('LB', 6.2, 5.3, ['軽故障', '過負荷'], 0xffc040); win('', 3.4, 3.85, ['油圧低下'], 0); win('', 6.2, 3.85, ['断水'], 0); win('', 3.4, 2.4, ['直流地絡'], 0); win('', 6.2, 2.4, ['充電器故障'], 0);
    [['A30', 3.2, -1.7], ['B30', 6.1, -1.7], ['XA', 3.2, -4.5], ['XB', 6.1, -4.5]].forEach(([i, x, y]) => X.relay(i, x, y, .85)); const bell = at(new TH.Mesh(new TH.SphereGeometry(.75, 28, 14, 0, 7, 0, 1.6), M.brass), 9, .5, 1.25); bell.rotation.x = Math.PI / 2; P('BL', bell, cyl(.12, .4, M.dark, 9, .5, 2, 'z')); X.bz('BZ', 11, .5);
    const rg = [0, 1, 2].map(i => { const q = at(new TH.Mesh(new TH.TorusGeometry(1, .04, 8, 40), new TH.MeshBasicMaterial({ color: 0xff6a13, transparent: true })), 9, .5, 1.8); q.userData.skip = true; X.k.root.add(q); return q; }), rz = [0, 1, 2].map(i => { const q = rg[i].clone(); q.material = new TH.MeshBasicMaterial({ color: 0xff6a13, transparent: true }); q.position.x = 11; q.userData.skip = true; X.k.root.add(q); return q; });
    /* 変圧器とポンプ */
    const tk = std(0x7f8b86, .1, .5); P('FA', box(5, 3.4, 2.8, tk, -8, 2, 0), box(5.3, .25, 3.1, M.dark, -8, 3.8, 0), [...Array(9)].map((_, i) => box(.12, 2.6, .9, tk, -10.1 + i * .52, 1.9, 1.75)), [-9.6, -8, -6.4].map(x => [cyl(.42, 1.3, M.porcelain, x, 4.6, 0, 'y', .28), cyl(.12, .6, M.copper, x, 5.5, 0)]).flat(), box(5.4, .3, 3.2, M.dark, -8, .15, 0));
    const am = new TH.MeshBasicMaterial({ color: 0xbfd8ff }), arc = new TH.Group(); arc.userData.skip = true; const z = []; for (let i = 0; i <= 8; i++) z.push([-9.6 + i * .2, 5.8 + (i % 2 ? .35 : 0), .1]); const am1 = tube(z, .08, am); am1.userData.skip = true; arc.add(am1); X.k.root.add(arc); const r = X.motor('FB', -9.4, -4.6, 0, .95), imp = new TH.Group(); P('FB', cyl(1.15, .9, std(0x3f7fa8, .1, .45), -6.4, -4.6, 0, 'x'), cyl(.4, 1.8, std(0x3f7fa8, .1, .45), -6.4, -3.2, 0), box(6, .3, 2.6, M.dark, -8, -6.2, 0)); const gm = new TH.MeshBasicMaterial({ color: 0xff3a08, transparent: true, opacity: .35, depthWrite: false }), glow = cyl(1.5, 2.9, gm, -9.4, -4.6, 0, 'x'); glow.userData.skip = true; X.k.root.add(glow);
    const fa = flow([['', -5.4, 2.4, .6], ['', -1, 2.2, 1], ['', 1.6, 0, .8], ['', 3.2, -1.7, .8]], { n: 18, color: 0xd81f1f, size: .13, speed: .3 }), fb = flow([['', -5.2, -4.4, .8], ['', -1, -4.6, 1], ['', 1.8, -3.4, .8], ['', 6.1, -1.7, .8]], { n: 18, color: 0xffa020, size: .13, speed: .3 }); P('w', tube([[-5.4, 2.4, .4], [-1, 2.2, .7], [1.6, 0, .4]], .09, M.wire), tube([[-5.2, -4.4, .6], [-1, -4.6, .8], [1.8, -3.4, .4]], .09, M.wire)); let t = 0, v = 0;
    an.push((dt, S, on) => { t += dt; arc.visible = S.FA && t % .2 < .13; glow.visible = S.FB; v = ap(v, S.FB ? 0 : 12, 2, dt); r.rotation.x += v * dt; fa.on = S.FA && S.p; fb.on = S.FB && S.p; bell.position.x = 9 + (on.BL ? Math.sin(t * 60) * .06 : 0); [[rg, on.BL], [rz, on.BZ]].forEach(([g, o]) => g.forEach((q, i) => { q.visible = !!o; const p = (t * 1.4 + i / 3) % 1; q.scale.setScalar(.8 + p * 1.1); q.material.opacity = 1 - p; })); });
  }
};
})();
