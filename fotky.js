'use strict';
// Fotka se upraví celá v mobilu, na panel jde až hotový černobílý obrázek přesně na míru displeje.
const PW = 1872, PH = 1228;
// Fotky čekající na odeslání se vejdou jen do IndexedDB.
const sklad = (r, f) => new Promise((ano, ne) => { const o = indexedDB.open('fotky', 1); o.onupgradeneeded = () => o.result.createObjectStore('f'); o.onerror = () => ne(o.error); o.onsuccess = () => { const t = o.result.transaction('f', r), q = f(t.objectStore('f')); t.oncomplete = () => { o.result.close(); ano(q.result); }; t.onabort = t.onerror = () => { o.result.close(); ne(t.error); }; }; });
let cekaji = {}, posilam = '', pozde = 0;
const nactiFronty = async () => { try { const k = await sklad('readonly', s => s.getAllKeys()), v = await sklad('readonly', s => s.getAll()); cekaji = Object.fromEntries(k.map((x, i) => [x, v[i]])); } catch (e) { cekaji = {}; } };
async function posliFotky() {
  if (posilam || st.stary || !ok || Date.now() < pozde) return;
  for (const i of Object.keys(cekaji)) { const f = st.f.find(x => x[0] === i); if (f && (f[1] === 1 || f[1] === 2)) { delete cekaji[i]; sklad('readwrite', s => s.delete(i)).catch(() => {}); } }  // už je na panelu
  const i = Object.keys(cekaji).find(k => { const f = st.f.find(x => x[0] === k); return !f || f[1] === 4; });
  if (!i) return;
  posilam = i; kresli();
  try {
    const d = await posli({ foto: { id: i, d: cekaji[i].d, t: cekaji[i].t } }, 90000);
    if (d.err === 'plno') { hlas('Na panel se vejde 24 fotek z appky. Nějakou starší smaž.'); pozde = Date.now() + 60000; }
    else if (d.err || !d.f) pozde = Date.now() + 30000;
    else { st.f = d.f; st.t[i] = cekaji[i].t; uloz(); }
  } catch (e) { pozde = Date.now() + 30000; }
  posilam = ''; kresli();
  if (Date.now() >= pozde) posliFotky();
}
const STAV = ['Čeká na panel', 'Na panelu', 'Maže se', 'Panel je plný', 'Pošle se znovu'];
const src = t => 'data:image/jpeg;base64,' + t;
function vsechnyFotky() {  // [id, popis, náhled], nejnovější první
  const v = st.f.filter(x => x[1] !== 2).map(([i, s]) => [i, posilam === i ? 'Posílám…' : s === 4 && !cekaji[i] ? 'Nedorazila, vyber ji znovu' : STAV[s] || '', st.t[i]]);
  for (const i of Object.keys(cekaji)) if (!st.f.some(x => x[0] === i)) v.push([i, posilam === i ? 'Posílám…' : 'Čeká na odeslání', cekaji[i].t]);
  return v.sort((a, b) => a[0] < b[0] ? 1 : -1);
}
KRESLI.fotky = () => {
  $('f-m').textContent = nejde() || (st.stary ? 'Upravit a uložit fotku můžeš už teď. Posílání na panel začne fungovat s novým Google skriptem a verzí panelu 1.6.' : '');
  const G = $('f-l'); G.textContent = '';
  const v = vsechnyFotky();
  if (!v.length) { const p = el('div', null, 'prazdno'); p.append(el('b', 'Zatím žádná fotka'), 'Vyber ji, uprav a pošli na stěnu. Jde to i mimo domov.'); G.append(p); }
  for (const [i, popis, t] of v) {
    const b = el('button'), o = el(t ? 'img' : 'span', null, t ? '' : 'nic'); if (t) { o.src = src(t); o.alt = ''; }
    b.append(o, popis); b.onclick = () => okno(popis, (f, zavri) => {
      if (t) { const q = el('img'); q.src = src(t); q.alt = 'Náhled fotky'; f.append(q); }
      f.append(tlac('Smazat z panelu', () => { zavri(); smazFotku(i); }), tlac('Zavřít', zavri, 1));
    });
    G.append(b);
  }
};
async function smazFotku(i) {
  if (posilam === i) return hlas('Fotka se zrovna posílá, zkus to za chvilku.');
  const jenTu = !st.f.some(x => x[0] === i);
  if (!jenTu) try { const d = await posli({ smaz: i }); if (d.err || !d.f) throw 0; st.f = d.f; uloz(); } catch (e) { return hlas('Smazat se nepovedlo, zkus to, až bude signál.'); }
  delete cekaji[i]; sklad('readwrite', s => s.delete(i)).catch(() => {}); kresli(); hlas(jenTu ? 'Smazáno.' : 'Z panelu zmizí do pár minut.');
}

