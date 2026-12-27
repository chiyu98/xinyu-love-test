/* =========================================================
   心屿 · 弹层与分享（海报 / 记录 / 类型预览 / 复制）
   依赖：data.js · views-*.js · poster.js（运行期由 app.js 驱动）
   ========================================================= */
(function () {
  'use strict';

  const X = window.XINYU;
  const { TYPES, DIMENSIONS, ART } = X;
  const TPL = window.XINYU_TPL;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function app() {
    return window.XINYU_APP;
  }
  function getState() {
    return app() ? app().state : { history: [], checks: {}, currentResult: null };
  }

  /* ---------------------------------------------------------
     复制工具
     --------------------------------------------------------- */
  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* 降级到 execCommand */ }
    return legacyCopy(text);
  }

  /* ---------------------------------------------------------
     内容拼装
     --------------------------------------------------------- */
  function manualText(record, res) {
    const t = res.type;
    const d = new Date(record.createdAt);
    const p = (n) => String(n).padStart(2, '0');
    const date = `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
    const lines = [
      `【心屿 · 恋爱依恋图鉴】我的相处说明书`,
      ``,
      `我的依恋类型：${t.name} · ${t.title}（${t.en} · ${t.code}）`,
      `依恋坐标：焦虑 ${res.anxietyPct}% ｜ 回避 ${res.avoidancePct}% ｜ 安全指数 ${res.safetyIndex}/100`,
      ``,
      `${t.partnerTitle}：`,
      ...t.partnerTips.map((tip, i) => `${i + 1}. ${tip}`),
      ``,
      `五维能量：${DIMENSIONS.map((dim) => `${dim.name} ${res.dims[dim.key]}%`).join(' ｜ ')}`,
      ``,
      `“${t.quote}”`,
      ``,
      `—— 来自心屿「恋爱依恋图鉴」· ${date}`,
    ];
    return lines.join('\n');
  }

  function shareText(record, res) {
    const t = res.type;
    const lines = [
      `你是怎样去爱的？我在「心屿 · 恋爱依恋图鉴」测出了自己的依恋姿态：`,
      ``,
      `「${t.name} · ${t.title}」${t.tagline}`,
      `依恋坐标：焦虑 ${res.anxietyPct}% ｜ 回避 ${res.avoidancePct}%`,
      `安全指数：${res.safetyIndex}/100`,
      `五维能量：${DIMENSIONS.map((dim) => `${dim.name} ${res.dims[dim.key]}%`).join(' · ')}`,
      ``,
      `10 道真实关系情境题，约 2 分钟，看看你是怎样靠近爱的。`,
      `—— 心屿 XINYU · 恋爱依恋图鉴`,
    ];
    return lines.join('\n');
  }

  function inviteText() {
    return [
      `你是怎样去爱的？｜心屿 · 恋爱依恋图鉴`,
      `10 道真实关系情境题，约 2 分钟，看见你的依恋坐标、恋爱超能力与关系处方。`,
      `不用登录，答案没有对错，只有此刻真实的你。`,
      `来测测你是四种姿态里的哪一种：安全型 / 焦虑型 / 回避型 / 恐惧型。`,
    ].join('\n');
  }

  /* ---------------------------------------------------------
     Dialog 基础管理
     --------------------------------------------------------- */
  const openStack = [];

  function syncModalClass() {
    document.documentElement.classList.toggle('modal-open', openStack.length > 0);
  }

  function openDialog(dialog) {
    if (!dialog) return;
    if (dialog.open) return;
    if (typeof dialog.showModal === 'function') {
      try { dialog.showModal(); } catch (e) { dialog.setAttribute('open', ''); }
    } else {
      dialog.setAttribute('open', '');
    }
    if (openStack.indexOf(dialog) === -1) openStack.push(dialog);
    syncModalClass();
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) {
      try { dialog.close(); } catch (e) { dialog.removeAttribute('open'); }
    } else {
      dialog.removeAttribute('open');
    }
    const i = openStack.indexOf(dialog);
    if (i > -1) openStack.splice(i, 1);
    syncModalClass();
  }

  function closeAll() {
    $$('dialog[open]').forEach((d) => closeDialog(d));
    openStack.length = 0;
    syncModalClass();
  }

  // 原生关闭（Esc 等）后同步状态
  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => {
      const i = openStack.indexOf(dialog);
      if (i > -1) openStack.splice(i, 1);
      syncModalClass();
    });
    // 点击遮罩关闭：只有点在 dialog 本身（卡片之外）才触发
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeDialog(dialog);
    });
  });

  document.addEventListener('click', (e) => {
    const closer = e.target.closest('[data-close-dialog]');
    if (closer) {
      e.preventDefault();
      closeDialog(closer.closest('dialog'));
    }
  });

  /* ---------------------------------------------------------
     类型预览
     --------------------------------------------------------- */
  function openType(typeId) {
    const t = TYPES[typeId];
    if (!t) return;
    const dialog = $('#type-dialog');
    const card = $('#type-dialog-card');
    if (!dialog || !card) return;
    // 弹窗默认以主色为强调色
    dialog.style.setProperty('--type-color', t.theme.color);
    dialog.style.setProperty('--type-dark', t.theme.dark);
    dialog.style.setProperty('--type-soft', t.theme.soft);
    dialog.style.setProperty('--type-tint', t.theme.tint);
    dialog.style.setProperty('--type-bright', t.theme.bright);
    card.innerHTML = TPL.typeDialog(typeId);
    openDialog(dialog);
    const body = $('.type-modal-body', card);
    if (body) body.scrollTop = 0;
  }

  /* ---------------------------------------------------------
     历史记录
     --------------------------------------------------------- */
  function refreshCountBadges() {
    const n = getState().history.length;
    $$('[data-history-count]').forEach((el) => { el.textContent = String(n); });
    $$('[data-open-history]').forEach((el) => {
      el.setAttribute('aria-label', `查看我的探索记录，共 ${n} 条`);
    });
  }

  function renderHistoryBody() {
    const body = $('#history-body');
    if (!body) return;
    body.innerHTML = TPL.historyBody(getState());
    body.scrollTop = 0;
  }

  function openHistory() {
    const dialog = $('#history-dialog');
    if (!dialog) return;
    renderHistoryBody();
    openDialog(dialog);
  }

  function deleteRecord(id) {
    const state = getState();
    const idx = state.history.findIndex((r) => r.id === id);
    if (idx === -1) return;
    const record = state.history[idx];
    state.history.splice(idx, 1);
    if (state.checks && state.checks[id]) {
      delete state.checks[id];
      try { window.localStorage.setItem('xinyu.love.checks.v1', JSON.stringify(state.checks)); } catch (e) { /* ignore */ }
    }
    try { window.localStorage.setItem('xinyu.love.history.v1', JSON.stringify(state.history)); } catch (e) { /* ignore */ }
    refreshCountBadges();
    renderHistoryBody();

    // 如果正停留在这份被删除的报告上，回到首页
    const onThisResult = window.location.hash === `#/result/${id}`;
    if (onThisResult) closeDialog($('#history-dialog'));
    if (app()) app().toast(onThisResult ? '记录已删除，已回到首页。' : '这条记录已删除。');
    if (onThisResult && app()) app().navigate('');
  }

  document.addEventListener('click', (e) => {
    const openHistoryBtn = e.target.closest('[data-open-history]');
    if (openHistoryBtn) {
      e.preventDefault();
      openHistory();
      return;
    }

    const openRecord = e.target.closest('[data-open-record]');
    if (openRecord) {
      e.preventDefault();
      const id = openRecord.dataset.openRecord;
      closeDialog(openRecord.closest('dialog'));
      if (app()) app().goToResult(id);
      return;
    }

    const del = e.target.closest('[data-delete-record]');
    if (del) {
      e.preventDefault();
      deleteRecord(del.dataset.deleteRecord);
      return;
    }

    const cont = e.target.closest('[data-continue-test]');
    if (cont) {
      e.preventDefault();
      closeAll();
      if (app()) app().startTest('continue');
      return;
    }

    if (e.target.closest('#history-start-btn')) {
      e.preventDefault();
      closeAll();
      if (app()) app().startTest('fresh');
      return;
    }

    const typeBtn = e.target.closest('[data-type-preview]');
    if (typeBtn) {
      e.preventDefault();
      openType(typeBtn.dataset.typePreview);
      return;
    }
  });

  /* ---------------------------------------------------------
     复制：说明书 / 邀请
     --------------------------------------------------------- */
  function copyWithToast(text, successMsg, failMsg) {
    copyText(text).then((ok) => {
      if (app()) app().toast(ok ? successMsg : (failMsg || '复制没有成功，请手动选择文字复制。'));
    });
  }

  document.addEventListener('click', (e) => {
    const manualBtn = e.target.closest('[data-copy-manual]');
    if (manualBtn) {
      e.preventDefault();
      const cur = getState().currentResult;
      if (!cur) return;
      copyWithToast(
        manualText(cur.record, cur.res),
        '相处说明书已复制，去发给那个在乎你的人吧。'
      );
      return;
    }

    const invite = e.target.closest('[data-invite-friend]');
    if (invite) {
      e.preventDefault();
      copyWithToast(inviteText(), '邀请文案已复制，发给朋友测测看吧。');
    }
  });

  /* ---------------------------------------------------------
     分享海报
     --------------------------------------------------------- */
  let posterJob = null; // { recordId, dataUrl, blob, filename, res }

  function posterFilename(record, res) {
    const d = new Date(record.createdAt);
    const p = (n) => String(n).padStart(2, '0');
    return `心屿-恋爱依恋图鉴-${res.type.name}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.png`;
  }

  function setPosterBusy(busy) {
    const loading = $('#poster-loading');
    const img = $('#poster-preview');
    const dl = $('#download-poster');
    const cp = $('#copy-share-text');
    if (loading) loading.hidden = !busy;
    if (img && busy) img.hidden = true;
    if (dl) dl.disabled = busy;
    if (cp) cp.disabled = busy;
  }

  function openPoster() {
    const cur = getState().currentResult;
    const dialog = $('#poster-dialog');
    if (!cur || !dialog) return;
    const { record, res } = cur;
    const img = $('#poster-preview');
    const note = $('#poster-note-text');
    const desc = $('#poster-desc');

    openDialog(dialog);

    if (posterJob && posterJob.recordId === record.id) {
      if (img) { img.src = posterJob.dataUrl; img.hidden = false; }
      setPosterBusy(false);
      return;
    }

    posterJob = null;
    setPosterBusy(true);
    if (img) { img.hidden = true; img.removeAttribute('src'); }
    if (note) note.textContent = '你的结果只保存在这台设备上，海报由本机即时生成。';
    if (desc) desc.textContent = '把这一刻的自己，好好收藏。也可以发给那个你想让 TA 更懂你的人。';

    const jobId = record.id;

    window.XINYU_POSTER.buildPoster(record, res).then((out) => {
      if (!cur.record || cur.record.id !== jobId) return;
      posterJob = {
        recordId: jobId,
        dataUrl: out.dataUrl,
        blob: out.blob,
        filename: posterFilename(record, res),
        res,
      };
      if (!$('#poster-dialog').open) return;
      if (img) {
        img.onload = () => { setPosterBusy(false); img.hidden = false; };
        img.src = out.dataUrl;
        if (img.complete) { setPosterBusy(false); img.hidden = false; }
      }
    }).catch((err) => {
      if (!$('#poster-dialog').open) return;
      setPosterBusy(false);
      if (note) note.textContent = '海报生成没有成功，请关闭后再试一次。';
      if (desc) desc.textContent = '这张海报有点害羞，没能画出来。你可以再打开一次试试。';
      if (window.console && console.warn) console.warn('[xinyu] poster failed:', err);
    });
  }

  document.addEventListener('click', (e) => {
    const openPosterBtn = e.target.closest('[data-open-poster]');
    if (openPosterBtn) {
      e.preventDefault();
      openPoster();
      return;
    }

    if (e.target.closest('#download-poster')) {
      e.preventDefault();
      if (!posterJob) return;
      const job = posterJob;
      try {
        const url = URL.createObjectURL(job.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = job.filename;
        a.rel = 'noopener';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          try { document.body.removeChild(a); } catch (err) { /* ignore */ }
          URL.revokeObjectURL(url);
        }, 1500);
        if (app()) app().toast('海报已开始保存，去「下载」或相册看看吧。');
      } catch (err) {
        if (app()) app().toast('下载没有成功，试试长按海报保存。');
      }
      return;
    }

    if (e.target.closest('#copy-share-text')) {
      e.preventDefault();
      if (!posterJob) return;
      const { record, res } = getState().currentResult || {};
      if (!record || !res) return;
      copyWithToast(shareText(record, res), '分享文案已复制，去发给想分享的人吧。');
    }
  });

  /* ---------------------------------------------------------
     对外接口
     --------------------------------------------------------- */
  window.XINYU_OVERLAYS = {
    openHistory,
    openPoster,
    openType,
    closeAll,
    closeDialog,
    copyText,
    refreshCountBadges,
  };

  // 防止未使用告警（保留 ART 引用供后续扩展海报样式）
  void ART;
})();
