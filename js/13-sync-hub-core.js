(function () {
      const PATIENTS_KEY = 'mimedicina_patients_v1';
      const PETS_KEY = 'cal_pets_v1';
      const PETS_DEL_KEY = 'cal_pets_deleted_v1';

      function loadPatientsStore() {
        try {
          const raw = window.OmniStore.get(PATIENTS_KEY);
          if (raw) {
            const p = JSON.parse(raw);
            if (p && Array.isArray(p.patients) && p.patients.length > 0) {
              if (!p.deletedIds || typeof p.deletedIds !== 'object') p.deletedIds = {};
              if (!p.patients.some(x => x.id === p.activePatientId)) p.activePatientId = p.patients[0].id;
              return p;
            }
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js', _err); }
        return {
          activePatientId: 'pat_1',
          patients: [{ id: 'pat_1', name: 'Paciente 1', emoji: '🧑', cloudSyncEnabled: false, updatedAt: Date.now() }],
          deletedIds: {}
        };
      }
      function savePatientsStore(store) {
        try { window.OmniStore.set(PATIENTS_KEY, JSON.stringify(store)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js', _err); }
      }

      window.getActiveHealthPatientId = function () {
        return loadPatientsStore().activePatientId || 'pat_1';
      };
      window.getActiveHealthPatient = function () {
        const s = loadPatientsStore();
        return s.patients.find(p => p.id === s.activePatientId) || s.patients[0];
      };

      window.selectHealthPatient = function (patId) {
        const s = loadPatientsStore();
        if (!s.patients.some(p => p.id === patId)) return;
        s.activePatientId = patId;
        savePatientsStore(s);
        if (typeof renderMedsView === 'function') renderMedsView();
      };


      window._otProfileBarExpanded = window._otProfileBarExpanded || {};
      window._otProfileBarRerender = window._otProfileBarRerender || {};
      window.toggleProfileBar = function (barId) {
        if (!barId) return;
        window._otProfileBarExpanded[barId] = !window._otProfileBarExpanded[barId];
        const fn = window._otProfileBarRerender[barId];
        if (typeof fn === 'function') fn();
      };
      window.otRenderCollapsibleProfileBar = function (bar, cfg) {
        if (!bar || !cfg) return;
        if (cfg.hideWhenSingle && Number(cfg.count || 0) <= 1) {
          bar.innerHTML = '';
          bar.classList.add('hidden');
          return;
        }
        const barId = bar.id || cfg.id || 'default';
        if (typeof cfg.rerender === 'function') window._otProfileBarRerender[barId] = cfg.rerender;
        if (window._otProfileBarExpanded[barId] === undefined && cfg.defaultExpanded) {
          window._otProfileBarExpanded[barId] = true;
        }
        const expanded = !!window._otProfileBarExpanded[barId];
        bar.classList.remove('hidden');
        if (!expanded) {
          const countBadge = cfg.count > 1 ? `<span class="ot-profile-bar-count">${cfg.count}</span>` : '';
          bar.innerHTML = `<button type="button" data-action="toggleProfileBar" data-arg="${escapeHtml(barId)}" class="ot-profile-bar-toggle" aria-expanded="false">
            <span class="ot-profile-bar-toggle-left">
              ${cfg.activeAvatarHtml || ''}
              <span class="ot-profile-bar-toggle-name">${escapeHtml(cfg.activeName || 'Perfil')}</span>
              ${countBadge}
            </span>
            <span class="ot-profile-bar-toggle-right">
              <span>Perfiles</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
            </span>
          </button>`;
        } else {
          bar.innerHTML = (cfg.pillsHtml || '') + `<button type="button" data-action="toggleProfileBar" data-arg="${escapeHtml(barId)}" class="ot-profile-bar-collapse-btn" aria-expanded="true" title="Contraer perfiles" aria-label="Contraer perfiles">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>
          </button>`;
        }
      };

      window.otRenderProfileGate = function (parentEl, gateId, showGate, cfg) {
        if (!parentEl) return;
        let gate = document.getElementById(gateId);
        const kids = Array.from(parentEl.children);
        if (showGate) {
          kids.forEach(ch => {
            if (ch.id === gateId) return;
            if (!ch.dataset.otGatePrevHidden) {
              ch.dataset.otGatePrevHidden = ch.classList.contains('hidden') ? '1' : '0';
            }
            ch.classList.add('hidden');
          });
          if (!gate) {
            gate = document.createElement('div');
            gate.id = gateId;
            parentEl.appendChild(gate);
          }
          gate.className = 'bg-[#1e2733] border border-slate-700/60 rounded-2xl p-6 text-center space-y-3 shadow-xl my-2';
          gate.innerHTML = `
            <div class="text-4xl leading-none">${cfg.emoji || '👤'}</div>
            <h3 class="text-base font-black text-slate-100">${typeof escapeHtml === 'function' ? escapeHtml(cfg.title || 'Crea tu perfil') : (cfg.title || 'Crea tu perfil')}</h3>
            <p class="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">${typeof escapeHtml === 'function' ? escapeHtml(cfg.desc || '') : (cfg.desc || '')}</p>
            <button type="button" data-action="runSimpleCall" data-arg="${escapeHtml(cfg.onclick)}" class="mt-1 px-5 py-2.5 rounded-xl ${cfg.btnClass || 'bg-teal-600 hover:bg-teal-500'} text-white text-xs font-black shadow-lg active:scale-95 transition-all">
              ${cfg.btnText || '+ Crear perfil'}
            </button>
          `;
          gate.classList.remove('hidden');
        } else {
          if (gate) gate.classList.add('hidden');
          kids.forEach(ch => {
            if (ch.id === gateId) return;
            if (ch.dataset.otGatePrevHidden !== undefined) {
              if (ch.dataset.otGatePrevHidden === '0') ch.classList.remove('hidden');
              delete ch.dataset.otGatePrevHidden;
            }
          });
        }
      };
      window.getHealthPatientsList = function () {
        return loadPatientsStore().patients || [];
      };
      window.hasCreatedHealthProfile = function () {
        return hasCreatedHealthProfile(loadPatientsStore());
      };
      function hasCreatedHealthProfile(s) {
        try {
          if (window.OmniStore.get(PATIENTS_KEY)) {
            const p = s && s.patients && s.patients[0];
            if (s.patients.length > 1 || (p && p.name && p.name !== 'Paciente 1')) return true;
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js', _err); }
        const hasMeds = (typeof medications !== 'undefined' && Array.isArray(medications) && medications.length > 0);
        const hasCtrls = (typeof healthControls !== 'undefined' && Array.isArray(healthControls) && healthControls.length > 0);
        return hasMeds || hasCtrls;
      }

      window.renderHealthPatientsBar = function () {
        const s = loadPatientsStore();
        const viewMeds = document.getElementById('view-meds');
        const needGate = !hasCreatedHealthProfile(s);
        window.otRenderProfileGate(viewMeds, 'health-onboarding-gate', needGate, {
          emoji: '🩺',
          title: 'Crea tu perfil de Salud',
          desc: 'Registra medicamentos, dosis diarias, controles médicos y estadísticas por persona.',
          btnText: '+ Crear perfil de Salud',
          btnClass: 'bg-sky-600 hover:bg-sky-500',
          onclick: 'openMasterProfileModal(false)'
        });
        if (needGate) return;
        const bar = document.getElementById('health-patients-bar');
        const active = s.patients.find(p => p.id === s.activePatientId) || s.patients[0];
        let hBanner = document.getElementById('health-complete-profile-banner');
        const needHealthDetails = !!(active && !active.isCloudShared && !String(active.bloodType || '').trim() && !active.healthDetailsDismissed);
        if (needHealthDetails && bar && bar.parentNode) {
          if (!hBanner) {
            hBanner = document.createElement('div');
            hBanner.id = 'health-complete-profile-banner';
            bar.parentNode.insertBefore(hBanner, bar.nextSibling);
          }
          hBanner.className = 'mb-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-500/10 border border-sky-400/35';
          hBanner.innerHTML =
            '<div class="min-w-0">' +
              '<p class="text-[11px] font-extrabold text-sky-200 leading-tight">Completa tus datos de Salud</p>' +
              '<p class="text-[11px] text-slate-400 truncate">Agrega grupo sanguíneo u opciones de seguimiento.</p>' +
            '</div>' +
            '<div class="flex items-center gap-1.5 shrink-0">' +
              '<button type="button" data-action="openPatientProfileModal" data-arg="true" class="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold active:scale-95">Completar</button>' +
            '</div>';
          hBanner.classList.remove('hidden');
        } else if (hBanner) {
          hBanner.classList.add('hidden');
        }
        if (bar) {
          if (s.patients.length === 0) {
            bar.innerHTML = '';
            bar.classList.add('hidden');
          } else {
            const hasCloudPatient = s.patients.some(p => p && p.isCloudShared);
            const pillsHtml = s.patients.map(p => `
              <button type="button" data-action="selectHealthPatient" data-arg="${escapeHtml(p.id)}" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all active:scale-95 ${p.id === active.id ? 'bg-blue-600 text-white shadow' : 'bg-[#1e2733] text-slate-300 border border-slate-700/60'}">
                ${window.getOmniTaskAvatarHtml ? window.getOmniTaskAvatarHtml(p.avatarId, escapeHtml(p.emoji || '🧑'), 18) : `<span>${escapeHtml(p.emoji || '🧑')}</span>`}<span>${escapeHtml(p.name || 'Paciente')}</span>${p.isCloudShared ? `<i class="fa-solid fa-cloud text-[11px] text-sky-200/90 shrink-0" title="Compartido desde la nube" aria-label="Compartido desde la nube"></i>` : ''}
              </button>
            `).join('');
            const activeAv = window.getOmniTaskAvatarHtml ? window.getOmniTaskAvatarHtml(active.avatarId, escapeHtml(active.emoji || '🧑'), 18) : `<span>${escapeHtml(active.emoji || '🧑')}</span>`;
            window.otRenderCollapsibleProfileBar(bar, {
              activeName: (active.name && active.name !== 'Paciente 1') ? active.name : (active.name || 'Paciente 1'),
              activeAvatarHtml: activeAv,
              count: s.patients.length,
              hideWhenSingle: !hasCloudPatient,
              defaultExpanded: true,
              pillsHtml,
              rerender: window.renderHealthPatientsBar
            });
          }
        }
        const emojiEl = document.getElementById('health-active-patient-emoji');
        const nameEl = document.getElementById('health-active-patient-name');
        const syncEl = document.getElementById('health-patient-sync-badge');
        const delBtn = document.getElementById('health-patient-quick-del-btn');
        const patRooms = (typeof window.getRoomsForSyncItem === 'function') ? window.getRoomsForSyncItem('pat', active.id) : [];
        const patLiveRooms = patRooms.filter(r => r && r.lastSyncOk === true);
        const isSynced = patLiveRooms.length > 0;
        const isPatPending = !isSynced && patRooms.length > 0;
        if (emojiEl) {
          if (active.avatarId && active.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml) {
            emojiEl.innerHTML = (window.getOmniTaskHeroAvatarHtml && window.getOmniTaskHeroAvatarHtml(active.avatarId, active.emoji || '🧑')) || window.getOmniTaskAvatarHtml(active.avatarId, escapeHtml(active.emoji || '🧑'), 48);
            emojiEl.style.padding = '0';
            emojiEl.style.overflow = 'hidden';
          } else {
            emojiEl.textContent = active.emoji || '🧑';
            emojiEl.style.padding = '';
          }
        }
        if (nameEl) nameEl.textContent = (active.name && active.name !== 'Paciente 1') ? active.name : `${active.name || 'Paciente 1'} (Sin nombre)`;
        if (syncEl) {
          syncEl.textContent = isSynced
            ? `☁️ ${patLiveRooms.map(r => r.roomName || r.name).join(' · ')}`
            : (isPatPending ? `⏳ ${patRooms.map(r => r.roomName || r.name).join(' · ')} (sin sincronizar)` : '📱 Solo en este celular');
          syncEl.className = isSynced
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold px-2 py-0.5 rounded text-[11px]'
            : (isPatPending
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold px-2 py-0.5 rounded text-[11px]'
              : 'bg-sky-500/20 text-sky-300 border border-sky-500/40 font-bold px-2 py-0.5 rounded text-[11px]');
        }
        const liveBtn = document.getElementById('health-live-sync-btn');
        if (liveBtn) liveBtn.classList.toggle('hidden', !isSynced);
        const editBtn = document.getElementById('health-btn-edit-profile');
        if (editBtn) { editBtn.innerHTML = '<i class="fa-solid fa-pen"></i>'; const lbl = (active.name && active.name !== 'Paciente 1') ? 'Editar perfil' : 'Completar perfil'; editBtn.title = lbl; editBtn.setAttribute('aria-label', lbl); }
        if (delBtn) delBtn.classList.remove('hidden');
        const cycBtn = document.getElementById('medRegistrationCycle');
        const hasCycleOn = !!(active && active.cycleConfig && active.cycleConfig.enabled);
        if (cycBtn) cycBtn.classList.toggle('hidden', !hasCycleOn);
        if (!hasCycleOn && typeof activeMedRegistration !== 'undefined' && activeMedRegistration === 'cycle' && typeof switchMedRegistration === 'function') {
          switchMedRegistration('control');
        }

        // Compute 4 Hero KPIs for active patient
        try {
          const today = new Date();
          const todayKey = typeof formatDateKey === 'function' ? formatDateKey(today.getFullYear(), today.getMonth(), today.getDate()) : '';
          const pCtrls = (Array.isArray(healthControls) ? healthControls : []).filter(c => c && ((c.patientId || 'pat_1') === active.id)).length;
          const pMeds = (Array.isArray(medications) ? medications : []).filter(m => m && ((m.patientId || 'pat_1') === active.id)).length;
          const pDoses = (typeof getDosesForMedDate === 'function' && todayKey)
            ? getDosesForMedDate(todayKey, false).filter(d => ((d.med && d.med.patientId) || 'pat_1') === active.id).length
            : 0;
          const setT = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
          setT('health-stat-controls', String(pCtrls));
          setT('health-stat-meds', String(pMeds));
          setT('health-stat-doses', String(pDoses));
          setT('health-stat-blood', active.bloodType ? String(active.bloodType) : '—');
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js', _err); }
      };

      window.openPatientProfileModal = async function (isEdit) {
        if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('health-patient-modal');
        const s = loadPatientsStore();
        if (!isEdit && typeof hasPaidOrTrialProAccess === 'function' && !hasPaidOrTrialProAccess() && s.patients.length >= 1) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('multi_patient');
          return;
        }
        const m = document.getElementById('health-patient-modal');
        if (!m) return;
        const active = isEdit ? (s.patients.find(p => p.id === s.activePatientId) || s.patients[0]) : null;
        document.getElementById('health-patient-edit-id').value = active ? active.id : '';
        document.getElementById('health-patient-modal-title').textContent = active ? '✏️ Editar Paciente' : '🧑 Nuevo Paciente';
        document.getElementById('health-patient-name').value = active ? (active.name || '') : '';
        document.getElementById('health-patient-emoji').value = active ? (active.emoji || '🧑') : '🧑';
        const bEl = document.getElementById('health-patient-blood');
        if (bEl) bEl.value = active ? (active.bloodType || '') : '';
        const avEl = document.getElementById('health-patient-avatar-id');
        if (avEl) avEl.value = active ? (active.avatarId || 'emoji') : 'emoji';
        const showCalEl = document.getElementById('health-patient-show-cal');
        if (showCalEl) showCalEl.checked = active ? (typeof window.isEntityShownInLocalCalendar === 'function' ? window.isEntityShownInLocalCalendar('patient', active.id, active.showInCalendar) : active.showInCalendar !== false) : true;
        const cc = (active && active.cycleConfig) || {};
        const cycEnEl = document.getElementById('hp-cycle-enabled');
        const cycOptsEl = document.getElementById('hp-cycle-opts');
        if (cycEnEl) cycEnEl.checked = !!cc.enabled;
        if (cycOptsEl) cycOptsEl.classList.toggle('hidden', !cc.enabled);
        const cycGoalEl = document.getElementById('hp-cycle-goal');
        if (cycGoalEl) cycGoalEl.value = cc.goal === 'fertile' ? 'fertile' : 'track';
        const cycLenEl = document.getElementById('hp-cycle-len');
        if (cycLenEl) cycLenEl.value = String(cc.cycleLength || 28);
        const perLenEl = document.getElementById('hp-period-len');
        if (perLenEl) perLenEl.value = String(cc.periodLength || 5);
        const cycPrivEl = document.getElementById('hp-cycle-private');
        if (cycPrivEl) cycPrivEl.checked = cc.privateLocalOnly !== false;
        if (window.renderOmniTaskAvatarPickerGrid) {
          window.renderOmniTaskAvatarPickerGrid('health-patient-avatar-grid', avEl ? avEl.value : 'emoji', 'selectHealthPatientAvatarId');
        }
        const addAnotherPat = document.getElementById('health-patient-add-another-btn');
        if (addAnotherPat) addAnotherPat.classList.toggle('hidden', !isEdit);
        m.classList.remove('hidden');
      };

      window.closePatientProfileModal = function () {
        const m = document.getElementById('health-patient-modal');
        if (m) m.classList.add('hidden');
      };

      window.selectHealthPatientAvatarId = function (aid) {
        const avEl = document.getElementById('health-patient-avatar-id');
        if (avEl) avEl.value = aid || 'emoji';
        if (window.renderOmniTaskAvatarPickerGrid) {
          window.renderOmniTaskAvatarPickerGrid('health-patient-avatar-grid', aid || 'emoji', 'selectHealthPatientAvatarId');
        }
      };

      window.savePatientProfileForm = function () {
        const name = (document.getElementById('health-patient-name').value || '').trim();
        if (!name) {
          if (typeof showToast === 'function') showToast('Falta nombre', 'Ingresa el nombre del paciente.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        const emoji = document.getElementById('health-patient-emoji').value || '🧑';
        const bloodType = (document.getElementById('health-patient-blood')?.value || '').trim();
        const avatarId = (document.getElementById('health-patient-avatar-id')?.value || 'emoji').trim();
        const showInCalendar = document.getElementById('health-patient-show-cal') ? document.getElementById('health-patient-show-cal').checked : true;
        const cycleConfig = {
          enabled: !!(document.getElementById('hp-cycle-enabled') && document.getElementById('hp-cycle-enabled').checked),
          goal: document.getElementById('hp-cycle-goal')?.value === 'fertile' ? 'fertile' : 'track',
          cycleLength: Math.min(40, Math.max(21, Number(document.getElementById('hp-cycle-len')?.value) || 28)),
          periodLength: Math.min(10, Math.max(2, Number(document.getElementById('hp-period-len')?.value) || 5)),
          privateLocalOnly: document.getElementById('hp-cycle-private') ? document.getElementById('hp-cycle-private').checked : true
        };
        const s = loadPatientsStore();
        const editId = document.getElementById('health-patient-edit-id').value;
        let targetPatId = editId;
        if (editId) {
          const p = s.patients.find(x => x.id === editId);
          if (p) { p.name = name; p.emoji = emoji; p.bloodType = bloodType; p.avatarId = avatarId; p.showInCalendar = true; p.cycleConfig = cycleConfig; p.updatedAt = Date.now(); }
        } else {
          const nid = 'pat_' + Date.now();
          targetPatId = nid;
          s.patients.push({ id: nid, name, emoji, bloodType, avatarId, showInCalendar: true, cycleConfig, cloudSyncEnabled: false, syncRoomCode: '', updatedAt: Date.now() });
          s.activePatientId = nid;
        }
        if (typeof window.setEntityShownInLocalCalendar === 'function') {
          window.setEntityShownInLocalCalendar('patient', targetPatId, showInCalendar);
        }
        if (typeof renderCalendar === 'function') { try { renderCalendar(); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js', _err); } }
        savePatientsStore(s);
        window.closePatientProfileModal();
        if (typeof renderMedsView === 'function') renderMedsView();
        if (typeof window.triggerFamilyRoomSync === 'function') window.triggerFamilyRoomSync();
        if (typeof showToast === 'function') showToast('Paciente guardado', name, 'fa-check', 'text-emerald-400');
      };


      window.purgeHealthDataForPatientIds = function (patientIds) {
        try {
          const ids = new Set((Array.isArray(patientIds) ? patientIds : [patientIds]).filter(Boolean));
          if (ids.size === 0) return 0;
          const removedMedIds = new Set();
          let changed = 0;
          if (Array.isArray(medications)) {
            const before = medications.length;
            medications = medications.filter(m => {
              const pid = (m && m.patientId) || 'pat_1';
              if (ids.has(pid)) {
                if (m && m.id) removedMedIds.add(String(m.id));
                return false;
              }
              return true;
            });
            if (medications.length !== before) {
              changed += (before - medications.length);
              if (typeof medLogs === 'object' && medLogs && removedMedIds.size > 0) {
                Object.keys(medLogs).forEach(lk => {
                  for (const mid of removedMedIds) {
                    if (lk.includes('_' + mid + '_') || lk.endsWith('_' + mid) || lk.includes(mid + '_')) {
                      delete medLogs[lk];
                      break;
                    }
                  }
                });
              }
              if (typeof persistMedicationData === 'function') persistMedicationData();
            }
          }
          if (Array.isArray(healthControls)) {
            const beforeC = healthControls.length;
            healthControls = healthControls.filter(c => !ids.has((c && c.patientId) || 'pat_1'));
            if (healthControls.length !== beforeC) {
              changed += (beforeC - healthControls.length);
              if (typeof persistHealthControls === 'function') persistHealthControls();
            }
          }
          if (changed > 0) {
            if (typeof renderMedsView === 'function') renderMedsView();
            if (typeof refreshPrimaryCalendarMarkers === 'function') refreshPrimaryCalendarMarkers();
          }
          return changed;
        } catch (_err) {
          if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js:purgeHealth', _err);
          return 0;
        }
      };

      window.pruneOrphanHealthData = function () {
        try {
          const s = loadPatientsStore();
          const validIds = new Set((s.patients || []).filter(p => p && p.id).map(p => p.id));
          const deletedIds = Object.keys(s.deletedIds || {});
          const toPurge = new Set(deletedIds);
          if (validIds.size > 0) {
            if (Array.isArray(medications)) {
              medications.forEach(m => {
                const pid = (m && m.patientId) || 'pat_1';
                if (!validIds.has(pid)) toPurge.add(pid);
              });
            }
            if (Array.isArray(healthControls)) {
              healthControls.forEach(c => {
                const pid = (c && c.patientId) || 'pat_1';
                if (!validIds.has(pid)) toPurge.add(pid);
              });
            }
          }
          if (toPurge.size > 0) {
            return window.purgeHealthDataForPatientIds(Array.from(toPurge));
          }
          return 0;
        } catch (_err) {
          if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js:pruneOrphan', _err);
          return 0;
        }
      };

      if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', () => { setTimeout(() => window.pruneOrphanHealthData(), 600); });
        } else {
          setTimeout(() => window.pruneOrphanHealthData(), 600);
        }
      }

      window.deleteActiveHealthPatient = function () {
        const s = loadPatientsStore();
        if (!s.patients.length) return;
        const active = s.patients.find(p => p.id === s.activePatientId) || s.patients[0];
        const doDelete = () => {
          s.deletedIds[active.id] = Date.now();
          s.patients = s.patients.filter(p => p.id !== active.id);
          if (s.patients.length === 0) {
            try { window.OmniStore.remove(PATIENTS_KEY); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js', _err); }
          } else {
            s.activePatientId = s.patients[0].id;
            savePatientsStore(s);
          }
          if (typeof window.purgeHealthDataForPatientIds === 'function') {
            window.purgeHealthDataForPatientIds([active.id]);
          }
          if (typeof renderMedsView === 'function') renderMedsView();
          if (typeof refreshPrimaryCalendarMarkers === 'function') refreshPrimaryCalendarMarkers();
          if (typeof window.triggerFamilyRoomSync === 'function') window.triggerFamilyRoomSync();
          if (typeof showToast === 'function') showToast('Paciente eliminado', active.name || 'Registro eliminado', 'fa-trash-can', 'text-amber-400');
        };
        if (typeof showConfirmModal === 'function') {
          showConfirmModal('Eliminar paciente', `¿Seguro que deseas eliminar a ${active.name || 'este paciente'} y sus controles/medicamentos?`, doDelete, 'Eliminar');
        } else {
          doDelete();
        }
      };

      // ---- FAMILY CLOUD EXTRAS (Pets + Patients inside same room) ----
      window.buildFamilyExtrasForCloud = function () {
        const extras = {};
        try {
          const allPets = JSON.parse(window.OmniStore.get(PETS_KEY) || '[]');
          const delPets = JSON.parse(window.OmniStore.get(PETS_DEL_KEY) || '{}');
          extras.familyPets = {
            pets: allPets.filter(p => p && p.cloudSyncEnabled === true),
            deletedIds: delPets
          };
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js', _err); }
        try {
          const ps = loadPatientsStore();
          const syncedPats = ps.patients.filter(p => p && p.cloudSyncEnabled === true);
          const syncedIds = new Set(syncedPats.map(p => p.id));
          extras.familyPatients = {
            patients: syncedPats,
            deletedIds: ps.deletedIds || {},
            medications: (Array.isArray(medications) ? medications : []).filter(m => syncedIds.has((m && m.patientId) || 'pat_1')),
            healthControls: (Array.isArray(healthControls) ? healthControls : []).filter(c => syncedIds.has((c && c.patientId) || 'pat_1'))
          };
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js', _err); }
        return extras;
      };

      window.mergeFamilyExtrasFromCloud = function (remotePayload) {
        // 1. Merge synced Pets
        try {
          if (remotePayload && remotePayload.familyPets) {
            const fp = remotePayload.familyPets;
            const localDel = JSON.parse(window.OmniStore.get(PETS_DEL_KEY) || '{}');
            const mergedDel = Object.assign({}, localDel, fp.deletedIds || {});
            window.OmniStore.set(PETS_DEL_KEY, JSON.stringify(mergedDel));

            const localPets = JSON.parse(window.OmniStore.get(PETS_KEY) || '[]');
            const petMap = new Map();
            localPets.forEach(p => { if (p && p.id && !mergedDel[p.id]) petMap.set(p.id, p); });
            (Array.isArray(fp.pets) ? fp.pets : []).forEach(rp => {
              if (!rp || !rp.id || mergedDel[rp.id]) return;
              const lp = petMap.get(rp.id);
              if (lp && lp.cloudSyncEnabled === false) return;
              if (!lp || (Number(rp.updatedAt || 0) >= Number(lp.updatedAt || 0))) {
                petMap.set(rp.id, Object.assign({}, rp, { cloudSyncEnabled: true }));
              }
            });
            window.OmniStore.set(PETS_KEY, JSON.stringify(Array.from(petMap.values())));
            if (typeof window.renderPetsView === 'function') window.renderPetsView();
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js', _err); }

        // 2. Merge synced Patients + their meds/controls
        try {
          if (remotePayload && remotePayload.familyPatients) {
            const fp = remotePayload.familyPatients;
            const ps = loadPatientsStore();
            const mergedDel = Object.assign({}, ps.deletedIds || {}, fp.deletedIds || {});
            ps.deletedIds = mergedDel;

            const patMap = new Map();
            ps.patients.forEach(p => { if (p && p.id && !mergedDel[p.id]) patMap.set(p.id, p); });
            const syncedFromRemote = new Set();
            (Array.isArray(fp.patients) ? fp.patients : []).forEach(rp => {
              if (!rp || !rp.id || mergedDel[rp.id]) return;
              const lp = patMap.get(rp.id);
              if (lp && lp.cloudSyncEnabled === false) return;
              syncedFromRemote.add(rp.id);
              if (!lp || (Number(rp.updatedAt || 0) >= Number(lp.updatedAt || 0))) {
                patMap.set(rp.id, Object.assign({}, rp, { cloudSyncEnabled: true }));
              }
            });
            if (patMap.size === 0) {
              patMap.set('pat_1', { id: 'pat_1', name: 'Paciente 1', emoji: '🧑', cloudSyncEnabled: false, updatedAt: Date.now() });
            }
            ps.patients = Array.from(patMap.values());
            if (!ps.patients.some(p => p.id === ps.activePatientId)) ps.activePatientId = ps.patients[0].id;
            savePatientsStore(ps);

            if (syncedFromRemote.size > 0) {
              if (Array.isArray(fp.medications) && Array.isArray(medications)) {
                const medMap = new Map(medications.filter(m => m && !mergedDel[(m.patientId || 'pat_1')]).map(m => [m.id, m]));
                fp.medications.forEach(rm => {
                  if (rm && rm.id && syncedFromRemote.has(rm.patientId || 'pat_1')) medMap.set(rm.id, rm);
                });
                medications = Array.from(medMap.values());
                if (typeof persistMedicationData === 'function') persistMedicationData();
              }
              if (Array.isArray(fp.healthControls) && Array.isArray(healthControls)) {
                const ctrlMap = new Map(healthControls.filter(c => c && !mergedDel[(c.patientId || 'pat_1')]).map(c => [c.id, c]));
                fp.healthControls.forEach(rc => {
                  if (rc && rc.id && syncedFromRemote.has(rc.patientId || 'pat_1')) ctrlMap.set(rc.id, rc);
                });
                healthControls = Array.from(ctrlMap.values());
                if (typeof persistHealthControls === 'function') persistHealthControls();
              }
            }
            if (typeof renderMedsView === 'function') renderMedsView();
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('13-sync-hub-core.js', _err); }
      };

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') window.closePatientProfileModal();
      });

      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => { window.renderHealthPatientsBar(); }, 600);
      });
    })();
