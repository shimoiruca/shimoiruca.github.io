/* ポンプの3Dモデル。渦巻ポンプと水中ポンプは、渦巻ケーシングと羽根の形を共用する。 */
{
const R3 = 1.12, rs = p => .17 + .27 * p / 6.2832, half = .16, end = 6.2832, rn = rs(end), zc = -(R3 + rn), xs = r => .1 + .26 * (1 - Math.min(1, Math.max(0, (r - .4) / .62))) ** 1.6;
/* 渦巻の管。φ=0 が −z、90°が +y。断面半径を広げながら一周する */
function volute(T, off) { const P = [], I = [], N = 110, K = 26; for (let i = 0; i <= N; i++) { const p = .12 + (end - .12) * i / N, r = rs(p), g = Math.asin(Math.min(.95, half / r)), c = R3 + r; for (let j = 0; j <= K; j++) { const a = -(Math.PI - g) + 2 * (Math.PI - g) * j / K, q = c + (r - off) * Math.cos(a); P.push((r - off) * Math.sin(a), q * Math.sin(p), -q * Math.cos(p)); if (i < N && j < K) { const s = i * (K + 1) + j; I.push(s, s + 1, s + K + 1, s + 1, s + K + 2, s + K + 1); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
/* 後ろ向き羽根。count 枚、巻き角 wrap、厚さ th */
function blades(k, count, wrap, th, m) { const T = k.T; for (let b = 0; b < count; b++) { const P = [], I = [], N = 20; for (const t of [-1, 1]) for (let i = 0; i <= N; i++) { const r = .34 + .67 * i / N, p = b * 6.2832 / count - wrap * (i / N) ** .85 + t * th / r, xb = -.1 + .1 * Math.max(0, (.45 - r) / .25); for (const x of [xb, xs(r)]) P.push(x, r * Math.sin(p), -r * Math.cos(p)); }     const S = (N + 1) * 2; for (let s = 0; s < 2; s++) for (let i = 0; i < N; i++) { const a = s * S + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } for (let i = 0; i < N; i++) { const a = i * 2 + 1; I.push(a, a + S, a + 2, a + S, a + S + 2, a + 2); } I.push(S - 2, S - 1, 2 * S - 2, S - 1, 2 * S - 1, 2 * S - 2);     const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); k.add('impeller', g, m); } }
/* 水の道: 入口 → 羽根車 → 渦巻 → 吐出し */
function swirl(k, p, inlet, outlet, L2) {
  const t = p.t; let x, r, f, y, z;
  if (t < .24) { const q = inlet(t / .24, p); [x, y, z] = q; k.e = 0; }
  else if (t < .42) { const u = (t - .24) / .18, v = p.b * .36 + .02; r = v + (1.1 - v) * u ** 1.2; x = .28 * (1 - u) ** 2 + (p.x - .5) * .12 * u; f = p.a + 2.4 * u * u; y = r * Math.sin(f); z = -r * Math.cos(f); k.e = u * .6; }
  else { const f0 = ((p.a + 2.4) % 6.2832 + 6.2832) % 6.2832, L1 = (6.2832 - f0) * 1.35, s = (t - .42) / .58 * (L1 + L2), g = Math.min(1, s / .7);
    if (s < L1) { f = f0 + s / 1.35; const q = rs(f), o = q * .72 * p.b; r = 1.1 * (1 - g) + (R3 + q + o * Math.cos(p.c)) * g; x = (p.x - .5) * .12 * (1 - g) + o * Math.sin(p.c) * g; y = r * Math.sin(f); z = -r * Math.cos(f); k.e = .6 + .4 * s / L1; }
    else { const q = rn * .72 * p.b; [x, y, z] = outlet(s - L1, q * Math.sin(p.c), q * Math.cos(p.c)); k.e = 1; } }
  k.dm.position.set(x, y, z);
}

const INFO_CF = {
  casing:['渦巻ケーシング','羽根車から出た水を集め、通路を広げて速度を圧力に変えます。下部にドレン、上部に空気抜きがあります。','腐食、内面の減肉、ガスケットからの漏れ。始動前の空気抜き。'],
  impeller:['羽根車(インペラ)','回転して水にエネルギーを与える心臓部。揚程は外径と回転速度の2乗に比例します。ここでは水の通路が見えるよう、手前の側板を半透明にしています。','入口側のあばた(キャビテーション)、外周の摩耗、異物の詰まり、釣合い。'],
  ring:['ライナリング','羽根車とケーシングの間を狭いすき間で仕切り、高圧側から吸込側への逆流を抑えます。摩耗を引き受ける交換部品です。','すき間の拡大。広がると揚程と効率が落ちます。'],
  cover:['ケーシングカバー','ケーシングの背面をふさぎ、軸封を収めます。ここを外すと、配管をつないだまま羽根車を引き出せます。','合わせ面の傷、Oリングの交換。'],
  seal:['軸封(メカニカルシール)','回転する軸と止まっているケーシングの間をふさぎます。回転環と固定環の平らな面が、薄い水膜を挟んで滑ります。','漏れの増加。空運転は厳禁。グランドパッキン式なら少し漏らして使います。'],
  shaft:['主軸','電動機の力を羽根車へ伝えます。','曲がり、軸封部の段付き摩耗、キー溝の傷。'],
  bearing:['軸受と軸受ケーシング','2個の玉軸受で主軸を支え、羽根車が受ける力を受け止めます。','温度、音、振動、油面と油の汚れ。'],
  coupling:['軸継手(カップリング)','電動機とポンプの軸をつなぎ、わずかなずれや振動をゴムで吸収します。実機では必ずガードを付けます。','芯ずれ、ゴムの摩耗と片減り。'],
  motor:['三相誘導電動機','2極なら50 Hzで約2900 min⁻¹、60 Hzで約3500 min⁻¹。かご形が一般的です。','電流、絶縁抵抗、冷却ファンの目詰まり、軸受。'],
  base:['共通ベース','ポンプと電動機を同じ台に載せ、芯を保ちます。基礎ボルトとモルタルで基礎に固定します。','基礎ボルトのゆるみ、ベースのひずみ。配管の重さをポンプにかけないこと。'] };
MODELS3D.cf = { INFO: INFO_CF, first: 'impeller', size: e => [7.9 + 4.2 * e, 4.76, -1.75 + .85 * e, -.05],
  DX: { casing: 2.9, ring: 2.1, impeller: 1.5, cover: .55, seal: .2, shaft: 0, bearing: -.35, coupling: -.75, motor: -1.2, base: 0 },
  AN: { casing: [.2, 1.45, .9], impeller: [.1, -.75, .5], ring: [.4, .5, .2], cover: [-.3, 1.28, 0], seal: [-.45, -.28, .2], shaft: [-.78, .12, .1], bearing: [-1.6, .62, 0], coupling: [-2.8, -.42, .2], motor: [-4.4, .9, .2], base: [-2.6, -1.85, 1.1] },
  build(k) {
    const { T, M, add, lathe, cyl, tube, box } = k, bolts = (n, r, x, c, len) => k.bolts(n, r, x, c, len, steel);
    const paint = M(0x338a82, { cut: true }), inner = M(0xc4d6d3, { cut: true }), bronze = M(0xd19a3f, { roughness: .38, metalness: .3 }), shroud = M(0xe0ad55, { opacity: .34 }), steel = M(0xb9c2c8, { roughness: .3, metalness: .45 }), dark = M(0x39444c), red = M(0xc93a22), ringM = M(0xeed08a, { cut: true }), mot = M(0x4d7f9c), frame = M(0x2f7f79, { cut: true }), basem = M(0x56646d), coverM = M(0x66aaa3, { cut: true });
    const vol = (off) => { const P = [], I = [], N = 110, K = 26; for (let i = 0; i <= N; i++) { const p = .12 + (end - .12) * i / N, r = rs(p), g = Math.asin(Math.min(.95, half / r)), c = R3 + r; for (let j = 0; j <= K; j++) { const a = -(Math.PI - g) + 2 * (Math.PI - g) * j / K, q = c + (r - off) * Math.cos(a); P.push((r - off) * Math.sin(a), q * Math.sin(p), -q * Math.cos(p)); if (i < N && j < K) { const s = i * (K + 1) + j; I.push(s, s + 1, s + K + 1, s + 1, s + K + 2, s + K + 1); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
    add('casing', volute(T, 0), paint); add('casing', volute(T, .045), inner);
    add('casing', lathe([[.47, 1.35], [.47, .46], [.62, .3], [1.14, .16]]), inner); add('casing', lathe([[.54, 1.35], [.54, .5], [.68, .36], [1.16, .22]]), paint);
    tube('casing', .47, .82, 1.35, 1.5, paint); bolts('casing', .68, 1.42, 8, .26);
    const up = (pts, m) => add('casing', new T.LatheGeometry(pts.map(a => new T.Vector2(a[0], a[1])), 48), m, o => o.position.set(0, 0, zc));
    up([[rn, 0], [rn - .02, .7], [.4, 1.85]], paint); up([[rn - .045, 0], [.35, 1.85]], inner); up([[.35, 1.85], [.72, 1.85], [.72, 2], [.35, 2], [.35, 1.85]], paint);
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.2832; add('casing', new T.CylinderGeometry(.055, .055, .26, 6), steel, o => o.position.set(.58 * Math.cos(a), 1.93, zc + .58 * Math.sin(a))); }
    box('casing', .34, .3, .9, .1, -1.62, -.75, paint); tube('casing', 1.1, 1.3, -.3, -.2, paint);
  
    tube('ring', .435, .52, .34, .47, ringM);
    /* 羽根車 */
    add('impeller', lathe([[.12, .22], [.2, .12], [.4, -.06], [1.02, -.1], [1.02, -.15], [.2, -.16], [.12, -.16]]), bronze);
    const sh = []; for (let i = 0; i <= 16; i++) { const r = .4 + .62 * i / 16; sh.push([r, xs(r)]); } add('impeller', lathe([[.4, .46], ...sh]), shroud);
    add('impeller', lathe([[.4, .46], [.43, .46], [.43, .36], [.4, .36]]), bronze);
    blades(k, 6, 1.75, .018, bronze);
    cyl('impeller', .13, .22, .34, steel, 6); cyl('impeller', .08, .34, .42, steel, 20, .04);
  
    add('cover', lathe([[.17, -.75], [.36, -.75], [.36, -.36], [1.28, -.3], [1.28, -.2], [.3, -.22], [.3, -.66], [.17, -.66], [.17, -.75]]), coverM); bolts('cover', 1.2, -.32, 10, .16);
    tube('seal', .12, .2, -.36, -.28, dark); tube('seal', .12, .23, -.43, -.36, red); tube('seal', .12, .27, -.5, -.43, steel); for (let i = 0; i < 5; i++) add('seal', new T.TorusGeometry(.17, .016, 8, 32).rotateY(Math.PI / 2), steel, o => o.position.x = -.54 - i * .03);
    cyl('shaft', .115, -2.72, .22, steel); box('shaft', .3, .05, .05, -2.5, .12, 0, dark);
    add('bearing', lathe([[.34, -.95], [.46, -.95], [.46, -2.3], [.34, -2.3]]), frame); add('bearing', lathe([[.16, -.88], [.5, -.88], [.5, -.97], [.16, -.97], [.16, -.88]]), frame); add('bearing', lathe([[.16, -2.28], [.5, -2.28], [.5, -2.38], [.16, -2.38], [.16, -2.28]]), frame);
    for (const s of [-1, 1]) box('bearing', .36, .08, .1, -.82, .55 * s, 0, frame); add('bearing', lathe([[.6, -.62], [1.22, -.36], [1.22, -.42], [.6, -.72], [.6, -.62]]), frame); add('bearing', lathe([[.5, -.9], [.62, -.68], [.55, -.68], [.44, -.9]]), frame);
    for (const x of [-1.15, -2.05]) { tube('bearing', .115, .17, x - .09, x + .09, steel); tube('bearing', .27, .34, x - .09, x + .09, steel); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832; add('bearing', new T.SphereGeometry(.065, 14, 10), dark, o => o.position.set(x, .22 * Math.cos(a), .22 * Math.sin(a))); } }
    box('bearing', .3, 1.2, .3, -2, -1.05, 0, paint); cyl('bearing', .07, 0, .12, red, 16).position.set(-1.6, .5, 0);
    cyl('coupling', .38, -2.78, -2.6, dark); cyl('coupling', .38, -3.0, -2.82, dark); tube('coupling', .2, .35, -2.82, -2.78, red); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; add('coupling', new T.CylinderGeometry(.04, .04, .5, 10).rotateZ(Math.PI / 2), steel, o => o.position.set(-2.8, .29 * Math.cos(a), .29 * Math.sin(a))); }
    cyl('motor', .115, -3.4, -2.9, steel); cyl('motor', .74, -5, -3.3, mot); cyl('motor', .5, -3.3, -3.2, mot, 40, .4); for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832; add('motor', new T.BoxGeometry(1.45, .13, .03), mot, o => { o.position.set(-4.12, .78 * Math.cos(a), .78 * Math.sin(a)); o.rotation.x = a; }); }
    tube('motor', .55, .84, -3.45, -3.3, mot); tube('motor', .6, .84, -5.4, -4.95, dark); cyl('motor', .84, -5.45, -5.38, dark); box('motor', .6, .32, .5, -4, .95, 0, mot); for (const s of [-1, 1]) box('motor', 1.2, .75, .16, -4.1, -1.28, .5 * s, mot);
    box('base', 6.7, .16, 2.3, -2.3, -1.73, -.1, basem); for (const z of [-1.16, .96]) box('base', 6.7, .34, .12, -2.3, -1.92, z, basem); for (const x of [-5.3, .7]) for (const z of [-.95, .75]) add('base', new T.CylinderGeometry(.08, .08, .3, 6), steel, o => o.position.set(x, -1.6, z));
    return { tick(dt, s) { for (const n of ['impeller', 'shaft', 'coupling']) k.G3[n].rotation.x += s * 14 * dt; return s * .55; },
      place: p => swirl(k, p, u => [3 - u * 2.72, (p.b * .36 + .02) * Math.sin(p.a), -(p.b * .36 + .02) * Math.cos(p.a)], (s, a, b) => [a, s, zc - b], 3.2) };
  } };

MODELS3D.sub = { first: 'stator', rot: -Math.PI / 2, az: .38, el: .16,
  INFO: {
  strainer:['ストレーナ(吸込口)','大きなごみをここで止めます。ポンプの一番下から水を吸うので、呼び水がいりません。','ごみの巻き付き。詰まると吐出し量が急に減ります。'],
  casing:['渦巻ケーシング','羽根車から出た水を集めて圧力に変えます。働きは地上用の渦巻ポンプと同じです。','砂による摩耗、腐食。空気抜き穴の詰まり。'],
  impeller:['羽根車(セミオープン形)','前側の側板をなくし、ごみが挟まりにくくした形です。固形物の多い汚物用には、通路を広くしたノンクログ形やボルテックス形を使います。','異物のかみ込み、外周の摩耗、油脂の付着。'],
  oil:['油室','水とモータの間に置いた緩衝地帯です。中の油がシールを潤し、もし水が漏れ込んでも、モータに届く前に油の濁りで気づけます。','油の白濁や黒ずみ。白濁は水が入ったしるしです。'],
  seal:['メカニカルシール(上下2段)','下段が外の水を、上段が油室からモータへの漏れを止めます。水中ポンプの寿命を最も左右する部品です。','交換は1〜2年、または運転5000時間の早いほうが目安。'],
  shaft:['主軸・回転子・軸受','モータの回転子と羽根車が1本の短い軸につながっています。軸継手がないので、芯出しは不要です。','手で回して重さや引っ掛かりを確かめる。異音。'],
  stator:['固定子(モータ巻線)','回転磁界を作ります。熱はフレームから周りの水へ逃げるため、水面から出たまま長く回すと過熱します。','毎月の絶縁抵抗。1 MΩ以上でも急に下がったら点検します。'],
  protector:['オートカット(過熱保護)','巻線が過熱したり電流が流れすぎたりすると、自動で回路を切ります。冷えると自動で復帰する形式が多くあります。','作動したら原因を調べる。復帰で突然回るので、先に元電源を切ります。'],
  frame:['モータフレームと吊り手','モータを水から守る水密の容器です。持ち上げるときは、必ず吊り手にチェーンやロープを掛けます。','腐食、Oリング、ボルトのゆるみ、チェーンの摩耗。'],
  cable:['水中ケーブル','根元で芯線の間まで樹脂で固め、ケーブルを伝う水の浸入を防ぎます。','外皮の傷。ケーブルで吊らない、引っ張らない。端末を水に浸けない。'],
  float:['フロートスイッチ','水位が上がると浮いて傾き、ポンプを始動・停止させます。','ひもの絡み、汚れで重くなったフロート。壁や配管に当たらないこと。'],
  bend:['吐出し曲管','横に出た水を上へ向け、揚水管につなぎます。据置き形では、ガイドレールに沿ってポンプだけを引き上げられる着脱装置をここに使います。','接続部の漏れ、着脱部への異物のかみ込み。'] },
  size: e => [5.9 + 11.2 * e, 4.9 + .9 * e, -1.75 - .6 * e, .35],
  DX: { strainer: 3.3, casing: 2.1, bend: [2.1, .35, 0], impeller: 1.2, oil: .35, seal: .1, shaft: 0, stator: -1.95, protector: -1.95, frame: -4.7, cable: -4.7, float: [-4.7, .3, 0] },
  AN: { strainer: [1.05, -.6, .9], casing: [.1, -1.5, .3], impeller: [.15, .5, .6], oil: [-.75, -.75, .2], seal: [-.5, .3, .2], shaft: [-2.0, 0, .45], stator: [-2.1, -.72, 0], protector: [-2.95, .62, 0], frame: [-1.5, .95, 0], cable: [-4.5, .75, 0], float: [-2.1, -1.75, .3], bend: [-.9, 2.1, -1.5] },
  build(k) {
    const { T, M, add, lathe, cyl, tube, box } = k;
    const paint = M(0x2f6fa3, { cut: true }), inner = M(0xc9d8e2, { cut: true }), bronze = M(0xd19a3f, { roughness: .38, metalness: .3 }), steel = M(0xb9c2c8, { roughness: .3, metalness: .45 }), dark = M(0x2e373d), red = M(0xc93a22), copper = M(0xc8692c, { cut: true, roughness: .42, metalness: .3 }), iron = M(0x7c8a94, { cut: true, roughness: .6 }), house = M(0x5b93bd, { cut: true }), oil = M(0xe8a51c, { cut: true, opacity: .5 }), frm = M(0x3d82b8, { cut: true }), black = M(0x23292e), fl = M(0xe2571e), wat = M(0x2aa5e0, { opacity: .13 }), top = M(0x2aa5e0, { opacity: .22 }), rot = M(0x9aa6ae, { metalness: .35, roughness: .4 });
    const bolts = (n, r, x, c, l) => k.bolts(n, r, x, c, l, steel);
    /* 吸込口 */
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.2832; add('strainer', new T.BoxGeometry(.72, .05, .09), steel, o => { o.position.set(.83, 1.12 * Math.cos(a), 1.12 * Math.sin(a)); o.rotation.x = a; }); }
    tube('strainer', 1.05, 1.2, .44, .5, steel); cyl('strainer', 1.22, 1.17, 1.25, steel); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832 + .5; box('strainer', .16, .22, .22, 1.33, 1.02 * Math.cos(a), 1.02 * Math.sin(a), dark); }
    /* ケーシング */
    add('casing', volute(T, 0), paint); add('casing', volute(T, .045), inner); add('casing', lathe([[.47, .5], [.47, .46], [.62, .3], [1.14, .16], [1.16, .22], [.68, .37], [.56, .5], [.47, .5]]), inner); tube('casing', 1.1, 1.3, -.3, -.2, paint);
    const up = (n, pts, m, y = 0) => add(n, k.latheY(pts), m, o => o.position.set(0, y, zc)), ring = (n, y) => { up(n, [[.37, y], [.7, y], [.7, y + .13], [.37, y + .13], [.37, y]], paint); };
    up('casing', [[rn, 0], [.42, 1.3]], paint); up('casing', [[rn - .045, 0], [.37, 1.3]], inner); ring('casing', 1.3);
    /* 曲管 */
    ring('bend', 1.44); const q = [[0, 1.5, zc]]; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; q.push([-.6 * (1 - Math.cos(a)), 1.72 + .6 * Math.sin(a), zc]); } q.push([-1.4, 2.32, zc], [-2.6, 2.32, zc], [-3.9, 2.32, zc]);
    add('bend', k.wire(q, .42, 90), paint); add('bend', k.wire(q, .37, 90), inner); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.2832; add('bend', new T.CylinderGeometry(.05, .05, .36, 6), steel, o => o.position.set(.56 * Math.cos(a), 1.44, zc + .56 * Math.sin(a))); }
    /* 羽根車 */
    add('impeller', lathe([[.12, .22], [.2, .12], [.4, -.06], [1.02, -.1], [1.02, -.16], [.12, -.16]]), bronze); blades(k, 4, 1.9, .04, bronze); cyl('impeller', .13, .22, .34, steel, 6); cyl('impeller', .08, .34, .42, steel, 20, .04);
    /* 油室とシール */
    add('oil', lathe([[.24, -.3], [1.28, -.3], [1.28, -.4], [.8, -.4], [.8, -1.02], [.26, -1.02], [.26, -1.1], [.98, -1.1], [.98, -1.0], [.9, -.95], [.9, -.42]]), house); add('oil', lathe([[.22, -.42], [.79, -.42], [.79, -1.0], [.22, -1.0], [.22, -.42]]), oil); bolts('oil', 1.2, -.3, 10, .2); cyl('oil', .07, 0, .14, red, 6).position.set(-.7, 0, -.9);
    for (const [x, s] of [[-.34, -1], [-1.04, 1]]) { tube('seal', .12, .24, x - .05, x + .05, steel); tube('seal', .12, .21, x + s * .05, x + s * .13, red); for (let i = 0; i < 3; i++) add('seal', new T.TorusGeometry(.17, .018, 8, 30).rotateY(Math.PI / 2), steel, o => o.position.x = x + s * (.17 + i * .04)); }
    /* 軸・回転子・軸受 */
    cyl('shaft', .11, -3.2, .22, steel); cyl('shaft', .47, -2.7, -1.5, rot, 56); for (const x of [-2.78, -1.42]) tube('shaft', .2, .46, x - .06, x + .06, steel); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; box('shaft', 1.2, .02, .03, -2.1, .472 * Math.cos(a), .472 * Math.sin(a), dark); }
    for (const x of [-1.22, -3.08]) { tube('shaft', .11, .16, x - .07, x + .07, steel); tube('shaft', .25, .31, x - .07, x + .07, steel); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832; add('shaft', new T.SphereGeometry(.055, 12, 8), dark, o => o.position.set(x, .205 * Math.cos(a), .205 * Math.sin(a))); } }
    tube('stator', .51, .86, -2.7, -1.5, iron); for (let i = 1; i < 12; i++) tube('stator', .509, .515, -2.7 + i * .1, -2.69 + i * .1, dark); const wind = (a, b) => add('stator', lathe([[.54, a], [.56, b], [.64, b + (b - a) * .25], [.74, b], [.78, a], [.54, a]]), copper); wind(-1.5, -1.32); wind(-2.7, -2.9);
    box('protector', .16, .16, .3, -2.98, .66, -.12, red);
    /* フレーム */
    add('frame', lathe([[.87, -1.12], [.96, -1.12], [.96, -3.3], [.8, -3.52], [.3, -3.6], [0, -3.6], [0, -3.5], [.3, -3.5], [.74, -3.42], [.87, -3.26], [.87, -1.12]]), frm); tube('frame', .95, 1.12, -1.22, -1.12, frm); bolts('frame', 1.04, -1.15, 8, .3); tube('frame', .32, .87, -3.12, -3.04, frm); tube('frame', .32, .87, -1.26, -1.18, frm); tube('frame', .32, .38, -3.16, -3.0, frm); tube('frame', .32, .38, -1.3, -1.14, frm);
    add('frame', k.wire([[-3.45, -.6, 0], [-3.9, -.56, 0], [-4.02, -.3, 0], [-4.02, 0, 0], [-3.9, .22, 0], [-3.5, .26, 0]], .06), steel);
    cyl('cable', .17, -3.85, -3.55, dark, 24).position.y = .55; cyl('cable', .23, -3.66, -3.56, steel, 6).position.y = .55; add('cable', k.wire([[-3.8, .55, 0], [-4.2, .56, 0], [-4.7, .75, .1], [-5.1, .7, .1]], .075), black);
    add('float', k.wire([[-3.75, -.5, .1], [-3.7, -1.1, .2], [-3.1, -1.6, .3], [-2.5, -1.75, .3]], .03), black); add('float', new T.CapsuleGeometry(.2, .42, 8, 24).rotateZ(1.2), fl, o => o.position.set(-2.1, -1.78, .3));
    const W = new T.Group(); k.G3.frame.parent.add(W); W.add(new T.Mesh(lathe([[2.95, 1.4], [2.95, -2.35]], 72), wat), new T.Mesh(lathe([[0, -2.35], [2.95, -2.35]], 72), top));
    const go = (s, a, b) => s < 1.72 ? [a, s, zc - b] : s < 2.66 ? (g => [-.6 + (.6 + a) * Math.cos(g), 1.72 + (.6 + a) * Math.sin(g), zc - b])((s - 1.72) / .6) : [-.6 - (s - 2.66), 2.32 + a, zc - b];
    return { tick(dt, s) { for (const n of ['impeller', 'shaft']) k.G3[n].rotation.x += s * 14 * dt; return s * .5; }, show: v => W.visible = v,
      place: p => swirl(k, p, u => { const v = p.b * .36 + .02, r = u < .6 ? 2.5 - (2.5 - .75) * u / .6 : .75 + (v - .75) * (u - .6) / .4, x = u < .6 ? .65 + p.x * .4 : .65 + p.x * .4 + (.28 - .65 - p.x * .4) * (u - .6) / .4; return [x, r * Math.sin(p.a), -r * Math.cos(p.a)]; }, go, 5.6) };
  } };
viewer({ view: 'pump', sfx: '3', first: 'cf' });
}
