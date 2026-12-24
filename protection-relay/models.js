/* 保護リレーの3Dモデル。すべて three.js の基本形状で組み立てた模式モデル。
   build関数は {parts, flows, update, view, ...} を返す。partのgroupは分解時だけ動き、
   動作アニメーションは中の子オブジェクトが担当する。 */
(() => {
  const T = THREE;
  T.ColorManagement.legacyMode = false;
  const std = (color, metalness = 0, roughness = .55, extra = {}) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });

  const M = {
    steel: std(0xb9bdc0, .85, .34), dark: std(0x4c5054, .7, .45), alu: std(0xdfe3e6, .75, .3),
    copper: std(0xc8703a, .75, .35), brass: std(0xd1a548, .85, .3), silver: std(0xf4f4f2, .9, .18),
    black: std(0x1d1e1f, .05, .5), grey: std(0x5d605f, .05, .6), white: std(0xeeeee8, 0, .5),
    pcb: std(0x1f6b46, .1, .55), chip: std(0x17181a, .1, .4), red: std(0xb3261e, .2, .45),
    blue: std(0x2458a6, .1, .45), wire: std(0xd8d3c6, 0, .7), porcelain: std(0x7a3f26, .05, .25),
    lami: std(0x8a9096, .7, .5), cream: std(0xd9d3bd, 0, .6), yellow: std(0xe6b721, .05, .5),
    glass: new T.MeshPhysicalMaterial({ color: 0xcfe2ea, transparent: true, opacity: .2, roughness: .08, metalness: 0, depthWrite: false, side: T.DoubleSide }),
  };
  M.clear = M.glass.clone(); M.clear.opacity = .07;

  /* ---- 形状の補助 ---- */
  const at = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), m);
  const box = (w, h, d, mat, x, y, z) => at(new T.Mesh(new T.BoxGeometry(w, h, d), mat), x, y, z);
  const cyl = (r, h, mat, x, y, z, axis = 'y', r2 = r, seg = 40) => {
    const m = at(new T.Mesh(new T.CylinderGeometry(r2, r, h, seg), mat), x, y, z);
    if (axis === 'x') m.rotation.z = -Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    return m;
  };
  const V = (a) => new T.Vector3(...a);
  const tube = (pts, r, mat, closed = false, seg = 64) =>
    new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V), closed, 'catmullrom', .2), seg, r, 8, closed), mat);
  const rbox = (w, h, d, r, mat, x, y, z) => {
    const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r;
    s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI);
    s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 });
    g.translate(0, 0, -d / 2);
    return at(new T.Mesh(g, mat), x, y, z);
  };
  const ringZ = (ro, ri, d, mat, x, y, z) => {
    const s = new T.Shape(); s.absarc(0, 0, ro, 0, Math.PI * 2);
    const h = new T.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); s.holes.push(h);
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 48 });
    g.translate(0, 0, -d / 2);
    return at(new T.Mesh(g, mat), x, y, z);
  };
  /* 巻線: 細い輪を積んで銅線らしく見せる */
  const winding = (r, h, n, mat, x, y, z, axis = 'y') => {
    const g = new T.Group();
    const im = new T.InstancedMesh(new T.TorusGeometry(r, h / n * .55, 6, 40), mat, n), o = new T.Object3D();
    for (let i = 0; i < n; i++) { o.position.set(0, (i + .5) * h / n - h / 2, 0); o.rotation.x = Math.PI / 2; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    g.add(im, cyl(r, h, mat, 0, 0, 0));
    if (axis === 'x') g.rotation.z = Math.PI / 2;
    if (axis === 'z') g.rotation.x = Math.PI / 2;
    return at(g, x, y, z);
  };

  /* モデル1台分の入れ物 */
  /* 配列で渡した部品も、入れ子をほどいて全部のせる */
  const add0 = T.Object3D.prototype.add; T.Object3D.prototype.add = function (...o) { for (const x of o.flat(9)) if (x) add0.call(this, x); return this; };
  const kit = () => {
    const root = new T.Group(), parts = [], flows = [];
    const part = (id, name, text, move, ...objs) => {
      const g = new T.Group(); g.add(objs);
      g.traverse(o => { o.userData.part = id; });
      root.add(g); const p = { id, name, text, move, g }; parts.push(p); return p;
    };
    /* 光の粒が流れる道。点は [部品id, x, y, z] で、分解にも追従する */
    const flow = (pts, { n = 16, color = 0xffe81f, size = .14, speed = .35, closed = false } = {}) => {
      const mat = new T.MeshBasicMaterial({ color, transparent: true, opacity: .95, depthTest: false });
      const im = new T.InstancedMesh(new T.SphereGeometry(size, 10, 8), mat, n);
      im.renderOrder = 9; im.visible = false; im.frustumCulled = false; im.userData.skip = true; root.add(im);
      const f = { im, pts, on: false, speed, phase: 0, curve: null, o: new T.Object3D() };
      f.rebuild = () => {
        f.curve = new T.CatmullRomCurve3(pts.map(([id, x, y, z]) => {
          const p = parts.find(q => q.id === id); return new T.Vector3(x, y, z).add(p ? p.g.position : new T.Vector3());
        }), closed, 'catmullrom', .15);
        f.curve.arcLengthDivisions = 120;
      };
      f.step = dt => {
        im.visible = !!f.on; if (!f.on) return;
        f.phase = (f.phase + dt * f.speed + 1) % 1;
        for (let i = 0; i < n; i++) { f.o.position.copy(f.curve.getPointAt((i / n + f.phase) % 1)); f.o.updateMatrix(); im.setMatrixAt(i, f.o.matrix); }
        im.instanceMatrix.needsUpdate = true;
      };
      flows.push(f); return f;
    };
    return { root, parts, flows, part, flow };
  };

  const lamp = (color) => new T.MeshStandardMaterial({ color: 0x2a2a28, emissive: color, emissiveIntensity: 0, roughness: .4 });

  /* =============== 1. ヒンジ形制御リレー =============== */
  function hinge() {
    const k = kit(), { part, flow } = k;
    const zs = [-1.35, 1.35], px = -2.75, py = 6.9;

    part('cover', '透明ケース', 'ほこりと指の接触から接点を守るふた。透明なので、動作した瞬間の鉄片の動きを外から目で確認できます。', [0, 7.5, 0],
      (() => { const m = rbox(7.2, 5.5, 8.6, .35, M.glass, 0, 4.8, 0); m.rotation.x = Math.PI / 2; return m; })());

    const pins = [];
    zs.forEach(z => [1.35, 2.35, 3.1].forEach(x => pins.push(box(.18, 1.5, .5, M.brass, x, -.4, z))));
    zs.forEach(z => pins.push(box(.18, 1.5, .5, M.brass, -2.5, -.4, z)));
    part('base', '端子とベース', 'コイル端子2本と、接点端子（共通c・a接点・b接点）が2組。形MY2の名前の「2」は接点が2組（2極）という意味です。端子を引き抜くだけで、配線を外さずに交換できます。', [0, 0, 0],
      box(7, .5, 5.3, M.black, 0, .25, 0), pins);

    part('socket', 'ソケット', '盤内のレールに固定しておき、電線はこちらのねじ端子につなぎます。リレー本体は差し込むだけです。', [0, -3.4, 0],
      box(8.4, 1.6, 6.2, M.grey, 0, -1.05, 0), box(12, .9, 6.2, M.grey, 0, -1.4, 0),
      [-5.1, 5.1].flatMap(x => [-2.2, -.75, .75, 2.2].map(z => cyl(.42, .3, M.steel, x, -.85, z))),
      box(3, .3, 7.4, M.steel, 0, -2.05, 0));

    part('yoke', '継鉄（ヨーク）', '磁束の帰り道になる鉄の枠。鉄心・鉄片・継鉄で磁気の輪を閉じると、小さなコイルでも強い力が出ます。', [-3.2, 0, 0],
      box(3.6, .3, 2.6, M.steel, -1.15, .75, 0), box(.3, 6.1, 2.6, M.steel, px - .05, 3.7, 0));

    part('core', '鉄心', 'コイルの中を貫く鉄の芯。電流が流れている間だけ磁石になり、上面（磁極面）で鉄片を吸い寄せます。交流用では磁極面にくま取りコイルを付け、うなりを防ぎます。', [0, 3.4, 4.6],
      cyl(.5, 5.8, M.steel, -.9, 3.8, 0), cyl(.85, .22, M.steel, -.9, 6.72, 0));

    part('coil', 'コイル', '細い銅線を何千回も巻いた電磁石。形MY2のDC24V品はコイル抵抗662Ω、定格電流36.3mA。この小さな電流で5Aの回路を開閉できます。', [0, 0, 4.6],
      winding(1.25, 4.7, 34, M.copper, -.9, 3.7, 0), cyl(1.6, .2, M.white, -.9, 1.2, 0), cyl(1.6, .2, M.white, -.9, 6.2, 0));

    /* 可動部 */
    const piv = at(new T.Group(), px, py, 0);
    piv.add(box(3.7, .24, 2.5, M.dark, 1.75, .08, 0), box(.9, .7, 4, M.white, 3.75, .15, 0));
    zs.forEach(z => piv.add(box(1.6, .07, .55, M.brass, 4.85, .15, z), cyl(.24, .34, M.silver, 5.4, .15, z)));
    piv.add(box(.24, 1.1, .5, M.dark, -.35, .1, 0));
    const leads = zs.map(z => { const m = new T.Mesh(new T.BufferGeometry(), M.copper); m.userData.part = 'arm'; return m; });
    part('arm', '鉄片と可動接点', '鉄片（接極子）はヒンジ（支点）で回る鉄の板。先端の絶縁ブロックが可動接点を2組同時に動かします。コイル側と接点側はここで電気的に切り離されています。', [0, 3, 0], piv, leads);

    part('spring', '復帰ばね', 'コイルの電流が切れたとき、鉄片を元の位置へ引き戻します。停電してもばねの力で必ず同じ状態に戻ることが、安全な回路設計の土台になります。', [-6, 0, 0],
      (() => { const pts = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 18; pts.push([px - .5 + Math.cos(a) * .22, 4.6 + i / 90 * 2.4, Math.sin(a) * .22]); } return tube(pts, .05, M.steel, false, 260); })(),
      box(.5, .14, .5, M.steel, px - .42, 4.55, 0));

    const fx = px + 5.4;
    part('fixed', '固定接点（a・b）', '下がa接点（動作すると閉じる）、上がb接点（動作すると開く）。形MY2の接点は銀で、定格はAC220V 5A（抵抗負荷）です。', [4, 0, 0],
      zs.flatMap(z => [
        cyl(.24, .16, M.silver, fx, 6.78, z), box(.95, .09, .5, M.brass, fx + .3, 6.66, z), box(.1, 6.3, .5, M.brass, fx + .75, 3.5, z),
        cyl(.24, .16, M.silver, fx, 7.8, z), box(.95, .09, .5, M.brass, fx + .3, 7.92, z), box(.1, 7.6, .32, M.brass, fx + .55, 4.15, z + (z > 0 ? .5 : -.5)),
      ]));

    const flux = flow([['yoke', -.9, .75, 0], ['core', -.9, 3.5, 0], ['core', -.9, 6.6, 0], ['arm', -1.8, 7.1, 0], ['yoke', px, 6.6, 0], ['yoke', px, 3.5, 0], ['yoke', px, .9, 0]], { n: 20, closed: true, color: 0x2f7dff, speed: .22 });
    const load = zs.map(z => flow([['base', 1.35, -1, z], ['base', 1.35, 3, z], ['arm', 1.2, 7, z], ['fixed', fx, 6.95, z], ['fixed', fx + .75, 6.5, z], ['fixed', fx + .75, 0, z]], { n: 14, speed: .4 }));
    let ang = .1, last = -1;
    const setLeads = () => {
      if (Math.abs(ang - last) < 1e-4) return; last = ang;
      zs.forEach((z, i) => {
        const x = 3.9, y = -.15, X = px + x * Math.cos(ang) - y * Math.sin(ang), Y = py + x * Math.sin(ang) + y * Math.cos(ang);
        leads[i].geometry.dispose();
        leads[i].geometry = new T.TubeGeometry(new T.CatmullRomCurve3([V([X, Y, z]), V([X + .3, Y - .9, z * 1.15]), V([1.35, 4.2, z * 1.1]), V([1.35, .4, z])]), 24, .08, 6);
      });
    };
    return {
      ...k, view: { r: 25, az: .55, el: .28, y: 3.2, spread: 1.5, ey: 2.6 },
      update(dt, mode) {
        const on = mode === 1, goal = on ? 0 : .1;
        ang += Math.sign(goal - ang) * Math.min(Math.abs(goal - ang), dt * .9);
        piv.rotation.z = ang; setLeads();
        const closed = on && ang < .005;
        flux.on = on; load.forEach(f => f.on = closed);
        return {
          rows: [['コイル', on ? 'DC24V・36.3mA' : '電流なし'], ['a接点', closed ? '閉（導通）' : '開'], ['b接点', ang > .095 ? '閉（導通）' : '開']],
          msg: on ? '青い粒が磁束。鉄心→鉄片→継鉄と一周し、鉄片を吸い寄せています。黄色い粒はa接点を流れる負荷電流です。' : 'コイルに電流がないので、復帰ばねが鉄片を持ち上げ、b接点側に押し付けています。',
          trip: closed, tripText: 'a接点が閉じた'
        };
      }
    };
  }

  /* =============== 2. 誘導円板形 過電流継電器 =============== */
  function disc() {
    const k = kit(), { part, flow } = k, D2R = Math.PI / 180;
    part('case', 'ガラスカバーと外箱', '盤面に埋め込む外箱と前面のガラス。円板の回転や表示器を、カバーを外さずに確認できます。', [0, 0, 8],
      (() => { const g = new T.Group(); g.add(box(12.5, 11.9, 9.2, M.glass, 0, .3, .5)); return g; })());
    part('frame', 'フレーム', '円板の軸や電磁石を支える枠。軸受けのすき間と平行が狂うと、動作時間がずれます。', [0, 0, -5],
      box(12.8, 12.2, .4, M.black, 0, .3, -4.6), box(1, .3, 4.8, M.dark, 0, -3.4, -2.2), box(1, .3, 4.8, M.dark, 0, 4.7, -2.2),
      cyl(.3, .4, M.brass, 0, -3.15, 0), cyl(.3, .4, M.brass, 0, 4.45, 0), [-4.8, 4.8].flatMap(x => [-4.6, 5.2].map(y => cyl(.28, .3, M.steel, x, y, -4.3, 'z'))));

    const rot = new T.Group(), mark = std(0x2a2c2e, .3, .5);
    rot.add(cyl(3.6, .1, M.alu, 0, 0, 0, 'y', 3.6, 72), cyl(.14, 7.4, M.steel, 0, .65, 0), cyl(.45, .5, M.brass, 0, .2, 0));
    for (let i = 0; i < 12; i++) { const m = box(i ? .5 : 1.5, .02, i ? .06 : .14, i ? mark : M.red, 0, .062, 0), a = i * Math.PI / 6, r = i ? 3.25 : 2.7; m.position.x = Math.cos(a) * r; m.position.z = -Math.sin(a) * r; m.rotation.y = a; rot.add(m); }
    part('disc', '誘導円板と軸', 'アルミの円板。電磁石がつくる「少しずれた2つの磁束」が円板に渦電流を生み、アラゴーの円板と同じ原理で回ります。電流が大きいほど速く回ります。', [0, 0, 0], rot);

    const sx = 4.9;
    const pole = s => [box(2.9, .7, 1.8, M.lami, 3.75, s * 1.35, 0), box(1.3, .85, 1.8, M.lami, 2.75, s * .62, 0)];
    part('magnet', '電磁石（主コイル）', 'CTの2次電流を流すコイルと、薄い鉄板を重ねた鉄心。円板をはさむすき間に交番磁束をつくります。', [4.2, 0, 0],
      pole(1), pole(-1), box(.8, 3.4, 1.8, M.lami, sx, 0, 0), winding(1.15, 1.7, 14, M.copper, sx, 0, 0));
    const sh = (y) => [box(1.5, .16, .16, M.copper, 2.75, y, .95), box(1.5, .16, .16, M.copper, 2.75, y, .1), box(.16, .16, 1, M.copper, 2.05, y, .52), box(.16, .16, 1, M.copper, 3.45, y, .52)];
    part('shade', 'くま取りコイル', '磁極の半分だけを囲む銅の輪。ここを通る磁束は時間が遅れるので、遅れていない側から遅れた側へ磁界が移動し、円板を引きずって回します。', [4.2, 3, 2.4], sh(.42), sh(-.42));
    part('brake', '制動磁石', '円板をはさむ永久磁石。回転を妨げる力が速さに比例するため、円板は一定速度で回り、「時間」を正確に刻めます。', [-4.2, 0, 0],
      box(2.2, .8, 1.5, M.red, -3.3, .68, 0), box(2.2, .8, 1.5, M.blue, -3.3, -.68, 0), box(.7, 2.2, 1.5, M.steel, -4.7, 0, 0));
    part('spiral', '渦巻きばね', '円板を始動位置へ戻すばね。始動電流より小さい間はこの力が勝ち、円板は動きません。', [0, 3.7, 0],
      (() => { const p = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 9, r = .3 + i / 120 * 1.05; p.push([Math.cos(a) * r, 3.7, Math.sin(a) * r]); } return tube(p, .045, M.brass, false, 300); })());

    const arm = new T.Group(); arm.add(box(2.5, .12, .22, M.brass, 1.25, 2.3, 0), cyl(.2, .22, M.silver, 2.45, 2.3, .12, 'z'));
    const FC = 240 * D2R, SW = 150 * D2R;
    const fc = at(new T.Group(), 0, 0, 0); fc.rotation.y = FC + .16; fc.add(box(.8, .8, .16, M.brass, 2.6, 2.3, -.02), cyl(.2, .2, M.silver, 2.45, 2.3, .08, 'z'), box(.16, 4.6, .16, M.brass, 3.0, .3, -.1));
    fc.children[2].visible = false;
    part('contact', '主接点', '軸と一緒に回る腕が固定接点に届くと、引外し回路が閉じます。スタート位置から接点までの角度が「動作時間」になります。', [0, 2.4, 0], arm, fc);
    part('lever', 'タイムレバー', '接点までの距離を変える目盛り。10に近いほど遠く、動作が遅くなります。上位の継電器ほど長く整定して、事故点に近い遮断器から先に切らせます。', [0, 5.4, 0],
      cyl(1.7, .14, M.white, 0, 4.15, 0), (() => { const g = new T.Group(); for (let i = 0; i < 11; i++) { const a = (90 + i * 16) * D2R, m = box(.4, .03, .06, mark, Math.cos(a) * 1.4, 4.24, -Math.sin(a) * 1.4); m.rotation.y = a; g.add(m); } return g; })(),
      box(1.9, .1, .16, M.red, .6, 4.32, .5));
    part('tap', '電流タップ', 'ねじを差し込む穴を変えると主コイルの巻数が変わり、始動する電流値（タップ値）を選べます。', [0, -3.4, 4],
      box(7.4, 1.2, .5, M.black, 0, -4.2, 3.2), [-3, -2, -1, 0, 1, 2, 3].map(i => cyl(.3, i === 1 ? .7 : .25, i === 1 ? M.brass : M.steel, i, -4.2, 3.5, 'z')));
    part('term', '外部端子', '外から電線をつなぐ端子。電流入力と引外し接点が並びます。「端子」タブで1つずつ確かめられます。', [0, -5.6, 2],
      box(7.4, .9, .9, M.black, 0, -5.4, 3.2), [-2.7, -.9, .9, 2.7].map(x => cyl(.28, .2, M.steel, x, -5.35, 3.7, 'z')));
    const flagM = new T.MeshStandardMaterial({ color: 0x1b1b1b, roughness: .5 });
    const fl = box(1.4, .8, .3, flagM, 3.6, 4.4, 3.4); fl.userData.skipHl = true;
    part('flag', '動作表示器', '動作すると色のついた札（ターゲット）が落ちて残ります。どの相のどの要素が働いたかを後から確かめ、手で復帰させます。', [3.4, 3, 3], box(1.8, 1.2, .3, M.grey, 3.6, 4.4, 3.2), fl, box(.3, 4, .3, M.grey, 5.2, 4.4, 1.2).rotateX(Math.PI / 2));

    const flux = flow([['magnet', sx, -1.3, 0], ['magnet', 2.75, -1.3, 0], ['disc', 2.75, 0, 0], ['magnet', 2.75, 1.3, 0], ['magnet', sx, 1.3, 0]], { n: 16, closed: true, color: 0x2f7dff, speed: .4, size: .12 });
    const eddy = flow([0, 1, 2, 3, 4, 5, 6, 7].map(i => ['disc', 2.65 + Math.cos(i * Math.PI / 4) * .75, .12, Math.sin(i * Math.PI / 4) * .95]), { n: 14, closed: true, speed: .8, size: .1 });
    const I = [.8, 2, 5, 10], DD = 3; let a = 0, trip = false, t = 0;
    return {
      ...k, view: { r: 27, az: .5, el: .42, y: .3, spread: 1.5, ey: 1.5 },
      reset() { trip = false; t = 0; },
      update(dt, mode) {
        const i = I[mode], TT = i > 1 ? .14 / (Math.pow(i, .02) - 1) * DD / 10 : Infinity;
        if (!trip) {
          if (i > 1) { a = Math.min(SW, a + SW / TT * dt); t += dt; if (a >= SW) { trip = true; t = TT; } }
          else a = Math.max(0, a - dt * 1.4);
        }
        rot.rotation.y = a; arm.rotation.y = FC - SW + a;
        flagM.color.set(trip ? 0xff6a13 : 0x1b1b1b);
        flux.on = eddy.on = true; flux.speed = .12 * Math.min(4, i); eddy.speed = .2 * Math.min(6, i);
        return {
          rows: [['入力電流', `タップ値の${i}倍`], ['動作時間', i > 1 ? TT.toFixed(2) + '秒' : '動作しない'], ['経過', i > 1 ? Math.min(t, TT).toFixed(2) + '秒' : '—']],
          prog: a / SW, trip, tripText: '主接点が閉じ、遮断器へ引外し指令',
          msg: i > 1 ? '青が主磁束、黄が円板に生じる渦電流。赤い印の動きで回転が分かります（時間は反限時特性・レバー3の計算値）。' : 'タップ値より小さいので、ばねの力が勝って円板は始動しません。'
        };
      }
    };
  }

  /* =============== 3・4. デジタル形（丸胴埋込形） =============== */
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd', '-': 'g', E: 'afged', ' ': '' };
  function seg7(c, txt, x, y, h) {
    const w = h * .55, t = h * .11; let cx = x;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i]; if (ch === '.') { c.fillStyle = '#ff4b2b'; c.fillRect(cx - h * .16, y + h - t, t, t); continue; }
      const on = SEG[ch] || '';
      const S = { a: [0, 0, w, t], g: [0, (h - t) / 2, w, t], d: [0, h - t, w, t], f: [0, 0, t, h / 2], b: [w - t, 0, t, h / 2], e: [0, h / 2, t, h / 2], c: [w - t, h / 2, t, h / 2] };
      for (const s in S) { c.fillStyle = on.includes(s) ? '#ff4b2b' : '#2c1512'; const r = S[s]; c.fillRect(cx + r[0], y + r[1], r[2], r[3]); }
      cx += w + h * .24;
    }
  }
  function digital(kind) {
    const O = kind === 'ocr', k = kit(), { part, flow } = k;
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d');
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    const dials = O ? ['瞬時電流', '限時電流', '限時時間'] : ['動作電流', '動作電圧', '動作時間'];
    const units = O ? ['A', 'A', '倍率'] : ['A', '%', '秒'], tick = O ? [['ロック', 40, 80], ['3', 4.5, 6], ['.25', 3, 20]] : [['.1', .4, 1], ['ロック', 5, 15], ['瞬時', .5, 1]];
    const X = v => 512 + v * 512 / 6.1, Y = v => 512 - v * 512 / 6.1;
    let shown = '';
    const draw = (txt) => {
      if (txt === shown) return; shown = txt;
      c.fillStyle = '#2b2d2d'; c.fillRect(0, 0, 1024, 1024);
      c.fillStyle = '#e9e9e2'; c.textAlign = 'center'; c.font = '600 34px "BIZ UDPGothic","Noto Sans CJK JP","Hiragino Sans",sans-serif';
      c.fillText(O ? '過電流継電器 OCR' : '地絡方向継電器 DGR', 512, 92);
      c.fillStyle = '#0d0c0b'; c.fillRect(X(-2.6), Y(4.1), X(1.5) - X(-2.6), 150); seg7(c, txt, X(-2.3), Y(4.1) + 25, 100);
      c.fillStyle = '#e9e9e2'; c.font = '500 30px "BIZ UDPGothic","Noto Sans CJK JP","Hiragino Sans",sans-serif';
      dials.forEach((d, i) => { const x = X((i - 1) * 3.3); c.fillText(d, x, Y(1.75)); c.font = '400 22px sans-serif'; c.fillText(units[i], x, Y(-1.75));
        tick[i].forEach((s, j) => c.fillText(s, x + [-108, 0, 108][j], Y(0) + [92, -112, 92][j] )); c.font = '500 30px "BIZ UDPGothic","Noto Sans CJK JP","Hiragino Sans",sans-serif'; });
      c.font = '500 26px "BIZ UDPGothic","Noto Sans CJK JP","Hiragino Sans",sans-serif';
      (O ? ['運転', '始動'] : ['運転', '電流', '電圧']).forEach((s, i) => c.fillText(s, X(2.45 + i * (O ? .95 : .78)), Y(2.55)));
      (O ? ['瞬時', 'R相', 'T相'] : ['動作']).forEach((s, i) => c.fillText(s, X(O ? -1.3 + i * 1.3 : 0), Y(-4.35)));
      c.fillText('設定スイッチ', X(-3.3), Y(-3.6)); c.fillText('復帰', X(3.3), Y(-3.7));
      tex.needsUpdate = true;
    };

    part('cover', '正面カバー', '透明の開閉カバー。整定値をうっかり変えられないように守ります。形K2OC・K2DGは左右どちら開きにも組み替えられます。', [0, 0, 9],
      (() => { const m = cyl(6.5, 1.5, M.clear, 0, 0, 1.55, 'z', 6.3, 64); return m; })(), ringZ(7.1, 6.3, .5, M.black, 0, 0, .55));

    const face = new T.Mesh(new T.CircleGeometry(6.1, 64), new T.MeshStandardMaterial({ map: tex, roughness: .6 })); face.position.z = .32;
    const dk = dials.map((_, i) => { const g = at(new T.Group(), (i - 1) * 3.3, 0, .5); g.add(cyl(.85, .5, M.grey, 0, 0, 0, 'z', .75), box(.12, .8, .1, M.white, 0, .35, .28)); g.rotation.z = O ? [-.2, -.7, 1.5][i] : [.9, .2, 1.5][i]; return g; });
    const lm = (O ? [0x30e070, 0xff8a1e] : [0x30e070, 0xff8a1e, 0xff8a1e]).map(lamp);
    const leds = lm.map((m, i) => cyl(.16, .2, m, 2.45 + i * (O ? .95 : .78), 3.25, .4, 'z'));
    const fm = (O ? [0, 1, 2] : [0]).map(() => new T.MeshStandardMaterial({ color: 0x0c0c0c, roughness: .45 }));
    const flags = fm.map((m, i) => box(O ? .8 : 1.6, .55, .16, m, O ? -1.3 + i * 1.3 : 0, -3.75, .42));
    [...leds, ...flags].forEach(o => o.userData.skipHl = true);
    part('panel', '正面パネル', O
      ? '整定ダイヤル3つ（瞬時電流・限時電流・限時時間）、計測値を出す7セグLED、運転（緑）・始動（橙）のLED、設定ディップスイッチが並びます。動作表示器は瞬時・R相・T相の3つで、原因の相を特定できます。'
      : '整定ダイヤル3つ（動作電流・動作電圧・動作時間）、7セグLED、運転・電流・電圧のLED、試験スイッチが並びます。動作表示器は地絡を検出すると黒から橙に変わり、復帰レバーを操作するまで残ります。', [0, 0, 5.4],
      cyl(6.15, .3, M.black, 0, 0, .14, 'z', 6.15, 64), face, dk, leds, flags,
      box(1.5, .5, .16, M.red, -3.3, -2.55, .4), [0, 1, 2, 3, 4].map(i => box(.16, .24, .2, M.white, -3.85 + i * .27, -2.55 + (i % 2 ? .08 : -.08), .46)),
      box(1.1, .5, .3, M.white, 3.3, -2.6, .45));

    const pcb = (z, w, h) => rbox(w, h, .14, .3, M.pcb, 0, 0, z);
    const cap = (x, y, z, r = .32, h = .8) => cyl(r, h, M.black, x, y, z, 'z');
    const pads = (n, z) => { const g = new T.Group(); for (let i = 0; i < n; i++) g.add(box(.22, .12, .06, i % 3 ? M.cream : M.chip, -3.4 + (i * 1.73) % 6.8, -3 + (i * 1.17) % 6, z)); return g; };
    const cpuM = new T.MeshStandardMaterial({ color: 0x17181a, roughness: .35, emissive: 0xff6a13, emissiveIntensity: 0 });
    const cpu = box(1.7, 1.7, .26, cpuM, 0, .3, -1.35); cpu.userData.skipHl = true;
    part('cpu', 'CPU基板（A/D変換と演算）', O
      ? '入力の波形をデジタル値に変え、整定値と比べ続けます。限時要素は電流の大きさに応じて時間を数え、瞬時要素は即座に判定。円板の回転を計算に置き換えた部分です。'
      : '零相電流I₀・零相電圧V₀の大きさに加え、2つの波形の位相差を計算します。「大きさ」と「向き」の3条件がそろって初めて動作と判定します。', [0, 0, 2.4],
      pcb(-1.55, 8.2, 7.6), cpu, box(1, .7, .2, M.chip, -2.4, 1.6, -1.38), box(1, .7, .2, M.chip, 2.4, 1.6, -1.38), cyl(.35, .2, M.silver, 1.9, -.9, -1.38, 'z'), pads(26, -1.45));

    part('analog', '入力基板（フィルタと増幅）', '高調波などの雑音をフィルタで落とし、扱いやすい大きさに増幅します。大きな事故電流で壊れないよう、過入力保護回路も備えます。', [0, 0, -.6],
      pcb(-3.3, 8.6, 7.8), [-2.6, -1.4, 1.4, 2.6].map(x => cap(x, 2.2, -2.85)), box(1.1, .5, .22, M.chip, -2, 0, -3.12), box(1.1, .5, .22, M.chip, 2, 0, -3.12), pads(30, -3.2));

    const tr = (x, col) => { const g = new T.Group(); g.add(box(2.4, 2.8, .7, M.lami, x, 1.2, -5.2), winding(.9, 1.4, 10, col, x, 1.2, -5.2)); return g; };
    part('trans', O ? '入力変成器（R相・T相）' : '入力変成器（I₀・V₀）', O
      ? '盤のCTから来る0〜数十Aの電流を、電子回路で扱える小さな信号に変えます。高圧側とつながる回路と電子回路を絶縁する役目もあります。'
      : 'Z1・Z2端子の零相電流と、Y1・Y2端子の零相電圧を別々に受け、絶縁しながら小さな信号に変えます。', [0, 0, -3.4], tr(-2, M.copper), tr(2, O ? M.copper : M.yellow));

    const contacts = [-1.7, 1.7].map(x => { const a = at(new T.Group(), x - .55, -2.55, -4.35); a.add(box(1.1, .08, .35, M.brass, .55, 0, 0), cyl(.12, .16, M.silver, 1, 0, 0)); return a; });
    part('out', '出力リレー（トリップ・警報）', '判定結果を実際の接点に変える小さな電磁リレー。1つは遮断器の引外し回路、もう1つは警報回路用です。デジタル形でも、最後の出口は「リレーの構造」と同じ機械接点です。', [0, -3.6, -3.4],
      [-1.7, 1.7].flatMap(x => [rbox(1.9, 1.8, 1.9, .1, M.glass, x, -2.5, -4.8), winding(.36, 1, 9, M.copper, x - .3, -2.95, -5.1, 'x'), box(.3, .1, .4, M.silver, x + .45, -2.85, -4.35), box(.1, .7, .4, M.brass, x + .75, -2.75, -4.35)]), contacts);

    const term = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) term.push(cyl(.26, .25, M.steel, -4.05 + i * .9, r ? -1.1 : 1.1, -10.75, 'z'));
    part('case', '丸胴ケースと端子台', O
      ? '盤に丸い穴をあけて埋め込む「丸胴埋込形」。裏の端子は、電流入力C1R・C2R（R相）、C1T・C2T（T相）、トリップ接点Ta・Tb・Tc、警報接点a・b・c（形K2OC-AVNの場合）。'
      : '盤に丸い穴をあけて埋め込む「丸胴埋込形」。端子はY1・Y2が零相電圧、Z1・Z2が零相電流、P1・P2が電源、a1・b1・c1がトリップ接点、a2・b2・c2が警報接点です。', [0, 0, -8],
      (() => { const m = cyl(6.2, 10, new T.MeshStandardMaterial({ color: 0x26282a, roughness: .5, side: T.DoubleSide, transparent: true, opacity: .38, depthWrite: false }), 0, 0, -5.1, 'z', 6.2, 64); m.geometry.dispose(); m.geometry = new T.CylinderGeometry(6.2, 6.2, 10, 64, 1, true); return m; })(),
      cyl(6.2, .2, new T.MeshStandardMaterial({ color: 0x3a3c3e, roughness: .5, transparent: true, opacity: .3, depthWrite: false }), 0, 0, -10.1, 'z', 6.2, 64), ringZ(7.1, 6.15, .3, M.black, 0, 0, -.1), box(9.6, 3.6, .5, M.black, 0, 0, -10.45), term);

    const sigIn = [-2, 2].map((x, i) => flow([['case', O ? (i ? 4.05 : 2.25) : (i ? 4.05 : 2.25), O || !i ? -1.1 : 1.1, -10.9], ['trans', x, 1.2, -6], ['trans', x, 1.2, -4.6], ['analog', x, 0, -3], ['cpu', x * .4, .3, -1.2], ['cpu', 0, .3, -1.1]], { n: 12, speed: .3, color: i && !O ? 0xffc21a : 0x2f7dff, size: .17 }));
    const sigOut = flow([['cpu', 0, .3, -1.1], ['cpu', -.6, -2.4, -1.3], ['out', 1.7, -2.5, -4], ['out', 1.7, -2.5, -5.4], ['case', -1.35, -1.1, -10.9]], { n: 12, speed: .5, size: .19 });

    let t = 0, trip = false, cont = 0;
    const apply = (on, starts) => {
      cont += ((trip ? -.24 : 0) - cont) * .35; contacts.forEach(a => a.rotation.z = cont);
      lm[0].emissiveIntensity = 1.6; for (let i = 1; i < lm.length; i++) lm[i].emissiveIntensity = starts[i - 1] ? 1.8 : 0;
      cpuM.emissiveIntensity = on ? .35 + .25 * Math.sin(performance.now() / 120) : 0;
    };
    const view = { r: 27, az: .42, el: .22, y: 0, z: -4, spread: 1.5, ez: -2, xaz: .62, x0: .7, inner: true };
    if (O) {
      const A = [3.5, 10, 60], tap = 5, inst = 40, D = 2;
      return {
        ...k, view, reset() { t = 0; trip = false; },
        update(dt, mode) {
          const i = A[mode], m = i / tap, fast = i >= inst, TT = fast ? .05 : m > 1 ? 13.5 / (m - 1) * D / 10 : Infinity;
          if (m > 1 && !trip) { t += dt * (fast ? .06 : 1); if (t >= TT) { trip = true; t = TT; } }
          if (m <= 1) t = 0;
          sigIn.forEach(f => { f.on = true; f.speed = .15 + mode * .25; }); sigOut.on = trip;
          apply(m > 1, [m > 1]); fm[0].color.set(trip && fast ? 0xff6a13 : 0x0c0c0c); fm[1].color.set(trip ? 0xff6a13 : 0x0c0c0c); fm[2].color.set(trip && fast ? 0xff6a13 : 0x0c0c0c);
          draw(i.toFixed(1).padStart(5, ' '));
          return {
            rows: [['CT2次電流', `${i}A（整定5Aの${m}倍）`], ['働く要素', fast ? '瞬時要素（整定40A）' : m > 1 ? '限時要素（強反限時・時間整定2）' : 'なし'], ['動作時間', fast ? '50〜90ミリ秒程度' : m > 1 ? TT.toFixed(2) + '秒' : '動作しない']],
            prog: m > 1 ? Math.min(1, t / TT) : 0, trip, tripText: 'トリップ接点が閉じた',
            msg: fast ? '短絡のような大電流は待たずに瞬時要素で動作（画面では約1秒に引き延ばしています）。3相短絡なのでR相・T相の表示も出ます。' : m > 1 ? '始動LEDが点灯し、CPUが時間を数えています。途中で電流が下がれば動作せずに復帰します。ここではR相だけの過負荷とします。' : '青い粒が電流の信号。CPUは常に計測していますが、整定値以下なので何も出力しません。'
          };
        }
      };
    }
    const S = [[.02, 1, 0], [.8, 100, 90], [.3, 100, -90]], D = .2;
    return {
      ...k, view, reset() { t = 0; trip = false; },
      update(dt, mode) {
        const [i0, v0, ph] = S[mode], ci = i0 >= .2, cv0 = v0 >= 5, cd = ph > -40 && ph < 140, all = ci && cv0 && cd;
        if (all && !trip) { t += dt * .2; if (t >= D) { t = D; trip = true; } } if (!all) t = 0;
        sigIn[0].on = sigIn[1].on = true; sigIn.forEach(f => f.speed = mode ? .4 : .12); sigOut.on = trip;
        apply(ci || cv0, [ci, cv0]); fm[0].color.set(trip ? 0xff6a13 : 0x0c0c0c); draw(i0.toFixed(2).padStart(5, ' '));
        const ok = b => b ? '○' : '×';
        return {
          rows: [['零相電流 I₀', `${i0}A　${ok(ci)} 整定0.2A以上`], ['零相電圧 V₀', `${v0}%　${ok(cv0)} 整定5%以上`], ['位相（V₀基準）', mode ? `${ph > 0 ? '進み' : '遅れ'}90°　${ok(cd)} 動作域内` : '判定に入らない大きさ']],
          prog: t / D, trip, tripText: '構内の地絡と判定しトリップ',
          msg: mode === 1 ? '3条件がそろい、整定時間0.2秒で動作（画面では約1秒に引き延ばしています）。青が電流、黄が電圧の信号です。' : mode === 2 ? '電流も電圧も整定値を超えていますが、電流の向きが逆。よその事故と判定して動作しません。' : '地絡がなければI₀もV₀もほぼゼロ。運転LEDだけが点灯しています。'
        };
      }
    };
  }

  /* 矢印（電流・電圧の瞬時値） */
  const arrow = (color, x, y, z, dir) => {
    const mat = new T.MeshBasicMaterial({ color, depthTest: false, transparent: true }), g = at(new T.Group(), x, y, z), a = new T.Group();
    const s = cyl(.13, 1, mat, 0, .5, 0), h = cyl(.38, .7, mat, 0, 0, 0, 'y', 0); a.add(s, h); g.add(a);
    if (dir === 'z') g.rotation.x = Math.PI / 2; g.traverse(o => { o.renderOrder = 8; o.userData.skip = true; });
    return { g, set(v) { const l = Math.max(.02, Math.abs(v)); a.rotation.x = v < 0 ? Math.PI : 0; s.scale.y = l; s.position.y = l / 2; h.position.y = l + .3; a.visible = Math.abs(v) > .06; } };
  };
  const PH = [0xe2362b, 0xf4f4f0, 0x2f7dff], PM = [0xb3261e, 0xe8e8e2, 0x2458a6];

  /* =============== 5. 零相変流器 ZCT =============== */
  function zct() {
    const k = kit(), { part, flow } = k, R = 3.7;
    part('case', '樹脂モールド', '鉄心と巻線を固めて絶縁する外装。ケーブルをそのまま通す貫通形のほか、停電してケーブルを外さずに後付けしやすい分割形もあります。', [0, 0, 6.5],
      ringZ(5.1, 2.35, 2.4, M.glass, 0, 0, 0), box(6.4, .8, 3, M.black, 0, -5.4, 0));
    part('core', '環状鉄心', '透磁率の高い磁性体の輪。3本分の電流がつくる磁束の「合計」だけがここを通ります。合計がゼロなら磁束もゼロです。', [0, 0, -3.6], ringZ(4.35, 3.05, 1.3, M.lami, 0, 0, 0));
    part('sec', '2次巻線', '鉄心に巻いた細い銅線。鉄心に磁束が生じたときだけ電圧が誘導され、k・l端子から継電器のZ1・Z2へ信号を送ります。', [0, 0, 3.2],
      (() => { const im = new T.InstancedMesh(new T.TorusGeometry(1.02, .1, 6, 24), M.copper, 64), o = new T.Object3D(); for (let i = 0; i < 64; i++) { const a = -.95 + i / 63 * (Math.PI + 1.9); o.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); o.rotation.set(Math.PI / 2, 0, 0); o.rotation.order = 'ZXY'; o.rotation.z = a; o.updateMatrix(); im.setMatrixAt(i, o.matrix); } return im; })());
    part('term', '2次端子 k・l', '継電器へつなぐ端子。k・lを逆につなぐと地絡方向継電器の「向き」が逆になり、構内事故で動かず、もらい事故で動く危険な状態になります。', [0, -3, 2],
      box(3.4, .6, 1.2, M.grey, 0, -6.1, 1.6), [-1.1, -.37, .37, 1.1].map(x => cyl(.24, .3, M.brass, x, -5.7, 1.6)), tube([[-1.1, -5.6, 1.6], [-1.3, -4.8, 1], [-1.6, -3.9, .6]], .07, M.red), tube([[1.1, -5.6, 1.6], [1.3, -4.8, 1], [1.6, -3.9, .6]], .07, M.white));
    const pos = [[0, .95], [-.85, -.5], [.85, -.5]];
    part('cable', '三相の高圧ケーブル', 'R・S・Tの3本をまとめて通すのがZCTの要点。行きと帰りの電流が打ち消し合い、大地へ漏れた分だけが差として残ります。', [0, 0, 0],
      pos.flatMap(([x, y], i) => { const m = std(PM[i], 0, .55); return [cyl(.74, 15, m, x, y, 0, 'z'), cyl(.36, 17, M.copper, x, y, 0, 'z')]; }));
    const ar = pos.map(([x, y], i) => { const a = arrow(PH[i], x * 1.9, y * 1.9, 7, 'z'); k.root.add(a.g); return a; });
    const flux = flow([...Array(12)].map((_, i) => ['core', Math.cos(i * Math.PI / 6) * R, Math.sin(i * Math.PI / 6) * R, .75]), { n: 30, closed: true, color: 0x2f7dff, size: .17, speed: .15 });
    const sig = flow([['sec', -3, -2, .8], ['term', -1.6, -3.9, .9], ['term', -1.1, -5.6, 1.7], ['term', -1.1, -7.6, 2.4]], { n: 10, speed: .6, size: .17 });
    let t = 0;
    return {
      ...k, view: { r: 27, az: .62, el: .24, y: -.6, spread: 1.3 },
      update(dt, mode) {
        t += dt * 2.2; const w = [0, 1, 2].map(i => Math.sin(t - i * 2.0944)), g = mode ? 1 : 0, r = w[0] + g * .9 * Math.cos(t);
        const v = [r, w[1], w[2]], sum = v[0] + v[1] + v[2]; ar.forEach((a, i) => a.set(v[i] * 2.4));
        flux.on = sig.on = !!mode; if (mode) { flux.speed = sum * .25; sig.speed = sum * .8; }
        return { rows: [['R相の瞬時値', v[0].toFixed(2)], ['S相・T相', `${v[1].toFixed(2)}・${v[2].toFixed(2)}`], ['3本の合計', Math.abs(sum) < .005 ? '0.00（磁束なし）' : sum.toFixed(2)]], trip: !!mode, tripText: '零相電流を検出、継電器へ信号',
          msg: mode ? 'R相から大地へ漏れた分だけ合計がゼロからずれ、鉄心に磁束（青）が生じて2次側に信号（黄）が出ます。矢印の差は見やすいよう誇張しています。' : '三相の矢印は120°ずつずれて伸び縮みしますが、足すと常にゼロ。負荷電流がどれだけ大きくても2次側には何も出ません。' };
      }
    };
  }

  /* =============== 6. 零相電圧検出装置 ZPD =============== */
  function zpd() {
    const k = kit(), { part, flow } = k, xs = [-3.8, 0, 3.8];
    part('bus', '高圧母線（6.6kV）', '受電した三相の導体。正常なときは、大地に対してどの相も約3,810V（6,600Vの√3分の1）です。', [0, 3.4, 0], xs.map((x, i) => box(.9, .3, 9, std(PM[i], .3, .5), x, 5.4, 0)));
    const sheds = x => { const p = [[.0, 0], [1, 0], [1, .3]]; for (let i = 0; i < 5; i++) p.push([1.5, .55 + i * .82], [1.5, .68 + i * .82], [.95, .98 + i * .82], [.95, 1.2 + i * .82]); p.push([.8, 4.6], [0, 4.6]); return at(new T.Mesh(new T.LatheGeometry(p.map(q => new T.Vector2(...q)), 40), sm), x, .3, 0); };
    const sm = new T.MeshPhysicalMaterial({ color: 0x8c4a2d, transparent: true, opacity: .45, roughness: .25, depthWrite: false, side: T.DoubleSide });
    part('ins', 'がいし形の絶縁外装', '高圧と大地の間を絶縁する外装。ひだは、雨やほこりで汚れても表面を電気が伝いにくいように距離をかせぐためのものです。', [0, 0, 5], xs.map(sheds));
    part('cap', '検出用コンデンサ', '各相と共通線の間に入る高耐圧コンデンサ。高い電圧をそのまま継電器に入れず、コンデンサで分圧して小さくします。', [0, 0, 0], xs.flatMap(x => [cyl(.6, 3.3, M.cream, x, 2.5, 0), ...[0, 1, 2, 3].map(i => cyl(.64, .1, M.steel, x, 1.3 + i * .8, 0)), cyl(.16, 5.2, M.brass, x, 2.6, 0)]));
    part('frame', '取付架台と共通線', '3相分のコンデンサの下側を1本にまとめる線。ここで三相の電圧が足し合わされ、正常ならゼロになります。', [0, -1.6, 0], box(11, .4, 3.6, M.steel, 0, .05, 0), cyl(.25, .3, M.brass, 5.1, .35, 1.4), tube([[-3.8, -.3, 1.2], [0, -.5, 1.2], [3.8, -.3, 1.2]], .12, M.yellow), tube([[0, -.5, 1.2], [0, -1.6, 1.4], [0, -2.6, .8]], .12, M.yellow));
    part('conv', '零相電圧変換器', '絶縁トランスで継電器用の低い電圧に変え、Y1・Y2端子から地絡方向継電器へ送ります。コンデンサと必ず組で使います。', [0, -4.6, 0], rbox(4.6, 2.8, 3, .2, M.glass, 0, -4.1, 0), box(2.2, 2, .8, M.lami, 0, -4.1, 0), winding(.75, 1, 9, M.copper, 0, -4.1, 0), box(3.2, .4, .7, M.black, 0, -5.7, 1), [-1, 1].map(x => cyl(.22, .3, M.brass, x, -5.5, 1)));
    const ar = xs.map((x, i) => { const a = arrow(PH[i], x, 6.2, 3.4); k.root.add(a.g); return a; }), a0 = arrow(0xffc21a, 4.2, -4.6, 0); k.root.add(a0.g);
    const sig = [...xs.map(x => flow([['cap', x, 4.8, 0], ['cap', x, .4, 0], ['frame', x * .9, -.3, 1.2], ['frame', 0, -.5, 1.2], ['frame', 0, -1.6, 1.4], ['conv', 0, -3.6, .6]], { n: 14, color: 0xffc21a, speed: .3, size: .15 })), flow([['conv', 0, -4.1, .5], ['conv', 1, -5.5, 1.2], ['conv', 1, -7, 1.6]], { n: 7, color: 0xffc21a, speed: .5, size: .16 })];
    let t = 0;
    return {
      ...k, view: { r: 28, az: .5, el: .36, y: .6, spread: 1.4, ey: -.4 },
      update(dt, mode) {
        t += dt * 2.2; const e = [0, 1, 2].map(i => Math.sin(t - i * 2.0944)), v = mode ? e.map(x => x - e[0]) : e, s = (v[0] + v[1] + v[2]) / 3;
        ar.forEach((a, i) => a.set(v[i] * 1.6)); a0.set(s * 2.4);
        sig.forEach((f, i) => f.on = !!mode && i !== 0);
        return { rows: [['R相の対地電圧', mode ? '0V' : '約3,810V'], ['S相・T相', mode ? '約6,600V（√3倍）' : '約3,810V'], ['零相電圧 V₀', mode ? '100%（約3,810V）' : '0%']], trip: !!mode, tripText: '零相電圧を検出、継電器へ信号',
          msg: mode ? 'R相が完全に地絡すると、R相の電圧はゼロになり、健全な2相は√3倍に。合計がゼロでなくなり、黄色い矢印（V₀）が現れます。整定5%は約190Vに当たります。' : '3本の矢印は大きさが等しく120°ずつずれているので、足すとゼロ。変換器から出る電圧もゼロです。' };
      }
    };
  }

  /* 金属の映り込み用の簡単なスタジオ */
  const envScene = () => { const e = new T.Scene(); e.background = new T.Color(0x77797a); [[0, 12, 0, 14, .5, 14, 5], [-12, 3, 5, .5, 10, 8, 3], [10, 2, 9, 5, 8, .5, 2.4], [0, -10, 0, 20, .5, 20, .25]].forEach(([x, y, z, w, h, d, i]) => e.add(box(w, h, d, new T.MeshBasicMaterial({ color: new T.Color(i, i, i) }), x, y, z))); return e; };
  window.RK = { M, std, box, cyl, tube, rbox, winding, kit, lamp, at, envScene };
  window.RelayModels = { hinge, disc, ocr: () => digital('ocr'), dgr: () => digital('dgr'), zct, zpd };
})();