// ---- Úprava ----
let zdroj = null, u = null, ink = true, ceka = 0;
const maFotku = () => !!zdroj;
const NOVE = () => ({ rot: 0, zrc: false, zoom: 0, nakl: 0, x: 0, y: 0, svetlo: 0, kontrast: 0, ostrost: 35, auto: true });
async function otevriFotku(f) {
  const url = URL.createObjectURL(f), i = new Image; i.src = url;
  try {
    await i.decode();
    const k = Math.min(1, 2800 / Math.max(i.naturalWidth, i.naturalHeight)), c = el('canvas');
    c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height);
    zdroj = c; u = NOVE(); ink = true; if (kde === 'uprava') kresli(); else jdi('uprava');
  } catch (x) { hlas('Tuhle fotku nejde otevřít. Zkus jinou, třeba ve formátu JPEG.'); }
  URL.revokeObjectURL(url);
}
$('f-v').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) otevriFotku(f); };
// Na počítači jde fotka i přetáhnout do okna nebo vložit přes Ctrl+V.
const obrazky = d => [...(d ? d.files : [])].find(f => f.type.startsWith('image/'));
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); const f = obrazky(e.dataTransfer); if (ok && f && !$('dlg').open) otevriFotku(f); });
addEventListener('paste', e => { const f = obrazky(e.clipboardData); if (ok && f && kde === 'fotky') { e.preventDefault(); otevriFotku(f); } });
// Jak velká je fotka vůči displeji: `cela` = vejde se celá, `plna` = vyplní celou plochu bez okrajů.
function rozmery(W, H) {
  const a = u.rot * Math.PI / 2 + u.nakl * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), iw = zdroj.width, ih = zdroj.height;
  const cela = Math.min(W / (iw * c + ih * s), H / (iw * s + ih * c)), plna = Math.max((W * c + H * s) / iw, (W * s + H * c) / ih);
  return { a, c, s, cela, plna, m: u.zoom >= 0 ? plna * Math.pow(4, u.zoom / 100) : plna * Math.pow(cela / plna, -u.zoom / 100) };
}
function vykresli(c, W, H) {  // vrací jasy 0–255 po úpravách
  const r = rozmery(W, H), iw = zdroj.width, ih = zdroj.height;
  // Posun je ve zlomku fotky a drží ji tak, aby nevznikl zbytečný okraj.
  const mx = Math.max(0, 0.5 - (W * r.c + H * r.s) / 2 / (iw * r.m)), my = Math.max(0, 0.5 - (W * r.s + H * r.c) / 2 / (ih * r.m));
  u.x = Math.min(mx, Math.max(-mx, u.x)); u.y = Math.min(my, Math.max(-my, u.y));
  c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.translate(W / 2, H / 2); if (u.zrc) g.scale(-1, 1); g.rotate(r.a); g.scale(r.m, r.m); g.translate(-u.x * iw, -u.y * ih); g.drawImage(zdroj, -iw / 2, -ih / 2); g.setTransform(1, 0, 0, 1, 0, 0);
  const o = g.getImageData(0, 0, W, H), p = o.data, Y = new Uint8ClampedArray(W * H), h = new Uint32Array(256);
  let n = 0;  // okraje kolem celé fotky zůstanou bílé a do jasů se nepočítají
  for (let i = 0, j = 0; i < Y.length; i++, j += 4) if (p[j + 3] > 127) { h[Y[i] = (p[j] * 77 + p[j + 1] * 150 + p[j + 2] * 29) >> 8]++; n++; }
  // Vylepšení: roztáhne jasy přes celý rozsah a zesvětlí tmavé fotky, protože papír je tmavší než mobil.
  let lo = 0, hi = 255, gama = 1;
  if (u.auto) {
    const kv = q => { let s = 0, i = 0; while (i < 255 && (s += h[i]) < n * q) i++; return i; };
    lo = Math.min(kv(0.005), 70); hi = Math.max(kv(0.995), 170);
    const med = Math.min(0.95, Math.max(0.05, (kv(0.5) - lo) / (hi - lo)));
    gama = Math.min(1.15, Math.max(0.6, Math.log(0.5) / Math.log(med)));
  }
  gama *= Math.pow(2, -u.svetlo / 60); const k = Math.pow(2, u.kontrast / 60), T = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const v = Math.pow(Math.min(1, Math.max(0, (i - lo) / (hi - lo))), gama); T[i] = 255 * (0.5 + (v - 0.5) * k); }
  const V = new Uint8ClampedArray(Y.length); for (let i = 0, j = 3; i < V.length; i++, j += 4) V[i] = p[j] > 127 ? T[Y[i]] : 255;
  if (u.ostrost) { const O = V.slice(), a = u.ostrost / 100; for (let y = 1; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) V[i] = O[i] + a * (4 * O[i] - O[i - 1] - O[i + 1] - O[i - W] - O[i + W]) / 2; }
  return { g, o, V };
}
function nahled() {
  ceka = 0; if (kde !== 'uprava' || !zdroj) return;
  const c = $('u-c'), W = Math.min(PW, Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 3))), H = Math.round(W * PH / PW); if (!W) return;
  const { g, o, V } = vykresli(c, W, H), p = o.data;
  if (!ink) return;
  // Stejný výpočet jako v panelu: 16 odstínů a rozptýlení chyby, na barvě elektronického papíru.
  let e0 = new Int16Array(W + 2), e1 = new Int16Array(W + 2);
  for (let y = 0, i = 0; y < H; y++) {
    e1.fill(0);
    for (let x = 0; x < W; x++, i++) {
      const v = V[i] + (e0[x + 1] / 16 | 0), q = Math.max(0, Math.min(15, (v + 8) / 17 | 0)), d = v - q * 17, j = i * 4;
      p[j] = 34 + q * 13; p[j + 1] = 34 + q * 12.9; p[j + 2] = 34 + q * 12.5; p[j + 3] = 255;
      e0[x + 2] += d * 7; e1[x] += d * 3; e1[x + 1] += d * 5; e1[x + 2] += d;
    }
    [e0, e1] = [e1, e0];
  }
  g.putImageData(o, 0, 0);
}
const prekresli = () => { if (!ceka) ceka = requestAnimationFrame(nahled); };
const obrazek = (W, H, kv) => new Promise((ano, ne) => { const c = el('canvas'), { g, o, V } = vykresli(c, W, H), p = o.data; for (let i = 0, j = 0; i < V.length; i++, j += 4) { p[j] = p[j + 1] = p[j + 2] = V[i]; p[j + 3] = 255; } g.putImageData(o, 0, 0); c.toBlob(b => b ? ano(b) : ne(), 'image/jpeg', kv); });
const b64 = b => new Promise((ano, ne) => { const r = new FileReader; r.onload = () => ano(r.result.split(',')[1]); r.onerror = ne; r.readAsDataURL(b); });

