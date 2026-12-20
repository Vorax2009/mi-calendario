(function () {
      const SP_KEY = 'cal_shift_profiles_v1';

      function loadShiftProfilesStore() {
        try {
          const raw = window.OmniStore.get(SP_KEY);
          if (raw) {
            const p = JSON.parse(raw);
            if (p && Array.isArray(p.profiles)) {
              if (!p.deletedIds || typeof p.deletedIds !== 'object') p.deletedIds = {};
              if (p.profiles.length > 0 && !p.profiles.some(x => x.id === p.activeProfileId)) p.activeProfileId = p.profiles[0].id;
              if (p.profiles.length === 0) p.activeProfileId = '';
              return p;
            }
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('15-turns-profiles.js', _err); }
        return {
          activeProfileId: '',
          profiles: [],
          deletedIds: {}
        };
      }
      function saveShiftProfilesStore(s) {
        try { window.OmniStore.set(SP_KEY, JSON.stringify(s)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('15-turns-profiles.js', _err); }
      }

      window.getActiveShiftProfileId = function () {
        return loadShiftProfilesStore().activeProfileId || 'sp_1';
      };

      window.selectShiftProfile = function (id) {
        const s = loadShiftProfilesStore();
        if (!s.profiles.some(p => p.id === id)) return;
        s.activeProfileId = id;
        saveShiftProfilesStore(s);
        if (typeof renderTurnsView === 'function') renderTurnsView();
      };

      window.getShiftProfilesList = function () {
        const list = loadShiftProfilesStore().profiles || [];
        try {
          const rawMp = window.OmniStore.get('omnitask_master_profiles_v1');
          const mp = rawMp ? JSON.parse(rawMp) : null;
          if (mp && Array.isArray(mp.profiles)) {
            const disabledTurnIds = new Set();
            mp.profiles.forEach(m => {
              if (m && m.enabledModules && m.enabledModules.turns === false && m.links && m.links.turnsId) {
                disabledTurnIds.add(m.links.turnsId);
              }
            });
            if (disabledTurnIds.size > 0) {
              return list.filter(p => p && !disabledTurnIds.has(p.id));
            }
          }
        } catch (_err) {
          if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('15-turns-profiles.js', _err);
        }
        return list;
      };
      window.hasCreatedShiftProfile = hasCreatedShiftProfile;
      function hasCreatedShiftProfile() {
        const listNow = window.getShiftProfilesList ? window.getShiftProfilesList() : (loadShiftProfilesStore().profiles || []);
        if (Array.isArray(listNow) && listNow.length > 0) return true;
        try {
          if (window.OmniStore.get('omnitask_master_profiles_v1')) return false;
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('15-turns-profiles.js', _err); }
        try {
          if (typeof dayDataMap === 'object' && dayDataMap) {
            return Object.values(dayDataMap).some(arr => Array.isArray(arr) && arr.some(n => n && n.isShift));
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('15-turns-profiles.js', _err); }
        return false;
      }

      window.renderShiftProfilesBar = function () {
        const viewTurns = document.getElementById('view-turns');
        const needGate = !hasCreatedShiftProfile();
        if (typeof window.otRenderProfileGate === 'function') {
          window.otRenderProfileGate(viewTurns, 'turns-onboarding-gate', needGate, {
            emoji: '🕒',
            title: 'Crea tu perfil de Turnos',
            desc: 'Organiza tus turnos, ciclos rotativos, horarios y estadísticas por persona.',
            btnText: '+ Crear perfil de Turnos',
            btnClass: 'bg-purple-600 hover:bg-purple-500',
            onclick: 'openMasterProfileModal(false)'
          });
        }
        if (needGate) return;
        const s = loadShiftProfilesStore();
        const bar = document.getElementById('turns-profiles-bar');
        const active = s.profiles.find(p => p.id === s.activeProfileId) || s.profiles[0];
        if (bar) {
          if (s.profiles.length === 0) {
            bar.innerHTML = '';
            bar.classList.add('hidden');
          } else {
            const hasCloudProfile = s.profiles.some(p => p && p.isCloudShared);
            const pillsHtml = s.profiles.map(p => `
              <button type="button" data-action="selectShiftProfile" data-arg="${escapeHtml(p.id)}" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all active:scale-95 ${p.id === active.id ? 'bg-purple-600 text-white shadow' : 'bg-[#1e2733] text-slate-300 border border-slate-700/60'}">
                ${(p.avatarId && p.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml) ? window.getOmniTaskAvatarHtml(p.avatarId, escapeHtml(p.emoji || '🕒'), 18) : `<span>${escapeHtml(p.emoji || '🕒')}</span>`}<span>${escapeHtml(p.name || 'Turnos')}</span>${p.isCloudShared ? `<i class="fa-solid fa-cloud text-[11px] text-sky-200/90 shrink-0" title="Compartido desde la nube" aria-label="Compartido desde la nube"></i>` : ''}
              </button>`).join('');
            const activeAv = (active.avatarId && active.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml) ? window.getOmniTaskAvatarHtml(active.avatarId, escapeHtml(active.emoji || '🕒'), 18) : `<span>${escapeHtml(active.emoji || '🕒')}</span>`;
            if (typeof window.otRenderCollapsibleProfileBar === 'function') {
              window.otRenderCollapsibleProfileBar(bar, {
                activeName: active.name || 'Mis Turnos',
                activeAvatarHtml: activeAv,
                count: s.profiles.length,
                hideWhenSingle: !hasCloudProfile,
                defaultExpanded: true,
                pillsHtml,
                rerender: window.renderShiftProfilesBar
              });
            } else {
              bar.classList.remove('hidden');
              bar.innerHTML = pillsHtml;
            }
          }
        }
        const eEl = document.getElementById('turns-active-emoji');
        const nEl = document.getElementById('turns-active-name');
        const dBtn = document.getElementById('turns-profile-quick-del-btn');
        if (eEl) {
          if (active.avatarId && active.avatarId !== 'emoji' && window.getOmniTaskHeroAvatarHtml) {
            eEl.innerHTML = window.getOmniTaskHeroAvatarHtml(active.avatarId, active.emoji || '🕒') || escapeHtml(active.emoji || '🕒');
            eEl.style.padding = '0';
            eEl.style.overflow = 'hidden';
          } else {
            eEl.textContent = active.emoji || '🕒';
            eEl.style.padding = '';
          }
        }
        if (nEl) nEl.textContent = (active.name || 'Mis Turnos') + (active.ownerName ? ` · 👤 ${active.ownerName}` : '');
        if (dBtn) dBtn.classList.remove('hidden');
      };

      window.openShiftProfileModal = async function (isEdit) {
        const s = loadShiftProfilesStore();
        if (!isEdit && typeof hasPaidOrTrialProAccess === 'function' && !hasPaidOrTrialProAccess() && s.profiles.length >= 1) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('multi_turns');
          return;
        }
        if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('turns-profile-modal');
        const m = document.getElementById('turns-profile-modal');
        if (!m) return;
        const active = isEdit ? (s.profiles.find(p => p.id === s.activeProfileId) || s.profiles[0]) : null;
        document.getElementById('turns-profile-edit-id').value = active ? active.id : '';
        document.getElementById('turns-profile-modal-title').textContent = active ? '✏️ Editar Perfil de Turnos' : '🕒 Nuevo Perfil de Turnos';
        document.getElementById('turns-profile-name').value = active ? (active.name || '') : '';
        document.getElementById('turns-profile-emoji').value = active ? (active.emoji || '🕒') : '🕒';
        const tOwn = document.getElementById('turns-profile-owner');
        if (tOwn) tOwn.value = active ? (active.ownerName || '') : '';
        const tAv = document.getElementById('turns-profile-avatar-id');
        if (tAv) tAv.value = active ? (active.avatarId || 'emoji') : 'emoji';
        if (window.renderOmniTaskAvatarPickerGrid) {
          window.renderOmniTaskAvatarPickerGrid('turns-profile-avatar-grid', tAv ? tAv.value : 'emoji', 'selectShiftProfileAvatarId');
        }
        const addBtn = document.getElementById('turns-profile-add-another-btn');
        if (addBtn) addBtn.classList.toggle('hidden', !isEdit);
        m.classList.remove('hidden');
      };

      window.closeShiftProfileModal = function () {
        const m = document.getElementById('turns-profile-modal');
        if (m) m.classList.add('hidden');
      };

      window.selectShiftProfileAvatarId = function (aid) {
        const el = document.getElementById('turns-profile-avatar-id');
        if (el) el.value = aid || 'emoji';
        if (window.renderOmniTaskAvatarPickerGrid) {
          window.renderOmniTaskAvatarPickerGrid('turns-profile-avatar-grid', aid || 'emoji', 'selectShiftProfileAvatarId');
        }
      };

      window.saveShiftProfileForm = function () {
        const name = (document.getElementById('turns-profile-name').value || '').trim();
        if (!name) {
          if (typeof showToast === 'function') showToast('Falta nombre', 'Ingresa un nombre para este perfil de turnos.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        const emoji = document.getElementById('turns-profile-emoji').value || '🕒';
        const ownerName = (document.getElementById('turns-profile-owner')?.value || '').trim();
        const avatarId = (document.getElementById('turns-profile-avatar-id')?.value || 'emoji').trim();
        const s = loadShiftProfilesStore();
        const editId = document.getElementById('turns-profile-edit-id').value;
        if (editId) {
          const p = s.profiles.find(x => x.id === editId);
          if (p) { p.name = name; p.emoji = emoji; p.ownerName = ownerName; p.avatarId = avatarId; p.updatedAt = Date.now(); }
        } else {
          const nid = 'sp_' + Date.now();
          s.profiles.push({ id: nid, name, emoji, ownerName, avatarId, updatedAt: Date.now() });
          s.activeProfileId = nid;
        }
        saveShiftProfilesStore(s);
        window.closeShiftProfileModal();
        if (typeof renderTurnsView === 'function') renderTurnsView();
        if (typeof window.scheduleHubSyncDebounced === 'function') window.scheduleHubSyncDebounced();
        if (typeof showToast === 'function') showToast('Perfil guardado', name, 'fa-check', 'text-emerald-400');
      };

      window.deleteActiveShiftProfile = function () {
        const s = loadShiftProfilesStore();
        if (!s.profiles.length) return;
        const active = s.profiles.find(p => p.id === s.activeProfileId) || s.profiles[0];
        const doDel = () => {
          s.deletedIds[active.id] = Date.now();
          s.profiles = s.profiles.filter(p => p.id !== active.id);
          if (s.profiles.length === 0) {
            try { window.OmniStore.remove(SP_KEY); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('15-turns-profiles.js', _err); }
          } else {
            s.activeProfileId = s.profiles[0].id;
            saveShiftProfilesStore(s);
          }
          try {
            if (typeof dayDataMap === 'object' && dayDataMap) {
              Object.keys(dayDataMap).forEach(dk => {
                if (Array.isArray(dayDataMap[dk])) {
                  dayDataMap[dk] = dayDataMap[dk].filter(n => !(n && n.isShift && ((n.shiftProfileId || 'sp_1') === active.id)));
                }
              });
              if (typeof saveToLocalStorage === 'function') saveToLocalStorage();
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('15-turns-profiles.js', _err); }
          if (typeof renderTurnsView === 'function') renderTurnsView();
          if (typeof renderAll === 'function') renderAll();
          if (typeof window.scheduleHubSyncDebounced === 'function') window.scheduleHubSyncDebounced();
          if (typeof showToast === 'function') showToast('Perfil eliminado', active.name || 'Perfil eliminado', 'fa-trash-can', 'text-amber-400');
        };
        if (typeof showConfirmModal === 'function') {
          showConfirmModal('Eliminar perfil de turnos', `¿Seguro que deseas eliminar "${active.name}" y sus turnos asociados?`, doDel, 'Eliminar');
        } else doDel();
      };

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') window.closeShiftProfileModal();
      });

      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => { window.renderShiftProfilesBar(); }, 650);
      });
    })();
