/* 把运行期文件发布到 gh-pages 分支并推送，触发 GitHub Pages 重新构建。
 *
 * 做法：在系统临时目录里新建一个干净的 git 仓库，只放入运行期文件
 * （index.html、manifest.webmanifest、sw.js、assets/ 下的字体与图标、README.md、.nojekyll），
 * 生成单个提交后强制推送到 gh-pages —— 因此部署分支只保留最近一次发布，
 * 不需要先克隆仓库，整次发布只有「推送」一次网络操作（失败会自动重试）。
 *
 * 用法：node tests/deploy-pages.cjs [--dry-run]
 * 环境变量：PAGES_REPO（默认 chiyu98/xinyu-love-test）、PAGES_BRANCH（默认 gh-pages）、
 *          PAGES_SITE（默认 https://chiyu98.github.io/xinyu-love-test/）。
 * 依赖：git、已登录的 gh（gh auth login，用于推送凭据；不可用时回退到系统 git 凭据）。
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
const REMOTE = 'https://github.com/' + REPO + '.git';
const DRY = process.argv.includes('--dry-run');
// 部署分支只放这些运行期文件（.nojekyll 会在临时目录里自动补上）
const DEPLOY_ITEMS = ['index.html', 'manifest.webmanifest', 'sw.js', 'README.md', 'assets'];
// CSS / JS 源文件已内联进 index.html，不再发布到 gh-pages
const DEPLOY_SKIP = ['assets/css', 'assets/js'];
const TMP = path.join(os.tmpdir(), 'opencode');
const WORK = path.join(TMP, 'xinyu-gh-pages');
const STAMP = path.join(TMP, 'xinyu-gh-pages.last'); // 记录上次成功推送的 git tree 哈希，用于判断「无变化」

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errText = (e) => String((e && (e.stderr || e.message)) || e).trim();

async function pushWithRetry() {
  const target = 'HEAD:refs/heads/' + BRANCH;
  const withGh = ['-c', 'credential.helper=', '-c', 'credential.https://github.com.helper=!gh auth git-credential',
    'push', '--quiet', '--force', REMOTE, target];
  const plain = ['push', '--quiet', '--force', REMOTE, target];
  let lastErr = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      git(withGh, WORK);
      return true;
    } catch (e) { lastErr = errText(e); }
    try {
      git(plain, WORK);
      return true;
    } catch (e) { lastErr = errText(e); }
    if (attempt < 3) {
      console.log('推送失败（第 ' + attempt + ' 次）：' + lastErr.split(/\r?\n/).slice(-1)[0] + '；4 秒后重试 …');
      await sleep(4000);
    }
  }
  throw new Error(lastErr);
}

async function main() {
  for (const item of DEPLOY_ITEMS) {
    if (!fs.existsSync(path.join(ROOT, item))) throw new Error('缺少运行期文件：' + item);
  }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const ver = (sw.match(/const VERSION = '([^']+)'/) || [])[1] || '?';

  // 1. 全新的临时仓库 + 只复制运行期文件
  fs.rmSync(WORK, { recursive: true, force: true });
  fs.mkdirSync(WORK, { recursive: true });
  git(['init', '--quiet', '-b', BRANCH], WORK);
  for (const item of DEPLOY_ITEMS) {
    fs.cpSync(path.join(ROOT, item), path.join(WORK, item), { recursive: true });
  }
  for (const rel of DEPLOY_SKIP) fs.rmSync(path.join(WORK, rel), { recursive: true, force: true });
  fs.writeFileSync(path.join(WORK, '.nojekyll'), '');
  git(['add', '-A'], WORK);

  const files = git(['ls-files'], WORK).trim().split(/\r?\n/).filter(Boolean);
  const tree = git(['write-tree'], WORK).trim(); // 同一份文件内容永远得到同一个 tree 哈希
  const last = fs.existsSync(STAMP) ? fs.readFileSync(STAMP, 'utf8').trim() : '';
  console.log('运行期文件 ' + files.length + ' 个（sw.js ' + ver + '），tree ' + tree.slice(0, 10));
  if (files.some((f) => f.startsWith('tests/') || f === '.gitignore')) throw new Error('部署清单里混入了非运行期文件');

  if (tree === last) {
    console.log('无变化：与上次成功发布的文件完全一致，无需推送。' + SITE);
    return;
  }
  if (DRY) {
    console.log('dry-run：将发布以下文件，但不提交、不推送：');
    for (const f of files) console.log('  ' + f);
    return;
  }

  // 2. 生成部署提交（单根提交，部署分支不保留历史）
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  git(['-c', 'user.name=chiyu98', '-c', 'user.email=202952009+chiyu98@users.noreply.github.com',
    'commit', '--quiet', '-m', 'deploy: 心屿 · 恋爱依恋图鉴（sw.js ' + ver + '，' + stamp + '）'], WORK);

  // 3. 推送（自动重试），成功后记录 tree 哈希
  await pushWithRetry();
  fs.writeFileSync(STAMP, tree + '\n', 'utf8');
  console.log('已推送到 ' + REPO + '#' + BRANCH + '。GitHub Pages 通常 1 分钟内完成构建：' + SITE);
}

main().catch((e) => {
  console.error('部署失败：' + errText(e));
  process.exit(1);
});
