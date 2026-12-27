/* 视觉巡检：首页各区块 + 类型预览 / 历史记录 / 海报弹窗（桌面 & 移动）。
 * 用法：node tests/visual-dialogs.cjs [desktop|mobile|both]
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

async function seed(page) {
  await page.evaluate(({ answers }) => {
    const now = Date.now();
    const ids = ['secure', 'anxious', 'avoidant', 'fearful'];
    const history = ids.map((id, i) => ({ id: 'xy-seed-' + id, createdAt: new Date(now - i * 86400000 * 2.3).toISOString(), answers: answers[id] }));
    localStorage.setItem('xinyu.love.history.v1', JSON.stringify(history));
    localStorage.setItem('xinyu.love.checks.v1', JSON.stringify({ 'xy-seed-secure': [true, false, true] }));
    localStorage.removeItem('xinyu.love.progress.v1');
  }, { answers: ANSWERS });
}

(async () => {
  const modeArg = process.argv[2] || 'both';
  const modes = modeArg === 'both' ? ['desktop', 'mobile'] : [modeArg];
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  for (const mode of modes) {
    const mobile = mode === 'mobile';
    const ctx = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, locale: 'zh-CN',
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await seed(page);
    await page.reload({ waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);

    // 首页区块
    const sections = { types: '.types-section', dim: '.dim-section', how: '.how-section', voices: '.voices-section', final: '.final-cta' };
    const headerH = await page.evaluate(() => { const h = document.querySelector('.site-header'); return h ? h.getBoundingClientRect().height : 0; });
    for (const [name, sel] of Object.entries(sections)) {
      await page.evaluate(({ sel, headerH }) => {
        const el = document.querySelector(sel);
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - headerH + 1, behavior: 'instant' });
      }, { sel, headerH });
      await page.waitForTimeout(650);
      await page.screenshot({ path: path.join(SHOTS, `home-${mode}-${name}.png`) });
    }

    // 类型预览
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    for (const tid of ['secure', 'fearful']) {
      await page.click(`[data-type-preview="${tid}"]`);
      await page.waitForSelector('#type-dialog[open]');
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(SHOTS, `type-${tid}-${mode}.png`) });
      if (mobile) {
        await page.evaluate(() => { const d = document.querySelector('#type-dialog'); d.scrollTop = d.scrollHeight; });
        await page.waitForTimeout(400);
        await page.screenshot({ path: path.join(SHOTS, `type-${tid}-${mode}-bottom.png`) });
      }
      await page.click('#type-dialog .modal-close');
      await page.waitForTimeout(350);
    }

    // 历史记录
    await page.click('.site-header [data-open-history]');
    await page.waitForSelector('#history-dialog[open]');
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOTS, `history-${mode}.png`) });
    await page.click('#history-dialog .modal-close');
    await page.waitForTimeout(300);

    // 海报弹窗（进入种子结果页后打开）
    await page.goto(`${BASE}#/result/xy-seed-secure`);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('.view-result.is-revealed');
    await page.waitForTimeout(900);
    await page.click('.result-actions [data-open-poster]');
    await page.waitForSelector('#poster-dialog[open]');
    await page.waitForSelector('#poster-preview:not([hidden])', { timeout: 20000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOTS, `poster-${mode}.png`) });
    if (mobile) {
      await page.evaluate(() => { const d = document.querySelector('#poster-dialog'); d.scrollTop = d.scrollHeight; });
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(SHOTS, `poster-${mode}-bottom.png`) });
    }
    const poster = await page.evaluate(() => { const i = document.querySelector('#poster-preview'); return { w: i.naturalWidth, h: i.naturalHeight, shown: !i.hidden }; });
    console.log(mode, 'poster', JSON.stringify(poster), 'errors:', errors.length ? errors : 'none');
    await ctx.close();
  }
  await browser.close();
})();
