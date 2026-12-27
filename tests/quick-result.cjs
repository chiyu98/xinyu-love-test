/* 探索性脚本：完整走完一次答题并截取分析过场 + 结果页（桌面 & 移动）。
 * 用法：node tests/quick-result.cjs [typeId] [desktop|mobile]
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright-core');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8765/';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const ANSWERS = {
  secure: [0, 0, 1, 1, 2, 3, 1, 2, 3, 1],
  anxious: [2, 1, 3, 2, 3, 0, 2, 0, 1, 0],
  avoidant: [3, 2, 2, 0, 1, 2, 0, 1, 2, 2],
  fearful: [3, 1, 2, 2, 0, 2, 0, 3, 1, 3],
};

(async () => {
  const type = process.argv[2] || 'secure';
  const mode = process.argv[3] || 'desktop';
  const answers = ANSWERS[type];
  const mobile = mode === 'mobile';
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const ctx = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile, hasTouch: mobile, locale: 'zh-CN',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.click('[data-start-test]');
  await page.waitForSelector('.option-btn');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SHOTS, `test-${mode}.png`) });

  for (let i = 0; i < answers.length; i++) {
    await page.click(`.option-btn[data-option="${answers[i]}"]`);
    if (i < answers.length - 1) {
      await page.waitForFunction((n) => document.querySelector('.test-count strong') && document.querySelector('.test-count strong').textContent === String(n).padStart(2, '0'), i + 2, { timeout: 3000 });
      await page.waitForTimeout(120);
    } else {
      await page.waitForFunction(() => location.hash.startsWith('#/result/'), null, { timeout: 4000 });
      await page.waitForTimeout(900);
      await page.screenshot({ path: path.join(SHOTS, `analyzing-${mode}.png`) });
    }
  }
  await page.waitForSelector('#view.is-revealed', { timeout: 6000 });
  await page.waitForTimeout(2200);
  console.log('URL:', page.url());
  console.log('title:', await page.title());
  console.log('hero title:', await page.locator('.result-title').innerText());
  console.log('type:', await page.evaluate(() => JSON.stringify(window.XINYU_APP.state.currentResult && window.XINYU_APP.state.currentResult.res.type.name)));
  console.log('metrics:', await page.evaluate(() => {
    const r = window.XINYU_APP.state.currentResult.res;
    return JSON.stringify({ a: r.anxietyPct, v: r.avoidancePct, s: r.safetyIndex, top: r.topDim && r.topDim.name, low: r.lowDim && r.lowDim.name, dims: r.dims });
  }));
  console.log('overflow:', await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth })));
  await page.screenshot({ path: path.join(SHOTS, `result-${type}-${mode}-top.png`) });
  await page.screenshot({ path: path.join(SHOTS, `result-${type}-${mode}-full.png`), fullPage: true });
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})();
