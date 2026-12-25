'use strict';
const BASE = ['Mléko', 'Chleba', 'Vejce', 'Máslo', 'Rohlíky', 'Sýr', 'Jogurt', 'Brambory', 'Jablka', 'Banány', 'Káva', 'Toaletní papír', 'Rajčata', 'Těstoviny'];
// Oddělení. Čísla se ukládají, proto se nesmí měnit. Pořadí je odhad podle běžného Lidlu.
const ODD=['Pečivo','Ovoce a zelenina','Maso a uzeniny','Mléčné a vejce','Trvanlivé potraviny','Káva, čaj a snídaně','Sladkosti a slané','Mražené','Nápoje','Alkohol','Drogerie','Pro děti','Pro zvířata','Domácnost a ostatní'],JINE=13;
// Začátky slov bez háčků. Vyhrává nejdelší shoda, vykřičník znamená, že slovo rozhoduje (mražený hrášek).
const SLOVA=['chleb chlib rohlik housk baget veka peciv koblih kobliz kolac croissant kroasan toustov !toust zavin vanock dalamanek kaiserk raženk zitny ciabatt pita tortill buchta buchty donut loupak zemle knedlik',
'jabl banan hrusk pomeranc mandarink citron limetk hrozn jahod borůvk malin meloun kiwi ananas mango avokad svestk broskv merunk tresn nektarink rajc okurk paprik cibul cesnek brambor mrkev mrkv petrzel celer kedlub zeli kapust kvetak brokolic salat spenat redkv cuket lilek por porek hrasek houby zampion zeleni ovoc bylink bazalk pazitk kopr zazvor batat dyne rukol chrest repa fazolky granatov pomelo grep',
'maso kure kurec veprov hovez kruti slanin sunk salam parek park klobas uzen jaternic mlet rizk stehn prsa zebra kachn husa kapr losos ryb tunak !pastik spek debrecink gothaj svickov panenk krkovic bucek hermelinovy vysocin sekana tlacenk jitrnic krevet !rybi',
'mlek jogurt syr eidam gouda hermelin mozzarell parmaz tvaroh smetan maslo margarin vejc vajic kefir acidofil lucin !pomazank !puding zakys zervé cottage niva syrec skyr drozdi feta balkan ricott mascarpon termix lipanek flora perla',
'mouk cukr sul ryz testovin spaget nudl penne cock fazol cizrn olej oliv ocet kecup horcic majonez tatark koren pepr !protlak !passat !konzerv !bujon !polevk !omack kukuric kypri vanilk skoric kokosov med orech mandl rozink kakao strouhan krupic jahly bulgur kuskus quino solamyl sojov zelatin !zavaren !nakladan !susen !tunak !prasek_do_peciva lusteni marmelad dzem povidl nutell !arasidov hranolek lecho',
'kav caj cappuc kapsle musli vlock cereal ovesn kase granol lupink cornflak espress',
'cokolad !susenk sladk bonbon !chips bramburk tycink oplatk !zvykack lizatk zele popcorn krekr slane slany arasid pistaci preclik lentilk tatrank kinder fidork horalk pernick !brambůrk croutky dort',
'!mrazen !mrazak !zmrzlin hranolk nanuk pizz !rybi_prst !led_',
'vod mineralk limonad col kofol !dzus !stav !sirup tonik sprite fanta pepsi !juice !energ redbull dzus !smoothie !ledovy_caj',
'piv vin vodk rum whisk gin becherovk likér sekt prosecc fernet slivovic alkohol cider radler bozkov',
'!toalet !kapesni !ubrousk !kuchynske_uterk !uterk mydl sampon sprch !zubni kartack !prasek_na !praci !aviv !jar !myti !cistic !savo hub houbick vlozk tampon krem deodorant antiperspir zilet holen pytl sacky alobal foli !pecici !tablety_do !mycky vat vata tycink_do balzam opalov !domestos !wc osvezovac',
'plen plin !detsk prikrm !presnidav !ubrousky_vlhc sunar nutrilon beba dudlik',
'!pro_psa !pro_kock granule !psi !kocic !kapsicky_pro stelivo !pamlsk whiskas pedigree friskies !psy',
'baterk baterii zarovk svick zapalk zapalov obal hracka kvetin noviny casopis dar pytlik'];
const fold=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const PRAV=[];SLOVA.forEach((r,c)=>r.split(' ').forEach(w=>{const v=w[0]==='!';PRAV.push([' '+fold(w.replace('!','').replace(/_/g,' ')),c,v?20:0])}));
function kam(t){const j=st.k[t.toLowerCase()];if(j>=0&&j<ODD.length)return j;const f=' '+fold(t);let b=JINE,n=0;for(const [w,c,v] of PRAV){const i=f.lastIndexOf(w);if(i>=0&&w.length+v>=n){n=w.length+v;b=c}}return b}
function rada(){const r=st.r.split(',').filter(Boolean).map(Number).filter((x,i,a)=>x<ODD.length&&a.indexOf(x)===i);return[...r,...ODD.keys()].filter((x,i,a)=>a.indexOf(x)===i)}
const najdi = t => st.p.findIndex(x => mala(x[0]) === mala(t));
function zmenNakup([a, t, x]) {
  if (a === 'r') { st.r = t; return; }
  if (a === 'k') { st.k[mala(t)] = x; return; }
  const i = najdi(t);
  if (a === '+') { if (i >= 0) st.p[i][1] = 0; else if (st.p.length < 60) st.p.push([t, 0]); }
  else if (i < 0) return;
  else if (a === 'x') st.p[i][1] = 1; else if (a === 'o') st.p[i][1] = 0; else if (a === '-' && st.p[i][1]) st.p.splice(i, 1);
}
function change(...ops) { for (const o of ops) { zmenNakup(o); st.q.push(o); } uloz(); kresli(); sync(); }
function koupit(v) {
  const jsou = v.filter(t => { const i = najdi(t); return i >= 0 && !st.p[i][1]; }), nove = v.filter(t => !jsou.includes(t));
  if (nove.length) change(...nove.map(t => ['+', t]));
  if (st.p.length >= 60 && nove.some(t => najdi(t) < 0)) hlas('Seznam je plný, vejde se na něj 60 věcí.');
  else if (jsou.length) hlas(jsou.join(', ') + ' už na seznamu ' + (jsou.length > 1 ? 'jsou.' : 'je.'));
}
const napady = () => [...st.c, ...BASE.filter(b => !st.c.some(x => mala(x) === mala(b)))].filter(t => { const i = najdi(t); return i < 0 || st.p[i][1]; });
const cip = (t, cin) => { const b = el('button', t); b.type = 'button'; b.onclick = cin; return b; };

