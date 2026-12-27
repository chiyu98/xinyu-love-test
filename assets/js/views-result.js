/* =========================================================
   心屿 · 结果报告模板（上半部分：主视觉 / 依恋坐标 / 深度解读）
   ========================================================= */
(function () {
  'use strict';

  const X = window.XINYU;
  const { TYPES, ART, QUESTIONS } = X;
  const TPL = window.XINYU_TPL;
  const CHARTS = window.XINYU_CHARTS;
  const { ICON, pad2, formatDate, formatDotDate, reportCode, hasProgress } = TPL;
  const brandHTML = TPL.brandHTML;
  const historyBtnHTML = TPL.historyBtnHTML;
  const TOTAL_Q = QUESTIONS.length;

  function splitTitle(title) {
    return `<span>${title.slice(0, 2)}</span><span class="title-accent">${title.slice(2)}</span>`;
  }

  function levelLabel(level) {
    return level === 'high' ? '充足' : level === 'mid' ? '适中' : '可练习';
  }

  function axisState(kind, pct) {
    if (kind === 'anxiety') {
      if (pct >= 50) return '偏高 · 容易怕被丢下';
      if (pct >= 35) return '适中 · 偶尔会不安';
      return '偏低 · 更能安心';
    }
    if (pct >= 50) return '偏高 · 习惯先保护自己';
    if (pct >= 35) return '适中 · 会靠近也会退';
    return '偏低 · 愿意让人靠近';
  }

  function insightText(res) {
    if (res.lowDim) {
      return `这份答卷里，你最稳的底气来自「${res.topDim.name}」；而「${res.lowDim.name}」是你此刻最值得温柔练习的部分。先看见，就是改变的开始。`;
    }
    return '这份答卷里，你的五个维度排得很整齐：没有明显的短板，也意味着每一项都还有继续生长的空间。';
  }

  function axisMeterHTML(kind, res) {
    const isAnx = kind === 'anxiety';
    const pct = isAnx ? res.anxietyPct : res.avoidancePct;
    const title = isAnx ? '依恋焦虑' : '依恋回避';
    const en = isAnx ? 'ANXIETY' : 'AVOIDANCE';
    const desc = isAnx
      ? '衡量你对「被丢下、不够重要」的敏感程度。'
      : '衡量你对「太靠近、失去自我」的不适程度。';
    return `
<div class="axis-meter axis-${kind}">
  <div class="axis-head">
    <div class="axis-name"><strong>${title}</strong><em>${en}</em></div>
    <span class="axis-state">${axisState(kind, pct)}</span>
    <b class="axis-pct">${pct}<small>%</small></b>
  </div>
  <div class="axis-bar" role="img" aria-label="${title} ${pct}%，${axisState(kind, pct)}" style="--pct:${pct}%">
    <span class="axis-fill"></span>
    <i class="axis-threshold" aria-hidden="true"></i>
    <i class="axis-marker" aria-hidden="true"></i>
  </div>
  <div class="axis-foot"><span>${desc}</span><span class="axis-mark-note">虚线为偏高 / 偏低分界（50%）</span></div>
</div>`;
  }

  function dimCardsHTML(res) {
    return res.dimList.map((d) => {
      const isTop = res.topDim && d.key === res.topDim.key;
      const isLow = res.lowDim && d.key === res.lowDim.key;
      const badge = isLow ? '<span class="dim-badge is-grow">最想补的功课</span>' : isTop ? '<span class="dim-badge is-top">最稳的底气</span>' : '';
      return `
<article class="dim-card ${isTop ? 'is-top' : ''} ${isLow ? 'is-low' : ''}">
  <div class="dim-card-head">
    <div><span class="dim-card-en">${d.en}</span><h3>${d.name}</h3></div>
    <strong class="dim-score">${d.pct}<small>%</small></strong>
  </div>
  <div class="dim-bar"><span style="--w:${d.pct}%"></span></div>
  <div class="dim-card-meta"><span class="dim-level level-${d.level}">${levelLabel(d.level)}</span>${badge}</div>
  <p class="dim-card-text">${d.feedback}</p>
</article>`;
    }).join('');
  }

  TPL.result = function (record, res, state, preReveal) {
    const t = res.type;
    const code = reportCode(record);
    const doneArr = state.checks[record.id] || [false, false, false];
    const doneCount = doneArr.filter(Boolean).length;
    const dateDot = formatDotDate(record.createdAt);
    const history = state.history;

    const hero = `
<section class="result-hero theme-${t.id}" id="overview" data-result-section>
  <span class="result-hero-orb orb-a" aria-hidden="true"></span>
  <span class="result-hero-orb orb-b" aria-hidden="true"></span>
  <span class="result-hero-grid" aria-hidden="true"></span>
  <div class="container result-hero-inner">
    <div class="result-copy">
      <p class="eyebrow reveal" style="--d:.05s">YOUR LOVE ATTACHMENT PORTRAIT · ${dateDot}</p>
      <div class="result-badge reveal" style="--d:.1s">
        <span class="result-badge-dot" aria-hidden="true"></span>
        <span>${t.name} · ${t.en}</span><i>·</i><span>${t.code}</span>
      </div>
      <h1 class="result-title reveal" style="--d:.15s">${splitTitle(t.title)}</h1>
      <p class="result-tagline reveal" style="--d:.22s">${t.tagline}</p>
      <p class="result-summary reveal" style="--d:.28s">${t.summary}</p>
      <div class="keyword-row reveal" style="--d:.34s">${t.keywords.map((k) => `<span># ${k}</span>`).join('')}</div>
      <div class="result-actions reveal" style="--d:.4s">
        <button type="button" class="btn btn-primary btn-lg" data-open-poster>
          ${ICON.poster}<span>生成分享海报</span>${ICON.arrow}
        </button>
        <button type="button" class="btn btn-outline btn-lg" data-copy-manual>
          ${ICON.copy}<span>复制相处说明书</span>
        </button>
      </div>
      <p class="result-meta reveal" style="--d:.46s">REPORT NO. ${code} · 完成于 ${formatDate(record.createdAt, true)}</p>
    </div>

    <div class="result-visual reveal" style="--d:.2s">
      <div class="portrait-wrap">
        <span class="portrait-ring" aria-hidden="true"></span>
        <div class="portrait-card">
          <div class="portrait-art" aria-hidden="true">${ART[t.id]}</div>
          <div class="portrait-card-foot"><span>${t.en} · ${t.code}</span><span>NO. ${code.slice(-4)}</span></div>
        </div>
        <div class="score-sticker" aria-label="安全指数 ${res.safetyIndex} 分，满分 100 分">
          <span class="score-sticker-label">安全指数</span>
          <strong>${res.safetyIndex}</strong>
          <small>/ 100</small>
          <span class="score-sticker-star" aria-hidden="true">✦</span>
        </div>
        <div class="coord-sticker">
          <span><i class="coord-dot coord-dot-anx" aria-hidden="true"></i>焦虑 <b>${res.anxietyPct}%</b></span>
          <span><i class="coord-dot coord-dot-avo" aria-hidden="true"></i>回避 <b>${res.avoidancePct}%</b></span>
        </div>
      </div>
    </div>
  </div>
</section>`;

    const coordinates = `
<section class="section result-section coordinates-section" id="coordinates" data-result-section>
  <div class="container">
    <div class="section-heading split-heading">
      <div class="heading-left">
        <p class="eyebrow"><span class="eyebrow-no">01</span> YOUR COORDINATES</p>
        <h2 class="section-title">你在爱里的坐标</h2>
      </div>
      <div class="heading-right">
        <p class="section-lead">两个核心轴，决定你的依恋姿态；五个维度，拼出你爱人的方式。没有好坏，只有此刻的位置。</p>
      </div>
    </div>

    <div class="coord-layout">
      <article class="paper-card coord-card">
        <header class="card-head">
          <div><span class="card-kicker">ATTACHMENT MAP</span><h3>依恋坐标</h3></div>
          <span class="card-pill">焦虑 × 回避</span>
        </header>
        <div class="quad-wrap">${CHARTS.quadrantSVG(res)}</div>
        <div class="axis-meters">
          ${axisMeterHTML('anxiety', res)}
          ${axisMeterHTML('avoidance', res)}
        </div>
      </article>

      <article class="paper-card radar-card theme-${t.id}">
        <header class="card-head">
          <div><span class="card-kicker">FIVE ENERGIES</span><h3>五维能量</h3></div>
          <span class="card-pill card-pill-dark">满分 100%</span>
        </header>
        <div class="radar-wrap">${CHARTS.radarSVG(res)}</div>
        <div class="radar-callouts">
          <div class="radar-callout">
            <span class="callout-label">最稳的底气</span>
            <strong>${res.topDim.name}<b>${res.topDim.pct}%</b></strong>
          </div>
          <div class="radar-callout">
            <span class="callout-label">${res.lowDim ? '最想补的功课' : '发展状态'}</span>
            <strong>${res.lowDim ? `${res.lowDim.name}<b>${res.lowDim.pct}%</b>` : `五维均衡<b>${res.topDim.pct}%</b>`}</strong>
          </div>
        </div>
      </article>
    </div>

    <div class="dim-grid">${dimCardsHTML(res)}</div>
  </div>
</section>`;

    const portrait = `
<section class="section result-section portrait-section" id="portrait" data-result-section>
  <div class="container">
    <div class="section-heading split-heading">
      <div class="heading-left">
        <p class="eyebrow"><span class="eyebrow-no">02</span> YOUR PORTRAIT</p>
        <h2 class="section-title">你在爱里的样子</h2>
      </div>
      <div class="heading-right">
        <p class="section-lead">类型不是一间关住你的房间，而是一张地图。它告诉你：你习惯从哪里出发，又可以往哪里走。</p>
      </div>
    </div>

    <div class="portrait-grid">
      <article class="narrative-card">
        <span class="narrative-quote-mark" aria-hidden="true">“</span>
        <p class="narrative-lead">${t.narrative[0]}</p>
        <p>${t.narrative[1]}</p>
        <div class="narrative-insight">
          <span class="insight-label">这份答卷里的你</span>
          <p>${insightText(res)}</p>
        </div>
        <blockquote class="pull-quote">“${t.quote}”</blockquote>
      </article>

      <aside class="strengths-card theme-${t.id}">
        <p class="eyebrow dark">YOUR SUPERPOWERS</p>
        <h3>你的恋爱<br>超能力</h3>
        <ol class="strength-list">
          ${t.strengths.map((s, i) => `
            <li>
              <span class="strength-no">${pad2(i + 1)}</span>
              <div><h4>${s.title}</h4><p>${s.desc}</p></div>
            </li>`).join('')}
        </ol>
      </aside>
    </div>

    <div class="cautions-card">
      <div class="cautions-head">
        <div>
          <p class="eyebrow dark">TENDER REMINDERS</p>
          <h3>当心，这些时刻容易困住你</h3>
        </div>
        <p>它们不是缺点，只是曾经保护过你的方式。<br>现在，你可以慢慢换一种更舒服的用法。</p>
      </div>
      <div class="cautions-grid">
        ${t.cautions.map((c, i) => `
          <article class="caution-item">
            <span class="caution-no">0${i + 1}</span>
            <h4>${c.title}</h4>
            <p>${c.desc}</p>
          </article>`).join('')}
      </div>
    </div>
  </div>
</section>`;

    const growth = TPL._resultGrowth(t, record, res, doneArr, doneCount);
    const manual = TPL._resultManual(t, res);
    const ending = TPL._resultEnding(t, res);
    const footer = TPL._resultFooter();

    const dots = ['overview', 'coordinates', 'portrait', 'growth', 'manual'];
    const navLabels = { coordinates: '依恋坐标', portrait: '深度解读', growth: '成长处方', manual: '相处说明书' };

    return `
<div class="page result-page theme-${t.id} ${preReveal ? 'is-waiting' : 'is-revealed'}" data-record-id="${record.id}">
  <header class="result-top">
    <div class="container result-top-inner">
      ${brandHTML()}
      <div class="result-top-actions">
        ${historyBtnHTML(history.length)}
        <button type="button" class="btn btn-ink btn-sm" data-start-test="fresh">再测一次</button>
      </div>
    </div>
  </header>

  <div class="subnav-wrap">
    <nav class="subnav" aria-label="报告章节导航">
      <button type="button" class="subnav-link is-active" data-spy-target="coordinates">依恋坐标</button>
      <button type="button" class="subnav-link" data-spy-target="portrait">深度解读</button>
      <button type="button" class="subnav-link" data-spy-target="growth">成长处方</button>
      <button type="button" class="subnav-link" data-spy-target="manual">相处说明书</button>
      <span class="subnav-sep" aria-hidden="true"></span>
      <button type="button" class="subnav-cta" data-open-poster>${ICON.poster}<span>分享海报</span></button>
    </nav>
  </div>

  <main>
    ${hero}
    ${coordinates}
    ${portrait}
    ${growth}
    ${manual}
    ${ending}
  </main>
  ${footer}
</div>`;
  };

  TPL._resultHelpers = { splitTitle, levelLabel, axisState, insightText, dimCardsHTML };
})();
