(function () {
      const BP_KEY = 'cal_bill_profiles_v1';

      function loadBillProfilesStore() {
        try {
          const raw = localStorage.getItem(BP_KEY);
          if (raw) {
            const p = JSON.parse(raw);
            if (p && Array.isArray(p.profiles) && p.profiles.length > 0) {
              if (!p.deletedIds || typeof p.deletedIds !== 'object') p.deletedIds = {};
              if (!p.profiles.some(x => x.id === p.activeProfileId)) p.activeProfileId = p.profiles[0].id;
              return p;
            }
          }
        } catch (_) {}
        return {
          activeProfileId: 'fin_1',
          profiles: [{ id: 'fin_1', name: 'Mis Finanzas', emoji: '💸', updatedAt: Date.now() }],
          deletedIds: {}
        };
      }
      function saveBillProfilesStore(s) {
        try { localStorage.setItem(BP_KEY, JSON.stringify(s)); } catch (_) {}
      }

      window.getActiveBillProfileId = function () {
        return loadBillProfilesStore().activeProfileId || 'fin_1';
      };

      window.selectBillProfile = function (id) {
        const s = loadBillProfilesStore();
        if (!s.profiles.some(p => p.id === id)) return;
        s.activeProfileId = id;
        saveBillProfilesStore(s);
        if (typeof window.renderBillsView === 'function') window.renderBillsView();
      };

      function hasCreatedBillProfile() {
        try { if (localStorage.getItem(BP_KEY)) return true; } catch (_) {}
        try {
          const b = JSON.parse(localStorage.getItem('cal_bills_v1') || '[]');
          if (Array.isArray(b) && b.length > 0) return true;
        } catch (_) {}
        return false;
      }

      window.renderBillProfilesBar = function () {
        const panelBills = document.getElementById('mf-panel-bills');
        const needGate = !hasCreatedBillProfile();
        if (typeof window.otRenderProfileGate === 'function') {
          window.otRenderProfileGate(panelBills, 'bills-onboarding-gate', needGate, {
            emoji: '💸',
            title: 'Crea tu perfil de Finanzas',
            desc: 'Controla cuentas por pagar, gastos mensuales y estadísticas por perfil.',
            btnText: '+ Crear perfil de Finanzas',
            btnClass: 'bg-emerald-600 hover:bg-emerald-500',
            onclick: 'openBillProfileModal(true)'
          });
        }
        if (needGate) return;
        const s = loadBillProfilesStore();
        const bar = document.getElementById('bills-profiles-bar');
        const active = s.profiles.find(p => p.id === s.activeProfileId) || s.profiles[0];
        if (bar) {
          if (s.profiles.length <= 1) {
            bar.innerHTML = '';
            bar.classList.add('hidden');
          } else {
            bar.classList.remove('hidden');
            bar.innerHTML = s.profiles.map(p => `
              <button type="button" onclick="selectBillProfile(${jsArg(p.id)})" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all active:scale-95 ${p.id === active.id ? 'bg-emerald-600 text-white shadow' : 'bg-[#1e2733] text-slate-300 border border-slate-700/60'}">
                ${(p.avatarId && p.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml) ? window.getOmniTaskAvatarHtml(p.avatarId, escapeHtml(p.emoji || '💸'), 18) : `<span>${escapeHtml(p.emoji || '💸')}</span>`}<span>${escapeHtml(p.name || 'Finanzas')}</span>
              </button>`).join('') + `
              <button type="button" onclick="openBillProfileModal(false)" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap bg-slate-900/80 text-emerald-300 border border-emerald-500/40 active:scale-95 ml-auto shrink-0">+ Otro perfil</button>`;
          }
        }
        const eEl = document.getElementById('bills-active-emoji');
        const nEl = document.getElementById('bills-active-name');
        const dBtn = document.getElementById('bills-profile-quick-del-btn');
        if (eEl) {
          if (active.avatarId && active.avatarId !== 'emoji' && window.getOmniTaskHeroAvatarHtml) {
            eEl.innerHTML = window.getOmniTaskHeroAvatarHtml(active.avatarId, active.emoji || '💸') || escapeHtml(active.emoji || '💸');
            eEl.style.padding = '0';
            eEl.style.overflow = 'hidden';
          } else {
            eEl.textContent = active.emoji || '💸';
            eEl.style.padding = '';
          }
        }
        if (nEl) nEl.textContent = (active.name || 'Mis Finanzas') + (active.ownerName ? ` · 👤 ${active.ownerName}` : '');
        if (dBtn) dBtn.classList.remove('hidden');
      };

      window.openBillProfileModal = function (isEdit) {
        const s = loadBillProfilesStore();
        if (!isEdit && typeof hasPaidOrTrialProAccess === 'function' && !hasPaidOrTrialProAccess() && s.profiles.length >= 1) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('multi_bills');
          return;
        }
        const m = document.getElementById('bills-profile-modal');
        if (!m) return;
        const active = isEdit ? (s.profiles.find(p => p.id === s.activeProfileId) || s.profiles[0]) : null;
        document.getElementById('bills-profile-edit-id').value = active ? active.id : '';
        document.getElementById('bills-profile-modal-title').textContent = active ? '✏️ Editar Perfil de Finanzas' : '💸 Nuevo Perfil de Finanzas';
        document.getElementById('bills-profile-name').value = active ? (active.name || '') : '';
        document.getElementById('bills-profile-emoji').value = active ? (active.emoji || '💸') : '💸';
        const bOwn = document.getElementById('bills-profile-owner');
        if (bOwn) bOwn.value = active ? (active.ownerName || '') : '';
        const bAv = document.getElementById('bills-profile-avatar-id');
        if (bAv) bAv.value = active ? (active.avatarId || 'emoji') : 'emoji';
        if (window.renderOmniTaskAvatarPickerGrid) {
          window.renderOmniTaskAvatarPickerGrid('bills-profile-avatar-grid', bAv ? bAv.value : 'emoji', 'selectBillProfileAvatarId');
        }
        const addBtn = document.getElementById('bills-profile-add-another-btn');
        if (addBtn) addBtn.classList.toggle('hidden', !isEdit);
        m.classList.remove('hidden');
      };

      window.closeBillProfileModal = function () {
        const m = document.getElementById('bills-profile-modal');
        if (m) m.classList.add('hidden');
      };

      window.selectBillProfileAvatarId = function (aid) {
        const el = document.getElementById('bills-profile-avatar-id');
        if (el) el.value = aid || 'emoji';
        if (window.renderOmniTaskAvatarPickerGrid) {
          window.renderOmniTaskAvatarPickerGrid('bills-profile-avatar-grid', aid || 'emoji', 'selectBillProfileAvatarId');
        }
      };

      window.saveBillProfileForm = function () {
        const name = (document.getElementById('bills-profile-name').value || '').trim();
        if (!name) {
          if (typeof showToast === 'function') showToast('Falta nombre', 'Ingresa un nombre para este perfil de finanzas.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        const emoji = document.getElementById('bills-profile-emoji').value || '💸';
        const ownerName = (document.getElementById('bills-profile-owner')?.value || '').trim();
        const avatarId = (document.getElementById('bills-profile-avatar-id')?.value || 'emoji').trim();
        const tsNow = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
        const s = loadBillProfilesStore();
        const editId = document.getElementById('bills-profile-edit-id').value;
        if (editId) {
          const p = s.profiles.find(x => x.id === editId);
          if (p) { p.name = name; p.emoji = emoji; p.ownerName = ownerName; p.avatarId = avatarId; p.updatedAt = tsNow; }
        } else {
          const nid = 'fin_' + Date.now();
          s.profiles.push({ id: nid, name, emoji, ownerName, avatarId, updatedAt: tsNow });
          s.activeProfileId = nid;
        }
        saveBillProfilesStore(s);
        window.closeBillProfileModal();
        if (typeof window.renderBillsView === 'function') window.renderBillsView();
        if (typeof window.scheduleHubSyncDebounced === 'function') window.scheduleHubSyncDebounced();
        if (typeof showToast === 'function') showToast('Perfil guardado', name, 'fa-check', 'text-emerald-400');
      };

      window.deleteActiveBillProfile = function () {
        const s = loadBillProfilesStore();
        if (!s.profiles.length) return;
        const active = s.profiles.find(p => p.id === s.activeProfileId) || s.profiles[0];
        const doDel = () => {
          s.deletedIds[active.id] = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
          s.profiles = s.profiles.filter(p => p.id !== active.id);
          if (s.profiles.length === 0) {
            try { localStorage.removeItem(BP_KEY); } catch (_) {}
          } else {
            s.activeProfileId = s.profiles[0].id;
            saveBillProfilesStore(s);
          }
          try {
            const bills = JSON.parse(localStorage.getItem('cal_bills_v1') || '[]');
            const remaining = bills.filter(b => !(b && ((b.profileId || 'fin_1') === active.id)));
            localStorage.setItem('cal_bills_v1', JSON.stringify(remaining));
          } catch (_) {}
          if (typeof window.renderBillsView === 'function') window.renderBillsView();
          if (typeof window.scheduleHubSyncDebounced === 'function') window.scheduleHubSyncDebounced();
          if (typeof showToast === 'function') showToast('Perfil eliminado', active.name || 'Perfil eliminado', 'fa-trash-can', 'text-amber-400');
        };
        if (typeof showConfirmModal === 'function') {
          showConfirmModal('Eliminar perfil de finanzas', `¿Seguro que deseas eliminar "${active.name}" y sus cuentas asociadas?`, doDel, 'Eliminar');
        } else doDel();
      };

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') window.closeBillProfileModal();
      });

      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => { window.renderBillProfilesBar(); }, 650);
      });
    })();
