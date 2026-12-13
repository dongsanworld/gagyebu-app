// 서비스 워커: 한 번 열어 본 파일을 폰에 저장해 두어, 인터넷이 없어도 앱이 열리게 합니다.
// 파일을 고쳤다면 아래 버전 숫자를 올려야 폰이 새 파일을 받아옵니다.
const CACHE = "gagyebu-v1";
const FILES = ["./", "index.html", "style.css", "app.js", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// 저장된 파일이 있으면 그것을 쓰고, 없으면 인터넷에서 가져옵니다.
self.addEventListener("fetch", (e) => {
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});
