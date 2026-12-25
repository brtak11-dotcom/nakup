'use strict';
// Seznam: { i: id, n: název, v: [[id věci, text, hotovo, skupina], ...] }
// Změny chodí po jedné a stejně je počítá i Google skript:
// ['n', seznam, název] založit nebo přejmenovat, ['z', seznam] smazat, ['+', seznam, věc, text, skupina] přidat,
// ['e', seznam, věc, text, skupina] upravit, ['x' / 'o' / '-', seznam, věc] hotovo / zase ne / pryč, ['0', seznam] všechno odznačit.
const bajtu = v => new TextEncoder().encode(JSON.stringify(v)).length;
function zmenSeznam(S, [a, l, i, t, g]) {
  const k = S.findIndex(x => x.i === l);
  if (a === 'n') { if (k >= 0) S[k].n = i; else if (S.length < 25) S.unshift({ i: l, n: i, v: [] }); return; }
  if (k < 0) return;
  const v = S[k].v, j = v.findIndex(x => x[0] === i);
  if (a === 'z') S.splice(k, 1);
  else if (a === '0') v.forEach(x => x[2] = 0);
  else if (a === '+') { if (j < 0 && bajtu(v) + bajtu([i, t, 0, g]) < 8400) v.push([i, t, 0, g || '']); }
  else if (j < 0) return;
  else if (a === 'x') v[j][2] = 1; else if (a === 'o') v[j][2] = 0; else if (a === '-') v.splice(j, 1);
  else if (a === 'e' && bajtu(v) + bajtu([t, g]) < 8800) { v[j][1] = t; v[j][3] = g || ''; }
}
function zmen(...ops) { for (const o of ops) { zmenSeznam(st.s, o); st.sq.push(o); } uloz(); kresli(); sync(); }

const SABLONY = {
  'Prázdný': {},
  'Na hory': {
    'Vybavení': 'Lyže nebo snowboard,Hůlky,Lyžáky,Helma,Brýle,Skipas',
    'Oblečení': 'Lyžařská bunda,Lyžařské kalhoty,Termoprádlo,Mikina,Teplé ponožky,Spodní prádlo,Rukavice,Čepice,Nákrčník,Zimní boty,Oblečení na večer,Pyžamo,Plavky',
    'Koupelna': 'Zubní kartáček a pasta,Sprchový gel,Ručník,Krém na obličej,Balzám na rty,Opalovací krém,Léky a náplasti',
    'Doklady a elektronika': 'Občanky,Kartičky pojišťovny,Peníze a karty,Nabíječky,Sluchátka',
    'Do auta': 'Sněhové řetězy,Škrabka,Dálniční známka,Svačina a pití',
  },
  'K moři': {
    'Oblečení': 'Plavky,Trička,Kraťasy,Lehká mikina,Spodní prádlo,Pyžamo,Sandály,Klobouk nebo kšiltovka',
    'Na pláž': 'Opalovací krém,Krém po opalování,Osuška,Sluneční brýle,Šnorchl,Boty do vody,Knížka',
    'Koupelna': 'Zubní kartáček a pasta,Šampon,Sprchový gel,Deodorant,Léky a náplasti,Repelent',
    'Doklady a elektronika': 'Pasy nebo občanky,Cestovní pojištění,Letenky a rezervace,Peníze a karty,Nabíječky,Powerbanka,Adaptér do zásuvky',
  },
  'Na víkend': {
    'S sebou': 'Oblečení na dva dny,Spodní prádlo a ponožky,Pyžamo,Zubní kartáček a pasta,Sprchový gel,Léky,Nabíječky,Peníze a karty,Občanky,Něco na sebe do deště',
  },
  'Před odjezdem': {
    'Doma': 'Zavřít okna,Stáhnout topení,Vynést koš,Vyprázdnit lednici,Umýt nádobí,Zalít kytky,Vypnout sporák a žehličku,Zastavit vodu',
    'U dveří': 'Klíče,Mobil,Peněženka,Zhasnout,Zamknout',
  },
};
const zaloz = (nazev, polozky) => { const l = noveId(); zmen(['n', l, nazev], ...polozky.map(([t, g], i) => ['+', l, l + i.toString(36), t, g])); if (st.s.some(x => x.i === l)) jdi('seznam', l); };
const zeSablony = s => Object.entries(SABLONY[s]).flatMap(([g, t]) => t.split(',').map(x => [x, g]));
const hotovych = l => l.v.filter(x => x[2]).length;
function postupRadek(l) {
  const r = el('span', null, 'radek'), b = el('b'), p = el('span', null, 'pruh'), i = el('i');
  b.append(el('span', l.n), el('span', !l.v.length ? 'prázdný' : hotovych(l) === l.v.length ? 'hotovo' : hotovych(l) + ' z ' + l.v.length));
  i.style.width = (l.v.length ? hotovych(l) / l.v.length * 100 : 0) + '%'; p.append(i); r.append(b, p); return r;
}
const jenTady = () => nejde() || (st.stary ? 'Seznamy jsou zatím jen tady. Ostatní je uvidí, až bude v Googlu nový skript.' : '');

