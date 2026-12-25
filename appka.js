'use strict';
// Základ appky: paměť mobilu, srovnávání s Google skriptem, přechody mezi obrazovkami.
const $ = i => document.getElementById(i);
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
const IK = {
  kosik: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5H5l2.6 11.6h11.2L21 7.2H6"/>',
  seznam: '<path d="m3.5 6.5 1.6 1.6L8 5M3.5 16.5l1.6 1.6L8 15M12 7h8.5M12 17h8.5"/>',
  fotka: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.6" cy="9.8" r="1.6"/><path d="m3.5 17 5-4.4 3.6 3 3.4-3.6 5.3 5"/>',
  zpet: '<path d="M15 5l-7 7 7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', hotovo: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  tecky: '<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></g>',
  posuvniky: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  otocit: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5L20 9M20 4v5h-5"/>', zrcadlo: '<path d="M12 3.5v17M8.5 7 3 17h5.500zM15.500 7 21 17h-5.500z"/>',
  kouzlo: '<path d="m4 20 10.500-10.500M16 3v4M14 5h4M19.500 10.500v3M18 12h3M8 4v3M6.500 5.500h3"/>', vratit: '<path d="M4 9h10a5.500 5.500 0 0 1 0 11H8M4 9l4.500-4.500M4 9l4.500 4.500"/>',
  nahoru: '<path d="M12 19V5M6 11l6-6 6 6"/>', dolu: '<path d="M12 5v14M6 13l6 6 6-6"/>',
};
const ik = n => { const e = el('i'); e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + IK[n] + '</svg>'; return e; };
document.querySelectorAll('[data-ik]').forEach(e => e.replaceWith(ik(e.dataset.ik)));

