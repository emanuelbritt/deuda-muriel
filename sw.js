// Deuda Muriel. Solo guarda los archivos de la interfaz de esta aplicación.
const root = self.registration.scope;
const cacheName = 'deuda-muriel-v3-' + root;
const url = path => new URL(path, root).href;
const page = url('index.html');
const assets = ['manifest.json','icon.png','icon-192.png','icon-512.png','favicon.png'].map(url);
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  const response = await fetch(page, {cache:'no-store'});
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw Error('HTML no disponible');
  await cache.put(page,response);
  await Promise.allSettled(assets.map(path => cache.add(new Request(path,{cache:'reload'}))));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const target = new URL(req.url);
  target.search = '';
  const html = target.href === root || target.href === page;
  if (!html && !assets.includes(target.href)) return;
  const key = html ? page : target.href;
  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(req,{cache:'no-store'});
    } catch {}
    if (response?.ok && !response.redirected && (!html || response.headers.get('content-type')?.includes('text/html'))) {
      try { await (await caches.open(cacheName)).put(key,response.clone()); } catch {}
      return response;
    }
    const saved = await caches.match(key,{cacheName}).catch(()=>null);
    return saved || response || Response.error();
  })());
});
