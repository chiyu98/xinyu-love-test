/* =========================================================
   心屿 · 端到端实测（真实 Edge / Chromium，headless）
   覆盖：
   - desktop : 首页 / 键盘答题 / 刷新续答 / 退出续答 / 记录内继续 /
                完整作答 / 2.5s 分析过场 / 揭晓 / 结果页 / 练习勾选持久化 /
                子导航滚动 / 复制说明书 / 海报生成·预览·复制·下载 /
                记录打开·删除 / 删除当前报告 / 缺失页 / 类型预览弹窗 /
                邀请文案 / 控制台与 4xx 监听
   - mobile  : 390×844 触屏全流程（作答 / 结果 / 海报 / 记录）
   - reduced : prefers-reduced-motion 下的快节奏过场与无粒子
   - offline : Service Worker 预缓存 / 离线刷新 / 离线答题 / 离线海报
   - file    : file:// 直接打开（无服务器）可用
   用法：node tests/e2e.cjs [all|desktop|mobile|reduced|offline|file]
   需先启动静态服务：python -m http.server 8765 --bind 127.0.0.1
   ========================================================= */
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const vm = require('vm');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8765/';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

const sandbox = { console };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js/data.js'), 'utf8'), sandbox);
const X = sandbox.XINYU;
const FULL = [1, 1, 2, 0, 1, 2, 0, 1, 2, 2];
const ANS = {
  secure: [0, 0, 1, 1, 2, 3, 1, 2, 3, 1],
  anxious: [2, 1, 3, 2, 3, 0, 2, 0, 1, 0],
  avoidant: [3, 2, 2, 0, 1, 2, 0, 1, 2, 2],
  fearful: [3, 1, 2, 2, 0, 2, 0, 3, 1, 3],
};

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

function monitor(page) {
  const log = { errors: [], warnings: [], failed: [], pageErrors: [] };
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error') log.errors.push(t);
    else if (m.type() === 'warning') log.warnings.push(t);
  });
  page.on('pageerror', (e) => { log.pageErrors.push(e.message); log.errors.push('pageerror: ' + e.message); });
  page.on('response', (r) => { if (r.status() >= 400) log.failed.push(r.status() + ' ' + r.url()); });
  page.on('requestfailed', (r) => {
    const f = r.failure();
    const errorText = f ? f.errorText : '';
    // 页面重载 / 离开 / SW 接管的瞬间，浏览器会主动取消仍在进行的 favicon 与字体请求（net::ERR_ABORTED）。
    // 字体走 font-display: swap，取消后自动使用系统字体兜底，不代表资源缺失；单独计数、不计入失败。
    if (errorText === 'net::ERR_ABORTED' && /\/assets\/(icons\/favicon\.|fonts\/)/.test(r.url())) {
      if (/\/assets\/fonts\//.test(r.url())) log.abortedFonts = (log.abortedFonts || 0) + 1;
      else log.abortedFavicon = (log.abortedFavicon || 0) + 1;
      return;
    }
    const msg = 'requestfailed ' + r.url() + ' :: ' + errorText;
    log.failed.push(msg);
    if (process.env.E2E_TRACE) console.log('  [reqfail] ' + msg + ' | page=' + page.url() + ' | t=' + Date.now());
  });
  log.mark = () => { log.errors = []; log.warnings = []; log.failed = []; log.pageErrors = []; };
  return log;
}

const waitCount = (page, n) => page.waitForFunction((v) => {
  const el = document.querySelector('.test-count strong');
  return !!el && el.textContent.trim() === v;
}, String(n).padStart(2, '0'), { timeout: 8000 });
const waitHash = (page, h) => page.waitForFunction((v) => location.hash.startsWith(v), h, { timeout: 10000 });
const waitToast = (page, text) => page.waitForFunction((v) => {
  const el = document.querySelector('#toast');
  return !!el && el.classList.contains('is-show') && el.textContent.includes(v);
}, text, { timeout: 5000 });
const getToast = (page) => page.evaluate(() => {
  const el = document.querySelector('#toast');
  return { text: el ? el.textContent : '', show: el ? el.classList.contains('is-show') : false };
});
const getClipboard = (page) => page.evaluate(() => navigator.clipboard.readText());
async function checkNoOverflow(label, page) {
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  check(label, m.sw <= m.iw, JSON.stringify(m));
}
async function checkCleanText(label, page) {
  const hit = await page.evaluate(() => {
    const t = document.body.innerText || '';
    const m = t.match(/undefined|NaN|\[object Object\]/);
    return m ? t.slice(Math.max(0, t.indexOf(m[0]) - 30), t.indexOf(m[0]) + 40) : '';
  });
  check(label, !hit, hit);
}
async function freshHome(page) {
  // 不用 networkidle：13 个字体子集是懒加载的，跨境弱网下可能比首页晚好几秒，
  // 会让“网络空闲”迟迟不成立。改为等页面骨架 + 关键字体就绪（最多 30 秒）。
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) { /* ignore */ } });
  // 先等这次打开请求的字体都落地，再 reload：否则 reload 会取消仍在下载的字体（net::ERR_ABORTED），被监听误记为失败
  await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 30000 }).catch(() => {});
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.home-page');
  await page.waitForFunction(() =>
    document.fonts.check('700 48px "Noto Serif SC"') &&
    document.fonts.check('400 16px "Noto Sans SC"') &&
    document.fonts.check('italic 600 24px "Fraunces"') &&
    document.fonts.check('500 14px "DM Sans"'), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(350);
}

/* =========================================================
   1. DESKTOP FULL FLOW
   ========================================================= */
