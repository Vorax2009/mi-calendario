/* ============================================================
   37-paint-mode.js — Modo Pintar rápido en calendario mensual
   Inspirado en Shifter: pinceles predefinidos + turnos/notas
   creados por el usuario + borrador rápido.
   ============================================================ */
(function () {
  'use strict';

  const PRESET_BRUSHES = [
    {
      id: 'preset_morning',
      label: 'Mañana',
      title: 'Turno Mañana',
      shiftType: 'Mañana',
      abbrev: 'M',
      shiftStart: '08:00',
      shiftEnd: '16:00',
      hours: 8,
      mins: 0,
      color: '#06B6D4',
      shiftStatus: 'regular',
      isShift: true,
      isPreset: true
    },
    {
      id: 'preset_day',
      label: 'Diurno',
      title: 'Turno Diurno',
      shiftType: 'Diurno',
      abbrev: 'D',
      shiftStart: '08:00',
      shiftEnd: '17:00',
      hours: 9,
      mins: 0,
      color: '#2563EB',
      shiftStatus: 'regular',
      isShift: true,
      isPreset: true
    },
    {
      id: 'preset_afternoon',
      label: 'Tarde',
      title: 'Turno Tarde',
      shiftType: 'Tarde',
      abbrev: 'T',
      shiftStart: '16:00',
      shiftEnd: '00:00',
      hours: 8,
      mins: 0,
      color: '#F97316',
      shiftStatus: 'regular',
      isShift: true,
      isPreset: true
    },
    {
      id: 'preset_night',
      label: 'Noche',
      title: 'Turno Noche',
      shiftType: 'Noche',
      abbrev: 'N',
      shiftStart: '00:00',
      shiftEnd: '08:00',
      hours: 8,
      mins: 0,
      color: '#6366F1',
      shiftStatus: 'regular',
      isShift: true,
      isPreset: true
    },
    {
      id: 'preset_long',
      label: 'Largo',
      title: 'Turno Largo',
      shiftType: 'Largo',
      abbrev: 'LG',
      shiftStart: '08:00',
      shiftEnd: '22:00',
      hours: 14,
      mins: 0,
      color: '#16A34A',
      shiftStatus: 'regular',
      isShift: true,
      isPreset: true
    },
    {
      id: 'preset_off',
      label: 'Libre',
      title: 'Libre',
      shiftType: 'Libre',
      abbrev: 'L',
      shiftStart: '',
      shiftEnd: '',
      hours: 0,
      mins: 0,
      color: '#64748B',
      shiftStatus: 'dayOff',
      isShift: true,
      isDayOff: true,
      isDayMarker: true,
      markerType: 'dayOff',
      isPreset: true
    },
    {
      id: 'preset_medical',
      label: 'Lic. Méd.',
      title: 'Licencia médica',
      shiftType: 'Licencia médica',
      abbrev: 'LM',
      shiftStart: '',
      shiftEnd: '',
      hours: 0,
      mins: 0,
      color: '#EF4444',
      shiftStatus: 'medicalLeave',
      isShift: true,
      isPreset: true
    },
    {
      id: 'preset_vacation',
      label: 'Vacaciones',
      title: 'Vacaciones',
      shiftType: 'Vacaciones',
      abbrev: 'VAC',
      shiftStart: '',
      shiftEnd: '',
      hours: 0,
      mins: 0,
      color: '#EC4899',
      shiftStatus: 'specialPermission',
      shiftPermissionType: 'vacation',
      isShift: true,
      isPreset: true
    },
    {
      id: 'preset_admin',
      label: 'Permiso',
      title: 'Permiso Administrativo',
      shiftType: 'Permiso Administrativo',
      abbrev: 'PER',
      shiftStart: '',
      shiftEnd: '',
      hours: 0,
      mins: 0,
      color: '#EAB308',
      shiftStatus: 'specialPermission',
      shiftPermissionType: 'administrative',
      isShift: true,
      isPreset: true
    }
  ];



  const PRESET_COLORS_KEY = 'omnitask_shift_preset_colors_v1';

  function loadCustomPresetColors() {
    try {
      const raw = window.OmniStore.get(PRESET_COLORS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (_err) {
      if (typeof window.reportAppError === 'function') window.reportAppError('37-paint-mode.js', _err);
      return {};
    }
  }

  function saveCustomPresetColors(map) {
    try {
      window.OmniStore.set(PRESET_COLORS_KEY, JSON.stringify(map || {}));
    } catch (_err) {
      if (typeof window.reportAppError === 'function') window.reportAppError('37-paint-mode.js', _err);
    }
  }

  function getPresetColor(b) {
    const custom = loadCustomPresetColors();
    const c = custom && custom[b.id];
    if (c && /^#[0-9a-fA-F]{6}$/.test(String(c).trim())) {
      return String(c).trim().toUpperCase();
    }
    return String(b.color || '#64748B').toUpperCase();
  }

  function getEffectivePresets() {
    return PRESET_BRUSHES.map(b => Object.assign({}, b, { color: getPresetColor(b) }));
  }

  window.getEffectiveShiftPresetColor = function (presetId, fallbackColor) {
    const found = PRESET_BRUSHES.find(b => b.id === presetId);
    if (found) return getPresetColor(found);
    return fallbackColor || '#64748B';
  };

  window._otPaintModeActive = false;
  let _paintCategory = 'shifts';
  let _selectedBrushId = 'preset_day';
  let _paintBarBound = false;

  function safeEscape(str) {
    if (typeof escapeHtml === 'function') return escapeHtml(str);
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeId() {
    if (typeof generateId === 'function') return generateId('note');
    return 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  }

  function getActiveProfileId() {
    if (typeof window.getActiveShiftProfileId === 'function') {
      return window.getActiveShiftProfileId() || 'sp_1';
    }
    return 'sp_1';
  }

  function normalizeBrushSignature(item) {
    if (!item || typeof item !== 'object') return '';
    const isShift = !!(item.isShift || item.isDayOff);
    const title = String(item.title || item.text || '').trim().toLowerCase();
    if (!title) return '';
    if (isShift) {
      const status = String(item.shiftStatus || (item.isDayOff ? 'dayOff' : 'regular')).toLowerCase();
      return `S|${title}|${item.shiftStart || ''}|${item.shiftEnd || ''}|${status}`;
    }
    return `N|${title}`;
  }

  function collectAllBrushes() {
    const isNotesMode = _paintCategory === 'notes';
    const brushes = isNotesMode
      ? []
      : getEffectivePresets();
    const seen = new Set(brushes.map(normalizeBrushSignature));

    // También considerar equivalencias simples de los 4 predefinidos (ej. "Día" vs "Turno Día")
    seen.add('S|día|08:00|20:00|regular');
    seen.add('S|noche|20:00|08:00|regular');
    seen.add('S|tarde|14:00|22:00|regular');
    seen.add('S|libre|||dayoff');

    const map = (typeof dayDataMap !== 'undefined' && dayDataMap && typeof dayDataMap === 'object')
      ? dayDataMap
      : (window.dayDataMap || {});

    const keys = Object.keys(map).sort().reverse();
    const userBrushes = [];

    for (let i = 0; i < keys.length; i++) {
      const list = map[keys[i]];
      if (!Array.isArray(list)) continue;
      for (let j = 0; j < list.length; j++) {
        const item = list[j];
        if (!item || typeof item !== 'object') continue;
        if (item.isBirthday || item.isEvent) continue;

        const title = String(item.title || item.text || '').trim();
        if (!title) continue;

        const sig = normalizeBrushSignature(item);
        if (!sig || seen.has(sig)) continue;
        seen.add(sig);

        const isShift = !!(item.isShift || item.isDayOff);
        if (isNotesMode && isShift) continue;
        if (!isNotesMode && !isShift) continue;
        const rawColor = item.color || (isShift ? '#8B5CF6' : '#0EA5E9');
        userBrushes.push({
          id: 'user_' + userBrushes.length,
          label: title.length > 18 ? title.slice(0, 17) + '…' : title,
          title: title,
          text: title,
          description: item.description || '',
          noteTime: !isShift ? (item.noteTime || '') : '',
          abbrev: item.abbrev || title.slice(0, 2).toUpperCase(),
          color: rawColor,
          isShift: isShift,
          shiftType: item.shiftType || title,
          shiftStart: item.shiftStart || '',
          shiftEnd: item.shiftEnd || '',
          hours: Number(item.hours) || 0,
          mins: Number(item.mins) || 0,
          shiftStatus: item.shiftStatus || (item.isDayOff ? 'dayOff' : (isShift ? 'regular' : '')),
          shiftPermissionType: item.shiftPermissionType || '',
          isDayOff: !!item.isDayOff,
          isDayMarker: !!item.isDayMarker,
          markerType: item.markerType || '',
          isExtra: !!item.isExtra,
          isUserCustom: true
        });

        if (userBrushes.length >= 16) break;
      }
      if (userBrushes.length >= 16) break;
    }

    if (isNotesMode) {
      return userBrushes;
    }
    return brushes.concat(userBrushes);
  }

  function syncPaintToggleButton() {
    const shiftBtn = document.getElementById('cal-paint-toggle-btn');
    const noteBtn = document.getElementById('cal-paint-notes-btn');
    const shiftsActive = !!window._otPaintModeActive && _paintCategory === 'shifts';
    const notesActive = !!window._otPaintModeActive && _paintCategory === 'notes';
    if (shiftBtn) {
      if (shiftsActive) {
        shiftBtn.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-teal-600 text-white shadow-sm shrink-0 active:scale-95 transition-all';
        shiftBtn.setAttribute('aria-pressed', 'true');
      } else {
        shiftBtn.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-800/90 text-slate-300 border border-slate-700 hover:bg-slate-700 shrink-0 active:scale-95 transition-all';
        shiftBtn.setAttribute('aria-pressed', 'false');
      }
    }
    if (noteBtn) {
      if (notesActive) {
        noteBtn.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-sky-600 text-white shadow-sm shrink-0 active:scale-95 transition-all';
        noteBtn.setAttribute('aria-pressed', 'true');
      } else {
        noteBtn.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-800/90 text-slate-300 border border-slate-700 hover:bg-slate-700 shrink-0 active:scale-95 transition-all';
        noteBtn.setAttribute('aria-pressed', 'false');
      }
    }
    const grid = document.getElementById('calendar-grid');
    if (grid) {
      grid.classList.toggle('ot-paint-mode-grid', !!window._otPaintModeActive);
    }
  }

  function bindPaintBarEvents(bar) {
    if (!bar || _paintBarBound) return;
    _paintBarBound = true;
    bar.addEventListener('click', function (e) {
      const brushBtn = e.target.closest('[data-paint-brush]');
      if (brushBtn) {
        _selectedBrushId = brushBtn.getAttribute('data-paint-brush') || 'preset_day';
        window.renderCalendarPaintBar();
        return;
      }
      if (e.target.closest('[data-paint-colors]')) {
        window.openShiftPresetColorsModal();
        return;
      }
      const doneBtn = e.target.closest('[data-paint-done]');
      if (doneBtn) {
        window.toggleCalendarPaintMode(false);
      }
    });
    bar.addEventListener('change', function (e) {
      const sel = e.target.closest('[data-paint-profile-sel]');
      if (!sel) return;
      const pid = sel.value;
      if (typeof window.selectShiftProfile === 'function') {
        window.selectShiftProfile(pid);
      } else {
        try { window.OmniStore.set('cal_shift_active_profile_v1', pid); } catch (_err) {
          if (typeof window.reportAppError === 'function') window.reportAppError('37-paint-mode.js', _err);
        }
      }
      window.renderCalendarPaintBar();
      if (typeof renderMonthCalendar === 'function') renderMonthCalendar();
    });
  }

  window.renderCalendarPaintBar = function () {
    const bar = document.getElementById('calendar-paint-bar');
    if (!bar) return;
    bindPaintBarEvents(bar);

    if (!window._otPaintModeActive) {
      bar.classList.add('hidden');
      syncPaintToggleButton();
      return;
    }

    const brushes = collectAllBrushes();
    const validIds = new Set(brushes.map(b => b.id));
    validIds.add('__eraser__');
    if (!validIds.has(_selectedBrushId)) {
      _selectedBrushId = brushes.length ? brushes[0].id : '__eraser__';
    }

    const itemsHtml = brushes.map(b => {
      const active = _selectedBrushId === b.id;
      const dotColor = /^#[0-9a-fA-F]{3,8}$/.test(String(b.color || '')) ? b.color : '#14B8A6';
      const activeCls = active
        ? 'ot-paint-chip-active ring-2 ring-sky-400 bg-sky-500/20 text-white border-sky-400/70'
        : 'ot-paint-chip bg-slate-800/90 text-slate-200 border-slate-700 hover:bg-slate-700/80';
      return (
        `<button type="button" data-paint-brush="${safeEscape(b.id)}" class="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all active:scale-95 ${activeCls}">` +
          `<span class="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30" style="background-color:${safeEscape(dotColor)}"></span>` +
          `<span>${safeEscape(b.label)}</span>` +
        `</button>`
      );
    }).join('');

    const eraserActive = _selectedBrushId === '__eraser__';
    const eraserCls = eraserActive
      ? 'ot-paint-chip-active ring-2 ring-rose-400 bg-rose-500/25 text-rose-100 border-rose-400/70'
      : 'ot-paint-chip bg-slate-800/90 text-rose-300 border-rose-500/35 hover:bg-rose-950/60';

    const emptyHint = (!brushes.length && _paintCategory === 'notes')
      ? `<span class="shrink-0 text-[11px] text-slate-400 font-semibold px-2">Crea una nota primero para marcarla.</span>`
      : '';
    const prevScroller = bar.querySelector('[data-paint-scroller="1"]');
    const prevScrollLeft = prevScroller ? prevScroller.scrollLeft : 0;

    const shiftProfiles = (_paintCategory === 'shifts' && typeof window.getShiftProfilesList === 'function')
      ? (window.getShiftProfilesList() || [])
      : [];
    const activeProfId = getActiveProfileId();
    let profHeaderHtml = '';
    if (_paintCategory === 'shifts' && shiftProfiles.length >= 2) {
      const info = (typeof window.getShiftProfileBadgeInfo === 'function')
        ? window.getShiftProfileBadgeInfo(activeProfId)
        : { color: '#38BDF8', isCloudShared: false };
      const opts = shiftProfiles.map(p => {
        const lbl = (p.isCloudShared ? '☁ ' : '') + (p.name || 'Perfil');
        return `<option value="${safeEscape(p.id)}" ${p.id === activeProfId ? 'selected' : ''}>${safeEscape(lbl)}</option>`;
      }).join('');
      profHeaderHtml =
        `<div class="flex items-center gap-2 pb-1.5 mb-1 border-b border-slate-700/60 w-full">` +
          `<span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-300 shrink-0">` +
            `<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color:${safeEscape(info.color)}"></span>` +
            `<span>Pintando en:</span>` +
          `</span>` +
          `<select data-paint-profile-sel="1" aria-label="Perfil para pintar turnos" class="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-lg px-2 py-0.5 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-sky-400">${opts}</select>` +
        `</div>`;
    }

    bar.classList.toggle('flex-col', !!profHeaderHtml);
    bar.classList.toggle('items-stretch', !!profHeaderHtml);
    bar.classList.toggle('items-center', !profHeaderHtml);

    bar.innerHTML =
      profHeaderHtml +
      `<div class="flex items-center gap-2 w-full">` +
        `<div data-paint-scroller="1" class="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 flex-1">` +
          emptyHint +
          itemsHtml +
          (_paintCategory === 'shifts'
            ? `<button type="button" data-paint-colors="1" class="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border bg-slate-800/90 text-sky-300 border-sky-500/35 hover:bg-slate-700 transition-all active:scale-95"><i class="fa-solid fa-palette"></i><span>Colores</span></button>`
            : '') +
          `<button type="button" data-paint-brush="__eraser__" class="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all active:scale-95 ${eraserCls}">Borrar</button>` +
        `</div>` +
        `<button type="button" data-paint-done="1" class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm active:scale-95 transition-all">Listo</button>` +
      `</div>`;

    const newScroller = bar.querySelector('[data-paint-scroller="1"]');
    if (newScroller && prevScrollLeft > 0) {
      newScroller.scrollLeft = prevScrollLeft;
    }

    bar.classList.remove('hidden');
    syncPaintToggleButton();
  };

  window.toggleCalendarPaintMode = function (forceOrCategory) {
    let next = !window._otPaintModeActive;
    if (typeof forceOrCategory === 'boolean') {
      next = forceOrCategory;
    } else if (forceOrCategory === 'shifts' || forceOrCategory === 'notes') {
      if (window._otPaintModeActive && _paintCategory === forceOrCategory) {
        next = false;
      } else {
        _paintCategory = forceOrCategory;
        _selectedBrushId = forceOrCategory === 'notes' ? '' : 'preset_day';
        next = true;
      }
    }
    window._otPaintModeActive = next;
    window.renderCalendarPaintBar();
    if (next && typeof showToast === 'function') {
      const msg = _paintCategory === 'notes'
        ? 'Elige una de tus notas y toca los días para aplicar.'
        : 'Elige un turno o permiso y toca los días para aplicar.';
      showToast(_paintCategory === 'notes' ? 'Marcar Nota' : 'Marcar Turno', msg, 'fa-paintbrush', 'text-sky-400');
    }
  };

  window.paintCalendarDay = function (dateKey) {
    if (!dateKey || typeof dayDataMap === 'undefined' || !dayDataMap) return false;

    function removeSingleDayItem(dKey, itemIdx) {
      const arr = Array.isArray(dayDataMap[dKey]) ? dayDataMap[dKey] : [];
      const target = arr[itemIdx];
      if (!target) return false;
      if ((target.isShift || target.isDayOff) && target.id && typeof recordDeletedShiftIds === 'function') {
        recordDeletedShiftIds([target.id]);
      }
      arr.splice(itemIdx, 1);
      if (arr.length === 0) {
        delete dayDataMap[dKey];
      }
      if (typeof saveToLocalStorage === 'function') saveToLocalStorage();
      if (typeof renderMonthCalendar === 'function') renderMonthCalendar();
      if (typeof renderTodaySummaryStrip === 'function') renderTodaySummaryStrip();
      if (typeof window.syncOmniTaskWidgetData === 'function') window.syncOmniTaskWidgetData();
      window.renderCalendarPaintBar();
      return true;
    }

    function openPaintErasePicker(dKey, isRefresh) {
      const list = Array.isArray(dayDataMap[dKey]) ? dayDataMap[dKey] : [];
      const erasable = [];
      list.forEach((item, idx) => {
        if (item && !item.isBirthday && !item.isEvent) {
          erasable.push({ item, idx });
        }
      });
      if (erasable.length === 0) return false;
      if (!isRefresh && erasable.length === 1) {
        return removeSingleDayItem(dKey, erasable[0].idx);
      }

      let modal = document.getElementById('paint-erase-picker-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'paint-erase-picker-modal';
        modal.className = 'hidden fixed inset-0 z-[97] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4';
        modal.innerHTML =
          '<div class="w-full max-w-xs rounded-2xl bg-[#16181e] border border-slate-700/70 shadow-2xl p-4 space-y-3">' +
            '<div class="flex items-center justify-between">' +
              '<div>' +
                '<h3 class="text-sm font-black text-white">¿Qué quieres borrar?</h3>' +
                '<p id="paint-erase-date-lbl" class="text-[11px] text-slate-400"></p>' +
              '</div>' +
              '<button type="button" data-pe-close="1" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold">Cerrar</button>' +
            '</div>' +
            '<div id="paint-erase-items-list" class="space-y-1.5 max-h-60 overflow-y-auto"></div>' +
          '</div>';
        document.body.appendChild(modal);
        modal.addEventListener('click', function (e) {
          if (e.target === modal || e.target.closest('[data-pe-close]')) {
            modal.classList.add('hidden');
            return;
          }
          const delBtn = e.target.closest('[data-pe-idx]');
          if (delBtn) {
            const targetKey = modal.getAttribute('data-pe-date') || '';
            const idx = parseInt(delBtn.getAttribute('data-pe-idx'), 10);
            if (!isNaN(idx) && targetKey) {
              removeSingleDayItem(targetKey, idx);
              const remaining = (Array.isArray(dayDataMap[targetKey]) ? dayDataMap[targetKey] : [])
                .filter(it => it && !it.isBirthday && !it.isEvent);
              if (remaining.length === 0) {
                modal.classList.add('hidden');
              } else {
                openPaintErasePicker(targetKey, true);
              }
            }
          }
        });
      }

      modal.setAttribute('data-pe-date', dKey);
      const dateLbl = document.getElementById('paint-erase-date-lbl');
      if (dateLbl) dateLbl.textContent = dKey;
      const listBox = document.getElementById('paint-erase-items-list');
      if (listBox) {
        listBox.innerHTML = erasable.map(({ item, idx }) => {
          const dotColor = /^#[0-9a-fA-F]{3,8}$/.test(String(item.color || '')) ? item.color : '#64748B';
          const title = String(item.title || item.text || 'Elemento');
          const timeInfo = (item.isShift && item.shiftStart)
            ? `${item.shiftStart}${item.shiftEnd ? '–' + item.shiftEnd : ''}`
            : (item.noteTime || (item.isShift ? 'Turno' : 'Nota'));
          return (
            `<button type="button" data-pe-idx="${idx}" class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-rose-950/50 border border-slate-700/70 hover:border-rose-500/50 text-left transition active:scale-98">` +
              `<span class="flex items-center gap-2 min-w-0">` +
                `<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color:${safeEscape(dotColor)}"></span>` +
                `<span class="min-w-0">` +
                  `<span class="block text-xs font-bold text-white truncate">${safeEscape(title)}</span>` +
                  `<span class="block text-[11px] text-slate-400">${safeEscape(timeInfo)}</span>` +
                `</span>` +
              `</span>` +
              `<span class="text-xs font-extrabold text-rose-400 shrink-0">Borrar</span>` +
            `</button>`
          );
        }).join('');
      }
      modal.classList.remove('hidden');
      return true;
    }

    if (_selectedBrushId === '__eraser__') {
      return openPaintErasePicker(dateKey);
    } else {
      const brushes = collectAllBrushes();
      const brush = brushes.find(b => b.id === _selectedBrushId) || brushes[0];
      if (!brush) return false;

      if (brush.isShift && typeof window.hasMasterProfile === 'function' && !window.hasMasterProfile()) {
        if (typeof window.openMasterProfileModal === 'function') {
          window.openMasterProfileModal(false);
        }
        if (typeof showToast === 'function') {
          showToast('Perfil requerido', 'Crea tu Perfil Principal antes de marcar turnos.', 'fa-user-plus', 'text-sky-400');
        }
        return false;
      }

      if (!Array.isArray(dayDataMap[dateKey])) {
        dayDataMap[dateKey] = [];
      }
      const list = dayDataMap[dateKey];
      const profileId = getActiveProfileId();
      const brushSig = normalizeBrushSignature(brush);

      if (brush.isShift) {
        const alreadySame = list.some(n =>
          n && (n.isShift || n.isDayOff) &&
          (n.shiftProfileId || 'sp_1') === profileId &&
          normalizeBrushSignature(n) === brushSig
        );
        if (alreadySame) return false;

        // Conservar turnos/notas ya existentes en el día al pintar uno nuevo

        const shiftEntry = {
          id: makeId(),
          repeatGroupId: null,
          title: brush.title,
          text: brush.title,
          description: brush.description || '',
          noteTime: '',
          abbrev: brush.abbrev || brush.title.slice(0, 2).toUpperCase(),
          color: brush.color || '#14B8A6',
          isShift: true,
          isBirthday: false,
          isEvent: false,
          isFavorite: false,
          eventTypes: [],
          repeat: 'none',
          alarmEnabled: false,
          alarmTime: '09:00',
          shiftProfileId: profileId,
          shiftType: brush.shiftType || brush.title,
          shiftStart: brush.shiftStart || '',
          shiftEnd: brush.shiftEnd || '',
          hours: Number(brush.hours) || 0,
          mins: Number(brush.mins) || 0,
          shiftStatus: brush.shiftStatus || 'regular',
          isExtra: !!brush.isExtra
        };
        if (brush.isDayOff) {
          shiftEntry.isDayOff = true;
          shiftEntry.isDayMarker = true;
          shiftEntry.markerType = brush.markerType || 'dayOff';
        }
        if (brush.shiftPermissionType) {
          shiftEntry.shiftPermissionType = brush.shiftPermissionType;
        }
        dayDataMap[dateKey].push(shiftEntry);
      } else {
        const alreadySameNote = list.some(n => n && !n.isShift && !n.isDayOff && normalizeBrushSignature(n) === brushSig);
        if (alreadySameNote) return false;

        dayDataMap[dateKey].push({
          id: makeId(),
          repeatGroupId: null,
          title: brush.title,
          text: brush.title,
          description: brush.description || '',
          noteTime: brush.noteTime || '',
          abbrev: brush.abbrev || brush.title.slice(0, 2).toUpperCase(),
          color: brush.color || '#0EA5E9',
          isShift: false,
          isBirthday: false,
          isEvent: false,
          isFavorite: false,
          eventTypes: [],
          repeat: 'none',
          alarmEnabled: false,
          alarmTime: '09:00'
        });
      }
    }

    if (typeof saveToLocalStorage === 'function') saveToLocalStorage();
    if (typeof renderMonthCalendar === 'function') renderMonthCalendar();
    if (typeof renderTodaySummaryStrip === 'function') renderTodaySummaryStrip();
    if (typeof window.syncOmniTaskWidgetData === 'function') window.syncOmniTaskWidgetData();
    window.renderCalendarPaintBar();
    return true;
  };

  function canonicalShiftKey(status, permType, shiftType, title) {
    const st = String(status || 'regular');
    if (st === 'dayOff') return 'status:dayOff';
    if (st === 'medicalLeave') return 'status:medicalLeave';
    if (st === 'specialPermission') {
      return permType === 'vacation' ? 'status:vacation' : 'status:administrative';
    }
    const label = String(shiftType || title || '').trim().toLowerCase();
    return label ? ('type:' + label) : '';
  }

  window.findConflictingShiftColorOwner = function (colorHex, opts) {
    const target = String(colorHex || '').trim().toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(target)) return null;
    const info = opts || {};
    const myKey = canonicalShiftKey(info.shiftStatus, info.shiftPermissionType, info.shiftType, info.title);

    // 1. Preset brushes (active effective colors)
    const effPresets = getEffectivePresets();
    for (let i = 0; i < effPresets.length; i++) {
      const b = effPresets[i];
      if (!b || String(b.color || '').trim().toUpperCase() !== target) continue;
      const bKey = canonicalShiftKey(b.shiftStatus, b.shiftPermissionType, b.shiftType, b.title);
      if (bKey && bKey !== myKey) return b.label || b.title;
    }

    // 2. Existing shifts in dayDataMap (covers custom shifts and customized colors)
    const map = (typeof dayDataMap !== 'undefined' && dayDataMap && typeof dayDataMap === 'object')
      ? dayDataMap
      : (window.dayDataMap || {});
    const keys = Object.keys(map);
    for (let i = 0; i < keys.length; i++) {
      const list = map[keys[i]];
      if (!Array.isArray(list)) continue;
      for (let j = 0; j < list.length; j++) {
        const it = list[j];
        if (!it || !(it.isShift || it.isDayOff)) continue;
        if (info.editingId && it.id === info.editingId) continue;
        const c = String(it.color || '').trim().toUpperCase();
        if (c !== target) continue;
        const itKey = canonicalShiftKey(it.shiftStatus || (it.isDayOff ? 'dayOff' : 'regular'), it.shiftPermissionType, it.shiftType, it.title || it.text);
        if (itKey && itKey !== myKey) {
          return String(it.shiftType || it.title || it.text || 'otro turno').trim();
        }
      }
    }
    return null;
  };



  function applyPresetColorToExistingShifts(preset, newColor) {
    if (!preset || !newColor) return 0;
    const targetKey = canonicalShiftKey(preset.shiftStatus, preset.shiftPermissionType, preset.shiftType, preset.title);
    if (!targetKey) return 0;
    const map = (typeof dayDataMap !== 'undefined' && dayDataMap && typeof dayDataMap === 'object')
      ? dayDataMap
      : (window.dayDataMap || {});
    let changed = 0;
    Object.keys(map).forEach(dk => {
      const list = map[dk];
      if (!Array.isArray(list)) return;
      list.forEach(it => {
        if (!it || !(it.isShift || it.isDayOff)) return;
        const k = canonicalShiftKey(it.shiftStatus || (it.isDayOff ? 'dayOff' : 'regular'), it.shiftPermissionType, it.shiftType, it.title || it.text);
        if (k === targetKey && String(it.color || '').toUpperCase() !== newColor.toUpperCase()) {
          it.color = newColor.toUpperCase();
          changed++;
        }
      });
    });
    if (changed > 0 && typeof saveToLocalStorage === 'function') saveToLocalStorage();
    if (typeof renderMonthCalendar === 'function') renderMonthCalendar();
    if (typeof renderTodaySummaryStrip === 'function') renderTodaySummaryStrip();
    if (typeof window.syncOmniTaskWidgetData === 'function') window.syncOmniTaskWidgetData();
    return changed;
  }

  function applyAllEffectivePresetColorsToExistingShifts() {
    getEffectivePresets().forEach(b => applyPresetColorToExistingShifts(b, b.color));
  }

  function renderShiftPresetColorsRows(modal) {
    const listBox = modal.querySelector('#spc-list');
    if (!listBox) return;
    const eff = getEffectivePresets();
    listBox.innerHTML = eff.map(b =>
      `<div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/70">` +
        `<div class="flex items-center gap-2 min-w-0">` +
          `<span class="inline-flex items-center justify-center w-9 h-6 rounded-md text-[11px] font-black text-slate-950 shrink-0" style="background-color:${safeEscape(b.color)}">${safeEscape(b.abbrev)}</span>` +
          `<span class="text-xs font-bold text-slate-100 truncate">${safeEscape(b.label)}</span>` +
        `</div>` +
        `<label class="inline-flex items-center gap-1.5 cursor-pointer shrink-0">` +
          `<span class="text-[11px] font-mono text-slate-400">${safeEscape(b.color)}</span>` +
          `<input type="color" data-spc-color="${safeEscape(b.id)}" value="${safeEscape(b.color)}" class="w-7 h-7 rounded cursor-pointer bg-transparent border-0 p-0" aria-label="Color de ${safeEscape(b.label)}">` +
        `</label>` +
      `</div>`
    ).join('');
  }

  window.openShiftPresetColorsModal = function () {
    let modal = document.getElementById('shift-preset-colors-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'shift-preset-colors-modal';
      modal.className = 'hidden fixed inset-0 z-[98] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4';
      modal.innerHTML =
        `<div class="w-full max-w-sm max-h-[88vh] overflow-y-auto rounded-2xl bg-[#16181e] border border-slate-700/70 shadow-2xl p-4 space-y-3">` +
          `<div class="flex items-center justify-between">` +
            `<div>` +
              `<h3 class="text-sm font-black text-white">Colores de Turnos</h3>` +
              `<p class="text-[11px] text-slate-400">Cada turno mantiene un color único</p>` +
            `</div>` +
            `<button type="button" data-spc-close="1" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>` +
          `</div>` +
          `<div id="spc-list" class="space-y-1.5"></div>` +
          `<div class="flex gap-2 pt-1">` +
            `<button type="button" data-spc-reset="1" class="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold">Restablecer</button>` +
            `<button type="button" data-spc-close="1" class="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black">Listo</button>` +
          `</div>` +
        `</div>`;
      document.body.appendChild(modal);

      modal.addEventListener('click', function (e) {
        if (e.target === modal || e.target.closest('[data-spc-close]')) {
          modal.classList.add('hidden');
          return;
        }
        if (e.target.closest('[data-spc-reset]')) {
          saveCustomPresetColors({});
          applyAllEffectivePresetColorsToExistingShifts();
          renderShiftPresetColorsRows(modal);
          window.renderCalendarPaintBar();
          if (typeof showToast === 'function') {
            showToast('Colores restablecidos', 'Volviste a la paleta predeterminada sin repetidos.', 'fa-rotate-left', 'text-sky-400');
          }
        }
      });

      modal.addEventListener('change', function (e) {
        const inp = e.target.closest('[data-spc-color]');
        if (!inp) return;
        const pid = inp.getAttribute('data-spc-color');
        const nextColor = String(inp.value || '').trim().toUpperCase();
        const preset = PRESET_BRUSHES.find(b => b.id === pid);
        if (!preset || !/^#[0-9A-F]{6}$/.test(nextColor)) return;

        const owner = window.findConflictingShiftColorOwner(nextColor, {
          shiftStatus: preset.shiftStatus,
          shiftPermissionType: preset.shiftPermissionType,
          shiftType: preset.shiftType,
          title: preset.title
        });
        if (owner) {
          inp.value = getPresetColor(preset);
          if (typeof showToast === 'function') {
            showToast('Color ya en uso', `Ese color ya está asignado a "${owner}". Elige otro.`, 'fa-ban', 'text-amber-400');
          }
          return;
        }

        const custom = loadCustomPresetColors();
        custom[pid] = nextColor;
        saveCustomPresetColors(custom);
        applyPresetColorToExistingShifts(preset, nextColor);
        renderShiftPresetColorsRows(modal);
        window.renderCalendarPaintBar();
      });
    }
    renderShiftPresetColorsRows(modal);
    modal.classList.remove('hidden');
  };

})();
