/* ════════════════════════════════════════════════════════════
   SERVIXA · Lightweight SVG charts (no chart library)
   ════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#101010', GREY = '#9C9C9C', LINE = '#E6E3DD', FAINT = '#EFEDE8';

  function el(tag, attrs) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  /* Smooth path via simple catmull-rom → bezier */
  function smoothPath(pts) {
    if (pts.length < 2) return '';
    let d = 'M' + pts[0][0] + ',' + pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += 'C' + c1[0].toFixed(1) + ',' + c1[1].toFixed(1) + ' ' + c2[0].toFixed(1) + ',' + c2[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d;
  }

  /* ── Line / area chart ───────────────────────────────── */
  function lineChart(container, series, opts) {
    opts = opts || {};
    const W = opts.width || 640, H = opts.height || 240;
    const padL = 8, padR = 8, padT = 16, padB = 26;
    const all = series.flatMap((s) => s.data);
    const max = Math.max(...all, 1) * 1.12;
    const min = 0;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', role: 'img' });
    const iw = W - padL - padR, ih = H - padT - padB;
    const x = (i) => padL + (series[0].data.length === 1 ? iw / 2 : (i / (series[0].data.length - 1)) * iw);
    const y = (v) => padT + ih - ((v - min) / (max - min)) * ih;

    // gridlines
    for (let g = 0; g <= 4; g++) {
      const gy = padT + (ih / 4) * g;
      svg.appendChild(el('line', { x1: padL, x2: W - padR, y1: gy, y2: gy, stroke: g === 4 ? LINE : FAINT, 'stroke-width': 1 }));
    }
    series.forEach((s) => {
      const pts = s.data.map((v, i) => [x(i), y(v)]);
      if (s.area) {
        const area = el('path', { d: smoothPath(pts) + `L${pts[pts.length - 1][0]},${padT + ih} L${pts[0][0]},${padT + ih} Z`, fill: s.color || INK, opacity: 0.07 });
        svg.appendChild(area);
      }
      svg.appendChild(el('path', { d: smoothPath(pts), fill: 'none', stroke: s.color || INK, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      pts.forEach((p) => {
        const c = el('circle', { cx: p[0], cy: p[1], r: 2.6, fill: '#fff', stroke: s.color || INK, 'stroke-width': 1.6, opacity: 0 });
        c.style.transition = 'opacity 120ms';
        c.dataset.tip = s.labels ? s.labels[pts.indexOf(p)] : '';
        svg.appendChild(c);
      });
    });
    if (opts.xLabels) {
      const step = Math.ceil(opts.xLabels.length / 8);
      opts.xLabels.forEach((lb, i) => {
        if (i % step !== 0 && i !== opts.xLabels.length - 1) return;
        const t = el('text', { x: x(i), y: H - 8, 'text-anchor': 'middle', 'font-size': 10, fill: GREY, 'font-family': 'inherit' });
        t.textContent = lb;
        svg.appendChild(t);
      });
    }
    container.innerHTML = '';
    container.appendChild(svg);
  }

  /* ── Donut chart ─────────────────────────────────────── */
  function donut(container, slices, opts) {
    opts = opts || {};
    const size = opts.size || 180, stroke = opts.stroke || 22;
    const r = (size - stroke) / 2;
    const cx = size / 2, cy = size / 2;
    const total = slices.reduce((a, s) => a + s.value, 0) || 1;
    const svg = el('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, role: 'img' });
    let angle = -Math.PI / 2;
    const gap = slices.length > 1 ? 2 : 0;
    slices.forEach((s) => {
      const frac = s.value / total;
      const a2 = angle + frac * Math.PI * 2;
      const large = frac > 0.5 ? 1 : 0;
      const x1 = cx + r * Math.cos(angle + gap / 200), y1 = cy + r * Math.sin(angle + gap / 200);
      const x2 = cx + r * Math.cos(a2 - gap / 200), y2 = cy + r * Math.sin(a2 - gap / 200);
      const path = el('path', {
        d: `M${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2}`,
        fill: 'none', stroke: s.color, 'stroke-width': stroke, 'stroke-linecap': 'butt',
      });
      svg.appendChild(path);
      angle = a2;
    });
    if (opts.centerLabel) {
      const t1 = el('text', { x: cx, y: cy - 2, 'text-anchor': 'middle', 'font-size': 22, 'font-family': 'Fraunces, Georgia, serif', fill: INK });
      t1.textContent = opts.centerLabel;
      const t2 = el('text', { x: cx, y: cy + 16, 'text-anchor': 'middle', 'font-size': 10, fill: GREY, 'letter-spacing': '.08em' });
      t2.textContent = opts.centerCaption || '';
      svg.appendChild(t1); svg.appendChild(t2);
    }
    container.innerHTML = '';
    container.appendChild(svg);
  }

  /* ── Horizontal bars ─────────────────────────────────── */
  function hbars(container, rows) {
    container.innerHTML = '';
    const max = Math.max(...rows.map((r) => r.value), 1);
    rows.forEach((r) => {
      const row = document.createElement('div');
      row.style.marginBottom = '12px';
      row.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:var(--fs-tiny);margin-bottom:5px">
        <span style="font-weight:600">${r.label}</span><span class="muted tabular">${r.display}</span></div>
        <div class="bar"><span style="width:0%;background:${r.color || 'var(--ink)'}"></span></div>`;
      container.appendChild(row);
      requestAnimationFrame(() => { row.querySelector('.bar span').style.width = Math.max(2, (r.value / max) * 100) + '%'; });
    });
  }

  /* ── Sparkline ───────────────────────────────────────── */
  function sparkline(data, w, h, color) {
    w = w || 90; h = h || 26;
    const max = Math.max(...data, 1), min = Math.min(...data, 0);
    const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 2 - ((v - min) / (max - min || 1)) * (h - 4)]);
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${smoothPath(pts)}" fill="none" stroke="${color || INK}" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  }

  window.SXCharts = { lineChart, donut, hbars, sparkline, INK, GREY, LINE };
})();
