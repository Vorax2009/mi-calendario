// ===== MÓDULO 35: VISTAS DE TURNOS, CUMPLEAÑOS Y ANIVERSARIOS =====
    function setBirthdayFilterTab(tab) {
      birthdayFilterTab = tab;
      const totBadge = document.getElementById('birthdays-total-badge');
      if (totBadge) totBadge.classList.toggle('hidden', tab === 'upcoming');
      const onCls = 'py-2 px-1.5 rounded-xl font-extrabold text-[11px] flex items-center justify-center gap-1 transition-all shadow bg-amber-500 text-slate-950 active:scale-95';
      const offCls = 'py-2 px-1.5 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition-all bg-slate-800/80 text-slate-300 border border-slate-700/80 hover:bg-slate-700 active:scale-95';
      ['upcoming', 'all', 'anniversaries'].forEach(k => {
        const el = document.getElementById('bday-tab-' + k);
        if (el) el.className = tab === k ? onCls : offCls;
      });
      renderBirthdaysView();
    }

    function setTurnsSubTab(tab) {
      if (!['upcoming', 'stats'].includes(tab)) return;
      if (tab !== 'stats') {
        const now = new Date();
        turnsStatsDate = createLocalDate(now.getFullYear(), now.getMonth(), 1);
        turnsStatsMode = 'month';
      }
      turnsSubTab = tab;
      const activeClass = 'py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow bg-purple-500 text-white';
      const inactiveClass = 'py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all bg-slate-800/80 text-slate-300 border border-slate-700/80 hover:bg-slate-700';
      document.getElementById('turns-subtab-upcoming').className = tab === 'upcoming' ? activeClass : inactiveClass;
      document.getElementById('turns-subtab-stats').className = tab === 'stats' ? activeClass : inactiveClass;
      document.getElementById('turns-upcoming-panel').classList.toggle('hidden', tab !== 'upcoming');
      document.getElementById('turns-stats-panel').classList.toggle('hidden', tab !== 'stats');
      ['turns-upcoming-panel', 'turns-list-container', 'turns-stats-panel'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.scrollTop = 0;
      });
      renderTurnsView();
    }

    function setTurnsStatsMode(mode) {
      if (mode === 'all') mode = 'month';
      if (!['month', 'year'].includes(mode)) return;
      if (mode !== turnsStatsMode) {
        const now = new Date();
        turnsStatsDate = createLocalDate(now.getFullYear(), now.getMonth(), 1);
      }
      turnsStatsMode = mode;
      ['month', 'year'].forEach(item => {
        const button = document.getElementById(`turns-stats-mode-${item}`);
        if (button) button.className = item === mode
          ? 'py-1.5 text-xs font-bold rounded-md bg-slate-600 text-white transition-all shadow'
          : 'py-1.5 text-xs font-bold rounded-md text-slate-400 hover:text-slate-200 transition-all';
      });
      renderShiftStatistics();
    }

    function changeTurnsStatsPeriod(delta) {
      window._manualTurnsStatsNav = true;
      if (turnsStatsMode === 'month') {
        const target = new Date(turnsStatsDate.getFullYear(), turnsStatsDate.getMonth() + delta, 1);
        turnsStatsDate = createLocalDate(target.getFullYear(), target.getMonth(), 1);
      } else if (turnsStatsMode === 'year') {
        turnsStatsDate = createLocalDate(turnsStatsDate.getFullYear() + delta, turnsStatsDate.getMonth(), 1);
      }
      renderShiftStatistics();
    }

    function renderTurnsView() {
      if (typeof window.renderShiftProfilesBar === 'function') window.renderShiftProfilesBar();
      if (typeof window.updateMaintFinanceHeroStats === 'function') window.updateMaintFinanceHeroStats();
      if (turnsSubTab === 'stats') renderShiftStatistics();
      else renderShiftAgenda();
    }

    
    window.shareMonthlyShiftSchedule = async function () {
      try {
        const refDate = (typeof currentDate !== 'undefined' && currentDate instanceof Date) ? currentDate : new Date();
        const yr = refDate.getFullYear();
        const mo = refDate.getMonth();
        const prefix = `${yr}-${String(mo + 1).padStart(2, '0')}-`;
        const spId = typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1';
        const profName = (typeof window.getActiveShiftProfileObj === 'function' && window.getActiveShiftProfileObj()?.name) || 'Mis Turnos';
        const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
        const dayNames = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

        const rows = [];
        Object.entries(dayDataMap || {}).forEach(([dk, notes]) => {
          if (!dk.startsWith(prefix) || !Array.isArray(notes)) return;
          notes.forEach(n => {
            if (n && n.isShift && ((n.shiftProfileId || 'sp_1') === spId)) {
              rows.push({ dk, n });
            }
          });
        });
        rows.sort((a, b) => a.dk.localeCompare(b.dk));

        if (rows.length === 0) {
          if (typeof showToast === 'function') showToast('Sin turnos este mes', `Agrega turnos en ${monthNames[mo]} ${yr} para compartirlos.`, 'fa-circle-info', 'text-amber-400');
          return;
        }

        const lines = [`📅 *Pauta de Turnos — ${monthNames[mo]} ${yr}* (${profName})`, ''];
        rows.forEach(({ dk, n }) => {
          const [y, m, d] = dk.split('-').map(Number);
          const wd = dayNames[new Date(y, m - 1, d).getDay()];
          const hrs = (n.startTime && n.endTime) ? ` (${n.startTime}–${n.endTime})` : '';
          const icon = n.shiftType === 'libre' ? '🌴' : (n.shiftType === 'licencia' ? '🏥' : '🕒');
          lines.push(`${icon} *${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')} (${wd})*: ${n.title || n.shiftLabel || 'Turno'}${hrs}`);
        });
        lines.push('', '📲 Organizado con *OmniTask*: https://play.google.com/store/apps/details?id=cl.vorax2009.micalendario');
        const text = lines.join('\n');

        if (navigator.share) {
          await navigator.share({ title: `Turnos ${monthNames[mo]} ${yr}`, text });
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          if (typeof showToast === 'function') showToast('Pauta copiada ✓', 'Lista para pegar en WhatsApp.', 'fa-share-nodes', 'text-purple-300');
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        if (typeof showToast === 'function') showToast('No se pudo compartir', 'Intenta copiar manualmente o revisar permisos.', 'fa-triangle-exclamation', 'text-amber-400');
      }
    };

    function renderShiftAgenda() {
      const container = document.getElementById('turns-list-container');
      if (!container) return;
      const today = new Date();
      const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const shifts = [];
      Object.entries(dayDataMap).forEach(([dateKey, notes]) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Array.isArray(notes)) return;
        notes.forEach(note => {
          const _spId = typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1';
          if (note && note.isShift && ((note.shiftProfileId || 'sp_1') === _spId)) shifts.push({ dateKey, note });
        });
      });

      const upcomingCount = shifts.filter(item => item.dateKey >= todayKey).length;
      const totalBadge = document.getElementById('turns-total-badge');
      if (totalBadge) totalBadge.textContent = `${upcomingCount} Próximo${upcomingCount !== 1 ? 's' : ''}`;
      const hrsBadge = document.getElementById('turns-month-hours-badge');
      if (hrsBadge) {
        const curYm = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-`;
        let mShifts = 0, mHours = 0, mExtraH = 0;
        shifts.forEach(({ dateKey, note }) => {
          if (!dateKey.startsWith(curYm)) return;
          const st = String(note.shiftStatus || note.shiftType || '').toLowerCase();
          if (st === 'libre' || st === 'licencia' || note.isDayOff) return;
          mShifts++;
          const lbl = String(note.title || note.shiftLabel || note.shiftType || '').toLowerCase();
          let sh = 8;
          if (/24\s*h/.test(lbl)) sh = 24;
          else if (/largo|noche|nocturn|12\s*h/.test(lbl)) sh = 12;
          mHours += sh;
          if (note.isExtra) mExtraH += sh;
        });
        if (mShifts > 0) {
          hrsBadge.textContent = `⏱️ Mes: ${mShifts} turnos · ~${mHours}h${mExtraH > 0 ? ` (⚡${mExtraH}h extra)` : ''}`;
          hrsBadge.classList.remove('hidden');
        } else {
          hrsBadge.classList.add('hidden');
        }
      }

      const upcomingShifts = shifts
        .filter(item => item.dateKey >= todayKey)
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey) ||
          String(a.note.shiftStart || '').localeCompare(String(b.note.shiftStart || '')))
        .slice(0, 4);

      const displayShifts = upcomingShifts.length > 0
        ? upcomingShifts
        : shifts.slice().sort((a, b) => b.dateKey.localeCompare(a.dateKey)).slice(0, 4);
      if (upcomingShifts.length === 0 && totalBadge && shifts.length > 0) {
        totalBadge.textContent = `${shifts.length} Registrado${shifts.length !== 1 ? 's' : ''}`;
      }
      if (displayShifts.length === 0) {
        container.innerHTML = `
          <div class="text-center py-6 px-4 text-slate-300 text-xs bg-slate-900/50 rounded-2xl border border-slate-800 space-y-3">
            <div class="text-2xl leading-none">🩺</div>
            <p class="font-bold text-slate-100 text-sm">No tienes turnos registrados</p>
            <p class="text-[11px] text-slate-400">Genera tu ciclo rotativo en segundos o agrega un turno individual.</p>
            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button type="button" data-action="openShiftCycleModal" class="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold shadow active:scale-95">+ Generar ciclo 4x4 / 7x7</button>
              <button type="button" data-action="openDirectShiftModal" class="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/40 text-[11px] font-bold active:scale-95">+ Turno suelto</button>
            </div>
          </div>`;
        return;
      }

      container.innerHTML = '';
      displayShifts.forEach(({ dateKey, note }) => {
        const [year, month, day] = dateKey.split('-').map(Number);
        const date = createLocalDate(year, month - 1, day);
        const dateLabel = date.toLocaleDateString('es-ES', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
        const timeLabel = note.shiftStatus
          ? ''
          : (note.shiftStart || note.shiftEnd
            ? `${formatTime(note.shiftStart) || '--:--'} - ${formatTime(note.shiftEnd) || '--:--'}`
            : 'Horario no especificado');
        const card = document.createElement('div');
        card.className = 'bg-[#1e2733] p-3 rounded-xl border border-slate-700/60 shadow-lg flex items-center justify-between gap-3';
        card.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0">
              <i class="fa-solid fa-user-doctor"></i>
            </div>
            <div class="flex flex-col min-w-0">
              <span class="font-extrabold text-sm text-slate-100 truncate">${escapeHtml(note.title || note.text || 'Turno')}</span>
              <span class="text-[11px] text-slate-300 capitalize">${escapeHtml(dateLabel)}</span>
              <span class="text-[11px] text-purple-300 font-semibold">${escapeHtml(note.shiftType || 'Turno')}${timeLabel ? ` · ${escapeHtml(timeLabel)}` : ''}</span>
            </div>
          </div>
          <div class="flex flex-col items-stretch gap-1 shrink-0">
            <button type="button" data-note-id="${escapeHtml(note.id)}" data-date-key="${dateKey}" data-action="editShiftFromAgenda" data-arg-el="1" class="px-2.5 py-1.5 bg-purple-900/60 hover:bg-purple-900/40 text-purple-200 border border-purple-500/50 rounded-lg text-[11px] font-bold transition-all shadow-sm">Editar</button>
            <button type="button" data-note-id="${escapeHtml(note.id)}" data-date-key="${dateKey}" data-action="deleteShiftFromAgenda" data-arg-el="1" class="px-2.5 py-1.5 bg-red-500/20 hover:bg-red-500/25 text-red-300 border border-red-500/40 rounded-lg text-[11px] font-bold transition-all shadow-sm">Eliminar</button>
          </div>`;
        container.appendChild(card);
      });
    }

    function setWeeklyShiftHoursGoal(val) {
      const n = Math.max(1, Math.min(100, Number(val) || 44));
      try { window.OmniStore.set('cal_weekly_hours_goal_v1', String(n)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      renderShiftStatistics();
    }

    function renderShiftStatistics() {
      const overview = document.getElementById('turns-stats-overview');
      const breakdown = document.getElementById('turns-stats-breakdown');
      if (!overview || !breakdown) return;

      const today = new Date();
      const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const allShifts = [];
      Object.entries(dayDataMap).forEach(([dateKey, notes]) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Array.isArray(notes)) return;
        notes.forEach(note => {
          const _spId = typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1';
          if (note && note.isShift && ((note.shiftProfileId || 'sp_1') === _spId)) allShifts.push({ dateKey, note });
        });
      });

      const periodTitle = document.getElementById('turns-stats-period-title');
      const periodNav = document.getElementById('turns-stats-nav');
      if (turnsStatsMode === 'month') {
        periodTitle.textContent = `${monthNames[turnsStatsDate.getMonth()]} ${turnsStatsDate.getFullYear()}`;
        periodNav.classList.remove('hidden');
      } else if (turnsStatsMode === 'year') {
        periodTitle.textContent = String(turnsStatsDate.getFullYear());
        periodNav.classList.remove('hidden');
      } else {
        periodTitle.textContent = 'Histórico completo';
        periodNav.classList.add('hidden');
      }

      let shifts = allShifts.filter(({ dateKey }) => {
        if (turnsStatsMode === 'all') return true;
        const [year, month] = dateKey.split('-').map(Number);
        if (turnsStatsMode === 'year') return year === turnsStatsDate.getFullYear();
        return year === turnsStatsDate.getFullYear() && month - 1 === turnsStatsDate.getMonth();
      });

      if (shifts.length === 0 && allShifts.length > 0 && !window._manualTurnsStatsNav) {
        const sortedDates = allShifts.map(s => s.dateKey).sort();
        const latestKey = sortedDates[sortedDates.length - 1];
        const [ly, lm] = latestKey.split('-').map(Number);
        if (ly && lm) {
          turnsStatsDate = createLocalDate(ly, lm - 1, 1);
          if (turnsStatsMode === 'month') {
            periodTitle.textContent = `${monthNames[turnsStatsDate.getMonth()]} ${turnsStatsDate.getFullYear()}`;
          } else if (turnsStatsMode === 'year') {
            periodTitle.textContent = String(turnsStatsDate.getFullYear());
          }
          shifts = allShifts.filter(({ dateKey }) => {
            if (turnsStatsMode === 'all') return true;
            const [year, month] = dateKey.split('-').map(Number);
            if (turnsStatsMode === 'year') return year === turnsStatsDate.getFullYear();
            return year === turnsStatsDate.getFullYear() && month - 1 === turnsStatsDate.getMonth();
          });
        }
      }

      if (selectedShiftStatsName !== null && !shifts.some(({ note }) => String(note.title || note.text || 'Turno').trim() === selectedShiftStatsName)) {
        selectedShiftStatsName = null;
      }

      const selectedShifts = selectedShiftStatsName === null
        ? shifts
        : shifts.filter(({ note }) => String(note.title || note.text || 'Turno').trim() === selectedShiftStatsName);
      const selectedShiftColorSource = selectedShiftStatsName === null
        ? null
        : allShifts.find(({ note }) => String(note.title || note.text || 'Turno').trim() === selectedShiftStatsName);
      const selectedShiftColor = getValidBirthdayColor(
        selectedShiftColorSource && selectedShiftColorSource.note.color,
        appTheme === 'light' ? '#1E293B' : '#CBD5E1'
      );
      const upcomingCount = selectedShifts.filter(item => item.dateKey >= todayKey).length;
      const totalMinutes = selectedShifts.reduce((total, { note }) =>
        total + (Number(note.hours) || 0) * 60 + (Number(note.mins) || 0), 0);
      const totalHours = Math.floor(totalMinutes / 60);
      const remainingMinutes = totalMinutes % 60;
      const weeklyGoalHours = Math.max(1, Number(window.OmniStore.get('cal_weekly_hours_goal_v1') || 44) || 44);
      const nowD = new Date();
      const dayOfWk = (nowD.getDay() + 6) % 7; // Lunes = 0
      const wkStart = createLocalDate(nowD.getFullYear(), nowD.getMonth(), nowD.getDate() - dayOfWk);
      const wkEnd = createLocalDate(wkStart.getFullYear(), wkStart.getMonth(), wkStart.getDate() + 6);
      const wkStartKey = formatDateKey(wkStart.getFullYear(), wkStart.getMonth(), wkStart.getDate());
      const wkEndKey = formatDateKey(wkEnd.getFullYear(), wkEnd.getMonth(), wkEnd.getDate());
      const wkMins = allShifts
        .filter(({ dateKey, note }) => dateKey >= wkStartKey && dateKey <= wkEndKey && (selectedShiftStatsName === null || String(note.title || note.text || 'Turno').trim() === selectedShiftStatsName))
        .reduce((acc, { note }) => acc + (Number(note.hours) || 0) * 60 + (Number(note.mins) || 0), 0);
      const wkGoalMins = weeklyGoalHours * 60;
      const wkPct = Math.min(100, Math.round((wkMins / wkGoalMins) * 100));
      const wkH = Math.floor(wkMins / 60);
      const wkM = wkMins % 60;
      const diffMins = wkGoalMins - wkMins;
      const wkStatusText = diffMins <= 0
        ? `Meta cumplida (+${Math.floor(Math.abs(diffMins) / 60)}h ${Math.abs(diffMins) % 60}m extra)`
        : `Faltan ${Math.floor(diffMins / 60)}h ${diffMins % 60}m para completar`;
      const wkBarColor = diffMins <= 0 ? 'bg-emerald-400' : 'bg-sky-400';
      const wkGoalOptions = [20, 30, 36, 40, 42, 44, 45, 48].map(h =>
        `<option value="${h}" ${h === weeklyGoalHours ? 'selected' : ''}>${h}h / sem</option>`
      ).join('');

      overview.innerHTML = `
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[11px] text-slate-400 font-semibold">Turnos registrados</span>
          <strong class="block text-xl text-purple-300 font-black">${selectedShifts.length}</strong>
        </div>
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[11px] text-slate-400 font-semibold">Horas acumuladas</span>
          <strong class="block text-xl text-teal-300 font-black">${totalHours}h ${remainingMinutes}m</strong>
        </div>
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[11px] text-slate-400 font-semibold">Próximos</span>
          <strong class="block text-xl text-amber-300 font-black">${upcomingCount}</strong>
        </div>
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[11px] text-slate-400 font-semibold">Turno seleccionado</span>
          <strong class="block text-xl font-black truncate" style="color:${selectedShiftColor}">${escapeHtml(selectedShiftStatsName || 'Todos')}</strong>
        </div>
        <div class="col-span-2 bg-[#1e2733] p-3 rounded-xl border border-slate-700/60 flex items-center justify-between gap-2">
          <span class="text-[11px] text-slate-400 font-semibold">Horas de esta semana (${wkStart.getDate()}/${wkStart.getMonth() + 1} - ${wkEnd.getDate()}/${wkEnd.getMonth() + 1})</span>
          <strong class="text-base text-sky-300 font-black">${wkH}h ${wkM}m</strong>
        </div>`;

      const shiftsByType = new Map();
      shifts.forEach(item => {
        const { note } = item;
        const name = String(note.title || note.text || 'Turno').trim() || 'Turno';
        const stats = shiftsByType.get(name) || { count: 0, minutes: 0, items: [] };
        stats.count += 1;
        const minutes = (Number(note.hours) || 0) * 60 + (Number(note.mins) || 0);
        stats.minutes += minutes;
        stats.items.push({ ...item, minutes });
        shiftsByType.set(name, stats);
      });

      if (shiftsByType.size === 0) {
        breakdown.innerHTML = '<p class="text-center py-3 text-slate-500 text-xs italic">Aún no hay estadísticas para mostrar.</p>';
        return;
      }

      breakdown.innerHTML = Array.from(shiftsByType.entries())
        .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
        .map(([type, stats]) => {
          const hours = Math.floor(stats.minutes / 60);
          const minutes = stats.minutes % 60;
          const expanded = expandedShiftTypes.has(type);
          const itemsHTML = stats.items
            .sort((a, b) => a.dateKey.localeCompare(b.dateKey) ||
              String(a.note.shiftStart || '').localeCompare(String(b.note.shiftStart || '')))
            .map(({ dateKey, note, minutes: itemMinutes }) => {
              const [year, month, day] = dateKey.split('-').map(Number);
              const date = createLocalDate(year, month - 1, day);
              const dateLabel = date.toLocaleDateString('es-ES', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
              const itemHours = Math.floor(itemMinutes / 60);
              const itemRemainingMinutes = itemMinutes % 60;
              const timeLabel = note.shiftStatus
                ? note.shiftType
                : (note.shiftStart || note.shiftEnd
                  ? `${formatTime(note.shiftStart) || '--:--'} - ${formatTime(note.shiftEnd) || '--:--'}`
                  : 'Horario no especificado');
              return `<div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                <div class="min-w-0">
                  <span class="block text-[11px] font-semibold text-slate-200 truncate">${escapeHtml(note.title || note.text || 'Turno')}</span>
                  <span class="block text-[11px] text-slate-400 capitalize">${escapeHtml(dateLabel)} · ${escapeHtml(timeLabel)}</span>
                </div>
                <span class="text-[11px] text-teal-300 whitespace-nowrap">${itemHours}h ${itemRemainingMinutes}m</span>
              </div>`;
            }).join('');
          const isSelected = selectedShiftStatsName === type;
          const shiftNameColor = getValidBirthdayColor(stats.items[0] && stats.items[0].note.color, appTheme === 'light' ? '#0F172A' : '#E2E8F0');
          return `<div class="rounded-lg bg-slate-900 border ${isSelected ? 'border-purple-400/70' : 'border-slate-800'} overflow-hidden">
            <div class="flex items-center gap-2">
              <button type="button" data-shift-type="${escapeHtml(type)}" aria-pressed="${isSelected}" data-action="selectShiftStatisticsName" data-arg-dataset="shiftType" class="flex-1 min-w-0 flex items-center justify-between gap-3 p-2.5 text-left hover:bg-slate-800/70 transition-colors">
                <span class="text-xs font-bold truncate" style="color:${shiftNameColor}">${escapeHtml(type)}</span>
                <span class="text-[11px] text-slate-400 whitespace-nowrap">${stats.count} turno${stats.count !== 1 ? 's' : ''} · ${hours}h ${minutes}m</span>
              </button>
              <button type="button" data-shift-type="${escapeHtml(type)}" aria-label="${expanded ? 'Ocultar' : 'Mostrar'} fechas de ${escapeHtml(type)}" aria-expanded="${expanded}" data-action="toggleShiftStatisticsGroup" data-arg-dataset="shiftType" class="px-3 py-2.5 text-slate-400 hover:text-white transition-colors">
                <i class="fa-solid fa-chevron-right text-[11px] transition-transform ${expanded ? 'rotate-90' : ''}"></i>
              </button>
            </div>
            <div class="${expanded ? 'block' : 'hidden'} border-t border-slate-800 p-2 space-y-1.5">${itemsHTML}</div>
          </div>`;
        }).join('');
    }

    function toggleShiftStatisticsGroup(type) {
      if (expandedShiftTypes.has(type)) expandedShiftTypes.delete(type);
      else expandedShiftTypes.add(type);
      renderShiftStatistics();
    }

    function selectShiftStatisticsName(type) {
      selectedShiftStatsName = selectedShiftStatsName === type ? null : type;
      renderShiftStatistics();
    }

    function openDirectShiftModal() {
      selectedDate = new Date();
      openDayDetailModal();
      showCreateShiftFormInModal();
    }

    window.applyQuickShiftCyclePreset = function (presetId, mode) {
      if (typeof requirePremium === 'function' && !requirePremium('turns')) return;
      if (typeof window.hasCreatedShiftProfile === 'function' && !window.hasCreatedShiftProfile()) {
        if (typeof showToast === 'function') showToast('Crea tu perfil primero', 'Configura tu perfil de Turnos antes de generar un ciclo.', 'fa-circle-info', 'text-purple-300');
        if (typeof openMasterProfileModal === 'function') openMasterProfileModal(false); else if (typeof openShiftProfileModal === 'function') openShiftProfileModal(true);
        return;
      }
      const spId = typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1';
      const presets = {
        '4to': {
          name: '4° Turno (L-N-L-L)',
          days: 28,
          pattern: [
            { kind: 'shift', title: 'Turno Largo', abbrev: 'L', shiftType: 'Largo', start: '08:00', end: '20:00', color: '#8B5CF6' },
            { kind: 'shift', title: 'Turno Noche', abbrev: 'N', shiftType: 'Noche', start: '20:00', end: '08:00', color: '#6366F1' },
            { kind: 'off', title: 'Día Libre', abbrev: 'L', color: '#64748B' },
            { kind: 'off', title: 'Día Libre', abbrev: 'L', color: '#64748B' }
          ]
        },
        '3ro': {
          name: '3° Turno (M-T-N-L)',
          days: 28,
          pattern: [
            { kind: 'shift', title: 'Turno Mañana', abbrev: 'M', shiftType: 'Mañana', start: '08:00', end: '16:00', color: '#38BDF8' },
            { kind: 'shift', title: 'Turno Tarde', abbrev: 'T', shiftType: 'Tarde', start: '16:00', end: '00:00', color: '#F59E0B' },
            { kind: 'shift', title: 'Turno Noche', abbrev: 'N', shiftType: 'Noche', start: '00:00', end: '08:00', color: '#6366F1' },
            { kind: 'off', title: 'Día Libre', abbrev: 'L', color: '#64748B' }
          ]
        },
        '4x4': {
          name: 'Ciclo 4x4',
          days: 32,
          pattern: [
            { kind: 'shift', title: 'Turno Día', abbrev: 'D', shiftType: 'Día', start: '08:00', end: '20:00', color: '#14B8A6' },
            { kind: 'shift', title: 'Turno Día', abbrev: 'D', shiftType: 'Día', start: '08:00', end: '20:00', color: '#14B8A6' },
            { kind: 'shift', title: 'Turno Día', abbrev: 'D', shiftType: 'Día', start: '08:00', end: '20:00', color: '#14B8A6' },
            { kind: 'shift', title: 'Turno Día', abbrev: 'D', shiftType: 'Día', start: '08:00', end: '20:00', color: '#14B8A6' },
            { kind: 'off', title: 'Día Libre', abbrev: 'L', color: '#64748B' },
            { kind: 'off', title: 'Día Libre', abbrev: 'L', color: '#64748B' },
            { kind: 'off', title: 'Día Libre', abbrev: 'L', color: '#64748B' },
            { kind: 'off', title: 'Día Libre', abbrev: 'L', color: '#64748B' }
          ]
        }
      };
      const cfg = presets[presetId];
      if (!cfg) return;
      const base = new Date();
      base.setHours(0, 0, 0, 0);
      let conflicts = 0;
      for (let i = 0; i < cfg.days; i++) {
        const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
        const key = formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
        if (Array.isArray(dayDataMap[key]) && dayDataMap[key].some(n => n && (n.isShift || n.isDayOff) && (n.shiftProfileId || 'sp_1') === spId)) conflicts++;
      }
      const banner = document.getElementById('turns-cycle-conflict-banner');
      if (conflicts > 0 && !mode && banner) {
        banner.innerHTML = `
          <span>⚠️ Hay ${conflicts} día(s) con turnos en este rango.</span>
          <div class="flex items-center gap-1.5">
            <button type="button" data-action="applyQuickShiftCyclePreset" data-args="${escapeHtml(JSON.stringify([presetId, 'empty']))}" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 text-[11px] font-bold">Solo vacíos</button>
            <button type="button" data-action="applyQuickShiftCyclePreset" data-args="${escapeHtml(JSON.stringify([presetId, 'replace']))}" class="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black">Reemplazar</button>
            <button type="button" data-action="hideElById" data-arg="turns-cycle-conflict-banner" class="px-1.5 py-1 text-slate-400 hover:text-white text-[11px]">✕</button>
          </div>`;
        banner.classList.remove('hidden');
        return;
      }
      if (banner) banner.classList.add('hidden');
      const groupId = 'cycle_' + Date.now();
      let created = 0;
      for (let i = 0; i < cfg.days; i++) {
        const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
        const key = formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
        const step = cfg.pattern[i % cfg.pattern.length];
        if (!Array.isArray(dayDataMap[key])) dayDataMap[key] = [];
        if (mode === 'replace') {
          dayDataMap[key] = dayDataMap[key].filter(n => !(n && (n.isShift || n.isDayOff) && (n.shiftProfileId || 'sp_1') === spId));
        } else if (dayDataMap[key].some(n => n && (n.isShift || n.isDayOff) && (n.shiftProfileId || 'sp_1') === spId)) {
          continue;
        }
        if (step.kind === 'off') {
          dayDataMap[key].push({
            id: 'note_' + Date.now() + '_' + i + '_' + Math.random().toString(36).slice(2, 6),
            title: step.title, text: step.title, abbrev: step.abbrev, color: step.color,
            isShift: true, isDayOff: true, isDayMarker: true, markerType: 'dayOff', shiftStatus: 'dayOff',
            shiftProfileId: spId, repeatGroupId: groupId
          });
        } else {
          dayDataMap[key].push({
            id: 'note_' + Date.now() + '_' + i + '_' + Math.random().toString(36).slice(2, 6),
            title: step.title, text: step.title, abbrev: step.abbrev, color: step.color,
            isShift: true, shiftType: step.shiftType, shiftStart: step.start, shiftEnd: step.end, shiftStatus: 'regular',
            shiftProfileId: spId, repeatGroupId: groupId
          });
        }
        created++;
      }
      persistData();
      renderTurnsView();
      renderMonthCalendar();
      if (typeof showToast === 'function') {
        showToast(cfg.name, created > 0 ? `Se generaron ${created} días desde hoy.` : 'Los próximos días ya tenían turnos asignados.', 'fa-calendar-check', 'text-purple-300');
      }
    };

    async function openDirectNoteModal() {
      selectedDate = new Date();
      await openDayDetailModal();
      showCreateFormInModal();
    }

    async function editShiftFromAgenda(button) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('day-detail-modal');
      const note = getNoteById(button.dataset.noteId);
      const parts = button.dataset.dateKey.split('-').map(Number);
      if (!note || !note.isShift || parts.length !== 3 || parts.some(part => !Number.isInteger(part))) {
        showToast('No se pudo abrir', 'No se encontró el turno para editar.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }
      selectedDate = createLocalDate(parts[0], parts[1] - 1, parts[2]);

      // Configurar el modal directamente sin mostrar la lista primero
      const d = selectedDate.getDate();
      const m = selectedDate.getMonth() + 1;
      const yStr = String(selectedDate.getFullYear()).slice(-2);
      document.getElementById('modal-date-format').textContent = `${d}/${m}/${yStr}`;

      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const existingNotes = dayDataMap[key];
      currentModalNotes = existingNotes && Array.isArray(existingNotes) ? JSON.parse(JSON.stringify(existingNotes)) : [];

      const modal = document.getElementById('day-detail-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');

      showCreateFormInModal(note);
    }

    async function deleteShiftFromAgenda(button) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('delete-confirm-modal');
      const note = getNoteById(button.dataset.noteId);
      const parts = button.dataset.dateKey.split('-').map(Number);
      if (!note || !note.isShift || parts.length !== 3 || parts.some(part => !Number.isInteger(part))) {
        showToast('No se pudo eliminar', 'No se encontró el turno seleccionado.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      selectedDate = createLocalDate(parts[0], parts[1] - 1, parts[2]);
      noteIdPendingDelete = note.id;
      if (isRepeatedNoteSeries(note)) {
        document.getElementById('delete-confirm-modal').classList.remove('hidden');
        document.getElementById('delete-confirm-modal').classList.add('flex');
      } else {
        confirmDeleteAction('single');
      }
    }

    function renderBirthdaysView() {
      const _totB = document.getElementById('birthdays-total-badge');
      if (_totB) _totB.classList.toggle('hidden', birthdayFilterTab === 'upcoming');
      const container = document.getElementById('birthdays-list-container');
      if (!container) return;
      container.innerHTML = '';
      if (birthdayFilterTab === 'anniversaries') {
        renderAnniversaryHistory(container);
        return;
      }

      const bdaysMap = new Map();
      Object.keys(dayDataMap).forEach(key => {
        const parts = key.split('-').map(Number);
        const itemDate = new Date(parts[0], parts[1] - 1, parts[2]);

        if (Array.isArray(dayDataMap[key])) {
          dayDataMap[key].forEach(n => {
            if (n.isBirthday && !n.birthdayOwnerId) {
              const uniqueTitle = (n.title || n.text || '').trim().toLowerCase();
              if (!bdaysMap.has(uniqueTitle)) {
                bdaysMap.set(uniqueTitle, { date: itemDate, key: key, note: n });
              }
            }
          });
        }
      });

      const bdays = Array.from(bdaysMap.values());
      document.getElementById('birthdays-total-badge').textContent = `${bdays.length} Registrado${bdays.length !== 1 ? 's' : ''}`;

      if (bdays.length === 0) {
        container.innerHTML = `
          <div class="text-center py-8 text-slate-500 text-xs italic bg-slate-900/50 rounded-xl border border-slate-800">
            No hay cumpleaños registrados aún.
          </div>
        `;
        return;
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const currentYear = today.getFullYear();

      const processedBdays = bdays.map(item => {
        const d = item.date.getDate();
        const m = item.date.getMonth();
        const birthYear = item.note.birthYear ? parseInt(item.note.birthYear) : null;
        const birthDate = item.note.birthDate || (birthYear
          ? `${birthYear}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
          : null);
        const maxDayInCurrentYear = new Date(currentYear, m + 1, 0).getDate();
        const validDay = Math.min(d, maxDayInCurrentYear);

        let nextBday = new Date(currentYear, m, validDay, 0, 0, 0, 0);
        if (nextBday < today) {
          const maxDayInNextYear = new Date(currentYear + 1, m + 1, 0).getDate();
          nextBday = new Date(currentYear + 1, m, Math.min(d, maxDayInNextYear), 0, 0, 0, 0);
        }

        const diffTime = nextBday.getTime() - today.getTime();
        const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let ageToTurn = null;
        if (birthYear) {
          ageToTurn = nextBday.getFullYear() - birthYear;
        }

        return {
          ...item,
          day: d,
          month: m + 1,
          birthYear: birthYear,
          nextBdayDate: nextBday,
          daysLeft: daysLeft,
          ageToTurn: ageToTurn
        };
      });

      processedBdays.sort((a, b) => Number(!!b.note.isFavorite) - Number(!!a.note.isFavorite) || a.daysLeft - b.daysLeft);

      processedBdays.forEach(item => {
        const card = document.createElement('div');
        card.className = 'bg-gradient-to-br from-[#1e2733] to-[#161f2b] p-3.5 rounded-2xl border border-slate-700/70 shadow-lg flex items-center justify-between gap-2.5 cursor-pointer hover:border-amber-500/60 transition-all active:scale-[0.99] touch-manipulation';
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `Ver detalle de ${item.note.title || item.note.text}`);
        card.dataset.noteId = item.note.id;
        card.dataset.dateKey = item.key;
        window.otSetClick(card, () => showBirthdayDetails(card));
        card.onkeydown = (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            showBirthdayDetails(card);
          }
        };

        const nextDay = item.nextBdayDate.getDate();
        const nextMonth = item.nextBdayDate.getMonth() + 1;
        const nextYear = item.nextBdayDate.getFullYear();
        const nextBdayStr = `${nextDay}/${nextMonth}/${nextYear}`;

        let daysBadgeHTML = '';
        if (item.daysLeft === 0) {
          daysBadgeHTML = '<span class="text-[11px] font-black px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm animate-pulse flex items-center gap-1"><i class="fa-solid fa-cake-candles"></i> ¡Es Hoy! 🎉</span>';
        } else if (item.daysLeft <= 7) {
          daysBadgeHTML = `<span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1"><i class="fa-solid fa-hourglass-half text-[11px]"></i> Faltan ${item.daysLeft} d</span>`;
        } else {
          daysBadgeHTML = `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-800/90 text-slate-300 border border-slate-700 flex items-center gap-1"><i class="fa-regular fa-calendar text-[11px]"></i> Faltan ${item.daysLeft} d</span>`;
        }

        const dateAndAgeHTML = `
          <div class="flex flex-wrap items-center gap-1.5 mt-1">
            <span class="text-[11px] text-amber-200/90 font-medium flex items-center gap-1">
              <i class="fa-regular fa-clock text-[11px] text-amber-400"></i> ${nextBdayStr}
            </span>
            ${item.ageToTurn !== null ? `<span class="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30">${item.ageToTurn} años</span>` : ''}
            ${daysBadgeHTML}
          </div>
        `;

        card.innerHTML = `
          <div class="flex items-center gap-2.5 min-w-0 flex-1">
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" data-stop-prop="1" data-action="toggleEventFavorite" data-arg-dataset="noteId" aria-label="${item.note.isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}" title="${item.note.isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}" class="w-9 h-9 shrink-0 rounded-xl bg-slate-800/90 hover:bg-slate-700 ${item.note.isFavorite ? 'text-amber-400 border-amber-500/50 bg-amber-500/10' : 'text-slate-400 border-slate-700'} border transition-all flex items-center justify-center shadow-inner active:scale-95">
              <i class="${item.note.isFavorite ? 'fa-solid text-base' : 'fa-regular text-sm'} fa-star"></i>
            </button>
            <div class="flex flex-col min-w-0 flex-1">
              <div class="flex items-center gap-1.5">
                <span class="font-black text-sm text-slate-100 truncate">${escapeHtml(item.note.title || item.note.text)}</span>
                ${item.note.isFavorite ? '<i class="fa-solid fa-heart text-[11px] text-rose-400"></i>' : ''}
              </div>
              ${item.note.description ? `<p class="text-xs text-slate-400 truncate mt-0.5">${escapeHtml(item.note.description)}</p>` : ''}
              ${dateAndAgeHTML}
            </div>
          </div>
          <div class="flex flex-col items-stretch gap-1.5 shrink-0">
            <a href="https://wa.me/?text=${encodeURIComponent('¡Feliz cumpleaños ' + (item.note.title || item.note.text || '') + '! 🎂🎉 Te deseo un gran día.')}" target="_blank" rel="noopener noreferrer" data-stop-prop="1" data-action="noop" class="px-2.5 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/40 rounded-xl text-[11px] font-bold transition-all active:scale-95 flex items-center justify-center gap-1" title="Enviar saludo por WhatsApp">
              <i class="fa-brands fa-whatsapp text-[11px]"></i> <span>Saludar</span>
            </a>
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" data-date-key="${item.key}" data-stop-prop="1" data-action="editBirthdayFromList" data-arg-el="1" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-xl text-[11px] font-bold transition-all active:scale-95 flex items-center justify-center gap-1">
              <i class="fa-solid fa-pen text-[11px]"></i> <span>Editar</span>
            </button>
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" data-date-key="${item.key}" data-stop-prop="1" data-action="deleteEventFromList" data-arg-el="1" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-red-400 border border-slate-700 rounded-xl text-[11px] font-bold transition-all active:scale-95 flex items-center justify-center gap-1">
              <i class="fa-solid fa-trash-can text-[11px]"></i> <span>Borrar</span>
            </button>
          </div>
        `;
        container.appendChild(card);
      });
    }

    function renderAnniversaryHistory(container) {
      const anniversariesById = new Map();
      Object.entries(dayDataMap).forEach(([key, notes]) => {
        if (!Array.isArray(notes)) return;
        notes.forEach(note => {
          const eventTypes = Array.isArray(note.eventTypes) ? note.eventTypes : [];
          if (!eventTypes.includes('anniversary') && !note.anniversaryDate) return;

          if (note.birthdayOwnerId) return;
          const anniversaryDate = note.anniversaryDate || key;
          const originalKey = /^\d{4}-\d{2}-\d{2}$/.test(anniversaryDate) ? anniversaryDate : key;
          const historyId = note.repeatGroupId || note.id;
          if (!anniversariesById.has(historyId)) {
            anniversariesById.set(historyId, { key: originalKey, note, anniversaryDate });
          }
        });
      });

      const anniversaries = Array.from(anniversariesById.values())
        .sort((a, b) => Number(!!b.note.isFavorite) - Number(!!a.note.isFavorite) || b.anniversaryDate.localeCompare(a.anniversaryDate));
      document.getElementById('birthdays-total-badge').textContent = `${anniversaries.length} Aniversario${anniversaries.length !== 1 ? 's' : ''}`;

      if (anniversaries.length === 0) {
        container.innerHTML = `
          <div class="text-center py-8 text-slate-500 text-xs italic bg-slate-900/50 rounded-xl border border-slate-800">
            Aún no hay aniversarios ingresados.
          </div>
        `;
        return;
      }

      anniversaries.forEach(item => {
        const [year, month, day] = item.anniversaryDate.split('-').map(Number);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const nextDateForYear = targetYear => {
          const lastDayOfMonth = new Date(targetYear, month, 0).getDate();
          return new Date(targetYear, month - 1, Math.min(day, lastDayOfMonth));
        };
        let nextAnniversaryDate = nextDateForYear(today.getFullYear());
        if (nextAnniversaryDate < today) nextAnniversaryDate = nextDateForYear(today.getFullYear() + 1);
        const daysUntilAnniversary = Math.round(
          (Date.UTC(nextAnniversaryDate.getFullYear(), nextAnniversaryDate.getMonth(), nextAnniversaryDate.getDate()) -
            Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000
        );
        const nextAnniversaryLabel = `${nextAnniversaryDate.getDate()}/${nextAnniversaryDate.getMonth() + 1}/${nextAnniversaryDate.getFullYear()}`;
        const anniversaryCountLabel = nextAnniversaryDate.getFullYear() - year;
        const daysBadgeText = daysUntilAnniversary === 0
          ? '¡Es Hoy! 🎉'
          : daysUntilAnniversary === 1
            ? 'Falta 1 día'
            : `Faltan ${daysUntilAnniversary} días`;
        const card = document.createElement('div');
        card.className = 'bg-[#1e2733] p-3 rounded-xl border border-slate-700/60 shadow-lg flex items-center justify-between gap-3 cursor-pointer hover:border-amber-500/50 transition-colors';
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `Ver detalle de ${item.note.title || item.note.text}`);
        card.dataset.noteId = item.note.id;
        card.dataset.dateKey = item.key;
        window.otSetClick(card, () => showBirthdayDetails(card));
        card.onkeydown = (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            showBirthdayDetails(card);
          }
        };

        card.innerHTML = `
          <div class="flex items-center gap-2.5 min-w-0 flex-1">
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" data-stop-prop="1" data-action="toggleEventFavorite" data-arg-dataset="noteId" aria-label="${item.note.isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}" title="${item.note.isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}" class="w-8 h-8 shrink-0 rounded-lg bg-slate-800 hover:bg-slate-700 ${item.note.isFavorite ? 'text-amber-300' : 'text-slate-400'} border border-slate-700 transition-all">
              <i class="${item.note.isFavorite ? 'fa-solid' : 'fa-regular'} fa-star"></i>
            </button>
            <div class="flex flex-col min-w-0 flex-1">
              <span class="font-extrabold text-sm text-slate-100 truncate">${escapeHtml(item.note.title || item.note.text)}</span>
              <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
                <span class="text-[11px] text-amber-300 font-semibold">Próximo: ${nextAnniversaryLabel}</span>
                <span class="text-[11px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">(Cumplirá ${anniversaryCountLabel} años de aniversario)</span>
                <span class="text-[11px] font-bold px-1.5 py-0.2 rounded ${daysUntilAnniversary === 0 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-pulse' : 'bg-slate-800 text-teal-400 border border-slate-700'}">${daysBadgeText}</span>
              </div>
            </div>
          </div>
          <div class="flex flex-col items-stretch gap-1 shrink-0">
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" data-date-key="${item.key}" data-stop-prop="1" data-action="editAnniversaryFromList" data-arg-el="1" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-lg text-[11px] font-bold transition-all active:scale-95">
              Editar
            </button>
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" data-date-key="${item.key}" data-stop-prop="1" data-action="deleteEventFromList" data-arg-el="1" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-red-300 border border-slate-700 rounded-lg text-[11px] font-bold transition-all active:scale-95">
              Eliminar
            </button>
          </div>
        `;
        container.appendChild(card);
      });
    }

    function toggleEventFavorite(noteId) {
      const selectedNote = getNoteById(noteId);
      if (!selectedNote) {
        showToast('No se pudo actualizar', 'No se encontró el evento seleccionado.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const nextFavoriteState = !selectedNote.isFavorite;
      const relatedNotes = [];
      Object.values(dayDataMap).forEach(notes => {
        if (!Array.isArray(notes)) return;
        notes.forEach(note => {
          const sameRepeatGroup = selectedNote.repeatGroupId && note.repeatGroupId === selectedNote.repeatGroupId;
          const sameBirthday = selectedNote.isBirthday
            ? note.id === selectedNote.id || note.birthdayOwnerId === selectedNote.id
            : false;
          if (sameRepeatGroup || sameBirthday || note.id === selectedNote.id) {
            relatedNotes.push({ note, previousState: note.isFavorite });
            note.isFavorite = nextFavoriteState;
          }
        });
      });

      if (!saveToLocalStorage()) {
        relatedNotes.forEach(({ note, previousState }) => {
          if (previousState === undefined) delete note.isFavorite;
          else note.isFavorite = previousState;
        });
        return;
      }

      renderBirthdaysView();
    }

    async function editBirthdayFromList(button) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('day-detail-modal');
      const note = getNoteById(button.dataset.noteId);
      const parts = button.dataset.dateKey.split('-').map(Number);
      if (!note || !note.isBirthday || note.birthdayOwnerId || parts.length !== 3 || parts.some(part => !Number.isInteger(part))) {
        showToast('No se pudo abrir', 'No se encontró el cumpleaños para editar.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      selectedDate = new Date(parts[0], parts[1] - 1, parts[2]);

      // Configurar el modal directamente sin mostrar la lista primero
      const d = selectedDate.getDate();
      const m = selectedDate.getMonth() + 1;
      const yStr = String(selectedDate.getFullYear()).slice(-2);
      document.getElementById('modal-date-format').textContent = `${d}/${m}/${yStr}`;

      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const existingNotes = dayDataMap[key];
      currentModalNotes = existingNotes && Array.isArray(existingNotes) ? JSON.parse(JSON.stringify(existingNotes)) : [];

      const modal = document.getElementById('day-detail-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');

      showCreateFormInModal(note);
    }

    function deleteEventFromList(button) {
      const note = getNoteById(button.dataset.noteId);
      const parts = String(button.dataset.dateKey || '').split('-').map(Number);
      if (!note || parts.length !== 3 || parts.some(part => !Number.isInteger(part))) {
        showToast('No se pudo eliminar', 'No se encontró el evento seleccionado.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }
      selectedDate = createLocalDate(parts[0], parts[1] - 1, parts[2]);
      noteIdPendingDelete = note.id;
      confirmDeleteAction('all');
    }

    async function editAnniversaryFromList(button) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('day-detail-modal');
      const note = getNoteById(button.dataset.noteId);
      const parts = button.dataset.dateKey.split('-').map(Number);
      if (!note || parts.length !== 3 || parts.some(part => !Number.isInteger(part))) {
        showToast('No se pudo abrir', 'No se encontró el aniversario para editar.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      selectedDate = new Date(parts[0], parts[1] - 1, parts[2]);

      // Configurar el modal directamente sin mostrar la lista primero
      const d = selectedDate.getDate();
      const m = selectedDate.getMonth() + 1;
      const yStr = String(selectedDate.getFullYear()).slice(-2);
      document.getElementById('modal-date-format').textContent = `${d}/${m}/${yStr}`;

      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const existingNotes = dayDataMap[key];
      currentModalNotes = existingNotes && Array.isArray(existingNotes) ? JSON.parse(JSON.stringify(existingNotes)) : [];

      const modal = document.getElementById('day-detail-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');

      showCreateFormInModal(note);
    }

    async function showBirthdayDetails(target) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('birthday-detail-modal');
      const noteId = typeof target === 'string' ? target : (target && target.dataset && target.dataset.noteId);
      const note = getNoteById(noteId);
      const eventTypes = note && Array.isArray(note.eventTypes) ? note.eventTypes : [];
      const isAnniversary = !!note && (eventTypes.includes('anniversary') || !!note.anniversaryDate);
      if (!note || (!note.isBirthday && !isAnniversary) || note.birthdayOwnerId) {
        showToast('No se pudo abrir', 'No se encontró el registro del evento.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const dateKey = (target && target.dataset && target.dataset.dateKey) || note.anniversaryDate || note.birthDate;
      const [year, month, day] = (dateKey || '').split('-').map(Number);
      const eventDateValue = isAnniversary
        ? (note.anniversaryDate || `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`)
        : (note.birthDate || `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
      const counters = calculateBirthdayCounters(eventDateValue);
      const milestones = getNextBirthdayMilestones(eventDateValue);
      const eventDate = new Date(`${eventDateValue}T00:00:00`);
      if (!counters || !milestones || Number.isNaN(eventDate.getTime())) {
        showToast('Fecha no válida', 'No se pudieron calcular los contadores de este evento.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const selectedUnits = ['days', 'weeks', 'months'];
      const eventLabel = isAnniversary ? 'aniversario' : 'cumple';
      const fallbackColors = { day: '#F59E0B', week: '#38BDF8', month: '#10B981' };
      const counterColor = key => getValidBirthdayColor(note.bdayColors && note.bdayColors[key], fallbackColors[key]);
      const formatMilestoneDate = date => date.toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      const daysHTML = selectedUnits.includes('days')
        ? `<div class="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/80">
            <div class="flex items-center gap-2.5">
              <span class="w-9 h-9 rounded-lg flex items-center justify-center" style="background:${counterColor('day')}22;color:${counterColor('day')}"><i class="fa-solid fa-calendar-day"></i></span>
              <span class="text-xs font-semibold text-slate-300">Días transcurridos</span>
            </div>
            <strong class="text-lg font-black tabular-nums" style="color:${counterColor('day')}">${counters.days.toLocaleString('es-ES')}</strong>
          </div>`
        : '';
      const weeksHTML = selectedUnits.includes('weeks')
        ? `<div class="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/80">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <span class="w-9 h-9 rounded-lg flex items-center justify-center" style="background:${counterColor('week')}22;color:${counterColor('week')}"><i class="fa-solid fa-calendar-week"></i></span>
                <span class="text-xs font-semibold text-slate-300">Semanas cumplidas</span>
              </div>
              <strong class="text-lg font-black tabular-nums" style="color:${counterColor('week')}">${counters.weeks.toLocaleString('es-ES')}</strong>
            </div>
            <div class="mt-3 pt-2.5 border-t border-slate-700/70 flex items-start gap-2">
              <i class="fa-solid fa-flag-checkered mt-0.5 text-[11px]" style="color:${counterColor('week')}"></i>
              <p class="text-[11px] leading-relaxed text-slate-400">Próximo ${eventLabel} semanal: <strong class="text-slate-200">${milestones.nextWeekNumber.toLocaleString('es-ES')} semanas</strong><br><span class="text-slate-300">${formatMilestoneDate(milestones.nextWeekDate)}</span> · ${milestones.daysUntilWeek === 0 ? '¡Es hoy!' : `en ${milestones.daysUntilWeek} ${milestones.daysUntilWeek === 1 ? 'día' : 'días'}`}</p>
            </div>
          </div>`
        : '';
      const monthsHTML = selectedUnits.includes('months')
        ? `<div class="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/80">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <span class="w-9 h-9 rounded-lg flex items-center justify-center" style="background:${counterColor('month')}22;color:${counterColor('month')}"><i class="fa-solid fa-calendar"></i></span>
                <span class="text-xs font-semibold text-slate-300">Meses cumplidos</span>
              </div>
              <strong class="text-lg font-black tabular-nums" style="color:${counterColor('month')}">${counters.months.toLocaleString('es-ES')}</strong>
            </div>
            <div class="mt-3 pt-2.5 border-t border-slate-700/70 flex items-start gap-2">
              <i class="fa-solid fa-flag-checkered mt-0.5 text-[11px]" style="color:${counterColor('month')}"></i>
              <p class="text-[11px] leading-relaxed text-slate-400">Próximo ${eventLabel} mensual: <strong class="text-slate-200">${milestones.nextMonthNumber.toLocaleString('es-ES')} meses</strong><br><span class="text-slate-300">${formatMilestoneDate(milestones.nextMonthDate)}</span> · ${milestones.daysUntilMonth === 0 ? '¡Es hoy!' : `en ${milestones.daysUntilMonth} ${milestones.daysUntilMonth === 1 ? 'día' : 'días'}`}</p>
            </div>
          </div>`
        : '';

      document.getElementById('birthday-detail-title').textContent = note.title || note.text || (isAnniversary ? 'Aniversario' : 'Cumpleaños');
      document.getElementById('birthday-detail-birthdate').textContent = `${isAnniversary ? 'Fecha de aniversario' : 'Fecha de nacimiento'}: ${eventDate.toLocaleDateString('es-ES', {day:'numeric', month:'long', year:'numeric'})}`;
      const birthTimeElement = document.getElementById('birthday-detail-birthtime');
      birthTimeElement.textContent = !isAnniversary && note.birthTime ? `Hora de nacimiento: ${formatTime(note.birthTime)}` : '';
      birthTimeElement.classList.toggle('hidden', isAnniversary || !note.birthTime);
      document.getElementById('birthday-detail-icon').className = `fa-solid ${isAnniversary ? 'fa-calendar-day' : 'fa-cake-candles'}`;
      document.getElementById('birthday-detail-counters').innerHTML = `${daysHTML}${weeksHTML}${monthsHTML}`;
      document.getElementById('birthday-detail-modal').classList.remove('hidden');
      document.getElementById('birthday-detail-modal').classList.add('flex');
    }

    function closeBirthdayDetails() {
      const modal = document.getElementById('birthday-detail-modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function openDirectBirthdayModal() {
      selectedDate = new Date();
      openDayDetailModal();
      showCreateBirthdayFormInModal();
    }
