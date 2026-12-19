// Núcleo principal de OmniTask (continuación de js/01a-core-bootstrap.js)
    let _paywallTeaserView = null;
    let _paywallPendingView = null;
    let _versionTapCount = 0;
    let _versionTapTimer = null;
    let turnsSubTab = 'upcoming';
    let turnsStatsMode = 'month';
    let turnsStatsDate = new Date();
    let expandedShiftTypes = new Set();
    let selectedShiftStatsName = null;
    let selectedControlStatsPerson = null;
    let expandedControlStatsPeople = new Set();
    let copiedNote = null;
    const selectedPasteDateKeys = new Set();
    let pasteRangeStartDateKey = null;
    let summaryMode = 'month';
    let summaryCategory = 'labels';
    let notesTab = 'next';
    let birthdayFilterTab = 'upcoming';
    let summaryDate = new Date();
    let deferredPrompt = null;
    let noteIdPendingDelete = null;
    // Variables de Estado de Medicamentos
    const STORAGE_KEY_MEDS = 'mimedicina_meds_v2';
    const STORAGE_KEY_LOGS = 'mimedicina_logs_v2';
    const STORAGE_KEY_CONTROLS = 'mimedicina_controls_v1';
    window.OmniTaskStore = {
      getStr(key, fallback = null) {
        try { return localStorage.getItem(key) ?? fallback; } catch (_) { return fallback; }
      },
      setStr(key, val) {
        try { localStorage.setItem(key, String(val)); return true; } catch (_) { return false; }
      },
      getJSON(key, fallback = null) {
        try {
          const raw = localStorage.getItem(key);
          return raw ? JSON.parse(raw) : fallback;
        } catch (_) { return fallback; }
      },
      setJSON(key, obj) {
        try { localStorage.setItem(key, JSON.stringify(obj)); return true; } catch (_) { return false; }
      },
      remove(key) {
        try { localStorage.removeItem(key); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      }
    };
    function readStoredValue(key, fallback = null) {
      try {
        return localStorage.getItem(key) ?? fallback;
      } catch (error) {
        console.warn(`No se pudo leer ${key} desde el almacenamiento local.`, error);
        return fallback;
      }
    }

// [Modularizado -> js/36-themes-avatars.js]
    const LOCAL_CAL_HIDDEN_KEY = 'omnitask_local_cal_hidden_v1';
    function loadLocalCalHiddenMap() {
      try {
        const raw = JSON.parse(window.OmniStore.get(LOCAL_CAL_HIDDEN_KEY) || '{}');
        return (raw && typeof raw === 'object') ? raw : {};
      } catch (_) { return {}; }
    }
    window.isEntityShownInLocalCalendar = function (kind, id, legacyShowInCal) {
      if (!id) return legacyShowInCal !== false;
      const map = loadLocalCalHiddenMap();
      const key = `${kind}:${id}`;
      if (Object.prototype.hasOwnProperty.call(map, key)) {
        return map[key] !== false;
      }
      return legacyShowInCal !== false;
    };
    window.setEntityShownInLocalCalendar = function (kind, id, shown) {
      if (!id) return;
      const map = loadLocalCalHiddenMap();
      map[`${kind}:${id}`] = !!shown;
      try { window.OmniStore.set(LOCAL_CAL_HIDDEN_KEY, JSON.stringify(map)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
    };

    window.getOmniTaskAvatarHtml = function (avatarId, fallbackEmoji = '🧑', px = 22) {
      if (avatarId && avatarId !== 'emoji') {
        const found = window.OMNITASK_AVATARS.find(a => a.id === avatarId);
        if (found) {
          return `<img src="${found.img}" alt="${typeof escapeHtml === 'function' ? escapeHtml(found.name) : found.name}" style="width:${px}px;height:${px}px;border-radius:9999px;object-fit:cover;display:inline-block;vertical-align:middle;" />`;
        }
      }
      return `<span>${fallbackEmoji || '🧑'}</span>`;
    };
    window.getOmniTaskHeroAvatarHtml = function (avatarId, fallbackEmoji = '🧑') {
      if (avatarId && avatarId !== 'emoji') {
        const found = window.OMNITASK_AVATARS.find(a => a.id === avatarId);
        if (found) {
          return `<img src="${found.img}" alt="${typeof escapeHtml === 'function' ? escapeHtml(found.name) : found.name}" style="width:100%;height:100%;border-radius:inherit;object-fit:cover;display:block;" />`;
        }
      }
      return null;
    };
    window.switchAvatarPickerTab = function (gridId, selectedId, onSelectFnName, tab) {
      const grid = document.getElementById(gridId);
      if (!grid) return;
      grid.dataset.otTab = (tab === 'navidad' || tab === 'anonuevo') ? tab : 'general';
      grid.dataset.otOpen = '1';
      window.renderOmniTaskAvatarPickerGrid(gridId, selectedId, onSelectFnName);
    };
    window.renderOmniTaskAvatarPickerGrid = function (gridId, selectedId, onSelectFnName) {
      const grid = document.getElementById(gridId);
      if (!grid) return;
      const cur = selectedId || 'emoji';
      const catByGrid = {
        'turns-profile-avatar-grid': 'turns',
        'bt-profile-avatar-grid': 'baby',
        'pet-profile-avatar-grid': 'pets',
        'health-patient-avatar-grid': 'simple',
        'veh-profile-avatar-grid': 'simple',
        'bills-profile-avatar-grid': 'simple',
        'fit-profile-avatar-grid': 'simple',
        'mp-avatar-grid': 'simple'
      };
      const targetCat = catByGrid[gridId] || '';
      const selAv = cur !== 'emoji' ? window.OMNITASK_AVATARS.find(a => a.id === cur) : null;
      const activeTab = grid.dataset.otTab || (selAv && (selAv.cat === 'navidad' || selAv.cat === 'anonuevo') ? selAv.cat : 'general');
      const navidadAvs = window.OMNITASK_AVATARS.filter(a => a.cat === 'navidad');
      const anonuevoAvs = window.OMNITASK_AVATARS.filter(a => a.cat === 'anonuevo');
      const generalAvs = targetCat
        ? window.OMNITASK_AVATARS.filter(a => a.cat === targetCat || (a.id === cur && a.cat !== 'navidad' && a.cat !== 'anonuevo'))
        : window.OMNITASK_AVATARS.filter(a => a.cat === 'simple' || a.cat === 'turns' || a.cat === 'extra' || (a.id === cur && a.cat !== 'navidad' && a.cat !== 'anonuevo'));

      const previewHtml = selAv
        ? `<img src="${selAv.img}" alt="${escapeHtml(selAv.name)}" class="w-8 h-8 rounded-full object-cover object-top bg-slate-800 shrink-0">`
        : `<span class="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-sm shrink-0">😀</span>`;

      let bar = document.getElementById(`${gridId}-toggle`);
      if (!bar && grid.parentNode) {
        bar = document.createElement('button');
        bar.type = 'button';
        bar.id = `${gridId}-toggle`;
        bar.className = 'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-700 hover:border-cyan-500/60 text-left transition-all mb-1.5';
        grid.parentNode.insertBefore(bar, grid);
      }
      let navHeaderEl = document.getElementById(`${gridId}-tabs`);
      if (!navHeaderEl && grid.parentNode) {
        navHeaderEl = document.createElement('div');
        navHeaderEl.id = `${gridId}-tabs`;
        navHeaderEl.className = 'flex items-center justify-between gap-2 mb-2 px-1';
        grid.parentNode.insertBefore(navHeaderEl, grid);
      }
      const wasOpen = grid.dataset.otOpen === '1';
      grid.classList.toggle('hidden', !wasOpen);
      const lang = (typeof window.getOmniTaskLang === 'function') ? window.getOmniTaskLang() : 'es';
      const navLbl = lang === 'en' ? 'Christmas' : (lang === 'pt' ? 'Natal' : 'Navidad');
      const nyLbl = lang === 'en' ? 'New Year' : (lang === 'pt' ? 'Ano Novo' : 'Año Nuevo');
      const backLbl = lang === 'en' ? 'Back' : (lang === 'pt' ? 'Voltar' : 'Volver');
      const isSeasonalTab = (activeTab === 'navidad' || activeTab === 'anonuevo');

      if (navHeaderEl) {
        navHeaderEl.classList.toggle('hidden', !(wasOpen && isSeasonalTab));
        const badgeHtml = activeTab === 'anonuevo'
          ? `<span class="text-xs font-extrabold text-amber-300">🎆 ${nyLbl} (${anonuevoAvs.length})</span>`
          : `<span class="text-xs font-extrabold text-red-300">🎄 ${navLbl} (${navidadAvs.length})</span>`;
        navHeaderEl.innerHTML = `
          <button type="button" data-action="switchAvatarPickerTab" data-args="${escapeHtml(JSON.stringify([gridId, cur, onSelectFnName, 'general']))}" class="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 active:scale-95">← ${backLbl}</button>
          ${badgeHtml}
        `;
      }
      if (bar) {
        const lbl = lang === 'en' ? 'Choose avatar' : (lang === 'pt' ? 'Escolher avatar' : 'Elegir avatar');
        bar.innerHTML = `<span class="flex items-center gap-2.5 min-w-0">${previewHtml}<span class="text-xs font-bold text-slate-200 truncate">${lbl}</span></span><span class="text-xs font-bold text-cyan-300 shrink-0">${wasOpen ? '▴' : '▾'}</span>`;
        window.otSetClick(bar, function () {
          const nextOpen = grid.classList.contains('hidden');
          grid.dataset.otOpen = nextOpen ? '1' : '0';
          grid.classList.toggle('hidden', !nextOpen);
          if (navHeaderEl) navHeaderEl.classList.toggle('hidden', !(nextOpen && isSeasonalTab));
          const chev = bar.lastElementChild;
          if (chev) chev.textContent = nextOpen ? '▴' : '▾';
        });
      }

      if (activeTab === 'navidad' || activeTab === 'anonuevo') {
        const seasonalList = activeTab === 'anonuevo' ? anonuevoAvs : navidadAvs;
        grid.innerHTML = seasonalList.map(a => `
          <button type="button" data-action="pickAvatarAndClose" data-args="${escapeHtml(JSON.stringify([gridId, onSelectFnName, a.id]))}" aria-label="${escapeHtml(a.name)}" class="p-1.5 rounded-xl border flex items-center justify-center transition ${cur === a.id ? 'ot-avatar-selected border-cyan-400' : 'border-slate-700 bg-slate-950/70'}">
            <img src="${a.img}" alt="${escapeHtml(a.name)}" loading="lazy" class="w-11 h-11 rounded-full object-cover object-top bg-slate-800">
          </button>
        `).join('');
      } else {
        const emojiBtn = `<button type="button" data-action="pickAvatarAndClose" data-args="${escapeHtml(JSON.stringify([gridId, onSelectFnName, 'emoji']))}" aria-label="Usar ícono" class="p-1.5 rounded-xl border flex items-center justify-center transition ${cur === 'emoji' ? 'ot-avatar-selected border-cyan-400' : 'border-slate-700 bg-slate-950/70'}"><div class="w-11 h-11 rounded-full bg-slate-800 flex items-center justify-center text-base">😀</div></button>`;
        const showNavidadTile = isChristmasSeason() || (selAv && selAv.cat === 'navidad');
        const navidadTile = showNavidadTile ? `<button type="button" data-action="switchAvatarPickerTab" data-args="${escapeHtml(JSON.stringify([gridId, cur, onSelectFnName, 'navidad']))}" aria-label="${escapeHtml(navLbl)}" class="ot-avatar-navidad-tile"><div class="w-8 h-8 rounded-full bg-red-600/30 flex items-center justify-center text-lg leading-none">🎄</div><span class="ot-avatar-navidad-tile-label">${escapeHtml(navLbl)}</span></button>` : '';
        const showNYTile = isNewYearSeason() || (selAv && selAv.cat === 'anonuevo');
        const nyTile = showNYTile ? `<button type="button" data-action="switchAvatarPickerTab" data-args="${escapeHtml(JSON.stringify([gridId, cur, onSelectFnName, 'anonuevo']))}" aria-label="${escapeHtml(nyLbl)}" class="ot-avatar-anonuevo-tile"><div class="w-8 h-8 rounded-full bg-amber-500/25 flex items-center justify-center text-lg leading-none">🎆</div><span class="ot-avatar-anonuevo-tile-label">${escapeHtml(nyLbl)}</span></button>` : '';
        grid.innerHTML = emojiBtn + nyTile + navidadTile +
          generalAvs.map(a => `
            <button type="button" data-action="pickAvatarAndClose" data-args="${escapeHtml(JSON.stringify([gridId, onSelectFnName, a.id]))}" aria-label="${escapeHtml(a.name)}" class="p-1.5 rounded-xl border flex items-center justify-center transition ${cur === a.id ? 'ot-avatar-selected border-cyan-400' : 'border-slate-700 bg-slate-950/70'}">
              <img src="${a.img}" alt="${escapeHtml(a.name)}" loading="lazy" class="w-11 h-11 rounded-full object-cover object-top bg-slate-800">
            </button>
          `).join('');
      }
    };


    let timeFormat = readStoredValue('cal_time_format', '24') === 'ampm' ? 'ampm' : '24';
    let weekStart = readStoredValue('cal_week_start', '1') === '0' ? 0 : 1; // 0 = domingo, 1 = lunes
    const WEEKDAY_LABELS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
    const WEEKDAY_LETTERS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
    function renderWeekdayHeader() {
      const header = document.getElementById('weekdays-header');
      if (!header) return;
      header.innerHTML = '';
      for (let k = 0; k < 7; k++) {
        const dow = (weekStart + k) % 7;
        const isWeekend = dow === 0 || dow === 6;
        const el = document.createElement('div');
        el.className = isWeekend ? 'py-2 bg-[#C81E1E] text-white font-black' : 'py-2 bg-[#1e293b] text-slate-300';
        el.textContent = WEEKDAY_LABELS[dow];
        header.appendChild(el);
      }
    }
    function setWeekStart(value) {
      weekStart = String(value) === '0' ? 0 : 1;
      try {
        window.OmniStore.set('cal_week_start', String(weekStart));
      } catch (error) {
        console.error('No se pudo guardar el inicio de semana.', error);
        showToast('No se pudo guardar', 'El cambio se aplicará hasta cerrar esta página.', 'fa-triangle-exclamation', 'text-red-400');
      }
      renderAll();
    }
    const TAB_VISIBILITY_KEY = 'cal_tab_visibility';
    const DEFAULT_SUBTAB_VIS = { turns: true, bills: true, vehicles: true, meds: true, baby: true, pets: true, fitness: true };
    let tabVisibility = (() => {
      const defaults = { vehicles: true, meds: true, subTabs: { ...DEFAULT_SUBTAB_VIS } };
      try {
        const saved = JSON.parse(readStoredValue(TAB_VISIBILITY_KEY, '{}'));
        if (saved && typeof saved === 'object') {
          // Eventos queda siempre visible
          if (saved.birthdays !== undefined) {
            delete saved.birthdays;
            try { window.OmniStore.set(TAB_VISIBILITY_KEY, JSON.stringify(saved)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
          }
          ['vehicles', 'meds'].forEach(key => {
            if (typeof saved[key] === 'boolean') defaults[key] = saved[key];
          });
          if (saved.subTabs && typeof saved.subTabs === 'object') {
            Object.keys(DEFAULT_SUBTAB_VIS).forEach(sk => {
              if (typeof saved.subTabs[sk] === 'boolean') defaults.subTabs[sk] = saved.subTabs[sk];
            });
          } else {
            if (defaults.vehicles === false) { defaults.subTabs.turns = false; defaults.subTabs.bills = false; defaults.subTabs.vehicles = false; }
            if (defaults.meds === false) { defaults.subTabs.meds = false; defaults.subTabs.baby = false; defaults.subTabs.pets = false; }
          }
        }
      } catch (error) {
        console.warn('No se pudo leer la visibilidad de los menús.', error);
      }
      return defaults;
    })();

    window.isSubTabVisible = function (subKey) {
      if (typeof hasFullAccess === 'function' && !hasFullAccess()) return true;
      const subs = tabVisibility && tabVisibility.subTabs;
      return !subs || subs[subKey] !== false;
    };

    function isTabVisible(view) {
      if (view === 'birthdays') return true;
      if (typeof hasFullAccess === 'function' && !hasFullAccess()) return true;
      if (view === 'vehicles') return ['turns', 'bills', 'vehicles'].some(k => window.isSubTabVisible(k));
      if (view === 'meds') return ['meds', 'baby', 'pets', 'fitness'].some(k => window.isSubTabVisible(k));
      return !Object.prototype.hasOwnProperty.call(tabVisibility, view) || tabVisibility[view] !== false;
    }

    window.toggleSettingsSubTabsPanel = function (group) {
      const el = document.getElementById(`tab-vis-subs-${group}`);
      const ch = document.getElementById(`tab-vis-chev-${group}`);
      if (!el) return;
      const open = el.classList.toggle('hidden');
      if (ch) ch.textContent = open ? '▾' : '▴';
    };

    function applyTabVisibility() {
      if (typeof applyNavBarPosition === 'function') applyNavBarPosition();
      if (typeof applyNavFeedbackUI === 'function') applyNavFeedbackUI();
      applyPlanLocks();
      const groups = {
        vehicles: ['turns', 'bills', 'vehicles'],
        meds: ['meds', 'baby', 'pets', 'fitness']
      };
      Object.keys(groups).forEach(key => {
        const vis = isTabVisible(key);
        const button = document.getElementById(`tab-${key}-btn`);
        if (button) button.style.display = vis ? '' : 'none';
        const toggle = document.getElementById(`tab-visible-${key}`);
        if (toggle) toggle.checked = vis;
        const subKeys = groups[key];
        const onCount = subKeys.filter(sk => window.isSubTabVisible(sk)).length;
        const modeLbl = document.getElementById(`tab-vis-mode-${key}`);
        if (modeLbl) {
          modeLbl.textContent = onCount === subKeys.length ? 'Todas' : (onCount === 0 ? 'Oculta' : `${onCount} de ${subKeys.length}`);
        }
        subKeys.forEach(sk => {
          const sVis = window.isSubTabVisible(sk);
          const sb = document.getElementById(`subtab-vis-${sk}`);
          if (sb) sb.checked = sVis;
          const btnId = (key === 'vehicles') ? `mf-subtab-${sk}` : `care-subtab-${sk}`;
          const sBtn = document.getElementById(btnId);
          if (sBtn) sBtn.style.display = sVis ? '' : 'none';
        });
        const subBar = document.getElementById(key === 'vehicles' ? 'mf-subtabs-bar' : 'care-subtabs-bar');
        if (subBar) {
          subBar.style.gridTemplateColumns = (subBar.id === 'care-subtabs-bar' && onCount === 4) ? 'minmax(0,0.95fr) minmax(0,0.85fr) minmax(0,1.22fr) minmax(0,0.98fr)' : `repeat(${Math.max(onCount, 1)}, minmax(0, 1fr))`;
        }
      });
      const tDayBtn = document.getElementById('day-add-turns-btn');
      if (tDayBtn) tDayBtn.style.display = window.isSubTabVisible('turns') ? '' : 'none';
      const mDayBtn = document.getElementById('day-add-meds-btn');
      if (mDayBtn) mDayBtn.style.display = window.isSubTabVisible('meds') ? '' : 'none';
      const dayActions = document.getElementById('day-add-actions');
      if (dayActions) {
        const visibleButtons = Array.from(dayActions.children).filter(child => child.style.display !== 'none').length;
        dayActions.style.gridTemplateColumns = `repeat(${Math.max(visibleButtons, 1)}, minmax(0, 1fr))`;
      }
      if (typeof window.updateOmniTaskNavSlider === 'function') {
        requestAnimationFrame(() => window.updateOmniTaskNavSlider());
      }
    }

    const NAV_FEEDBACK_KEY = 'omnitask_nav_feedback_v1';
    let _navAudioCtx = null;

    function getNavFeedbackMode() {
      try {
        const v = window.OmniStore.get(NAV_FEEDBACK_KEY);
        if (v === 'vibrate' || v === 'sound' || v === 'both' || v === 'off') return v;
      } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      return 'vibrate';
    }

    function applyNavFeedbackUI() {
      const sel = document.getElementById('nav-feedback-setting');
      if (sel) sel.value = getNavFeedbackMode();
    }

    let _lastNavFeedbackTs = 0;

    function playSubtleNavSound() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!_navAudioCtx) _navAudioCtx = new AudioCtx();
        const triggerTone = () => {
          try {
            const now = _navAudioCtx.currentTime;
            const osc = _navAudioCtx.createOscillator();
            const gain = _navAudioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(720, now);
            osc.frequency.exponentialRampToValueAtTime(440, now + 0.055);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.exponentialRampToValueAtTime(0.32, now + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
            osc.connect(gain);
            gain.connect(_navAudioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.08);
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
        };
        if (_navAudioCtx.state === 'suspended') {
          _navAudioCtx.resume().then(triggerTone).catch(() => {});
        } else {
          triggerTone();
        }
      } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
    }

    function playNavFeedback(forceMode) {
      const mode = forceMode || getNavFeedbackMode();
      if (mode === 'off') return;
      const nowMs = Date.now();
      if (!forceMode && nowMs - _lastNavFeedbackTs < 65) return;
      _lastNavFeedbackTs = nowMs;
      if (mode === 'vibrate' || mode === 'both') {
        try {
          if (window.OmniTaskNative && typeof window.OmniTaskNative.performHapticTap === 'function') {
            window.OmniTaskNative.performHapticTap();
          } else if (navigator.vibrate) {
            navigator.vibrate(25);
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      }
      if (mode === 'sound' || mode === 'both') {
        try {
          if (window.OmniTaskNative && typeof window.OmniTaskNative.playNativeClickSound === 'function') {
            window.OmniTaskNative.playNativeClickSound();
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
        playSubtleNavSound();
      }
    }

    function setNavFeedbackMode(mode) {
      const valid = (mode === 'vibrate' || mode === 'sound' || mode === 'both' || mode === 'off') ? mode : 'vibrate';
      try { window.OmniStore.set(NAV_FEEDBACK_KEY, valid); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      applyNavFeedbackUI();
      if (valid !== 'off') playNavFeedback(valid);
    }

    document.addEventListener('click', function (ev) {
      const target = ev.target && ev.target.closest
        ? ev.target.closest('button, [role="button"], [role="tab"], #calendar-grid > div, label.cursor-pointer')
        : null;
      if (target && !target.disabled && target.id !== 'nav-feedback-setting') {
        playNavFeedback();
      }
    }, true);

    const NAV_POSITION_KEY = 'omnitask_nav_position_v1';

    function applyNavBarPosition() {
      let pos = 'top';
      try { pos = window.OmniStore.get(NAV_POSITION_KEY) === 'bottom' ? 'bottom' : 'top'; } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      document.documentElement.classList.toggle('nav-bottom', pos === 'bottom');
      const sel = document.getElementById('nav-position-setting');
      if (sel) sel.value = pos;
    }

    function setNavBarPosition(pos) {
      const val = pos === 'bottom' ? 'bottom' : 'top';
      try { window.OmniStore.set(NAV_POSITION_KEY, val); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      applyNavBarPosition();
      showToast('Barra de menús actualizada', val === 'bottom' ? 'Ahora la barra está abajo para usar con una mano.' : 'Ahora la barra está arriba (modo clásico).', 'fa-circle-check', 'text-teal-400');
    }

    function setTabVisibility(key, visible) {
      if (!Object.prototype.hasOwnProperty.call(tabVisibility, key)) return;
      if (typeof requirePremiumFeature === 'function' && !requirePremiumFeature('tabs')) {
        const cb = document.getElementById(`tab-visible-${key}`);
        if (cb) cb.checked = true;
        return;
      }
      const v = visible === true;
      tabVisibility[key] = v;
      if (!tabVisibility.subTabs) tabVisibility.subTabs = { ...DEFAULT_SUBTAB_VIS };
      const groupMap = { vehicles: ['turns', 'bills', 'vehicles'], meds: ['meds', 'baby', 'pets', 'fitness'] };
      (groupMap[key] || []).forEach(sk => { tabVisibility.subTabs[sk] = v; });
      try {
        window.OmniStore.set(TAB_VISIBILITY_KEY, JSON.stringify(tabVisibility));
      } catch (error) {
        console.error('No se pudo guardar la visibilidad de los menús.', error);
        showToast('No se pudo guardar', 'El cambio se aplicará hasta cerrar esta página.', 'fa-triangle-exclamation', 'text-red-400');
      }
      applyTabVisibility();
      const dlg = document.querySelector('#settings-modal > [role="dialog"]');
      if (dlg) dlg.scrollTop = 0;
      if (!v && (groupMap[key] || []).includes(activeView)) switchView('month');
    }

    const SETTINGS_SUB_TITLES = {
      appearance: 'Apariencia y Navegación',
      prefs: 'Preferencias del Calendario',
      backups: 'Respaldos y Sincronización',
      privacy: 'Privacidad y Aviso Médico'
    };
    window.backToSettingsHome = function () {
      const home = document.getElementById('settings-home-view');
      const wrap = document.getElementById('settings-subview-wrap');
      const backBtn = document.getElementById('settings-back-btn');
      const iconEl = document.getElementById('settings-title-icon');
      const titleEl = document.getElementById('settings-title-text');
      const body = document.getElementById('settings-scroll-body');
      if (wrap) wrap.classList.add('hidden');
      if (home) home.classList.remove('hidden');
      if (backBtn) backBtn.classList.add('hidden');
      if (iconEl) iconEl.classList.remove('hidden');
      if (titleEl) titleEl.textContent = 'Ajustes y Respaldos';
      const themeBox = document.getElementById('ot-bg-theme-collapse-body');
      const themeChev = document.getElementById('ot-bg-theme-chevron');
      if (themeBox) themeBox.classList.add('hidden');
      if (themeChev) themeChev.textContent = '▸';
      if (body) body.scrollTop = 0;
    };
    window.toggleSettingsSection = function (sec) {
      const home = document.getElementById('settings-home-view');
      const wrap = document.getElementById('settings-subview-wrap');
      const box = document.getElementById('settings-sec-' + sec);
      const backBtn = document.getElementById('settings-back-btn');
      const iconEl = document.getElementById('settings-title-icon');
      const titleEl = document.getElementById('settings-title-text');
      const body = document.getElementById('settings-scroll-body');
      if (!box || !wrap || !home) return;
      ['appearance', 'prefs', 'backups', 'privacy'].forEach(k => {
        const el = document.getElementById('settings-sec-' + k);
        if (el) el.classList.toggle('hidden', k !== sec);
      });
      home.classList.add('hidden');
      wrap.classList.remove('hidden');
      if (backBtn) backBtn.classList.remove('hidden');
      if (iconEl) iconEl.classList.add('hidden');
      if (titleEl) titleEl.textContent = SETTINGS_SUB_TITLES[sec] || 'Ajustes';
      if (body) body.scrollTop = 0;
    };

    function setSubTabVisibility(group, subKey, visible) {
      if (typeof requirePremiumFeature === 'function' && !requirePremiumFeature('tabs')) {
        const sb = document.getElementById(`subtab-vis-${subKey}`);
        if (sb) sb.checked = true;
        return;
      }
      if (!tabVisibility.subTabs) tabVisibility.subTabs = { ...DEFAULT_SUBTAB_VIS };
      tabVisibility.subTabs[subKey] = visible === true;
      const groupMap = { vehicles: ['turns', 'bills', 'vehicles'], meds: ['meds', 'baby', 'pets', 'fitness'] };
      tabVisibility[group] = (groupMap[group] || []).some(sk => tabVisibility.subTabs[sk] !== false);
      try { window.OmniStore.set(TAB_VISIBILITY_KEY, JSON.stringify(tabVisibility)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      applyTabVisibility();
      if (!visible && activeView === subKey) switchView('month');
    }

    function readStoredJSON(key, fallback, validator) {
      try {
        const raw = readStoredValue(key);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (validator && !validator(parsed)) {
          console.warn(`Los datos de ${key} no tienen el formato esperado.`);
          return fallback;
        }
        return parsed;
      } catch (error) {
        console.warn(`No se pudo leer ${key} desde el almacenamiento local.`, error);
        return fallback;
      }
    }

    function isValidHealthControlList(value) {
      return Array.isArray(value) && value.every(control =>
        control && typeof control.id === 'string' &&
        typeof control.name === 'string' &&
        (control.person === undefined || typeof control.person === 'string') &&
        (control.type === undefined ||
          control.type === 'appointment' || control.type === 'exam' || control.type === 'other' ||
          (Array.isArray(control.type) && control.type.length > 0 &&
            control.type.every(type => type === 'appointment' || type === 'exam' || type === 'other'))) &&
        /^\d{4}-\d{2}-\d{2}$/.test(control.date) &&
        /^\d{2}:\d{2}$/.test(control.time) &&
        typeof control.notes === 'string'
      );
    }

    // Validación mínima (solo lo que la app necesita para no fallar al renderizar).
    function isValidMedicationList(value) {
      return Array.isArray(value) && value.every(med =>
        med && typeof med === 'object' &&
        (typeof med.id === 'string' || typeof med.id === 'number') &&
        typeof med.name === 'string' &&
        typeof med.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(med.startDate) &&
        typeof med.time === 'string' && /^\d{1,2}:\d{2}$/.test(med.time) &&
        Number.isFinite(Number(med.frequency)) && Number(med.frequency) > 0 &&
        Number.isFinite(Number(med.duration)) && Number(med.duration) >= 0
      );
    }

    let medications = readStoredJSON(STORAGE_KEY_MEDS, [], Array.isArray);
    let medLogs = readStoredJSON(STORAGE_KEY_LOGS, {}, value =>
      value && typeof value === 'object' && !Array.isArray(value)
    );
    let healthControls = readStoredJSON(STORAGE_KEY_CONTROLS, [], isValidHealthControlList);
    let editingHealthControlId = null;
    let activeMedRegistration = 'control';
    let activeHealthControlSubTab = 'hoy';
    let activeMedicationSubTab = 'today';
    let healthControlStatsMode = 'month';
    let healthControlStatsDate = new Date();
    let medStatsMode = 'month';
    let medStatsDate = new Date();
    let selectedMedStatsId = null;
    let expandedMedStatsIds = new Set();

    let dayDataMap = readStoredJSON('cal_day_details_map', {}, value =>
      value && typeof value === 'object' && !Array.isArray(value)
    );

    let currentModalNotes = [];

    function isCalendarNote(note) {
      return !!note &&
        !(note.isShift && note.shiftStatus && DAY_MARKER_TYPES[note.shiftStatus]) &&
        !note.isDayMarker &&
        !note.isDayOff &&
        !note.isHiddenCounter &&
        (!note.birthdayOwnerId || note.isBirthday || note.isEvent || (Array.isArray(note.eventTypes) && note.eventTypes.includes('anniversary'))) &&
        !String(note.id || '').startsWith('bday_cnt_');
    }

    function isRegularNote(note) {
      if (!note) return false;
      if (note.isShift) return false;
      if (note.isBirthday || note.birthdayOwnerId) return false;
      if (note.isEvent || note.anniversaryDate) return false;
      if (Array.isArray(note.eventTypes) && note.eventTypes.length > 0) return false;
      if (note.isHiddenCounter || String(note.id || '').startsWith('bday_cnt_')) return false;
      if (note.isDayMarker || note.isDayOff || (note.markerType && DAY_MARKER_TYPES[note.markerType]) || (note.shiftStatus && DAY_MARKER_TYPES[note.shiftStatus])) return false;
      return true;
    }

    const DAY_MARKER_TYPES = {
      dayOff: { title: 'Día libre', label: 'L', color: '#64748B', icon: 'fa-umbrella-beach' },
      medicalLeave: { title: 'Licencia médica', label: 'LM', color: '#EF4444', icon: 'fa-house-medical' },
      specialPermission: { title: 'Permiso especial', label: 'PER', color: '#EAB308', icon: 'fa-clipboard-check' }
    };
    const PERMISSION_TYPE_COLORS = {
      vacation: '#EC4899',
      administrative: DAY_MARKER_TYPES.specialPermission.color
    };

    let migratedDayMarkers = false;
    let updatedPermissionColors = false;
    Object.values(dayDataMap).forEach(notes => {
      if (!Array.isArray(notes)) return;
      notes.forEach(note => {
        if (note && note.isShift && note.shiftStatus === 'specialPermission' && PERMISSION_TYPE_COLORS[note.shiftPermissionType] && note.color !== PERMISSION_TYPE_COLORS[note.shiftPermissionType]) {
          note.color = PERMISSION_TYPE_COLORS[note.shiftPermissionType];
          updatedPermissionColors = true;
        }
        if (!note || (!note.isDayMarker && !note.isDayOff && !DAY_MARKER_TYPES[note.markerType])) return;
        const status = note.markerType && DAY_MARKER_TYPES[note.markerType]
          ? note.markerType
          : (note.isDayOff ? 'dayOff' : null);
        const config = DAY_MARKER_TYPES[status];
        if (!config) return;
        note.isShift = true;
        note.shiftStatus = status;
        note.shiftType = config.title;
        note.shiftStart = '';
        note.shiftEnd = '';
        note.hours = 0;
        note.mins = 0;
        note.abbrev = config.label;
        note.color = config.color;
        delete note.isDayMarker;
        delete note.isDayOff;
        delete note.markerType;
        migratedDayMarkers = true;
      });
    });
    if (migratedDayMarkers) saveToLocalStorage();
    else if (updatedPermissionColors) saveToLocalStorage();

    function getDayMarker(notes) {
      if (!Array.isArray(notes)) return null;
      return notes.find(note => note && (
        note.isDayMarker ||
        note.isDayOff ||
        (note.isShift && DAY_MARKER_TYPES[note.shiftStatus]) ||
        Object.prototype.hasOwnProperty.call(DAY_MARKER_TYPES, note.markerType)
      )) || null;
    }

    function getDayMarkerType(marker) {
      if (!marker) return null;
      if (marker.shiftStatus && DAY_MARKER_TYPES[marker.shiftStatus]) return marker.shiftStatus;
      if (marker.markerType && DAY_MARKER_TYPES[marker.markerType]) return marker.markerType;
      return marker.isDayOff ? 'dayOff' : null;
    }

    function getDayMarkerColor(marker) {
      if (marker) {
        const mType = getDayMarkerType(marker);
        if (typeof window.getEffectiveShiftPresetColor === 'function') {
          if (mType === 'specialPermission' && marker.shiftPermissionType === 'vacation') {
            return window.getEffectiveShiftPresetColor('preset_vacation', marker.color || PERMISSION_TYPE_COLORS.vacation);
          }
          if (mType === 'specialPermission') {
            return window.getEffectiveShiftPresetColor('preset_admin', marker.color || PERMISSION_TYPE_COLORS.administrative);
          }
          if (mType === 'medicalLeave') {
            return window.getEffectiveShiftPresetColor('preset_medical', marker.color || DAY_MARKER_TYPES.medicalLeave.color);
          }
          if (mType === 'dayOff') {
            return window.getEffectiveShiftPresetColor('preset_off', marker.color || DAY_MARKER_TYPES.dayOff.color);
          }
        }
        if (marker.color && /^#[0-9a-fA-F]{6}$/.test(String(marker.color).trim())) {
          return String(marker.color).trim().toUpperCase();
        }
        if (marker.shiftStatus === 'specialPermission' && PERMISSION_TYPE_COLORS[marker.shiftPermissionType]) {
          return PERMISSION_TYPE_COLORS[marker.shiftPermissionType];
        }
      }
      return DAY_MARKER_TYPES[getDayMarkerType(marker)].color;
    }

    function updateShiftTypeLabels(status, permissionKind = '') {
      const shiftDateLabel = document.getElementById('shift-date-label');
      const modalTitle = document.getElementById('modal-title-text');
      const submitLabel = document.getElementById('form-submit-label');
      const isEditing = !!document.getElementById('editing-note-id').value;

      if (status === 'dayOff') {
        if (shiftDateLabel) shiftDateLabel.innerHTML = '<i class="fa-solid fa-umbrella-beach text-emerald-400 text-xs mr-1.5"></i><span>Fecha del día libre:</span>';
        if (modalTitle) modalTitle.textContent = isEditing ? "Editar Día Libre" : "Nuevo Día Libre";
        if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Día Libre" : "Guardar e Incluir Día Libre";
      } else if (status === 'medicalLeave') {
        if (shiftDateLabel) shiftDateLabel.innerHTML = '<i class="fa-solid fa-house-medical text-sky-400 text-xs mr-1.5"></i><span>Fecha de inicio de licencia:</span>';
        if (modalTitle) modalTitle.textContent = isEditing ? "Editar Licencia Médica" : "Nueva Licencia Médica";
        if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Licencia Médica" : "Guardar e Incluir Licencia";
      } else if (status === 'specialPermission') {
        const kind = permissionKind || document.getElementById('special-permission-kind')?.value || '';
        if (kind === 'vacation') {
          if (shiftDateLabel) shiftDateLabel.innerHTML = '<i class="fa-solid fa-plane-departure text-amber-400 text-xs mr-1.5"></i><span>Fecha de inicio de vacaciones:</span>';
          if (modalTitle) modalTitle.textContent = isEditing ? "Editar Vacaciones" : "Nuevas Vacaciones";
          if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Vacaciones" : "Guardar e Incluir Vacaciones";
        } else if (kind === 'administrative') {
          if (shiftDateLabel) shiftDateLabel.innerHTML = '<i class="fa-solid fa-file-signature text-amber-400 text-xs mr-1.5"></i><span>Fecha de permiso administrativo:</span>';
          if (modalTitle) modalTitle.textContent = isEditing ? "Editar Permiso Administrativo" : "Nuevo Permiso Administrativo";
          if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Permiso" : "Guardar e Incluir Permiso";
        } else {
          if (shiftDateLabel) shiftDateLabel.innerHTML = '<i class="fa-solid fa-clipboard-check text-amber-400 text-xs mr-1.5"></i><span>Fecha del permiso especial:</span>';
          if (modalTitle) modalTitle.textContent = isEditing ? "Editar Permiso Especial" : "Nuevo Permiso Especial";
          if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Permiso" : "Guardar e Incluir Permiso";
        }
      } else if (document.getElementById('is-shift-checkbox')?.checked) {
        if (shiftDateLabel) shiftDateLabel.innerHTML = '<span class="mr-1.5">🕒</span><span>Fecha del turno:</span>';
        if (modalTitle) modalTitle.textContent = isEditing ? "Editar Turno" : "Nuevo Turno";
        if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Turno" : "Guardar e Incluir Turno";
      }
    }

    function selectShiftStatus(status) {
      const statusInput = document.getElementById('new-shift-status');
      const config = DAY_MARKER_TYPES[status];
      const titleInput = document.getElementById('new-note-title');
      const abbrevInput = document.getElementById('new-note-abbrev');
      const workDetails = document.getElementById('shift-work-details');
      const statusDurationContainer = document.getElementById('shift-status-duration-container');
      const statusDurationLabel = document.getElementById('shift-status-duration-label');
      const permissionKindContainer = document.getElementById('special-permission-kind-container');
      const titleContainer = document.getElementById('note-title-container');
      const abbrevFields = document.getElementById('note-abbrev-fields');
      const colorWrapper = document.getElementById('general-color-wrapper');
      if (!statusInput || !titleInput || !workDetails) return;

      statusInput.value = config ? status : 'regular';
      document.querySelectorAll('.shift-status-option').forEach(button => {
        const active = button.dataset.shiftStatus === statusInput.value;
        button.classList.toggle('bg-purple-700', active);
        button.classList.toggle('text-white', active);
        button.classList.toggle('bg-slate-800', !active);
        button.classList.toggle('text-slate-300', !active);
        button.setAttribute('aria-pressed', String(active));
      });

      const isSpecialStatus = !!config;
      workDetails.classList.toggle('hidden', isSpecialStatus);
      statusDurationContainer.classList.toggle('hidden', !isSpecialStatus);
      permissionKindContainer.classList.toggle('hidden', status !== 'specialPermission');
      if (status === 'dayOff') statusDurationLabel.textContent = '¿Cuántos días libres?';
      if (status === 'medicalLeave') statusDurationLabel.textContent = '¿Cuántos días de licencia médica?';
      if (status === 'specialPermission') statusDurationLabel.textContent = '¿Cuántos días de permiso especial?';
      titleContainer.classList.toggle('hidden', isSpecialStatus);
      abbrevFields.classList.toggle('hidden', isSpecialStatus);
      colorWrapper.classList.toggle('hidden', isSpecialStatus);
      titleInput.readOnly = isSpecialStatus;
      if (isSpecialStatus) {
        titleInput.value = config.title;
        document.getElementById('new-shift-type').value = config.title;
        document.getElementById('new-shift-start').value = '';
        document.getElementById('new-shift-end').value = '';
        document.getElementById('new-note-hours').value = '0';
        document.getElementById('new-note-mins').value = '0';
        if (status !== 'specialPermission') document.getElementById('special-permission-kind').value = '';
        if (abbrevInput) {
          const permissionKind = document.getElementById('special-permission-kind').value;
          if (status === 'specialPermission' && permissionKind === 'vacation') {
            abbrevInput.value = 'VAC';
          } else if (status === 'specialPermission' && permissionKind === 'administrative') {
            abbrevInput.value = 'PER';
          } else {
            abbrevInput.value = config.label;
          }
        }
        selectNoteColor(config.color);
      } else {
        if (Object.values(DAY_MARKER_TYPES).some(item => titleInput.value === item.title)) titleInput.value = '';
        if (abbrevInput && Object.values(DAY_MARKER_TYPES).some(item => abbrevInput.value === item.label)) abbrevInput.value = '';
        document.getElementById('new-shift-type').value = 'Mañana';
        document.getElementById('new-shift-start').value = '08:00';
      if (document.getElementById('new-note-alarm-enabled')) document.getElementById('new-note-alarm-enabled').checked = false;
      if (document.getElementById('new-note-alarm-time-wrap')) document.getElementById('new-note-alarm-time-wrap').classList.add('hidden');
      if (document.getElementById('new-note-alarm-time')) document.getElementById('new-note-alarm-time').value = '07:30';
        document.getElementById('new-shift-end').value = '16:00';
        // repeatWrapper handled safely
        handleShiftTypeChange();
      }
      updateShiftTypeLabels(status);
    }

    function syncBirthdayCalendarEvents() {
      const eventsToSync = [];
      Object.keys(dayDataMap).forEach(key => {
        if (!Array.isArray(dayDataMap[key])) return;
        const remainingNotes = dayDataMap[key].filter(note =>
          !note.birthdayOwnerId && !String(note.id || '').startsWith('bday_cnt_')
        );
        if (remainingNotes.length !== dayDataMap[key].length) {
          dayDataMap[key] = remainingNotes;
        }
        remainingNotes.forEach(note => {
          const eventTypes = Array.isArray(note.eventTypes) ? note.eventTypes : [];
          if (note.isBirthday) {
            eventsToSync.push({ key, note, type: 'birthday' });
          } else if (eventTypes.includes('anniversary') || !!note.anniversaryDate) {
            eventsToSync.push({ key, note, type: 'anniversary' });
          }
        });
      });

      eventsToSync.forEach(({ key, note, type }) => {
        if (type === 'birthday') {
          const [year, month, day] = key.split('-').map(Number);
          const birthDate = note.birthDate || `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const [birthYear, birthMonth, birthDay] = birthDate.split('-').map(Number);
          const parsedBirthDate = new Date(birthYear, birthMonth - 1, birthDay);
          if (parsedBirthDate.getFullYear() !== birthYear ||
              parsedBirthDate.getMonth() !== birthMonth - 1 ||
              parsedBirthDate.getDate() !== birthDay) return;
          generateBirthdayEvents(parsedBirthDate, note);
        } else if (type === 'anniversary') {
          const annivDateStr = note.anniversaryDate || key;
          const [annivYear, annivMonth, annivDay] = annivDateStr.split('-').map(Number);
          const parsedAnnivDate = new Date(annivYear, annivMonth - 1, annivDay);
          if (parsedAnnivDate.getFullYear() !== annivYear ||
              parsedAnnivDate.getMonth() !== annivMonth - 1 ||
              parsedAnnivDate.getDate() !== annivDay) return;
          generateAnniversaryEvents(parsedAnnivDate, note);
        }
      });
      saveToLocalStorage();
    }

    // ALMACENAMIENTO: persistencia, limpieza de claves viejas, estado y aviso de respaldo
    const LAST_BACKUP_KEY = 'cal_last_backup';
    const FIRST_SEEN_KEY = 'cal_first_seen';
    const BACKUP_NAG_DAY_KEY = 'cal_backup_nag_day';
    const BACKUP_MAX_AGE_DAYS = 30;
    let lastActiveDayKey = null;

    function requestPersistentStorage() {
      try {
        if (navigator.storage && typeof navigator.storage.persist === 'function') {
          navigator.storage.persist().catch(() => {});
        }
      } catch (error) { /* no disponible */ }
    }

    function getStorageUsage() {
      let chars = 0;
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (!key) continue;
          chars += key.length + (window.OmniStore.get(key) || '').length;
        }
      } catch (error) { /* sin acceso */ }
      // Los navegadores suelen permitir ~5 millones de caracteres por sitio (cifra aproximada).
      return { chars, bytes: chars * 2, percent: Math.min(100, Math.round(chars / 5000000 * 100)) };
    }

    function formatStorageSize(bytes) {
      if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB';
      return Math.max(1, Math.round(bytes / 1024)) + ' KB';
    }

    function updateStorageStatus() {
      if (typeof updateBackupReminderDot === 'function') updateBackupReminderDot();
      const box = document.getElementById('storage-status');
      if (!box) return;
      const usage = getStorageUsage();
      let last = NaN;
      try { last = parseInt(window.OmniStore.get(LAST_BACKUP_KEY) || '', 10); } catch (error) { /* sin acceso */ }
      const days = Number.isFinite(last) ? Math.floor((Date.now() - last) / 86400000) : null;
      const backupText = days === null
        ? 'Aún no has hecho un respaldo.'
        : (days <= 0 ? 'Último respaldo: hoy.' : `Último respaldo: hace ${days} día${days === 1 ? '' : 's'}.`);
      const warn = usage.percent >= 70;
      box.innerHTML = `
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-semibold text-slate-300">Almacenamiento del navegador</span>
          <span class="${warn ? 'text-amber-300' : 'text-slate-400'}">${formatStorageSize(usage.bytes)} · ≈ ${usage.percent}%</span>
        </div>
        <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full ${warn ? 'bg-amber-400' : 'bg-teal-500'}" style="width:${usage.percent}%"></div></div>
        <p class="text-[11px] text-slate-400">${backupText}${warn ? ' Exporta un respaldo y revisa las fotos pesadas.' : ''}</p>`;
    }

    function maybeRemindBackup() {
      try {
        const hasData = Object.keys(dayDataMap).length > 0 || medications.length > 0 || healthControls.length > 0;
        if (!hasData) return;
        const now = Date.now();
        let first = parseInt(window.OmniStore.get(FIRST_SEEN_KEY) || '', 10);
        if (!Number.isFinite(first)) {
          first = now;
          window.OmniStore.set(FIRST_SEEN_KEY, String(now));
        }
        const last = parseInt(window.OmniStore.get(LAST_BACKUP_KEY) || '', 10);
        const reference = Number.isFinite(last) ? last : first;
        if ((now - reference) / 86400000 < BACKUP_MAX_AGE_DAYS) return;
        const todayKey = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
        if (window.OmniStore.get(BACKUP_NAG_DAY_KEY) === todayKey) return;
        window.OmniStore.set(BACKUP_NAG_DAY_KEY, todayKey);
        showToast('Haz un respaldo', 'Pasaron más de 30 días sin copia de seguridad. Ve a Ajustes > Exportar.', 'fa-triangle-exclamation', 'text-amber-400');
      } catch (error) { /* sin acceso */ }
    }

    // Al volver a la app (desde segundo plano), si cambió el día se refresca la vista.
    function handleAppResume() {
      const now = new Date();
      const dayKey = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
      if (lastActiveDayKey && lastActiveDayKey !== dayKey) {
        renderAll();
      }
      lastActiveDayKey = dayKey;
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') handleAppResume();
    });
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) handleAppResume();
    });

    // INICIALIZACIÓN
    document.addEventListener('DOMContentLoaded', function() {
      applyTabVisibility();
      setBirthdayDateMax();
      syncBirthdayCalendarEvents();
      setupSwipeGestures();
      renderActiveView(activeView);
      lastActiveDayKey = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      requestAnimationFrame(() => {
        if (typeof window._hideOmniTaskSplash === 'function') window._hideOmniTaskSplash();
      });
      try {
        const params = new URLSearchParams(window.location.search);
        const initialTab = params.get('tab');
        const tabMap = { calendar: 'month', month: 'month', notes: 'summary', summary: 'summary', turns: 'turns', meds: 'meds', baby: 'baby' };
        if (initialTab && tabMap[initialTab] && typeof switchView === 'function') {
          setTimeout(() => openViewOrPaywall(tabMap[initialTab]), 60);
        }
      } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      setTimeout(() => {
        requestPersistentStorage();
        syncGooglePlayEntitlementOnBoot();
        initPWAAndServiceWorker();
        detectCountryFromEnvironmentAsync();
      }, 80);
      setTimeout(maybeRemindBackup, 1500);
    });

    // Gestos táctiles (Swipe)
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;
    let touchTargetId = '';

    function setupSwipeGestures() {
      const calendarGrid = document.getElementById('calendar-grid');
      const yearMonthsGrid = document.getElementById('year-months-grid');
      const topTabHeader = document.getElementById('top-tab-header');

      const handleTouchStart = (e, target) => {
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
        touchTargetId = target;
      };

      const handleTouchEnd = (e) => {
        touchEndX = e.changedTouches[0].screenX;
        touchEndY = e.changedTouches[0].screenY;
        handleSwipeGesture();
      };

      if (calendarGrid) {
        calendarGrid.addEventListener('touchstart', (e) => handleTouchStart(e, 'grid'), { passive: true });
        calendarGrid.addEventListener('touchend', handleTouchEnd, { passive: true });
      }

      if (yearMonthsGrid) {
        yearMonthsGrid.addEventListener('touchstart', (e) => handleTouchStart(e, 'grid'), { passive: true });
        yearMonthsGrid.addEventListener('touchend', handleTouchEnd, { passive: true });
      }

      if (topTabHeader) {
        topTabHeader.addEventListener('touchstart', (e) => handleTouchStart(e, 'header'), { passive: true });
        topTabHeader.addEventListener('touchend', handleTouchEnd, { passive: true });
      }

      const mainEl = document.querySelector('main');
      if (mainEl) {
        mainEl.addEventListener('touchstart', (e) => {
          if (!e.touches || e.touches.length !== 1) return;
          const tgt = e.target;
          if (tgt && tgt.closest) {
            if (tgt.closest('#calendar-grid, #year-months-grid, input, select, textarea, canvas, [data-note-drag-handle], .overflow-x-auto')) return;
          }
          // Ignorar si hay algún modal abierto
          const openModal = document.querySelector('.fixed.inset-0:not(.hidden)');
          if (openModal) return;
          handleTouchStart(e, 'main');
        }, { passive: true });
        mainEl.addEventListener('touchend', (e) => {
          if (touchTargetId === 'main') handleTouchEnd(e);
        }, { passive: true });
      }
    }

    function navigateBySwipeTab(direction, forceMain) {
      // 1. Si desliza dentro del contenido (no sobre la barra de menú), cambia sub-menús primero
      if (!forceMain) {
      if (activeView === 'summary' && typeof setNotesEventsSubTab === 'function') {
        const sub = (typeof notesEventsActiveSubTab !== 'undefined' && notesEventsActiveSubTab === 'notes') ? 'notes' : 'events';
        if (direction > 0 && sub === 'events') {
          if (typeof playNavFeedback === 'function') playNavFeedback();
          setNotesEventsSubTab('notes');
          return;
        }
        if (direction < 0 && sub === 'notes') {
          if (typeof playNavFeedback === 'function') playNavFeedback();
          setNotesEventsSubTab('events');
          return;
        }
      }
      if ((activeView === 'turns' || activeView === 'vehicles') && typeof setMaintFinanceSubTab === 'function') {
        const mfOrder = ['turns', 'bills', 'vehicles'].filter(k => typeof window.isSubTabVisible !== 'function' || window.isSubTabVisible(k));
        const curMf = activeView === 'turns' ? 'turns' : (window._activeMaintFinanceSubTab === 'bills' ? 'bills' : 'vehicles');
        const mIdx = mfOrder.indexOf(curMf);
        if (mIdx !== -1) {
          const nextMfIdx = mIdx + direction;
          if (nextMfIdx >= 0 && nextMfIdx < mfOrder.length) {
            if (typeof playNavFeedback === 'function') playNavFeedback();
            setMaintFinanceSubTab(mfOrder[nextMfIdx]);
            return;
          }
        }
      }
      if ((activeView === 'meds' || activeView === 'baby' || activeView === 'pets' || activeView === 'fitness') && typeof setCareSubTab === 'function') {
        const careOrder = ['meds', 'baby', 'pets', 'fitness'].filter(k => typeof window.isSubTabVisible !== 'function' || window.isSubTabVisible(k));
        const cIdx = careOrder.indexOf(activeView);
        if (cIdx !== -1) {
          const nextCareIdx = cIdx + direction;
          if (nextCareIdx >= 0 && nextCareIdx < careOrder.length) {
            if (typeof playNavFeedback === 'function') playNavFeedback();
            setCareSubTab(careOrder[nextCareIdx]);
            return;
          }
        }
      }

      }

      // 2. Cambio inmediato entre menús principales
      const views = ['calendar', 'summary', 'vehicles', 'meds'].filter(isTabVisible);
      const isCare = (activeView === 'meds' || activeView === 'baby' || activeView === 'pets' || activeView === 'fitness');
      const isMf = (activeView === 'turns' || activeView === 'vehicles' || activeView === 'bills');
      const currentView = (activeView === 'month' || activeView === 'year') ? 'calendar' : (isCare ? 'meds' : (isMf ? 'vehicles' : activeView));
      const currentIndex = views.indexOf(currentView);
      if (currentIndex === -1) return;
      const targetIndex = currentIndex + direction;
      if (targetIndex < 0 || targetIndex >= views.length) return;
      const nextView = views[targetIndex];
      if (typeof playNavFeedback === 'function') playNavFeedback();
      if (nextView === 'calendar') {
        openCurrentCalendarView();
      } else if (nextView === 'vehicles' && typeof openMaintFinanceHub === 'function') {
        openMaintFinanceHub();
      } else if (nextView === 'meds' && typeof openCareHub === 'function') {
        openCareHub();
      } else if (typeof openViewOrPaywall === 'function' && PREMIUM_VIEWS.includes(nextView)) {
        openViewOrPaywall(nextView);
      } else {
        switchView(nextView, true);
      }
    }

    function handleSwipeGesture() {
      const diffX = touchEndX - touchStartX;
      const diffY = touchEndY - touchStartY;

      if (touchTargetId === 'header' || touchTargetId === 'main') {
        const isMenuBar = touchTargetId === 'header';
        const minDist = isMenuBar ? 38 : 60;
        if (Math.abs(diffX) > minDist && Math.abs(diffX) > Math.abs(diffY) * 1.3) {
          navigateBySwipeTab(diffX < 0 ? 1 : -1, isMenuBar);
        }
        touchTargetId = '';
        return;
      }

      if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
        if (activeView === 'month') {
          if (typeof playNavFeedback === 'function') playNavFeedback();
          if (diffX < 0) changeMonth(1);
          else changeMonth(-1);
        } else if (activeView === 'year') {
          if (typeof playNavFeedback === 'function') playNavFeedback();
          if (diffX < 0) changeYear(1);
          else changeYear(-1);
        }
      }
      touchTargetId = '';
    }

    const TODAY_SUMMARY_OPEN_KEY = 'omnitask_today_summary_open_v1';

    function toggleTodaySummaryStrip() {
      const body = document.getElementById('today-summary-body');
      const chev = document.getElementById('today-summary-chevron');
      if (!body) return;
      const willOpen = body.classList.contains('hidden');
      body.classList.toggle('hidden', !willOpen);
      if (chev) chev.style.transform = willOpen ? 'rotate(180deg)' : '';
      try { window.OmniStore.set(TODAY_SUMMARY_OPEN_KEY, willOpen ? '1' : '0'); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
    }

    function snoozeBackupReminder() {
      try { window.OmniStore.set('omnitask_backup_snooze_ts', String(Date.now())); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      const b = document.getElementById('backup-soft-reminder-banner');
      if (b) b.classList.add('hidden');
    }
    window.snoozeBackupReminder = snoozeBackupReminder;

    function updateBackupReminderDot() {
      const dot = document.getElementById('settings-backup-dot');
      const banner = document.getElementById('backup-soft-reminder-banner');
      try {
        const lastTs = parseInt(window.OmniStore.get(LAST_BACKUP_KEY) || '0', 10) || 0;
        const hasAnyData = Object.keys(dayDataMap || {}).length > 0 || (Array.isArray(medications) && medications.length > 0);
        const daysSince = lastTs > 0 ? ((Date.now() - lastTs) / 86400000) : 999;
        const firstTrial = typeof getTrialStartMs === 'function' ? getTrialStartMs() : Date.now();
        const usedDays = (Date.now() - firstTrial) / 86400000;
        const hasCloudRoom = (() => {
          try {
            if (typeof window.getOmniTaskSyncRooms === 'function') {
              return window.getOmniTaskSyncRooms().some(r => r && r.lastSyncOk === true);
            }
            const raw = JSON.parse(window.OmniStore.get('cal_sync_hub_rooms_v1') || '[]');
            return Array.isArray(raw) && raw.some(r => r && r.lastSyncOk === true);
          } catch (_) { return false; }
        })();
        const needsReminder = !hasCloudRoom && hasAnyData && ((lastTs > 0 && daysSince >= 30) || (lastTs === 0 && usedDays >= 14));
        if (dot) dot.classList.toggle('hidden', !needsReminder);
        if (banner) {
          const snoozeTs = parseInt(window.OmniStore.get('omnitask_backup_snooze_ts') || '0', 10) || 0;
          const snoozed = snoozeTs > 0 && ((Date.now() - snoozeTs) < 7 * 86400000);
          banner.classList.toggle('hidden', !needsReminder || snoozed);
        }
      } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
    }

    function renderTodaySummaryStrip() {
      const strip = document.getElementById('today-summary-strip');
      const inlineEl = document.getElementById('today-summary-inline');
      const bodyEl = document.getElementById('today-summary-body');
      const chev = document.getElementById('today-summary-chevron');
      if (!strip || !inlineEl || !bodyEl) return;

      const now = new Date();
      const todayKey = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
      const dayItems = Array.isArray(dayDataMap[todayKey]) ? dayDataMap[todayKey] : [];
      const shifts = dayItems.filter(n => n && n.isShift);
      const isBdayItem = n => !!(n && (n.isBirthday || (Array.isArray(n.eventTypes) && n.eventTypes.includes('birthday'))));
      const isAnivItem = n => !!(n && !isBdayItem(n) && (n.isAnniversary || (Array.isArray(n.eventTypes) && n.eventTypes.includes('anniversary'))));
      const birthdaysToday = dayItems.filter(n => n && !n.isShift && !n.isHiddenCounter && !String(n.id || '').startsWith('bday_cnt_') && isBdayItem(n));
      const anniversariesToday = dayItems.filter(n => n && !n.isShift && !n.isHiddenCounter && !String(n.id || '').startsWith('bday_cnt_') && isAnivItem(n));
      const notes = dayItems.filter(n => n && !n.isShift && !n.isHiddenCounter && !String(n.id || '').startsWith('bday_cnt_') && !isBdayItem(n) && !isAnivItem(n));

      const doses = typeof getDosesForMedDate === 'function' ? getDosesForMedDate(todayKey, true, true) : [];
      const controls = typeof getHealthControlsForDate === 'function' ? getHealthControlsForDate(todayKey, true) : [];
      const adultDoses = doses.filter(d => d && !d.isBaby);
      const babyDoses = doses.filter(d => d && d.isBaby);
      const adultControls = controls.filter(c => c && !c.isBaby);
      const babyControls = controls.filter(c => c && c.isBaby);

      const vehDueList = [];
      const vehLabels = { prtDate: 'Rev. Técnica', permisoDate: 'Permiso', soapDate: 'SOAP', oilDate: 'Cambio de Aceite' };
      try {
        const vList = JSON.parse(window.OmniStore.get('cal_vehicles_v1') || '[]');
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        vList.forEach(v => {
          ['prtDate', 'permisoDate', 'soapDate', 'oilDate'].forEach(f => {
            if (v && v[f] && /^\d{4}-\d{2}-\d{2}$/.test(v[f])) {
              const [y, m, d] = v[f].split('-').map(Number);
              const diff = Math.round((new Date(y, m - 1, d).getTime() - todayStart) / 86400000);
              if (diff <= 30) vehDueList.push({ label: vehLabels[f] || 'Trámite', diff });
            }
          });
        });
        vehDueList.sort((a, b) => a.diff - b.diff);
      } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }

      const parts = [];
      const chips = [];

      if (shifts.length > 0) {
        const sLbl = shifts[0].shiftType || shifts[0].title || 'Turno';
        parts.push('🕒 Turno');
        chips.push(`<button type="button" data-action="openViewOrPaywall" data-arg="turns" class="px-2 py-0.5 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[11px] font-bold active:scale-95">🕒 ${escapeHtml(sLbl)}</button>`);
      }
      if (notes.length > 0) {
        const nTxt = `${notes.length} ${notes.length === 1 ? 'nota' : 'notas'}`;
        parts.push(`📝 ${nTxt}`);
        chips.push(`<button type="button" data-action="openTodayDetail" class="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[11px] font-bold active:scale-95">📝 ${nTxt}</button>`);
      }
      if (birthdaysToday.length > 0) {
        const bTxt = `${birthdaysToday.length} cumple`;
        parts.push(`🎂 ${bTxt}`);
        chips.push(`<button type="button" data-action="openTodayDetail" class="px-2 py-0.5 rounded-lg bg-pink-500/20 text-pink-300 border border-pink-500/40 text-[11px] font-bold active:scale-95">🎂 ${bTxt}</button>`);
      }
      if (anniversariesToday.length > 0) {
        const aTxt = `${anniversariesToday.length} aniv.`;
        parts.push(`💍 ${aTxt}`);
        chips.push(`<button type="button" data-action="openTodayDetail" class="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[11px] font-bold active:scale-95">💍 ${aTxt}</button>`);
      }
      const adultTotal = adultControls.length + adultDoses.length;
      if (adultTotal > 0) {
        parts.push(`❤️‍🩹 ${adultTotal} salud`);
        if (adultControls.length > 0) {
          chips.push(`<button type="button" data-action="openViewOrPaywall" data-arg="meds" class="px-2 py-0.5 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/40 text-[11px] font-bold active:scale-95">❤️‍🩹 ${adultControls.length} ${adultControls.length === 1 ? 'control' : 'controles'}</button>`);
        }
        if (adultDoses.length > 0) {
          chips.push(`<button type="button" data-action="openViewOrPaywall" data-arg="meds" class="px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-[11px] font-bold active:scale-95">💊 ${adultDoses.length} ${adultDoses.length === 1 ? 'toma' : 'tomas'}</button>`);
        }
      }
      const babyTotal = babyControls.length + babyDoses.length;
      if (babyTotal > 0) {
        parts.push(`👶 ${babyTotal} bebé`);
        if (babyControls.length > 0) {
          chips.push(`<button type="button" data-action="openViewOrPaywall" data-arg="baby" class="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[11px] font-bold active:scale-95">👶 ${babyControls.length} ${babyControls.length === 1 ? 'control' : 'controles'}</button>`);
        }
        if (babyDoses.length > 0) {
          chips.push(`<button type="button" data-action="openViewOrPaywall" data-arg="baby" class="px-2 py-0.5 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/40 text-[11px] font-bold active:scale-95">👶 ${babyDoses.length} ${babyDoses.length === 1 ? 'toma' : 'tomas'} med.</button>`);
        }
      }
      if (vehDueList.length > 0) {
        parts.push(`🚗 ${vehDueList.length} por vencer`);
        const first = vehDueList[0];
        const extraTxt = vehDueList.length > 1 ? ` (+${vehDueList.length - 1})` : '';
        chips.push(`<button type="button" data-action="openViewOrPaywall" data-arg="vehicles" class="px-2 py-0.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[11px] font-bold active:scale-95">🚗 ${escapeHtml(first.label)}${extraTxt}</button>`);
      }
      // Cuentas por vencer (<= 5 días)
      try {
        const bList = JSON.parse(window.OmniStore.get('cal_bills_v1') || '[]');
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const dueBills = bList.filter(b => {
          if (!b || b.paid || !b.due || !/^\d{4}-\d{2}-\d{2}$/.test(b.due)) return false;
          const [y, m, d] = b.due.split('-').map(Number);
          const diff = Math.round((new Date(y, m - 1, d).getTime() - todayStart) / 86400000);
          return diff <= 5;
        });
        if (dueBills.length > 0) {
          parts.push(`💸 ${dueBills.length} ${dueBills.length === 1 ? 'cuenta' : 'cuentas'}`);
          const firstB = dueBills[0];
          const extraB = dueBills.length > 1 ? ` (+${dueBills.length - 1})` : '';
          chips.push(`<button type="button" data-action="openViewOrPaywall" data-arg="bills" class="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold active:scale-95">💸 ${escapeHtml(firstB.name || 'Cuenta')}${extraB}</button>`);
        }
      } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      // Mascotas próximas (<= 7 días)
      try {
        const pList = JSON.parse(window.OmniStore.get('cal_pets_v1') || '[]');
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const duePets = [];
        pList.forEach(p => {
          (Array.isArray(p?.events) ? p.events : []).forEach(ev => {
            if (!ev || ev.done || !ev.date || !/^\d{4}-\d{2}-\d{2}$/.test(ev.date)) return;
            const [y, m, d] = ev.date.split('-').map(Number);
            const diff = Math.round((new Date(y, m - 1, d).getTime() - todayStart) / 86400000);
            if (diff <= 7) duePets.push({ pet: p.name || 'Mascota', title: ev.title || 'Control', diff });
          });
        });
        if (duePets.length > 0) {
          parts.push(`🐾 ${duePets.length} ${duePets.length === 1 ? 'mascota' : 'mascotas'}`);
          const firstP = duePets[0];
          const extraP = duePets.length > 1 ? ` (+${duePets.length - 1})` : '';
          chips.push(`<button type="button" data-action="openViewOrPaywall" data-arg="pets" class="px-2 py-0.5 rounded-lg ot-pet-avatar ot-text-orange text-[11px] font-bold active:scale-95">🐾 ${escapeHtml(firstP.pet)}: ${escapeHtml(firstP.title)}${extraP}</button>`);
        }
      } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }

      if (parts.length === 0) {
        inlineEl.textContent = 'Día despejado · Toca un día para agendar';
        bodyEl.innerHTML = `<button type="button" data-action="openTodayDetail" class="px-2.5 py-1 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/40 text-[11px] font-bold active:scale-95">+ Agregar algo para hoy</button>`;
      } else {
        inlineEl.textContent = parts.join(' · ');
        bodyEl.innerHTML = chips.join('');
      }

      try {
        const isOpen = window.OmniStore.get(TODAY_SUMMARY_OPEN_KEY) === '1';
        bodyEl.classList.toggle('hidden', !isOpen);
        if (chev) chev.style.transform = isOpen ? 'rotate(180deg)' : '';
      } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      updateBackupReminderDot();
      if (typeof window.syncOmniTaskWidgetData === 'function') window.syncOmniTaskWidgetData();
    }

    function _safeRender(name, fn) {
      try { fn(); } catch (e) { if (typeof window.reportAppError === 'function') window.reportAppError('render:' + name, e); }
    }

    function renderAll() {
      if (typeof window.applyOmniTaskI18n === 'function') window.applyOmniTaskI18n();
      _safeRender('strip', renderTodaySummaryStrip);
      updateTopHeaderLabels();
      _safeRender('month', renderMonthCalendar);
      if (activeView === 'year') _safeRender('year', renderYearView);
      _safeRender('birthdays', renderBirthdaysView);
      _safeRender('summary', renderSummaryView);
      _safeRender('shifts', renderShiftAgenda);
      _safeRender('shiftStats', renderShiftStatistics);
      _safeRender('healthControls', renderUpcomingHealthControls);
      _safeRender('healthStats', renderHealthControlStats);
      _safeRender('todayMed', renderTodayMedView);
      _safeRender('allMeds', renderAllMedsList);
      _safeRender('medStats', renderMedicationStats);
      if (typeof window.renderBabyTrackerView === 'function') _safeRender('baby', window.renderBabyTrackerView);
    }

    function renderActiveView(targetView) {
      const v = targetView || activeView || 'month';
      _safeRender('strip', renderTodaySummaryStrip);
      updateTopHeaderLabels();
      if (v === 'month') {
        _safeRender('month', renderMonthCalendar);
      } else if (v === 'year') {
        _safeRender('year', renderYearView);
      } else if (v === 'summary') {
        _safeRender('birthdays', renderBirthdaysView);
        _safeRender('summary', renderSummaryView);
      } else if (v === 'turns') {
        _safeRender('shifts', renderShiftAgenda);
        _safeRender('shiftStats', renderShiftStatistics);
      } else if (v === 'meds') {
        _safeRender('healthControls', renderUpcomingHealthControls);
        _safeRender('healthStats', renderHealthControlStats);
        _safeRender('todayMed', renderTodayMedView);
        _safeRender('allMeds', renderAllMedsList);
        _safeRender('medStats', renderMedicationStats);
      } else if (v === 'baby' && typeof window.renderBabyTrackerView === 'function') {
        _safeRender('baby', window.renderBabyTrackerView);
      }
    }

    function formatTime(time) {
      const match = String(time || '').match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
      if (!match || timeFormat === '24') return time;
      const hour = Number(match[1]);
      const hour12 = hour % 12 || 12;
      return `${hour12}:${match[2]} ${hour < 12 ? 'AM' : 'PM'}`;
    }

    function configureNoteTimeControls(timeValue = '') {
      const hourSelect = document.getElementById('new-note-time-hour');
      const minuteSelect = document.getElementById('new-note-time-minute');
      const periodSelect = document.getElementById('new-note-time-period');
      const input = document.getElementById('new-note-time');
      if (!hourSelect || !minuteSelect || !periodSelect || !input) return;

      const hourOptions = timeFormat === '24'
        ? Array.from({length: 24}, (_, hour) => String(hour).padStart(2, '0'))
        : Array.from({length: 12}, (_, index) => String(index + 1));
      hourSelect.innerHTML = '<option value="">Hora</option>' +
        hourOptions.map(hour => `<option value="${hour}">${hour}</option>`).join('');
      minuteSelect.innerHTML = '<option value="">Min</option>' +
        Array.from({length: 60}, (_, minute) => {
          const value = String(minute).padStart(2, '0');
          return `<option value="${value}">${value}</option>`;
        }).join('');
      periodSelect.classList.toggle('hidden', timeFormat !== 'ampm');

      const match = String(timeValue || '').match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
      if (match) {
        const hour24 = Number(match[1]);
        if (timeFormat === '24') {
          hourSelect.value = String(hour24).padStart(2, '0');
        } else {
          hourSelect.value = String(hour24 % 12 || 12);
          periodSelect.value = hour24 < 12 ? 'AM' : 'PM';
        }
        minuteSelect.value = match[2];
      } else {
        hourSelect.value = '';
        minuteSelect.value = '';
        periodSelect.value = 'AM';
      }

      updateNoteTimePreview();
    }

    function updateNoteTimePreview() {
      const hourSelect = document.getElementById('new-note-time-hour');
      const minuteSelect = document.getElementById('new-note-time-minute');
      const periodSelect = document.getElementById('new-note-time-period');
      const input = document.getElementById('new-note-time');
      const preview = document.getElementById('new-note-time-preview');
      if (!hourSelect || !minuteSelect || !periodSelect || !input || !preview) return;
      const hasTime = !!hourSelect.value && !!minuteSelect.value;
      if (hasTime) {
        let hour = Number(hourSelect.value);
        if (timeFormat === 'ampm') {
          hour %= 12;
          if (periodSelect.value === 'PM') hour += 12;
        }
        input.value = `${String(hour).padStart(2, '0')}:${minuteSelect.value}`;
      } else {
        input.value = '';
      }
      preview.textContent = hasTime ? `Se mostrará como: ${formatTime(input.value)}` : '';
      preview.classList.toggle('hidden', !hasTime);
    }

    function setTimeFormat(format) {
      if (format !== '24' && format !== 'ampm') return;
      timeFormat = format;
      try {
        window.OmniStore.set('cal_time_format', timeFormat);
      } catch (error) {
        console.error('No se pudo guardar el formato de hora.', error);
        showToast('No se pudo guardar', 'El formato se aplicará hasta cerrar esta página.', 'fa-triangle-exclamation', 'text-red-400');
      }

      const noteTimeInput = document.getElementById('new-note-time');
      configureNoteTimeControls(noteTimeInput ? noteTimeInput.value : '');
      renderAll();
      renderTodayMedView();
      renderMedCalendar();
      renderAllMedsList();
      renderModalNotesList();
      updateNoteTimePreview();
    }

    let notesEventsActiveSubTab = 'events';

    function setNotesEventsSubTab(subTab) {
      notesEventsActiveSubTab = subTab;
      if (typeof window.otTrackScreen === 'function') window.otTrackScreen('summary_' + String(subTab || 'events'));
      const notesPanel = document.getElementById('notes-stats-panel');
      const eventsPanel = document.getElementById('events-list-panel');
      const notesBtn = document.getElementById('notes-subtab-btn');
      const eventsBtn = document.getElementById('tab-birthdays-btn');
      const inactiveCls = "py-2.5 px-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all text-slate-400 hover:text-slate-200 active:scale-95";

      if (eventsPanel) eventsPanel.classList.toggle('hidden', subTab !== 'events');
      if (notesPanel) notesPanel.classList.toggle('hidden', subTab !== 'notes');

      if (eventsBtn) eventsBtn.className = subTab === 'events'
        ? "py-2.5 px-2 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 shadow-amber-500/20 active:scale-95"
        : inactiveCls;
      if (notesBtn) notesBtn.className = subTab === 'notes'
        ? "py-2.5 px-2 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md bg-gradient-to-r from-teal-600 to-teal-500 text-white shadow-teal-500/20 active:scale-95"
        : inactiveCls;

      const bIconWrap = document.getElementById('summary-banner-icon-wrap');
      const bIcon = document.getElementById('summary-banner-icon');
      const bTitle = document.getElementById('summary-banner-title');
      const bSub = document.getElementById('summary-banner-sub');
      const bAddEvent = document.getElementById('summary-btn-add-event');
      const bAddNote = document.getElementById('summary-btn-add-note');
      if (subTab === 'events') {
        if (bIconWrap) bIconWrap.className = 'w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-sm';
        if (bIcon) bIcon.className = 'fa-solid fa-cake-candles text-sm';
        if (bTitle) bTitle.textContent = 'EVENTOS';
        if (bSub) bSub.textContent = 'Cumpleaños, aniversarios y fechas especiales';
        if (bAddEvent) bAddEvent.classList.remove('hidden');
        if (bAddNote) bAddNote.classList.add('hidden');
        renderBirthdaysView();
      } else {
        if (bIconWrap) bIconWrap.className = 'w-8 h-8 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0 shadow-sm';
        if (bIcon) bIcon.className = 'fa-solid fa-note-sticky text-sm';
        if (bTitle) bTitle.textContent = 'NOTAS';
        if (bSub) bSub.textContent = 'Apuntes, recordatorios y tareas por fecha';
        if (bAddEvent) bAddEvent.classList.add('hidden');
        if (bAddNote) bAddNote.classList.remove('hidden');
        renderSummaryView();
      }
    }

    // Monetización, Paywall, Play Billing y Onboarding movidos a js/22-monetization.js

    function switchView(view, resetSubTabs) {
      if (!canUseView(view)) view = 'month';
      const isViewChange = view !== activeView;
      if (resetSubTabs === true && isViewChange) resetViewSubTabs(view);
      if (isViewChange && typeof window !== 'undefined') {
        if (typeof window.otTrackScreen === 'function') window.otTrackScreen(String(view || 'month'));
        try { window.scrollTo(0, 0); const _m = document.querySelector('#omnitask-app-shell > main'); if (_m) _m.scrollTop = 0; } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      }
      if (view === 'bills') {
        view = 'vehicles';
        window._pendingMaintFinanceSubTab = 'bills';
      }
      if (view === 'birthdays') {
        view = 'summary';
        notesEventsActiveSubTab = 'events';
      } else if (view === 'summary') {
        if (!notesEventsActiveSubTab) notesEventsActiveSubTab = 'events';
      }

      activeView = view;
      ['view-month', 'view-year', 'view-summary', 'view-turns', 'view-meds', 'view-baby', 'view-vehicles', 'view-bills', 'view-pets', 'view-fitness'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });

      ['tab-calendar', 'tab-summary', 'tab-turns', 'tab-meds', 'tab-baby', 'tab-vehicles', 'tab-bills', 'tab-pets', 'tab-fitness'].forEach(prefix => {
        const ind = document.getElementById(`${prefix}-indicator`);
        const btn = document.getElementById(`${prefix}-btn`);
        if (ind) ind.className = "absolute bottom-0 left-0 right-0 h-1 bg-transparent";
        if (btn) btn.setAttribute('aria-selected', 'false');
        if (btn && btn.parentElement && btn.parentElement.id === 'top-tab-header') {
          btn.className = "flex-1 min-w-0 flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 pt-2 pb-2.5 md:py-3.5 px-0.5 relative font-semibold transition-all hover:bg-slate-800/40 focus:outline-none active:bg-slate-800/60 text-slate-300";
        }
      });

      let activeColorClass = view === 'month' || view === 'year' ? 'text-indigo-300' : (view === 'summary' ? 'text-amber-400' : 'text-teal-400');
      let activeBgClass = view === 'month' || view === 'year' ? 'bg-indigo-400' : (view === 'summary' ? 'bg-amber-400' : 'bg-teal-400');
      if (view === 'turns') {
        activeColorClass = 'text-purple-300';
        activeBgClass = 'bg-purple-400';
      } else if (view === 'meds') {
        activeColorClass = 'text-blue-400';
        activeBgClass = 'bg-blue-400';
      } else if (view === 'baby') {
        activeColorClass = 'text-sky-400';
        activeBgClass = 'bg-sky-400';
      } else if (view === 'vehicles') {
        activeColorClass = 'text-cyan-400';
        activeBgClass = 'bg-cyan-400';
      } else if (view === 'bills') {
        activeColorClass = 'text-emerald-400';
        activeBgClass = 'bg-emerald-400';
      } else if (view === 'pets') {
        activeColorClass = 'ot-text-orange';
        activeBgClass = 'bg-orange-400';
      } else if (view === 'fitness') {
        activeColorClass = 'text-teal-400';
        activeBgClass = 'bg-teal-400';
      }

      renderActiveView(view);

      const activeViewEl = document.getElementById(`view-${view}`);
      if (activeViewEl) {
        activeViewEl.classList.remove('hidden', 'calendar-view-enter');
        if (view === 'summary') {
          setNotesEventsSubTab(notesEventsActiveSubTab);
        } else if (view === 'vehicles') {
          const targetSub = window._pendingMaintFinanceSubTab || (resetSubTabs === true ? 'vehicles' : (window._activeMaintFinanceSubTab || 'vehicles'));
          window._pendingMaintFinanceSubTab = null;
          if (typeof setMaintFinanceSubTab === 'function') setMaintFinanceSubTab(targetSub);
          else if (typeof renderVehiclesView === 'function') renderVehiclesView();
        } else if (view === 'pets') {
          if (typeof renderPetsView === 'function') renderPetsView();
        } else if (view === 'fitness') {
          if (typeof renderFitnessView === 'function') renderFitnessView();
        }
      }

      const isCareView = (view === 'meds' || view === 'baby' || view === 'pets' || view === 'fitness');
      const isMfView = (view === 'turns' || view === 'vehicles' || view === 'bills');
      const careBarEl = document.getElementById('care-subtabs-bar');
      if (careBarEl) careBarEl.classList.toggle('hidden', !isCareView);
      if (isCareView && typeof updateCareSubTabUI === 'function') updateCareSubTabUI(view);
      const mfBarEl = document.getElementById('mf-subtabs-bar');
      if (mfBarEl) mfBarEl.classList.toggle('hidden', !isMfView);
      if (isMfView && typeof updateMaintFinanceSubTabUI === 'function') {
        const mfKey = view === 'turns' ? 'turns' : (window._activeMaintFinanceSubTab === 'bills' ? 'bills' : 'vehicles');
        updateMaintFinanceSubTabUI(mfKey);
      }
      const tabView = (view === 'month' || view === 'year') ? 'calendar' : (isCareView ? 'meds' : (isMfView ? 'vehicles' : view));
      const activeIndEl = document.getElementById(`tab-${tabView}-indicator`);
      if (activeIndEl) activeIndEl.className = `absolute bottom-0 left-0 right-0 h-1 ${activeBgClass}`;
      const _scrollBtnEl = document.getElementById(`tab-${tabView}-btn`);
      if (_scrollBtnEl && _scrollBtnEl.parentElement && _scrollBtnEl.parentElement.scrollWidth > _scrollBtnEl.parentElement.clientWidth && typeof _scrollBtnEl.scrollIntoView === 'function') {
        try { _scrollBtnEl.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'auto' }); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      }

      const activeBtnEl = document.getElementById(`tab-${tabView}-btn`);
      if (activeBtnEl) {
        activeBtnEl.classList.add(activeColorClass);
        activeBtnEl.setAttribute('aria-selected', 'true');
      }
    }

    function toggleCalendarView() {
      if (activeView === 'month') switchView('year');
      else if (activeView === 'year') switchView('month');
      else openCurrentCalendarView();
    }

    function openCurrentCalendarView() {
      currentDate = new Date();
      selectedDate = new Date();
      switchView('month');
    }

    function openYearPicker() {
      const modal = document.getElementById('year-picker-modal');
      const input = document.getElementById('year-picker-input');
      if (input.options.length === 0) {
        const options = document.createDocumentFragment();
        for (let year = 1920; year <= 2100; year++) {
          const option = document.createElement('option');
          option.value = String(year);
          option.textContent = String(year);
          options.appendChild(option);
        }
        input.appendChild(options);
      }
      input.value = currentDate.getFullYear();
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      input.focus();
    }

    function closeYearPicker() {
      const modal = document.getElementById('year-picker-modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function applyYearSelection(event) {
      event.preventDefault();
      const input = document.getElementById('year-picker-input');
      if (!input.reportValidity()) return;

      const year = Number(input.value);
      if (!Number.isInteger(year) || year < 100 || year > 9999) {
        showToast('Año no válido', 'Selecciona un año entre 100 y 9999.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      currentDate = createLocalDate(year, currentDate.getMonth(), 1);
      selectedDate = createLocalDate(year, currentDate.getMonth(), 1);
      closeYearPicker();
      if (activeView === 'year') renderAll();
      else switchView('year');
    }

    function refreshPrimaryCalendarMarkers() {
      if (activeView === 'month') renderMonthCalendar();
      else if (activeView === 'year') renderYearView();
    }

    // LÓGICA MEDICAMENTOS (MiMedicina)
    let currentHealthPresetDate = null;
    function openHealthRegistrationChooser(presetDateKey = null) {
      currentHealthPresetDate = presetDateKey;
      const chooser = document.getElementById('healthRegistrationChooser');
      if (!chooser) return;
      chooser.classList.remove('hidden');
      chooser.classList.add('flex');
    }

    function openHealthRegistrationChooserFromDay() {
      if (typeof requirePremium === 'function' && !requirePremium('meds')) return;
      if (typeof window.hasCreatedHealthProfile === 'function' && !window.hasCreatedHealthProfile()) {
        closeDayDetailModal();
        if (typeof showToast === 'function') showToast('Crea tu perfil primero', 'Configura tu perfil de Salud antes de agregar registros.', 'fa-circle-info', 'text-sky-300');
        if (typeof openMasterProfileModal === 'function') openMasterProfileModal(false); else if (typeof openPatientProfileModal === 'function') openPatientProfileModal(true);
        return;
      }
      if (!requirePremium('meds')) return;
      const selectedDateKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      openHealthRegistrationChooser(selectedDateKey);
    }

    function closeHealthRegistrationChooser() {
      const chooser = document.getElementById('healthRegistrationChooser');
      if (!chooser) return;
      chooser.classList.add('hidden');
      chooser.classList.remove('flex');
      currentHealthPresetDate = null;
    }

    function openMedicationRegistration(presetDateKey = null) {
      closeHealthRegistrationChooser();
      switchMedRegistration('meds');
      openMedModal(null, presetDateKey);
    }



// [Modularizado -> js/33-baby-quick-modals.js]

    function handleHealthControlTypeOtherChange() {
      const checkbox = document.getElementById('healthControlTypeOtherCheckbox');
      const container = document.getElementById('healthControlOtherTypeContainer');
      const input = document.getElementById('healthControlOtherTypeText');
      if (!checkbox || !container) return;
      const isChecked = checkbox.checked;
      container.classList.toggle('hidden', !isChecked);
      if (isChecked && input) {
        input.focus();
      } else if (input) {
        input.value = '';
      }
    }

    function openHealthControlForm(controlId = null, presetDateKey = null) {
      closeHealthRegistrationChooser();
      switchMedRegistration('control');
      const form = document.querySelector('#healthControlModal form');
      form.reset();
      editingHealthControlId = controlId;
      const control = controlId ? healthControls.find(item => item.id === controlId) : null;
      if (controlId && !control) {
        showToast('No se pudo editar', 'No se encontró el control seleccionado.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      if (control) {
        document.getElementById('healthControlPerson').value = control.person || '';
        document.getElementById('healthControlLocation').value = control.location || '';
        document.getElementById('healthControlDate').value = control.date;
        document.getElementById('healthControlTime').value = control.time;
        document.getElementById('healthControlNotes').value = control.notes || '';
        const selectedTypes = Array.isArray(control.type) ? control.type : [control.type];
        selectedTypes.forEach(type => {
          const typeCheckbox = document.querySelector(`input[name="healthControlType"][value="${type}"]`);
          if (typeCheckbox) typeCheckbox.checked = true;
        });
        const hasOther = selectedTypes.includes('other');
        const otherContainer = document.getElementById('healthControlOtherTypeContainer');
        const otherInput = document.getElementById('healthControlOtherTypeText');
        if (otherContainer) otherContainer.classList.toggle('hidden', !hasOther);
        if (otherInput) otherInput.value = control.customType || '';
        const hcAlEn = document.getElementById('healthControlAlarmEnabled');
        const hcAlWrap = document.getElementById('healthControlAlarmTimeWrap');
        const hcAlTime = document.getElementById('healthControlAlarmTime');
        if (hcAlEn) hcAlEn.checked = !!control.alarmEnabled;
        if (hcAlWrap) hcAlWrap.classList.toggle('hidden', !control.alarmEnabled);
        if (hcAlTime) hcAlTime.value = control.alarmTime || control.time || '08:00';
      } else {
        const today = new Date();
        document.getElementById('healthControlDate').value = typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)
          ? presetDateKey
          : formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
        document.getElementById('healthControlTime').value = '09:00';
        const hcP = document.getElementById('healthControlPerson');
        if (hcP && typeof window.getActiveHealthPatient === 'function') {
          const ap = window.getActiveHealthPatient();
          if (ap && ap.name) hcP.value = ap.name;
        }
        const otherContainer = document.getElementById('healthControlOtherTypeContainer');
        const otherInput = document.getElementById('healthControlOtherTypeText');
        if (otherContainer) otherContainer.classList.add('hidden');
        if (otherInput) otherInput.value = '';
        const hcAlEn = document.getElementById('healthControlAlarmEnabled');
        const hcAlWrap = document.getElementById('healthControlAlarmTimeWrap');
        const hcAlTime = document.getElementById('healthControlAlarmTime');
        if (hcAlEn) hcAlEn.checked = false;
        if (hcAlWrap) hcAlWrap.classList.add('hidden');
        if (hcAlTime) hcAlTime.value = '08:00';
      }
      document.querySelector('#healthControlModalTitle span').textContent = control ? 'Editar control de salud' : 'Nuevo control de salud';
      const _editCtrlObj = editingHealthControlId ? healthControls.find(c => c.id === editingHealthControlId) : null;
      populateHealthPatientSelect('healthControlPatientSelectWrap', 'healthControlPatientSelect', _editCtrlObj && _editCtrlObj.patientId);
      const modal = document.getElementById('healthControlModal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      document.getElementById('healthControlPerson').focus();
    }

    function closeHealthControlForm() {
      const modal = document.getElementById('healthControlModal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      editingHealthControlId = null;
    }

    function persistHealthControls() {
      try {
        window.OmniStore.set(STORAGE_KEY_CONTROLS, JSON.stringify(healthControls));
        if (typeof window.triggerAllRoomsSync === 'function') window.triggerAllRoomsSync();
        if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
        return true;
      } catch (error) {
        console.error('No se pudieron guardar los controles de salud.', error);
        showToast('No se pudo guardar', 'Revisa el espacio disponible del navegador e inténtalo nuevamente.', 'fa-triangle-exclamation', 'text-red-400');
        return false;
      }
    }

    function saveHealthControl(event) {
      event.preventDefault();
      const person = document.getElementById('healthControlPerson').value.trim();
      const date = document.getElementById('healthControlDate').value;
      const time = document.getElementById('healthControlTime').value;
      const types = Array.from(document.querySelectorAll('input[name="healthControlType"]:checked'), input => input.value);
      if (!person || !date || !time) return;
      if (types.length === 0) {
        showToast('Selecciona un tipo', 'Elige cita médica, examen u otros.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const otherChecked = types.includes('other');
      const otherInput = document.getElementById('healthControlOtherTypeText');
      const customType = otherChecked ? (otherInput ? otherInput.value.trim() : '') : '';
      if (otherChecked && !customType) {
        showToast('Especifica el control', 'Escribe el tipo de control en el espacio de Otros.', 'fa-triangle-exclamation', 'text-amber-400');
        if (otherInput) otherInput.focus();
        return;
      }

      const previousIndex = healthControls.findIndex(control => control.id === editingHealthControlId);
      const previousControl = previousIndex >= 0 ? healthControls[previousIndex] : null;
      const control = {
        ...(previousControl || {}),
        id: previousControl ? previousControl.id : generateId('control'),
        name: 'Control de salud',
        patientId: document.getElementById('healthControlPatientSelect')?.value || (typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1'),
        person,
        type: types,
        customType: customType,
        date,
        time,
        location: document.getElementById('healthControlLocation').value.trim(),
        notes: document.getElementById('healthControlNotes').value.trim(),
        alarmEnabled: !!document.getElementById('healthControlAlarmEnabled')?.checked,
        alarmTime: document.getElementById('healthControlAlarmTime')?.value || time || '08:00',
        updatedAt: typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now()
      };
      if (previousIndex >= 0) healthControls[previousIndex] = control;
      else healthControls.push(control);
      if (!persistHealthControls()) {
        if (previousControl) healthControls[previousIndex] = previousControl;
        else healthControls.pop();
        return;
      }

      closeHealthControlForm();
      renderUpcomingHealthControls();
      renderHealthControlStats();
      refreshPrimaryCalendarMarkers();
      showToast(previousControl ? 'Control actualizado' : 'Control registrado', previousControl ? 'Se guardaron los cambios.' : 'Se agregó a tus próximos controles.', 'fa-circle-check', 'text-indigo-300');
    }

    function formatHealthControlDate(dateKey, options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
      const [year, month, day] = dateKey.split('-').map(Number);
      return createLocalDate(year, month - 1, day).toLocaleDateString('es-ES', options);
    }

    const BT_CONTROL_SPECIALTIES = {
      cita_medica: {
        label: 'Cita médica (Pediatría / General)',
        name: 'Cita médica',
        short: 'Cita médica',
        icon: 'fa-user-doctor',
        badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
      },
      examenes: {
        label: 'Exámenes clínicos / Laboratorio',
        name: 'Exámenes',
        short: 'Exámenes',
        icon: 'fa-calendar-check',
        badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40'
      },
      nutricionista: {
        label: 'Nutricionista infantil',
        name: 'Nutricionista',
        short: 'Nutricionista',
        icon: 'fa-apple-whole',
        badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
      },
      dentista: {
        label: 'Dentista / Odontopediatría',
        name: 'Dentista',
        short: 'Dentista',
        icon: 'fa-tooth',
        badge: 'bg-teal-500/20 text-teal-300 border-teal-500/40'
      },
      traumatologo: {
        label: 'Traumatólogo / Ortopedia',
        name: 'Traumatólogo',
        short: 'Traumatólogo',
        icon: 'fa-bone',
        badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40'
      },
      otro: {
        label: 'Otro control médico especializado',
        name: 'Control médico',
        short: 'Control médico',
        icon: 'fa-stethoscope',
        badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40'
      }
    };
    window.BT_CONTROL_SPECIALTIES = BT_CONTROL_SPECIALTIES;

    function getBabyTrackerDataSafe() {
      try {
        if (typeof window.getBabyTrackerState === 'function') {
          const st = window.getBabyTrackerState();
          if (st && Array.isArray(st.babies)) return st;
        }
        const raw = window.OmniStore.get('baby_tracker_multi_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.babies)) return parsed;
        }
      } catch (e) {
        console.error('Error fetching baby tracker state', e);
      }
      return null;
    }
    window.getBabyTrackerDataSafe = getBabyTrackerDataSafe;

    function getMedicationDoseTimesForDate(startDateKey, startTime, durationDays, frequencyHours, dateKey) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(startDateKey || ''))) return [];
      const [sy, sm, sd] = startDateKey.split('-').map(Number);
      const [ty, tm, td] = dateKey.split('-').map(Number);
      const startDay = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
      const targetDay = new Date(ty, tm - 1, td, 0, 0, 0, 0);
      const duration = Math.max(1, Number(durationDays) || 1);
      const endDay = new Date(startDay);
      endDay.setDate(endDay.getDate() + duration);
      if (targetDay < startDay || targetDay >= endDay) return [];

      const [hour, minute] = String(startTime || '08:00').split(':').map(Number);
      const firstDose = new Date(sy, sm - 1, sd, Number(hour) || 0, Number(minute) || 0, 0, 0);
      const intervalMs = (Number(frequencyHours) || 24) * 60 * 60 * 1000;
      if (!(intervalMs > 0)) return [];

      const targetStart = new Date(ty, tm - 1, td, 0, 0, 0, 0).getTime();
      const targetEnd = new Date(ty, tm - 1, td + 1, 0, 0, 0, 0).getTime();
      const firstMs = firstDose.getTime();
      const firstIndex = Math.max(0, Math.ceil((targetStart - firstMs) / intervalMs));
      const lastIndex = Math.floor((targetEnd - 1 - firstMs) / intervalMs);
      const times = [];

      for (let index = firstIndex; index <= lastIndex && times.length < 100; index++) {
        const doseDate = new Date(firstMs + index * intervalMs);
        times.push(String(doseDate.getHours()).padStart(2, '0') + ':' +
          String(doseDate.getMinutes()).padStart(2, '0'));
      }
      return times;
    }

    function getBabyDosesForDate(baby, dateKey) {
      if (!baby || !baby.health || !Array.isArray(baby.health.medications)) return [];
      const doses = [];
      baby.health.medications.forEach(med => {
        const times = getMedicationDoseTimesForDate(
          med.startDate, med.time || '08:00', med.duration, med.frequency, dateKey
        );
        times.forEach(timeStr => {
          doses.push({ doseId: `${med.id}_${timeStr}`, med, time: timeStr, dateKey });
        });
      });
      return doses.sort((a, b) => a.time.localeCompare(b.time));
    }
    window.getBabyDosesForDate = getBabyDosesForDate;

    function getHealthControlsForDate(dateKey, respectCalendarVisibility = false) {
      const hiddenPats = respectCalendarVisibility ? getHiddenCalendarPatientIdsSet() : null;
      const controls = healthControls
        .filter(control => control.date === dateKey && (!hiddenPats || !hiddenPats.has((control && control.patientId) || 'pat_1')))
        .map(c => ({ ...c, isBaby: false }));

      const bt = getBabyTrackerDataSafe();
      if (bt && Array.isArray(bt.babies)) {
        bt.babies.forEach((baby, bIdx) => {
          if (respectCalendarVisibility && baby && (typeof window.isEntityShownInLocalCalendar === 'function' ? !window.isEntityShownInLocalCalendar('baby', baby.id, baby.profile && baby.profile.showInCalendar) : (baby.profile && baby.profile.showInCalendar === false))) return;
          const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
          const bControls = (baby.health && Array.isArray(baby.health.medicalControls)) ? baby.health.medicalControls : [];
          bControls.forEach(bc => {
            if (bc && bc.date === dateKey) {
              const spec = (typeof BT_CONTROL_SPECIALTIES !== 'undefined' && BT_CONTROL_SPECIALTIES[bc.type]) || { name: 'Control médico', short: 'Control' };
              const specName = bc.type === 'otro' && bc.customType ? bc.customType : (spec.name || 'Control médico');
              controls.push({
                id: bc.id,
                date: bc.date,
                time: bc.time || '10:00',
                person: `👶 ${bName}`,
                name: `Control de ${bName}`,
                doctor: bc.doctor || '',
                location: bc.doctor || '',
                notes: bc.notes || '',
                type: [bc.type || 'cita_medica'],
                customType: specName,
                attended: bc.attended === true,
                isBaby: true,
                babyId: baby.id,
                babyName: bName
              });
            }
          });
        });
      }

      return controls.sort((a, b) => a.time.localeCompare(b.time));
    }

    function formatHealthControlTypes(control) {
      const types = Array.isArray(control.type) ? control.type : control.type ? [control.type] : [];
      return types.map(type => {
        if (type === 'exam') return 'Examen';
        if (type === 'appointment') return 'Cita médica';
        if (type === 'other') return control.customType || 'Otro control';
        return type;
      }).join(' y ');
    }

    function getAllUnifiedHealthControls(includeBaby = true, respectCalendarVisibility = false) {
      const list = healthControls.map(c => ({ ...c, isBaby: false }));
      const bt = includeBaby ? getBabyTrackerDataSafe() : null;
      if (bt && Array.isArray(bt.babies)) {
        bt.babies.forEach((baby, bIdx) => {
          if (respectCalendarVisibility && baby && (typeof window.isEntityShownInLocalCalendar === 'function' ? !window.isEntityShownInLocalCalendar('baby', baby.id, baby.profile && baby.profile.showInCalendar) : (baby.profile && baby.profile.showInCalendar === false))) return;
          const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
          const bControls = (baby.health && Array.isArray(baby.health.medicalControls)) ? baby.health.medicalControls : [];
          bControls.forEach(bc => {
            if (!bc || !bc.date) return;
            const spec = (typeof BT_CONTROL_SPECIALTIES !== 'undefined' && BT_CONTROL_SPECIALTIES[bc.type]) || { name: 'Control médico', short: 'Control' };
            const specName = bc.type === 'otro' && bc.customType ? bc.customType : (spec.name || 'Control médico');
            const mappedType = bc.type === 'examenes' ? 'exam' : (bc.type === 'cita_medica' ? 'appointment' : 'other');
            list.push({
              id: bc.id,
              date: bc.date,
              time: bc.time || '10:00',
              person: `👶 ${bName}`,
              name: `Control de ${bName}`,
              location: bc.doctor || '',
              notes: bc.notes || '',
              type: [mappedType],
              customType: specName,
              attended: bc.attended === true,
              isBaby: true,
              babyId: baby.id
            });
          });
        });
      }
      return list;
    }

    function renderUpcomingHealthControls() {
      if (typeof window.renderHealthPatientsBar === 'function') window.renderHealthPatientsBar();
      const container = document.getElementById('upcomingHealthControlsList');
      if (!container) return;
      const today = new Date();
      const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const upcomingControls = getAllUnifiedHealthControls(false)
        .filter(control => control.date >= todayKey && control.attended !== true && ((control.patientId || 'pat_1') === activePatId))
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

      renderPastHealthControls(activePatId, todayKey);
      const displayControls = upcomingControls;
      if (displayControls.length === 0) {
        container.innerHTML = '<div class="text-center py-4 bg-slate-900/50 rounded-xl border border-slate-800"><p class="text-xs text-slate-500">No tienes próximos controles pendientes.</p></div>';
        return;
      }

      container.innerHTML = displayControls.map(control => {
        const attended = control.attended === true;
        const label = escapeHtml(control.person || control.name);
        const typeDesc = control.isBaby ? escapeHtml(control.customType || 'Control pediátrico') : escapeHtml(formatHealthControlTypes(control));
        return `
        <div class="p-3 rounded-xl border ${attended ? 'border-emerald-500/50 bg-emerald-950/20' : 'border-indigo-800/50 bg-indigo-950/20'}">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h4 class="font-bold text-xs text-slate-100"><i class="fa-solid ${control.isBaby ? 'fa-baby text-sky-300' : 'fa-user text-indigo-300'} mr-1"></i>${label}</h4>
              ${typeDesc ? `<p class="mt-1 text-[11px] text-indigo-300">${typeDesc}</p>` : ''}
              <p class="mt-1 text-[11px] text-indigo-200">${escapeHtml(formatHealthControlDate(control.date))} · ${escapeHtml(formatTime(control.time))}</p>
              ${control.location ? `<p class="mt-1 text-[11px] text-slate-300"><i class="fa-solid fa-location-dot mr-1 text-indigo-300"></i>${escapeHtml(control.location)}</p>` : ''}
              ${control.notes ? `<p class="mt-1 text-[11px] text-slate-400 whitespace-pre-wrap">${escapeHtml(control.notes)}</p>` : ''}
            </div>
            <div class="flex shrink-0 items-center">
              <button type="button" data-action="openHealthOrBabyControl" data-args="${escapeHtml(JSON.stringify([!!control.isBaby, control.date || '', control.id]))}" aria-label="Editar control de ${label}" class="p-2 text-slate-500 hover:text-indigo-300"><i class="fa-solid fa-pen"></i></button>
              <button type="button" data-action="deleteHealthControl" data-args="${escapeHtml(JSON.stringify([control.id, !!control.isBaby, control.babyId || '']))}" aria-label="Eliminar control de ${label}" class="p-2 text-slate-500 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button>
            </div>
          </div>
          <button type="button" data-action="toggleHealthControlAttended" data-args="${escapeHtml(JSON.stringify([control.id, !!control.isBaby, control.babyId || '']))}" aria-pressed="${attended}" class="mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold border transition-all active:scale-95 ${attended ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300' : 'bg-indigo-500/10 border-indigo-500/40 text-indigo-200 hover:bg-indigo-500/20'}">
            <i class="fa-solid ${attended ? 'fa-circle-check' : 'fa-circle'}"></i>
            <span>${attended ? 'Asistió al control' : 'Marcar como asistido'}</span>
          </button>
        </div>
      `;
      }).join('');
    }

    function renderPastHealthControls(activePatId, todayKey) {
      const pastContainer = document.getElementById('pastHealthControlsList');
      if (!pastContainer) return;
      const pastControls = getAllUnifiedHealthControls(false)
        .filter(control => (control.date < todayKey || control.attended === true) && ((control.patientId || 'pat_1') === activePatId))
        .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
      if (pastControls.length === 0) {
        pastContainer.innerHTML = '<div class="text-center py-3 bg-slate-900/50 rounded-xl border border-slate-800"><p class="text-xs text-slate-500">Aún no hay controles realizados o pasados para este perfil.</p></div>';
        return;
      }
      pastContainer.innerHTML = pastControls.map(control => {
        const attended = control.attended === true;
        const label = escapeHtml(control.person || control.name);
        const typeDesc = escapeHtml(formatHealthControlTypes(control));
        return `
        <div class="p-3 rounded-xl border ${attended ? 'border-emerald-500/40 bg-emerald-950/15' : 'border-slate-700/70 bg-slate-900/70'}">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <h4 class="font-bold text-xs text-slate-100"><i class="fa-solid fa-user text-indigo-300 mr-1"></i>${label}</h4>
                <span class="px-1.5 py-0.5 rounded text-[11px] font-bold ${attended ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-700/60 text-slate-300'}">${attended ? '✔ Asistió' : 'Pasado'}</span>
              </div>
              ${typeDesc ? `<p class="mt-1 text-[11px] text-indigo-300">${typeDesc}</p>` : ''}
              <p class="mt-1 text-[11px] text-slate-200">${escapeHtml(formatHealthControlDate(control.date))} · ${escapeHtml(formatTime(control.time))}</p>
              ${control.location ? `<p class="mt-1 text-[11px] text-slate-300"><i class="fa-solid fa-location-dot mr-1 text-indigo-300"></i>${escapeHtml(control.location)}</p>` : ''}
              ${control.notes ? `<p class="mt-1 text-[11px] text-slate-400 whitespace-pre-wrap">${escapeHtml(control.notes)}</p>` : ''}
            </div>
            <div class="flex shrink-0 items-center">
              <button type="button" data-action="openHealthControlForm" data-arg="${escapeHtml(control.id)}" aria-label="Editar control de ${label}" class="p-2 text-slate-400 hover:text-indigo-300"><i class="fa-solid fa-pen"></i></button>
              <button type="button" data-action="deleteHealthControl" data-args="${escapeHtml(JSON.stringify([control.id, false, '']))}" aria-label="Eliminar control de ${label}" class="p-2 text-slate-400 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button>
            </div>
          </div>
          <button type="button" data-action="toggleHealthControlAttended" data-args="${escapeHtml(JSON.stringify([control.id, false, '']))}" aria-pressed="${attended}" class="mt-2 w-full flex items-center justify-center gap-2 py-1.5 rounded-lg text-[11px] font-bold border transition-all active:scale-95 ${attended ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'}">
            <i class="fa-solid ${attended ? 'fa-circle-check' : 'fa-circle'}"></i>
            <span>${attended ? 'Asistió al control' : 'Marcar como asistido'}</span>
          </button>
        </div>`;
      }).join('');
    }

    function deleteHealthControl(id, isBaby = false, babyId = '') {
      if (isBaby) {
        showConfirmModal('Eliminar control del bebé', '¿Deseas eliminar este control médico del bebé?', () => {
          const bt = getBabyTrackerDataSafe();
          if (bt && Array.isArray(bt.babies)) {
            const baby = bt.babies.find(b => b.id === babyId) || bt.babies[0];
            if (baby && baby.health && Array.isArray(baby.health.medicalControls)) {
              if (typeof window.recordBtDeletedId === 'function') window.recordBtDeletedId(id);
              baby.health.medicalControls = baby.health.medicalControls.filter(c => c.id !== id);
              persistBabyTrackerStoreSafe(bt);
              renderUpcomingHealthControls();
              renderHealthControlStats();
              refreshPrimaryCalendarMarkers();
              showToast('Control eliminado', 'El control médico del bebé fue eliminado.', 'fa-trash-can', 'text-amber-400');
            }
          }
        }, 'Eliminar');
        return;
      }
      const controlIndex = healthControls.findIndex(control => control.id === id);
      if (controlIndex < 0) return;
      showConfirmModal('Eliminar control', '¿Deseas eliminar este control de salud?', () => {
        if (typeof window.recordOmniTaskHubDeletion === 'function') window.recordOmniTaskHubDeletion('healthControls', id);
        const [deletedControl] = healthControls.splice(controlIndex, 1);
        if (!persistHealthControls()) {
          healthControls.splice(controlIndex, 0, deletedControl);
          return;
        }
        renderUpcomingHealthControls();
        renderHealthControlStats();
        refreshPrimaryCalendarMarkers();
        showToast('Control eliminado', 'El registro se eliminó correctamente.', 'fa-trash-can', 'text-amber-400');
      }, 'Eliminar');
    }

    // [Modularizado en js/26-health-meds.js]
    function setBirthdayDateMax() {
      const input = document.getElementById('new-note-birthdate');
      if (input) input.placeholder = 'DD/MM/AAAA';
    }

    function formatBirthdayDateInput(input) {
      input.value = input.value.replace(/[^\d/]/g, '').slice(0, 10);
    }

    function normalizeBirthdayDateInput(input) {
      const parsed = parseBirthdayDateInput(input.value);
      if (parsed) input.value = birthdayDateToInputValue(parsed.iso);
    }

    function updateShiftDateBadge(input) {
      if (!input || !input.value) return;
      const parsed = parseBirthdayDateInput(input.value);
      if (parsed) {
        const d = parsed.date.getDate();
        const m = parsed.date.getMonth() + 1;
        const yStr = String(parsed.date.getFullYear()).slice(-2);
        const badge = document.getElementById('modal-date-format');
        if (badge) badge.textContent = `${d}/${m}/${yStr}`;
      }
    }

    function birthdayDateToInputValue(value) {
      const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
    }

    function parseBirthdayDateInput(value) {
      const inputValue = String(value || '').trim();
      const match = inputValue.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/) ||
        inputValue.match(/^(\d{2})(\d{2})(\d{4})$/);
      if (!match) return null;

      const day = Number(match[1]);
      const month = Number(match[2]);
      const year = Number(match[3]);
      const date = new Date(0);
      date.setHours(0, 0, 0, 0);
      date.setFullYear(year, month - 1, day);
      if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;

      return {
        date,
        iso: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      };
    }

