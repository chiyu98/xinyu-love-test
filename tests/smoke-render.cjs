/* 无浏览器烟雾测试：在 Node 沙箱里加载数据与模板，渲染所有页面与弹层，检查异常与关键元素。
 * 用法：node tests/smoke-render.cjs
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const sandbox = { console };
sandbox.window = sandbox;
sandbox.self = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

for (const f of ['data.js', 'charts.js', 'views-home.js', 'views-result.js', 'views-result-more.js']) {
  const code = fs.readFileSync(path.join(ROOT, 'assets', 'js', f), 'utf8');
  vm.runInContext(code, sandbox, { filename: f });
}

const { XINYU, XINYU_TPL: TPL, XINYU_CHARTS: CH } = sandbox;
const errors = [];
function check(name, cond, detail) {
  if (!cond) errors.push(name + (detail ? ' — ' + detail : ''));
  console.log((cond ? '  ok  ' : ' FAIL ') + name + (cond ? '' : ' — ' + (detail || '')));
}

/* ---------- 统计四型分布 + 找各型代表答案 ---------- */
const rep = {};
const counts = {};
const total = Math.pow(4, 10);
for (let n = 0; n < total; n++) {
  const ans = [];
  let x = n;
  for (let i = 0; i < 10; i++) { ans.push(x % 4); x = Math.floor(x / 4); }
  const r = XINYU.score(ans);
  counts[r.type.id] = (counts[r.type.id] || 0) + 1;
  if (!rep[r.type.id]) rep[r.type.id] = ans.slice();
}
console.log('分布：' + Object.keys(counts).map((k) => `${k} ${(counts[k] / total * 100).toFixed(1)}%`).join('  '));
for (const k of Object.keys(rep)) {
  const r = XINYU.score(rep[k]);
  console.log(`代表 ${k}: [${rep[k].join(',')}] → 焦虑 ${r.anxietyPct} 回避 ${r.avoidancePct} 安全 ${r.safetyIndex} 类型 ${r.type.name}`);
}

/* ---------- 渲染 ---------- */
const now = new Date().toISOString();
const stateBase = {
  history: [], progress: null, checks: {}, selected: null, advancing: false,
  currentResult: null, pendingRevealId: null, revealStarted: false,
};
const home = TPL.home(Object.assign({}, stateBase));
check('首页渲染', home.length > 5000 && home.includes('hero') && home.includes('data-start-test'));
check('首页包含四型卡片', ['secure', 'anxious', 'avoidant', 'fearful'].every((id) => home.includes(`data-type-preview="${id}"`)));

const stateProg = Object.assign({}, stateBase, { progress: { answers: [0, 1], index: 1, updatedAt: Date.now() }, selected: 1 });
const testHtml = TPL.test(stateProg);
check('答题页渲染', testHtml.includes('data-option="0"') && testHtml.includes('test-main') && testHtml.includes('option-btn'));
check('答题页含进度', /data-progress|test-seg/.test(testHtml));

for (const id of Object.keys(rep)) {
  const record = { id: 'xy-test-' + id, createdAt: now, answers: rep[id] };
  const res = XINYU.score(rep[id]);
  const checks = { [record.id]: [true, false, true] };
  const st = Object.assign({}, stateBase, { history: [record], checks, currentResult: { record, res } });
  for (const pre of [true, false]) {
    let html = '';
    try {
      html = TPL.result(record, res, st, pre);
    } catch (e) {
      check(`结果页 ${id} preReveal=${pre}`, false, e.stack.split('\n').slice(0, 3).join(' | '));
      continue;
    }
    check(`结果页 ${id} preReveal=${pre}`, html.length > 15000 && html.includes('quadrant-svg') && html.includes('radar-svg') && html.includes('subnav-link') && html.includes('practice-card'), 'len=' + html.length);
    check(`结果页 ${id} 无 undefined/NaN`, !/undefined|NaN/.test(html.replace(/data-[\w-]+="[^"]*"/g, '')), (html.match(/.{0,30}(undefined|NaN).{0,30}/) || [''])[0]);
    check(`结果页 ${id} 自检无空 href`, !/href=""/.test(html));
  }
}

/* 状态：balanced / 无 lowDim 分支 */
const balanced = { answers: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2] };
const bres = XINYU.score(balanced.answers);
const brec = { id: 'xy-bal', createdAt: now, answers: balanced.answers };
let bhtml = '';
try {
  bhtml = TPL.result(brec, bres, Object.assign({}, stateBase, { history: [brec], currentResult: { record: brec, res: bres } }), false);
  check('平衡样本结果页', bhtml.length > 10000 && !/undefined|NaN/.test(bhtml));
} catch (e) {
  check('平衡样本结果页', false, e.message);
}
console.log('平衡样本：', bres.type.id, '焦虑', bres.anxietyPct, '回避', bres.avoidancePct, 'lowDim', bres.lowDim);

for (const id of ['secure', 'anxious', 'avoidant', 'fearful']) {
  let html = '';
  try { html = TPL.typeDialog(id); } catch (e) { check('类型弹层 ' + id, false, e.message); continue; }
  check('类型弹层 ' + id, html.length > 1500 && html.includes('type-modal-body') && !/undefined|NaN/.test(html));
}

/* 历史记录弹层：空 / 有记录 / 进行中 */
let hb = TPL.historyBody(Object.assign({}, stateBase));
check('历史弹层空状态', hb.includes('history-empty'));
const rec1 = { id: 'xy-a', createdAt: now, answers: rep.secure };
const rec2 = { id: 'xy-b', createdAt: new Date(Date.now() - 86400000).toISOString(), answers: rep.anxious };
let hb2 = TPL.historyBody(Object.assign({}, stateBase, {
  history: [rec1, rec2],
  progress: { answers: [0, 1, 2, 3, 4, 5, 6], index: 7, updatedAt: Date.now() },
}));
check('历史弹层列表', hb2.includes('data-open-record="xy-a"') && hb2.includes('data-delete-record="xy-b"') && hb2.includes('data-continue-test'));
check('历史弹层无 undefined', !/undefined|NaN/.test(hb2));

let miss = TPL.missingResult();
check('缺失页', miss.includes('missing-page'));

/* 图表函数 */
for (const id of Object.keys(rep)) {
  const res = XINYU.score(rep[id]);
  check('图表 ' + id, CH.quadrantSVG(res).includes('<svg') && CH.radarSVG(res).includes('<svg>') === false ? CH.radarSVG(res).includes('<svg') : true);
  check('圆环 ' + id, CH.ringSVG(1, 3).includes('<svg'));
}

if (errors.length) {
  console.error('\n失败 ' + errors.length + ' 项：');
  errors.forEach((e) => console.error(' - ' + e));
  process.exit(1);
}
console.log('\n全部渲染检查通过。');
