/* =========================================================
   心屿 XINYU · Service Worker（离线可用 + 弱网不卡死）
   由 tests/build-sw.cjs 生成，请勿手改本文件。
   策略：
   - 安装：限并发逐个预缓存页面、图标、清单、字体；单个失败/超时不影响安装；
   - 页面导航：缓存优先（命中立即返回，不等网络），未命中再走网络，最后兜底离线提示页；
   - 其它静态资源：cache-first，未命中再走网络并回写；
   - 更新：页面、样式、脚本全部内联在 index.html 中，版本号随内容哈希变化，新 SW 激活后整套替换。
   修改静态文件后重新运行 node tests/build-sw.cjs 并发布。
   ========================================================= */
'use strict';

const VERSION = 'v2-8fbe6d1fd6';
const CACHE = 'xinyu-precache-' + VERSION;
const PRECACHE = [
  "index.html",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/favicon-32.png",
  "assets/icons/favicon.svg",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  "manifest.webmanifest",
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
  "assets/fonts/noto-serif-sc-5-410e4a.woff2"
];
const FETCH_TIMEOUT = 12000;

function fetchWithTimeout(input, init, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms || FETCH_TIMEOUT);
  const options = Object.assign({}, init || {}, { signal: ctrl.signal });
  return fetch(input, options).finally(() => clearTimeout(timer));
}

// 单个文件缓存：失败或超时只跳过这一个，运行期用到时还会按需补缓存。
// index.html 强制回源（cache: reload），其余文件（字体 / 图标 / manifest）优先复用页面刚加载的 HTTP 缓存，
// 不再把几百 KB 字体重新下载一遍，安装更快、也更省流量。
function cacheFile(cache, url) {
  const init = url === 'index.html' ? { cache: 'reload' } : {};
  return fetchWithTimeout(new Request(url, init), null, 20000)
    .then((res) => (res && res.ok ? cache.put(url, res) : undefined))
    .catch(() => undefined);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 最多 4 个并发，避免慢网下十几个请求互相抢占
    const queue = PRECACHE.slice();
    const workers = [];
    for (let i = 0; i < 4; i++) {
      workers.push((async () => {
        while (queue.length) await cacheFile(cache, queue.shift());
      })());
    }
    await Promise.all(workers);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k.startsWith('xinyu-precache-') && k !== CACHE).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

function offlinePage() {
  return new Response(
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>心屿 · 暂时离线</title></head>' +
    '<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;' +
    'background:#F6F0E6;color:#241B22;text-align:center;font-family:\'PingFang SC\',\'Microsoft YaHei\',sans-serif">' +
    '<div><p style="margin:0 0 14px;font-size:12px;letter-spacing:.34em;color:#6B5E6A">XINYU</p>' +
    '<h1 style="margin:0 0 10px;font-size:22px">心屿暂时离线了</h1>' +
    '<p style="margin:0 0 22px;font-size:14px;line-height:1.7;color:#6B5E6A">联网后再打开一次，就能继续使用。</p>' +
    '<button type="button" onclick="location.reload()" style="border:0;border-radius:999px;padding:12px 26px;' +
    'background:#F15B4A;color:#fff;font-size:15px;font-weight:600">重新加载</button></div></body></html>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 页面导航：缓存优先。index.html 已内联全部样式与脚本，且随 CACHE 版本整体更新，
  // 所以命中缓存可直接返回，弱网/被阻断/断网时都不会卡在等网络。
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match('index.html');
      if (cached) return cached;
      try {
        const res = await fetchWithTimeout(req, { cache: 'no-store' }, FETCH_TIMEOUT);
        if (res && res.ok) await cache.put('index.html', res.clone()).catch(() => undefined);
        return res;
      } catch (e) {
        return offlinePage();
      }
    })());
    return;
  }

  // 其它静态资源（字体、图标、manifest）：缓存优先，未命中再走网络并回写
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const res = await fetchWithTimeout(req, null, FETCH_TIMEOUT);
      if (res && res.ok && res.type === 'basic') await cache.put(req, res.clone()).catch(() => undefined);
      return res;
    } catch (e) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
