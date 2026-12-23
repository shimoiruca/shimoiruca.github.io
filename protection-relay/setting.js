/* 整定と特性: 契約電力とCT比から、過電流継電器の整定値の候補を計算してグラフへ反映する */
(() => {
const $ = s => document.querySelector(s), TAP = [3, 3.5, 4, 4.5, 5, 6], INST = [10, 15, 20, 25, 30, 40, 50, 60, 80], CT = [10, 15, 20, 30, 40, 50, 75, 100, 150, 200];
const near = (l, v, a, b) => l.filter(x => x >= a - 1e-9 && x <= b + 1e-9).sort((x, y) => Math.abs(x - v) - Math.abs(y - v))[0], f = v => v.toFixed(v < 10 ? 2 : 1);
function calc(kw = +$('#kw').value, pf = +$('#kpf').value, ct = +$('#kct').value) { const I = kw / (Math.sqrt(3) * 6.6 * pf), i = I * 5 / ct; return { I, i, ct, tap: near(TAP, i * 1.35, i * 1.1, i * 1.5), inst: near(INST, i * 10, i * 5, i * 15) }; }
function draw() {
  const c = calc(), fit = CT.filter(x => { const q = calc(undefined, undefined, x); return q.tap && q.inst && q.i <= 5; })[0]; $('#kwo').textContent = $('#kw').value + 'kW';
  $('#kr').innerHTML = `<tbody><tr><td>負荷電流（高圧側）</td><td><b>${f(c.I)}A</b></td><td>契約電力 ÷（√3 × 6.6kV × 力率）</td></tr><tr><td>CT2次側の電流</td><td><b>${f(c.i)}A</b></td><td>負荷電流 × 5 ÷ ${c.ct}</td></tr><tr><td>限時電流の範囲</td><td><b>${f(c.i * 1.1)}〜${f(c.i * 1.5)}A</b></td><td>2次側の電流の110〜150%</td></tr><tr><td>瞬時電流の範囲</td><td><b>${f(c.i * 5)}〜${f(c.i * 15)}A</b></td><td>2次側の電流の500〜1,500%</td></tr></tbody>`;
  const ok = c.tap && c.inst && c.i <= 5; $('#km').innerHTML = ok ? `<b>候補：限時 ${c.tap}A、瞬時 ${c.inst}A</b><br>負荷電流の${Math.round(c.tap / c.i * 100)}%と${Math.round(c.inst / c.i * 100).toLocaleString()}%に当たります。` : c.i > 5 ? `<b>CT比が小さすぎます。</b><br>2次側の電流がCTの定格5Aを超えます。${fit ? `${fit}/5A以上を選んでください。` : ''}` : `<b>このCT比では合うタップがありません。</b><br>2次側の電流が小さすぎて、最小のタップ3Aでも負荷電流の${Math.round(3 / c.i * 100)}%になり、過負荷を見逃します。${fit ? `${fit}/5Aなら合わせられます。` : ''}`;
  $('#kap').disabled = !ok; return c;
}
$('#kct').innerHTML = CT.map(c => `<option value="${c}"${c === 30 ? ' selected' : ''}>${c}/5A</option>`).join('');
$('#kbox').addEventListener('input', e => { e.stopPropagation(); draw(); });
$('#kap').onclick = () => { const c = draw(); $('#ot').value = c.tap; $('#os').value = c.inst; window.OCLOAD = c.i; Snd.play('beep'); $('#oc').dispatchEvent(new Event('input')); $('#ocsvg').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
draw(); window.SetCalc = { calc };
})();
