// 圏外でも動かすための仕組み（Service Worker）。
// FILES を全部保存できたときだけ、新しい版に切りかわる。haru.html（春のページ）と bgm（曲）は保存しない
importScripts("files.js");
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
});
// 新しい版への切りかえは、ページから「今なら大丈夫」と言われたときだけ（遊んでいる途中や、読みこみの途中で混ざるのを防ぐ）
self.addEventListener("message", (e) => { if (e.data === "switch") self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  // 消すのは、第2話の古い版だけ（同じ場所にある第1話の保存には触らない）
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("tayori-02-") && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith("/haru.html") || u.pathname.includes("/bgm/")) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
