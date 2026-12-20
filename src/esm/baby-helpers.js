/**
 * Helpers puros/gráfico de Seguimiento del Bebé (ES Module - Fase 2).
 * Equivalente modular de js/02a-baby-helpers.js.
 */

let btGrowthChart = null;

export function calculateMoonSign(dateString, timeString = '12:00') {
  if (!dateString) return null;
  const parts = dateString.split('-').map(Number);
  if (parts.length !== 3 || parts.some(p => !Number.isInteger(p))) return null;
  let [year, month, day] = parts;
  let hour = 12, min = 0;
  if (timeString && timeString.includes(':')) {
    const tParts = timeString.split(':').map(Number);
    if (!isNaN(tParts[0])) hour = tParts[0];
    if (!isNaN(tParts[1])) min = tParts[1];
  }

  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  let jd = Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
  jd += (hour + min / 60.0) / 24.0;

  const T = (jd - 2451545.0) / 36525.0;
  const toRad = deg => (deg * Math.PI) / 180.0;

  const L_prime = 218.3164477 + 481267.88123421 * T;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const M_prime = 134.9633964 + 477198.8675055 * T;
  const F = 93.2720950 + 483202.0175233 * T;

  let l = L_prime
    + 6.288774 * Math.sin(toRad(M_prime))
    + 1.274027 * Math.sin(toRad(2 * D - M_prime))
    + 0.658314 * Math.sin(toRad(2 * D))
    + 0.213618 * Math.sin(toRad(2 * M_prime))
    - 0.185116 * Math.sin(toRad(M))
    - 0.114332 * Math.sin(toRad(2 * F))
    + 0.058793 * Math.sin(toRad(2 * D - 2 * M_prime))
    + 0.057066 * Math.sin(toRad(2 * D - M - M_prime))
    + 0.053322 * Math.sin(toRad(2 * D + M_prime))
    + 0.045758 * Math.sin(toRad(2 * D - M))
    - 0.040923 * Math.sin(toRad(M - M_prime))
    - 0.034720 * Math.sin(toRad(D))
    - 0.030383 * Math.sin(toRad(M + M_prime));

  l = ((l % 360) + 360) % 360;

  const signs = [
    '♈ Aries', '♉ Tauro', '♊ Géminis', '♋ Cáncer',
    '♌ Leo', '♍ Virgo', '♎ Libra', '♏ Escorpio',
    '♐ Sagitario', '♑ Capricornio', '♒ Acuario', '♓ Piscis'
  ];
  const signIndex = Math.floor(l / 30);
  return {
    sign: signs[signIndex] || '—',
    degrees: Math.floor(l % 30),
    longitude: Math.round(l * 100) / 100
  };
}