const ulozeno = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
const mala = t => t.toLowerCase();
const uklid = (t, n) => t.replace(/[\u0000-\u001f|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const velke1 = t => t ? t[0].toUpperCase() + t.slice(1) : t;
const veci = (t, n) => t.split(/[,;\n]/).map(x => velke1(uklid(x, n))).filter(Boolean);
const pocet = (n, a, b, c) => n + ' ' + (n === 1 ? a : n > 1 && n < 5 ? b : c);
const noveId = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0');

// Adresa skriptu a klíč jsou jen v odkazu za mřížkou, na GitHub se neposílají.
const adresa = () => new URLSearchParams(location.hash.slice(1));
let id = adresa().get('s'), key = adresa().get('k');
if (id && key) ulozeno('odkaz', { id, key }); else { const o = ulozeno('odkaz'); if (o) { id = o.id; key = o.key; } }
const ok = /^[\w-]{20,200}$/.test(id || '') && /^\w{12}$/.test(key || '');

// p nákup, c často, q neodeslané změny nákupu, k kam co patří, r pořadí oddělení
// s seznamy, sq neodeslané změny seznamů, f fotky na panelu, t jejich náhledy
let st = ulozeno('stav');
if (!st || st.key !== key) st = { key, p: [], c: [], q: [] };  // jiný panel nesmí zdědit starý seznam
st = Object.assign({ k: {}, r: '', s: [], sq: [], f: [], t: {}, stary: false, kdy: 0 }, st);
const uloz = () => ulozeno('stav', st);

let chyba = '', bezi = false, znovu = false;
const nejde = () => chyba === 'klic' ? 'Tenhle odkaz už neplatí. Načti znovu kód z panelu.' : chyba === 'stary' ? 'Google skript je starý. Vyměň ho za ten z nastavení panelu.'
  : chyba ? (st.q.length || st.sq.length ? 'Internet teď nejde. Změny pošlu, jakmile to půjde.' : 'Bez spojení, data nemusí být aktuální.') : '';
async function posli(telo, cekat) {
  const a = new AbortController, w = setTimeout(() => a.abort(), cekat || 25000);
  try { const r = await fetch('https://script.google.com/macros/s/' + id + '/exec', { method: 'POST', body: JSON.stringify(Object.assign({ nakup: key }, telo)), credentials: 'omit', signal: a.signal }); return await r.json(); }
  finally { clearTimeout(w); }
}
async function sync() {
  if (!ok) return;
  if (bezi) { znovu = true; return; }
  bezi = true; znovu = false;
  const n = Math.min(st.q.length, 300), m = Math.min(st.sq.length, 300);
  try {
    const d = await posli({ ops: st.q.slice(0, n), seznamy: st.sq.slice(0, m), fotky: 1, nahledy: st.f.map(x => x[0]).filter(i => !st.t[i]).slice(0, 6) });
    if (d.err) chyba = d.err === 'klic' ? 'klic' : d.err === 'token' ? 'stary' : 'jine';
    else {
      chyba = ''; st.kdy = Date.now();
      st.p = d.p; st.c = d.c; st.r = d.r || ''; st.k = d.k || {}; st.q = st.q.slice(n); st.q.forEach(zmenNakup);
      st.stary = !Array.isArray(d.s);
      if (!st.stary) {
        st.s = d.s; st.sq = st.sq.slice(m); st.sq.forEach(o => zmenSeznam(st.s, o));
        st.f = d.f || []; Object.assign(st.t, d.t || {});
        for (const i of Object.keys(st.t)) if (!st.f.some(x => x[0] === i)) delete st.t[i];
      }
      uloz();
    }
  } catch (e) { chyba = 'sit'; }
  bezi = false; kresli();
  if (!chyba) { if (znovu || st.q.length || (!st.stary && st.sq.length)) sync(); posliFotky(); }
}

// Obrazovky. Část adresy a= říká, kde člověk je, takže funguje i tlačítko zpět v mobilu.
const RODIC = { nakup: 'doma', seznamy: 'doma', fotky: 'doma', seznam: 'doma', uprava: 'fotky' };
const NAZEV = { doma: 'Doma', nakup: 'Nákup', seznamy: 'Seznamy', fotky: 'Fotky na panel', seznam: 'Seznam', uprava: 'Úprava fotky' };
const KRESLI = {};
let kde = 'doma', ktery = '';
const odkaz = (v, x) => '#s=' + id + '&k=' + key + (v === 'doma' ? '' : '&a=' + v + (x ? '&i=' + x : ''));
function ukaz(v, x) {
  if (!RODIC[v]) v = 'doma';
  if (v === 'seznam' && !st.s.some(l => l.i === x)) v = 'seznamy';
  if (v === 'uprava' && !maFotku()) v = 'fotky';
  const jina = v !== kde || (x || '') !== ktery;
  kde = v; ktery = v === 'seznam' ? x : '';
  document.querySelectorAll('.v').forEach(e => e.hidden = e.id !== 'v-' + v);
  document.title = NAZEV[v];
  document.querySelector('meta[name=apple-mobile-web-app-title]').content = NAZEV[v];
  ulozeno('kde', { v: kde, x: ktery, t: Date.now() });
  kresli();
  if (jina) scrollTo(0, 0);
}
let hloubka = 0;  // kolik kroků vpřed appka udělala, aby zpět nevyskočilo ven
function jdi(v, x) { history.pushState({ h: ++hloubka }, '', odkaz(v, x)); ukaz(v, x); }
// Přepnutí mezi záložkami seznamů. Zpět z nich pak vede rovnou tam, odkud člověk přišel.
function prepni(v, x) { history.replaceState(history.state, '', odkaz(v, x)); ukaz(v, x); }
function zpet() {
  if (history.state && history.state.h > 0) return history.back();
  history.replaceState({ h: 0 }, '', odkaz(RODIC[kde] || 'doma')); ukaz(RODIC[kde] || 'doma');
}
function kresli() { KRESLI[kde](); zalozky(); }

// Krátká zpráva dole, případně s možností vrátit.
let tm;
function hlas(t, cin, akce) {
  clearTimeout(tm); const e = $('toast'); e.children[0].textContent = t; e.children[1].textContent = cin || ''; e.children[1].hidden = !cin;
  e.children[1].onclick = () => { e.hidden = true; akce(); }; e.hidden = false; tm = setTimeout(() => e.hidden = true, cin ? 7000 : 3500);
}
// Okénko. `stavba` naplní formulář, `potvrd` se zavolá po hlavním tlačítku.
function okno(nadpis, stavba, potvrd) {
  const d = $('dlg'), f = $('dlg-f'); f.textContent = ''; f.append(el('h2', nadpis)); d.setAttribute('aria-label', nadpis);
  stavba(f, () => d.close());
  f.onsubmit = e => { e.preventDefault(); if (!potvrd || potvrd() !== false) d.close(); };
  d.showModal();
}
$('dlg').onclick = e => { if (e.target === $('dlg')) $('dlg').close(); };
const tlac = (t, cin, plne) => { const b = el('button', t, 'siroke' + (plne ? ' plne' : '')); b.type = cin ? 'button' : 'submit'; if (cin) b.onclick = cin; return b; };
const pole = (popis, v, max) => { const l = el('label', popis), i = el('input'); i.value = v || ''; i.maxLength = max; i.autocomplete = 'off'; l.append(i); return [l, i]; };
// Řádek k odškrtnutí, stejný v nákupu i v seznamech.
function radek(text, done, cin) { const l = el('li'), b = el('button', null, 'od'), i = ik('hotovo'); b.setAttribute('aria-pressed', !!done); b.append(i, el('span', text)); b.onclick = cin; l.append(b); return l; }
