// MÓDULO VEHÍCULOS Y VENCIMIENTOS ANUALES (Chile: Revisión Técnica por dígito, Permiso Circulación, SOAP y Mantención)
    (function () {
      const VEHICLES_KEY = 'cal_vehicles_v1';
      const ACTIVE_VEH_KEY = 'omnitask_active_vehicle_v1';

      window.getActiveVehicleId = function (listOpt) {
        const list = Array.isArray(listOpt) ? listOpt : loadVehicles();
        if (!list.length) return '';
        try {
          const saved = window.OmniStore.get(ACTIVE_VEH_KEY);
          if (saved && list.some(v => v && v.id === saved)) return saved;
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('07-vehicles.js', _err); }
        return list[0].id;
      };

      window.selectVehicleProfile = function (id) {
        try { window.OmniStore.set(ACTIVE_VEH_KEY, id); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('07-vehicles.js', _err); }
        if (typeof window.renderVehiclesView === 'function') window.renderVehiclesView();
      };

      function showVehConfirmModal(titleTxt, bodyTxt, onConfirm) {
        let m = document.getElementById('veh-confirm-modal');
        if (!m) {
          m = document.createElement('div');
          m.id = 'veh-confirm-modal';
          m.className = 'ot-v117-modal-bg hidden';
          m.style.cssText = 'position:fixed;inset:0;z-index:95;background:rgba(2,6,23,0.82);align-items:center;justify-content:center;padding:16px;';
          window.otSetClick(m, function (e) { if (e.target === m) { m.classList.add('hidden'); m.style.display = 'none'; } });
          m.innerHTML = `
            <div class="ot-v117-card w-full max-w-sm p-4 space-y-3" style="background:#0f172a;border:1px solid #334155;border-radius:16px;box-shadow:0 24px 48px rgba(0,0,0,0.65);">
              <h3 id="veh-conf-title" class="text-sm font-black text-rose-300"></h3>
              <p id="veh-conf-body" class="text-xs text-slate-300"></p>
              <div class="flex gap-2 pt-1">
                <button type="button" id="veh-conf-cancel" class="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold">Cancelar</button>
                <button type="button" id="veh-conf-ok" class="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow">Eliminar</button>
              </div>
            </div>`;
          document.body.appendChild(m);
        }
        document.getElementById('veh-conf-title').textContent = titleTxt;
        document.getElementById('veh-conf-body').textContent = bodyTxt;
        window.otSetClick(document.getElementById('veh-conf-cancel'), () => { m.classList.add('hidden'); m.style.display = 'none'; });
        window.otSetClick(document.getElementById('veh-conf-ok'), () => {
          m.classList.add('hidden'); m.style.display = 'none';
          if (typeof onConfirm === 'function') onConfirm();
        });
        m.classList.remove('hidden');
        m.style.display = 'flex';
      }

      window.deleteActiveVehicleProfile = function () {
        const owners = getVehOwners();
        const actOwn = getActiveVehOwner();
        if (actOwn && owners.length) {
          showVehConfirmModal(
            '🗑️ Eliminar perfil de Vehículos',
            `¿Seguro que deseas eliminar el perfil "${actOwn.name}"?`,
            () => {
              const remaining = owners.filter(o => o.id !== actOwn.id);
              try {
                window.OmniStore.set(VEH_OWNERS_KEY, JSON.stringify(remaining));
                window.OmniStore.set(VEH_ACTIVE_OWNER_KEY, remaining[0] ? remaining[0].id : '');
              } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('07-vehicles.js', _err); }
              if (typeof window.renderVehiclesView === 'function') window.renderVehiclesView();
            }
          );
          return;
        }
        const actId = window.getActiveVehicleId();
        if (actId && typeof window.deleteVehicleItem === 'function') window.deleteVehicleItem(actId);
      };

      window.openActiveVehicleProfile = function () {
        if (typeof window.openVehOwnerProfileModal === 'function') {
          window.openVehOwnerProfileModal(true);
        }
      };

      function renderVehiclesProfilesBar(list) {
        const bar = document.getElementById('vehicles-profiles-bar');
        const actId = window.getActiveVehicleId(list);
        const active = list.find(v => v && v.id === actId) || list[0];
        if (bar) {
          if (list.length <= 1) {
            bar.innerHTML = '';
            bar.classList.add('hidden');
          } else {
            bar.classList.remove('hidden');
            bar.innerHTML = list.map(v => {
              const vIcon = v.vehicleType || '🚗';
              const vTitle = getVehicleDisplayTitle(v);
              return `<button type="button" data-action="selectVehicleProfile" data-arg="${escapeHtml(v.id)}" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all active:scale-95 ${v.id === active.id ? 'bg-sky-600 text-white shadow' : 'bg-[#1e2733] text-slate-300 border border-slate-700/60'}">
                ${(v.avatarId && v.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml) ? window.getOmniTaskAvatarHtml(v.avatarId, escapeHtml(vIcon), 18) : `<span>${escapeHtml(vIcon)}</span>`}<span>${escapeHtml(vTitle)}</span>
              </button>`;
            }).join('') + `<button type="button" data-action="openVehicleModal" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap bg-slate-900/80 text-sky-300 border border-sky-500/40 active:scale-95 ml-auto shrink-0">+ Otro vehículo</button>`;
          }
        }
        const actOwn = getActiveVehOwner();
        const ownersList = getVehOwners();
        if (bar && ownersList.length > 0) {
          if (ownersList.length <= 1) {
            bar.innerHTML = '';
            bar.classList.add('hidden');
          } else {
            const pillsHtml = ownersList.map(o => {
              const isOn = actOwn && o.id === actOwn.id;
              const avHtml = (o.avatarId && o.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml)
                ? window.getOmniTaskAvatarHtml(o.avatarId, '🧑', 18) : '<span>🧑</span>';
              return `<button type="button" data-action="selectVehOwnerProfile" data-arg="${escapeHtml(o.id)}" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all active:scale-95 ${isOn ? 'bg-sky-600 text-white shadow' : 'bg-[#1e2733] text-slate-300 border border-slate-700/60'}">${avHtml}<span>${escapeHtml(o.name)}</span></button>`;
            }).join('');
            const activeAv = (actOwn && actOwn.avatarId && actOwn.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml)
              ? window.getOmniTaskAvatarHtml(actOwn.avatarId, '🧑', 18) : '<span>🧑</span>';
            if (typeof window.otRenderCollapsibleProfileBar === 'function') {
              window.otRenderCollapsibleProfileBar(bar, {
                activeName: (actOwn && actOwn.name) || 'Vehículos',
                activeAvatarHtml: activeAv,
                count: ownersList.length,
                hideWhenSingle: true,
                defaultExpanded: true,
                pillsHtml,
                rerender: window.renderVehiclesView
              });
            } else {
              bar.classList.remove('hidden');
              bar.innerHTML = pillsHtml;
            }
          }
        }
        if (actOwn) {
          const eEl = document.getElementById('veh-active-emoji');
          const nEl = document.getElementById('veh-active-name');
          if (nEl) nEl.textContent = actOwn.name || 'Mis Vehículos';
          if (eEl) {
            if (actOwn.avatarId && actOwn.avatarId !== 'emoji' && window.getOmniTaskHeroAvatarHtml) {
              eEl.innerHTML = window.getOmniTaskHeroAvatarHtml(actOwn.avatarId, '🚗') || '🚗';
              eEl.style.padding = '0';
              eEl.style.overflow = 'hidden';
            } else {
              eEl.textContent = '🚗';
              eEl.style.padding = '';
              eEl.style.overflow = '';
            }
          }
        }
        if (active) {
          const vIcon = active.vehicleType || '🚗';
          const eEl = document.getElementById('veh-active-emoji');
          const nEl = document.getElementById('veh-active-name');
          const sEl = document.getElementById('veh-active-subtitle');
          if (eEl && !actOwn) {
            if (active.avatarId && active.avatarId !== 'emoji' && window.getOmniTaskHeroAvatarHtml) {
              eEl.innerHTML = window.getOmniTaskHeroAvatarHtml(active.avatarId, vIcon) || escapeHtml(vIcon);
              eEl.style.padding = '0';
              eEl.style.overflow = 'hidden';
            } else {
              eEl.textContent = vIcon;
              eEl.style.padding = '';
            }
          }
          if (nEl && !actOwn) nEl.textContent = getVehicleDisplayTitle(active) + (active.ownerName ? ` · 👤 ${active.ownerName}` : '');
          if (sEl) {
            const parts = [active.plate ? `Patente ${active.plate}` : '', active.year ? `Año ${active.year}` : ''].filter(Boolean);
            sEl.textContent = parts.length ? parts.join(' · ') : 'Rev. Técnica, Permiso, SOAP y Aceite';
          }
        }
      }
      // Calendario oficial MTT Chile según último dígito de patente (0-9 -> mes 1-12)
      const PRT_DIGIT_MONTH = { '9': 1, '0': 2, '1': 4, '2': 5, '3': 6, '4': 7, '5': 8, '6': 9, '7': 10, '8': 11 };
      const PRT_MONTH_NAMES = ['', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

      window.getVehicleEventsForDate = function (dateKey) {
        if (!dateKey) return [];
        const list = loadVehicles();
        const events = [];
        list.forEach(v => {
          [
            { field: 'prtDate', label: 'Revisión Técnica' },
            { field: 'permisoDate', label: 'Permiso de Circulación' },
            { field: 'soapDate', label: 'SOAP' },
            { field: 'oilDate', label: 'Cambio de Aceite' }
          ].forEach(it => {
            if (v[it.field] === dateKey) {
              events.push({
                vehicleId: v.id,
                vehicleName: v.name || 'Vehículo',
                plate: v.plate || '',
                field: it.field,
                label: it.label,
                date: dateKey
              });
            }
          });
        });
        return events;
      };

      function refreshCalendarAfterVehicleChange() {
        if (typeof renderMonthCalendar === 'function') renderMonthCalendar();
        if (typeof renderYearView === 'function') renderYearView();
      }

      function loadVehicles() {
        try {
          const arr = JSON.parse(window.OmniStore.get(VEHICLES_KEY) || '[]');
          return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
      }

      function saveVehicles(list) {
        try { window.OmniStore.set(VEHICLES_KEY, JSON.stringify(list)); } catch (e) { if (typeof showToast === 'function') showToast('Error al guardar', 'No hay espacio suficiente en el almacenamiento local.', 'fa-triangle-exclamation', 'text-rose-400'); }
      }

      function nextDateForMonthEnd(monthNum) {
        const now = new Date();
        let yr = now.getFullYear();
        const curM = now.getMonth() + 1;
        if (curM > monthNum) yr += 1;
        const lastDay = new Date(yr, monthNum, 0).getDate();
        return `${yr}-${String(monthNum).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      }

      function daysUntilDate(dateStr) {
        if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
        const [y, m, d] = dateStr.split('-').map(Number);
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const target = new Date(y, m - 1, d);
        return Math.round((target - today) / 86400000);
      }

      function badgeForDays(days) {
        if (days === null) return { text: 'Sin fecha', cls: 'bg-slate-800 text-slate-400 border-slate-700' };
        if (days < 0) return { text: `Vencido hace ${Math.abs(days)}d`, cls: 'bg-rose-950/80 text-rose-300 border-rose-500/50' };
        if (days === 0) return { text: 'Vence HOY', cls: 'bg-rose-950/80 text-rose-300 border-rose-500/50' };
        if (days <= 30) return { text: `En ${days} días`, cls: 'bg-amber-950/70 text-amber-300 border-amber-500/50' };
        return { text: `Al día (${days}d)`, cls: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40' };
      }

      window.autoCalcVehiclePrtFromPlate = function () {
        try { if (typeof getActiveHolidayCountryCode === "function" && getActiveHolidayCountryCode() !== "CL") return; } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('07-vehicles.js', _err); }
        const plate = (document.getElementById('veh-plate')?.value || '').trim().toUpperCase();
        const hint = document.getElementById('veh-prt-hint');
        const prtInput = document.getElementById('veh-prt-date');
        const digits = plate.match(/\d/g);
        const lastDigit = digits && digits.length ? digits[digits.length - 1] : null;
        if (lastDigit !== null && PRT_DIGIT_MONTH[lastDigit]) {
          const m = PRT_DIGIT_MONTH[lastDigit];
          if (prtInput && !document.getElementById('veh-edit-id')?.value) {
            prtInput.value = nextDateForMonthEnd(m);
          }
          if (hint) {
            hint.textContent = `Dígito ${lastDigit}: Revisión Técnica oficial en ${PRT_MONTH_NAMES[m]}.`;
            hint.classList.remove('hidden');
          }
        } else if (hint) {
          hint.classList.add('hidden');
        }
      };


      const VEH_OWNERS_KEY = 'omnitask_veh_owners_v1';
      const VEH_ACTIVE_OWNER_KEY = 'omnitask_veh_active_owner_v1';

      function getVehOwners() {
        try {
          const arr = JSON.parse(window.OmniStore.get(VEH_OWNERS_KEY) || '[]');
          if (Array.isArray(arr) && arr.length) return arr;
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('07-vehicles.js', _err); }
        const list = loadVehicles();
        if (list.length) {
          const def = [{ id: 'vo_1', name: list[0].owner || 'Mis Vehículos', avatarId: list[0].avatarId || 'emoji' }];
          try { window.OmniStore.set(VEH_OWNERS_KEY, JSON.stringify(def)); window.OmniStore.set(VEH_ACTIVE_OWNER_KEY, 'vo_1'); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('07-vehicles.js', _err); }
          return def;
        }
        return [];
      }
      function getActiveVehOwner() {
        const owners = getVehOwners();
        if (!owners.length) return null;
        const aid = window.OmniStore.get(VEH_ACTIVE_OWNER_KEY);
        return owners.find(o => o.id === aid) || owners[0];
      }
      window.selectVehOwnerProfile = function (id) {
        try { window.OmniStore.set(VEH_ACTIVE_OWNER_KEY, String(id)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('07-vehicles.js', _err); }
        if (typeof window.renderVehiclesView === 'function') window.renderVehiclesView();
      };
      window.openVehOwnerProfileModal = async function (isEdit) {
        if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('veh-owner-profile-modal');
        const modal = document.getElementById('veh-owner-profile-modal');
        if (!modal) return;
        const act = isEdit ? getActiveVehOwner() : null;
        document.getElementById('veh-owner-edit-id').value = act ? act.id : '';
        document.getElementById('veh-owner-modal-title').textContent = act ? '👤 Editar Perfil de Vehículos' : '👤 Nuevo Perfil de Vehículos';
        document.getElementById('veh-owner-name-input').value = act ? (act.name || '') : '';
        const avId = (act && act.avatarId) ? act.avatarId : 'emoji';
        const avInp = document.getElementById('veh-avatar-id');
        if (avInp) avInp.value = avId;
        if (typeof window.renderOmniTaskAvatarPickerGrid === 'function') {
          const g = document.getElementById('veh-profile-avatar-grid');
          if (g) g.dataset.otOpen = '0';
          window.renderOmniTaskAvatarPickerGrid('veh-profile-avatar-grid', avId, 'selectVehicleAvatarId');
        }
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      };
      window.closeVehOwnerProfileModal = function () {
        const modal = document.getElementById('veh-owner-profile-modal');
        if (!modal) return;
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      };
      window.saveVehOwnerProfile = function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        const name = String(document.getElementById('veh-owner-name-input').value || '').trim();
        if (!name) return;
        const editId = document.getElementById('veh-owner-edit-id').value;
        const avId = (document.getElementById('veh-avatar-id') && document.getElementById('veh-avatar-id').value) || 'emoji';
        const owners = getVehOwners();
        let savedId = editId;
        if (editId) {
          const idx = owners.findIndex(o => o.id === editId);
          if (idx >= 0) { owners[idx].name = name; owners[idx].avatarId = avId; }
        } else {
          savedId = 'vo_' + Date.now().toString(36);
          owners.push({ id: savedId, name, avatarId: avId });
        }
        try {
          window.OmniStore.set(VEH_OWNERS_KEY, JSON.stringify(owners));
          window.OmniStore.set(VEH_ACTIVE_OWNER_KEY, savedId);
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('07-vehicles.js', _err); }
        window.closeVehOwnerProfileModal();
        if (typeof window.renderVehiclesView === 'function') window.renderVehiclesView();
      };

      window.updateVehicleKmQuick = function (id) {
        const list = loadVehicles();
        const item = list.find(x => x.id === id);
        if (!item) return;
        const val = window.prompt('Kilometraje actual (km):', item.currentKm ? String(item.currentKm) : '');
        if (val === null) return;
        const n = parseInt(String(val).replace(/[^0-9]/g, ''), 10);
        if (!Number.isFinite(n) || n < 0) return;
        item.currentKm = n;
        item.updatedAt = Date.now();
        saveVehicles(list);
        renderVehiclesView();
        if (typeof showToast === 'function') showToast('Kilometraje actualizado', `${item.name}: ${n.toLocaleString('es-CL')} km`, 'fa-gauge-high', 'text-sky-400');
      };
      window.openVehicleModal = async function (id = null) {
        if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('vehicle-form-modal');
        const modal = document.getElementById('vehicle-form-modal');
        if (!modal) return;
        const list = loadVehicles();
        if (!id && typeof hasPaidOrTrialProAccess === 'function' && !hasPaidOrTrialProAccess() && list.length >= FREE_VEHICLE_LIMIT) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('multi_vehicle');
          return;
        }
        const item = id ? list.find(v => v.id === id) : null;
        document.getElementById('vehicle-modal-title').innerHTML = item
          ? '<i class="fa-solid fa-car"></i> Editar Vehículo'
          : '<i class="fa-solid fa-car"></i> Nuevo Vehículo';
        document.getElementById('veh-edit-id').value = item ? item.id : '';
        document.getElementById('veh-plate').value = item ? item.plate : '';
        if (document.getElementById('veh-brand')) document.getElementById('veh-brand').value = item ? (item.brand || '') : '';
        if (document.getElementById('veh-model')) document.getElementById('veh-model').value = item ? (item.model || '') : '';
        if (document.getElementById('veh-year')) document.getElementById('veh-year').value = item ? (item.year || '') : '';
        if (document.getElementById('veh-type')) document.getElementById('veh-type').value = (item && item.vehicleType) ? item.vehicleType : '🚗';
        document.getElementById('veh-prt-date').value = item ? (item.prtDate || '') : '';
        document.getElementById('veh-permiso-date').value = item ? (item.permisoDate || '') : '';
        document.getElementById('veh-soap-date').value = item ? (item.soapDate || '') : '';
        document.getElementById('veh-oil-date').value = item ? (item.oilDate || '') : '';
        if (document.getElementById('veh-km')) document.getElementById('veh-km').value = (item && item.currentKm) ? item.currentKm : '';
        if (document.getElementById('veh-oil-km')) document.getElementById('veh-oil-km').value = (item && item.nextOilKm) ? item.nextOilKm : '';
        if (document.getElementById('veh-alarm-enabled')) document.getElementById('veh-alarm-enabled').checked = !!(item && item.alarmEnabled);
        if (document.getElementById('veh-alarm-time-wrap')) document.getElementById('veh-alarm-time-wrap').classList.toggle('hidden', !(item && item.alarmEnabled));
        if (document.getElementById('veh-alarm-time')) document.getElementById('veh-alarm-time').value = (item && item.alarmTime) || '09:00';
        if (document.getElementById('veh-owner')) document.getElementById('veh-owner').value = item ? (item.ownerName || '') : '';
        const vAv = document.getElementById('veh-avatar-id');
        if (vAv) vAv.value = item ? (item.avatarId || 'emoji') : 'emoji';
        if (window.renderOmniTaskAvatarPickerGrid) {
          window.renderOmniTaskAvatarPickerGrid('veh-profile-avatar-grid', vAv ? vAv.value : 'emoji', 'selectVehicleAvatarId');
        }
        window.autoCalcVehiclePrtFromPlate();
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      };

      window.closeVehicleModal = function () {
        const modal = document.getElementById('vehicle-form-modal');
        if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
      };

      window.selectVehicleAvatarId = function (aid) {
        const el = document.getElementById('veh-avatar-id');
        if (el) el.value = aid || 'emoji';
        if (window.renderOmniTaskAvatarPickerGrid) {
          window.renderOmniTaskAvatarPickerGrid('veh-profile-avatar-grid', aid || 'emoji', 'selectVehicleAvatarId');
        }
      };

      window.saveVehicleForm = function (e) {
        if (e) e.preventDefault();
        const id = document.getElementById('veh-edit-id').value || ('veh_' + Date.now());
        const brand = (document.getElementById('veh-brand')?.value || '').trim();
        const model = (document.getElementById('veh-model')?.value || '').trim();
        const year = (document.getElementById('veh-year')?.value || '').trim();
        const vehicleType = document.getElementById('veh-type')?.value || '🚗';
        const ownerName = (document.getElementById('veh-owner')?.value || '').trim();
        const avatarId = (document.getElementById('veh-avatar-id')?.value || 'emoji').trim();
        const name = [brand, model].filter(Boolean).join(' ') || 'Vehículo';
        const plate = (document.getElementById('veh-plate').value || '').trim().toUpperCase();
        const prtDate = document.getElementById('veh-prt-date').value || '';
        const permisoDate = document.getElementById('veh-permiso-date').value || '';
        const soapDate = document.getElementById('veh-soap-date').value || '';
        const oilDate = document.getElementById('veh-oil-date').value || '';
        if (!brand || !model || !prtDate || !permisoDate) return;

        const list = loadVehicles();
        const idx = list.findIndex(v => v.id === id);
        const alarmEnabled = !!document.getElementById('veh-alarm-enabled')?.checked;
        const alarmTime = document.getElementById('veh-alarm-time')?.value || '09:00';
        const existingHistory = (idx >= 0 && Array.isArray(list[idx].history)) ? list[idx].history : [];
        const currentKm = parseInt(document.getElementById('veh-km')?.value || '0', 10) || 0;
        const nextOilKm = parseInt(document.getElementById('veh-oil-km')?.value || '0', 10) || 0;
        const obj = { id, name, plate, brand, model, year, vehicleType, ownerName, avatarId, prtDate, permisoDate, soapDate, oilDate, currentKm, nextOilKm, alarmEnabled, alarmTime, updatedAt: Date.now(), history: existingHistory };
        if (idx >= 0) list[idx] = obj;
        else list.push(obj);
        try { window.OmniStore.set(ACTIVE_VEH_KEY, id); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('07-vehicles.js', _err); }
        saveVehicles(list); if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
        if (alarmEnabled !== false && window.OmniTaskNative && typeof window.OmniTaskNative.scheduleAlarm === 'function') {
          try {
            const [hh, mmAlarm] = String(alarmTime || '09:00').split(':').map(n => parseInt(n, 10) || 0);
            [['Revisión Técnica', prtDate, 'prt'], ['Permiso de Circulación', permisoDate, 'perm'], ['SOAP', soapDate, 'soap']].forEach(([lbl, iso, tag]) => {
              if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
              const [yy, mo, dd] = iso.split('-').map(Number);
              const dayMs = new Date(yy, mo - 1, dd, hh, mmAlarm, 0).getTime();
              const pre3Ms = dayMs - (3 * 86400000);
              if (pre3Ms > Date.now()) {
                window.OmniTaskNative.scheduleAlarm(pre3Ms, `🚗 En 3 días: ${lbl}`, `${name}${plate ? ' (' + plate + ')' : ''} vence el ${iso}.`, `veh_${tag}_pre3_${id}`);
              }
              if (dayMs > Date.now()) {
                window.OmniTaskNative.scheduleAlarm(dayMs, `🚗 Vence hoy: ${lbl}`, `${name}${plate ? ' (' + plate + ')' : ''}.`, `veh_${tag}_day_${id}`);
              }
            });
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('07-vehicles.js', _err); }
        }
        closeVehicleModal();
        renderVehiclesView();
        refreshCalendarAfterVehicleChange();
        showToast('Vehículo guardado', `"${name}" actualizado con sus vencimientos.`, 'fa-car', 'text-sky-400');
      };

      const VEH_FIELD_LABELS = {
        prtDate: 'Revisión Técnica',
        permisoDate: 'Permiso de Circulación',
        soapDate: 'SOAP',
        oilDate: 'Cambio de Aceite'
      };

      function shiftIsoDateYears(iso, deltaYears) {
        if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
        const [y, m, d] = iso.split('-').map(Number);
        const ny = y + deltaYears;
        const maxD = new Date(ny, m, 0).getDate();
        return `${ny}-${String(m).padStart(2, '0')}-${String(Math.min(d, maxD)).padStart(2, '0')}`;
      }
      function shiftIsoDateMonths(iso, deltaMonths) {
        if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
        const [y, m, d] = iso.split('-').map(Number);
        const target = new Date(y, m - 1 + deltaMonths, 1);
        const maxD = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
        return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(Math.min(d, maxD)).padStart(2, '0')}`;
      }

      window.closeVehicleCompleteModal = function () {
        const modal = document.getElementById('vehicle-complete-modal');
        if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
      };

      window.renewVehicleItemOneYear = async function (id, field, months) {
        const addMonths = Number(months) === 6 ? 6 : 12;
        window._vehRenewMonths = addMonths;
        const listCheck = loadVehicles();
        const vCheck = listCheck.find(x => x.id === id);
        if (!vCheck || !vCheck[field] || !/^\d{4}-\d{2}-\d{2}$/.test(vCheck[field])) return;
        const label = VEH_FIELD_LABELS[field] || field;
        const nextPreview = addMonths === 6 ? shiftIsoDateMonths(vCheck[field], 6) : shiftIsoDateYears(vCheck[field], 1);
        const nowDt = new Date();
        const todayIso = `${nowDt.getFullYear()}-${String(nowDt.getMonth() + 1).padStart(2, '0')}-${String(nowDt.getDate()).padStart(2, '0')}`;

        if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('vehicle-complete-modal');
        const modal = document.getElementById('vehicle-complete-modal');
        if (!modal) return;
        document.getElementById('veh-comp-id').value = id;
        document.getElementById('veh-comp-field').value = field;
        document.getElementById('veh-comp-date').value = todayIso;
        document.getElementById('veh-comp-city').value = vCheck.lastCity || '';
        if (document.getElementById('veh-comp-cost')) document.getElementById('veh-comp-cost').value = '';
        document.getElementById('veh-comp-desc').textContent = `¿Confirmas que realizaste "${label}" (${getVehicleDisplayTitle(vCheck)})? Se registrará en el historial y el próximo vencimiento pasará a ${nextPreview}.`;
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      };

      window.confirmVehicleCompleteModal = function (e) {
        if (e) e.preventDefault();
        const id = document.getElementById('veh-comp-id').value;
        const field = document.getElementById('veh-comp-field').value;
        const completedDate = document.getElementById('veh-comp-date').value || '';
        const city = (document.getElementById('veh-comp-city').value || '').trim();
        const cost = parseInt(document.getElementById('veh-comp-cost')?.value || '0', 10) || 0;
        const list = loadVehicles();
        const v = list.find(x => x.id === id);
        if (!v || !v[field] || !/^\d{4}-\d{2}-\d{2}$/.test(v[field])) { closeVehicleCompleteModal(); return; }
        const label = VEH_FIELD_LABELS[field] || field;
        const prevDate = v[field];
        v[field] = (window._vehRenewMonths === 6) ? shiftIsoDateMonths(prevDate, 6) : shiftIsoDateYears(prevDate, 1);
        if (field === 'oilDate') {
          if (Number(v.currentKm) > 0) v.nextOilKm = Number(v.currentKm) + 10000;
          v.alarmEnabled = true;
        }
        if (city) v.lastCity = city;
        if (!Array.isArray(v.history)) v.history = [];
        v.history.unshift({
          id: 'vh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          field,
          label,
          dueDate: prevDate,
          completedDate: completedDate || prevDate,
          city,
          cost,
          done: true
        });
        saveVehicles(list);
        if (typeof window.otTrackEvent === 'function') window.otTrackEvent('vehicle_service_logged', { item_type: String(field || 'service') });
        closeVehicleCompleteModal();
        if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
        renderVehiclesView();
        refreshCalendarAfterVehicleChange();
        showToast('Trámite realizado ✓', `${label} registrado en el historial y renovado a ${v[field]}.`, 'fa-circle-check', 'text-emerald-400');
      };

      window.revertAndDeleteVehicleHistory = function (vehId, histId) {
        const list = loadVehicles();
        const v = list.find(x => x.id === vehId);
        if (!v || !Array.isArray(v.history)) return;
        const idx = v.history.findIndex(x => x.id === histId);
        if (idx === -1) return;
        const h = v.history[idx];
        // Revertir la fecha de vencimiento -1 año (o a dueDate) para deshacer el avance
        if (h.field && v[h.field] && /^\d{4}-\d{2}-\d{2}$/.test(v[h.field])) {
          v[h.field] = shiftIsoDateYears(v[h.field], -1);
        }
        v.history.splice(idx, 1);
        saveVehicles(list);
        if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
        renderVehiclesView();
        refreshCalendarAfterVehicleChange();
        showToast('Registro deshecho', `Se eliminó "${h.label || 'trámite'}" del historial y la fecha volvió atrás.`, 'fa-rotate-left', 'text-amber-400');
      };

      window.toggleVehicleHistoryDone = function (vehId, histId) {
        window.revertAndDeleteVehicleHistory(vehId, histId);
      };

      window.closeVehicleHistoryDetailModal = function () {
        const modal = document.getElementById('vehicle-history-detail-modal');
        if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
      };

      window.openVehicleHistoryDetailModal = async function (vehId, histId) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('vehicle-history-detail-modal');
        const list = loadVehicles();
        const v = list.find(x => x.id === vehId);
        if (!v || !Array.isArray(v.history)) return;
        const h = v.history.find(x => x.id === histId);
        if (!h) return;

        const titleEl = document.getElementById('veh-hdet-title');
        const bodyEl = document.getElementById('veh-hdet-body');
        const undoBtn = document.getElementById('veh-hdet-undo-btn');
        const modal = document.getElementById('vehicle-history-detail-modal');
        if (!modal || !bodyEl) return;

        const label = h.label || VEH_FIELD_LABELS[h.field] || 'Trámite';
        const vTitle = getVehicleDisplayTitle(v);
        const vIcon = v.vehicleType || '🚗';

        if (titleEl) titleEl.innerHTML = `<span>${escapeHtml(vIcon)}</span><span>${escapeHtml(label)}</span>`;

        const row = (k, val) => `
          <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-900/80 border border-slate-800">
            <span class="text-[11px] text-slate-400 font-semibold">${k}</span>
            <span class="text-[11px] text-slate-100 font-bold text-right">${val}</span>
          </div>`;

        bodyEl.innerHTML = [
          row('Vehículo', escapeHtml(vTitle)),
          v.year ? row('Año', escapeHtml(v.year)) : '',
          v.plate ? row('Patente', `<span class="font-mono text-sky-300">${escapeHtml(v.plate)}</span>`) : '',
          row('Estado', '<span class="text-emerald-300">✅ Realizado</span>'),
          row('Fecha de realización', `<span class="font-mono">${escapeHtml(h.completedDate || '—')}</span>`),
          h.dueDate ? row('Vencimiento cubierto', `<span class="font-mono">${escapeHtml(h.dueDate)}</span>`) : '',
          row('Ciudad', h.city ? `📍 ${escapeHtml(h.city)}` : '<span class="text-slate-500 italic">No registrada</span>')
        ].filter(Boolean).join('');

        if (undoBtn) {
          window.otSetClick(undoBtn, () => {
            closeVehicleHistoryDetailModal();
            revertAndDeleteVehicleHistory(vehId, histId);
          });
        }

        modal.classList.remove('hidden');
        modal.classList.add('flex');
      };

      window.deleteVehicleItem = function (id) {
        const current = loadVehicles().find(v => v.id === id);
        if (!current) return;
        const doDelete = () => {
          if (typeof window.recordOmniTaskHubDeletion === 'function') window.recordOmniTaskHubDeletion('vehicles', id);
          const list = loadVehicles().filter(v => v.id !== id);
          saveVehicles(list);
          if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
          renderVehiclesView();
          refreshCalendarAfterVehicleChange();
          showToast('Vehículo eliminado', 'Se quitó de tu lista.', 'fa-trash-can', 'text-amber-400');
        };
        if (typeof showConfirmModal === 'function') {
          showConfirmModal('Eliminar vehículo', `¿Deseas eliminar "${current.name}" y sus vencimientos?`, doDelete);
        } else {
          doDelete();
        }
      };

      window.exportVehicleRemindersToCalendar = function (id) {
        const v = loadVehicles().find(x => x.id === id);
        if (!v) return;
        const items = [
          { title: `Revisión Técnica · ${v.name}${v.plate ? ' (' + v.plate + ')' : ''}`, date: v.prtDate },
          { title: `Permiso de Circulación · ${v.name}${v.plate ? ' (' + v.plate + ')' : ''}`, date: v.permisoDate },
          { title: `SOAP · ${v.name}${v.plate ? ' (' + v.plate + ')' : ''}`, date: v.soapDate },
          { title: `Cambio de Aceite · ${v.name}${v.plate ? ' (' + v.plate + ')' : ''}`, date: v.oilDate }
        ].filter(it => it.date && /^\d{4}-\d{2}-\d{2}$/.test(it.date));

        if (items.length === 0) return;
        const lines = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//OmniTask//Vehiculos//ES',
          'CALSCALE:GREGORIAN',
          'METHOD:PUBLISH'
        ];
        items.forEach((it, idx) => {
          const compact = it.date.replace(/-/g, '');
          lines.push(
            'BEGIN:VEVENT',
            `UID:veh-${encodeURIComponent(v.id)}-${idx}-${compact}@omnitask`,
            `DTSTART;VALUE=DATE:${compact}`,
            `SUMMARY:${typeof escapeIcsText === 'function' ? escapeIcsText(it.title) : it.title}`,
            'DESCRIPTION:Recordatorio anual generado por OmniTask',
            'BEGIN:VALARM',
            'ACTION:DISPLAY',
            `DESCRIPTION:${typeof escapeIcsText === 'function' ? escapeIcsText(it.title) : it.title}`,
            'TRIGGER:-P15D',
            'END:VALARM',
            'BEGIN:VALARM',
            'ACTION:DISPLAY',
            `DESCRIPTION:${typeof escapeIcsText === 'function' ? escapeIcsText(it.title) : it.title}`,
            'TRIGGER:-P3D',
            'END:VALARM',
            'END:VEVENT'
          );
        });
        lines.push('END:VCALENDAR');
        const ics = lines.join('\r\n') + '\r\n';
        if (typeof deliverIcsFileToUser === 'function') {
          deliverIcsFileToUser(ics, `omnitask_vehiculo_${v.plate || 'auto'}.ics`, `Alarmas de "${v.name}" enviadas a tu Calendario.`);
        }
      };

      let vehiclesActiveSubTab = 'upcoming';

      window.setVehiclesSubTab = function (tab) {
        vehiclesActiveSubTab = (tab === 'list' || tab === 'stats') ? tab : 'upcoming';
        const tabs = [
          { key: 'upcoming', btn: document.getElementById('vehicles-subtab-upcoming'), panel: document.getElementById('vehicles-upcoming-container') },
          { key: 'list', btn: document.getElementById('vehicles-subtab-list'), panel: document.getElementById('vehicles-list-container') },
          { key: 'stats', btn: document.getElementById('vehicles-subtab-stats'), panel: document.getElementById('vehicles-stats-container') }
        ];
        const activeCls = 'py-2 px-1.5 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition-all shadow bg-sky-600 text-white';
        const inactiveCls = 'py-2 px-1.5 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition-all bg-slate-800/80 text-slate-300 border border-slate-700/80 hover:bg-slate-700';

        tabs.forEach(t => {
          const isAct = t.key === vehiclesActiveSubTab;
          if (t.btn) { t.btn.className = isAct ? activeCls : inactiveCls; t.btn.setAttribute('aria-selected', String(isAct)); }
          if (t.panel) t.panel.classList.toggle('hidden', !isAct);
        });
        renderVehiclesView();
      };

      function getVehicleDisplayTitle(v) {
        const bm = [v && v.brand, v && v.model].filter(Boolean).join(' ').trim();
        return bm || (v && v.name) || 'Vehículo';
      }

      if (!window._expandedVehicleIds) window._expandedVehicleIds = new Set();
      if (!window._expandedBrandStats) window._expandedBrandStats = new Set();

      window.toggleVehicleCardExpand = function (id) {
        if (window._expandedVehicleIds.has(id)) window._expandedVehicleIds.delete(id);
        else window._expandedVehicleIds.add(id);
        renderVehiclesView();
      };

      window.toggleBrandStatsExpand = function (brandKey) {
        if (window._expandedBrandStats.has(brandKey)) window._expandedBrandStats.delete(brandKey);
        else window._expandedBrandStats.add(brandKey);
        renderVehiclesView();
      };

      window.renderVehiclesView = function () {
        if (typeof window.updateMaintFinanceHeroStats === 'function') window.updateMaintFinanceHeroStats();
        const upcomingContainer = document.getElementById('vehicles-upcoming-container');
        const listContainer = document.getElementById('vehicles-list-container');
        const statsContainer = document.getElementById('vehicles-stats-container');
        if (!listContainer) return;
        const list = loadVehicles();
        const vehOwners = getVehOwners();
        const panelVeh = document.getElementById('mf-panel-vehicles');
        if (typeof window.otRenderProfileGate === 'function') {
          window.otRenderProfileGate(panelVeh, 'vehicles-onboarding-gate', vehOwners.length === 0 && list.length === 0, {
            emoji: '🚗',
            title: 'Crea tu perfil de Vehículo',
            desc: 'Controla Revisión Técnica, Permiso de Circulación, SOAP, Cambio de Aceite y estadísticas.',
            btnText: '+ Crear perfil de Vehículo',
            btnClass: 'bg-sky-600 hover:bg-sky-500',
            onclick: 'openMasterProfileModal(false)'
          });
          if (vehOwners.length === 0 && list.length === 0) return;
        }
        renderVehiclesProfilesBar(list);

        if (vehOwners.length > 0 && list.length === 0) {
          const actOwn = getActiveVehOwner();
          const noCarHtml = `<div class="bg-[#1e2733] p-5 rounded-2xl border border-slate-700/70 text-center space-y-2.5"><div class="text-3xl">🚗</div><h4 class="text-sm font-black text-white">${actOwn ? escapeHtml(actOwn.name) : 'Tus vehículos'}</h4><p class="text-xs text-slate-300">Agrega tu auto, SUV o moto para controlar Revisión Técnica, SOAP y aceite.</p><button type="button" data-action="openVehicleModal" class="px-4 py-2 rounded-xl ot-subtab-cyan text-white text-xs font-black shadow">+ Agregar vehículo</button></div>`;
          if (upcomingContainer) upcomingContainer.innerHTML = noCarHtml;
          if (listContainer) listContainer.innerHTML = noCarHtml;
          if (statsContainer) statsContainer.innerHTML = noCarHtml;
          return;
        }
        if (list.length === 0) {
          const emptyHtml = `
            <div class="text-center py-8 text-slate-400 text-xs space-y-2.5 bg-slate-900/50 rounded-2xl border border-slate-800/80 px-4">
              <div class="text-3xl leading-none">🚗</div>
              <p class="font-bold text-slate-100 text-sm">No hay vehículos registrados</p>
              <p class="text-[11px] text-slate-400">Controla Revisión Técnica, Permiso de Circulación, SOAP y Cambio de Aceite con alertas automáticas.</p>
              <button type="button" data-action="openVehicleModal" class="mt-1 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold shadow active:scale-95 transition-all">
                + Agregar mi primer vehículo
              </button>
            </div>
          `;
          if (upcomingContainer) upcomingContainer.innerHTML = emptyHtml;
          listContainer.innerHTML = emptyHtml;
          if (statsContainer) statsContainer.innerHTML = emptyHtml;
          return;
        }

        // Collect all active due documents across vehicles
        const allDocs = [];
        list.forEach(v => {
          const title = getVehicleDisplayTitle(v);
          const vIcon = v.vehicleType || '🚗';
          [
            { label: 'Revisión Técnica', field: 'prtDate', date: v.prtDate },
            { label: 'Permiso de Circulación', field: 'permisoDate', date: v.permisoDate },
            ...(v.soapDate ? [{ label: 'SOAP', field: 'soapDate', date: v.soapDate }] : []),
            ...(v.oilDate ? [{ label: 'Cambio de Aceite', field: 'oilDate', date: v.oilDate }] : [])
          ].forEach(it => {
            const d = daysUntilDate(it.date);
            if (!Number.isFinite(d)) return;
            allDocs.push({
              vehicleId: v.id,
              vehicleTitle: title,
              vIcon,
              plate: v.plate || '',
              field: it.field,
              label: it.label,
              date: it.date,
              days: d,
              alarmEnabled: !!v.alarmEnabled,
              alarmTime: v.alarmTime || '09:00'
            });
          });
        });
        allDocs.sort((a, b) => a.days - b.days);

        // 1. TAB PRÓXIMOS: Top 3 más próximos vencimientos con check de Realizado
        if (upcomingContainer) {
          const urgentDoc = allDocs.find(d => d.days <= 30);
          const alertBannerHtml = urgentDoc ? `
            <div class="p-2.5 rounded-xl border ${urgentDoc.days <= 0 ? 'bg-rose-950/60 border-rose-500/50 text-rose-200' : 'bg-amber-950/50 border-amber-500/40 text-amber-200'} text-[11px] font-bold flex items-center justify-between gap-2 shadow-sm">
              <span class="truncate">${urgentDoc.days <= 0 ? '🚨' : '⚠️'} ${escapeHtml(urgentDoc.vehicleTitle)}: ${escapeHtml(urgentDoc.label)}</span>
              <span class="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-black ${urgentDoc.days <= 0 ? 'bg-rose-500 text-white' : 'bg-amber-500 text-slate-950'}">${urgentDoc.days < 0 ? 'Vencido' : (urgentDoc.days === 0 ? 'Hoy' : `En ${urgentDoc.days}d`)}</span>
            </div>` : '';
          const top3 = allDocs.slice(0, 3);
          const top3Html = top3.map(doc => {
            const b = badgeForDays(doc.days);
            return `<div class="bg-[#1e2733] p-3 rounded-2xl border border-slate-700/70 shadow-lg flex items-center justify-between gap-2.5">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-lg shrink-0">${escapeHtml(doc.vIcon)}</span>
                <div class="min-w-0">
                  <span class="block text-xs font-extrabold text-slate-100 truncate">${escapeHtml(doc.label)}</span>
                  <span class="block text-[11px] text-slate-300 truncate">${escapeHtml(doc.vehicleTitle)}${doc.plate ? ` · ${escapeHtml(doc.plate)}` : ''}</span>
                  <div class="flex items-center gap-1.5 flex-wrap mt-1">
                    <span class="text-[11px] text-slate-400 font-mono">${escapeHtml(doc.date)}</span>
                    <span class="px-1.5 py-0.5 rounded-full text-[11px] font-bold border ${b.cls}">${escapeHtml(b.text)}</span>
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                ${doc.field === 'oilDate' ? `<button type="button" data-action="renewVehicleItemOneYear" data-args="${escapeHtml(JSON.stringify([doc.vehicleId, doc.field, 6]))}" title="Renovar +6 meses" class="px-2 py-2 bg-cyan-950/70 hover:bg-cyan-900/80 text-cyan-300 border border-cyan-500/40 rounded-xl text-[11px] font-bold active:scale-95">+6m</button>` : ''}
                <button type="button" data-action="renewVehicleItemOneYear" data-args="${escapeHtml(JSON.stringify([doc.vehicleId, doc.field, 12]))}" title="Marcar como realizado y renovar +1 año" class="px-2.5 py-2 bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/40 rounded-xl text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-all">
                  <span>☑</span><span>${doc.field === 'oilDate' ? '+1a' : 'Realizado'}</span>
                </button>
              </div>
            </div>`;
          }).join('');

          upcomingContainer.innerHTML = `
            ${alertBannerHtml}
            <div class="flex items-center justify-between px-1">
              <span class="text-[11px] font-black uppercase tracking-wider text-sky-300">⏰ 3 Próximos Vencimientos</span>
              <span class="text-[11px] font-bold text-slate-400">${allDocs.length} en total</span>
            </div>
            <div class="space-y-2.5">${top3Html}</div>
          `;
        }

        // 2. TAB MIS VEHÍCULOS: Tarjetas compactas desplegables (acordeón)
        const listHdr = `<div class="flex items-center justify-between gap-2 pb-1"><span class="text-xs font-extrabold text-slate-200">🚗 Mis Vehículos</span><button type="button" data-action="openVehicleModal" class="px-3 py-1.5 rounded-xl ot-subtab-cyan text-white text-xs font-black shadow active:scale-95">+ Vehículo</button></div>`;
        listContainer.innerHTML = listHdr + list.map(v => {
          const title = getVehicleDisplayTitle(v);
          const vIcon = v.vehicleType || '🚗';
          const isOpen = window._expandedVehicleIds.has(v.id);
          const docItems = [
            { label: 'Revisión Técnica', field: 'prtDate', date: v.prtDate },
            { label: 'Permiso de Circulación', field: 'permisoDate', date: v.permisoDate },
            ...(v.soapDate ? [{ label: 'SOAP', field: 'soapDate', date: v.soapDate }] : []),
            ...(v.oilDate ? [{ label: 'Cambio de Aceite', field: 'oilDate', date: v.oilDate }] : [])
          ];
          const minDays = docItems.reduce((acc, r) => {
            const d = daysUntilDate(r.date);
            return (Number.isFinite(d) && d < acc) ? d : acc;
          }, Infinity);
          const summaryBadge = Number.isFinite(minDays) ? badgeForDays(minDays) : null;

          const kmLeft = (v.currentKm > 0 && v.nextOilKm > 0) ? (Number(v.nextOilKm) - Number(v.currentKm)) : null;
          const kmAlertBadge = kmLeft === null ? '' : (
            kmLeft <= 0
              ? `<span class="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">⚠️ Pasado ${Math.abs(kmLeft).toLocaleString('es-CL')} km</span>`
              : (kmLeft <= 1000
                  ? `<span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">⚠️ Faltan ${kmLeft.toLocaleString('es-CL')} km</span>`
                  : `<span class="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-300 border border-teal-500/30">Faltan ${kmLeft.toLocaleString('es-CL')} km</span>`)
          );
          const kmRowHtml = (v.currentKm || v.nextOilKm)
            ? `<div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-sky-950/40 border border-sky-500/30 text-[11px] font-bold text-sky-200 flex-wrap">
                <div class="flex items-center gap-1.5">
                  <span>🛣️ ${v.currentKm ? Number(v.currentKm).toLocaleString('es-CL') + ' km' : 'Kilometraje'}</span>
                  <button type="button" data-action="updateVehicleKmQuick" data-arg="${escapeHtml(v.id)}" class="px-1.5 py-0.5 rounded bg-sky-600/30 hover:bg-sky-600/50 text-sky-200 border border-sky-500/40 active:scale-95" title="Actualizar kilometraje actual">✏️ km</button>
                </div>
                <div class="flex items-center gap-1.5 flex-wrap">
                  ${v.nextOilKm ? `<span class="text-amber-300">🛢️ Próx. aceite: ${Number(v.nextOilKm).toLocaleString('es-CL')} km</span>` : ''}
                  ${kmAlertBadge}
                </div>
              </div>`
            : '';
          const rows = docItems.map(r => {
            const b = badgeForDays(daysUntilDate(r.date));
            return `<div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-900/80 border border-slate-800">
              <div class="min-w-0">
                <span class="block text-[11px] font-bold text-slate-200">${escapeHtml(r.label)}</span>
                <span class="block text-[11px] text-slate-400 font-mono">${escapeHtml(r.date)}</span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="px-2 py-0.5 rounded-full text-[11px] font-bold border ${b.cls}">${escapeHtml(b.text)}</span>
                <button type="button" data-stop-prop="1" data-action="renewVehicleItemOneYear" data-args="${escapeHtml(JSON.stringify([v.id, r.field]))}" title="Marcar realizado y avanzar +1 año" class="px-2 py-1 bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/40 rounded-lg text-[11px] font-bold">☑ Realizado</button>
              </div>
            </div>`;
          }).join('');

          return `<div class="bg-[#1e2733] rounded-2xl border border-slate-700/70 shadow-lg overflow-hidden">
            <div data-action="toggleVehicleCardExpand" data-arg="${escapeHtml(v.id)}" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}" class="p-3 flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-800/40 transition-colors select-none">
              <div class="flex items-center gap-2.5 min-w-0">
                <span data-stop-prop="1" data-action="openVehicleModal" data-arg="${escapeHtml(v.id)}" title="Cambiar avatar o editar vehículo" class="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-xl shrink-0 overflow-hidden cursor-pointer active:scale-95 transition-transform">${(v.avatarId && v.avatarId !== 'emoji' && window.getOmniTaskHeroAvatarHtml) ? (window.getOmniTaskHeroAvatarHtml(v.avatarId, vIcon) || escapeHtml(vIcon)) : escapeHtml(vIcon)}</span>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <h4 class="font-extrabold text-sm text-slate-100 truncate">${escapeHtml(title)}</h4>
                    ${v.alarmEnabled ? `<span class="text-[11px] font-bold text-amber-300 bg-amber-950/70 border border-amber-500/40 px-1.5 py-0.5 rounded-full">🔔 ${escapeHtml(v.alarmTime || '09:00')}</span>` : ''}
                  </div>
                  <div class="flex items-center gap-1.5 flex-wrap mt-0.5">
                    ${v.year ? `<span class="text-[11px] font-semibold text-slate-300">${escapeHtml(v.year)}</span>` : ''}
                    ${v.plate ? `<span class="text-[11px] font-mono font-bold text-sky-300 bg-sky-950/60 px-1.5 py-0.5 rounded">${escapeHtml(v.plate)}</span>` : ''}
                    ${v.ownerName ? `<span class="text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 px-1.5 py-0.5 rounded">👤 ${escapeHtml(v.ownerName)}</span>` : ''}
                    ${(!isOpen && summaryBadge) ? `<span class="px-1.5 py-0.5 rounded-full text-[11px] font-bold border ${summaryBadge.cls}">${escapeHtml(summaryBadge.text)}</span>` : ''}
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" data-stop-prop="1" data-action="openVehicleModal" data-arg="${escapeHtml(v.id)}" aria-label="Editar" class="p-1.5 text-slate-300 hover:text-sky-300 rounded-lg text-xs">✏️</button>
                <button type="button" data-stop-prop="1" data-action="deleteVehicleItem" data-arg="${escapeHtml(v.id)}" aria-label="Eliminar" class="p-1.5 text-slate-300 hover:text-rose-400 rounded-lg text-xs">🗑️</button>
                <span class="p-1 text-slate-400 text-xs transition-transform ${isOpen ? 'rotate-180' : ''}">▾</span>
              </div>
            </div>
            <div class="${isOpen ? 'px-3 pb-3 pt-1 border-t border-slate-700/50 space-y-1.5' : 'hidden'}">${kmRowHtml}${rows}</div>
          </div>`;
        }).join('');

        // 3. TAB ESTADÍSTICAS: Registro histórico de revisiones por marca con desglose y check de realizado
        if (statsContainer) {
          const brandMap = {};
          let grandTotalRegistered = 0;
          let grandTotalDone = 0;
          let grandTotalCost = 0;

          list.forEach(v => {
            const brandName = (v.brand && v.brand.trim()) ? v.brand.trim() : getVehicleDisplayTitle(v);
            const brandKey = brandName.toLowerCase();
            if (!brandMap[brandKey]) {
              brandMap[brandKey] = {
                key: brandKey,
                brand: brandName,
                icon: v.vehicleType || '🚗',
                vehiclesCount: 0,
                byType: {},
                entries: []
              };
            }
            brandMap[brandKey].vehiclesCount++;
            const vTitle = getVehicleDisplayTitle(v);
            const hist = Array.isArray(v.history) ? v.history : [];
            hist.forEach(h => {
              if (!h) return;
              const lbl = h.label || VEH_FIELD_LABELS[h.field] || 'Revisión';
              brandMap[brandKey].byType[lbl] = (brandMap[brandKey].byType[lbl] || 0) + 1;
              brandMap[brandKey].entries.push({
                vehId: v.id,
                vehTitle: vTitle,
                histId: h.id,
                label: lbl,
                dueDate: h.dueDate || '',
                completedDate: h.completedDate || '',
                city: h.city || '',
                cost: Number(h.cost) || 0,
                done: h.done !== false
              });
              brandMap[brandKey].totalCost = (brandMap[brandKey].totalCost || 0) + (Number(h.cost) || 0);
              grandTotalCost = (typeof grandTotalCost === 'number' ? grandTotalCost : 0) + (Number(h.cost) || 0);
              grandTotalRegistered++;
              if (h.done !== false) grandTotalDone++;
            });
          });

          const brands = Object.values(brandMap).sort((a, b) => b.entries.length - a.entries.length || a.brand.localeCompare(b.brand));

          const brandCards = brands.map(b => {
            const isOpen = window._expandedBrandStats.has(b.key);
            const totalBrand = b.entries.length;
            const doneBrand = b.entries.filter(e => e.done).length;
            const typePills = Object.entries(b.byType).map(([lbl, cnt]) =>
              `<span class="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-200">${escapeHtml(lbl)}: <span class="text-sky-300">${cnt}</span></span>`
            ).join('');

            const entriesHtml = b.entries.length > 0
              ? b.entries.map(e => `
                  <div data-action="openVehicleHistoryDetailModal" data-args="${escapeHtml(JSON.stringify([e.vehId, e.histId]))}" role="button" tabindex="0" class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800/80 border border-slate-800 hover:border-sky-500/40 cursor-pointer transition-all">
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-1.5">
                        <span class="text-[11px] font-bold text-slate-100 truncate">${escapeHtml(e.label)}</span>
                        <span class="text-[11px] font-bold text-emerald-300">✅</span>
                      </div>
                      <span class="block text-[11px] text-slate-400 truncate">${escapeHtml(e.vehTitle)} · <span class="font-mono">${escapeHtml(e.completedDate || e.dueDate)}</span>${e.city ? ` · 📍 ${escapeHtml(e.city)}` : ''}${e.cost ? ` · 💵 $${Number(e.cost).toLocaleString('es-CL')}` : ''}</span>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <button type="button" data-stop-prop="1" data-action="revertAndDeleteVehicleHistory" data-args="${escapeHtml(JSON.stringify([e.vehId, e.histId]))}" title="Deshacer, eliminar registro y volver fecha -1 año" class="px-2 py-1 rounded-lg border border-rose-500/40 bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 text-[11px] font-bold active:scale-95 transition-all">↩</button>
                      <span class="text-slate-400 text-xs font-bold px-0.5">›</span>
                    </div>
                  </div>
                `).join('')
              : `<p class="text-[11px] text-slate-400 italic py-2 text-center">Aún no hay revisiones marcadas para esta marca. Toca <strong>☑ Realizado</strong> en Próximos o Mis Vehículos para registrarlas.</p>`;

            return `<div class="bg-[#1e2733] rounded-2xl border border-slate-700/70 shadow-lg overflow-hidden">
              <div data-action="toggleBrandStatsExpand" data-arg="${escapeHtml(b.key)}" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}" class="p-3 flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-800/40 transition-colors select-none">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-lg shrink-0">${escapeHtml(b.icon)}</span>
                  <div class="min-w-0">
                    <h4 class="font-extrabold text-sm text-slate-100 truncate">${escapeHtml(b.brand)}</h4>
                    <span class="text-[11px] text-slate-400">${b.vehiclesCount} ${b.vehiclesCount === 1 ? 'vehículo' : 'vehículos'} · ${doneBrand}/${totalBrand} realizadas${b.totalCost ? ` · 💵 $${Number(b.totalCost).toLocaleString('es-CL')}` : ''}</span>
                  </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-sky-950/80 text-sky-300 border border-sky-500/40">${totalBrand} reg.</span>
                  <span class="text-slate-400 text-xs transition-transform ${isOpen ? 'rotate-180' : ''}">▾</span>
                </div>
              </div>
              <div class="${isOpen ? 'px-3 pb-3 pt-2 border-t border-slate-700/50 space-y-2' : 'hidden'}">
                ${typePills ? `<div class="flex flex-wrap gap-1.5">${typePills}</div>` : ''}
                <div class="space-y-1.5">${entriesHtml}</div>
              </div>
            </div>`;
          }).join('');

          statsContainer.innerHTML = `
            <div class="bg-gradient-to-br from-[#1e2733] to-[#17202c] p-3 rounded-2xl border border-slate-700/70 shadow-lg flex items-center justify-between gap-2">
              <div>
                <span class="block text-xs font-black uppercase tracking-wider text-slate-200">📊 Histórico por Marca</span>
                <span class="block text-[11px] text-slate-400">Toca cada marca para ver el desglose y estado</span>
              </div>
              <div class="text-right shrink-0">
                <span class="block text-sm font-black text-emerald-400">${grandTotalDone}/${grandTotalRegistered}</span>
                <span class="block text-[11px] font-bold text-slate-400 uppercase">Realizadas${grandTotalCost ? ` · $${Number(grandTotalCost).toLocaleString('es-CL')}` : ''}</span>
              </div>
            </div>
            <div class="space-y-2.5">${brandCards}</div>
          `;
        }
      };
    })();