// Rozdělaný je i prázdný seznam, ten člověk teprve plní.
const rozdelany = l => !l.v.length || hotovych(l) < l.v.length;
const zbyva = l => l.v.length - hotovych(l);
// Záložky nahoře: Nákup, všechny rozdělané seznamy a za nimi Ostatní.
function zalozky() {
  const N = document.querySelector('#v-' + kde + ' .zal'); if (!N) return;
  N.textContent = '';
  const z = (t, n, ted, v, x) => { const b = el('button'); b.append(el('span', t)); if (n) { const m = el('small', n); m.setAttribute('aria-label', 'zbývá ' + n); b.append(m); } if (ted) b.setAttribute('aria-current', 'page'); else b.onclick = () => prepni(v, x); N.append(b); };
  z('Nákup', st.p.filter(x => !x[1]).length, kde === 'nakup', 'nakup');
  for (const l of st.s) if (rozdelany(l) || l.i === ktery) z(l.n, zbyva(l), l.i === ktery, 'seznam', l.i);
  z('Ostatní', 0, kde === 'seznamy', 'seznamy');
}

KRESLI.seznamy = () => {
  $('s-m').textContent = jenTady(); $('s-l').textContent = '';
  if (!st.s.length) { const p = el('div', null, 'prazdno'); p.append(el('b', 'Zatím žádný seznam'), 'Na balení, úkoly před odjezdem nebo cokoli dalšího. Můžeš začít z hotové předlohy.'); $('s-l').append(p); }
  const hotove = st.s.filter(l => !rozdelany(l));
  if (st.s.length && !hotove.length) $('s-l').append(el('p', 'Rozdělané seznamy máš nahoře v záložkách. Hotové se přesunou sem.', 'pozn'));
  if (hotove.length) $('s-l').append(el('h2', 'Hotové'));
  for (const l of hotove) { const b = el('button', null, 'karta'); b.append(postupRadek(l)); b.onclick = () => jdi('seznam', l.i); $('s-l').append(b); }
};
$('s-novy').onclick = () => {
  if (st.s.length >= 25) return hlas('Víc než 25 seznamů se nevejde. Nějaký starý smaž.');
  let vyber = 'Prázdný', psano = false;
  okno('Nový seznam', (f, zavri) => {
    const [l, i] = pole('Název', '', 40); i.placeholder = 'Třeba Hory v lednu'; i.oninput = () => psano = !!i.value;
    const c = el('div', null, 'cipy'); c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'Předloha');
    for (const s of Object.keys(SABLONY)) {
      const b = cip(s, () => { vyber = s; if (!psano) i.value = s === 'Prázdný' ? '' : s; for (const x of c.children) x.setAttribute('aria-pressed', x === b); });
      b.setAttribute('aria-pressed', s === vyber); c.append(b);
    }
    const p = el('p', 'Začít z předlohy', 'pozn'); p.style.marginBottom = '8px';
    f.append(l, p, c, tlac('Založit', null, 1), tlac('Zrušit', zavri)); f.dataset.x = ''; f.nazev = i;
  }, () => { zaloz(uklid($('dlg-f').nazev.value, 40) || (vyber === 'Prázdný' ? 'Úkoly' : vyber), zeSablony(vyber)); });
};

