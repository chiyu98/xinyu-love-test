/* =========================================================
   心屿 XINYU · Service Worker（离线可用）
   由 tests/build-sw.cjs 生成，请勿手改本文件。
   策略：
   - 预缓存：首访时缓存全部页面、样式、脚本、字体、图标；
   - 导航请求：network-first（拿到最新页面），断网回退缓存 index.html；
   - 静态资源：cache-first，后台不打扰；缓存未命中再用网络并回写。
   更新：修改静态文件后重新运行 node tests/build-sw.cjs 并发布。
   ========================================================= */
'use strict';

const VERSION = 'v1-fa0bf15fa7';
const CACHE = 'xinyu-precache-' + VERSION;
const PRECACHE = [
  "assets/css/base.css",
  "assets/css/fonts.css",
  "assets/css/home.css",
  "assets/css/modals.css",
  "assets/css/result.css",
  "assets/css/test.css",
  "assets/fonts/dm-sans-normal-500-7bf8fb.woff2",
  "assets/fonts/fraunces-italic-600-23f72a.woff2",
  "assets/fonts/fraunces-normal-600-5f1c92.woff2",
  "assets/fonts/noto-sans-sc-1-2e6138.woff2",
  "assets/fonts/noto-sans-sc-2-fe80e4.woff2",
  "assets/fonts/noto-sans-sc-3-1fa73e.woff2",
  "assets/fonts/noto-sans-sc-4-d533e5.woff2",
  "assets/fonts/noto-sans-sc-5-199ce9.woff2",
  "assets/fonts/noto-serif-sc-1-7acced.woff2",
  "assets/fonts/noto-serif-sc-2-016b83.woff2",
  "assets/fonts/noto-serif-sc-3-4d010a.woff2",
  "assets/fonts/noto-serif-sc-4-1ad763.woff2",
  "assets/fonts/noto-serif-sc-5-410e4a.woff2",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/favicon-32.png",
  "assets/icons/favicon.svg",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  "assets/js/app.js",
  "assets/js/charts.js",
  "assets/js/data.js",
  "assets/js/overlays.js",
  "assets/js/poster.js",
  "assets/js/views-home.js",
  "assets/js/views-result-more.js",
  "assets/js/views-result.js",
  "index.html",
  "manifest.webmanifest"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('xinyu-precache-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 页面导航：优先网络，离线回退到缓存的 index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html')).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // 静态资源：缓存优先
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
