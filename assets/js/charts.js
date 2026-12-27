/* =========================================================
   心屿 · 图表（原生 SVG，无依赖）
   - quadrantSVG(res)       依恋坐标四象限图
   - radarSVG(res)          五维能量雷达图
   - ringSVG(done, total)   练习进度圆环
   ========================================================= */
(function () {
  'use strict';

  const X = window.XINYU;
  const DIMENSIONS = X.DIMENSIONS;

  const nf = (n) => (Math.round(n * 10) / 10).toString();
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  /* ---------- 依恋坐标：x = 依恋焦虑，y = 依恋回避 ---------- */
  function quadrantSVG(res) {
    const t = res.type;
    const c = t.theme.color;
    const W = 360;
    const H = 340;
    const x0 = 42;
    const y0 = 32;
    const pw = 276;
    const ph = 244;
    const midX = x0 + pw / 2;
    const midY = y0 + ph / 2;
    const dotX = x0 + (res.anxietyPct / 100) * pw;
    const dotY = y0 + ph - (res.avoidancePct / 100) * ph;

    const corners = [
      { key: 'secure', x: x0, y: midY, name: '安全型', sub: '稳稳去爱', fill: '#DCEAE2', color: '#2F6F5E' },
      { key: 'anxious', x: midX, y: midY, name: '焦虑型', sub: '用力靠近', fill: '#FFDCD2', color: '#C84532' },
      { key: 'avoidant', x: x0, y: y0, name: '回避型', sub: '先躲一步', fill: '#DDE7F7', color: '#33558F' },
      { key: 'fearful', x: midX, y: y0, name: '恐惧型', sub: '进退之间', fill: '#EEDCF0', color: '#6E4174' },
    ];

    const quads = corners.map((q) => {
      const isMine = q.key === res.typeId;
      const tx = q.x === x0 ? q.x + 14 : q.x + pw / 2 - 14;
      const anchor = q.x === x0 ? 'start' : 'end';
      const ty = q.y === y0 ? q.y + 28 : q.y + ph / 2 - 28;
      // 当前所在象限不画静态名称：由「你在这里」标签承担，避免与点位重叠
      return `
        <rect x="${q.x}" y="${q.y}" width="${pw / 2}" height="${ph / 2}" fill="${q.fill}" opacity="${isMine ? 0.95 : 0.55}"/>
        ${isMine ? `<rect x="${q.x + 4}" y="${q.y + 4}" width="${pw / 2 - 8}" height="${ph / 2 - 8}" rx="10" fill="none" stroke="${q.color}" stroke-width="2" stroke-dasharray="4 6" opacity=".85"/>` : `
        <text x="${tx}" y="${ty}" text-anchor="${anchor}" font-size="13.5" font-weight="700" fill="${q.color}">${q.name}</text>
        <text x="${tx}" y="${ty + 17}" text-anchor="${anchor}" font-size="10.5" fill="${q.color}" opacity=".78">${q.sub}</text>`}`;
    }).join('');

    // "你在这里" 小标签：默认放在点的上方，靠近顶部时改放到下方
    const labelW = 72;
    const labelH = 26;
    const labelX = clamp(dotX - labelW / 2, x0 + 4, x0 + pw - labelW - 4);
    const labelY = dotY > y0 + 70 ? dotY - 46 : dotY + 20;

    return `
<svg class="quadrant-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="依恋坐标图：焦虑 ${res.anxietyPct}%，回避 ${res.avoidancePct}%，落在${t.name}区域">
  <defs>
    <filter id="dotShadow" x="-60%" y="-60%" width="220%" height="220%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#241B22" flood-opacity=".25"/>
    </filter>
  </defs>
  <clipPath id="quadClip"><rect x="${x0}" y="${y0}" width="${pw}" height="${ph}" rx="16"/></clipPath>
  <g clip-path="url(#quadClip)">
    ${quads}
    <line x1="${midX}" y1="${y0}" x2="${midX}" y2="${y0 + ph}" stroke="#241B22" stroke-width="1.3" stroke-dasharray="4 5" opacity=".22"/>
    <line x1="${x0}" y1="${midY}" x2="${x0 + pw}" y2="${midY}" stroke="#241B22" stroke-width="1.3" stroke-dasharray="4 5" opacity=".22"/>
  </g>
  <rect x="${x0}" y="${y0}" width="${pw}" height="${ph}" rx="16" fill="none" stroke="#241B22" stroke-width="1.6" opacity=".75"/>

  <!-- 坐标轴说明 -->
  <g fill="#5E5260" font-size="11.5" font-weight="600">
    <text x="${x0 + pw / 2}" y="${H - 10}" text-anchor="middle">依恋焦虑 →</text>
    <text x="16" y="${y0 + ph / 2}" text-anchor="middle" transform="rotate(-90 16 ${y0 + ph / 2})">依恋回避 →</text>
  </g>
  <g stroke="#5E5260" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75">
    <path d="M${x0 - 4} ${y0 + ph + 8}h${pw}"/>
    <path d="M${x0 + pw - 6} ${y0 + ph + 4}l6 4l-6 4"/>
    <path d="M${x0 - 8} ${y0 + ph + 4}v${-ph}"/>
    <path d="M${x0 - 12} ${y0 + 6}l4 -6l4 6"/>
  </g>

  <!-- 你的位置 -->
  <g class="quad-marker">
    <circle cx="${nf(dotX)}" cy="${nf(dotY)}" r="19" fill="${c}" opacity=".18" class="quad-pulse"/>
    <circle cx="${nf(dotX)}" cy="${nf(dotY)}" r="11.5" fill="#FFFDF8" stroke="${c}" stroke-width="4" filter="url(#dotShadow)"/>
    <circle cx="${nf(dotX)}" cy="${nf(dotY)}" r="4.2" fill="${c}"/>
  </g>
  <g class="quad-label">
    <rect x="${nf(labelX)}" y="${nf(labelY)}" width="${labelW}" height="${labelH}" rx="13" fill="#241B22"/>
    <text x="${nf(labelX + labelW / 2)}" y="${nf(labelY + 17.5)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#FFFDF8">你在这里</text>
  </g>
</svg>`;
  }

  /* ---------- 五维能量雷达图 ---------- */
  function radarSVG(res) {
    const W = 380;
    const H = 360;
    const cx = 190;
    const cy = 178;
    const R = 96;
    const labelR = 128;
    const n = DIMENSIONS.length;
    const ang = (i) => -Math.PI / 2 + (i * Math.PI * 2) / n;
    const pt = (i, pct, radius) => {
      const r = (radius * pct) / 100;
      return [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
    };
    const poly = (pct, radius) =>
      DIMENSIONS.map((_, i) => pt(i, pct, radius).map(nf).join(',')).join(' ');

    const rings = [20, 40, 60, 80, 100]
      .map((p) => `<polygon points="${poly(p, R)}" fill="none" stroke="#F6F0E6" stroke-opacity="${p === 100 ? 0.38 : 0.14}" stroke-width="${p === 100 ? 1.5 : 1}"/>`)
      .join('');

    const axes = DIMENSIONS.map((_, i) => {
      const [x, y] = pt(i, 100, R);
      return `<line x1="${cx}" y1="${cy}" x2="${nf(x)}" y2="${nf(y)}" stroke="#F6F0E6" stroke-opacity=".16" stroke-width="1"/>`;
    }).join('');

    const dataPts = DIMENSIONS.map((d, i) => pt(i, res.dims[d.key], R));
    const dataPoly = dataPts.map((p) => p.map(nf).join(',')).join(' ');
    const dots = dataPts
      .map(([x, y]) => `<circle cx="${nf(x)}" cy="${nf(y)}" r="4.4" fill="#FFFDF8" stroke="var(--type-bright)" stroke-width="2.6"/>`)
      .join('');

    const labels = DIMENSIONS.map((d, i) => {
      const a = ang(i);
      const lx = cx + labelR * Math.cos(a);
      const ly = cy + labelR * Math.sin(a);
      const cos = Math.cos(a);
      let anchor = 'middle';
      let dx = 0;
      let dy = 0;
      if (cos > 0.25) { anchor = 'start'; dx = 4; }
      else if (cos < -0.25) { anchor = 'end'; dx = -4; }
      if (Math.sin(a) < -0.8) dy = -12;
      else if (Math.sin(a) > 0.8) dy = 12;
      else dy = -2;
      return `
        <g class="radar-label" text-anchor="${anchor}">
          <text x="${nf(lx + dx)}" y="${nf(ly + dy)}" font-size="12.5" font-weight="600" fill="#F6F0E6" opacity=".82">${d.name}</text>
          <text x="${nf(lx + dx)}" y="${nf(ly + dy + 19)}" font-size="17" font-weight="700" fill="var(--type-bright)">${res.dims[d.key]}<tspan font-size="11" font-weight="500" fill="#F6F0E6" opacity=".6">%</tspan></text>
        </g>`;
    }).join('');

    return `
<svg class="radar-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="五维能量雷达图：${DIMENSIONS.map((d) => d.name + ' ' + res.dims[d.key] + '%').join('，')}">
  ${rings}
  ${axes}
  <polygon class="radar-shape" points="${dataPoly}" fill="var(--type-bright)" fill-opacity=".3" stroke="var(--type-bright)" stroke-width="3" stroke-linejoin="round"/>
  ${dots}
  ${labels}
</svg>`;
  }

  /* ---------- 练习进度圆环 ---------- */
  function ringSVG(done, total) {
    const r = 48;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - done / total);
    return `
<svg class="ring-svg" viewBox="0 0 120 120" aria-hidden="true">
  <circle cx="60" cy="60" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="9"/>
  <circle class="ring-progress" cx="60" cy="60" r="${r}" fill="none" stroke="var(--type-color)" stroke-width="9" stroke-linecap="round"
    stroke-dasharray="${nf(c)}" stroke-dashoffset="${nf(offset)}" transform="rotate(-90 60 60)"/>
</svg>`;
  }

  window.XINYU_CHARTS = { quadrantSVG, radarSVG, ringSVG };
})();
