// MoviKar — Portal chofer: permite abrir /chofer sin señal (subterráneos).
// Solo guarda la página y sus librerías. Las fotos y pasos pendientes los guarda el propio portal en el teléfono.
const V = 'movikar-chofer-v1';
const CDN = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',
];
const HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.all([
      c.add(new Request('/chofer/', { cache: 'reload' })).catch(() => {}),
      c.add(new Request('/favicon.svg')).catch(() => {}),
      ...CDN.map((u) => c.add(new Request(u, { mode: 'cors' })).catch(() => {})),
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => k.startsWith('movikar-chofer-') && k !== V).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  if (u.origin === location.origin) {
    if (r.mode === 'navigate' && u.pathname.replace(/\/$/, '') === '/chofer') {
      e.respondWith((async () => {
        try {
          const res = await fetch(r);
          if (res && res.ok) { const c = await caches.open(V); c.put('/chofer/', res.clone()); }
          return res;
        } catch (_) {
          const hit = await caches.match('/chofer/', { ignoreSearch: true });
          return hit || new Response('Sin señal. Abre el portal una vez con internet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        }
      })());
      return;
    }
    if (u.pathname === '/favicon.svg') {
      e.respondWith(caches.match(r).then((h) => h || fetch(r)));
    }
    return;
  }

  if (HOSTS.includes(u.hostname)) {
    e.respondWith((async () => {
      const hit = await caches.match(r);
      if (hit) return hit;
      try {
        const res = await fetch(r);
        if (res && (res.ok || res.type === 'opaque')) { const c = await caches.open(V); c.put(r, res.clone()); }
        return res;
      } catch (err) {
        return hit || Response.error();
      }
    })());
  }
});