let skupina = '', skryt = false, posledni = '';
const tenhle = () => st.s.find(l => l.i === ktery);
KRESLI.seznam = () => {
  const l = tenhle();
  if (!l) { history.replaceState(history.state, '', odkaz('seznamy')); return ukaz('seznamy'); }  // mezitím ho smazal někdo jiný
  if (posledni !== l.i) { posledni = l.i; skupina = ''; skryt = false; $('z-t').value = ''; }
  const skupiny = [...new Set(l.v.map(x => x[3]))].sort((a, b) => !!a - !!b), h = hotovych(l), n = l.v.length;
  if (skupina && !skupiny.includes(skupina)) skupiny.push(skupina);
  $('z-n').textContent = document.title = l.n;
  $('z-p').textContent = !n ? 'Zatím prázdný' : h === n ? 'Všechno hotovo' : h + ' z ' + n + ' hotovo';
  $('z-pr').style.width = (n ? h / n * 100 : 0) + '%';
  $('z-skryt').hidden = !h; $('z-skryt').textContent = skryt ? 'Ukázat hotové' : 'Skrýt hotové'; $('z-skryt').setAttribute('aria-pressed', skryt);
  $('z-m').textContent = jenTady();
  const G = $('z-g'); G.textContent = '';
  if (skupiny.some(Boolean)) for (const g of [...new Set(['', ...skupiny])]) { const b = cip(g || 'Bez skupiny', () => { skupina = g; kresli(); }); b.setAttribute('aria-pressed', g === skupina); G.append(b); }
  G.append(cip('+ Skupina', () => okno('Nová skupina', (f, zavri) => { const [p, i] = pole('Třeba Oblečení nebo jméno toho, kdo balí', '', 30); f.nazev = i; f.append(p, tlac('Přidat', null, 1), tlac('Zrušit', zavri)); }, () => { const g = velke1(uklid($('dlg-f').nazev.value, 30)); if (!g) return false; skupina = g; kresli(); $('z-t').focus(); })));
  const L = $('z-l'); L.textContent = '';
  for (const g of skupiny) {
    const vse = l.v.filter(x => x[3] === g), v = vse.filter(x => !skryt || !x[2]);
    if (!v.length) continue;
    if (skupiny.length > 1 || g) { const p = el('div', null, 'hl'); p.append(el('h3', g || 'Bez skupiny'), el('span', vse.filter(x => x[2]).length + ' z ' + vse.length, 'pozn')); L.append(p); }
    const u = el('ul');
    for (const x of v) {
      const r = radek(x[1], x[2], () => zmen([x[2] ? 'o' : 'x', l.i, x[0]])), b = el('button', null, 'ik'); b.append(ik('tecky')); b.setAttribute('aria-label', 'Upravit ' + x[1]); b.onclick = () => upravVec(l, x, skupiny); r.append(b); u.append(r);
    }
    L.append(u);
  }
};
function upravVec(l, x, skupiny) {
  okno('Upravit', (f, zavri) => {
    const [p, i] = pole('Text', x[1], 80); f.append(p); f.nazev = i; f.sk = null;
    if (skupiny.some(Boolean)) { const q = el('label', 'Skupina'), s = el('select'); for (const g of [...new Set(['', ...skupiny])]) { const o = el('option', g || 'Bez skupiny'); o.value = g; s.append(o); } s.value = x[3]; q.append(s); f.append(q); f.sk = s; }
    f.append(tlac('Uložit', null, 1), tlac('Odebrat', () => { zavri(); zmen(['-', l.i, x[0]]); hlas('Odebráno.', 'Vrátit', () => zmen(['+', l.i, noveId(), x[1], x[3]])); }), tlac('Zrušit', zavri));
  }, () => { const f = $('dlg-f'), t = uklid(f.nazev.value, 80); if (!t) return false; zmen(['e', l.i, x[0], t, f.sk ? f.sk.value : x[3]]); });
}
$('z-skryt').onclick = () => { skryt = !skryt; kresli(); };
$('z-f').onsubmit = e => {
  e.preventDefault(); const l = tenhle(), v = veci($('z-t').value, 80); $('z-t').value = ''; if (!l || !v.length) return $('z-t').focus();
  const n = l.v.length, z = noveId(); zmen(...v.map((t, i) => ['+', l.i, z + i.toString(36), t, skupina]));
  if (l.v.length < n + v.length) hlas('Seznam je plný, založ si na zbytek další.');
  $('z-t').focus();
};
$('z-menu').onclick = () => {
  const l = tenhle(); if (!l) return;
  okno(l.n, (f, zavri) => {
    const [p, i] = pole('Název', l.n, 40); f.nazev = i; f.append(p, tlac('Uložit název', null, 1));
    if (hotovych(l)) f.append(tlac('Začít znovu, všechno odznačit', () => { const byly = l.v.filter(x => x[2]).map(x => x[0]); zavri(); zmen(['0', l.i]); hlas('Všechno je zase k odškrtnutí.', 'Vrátit', () => zmen(...byly.map(x => ['x', l.i, x]))); }));
    f.append(tlac('Udělat kopii', () => { zavri(); if (st.s.length >= 25) return hlas('Víc než 25 seznamů se nevejde.'); zaloz(uklid(l.n, 33) + ' kopie', l.v.map(x => [x[1], x[3]])); }),
      tlac('Smazat seznam', () => {
        zavri(); const kopie = JSON.parse(JSON.stringify(l)); zmen(['z', l.i]); zpet();
        hlas('Seznam ' + l.n + ' je smazaný.', 'Vrátit', () => { const n = noveId(); zmen(['n', n, kopie.n], ...kopie.v.flatMap((x, j) => { const q = n + j.toString(36); return x[2] ? [['+', n, q, x[1], x[3]], ['x', n, q]] : [['+', n, q, x[1], x[3]]]; })); });
      }), tlac('Zavřít', zavri));
  }, () => { const n = uklid($('dlg-f').nazev.value, 40); if (!n) return false; if (n !== l.n) zmen(['n', l.i, n]); });
};
