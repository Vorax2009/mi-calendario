(function () {
  const CYCLE_KEY = 'cal_health_cycle_v1';
  let cycleSubTab = 'today'; // 'today' | 'stats'
  let cycleCalDate = new Date();
  let selectedCycleDay = null;

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function addDaysIso(iso, delta) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d + delta);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  function diffDaysIso(fromIso, toIso) {
    const [y1, m1, d1] = fromIso.split('-').map(Number);
    const [y2, m2, d2] = toIso.split('-').map(Number);
    return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 86400000);
  }

  function fmtShortEs(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '—';
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('es-CL', { day: '2-digit', month: 'short' });
  }

  function loadAllCycleStore() {
    try { return JSON.parse(window.OmniStore.get(CYCLE_KEY) || '{}') || {}; } catch (_) { return {}; }
  }

  function saveAllCycleStore(store) {
    try { window.OmniStore.set(CYCLE_KEY, JSON.stringify(store)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('18-health-cycle.js', _err); }
  }

  function getPatData(patId) {
    const store = loadAllCycleStore();
    const cur = store[patId] || {};
    return {
      periods: Array.isArray(cur.periods) ? cur.periods : [],
      dailyLogs: (cur.dailyLogs && typeof cur.dailyLogs === 'object') ? cur.dailyLogs : {},
      contraceptive: (cur.contraceptive && typeof cur.contraceptive === 'object') ? cur.contraceptive : { type: 'none', time: '21:00', enabled: false }
    };
  }

  function savePatData(patId, data) {
    const store = loadAllCycleStore();
    store[patId] = data;
    saveAllCycleStore(store);
  }

  function getActivePatConfig() {
    const pat = typeof window.getActiveHealthPatient === 'function' ? window.getActiveHealthPatient() : null;
    const cfg = (pat && pat.cycleConfig) || {};
    return {
      patId: (pat && pat.id) || 'pat_1',
      patName: (pat && pat.name) || 'Salud',
      enabled: !!cfg.enabled,
      goal: cfg.goal === 'fertile' ? 'fertile' : 'track',
      cycleLength: Math.min(40, Math.max(21, Number(cfg.cycleLength) || 28)),
      periodLength: Math.min(10, Math.max(2, Number(cfg.periodLength) || 5)),
      privateLocalOnly: cfg.privateLocalOnly !== false
    };
  }

  function computeAverages(periods, cfgCycleLen, cfgPeriodLen) {
    const sorted = periods.slice().filter(p => p && p.startDate).sort((a, b) => a.startDate.localeCompare(b.startDate));
    let avgCycle = cfgCycleLen;
    if (sorted.length >= 2) {
      const diffs = [];
      for (let i = 1; i < sorted.length; i++) {
        const d = diffDaysIso(sorted[i - 1].startDate, sorted[i].startDate);
        if (d >= 18 && d <= 45) diffs.push(d);
      }
      if (diffs.length > 0) avgCycle = Math.round(diffs.reduce((s, x) => s + x, 0) / diffs.length);
    }
    let avgPeriod = cfgPeriodLen;
    const pLens = sorted.filter(p => p.endDate).map(p => diffDaysIso(p.startDate, p.endDate) + 1).filter(x => x >= 1 && x <= 12);
    if (pLens.length > 0) avgPeriod = Math.round(pLens.reduce((s, x) => s + x, 0) / pLens.length);
    return { sorted, avgCycle, avgPeriod };
  }

  function getCycleDayClassification(iso, sorted, avgCycle, avgPeriod) {
    // Check actual recorded periods
    for (const p of sorted) {
      const end = p.endDate || addDaysIso(p.startDate, avgPeriod - 1);
      if (iso >= p.startDate && iso <= end) return 'actual';
    }
    if (!sorted.length) return '';
    const last = sorted[sorted.length - 1];
    // Predicted next 3 cycles
    for (let k = 0; k <= 3; k++) {
      const cStart = addDaysIso(last.startDate, k * avgCycle);
      const cEnd = addDaysIso(cStart, avgPeriod - 1);
      if (k > 0 && iso >= cStart && iso <= cEnd) return 'predicted';
      const ovDay = addDaysIso(cStart, avgCycle - 14);
      const fertStart = addDaysIso(ovDay, -4);
      const fertEnd = addDaysIso(ovDay, 1);
      if (iso === ovDay) return 'ovulation';
      if (iso >= fertStart && iso <= fertEnd) return 'fertile';
    }
    return '';
  }

  window.toggleHealthPeriodToday = function () {
    const cfg = getActivePatConfig();
    const data = getPatData(cfg.patId);
    const t = todayIso();
    const sorted = data.periods.slice().sort((a, b) => a.startDate.localeCompare(b.startDate));
    const latest = sorted[sorted.length - 1];
    if (latest && !latest.endDate && diffDaysIso(latest.startDate, t) >= 0 && diffDaysIso(latest.startDate, t) <= 12) {
      latest.endDate = t;
      savePatData(cfg.patId, data);
      if (typeof showToast === 'function') showToast('Periodo finalizado', 'Se registró el fin de tu periodo hoy.', 'fa-check', 'text-emerald-400');
    } else if (latest && latest.startDate === t) {
      if (typeof showToast === 'function') showToast('Ya registrado hoy', 'Tu periodo ya figura iniciado hoy.', 'fa-circle-info', 'text-rose-300');
    } else {
      data.periods.push({ id: 'cyc_' + Date.now(), startDate: t, endDate: '' });
      savePatData(cfg.patId, data);
      if (typeof showToast === 'function') showToast('Periodo iniciado', 'Se marcó el inicio de tu periodo hoy.', 'fa-check', 'text-rose-300');
    }
    window.renderHealthCycleView();
  };

  window.toggleCycleDayPeriodMark = function (iso) {
    const cfg = getActivePatConfig();
    const data = getPatData(cfg.patId);
    const idx = data.periods.findIndex(p => p && p.startDate === iso);
    if (idx >= 0) {
      data.periods.splice(idx, 1);
      if (typeof showToast === 'function') showToast('Fecha quitada', `Se quitó el inicio del ${fmtShortEs(iso)}.`, 'fa-trash-can', 'text-amber-400');
    } else {
      data.periods.push({ id: 'cyc_' + Date.now(), startDate: iso, endDate: addDaysIso(iso, cfg.periodLength - 1) });
      if (typeof showToast === 'function') showToast('Periodo registrado', `Inicio marcado el ${fmtShortEs(iso)}.`, 'fa-check', 'text-rose-300');
    }
    savePatData(cfg.patId, data);
    window.renderHealthCycleView();
  };

  window.setCycleDailySignal = function (field, val) {
    const cfg = getActivePatConfig();
    const data = getPatData(cfg.patId);
    const day = selectedCycleDay || todayIso();
    if (!data.dailyLogs[day]) data.dailyLogs[day] = { symptoms: [] };
    const log = data.dailyLogs[day];
    if (field === 'symptoms') {
      if (!Array.isArray(log.symptoms)) log.symptoms = [];
      const i = log.symptoms.indexOf(val);
      if (i >= 0) log.symptoms.splice(i, 1);
      else log.symptoms.push(val);
    } else {
      log[field] = (log[field] === val) ? '' : val;
    }
    savePatData(cfg.patId, data);
    window.renderHealthCycleView();
  };

  window.saveCycleContraceptive = function () {
    const cfg = getActivePatConfig();
    const data = getPatData(cfg.patId);
    const type = document.getElementById('ot-cyc-contra-type')?.value || 'none';
    const time = document.getElementById('ot-cyc-contra-time')?.value || '21:00';
    const enabled = !!document.getElementById('ot-cyc-contra-en')?.checked;
    data.contraceptive = { type, time, enabled };
    savePatData(cfg.patId, data);
    if (typeof showToast === 'function') showToast('Recordatorio guardado', enabled ? `Aviso diario a las ${time}.` : 'Recordatorio desactivado.', 'fa-check', 'text-emerald-400');
    window.renderHealthCycleView();
  };

  window.exportCycleSummaryText = function () {
    const cfg = getActivePatConfig();
    const data = getPatData(cfg.patId);
    const { sorted, avgCycle, avgPeriod } = computeAverages(data.periods, cfg.cycleLength, cfg.periodLength);
    const lines = [
      `RESUMEN CICLO MENSTRUAL — ${cfg.patName}`,
      `Duración promedio del ciclo: ${avgCycle} días`,
      `Duración promedio del periodo: ${avgPeriod} días`,
      `Últimos periodos registrados (${sorted.length}):`,
      ...sorted.slice(-6).reverse().map(p => `- Inicio: ${p.startDate}${p.endDate ? ` | Fin: ${p.endDate}` : ''}`)
    ];
    const txt = lines.join('\n');
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('18-health-cycle.js', _err); }
    if (typeof showToast === 'function') showToast('Resumen copiado', 'Listo para pegar y mostrar en tu consulta.', 'fa-copy', 'text-emerald-400');
  };

  window.shiftCycleCalendarMonth = function (delta) {
    cycleCalDate = new Date(cycleCalDate.getFullYear(), cycleCalDate.getMonth() + delta, 1);
    window.renderHealthCycleView();
  };

  window.selectCycleCalendarDay = function (iso) {
    selectedCycleDay = iso;
    window.renderHealthCycleView();
  };

  window.setCycleSubTab = function (tab) {
    cycleSubTab = tab === 'stats' ? 'stats' : 'today';
    window.renderHealthCycleView();
  };

  window.renderHealthCycleView = function () {
    const box = document.getElementById('medSubViewCycle');
    if (!box) return;
    const cfg = getActivePatConfig();
    const data = getPatData(cfg.patId);
    const t = todayIso();
    if (!selectedCycleDay) selectedCycleDay = t;
    const { sorted, avgCycle, avgPeriod } = computeAverages(data.periods, cfg.cycleLength, cfg.periodLength);
    const last = sorted[sorted.length - 1] || null;
    const isOngoing = !!(last && !last.endDate && diffDaysIso(last.startDate, t) >= 0 && diffDaysIso(last.startDate, t) <= 12);

    let cycleDayNum = 0;
    let daysToNext = avgCycle;
    let fertLabel = 'Sin registros aún';
    let pct = 0;
    if (last) {
      cycleDayNum = Math.max(1, diffDaysIso(last.startDate, t) + 1);
      const nextStart = addDaysIso(last.startDate, avgCycle);
      daysToNext = diffDaysIso(t, nextStart);
      pct = Math.min(100, Math.round((cycleDayNum / avgCycle) * 100));
      const ovOffset = avgCycle - 14;
      if (cycleDayNum >= ovOffset - 4 && cycleDayNum <= ovOffset + 1) fertLabel = 'Fertilidad: Alta';
      else if (cycleDayNum <= avgPeriod) fertLabel = 'En periodo';
      else fertLabel = 'Fertilidad: Baja';
    }

    const r = 44;
    const circ = 2 * Math.PI * r;
    const dashOffset = circ - (pct / 100) * circ;
    const headlineTxt = isOngoing
      ? `Día ${cycleDayNum} de tu periodo`
      : (last
        ? (daysToNext > 0 ? `Llega en ${daysToNext} día${daysToNext !== 1 ? 's' : ''}` : (daysToNext === 0 ? 'Llega hoy' : `Atraso de ${Math.abs(daysToNext)} día${Math.abs(daysToNext) !== 1 ? 's' : ''}`))
        : 'Registra tu último periodo');

    const dayLog = data.dailyLogs[selectedCycleDay] || { symptoms: [] };
    const chipCls = (on, col) => on
      ? `px-2.5 py-1 rounded-full text-[11px] font-bold ${col} text-white shadow`
      : 'px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-800/80 text-slate-300 border border-slate-700';

    // Calendar grid for cycleCalDate
    const cy = cycleCalDate.getFullYear();
    const cm = cycleCalDate.getMonth();
    const mName = new Date(cy, cm, 1).toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
    const firstDow = (new Date(cy, cm, 1).getDay() + 6) % 7; // Lun=0
    const daysInM = new Date(cy, cm + 1, 0).getDate();
    let calCells = '';
    for (let i = 0; i < firstDow; i++) calCells += '<div></div>';
    for (let d = 1; d <= daysInM; d++) {
      const iso = `${cy}-${String(cm + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const clsType = getCycleDayClassification(iso, sorted, avgCycle, avgPeriod);
      const isSel = iso === selectedCycleDay;
      let styleCls = 'bg-slate-900/50 text-slate-200 border border-slate-800/70';
      if (clsType === 'actual') styleCls = 'bg-rose-600 text-white font-black border border-rose-400';
      else if (clsType === 'predicted') styleCls = 'bg-rose-950/35 text-rose-200 border border-dashed border-rose-400/80';
      else if (clsType === 'ovulation') styleCls = 'bg-teal-600 text-white font-black border border-teal-300';
      else if (clsType === 'fertile') styleCls = 'bg-teal-950/60 text-teal-200 border border-teal-500/60';
      calCells += `<button type="button" data-action="selectCycleCalendarDay" data-arg="${escapeHtml(iso)}" class="h-8 rounded-lg text-[11px] flex items-center justify-center relative ${styleCls} ${isSel ? 'ring-2 ring-white' : ''}">${d}${clsType === 'ovulation' ? '<span class="text-[11px] absolute top-0.5 right-0.5">★</span>' : ''}</button>`;
    }

    const contra = data.contraceptive || { type: 'none', time: '21:00', enabled: false };
    const contraLabels = { none: 'Ninguno', pill: '💊 Píldora', patch: '🩹 Parche', injection: '💉 Inyección', iud: '🩺 DIU', ring: '⭕ Anillo' };

    const historyBars = sorted.slice(-5).reverse().map((p, idx, arr) => {
      const next = idx > 0 ? arr[idx - 1] : null;
      const cLen = next ? diffDaysIso(p.startDate, next.startDate) : avgCycle;
      const pLen = p.endDate ? (diffDaysIso(p.startDate, p.endDate) + 1) : avgPeriod;
      const pPct = Math.min(45, Math.round((pLen / Math.max(21, cLen)) * 100));
      const ovPct = Math.min(85, Math.max(25, Math.round(((cLen - 14) / Math.max(21, cLen)) * 100)));
      return `
        <div class="bg-slate-900/70 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-bold text-slate-200">${fmtShortEs(p.startDate)}${p.endDate ? ' - ' + fmtShortEs(p.endDate) : ''}</span>
            <span class="font-extrabold text-rose-300">${cLen} días</span>
          </div>
          <div class="relative h-2 rounded-full bg-slate-800 overflow-hidden">
            <div class="h-full bg-rose-500 rounded-full" style="width:${pPct}%"></div>
            <span class="absolute top-0 bottom-0 w-2 rounded-full bg-teal-400" style="left:${ovPct}%"></span>
          </div>
        </div>
      `;
    }).join('');

    box.innerHTML = `
      <div class="flex items-center justify-between gap-2 px-1">
        <span class="text-[11px] font-bold text-rose-300">${cfg.privateLocalOnly ? '🔒 Privado (solo en este celular)' : '☁️ Visible en tu Sala'}</span>
        <span class="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">${cfg.goal === 'fertile' ? '✨ Modo Ventana Fértil' : '🌸 Seguir ciclo'}</span>
      </div>

      <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
        <button type="button" data-action="setCycleSubTab" data-arg="today" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${cycleSubTab === 'today' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">🌸 Hoy y Calendario</button>
        <button type="button" data-action="setCycleSubTab" data-arg="stats" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${cycleSubTab === 'stats' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">📊 Estadísticas</button>
      </div>

      ${cycleSubTab === 'today' ? `
        <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-4 flex items-center gap-4 shadow-lg">
          <div class="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 100 100" class="w-24 h-24 -rotate-90">
              <circle cx="50" cy="50" r="${r}" stroke="rgba(148,163,184,0.2)" stroke-width="8" fill="none"></circle>
              <circle cx="50" cy="50" r="${r}" stroke="#f43f5e" stroke-width="8" stroke-linecap="round" fill="none" stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}"></circle>
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span class="text-lg font-black text-white leading-none">${cycleDayNum || '—'}</span>
              <span class="text-[11px] font-bold text-slate-300 mt-0.5">Día ciclo</span>
            </div>
          </div>
          <div class="min-w-0 flex-1 space-y-2">
            <div>
              <div class="text-sm font-black text-white leading-tight">${headlineTxt}</div>
              <div class="text-[11px] font-bold text-teal-300 mt-0.5">${fertLabel}</div>
            </div>
            <button type="button" data-action="toggleHealthPeriodToday" class="w-full py-2 px-3 rounded-xl ${isOngoing ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'} text-white text-xs font-black shadow active:scale-95">
              ${isOngoing ? '✓ Terminó mi periodo' : '🩸 Tengo mi periodo'}
            </button>
          </div>
        </div>

        <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3.5 space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="text-xs font-black text-slate-100">Señales del ${selectedCycleDay === t ? 'día de hoy' : fmtShortEs(selectedCycleDay)}</span>
            <button type="button" data-action="toggleCycleDayPeriodMark" data-arg="${escapeHtml(selectedCycleDay)}" class="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-500/40 text-[11px] font-bold text-rose-200 active:scale-95">
              ${sorted.some(p => p.startDate === selectedCycleDay) ? '✕ Quitar inicio' : '🩸 Marcar inicio aquí'}
            </button>
          </div>
          <div class="space-y-1.5">
            <div class="text-[11px] font-bold text-slate-400">Flujo</div>
            <div class="flex flex-wrap gap-1.5">
              ${['Ligero', 'Normal', 'Intenso'].map(v => `<button type="button" data-action="setCycleDailySignal" data-args="[&quot;flow&quot;,&quot;${v}&quot;]" class="${chipCls(dayLog.flow === v, 'bg-rose-600')}">${v}</button>`).join('')}
            </div>
          </div>
          <div class="space-y-1.5">
            <div class="text-[11px] font-bold text-slate-400">Ánimo</div>
            <div class="flex flex-wrap gap-1.5">
              ${['Feliz', 'Sensible', 'Tensa', 'Cansada'].map(v => `<button type="button" data-action="setCycleDailySignal" data-args="[&quot;mood&quot;,&quot;${v}&quot;]" class="${chipCls(dayLog.mood === v, 'bg-amber-600')}">${v}</button>`).join('')}
            </div>
          </div>
          <div class="space-y-1.5">
            <div class="text-[11px] font-bold text-slate-400">Síntomas</div>
            <div class="flex flex-wrap gap-1.5">
              ${['Cólicos', 'SPM', 'Dolor cabeza', 'Hinchazón'].map(v => `<button type="button" data-action="setCycleDailySignal" data-args="[&quot;symptoms&quot;,&quot;${v}&quot;]" class="${chipCls(Array.isArray(dayLog.symptoms) && dayLog.symptoms.includes(v), 'bg-indigo-600')}">${v}</button>`).join('')}
            </div>
          </div>
          <div class="space-y-1.5">
            <div class="text-[11px] font-bold text-slate-400">Sueño</div>
            <div class="flex flex-wrap gap-1.5">
              ${['6h', '7h', '8h', '9h'].map(v => `<button type="button" data-action="setCycleDailySignal" data-args="[&quot;sleepHours&quot;,&quot;${v}&quot;]" class="${chipCls(dayLog.sleepHours === v, 'bg-sky-600')}">${v}</button>`).join('')}
            </div>
          </div>
        </div>

        <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3.5 space-y-2.5">
          <div class="flex items-center justify-between">
            <button type="button" data-action="shiftCycleCalendarMonth" data-arg="-1" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold">‹</button>
            <span class="text-xs font-black text-slate-100 capitalize">${mName}</span>
            <button type="button" data-action="shiftCycleCalendarMonth" data-arg="1" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold">›</button>
          </div>
          <div class="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400">
            <span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>
          </div>
          <div class="grid grid-cols-7 gap-1">${calCells}</div>
          <div class="flex flex-wrap gap-3 pt-1 text-[11px] text-slate-300">
            <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>Periodo real</span>
            <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full border border-dashed border-rose-400 inline-block"></span>Estimado</span>
            <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-teal-500 inline-block"></span>Ventana fértil / ★ Ovulación</span>
          </div>
        </div>
      ` : `
        <div class="grid grid-cols-3 gap-2 text-center">
          <div class="bg-[#1e2733] border border-slate-700/60 rounded-xl p-2.5">
            <strong class="block text-sm font-black text-rose-300">${avgCycle} días</strong>
            <span class="text-[11px] text-slate-400 font-semibold">Ciclo prom.</span>
          </div>
          <div class="bg-[#1e2733] border border-slate-700/60 rounded-xl p-2.5">
            <strong class="block text-sm font-black text-rose-400">${avgPeriod} días</strong>
            <span class="text-[11px] text-slate-400 font-semibold">Periodo prom.</span>
          </div>
          <div class="bg-[#1e2733] border border-slate-700/60 rounded-xl p-2.5">
            <strong class="block text-sm font-black text-teal-300">6 días</strong>
            <span class="text-[11px] text-slate-400 font-semibold">Ventana fértil</span>
          </div>
        </div>

        <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3.5 space-y-2.5">
          <div class="text-xs font-black text-slate-100">💊 Anticonceptivo y recordatorio</div>
          <div class="grid grid-cols-2 gap-2">
            <select id="ot-cyc-contra-type" class="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-100">
              ${Object.entries(contraLabels).map(([k, lbl]) => `<option value="${k}" ${contra.type === k ? 'selected' : ''}>${lbl}</option>`).join('')}
            </select>
            <input id="ot-cyc-contra-time" type="time" value="${contra.time || '21:00'}" class="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-100">
          </div>
          <div class="flex items-center justify-between gap-2">
            <label class="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
              <input id="ot-cyc-contra-en" type="checkbox" ${contra.enabled ? 'checked' : ''} class="w-4 h-4 accent-teal-500">
              <span>Recordatorio diario activo</span>
            </label>
            <button type="button" data-action="saveCycleContraceptive" class="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold">Guardar</button>
          </div>
        </div>

        <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3.5 space-y-2.5">
          <div class="text-xs font-black text-slate-100">📊 Historial de ciclos</div>
          ${historyBars || '<div class="text-xs text-slate-400 text-center py-3">Aún no hay ciclos registrados.</div>'}
          <button type="button" data-action="exportCycleSummaryText" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow active:scale-95">📄 Copiar resumen para ginecólogo</button>
        </div>
      `}

      <p class="text-[11px] text-slate-400 text-center px-2 leading-relaxed">
        Las fechas y ventanas fértiles son estimaciones estadísticas basadas en tus registros; no reemplazan orientación médica ni constituyen un método anticonceptivo.
      </p>
    `;
  };
})();
