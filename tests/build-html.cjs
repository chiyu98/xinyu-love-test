/* 把 index.template.html 与 assets/css、assets/js 合成单文件 index.html。
 *
 * 为什么：页面样式与脚本全部内联后，HTML 一到就能直接渲染首页，
 * 不再等 6 个 CSS + 8 个 JS 的额外请求；弱网 / 跨境线路下少一次往返就少一次卡住的机会。
 * 字体仍外置（font-display: swap，加载失败自动用系统字体兜底）。
 *
 * 用法：node tests/build-html.cjs（node tests/build-sw.cjs 会自动先调用它）
 * 请编辑 index.template.html 与 assets/css、assets/js 源文件，不要直接改生成的 index.html。
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const TEMPLATE = path.join(ROOT, 'index.template.html');
const OUT = path.join(ROOT, 'index.html');

// 期望被模板引用的脚本（顺序即加载顺序）；CSS 取 assets/css 下全部 .css
const JS_FILES = [
  'data.js', 'charts.js', 'views-home.js', 'views-result.js', 'views-result-more.js',
  'poster.js', 'overlays.js', 'app.js',
];

function inlineCss(rel) {
  const file = path.join(ROOT, rel);
  let css = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  // 样式表原本位于 assets/css/，内联到根目录页面后把 ../fonts/ 这类相对路径改写成 ./assets/...
  css = css.replace(/url\((["']?)\.\.\/([^)"']+)\1\)/g, (m, q, p) => `url(${q}./assets/${p}${q})`);
  if (/url\(\s*["']?\.\.\//.test(css)) throw new Error('存在未改写的相对 url(): ' + rel);
  if (/<\/style/i.test(css)) throw new Error('CSS 中出现 </style>，无法安全内联: ' + rel);
  return `<style data-inlined="${rel}">\n${css.trim()}\n</style>`;
}

function inlineJs(rel) {
  const file = path.join(ROOT, rel);
  let js = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  if (/<\/script/i.test(js)) js = js.replace(/<\/script/gi, '<\\/script');
  return `<script data-inlined="${rel}">\n${js.trim()}\n</script>`;
}

function buildHtml() {
  let html = fs.readFileSync(TEMPLATE, 'utf8');
  const cssDone = [];
  const jsDone = [];

  html = html.replace(/^[ \t]*<link rel="stylesheet" href="\.\/(assets\/css\/[a-z0-9-]+\.css)">[ \t]*$/gm, (m, rel) => {
    cssDone.push(rel);
    return inlineCss(rel);
  });
  html = html.replace(/^[ \t]*<script src="\.\/(assets\/js\/[a-z0-9-]+\.js)" defer><\/script>[ \t]*$/gm, (m, rel) => {
    jsDone.push(rel);
    return inlineJs(rel);
  });

  if (/<link rel="stylesheet"/.test(html)) throw new Error('模板中还有未内联的样式表标签');
  if (/<script[^>]+src=/.test(html)) throw new Error('模板中还有未内联的脚本标签');

  const expectCss = fs.readdirSync(path.join(ROOT, 'assets/css')).filter((f) => f.endsWith('.css')).sort();
  const missing = expectCss.filter((f) => !cssDone.includes('assets/css/' + f))
    .concat(JS_FILES.filter((f) => !jsDone.includes('assets/js/' + f)));
  if (missing.length) throw new Error('index.template.html 未引用以下源文件，无法内联：' + missing.join(', '));

  fs.writeFileSync(OUT, html, 'utf8');
  return { bytes: Buffer.byteLength(html, 'utf8'), css: cssDone.length, js: jsDone.length };
}

module.exports = { buildHtml, JS_FILES };

if (require.main === module) {
  const r = buildHtml();
  console.log(`index.html built: inline ${r.css} css + ${r.js} js, ${(r.bytes / 1024).toFixed(1)} KB`);
}
