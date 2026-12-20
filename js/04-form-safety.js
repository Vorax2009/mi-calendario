// Envío de formularios a prueba de visores: algunos visores (iframe sandbox sin "allow-forms")
    // bloquean el envío nativo y los botones "Guardar" no hacen nada. Aquí se valida y se dispara
    // el evento submit manualmente, así los formularios funcionan igual en cualquier entorno.
    (function () {
      function fireSubmit(form) {
        if (!form) return;
        if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;
        form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
      document.addEventListener('click', function (e) {
        const btn = e.target && e.target.closest ? e.target.closest('button, input[type="submit"]') : null;
        if (!btn || !btn.form) return;
        const type = (btn.getAttribute('type') || 'submit').toLowerCase();
        if (type !== 'submit') return;
        e.preventDefault();
        fireSubmit(btn.form);
      }, true);
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        const t = e.target;
        if (!t || t.tagName !== 'INPUT' || !t.form) return;
        const ty = (t.type || '').toLowerCase();
        if (['button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'image'].indexOf(ty) !== -1) return;
        e.preventDefault();
        fireSubmit(t.form);
      }, true);
    })();

// Central error reporter, safe storage wrapper, and data-action event delegation
(function () {
  window.__omnitaskErrorLog = window.__omnitaskErrorLog || [];
  let _lastQuotaToast = 0;

  window.reportAppError = function (context, err, opts) {
    const msg = err && err.message ? err.message : String(err || 'Unknown error');
    const name = err && err.name ? err.name : 'Error';
    const entry = { ts: Date.now(), context: String(context || 'app'), name, msg };
    window.__omnitaskErrorLog.push(entry);
    if (window.__omnitaskErrorLog.length > 50) window.__omnitaskErrorLog.shift();
    if (typeof window.otTrackError === 'function') window.otTrackError(entry.context, entry.name);
    try {
      if (window.OmniStore.get('omnitask_debug') === '1' || (opts && opts.warn)) {
        console.warn('[OmniTask:' + entry.context + ']', err);
      }
    } catch (_dbgErr) { /* localStorage no disponible en modo restringido */ if (typeof console !== 'undefined' && console.debug) console.debug('debug-flag', _dbgErr); }
    if ((name === 'QuotaExceededError' || (err && err.code === 22)) && Date.now() - _lastQuotaToast > 60000) {
      _lastQuotaToast = Date.now();
      if (typeof window.showToast === 'function') {
        window.showToast('Almacenamiento lleno', 'Exporta un respaldo JSON en Ajustes para liberar espacio.', 'fa-triangle-exclamation', 'text-amber-400');
      }
    }
  };

  window.safeStorageSet = function (key, value) {
    try {
      window.OmniStore.set(key, value);
      if (window.OmniIDB && Array.isArray(window.OmniIDB.HEAVY_KEYS) && window.OmniIDB.HEAVY_KEYS.indexOf(key) !== -1) {
        window.OmniIDB.set(key, value);
      }
      return true;
    } catch (err) {
      window.reportAppError('storage:' + key, err, { warn: true });
      return false;
    }
  };

  window.OmniActions = window.OmniActions || {};



  window.OmniActions.runSimpleCall = function (expr) {
    const m = String(expr || '').match(/^([A-Za-z0-9_.]+)\(([^()]*)\)$/);
    if (!m) return;
    const fn = resolvePathFn(m[1]);
    if (!fn) return;
    const arg = m[2].trim();
    if (!arg) fn();
    else fn(parseTypedArg(arg.replace(/^'(.*)'$/, '$1')));
  };
  window.OmniActions.pickAvatarAndClose = function (gridId, onSelectFnName, val) {
    const g = document.getElementById(gridId);
    if (g) g.dataset.otOpen = '0';
    const fn = resolvePathFn(onSelectFnName);
    if (fn) fn(val);
  };
  window.OmniActions.openTodayDetail = function () {
    window.selectedDate = new Date();
    if (typeof window.openDayDetailModal === 'function') window.openDayDetailModal();
  };
  window.OmniActions.jumpFromHolidays = function (y, m, d) {
    if (typeof window.closeHolidaysModal === 'function') window.closeHolidaysModal();
    if (typeof window.jumpToSpecificDate === 'function') window.jumpToSpecificDate(y, m, d);
  };
  window.OmniActions.openHolidaysFromDay = function () {
    if (typeof window.closeDayDetailModal === 'function') window.closeDayDetailModal();
    if (typeof window.openHolidaysModal === 'function') window.openHolidaysModal();
  };
  window.OmniActions.showCreateFromNoteData = function (_arg, _e) {
    try {
      const raw = this && this.getAttribute ? this.getAttribute('data-note-data') : null;
      if (raw && typeof window.showCreateFormInModal === 'function') window.showCreateFormInModal(JSON.parse(raw));
    } catch (err) {
      window.reportAppError('noteData', err);
    }
  };
  window.OmniActions.renewVehAndRefreshDay = function (vehId, field) {
    if (typeof window.renewVehicleItemOneYear === 'function') window.renewVehicleItemOneYear(vehId, field);
    if (typeof window.openDayDetailModal === 'function') window.openDayDetailModal();
  };
  window.OmniActions.hideElById = function (id) {
    const target = document.getElementById(id);
    if (target) target.classList.add('hidden');
  };
  window.OmniActions.noop = function () {};

  window.OmniActions.openBillModalPreset = function (packed) {
    const parts = String(packed || '').split('|');
    if (typeof window.openBillModal === 'function') window.openBillModal(null, { name: parts[0] || '', cat: parts[1] || '' });
  };
  window.OmniActions.openPetEventModalPreset = function (packed) {
    const parts = String(packed || '').split('|');
    if (typeof window.openPetEventModal === 'function') window.openPetEventModal({ title: parts[0] || '', type: parts[1] || '' });
  };
  window.OmniActions.setPetSubTab = function (tab) {
    window._otPetSubTab = tab;
    if (typeof window.renderPetsView === 'function') window.renderPetsView();
  };
  window.OmniActions.addNewBabyFromProfileModal = function () {
    if (typeof window.closeBabyProfileModal === 'function') window.closeBabyProfileModal();
    if (typeof window.addNewBabyProfile === 'function') window.addNewBabyProfile();
  };
  window.OmniActions.openHealthOrBabyControl = function (isBaby, dt, id) {
    if (isBaby && typeof window.openBabyControlModal === 'function') window.openBabyControlModal(dt, id);
    else if (typeof window.openHealthControlForm === 'function') window.openHealthControlForm(id);
  };

  window.OmniActions.openMedTab = function (reg, sub) {
    if (typeof window.switchMedRegistration === 'function') window.switchMedRegistration(reg);
    if (reg === 'control' && typeof window.switchMedSubTab === 'function') window.switchMedSubTab(sub);
    if (reg === 'meds' && typeof window.switchMedicationSubTab === 'function') window.switchMedicationSubTab(sub);
  };
  window.OmniActions.openShiftCycleFromDay = function () {
    if (typeof window.closeDayDetailModal === 'function') window.closeDayDetailModal();
    if (typeof window.openShiftCycleModal === 'function') window.openShiftCycleModal();
  };
  window.OmniActions.openBabyModalForSelectedDate = function (fnName) {
    if (typeof window[fnName] !== 'function' || typeof window.formatDateKey !== 'function' || typeof window.selectedDate === 'undefined') return;
    const dk = window.formatDateKey(window.selectedDate.getFullYear(), window.selectedDate.getMonth(), window.selectedDate.getDate());
    window[fnName](dk);
  };
  window.OmniActions.openBabyViewFromChooser = function () {
    if (typeof window.closeBabyOthersChooser === 'function') window.closeBabyOthersChooser();
    if (typeof window.closeDayDetailModal === 'function') window.closeDayDetailModal();
    if (typeof window.switchView === 'function') window.switchView('baby');
  };
  window.OmniActions.openHealthFormPreset = function (kind) {
    const dt = typeof window.currentHealthPresetDate !== 'undefined' ? window.currentHealthPresetDate : undefined;
    if (kind === 'control' && typeof window.openHealthControlForm === 'function') window.openHealthControlForm(null, dt);
    if (kind === 'meds' && typeof window.openMedicationRegistration === 'function') window.openMedicationRegistration(dt);
  };
  window.OmniActions.openHolidaysFromSettings = function () {
    if (typeof window.closeSettingsModal === 'function') window.closeSettingsModal();
    if (typeof window.openHolidaysModal === 'function') window.openHolidaysModal();
  };

  function resolvePathFn(path) {
    if (window.OmniActions && typeof window.OmniActions[path] === 'function') return window.OmniActions[path];
    const parts = String(path).split('.');
    let ctx = window;
    for (let i = 0; i < parts.length; i++) {
      if (ctx == null) return null;
      ctx = ctx[parts[i]];
    }
    return typeof ctx === 'function' ? ctx : null;
  }
  function parseTypedArg(raw) {
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    if (/^-?\d+$/.test(raw)) return Number(raw);
    return raw;
  }
  document.addEventListener('click', function (e) {
    const bd = e.target && e.target.getAttribute ? e.target.getAttribute('data-backdrop-close') : null;
    if (bd) {
      const bfn = resolvePathFn(bd);
      if (bfn) bfn();
    }
    const el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    if (el.hasAttribute('data-stop-prop')) e.stopPropagation();
    const action = el.getAttribute('data-action');
    if (!action) return;
    const fn = resolvePathFn(action);
    if (!fn) return;
    if (el.hasAttribute('data-arg-el')) {
      fn.call(el, el, e);
      return;
    }
    const dsKey = el.getAttribute('data-arg-dataset');
    if (dsKey !== null) {
      fn.call(el, el.dataset ? el.dataset[dsKey] : undefined, e);
      return;
    }
    const rawArgs = el.getAttribute('data-args');
    if (rawArgs !== null) {
      try {
        const arr = JSON.parse(rawArgs);
        if (Array.isArray(arr)) { fn.apply(el, arr); return; }
      } catch (_err) { if (typeof window.reportAppError === 'function') window.reportAppError('04-form-safety.js', _err); }
    }
    const rawArg = el.getAttribute('data-arg');
    if (rawArg !== null) {
      fn.call(el, parseTypedArg(rawArg), e);
    } else {
      fn.call(el);
    }
  });
})();

// Unified form & UI event delegation (change, input, submit, blur, focus, keydown, error)
(function () {
  function resolveFn(path) {
    if (window.OmniActions && typeof window.OmniActions[path] === 'function') return window.OmniActions[path];
    const parts = String(path).split('.');
    let ctx = window;
    for (let i = 0; i < parts.length; i++) {
      if (ctx == null) return null;
      ctx = ctx[parts[i]];
    }
    return typeof ctx === 'function' ? ctx : null;
  }

  function invokeWithPass(el, attrName, e) {
    const rawNames = el.getAttribute(attrName);
    if (!rawNames) return;
    const names = rawNames.split(';').map(s => s.trim()).filter(Boolean);
    for (let _ni = 0; _ni < names.length; _ni++) {
      const fn = resolveFn(names[_ni]);
      if (!fn) continue;
    const pass = el.getAttribute('data-pass');
    if (pass === 'value') fn.call(el, el.value, e);
    else if (pass === 'el') fn.call(el, el, e);
    else if (pass === 'checked') fn.call(el, !!el.checked, e);
    else if (pass === 'event') fn.call(el, e);
    else if (pass === 'event-false') fn.call(el, e, false);
    else if (pass === 'arg-checked') fn.call(el, el.getAttribute('data-arg'), !!el.checked);
    else if (pass === 'args-checked') {
      try {
        const arr = JSON.parse(el.getAttribute('data-args') || '[]');
        arr.push(!!el.checked);
        fn.apply(el, arr);
      } catch (_err) { if (typeof window.reportAppError === 'function') window.reportAppError('04-form-safety.js', _err); }
    } else {
      const arg = el.getAttribute('data-arg');
      if (arg !== null) fn.call(el, arg, e);
      else fn.call(el);
    }
    }
  }

  document.addEventListener('change', function (e) {
    const tgl = e.target && e.target.getAttribute ? e.target.getAttribute('data-toggle-target') : null;
    if (tgl) {
      const targetEl = document.getElementById(tgl);
      if (targetEl) targetEl.classList.toggle('hidden', !e.target.checked);
    }
    const el = e.target && e.target.closest ? e.target.closest('[data-change]') : null;
    if (el) invokeWithPass(el, 'data-change', e);
  });

  document.addEventListener('input', function (e) {
    const el = e.target && e.target.closest ? e.target.closest('[data-input]') : null;
    if (el) invokeWithPass(el, 'data-input', e);
  });

  document.addEventListener('submit', function (e) {
    const form = e.target;
    if (!form || !form.getAttribute) return;
    const fnName = form.getAttribute('data-submit');
    if (!fnName) return;
    const fn = resolveFn(fnName);
    if (fn) fn.call(form, e);
  });

  document.addEventListener('blur', function (e) {
    const el = e.target;
    if (!el || !el.getAttribute) return;
    const fnName = el.getAttribute('data-blur');
    if (!fnName) return;
    fnName.split(';').map(s => s.trim()).filter(Boolean).forEach(name => {
      const fn = resolveFn(name);
      if (fn) fn.call(el, el, e);
    });
  }, true);

  document.addEventListener('focus', function (e) {
    const el = e.target;
    if (!el || !el.getAttribute) return;
    if (el.getAttribute('data-focus')) invokeWithPass(el, 'data-focus', e);
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    const el = e.target && e.target.closest ? e.target.closest('[data-escape]') : null;
    if (el) invokeWithPass(el, 'data-escape', e);
  });

  document.addEventListener('error', function (e) {
    const el = e.target;
    if (el && el.getAttribute && el.hasAttribute('data-hide-on-error')) {
      el.style.display = 'none';
    }
  }, true);
})();
