/* =========================================================
   心屿 · 页面模板（首页 / 测试页 / 类型预览）
   ========================================================= */
(function () {
  'use strict';

  const X = window.XINYU;
  const { BRAND, DIMENSIONS, QUESTIONS, TYPES, TYPE_ORDER, ART, MARQUEE_ITEMS, TESTIMONIALS } = X;
  const TPL = (window.XINYU_TPL = window.XINYU_TPL || {});
  const TOTAL_Q = QUESTIONS.length;

  /* ---------- 图标 ---------- */
  const ICON = {
    arrow: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m0 0l-6-6m6 6l-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    arrowLeft: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 12H5m0 0l6-6m-6 6l6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    arrowUpRight: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17L17 7m0 0H8m9 0v9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    arrowDown: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14m0 0l6-6m-6 6l-6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    history: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11Z" stroke="currentColor" stroke-width="1.8"/><path d="M8 9h8M8 12.5h8M8 16h4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="3" stroke="currentColor" stroke-width="1.9"/><path d="M15.5 8.5V6.8A2.3 2.3 0 0 0 13.2 4.5H6.8A2.3 2.3 0 0 0 4.5 6.8v6.4a2.3 2.3 0 0 0 2.3 2.3h1.7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
    poster: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="3" stroke="currentColor" stroke-width="1.9"/><path d="M8 8.5h8M8 12h5M8 15.5h3" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    spark: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.8c.7 5.2 3.5 8 8.8 8.8c-5.3.8-8.1 3.6-8.8 8.8c-.7-5.2-3.5-8-8.8-8.8c5.3-.8 8.1-3.6 8.8-8.8Z" fill="currentColor"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 7h14M10 7V5.5A1.5 1.5 0 0 1 11.5 4h1A1.5 1.5 0 0 1 14 5.5V7m-7 0l.8 11.1A2 2 0 0 0 9.8 20h4.4a2 2 0 0 0 2-1.9L17 7M10 11v5m4-5v5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  };

  const LOGO = `<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 44 44" fill="none"><rect width="44" height="44" rx="14" fill="#241B22"/><path d="M22 31.2C16.3 27.1 10.2 22.4 10.2 16.8C10.2 12.9 13.2 9.9 16.9 9.9C19.3 9.9 21.1 11.1 22 13C22.9 11.1 24.7 9.9 27.1 9.9C30.8 9.9 33.8 12.9 33.8 16.8C33.8 22.4 27.7 27.1 22 31.2Z" fill="#F15B4A"/><path d="M12.6 35.4C16.2 33.3 27.8 33.3 31.4 35.4" stroke="#F6F0E6" stroke-width="2.5" stroke-linecap="round"/><circle cx="22.2" cy="18.6" r="1.9" fill="#FFF8EC"/></svg></span>`;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDate(iso, withTime) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const date = `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
    return withTime ? `${date} ${pad2(d.getHours())}:${pad2(d.getMinutes())}` : date;
  }

  function formatDotDate(iso) {
    const d = new Date(iso);
    return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
  }

  function reportCode(record) {
    const d = new Date(record.createdAt);
    const date = `${String(d.getFullYear()).slice(2)}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
    const suffix = record.id.replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase().padStart(4, '0');
    return `XY-${date}-${suffix}`;
  }

  function hasProgress(progress) {
    return !!(
      progress &&
      Array.isArray(progress.answers) &&
      progress.answers.some((a) => a !== null && a !== undefined) &&
      progress.index >= 0 &&
      progress.index < TOTAL_Q
    );
  }

  TPL.ICON = ICON;
  TPL.LOGO = LOGO;
  TPL.brandHTML = brandHTML;
  TPL.historyBtnHTML = historyBtnHTML;
  TPL.ctaButtonHTML = ctaButtonHTML;
  TPL.pad2 = pad2;
  TPL.formatDate = formatDate;
  TPL.formatDotDate = formatDotDate;
  TPL.reportCode = reportCode;
  TPL.hasProgress = hasProgress;

  /* ---------- 通用小组件 ---------- */
  function brandHTML(extra) {
    return `<a class="brand ${extra || ''}" href="#/" aria-label="心屿 · 回到首页">${LOGO}<span class="brand-word"><b>心屿</b><small>XINYU</small></span></a>`;
  }

  function historyBtnHTML(count) {
    return `<button type="button" class="history-btn" data-open-history aria-label="查看我的探索记录，共 ${count} 条">
      ${ICON.history}<span class="history-btn-label">我的记录</span><span class="count" data-history-count>${count}</span>
    </button>`;
  }

  function ctaButtonHTML(progress, variant) {
    const inProgress = hasProgress(progress);
    const cls = `btn btn-lg ${variant === 'cream' ? 'btn-cream' : 'btn-primary'}`;
    if (inProgress) {
      const answered = progress.answers.filter((a) => a !== null && a !== undefined).length;
      return `<button type="button" class="${cls} cta-main" data-start-test="continue">
        <span>继续上次测试</span><span class="btn-badge">${answered}/${TOTAL_Q}</span>${ICON.arrow}
      </button>`;
    }
    return `<button type="button" class="${cls} cta-main" data-start-test="fresh">
      <span>开始测试</span><span class="btn-badge">FREE</span>${ICON.arrow}
    </button>`;
  }

  function typeCardHTML(t, index) {
    return `
<button type="button" class="type-card theme-${t.id}" data-type-preview="${t.id}" style="--order:${index}" aria-label="认识${t.name}：${t.title}">
  <span class="type-card-top">
    <span class="type-card-no">${pad2(t.order)}</span>
    <span class="type-card-en">${t.en} · ${t.code}</span>
    <span class="type-card-open" aria-hidden="true">${ICON.arrowUpRight}</span>
  </span>
  <span class="type-card-main">
    <span class="type-card-art" aria-hidden="true">${ART[t.id]}</span>
    <span class="type-card-copy">
      <span class="type-card-name">${t.name}</span>
      <span class="type-card-title">${t.title}</span>
      <span class="type-card-tagline">${t.tagline}</span>
    </span>
  </span>
  <span class="type-card-foot">
    <span class="type-tags">${t.keywords.map((k) => `<span># ${k}</span>`).join('')}</span>
    <span class="type-card-more">认识 ${t.name}<span aria-hidden="true">${ICON.arrow}</span></span>
  </span>
</button>`;
  }

  /* ---------- 首页 ---------- */
  TPL.home = function (state) {
    const progress = state.progress;
    const inProgress = hasProgress(progress);
    const answered = inProgress ? progress.answers.filter((a) => a !== null && a !== undefined).length : 0;
    const historyCount = state.history.length;

    const typeCards = TYPE_ORDER.map((id, i) => typeCardHTML(TYPES[id], i)).join('');

    const dimItems = DIMENSIONS.map((d, i) => `
      <li class="dim-item">
        <span class="dim-no">${pad2(i + 1)}</span>
        <span class="dim-info">
          <span class="dim-name-row"><strong>${d.name}</strong><em>${d.en}</em></span>
          <span class="dim-desc">${d.desc}</span>
        </span>
        <span class="dim-count">2 题</span>
      </li>`).join('');

    const marquee = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS]
      .map((t) => `<span class="marquee-item">${t}</span><span class="marquee-star" aria-hidden="true">✦</span>`)
      .join('');

    const voices = TESTIMONIALS.map((v) => `
      <figure class="voice-card theme-${v.theme}">
        <span class="voice-quote-mark" aria-hidden="true">“</span>
        <blockquote>${v.quote}</blockquote>
        <figcaption>
          <span class="voice-avatar" aria-hidden="true">${v.name.charAt(0)}</span>
          <span class="voice-meta"><strong>${v.name}</strong><small>${v.meta}</small></span>
          <span class="voice-type-dot" aria-hidden="true"></span>
        </figcaption>
      </figure>`).join('');

    return `
<div class="page home-page">
  <header class="site-header" id="site-header">
    <div class="container header-inner">
      ${brandHTML()}
      <nav class="site-nav" aria-label="页面导航">
        <button type="button" data-scroll="types">四种姿态</button>
        <button type="button" data-scroll="dimensions">测评维度</button>
        <button type="button" data-scroll="how">怎么测</button>
      </nav>
      <div class="header-actions">
        ${historyBtnHTML(historyCount)}
        <button type="button" class="btn btn-ink btn-sm header-start" data-start-test="${inProgress ? 'continue' : 'fresh'}">${inProgress ? '继续测试' : '开始测试'}</button>
      </div>
    </div>
  </header>

  <main>
    <!-- HERO -->
    <section class="hero">
      <div class="container hero-inner">
        <div class="hero-copy">
          <p class="eyebrow hero-eyebrow">
            <span class="eyebrow-dot" aria-hidden="true"></span>
            心屿测评 · ${BRAND.issue}
            <span class="eyebrow-rule" aria-hidden="true"></span>
            LOVE ATTACHMENT
          </p>
          <h1 class="hero-title">
            <span class="hero-title-line">你是怎样</span>
            <span class="hero-title-line hero-title-accent">
              <span class="accent-wrap">去爱
                <svg class="accent-swoosh" viewBox="0 0 240 26" fill="none" aria-hidden="true" preserveAspectRatio="none"><path d="M6 17C55 5 140 4 234 12" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M18 23C74 14 150 13 216 18" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" opacity=".55"/></svg>
              </span>的？
            </span>
          </h1>
          <p class="hero-lead">为什么有人越爱越安心，有人越靠近越想逃？<br>10 道真实关系情境，带你看清自己的依恋坐标、爱的超能力，以及让关系更稳的练习。</p>

          <div class="hero-actions">
            ${ctaButtonHTML(progress, 'primary')}
            ${inProgress
              ? `<button type="button" class="link-btn" data-start-test="fresh">重新开始<span aria-hidden="true">↻</span></button>`
              : `<button type="button" class="link-btn" data-scroll="types">先看看四种姿态<span aria-hidden="true">${ICON.arrowDown}</span></button>`}
          </div>
          ${inProgress
            ? `<p class="resume-hint"><span class="resume-dot" aria-hidden="true"></span>上次停在第 ${Math.min(progress.index + 1, TOTAL_Q)} 题，已答 ${answered} 题，答案已为你保留。</p>`
            : `<p class="hero-hint">不用登录，没有对错。凭第一直觉选就好。</p>`}

          <dl class="hero-stats">
            <div><dt>10</dt><dd>道情境题</dd></div>
            <div><dt>5</dt><dd>个关系维度</dd></div>
            <div><dt>≈2<small>min</small></dt><dd>完成时间</dd></div>
            <div><dt>0</dt><dd>登录负担</dd></div>
          </dl>
        </div>

        <div class="hero-visual" aria-hidden="true">
          <div class="hero-stage">
            <span class="stage-blob stage-blob-sun"></span>
            <span class="stage-blob stage-blob-sage"></span>
            <span class="stage-dots"></span>

            <div class="stage-card">
              <div class="stage-card-top">
                <span class="stage-card-brand">${LOGO}<b>心屿</b></span>
                <span class="stage-card-no">NO. 0127</span>
              </div>
              <div class="stage-art theme-secure">${ART.secure}</div>
              <div class="stage-card-info">
                <div>
                  <span class="stage-type">安全型 · SECURE</span>
                  <h3>稳稳去爱</h3>
                </div>
                <div class="stage-score"><span>安全指数</span><strong>86</strong></div>
              </div>
              <div class="stage-bars">
                <span style="--w:86%"><i>安全感</i><b></b></span>
                <span style="--w:78%"><i>情绪弹性</i><b></b></span>
                <span style="--w:82%"><i>主动表达</i><b></b></span>
              </div>
            </div>

            <div class="stage-note">
              <span class="note-tape" aria-hidden="true"></span>
              <span class="note-kicker">TODAY'S NOTE</span>
              <p>“爱不是猜谜，<br>是我想说，你愿听。”</p>
              <span class="note-heart" aria-hidden="true">♥</span>
            </div>

            <div class="stage-seal">
              <svg viewBox="0 0 120 120">
                <defs><path id="sealPath" d="M60,60 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0"/></defs>
                <circle cx="60" cy="60" r="57" fill="#F15B4A" stroke="#241B22" stroke-width="2.5"/>
                <text class="seal-text"><textPath href="#sealPath" startOffset="0">KNOW YOUR LOVE · 10 QUESTIONS · </textPath></text>
                <path d="M60 75C50 67 40 60 40 49.5C40 43 45 38 51 38C54.5 38 58 40 60 43C62 40 65.5 38 69 38C75 38 80 43 80 49.5C80 60 70 67 60 75Z" fill="#FFF8EC" stroke="#241B22" stroke-width="2.4" transform="rotate(-8 60 57)"/>
              </svg>
            </div>

            <div class="stage-chip">
              <span class="stage-chip-star" aria-hidden="true">✦</span>
              <span><b>4</b> 种依恋姿态 · 你是哪一种？</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 跑马灯 -->
    <div class="marquee" aria-hidden="true">
      <div class="marquee-track">${marquee}</div>
    </div>

    <!-- 四种姿态 -->
    <section class="section types-section" id="types">
      <div class="container">
        <div class="section-heading split-heading">
          <div class="heading-left">
            <p class="eyebrow"><span class="eyebrow-no">01</span> THE FOUR PATTERNS</p>
            <h2 class="section-title">四种爱的姿态，<br>你是哪一种？</h2>
          </div>
          <div class="heading-right">
            <p class="section-lead">没有哪种类型更好。所谓「不安全」，只是曾经保护过你的方式，如今可能有点旧了。</p>
            <p class="heading-note">点开任意一张卡片，先认识它们。</p>
          </div>
        </div>
        <div class="types-grid">${typeCards}</div>
        <p class="types-footnote"><span aria-hidden="true">✦</span> 你的结果可能是某一种主导类型，也可能带有相邻类型的影子。</p>
      </div>
    </section>

    <!-- 测评维度 -->
    <section class="section dim-section" id="dimensions">
      <div class="container dim-layout">
        <div class="dim-intro">
          <p class="eyebrow light"><span class="eyebrow-no">02</span> WHAT WE MEASURE</p>
          <h2 class="section-title light">不是给你贴标签，<br>是给你一面镜子。</h2>
          <p class="section-lead light">10 道题会落在「依恋焦虑 × 依恋回避」两个坐标轴上，组合出你的依恋姿态；再从 5 个关系维度，看看你爱人的方式。</p>

          <div class="dim-note">
            <span class="dim-note-icon" aria-hidden="true">✦</span>
            <div>
              <strong>测评依据</strong>
              <p>参考成人依恋理论（Hazan &amp; Shaver, 1987；Brennan, Clark &amp; Shaver, 1998）中「依恋焦虑」与「依恋回避」两个核心维度，结合本土关系情境重新编写。结果用于自我探索与沟通参考，不构成心理诊断或医疗建议。</p>
            </div>
          </div>

          <div class="dim-stats">
            <div><strong>10</strong><span>道情境题</span></div>
            <div><strong>5</strong><span>个关系维度</span></div>
            <div><strong>2</strong><span>个依恋坐标轴</span></div>
            <div><strong>≈2<small>min</small></strong><span>完成时间</span></div>
          </div>
        </div>

        <ol class="dim-list">
          ${dimItems}
        </ol>
      </div>
      <span class="dim-watermark" aria-hidden="true">MIRROR</span>
    </section>

    <!-- 怎么测 -->
    <section class="section how-section" id="how">
      <div class="container">
        <div class="section-heading centered">
          <p class="eyebrow"><span class="eyebrow-no">03</span> HOW IT WORKS</p>
          <h2 class="section-title">两分钟，完成一次<br>和自己的对话。</h2>
          <p class="section-lead">不用准备，也不用想「怎样选才对」。</p>
        </div>
        <div class="steps-grid">
          <article class="step-card">
            <span class="step-no">01</span>
            <div class="step-visual step-visual-1" aria-hidden="true">
              <span class="mock-q">TA 消息回得很慢时，你会…</span>
              <span class="mock-opt"></span>
              <span class="mock-opt is-active"><i></i></span>
              <span class="mock-opt"></span>
            </div>
            <h3>凭第一直觉作答</h3>
            <p>想象你正处在一段真实的亲密关系里，选那个「最像你会做的」，而不是「最应该做的」。</p>
          </article>
          <article class="step-card">
            <span class="step-no">02</span>
            <div class="step-visual step-visual-2" aria-hidden="true">
              <svg viewBox="0 0 180 130" fill="none">
                <rect x="18" y="12" width="66" height="50" rx="10" fill="#DDE7F7"/><rect x="96" y="12" width="66" height="50" rx="10" fill="#EEDCF0"/>
                <rect x="18" y="68" width="66" height="50" rx="10" fill="#DCEAE2"/><rect x="96" y="68" width="66" height="50" rx="10" fill="#FFDCD2"/>
                <path d="M90 12v106M18 65h144" stroke="#241B22" stroke-width="1.4" stroke-dasharray="3 4" opacity=".35"/>
                <circle cx="126" cy="98" r="13" fill="#E4553F" opacity=".2"/><circle cx="126" cy="98" r="7" fill="#E4553F" stroke="#FFFDF8" stroke-width="2.5"/>
              </svg>
            </div>
            <h3>看见你的依恋坐标</h3>
            <p>你的选择会落在「焦虑 × 回避」坐标里，再拆解成 5 个关系维度，生成专属图鉴。</p>
          </article>
          <article class="step-card">
            <span class="step-no">03</span>
            <div class="step-visual step-visual-3" aria-hidden="true">
              <div class="mock-poster">
                <span class="mock-poster-tag">你的关系处方</span>
                <span class="mock-poster-line w1"></span>
                <span class="mock-poster-line w2"></span>
                <span class="mock-poster-item"><i></i><b></b></span>
                <span class="mock-poster-item"><i></i><b></b></span>
                <span class="mock-poster-item"><i></i><b></b></span>
                <span class="mock-poster-heart">♥</span>
              </div>
            </div>
            <h3>带走一份关系处方</h3>
            <p>除了类型解读，你还会得到 3 个马上能练的小行动、一张相处说明书，以及可保存的图鉴海报。</p>
          </article>
        </div>
      </div>
    </section>

    <!-- 体验留言 -->
    <section class="section voices-section">
      <div class="container">
        <div class="section-heading voices-head">
          <div>
            <p class="eyebrow"><span class="eyebrow-no">04</span> WHISPERS FROM THE ISLAND</p>
            <h2 class="section-title">测过的人，这样形容<br>「被看见」的瞬间。</h2>
          </div>
          <span class="sample-tag">内测留言 · 示例</span>
        </div>
        <div class="voices-grid">${voices}</div>
      </div>
    </section>

    <!-- 结尾 CTA -->
    <section class="final-cta">
      <div class="container final-inner">
        <span class="final-orb final-orb-1" aria-hidden="true"></span>
        <span class="final-orb final-orb-2" aria-hidden="true"></span>
        <svg class="final-heart" viewBox="0 0 220 200" fill="none" aria-hidden="true">
          <path d="M110 178C72 148 18 112 18 62C18 34 40 14 68 14C86 14 102 24 110 40C118 24 134 14 152 14C180 14 202 34 202 62C202 112 148 148 110 178Z" stroke="currentColor" stroke-width="2.2" stroke-dasharray="6 9"/>
          <path d="M110 152C82 130 44 104 44 68C44 49 59 34 78 34C92 34 104 42 110 54C116 42 128 34 142 34C161 34 176 49 176 68C176 104 138 130 110 152Z" fill="currentColor" opacity=".16"/>
        </svg>
        <div class="final-copy">
          <p class="eyebrow light">READY WHEN YOU ARE</p>
          <h2>去爱之前，<br>先看懂自己。</h2>
          <p class="final-lead">10 道题，约 2 分钟。答案没有对错，只有此刻真实的你。</p>
          <div class="final-actions">
            ${ctaButtonHTML(progress, 'cream')}
            <button type="button" class="link-btn light" data-open-history>看看我的记录<span aria-hidden="true">${ICON.arrowUpRight}</span></button>
          </div>
          <p class="final-note">无需登录 · 结果只保存在你的设备上</p>
        </div>
      </div>
    </section>

    <!-- 页脚 -->
    <footer class="site-footer">
      <div class="container footer-top">
        <div class="footer-brand">
          ${brandHTML()}
          <p>一座安放情绪的小岛。<br>陪你把说不清的感受，慢慢说清楚。</p>
        </div>
        <nav class="footer-links" aria-label="页脚导航">
          <button type="button" data-scroll="types">四种姿态</button>
          <button type="button" data-scroll="dimensions">测评维度</button>
          <button type="button" data-scroll="how">怎么测</button>
          <button type="button" data-open-history>我的记录</button>
        </nav>
      </div>
      <div class="container footer-bottom">
        <p>© 2026 心屿 XINYU · 恋爱依恋图鉴</p>
        <p>本测评为心理科普与自我探索工具，不构成心理诊断或医疗建议。如你正经历持续的情绪困扰，请寻求专业心理服务。</p>
      </div>
    </footer>
  </main>
</div>`;
  };

  /* ---------- 四种姿态预览弹窗 ---------- */
  TPL.typeDialog = function (typeId) {
    const t = TYPES[typeId];
    return `
<div class="type-modal-inner theme-${t.id}">
  <div class="type-modal-hero">
    <button class="modal-close" type="button" data-close-dialog aria-label="关闭预览">${ICON.close}</button>
    <div class="type-modal-art" aria-hidden="true">${ART[t.id]}</div>
    <div class="type-modal-intro">
      <p class="eyebrow dark">${t.en} · ${t.code} · NO.0${t.order}</p>
      <h2 id="type-dialog-title"><span>${t.name}</span>${t.title}</h2>
      <p class="type-modal-tagline">${t.tagline}</p>
      <div class="keyword-row">${t.keywords.map((k) => `<span># ${k}</span>`).join('')}</div>
    </div>
  </div>
  <div class="type-modal-body">
    <p class="type-modal-summary">${t.summary}</p>
    <div class="type-modal-grid">
      <div>
        <h4><span aria-hidden="true">✦</span> 关系里的超能力</h4>
        <ul>${t.strengths.map((s) => `<li><strong>${s.title}</strong><span>${s.desc}</span></li>`).join('')}</ul>
      </div>
      <div>
        <h4><span aria-hidden="true">◌</span> 容易卡住的地方</h4>
        <ul class="is-warn">${t.cautions.map((c) => `<li><strong>${c.title}</strong><span>${c.desc}</span></li>`).join('')}</ul>
      </div>
    </div>
    <blockquote class="type-modal-quote">“${t.quote}”</blockquote>
    <div class="type-modal-actions">
      <button class="btn btn-primary btn-lg" type="button" data-start-test="fresh">测测我是哪一种${ICON.arrow}</button>
      <button class="btn btn-outline btn-lg" type="button" data-close-dialog>先随便看看</button>
    </div>
  </div>
</div>`;
  };

  /* ---------- 测试页 ---------- */
  TPL.test = function (state) {
    const p = state.progress;
    const idx = p.index;
    const q = QUESTIONS[idx];
    const dim = DIMENSIONS.find((d) => d.key === q.dim);
    const selected = p.answers[idx];
    const isLast = idx === TOTAL_Q - 1;
    const letters = ['A', 'B', 'C', 'D'];

    const segments = QUESTIONS.map((_, i) => {
      let cls = '';
      if (i < idx) cls = 'is-done';
      else if (i === idx) cls = 'is-current';
      return `<span class="test-seg ${cls}"></span>`;
    }).join('');

    const options = q.options.map((o, i) => `
      <button type="button" class="option-btn ${selected === i ? 'is-selected' : ''}" data-option="${i}" aria-pressed="${selected === i ? 'true' : 'false'}" style="--i:${i}">
        <span class="option-letter">${letters[i]}</span>
        <span class="option-text">${o.text}</span>
        <span class="option-mark" aria-hidden="true">${ICON.check}</span>
      </button>`).join('');

    return `
<div class="test-page">
  <div class="test-bg" aria-hidden="true">
    <span class="test-bg-blob test-bg-blob-1"></span>
    <span class="test-bg-blob test-bg-blob-2"></span>
    <span class="test-bg-dots"></span>
  </div>

  <header class="test-top">
    <button type="button" class="test-exit" data-test-exit aria-label="退出测试，返回首页">
      ${ICON.arrowLeft}<span>退出</span>
    </button>
    ${brandHTML('brand-center')}
    <div class="test-count" aria-live="polite"><strong>${pad2(idx + 1)}</strong><span>/ ${pad2(TOTAL_Q)}</span></div>
  </header>

  <div class="test-progress-wrap">
    <div class="test-segments" role="progressbar" aria-valuemin="1" aria-valuemax="${TOTAL_Q}" aria-valuenow="${idx + 1}" aria-label="答题进度：第 ${idx + 1} 题，共 ${TOTAL_Q} 题">${segments}</div>
  </div>

  <main class="test-main" id="test-main">
    <section class="test-question" aria-labelledby="question-scenario">
      <div class="question-meta">
        <span class="q-pill">SCENE ${pad2(idx + 1)}</span>
        <span class="q-dim">${dim.name}<i>${dim.en}</i></span>
      </div>
      <p class="q-kicker">${q.kicker}</p>
      <h1 class="q-scenario" id="question-scenario">${q.scenario}</h1>
      <p class="q-prompt">${q.prompt}</p>
    </section>

    <div class="test-options" role="group" aria-label="请选择一个最接近你的选项">${options}</div>
  </main>

  <footer class="test-foot">
    <p class="test-hint"><span class="kbd">1</span>–<span class="kbd">4</span> 凭第一直觉选择，不必反复权衡</p>
    <div class="test-nav">
      <button type="button" class="test-nav-btn test-prev" data-test-prev ${idx === 0 ? 'disabled' : ''}>${ICON.arrowLeft}<span>上一题</span></button>
      <button type="button" class="test-nav-btn test-next" data-test-next ${selected === undefined || selected === null ? 'disabled' : ''}>
        <span>${isLast ? '查看结果' : '下一题'}</span>${ICON.arrow}
      </button>
    </div>
  </footer>
</div>`;
  };
})();