KRESLI.nakup = () => {
  const L = $('n-l'), R = rada(), kosik = st.p.filter(x => x[1]);
  L.textContent = '';
  const ul = v => { const u = el('ul'); for (const [t, d] of v) u.append(radek(t, d, () => change([d ? 'o' : 'x', t]))); return u; };
  for (const c of R) { const v = st.p.filter(x => !x[1] && kam(x[0]) === c); if (v.length) L.append(el('h3', ODD[c]), ul(v)); }
  if (st.p.length === kosik.length) { const p = el('div', null, 'prazdno'); p.append(el('b', kosik.length ? 'Všechno je v košíku' : 'Nic nechybí'), kosik.length ? 'Po nákupu ho můžeš uklidit.' : 'Napiš nahoru, co dochází. Víc věcí odděl čárkou.'); L.append(p); }
  if (kosik.length) {
    const h = el('div', null, 'hl'), b = el('button', 'Uklidit koupené', 'nenap');
    b.onclick = () => { const v = kosik.map(x => x[0]); change(...v.map(t => ['-', t])); hlas('Uklizeno: ' + pocet(v.length, 'věc', 'věci', 'věcí') + '.', 'Vrátit', () => change(...v.flatMap(t => [['+', t], ['x', t]]))); };
    h.append(el('h3', 'V košíku (' + kosik.length + ')'), b); L.append(h, ul(kosik));
  }
  $('n-o').textContent = ''; for (const t of napady().slice(0, 16)) $('n-o').append(cip(t, () => change(['+', t])));
  if (!$('n-e').hidden) uprava(R);
  $('n-m').textContent = nejde();
  napovez();
};
// Při psaní nabídne, co se kupuje často.
function napovez() {
  const f = fold($('n-t').value.split(/[,;]/).pop()), v = f.length < 2 ? [] : napady().filter(t => (' ' + fold(t)).includes(' ' + f)).slice(0, 4);
  $('n-tip').textContent = ''; $('n-tip').hidden = !v.length;
  for (const t of v) $('n-tip').append(cip(t, () => { const p = $('n-t').value.split(/[,;]/); p.pop(); $('n-t').value = ''; koupit([...veci(p.join(','), 50), t]); $('n-t').focus(); }));
}
function uprava(R) {
  $('n-er').textContent = '';
  R.forEach((c, i) => {
    const r = el('div', null, 'r'); r.append(el('span', ODD[c]));
    for (const [z, d, n] of [['nahoru', -1, 'výš'], ['dolu', 1, 'níž']]) {
      const b = el('button', null, 'ik'); b.append(ik(z)); b.setAttribute('aria-label', ODD[c] + ' ' + n); b.disabled = i + d < 0 || i + d >= R.length;
      b.onclick = () => { const a = [...R]; [a[i], a[i + d]] = [a[i + d], a[i]]; change(['r', a.join(',')]); }; r.append(b);
    }
    $('n-er').append(r);
  });
  if (document.activeElement && document.activeElement.tagName === 'SELECT') return;
  $('n-ek').textContent = '';
  for (const [t] of st.p) {
    const r = el('label', null, 'r'), s = el('select'); for (const c of R) { const o = el('option', ODD[c]); o.value = c; s.append(o); }
    s.value = kam(t); s.onchange = () => { s.blur(); change(['k', t, +s.value]); }; r.append(el('span', t), s); $('n-ek').append(r);
  }
  if (!st.p.length) $('n-ek').append(el('p', 'Seznam je teď prázdný.', 'pozn'));
}
$('n-u').onclick = $('n-uh').onclick = () => { const e = $('n-e'), o = e.hidden; e.hidden = !o; $('n-telo').hidden = $('n-f').hidden = o; $('n-u').setAttribute('aria-expanded', o); kresli(); scrollTo(0, 0); };
$('n-t').oninput = napovez;
$('n-f').onsubmit = e => { e.preventDefault(); const v = veci($('n-t').value, 50); $('n-t').value = ''; if (v.length) koupit(v); $('n-t').focus(); };