async function desktopFlow(browser) {
  section('DESKTOP · 首页与键盘答题');
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 }, locale: 'zh-CN',
    permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const log = monitor(page);
  await freshHome(page);

  check('首页标题正确', (await page.title()) === '你是怎样去爱的？｜心屿 · 恋爱依恋图鉴', await page.title());
  await checkNoOverflow('首页无横向溢出', page);
  await checkCleanText('首页无 undefined / NaN', page);
  check('首页自托管字体已加载', await page.evaluate(() =>
    document.fonts.check('700 48px "Noto Serif SC"') &&
    document.fonts.check('400 16px "Noto Sans SC"') &&
    document.fonts.check('italic 600 24px "Fraunces"') &&
    document.fonts.check('500 14px "DM Sans"')));
  check('初始记录徽标为 0', (await page.locator('.site-header [data-history-count]').innerText()).trim() === '0');

  // manifest & 图标
  const manifest = await page.evaluate(() => fetch('./manifest.webmanifest').then((r) => r.json()));
  check('manifest 字段完整', manifest.name === '心屿 · 恋爱依恋图鉴' && manifest.short_name === '心屿' &&
    manifest.display === 'standalone' && manifest.start_url === './' && manifest.scope === './' &&
    manifest.theme_color === '#F6F0E6' && manifest.background_color === '#F6F0E6' &&
    Array.isArray(manifest.icons) && manifest.icons.length === 3 &&
    manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'), JSON.stringify(manifest).slice(0, 160));
  const iconStatuses = await page.evaluate(async (icons) =>
    Promise.all(icons.map((i) => fetch(i.src).then((r) => r.status))), manifest.icons);
  check('manifest 图标均返回 200', iconStatuses.every((s) => s === 200), iconStatuses.join(','));
  const touchStatus = await page.evaluate(() => fetch('./assets/icons/apple-touch-icon.png').then((r) => r.status));
  check('apple-touch-icon 返回 200', touchStatus === 200, touchStatus);

  // 首页导航滚动
  await page.click('.site-nav [data-scroll="types"]');
  await page.waitForTimeout(1100);
  const nav = await page.evaluate(() => {
    const t = document.getElementById('types').getBoundingClientRect();
    const h = document.querySelector('.site-header');
    return { top: Math.round(t.top), headerH: Math.round(h.getBoundingClientRect().height), scrolled: h.classList.contains('is-scrolled'), y: Math.round(scrollY) };
  });
  check('首页导航平滑滚动到四种姿态', nav.y > 200 && nav.top >= -20 && nav.top <= nav.headerH + 60 && nav.scrolled, JSON.stringify(nav));
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(300);

  // 开始测试
  await page.click('.hero-actions [data-start-test]');
  await waitHash(page, '#/test');
  await page.waitForSelector('.option-btn');
  await page.waitForTimeout(300);
  const t0 = await page.evaluate(() => ({
    count: document.querySelector('.test-count strong').textContent.trim(),
    segs: document.querySelectorAll('.test-seg').length,
    options: [...document.querySelectorAll('.option-btn')].map((b) => b.dataset.option),
    prevDisabled: document.querySelector('[data-test-prev]').disabled,
    nextDisabled: document.querySelector('[data-test-next]').disabled,
    progress: JSON.parse(localStorage.getItem('xinyu.love.progress.v1')),
    title: document.title,
  }));
  check('开始测试进入第 1 题', t0.count === '01' && t0.segs === 10 && t0.options.join(',') === '0,1,2,3', JSON.stringify(t0).slice(0, 200));
  check('第 1 题「上一题」「下一题」初始禁用', t0.prevDisabled && t0.nextDisabled);
  check('开始测试即写入进度', t0.progress && t0.progress.index === 0 && Array.isArray(t0.progress.answers));
  check('答题页标题正确', t0.title.includes('答题中'));
  await checkNoOverflow('答题页无横向溢出', page);

  // 键盘：数字选择 → 自动前进
  await page.keyboard.press('2');
  await page.waitForTimeout(110);
  check('数字键 2 选中 B 选项', (await page.locator('.option-btn.is-selected').getAttribute('data-option')) === '1');
  check('未选中项变暗且下一题可用', (await page.locator('.option-btn.is-dim').count()) === 3 && !(await page.locator('[data-test-next]').isDisabled()));
  await waitCount(page, 2);
  await page.keyboard.press('b');
  await page.waitForTimeout(110);
  check('字母键 b 选中 B 选项', (await page.locator('.option-btn.is-selected').getAttribute('data-option')) === '1');
  await waitCount(page, 3);
  await page.waitForTimeout(120);

  // ArrowLeft 回看
  await page.keyboard.press('ArrowLeft');
  await waitCount(page, 2);
  await page.waitForTimeout(140);
  check('ArrowLeft 回到第 2 题且保留答案', (await page.locator('.option-btn.is-selected').getAttribute('data-option')) === '1');
  await page.keyboard.press('ArrowLeft');
  await waitCount(page, 1);
  await page.waitForTimeout(140);
  check('回到第 1 题且保留答案', (await page.locator('.option-btn.is-selected').getAttribute('data-option')) === '1');

  // Enter 前进
  await page.keyboard.press('Enter');
  await waitCount(page, 2);
  await page.waitForTimeout(120);
  await page.keyboard.press('Enter');
  await waitCount(page, 3);
  await page.waitForTimeout(160);
  const p1 = await page.evaluate(() => ({
    count: document.querySelector('.test-count strong').textContent.trim(),
    done: document.querySelectorAll('.test-seg.is-done').length,
    cur: document.querySelectorAll('.test-seg.is-current').length,
    store: JSON.parse(localStorage.getItem('xinyu.love.progress.v1')),
  }));
  check('Enter 前进回第 3 题', p1.count === '03' && p1.done === 2 && p1.cur === 1, JSON.stringify(p1));
  check('进度写入 localStorage', p1.store.index === 2 && p1.store.answers[0] === 1 && p1.store.answers[1] === 1, JSON.stringify(p1.store));

  // 刷新续答
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.option-btn');
  await page.waitForTimeout(280);
  check('刷新后仍停在第 3 题', (await page.locator('.test-count strong').innerText()).trim() === '03');
  await page.keyboard.press('ArrowLeft');
  await waitCount(page, 2);
  await page.waitForTimeout(140);
  check('刷新后第 2 题答案仍在', (await page.locator('.option-btn.is-selected').getAttribute('data-option')) === '1');
  await page.keyboard.press('ArrowLeft');
  await waitCount(page, 1);
  await page.waitForTimeout(140);
  check('刷新后第 1 题答案仍在', (await page.locator('.option-btn.is-selected').getAttribute('data-option')) === '1');
  await page.keyboard.press('Enter');
  await waitCount(page, 2);
  await page.keyboard.press('Enter');
  await waitCount(page, 3);
  await page.waitForTimeout(150);

  // Escape 退出 → 首页续答入口
  await page.keyboard.press('Escape');
  await page.waitForSelector('.home-page');
  await page.waitForTimeout(380);
  const resume = await page.evaluate(() => ({
    hash: location.hash,
    hint: (document.querySelector('.resume-hint') || {}).innerText || '',
    cta: (document.querySelector('.hero-actions .cta-main') || {}).innerText || '',
    header: (document.querySelector('.header-start') || {}).innerText || '',
  }));
  check('Escape 退出回首页并保留进度', resume.hash === '#/' && resume.hint.includes('上次停在第 3 题') &&
    resume.cta.replace(/\s+/g, ' ').includes('继续上次测试') && resume.cta.includes('2/10') && resume.header.trim() === '继续测试', JSON.stringify(resume));

  // 历史弹窗里的未完成进度
  await page.click('.site-header [data-open-history]');
  await page.waitForSelector('#history-dialog[open]');
  await page.waitForTimeout(420);
  const hp = await page.evaluate(() => ({
    prog: (document.querySelector('#history-dialog .history-progress') || {}).innerText || '',
    empty: !!document.querySelector('#history-dialog .history-empty'),
    open: document.querySelector('#history-dialog').open,
    modalCls: document.documentElement.classList.contains('modal-open'),
  }));
  check('记录弹窗展示未完成进度与空状态', hp.open && hp.modalCls && hp.empty && hp.prog.includes('上次停在第 3 题') && hp.prog.includes('继续作答'), JSON.stringify(hp).slice(0, 220));
  await page.click('#history-dialog [data-continue-test]');
  await waitHash(page, '#/test');
  await page.waitForSelector('.option-btn');
  await page.waitForTimeout(200);
  check('记录弹窗「继续作答」回到断点', (await page.locator('.test-count strong').innerText()).trim() === '03' && (await page.locator('dialog[open]').count()) === 0);

  // 退出按钮
  await page.click('[data-test-exit]');
  await page.waitForSelector('.home-page');
  await page.waitForTimeout(380);
  check('「退出」按钮返回首页并保留进度', (await page.locator('.resume-hint').count()) === 1 &&
    (await page.evaluate(() => JSON.parse(localStorage.getItem('xinyu.love.progress.v1')).index)) === 2);
  await page.click('.hero-actions [data-start-test]');
  await waitHash(page, '#/test');
  await page.waitForSelector('.option-btn');
  await page.waitForTimeout(220);
  check('「继续上次测试」回到断点第 3 题', (await page.locator('.test-count strong').innerText()).trim() === '03');

  // -------------------------------------------------------------
  section('DESKTOP · 完整作答、分析过场与揭晓');
  const exp = X.score(FULL);
  let tLast = 0;
  for (let i = 2; i < 10; i++) {
    if (i === 9) tLast = Date.now();
    await page.click(`.option-btn[data-option="${FULL[i]}"]`);
    if (i < 9) { await waitCount(page, i + 2); await page.waitForTimeout(95); }
  }
  await waitHash(page, '#/result/');
  await page.waitForSelector('#analyzing.is-active', { timeout: 5000 });
  const overlay = await page.evaluate(() => ({
    title: document.querySelector('#analyzing-title').textContent.trim(),
    step: document.querySelector('#analyzing-step').textContent.trim(),
    bodyCls: document.body.classList.contains('is-analyzing'),
    aria: document.querySelector('#analyzing').getAttribute('aria-hidden'),
    viewCls: document.querySelector('#view').className,
    resultCls: (document.querySelector('.result-page') || {}).className || '',
    hash: location.hash,
  }));
  check('最后一步进入 2.5 秒分析过场', overlay.bodyCls && overlay.aria === 'false' && overlay.viewCls.includes('is-waiting') && overlay.resultCls.includes('is-waiting') && overlay.hash.startsWith('#/result/'), JSON.stringify(overlay).slice(0, 260));
  check('过场首步文案与进度', overlay.title.includes('正在读懂你靠近爱的方式') && overlay.step.includes('01 / 03'), overlay.title + ' | ' + overlay.step);
  await page.waitForFunction((t) => {
    const el = document.querySelector('#analyzing-title');
    return el && el.textContent.trim() !== t;
  }, overlay.title, { timeout: 3000 });
  const step2 = await page.evaluate(() => ({
    title: document.querySelector('#analyzing-title').textContent.trim(),
    step: document.querySelector('#analyzing-step').textContent.trim(),
    fill: document.querySelector('#analyzing-bar-fill').style.width,
  }));
  check('过场分步切换文案与进度条', /正在(拼好|写下)/.test(step2.title) && /0[23] \/ 03/.test(step2.step) && parseFloat(step2.fill) >= 70, JSON.stringify(step2));
  await page.screenshot({ path: path.join(SHOTS, 'e2e-analyzing.png') });

  await page.waitForSelector('#view.is-revealed', { timeout: 8000 });
  const elapsed = Date.now() - tLast;
  check('过场约 2.5 秒后才揭晓结果', elapsed >= 2500 && elapsed <= 5200, elapsed + 'ms');
  const after = await page.evaluate(() => {
    const s = window.XINYU_APP.state;
    const cur = s.currentResult;
    return {
      view: document.querySelector('#view').className,
      resultCls: (document.querySelector('.result-page') || {}).className || '',
      overlayActive: document.querySelector('#analyzing').classList.contains('is-active'),
      overlayAria: document.querySelector('#analyzing').getAttribute('aria-hidden'),
      bodyCls: document.body.classList.contains('is-analyzing'),
      particles: document.querySelectorAll('#fx-layer .fx-particle').length,
      recId: cur.record.id,
      historyLen: s.history.length,
      pending: s.pendingRevealId,
      progressRaw: localStorage.getItem('xinyu.love.progress.v1'),
      hist: JSON.parse(localStorage.getItem('xinyu.love.history.v1') || '[]'),
      checks: JSON.parse(localStorage.getItem('xinyu.love.checks.v1') || '{}'),
      type: cur.res.type.id,
      s: cur.res.safetyIndex, a: cur.res.anxietyPct, v: cur.res.avoidancePct,
    };
  });
  const recId = after.recId;
  check('揭晓后过场关闭、滚动解锁', after.view.includes('is-revealed') && after.resultCls.includes('is-revealed') && !after.overlayActive && after.overlayAria === 'true' && !after.bodyCls && after.pending === null, JSON.stringify({ view: after.view, resultCls: after.resultCls, active: after.overlayActive }));
  check('揭晓时启动撒花粒子', after.particles > 0, after.particles);
  check('完成后清空进度并保存历史', after.historyLen === 1 && after.progressRaw === null && after.hist.length === 1 && after.hist[0].id === recId && after.hist[0].answers.join(',') === FULL.join(','), JSON.stringify(after.hist).slice(0, 160));
  check('新记录的练习初始为未点亮', Array.isArray(after.checks[recId]) && after.checks[recId].join(',') === 'false,false,false', JSON.stringify(after.checks[recId]));
  check('结果类型与计分规则一致', after.type === exp.type.id && after.s === exp.safetyIndex && after.a === exp.anxietyPct && after.v === exp.avoidancePct, JSON.stringify({ type: after.type, s: after.s, a: after.a, v: after.v }));

  // -------------------------------------------------------------
  section('DESKTOP · 结果页结构与练习持久化');
  await page.waitForTimeout(1200);
  check('结果页标题正确', (await page.title()) === `我的依恋图鉴：${exp.type.name} · ${exp.type.title}｜心屿`, await page.title());
  check('结果页主标题', (await page.locator('.result-title').innerText()).replace(/\s+/g, '') === exp.type.title, await page.locator('.result-title').innerText());
  const struct = await page.evaluate(() => ({
    sections: ['overview', 'coordinates', 'portrait', 'growth', 'manual'].filter((id) => !!document.getElementById(id)),
    quad: document.querySelectorAll('#coordinates .quadrant-svg').length,
    radar: document.querySelectorAll('#coordinates .radar-svg').length,
    ring: document.querySelectorAll('#growth .ring-progress').length,
    dimCards: document.querySelectorAll('.dim-card').length,
    practice: document.querySelectorAll('#growth .practice-card').length,
    subnav: document.querySelectorAll('.subnav-link').length,
    quadMarker: !!document.querySelector('#coordinates .quad-marker'),
    theme: document.querySelector('.result-page').className,
    sw: document.documentElement.scrollWidth, iw: innerWidth,
  }));
  check('结果页五大区块与图表齐全', struct.sections.length === 5 && struct.quad === 1 && struct.radar === 1 && struct.ring === 1 && struct.dimCards === 5 && struct.practice === 3 && struct.subnav === 4 && struct.quadMarker && struct.theme.includes('theme-' + exp.type.id) && struct.theme.includes('is-revealed') && !struct.theme.includes('is-waiting'), JSON.stringify(struct));
  check('结果页无横向溢出', struct.sw === struct.iw, `${struct.sw}/${struct.iw}`);
  await checkCleanText('结果页无 undefined / NaN', page);
  const dimsText = await page.evaluate(() => [...document.querySelectorAll('.dim-card')].map((c) => c.innerText.replace(/\s+/g, ' ')));
  check('五维明细卡展示维度与百分比', struct.dimCards === 5 && X.DIMENSIONS.every((d) => dimsText.some((t) => t.includes(d.name) && t.includes(exp.dims[d.key] + '%'))), dimsText.map((t) => t.slice(0, 26)).join(' | '));
  await page.screenshot({ path: path.join(SHOTS, 'e2e-result-top.png') });

  const readPractice = () => page.evaluate(() => {
    const load = () => JSON.parse(localStorage.getItem('xinyu.love.checks.v1') || '{}')[window.XINYU_APP.state.currentResult.record.id];
    return {
      count: (document.querySelector('[data-practice-count]') || {}).textContent || '',
      title: (document.querySelector('[data-practice-title]') || {}).textContent || '',
      sub: (document.querySelector('[data-practice-sub]') || {}).textContent || '',
      done: [...document.querySelectorAll('.practice-card')].map((b) => b.classList.contains('is-done')),
      pressed: [...document.querySelectorAll('.practice-card')].map((b) => b.getAttribute('aria-pressed')),
      dots: [...document.querySelectorAll('.practice-dot')].map((d) => d.classList.contains('is-done')),
      offset: (document.querySelector('.ring-progress') || {}).getAttribute ? document.querySelector('.ring-progress').getAttribute('stroke-dashoffset') : '',
      stored: load(),
    };
  });
  const practice0 = await readPractice();
  check('练习初始状态', practice0.count.trim() === '0' && practice0.title === '慢慢来，做到一个就很好' && practice0.done.join(',') === 'false,false,false' && practice0.stored.join(',') === 'false,false,false' && Math.abs(Number(practice0.offset) - 2 * Math.PI * 48) < 0.5, JSON.stringify({ count: practice0.count, offset: practice0.offset }));

  await page.click('.practice-card[data-practice-index="0"]');
  await page.waitForTimeout(140);
  const practice1 = await readPractice();
  const toast1 = await getToast(page);
  check('点亮第 1 个练习', practice1.count.trim() === '1' && practice1.title === '已经在路上了' && practice1.done.join(',') === 'true,false,false' && practice1.pressed.join(',') === 'true,false,false' && practice1.stored.join(',') === 'true,false,false' && practice1.dots.join(',') === 'true,false,false', JSON.stringify(practice1.done));
  check('第 1 个练习的提示与圆环更新', toast1.show && toast1.text === '已点亮，记得在真实的关系里试试看。' && Number(practice1.offset) < Number(practice0.offset), JSON.stringify(toast1));
  check('练习点亮后写入 localStorage', await page.evaluate((id) => JSON.parse(localStorage.getItem('xinyu.love.checks.v1'))[id].join(',') === 'true,false,false', recId));

  await page.click('.practice-card[data-practice-index="1"]');
  await page.waitForTimeout(140);
  const practice2 = await readPractice();
  check('点亮第 2 个练习', practice2.count.trim() === '2' && practice2.title === '只差最后一步啦' && practice2.done.join(',') === 'true,true,false' && practice2.stored.join(',') === 'true,true,false');

  await page.click('.practice-card[data-practice-index="2"]');
  await page.waitForTimeout(160);
  const practice3 = await readPractice();
  const toast3 = await getToast(page);
  const particles3 = await page.evaluate(() => document.querySelectorAll('#fx-layer .fx-particle').length);
  check('点亮第 3 个练习：全部点亮', practice3.count.trim() === '3' && practice3.title === '三个练习都点亮了' && practice3.done.join(',') === 'true,true,true' && practice3.dots.join(',') === 'true,true,true' && practice3.stored.join(',') === 'true,true,true' && Math.abs(Number(practice3.offset)) < 0.01, JSON.stringify({ count: practice3.count, offset: practice3.offset }));
  check('全部点亮后的贺词与轻量撒花', toast3.show && toast3.text === '三个练习都点亮了，慢慢来就很好。' && particles3 > 0, toast3.text + ' / particles ' + particles3);

  await page.click('.practice-card[data-practice-index="2"]');
  await page.waitForTimeout(140);
  const practice4 = await readPractice();
  const toast4 = await getToast(page);
  check('取消点亮第 3 个练习', practice4.count.trim() === '2' && practice4.title === '只差最后一步啦' && practice4.stored.join(',') === 'true,true,false' && toast4.text === '已取消标记，按自己的节奏来。', JSON.stringify({ count: practice4.count, toast: toast4.text }));
  await page.click('.practice-card[data-practice-index="2"]');
  await page.waitForTimeout(140);
  const practice5 = await readPractice();
  check('再次点亮回到 3 个', practice5.count.trim() === '3' && practice5.stored.join(',') === 'true,true,true');

  // 刷新持久化 + 不重放过场
  const tReload = Date.now();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#view.is-revealed', { timeout: 8000 });
  const reloadMs = Date.now() - tReload;
  await page.waitForSelector('.practice-card.is-done');
  await page.evaluate(() => document.fonts.ready);
  check('刷新结果页直接揭晓，不重放分析过场', reloadMs < 2200 && (await page.locator('#analyzing.is-active').count()) === 0 && (await page.locator('.view-result.is-waiting').count()) === 0, reloadMs + 'ms');
  check('刷新后结果类型保持', (await page.locator('.result-title').innerText()).replace(/\s+/g, '') === exp.type.title);
  const practiceAfterReload = await readPractice();
  check('刷新后练习点亮状态与圆环保持', practiceAfterReload.count.trim() === '3' && practiceAfterReload.title === '三个练习都点亮了' && practiceAfterReload.done.join(',') === 'true,true,true' && Math.abs(Number(practiceAfterReload.offset)) < 0.01, JSON.stringify({ count: practiceAfterReload.count, offset: practiceAfterReload.offset }));

  // 子导航 + 滚动监听
  await page.waitForTimeout(350);
  await page.click('.subnav-link[data-spy-target="coordinates"]');
  await page.waitForTimeout(1200);
  const spy1 = await page.evaluate(() => {
    const el = document.getElementById('coordinates');
    const a = document.querySelector('.subnav-link.is-active');
    const wrap = document.querySelector('.subnav-wrap');
    return { top: Math.round(el.getBoundingClientRect().top), active: a && a.dataset.spyTarget, stickyTop: wrap ? Math.round(wrap.getBoundingClientRect().top) : null };
  });
  check('点击子导航定位「依恋坐标」并高亮', spy1.top >= 90 && spy1.top <= 160 && spy1.active === 'coordinates' && spy1.stickyTop === 66, JSON.stringify(spy1));
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(650);
  const spy2 = await page.evaluate(() => {
    const a = document.querySelector('.subnav-link.is-active');
    return { active: a && a.dataset.spyTarget, y: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight };
  });
  check('滚动到页尾高亮「相处说明书」', spy2.active === 'manual' && spy2.y >= spy2.max - 40, JSON.stringify(spy2));

  // -------------------------------------------------------------
  section('DESKTOP · 复制 / 海报 / 记录');
  await page.click('[data-copy-manual]');
  await waitToast(page, '相处说明书已复制');
  const clipManual = (await getClipboard(page)).replace(/\r\n/g, '\n');
  const manualOk = clipManual.includes('【心屿 · 恋爱依恋图鉴】我的相处说明书') &&
    clipManual.includes(`我的依恋类型：${exp.type.name} · ${exp.type.title}（${exp.type.en} · ${exp.type.code}）`) &&
    clipManual.includes(`依恋坐标：焦虑 ${exp.anxietyPct}% ｜ 回避 ${exp.avoidancePct}% ｜ 安全指数 ${exp.safetyIndex}/100`) &&
    clipManual.includes(`${exp.type.partnerTitle}：\n1. ${exp.type.partnerTips[0]}`) &&
    clipManual.includes('五维能量：') && clipManual.includes('—— 来自心屿「恋爱依恋图鉴」· ');
  check('复制相处说明书（含完整文案）', manualOk, clipManual.slice(0, 110).replace(/\n/g, ' / '));

  await page.click('.result-actions [data-open-poster]');
  await page.waitForSelector('#poster-dialog[open]');
  await page.waitForSelector('#poster-preview:not([hidden])', { timeout: 20000 });
  await page.waitForTimeout(350);
  const poster = await page.evaluate(() => {
    const i = document.querySelector('#poster-preview');
    return {
      w: i.naturalWidth, h: i.naturalHeight, png: i.src.startsWith('data:image/png;base64,'), loadingHidden: document.querySelector('#poster-loading').hidden,
      dlDisabled: document.querySelector('#download-poster').disabled, copyDisabled: document.querySelector('#copy-share-text').disabled,
      modalCls: document.documentElement.classList.contains('modal-open'),
    };
  });
  check('海报弹窗生成 1080×1440 预览', poster.w === 1080 && poster.h === 1440 && poster.png && poster.loadingHidden && !poster.dlDisabled && !poster.copyDisabled && poster.modalCls, JSON.stringify(poster));
  await page.screenshot({ path: path.join(SHOTS, 'e2e-poster-dialog-desktop.png') });

  await page.click('#copy-share-text');
  await waitToast(page, '分享文案已复制');
  const clipShare = await getClipboard(page);
  const shareOk = clipShare.includes('你是怎样去爱的？我在「心屿 · 恋爱依恋图鉴」测出了自己的依恋姿态：') &&
    clipShare.includes(`「${exp.type.name} · ${exp.type.title}」${exp.type.tagline}`) &&
    clipShare.includes(`依恋坐标：焦虑 ${exp.anxietyPct}% ｜ 回避 ${exp.avoidancePct}%`) &&
    clipShare.includes(`安全指数：${exp.safetyIndex}/100`) && clipShare.includes('—— 心屿 XINYU · 恋爱依恋图鉴');
  check('复制海报分享文案', shareOk, clipShare.slice(0, 100).replace(/\n/g, ' / '));

  const dlFile = path.join(os.tmpdir(), 'xinyu-e2e-poster.png');
  try { fs.unlinkSync(dlFile); } catch (e) { /* ignore */ }
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 12000 }), page.click('#download-poster')]);
  const suggested = download.suggestedFilename();
  await download.saveAs(dlFile);
  await waitToast(page, '海报已开始保存');
  const dlBuf = fs.readFileSync(dlFile);
  const dlW = dlBuf.readUInt32BE(16);
  const dlH = dlBuf.readUInt32BE(20);
  check('下载海报：文件名 / PNG 头 / 1080×1440 / 体积', /^心屿-恋爱依恋图鉴-回避型-\d{8}\.png$/.test(suggested) && dlBuf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && dlW === 1080 && dlH === 1440 && dlBuf.length > 60000, `${suggested} ${dlW}x${dlH} ${dlBuf.length}B`);

  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#poster-dialog').open);
  await page.waitForTimeout(180);
  check('Escape 关闭海报弹窗并恢复滚动', await page.evaluate(() => !document.documentElement.classList.contains('modal-open')));

  // 从结果页打开记录 → 查看报告
  check('结果页顶部记录徽标为 1', (await page.locator('.result-top [data-history-count]').innerText()).trim() === '1');
  await page.click('.result-top [data-open-history]');
  await page.waitForSelector('#history-dialog[open]');
  await page.waitForTimeout(420);
  const hist1 = await page.evaluate(() => ({
    items: document.querySelectorAll('#history-dialog .history-item').length,
    rec: [...document.querySelectorAll('#history-dialog [data-open-record]')].map((b) => b.dataset.openRecord),
    text: (document.querySelector('#history-dialog .history-item') || {}).innerText || '',
    prog: !!document.querySelector('#history-dialog .history-progress'),
  }));
  check('记录弹窗列出刚完成的报告', hist1.items === 1 && hist1.rec.join(',') === recId && hist1.text.includes(exp.type.name) && hist1.text.includes(exp.type.title) && hist1.text.includes('安全指数') && !hist1.prog, JSON.stringify(hist1).slice(0, 220));
  await page.screenshot({ path: path.join(SHOTS, 'e2e-history-desktop.png') });
  await page.click('#history-dialog [data-open-record]');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await page.waitForSelector('#view.is-revealed');
  await page.waitForTimeout(350);
  const afterOpen = await page.evaluate(() => ({ hash: location.hash, y: Math.round(scrollY), title: document.querySelector('.result-title').innerText.replace(/\s+/g, ''), waiting: !!document.querySelector('.view-result.is-waiting'), active: document.querySelector('#analyzing').classList.contains('is-active') }));
  check('从记录打开报告：直达结果并回到顶部', afterOpen.hash === '#/result/' + recId && afterOpen.y === 0 && afterOpen.title === exp.type.title && !afterOpen.waiting && !afterOpen.active, JSON.stringify(afterOpen));

  // 结果页结尾：复制邀请文案
  await page.locator('.result-page .result-ending [data-invite-friend]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(280);
  await page.click('.result-page .result-ending [data-invite-friend]');
  await waitToast(page, '邀请文案已复制');
  const clipInvite = (await getClipboard(page)).replace(/\r\n/g, '\n');
  check('复制邀请文案', clipInvite.includes('你是怎样去爱的？｜心屿 · 恋爱依恋图鉴') && clipInvite.includes('来测测你是四种姿态里的哪一种：安全型 / 焦虑型 / 回避型 / 恐惧型。') && clipInvite.includes('10 道真实关系情境题'), clipInvite.slice(0, 90).replace(/\n/g, ' / '));

  // 回首页，删除记录
  await page.click('.result-top .brand');
  await waitHash(page, '#/');
  await page.waitForSelector('.home-page');
  await page.waitForTimeout(400);
  check('回首页后记录徽标为 1', (await page.locator('.site-header [data-history-count]').innerText()).trim() === '1');
  await page.click('.site-header [data-open-history]');
  await page.waitForSelector('#history-dialog[open]');
  await page.waitForTimeout(400);
  await page.click('#history-dialog [data-delete-record]');
  await page.waitForSelector('#history-dialog .history-empty');
  const afterDel = await page.evaluate((rid) => ({
    toast: document.querySelector('#toast').textContent,
    items: document.querySelectorAll('#history-dialog .history-item').length,
    badge: document.querySelector('.site-header [data-history-count]').textContent.trim(),
    hist: JSON.parse(localStorage.getItem('xinyu.love.history.v1') || '[]').length,
    checksHas: Object.prototype.hasOwnProperty.call(JSON.parse(localStorage.getItem('xinyu.love.checks.v1') || '{}'), rid),
    stillOpen: document.querySelector('#history-dialog').open,
  }), recId);
  check('删除记录：弹窗内空状态 / 徽标 / 存储同步', afterDel.items === 0 && afterDel.badge === '0' && afterDel.hist === 0 && !afterDel.checksHas && afterDel.toast === '这条记录已删除。' && afterDel.stillOpen, JSON.stringify(afterDel));
  await page.click('#history-dialog .history-foot [data-close-dialog]');
  await page.waitForFunction(() => !document.querySelector('#history-dialog').open);
  await page.waitForTimeout(180);

  // 删除当前正在查看的报告
  await page.evaluate(({ ans }) => {
    localStorage.setItem('xinyu.love.history.v1', JSON.stringify([{ id: 'xy-e2e-del', createdAt: new Date().toISOString(), answers: ans }]));
  }, { ans: ANS.secure });
  await page.goto(`${BASE}#/result/xy-e2e-del`);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.view-result.is-revealed');
  await page.waitForTimeout(300);
  check('种子记录正常渲染为安全型', (await page.locator('.result-title').innerText()).replace(/\s+/g, '') === '稳稳去爱' && (await page.locator('.result-page.theme-secure').count()) === 1);
  await page.click('.result-top [data-open-history]');
  await page.waitForSelector('#history-dialog[open]');
  await page.waitForTimeout(380);
  await page.click('#history-dialog [data-delete-record="xy-e2e-del"]');
  await waitHash(page, '#/');
  await page.waitForSelector('.home-page');
  await page.waitForTimeout(400);
  const delCurrent = await page.evaluate(() => ({
    toast: document.querySelector('#toast').textContent, dialogOpen: !!document.querySelector('dialog[open]'),
    hist: JSON.parse(localStorage.getItem('xinyu.love.history.v1') || '[]').length,
    badge: (document.querySelector('.site-header [data-history-count]') || {}).textContent || '',
  }));
  check('删除当前报告：关闭弹窗、提示并回首页', delCurrent.toast === '记录已删除，已回到首页。' && !delCurrent.dialogOpen && delCurrent.hist === 0 && delCurrent.badge.trim() === '0', JSON.stringify(delCurrent));

  // -------------------------------------------------------------
  section('DESKTOP · 缺失页 / 类型弹窗 / 邀请');
  await page.evaluate(() => { location.hash = '#/result/no-such-record'; });
  await page.waitForSelector('.view-missing');
  await page.waitForTimeout(300);
  const miss = await page.evaluate(() => ({
    title: document.title, text: document.querySelector('.missing-page').innerText.replace(/\s+/g, ' ').slice(0, 120),
    hash: location.hash, start: !!document.querySelector('.missing-actions [data-start-test="fresh"]'), home: !!document.querySelector('.missing-actions a[href="#/"]'),
  }));
  check('缺失记录展示「被风吹走」页', miss.title.includes('找不到') && miss.text.includes('这份图鉴') && miss.text.includes('被风吹走') && miss.start && miss.home, JSON.stringify(miss).slice(0, 220));
  await page.click('.missing-actions a[href="#/"]');
  await page.waitForSelector('.home-page');
  await page.waitForTimeout(300);
  check('缺失页「回到首页」返回首页', (await page.evaluate(() => location.hash)) === '#/');

  await page.evaluate(() => { location.hash = '#/totally-unknown'; });
  await page.waitForSelector('.home-page');
  await page.waitForTimeout(250);
  check('未知路由回退到首页', (await page.locator('.home-page').count()) === 1);

  for (const id of ['secure', 'anxious', 'avoidant', 'fearful']) {
    const t = X.TYPES[id];
    await page.click(`.type-card[data-type-preview="${id}"]`);
    await page.waitForSelector('#type-dialog[open]');
    await page.waitForTimeout(320);
    const info = await page.evaluate(() => {
      const d = document.querySelector('#type-dialog');
      const inner = d.querySelector('.type-modal-inner');
      return {
        title: (d.querySelector('#type-dialog-title') || {}).innerText.replace(/\s+/g, '') || '',
        theme: inner ? inner.className : '',
        text: inner ? inner.innerText : '',
        backdropVar: d.style.getPropertyValue('--type-color'),
        bodyScroll: d.querySelector('.type-modal-body').scrollTop,
        modalCls: document.documentElement.classList.contains('modal-open'),
      };
    });
    check(`类型预览弹窗：${t.name}`, info.title.includes(t.name) && info.title.includes(t.title) && info.theme.includes('theme-' + id) &&
      info.text.includes('关系里的超能力') && info.text.includes(t.strengths[0].title) && info.text.includes(t.cautions[0].title) &&
      info.text.includes(`“${t.quote}”`) && info.backdropVar === t.theme.color && info.bodyScroll === 0 && info.modalCls, `${info.title} | ${info.theme} | ${info.backdropVar}`);
    if (id === 'fearful') await page.screenshot({ path: path.join(SHOTS, 'e2e-type-dialog-fearful.png') });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#type-dialog').open);
    await page.waitForTimeout(160);
    check(`Escape 关闭类型弹窗：${t.name}`, await page.evaluate(() => !document.documentElement.classList.contains('modal-open')));
  }

  // 弹窗 CTA 直接新测
  await page.click('.type-card[data-type-preview="fearful"]');
  await page.waitForSelector('#type-dialog[open]');
  await page.waitForTimeout(250);
  await page.click('#type-dialog [data-start-test="fresh"]');
  await waitHash(page, '#/test');
  await page.waitForSelector('.option-btn');
  await page.waitForTimeout(250);
  const cta = await page.evaluate(() => ({
    dialogs: document.querySelectorAll('dialog[open]').length,
    count: document.querySelector('.test-count strong').textContent.trim(),
    progress: JSON.parse(localStorage.getItem('xinyu.love.progress.v1')),
    modalCls: document.documentElement.classList.contains('modal-open'),
  }));
  check('类型弹窗 CTA 直接开启全新测试', cta.dialogs === 0 && cta.count === '01' && cta.progress.index === 0 && cta.progress.answers.length === 0 && !cta.modalCls, JSON.stringify(cta).slice(0, 160));
  await page.click('[data-test-exit]');
  await page.waitForSelector('.home-page');
  await page.waitForTimeout(350);
  check('未作答退出不留下续答进度', await page.evaluate(() => localStorage.getItem('xinyu.love.progress.v1') === null));
  check('退出后首页不再显示续答入口', (await page.locator('.resume-hint').count()) === 0 && (await page.locator('.hero-actions .cta-main').innerText()).includes('开始测试'));

  check('桌面全流程无控制台错误', log.errors.length === 0, log.errors.join(' | '));
  check('桌面全流程无 4xx/5xx 或失败请求', log.failed.length === 0, log.failed.join(' | '));
  if (log.warnings.length) console.log('  [warn] ' + log.warnings.join(' | '));
  await ctx.close();
}

