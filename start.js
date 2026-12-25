'use strict';
KRESLI.doma = () => {
  const h = new Date().getHours(), chybi = st.p.filter(x => !x[1]).map(x => x[0]);
  $('d-ahoj').textContent = h < 4 || h >= 18 ? 'Dobrý večer' : h < 9 ? 'Dobré ráno' : h < 12 ? 'Dobré dopoledne' : 'Dobré odpoledne';
  $('d-den').textContent = velke1(new Date().toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' }));
  $('d-n').textContent = chybi.length ? pocet(chybi.length, 'věc', 'věci', 'věcí') : 'Nic nechybí';
  $('d-np').textContent = chybi.length ? chybi.slice(0, 4).join(', ') + (chybi.length > 4 ? ' a ' + (chybi.length - 4) + ' další' + (chybi.length > 8 ? 'ch' : '') : '') : 'Napiš, co dochází.';
  const S = $('d-s'); S.textContent = '';
  if (!st.s.length) S.append(el('span', 'Balení, úkoly před odjezdem a cokoli k\u00a0odškrtání.', 'pr'));
  const hotove = st.s.filter(l => !rozdelany(l)).length, radka = (e, cin) => { const b = el('button', null, 'tl'); b.append(e); b.onclick = cin; S.append(b); };
  for (const l of st.s) if (rozdelany(l)) radka(postupRadek(l), () => jdi('seznam', l.i));
  if (hotove) radka(el('span', 'Ostatní, ' + pocet(hotove, 'hotový', 'hotové', 'hotových'), 'pr'), () => jdi('seznamy'));
  const F = $('d-f2'), v = vsechnyFotky(); F.textContent = '';
  if (v.some(x => x[2])) { const g = el('span', null, 'mini'); for (const x of v.filter(x => x[2]).slice(0, 3)) { const i = el('img'); i.src = src(x[2]); i.alt = ''; g.append(i); } F.append(g); }
  else F.append(el('span', 'Vyber, uprav a pošli fotku na stěnu.', 'pr'));
  $('d-m').textContent = nejde() || (st.kdy ? '' : 'Načítám…');
};
$('d-f').onsubmit = e => { e.preventDefault(); const v = veci($('d-t').value, 50); $('d-t').value = ''; if (!v.length) return $('d-t').focus(); koupit(v); if ($('toast').hidden) hlas('Přidáno: ' + v.join(', ') + '.'); $('d-t').blur(); };
document.querySelectorAll('[data-jdi]').forEach(b => b.onclick = () => jdi(b.dataset.jdi));
document.querySelectorAll('[data-zpet]').forEach(b => b.onclick = zpet);
if (ok) {
  $('app').hidden = false;
  let v = adresa().get('a') || 'doma', x = adresa().get('i') || '';
  const n = ulozeno('kde');  // mobil appku na pozadí zavírá, do deseti minut se vrátí tam, kde byla
  if (v === 'doma' && n && Date.now() - n.t < 600000 && n.v !== 'doma') { history.replaceState({ h: 0 }, '', odkaz('doma')); hloubka = 1; v = n.v === 'uprava' ? 'fotky' : n.v; x = n.x; history.pushState({ h: 1 }, '', odkaz(v, x)); }
  else history.replaceState({ h: 0 }, '', odkaz(v, x));
  ukaz(v, x);
  nactiFronty().then(() => { kresli(); sync(); });
  // Google dovolí jen omezený počet dotazů za den. Když se appky nikdo nedotkne, ptá se čím dál méně.
  let dotek = Date.now(), dotaz = 0;
  for (const u of ['pointerdown', 'keydown', 'focus']) addEventListener(u, () => { const stal = Date.now() - dotek > 120000; dotek = Date.now(); if (stal) { dotaz = dotek; sync(); } }, true);
  setInterval(() => { const klid = Date.now() - dotek, kazdych = klid < 120000 ? 15000 : klid < 1800000 ? 60000 : 300000; if (!document.hidden && Date.now() - dotaz >= kazdych - 500) { dotaz = Date.now(); sync(); } }, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { dotek = Date.now(); sync(); } else ulozeno('kde', { v: kde, x: ktery, t: Date.now() }); });
  addEventListener('online', sync);
  addEventListener('popstate', e => {
    const a = adresa(); if (a.get('s') !== id || a.get('k') !== key) return location.reload();  // jiný odkaz z QR kódu
    if ($('dlg').open) $('dlg').close();
    hloubka = (e.state && e.state.h) || 0; ukaz(a.get('a') || 'doma', a.get('i') || '');
  });
} else { $('no').hidden = false; addEventListener('hashchange', () => location.reload()); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
