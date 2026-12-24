/* 学ぶ順番: 3つのコースと、見たページの印 */
(() => {
const $ = s => document.querySelector(s), K = 'relay-seen', KC = 'relay-course';
const C = [
  { n: 'はじめて', w: '電気の図に慣れていない人向け。リレー1個の中身から、保護のしくみまで進みます。', p: [['hinge', '制御リレーの中身', 'コイルと接点、a接点とb接点の違い'], ['sequence', '排水ポンプのシーケンス', '自己保持と、過負荷で止まるしくみ'], ['ac', '交流制御', '電磁接触器でモータを動かす'], ['dc', '直流制御', '遮断器を電気で入・切する'], ['ocr', '過電流リレー', '電流を見張るリレーの中身'], ['system', '事故を起こす', '電力系統で、どこが切れるかを見る'], ['design', '自分で組む', '課題1で、短絡を切る回路を作る'], ['quiz', '確認問題', '覚えたことを確かめる']] },
  { n: '電験の勉強', w: '試験によく出る計算と特性を中心に、理由まで分かるように進みます。', p: [['ctvt', 'CTとVTの注意', '2次側を開放・短絡してはいけない理由'], ['zct', '零相変流器', '地絡電流だけを取り出すしくみ'], ['dgr', '地絡方向リレー', 'もらい事故を防ぐ考え方'], ['curves', '整定と特性', '限時特性と整定値の計算'], ['coord', '保護協調の練習', '上位と下位の時間差をつける'], ['diff', '比率差動87', '外部事故と内部事故の見分け方'], ['genprot', '発電機の保護', '界磁喪失、逆相、逆電力など'], ['reclose', '停電と再閉路', '落雷の後に自動で戻るしくみ'], ['stardelta', 'スターデルタ始動', '始動電流と始動トルク'], ['words', '用語と器具番号', '番号と略号を見直す'], ['quiz', '確認問題', '覚えたことを確かめる']] },
  { n: '現場の点検', w: '図面を読み、安全に操作し、故障の原因を探す力をつけます。', p: [['words', '用語と器具番号', '図面の番号を読めるようにする'], ['dsorder', '遮断器と断路器の順序', '停電と送電の手順、生切りの危険'], ['test', '試験・点検', 'リレー試験と日常点検の手順'], ['alarm', '警報回路', '重故障と軽故障の知らせ方'], ['lockout', '86と主機停止', '一度に止めて、入れさせない'], ['antipump', 'ポンピング防止', '投入と引外しの繰り返しを防ぐ'], ['trouble', '故障探索（交流）', 'テスターで原因を突き止める'], ['trouble-dc', '故障探索（直流）', '遮断器が動かない原因を探す'], ['ctq', '87のCT回路', '極性のまちがいや断線を見つける'], ['design', '自分で組む', '課題8・11で、断線しても安全な回路を作る']] }
];
let seen = {}, cur = 0, on = false; try { const q = JSON.parse(localStorage.getItem(K)); if (q && typeof q === 'object') seen = q; const c = JSON.parse(localStorage.getItem(KC)); if (c && C[c.i]) { cur = c.i; on = !!c.on; } } catch {}
const save = () => { try { localStorage.setItem(K, JSON.stringify(seen)); localStorage.setItem(KC, JSON.stringify({ i: cur, on })); } catch {} };
const num = i => C[i].p.filter(([h]) => seen[h]).length, page = () => (location.hash.slice(1) || 'home').split('=')[0];
function draw() {
  const c = C[cur], nx = c.p.find(([h]) => !seen[h]); $('#crt').innerHTML = C.map((q, i) => `<button data-c="${i}" aria-pressed="${i === cur}">${q.n}<small>${num(i)} / ${q.p.length}</small></button>`).join('').replace(/(\d+) \/ (\d+)/g, '$2ページ中$1'); $('#crw').textContent = c.w;
  $('#crl').innerHTML = c.p.map(([h, n, w]) => `<li class="${seen[h] ? 'sn' : ''} ${nx && nx[0] === h ? 'nx' : ''}"><a href="#${h}" data-go="1"><b>${n}</b><span>${w}</span><i>${seen[h] ? '見ました' : nx && nx[0] === h ? '次はここ' : ''}</i></a></li>`).join('');
  $('#cre').textContent = nx ? '' : 'このコースのページを全部見ました。確認問題や「自分で組む」で力を試してください。';
  const h = page(), k = c.p.findIndex(q => q[0] === h), b = $('#crb'); b.hidden = !on || k < 0; if (!b.hidden) { const a = c.p[k + 1]; b.innerHTML = `<span><b>${c.n}</b>　${c.p.length}ページ中${k + 1}ページ目</span>${a ? `<a href="#${a[0]}">次へ：${a[1]}</a>` : '<a href="#home">コースの一覧へ</a>'}<button data-q="1">コースを終える</button>`; }
}
const visit = () => { const h = page(); if (C.some(c => c.p.some(q => q[0] === h)) && !seen[h]) { seen[h] = 1; save(); } draw(); };
$('#crt').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { cur = +b.dataset.c; on = false; save(); draw(); } }; $('#crl').onclick = e => { if (e.target.closest('[data-go]')) { on = true; save(); } };
$('#crb').onclick = e => { if (e.target.dataset.q) { on = false; save(); draw(); } }; $('#crx').onclick = () => { seen = {}; on = false; save(); draw(); };
addEventListener('hashchange', visit); visit(); window.Course = { C };
})();
