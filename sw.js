// Aby se appka otevřela i v obchodě bez signálu. Vždy zkusí novou verzi, uloženou vezme, jen když to nejde.
const C = 'doma-1', F = ['./', 'styl.css', 'appka.js', 'nakup.js', 'seznamy.js', 'fotky.js', 'start.js', 'pismo.woff2', 'pismo-ext.woff2', 'icon.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const jdi = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request.mode === 'navigate' ? './' : e.request, k))); } return r; });
  const doba = new Promise((_, ne) => setTimeout(ne, 4000));
  e.respondWith(Promise.race([jdi, doba]).catch(() => caches.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }).then(r => r || jdi)));
});
