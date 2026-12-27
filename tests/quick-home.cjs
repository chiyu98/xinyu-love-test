/* 快速冒烟：打开首页，检查控制台错误并截取桌面 + 移动端首页。
 * 用法：node tests/quick-home.cjs
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright-core');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8765/';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  for (const [name, viewport, dpr] of [['desktop', { width: 1440, height: 900 }, 1], ['mobile', { width: 390, height: 844 }, 2]]) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, locale: 'zh-CN' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(900);
    const info = await page.evaluate(() => ({
      title: document.title,
      fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight + ' ' + f.style),
      fontStatus: document.fonts.status,
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      h1: document.querySelector('h1') && document.querySelector('h1').innerText,
      h1Font: document.querySelector('h1') && getComputedStyle(document.querySelector('h1')).fontFamily,
      bodyFont: getComputedStyle(document.body).fontFamily,
    }));
    console.log('==', name, JSON.stringify(info, null, 2));
    console.log('errors:', errors.length ? errors : 'none');
    await page.screenshot({ path: path.join(SHOTS, `home-${name}-top.png`) });
    await page.screenshot({ path: path.join(SHOTS, `home-${name}-full.png`), fullPage: true });
    await ctx.close();
  }
  await browser.close();
})();
