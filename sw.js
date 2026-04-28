const CACHE_NAME = 'meds-v3';
const CORE_ASSETS = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './manifest.json',
    './icon.svg'
];

self.addEventListener('install', e => {
    e.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(CORE_ASSETS);
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', e => {
    // Solo manejamos peticiones GET
    if (e.request.method !== 'GET') return;

    e.respondWith(
        caches.match(e.request).then(cachedResponse => {
            // Retorna de la caché si existe (Cache-First para rapidez y offline)
            if (cachedResponse) {
                // Hacemos un fetch en background para actualizar la caché (Stale-while-revalidate modificado)
                fetch(e.request).then(response => {
                    if (response && response.status === 200 && (response.type === 'basic' || response.type === 'cors')) {
                        caches.open(CACHE_NAME).then(cache => cache.put(e.request, response));
                    }
                }).catch(() => {});
                return cachedResponse;
            }
            
            // Si no está en caché, intenta obtenerlo de la red
            return fetch(e.request).then(response => {
                // Solo cachamos las respuestas válidas
                if (!response || response.status !== 200 || (response.type !== 'basic' && response.type !== 'cors')) {
                    return response;
                }

                // Clona la respuesta para usarla en caché y en el navegador
                const responseToCache = response.clone();

                caches.open(CACHE_NAME).then(cache => {
                    // Evita cachear esquemas extraños como extensiones de chrome
                    if (e.request.url.startsWith('http')) {
                        cache.put(e.request, responseToCache);
                    }
                });

                return response;
            }).catch(err => {
                console.log('Fetch falló, offline mode detectado:', err);
            });
        })
    );
});