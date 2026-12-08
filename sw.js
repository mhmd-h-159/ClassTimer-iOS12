/* Service Worker - Smart Class Timer (iOS 12 Safari Offline Support - Network-First v8-4) */
var CACHE_NAME = 'smart-class-timer-ios12-v8-4';
var ASSETS_TO_CACHE = [
    './',
    './index.html',
    './manifest.json',
    './icon-192.png',
    './icon-512.png'
];

self.addEventListener('install', function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function(cache) {
            return cache.addAll(ASSETS_TO_CACHE);
        }).then(function() {
            return self.skipWaiting();
        })
    );
});

self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches.keys().then(function(cacheNames) {
            return Promise.all(
                cacheNames.map(function(name) {
                    if (name !== CACHE_NAME) {
                        return caches.delete(name);
                    }
                })
            );
        }).then(function() {
            return self.clients.claim();
        })
    );
});

/* Network-First: أي طلب تحديث سحابي (?t= أو GitHub API) يمر مباشرة للشبكة دون كاش، والباقي يتحدث تلقائياً عند توفر الإنترنت */
self.addEventListener('fetch', function(event) {
    if (event.request.method !== 'GET') {
        return;
    }

    var reqUrl = event.request.url || '';
    if (reqUrl.indexOf('api.github.com') !== -1 || reqUrl.indexOf('raw.githubusercontent.com') !== -1 || reqUrl.indexOf('?t=') !== -1) {
        event.respondWith(fetch(event.request));
        return;
    }

    event.respondWith(
        fetch(event.request).then(function(networkResponse) {
            if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
                var responseToCache = networkResponse.clone();
                caches.open(CACHE_NAME).then(function(cache) {
                    cache.put(event.request, responseToCache);
                });
            }
            return networkResponse;
        }).catch(function() {
            return caches.match(event.request).then(function(cachedResponse) {
                if (cachedResponse) {
                    return cachedResponse;
                }
                if (event.request.mode === 'navigate') {
                    return caches.match('./index.html');
                }
            });
        })
    );
});
