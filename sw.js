// 서비스 워커: 인터넷이 되면 항상 최신 파일을 받고, 안 되면 저장해 둔 파일로 앱을 엽니다.
const CACHE = "gagyebu-v100";
const FILES = ["./", "index.html", "plan.html", "plan.js", "travel.html", "travel.js", "style.css", "app.js", "i18n.js", "sms.js", "holidays.js", "extra.js", "cats.js", "income.js", "chart.js", "install.js", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  // cache: "reload" → 브라우저에 남은 옛 파일 말고 새 파일을 받기
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  // 문자 앱에서 "공유"한 내용 받기: 서버로 보내지 않고 폰 안에서 앱에 넘깁니다.
  if (e.request.method === "POST" && new URL(e.request.url).pathname.endsWith("/share")) {
    e.respondWith(
      e.request.formData().then((data) => {
        const text = data.get("text") || data.get("title") || "";
        return Response.redirect("./index.html#sms=" + encodeURIComponent(text), 303);
      })
    );
    return;
  }
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
