/* 把运行期文件同步到 gh-pages 分支并推送，触发 GitHub Pages 重新构建。
 * 用法：node tests/deploy-pages.cjs [--dry-run]
 * 可用环境变量覆盖：PAGES_REPO（默认 chiyu98/xinyu-love-test）、PAGES_BRANCH（默认 gh-pages）、PAGES_SITE。
 * 依赖：git、已登录的 gh（gh auth login，用于推送凭据）；gh 不可用时回退到系统 git 凭据。
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const REPO = process.env.PAGES_REPO || 'chiyu98/xinyu-love-test';
const BRANCH = process.env.PAGES_BRANCH || 'gh-pages';
const SITE = process.env.PAGES_SITE || 'https://chiyu98.github.io/xinyu-love-test/';
const DRY = process.argv.includes('--dry-run');
// 部署分支只放这些运行期文件（.nojekyll 会在克隆目录里自动补上）
const DEPLOY_ITEMS = ['index.html', 'manifest.webmanifest', 'sw.js', 'README.md', 'assets'];
const WORK = path.join(os.tmpdir(), 'opencode', 'xinyu-gh-pages');

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function main() {
  for (const item of DEPLOY_ITEMS) {
    if (!fs.existsSync(path.join(ROOT, item))) throw new Error('缺少运行期文件：' + item);
  }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const ver = (sw.match(/const VERSION = '([^']+)'/) || [])[1] || '?';

  fs.rmSync(WORK, { recursive: true, force: true });
  console.log('克隆 ' + REPO + '#' + BRANCH + ' → ' + WORK);
  git(['clone', '--quiet', '--branch', BRANCH, '--single-branch', 'https://github.com/' + REPO + '.git', WORK]);

  // 1. 清空工作区（保留 .git 与 .nojekyll）
  for (const name of fs.readdirSync(WORK)) {
    if (name === '.git' || name === '.nojekyll') continue;
    fs.rmSync(path.join(WORK, name), { recursive: true, force: true });
  }
  // 2. 全量复制运行期文件
  for (const item of DEPLOY_ITEMS) {
    fs.cpSync(path.join(ROOT, item), path.join(WORK, item), { recursive: true });
  }
  if (!fs.existsSync(path.join(WORK, '.nojekyll'))) fs.writeFileSync(path.join(WORK, '.nojekyll'), '');

  const status = git(['status', '--porcelain'], WORK).trim();
  if (!status) {
    console.log('无变化：' + BRANCH + ' 已是最新（sw.js ' + ver + '）→ ' + SITE);
    return;
  }
  console.log('将要发布的变更：');
  for (const line of status.split(/\r?\n/)) console.log('  ' + line);
  if (DRY) {
    console.log('dry-run：不提交、不推送。');
    return;
  }
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  git(['add', '-A'], WORK);
  git(['-c', 'user.name=chiyu98', '-c', 'user.email=202952009+chiyu98@users.noreply.github.com',
    'commit', '--quiet', '-m', 'deploy: 同步运行期文件（sw.js ' + ver + '，' + stamp + '）'], WORK);

  // 3. 推送：优先用本机 gh 的凭据助手；失败时回退到系统 git 凭据
  let pushed = false;
  try {
    git(['-c', 'credential.helper=', '-c', 'credential.https://github.com.helper=!gh auth git-credential', 'push', '--quiet', 'origin', BRANCH], WORK);
    pushed = true;
  } catch (e) {
    const detail = String(e.stderr || e.message || '').trim().split(/\r?\n/).slice(-3).join(' | ');
    console.log('gh 凭据推送未成功（' + detail + '），改用系统 git 凭据重试 …');
  }
  if (!pushed) git(['push', '--quiet', 'origin', BRANCH], WORK);
  console.log('已推送 ' + BRANCH + '（sw.js ' + ver + '）。GitHub Pages 通常 1 分钟内完成构建：' + SITE);
}

try {
  main();
} catch (e) {
  console.error('部署失败：' + String(e.stderr || e.message || e).trim());
  process.exit(1);
}