/* =========================================================
   2. MOBILE 390×844 触屏流程
   ========================================================= */
async function mobileFlow(browser) {
  section('MOBILE · 390×844 触屏全流程');
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN',
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const log = monitor(page);
  await freshHome(page);
  await checkNoOverflow('移动端首页无横向溢出', page);
  check('移动端页头显示开始按钮与记录入口', await page.locator('.site-header .header-start').isVisible() && await page.locator('.site-header [data-open-history]').isVisible());
  await page.screenshot({ path: path.join(SHOTS, 'e2e-mobile-home.png') });

  await page.tap('.hero-actions [data-start-test]');
  await waitHash(page, '#/test');
  await page.waitForSelector('.option-btn');
  await page.waitForTimeout(320);
  await checkNoOverflow('移动端答题页无横向溢出', page);
  const tapTarget = await page.evaluate(() => [...document.querySelectorAll('.option-btn')].map((b) => Math.round(b.getBoundingClientRect().height)));
  check('移动端选项卡触控高度充足', tapTarget.length === 4 && tapTarget.every((h) => h >= 48), tapTarget.join(','));
  await page.screenshot({ path: path.join(SHOTS, 'e2e-mobile-test.png') });

  const ans = ANS.anxious;
  const exp = X.score(ans);
  let tLast = 0;
  for (let i = 0; i < ans.length; i++) {
    if (i === 9) tLast = Date.now();
    await page.tap(`.option-btn[data-option="${ans[i]}"]`);
    if (i < 9) { await waitCount(page, i + 2); await page.waitForTimeout(100); }
  }
  await waitHash(page, '#/result/');
  await page.waitForSelector('#analyzing.is-active', { timeout: 5000 });
  check('移动端末题后出现分析过场', await page.evaluate(() => document.body.classList.contains('is-analyzing') && document.querySelector('#view').classList.contains('is-waiting')));
  await page.waitForSelector('#view.is-revealed', { timeout: 8000 });
  const elapsed = Date.now() - tLast;
  check('移动端过场时长约 2.5 秒', elapsed >= 2500 && elapsed <= 5200, elapsed + 'ms');
  await page.waitForTimeout(1300);
  const res = await page.evaluate(() => ({
    type: window.XINYU_APP.state.currentResult.res.type.id,
    cls: document.querySelector('.result-page').className,
    title: document.querySelector('.result-title').innerText.replace(/\s+/g, ''),
    sw: document.documentElement.scrollWidth, iw: innerWidth,
    badge: document.querySelector('.result-top [data-history-count]').textContent.trim(),
  }));
  check('移动端结果为焦虑型并正确渲染', res.type === 'anxious' && res.cls.includes('theme-anxious') && res.title === '用力靠近' && res.badge === '1', JSON.stringify(res));
  check('移动端结果页无横向溢出', res.sw <= res.iw, `${res.sw}/${res.iw}`);
  await checkCleanText('移动端结果页无 undefined / NaN', page);
  await page.screenshot({ path: path.join(SHOTS, 'e2e-mobile-result.png') });

  // 练习
  await page.locator('.practice-card[data-practice-index="1"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await page.tap('.practice-card[data-practice-index="1"]');
  await page.waitForTimeout(220);
  const mp = await page.evaluate(() => ({
    count: document.querySelector('[data-practice-count]').textContent.trim(),
    done: document.querySelectorAll('.practice-card.is-done').length,
    title: document.querySelector('[data-practice-title]').textContent,
  }));
  check('移动端点亮练习并更新文案', mp.count === '1' && mp.done === 1 && mp.title === '已经在路上了', JSON.stringify(mp));

  // 海报
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(250);
  await page.tap('.result-actions [data-open-poster]');
  await page.waitForSelector('#poster-dialog[open]');
  await page.waitForSelector('#poster-preview:not([hidden])', { timeout: 20000 });
  await page.waitForTimeout(500);
  const mpst = await page.evaluate(() => {
    const i = document.querySelector('#poster-preview');
    const card = document.querySelector('.poster-modal-card');
    const r = card.getBoundingClientRect();
    return { w: i.naturalWidth, h: i.naturalHeight, cardW: Math.round(r.width), vw: innerWidth, cardX: Math.round(r.left), scrollOverflow: getComputedStyle(document.querySelector('#poster-dialog')).overflowY };
  });
  check('移动端海报生成并可预览', mpst.w === 1080 && mpst.h === 1440 && mpst.cardX >= 0 && mpst.cardW <= mpst.vw, JSON.stringify(mpst));
  await page.screenshot({ path: path.join(SHOTS, 'e2e-mobile-poster.png') });
  await page.tap('#poster-dialog .modal-close');
  await page.waitForFunction(() => !document.querySelector('#poster-dialog').open);
  await page.waitForTimeout(250);

  // 记录 → 打开报告
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(250);
  await page.tap('.result-top [data-open-history]');
  await page.waitForSelector('#history-dialog[open]');
  await page.waitForTimeout(450);
  const mh = await page.evaluate(() => {
    const card = document.querySelector('.history-modal-card');
    const r = card.getBoundingClientRect();
    return { items: document.querySelectorAll('#history-dialog .history-item').length, cardX: Math.round(r.left), cardW: Math.round(r.width), vw: innerWidth };
  });
  check('移动端记录弹窗正常展示', mh.items === 1 && mh.cardX >= 0 && mh.cardW <= mh.vw, JSON.stringify(mh));
  await page.screenshot({ path: path.join(SHOTS, 'e2e-mobile-history.png') });
  await page.tap('#history-dialog [data-open-record]');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await page.waitForSelector('#view.is-revealed');
  await page.waitForTimeout(400);
  check('移动端从记录打开报告', (await page.locator('.result-title').innerText()).replace(/\s+/g, '') === '用力靠近' && (await page.locator('.view-result.is-waiting').count()) === 0);

  // 回首页删除
  await page.tap('.result-top .brand');
  await waitHash(page, '#/');
  await page.waitForSelector('.home-page');
  await page.waitForTimeout(420);
  await page.tap('.site-header [data-open-history]');
  await page.waitForSelector('#history-dialog[open]');
  await page.waitForTimeout(420);
  await page.tap('#history-dialog [data-delete-record]');
  await page.waitForSelector('#history-dialog .history-empty');
  const del = await page.evaluate(() => ({
    badge: document.querySelector('.site-header [data-history-count]').textContent.trim(),
    hist: JSON.parse(localStorage.getItem('xinyu.love.history.v1') || '[]').length,
    toast: document.querySelector('#toast').textContent,
  }));
  check('移动端删除记录并同步徽标', del.badge === '0' && del.hist === 0 && del.toast === '这条记录已删除。', JSON.stringify(del));

  check('移动端全流程无控制台错误', log.errors.length === 0, log.errors.join(' | '));
  check('移动端全流程无 4xx/5xx 或失败请求', log.failed.length === 0, log.failed.join(' | '));
  if (log.warnings.length) console.log('  [warn] ' + log.warnings.join(' | '));
  await ctx.close();
}

/* =========================================================
   3. REDUCED MOTION
   ========================================================= */
async function reducedFlow(browser) {
  section('REDUCED MOTION · prefers-reduced-motion');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', locale: 'zh-CN' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const log = monitor(page);
  await freshHome(page);
  await page.click('.hero-actions [data-start-test]');
  await waitHash(page, '#/test');
  await page.waitForSelector('.option-btn');
  await page.waitForTimeout(200);
  const reduced = await page.evaluate(() => ({
    media: matchMedia('(prefers-reduced-motion: reduce)').matches,
    flag: window.XINYU_APP.isReduced(),
    anim: getComputedStyle(document.querySelector('.test-bg-blob')).animationName,
  }));
  check('reduced-motion 被识别', reduced.media && reduced.flag, JSON.stringify(reduced));

  const ans = ANS.secure;
  const exp = X.score(ans);
  let t0 = 0;
  for (let i = 0; i < ans.length; i++) {
    if (i === 9) t0 = Date.now();
    await page.keyboard.press(String(ans[i] + 1));
    if (i < 9) { await waitCount(page, i + 2); await page.waitForTimeout(40); }
  }
  await waitHash(page, '#/result/');
  await page.waitForSelector('#view.is-revealed', { timeout: 5000 });
  const elapsed = Date.now() - t0;
  await page.waitForTimeout(200);
  const info = await page.evaluate(() => ({
    type: window.XINYU_APP.state.currentResult.res.type.id,
    particles: document.querySelectorAll('#fx-layer .fx-particle').length,
    active: document.querySelector('#analyzing').classList.contains('is-active'),
    title: document.querySelector('.result-title').innerText.replace(/\s+/g, ''),
  }));
  check('减弱动效：过场缩短到约 0.9 秒', elapsed >= 700 && elapsed <= 2400, elapsed + 'ms');
  check('减弱动效：不撒花 / 结果正确', info.type === exp.type.id && info.title === exp.type.title && info.particles === 0 && !info.active, JSON.stringify(info));
  check('减弱动效流程无控制台错误', log.errors.length === 0, log.errors.join(' | '));
  await ctx.close();
}

/* =========================================================
   4. SERVICE WORKER + OFFLINE
   ========================================================= */
async function offlineFlow(browser) {
  section('PWA · Service Worker 与离线');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'zh-CN' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const log = monitor(page);
  // 首访只等 DOM 就绪；字体与 SW 预缓存（21 项）随后在后台完成，最多等 45 秒
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) { /* ignore */ } });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 45000 });
  await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 30000))]));
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = swSrc.match(/const PRECACHE = \[([\s\S]*?)\];/)[1].match(/"[^"]+"/g).map((s) => s.slice(1, -1));
  const version = swSrc.match(/const VERSION = '([^']+)'/)[1];
  const cacheInfo = await page.evaluate(async (list) => {
    const keys = await caches.keys();
    const key = keys.find((k) => k.startsWith('xinyu-precache-'));
    const cache = await caches.open(key);
    const reqs = await cache.keys();
    const missing = [];
    for (const u of list) { const hit = await cache.match(u); if (!hit) missing.push(u); }
    return { keys, key, count: reqs.length, missing };
  }, precache);
  check('Service Worker 已接管页面', await page.evaluate(() => !!navigator.serviceWorker.controller));
  check('预缓存版本与资源清单完整', cacheInfo.key === 'xinyu-precache-' + version && cacheInfo.missing.length === 0 && cacheInfo.count >= precache.length, JSON.stringify({ key: cacheInfo.key, count: cacheInfo.count, need: precache.length, missing: cacheInfo.missing }));
  check('在线阶段无失败请求', log.failed.length === 0 && log.errors.length === 0, log.failed.concat(log.errors).join(' | '));

  // 断网
  await ctx.setOffline(true);
  log.mark();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.home-page', { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const offHome = await page.evaluate(() => ({
    h1: document.querySelector('h1').innerText.replace(/\s+/g, ''),
    controller: !!navigator.serviceWorker.controller,
    serif: document.fonts.check('700 48px "Noto Serif SC"'),
    cards: document.querySelectorAll('.type-card').length,
    sw: document.documentElement.scrollWidth, iw: innerWidth,
  }));
  check('离线刷新：首页可用且字体/插画齐全', offHome.h1.includes('你是怎样去爱的') && offHome.controller && offHome.serif && offHome.cards === 4 && offHome.sw <= offHome.iw, JSON.stringify(offHome));

  // 离线答题（前 2 题 → 刷新续答 → 完成）
  await page.click('.hero-actions [data-start-test]');
  await waitHash(page, '#/test');
  await page.waitForSelector('.option-btn');
  await page.waitForTimeout(250);
  for (let i = 0; i < 2; i++) {
    await page.click(`.option-btn[data-option="${FULL[i]}"]`);
    await waitCount(page, i + 2);
    await page.waitForTimeout(100);
  }
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.option-btn', { timeout: 10000 });
  await page.waitForTimeout(300);
  check('离线刷新：答题进度保留在第 3 题', (await page.locator('.test-count strong').innerText()).trim() === '03' && (await page.locator('.test-seg.is-done').count()) === 2);
  const exp = X.score(FULL);
  for (let i = 2; i < 10; i++) {
    await page.click(`.option-btn[data-option="${FULL[i]}"]`);
    if (i < 9) { await waitCount(page, i + 2); await page.waitForTimeout(95); }
  }
  await waitHash(page, '#/result/');
  await page.waitForSelector('#view.is-revealed', { timeout: 10000 });
  await page.waitForTimeout(1100);
  const offRes = await page.evaluate(() => ({
    type: window.XINYU_APP.state.currentResult.res.type.id,
    title: document.querySelector('.result-title').innerText.replace(/\s+/g, ''),
    theme: document.querySelector('.result-page').className,
    quad: document.querySelectorAll('#coordinates .quadrant-svg').length,
  }));
  check('离线完成整次测试并得到结果', offRes.type === exp.type.id && offRes.title === exp.type.title && offRes.theme.includes('theme-' + exp.type.id) && offRes.quad === 1, JSON.stringify(offRes));

  await page.click('.result-actions [data-open-poster]');
  await page.waitForSelector('#poster-dialog[open]');
  await page.waitForSelector('#poster-preview:not([hidden])', { timeout: 20000 });
  const offPoster = await page.evaluate(() => { const i = document.querySelector('#poster-preview'); return { w: i.naturalWidth, h: i.naturalHeight, loading: document.querySelector('#poster-loading').hidden }; });
  check('离线仍可本地生成 1080×1440 海报', offPoster.w === 1080 && offPoster.h === 1440 && offPoster.loading, JSON.stringify(offPoster));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#poster-dialog').open);

  // 离线刷新结果页 + manifest 缓存
  const recId = await page.evaluate(() => window.XINYU_APP.state.currentResult.record.id);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#view.is-revealed', { timeout: 12000 });
  await page.waitForTimeout(400);
  check('离线刷新：结果页仍在', (await page.locator('.result-title').innerText()).replace(/\s+/g, '') === exp.type.title && (await page.evaluate(() => location.hash)) === '#/result/' + recId);
  const offManifest = await page.evaluate(() => fetch('./manifest.webmanifest').then((r) => r.json()).then((m) => ({ name: m.name, display: m.display })).catch((e) => ({ error: String(e) })));
  check('离线可读取 manifest 缓存', offManifest.name === '心屿 · 恋爱依恋图鉴' && offManifest.display === 'standalone', JSON.stringify(offManifest));
  await page.evaluate(() => { location.hash = '#/'; });
  await page.waitForSelector('.home-page');
  await page.waitForTimeout(350);
  check('离线切回首页显示记录徽标 1', (await page.locator('.site-header [data-history-count]').innerText()).trim() === '1');

  console.log('  [offline log] errors: ' + (log.errors.length ? log.errors.join(' | ') : 'none') + ' ; failed: ' + (log.failed.length ? log.failed.join(' | ') : 'none'));
  check('离线阶段无页面脚本错误', log.pageErrors.length === 0, log.pageErrors.join(' | '));
  await ctx.close();
}

