/* =========================================================
   心屿 · 弱网 / 卡顿韧性实测（真实 Edge / Chromium，headless）
   自带本地 HTTP 服务（默认 127.0.0.1:8799），可模拟：
   - 慢速分片返回 HTML（验证 HTML 未下完就能看到启动占位与品牌）
   - 脚本损坏（验证 8 秒守护 + 报错兜底会切换成可重试提示）
   - 已访问过的用户遇到“网络完全无响应”（验证 SW 缓存优先：立刻打开，不等网络）
   - 首屏自包含（验证样式 / 脚本已内联，不再发起任何 css / js 请求）
   用法：node tests/resilience.cjs
   ========================================================= */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = Number(process.env.RESILIENCE_PORT || 8799);
const BASE = `http://127.0.0.1:${PORT}/`;

let passed = 0;
let failedN = 0;
const failedNames = [];
function check(name, ok, detail) {
  if (ok) {
    passed++;
    console.log('  PASS  ' + name + (process.env.VERBOSE && detail !== undefined ? '  -> ' + detail : ''));
  } else {
    failedN++;
    failedNames.push(name);
    console.log('  FAIL  ' + name + (detail !== undefined ? '  -> ' + detail : ''));
  }
}
function section(title) { console.log('\n=== ' + title + ' ==='); }

/* ---------------- 可切换模式的静态服务 ---------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};
const mode = { slowHtmlMs: 0, hang: false, broken: false };
const sockets = new Set();

function readIndex() {
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  if (mode.broken) {
    // 只破坏 app.js 这一块内联脚本（其它文件里也有同名解构，不能全局替换）
    const marker = '<script data-inlined="assets/js/app.js">';
    const at = html.indexOf(marker);
    const broken = html.slice(at).replace('const X = window.XINYU;', 'const X = window.XINYU_MISSING;');
    if (at < 0 || broken === html.slice(at)) throw new Error('未能注入脚本故障');
    html = html.slice(0, at) + broken;
  }
  return html;
}

const server = http.createServer((req, res) => {
  if (mode.hang) {
    // 模拟“连上了但一直没响应”：不写任何字节，也不结束连接
    return;
  }
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  let rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep) && file !== ROOT) { res.writeHead(403); res.end(); return; }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }

  if (rel === 'index.html' && mode.slowHtmlMs > 0) {
    // 先把 <head>（含内联样式）与启动占位发出去，再故意停顿，模拟很慢的 HTML 流
    const html = readIndex();
    const splitAt = html.indexOf('<!-- 结果生成中的过渡层 -->');
    const head = html.slice(0, splitAt);
    const rest = html.slice(splitAt);
    res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
    res.write(head);
    setTimeout(() => { try { res.end(rest); } catch (e) { /* ignore */ } }, mode.slowHtmlMs);
    return;
  }

  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  if (rel === 'index.html') res.end(readIndex());
  else fs.createReadStream(file).pipe(res);
});
server.on('connection', (s) => { sockets.add(s); s.on('close', () => sockets.delete(s)); });

