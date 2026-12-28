// Abre la app al instante desde el móvil y busca cambios por detrás.
const CACHE = 'mi-plan-1', APP = self.registration.scope;
const traer = () => fetch(APP, { cache: 'no-cache' });

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(async c => { const r = await traer(); if (r.ok) await c.put(APP, r); await self.skipWaiting(); })
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('mi-plan-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

// Guarda la versión publicada; si ha cambiado, avisa a la app abierta. Nunca recarga sola.
async function actualiza() {
  try {
    const r = await traer();
    if (!r.ok) return;
    const c = await caches.open(CACHE), vieja = await c.match(APP), copia = r.clone();
    const igual = vieja && (await vieja.text()) === (await r.text());
    if (igual) return;
    await c.put(APP, copia);
    if (vieja) (await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })).filter(x => esApp(x.url)).forEach(x => x.postMessage('nueva'));
  } catch (_) { /* sin red: se sigue con la copia guardada */ }
}
const esApp = u => { const p = new URL(u).pathname, b = new URL(APP).pathname; return p === b || p === b + 'index.html'; };

self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate' || !esApp(e.request.url)) return;
  e.respondWith(caches.match(APP).then(r => r || fetch(e.request)));
  e.waitUntil(actualiza());
});
self.addEventListener('message', e => { if (e.data === 'comprueba') e.waitUntil(actualiza()); });
