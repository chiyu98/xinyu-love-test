/* 视觉巡检：写入四型种子记录，逐区块截取桌面 / 移动端视口截图。
 * 用法：node tests/visual-tour.cjs [type|all] [desktop|mobile|both] [section|all]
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
const SECTIONS = ['overview', 'coordinates', 'portrait', 'growth', 'manual'];

(async () => {
  const typeArg = process.argv[2] || 'secure';
  const modeArg = process.argv[3] || 'both';
  const sectionArg = process.argv[4] || 'all';
  const types = typeArg === 'all' ? Object.keys(ANSWERS) : [typeArg];
  const modes = modeArg === 'both' ? ['desktop', 'mobile'] : [modeArg];

  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  for (const mode of modes) {
    const mobile = mode === 'mobile';
    const ctx = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, locale: 'zh-CN',
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.evaluate(({ answers }) => {
      const now = Date.now();
      const ids = ['secure', 'anxious', 'avoidant', 'fearful'];
      const history = ids.map((id, i) => ({ id: 'xy-seed-' + id, createdAt: new Date(now - i * 86400000 * 2.3).toISOString(), answers: answers[id] }));
      localStorage.setItem('xinyu.love.history.v1', JSON.stringify(history));
      localStorage.setItem('xinyu.love.checks.v1', JSON.stringify({ 'xy-seed-secure': [true, false, true], 'xy-seed-anxious': [false, false, false] }));
      localStorage.removeItem('xinyu.love.progress.v1');
    }, { answers: ANSWERS });

    for (const type of types) {
      await page.goto(`${BASE}#/result/xy-seed-${type}`);
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForSelector('.view-result.is-revealed');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1700);
      const sections = sectionArg === 'all' ? SECTIONS : [sectionArg];
      for (const sec of sections) {
        await page.evaluate((id) => {
          const el = document.getElementById(id);
          if (!el) return;
          const top = el.getBoundingClientRect().top + window.scrollY - (id === 'overview' ? 0 : 58);
          window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
        }, sec);
        await page.waitForTimeout(700);
        await page.screenshot({ path: path.join(SHOTS, `tour-${type}-${mode}-${sec}.png`) });
      }
      const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, sh: document.documentElement.scrollHeight }));
      console.log(type, mode, JSON.stringify(ov));
    }
    if (errors.length) console.log('errors:', errors);
    await ctx.close();
  }
  await browser.close();
})();
