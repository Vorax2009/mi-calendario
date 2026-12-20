/* ============================================================
   38-master-profile.js — Perfil Principal Unificado
   Abarca: Turnos, Finanzas, Vehículos, Salud y Fitness.
   Mantiene Bebé y Mascota como módulos independientes.
   ============================================================ */
(function () {
  'use strict';

  const MP_KEY = 'omnitask_master_profiles_v1';
  const SHIFTS_KEY = 'cal_shift_profiles_v1';
  const BILLS_KEY = 'cal_bill_profiles_v1';
  const VEH_OWNERS_KEY = 'omnitask_veh_owners_v1';
  const VEH_ACTIVE_KEY = 'omnitask_veh_active_owner_v1';
  const HEALTH_KEY = 'mimedicina_patients_v1';
  const FITNESS_KEY = 'omnitask_fitness_profiles_v1';
  const FITNESS_ACTIVE_KEY = 'omnitask_fitness_active_v1';

  const UNIFIED_GATES = new Set([
    'turns-onboarding-gate',
    'bills-onboarding-gate',
    'vehicles-onboarding-gate',
    'health-onboarding-gate',
    'fitness-profile-gate'
  ]);

  const EMOJI_CHOICES = ['🧑', '👩', '👨', '👩‍⚕️', '👨‍🔧', '🏃', '💼', '🌟'];

  function readJSON(key, fallback) {
    try {
      const raw = window.OmniStore.get(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (_err) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      window.OmniStore.set(key, JSON.stringify(val));
    } catch (_err) {
      if (typeof window.reportAppError === 'function') {
        window.reportAppError('38-master-profile.js', _err);
      }
    }
  }

  function safeEsc(s) {
    if (typeof escapeHtml === 'function') return escapeHtml(s);
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function loadMasterStore() {
    const store = readJSON(MP_KEY, null);
    if (store && Array.isArray(store.profiles) && store.profiles.length > 0) {
      if (!store.profiles.some(p => p.id === store.activeId)) {
        store.activeId = store.profiles[0].id;
      }
      return store;
    }
    return null;
  }

  function detectLegacyUserHasData() {
    if (window.OmniStore.get(MP_KEY)) return true;
    const sp = readJSON(SHIFTS_KEY, null);
    const localSp = (sp && Array.isArray(sp.profiles)) ? sp.profiles.filter(x => x && !x.isCloudShared) : [];
    if (localSp.length > 1 || (localSp[0] && localSp[0].name && localSp[0].name !== 'Mis Turnos')) return true;
    const bp = readJSON(BILLS_KEY, null);
    const localBp = (bp && Array.isArray(bp.profiles)) ? bp.profiles.filter(x => x && !x.isCloudShared) : [];
    if (localBp.length > 1 || (localBp[0] && localBp[0].name && localBp[0].name !== 'Mis Finanzas')) return true;
    const vo = readJSON(VEH_OWNERS_KEY, null);
    if (Array.isArray(vo) && vo.length > 0) return true;
    const hp = readJSON(HEALTH_KEY, null);
    const localHp = (hp && Array.isArray(hp.patients)) ? hp.patients.filter(x => x && !x.isCloudShared) : [];
    if (localHp.length > 1 || (localHp[0] && localHp[0].name && localHp[0].name !== 'Paciente 1')) return true;
    const fp = readJSON(FITNESS_KEY, null);
    if (Array.isArray(fp) && fp.length > 0) return true;
    // Respaldos antiguos: detectar si ya existen turnos, medicamentos, controles, gastos o vehículos guardados
    if (typeof dayDataMap === 'object' && dayDataMap) {
      const hasShiftData = Object.values(dayDataMap).some(arr => Array.isArray(arr) && arr.some(n => n && (n.isShift || n.isDayOff)));
      if (hasShiftData) return true;
    }
    if (typeof medications !== 'undefined' && Array.isArray(medications) && medications.length > 0) return true;
    if (typeof healthControls !== 'undefined' && Array.isArray(healthControls) && healthControls.length > 0) return true;
    const billsArr = readJSON('cal_bills_v1', []);
    if (Array.isArray(billsArr) && billsArr.length > 0) return true;
    const vehArr = readJSON('cal_vehicles_v1', []);
    if (Array.isArray(vehArr) && vehArr.length > 0) return true;
    return false;
  }

  function upsertModuleProfilesForMaster(masterProf, setAsActive, syncAvatar) {
    const now = Date.now();
    const links = masterProf.links || {};
    const mods = masterProf.enabledModules || { turns: true, bills: true, vehicles: true, health: true, fitness: true };
    const name = masterProf.name || 'Mi Perfil';
    const emoji = masterProf.emoji || '🧑';
    const avatarId = masterProf.avatarId || 'emoji';

    // 1. Turnos (cal_shift_profiles_v1)
    const sp = readJSON(SHIFTS_KEY, { activeProfileId: links.turnsId, profiles: [], deletedIds: {} });
    if (!Array.isArray(sp.profiles)) sp.profiles = [];
    if (mods.turns !== false) {
      let tProf = sp.profiles.find(p => p.id === links.turnsId);
      if (!tProf) {
        tProf = { id: links.turnsId, name, emoji, avatarId, updatedAt: now };
        sp.profiles.push(tProf);
      } else {
        tProf.name = name; if (syncAvatar) { tProf.emoji = emoji; tProf.avatarId = avatarId; } tProf.updatedAt = now;
      }
      if (setAsActive) sp.activeProfileId = links.turnsId;
    } else {
      sp.profiles = sp.profiles.filter(p => p && p.id !== links.turnsId);
      if (sp.activeProfileId === links.turnsId) sp.activeProfileId = (sp.profiles[0] && sp.profiles[0].id) || '';
    }
    writeJSON(SHIFTS_KEY, sp);

    // 2. Finanzas (cal_bill_profiles_v1)
    const bp = readJSON(BILLS_KEY, { activeProfileId: links.billsId, profiles: [], deletedIds: {} });
    if (!Array.isArray(bp.profiles)) bp.profiles = [];
    if (mods.bills !== false) {
      let bProf = bp.profiles.find(p => p.id === links.billsId);
      if (!bProf) {
        bProf = { id: links.billsId, name, emoji, avatarId, updatedAt: now };
        bp.profiles.push(bProf);
      } else {
        bProf.name = name; if (syncAvatar) { bProf.emoji = emoji; bProf.avatarId = avatarId; } bProf.updatedAt = now;
      }
      if (setAsActive) bp.activeProfileId = links.billsId;
    } else {
      bp.profiles = bp.profiles.filter(p => p && p.id !== links.billsId);
      if (bp.activeProfileId === links.billsId) bp.activeProfileId = (bp.profiles[0] && bp.profiles[0].id) || '';
    }
    writeJSON(BILLS_KEY, bp);

    // 3. Vehículos (omnitask_veh_owners_v1)
    const vo = readJSON(VEH_OWNERS_KEY, []);
    let owners = Array.isArray(vo) ? vo : [];
    if (mods.vehicles !== false) {
      let vProf = owners.find(o => o && o.id === links.vehId);
      if (!vProf) {
        vProf = { id: links.vehId, name, emoji, avatarId };
        owners.push(vProf);
      } else {
        vProf.name = name; if (syncAvatar) { vProf.emoji = emoji; vProf.avatarId = avatarId; }
      }
      if (setAsActive) {
        try { window.OmniStore.set(VEH_ACTIVE_KEY, links.vehId); } catch (_err) {
          if (typeof window.reportAppError === 'function') window.reportAppError('38-master-profile.js', _err);
        }
      }
    } else {
      owners = owners.filter(o => o && o.id !== links.vehId);
      try {
        if (window.OmniStore.get(VEH_ACTIVE_KEY) === links.vehId) {
          window.OmniStore.set(VEH_ACTIVE_KEY, (owners[0] && owners[0].id) || '');
        }
      } catch (_err) { if (typeof window.reportAppError === 'function') window.reportAppError('38-master-profile.js', _err); }
    }
    writeJSON(VEH_OWNERS_KEY, owners);

    // 4. Salud (mimedicina_patients_v1)
    const hp = readJSON(HEALTH_KEY, { activePatientId: links.healthId, patients: [], deletedIds: {} });
    if (!Array.isArray(hp.patients)) hp.patients = [];
    if (mods.health !== false) {
      let hProf = hp.patients.find(p => p && p.id === links.healthId);
      if (!hProf) {
        hProf = { id: links.healthId, name, emoji, avatarId, cloudSyncEnabled: false, updatedAt: now };
        hp.patients.push(hProf);
      } else {
        hProf.name = name; if (syncAvatar) { hProf.emoji = emoji; hProf.avatarId = avatarId; } hProf.updatedAt = now;
      }
      if (setAsActive) hp.activePatientId = links.healthId;
    } else {
      hp.patients = hp.patients.filter(p => p && p.id !== links.healthId);
      if (hp.activePatientId === links.healthId) hp.activePatientId = (hp.patients[0] && hp.patients[0].id) || '';
    }
    writeJSON(HEALTH_KEY, hp);

    // 5. Fitness (omnitask_fitness_profiles_v1)
    const fpRaw = readJSON(FITNESS_KEY, []);
    let fList = Array.isArray(fpRaw) ? fpRaw : [];
    if (mods.fitness !== false) {
      let fProf = fList.find(p => p && p.id === links.fitnessId);
      if (!fProf) {
        fProf = { id: links.fitnessId, name, emoji, avatar: avatarId, avatarId, weightKg: 70, heightCm: 170, goal: 'Mantener forma' };
        fList.push(fProf);
      } else {
        fProf.name = name; if (syncAvatar) { fProf.emoji = emoji; fProf.avatar = avatarId; fProf.avatarId = avatarId; }
      }
      if (setAsActive) {
        try { window.OmniStore.set(FITNESS_ACTIVE_KEY, links.fitnessId); } catch (_err) {
          if (typeof window.reportAppError === 'function') window.reportAppError('38-master-profile.js', _err);
        }
      }
    } else {
      fList = fList.filter(p => p && p.id !== links.fitnessId);
      try {
        if (window.OmniStore.get(FITNESS_ACTIVE_KEY) === links.fitnessId) {
          window.OmniStore.set(FITNESS_ACTIVE_KEY, (fList[0] && fList[0].id) || '');
        }
      } catch (_err) { if (typeof window.reportAppError === 'function') window.reportAppError('38-master-profile.js', _err); }
    }
    writeJSON(FITNESS_KEY, fList);
  }

  function ensureMasterProfilesMigrated() {
    const existing = loadMasterStore();
    if (existing) return existing;
    if (!detectLegacyUserHasData()) return null;

    const sp = readJSON(SHIFTS_KEY, null);
    const bp = readJSON(BILLS_KEY, null);
    const vo = readJSON(VEH_OWNERS_KEY, []);
    const hp = readJSON(HEALTH_KEY, null);
    const fp = readJSON(FITNESS_KEY, []);

    const isLocal = p => p && !p.isCloudShared;
    const spLocal = sp && Array.isArray(sp.profiles) ? sp.profiles.filter(isLocal) : [];
    const bpLocal = bp && Array.isArray(bp.profiles) ? bp.profiles.filter(isLocal) : [];
    const hpLocal = hp && Array.isArray(hp.patients) ? hp.patients.filter(isLocal) : [];
    const spFirst = spLocal.length ? (spLocal.find(p => p.id === sp.activeProfileId) || spLocal[0]) : null;
    const bpFirst = bpLocal.length ? (bpLocal.find(p => p.id === bp.activeProfileId) || bpLocal[0]) : null;
    const voFirst = Array.isArray(vo) && vo.length > 0 ? vo[0] : null;
    const hpFirst = hpLocal.length ? (hpLocal.find(p => p.id === hp.activePatientId) || hpLocal[0]) : null;
    const fpFirst = Array.isArray(fp) && fp.length > 0 ? fp[0] : null;

    const bestName =
      (spFirst && spFirst.name && spFirst.name !== 'Mis Turnos' ? spFirst.name : '') ||
      (hpFirst && hpFirst.name && hpFirst.name !== 'Paciente 1' ? hpFirst.name : '') ||
      (bpFirst && bpFirst.name && bpFirst.name !== 'Mis Finanzas' ? bpFirst.name : '') ||
      (voFirst && voFirst.name ? voFirst.name : '') ||
      (fpFirst && fpFirst.name ? fpFirst.name : '') ||
      'Mi Perfil';

    const bestEmoji = (spFirst && spFirst.emoji) || (hpFirst && hpFirst.emoji) || (fpFirst && fpFirst.emoji) || '🧑';
    const bestAvatar = (spFirst && spFirst.avatarId) || (hpFirst && hpFirst.avatarId) || (fpFirst && fpFirst.avatarId) || 'emoji';

    const master = {
      id: 'mp_1',
      name: bestName,
      emoji: bestEmoji,
      avatarId: bestAvatar,
      updatedAt: Date.now(),
      links: {
        turnsId: (spFirst && spFirst.id) || 'sp_1',
        billsId: (bpFirst && bpFirst.id) || 'fin_1',
        vehId: (voFirst && voFirst.id) || 'vo_1',
        healthId: (hpFirst && hpFirst.id) || 'pat_1',
        fitnessId: (fpFirst && fpFirst.id) || 'fit_1'
      }
    };
    const profiles = [master];
    const usedTurns = new Set([master.links.turnsId]);
    const usedBills = new Set([master.links.billsId]);
    const usedVeh = new Set([master.links.vehId]);
    const usedHealth = new Set([master.links.healthId]);
    const usedFit = new Set([master.links.fitnessId]);

    const IGNORE_NAMES = new Set(['', 'mis turnos', 'mis finanzas', 'paciente 1', 'mi perfil', master.name.trim().toLowerCase()]);
    const byName = new Map();

    function addCandidate(modKey, item) {
      if (!item || !item.id || !item.name || item.isCloudShared) return;
      const norm = String(item.name).trim().toLowerCase();
      if (!norm || IGNORE_NAMES.has(norm)) return;
      if (!byName.has(norm)) {
        byName.set(norm, {
          name: String(item.name).trim(),
          emoji: item.emoji || '🧑',
          avatarId: item.avatarId || 'emoji',
          links: {}
        });
      }
      const entry = byName.get(norm);
      if (!entry.links[modKey]) entry.links[modKey] = item.id;
      if (entry.emoji === '🧑' && item.emoji) entry.emoji = item.emoji;
      if (entry.avatarId === 'emoji' && item.avatarId) entry.avatarId = item.avatarId;
    }

    if (sp && Array.isArray(sp.profiles)) sp.profiles.forEach(p => { if (p && !usedTurns.has(p.id)) addCandidate('turnsId', p); });
    if (bp && Array.isArray(bp.profiles)) bp.profiles.forEach(p => { if (p && !usedBills.has(p.id)) addCandidate('billsId', p); });
    if (Array.isArray(vo)) vo.forEach(p => { if (p && !usedVeh.has(p.id)) addCandidate('vehId', p); });
    if (hp && Array.isArray(hp.patients)) hp.patients.forEach(p => { if (p && !usedHealth.has(p.id)) addCandidate('healthId', p); });
    if (Array.isArray(fp)) fp.forEach(p => { if (p && !usedFit.has(p.id)) addCandidate('fitnessId', p); });

    let secIdx = 2;
    byName.forEach(entry => {
      const sfx = 'mig_' + secIdx;
      const secMaster = {
        id: 'mp_' + secIdx,
        name: entry.name,
        emoji: entry.emoji,
        avatarId: entry.avatarId,
        enabledModules: {
          turns: !!entry.links.turnsId,
          bills: !!entry.links.billsId,
          vehicles: !!entry.links.vehId,
          health: !!entry.links.healthId,
          fitness: !!entry.links.fitnessId
        },
        updatedAt: Date.now(),
        links: {
          turnsId: entry.links.turnsId || ('sp_' + sfx),
          billsId: entry.links.billsId || ('fin_' + sfx),
          vehId: entry.links.vehId || ('vo_' + sfx),
          healthId: entry.links.healthId || ('pat_' + sfx),
          fitnessId: entry.links.fitnessId || ('fit_' + sfx)
        }
      };
      secIdx++;
      profiles.push(secMaster);
      upsertModuleProfilesForMaster(secMaster, false);
    });

    const store = { activeId: 'mp_1', profiles };
    writeJSON(MP_KEY, store);
    upsertModuleProfilesForMaster(master, true);
    return store;
  }

  window.hasMasterProfile = function () {
    const res = !!ensureMasterProfilesMigrated();
    if (res) syncMasterTopButton();
    return res;
  };

  window.getActiveMasterProfile = function () {
    const s = ensureMasterProfilesMigrated();
    if (!s) return null;
    return s.profiles.find(p => p.id === s.activeId) || s.profiles[0] || null;
  };

  function syncMasterTopButton() {
    const active = window.getActiveMasterProfile();
    const emEl = document.getElementById('mp-top-emoji');
    const nmEl = document.getElementById('mp-top-name');
    if (emEl) {
      if (active && active.avatarId && active.avatarId !== 'emoji' && typeof window.getOmniTaskAvatarHtml === 'function') {
        emEl.innerHTML = window.getOmniTaskAvatarHtml(active.avatarId, active.emoji || '👤', 16);
      } else {
        emEl.textContent = active ? (active.emoji || '👤') : '👤';
      }
    }
    if (nmEl) nmEl.textContent = active ? (active.name || 'Perfil') : 'Perfil';
  }

  function refreshAllUnifiedViews() {
    syncMasterTopButton();
    if (typeof renderTurnsView === 'function') renderTurnsView();
    if (typeof window.renderBillsView === 'function') window.renderBillsView();
    if (typeof window.renderVehiclesView === 'function') window.renderVehiclesView();
    if (typeof renderMedsView === 'function') renderMedsView();
    if (typeof window.renderFitnessView === 'function') window.renderFitnessView();
    if (typeof window.renderCalendarPaintBar === 'function' && window._otPaintModeActive) window.renderCalendarPaintBar();
    if (typeof renderMonthCalendar === 'function') renderMonthCalendar();
    if (typeof renderTodaySummaryStrip === 'function') renderTodaySummaryStrip();
    if (typeof window.syncOmniTaskWidgetData === 'function') window.syncOmniTaskWidgetData();
  }

  window.selectMasterProfile = function (masterId) {
    const s = ensureMasterProfilesMigrated();
    if (!s) return;
    const found = s.profiles.find(p => p.id === masterId);
    if (!found) return;
    s.activeId = found.id;
    writeJSON(MP_KEY, s);
    upsertModuleProfilesForMaster(found, true);
    refreshAllUnifiedViews();
    if (typeof showToast === 'function') {
      showToast('Perfil Principal', `Cambiado a ${found.name} (Turnos, Finanzas, Vehículos, Salud y Fitness).`, 'fa-user-check', 'text-sky-400');
    }
  };

  function ensureModalExists() {
    let modal = document.getElementById('master-profile-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'master-profile-modal';
    modal.className = 'hidden fixed inset-0 z-[90] bg-slate-950/80 flex items-center justify-center p-4';
    modal.style.cssText = 'z-index: 960; background: rgba(2, 6, 23, 0.86); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);';
    modal.innerHTML = `
      <div class="w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-2xl bg-[#1e293b] border border-slate-700/70 shadow-2xl p-5 space-y-4" style="background: #16181e; border: 1px solid rgba(51, 65, 85, 0.85);">
        <div class="flex items-center justify-between">
          <div>
            <h3 id="mp-modal-title" class="text-base font-black text-white">Perfiles</h3>
            <p class="text-[11px] text-slate-400">Activa Turnos, Finanzas, Vehículos, Salud y Fitness a la vez</p>
          </div>
          <button type="button" data-mp-close="1" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800" aria-label="Cerrar">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div id="mp-existing-list" class="hidden space-y-2"></div>

        <div id="mp-form-section" class="space-y-3.5">
        <div class="space-y-2">
          <label for="mp-name-input" class="block text-xs font-bold text-slate-300">Nombre</label>
          <input id="mp-name-input" type="text" maxlength="28" placeholder="Ej: Juan, María, Mi Perfil" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500">
        </div>

        <div class="space-y-1.5">
          <span class="block text-xs font-bold text-slate-300">Avatar</span>
          <div id="mp-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto pr-0.5"></div>
        </div>

        <div id="mp-modules-section" class="hidden space-y-1.5">
          <span class="block text-xs font-bold text-slate-300">Mostrar en qué menús</span>
          <div class="flex flex-wrap gap-1.5">
            <label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"><input id="mp-mod-turns" type="checkbox" checked class="accent-sky-500"><span>Turnos</span></label>
            <label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"><input id="mp-mod-bills" type="checkbox" checked class="accent-sky-500"><span>Finanzas</span></label>
            <label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"><input id="mp-mod-vehicles" type="checkbox" checked class="accent-sky-500"><span>Vehículos</span></label>
            <label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"><input id="mp-mod-health" type="checkbox" checked class="accent-sky-500"><span>Salud</span></label>
            <label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"><input id="mp-mod-fitness" type="checkbox" checked class="accent-sky-500"><span>Fitness</span></label>
          </div>
        </div>

        <input type="hidden" id="mp-edit-id" value="">
        <input type="hidden" id="mp-selected-emoji" value="🧑">
        <input type="hidden" id="mp-selected-avatar-id" value="emoji">

        <div class="flex gap-2 pt-1">
          <button type="button" id="mp-cancel-btn" data-mp-close="1" class="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold">Cancelar</button>
          <button type="button" id="mp-save-btn" data-mp-save="1" class="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black shadow-lg">Guardar Perfil</button>
        </div>
        <button type="button" id="mp-delete-btn" data-mp-delete="1" class="hidden w-full py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/35 text-xs font-bold transition active:scale-95"><i class="fa-solid fa-trash-can mr-1.5"></i>Eliminar perfil</button>
        </div>
      </div>`;

    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.closest('[data-mp-close]')) {
        modal.classList.add('hidden');
        return;
      }
      const emBtn = e.target.closest('[data-mp-emoji]');
      if (emBtn) {
        const em = emBtn.getAttribute('data-mp-emoji') || '🧑';
        const curAvId = document.getElementById('mp-selected-avatar-id')?.value || 'emoji';
        document.getElementById('mp-selected-emoji').value = em;
        renderAvatarPicker(curAvId, em);
        return;
      }
      const newBtn = e.target.closest('[data-mp-new]');
      if (newBtn) {
        showProfileFormView(null);
        return;
      }
      const editBtn = e.target.closest('[data-mp-edit]');
      if (editBtn) {
        const id = editBtn.getAttribute('data-mp-edit');
        const st = ensureMasterProfilesMigrated();
        const found = st && st.profiles.find(pr => pr.id === id);
        if (found) showProfileFormView(found);
        return;
      }
      const backBtn = e.target.closest('[data-mp-back]');
      if (backBtn) {
        showProfileListView(ensureMasterProfilesMigrated());
        return;
      }
      const swBtn = e.target.closest('[data-mp-select]');
      if (swBtn) {
        const id = swBtn.getAttribute('data-mp-select');
        modal.classList.add('hidden');
        window.selectMasterProfile(id);
        return;
      }
      if (e.target.closest('[data-mp-save]')) {
        saveFromModal();
        return;
      }
      if (e.target.closest('[data-mp-delete]')) {
        const editId = document.getElementById('mp-edit-id')?.value;
        if (editId) deleteMasterProfileById(editId);
      }
    });

    return modal;
  }

  window.onMasterProfileAvatarPick = function (avId) {
    const hid = document.getElementById('mp-selected-avatar-id');
    if (hid) hid.value = avId || 'emoji';
    if (typeof window.renderOmniTaskAvatarPickerGrid === 'function') {
      window.renderOmniTaskAvatarPickerGrid('mp-avatar-grid', avId || 'emoji', 'onMasterProfileAvatarPick');
    }
  };

  function renderAvatarPicker(selectedAvId, fallbackEmoji) {
    const grid = document.getElementById('mp-avatar-grid');
    if (!grid) return;
    if (typeof window.renderOmniTaskAvatarPickerGrid === 'function') {
      window.renderOmniTaskAvatarPickerGrid('mp-avatar-grid', selectedAvId || 'emoji', 'onMasterProfileAvatarPick');
      return;
    }
    grid.innerHTML = '<div class="flex flex-wrap gap-1.5">' + EMOJI_CHOICES.map(em => {
      const active = em === fallbackEmoji;
      return `<button type="button" data-mp-emoji="${safeEsc(em)}" class="w-9 h-9 rounded-xl border text-lg flex items-center justify-center transition active:scale-95 ${active ? 'border-sky-400 bg-sky-500/20 ring-2 ring-sky-400/50' : 'border-slate-700 bg-slate-900 hover:bg-slate-800'}">${safeEsc(em)}</button>`;
    }).join('') + '</div>';
  }

  function deleteMasterProfileById(masterId) {
    let store = readJSON(MP_KEY, null);
    if (!store || !Array.isArray(store.profiles)) return;
    const target = store.profiles.find(p => p && p.id === masterId);
    if (!target) return;
    const msg = `¿Eliminar el perfil "${target.name}"?\n\nSe quitará de los menús vinculados.`;
    if (typeof window.confirm === 'function' && !window.confirm(msg)) return;

    const links = target.links || {};
    store.profiles = store.profiles.filter(p => p && p.id !== masterId);

    // 1. Shifts
    if (links.turnsId) {
      const sp = readJSON(SHIFTS_KEY, null);
      if (sp && Array.isArray(sp.profiles)) {
        sp.profiles = sp.profiles.filter(p => p && p.id !== links.turnsId);
        if (sp.activeProfileId === links.turnsId) sp.activeProfileId = (sp.profiles[0] && sp.profiles[0].id) || '';
        writeJSON(SHIFTS_KEY, sp);
      }
    }
    // 2. Bills
    if (links.billsId) {
      const bp = readJSON(BILLS_KEY, null);
      if (bp && Array.isArray(bp.profiles)) {
        bp.profiles = bp.profiles.filter(p => p && p.id !== links.billsId);
        if (bp.activeProfileId === links.billsId) bp.activeProfileId = (bp.profiles[0] && bp.profiles[0].id) || '';
        writeJSON(BILLS_KEY, bp);
      }
    }
    // 3. Vehicles
    if (links.vehId) {
      const voRaw = readJSON(VEH_OWNERS_KEY, []);
      if (Array.isArray(voRaw)) {
        const nextVo = voRaw.filter(p => p && p.id !== links.vehId);
        writeJSON(VEH_OWNERS_KEY, nextVo);
        try {
          if (window.OmniStore.get(VEH_ACTIVE_KEY) === links.vehId) {
            window.OmniStore.set(VEH_ACTIVE_KEY, (nextVo[0] && nextVo[0].id) || '');
          }
        } catch (_err) {
          if (typeof window.reportAppError === 'function') window.reportAppError('38-master-profile.js', _err);
        }
      }
    }
    // 4. Health
    if (links.healthId) {
      const hp = readJSON(HEALTH_KEY, null);
      if (hp && Array.isArray(hp.patients)) {
        hp.deletedIds = (hp.deletedIds && typeof hp.deletedIds === 'object') ? hp.deletedIds : {};
        hp.deletedIds[links.healthId] = Date.now();
        hp.patients = hp.patients.filter(p => p && p.id !== links.healthId);
        if (hp.activePatientId === links.healthId) hp.activePatientId = (hp.patients[0] && hp.patients[0].id) || '';
        writeJSON(HEALTH_KEY, hp);
      }
      if (typeof window.purgeHealthDataForPatientIds === 'function') {
        window.purgeHealthDataForPatientIds([links.healthId]);
      }
    }
    // 5. Fitness
    if (links.fitnessId) {
      const fpRaw = readJSON(FITNESS_KEY, []);
      if (Array.isArray(fpRaw)) {
        const nextFp = fpRaw.filter(p => p && p.id !== links.fitnessId);
        writeJSON(FITNESS_KEY, nextFp);
        try {
          if (window.OmniStore.get(FITNESS_ACTIVE_KEY) === links.fitnessId) {
            window.OmniStore.set(FITNESS_ACTIVE_KEY, (nextFp[0] && nextFp[0].id) || '');
          }
        } catch (_err) {
          if (typeof window.reportAppError === 'function') window.reportAppError('38-master-profile.js', _err);
        }
      }
    }

    if (store.activeId === masterId) {
      store.activeId = (store.profiles[0] && store.profiles[0].id) || '';
    }
    writeJSON(MP_KEY, store);

    if (store.profiles.length > 0 && store.activeId) {
      const nextActive = store.profiles.find(p => p.id === store.activeId) || store.profiles[0];
      if (nextActive) upsertModuleProfilesForMaster(nextActive, true);
    }

    const modal = document.getElementById('master-profile-modal');
    if (modal) modal.classList.add('hidden');
    refreshAllUnifiedViews();
    if (typeof showToast === 'function') {
      showToast('Perfil eliminado', `"${target.name}" fue eliminado.`, 'fa-trash-can', 'text-rose-400');
    }
  }
  window.deleteMasterProfile = deleteMasterProfileById;

  function saveFromModal() {
    const nameInput = document.getElementById('mp-name-input');
    const editId = document.getElementById('mp-edit-id').value;
    const emoji = document.getElementById('mp-selected-emoji').value || '🧑';
    const avHid = document.getElementById('mp-selected-avatar-id');
    const avatarId = (avHid && avHid.value) ? avHid.value : 'emoji';
    const rawName = (nameInput ? nameInput.value : '').trim();
    if (!rawName) {
      if (nameInput) {
        nameInput.classList.add('border-rose-500', 'ring-1', 'ring-rose-500');
        nameInput.focus();
      }
      if (typeof showToast === 'function') {
        showToast('Falta el nombre', 'Escribe un nombre antes de crear o guardar el perfil.', 'fa-circle-info', 'text-amber-400');
      }
      return;
    }
    if (nameInput) nameInput.classList.remove('border-rose-500', 'ring-1', 'ring-rose-500');
    const finalName = rawName;

    const enabledModules = {
      turns: document.getElementById('mp-mod-turns') ? !!document.getElementById('mp-mod-turns').checked : true,
      bills: document.getElementById('mp-mod-bills') ? !!document.getElementById('mp-mod-bills').checked : true,
      vehicles: document.getElementById('mp-mod-vehicles') ? !!document.getElementById('mp-mod-vehicles').checked : true,
      health: document.getElementById('mp-mod-health') ? !!document.getElementById('mp-mod-health').checked : true,
      fitness: document.getElementById('mp-mod-fitness') ? !!document.getElementById('mp-mod-fitness').checked : true
    };
    if (!Object.values(enabledModules).some(Boolean)) {
      if (typeof showToast === 'function') {
        showToast('Elige un menú', 'Selecciona al menos un menú para mostrar este perfil.', 'fa-circle-info', 'text-amber-400');
      }
      return;
    }

    let store = ensureMasterProfilesMigrated() || { activeId: '', profiles: [] };
    let target = editId ? store.profiles.find(p => p.id === editId) : null;

    if (target) {
      target.name = finalName;
      target.emoji = emoji;
      target.avatarId = avatarId;
      target.enabledModules = enabledModules;
      target.updatedAt = Date.now();
    } else {
      const isFirst = store.profiles.length === 0;
      const suffix = isFirst ? '1' : String(Date.now()).slice(-6);
      target = {
        id: isFirst ? 'mp_1' : 'mp_' + suffix,
        name: finalName,
        emoji: emoji,
        avatarId: avatarId,
        enabledModules: enabledModules,
        updatedAt: Date.now(),
        links: {
          turnsId: isFirst ? 'sp_1' : 'sp_' + suffix,
          billsId: isFirst ? 'fin_1' : 'fin_' + suffix,
          vehId: isFirst ? 'vo_1' : 'vo_' + suffix,
          healthId: isFirst ? 'pat_1' : 'pat_' + suffix,
          fitnessId: isFirst ? 'fit_1' : 'fit_' + suffix
        }
      };
      store.profiles.push(target);
    }

    store.activeId = target.id;
    writeJSON(MP_KEY, store);
    upsertModuleProfilesForMaster(target, true);

    const modal = document.getElementById('master-profile-modal');
    if (modal) modal.classList.add('hidden');

    refreshAllUnifiedViews();
    if (typeof showToast === 'function') {
      showToast('Perfil Principal guardado', `${finalName} activo en Turnos, Finanzas, Vehículos, Salud y Fitness.`, 'fa-circle-check', 'text-emerald-400');
    }
  }

  function prepareProfileForm(profile) {
    const editIdEl = document.getElementById('mp-edit-id');
    const nameEl = document.getElementById('mp-name-input');
    const saveBtn = document.getElementById('mp-save-btn');
    const em = profile ? (profile.emoji || '🧑') : '🧑';
    const avId = profile ? (profile.avatarId || 'emoji') : 'emoji';
    if (editIdEl) editIdEl.value = profile ? profile.id : '';
    if (nameEl) {
      nameEl.value = profile ? (profile.name || '') : '';
      if (!profile) nameEl.focus();
    }
    if (saveBtn) saveBtn.textContent = profile ? 'Guardar Cambios' : 'Crear Perfil';
    const emHid = document.getElementById('mp-selected-emoji');
    if (emHid) emHid.value = em;
    const avHid = document.getElementById('mp-selected-avatar-id');
    if (avHid) avHid.value = avId;
    const storeNow = ensureMasterProfilesMigrated();
    const modBox = document.getElementById('mp-modules-section');
    const mods = (profile && profile.enabledModules) || { turns: true, bills: true, vehicles: true, health: true, fitness: true };
    ['turns', 'bills', 'vehicles', 'health', 'fitness'].forEach(k => {
      const cb = document.getElementById('mp-mod-' + k);
      if (cb) cb.checked = mods[k] !== false;
    });
    if (modBox) {
      modBox.classList.toggle('hidden', !(storeNow && storeNow.profiles.length > 0));
    }
    const delBtn = document.getElementById('mp-delete-btn');
    if (delBtn) delBtn.classList.toggle('hidden', !profile);
    renderAvatarPicker(avId, em);
  }

  function showProfileFormView(profile) {
    const listBox = document.getElementById('mp-existing-list');
    const formBox = document.getElementById('mp-form-section');
    const titleEl = document.getElementById('mp-modal-title');
    const cancelBtn = document.getElementById('mp-cancel-btn');
    const st = ensureMasterProfilesMigrated();
    const hasProfiles = !!(st && st.profiles.length > 0);
    if (listBox) listBox.classList.add('hidden');
    if (formBox) formBox.classList.remove('hidden');
    if (titleEl) titleEl.textContent = profile ? 'Editar Perfil' : 'Nuevo Perfil';
    if (cancelBtn) {
      if (hasProfiles) {
        cancelBtn.removeAttribute('data-mp-close');
        cancelBtn.setAttribute('data-mp-back', '1');
        cancelBtn.textContent = 'Volver';
      } else {
        cancelBtn.removeAttribute('data-mp-back');
        cancelBtn.setAttribute('data-mp-close', '1');
        cancelBtn.textContent = 'Cancelar';
      }
    }
    prepareProfileForm(profile);
  }

  function showProfileListView(store) {
    const listBox = document.getElementById('mp-existing-list');
    const formBox = document.getElementById('mp-form-section');
    const titleEl = document.getElementById('mp-modal-title');
    if (!store || !store.profiles || store.profiles.length === 0) {
      showProfileFormView(null);
      return;
    }
    if (titleEl) titleEl.textContent = 'Perfiles';
    if (formBox) formBox.classList.add('hidden');
    if (listBox) {
      listBox.innerHTML =
        `<div class="space-y-1">` +
          store.profiles.map(pr => {
            const isAct = pr.id === store.activeId;
            const avHtml = (pr.avatarId && pr.avatarId !== 'emoji' && typeof window.getOmniTaskAvatarHtml === 'function')
              ? window.getOmniTaskAvatarHtml(pr.avatarId, pr.emoji || '🧑', 22)
              : `<span class="text-sm leading-none">${safeEsc(pr.emoji || '🧑')}</span>`;
            const mods = pr.enabledModules || { turns: true, bills: true, vehicles: true, health: true, fitness: true };
            const activeCount = ['turns', 'bills', 'vehicles', 'health', 'fitness'].filter(k => mods[k] !== false).length;
            return `<div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border transition ${isAct ? 'bg-sky-500/15 border-sky-400/70' : 'bg-slate-900 border-slate-700/80'}">` +
              `<button type="button" data-mp-select="${safeEsc(pr.id)}" class="flex items-center gap-2 flex-1 min-w-0 text-left">` +
                `<span class="w-6 h-6 rounded-full overflow-hidden flex items-center justify-center bg-slate-800 shrink-0">${avHtml}</span>` +
                `<span class="min-w-0 flex-1 flex items-center gap-1.5">` +
                  `<span class="text-xs font-extrabold text-white truncate">${safeEsc(pr.name)}</span>` +
                  `${isAct ? '<span class="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" title="Activo"></span>' : ''}` +
                  `<span class="text-[11px] font-semibold ${isAct ? 'text-sky-300' : 'text-slate-400'} shrink-0">· ${activeCount}</span>` +
                `</span>` +
              `</button>` +
              `<button type="button" data-mp-edit="${safeEsc(pr.id)}" class="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/70 flex items-center justify-center shrink-0" title="Editar perfil" aria-label="Editar ${safeEsc(pr.name)}"><i class="fa-solid fa-pen text-[11px]"></i></button>` +
            `</div>`;
          }).join('') +
        `</div>` +
        `<button type="button" data-mp-new="1" class="w-full mt-2 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow active:scale-95 transition">+ Nuevo Perfil</button>`;
      listBox.classList.remove('hidden');
    }
  }

  window.openMasterProfileModal = function (isEdit) {
    if (typeof window.closeShiftProfileModal === 'function') window.closeShiftProfileModal();
    if (typeof window.closeBillProfileModal === 'function') window.closeBillProfileModal();
    if (typeof window.closePatientProfileModal === 'function') window.closePatientProfileModal();
    if (typeof window.closeVehOwnerProfileModal === 'function') window.closeVehOwnerProfileModal();
    if (typeof window.closeFitnessProfileModal === 'function') window.closeFitnessProfileModal();
    const modal = ensureModalExists();
    const store = ensureMasterProfilesMigrated();
    const wantEdit = isEdit === true || isEdit === 'true';
    if (!store || !store.profiles || store.profiles.length === 0) {
      showProfileFormView(null);
    } else if (wantEdit) {
      const active = store.profiles.find(p => p.id === store.activeId) || store.profiles[0];
      showProfileFormView(active);
    } else {
      showProfileListView(store);
    }

    modal.classList.remove('hidden');
  };

  // Envolver otRenderProfileGate para unificar los 5 módulos sin tocar Bebé ni Mascota
  function installUnifiedGateWrapper() {
    if (typeof window.otRenderProfileGate !== 'function' || window.otRenderProfileGate._mpWrapped) return;
    const origGate = window.otRenderProfileGate;
    const wrapped = function (parentEl, gateId, showGate, cfg) {
      if (UNIFIED_GATES.has(gateId)) {
        const hasMaster = window.hasMasterProfile();
        if (hasMaster && !showGate) {
          return origGate(parentEl, gateId, false, cfg || {});
        }
        if (hasMaster && showGate) {
          return origGate(parentEl, gateId, true, {
            emoji: (cfg && cfg.emoji) || '👤',
            title: (cfg && cfg.title) || 'Módulo desactivado en tu perfil',
            desc: 'Activa este menú en tu perfil desde Perfiles para empezar a usarlo.',
            btnText: 'Abrir Perfiles',
            btnClass: (cfg && cfg.btnClass) || 'bg-sky-600 hover:bg-sky-500',
            onclick: 'openMasterProfileModal(true)'
          });
        }
        if (showGate) {
          return origGate(parentEl, gateId, true, {
            emoji: (cfg && cfg.emoji) || '👤',
            title: 'Crea tu Perfil Principal',
            desc: 'Con un solo perfil activas Turnos, Finanzas, Vehículos, Salud y Fitness a la vez. Bebé y Mascota siguen aparte.',
            btnText: '+ Crear Perfil Principal',
            btnClass: (cfg && cfg.btnClass) || 'bg-sky-600 hover:bg-sky-500',
            onclick: 'openMasterProfileModal(false)'
          });
        }
      }
      return origGate(parentEl, gateId, showGate, cfg);
    };
    wrapped._mpWrapped = true;
    window.otRenderProfileGate = wrapped;
  }

  installUnifiedGateWrapper();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      installUnifiedGateWrapper();
      ensureMasterProfilesMigrated();
      syncMasterTopButton();
    });
  } else {
    ensureMasterProfilesMigrated();
    syncMasterTopButton();
  }
})();
