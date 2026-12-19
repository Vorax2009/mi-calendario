// Vistas de calendario (mes/año), utilidades de color/fecha/toast y filtros (dividido de js/01-app-core.js)
    function calculateBirthdayCounters(birthDate, referenceDate = new Date()) {
      const birthParts = String(birthDate || '').split('-').map(Number);
      if (birthParts.length !== 3 || birthParts.some(part => !Number.isInteger(part))) return null;

      const [birthYear, birthMonth, birthDay] = birthParts;
      const birth = new Date(birthYear, birthMonth - 1, birthDay);
      if (birth.getFullYear() !== birthYear || birth.getMonth() !== birthMonth - 1 || birth.getDate() !== birthDay) return null;

      const reference = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
      if (birth > reference) return null;

      const elapsedDays = Math.floor(
        (Date.UTC(reference.getFullYear(), reference.getMonth(), reference.getDate()) -
          Date.UTC(birthYear, birthMonth - 1, birthDay)) / 86400000
      );
      let elapsedMonths = (reference.getFullYear() - birthYear) * 12 + reference.getMonth() - (birthMonth - 1);
      if (addCalendarMonthsClamped(birth, elapsedMonths) > reference) elapsedMonths--;

      return {
        days: elapsedDays,
        weeks: Math.floor(elapsedDays / 7),
        months: Math.max(0, elapsedMonths)
      };
    }

    function addCalendarDays(date, days) {
      const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      result.setDate(result.getDate() + days);
      return result;
    }

    function addCalendarMonthsClamped(date, months) {
      const targetMonth = new Date(date.getFullYear(), date.getMonth() + months, 1);
      const lastDay = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate();
      return new Date(targetMonth.getFullYear(), targetMonth.getMonth(), Math.min(date.getDate(), lastDay));
    }

    function getNextBirthdayMilestones(birthDate, referenceDate = new Date()) {
      const birthParts = String(birthDate || '').split('-').map(Number);
      if (birthParts.length !== 3 || birthParts.some(part => !Number.isInteger(part))) return null;
      const [year, month, day] = birthParts;
      const birth = new Date(year, month - 1, day);
      if (birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day) return null;

      const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
      const counters = calculateBirthdayCounters(birthDate, today);
      if (!counters) return null;

      const nextWeekNumber = counters.weeks + 1;
      const nextWeekDate = addCalendarDays(birth, nextWeekNumber * 7);
      const nextMonthNumber = counters.months + 1;
      const nextMonthDate = addCalendarMonthsClamped(birth, nextMonthNumber);
      const daysUntil = date => Math.round(
        (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
          Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000
      );

      return {
        nextWeekNumber,
        nextWeekDate,
        daysUntilWeek: daysUntil(nextWeekDate),
        nextMonthNumber,
        nextMonthDate,
        daysUntilMonth: daysUntil(nextMonthDate)
      };
    }

    function getValidBirthdayColor(color, fallback) {
      return /^#[0-9a-f]{6}$/i.test(color || '') ? color : fallback;
    }

    // Colores permitidos en estilos inline: solo hexadecimales (#RGB, #RGBA, #RRGGBB, #RRGGBBAA).
    function isSafeColor(color) {
      return typeof color === 'string' && /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color);
    }
    function safeColor(color, fallback) {
      return isSafeColor(color) ? color : fallback;
    }

    // Convierte un valor en argumento JS seguro para usar dentro de onclick="...": "texto" con comillas escapadas para HTML.
    function jsArg(value) {
      return escapeHtml(JSON.stringify(String(value == null ? '' : value)));
    }

    // IDs únicos (crypto.randomUUID requiere contexto seguro; se usa un respaldo para file://).
    function generateId(prefix) {
      const uuid = (window.crypto && typeof window.crypto.randomUUID === 'function')
        ? window.crypto.randomUUID()
        : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      return prefix ? `${prefix}_${uuid}` : uuid;
    }

    
    let genericConfirmCallback = null;
    function showConfirmModal(title, message, onConfirm, btnText = 'Confirmar') {
      const modal = document.getElementById('generic-confirm-modal');
      const titleEl = document.getElementById('generic-confirm-title');
      const msgEl = document.getElementById('generic-confirm-message');
      const btn = document.getElementById('generic-confirm-btn');
      if (titleEl) titleEl.textContent = title;
      if (msgEl) msgEl.textContent = message;
      if (btn) btn.textContent = btnText;
      genericConfirmCallback = onConfirm;
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeGenericConfirm(confirmed) {
      const modal = document.getElementById('generic-confirm-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
      if (confirmed && typeof genericConfirmCallback === 'function') {
        genericConfirmCallback();
      }
      genericConfirmCallback = null;
    }

    let _otToastTimer = null;
    function showToast(title, body, iconClass = 'fa-circle-info', colorClass = 'text-teal-400', undoCallback = null) {
      const toast = document.getElementById('toast-message');
      if (!toast) return;
      document.getElementById('toast-title').textContent = title;
      document.getElementById('toast-body').textContent = body;
      const iconContainer = document.getElementById('toast-icon');
      iconContainer.className = `p-2 bg-slate-700/50 ${colorClass} rounded-lg text-lg`;
      iconContainer.innerHTML = `<i class="fa-solid ${iconClass}"></i>`;
      const undoBtn = document.getElementById('toast-undo-btn');
      if (undoBtn) {
        if (typeof undoCallback === 'function') {
          undoBtn.classList.remove('hidden');
          window.otSetClick(undoBtn, () => {
            if (_otToastTimer) clearTimeout(_otToastTimer);
            toast.classList.add('translate-y-[-150%]');
            undoBtn.classList.add('hidden');
            window.otSetClick(undoBtn, null);
            undoCallback();
          });
        } else {
          undoBtn.classList.add('hidden');
          window.otSetClick(undoBtn, null);
        }
      }
      if (_otToastTimer) clearTimeout(_otToastTimer);
      toast.classList.remove('translate-y-[-150%]');
      _otToastTimer = setTimeout(() => {
        toast.classList.add('translate-y-[-150%]');
        if (undoBtn) { undoBtn.classList.add('hidden'); window.otSetClick(undoBtn, null); }
      }, typeof undoCallback === 'function' ? 5000 : 3000);
    }

    function saveToLocalStorage(options = {}) {
      try {
        window.OmniStore.set('cal_day_details_map', JSON.stringify(dayDataMap));
        if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
        if (!options.skipCloudPush && typeof window.scheduleShiftsCloudPush === 'function') {
          window.scheduleShiftsCloudPush();
        }
        return true;
      } catch (error) {
        console.error('No se pudieron guardar los datos del calendario.', error);
        showToast('No se pudo guardar', 'El almacenamiento está lleno o no está disponible. Exporta una copia de seguridad.', 'fa-triangle-exclamation', 'text-red-400');
        return false;
      }
    }

    function persistMedicationData() {
      try {
        window.OmniStore.set(STORAGE_KEY_MEDS, JSON.stringify(medications));
        if (typeof window.triggerAllRoomsSync === 'function') window.triggerAllRoomsSync();
        window.OmniStore.set(STORAGE_KEY_LOGS, JSON.stringify(medLogs));
        if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
        return true;
      } catch (error) {
        console.error('No se pudieron guardar los datos de salud.', error);
        showToast('No se pudo guardar', 'Revisa el espacio disponible del navegador y exporta un respaldo.', 'fa-triangle-exclamation', 'text-red-400');
        return false;
      }
    }

    function formatDateKey(year, month, day) {
      const m = String(month + 1).padStart(2, '0');
      const d = String(day).padStart(2, '0');
      return `${year}-${m}-${d}`;
    }

    function createLocalDate(year, month, day) {
      return new Date(year, month, day, 0, 0, 0, 0);
    }

    function generateSmartAbbrev(titleText, defaultFallback = 'NOTA') {
      if (!titleText) return defaultFallback;
      const clean = titleText.trim().replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]/g, '');
      if (clean.length === 0) return defaultFallback;
      return clean.substring(0, 4).toUpperCase();
    }

    function goToToday() {
      currentDate = new Date();
      selectedDate = new Date();
      renderAll();
    }


    // Sistema de Feriados movido a js/29-holidays.js

    function updateTopHeaderLabels() {
      const year = currentDate.getFullYear();
      const monthIndex = currentDate.getMonth();
      const calendarLabel = document.getElementById('tab-calendar-label');
      const calendarButton = document.getElementById('tab-calendar-btn');
      if (calendarLabel) {
        // Etiqueta corta para que quepa en la barra de un celular (el nombre completo está en el título del calendario)
        calendarLabel.textContent = activeView === 'year'
          ? year
          : `${String(monthNames[monthIndex]).slice(0, 3)} ${year}`;
      }
      if (calendarButton) {
        calendarButton.setAttribute('aria-label', activeView === 'month'
          ? `Cambiar a vista anual de ${year}`
          : activeView === 'year'
            ? `Cambiar a vista mensual de ${monthNames[monthIndex]} ${year}`
            : 'Abrir calendario');
      }
    }

    function changeMonth(delta) {
      const target = new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1);
      currentDate = createLocalDate(target.getFullYear(), target.getMonth(), 1);
      ensureCountryHolidaysLoaded(currentDate.getFullYear());
      renderAll();
    }

    function changeYear(delta) {
      currentDate = createLocalDate(currentDate.getFullYear() + delta, currentDate.getMonth(), 1);
      ensureCountryHolidaysLoaded(currentDate.getFullYear());
      renderAll();
    }

    function jumpToMonth(year, monthIndex) {
      currentDate = createLocalDate(year, monthIndex, 1);
      selectedDate = createLocalDate(year, monthIndex, 1);
      switchView('month');
    }

    function jumpToSpecificDate(year, monthIndex, day) {
      currentDate = createLocalDate(year, monthIndex, day);
      selectedDate = createLocalDate(year, monthIndex, day);
      switchView('month');
      openDayDetailModal();
    }

    function showCalendarNoteCopyAction(note, x, y) {
      const previousAction = document.getElementById('calendar-note-copy-action');
      if (previousAction) previousAction.remove();
      const action = document.createElement('div');
      action.id = 'calendar-note-copy-action';
      action.setAttribute('role', 'group');
      action.className = 'fixed z-[80] flex items-center gap-2 p-2 bg-slate-900 border border-slate-600 rounded-xl shadow-xl';
      action.style.left = `${Math.max(8, Math.min(x + 16, window.innerWidth - 250))}px`;
      action.style.top = `${Math.max(8, Math.min(y + 16, window.innerHeight - 70))}px`;
      action.innerHTML = `
        <button type="button" class="min-h-11 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs flex items-center gap-2 touch-manipulation"><i class="fa-regular fa-copy"></i><span>Copiar nota</span></button>
        <button type="button" aria-label="Cancelar" title="Cancelar" class="min-h-11 min-w-11 px-3 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-base touch-manipulation"><i class="fa-solid fa-xmark"></i></button>`;
      const [copyButton, cancelButton] = action.querySelectorAll('button');
      window.otSetClick(copyButton, event => { event.stopPropagation(); copyNote(note); action.remove(); });
      window.otSetClick(cancelButton, event => { event.stopPropagation(); action.remove(); });
      document.body.appendChild(action);
      const dismissOnOutside = event => {
        if (!action.contains(event.target)) {
          action.remove();
          document.removeEventListener('pointerdown', dismissOnOutside, true);
        }
      };
      document.addEventListener('pointerdown', dismissOnOutside, true);
    }

    function showCalendarDayPasteAction(year, month, day, x, y) {
      const previousAction = document.getElementById('calendar-note-copy-action');
      if (previousAction) previousAction.remove();
      const action = document.createElement('div');
      action.id = 'calendar-note-copy-action';
      action.setAttribute('role', 'group');
      action.className = 'fixed z-[80] flex items-center gap-2 p-2 bg-slate-900 border border-slate-600 rounded-xl shadow-xl';
      action.style.left = `${Math.max(8, Math.min(x + 16, window.innerWidth - 250))}px`;
      action.style.top = `${Math.max(8, Math.min(y + 16, window.innerHeight - 70))}px`;
      action.innerHTML = `
        <button type="button" class="min-h-11 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs flex items-center gap-2 touch-manipulation"><i class="fa-solid fa-paste"></i><span>Pegar nota</span></button>
        <button type="button" aria-label="Cancelar" title="Cancelar" class="min-h-11 min-w-11 px-3 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-base touch-manipulation"><i class="fa-solid fa-xmark"></i></button>`;
      const [pasteButton, cancelButton] = action.querySelectorAll('button');
      window.otSetClick(pasteButton, event => { event.stopPropagation(); selectedDate = createLocalDate(year, month, day); pasteNoteToCurrentDay(); action.remove(); });
      window.otSetClick(cancelButton, event => { event.stopPropagation(); action.remove(); });
      document.body.appendChild(action);
      const dismissOnOutside = event => {
        if (!action.contains(event.target)) {
          action.remove();
          document.removeEventListener('pointerdown', dismissOnOutside, true);
        }
      };
      document.addEventListener('pointerdown', dismissOnOutside, true);
    }

    function renderPasteSelectionToolbar() {
      const toolbarId = 'paste-selection-toolbar';
      let toolbar = document.getElementById(toolbarId);
      if (!copiedNote) {
        if (toolbar) toolbar.remove();
        return;
      }

      if (!toolbar) {
        toolbar = document.createElement('div');
        toolbar.id = toolbarId;
        toolbar.className = 'fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-2 bg-slate-900 border border-indigo-400/60 rounded-xl p-2 shadow-2xl';
        document.body.appendChild(toolbar);
      }
      const selectedCount = selectedPasteDateKeys.size;
      const selectionLabel = selectedCount === 0
        ? 'Nota copiada. Selecciona un día para pegar.'
        : `${selectedCount} día${selectedCount === 1 ? '' : 's'} seleccionado${selectedCount === 1 ? '' : 's'}`;
      const pasteLabel = selectedCount === 1 ? 'Pegar en este día' : `Pegar en ${selectedCount} días`;

      toolbar.innerHTML = `
        <div class="px-2 flex flex-col gap-0.5">
          <span class="text-xs font-bold text-slate-200">${selectionLabel}</span>
          ${pasteRangeStartDateKey ? '<span class="text-[11px] text-slate-400">Toca otro día para ampliar el rango</span>' : ''}
        </div>
        ${selectedCount > 0 ? `<button type="button" data-action="pasteNoteToSelectedDays" class="min-h-11 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 touch-manipulation"><i class="fa-solid fa-paste"></i><span>${pasteLabel}</span></button>` : ''}
        ${selectedCount > 0 ? '<button type="button" data-action="clearPasteDateSelection" aria-label="Limpiar días seleccionados" class="min-h-11 min-w-11 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold touch-manipulation">×</button>' : ''}
        <button type="button" data-action="cancelCopyNote" aria-label="Cancelar copia y pegado" title="Cancelar" class="min-h-11 min-w-11 px-3 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-base touch-manipulation"><i class="fa-solid fa-xmark"></i></button>
      `;
    }

    function selectPasteDateRange(dateKey) {
      if (pasteRangeStartDateKey === null) {
        selectedPasteDateKeys.clear();
        selectedPasteDateKeys.add(dateKey);
        pasteRangeStartDateKey = dateKey;
        return;
      }

      const [startYear, startMonth, startDay] = pasteRangeStartDateKey.split('-').map(Number);
      const [endYear, endMonth, endDay] = dateKey.split('-').map(Number);
      const startDate = createLocalDate(startYear, startMonth - 1, startDay);
      const endDate = createLocalDate(endYear, endMonth - 1, endDay);
      const direction = startDate <= endDate ? 1 : -1;
      const rangeStart = direction === 1 ? startDate : endDate;
      const rangeEnd = direction === 1 ? endDate : startDate;
      selectedPasteDateKeys.clear();
      for (let date = rangeStart; date <= rangeEnd; date.setDate(date.getDate() + 1)) {
        selectedPasteDateKeys.add(formatDateKey(date.getFullYear(), date.getMonth(), date.getDate()));
      }
      pasteRangeStartDateKey = null;
    }

    function clearPasteDateSelection() {
      selectedPasteDateKeys.clear();
      pasteRangeStartDateKey = null;
      renderMonthCalendar();
      renderPasteSelectionToolbar();
    }

    function cancelCopyNote() {
      copiedNote = null;
      selectedPasteDateKeys.clear();
      pasteRangeStartDateKey = null;
      const action = document.getElementById('calendar-note-copy-action');
      if (action) action.remove();
      updatePasteNoteButton();
      if (activeView === 'month') renderMonthCalendar();
      renderPasteSelectionToolbar();
      showToast('Acción cancelada', 'No se pegará ninguna nota.', 'fa-circle-xmark', 'text-slate-300');
    }

    function pasteNoteToSelectedDays() {
      if (!copiedNote || selectedPasteDateKeys.size === 0) return;

      const previousNotesByDate = new Map();
      selectedPasteDateKeys.forEach(key => {
        previousNotesByDate.set(key, dayDataMap[key]);
        const pastedNote = {
          ...JSON.parse(JSON.stringify(copiedNote)),
          id: generateId('note'),
          repeatGroupId: generateId('group'),
          repeat: 'none'
        };
        dayDataMap[key] = [...(Array.isArray(dayDataMap[key]) ? dayDataMap[key] : []), pastedNote];
      });

      if (!saveToLocalStorage()) {
        previousNotesByDate.forEach((previousNotes, key) => {
          if (previousNotes === undefined) delete dayDataMap[key];
          else dayDataMap[key] = previousNotes;
        });
        return;
      }

      const pastedCount = selectedPasteDateKeys.size;
      copiedNote = null;
      selectedPasteDateKeys.clear();
      pasteRangeStartDateKey = null;
      updatePasteNoteButton();
      renderAll();
      showToast('Notas pegadas', `La nota se añadió a ${pastedCount} día${pastedCount === 1 ? '' : 's'}.`, 'fa-circle-check', 'text-teal-400');
    }

    let calendarViewFilter = 'all';
    let calendarShiftProfileFilter = 'all';
    const PROFILE_BADGE_COLORS = ['#38BDF8', '#A855F7', '#F43F5E', '#10B981', '#F59E0B', '#EC4899', '#14B8A6', '#6366F1'];

    window.getShiftProfileBadgeInfo = function (profileId) {
      const list = (typeof window.getShiftProfilesList === 'function') ? (window.getShiftProfilesList() || []) : [];
      const targetId = profileId || 'sp_1';
      const idx = list.findIndex(p => p && p.id === targetId);
      const prof = idx >= 0 ? list[idx] : null;
      const name = prof ? String(prof.name || 'Perfil').trim() : 'Perfil';
      const shortLabel = name ? name.charAt(0).toUpperCase() : 'P';
      const color = PROFILE_BADGE_COLORS[(idx >= 0 ? idx : 0) % PROFILE_BADGE_COLORS.length];
      return {
        id: targetId,
        name: name,
        shortLabel: shortLabel,
        color: color,
        isCloudShared: !!(prof && prof.isCloudShared),
        totalProfiles: list.length
      };
    };

    function updateCalendarFilterButtonUI() {
      const labels = { all: 'Filtro', shifts: 'Filtro: Turnos', events: 'Filtro: Eventos', notes: 'Filtro: Notas' };
      const ddBtn = document.getElementById('cal-filter-dropdown-btn');
      const ddLbl = document.getElementById('cal-filter-btn-label');
      const ddDot = document.getElementById('cal-filter-active-dot');
      const hasProfileFilter = calendarShiftProfileFilter !== 'all';
      const isActive = calendarViewFilter !== 'all' || hasProfileFilter;
      let labelText = labels[calendarViewFilter] || 'Filtro';
      if (hasProfileFilter) {
        const info = window.getShiftProfileBadgeInfo(calendarShiftProfileFilter);
        labelText = (info.isCloudShared ? '☁ ' : '') + (info.name.length > 10 ? info.name.slice(0, 9) + '…' : info.name);
      }
      if (ddLbl) ddLbl.textContent = labelText;
      if (ddDot) ddDot.classList.toggle('hidden', !isActive);
      if (ddBtn) {
        ddBtn.className = !isActive
          ? 'ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-800/90 text-slate-300 border border-slate-700 hover:bg-slate-700 shrink-0 active:scale-95 transition-all'
          : 'ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-teal-600 text-white shadow-sm shrink-0 active:scale-95 transition-all';
      }
    }

    function renderCalendarProfileFilterChips() {
      const wrap = document.getElementById('cal-filter-profiles-wrap');
      if (!wrap) return;
      const list = (typeof window.getShiftProfilesList === 'function') ? (window.getShiftProfilesList() || []) : [];
      if (list.length < 2) {
        wrap.innerHTML = '';
        wrap.classList.add('hidden');
        if (calendarShiftProfileFilter !== 'all') {
          calendarShiftProfileFilter = 'all';
          updateCalendarFilterButtonUI();
        }
        return;
      }
      const allActive = calendarShiftProfileFilter === 'all';
      const allBtn = `<button type="button" data-action="setCalendarShiftProfileFilter" data-arg="all" class="px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 active:scale-95 transition-all ${allActive ? 'bg-sky-600 text-white' : 'bg-slate-800/90 text-slate-300 border border-slate-700'}">Todos</button>`;
      const profBtns = list.map((p, idx) => {
        const isOn = calendarShiftProfileFilter === p.id;
        const c = PROFILE_BADGE_COLORS[idx % PROFILE_BADGE_COLORS.length];
        const tag = p.isCloudShared ? '☁ ' : '';
        return `<button type="button" data-action="setCalendarShiftProfileFilter" data-arg="${escapeHtml(p.id)}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 active:scale-95 transition-all ${isOn ? 'bg-sky-600 text-white ring-1 ring-sky-300' : 'bg-slate-800/90 text-slate-200 border border-slate-700'}"><span class="w-2 h-2 rounded-full shrink-0" style="background-color:${c}"></span><span>${tag}${escapeHtml(p.name || 'Perfil')}</span></button>`;
      }).join('');
      wrap.innerHTML = `<span class="text-[11px] font-bold text-slate-400 mr-0.5">Perfil:</span>` + allBtn + profBtns;
      wrap.classList.remove('hidden');
    }

    window.setCalendarShiftProfileFilter = function (profileId) {
      calendarShiftProfileFilter = profileId || 'all';
      renderCalendarProfileFilterChips();
      updateCalendarFilterButtonUI();
      window.toggleCalendarFilterPopover(false);
      renderMonthCalendar();
    };

    window.toggleCalendarFilterPopover = function (forceState) {
      const pop = document.getElementById('calendar-filter-popover');
      const btn = document.getElementById('cal-filter-dropdown-btn');
      if (!pop) return;
      const show = typeof forceState === 'boolean' ? forceState : pop.classList.contains('hidden');
      if (show) renderCalendarProfileFilterChips();
      pop.classList.toggle('hidden', !show);
      if (btn) btn.setAttribute('aria-expanded', show ? 'true' : 'false');
    };

    window.setCalendarViewFilter = function (mode) {
      calendarViewFilter = ['all', 'shifts', 'events', 'notes'].includes(mode) ? mode : 'all';
      const labels = { all: 'Filtro', shifts: 'Filtro: Turnos', events: 'Filtro: Eventos', notes: 'Filtro: Notas' };
      ['all', 'shifts', 'events', 'notes'].forEach(k => {
        const btn = document.getElementById('cal-filter-' + k);
        if (!btn) return;
        if (k === calendarViewFilter) {
          btn.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-teal-600 text-white shadow-sm shrink-0 active:scale-95 transition-all';
        } else {
          btn.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-800/90 text-slate-300 border border-slate-700 hover:bg-slate-700 shrink-0 active:scale-95 transition-all';
        }
      });
      updateCalendarFilterButtonUI();
      window.toggleCalendarFilterPopover(false);
      renderMonthCalendar();
    };

    function renderMonthCalendar() {
      syncHolidayUIControls();
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const today = new Date();

      document.getElementById('month-year-title').textContent = `${monthNames[month]} ${year}`;

      renderWeekdayHeader();
      const calendarGrid = document.getElementById('calendar-grid');
      if (!calendarGrid) return;
      calendarGrid.innerHTML = '';

      const firstDayOfMonth = createLocalDate(year, month, 1);
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      let startDayOfWeek = (firstDayOfMonth.getDay() - weekStart + 7) % 7;

      const prevMonthLastDate = new Date(year, month, 0).getDate();
      const totalSlots = Math.ceil((startDayOfWeek + daysInMonth) / 7) * 7;

      for (let i = 0; i < totalSlots; i++) {
        const cell = document.createElement('div');
        cell.className = 'relative flex flex-col transition-colors cursor-pointer min-h-[64px] border border-slate-800 overflow-hidden';

        let cellYear = year;
        let cellMonth = month;
        let dayNum = 0;
        let isCurrentMonth = false;

        if (i < startDayOfWeek) {
          dayNum = prevMonthLastDate - startDayOfWeek + i + 1;
          cellMonth = month - 1;
          if (cellMonth < 0) { cellMonth = 11; cellYear--; }
          cell.classList.add('bg-slate-900/60', 'text-slate-600');
        } else if (i >= startDayOfWeek + daysInMonth) {
          dayNum = i - (startDayOfWeek + daysInMonth) + 1;
          cellMonth = month + 1;
          if (cellMonth > 11) { cellMonth = 0; cellYear++; }
          cell.classList.add('bg-slate-900/60', 'text-slate-600');
        } else {
          dayNum = i - startDayOfWeek + 1;
          isCurrentMonth = true;
          cell.classList.add('bg-[#151d2a]', 'text-slate-200', 'hover:bg-slate-800/80');
        }

        const dateKey = formatDateKey(cellYear, cellMonth, dayNum);
        cell.dataset.dateKey = dateKey;
        const dayNotesList = dayDataMap[dateKey];

        const isToday = today.getFullYear() === cellYear &&
                        today.getMonth() === cellMonth &&
                        today.getDate() === dayNum;

        const isSelected = selectedDate.getFullYear() === cellYear &&
                           selectedDate.getMonth() === cellMonth &&
                           selectedDate.getDate() === dayNum;
        let suppressCellClick = false;
        let dayLongPressTimer = null;
        cell.onpointerdown = event => {
          if (!copiedNote || event.target.closest('[data-note-id]')) return;
          if (event.pointerType === 'mouse' && event.button !== 0) return;
          const x = event.clientX;
          const y = event.clientY;
          dayLongPressTimer = window.setTimeout(() => {
            suppressCellClick = true;
            showCalendarDayPasteAction(cellYear, cellMonth, dayNum, x, y);
          }, 600);
        };
        const cancelDayLongPress = () => {
          if (dayLongPressTimer !== null) window.clearTimeout(dayLongPressTimer);
          dayLongPressTimer = null;
        };
        cell.onpointerup = cancelDayLongPress;
        cell.onpointerleave = cancelDayLongPress;
        cell.onpointercancel = cancelDayLongPress;
        cell.oncontextmenu = event => {
          if (copiedNote) event.preventDefault();
        };

        if (isToday) {
          cell.classList.add('border-2', 'border-amber-400', 'z-10');
          cell.style.boxShadow = 'inset 0 0 0 2px #f59e0b, 0 0 10px rgba(245,158,11,0.35)';
        }

        if (isSelected && isCurrentMonth) {
          cell.classList.add('ring-2', 'ring-teal-400', 'z-10');
        }
        if (selectedPasteDateKeys.has(dateKey)) {
          cell.classList.add('ring-2', 'ring-indigo-400', 'z-20');
        }

        const dayHoliday = getHolidayForDateKey(dateKey);
        if (dayHoliday && isCurrentMonth && !isToday) {
          cell.classList.add('border-rose-500/40', 'bg-rose-950/15');
        }
        if (dayHoliday) {
          cell.title = `Feriado (${getActiveCountryMeta().name}): ${dayHoliday.name}${dayHoliday.irrenunciable ? ' (Irrenunciable)' : ''}`;
        }

        const dayHeader = document.createElement('div');
        dayHeader.className = `absolute top-0.5 right-0.5 text-xs font-bold z-10 pointer-events-none flex items-center gap-1 ${isToday ? 'font-black' : (dayHoliday && isCurrentMonth ? 'text-rose-400 font-black drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]' : (isCurrentMonth ? 'text-slate-300' : 'text-slate-600'))}`;
        if (isToday) {
          dayHeader.style.cssText = 'background:#f59e0b;color:#020617;border-radius:9999px;width:18px;height:18px;display:flex;align-items:center;justify-content:center;font-size:10px;line-height:1;border:1.5px solid #ffffff;box-shadow:0 1px 3px rgba(0,0,0,0.4);';
        }
        
        if (isToday) {
          dayHeader.textContent = dayNum;
        } else if (dayHoliday && isCurrentMonth) {
          dayHeader.innerHTML = `<span>${dayNum}</span>`;
        } else {
          dayHeader.textContent = dayNum;
        }
        cell.appendChild(dayHeader);

        if (dayNotesList && Array.isArray(dayNotesList) && dayNotesList.length > 0 && isCurrentMonth) {
          const rawDayMarker = getDayMarker(dayNotesList);
          const markerMatchesProfile = !rawDayMarker || calendarShiftProfileFilter === 'all' || (rawDayMarker.shiftProfileId || 'sp_1') === calendarShiftProfileFilter;
          const dayMarker = ((calendarViewFilter === 'all' || calendarViewFilter === 'shifts') && markerMatchesProfile) ? rawDayMarker : null;
          const calendarNotes = dayNotesList.filter(isCalendarNote).filter(note => {
            if (calendarShiftProfileFilter !== 'all' && note.isShift && (note.shiftProfileId || 'sp_1') !== calendarShiftProfileFilter) {
              return false;
            }
            if (calendarViewFilter === 'all') return true;
            if (calendarViewFilter === 'shifts') return !!note.isShift;
            if (calendarViewFilter === 'events') return !!(note.isBirthday || note.birthdayOwnerId || note.isEvent || (Array.isArray(note.eventTypes) && note.eventTypes.length > 0));
            if (calendarViewFilter === 'notes') return isRegularNote(note);
            return true;
          });
          const visibleNotes = calendarNotes.filter(note => !note.isHiddenCounter);
          const counterNotes = calendarNotes.filter(note => note.isHiddenCounter);

          if (counterNotes.length > 0) {
            const dotsContainer = document.createElement('div');
            dotsContainer.className = 'absolute top-1 left-1 flex gap-0.5 z-10 pointer-events-none';
            const uniqueColors = [...new Set(counterNotes.map(n => n.color || '#EC4899'))];
            uniqueColors.forEach(color => {
              const dot = document.createElement('span');
              dot.className = 'w-1.5 h-1.5 rounded-full';
              dot.style.backgroundColor = color;
              dotsContainer.appendChild(dot);
            });
            cell.appendChild(dotsContainer);
          }

          if (visibleNotes.length > 0 || dayMarker) {
            const blocksContainer = document.createElement('div');
            blocksContainer.className = 'w-full h-full flex flex-col flex-1';

            if (dayMarker) {
              const markerType = getDayMarkerType(dayMarker);
              const markerConfig = DAY_MARKER_TYPES[markerType];
              const markerBlock = document.createElement('div');
              markerBlock.className = 'relative flex-1 w-full min-w-0 flex items-center justify-center text-center font-extrabold text-[11px] text-slate-950 select-none px-0.5 leading-tight overflow-hidden';
              markerBlock.style.backgroundColor = getDayMarkerColor(dayMarker);
              const mProf = window.getShiftProfileBadgeInfo(dayMarker.shiftProfileId);
              if (mProf && mProf.totalProfiles >= 2) {
                markerBlock.style.borderLeft = '4px solid ' + mProf.color;
                const mTag = document.createElement('span');
                mTag.className = 'absolute top-0.5 left-0.5 px-1 rounded text-[11px] leading-none font-black pointer-events-none';
                mTag.style.cssText = 'background:rgba(2,6,23,0.78);color:#ffffff;font-size:11px;padding:1px 3px;line-height:1.1;';
                mTag.textContent = (mProf.isCloudShared ? '☁' : '') + mProf.shortLabel;
                markerBlock.appendChild(mTag);
              }
              const markerSpan = document.createElement('span');
              markerSpan.className = 'block max-w-full truncate';
              markerSpan.textContent = dayMarker.abbrev || markerConfig.label;
              markerBlock.appendChild(markerSpan);
              blocksContainer.appendChild(markerBlock);
            }

            const maxCellBlocks = visibleNotes.length > 3 ? 2 : visibleNotes.length;
            visibleNotes.slice(0, maxCellBlocks).forEach(note => {
              const block = document.createElement('div');
              block.className = 'flex-1 w-full flex flex-col items-center justify-center text-center font-bold text-[11px] text-slate-950 select-none px-1 leading-tight border-b border-black/10';
              block.style.backgroundColor = note.color || '#14B8A6';

              const hasTime = note.noteTime && note.noteTime.trim();
              const hasDescription = note.description && note.description.trim();

              if (note.isShift && note.shiftType) {
                const sProf = window.getShiftProfileBadgeInfo(note.shiftProfileId);
                if (sProf && sProf.totalProfiles >= 2) {
                  block.classList.add('relative');
                  block.style.borderLeft = '4px solid ' + sProf.color;
                  const sTag = document.createElement('span');
                  sTag.className = 'absolute top-0.5 left-0.5 rounded font-black pointer-events-none';
                  sTag.style.cssText = 'background:rgba(2,6,23,0.78);color:#ffffff;font-size:11px;padding:1px 3px;line-height:1.1;';
                  sTag.textContent = (sProf.isCloudShared ? '☁' : '') + sProf.shortLabel;
                  block.appendChild(sTag);
                }
                // Para turnos, mostrar abreviatura y tipo de jornada en líneas separadas
                const abbrev = note.abbrev ? note.abbrev : generateSmartAbbrev(note.title || note.text);
                const abbrevSpan = document.createElement('span');
                abbrevSpan.className = 'font-bold text-[11px] leading-tight';
                abbrevSpan.textContent = abbrev;
                block.appendChild(abbrevSpan);

                const typeSpan = document.createElement('span');
                typeSpan.className = 'truncate text-[11px] max-w-full leading-tight';
                typeSpan.textContent = note.shiftType;
                block.appendChild(typeSpan);
              } else if (note.isBirthday || note.birthdayOwnerId || note.isEvent || (Array.isArray(note.eventTypes) && note.eventTypes.length > 0)) {
                // Para cumpleaños y eventos, abreviatura y nombre en mayúsculas y en negrita (igual que las demás notas)
                const abbrev = (note.abbrev ? note.abbrev : (note.isBirthday ? 'CUMPL' : generateSmartAbbrev(note.title || note.text))).toUpperCase();
                const abbrevSpan = document.createElement('span');
                abbrevSpan.className = 'font-bold text-[11px] leading-tight uppercase';
                abbrevSpan.textContent = abbrev;
                block.appendChild(abbrevSpan);

                const personName = (note.title || note.text || '').trim().toUpperCase();
                if (personName) {
                  const nameSpan = document.createElement('span');
                  nameSpan.className = 'truncate text-[11px] max-w-full font-bold px-0.5 leading-tight uppercase';
                  nameSpan.textContent = personName;
                  nameSpan.title = personName;
                  block.appendChild(nameSpan);
                }
              } else {
                // Para notas, mostrar abreviatura, hora y descripción en líneas separadas
                const abbrev = note.abbrev ? note.abbrev : generateSmartAbbrev(note.title || note.text);
                const abbrevSpan = document.createElement('span');
                abbrevSpan.className = 'font-bold text-[11px] leading-tight';
                abbrevSpan.textContent = abbrev;
                block.appendChild(abbrevSpan);

                if (hasTime) {
                  const timeSpan = document.createElement('span');
                  timeSpan.className = 'truncate text-[11px] max-w-full leading-tight';
                  timeSpan.textContent = formatTime(note.noteTime);
                  block.appendChild(timeSpan);
                }

                if (hasDescription) {
                  const descSpan = document.createElement('span');
                  descSpan.className = 'truncate text-[11px] max-w-full leading-tight';
                  descSpan.textContent = note.description.trim();
                  block.appendChild(descSpan);
                }
              }
              if (!note.isShift && !note.isBirthday && !note.birthdayOwnerId && !note.isHiddenCounter) {
                block.dataset.noteId = note.id;
                block.setAttribute('aria-label', `Mantén presionado para copiar ${note.title || note.text || 'nota'}`);
                let longPressTimer = null;
                block.classList.add('touch-manipulation');
                block.onpointerdown = event => {
                  if (event.pointerType === 'mouse' && event.button !== 0) return;
                  const x = event.clientX;
                  const y = event.clientY;
                  longPressTimer = window.setTimeout(() => {
                    suppressCellClick = true;
                    showCalendarNoteCopyAction(note, x, y);
                  }, 600);
                };
                const cancelLongPress = () => {
                  if (longPressTimer !== null) window.clearTimeout(longPressTimer);
                  longPressTimer = null;
                };
                block.onpointerup = cancelLongPress;
                block.onpointerleave = cancelLongPress;
                block.onpointercancel = cancelLongPress;
                window.otSetClick(block, event => {
                  if (!suppressCellClick) return;
                  event.preventDefault();
                  event.stopPropagation();
                  suppressCellClick = false;
                });
                block.oncontextmenu = event => event.preventDefault();
              }

              blocksContainer.appendChild(block);
            });

            if (visibleNotes.length > maxCellBlocks) {
              const moreChip = document.createElement('div');
              moreChip.className = 'w-full text-center font-extrabold text-[11px] text-teal-200 bg-slate-900/90 py-0.5 leading-none select-none';
              moreChip.textContent = `+${visibleNotes.length - maxCellBlocks} más`;
              blocksContainer.appendChild(moreChip);
            }
            cell.appendChild(blocksContainer);
          }
        }

        if (isCurrentMonth) {
          const medicationDoses = getDosesForMedDate(dateKey, true, true);
          const dayControls = getHealthControlsForDate(dateKey, true);
          const dayVehicles = (typeof getVehicleEventsForDate === 'function') ? getVehicleEventsForDate(dateKey) : [];
          if (medicationDoses.length > 0 || dayControls.length > 0 || dayVehicles.length > 0) {
            const healthIndicators = document.createElement('div');
            healthIndicators.className = 'absolute bottom-1 left-1 flex items-center gap-1 z-20 pointer-events-none';
            if (medicationDoses.length > 0) {
              const medicationIndicator = document.createElement('span');
              medicationIndicator.className = 'flex h-5 min-w-5 items-center justify-center rounded-md border border-white/70 bg-blue-500 px-1 text-[11px] font-black leading-none text-white shadow-md ring-1 ring-blue-950/60';
              medicationIndicator.title = `${medicationDoses.length} toma${medicationDoses.length === 1 ? '' : 's'} de medicamento`;
              medicationIndicator.setAttribute('aria-label', medicationIndicator.title);
              medicationIndicator.innerHTML = '<i class="fa-solid fa-pills"></i>';
              healthIndicators.appendChild(medicationIndicator);
            }
            if (dayControls.length > 0) {
              const controlIndicator = document.createElement('span');
              controlIndicator.className = 'flex h-5 min-w-5 items-center justify-center rounded-md border border-white/70 bg-indigo-500 px-1 text-[11px] font-black leading-none text-white shadow-md ring-1 ring-indigo-950/60';
              controlIndicator.title = `${dayControls.length} control${dayControls.length === 1 ? '' : 'es'} de salud`;
              controlIndicator.setAttribute('aria-label', controlIndicator.title);
              controlIndicator.innerHTML = '<i class="fa-solid fa-house-medical"></i>';
              healthIndicators.appendChild(controlIndicator);
            }
            if (dayVehicles.length > 0) {
              const vehicleIndicator = document.createElement('span');
              vehicleIndicator.className = 'flex h-5 min-w-5 items-center justify-center rounded-md border border-white/70 bg-sky-500 px-1 text-[11px] font-black leading-none text-white shadow-md ring-1 ring-sky-950/60';
              vehicleIndicator.title = dayVehicles.map(v => `${v.label}: ${v.vehicleName}`).join(' · ');
              vehicleIndicator.setAttribute('aria-label', vehicleIndicator.title);
              vehicleIndicator.textContent = '🚗';
              healthIndicators.appendChild(vehicleIndicator);
            }
            cell.appendChild(healthIndicators);
          }
        }

        window.otSetClick(cell, () => {
          if (suppressCellClick) {
            suppressCellClick = false;
            return;
          }
          if (copiedNote) {
            selectPasteDateRange(dateKey);
            renderMonthCalendar();
            renderPasteSelectionToolbar();
            return;
          }
          if (window._otPaintModeActive && typeof window.paintCalendarDay === 'function') {
            window.paintCalendarDay(dateKey);
            return;
          }
          selectedDate = createLocalDate(cellYear, cellMonth, dayNum);
          updateSelectedDateInfo();
          renderMonthCalendar();
          openDayDetailModal();
        });

        calendarGrid.appendChild(cell);
      }

      updateSelectedDateInfo();
      renderPasteSelectionToolbar();
    }

    function renderYearView() {
      syncHolidayUIControls();
      const year = currentDate.getFullYear();
      document.getElementById('year-title').textContent = year;
      document.getElementById('year-prev-label').textContent = year - 1;
      document.getElementById('year-next-label').textContent = year + 1;

      const grid = document.getElementById('year-months-grid');
      if (!grid) return;
      grid.innerHTML = '';

      for (let m = 0; m < 12; m++) {
        const miniCard = document.createElement('div');
        miniCard.className = 'bg-[#1e2733] p-2.5 rounded-xl border border-slate-700/60 flex flex-col hover:border-teal-500/50 transition-all cursor-pointer';
        
        window.otSetClick(miniCard, () => {
          jumpToMonth(year, m);
        });

        const monthHeader = document.createElement('div');
        monthHeader.className = 'text-xs font-black text-teal-400 uppercase mb-1.5 tracking-wider text-center';
        monthHeader.textContent = monthNames[m];
        miniCard.appendChild(monthHeader);

        const miniGrid = document.createElement('div');
        miniGrid.className = 'grid grid-cols-7 gap-1 text-[11px] text-center flex-1';

        [0, 1, 2, 3, 4, 5, 6].map(k => (weekStart + k) % 7).map(dow => WEEKDAY_LETTERS[dow]).forEach((d, idx) => {
          const dowIdx = (weekStart + idx) % 7;
          const dLabel = document.createElement('div');
          dLabel.className = `font-bold ${dowIdx === 0 || dowIdx === 6 ? 'text-red-400' : 'text-slate-400'}`;
          dLabel.textContent = d;
          miniGrid.appendChild(dLabel);
        });

        const firstDay = (createLocalDate(year, m, 1).getDay() - weekStart + 7) % 7;
        const daysInM = new Date(year, m + 1, 0).getDate();

        for (let i = 0; i < firstDay; i++) {
          const empty = document.createElement('div');
          miniGrid.appendChild(empty);
        }

        for (let d = 1; d <= daysInM; d++) {
          const dayCell = document.createElement('div');
          dayCell.className = 'aspect-square flex items-center justify-center rounded font-semibold text-slate-300 bg-slate-800/60 transition-all relative';
          dayCell.textContent = d;

          const dKey = formatDateKey(year, m, d);
          const yearHoliday = getHolidayForDateKey(dKey);
          if (yearHoliday) {
            dayCell.title = `Feriado (${getActiveCountryMeta().name}): ${yearHoliday.name}${yearHoliday.irrenunciable ? ' (Irrenunciable)' : ''}`;
          }
          if (dayDataMap[dKey] && dayDataMap[dKey].length > 0) {
            const dayMarker = getDayMarker(dayDataMap[dKey]);
            const calendarNotes = dayDataMap[dKey].filter(isCalendarNote);
            const visibleNotes = calendarNotes.filter(n => !n.isHiddenCounter);
            const counterNotes = calendarNotes.filter(n => n.isHiddenCounter);
            
            if (dayMarker) {
              const markerType = getDayMarkerType(dayMarker);
              dayCell.style.backgroundColor = getDayMarkerColor(dayMarker);
              dayCell.style.color = '#0f172a';
              dayCell.classList.add('font-black');
            } else if (visibleNotes.length > 0) {
              dayCell.style.backgroundColor = visibleNotes[0].color || '#14B8A6';
              dayCell.style.color = '#0f172a';
              dayCell.classList.add('font-black');
            } else if (counterNotes.length > 0) {
              const dot = document.createElement('span');
              dot.className = 'absolute bottom-0.5 w-1 h-1 rounded-full';
              dot.style.backgroundColor = counterNotes[0].color || '#EC4899';
              dayCell.appendChild(dot);
            }
            if (yearHoliday) {
              dayCell.classList.add('ring-1', 'ring-rose-500');
            }
          } else if (yearHoliday) {
            dayCell.className = 'aspect-square flex items-center justify-center rounded font-black text-rose-200 bg-rose-600/35 border border-rose-500/60 transition-all relative';
          }

          const hasMedicationDoses = getDosesForMedDate(dKey, true, true).length > 0;
          const hasHealthControls = getHealthControlsForDate(dKey, true).length > 0;
          const hasVehicleEvents = (typeof getVehicleEventsForDate === 'function') && getVehicleEventsForDate(dKey).length > 0;
          if (hasMedicationDoses || hasHealthControls || hasVehicleEvents) {
            const healthIndicators = document.createElement('span');
            healthIndicators.className = 'absolute bottom-0.5 flex items-center gap-0.5';
            if (hasMedicationDoses) {
              const medicationDot = document.createElement('span');
              medicationDot.className = 'h-2.5 w-2.5 rounded-full border border-white bg-blue-400 shadow-sm ring-1 ring-blue-950';
              medicationDot.title = 'Toma de medicamento';
              healthIndicators.appendChild(medicationDot);
            }
            if (hasHealthControls) {
              const controlDot = document.createElement('span');
              controlDot.className = 'h-2.5 w-2.5 rounded-full border border-white bg-indigo-400 shadow-sm ring-1 ring-indigo-950';
              controlDot.title = 'Control de salud';
              healthIndicators.appendChild(controlDot);
            }
            if (hasVehicleEvents) {
              const vehicleDot = document.createElement('span');
              vehicleDot.className = 'h-2.5 w-2.5 rounded-full border border-white bg-sky-400 shadow-sm ring-1 ring-sky-950';
              vehicleDot.title = 'Vencimiento de vehículo';
              healthIndicators.appendChild(vehicleDot);
            }
            dayCell.appendChild(healthIndicators);
          }

          miniGrid.appendChild(dayCell);
        }

        miniCard.appendChild(miniGrid);
        grid.appendChild(miniCard);
      }
    }

    function updateSelectedDateInfo() { /* Barra inferior removida */ }

