/* 生成 sw.js：扫描运行期需要的静态文件并写入预缓存清单。
 * 用法：node tests/build-sw.cjs
 * 每次改动静态资源后重新运行，并用版本号（APP_VERSION）或文件哈希做缓存键。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const SKIP_DIRS = new Set(['tests', 'node_modules', '.git']);
const files = [];

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) walk(p);
    } else {
      files.push(path.relative(ROOT, p).split(path.sep).join('/'));
    }
  }
}
walk(ROOT);
// 运行期清单：排除 sw.js 自身、README、sourcemap 以及 .gitignore / .nojekyll 等点文件
const precache = files.filter((f) => f !== 'sw.js' && f !== 'README.md' && !f.endsWith('.map') && !path.basename(f).startsWith('.')).sort();
const hash = crypto.createHash('sha256');
for (const f of precache) {
  hash.update(f + ':');
  hash.update(fs.readFileSync(path.join(ROOT, f)));
}
const version = 'v1-' + hash.digest('hex').slice(0, 10);

const sw = `/* =========================================================
   心屿 XINYU · Service Worker（离线可用）
   由 tests/build-sw.cjs 生成，请勿手改本文件。
   策略：
   - 预缓存：首访时缓存全部页面、样式、脚本、字体、图标；
   - 导航请求：network-first（拿到最新页面），断网回退缓存 index.html；
   - 静态资源：cache-first，后台不打扰；缓存未命中再用网络并回写。
   更新：修改静态文件后重新运行 node tests/build-sw.cjs 并发布。
   ========================================================= */
'use strict';

const VERSION = '${version}';
const CACHE = 'xinyu-precache-' + VERSION;
const PRECACHE = ${JSON.stringify(precache, null, 2)};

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
`;
fs.writeFileSync(path.join(ROOT, 'sw.js'), sw, 'utf8');
console.log('sw.js written:', version, 'precache', precache.length, 'files');
console.log(precache.join('\n'));
