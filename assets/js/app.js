/* =========================================================
   心屿 · 应用核心（状态 / 路由 / 答题 / 结果页交互）
   依赖：data.js · charts.js · views-*.js · poster.js · overlays.js
   ========================================================= */
(function () {
  'use strict';

  const X = window.XINYU;
  const { QUESTIONS, TYPES, score } = X;
  const TPL = window.XINYU_TPL;
  const TOTAL_Q = QUESTIONS.length;
  const MAX_HISTORY = 30;
  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const KEYS = {
    progress: 'xinyu.love.progress.v1',
    history: 'xinyu.love.history.v1',
    checks: 'xinyu.love.checks.v1',
  };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------------------------------------------------------
     本地存储
     --------------------------------------------------------- */
  const storage = {
    get(key, fallback) {
      try {
        const raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 隐私模式等场景忽略 */ }
    },
    remove(key) {
      try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
    },
  };

  function isValidAnswer(a) {
    return Number.isInteger(a) && a >= 0 && a < 4;
  }

  function loadState() {
    let history = storage.get(KEYS.history, []);
    if (!Array.isArray(history)) history = [];
    history = history.filter((r) =>
      r && typeof r.id === 'string' && typeof r.createdAt === 'string' &&
      Array.isArray(r.answers) && r.answers.length === TOTAL_Q && r.answers.every(isValidAnswer)
    ).slice(0, MAX_HISTORY);

    let progress = storage.get(KEYS.progress, null);
    if (
      !progress || !Array.isArray(progress.answers) || progress.answers.length > TOTAL_Q ||
      !Number.isInteger(progress.index) || progress.index < 0 || progress.index >= TOTAL_Q
    ) {
      progress = null;
    } else {
      progress.answers = progress.answers.map((a, i) => (i < progress.index && isValidAnswer(a) ? a : isValidAnswer(a) ? a : null));
      while (progress.answers.length < progress.index) progress.answers.push(null);
    }

    let checks = storage.get(KEYS.checks, {});
    if (!checks || typeof checks !== 'object' || Array.isArray(checks)) checks = {};
    const cleanChecks = {};
    Object.keys(checks).forEach((id) => {
      if (Array.isArray(checks[id])) cleanChecks[id] = [!!checks[id][0], !!checks[id][1], !!checks[id][2]];
    });

    return {
      history,
      progress,
      checks: cleanChecks,
      selected: null,
      advancing: false,
      currentResult: null,
      pendingRevealId: null,
      revealStarted: false,
    };
  }

  const state = loadState();
  let cleanupFns = [];
  let advanceTimer = null;
  let analyzeTimers = [];

  function saveHistory() { storage.set(KEYS.history, state.history); }
  function saveProgress() {
    if (state.progress) {
      state.progress.updatedAt = Date.now();
      storage.set(KEYS.progress, state.progress);
    }
  }
  function clearProgress() { state.progress = null; storage.remove(KEYS.progress); }
  function saveChecks() { storage.set(KEYS.checks, state.checks); }

  /* ---------------------------------------------------------
     路由
     --------------------------------------------------------- */
  function parseRoute() {
    const raw = (window.location.hash || '').replace(/^#\/?/, '');
    if (raw === 'test') return { name: 'test' };
    if (raw.indexOf('result/') === 0) {
      let id = raw.slice('result/'.length);
      try { id = decodeURIComponent(id); } catch (e) { /* ignore */ }
      return { name: 'result', id };
    }
    return { name: 'home' };
  }

  function navigate(path) {
    const target = '#/' + path;
    if (window.location.hash === target) {
      renderRoute();
    } else {
      window.location.hash = target;
    }
  }

  function closeOverlays() {
    if (window.XINYU_OVERLAYS && typeof window.XINYU_OVERLAYS.closeAll === 'function') {
      window.XINYU_OVERLAYS.closeAll();
    }
  }

  function runCleanup() {
    cleanupFns.forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } });
    cleanupFns = [];
  }

  /* ---------------------------------------------------------
     过渡 & 撒花
     --------------------------------------------------------- */
  function hideAnalyzing() {
    analyzeTimers.forEach((t) => clearTimeout(t));
    analyzeTimers = [];
    const overlay = $('#analyzing');
    if (!overlay) return;
    overlay.classList.remove('is-active');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-analyzing');
  }

  function cancelReveal() {
    hideAnalyzing();
    state.pendingRevealId = null;
    state.revealStarted = false;
  }

  function swapText(el, text) {
    if (!el) return;
    el.textContent = text;
    el.classList.remove('is-swapping');
    void el.offsetWidth;
    el.classList.add('is-swapping');
  }

  function runAnalyze(recordId) {
    const overlay = $('#analyzing');
    const titleEl = $('#analyzing-title');
    const stepEl = $('#analyzing-step');
    const fillEl = $('#analyzing-bar-fill');
    if (!overlay) { finishReveal(recordId); return; }

    const steps = [
      { title: '正在读懂你靠近爱的方式…', step: '01 / 03 · 整理你的依恋坐标' },
      { title: '正在拼好你的五维能量图…', step: '02 / 03 · 计算五个关系维度' },
      { title: '正在写下只属于你的关系处方…', step: '03 / 03 · 生成你的专属图鉴' },
    ];
    const total = REDUCED ? 900 : 2500;
    const stepMs = total / 3;

    analyzeTimers.forEach((t) => clearTimeout(t));
    analyzeTimers = [];
    document.body.classList.add('is-analyzing');
    overlay.classList.add('is-active');
    overlay.setAttribute('aria-hidden', 'false');
    swapText(titleEl, steps[0].title);
    swapText(stepEl, steps[0].step);
    if (fillEl) fillEl.style.width = '0%';

    requestAnimationFrame(() => {
      if (fillEl) fillEl.style.width = '38%';
    });

    [1, 2].forEach((i) => {
      analyzeTimers.push(setTimeout(() => {
        swapText(titleEl, steps[i].title);
        swapText(stepEl, steps[i].step);
        if (fillEl) fillEl.style.width = i === 1 ? '70%' : '93%';
      }, i * stepMs));
    });

    analyzeTimers.push(setTimeout(() => {
      if (fillEl) fillEl.style.width = '100%';
    }, total - 260));

    analyzeTimers.push(setTimeout(() => {
      finishReveal(recordId);
    }, total));
  }

  function finishReveal(recordId) {
    if (state.pendingRevealId !== recordId) return;
    hideAnalyzing();
    const view = $('#view');
    if (view) {
      view.classList.remove('is-waiting');
      view.classList.add('is-revealed');
    }
    $$('.result-page').forEach((page) => {
      page.classList.remove('is-waiting');
      page.classList.add('is-revealed');
    });
    state.pendingRevealId = null;
    state.revealStarted = false;
    window.scrollTo(0, 0);
    launchParticles(38);
  }

  function launchParticles(count, gentle) {
    if (REDUCED) return;
    const layer = $('#fx-layer');
    if (!layer) return;
    const colors = ['#F15B4A', '#F3C65A', '#2F6F5E', '#33558F', '#6E4174', '#FFB39F', '#FFFDF8'];
    const n = gentle ? Math.min(count, 16) : count;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'fx-particle' + (i % 3 === 0 ? ' fx-heart' : '');
      const size = 7 + Math.random() * 10;
      p.style.left = (4 + Math.random() * 92) + 'vw';
      p.style.width = size + 'px';
      p.style.height = (i % 3 === 0 ? size : size * 0.42) + 'px';
      p.style.background = i % 3 === 0 ? 'transparent' : colors[i % colors.length];
      if (i % 3 === 0) {
        p.style.color = colors[(i + 4) % colors.length];
        p.style.fontSize = (size + 7) + 'px';
        p.textContent = '♥';
      }
      p.style.animationDelay = (Math.random() * 0.55) + 's';
      p.style.animationDuration = (2.5 + Math.random() * 1.5) + 's';
      p.style.setProperty('--rot', (Math.random() * 360 - 180) + 'deg');
      p.style.setProperty('--drift', (Math.random() * 160 - 80) + 'px');
      layer.appendChild(p);
    }
    setTimeout(() => {
      while (layer.firstChild) layer.removeChild(layer.firstChild);
    }, 4600);
  }

  /* ---------------------------------------------------------
     轻提示
     --------------------------------------------------------- */
  let toastTimer = null;
  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 2400);
  }

  /* ---------------------------------------------------------
     首页 / 测试页 / 结果页 渲染
     --------------------------------------------------------- */
  function initHome() {
    const header = $('#site-header');
    if (!header) return;
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    cleanupFns.push(() => window.removeEventListener('scroll', onScroll));
  }

  function renderHome() {
    state.currentResult = null;
    document.title = '你是怎样去爱的？｜心屿 · 恋爱依恋图鉴';
    const view = $('#view');
    view.className = 'view view-home';
    view.innerHTML = TPL.home(state);
    initHome();
  }

  function renderTest() {
    const view = $('#view');
    view.className = 'view view-test';
    view.innerHTML = TPL.test(state);
    state.advancing = false;
  }

  function initResultScrollSpy(recordId) {
    const page = $('.result-page');
    if (!page) return;
    const navBtns = $$('.subnav-link', page);
    const ids = navBtns.map((b) => b.dataset.spyTarget);
    let ticking = false;

    const update = () => {
      let current = ids[0];
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) current = id;
      });
      if (window.scrollY < 160) current = ids[0];
      navBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.spyTarget === current));
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; update(); });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    cleanupFns.push(() => window.removeEventListener('scroll', onScroll));
  }

  function renderResult(route) {
    const record = state.history.find((r) => r.id === route.id);
    const view = $('#view');
    if (!record) {
      state.currentResult = null;
      document.title = '这份图鉴找不到了｜心屿';
      view.className = 'view view-missing';
      view.innerHTML = TPL.missingResult();
      return;
    }

    let res;
    try {
      res = score(record.answers);
    } catch (e) {
      state.currentResult = null;
      view.className = 'view view-missing';
      view.innerHTML = TPL.missingResult();
      return;
    }

    if (!state.checks[record.id]) {
      state.checks[record.id] = [false, false, false];
      saveChecks();
    }
    state.currentResult = { record, res };
    document.title = `我的依恋图鉴：${res.type.name} · ${res.type.title}｜心屿`;

    const preReveal = state.pendingRevealId === record.id && !state.revealStarted;
    view.className = 'view view-result ' + (preReveal ? 'is-waiting' : 'is-revealed');
    view.innerHTML = TPL.result(record, res, state, preReveal);
    initResultScrollSpy(record.id);
    window.scrollTo(0, 0);

    if (preReveal) {
      state.revealStarted = true;
      runAnalyze(record.id);
    }
  }

  function renderRoute() {
    clearAdvanceTimer();
    runCleanup();
    closeOverlays();

    const route = parseRoute();
    const view = $('#view');
    if (!view) return;

    const keepReveal = route.name === 'result' && state.pendingRevealId === route.id && !state.revealStarted;
    if (!keepReveal && (state.pendingRevealId || ($('#analyzing') && $('#analyzing').classList.contains('is-active')))) {
      cancelReveal();
    }

    if (route.name === 'home') {
      renderHome();
    } else if (route.name === 'test') {
      if (!state.progress) {
        state.progress = { answers: [], index: 0, updatedAt: Date.now() };
        saveProgress();
      }
      state.selected = state.progress.answers[state.progress.index];
      if (state.selected === undefined) state.selected = null;
      state.currentResult = null;
      document.title = '答题中 · 恋爱依恋图鉴｜心屿';
      renderTest();
      window.scrollTo(0, 0);
    } else {
      renderResult(route);
    }
  }

  /* ---------------------------------------------------------
     答题流程
     --------------------------------------------------------- */
  function clearAdvanceTimer() {
    if (advanceTimer) {
      clearTimeout(advanceTimer);
      advanceTimer = null;
    }
  }

  function startTest(mode) {
    clearAdvanceTimer();
    cancelReveal();
    closeOverlays();
    runCleanup();

    const wantsContinue = mode === 'continue' && TPL.hasProgress(state.progress);
    if (!wantsContinue) {
      state.progress = { answers: [], index: 0, updatedAt: Date.now() };
      saveProgress();
    }
    state.selected = state.progress.answers[state.progress.index];
    if (state.selected === undefined) state.selected = null;
    state.advancing = false;
    state.currentResult = null;

    if (parseRoute().name === 'test') {
      state.selected = state.progress.answers[state.progress.index];
      if (state.selected === undefined) state.selected = null;
      renderTest();
      window.scrollTo(0, 0);
    } else {
      window.location.hash = '#/test';
    }
  }

  function exitTest() {
    clearAdvanceTimer();
    state.advancing = false;
    if (state.progress && !state.progress.answers.some(isValidAnswer)) {
      clearProgress();
    }
    navigate('');
  }

  function selectOption(i) {
    const route = parseRoute();
    if (route.name !== 'test' || !state.progress || state.advancing) return;
    const idx = state.progress.index;
    const q = QUESTIONS[idx];
    if (!q || i < 0 || i >= q.options.length) return;

    state.advancing = true;
    state.selected = i;
    while (state.progress.answers.length <= idx) state.progress.answers.push(null);
    state.progress.answers[idx] = i;
    saveProgress();

    $$('.option-btn', $('#test-main')).forEach((btn, j) => {
      const on = j === i;
      btn.classList.toggle('is-selected', on);
      btn.classList.toggle('is-dim', !on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const nextBtn = $('[data-test-next]');
    if (nextBtn) nextBtn.disabled = false;

    clearAdvanceTimer();
    advanceTimer = setTimeout(() => {
      advanceTimer = null;
      goNext();
    }, REDUCED ? 180 : 380);
  }

  function goNext() {
    if (parseRoute().name !== 'test' || !state.progress) return;
    if (state.selected === null || state.selected === undefined) return;
    clearAdvanceTimer();
    const idx = state.progress.index;
    if (idx >= TOTAL_Q - 1) {
      finishTest();
      return;
    }
    state.progress.index = idx + 1;
    state.progress.updatedAt = Date.now();
    state.selected = state.progress.answers[state.progress.index];
    if (state.selected === undefined) state.selected = null;
    saveProgress();
    renderTest();
    window.scrollTo(0, 0);
  }

  function prevQuestion() {
    if (parseRoute().name !== 'test' || !state.progress) return;
    if (state.advancing) return;
    if (state.progress.index <= 0) return;
    clearAdvanceTimer();
    state.progress.index -= 1;
    state.progress.updatedAt = Date.now();
    state.selected = state.progress.answers[state.progress.index];
    if (state.selected === undefined) state.selected = null;
    saveProgress();
    renderTest();
    window.scrollTo(0, 0);
  }

  function makeId() {
    const t = Date.now().toString(36);
    let r = '';
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    for (let i = 0; i < 4; i++) r += chars[Math.floor(Math.random() * chars.length)];
    return `xy-${t}-${r}`;
  }

  function finishTest() {
    if (!state.progress) return;
    const answers = state.progress.answers.slice(0, TOTAL_Q);
    if (answers.length < TOTAL_Q || answers.some((a) => !isValidAnswer(a))) {
      toast('还有题目没有作答，再检查一下哦。');
      state.advancing = false;
      return;
    }
    const record = {
      id: makeId(),
      createdAt: new Date().toISOString(),
      answers,
    };
    state.history.unshift(record);
    if (state.history.length > MAX_HISTORY) state.history.length = MAX_HISTORY;
    saveHistory();
    state.checks[record.id] = [false, false, false];
    saveChecks();
    clearProgress();
    state.selected = null;
    state.advancing = true;
    state.pendingRevealId = record.id;
    state.revealStarted = false;

    const targetHash = `#/result/${record.id}`;
    if (window.location.hash === targetHash) renderRoute();
    else window.location.hash = targetHash;
  }

  /* ---------------------------------------------------------
     成长处方：点亮练习
     --------------------------------------------------------- */
  function updatePracticeUI(justCompleted) {
    const cur = state.currentResult;
    const page = $('.result-page');
    if (!cur || !page) return;
    const checks = state.checks[cur.record.id] || [false, false, false];
    const done = checks.filter(Boolean).length;

    $$('.practice-card', page).forEach((btn, j) => {
      const on = !!checks[j];
      btn.classList.toggle('is-done', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('.practice-dot', page).forEach((dot, j) => dot.classList.toggle('is-done', !!checks[j]));

    const ring = $('.ring-progress', page);
    if (ring) {
      const c = 2 * Math.PI * 48;
      ring.setAttribute('stroke-dashoffset', String(c * (1 - done / 3)));
    }
    const countEl = $('[data-practice-count]', page);
    if (countEl) countEl.textContent = String(done);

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
    const titleEl = $('[data-practice-title]', page);
    const subEl = $('[data-practice-sub]', page);
    if (titleEl) titleEl.textContent = titles[done];
    if (subEl) subEl.textContent = subs[done];

    if (justCompleted) {
      launchParticles(20, true);
      toast('三个练习都点亮了，慢慢来就很好。');
    }
  }

  function togglePractice(i) {
    const cur = state.currentResult;
    if (!cur) return;
    const id = cur.record.id;
    if (!state.checks[id]) state.checks[id] = [false, false, false];
    const checks = state.checks[id];
    if (i < 0 || i > 2) return;
    const before = checks.filter(Boolean).length;
    checks[i] = !checks[i];
    saveChecks();
    const after = checks.filter(Boolean).length;
    updatePracticeUI(after === 3 && before < 3);
    if (checks[i] && after < 3) toast('已点亮，记得在真实的关系里试试看。');
    if (!checks[i]) toast('已取消标记，按自己的节奏来。');
  }

  /* ---------------------------------------------------------
     全局事件
     --------------------------------------------------------- */
  document.addEventListener('click', (e) => {
    const startBtn = e.target.closest('[data-start-test]');
    if (startBtn) {
      e.preventDefault();
      startTest(startBtn.dataset.startTest || 'fresh');
      return;
    }

    const scrollBtn = e.target.closest('[data-scroll]');
    if (scrollBtn) {
      e.preventDefault();
      const target = document.getElementById(scrollBtn.dataset.scroll);
      if (target) target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
      return;
    }

    const brand = e.target.closest('a.brand');
    if (brand) {
      e.preventDefault();
      closeOverlays();
      if (parseRoute().name === 'home') {
        window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
      } else {
        navigate('');
      }
      return;
    }

    if (e.target.closest('[data-test-exit]')) {
      e.preventDefault();
      exitTest();
      return;
    }

    const option = e.target.closest('.option-btn');
    if (option) {
      e.preventDefault();
      selectOption(Number(option.dataset.option));
      return;
    }

    if (e.target.closest('[data-test-prev]')) {
      e.preventDefault();
      prevQuestion();
      return;
    }

    if (e.target.closest('[data-test-next]')) {
      e.preventDefault();
      if (!state.advancing) goNext();
      return;
    }

    const spy = e.target.closest('[data-spy-target]');
    if (spy) {
      e.preventDefault();
      const target = document.getElementById(spy.dataset.spyTarget);
      if (target) {
        target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
        $$('.subnav-link').forEach((b) => b.classList.toggle('is-active', b === spy));
      }
      return;
    }

    const practice = e.target.closest('[data-practice-index]');
    if (practice) {
      e.preventDefault();
      togglePractice(Number(practice.dataset.practiceIndex));
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const dialogOpen = document.querySelector('dialog[open]');
    if (dialogOpen) return;
    if (parseRoute().name !== 'test' || !state.progress) {
      return;
    }
    if (e.key === 'Escape') {
      exitTest();
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevQuestion();
      return;
    }
    if (e.key === 'Enter') {
      const onControl = e.target && e.target.closest && e.target.closest('button, a, input, textarea, select');
      if (onControl) return;
      if (!state.advancing && state.selected !== null && state.selected !== undefined) {
        e.preventDefault();
        goNext();
      }
      return;
    }
    if (e.key >= '1' && e.key <= '4') {
      e.preventDefault();
      selectOption(Number(e.key) - 1);
      return;
    }
    if (e.key.length === 1 && /^[a-dA-D]$/.test(e.key)) {
      e.preventDefault();
      selectOption(e.key.toLowerCase().charCodeAt(0) - 97);
    }
  });

  window.addEventListener('hashchange', renderRoute);

  /* ---------------------------------------------------------
     暴露给 overlays.js
     --------------------------------------------------------- */
  window.XINYU_APP = {
    state,
    navigate,
    startTest,
    toast,
    launchParticles,
    isReduced: () => REDUCED,
    goToResult(id) {
      clearAdvanceTimer();
      cancelReveal();
      closeOverlays();
      const target = `#/result/${id}`;
      if (window.location.hash === target) renderRoute();
      else window.location.hash = target;
    },
    refreshRoute() { renderRoute(); },
    closeOverlays,
  };

  /* ---------------------------------------------------------
     启动
     --------------------------------------------------------- */
  renderRoute();
  // 首页已渲染：告诉 index.html 里的启动守护“加载成功”，占位层已被替换
  window.__XINYU_READY__ = true;

  if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
    // 立即注册、不等 load：弱网下字体可能把 load 拖慢数秒，早注册能让离线缓存尽早就绪；
    // 注册与安装都在后台进行，失败也不影响正常使用。
    navigator.serviceWorker.register('./sw.js').catch(() => { /* 离线增强失败不影响使用 */ });
  }
})();