/* =========================================================
   5. FILE:// DIRECT OPEN
   ========================================================= */
async function fileFlow(browser) {
  section('FILE:// · 无服务器直接打开');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'zh-CN' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const log = monitor(page);
  const fileUrl = pathToFileURL(path.join(ROOT, 'index.html')).href;
  try {
    await page.goto(fileUrl, { waitUntil: 'load' });
  } catch (e) {
    check('file:// 可直接打开', false, String(e).slice(0, 200));
    await ctx.close();
    return;
  }
  await page.waitForSelector('.home-page', { timeout: 8000 }).catch(() => {});
  const home = await page.evaluate(() => ({
    h1: (document.querySelector('h1') || {}).innerText || '',
    cssOk: getComputedStyle(document.body).backgroundColor,
    fonts: document.fonts ? document.fonts.status : 'none',
    serif: document.fonts ? document.fonts.check('700 48px "Noto Serif SC"') : false,
    cards: document.querySelectorAll('.type-card').length,
    href: location.href.slice(0, 8),
  }));
  check('file:// 首页正常渲染', home.h1.includes('你是怎样') && home.cards === 4 && home.href === 'file:///', JSON.stringify(home).slice(0, 260));
  check('file:// 样式与字体加载', home.cssOk === 'rgb(246, 240, 230)' && home.serif, JSON.stringify({ bg: home.cssOk, serif: home.serif, status: home.fonts }));
  try { await page.evaluate(() => localStorage.clear()); } catch (e) { /* ignore */ }
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.home-page');
  await page.waitForTimeout(300);
  await page.click('.hero-actions [data-start-test]');
  await waitHash(page, '#/test');
  await page.waitForSelector('.option-btn');
  await page.waitForTimeout(250);
  const t1 = await page.evaluate(() => ({ count: document.querySelector('.test-count strong').textContent.trim(), hash: location.hash, storage: (() => { try { return localStorage.getItem('xinyu.love.progress.v1'); } catch (e) { return 'ERR:' + e.message; } })() }));
  check('file:// 可进入答题页', t1.count === '01' && t1.hash === '#/test', JSON.stringify(t1));
  await page.click('.option-btn[data-option="1"]');
  await waitCount(page, 2);
  await page.waitForTimeout(250);
  await page.click('.option-btn[data-option="0"]');
  await waitCount(page, 3);
  await page.waitForTimeout(250);
  await page.keyboard.press('ArrowLeft');
  await waitCount(page, 2);
  await page.waitForTimeout(200);
  check('file:// 答题与回看正常', (await page.locator('.option-btn.is-selected').getAttribute('data-option')) === '0');
  await page.click('[data-test-exit]');
  await page.waitForSelector('.home-page');
  await page.waitForTimeout(380);
  const resume = await page.evaluate(() => ({ hint: (document.querySelector('.resume-hint') || {}).innerText || '', cta: (document.querySelector('.hero-actions .cta-main') || {}).innerText || '' }));
  check('file:// 退出后保留下次续答入口（localStorage）', resume.hint.includes('上次停在第 2 题') && resume.cta.includes('继续'), JSON.stringify(resume).replace(/\s+/g, ' '));
  const swRegs = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return 'unsupported';
    try { return (await navigator.serviceWorker.getRegistrations()).length; } catch (e) { return 'ERR:' + e.message; }
  });
  check('file:// 下不注册 Service Worker', swRegs === 0 || swRegs === 'unsupported' || /^ERR:/.test(String(swRegs)), String(swRegs));
  const realErrors = log.errors.filter((e) => !/Failed to load resource|net::ERR_FILE_NOT_FOUND/.test(e));
  if (log.errors.length) console.log('  [file log] console errors: ' + log.errors.join(' | '));
  if (log.failed.length) console.log('  [file log] failed: ' + log.failed.join(' | '));
  check('file:// 无页面脚本异常', log.pageErrors.length === 0, log.pageErrors.join(' | '));
  check('file:// 无阻断性控制台错误', realErrors.length === 0, realErrors.join(' | '));
  await ctx.close();
}

/* =========================================================
   运行
   ========================================================= */
(async () => {
  const which = process.argv[2] || 'all';
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  try {
    if (which === 'all' || which === 'desktop') await desktopFlow(browser);
    if (which === 'all' || which === 'mobile') await mobileFlow(browser);
    if (which === 'all' || which === 'reduced') await reducedFlow(browser);
    if (which === 'all' || which === 'offline') await offlineFlow(browser);
    if (which === 'all' || which === 'file') await fileFlow(browser);
  } catch (e) {
    failedN++;
    failedNames.push('UNCAUGHT: ' + (e && e.message ? e.message.split('\n')[0] : e));
    console.error('\n!! 未捕获异常：', e);
  } finally {
    await browser.close();
  }
  console.log(`\n===== 汇总：${passed} 通过 / ${failedN} 失败 =====`);
  if (failedNames.length) console.log('失败项：\n - ' + failedNames.join('\n - '));
  process.exitCode = failedN ? 1 : 0;
})();
