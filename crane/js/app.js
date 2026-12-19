// 画面: 表示の切り替え、カメラ、レバー、計器、分解ビューア
{
  const T = THREE, $ = id => document.getElementById(id), L = CRANES.list, byId = Object.fromEntries(L.map(d => [d.id, d]));
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const NOTCH = [0, .1, .25, .5, .75, 1], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let R; try { R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('loading').textContent = 'この端末では3D表示(WebGL)を使えないため、運転画面を表示できません。'; throw e; }
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.25; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const cam = new T.PerspectiveCamera(42, 1, .1, 900), dark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };
  // 金属の映り込み用の簡単な環境
  const env = (() => { const s = new T.Scene(), m = c => new T.MeshBasicMaterial({ color: c, side: T.BackSide }); s.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), [m('#8d9499'), m('#8d9499'), m('#e6ecee'), m('#55524a'), m('#a8afb2'), m('#a8afb2')])); for (const [x, z] of [[-6, -4], [5, 3]]) { const l = new T.Mesh(new T.BoxGeometry(5, .3, 2), new T.MeshBasicMaterial({ color: new T.Color(6, 6, 5.6) })); l.position.set(x, 9, z); s.add(l); } return new T.PMREMGenerator(R).fromScene(s, .04).texture; })();

  let view = 'home', cur = 'overhead', S = null, W = null, auto = true, speed = 1, camMode = 0, orb = { yaw: .5, pitch: .3, d: 20 }, tgt = new T.Vector3(), lastMsg = 0, sound = null, shake = 0;
  const worlds = {}, MODES = ['追従', '運転室', '真上', '全景'], WIND = [0, 5, 10], best = (() => { try { return JSON.parse(localStorage.getItem('crane-best') || '{}'); } catch (e) { return {}; } })();

  // ---------------------------------------------------------------- 運転場の用意
  function load(id) {
    cur = id; const d = byId[id]; if (!worlds[id]) { worlds[id] = d.world(); worlds[id].scene.environment = env; worlds[id].scene.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) o.material.envMapIntensity = .55; }); }
    W = worlds[id]; S = new Sim(d, W); S.onmsg = (m, b) => { if (view === 'drive') toast(m, b); }; S.onend = () => view !== 'drive' ? setTimeout(() => view !== 'drive' && S.reset(), 2500) : setTimeout(result, 900);
    S.opt.wind = d.wind ? windSel : 0; S.opt.anti = antiSel; Object.assign(orb, d.cam); tgt.copy(S.P); acc = 0; drawHud(true);
  }
  let windSel = 0, antiSel = true, acc = 0, hudT = 0;
  function toast(m, bad) { const t = $('toast'); t.textContent = m; t.className = 'on' + (bad ? ' bad' : ''); lastMsg = performance.now(); }

  // ---------------------------------------------------------------- 入力
  const lev = { x: 0, z: 0, y: 0, aux: 0 }, held = {}, KEY = { a: ['x', -1], d: ['x', 1], w: ['z', 1], s: ['z', -1], arrowup: ['y', 1], arrowdown: ['y', -1], r: ['y', 1], f: ['y', -1], e: ['aux', 1], q: ['aux', -1] }, kt = {};
  const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
  addEventListener('keydown', e => {
    if (view !== 'drive' || $('dlg').open || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
    if (KEY[k]) { e.preventDefault(); if (!held[k]) { held[k] = performance.now(); manual(); } }
    else if (k === ' ') { e.preventDefault(); if (!e.repeat) act(); } else if (e.repeat) return; else if (k === 'x') stop(); else if (k === 'c') camNext(); else if (k === 'enter' && e.target === document.body) act();
  });
  addEventListener('keyup', e => { delete held[e.key.toLowerCase()]; }); addEventListener('blur', () => { for (const k in held) delete held[k]; });
  document.querySelectorAll('.lv').forEach(el => {
    const ax = el.dataset.ax, tr = el.querySelector('.tr'), h = el.classList.contains('h');
    const set = e => { const r = tr.getBoundingClientRect(), v = h ? (e.clientX - r.left - r.width / 2) / (r.width / 2 - 22) : -(e.clientY - r.top - r.height / 2) / (r.height / 2 - 22); lev[ax] = clamp(Math.round(v * 5), -5, 5); };
    tr.addEventListener('pointerdown', e => { tr.setPointerCapture(e.pointerId); el.drag = 1; manual(); set(e); e.preventDefault(); });
    tr.addEventListener('pointermove', e => el.drag && set(e)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) tr.addEventListener(n, () => { el.drag = 0; lev[ax] = 0; });
  });
  function manual() { if (auto && view === 'drive') { auto = false; S.auto = false; $('bAuto').setAttribute('aria-pressed', 'false'); toast('お手本を止めました。ここからは手動です'); } }
  function keys() { // キーは押している長さでノッチが進む
    const now = performance.now(), v = {}; for (const k in held) { const [a, s] = KEY[k], n = Math.min(5, 1 + Math.floor((now - held[k]) / 260)); v[a] = (v[a] || 0) + s * n; }
    document.querySelectorAll('.lv').forEach(el => { const a = el.dataset.ax; if (!el.drag) lev[a] = clamp(v[a] || 0, -5, 5); });
  }
  function act() { if (S.ended) return; manual(); byId[cur].act(S); }
  function stop() { S.estop = !S.estop; $('bStop').classList.toggle('on', S.estop); $('bStop').textContent = S.estop ? '非常停止を解除' : '非常停止'; if (S.estop) toast('非常停止。全軸のブレーキが掛かりました', 1); }
  function camNext() { camMode = (camMode + 1) % 4; $('bCam').textContent = '視点: ' + MODES[camMode]; if (camMode === 0) Object.assign(orb, byId[cur].cam); if (camMode === 3) Object.assign(orb, byId[cur].wind ? { yaw: -.45, pitch: .16, d: 125 } : { d: cur === 'overhead' ? 30 : 46 }); }
  function reset() { S.reset(); if (S.estop) stop(); $('bStop').classList.remove('on'); $('bStop').textContent = '非常停止'; S.auto = auto; tgt.copy(S.P); drawHud(true); }
  $('bAct').onclick = e => { act(); e.currentTarget.blur(); }; $('bStop').onclick = e => { stop(); e.currentTarget.blur(); }; $('bCam').onclick = e => { camNext(); e.currentTarget.blur(); };
  $('bRe').onclick = e => { reset(); toast('最初からやり直します'); e.currentTarget.blur(); };
  $('bAnti').onclick = e => { antiSel = S.opt.anti = !antiSel; e.currentTarget.setAttribute('aria-pressed', antiSel); toast(antiSel ? '振れ止め制御を入れました' : '振れ止め制御を切りました。荷はよく揺れます'); e.currentTarget.blur(); };
  $('bWind').onclick = e => { windSel = WIND[(WIND.indexOf(windSel) + 1) % 3]; S.opt.wind = windSel; e.currentTarget.textContent = '風: ' + (windSel ? windSel + ' m/s' : 'なし'); e.currentTarget.blur(); };
  $('bSpd').onclick = e => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; e.currentTarget.textContent = '速さ ×' + speed; e.currentTarget.blur(); };
  $('bAuto').onclick = e => { if (S.ended) reset(); auto = !auto; S.auto = auto; S.hold = false; if (auto && S.estop) stop(); e.currentTarget.setAttribute('aria-pressed', auto); toast(auto ? 'お手本運転です。レバーに触れると手動に戻ります' : '手動に戻しました'); e.currentTarget.blur(); };
  $('bSnd').onclick = e => { const on = !sound; if (on) { try { const c = new AudioContext(), g = c.createGain(), f = c.createBiquadFilter(), o = c.createOscillator(), p = c.createOscillator(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 600; o.type = 'sawtooth'; p.type = 'triangle'; o.connect(f); p.connect(f); f.connect(g); g.connect(c.destination); o.start(); p.start(); sound = { c, g, o, p }; } catch (x) { return; } } else { sound.c.close(); sound = null; } e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.blur(); };
  $('bHelp').onclick = help;

  // 視点の操作
  const ptr = new Map(); let pinch = 0, moved = 0;
  $('gl').addEventListener('pointerdown', e => { $('gl').setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; });
  $('gl').addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p) return; const o = view === 'parts' ? po : orb, dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / q); pinch = q; } else { o.yaw -= dx * .006; o.pitch = clamp(o.pitch + dy * .005, view === 'parts' ? -.6 : -.25, 1.45); }
  });
  for (const n of ['pointerup', 'pointercancel']) $('gl').addEventListener(n, e => { if (n === 'pointerup' && view === 'parts' && moved < 6) pick(e); ptr.delete(e.pointerId); pinch = 0; });
  $('gl').addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
  function zoom(k) { if (view === 'parts') po.k = clamp(po.k * k, .3, 2.5); else orb.d = clamp(orb.d * k, 5, 170); }

  const wp = new T.Vector3(), lk = new T.Vector3();
  function camera(dt) {
    const d = byId[cur], w = $('gl').clientWidth, h = $('gl').clientHeight, home = view === 'home' || view === 'guide', k = 1 - Math.exp(-dt * 4);
    const mode = home ? 0 : camMode; cam.up.set(0, 1, 0); const outdoor = d.wind;
    if (mode === 1) { wp.set(...d.cab(S)); lk.set(S.P.x, S.P.y - .5, S.P.z); tgt.lerp(lk, k); cam.position.copy(wp); if (Math.abs(wp.x - tgt.x) + Math.abs(wp.z - tgt.z) < .4) tgt.z -= .4; cam.lookAt(tgt); cam.fov = 62; }
    else if (mode === 2) { lk.copy(S.P); tgt.lerp(lk, k); cam.up.set(0, 0, -1); cam.position.set(tgt.x, Math.min(d.top - 1.2, tgt.y + (outdoor ? 26 : 10)), tgt.z + .01); cam.lookAt(tgt.x, 0, tgt.z); cam.fov = outdoor ? 48 : 68; }
    else {
      if (mode === 3) lk.set(outdoor ? 6 : 0, outdoor ? 27 : d.top * .45, S.z.p); else lk.set(S.P.x, S.P.y - (cur === 'overhead' ? .6 : 1), S.P.z); tgt.lerp(lk, k); const D = orb.d * (home ? 1.15 : 1), yaw = home ? orb.yaw + Math.sin(S.clock * .05) * .25 : orb.yaw;
      cam.position.set(tgt.x + Math.sin(yaw) * Math.cos(orb.pitch) * D, Math.max(1.2, tgt.y + Math.sin(orb.pitch) * D), tgt.z + Math.cos(yaw) * Math.cos(orb.pitch) * D);
      if (!outdoor) { const lim = cur === 'overhead' ? 10.4 : 13.4; cam.position.x = clamp(cam.position.x, -lim, lim); cam.position.z = Math.max(cam.position.z, cur === 'overhead' ? -33 : -45); }
      cam.lookAt(tgt); cam.fov = 42;
    }
    if (shake > 0 && !still) { cam.position.y += Math.sin(S.clock * 60) * shake * .12; shake -= dt * 2; }
    cam.aspect = w / h; const wide = w > 760; if (view === 'guide') cam.clearViewOffset(); else if (home) cam.setViewOffset(w, h, wide ? -Math.min(220, w * .25) : 0, 0, w, h); else cam.setViewOffset(w, h, 0, h > 560 ? 60 : 40, w, h); cam.updateProjectionMatrix();
  }

  // ---------------------------------------------------------------- 計器
  const put = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  function drawHud(force) {
    const d = byId[cur], g = d.goal(S), D = S.d; if (force) { $('levers').querySelector('[data-ax=aux]').hidden = !d.aux; put('auxN', d.id === 'ladle' ? '傾動' : '開閉'); $('bWind').hidden = !d.wind; $('bAct').hidden = !d.jig; $('gXw').hidden = !d.aux && !d.wind; put('sName', `${d.name}・${d.place}`); }
    put('sTime', `${Math.floor(S.t / 60)}:${String(Math.floor(S.t % 60)).padStart(2, '0')}`); $('sProg').style.width = S.prog * 100 + '%';
    put('sText', g ? g.text : '作業が完了しました');
    const off = (id, v, names, tol) => { const e = $(id), ok = Math.abs(v) <= tol; e.textContent = ok ? 'よし' : `${names[v > 0 ? 0 : 1]} ${Math.abs(v).toFixed(1)} m`; e.parentNode.classList.toggle('ok', ok); };
    $('sOff').hidden = !g; if (g) { const t = d.wind ? .4 : d.id === 'ladle' ? .3 : .25, u = d.id === 'unloader' ? 1.4 : t; off('oX', g.x - S.P.x, ['→', '←'], u); off('oZ', S.P.z - g.z, ['奥へ', '手前へ'], u); const far = Math.hypot(g.x - S.P.x, g.z - S.P.z) > (d.id === 'unloader' ? 3 : 1.5); let y = (far ? Math.max(g.safe - .6 - S.P.y, 0) : g.y - S.P.y); if (S.rest && !far) y = 0; off('oY', y, ['上へ', '下へ'], d.wind ? .4 : .15); }
    const m = d.mass(S), tot = d.id === 'unloader' ? m + d.hookMass : m, ten = S.rest && d.id !== 'unloader' ? m * clamp(1 - S.slack * 4, 0, 1) : tot; put('gW', ten.toFixed(1) + ' t'); put('gWr', `/ 定格 ${d.rated} t`); $('gWb').style.width = clamp(ten / d.rated * 100, 0, 100) + '%';
    put('gS', S.swing < 1 ? (S.swing * 100).toFixed(0) + ' cm' : S.swing.toFixed(1) + ' m'); put('gH', S.P.y.toFixed(1) + ' m'); const kw = Math.abs(S.kW) < 1 ? 0 : S.kW; put('gPn', kw < 0 ? '回生電力' : '巻上出力'); put('gP', Math.abs(kw).toFixed(0) + ' kW');
    if (d.id === 'ladle') { put('gXn', '傾き / 溶銑'); put('gX', `${S.aux.p.toFixed(0)}° / ${(D.fill * 215).toFixed(0)} t`); } else if (d.id === 'unloader') { put('gXn', '荷揚げ量'); put('gX', `${D.sum.toFixed(0)} / 100 t`); } else if (d.wind) { put('gXn', '風速'); put('gX', S.opt.wind + ' m/s'); }
    const sc = 44 / (d.wind ? 4 : 1), x = clamp((S.P.x - S.x.p) * sc, -44, 44), z = clamp((S.P.z - S.z.p) * sc, -44, 44); $('dot').setAttribute('cx', S.rest ? 0 : x.toFixed(1)); $('dot').setAttribute('cy', S.rest ? 0 : z.toFixed(1));
    const ok = g && g.act && Math.hypot(g.x - S.P.x, g.z - S.P.z) < .42 && (S.load ? !!S.rest : Math.abs(S.P.y - g.y) < .3); $('bAct').classList.toggle('on', !!ok); if (g && g.act) put('bAct', g.act); $('bAct').disabled = !(g && g.act);
    if (S.limit && performance.now() - lastMsg > 1500) toast(S.limit, 1); if (performance.now() - lastMsg > 3200) $('toast').className = '';
  }
  function knobs(n) { for (const el of document.querySelectorAll('.lv')) { const a = el.dataset.ax, v = auto ? clamp(n[a] * (a === 'z' ? -1 : 1), -1, 1) : lev[a] / 5, h = el.classList.contains('h'), r = el.querySelector('.tr'), m = (h ? r.clientWidth : r.clientHeight) / 2 - 24; r.firstElementChild.style.transform = h ? `translateX(${v * m}px)` : `translateY(${-v * m}px)`; } }

  // ---------------------------------------------------------------- ダイアログ
  const dlg = $('dlg'); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  function help() {
    const d = byId[cur];
    dlg.innerHTML = `<h2>${d.name}の運転</h2><div class="in"><p>${d.mission}</p><div class="kv" style="margin-top:12px"><span>横行(左右)</span><b>A / D</b><span>走行(奥・手前)</span><b>W / S</b><span>巻上・巻下</span><b>↑ / ↓(R / F)</b>${d.aux ? `<span>${d.id === 'ladle' ? '鍋を傾ける・戻す' : 'グラブを開く・閉じる'}</span><b>E / Q</b>` : ''}${d.jig ? `<span>${d.jig}・外す</span><b>スペース</b>` : ''}<span>非常停止 / 視点</span><b>X / C</b></div>
    <p style="margin-top:14px">キーを押し続けるとノッチが1から5へ進みます。画面のレバーは、倒した角度が速さになり、離すと止まります。視点はドラッグで回し、ホイールか2本指で近づけます。</p>
    <p style="margin-top:8px">揺らさないコツは、早めに減速することです。止まる直前に荷が前へ振れたら、その方向へ少しだけ追いかけて止めます。</p><div class="go"><button class="btn main" id="dX" type="button">運転に戻る</button></div></div>`; dlg.showModal(); $('dX').onclick = () => dlg.close();
  }
  function result() {
    if (view !== 'drive' || !S.ended || dlg.open) return; const d = byId[cur], { pen, pt } = S.score(), f = d.final(S), i = L.indexOf(d), nx = L[(i + 1) % 4], rank = pt >= 95 ? '熟練の運転です' : pt >= 80 ? '安定した運転です' : pt >= 60 ? 'もう少し振れを抑えましょう' : '基本からもう一度';
    const was = best[cur]; if (!auto && (was == null || pt > was)) { best[cur] = pt; try { localStorage.setItem('crane-best', JSON.stringify(best)); } catch (e) { } }
    dlg.innerHTML = `<h2>${d.name} 作業完了</h2><div class="in"><p>${auto ? 'お手本運転の結果です' : rank}</p><p class="pt">${pt}<small>点${!auto && was != null ? `(これまでの最高 ${was} 点)` : ''}</small></p><div class="kv"><span>作業時間</span><b>${$('sTime').textContent}</b><span>最大の振れ</span><b>${S.maxSwing.toFixed(2)} m</b><span>${f[0]}</span><b>${f[1]}</b>${pen.map(p => `<span class="m">${p[0]}</span><b class="m">−${p[1]}</b>`).join('')}</div><div class="go"><button class="btn main" id="dR" type="button">もう一度</button><a class="btn" href="#drive-${nx.id}">${nx.name}へ</a><a class="btn" href="#parts-${PARTS.find(p => p.crane === cur).id}">部品を見る</a></div></div>`;
    dlg.showModal(); $('dR').onclick = () => { dlg.close(); auto = false; $('bAuto').setAttribute('aria-pressed', 'false'); reset(); }; dlg.querySelectorAll('a').forEach(a => a.onclick = () => dlg.close());
  }

  // ---------------------------------------------------------------- 分解ビューア
  const PV = new T.Scene(), po = { yaw: .7, pitch: .32, k: 1 }, CN = [['overhead', '天井'], ['ladle', 'レードル'], ['gantry', 'ガントリー'], ['unloader', 'アンローダ'], ['common', '共通部品']], built = {}; let set = null, ps = null, sel = 0, ex = .75, exNow = 0, spin = false, names = true;
  PV.environment = env; PV.add(new T.HemisphereLight('#ffffff', '#8b877c', .3)); const pl = new T.DirectionalLight('#fffaf0', 1.05); PV.add(pl, pl.target); pl.castShadow = true; pl.shadow.mapSize.set(2048, 2048); pl.shadow.bias = -.0006;
  const holder = new T.Group(); PV.add(holder);
  const apply = e => ps.forEach(p => p.mesh.position.set(p.home[0] + p.ex[0] * e, p.home[1] + p.ex[1] * e, p.home[2] + p.ex[2] * e));
  function openSet(id) {
    set = PARTS.find(s => s.id === id) || PARTS[0]; if (!built[set.id]) {
      const a = set.build(), g = a.root || new T.Group(); if (!a.root) a.forEach(p => g.add(p.mesh)); ps = a; const bx = [0, 1].map(e => { apply(e); g.updateMatrixWorld(true); const b = new T.Box3().setFromObject(g); return { b, c: b.getCenter(new T.Vector3()), r: b.getSize(new T.Vector3()).length() / 2 }; });
      apply(0); g.updateMatrixWorld(true); const own = new Map(a.map(p => [p.mesh, p]));
      a.forEach(p => { p.ms = []; const b = new T.Box3(); p.mesh.traverse(o => { if (!o.isMesh) return; let q = o; while (q && !own.has(q)) q = q.parent; if (own.get(q) !== p) return; o.userData.p = p; p.ms.push([o, o.material]); b.expandByObject(o); }); p.c = b.getCenter(new T.Vector3()); p.c.y = b.max.y; p.mesh.parent.worldToLocal(p.c).sub(p.mesh.position); /* 名前の位置は部品の回転と切り離す */ });
      built[set.id] = { a, g, bx };
    }
    const b = built[set.id]; ps = b.a; holder.clear(); holder.add(b.g); exNow = 0; po.k = 1; Object.assign(po, { yaw: .7, pitch: .32 }); const r = b.bx[1].r * 1.3, s = pl.shadow.camera; s.left = s.bottom = -r; s.right = s.top = r; s.near = .1; s.far = r * 6; s.updateProjectionMatrix(); pl.shadow.normalBias = r * .0015;
    $('pCr').innerHTML = CN.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === set.crane}" data-id="${PARTS.find(p => p.crane === k).id}">${n}</button>`).join('');
    $('pSet').innerHTML = PARTS.filter(p => p.crane === set.crane).map(p => `<button type="button" role="tab" aria-selected="${p === set}" data-id="${p.id}">${p.title}</button>`).join('');
    $('pT').textContent = (set.crane === 'common' ? '' : byId[set.crane].name + 'の') + (set.title === '全体' ? '全体構成' : set.title); $('pL').textContent = set.lead;
    $('labels').innerHTML = ps.map((p, i) => `<button type="button" data-i="${i}">${p.name}</button>`).join(''); $('pI').innerHTML = ps.map((p, i) => `<li><button type="button" data-i="${i}">${p.name}</button></li>`).join('');
    $('bSpin').hidden = !ps.some(p => p.spin); $('calc').hidden = !set.calc; if (set.calc) calcInit(set.crane); choose(0); $('parts').scrollTop = 0; $('parts').scrollTop = 0;
  }
  const hi = new Map(), hiOf = m => { if (!hi.has(m)) { const c = m.clone(); if (c.emissive) { c.color.lerp(new T.Color('#00a6c4'), .85); c.emissive.set('#006c86'); c.emissiveIntensity = .22; c.metalness *= .3; } hi.set(m, c); } return hi.get(m); };
  function choose(i) {
    sel = (i + ps.length) % ps.length; ps.forEach((p, j) => p.ms.forEach(([o, m]) => { o.material = j === sel ? hiOf(m) : m; })); const p = ps[sel];
    $('pD').innerHTML = `<h3>${p.name}</h3><p>${p.how}</p><dl><dt>点検で見るところ</dt><dd>${p.chk}</dd></dl><div class="nx"><button type="button" data-n="-1">前の部品</button><button type="button" data-n="1">次の部品</button></div>`;
    for (const b of document.querySelectorAll('#labels button')) b.classList.toggle('on', +b.dataset.i === sel); for (const b of document.querySelectorAll('#pI button')) b.toggleAttribute('aria-current', +b.dataset.i === sel);
  }
  const ray = new T.Raycaster(); function pick(e) { const r = $('gl').getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const h = ray.intersectObject(holder, true).find(h => h.object.userData.p); if (h) choose(ps.indexOf(h.object.userData.p)); }
  for (const id of ['pCr', 'pSet']) $(id).onclick = e => { const b = e.target.closest('button'); if (b) location.hash = 'parts-' + b.dataset.id; };
  for (const id of ['labels', 'pI']) $(id).onclick = e => { const b = e.target.closest('button'); if (b) choose(+b.dataset.i); }; $('pD').onclick = e => { const b = e.target.closest('button'); if (b) choose(sel + +b.dataset.n); };
  $('ex').oninput = e => { ex = e.target.value / 100; }; $('bSpin').onclick = e => { spin = !spin; e.currentTarget.setAttribute('aria-pressed', spin); }; $('bName').onclick = e => { names = !names; e.currentTarget.setAttribute('aria-pressed', names); };
  function drawParts(dt) {
    exNow += (ex - exNow) * (still ? 1 : 1 - Math.exp(-dt * 5)); apply(exNow); if (spin) ps.forEach(p => { if (p.spin) (p.mesh.userData.spinner || p.mesh).rotation.x += p.spin * dt; });
    const w = $('stage').clientWidth, h = $('stage').clientHeight, b = built[set.id].bx, r = b[0].r + (b[1].r - b[0].r) * exNow, c = wp.lerpVectors(b[0].c, b[1].c, exNow), asp = w / h, tv = Math.tan(17.5 * Math.PI / 180), cy = Math.cos(po.yaw), sy = Math.sin(po.yaw), cp = Math.cos(po.pitch), sp = Math.sin(po.pitch); let d = 0;
    for (let i = 0; i < 8; i++) { const q = a => { const k = i >> 'xyz'.indexOf(a) & 1 ? 'max' : 'min'; return b[0].b[k][a] + (b[1].b[k][a] - b[0].b[k][a]) * exNow - c[a]; }, x = q('x'), y = q('y'), z = q('z'), fw = x * sy * cp + y * sp + z * cy * cp; d = Math.max(d, fw + Math.abs(x * cy - z * sy) / (tv * asp * .97), fw + Math.abs(y * cp - (x * sy + z * cy) * sp) / (tv * .84)); } // 8隅が画面に収まる距離
    d *= .93 * po.k;
    cam.up.set(0, 1, 0); cam.fov = 35; cam.aspect = asp; cam.position.set(c.x + Math.sin(po.yaw) * Math.cos(po.pitch) * d, c.y + Math.sin(po.pitch) * d, c.z + Math.cos(po.yaw) * Math.cos(po.pitch) * d); cam.lookAt(c); cam.setViewOffset(w, h, 0, 12, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    pl.position.copy(c).add(lk.set(-.7, 1.5, 1).multiplyScalar(r * 1.6)); pl.target.position.copy(c); holder.updateMatrixWorld(true);
    const at = [], small = w < 520; document.querySelectorAll('#labels button').forEach((el, i) => { const on = i === sel; el.hidden = !(on || (names && !small && exNow > .3)); if (el.hidden) return; const M0 = ps[i].mesh; lk.copy(ps[i].c).add(M0.position); M0.parent.localToWorld(lk).project(cam); at.push({ el, w: el.offsetWidth || 80, x: (lk.x + 1) / 2 * w, y: (1 - lk.y) / 2 * h, on }); });
    at.sort((a, b) => a.y - b.y); const ok = []; for (const a of at) { a.x = clamp(a.x - a.w / 2, 4, w - a.w - 4); a.y -= 30; for (let n = 0; n < 12; n++) { const q = ok.find(o => Math.abs(o.y - a.y) < 30 && a.x < o.x + o.w + 4 && o.x < a.x + a.w + 4); if (!q) break; a.y = q.y + 31; } a.y = clamp(a.y, 2, h - 96); ok.push(a); a.el.style.transform = `translate(${a.x.toFixed(0)}px,${a.y.toFixed(0)}px)`; }
    PV.background = PV.background || new T.Color(); PV.background.set(dark() ? '#2f3230' : '#e9e6dc');
  }

  // ---------------------------------------------------------------- 計算
  const CF = [['m', 'つり荷重(つり具を含む) t'], ['v', '巻上速度 m/min'], ['e', '機械効率 %'], ['D', 'ドラム径 m'], ['i', '巻掛け倍率'], ['n', 'ロープの本数'], ['r', '電動機の回転速度 min⁻¹']], CD = { overhead: [20.6, 15, 85, .5, 2, 4, 975], ladle: [338, 15, 85, 1.6, 4, 16, 590], gantry: [50.6, 75, 88, 1.1, 2, 8, 1000], unloader: [36, 120, 88, 1.2, 1, 4, 735] }, cv = {};
  function calcInit(k) { cv.k = k; cv[k] = cv[k] || [...CD[k]]; $('cIn').innerHTML = CF.map(([id, n], i) => `<label for="c-${id}">${n}<input id="c-${id}" type="number" inputmode="decimal" min="0" step="any" value="${cv[k][i]}"></label>`).join(''); calc(); }
  const nf = (v, d = 0) => v.toLocaleString('ja-JP', { maximumFractionDigits: d, minimumFractionDigits: d });
  function calc() {
    const a = cv[cv.k], [m, v, e, D, i, n, r] = a; if (a.some(x => !(x > 0)) || e > 100) { $('cOut').innerHTML = '<p>すべての欄に0より大きい数を入れてください(効率は100%まで)。</p>'; return; }
    const Wt = m * 9.80665, vs = v / 60, P = Wt * vs / (e / 100), nd = v * i / (Math.PI * D), Tm = P * 1000 / (2 * Math.PI * r / 60), F = Wt / n;
    $('cOut').innerHTML = [['電動機の所要出力', nf(P, P < 100 ? 1 : 0) + ' kW', `P = W·v/η = ${nf(Wt, 0)} kN × ${nf(vs, 3)} m/s ÷ ${nf(e / 100, 2)}`], ['巻下げで戻る電力(概算)', nf(Wt * vs * e / 100, P < 100 ? 1 : 0) + ' kW', '同じ速度で下ろすとき。W·v·η'], ['ドラムの回転速度', nf(nd, 1) + ' min⁻¹', '巻上速度 × 倍率 ÷(π × ドラム径)'], ['減速比', nf(r / nd, 1), '電動機の回転速度 ÷ ドラムの回転速度'], ['電動機のトルク', nf(Tm, 0) + ' N·m', 'T = P/ω。起動と加速の余裕は含みません'], ['ブレーキに必要なトルク', nf(Wt * vs * 1e3 / (2 * Math.PI * r / 60) * 1.5, 0) + ' N·m 以上', '定格荷重によるトルクの1.5倍。効率による減少は見込まず、安全側'], ['ロープ1本の張力', nf(F, 0) + ' kN', `安全率 5.0 なら、切断荷重 ${nf(F * 5, 0)} kN 以上のロープが必要`]].map(([k, v, s]) => `<div><span>${k}</span><b>${v}</b><small>${s}</small></div>`).join('');
  }
  $('cIn').oninput = e => { const i = CF.findIndex(c => 'c-' + c[0] === e.target.id); cv[cv.k][i] = e.target.valueAsNumber; calc(); }; $('calc').onsubmit = e => e.preventDefault();

  // ---------------------------------------------------------------- 画面の切り替え
  $('pick').innerHTML = L.map(d => `<button type="button" role="radio" data-id="${d.id}"><b>${d.name}</b><em>${d.plateText}</em><span>${d.tag}</span></button>`).join('');
  $('pick').onclick = e => { const b = e.target.closest('button'); if (!b) return; load(b.dataset.id); S.auto = auto = true; links(); };
  function links() { for (const b of $('pick').children) b.setAttribute('aria-checked', b.dataset.id === cur); const p = 'parts-' + PARTS.find(s => s.crane === cur).id; $('goDrive').href = $('navDrive').href = '#drive-' + cur; $('goParts').href = $('navParts').href = '#' + p; $('goGuide').href = $('navGuide').href = '#guide-' + cur; }
  // 解説: 上の3Dはお手本運転、下に記事
  const MAIN = document.querySelector('main'); let penL = 10, penT = 0;
  function openGuide() {
    const d = byId[cur]; $('gTabs').innerHTML = L.map(x => `<a href="#guide-${x.id}"${x === d ? ' aria-current="page"' : ''}>${x.name}</a>`).join(''); $('gBody').innerHTML = GUIDE.html(d, L[(L.indexOf(d) + 1) % 4], PARTS.find(p => p.crane === cur).id); MAIN.scrollTop = 0; const on = $('gTabs').querySelector('[aria-current]'); $('gTabs').scrollLeft = on.offsetLeft - ($('gTabs').clientWidth - on.offsetWidth) / 2;
    const set = () => { penL = +$('penR').value; $('penV').textContent = penL + ' m'; $('penT').textContent = (2 * Math.PI * Math.sqrt(penL / 9.81)).toFixed(1) + ' 秒'; const y = 30 + penL * 3; $('penL').setAttribute('d', `M0 0V${y}`); $('penB').setAttribute('transform', `translate(0 ${y})`); }; $('penR').oninput = set; set();
  }
  $('gBody').onclick = e => { const b = e.target.closest('[data-to]'); if (b) $(b.dataset.to).scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); };
  function route() {
    const h = location.hash.slice(1), m = h.match(/^(drive|parts|guide)-(.+)$/); const v = m && (m[1] === 'parts' ? PARTS.some(p => p.id === m[2]) : byId[m[2]]) ? m[1] : 'home'; view = v; document.body.dataset.view = v; if (dlg.open) dlg.close();
    $('navDrive').toggleAttribute('aria-current', v === 'drive'); $('navParts').toggleAttribute('aria-current', v === 'parts'); $('navGuide').toggleAttribute('aria-current', v === 'guide');
    if (v === 'drive') { auto = false; speed = 1; $('bSpd').textContent = '速さ ×1'; $('bAuto').setAttribute('aria-pressed', 'false'); load(m[2]); camMode = 0; $('bCam').textContent = '視点: 追従'; $('bStop').classList.remove('on'); $('bStop').textContent = '非常停止'; toast(byId[cur].mission); lastMsg = performance.now() + 2500; }
    else if (v === 'parts') { openSet(m[2]); if (set.crane !== 'common') cur = set.crane; } else if (v === 'guide') { auto = true; load(m[2]); S.auto = true; openGuide(); } else { auto = true; load(cur); S.auto = true; }
    links(); $('loading').hidden = true;
  }
  addEventListener('hashchange', route);

  // ---------------------------------------------------------------- ループ
  let last = 0, pn = { x: 0, z: 0, y: 0, aux: 0 };
  function sim(dt) {
    const n = auto ? pn : { x: NOTCH[Math.abs(lev.x)] * Math.sign(lev.x), z: -NOTCH[Math.abs(lev.z)] * Math.sign(lev.z), y: NOTCH[Math.abs(lev.y)] * Math.sign(lev.y), aux: NOTCH[Math.abs(lev.aux)] * Math.sign(lev.aux) };
    acc += dt; let k = 0; while (acc >= 1 / 120 && k < 60) { if (auto && k % 4 === 0) pn = S.pilot(); S.step(1 / 120, auto ? pn : n); acc -= 1 / 120; k++; } if (k === 60) acc = 0;
    if (S.bump) { shake = Math.max(.3, S.bump); S.bump = 0; }
  }
  // 当たった所の印と、判定に使っている枠
  const mkH = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, depthTest: false })); mkH.renderOrder = 9;
  const NB = 260, fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(new Float32Array(NB * 72), 3)); fg.setAttribute('color', new T.BufferAttribute(new Float32Array(NB * 72), 3)); const fr = new T.LineSegments(fg, new T.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: .9 })); fr.frustumCulled = false; fr.renderOrder = 8; let frames = false;
  $('bBox').onclick = e => { frames = !frames; e.currentTarget.setAttribute('aria-pressed', frames); if (frames) toast('判定の枠: 青がつり具と荷、赤が当たる物です'); e.currentTarget.blur(); };
  const ED = [0, 1, 1, 3, 3, 2, 2, 0, 4, 5, 5, 7, 7, 6, 6, 4, 0, 4, 1, 5, 2, 6, 3, 7];
  function hitView() {
    const h = S.hitAt, on = view === 'drive' && h && S.clock - h.t < .9; if (mkH.parent !== W.scene) W.scene.add(mkH, fr); mkH.visible = !!on; if (on) { const a = (S.clock - h.t) / .9; mkH.position.set(h.x, h.y, h.z); mkH.scale.setScalar(cam.position.distanceTo(mkH.position) * (.012 + .02 * a)); mkH.material.opacity = 1 - a; }
    fr.visible = frames && view === 'drive' && !!S.shapes; if (!fr.visible) return; const p = fg.attributes.position.array, c = fg.attributes.color.array, P = S.P, R0 = byId[cur].wind ? 34 : 60; let n = 0;
    const put1 = (x0, x1, y0, y1, z0, z1, col) => { if (n >= NB) return; for (let i = 0; i < 24; i++) { const k = ED[i], o = (n * 24 + i) * 3; p[o] = k & 1 ? x1 : x0; p[o + 1] = k & 2 ? y1 : y0; p[o + 2] = k & 4 ? z1 : z0; c.set(col, o); } n++; };
    for (const s of S.shapes) { const x = P.x + (s.cx || 0), z = P.z + (s.cz || 0); put1(x - s.hw, x + s.hw, P.y + s.y0, P.y + s.y1, z - s.hd, z + s.hd, [0, .45, 1]); }
    for (const o of S.solids) if (o.n !== '床' && o.x0 < P.x + R0 && o.x1 > P.x - R0 && o.z0 < P.z + R0 && o.z1 > P.z - R0) put1(o.x0, o.x1, Math.max(o.y0, -7), o.top, Math.max(o.z0, P.z - 40), Math.min(o.z1, P.z + 40), [1, .12, .05]);
    fg.setDrawRange(0, n * 24); fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = true;
  }
  function frame(now, render = true) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (view === 'guide') { penT += dt; $('penG').setAttribute('transform', `translate(110 20) rotate(${still ? 14 : (14 * Math.cos(penT * Math.sqrt(9.81 / penL))).toFixed(2)})`); if (MAIN.scrollTop > $('stage').offsetHeight) return; } const st = $('gl'), w = st.clientWidth, h = st.clientHeight, pr = Math.min(devicePixelRatio || 1, 2);
    if (R.domElement.width !== Math.floor(w * pr) || R.domElement.height !== Math.floor(h * pr)) { R.setPixelRatio(pr); R.setSize(w, h, false); }
    R.toneMappingExposure = view === 'parts' ? .92 : 1.2; if (view === 'parts') { drawParts(dt); if (render) R.render(PV, cam); return; }
    keys(); if (!dlg.open) sim(dt * (view === 'home' || view === 'guide' ? 1.5 : speed)); W.draw(S, dt); const g = byId[cur].goal(S); W.mk.visible = !!g && view === 'drive'; if (g) { W.mk.position.set(g.x, g.floor + .06, g.z); }
    camera(dt); hitView(); if (view === 'drive') { knobs(pn); if (now - hudT > 80) { hudT = now; drawHud(); } }
    if (sound) { const v = Math.abs(S.x.v / byId[cur].x.v) + Math.abs(S.z.v / byId[cur].z.v), y = Math.abs(S.y.v / byId[cur].y.v), t = sound.c.currentTime; sound.g.gain.setTargetAtTime(view === 'drive' ? Math.min(.07, (v + y) * .05) : 0, t, .1); sound.o.frequency.setTargetAtTime(45 + y * 90, t, .1); sound.p.frequency.setTargetAtTime(60 + v * 110, t, .1); }
    if (render) R.render(W.scene, cam);
  }
  window.CR = { frame, get S() { return S; }, sim, get view() { return view; }, set auto(v) { auto = v; S.auto = v; }, po, orb, stop: false };
  (document.fonts ? document.fonts.load('800 40px "M PLUS 1p"', '定格荷重').catch(() => { }) : Promise.resolve()).then(() => 0); // 銘板の字体を先に読む
  const start = d => { if (d && d.cv) Object.assign(cv, d.cv); setTimeout(() => { route(); const loop = t => { if (!window.CR.stop) frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }, 30); };
  window.claude?.hot?.snapshot?.(() => ({ cv })); if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
}
