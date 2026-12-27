/* =========================================================
   心屿 · 分享海报（Canvas 1080 × 1440，纯本机生成）
   window.XINYU_POSTER.buildPoster(record, res) -> Promise<{canvas, dataUrl, blob}>
   ========================================================= */
(function () {
  'use strict';

  const X = window.XINYU;
  const { ART, DIMENSIONS, TYPES } = X;

  const SERIF = '"Noto Serif SC", "Songti SC", "STSong", "SimSun", serif';
  const SANS = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", "DM Sans", sans-serif';
  const LATIN = '"Fraunces", "Noto Serif SC", Georgia, serif';

  const INK = '#241B22';
  const PAPER = '#FFFDF8';
  const BG = '#F6F0E6';
  const SOFT_INK = '#5E5260';

  function rr(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function heart(ctx, cx, cy, size, fill, stroke, lineWidth) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(size / 24, size / 24);
    ctx.beginPath();
    ctx.moveTo(0, 9.5);
    ctx.bezierCurveTo(-4.5, 5.5, -11.5, 1, -11.5, -5);
    ctx.bezierCurveTo(-11.5, -9, -8.5, -12, -4.8, -12);
    ctx.bezierCurveTo(-2.2, -12, -0.7, -10.6, 0, -8.6);
    ctx.bezierCurveTo(0.7, -10.6, 2.2, -12, 4.8, -12);
    ctx.bezierCurveTo(8.5, -12, 11.5, -9, 11.5, -5);
    ctx.bezierCurveTo(11.5, 1, 4.5, 5.5, 0, 9.5);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth || 1.6; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.restore();
  }

  function font(ctx, weight, size, family, style) {
    ctx.font = `${style || 'normal'} ${weight} ${size}px ${family}`;
  }

  function drawStar(ctx, cx, cy, outer, inner, color, points, rot) {
    const n = points || 4;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (Math.PI * i) / n - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function loadArt(id) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('插画加载失败'));
      const svg = ART[id].replace('<svg ', '<svg width="420" height="360" ');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  function wrapText(ctx, text, maxWidth) {
    const chars = Array.from(text);
    const lines = [];
    let line = '';
    chars.forEach((ch) => {
      if (line && ctx.measureText(line + ch).width > maxWidth) {
        lines.push(line);
        line = ch;
      } else {
        line += ch;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  function drawReportCode(ctx, record) {
    const d = new Date(record.createdAt);
    const p = (n) => String(n).padStart(2, '0');
    const date = `${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}`;
    const suffix = record.id.replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase().padStart(4, '0');
    return `XY-${date}-${suffix}`;
  }

  async function buildPoster(record, res) {
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (e) { /* ignore */ }
    }

    const t = res.type;
    const th = t.theme;
    const W = 1080;
    const H = 1440;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    /* ---------- 背景 ---------- */
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);

    // 纸张颗粒：确定性伪随机，让每次生成的海报保持一致
    let seed = 20261227;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 260; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const r = 0.8 + rand() * 1.6;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(36,27,34,${0.025 + rand() * 0.035})`;
      ctx.fill();
    }

    // 大色块装饰
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(1040, 60, 230, 0, Math.PI * 2);
    ctx.fillStyle = th.soft;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-30, 1400, 200, 0, Math.PI * 2);
    ctx.fillStyle = th.soft;
    ctx.fill();
    ctx.restore();

    // 内框
    rr(ctx, 26, 26, W - 52, H - 52, 38);
    ctx.strokeStyle = 'rgba(36,27,34,.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    /* ---------- 顶部品牌栏 ---------- */
    rr(ctx, 64, 60, 46, 46, 15);
    ctx.fillStyle = INK;
    ctx.fill();
    heart(ctx, 87, 81, 24, '#F15B4A', null, 0);
    ctx.beginPath();
    ctx.moveTo(74, 96);
    ctx.quadraticCurveTo(87, 93, 100, 96);
    ctx.strokeStyle = BG;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    font(ctx, 700, 31, SANS);
    ctx.fillText('心屿', 124, 93);
    font(ctx, 600, 18, LATIN);
    ctx.fillStyle = SOFT_INK;
    ctx.fillText('XINYU', 202, 92);

    ctx.textAlign = 'right';
    font(ctx, 600, 18, SANS);
    ctx.fillStyle = 'rgba(36,27,34,.55)';
    ctx.fillText('LOVE ATTACHMENT PORTRAIT  ·  VOL.01', 1010, 91);

    /* ---------- 插画卡片 ---------- */
    const px = 64, py = 132, pw = 952, ph = 560;
    ctx.save();
    rr(ctx, px, py, pw, ph, 48);
    ctx.fillStyle = th.soft;
    ctx.fill();
    ctx.clip();
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(270, 300, 240, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(930, 700, 190, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.globalAlpha = 1;
    // 卡片内的小星点
    drawStar(ctx, 150, 568, 13, 5, th.color, 4, 0.2);
    drawStar(ctx, 906, 594, 11, 4, th.color, 4, 0.1);
    drawStar(ctx, 890, 180, 9, 3.5, th.accent, 4, 0.2);
    ctx.restore();

    rr(ctx, px, py, pw, ph, 48);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();

    const art = await loadArt(t.id);
    ctx.drawImage(art, 250, 156, 580, 497);

    // 类型胶囊
    const pillText = `${t.en} · ${t.name}`;
    font(ctx, 700, 24, SANS);
    const pillW = ctx.measureText(pillText).width + 78;
    rr(ctx, 102, 168, pillW, 54, 27);
    ctx.fillStyle = 'rgba(255,253,248,.94)';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(130, 195, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = th.color;
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    font(ctx, 700, 24, SANS);
    ctx.fillText(pillText, 150, 203.5);

    // 安全指数圆章
    ctx.beginPath();
    ctx.arc(920, 218, 80, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(920, 218, 69, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(246,240,230,.28)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(246,240,230,.74)';
    font(ctx, 600, 20, SANS);
    ctx.fillText('安全指数', 920, 196);
    ctx.fillStyle = th.bright;
    font(ctx, 700, 64, LATIN);
    ctx.fillText(String(res.safetyIndex), 920, 254);
    ctx.fillStyle = 'rgba(246,240,230,.6)';
    font(ctx, 500, 16, SANS);
    ctx.fillText('满分 100', 920, 277);

    /* ---------- 主标题文字 ---------- */
    ctx.textAlign = 'left';
    ctx.fillStyle = th.dark;
    font(ctx, 700, 26, SANS);
    ctx.fillText(`${t.name} · ${t.en} · ${t.code}`, 72, 744);

    // 大号序号水印
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.textAlign = 'right';
    ctx.fillStyle = th.color;
    font(ctx, 700, 148, LATIN, 'italic');
    ctx.fillText(`0${t.order}`, 1010, 880);
    ctx.restore();

    // 四字标题：前两字墨色、后两字主题色
    const first = t.title.slice(0, 2);
    const second = t.title.slice(2);
    font(ctx, 700, 136, SERIF);
    ctx.fillStyle = INK;
    ctx.fillText(first, 68, 878);
    const firstW = ctx.measureText(first).width;
    ctx.fillStyle = th.color;
    ctx.fillText(second, 68 + firstW, 878);
    const secondW = ctx.measureText(second).width;

    // 手绘感下划线
    ctx.beginPath();
    ctx.moveTo(68 + firstW + 6, 898);
    ctx.quadraticCurveTo(68 + firstW + secondW / 2, 890, 68 + firstW + secondW - 6, 896);
    ctx.strokeStyle = th.color;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.stroke();

    // 金句 tagline
    ctx.fillStyle = INK;
    font(ctx, 600, 40, SERIF);
    ctx.fillText(t.tagline, 72, 966);

    // 引言
    ctx.fillStyle = SOFT_INK;
    font(ctx, 500, 28, SANS);
    const quoteLines = wrapText(ctx, `“${t.quote}”`, 910).slice(0, 2);
    quoteLines.forEach((line, i) => ctx.fillText(line, 72, 1018 + i * 40));

    // 分隔线
    ctx.beginPath();
    ctx.moveTo(72, 1062);
    ctx.lineTo(1008, 1062);
    ctx.strokeStyle = 'rgba(36,27,34,.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    /* ---------- 五维能量条 ---------- */
    DIMENSIONS.forEach((d, i) => {
      const cy = 1108 + i * 44;
      ctx.textAlign = 'left';
      ctx.fillStyle = INK;
      font(ctx, 700, 25, SANS);
      ctx.fillText(d.name, 72, cy + 9);

      const tx = 238, tw = 662, thBar = 14;
      rr(ctx, tx, cy - thBar / 2, tw, thBar, 7);
      ctx.fillStyle = 'rgba(36,27,34,.09)';
      ctx.fill();

      const pct = res.dims[d.key];
      if (pct > 0) {
        const fw = Math.max(14, (tw * pct) / 100);
        rr(ctx, tx, cy - thBar / 2, fw, thBar, 7);
        ctx.fillStyle = th.color;
        ctx.fill();
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = INK;
      font(ctx, 700, 27, LATIN);
      ctx.fillText(`${pct}%`, 1008, cy + 9);
    });

    /* ---------- 页脚 ---------- */
    ctx.beginPath();
    ctx.moveTo(72, 1322);
    ctx.lineTo(1008, 1322);
    ctx.strokeStyle = 'rgba(36,27,34,.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    font(ctx, 700, 22, SANS);
    ctx.fillText('心屿 XINYU · 恋爱依恋图鉴', 72, 1364);

    ctx.textAlign = 'right';
    ctx.fillStyle = SOFT_INK;
    font(ctx, 500, 21, SANS);
    ctx.fillText('10 道情境题，看见你靠近爱的方式', 1008, 1364);

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(36,27,34,.46)';
    font(ctx, 500, 17, SANS);
    ctx.fillText('本测评为心理科普与自我探索工具，不构成心理诊断或医疗建议。', 72, 1398);
    ctx.textAlign = 'right';
    font(ctx, 600, 15, LATIN);
    ctx.fillText(drawReportCode(ctx, record), 1008, 1398);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('海报生成失败'))), 'image/png');
    });
    const dataUrl = canvas.toDataURL('image/png');

    return { canvas, dataUrl, blob };
  }

  window.XINYU_POSTER = { buildPoster };
})();