function listen() {
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));
}
function closeServer() {
  return new Promise((resolve) => {
    for (const s of sockets) { try { s.destroy(); } catch (e) { /* ignore */ } }
    server.close(() => resolve());
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- 用例 ---------------- */
async function testSlowFirstPaint(browser) {
  section('慢速 HTML 流：不等下完就看到品牌与启动占位');
  mode.slowHtmlMs = 0; mode.hang = false; mode.broken = false;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-CN' });
  const page = await ctx.newPage();
  const reqs = [];
  page.on('request', (r) => reqs.push({ url: r.url().replace(BASE, './'), type: r.resourceType() }));
  mode.slowHtmlMs = 2000;

  const t0 = Date.now();
  await page.goto(BASE, { waitUntil: 'commit', timeout: 15000 });
  const bootSeen = await page.waitForSelector('#boot', { state: 'visible', timeout: 1500 }).then(() => Date.now() - t0).catch(() => -1);
  const boot = await page.evaluate(() => {
    const el = document.getElementById('boot');
    if (!el) return null;
    return {
      bg: getComputedStyle(document.body).backgroundColor,
      status: (document.getElementById('boot-status') || {}).textContent || '',
      name: (el.querySelector('.boot-name') || {}).textContent || '',
      viewFilled: (document.getElementById('view') || {}).innerHTML.length > 200,
    };
  }).catch(() => null);
  check('HTML 未下完时启动占位已可见（< 1.5s）', bootSeen > 0, 'bootSeen=' + bootSeen + 'ms');
  check('占位带品牌与奶油纸底色', !!boot && boot.bg === 'rgb(246, 240, 230)' && boot.status.includes('正在准备') && boot.name === '心屿', JSON.stringify(boot));

  const homeAt = await page.waitForSelector('.home-page', { timeout: 15000 }).then(() => Date.now() - t0).catch(() => -1);
  const done = await page.evaluate(() => ({
    ready: window.__XINYU_READY__ === true,
    boot: !!document.getElementById('boot'),
    cards: document.querySelectorAll('.type-card').length,
    h1: (document.querySelector('h1') || {}).innerText.replace(/\s+/g, ''),
  }));
  check('剩余 HTML 到达后正常进入首页，占位被替换', homeAt > 0 && done.ready && !done.boot && done.cards === 4 && done.h1.includes('你是怎样去爱的'), JSON.stringify({ homeAt, ...done }));
  check('首屏不再请求任何外置 css / js（sw.js 除外）', (() => {
    const bad = reqs.filter((r) => /\.(css|js)(\?|$)/.test(r.url) && !/sw\.js(\?|$)/.test(r.url));
    return bad.length === 0;
  })(), reqs.map((r) => r.url).join(', '));
  const hasInline = await page.evaluate(() => ({
    css: !!document.querySelector('style[data-inlined="assets/css/base.css"]'),
    js: !!document.querySelector('script[data-inlined="assets/js/app.js"]'),
  }));
  check('index.html 为单文件自包含构建', hasInline.css && hasInline.js, JSON.stringify(hasInline));
  mode.slowHtmlMs = 0;
  await ctx.close();
}

async function testBrokenScript(browser) {
  section('脚本损坏：启动守护给出可重试提示');
  mode.slowHtmlMs = 0; mode.hang = false; mode.broken = true;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-CN' });
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(BASE, { waitUntil: 'commit', timeout: 15000 });
  const failedSeen = await page.waitForSelector('#boot.is-failed', { state: 'visible', timeout: 5000 }).then(() => Date.now() - t0).catch(() => -1);
  const ui = await page.evaluate(() => {
    const btn = document.getElementById('boot-retry');
    const tip = document.querySelector('.boot-tip');
    return {
      status: (document.getElementById('boot-status') || {}).textContent || '',
      retryShown: !!btn && getComputedStyle(btn).display !== 'none',
      tipShown: !!tip && getComputedStyle(tip).display !== 'none',
      cardVisible: !!document.querySelector('.home-page'),
    };
  }).catch(() => ({}));
  check('脚本异常时 5 秒内切换为失败提示', failedSeen > 0, 'after ' + failedSeen + 'ms');
  check('失败提示含重新加载按钮与说明', ui.status === '页面没有加载成功' && ui.retryShown && ui.tipShown && !ui.cardVisible, JSON.stringify(ui));
  const reloaded = await Promise.all([
    page.waitForNavigation({ waitUntil: 'commit', timeout: 8000 }).catch(() => null),
    page.click('#boot-retry'),
  ]);
  check('点击“重新加载”会真正刷新页面', !!reloaded[0]);
  mode.broken = false;
  await ctx.close();
}

async function testHangingNetworkWithCache(browser) {
  section('回访用户 · 网络完全无响应：SW 缓存优先立刻打开');
  mode.slowHtmlMs = 0; mode.hang = false; mode.broken = false;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-CN' });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle', timeout: 20000 });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
  const cacheState = await page.evaluate(async () => {
    const keys = await caches.keys();
    const key = keys.find((k) => k.startsWith('xinyu-precache-'));
    const cache = await caches.open(key);
    const reqs = await cache.keys();
    const urls = reqs.map((r) => new URL(r.url).pathname);
    return {
      key,
      count: reqs.length,
      index: urls.filter((u) => u.endsWith('/index.html')).length,
      fonts: urls.filter((u) => u.endsWith('.woff2')).length,
    };
  });
  check('预缓存包含页面与全部字体', cacheState.index === 1 && cacheState.fonts === 13 && cacheState.count >= 21, JSON.stringify(cacheState));

  // 网络“挂起”：服务端接受连接但永不响应
  mode.hang = true;
  const t0 = Date.now();
  const reloaded = await page.reload({ waitUntil: 'domcontentloaded', timeout: 12000 }).then(() => true).catch(() => false);
  const homeSeen = await page.waitForSelector('.home-page', { timeout: 3000 }).then(() => Date.now() - t0).catch(() => -1);
  const info = await page.evaluate(() => ({
    h1: (document.querySelector('h1') || {}).innerText.replace(/\s+/g, ''),
    cards: document.querySelectorAll('.type-card').length,
    controller: !!navigator.serviceWorker.controller,
    ready: window.__XINYU_READY__ === true,
  })).catch(() => ({}));
  check('网络完全无响应时重新加载，3 秒内打开首页', reloaded && homeSeen > 0 && homeSeen < 3000, 'homeSeen=' + homeSeen + 'ms');
  check('无网络时页面内容完整可用', !!info.ready && info.cards === 4 && info.h1.includes('你是怎样去爱的'), JSON.stringify(info));

  // 无网络时在应用内点进答题页也不应发愁（同页 hash 路由）
  await page.click('.hero-actions [data-start-test]');
  await page.waitForSelector('.option-btn', { timeout: 3000 }).catch(() => {});
  check('无网络时仍可开始答题', (await page.locator('.option-btn').count()) === 4);

  // 恢复网络：下一次刷新能拿到最新内容（此处只验证服务恢复）
  mode.hang = false;
  await sleep(200);
  await ctx.close();
}

(async () => {
  await listen();
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  try {
    await testSlowFirstPaint(browser);
    await testBrokenScript(browser);
    await testHangingNetworkWithCache(browser);
  } catch (e) {
    failedN++;
    failedNames.push('UNCAUGHT: ' + (e && e.message ? e.message.split('\n')[0] : e));
    console.error('\n!! 未捕获异常：', e);
  } finally {
    await browser.close();
    await closeServer();
  }
  console.log(`\n===== 韧性实测汇总：${passed} 通过 / ${failedN} 失败 =====`);
  if (failedNames.length) console.log('失败项：\n - ' + failedNames.join('\n - '));
  process.exitCode = failedN ? 1 : 0;
})();