const POSUV = [['zoom', 'Přiblížení', -100, 100], ['nakl', 'Srovnat', -20, 20, .5], ['svetlo', 'Světlost', -50, 50], ['kontrast', 'Kontrast', -50, 50], ['ostrost', 'Ostrost', 0, 100]];
for (const [k, n, a, b, s] of POSUV) { const l = el('label', n, 'pos'), i = el('input'); i.type = 'range'; i.min = a; i.max = b; i.step = s || 1; i.id = 'u-' + k; i.oninput = () => { u[k] = +i.value; prekresli(); }; l.append(i); $('u-s').append(l); }
KRESLI.uprava = () => {
  $('u-den').textContent = velke1(new Date().toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' }));
  for (const [k] of POSUV) $('u-' + k).value = u[k];
  $('u-auto').setAttribute('aria-pressed', u.auto); $('u-ink').setAttribute('aria-pressed', ink); $('u-orig').setAttribute('aria-pressed', !ink);
  $('u-posli').disabled = st.stary; $('u-m').textContent = st.stary ? 'Posílání začne fungovat s novým Google skriptem a verzí panelu 1.6. Zatím fotku můžeš uložit.' : chyba ? 'Teď není spojení. Fotka počká a pošle se sama.' : '';
  prekresli();
};
$('u-ink').onclick = () => { ink = true; kresli(); }; $('u-orig').onclick = () => { ink = false; kresli(); };
$('u-otoc').onclick = () => { u.rot = (u.rot + 1) % 4; u.x = u.y = 0; prekresli(); };
$('u-zrc').onclick = () => { u.zrc = !u.zrc; prekresli(); };
$('u-auto').onclick = () => { u.auto = !u.auto; kresli(); };
$('u-znovu').onclick = () => { u = NOVE(); kresli(); };
addEventListener('resize', () => { if (kde === 'uprava') prekresli(); });
{ // posun prstem, přiblížení dvěma prsty nebo kolečkem
  const c = $('u-c'), P = new Map; let vzdal = 0;
  const posun = (dx, dy) => { const w = c.clientWidth, r = rozmery(w, w * PH / PW); if (u.zrc) dx = -dx; const co = Math.cos(r.a), si = Math.sin(r.a); u.x -= (dx * co + dy * si) / r.m / zdroj.width; u.y -= (-dx * si + dy * co) / r.m / zdroj.height; prekresli(); };
  const zoom = k => { const w = c.clientWidth, r = rozmery(w, w * PH / PW), m = r.m * k; u.zoom = m >= r.plna || r.cela >= r.plna * .999 ? 100 * Math.log(m / r.plna) / Math.log(4) : -100 * Math.log(m / r.plna) / Math.log(r.cela / r.plna); u.zoom = Math.max(-100, Math.min(100, u.zoom)); $('u-zoom').value = u.zoom; prekresli(); };
  const od = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) vzdal = od(); };
  c.onpointermove = e => { const p = P.get(e.pointerId); if (!p || !zdroj) return; posun((e.clientX - p[0]) / P.size, (e.clientY - p[1]) / P.size); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const v = od(); zoom(v / vzdal); vzdal = v; } };
  c.onpointerup = c.onpointercancel = e => P.delete(e.pointerId);
  c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY / 400)); }, { passive: false });
}
$('u-posli').onclick = async () => {
  const b = $('u-posli'); b.disabled = true; b.textContent = 'Připravuju…';
  try {
    const d = await b64(await obrazek(PW, PH, .86)); let t, kv = .6;
    do { t = await b64(await obrazek(216, 142, kv)); kv -= .12; } while (t.length > 8000 && kv > .1);
    const i = noveId(); cekaji[i] = { d, t };
    await sklad('readwrite', s => s.put(cekaji[i], i)).catch(() => {});  // bez skladu se pošle rovnou, jen nepřežije zavření
    zdroj = null; zpet(); hlas('Fotka se posílá, na panelu bude do pár minut.'); pozde = 0; posliFotky();
  } catch (e) { hlas('Fotku se nepovedlo připravit, zkus to znovu.'); }
  b.disabled = false; b.textContent = 'Poslat na panel';
};
$('u-uloz').onclick = async () => {
  try {
    const f = new File([await obrazek(PW, PH, .92)], 'fotka-na-panel.jpg', { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer:coarse)').matches) return await navigator.share({ files: [f] });
    const a = el('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } catch (e) { if (!e || e.name !== 'AbortError') hlas('Uložit se nepovedlo.'); }
};
