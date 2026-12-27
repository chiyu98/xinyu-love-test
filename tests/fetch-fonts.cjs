/* 自托管字体抓取脚本（Node 18+）
 * 1. 扫描站内全部 HTML / CSS / JS 的非 ASCII 字符 + 可打印 ASCII；
 * 2. 中文用 Google Fonts text= 子集接口按块抓取 woff2（变体字体，单块覆盖多字重）；
 * 3. 拉丁字体（Fraunces / DM Sans）抓取 latin 子集；
 * 4. 输出 assets/fonts/*.woff2 与 assets/css/fonts.css。
 * 用法：node tests/fetch-fonts.cjs
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const OUT_FONT = path.join(ROOT, 'assets', 'fonts');
const OUT_CSS = path.join(ROOT, 'assets', 'css', 'fonts.css');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const EXTRA = '，。、；：？！“”‘’（）【】《》「」『』〈〉〔〕…—–·～×÷≈≤≥→←↑↓↻◌✦♥♡★☆•©®°′″¥€£％＋－＝';

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['fonts', 'icons', 'tests', 'node_modules', '.git'].includes(e.name)) continue;
      walk(p, out);
    } else if (/\.(html|js|css)$/.test(e.name)) {
      out.push(p);
    }
  }
  return out;
}

function collectText() {
  const set = new Set();
  for (const f of walk(ROOT, [])) {
    if (f === OUT_CSS) continue;
    const s = fs.readFileSync(f, 'utf8');
    for (const ch of s) if (ch.codePointAt(0) > 0x7f) set.add(ch);
  }
  for (const ch of EXTRA) set.add(ch);
  let ascii = '';
  for (let c = 0x20; c < 0x7f; c++) ascii += String.fromCharCode(c);
  return ascii + [...set].sort().join('');
}

function chunksOf(text, size) {
  const arr = Array.from(text);
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size).join(''));
  return out;
}

function parseBlocks(css) {
  const blocks = [];
  const re = /@font-face\s*\{([\s\S]*?)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const body = m[1];
    const get = (k) => {
      const r = new RegExp(k + ':\\s*([^;]+);').exec(body);
      return r ? r[1].trim() : '';
    };
    const url = /url\(([^)]+)\)/.exec(body);
    blocks.push({
      family: get('font-family').replace(/^['"]|['"]$/g, ''),
      style: get('font-style') || 'normal',
      weight: get('font-weight') || '400',
      display: get('font-display') || 'swap',
      unicodeRange: get('unicode-range'),
      url: url ? url[1] : '',
    });
  }
  return blocks;
}

async function fetchCss(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error('HTTP ' + r.status + ' for ' + url.slice(0, 120));
  return r.text();
}

function isKit(css) {
  const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((x) => x[1]);
  return urls.length > 0 && urls.every((u) => /\/l\/font\?kit=/.test(u));
}

/* 抓取一个中文块；如果不是单文件 kit（被切成了很多片），递归二分 */
async function fetchCjkChunk(spec, text, depth) {
  const url = 'https://fonts.googleapis.com/css2?family=' + spec + '&display=swap&text=' + encodeURIComponent(text);
  const css = await fetchCss(url);
  if (isKit(css)) return [{ text, css }];
  const arr = Array.from(text);
  if (arr.length <= 30 || depth > 5) throw new Error('chunk too fragmented: ' + arr.length + ' chars');
  const mid = Math.ceil(arr.length / 2);
  const left = await fetchCjkChunk(spec, arr.slice(0, mid).join(''), depth + 1);
  const right = await fetchCjkChunk(spec, arr.slice(mid).join(''), depth + 1);
  return left.concat(right);
}

