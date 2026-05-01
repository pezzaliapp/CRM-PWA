// service-worker.js — CRM-PWA
// Strategia per release Aprile/Maggio 2026:
//   - networkFirst per HTML / navigazione  (l'utente vede subito la versione nuova quando online)
//   - staleWhileRevalidate per JS/CSS      (servi dalla cache ma aggiorna in background)
//   - cacheFirst per icone e asset statici (immutabili)
//   - APP_UPDATED postMessage ai client quando cambia il CACHE_NAME

const CACHE_NAME = 'crm-pwa-v2026-05-01';

const PRECACHE_URLS = [
    './',
    './index.html',
    './offline.html',
    './styles.css',
    './app.js',
    './manifest.json',
    './icons/icons_crm-192x192.png',
    './icons/icons_crm-512x512.png'
];

self.addEventListener('install', (evt) => {
    evt.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE_URLS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (evt) => {
    evt.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(
            keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
        );
        await self.clients.claim();
        const clients = await self.clients.matchAll({ includeUncontrolled: true });
        clients.forEach((c) => c.postMessage({ type: 'APP_UPDATED', cache: CACHE_NAME }));
    })());
});

function isHTMLRequest(req) {
    return req.mode === 'navigate' ||
        (req.method === 'GET' && req.headers.get('accept') && req.headers.get('accept').includes('text/html'));
}

function isStaticAsset(url) {
    return /\.(png|jpe?g|gif|svg|webp|ico|woff2?|ttf|eot)$/i.test(url.pathname) ||
        url.pathname.includes('/icons/');
}

function isCodeAsset(url) {
    return /\.(js|css)$/i.test(url.pathname) || url.pathname.endsWith('manifest.json');
}

async function networkFirst(req) {
    try {
        const fresh = await fetch(req);
        const cache = await caches.open(CACHE_NAME);
        cache.put(req, fresh.clone());
        return fresh;
    } catch (_) {
        const cached = await caches.match(req);
        return cached || caches.match('./offline.html');
    }
}

async function staleWhileRevalidate(req) {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req);
    const fetchPromise = fetch(req)
        .then((res) => { cache.put(req, res.clone()); return res; })
        .catch(() => cached);
    return cached || fetchPromise;
}

async function cacheFirst(req) {
    const cached = await caches.match(req);
    if (cached) return cached;
    try {
        const res = await fetch(req);
        const cache = await caches.open(CACHE_NAME);
        cache.put(req, res.clone());
        return res;
    } catch (_) {
        return cached || Response.error();
    }
}

self.addEventListener('fetch', (evt) => {
    const req = evt.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    if (isHTMLRequest(req)) {
        evt.respondWith(networkFirst(req));
        return;
    }
    if (isCodeAsset(url)) {
        evt.respondWith(staleWhileRevalidate(req));
        return;
    }
    if (isStaticAsset(url)) {
        evt.respondWith(cacheFirst(req));
        return;
    }
    evt.respondWith(staleWhileRevalidate(req));
});

self.addEventListener('message', (evt) => {
    if (evt.data && evt.data.type === 'SKIP_WAITING') self.skipWaiting();
});
