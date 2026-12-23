/* 日付と時刻、来訪者番号、同期発電機サイトへのリンク */
(() => {
const live = /\.github\.io$/.test(location.hostname), KEY = 'relay-visitor', URL_ = 'https://abacus.jasoncameron.dev/hit/shimoiruca-protection-relay/visitors';
const el = document.createElement('p'); el.id = 'st'; el.innerHTML = '<time></time><span hidden></span>'; const [tm, no] = el.children, p2 = n => String(n).padStart(2, '0');
const tick = () => { const d = new Date(), t = `${d.getMonth() + 1}月${d.getDate()}日（${'日月火水木金土'[d.getDay()]}） ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; if (tm.textContent !== t) tm.textContent = t; };
/* 表示中のページの見出しの右、ホームではボタンの下に置く */
const place = () => { const h = document.querySelector('#home'); if (!h.hidden) h.querySelector('.hb').after(el); else [...document.querySelectorAll('.bar[data-code]')].find(b => b.getClientRects().length)?.append(el); };
addEventListener('hashchange', place); place(); tick(); setInterval(tick, 1000);
/* 来訪者番号は、GitHubで公開したページだけで、ブラウザごとに1回だけ数える（外部の無料カウンター Abacus） */
const show = n => { no.hidden = false; no.innerHTML = `あなたは <b>${n.toLocaleString('ja-JP')}</b> 人目の来訪者です`; };
if (live) { let n = 0; try { n = +localStorage.getItem(KEY) || 0; } catch {} const get = (k = 0) => fetch(URL_, { cache: 'no-store' }).then(r => r.ok ? r.json() : Promise.reject()).then(j => { const v = +j.value; if (!(v > 0)) throw 0; try { localStorage.setItem(KEY, v); } catch {} show(v); }).catch(() => { if (k < 3) setTimeout(() => get(k + 1), 3000 * (k + 1)); }); n ? show(n) : get(); }
else document.addEventListener('click', e => { const a = e.target.closest('a[data-ex]'); if (a) { a.target = '_blank'; a.rel = 'noopener'; } }, true);
})();