async function main() {
  fs.mkdirSync(OUT_FONT, { recursive: true });
  const text = collectText();
  console.log('text chars:', Array.from(text).length);
  const manifest = [];
  const rules = [];
  const cache = new Map(); // url -> local filename

  async function download(url, base) {
    if (cache.has(url)) return cache.get(url);
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!r.ok) throw new Error('download failed ' + r.status + ' ' + url.slice(0, 100));
    const buf = Buffer.from(await r.arrayBuffer());
    const hash = crypto.createHash('sha1').update(base + '|' + url).digest('hex').slice(0, 6);
    const name = base + '-' + hash + '.woff2';
    fs.writeFileSync(path.join(OUT_FONT, name), buf);
    cache.set(url, name);
    manifest.push({ name, bytes: buf.length, base });
    return name;
  }

  /* ---------- 中文字体：分块 + 变体字体 ---------- */
  const cjkFamilies = [
    { slug: 'noto-serif-sc', spec: 'Noto+Serif+SC:wght@500;600;700', chunk: 240 },
    { slug: 'noto-sans-sc', spec: 'Noto+Sans+SC:wght@400;500;600;700', chunk: 240 },
  ];
  for (const fam of cjkFamilies) {
    const parts = chunksOf(text, fam.chunk);
    let index = 0;
    for (const part of parts) {
      index++;
      const pieces = await fetchCjkChunk(fam.spec, part, 0);
      let pieceNo = 0;
      for (const piece of pieces) {
        pieceNo++;
        const blocks = parseBlocks(piece.css);
        let local = '';
        for (const b of blocks) {
          if (!local) local = await download(b.url, fam.slug + '-' + index + (pieces.length > 1 ? '-' + pieceNo : ''));
          rules.push({
            family: b.family,
            style: b.style,
            weight: b.weight,
            display: b.display,
            file: local,
            unicodeRange: b.unicodeRange,
            note: 'chunk ' + index + ' (' + Array.from(piece.text).length + ' chars) ' + fam.slug,
          });
        }
        console.log(fam.slug, 'chunk', index, 'chars', Array.from(piece.text).length, 'blocks', blocks.length, 'weights', [...new Set(blocks.map((b) => b.weight))].join('/'), '->', local);
      }
    }
  }

  /* ---------- 拉丁字体：整包 latin 子集 ---------- */
  const latinFamilies = [
    { slug: 'fraunces', spec: 'Fraunces:ital,wght@0,600;0,700;1,600;1,700' },
    { slug: 'dm-sans', spec: 'DM+Sans:wght@500;600;700' },
  ];
  for (const fam of latinFamilies) {
    const css = await fetchCss('https://fonts.googleapis.com/css2?family=' + fam.spec + '&display=swap');
    const blocks = parseBlocks(css).filter((b) => /U\+0000-00FF/.test(b.unicodeRange));
    let n = 0;
    for (const b of blocks) {
      n++;
      const local = await download(b.url, fam.slug + '-' + b.style + '-' + b.weight.replace(/\s+/g, '_'));
      rules.push({
        family: b.family,
        style: b.style,
        weight: b.weight,
        display: b.display,
        file: local,
        unicodeRange: b.unicodeRange,
        note: fam.slug + ' latin ' + b.style + ' ' + b.weight,
      });
    }
    console.log(fam.slug, 'latin blocks', blocks.length);
  }

  /* ---------- 输出 fonts.css ---------- */
  const lines = [];
  lines.push('/* =========================================================');
  lines.push('   心屿 XINYU · 自托管字体（由 tests/fetch-fonts.cjs 生成）');
  lines.push('   Noto Serif SC 500/600/700 · Noto Sans SC 400/500/600/700');
  lines.push('   Fraunces italic/regular 600/700 · DM Sans 500/600/700');
  lines.push('   全部为本机静态文件，离线可用，不请求任何第三方域名。');
  lines.push('   ========================================================= */');
  let lastFamily = '';
  for (const r of rules) {
    if (r.family !== lastFamily) {
      lines.push('');
      lines.push('/* ' + r.family + ' */');
      lastFamily = r.family;
    }
    lines.push('@font-face {');
    lines.push('  font-family: "' + r.family + '";');
    lines.push('  font-style: ' + r.style + ';');
    lines.push('  font-weight: ' + r.weight + ';');
    lines.push('  font-display: ' + r.display + ';');
    lines.push('  src: url("../fonts/' + r.file + '") format("woff2");');
    if (r.unicodeRange) lines.push('  unicode-range: ' + r.unicodeRange + ';');
    lines.push('}');
  }
  fs.writeFileSync(OUT_CSS, lines.join('\n') + '\n', 'utf8');
  const total = manifest.reduce((a, b) => a + b.bytes, 0);
  fs.writeFileSync(path.join(__dirname, 'fonts-manifest.json'), JSON.stringify({ totalBytes: total, files: manifest, rules: rules.length }, null, 2));
  console.log('done. rules', rules.length, 'files', manifest.length, 'total', (total / 1024).toFixed(1) + ' KB');
  for (const m of manifest) console.log('  ', m.name, (m.bytes / 1024).toFixed(1) + ' KB');
}

main().catch((e) => { console.error('ERR', e); process.exit(1); });
