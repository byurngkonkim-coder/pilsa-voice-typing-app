// 서비스 워커 — 홈 화면 앱 설치용. 항상 네트워크를 먼저 쓰고(새 버전 바로 반영),
// 인터넷이 끊겼을 때만 마지막으로 받은 파일을 쓴다. 이 사이트(같은 출처) 파일만 다룬다.
const CACHE = 'pilsa-phone-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
    const req = e.request;
    if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
    e.respondWith(
        fetch(req)
            .then(res => {
                if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
                return res;
            })
            .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html') || caches.match('./')))
    );
});