export function initBtGrowthChart(btState, canvasId = 'btGrowthCanvas', opts = {}) {
  if (btGrowthChart && typeof btGrowthChart.destroy === 'function') {
    btGrowthChart.destroy();
    btGrowthChart = null;
  }
  const canvas = document.getElementById(canvasId);
  if (!canvas || !btState || !Array.isArray(btState.growth) || btState.growth.length === 0) return;
  // Mediciones ordenadas por fecha (las sin fecha conservan su orden de ingreso)
  const growthData = btState.growth.slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  let scrolledToEnd = false;

  const metric = (opts && opts.metric)
    || (typeof btStore !== 'undefined' && btStore && btStore.growthChartMetric)
    || 'all';
  const isLightTheme = () => {
    if (opts && opts.theme) return opts.theme === 'light';
    if (typeof appTheme !== 'undefined') return appTheme === 'light';
    if (typeof window !== 'undefined' && typeof window.isLightTheme === 'function') return !!window.isLightTheme();
    if (typeof window !== 'undefined' && window.appTheme) return window.appTheme === 'light';
    return false;
  };
  const seriesDefs = {
    weight: { key: 'weight', label: 'Peso (kg)', unit: 'kg', stroke: '#38bdf8', fillTop: 'rgba(56, 189, 248, 0.30)', fillBottom: 'rgba(56, 189, 248, 0.02)' },
    height: { key: 'height', label: 'Altura (cm)', unit: 'cm', stroke: '#34d399', fillTop: 'rgba(52, 211, 153, 0.30)', fillBottom: 'rgba(52, 211, 153, 0.02)' },
    head:   { key: 'head',   label: 'Perímetro (cm)', unit: 'cm', stroke: '#a855f7', fillTop: 'rgba(168, 85, 247, 0.30)', fillBottom: 'rgba(168, 85, 247, 0.02)' }
  };

  const draw = () => {
    if (!canvas.isConnected) return;
    const parent = canvas.parentElement;
    const parentW = (parent && parent.clientWidth) ? parent.clientWidth - 16 : 340;
    // Ancho mínimo por medición para que se vean todos los meses; si no caben, el gráfico se desplaza horizontalmente
    const MIN_PER_POINT = 62;
    const cssWidth = Math.max(260, parentW, growthData.length * MIN_PER_POINT + 60);
    const cssHeight = Math.max(195, (parent && parent.clientHeight) ? parent.clientHeight - 16 : 220);
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    canvas.style.width = cssWidth + 'px';
    canvas.style.height = cssHeight + 'px';

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    if (metric === 'all') {
      // Modo TODAS: graficar Peso (kg), Altura (cm) y Perímetro (cm) simultáneamente con leyenda superior
      const padLeft = 24;
      const padRight = 24;
      const padTop = 38;
      const padBottom = 34;
      const plotW = Math.max(60, cssWidth - padLeft - padRight);
      const plotH = Math.max(60, cssHeight - padTop - padBottom);

      // Leyenda superior
      const legendItems = [
        { text: 'Peso (kg)', color: '#38bdf8' },
        { text: 'Altura (cm)', color: '#34d399' },
        { text: 'Perímetro (cm)', color: '#a855f7' }
      ];
      ctx.font = 'bold 10px Inter, system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      let lx = padLeft;
      legendItems.forEach(item => {
        ctx.beginPath();
        ctx.arc(lx + 4, 14, 4, 0, Math.PI * 2);
        ctx.fillStyle = item.color;
        ctx.fill();
        ctx.fillStyle = isLightTheme() ? '#0f172a' : '#e2e8f0';
        ctx.textAlign = 'left';
        ctx.fillText(item.text, lx + 12, 14);
        lx += ctx.measureText(item.text).width + 26;
      });

      // Líneas guía horizontales
      for (let i = 0; i <= 3; i++) {
        const y = padTop + (i / 3) * plotH;
        ctx.beginPath();
        ctx.strokeStyle = isLightTheme() ? 'rgba(100, 116, 139, 0.25)' : 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Bandas verticales para separar claramente Altura (arriba), Perímetro (medio) y Peso (abajo)
      const bands = {
        height: { top: padTop + plotH * 0.04, bottom: padTop + plotH * 0.30 },
        head:   { top: padTop + plotH * 0.38, bottom: padTop + plotH * 0.64 },
        weight: { top: padTop + plotH * 0.72, bottom: padTop + plotH * 0.96 }
      };

      ['height', 'head', 'weight'].forEach(k => {
        const def = seriesDefs[k];
        const band = bands[k];
        const pts = growthData
          .map((g, idx) => ({
            idx,
            label: g.label || (`M${idx + 1}`),
            val: parseFloat(g[k])
          }))
          .filter(p => Number.isFinite(p.val));

        if (pts.length === 0) return;
        const vals = pts.map(p => p.val);
        let minV = Math.min(...vals);
        let maxV = Math.max(...vals);
        if (minV === maxV) {
          minV -= 1;
          maxV += 1;
        }

        const coords = pts.map((p, i) => {
          const x = pts.length === 1
            ? padLeft + plotW / 2
            : padLeft + (i / (pts.length - 1)) * plotW;
          const norm = (p.val - minV) / (maxV - minV || 1);
          const y = band.bottom - norm * (band.bottom - band.top);
          return { x, y, ...p };
        });

        if (coords.length > 1) {
          ctx.beginPath();
          coords.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else {
              const prev = coords[idx - 1];
              const cx = (prev.x + pt.x) / 2;
              ctx.bezierCurveTo(cx, prev.y, cx, pt.y, pt.x, pt.y);
            }
          });
          ctx.strokeStyle = def.stroke;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        coords.forEach(pt => {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = def.stroke;
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = isLightTheme() ? '#ffffff' : '#0f172a';
          ctx.stroke();

          ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillStyle = def.stroke;
          ctx.fillText(`${pt.val}${def.unit}`, pt.x, pt.y - 5);
        });
      });

      // Etiquetas del eje X
      const totalN = growthData.length;
      growthData.forEach((g, idx) => {
        const x = totalN === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (totalN - 1)) * plotW;
        const lbl = g.label || (`M${idx + 1}`);
        const shortLbl = String(lbl).length > 10 ? String(lbl).slice(0, 9) + '…' : String(lbl);
        ctx.font = 'bold 10px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = isLightTheme() ? '#334155' : '#cbd5e1';
        ctx.fillText(shortLbl, x, padTop + plotH + 8);
      });

      ctx.restore();
      return;
    }

    // Modo individual: Peso (kg), Altura (cm) o Perímetro (cm)
    const metricMeta = seriesDefs[metric] || seriesDefs.weight;
    const dataPoints = growthData
      .map((g, idx) => ({
        label: g.label || (`M${idx + 1}`),
        date: g.date || '',
        val: parseFloat(g[metricMeta.key])
      }))
      .filter(p => Number.isFinite(p.val));

    if (dataPoints.length === 0) {
      ctx.restore();
      return;
    }

    const padLeft = 42;
    const padRight = 20;
    const padTop = 26;
    const padBottom = 34;
    const plotW = Math.max(60, cssWidth - padLeft - padRight);
    const plotH = Math.max(60, cssHeight - padTop - padBottom);

    const vals = dataPoints.map(p => p.val);
    let minVal = Math.min(...vals);
    let maxVal = Math.max(...vals);
    if (minVal === maxVal) {
      const delta = Math.max(1, Math.round(minVal * 0.1 * 10) / 10);
      minVal = Math.max(0, minVal - delta);
      maxVal = maxVal + delta;
    } else {
      const spread = maxVal - minVal;
      minVal = Math.max(0, Math.floor((minVal - spread * 0.15) * 10) / 10);
      maxVal = Math.ceil((maxVal + spread * 0.15) * 10) / 10;
    }

    const gridSteps = 4;
    ctx.font = 'bold 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= gridSteps; i++) {
      const ratio = i / gridSteps;
      const y = padTop + plotH - ratio * plotH;
      const valLabel = (minVal + ratio * (maxVal - minVal)).toFixed(1);

      ctx.beginPath();
      ctx.strokeStyle = isLightTheme() ? 'rgba(100, 116, 139, 0.25)' : 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = isLightTheme() ? '#475569' : '#94a3b8';
      ctx.fillText(`${valLabel}`, padLeft - 6, y);
    }

    const coords = dataPoints.map((p, i) => {
      const x = dataPoints.length === 1
        ? padLeft + plotW / 2
        : padLeft + (i / (dataPoints.length - 1)) * plotW;
      const norm = (p.val - minVal) / (maxVal - minVal || 1);
      const y = padTop + plotH - norm * plotH;
      return { x, y, ...p };
    });

    if (coords.length > 1) {
      const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
      grad.addColorStop(0, metricMeta.fillTop);
      grad.addColorStop(1, metricMeta.fillBottom);

      ctx.beginPath();
      ctx.moveTo(coords[0].x, padTop + plotH);
      coords.forEach((pt, idx) => {
        if (idx === 0) ctx.lineTo(pt.x, pt.y);
        else {
          const prev = coords[idx - 1];
          const cx = (prev.x + pt.x) / 2;
          ctx.bezierCurveTo(cx, prev.y, cx, pt.y, pt.x, pt.y);
        }
      });
      ctx.lineTo(coords[coords.length - 1].x, padTop + plotH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      coords.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else {
          const prev = coords[idx - 1];
          const cx = (prev.x + pt.x) / 2;
          ctx.bezierCurveTo(cx, prev.y, cx, pt.y, pt.x, pt.y);
        }
      });
      ctx.strokeStyle = metricMeta.stroke;
      ctx.lineWidth = 2.75;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    coords.forEach((pt, idx) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = metricMeta.stroke;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isLightTheme() ? '#ffffff' : '#0f172a';
      ctx.stroke();

      const valText = `${pt.val}${metricMeta.unit}`;
      ctx.font = 'bold 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = isLightTheme() ? '#0f172a' : '#f8fafc';
      ctx.fillText(valText, pt.x, Math.max(12, pt.y - 7));

      {
        ctx.font = 'bold 10px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = isLightTheme() ? '#334155' : '#cbd5e1';
        const shortLbl = String(pt.label).length > 10 ? String(pt.label).slice(0, 9) + '…' : String(pt.label);
        ctx.fillText(shortLbl, pt.x, padTop + plotH + 8);
      }
    });

    ctx.restore();
  };

  draw();
  const chartParent = canvas.parentElement;
  if (chartParent && !scrolledToEnd) {
    chartParent.scrollLeft = chartParent.scrollWidth;
    scrolledToEnd = true;
  }
  const onResize = () => draw();
  window.addEventListener('resize', onResize);
  btGrowthChart = {
    destroy() {
      window.removeEventListener('resize', onResize);
    }
  };
}
