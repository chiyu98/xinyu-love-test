/* =========================================================
   心屿 · 结果报告模板（下半部分：成长处方 / 说明书 / 结尾 / 记录）
   ========================================================= */
(function () {
  'use strict';

  const X = window.XINYU;
  const { TYPES, ART, QUESTIONS, DIMENSIONS } = X;
  const TPL = window.XINYU_TPL;
  const CHARTS = window.XINYU_CHARTS;
  const { ICON, pad2, formatDate, reportCode, score } = { ...TPL, score: X.score };
  const brandHTML = TPL.brandHTML;
  const TOTAL_Q = QUESTIONS.length;

  let copySeq = 0;

  /* ---------- 成长处方 ---------- */
  TPL._resultGrowth = function (t, record, res, doneArr, doneCount) {
    const titles = {
      0: '慢慢来，做到一个就很好',
      1: '已经在路上了',
      2: '只差最后一步啦',
      3: '三个练习都点亮了',
    };
    const subs = {
      0: '不需要一次变成另一个人，先挑最想试的那一个。',
      1: '每点亮一个，都是在给未来的自己多一个选择。',
      2: '不用着急，按自己的节奏来。',
      3: '把它们带回真实的关系里，需要时再回来看看。',
    };
    const practices = t.advice.map((a, i) => {
      const done = !!doneArr[i];
      return `
<button type="button" class="practice-card ${done ? 'is-done' : ''}" data-practice-index="${i}" aria-pressed="${done}">
  <span class="practice-check" aria-hidden="true">${ICON.check}</span>
  <span class="practice-body">
    <span class="practice-kicker">练习 0${i + 1} · 今天就能开始</span>
    <span class="practice-title">${a.title}</span>
    <span class="practice-desc">${a.desc}</span>
  </span>
  <span class="practice-done-tag" aria-hidden="true">已点亮</span>
</button>`;
    }).join('');

    const dots = [0, 1, 2].map((i) => `<span class="practice-dot ${doneArr[i] ? 'is-done' : ''}" data-practice-dot="${i}"></span>`).join('');

    return `
<section class="section result-section growth-section" id="growth" data-result-section>
  <div class="container">
    <div class="section-heading split-heading">
      <div class="heading-left">
        <p class="eyebrow"><span class="eyebrow-no">03</span> LITTLE PRACTICES</p>
        <h2 class="section-title">给未来的你，<br>3 个微小练习</h2>
      </div>
      <div class="heading-right">
        <p class="section-lead">安全感不是想出来的，是在一次次新的经验里长出来的。不用三件都做，先从最想试的那一个开始。</p>
        <p class="heading-note">点一下卡片，把它标记为「已点亮」。进度只保存在本机。</p>
      </div>
    </div>

    <div class="growth-grid">
      <aside class="practice-progress-card theme-${t.id}" aria-live="polite">
        <p class="eyebrow dark">TINY STEPS</p>
        <div class="ring-wrap">
          ${CHARTS.ringSVG(doneCount, 3)}
          <div class="ring-center"><strong data-practice-count>${doneCount}</strong><span>/ 3</span></div>
        </div>
        <h3 data-practice-title>${titles[doneCount]}</h3>
        <p data-practice-sub>${subs[doneCount]}</p>
        <div class="practice-dots" aria-hidden="true">${dots}</div>
        <span class="practice-ornament" aria-hidden="true">✦</span>
      </aside>

      <div class="practice-list">${practices}</div>
    </div>
  </div>
</section>`;
  };

  /* ---------- 相处说明书 ---------- */
  TPL._resultManual = function (t, res) {
    const best = t.bestMatches.map((m) => {
      const mt = TYPES[m.type];
      return `
<article class="match-item">
  <div class="match-head">
    <span class="match-art theme-${mt.id}" aria-hidden="true">${ART[mt.id]}</span>
    <div class="match-name">
      <span class="match-badge">合拍练习生</span>
      <strong>${mt.name} · ${mt.title}</strong>
      <small>${mt.en} · ${mt.code}</small>
    </div>
  </div>
  <p>${m.note}</p>
</article>`;
    }).join('');

    const wt = TYPES[t.watchOut.type];
    const watch = `
<article class="match-item is-watch">
  <div class="match-head">
    <span class="match-art theme-${wt.id}" aria-hidden="true">${ART[wt.id]}</span>
    <div class="match-name">
      <span class="match-badge is-alert">需要多些耐心</span>
      <strong>${wt.name} · ${wt.title}</strong>
      <small>${wt.en} · ${wt.code}</small>
    </div>
  </div>
  <p>${t.watchOut.note}</p>
</article>`;

    return `
<section class="section result-section manual-section" id="manual" data-result-section>
  <div class="container">
    <div class="section-heading split-heading">
      <div class="heading-left">
        <p class="eyebrow"><span class="eyebrow-no">04</span> LOVE MANUAL</p>
        <h2 class="section-title">把这份说明书，<br>发给在乎的人</h2>
      </div>
      <div class="heading-right">
        <p class="section-lead">爱不是猜谜。与其让 TA 猜来猜去，不如直接告诉 TA：怎样做，会让你更安心。</p>
        <p class="heading-note">点击卡片右下角，可一键复制成微信文字。</p>
      </div>
    </div>

    <div class="manual-grid">
      <article class="manual-card theme-${t.id}">
        <span class="manual-stamp" aria-hidden="true">LOVE<br>MANUAL</span>
        <div class="manual-head">
          <span>TO · 那个想好好爱我的人</span>
          <span>FROM · 一个${t.name}的爱人</span>
        </div>
        <h3>${t.partnerTitle}</h3>
        <ol class="manual-tips">
          ${t.partnerTips.map((tip, i) => `<li><span class="manual-tip-no">0${i + 1}</span><p>${tip}</p></li>`).join('')}
        </ol>
        <div class="manual-foot">
          <p>“${t.quote}”</p>
          <button type="button" class="btn btn-ink btn-sm" data-copy-manual>${ICON.copy}<span>复制这段文字</span></button>
        </div>
      </article>

      <aside class="match-card">
        <p class="eyebrow">LOVE PAIRS</p>
        <h3>谁更适合与你同行？</h3>
        <div class="match-list">
          ${best}
          ${watch}
          <article class="match-item is-self">
            <div class="match-head">
              <span class="match-art theme-${t.id}" aria-hidden="true">${ART[t.id]}</span>
              <div class="match-name">
                <span class="match-badge is-plain">你自己</span>
                <strong>${t.name} · ${t.title}</strong>
                <small>你也是自己最好的练习对象</small>
              </div>
            </div>
            <p>${res.lowDim
              ? `把「${res.lowDim.name}」当作接下来一个月的观察点：不要求自己立刻变好，只记录每一次「我又有新选择」的瞬间。`
              : '五个维度都很均衡，接下来可以试着把这份稳定带进一段更真实、更深入的关系里。'}</p>
          </article>
        </div>
        <p class="match-disclaimer"><span aria-hidden="true">✦</span> 类型不是配对的判决书。真正决定关系质量的，是两个人在差异里，愿不愿意继续理解。</p>
      </aside>
    </div>
  </div>
</section>`;
  };

  /* ---------- 结尾 CTA ---------- */
  TPL._resultEnding = function (t, res) {
    return `
<section class="result-ending theme-${t.id}">
  <span class="ending-orb ending-orb-1" aria-hidden="true"></span>
  <span class="ending-orb ending-orb-2" aria-hidden="true"></span>
  <div class="container ending-inner">
    <p class="eyebrow dark">KEEP THIS PORTRAIT</p>
    <h2>把这一刻的自己，<br>好好收藏。</h2>
    <p class="ending-lead">也可以把测试发给朋友，看看 TA 是怎样去爱的。</p>
    <div class="ending-actions">
      <button type="button" class="btn btn-ink btn-lg" data-open-poster>${ICON.poster}<span>生成分享海报</span>${ICON.arrow}</button>
      <button type="button" class="btn btn-outline-dark btn-lg" data-start-test="fresh">再测一次</button>
      <button type="button" class="btn btn-outline-dark btn-lg" data-invite-friend>${ICON.copy}<span>复制邀请文案</span></button>
    </div>
  </div>
</section>`;
  };

  /* ---------- 页脚 ---------- */
  TPL._resultFooter = function () {
    return `
<footer class="site-footer result-footer">
  <div class="container footer-top">
    <div class="footer-brand">
      ${brandHTML()}
      <p>一座安放情绪的小岛。<br>陪你把说不清的感受，慢慢说清楚。</p>
    </div>
    <div class="footer-links">
      <button type="button" data-open-history>我的探索记录</button>
      <button type="button" data-open-poster>生成分享海报</button>
      <button type="button" data-start-test="fresh">重新测一次</button>
    </div>
  </div>
  <div class="container footer-bottom">
    <p>© 2026 心屿 XINYU · 恋爱依恋图鉴</p>
    <p>本测评为心理科普与自我探索工具，结果仅供自我探索与沟通参考，不构成心理诊断、治疗建议或配对承诺。如你正经历持续的情绪困扰，请寻求专业心理服务。</p>
  </div>
</footer>`;
  };

  /* ---------- 我的记录弹窗内容 ---------- */
  TPL.historyBody = function (state) {
    const inProgress = TPL.hasProgress(state.progress);
    const progressHtml = inProgress ? `
<div class="history-progress">
  <div class="history-progress-copy">
    <span class="history-progress-tag">未完成的探索</span>
    <strong>上次停在第 ${Math.min(state.progress.index + 1, TOTAL_Q)} 题</strong>
    <small>已答 ${state.progress.answers.filter((a) => a !== null && a !== undefined).length} / ${TOTAL_Q} 题，答案还在。</small>
  </div>
  <button type="button" class="btn btn-primary btn-sm" data-continue-test>继续作答${ICON.arrow}</button>
</div>` : '';

    if (!state.history.length) {
      return `${progressHtml}
<div class="history-empty">
  <span class="history-empty-art" aria-hidden="true">♥</span>
  <h3>这里还空空的</h3>
  <p>完成第一次探索后，你的依恋图鉴会安静地躺在这里，<br>随时可以回来翻看。</p>
  <button type="button" class="btn btn-primary btn-lg" data-start-test="fresh">开始第一次探索${ICON.arrow}</button>
</div>`;
    }

    const items = state.history.map((record) => {
      let r;
      try { r = score(record.answers); } catch (e) { return ''; }
      const t = r.type;
      const d = new Date(record.createdAt);
      const day = pad2(d.getDate());
      const month = `${d.getFullYear()}.${pad2(d.getMonth() + 1)}`;
      const time = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
      return `
<article class="history-item theme-${t.id}">
  <div class="history-date" aria-hidden="true"><strong>${day}</strong><span>${month}</span><small>${time}</small></div>
  <div class="history-main">
    <span class="history-type">${t.name} · ${t.en} · ${t.code}</span>
    <h3>${t.title}</h3>
    <p>${t.tagline}</p>
    <div class="history-metrics"><span>安全指数 <b>${r.safetyIndex}</b></span><span>焦虑 ${r.anxietyPct}%</span><span>回避 ${r.avoidancePct}%</span></div>
  </div>
  <div class="history-actions">
    <button type="button" class="btn btn-ink btn-sm" data-open-record="${record.id}">查看报告${ICON.arrow}</button>
    <button type="button" class="icon-btn history-delete" data-delete-record="${record.id}" aria-label="删除 ${formatDate(record.createdAt, false)} 的${t.name}记录" title="删除这条记录">${ICON.trash}</button>
  </div>
</article>`;
    }).join('');

    return `${progressHtml}
<div class="history-list">${items}</div>
<p class="history-note"><span aria-hidden="true">✦</span> 记录只保存在当前浏览器。清除浏览器数据或更换设备后，记录不会跟着走。</p>`;
  };

  /* ---------- 找不到记录 ---------- */
  TPL.missingResult = function () {
    return `
<div class="page missing-page">
  <header class="site-header">
    <div class="container header-inner">
      ${brandHTML()}
      <button type="button" class="btn btn-ink btn-sm" data-start-test="fresh">重新测一次</button>
    </div>
  </header>
  <main class="missing-main">
    <div class="missing-art" aria-hidden="true">♥</div>
    <p class="eyebrow">LOST IN THE WIND</p>
    <h1>这份图鉴，<br>好像被风吹走了。</h1>
    <p class="missing-lead">我们没有在这台设备上找到这份报告。可能是记录被清理了，或者你打开的是另一台设备上的链接。</p>
    <div class="missing-actions">
      <button type="button" class="btn btn-primary btn-lg" data-start-test="fresh">重新测一次${ICON.arrow}</button>
      <a class="btn btn-outline btn-lg" href="#/">回到首页</a>
    </div>
  </main>
</div>`;
  };

  TPL._resultHelpers = TPL._resultHelpers || {};
  copySeq += 0;
})();
