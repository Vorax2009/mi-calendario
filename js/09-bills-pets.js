(function () {
      const BILLS_KEY = 'cal_bills_v1';
      const PETS_KEY = 'cal_pets_v1';
      let currentBillsFilter = 'all';
      let activePetId = null;

      function fmtCLP(n) {
        return '$' + Math.round(Number(n) || 0).toLocaleString('es-CL');
      }
      function todayLocalKey() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }
      function diffDaysFromToday(dateStr) {
        if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return 999;
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const [y, m, d] = dateStr.split('-').map(Number);
        return Math.round((new Date(y, m - 1, d).getTime() - todayStart) / 86400000);
      }
      function loadBills() {
        try { return JSON.parse(localStorage.getItem(BILLS_KEY) || '[]'); } catch (e) { return []; }
      }
      function saveBills(list) {
        try { localStorage.setItem(BILLS_KEY, JSON.stringify(list)); } catch (e) {}
        if (typeof renderTodaySummaryStrip === 'function') renderTodaySummaryStrip();
        if (typeof syncAllUpcomingNativeAlarms === 'function') syncAllUpcomingNativeAlarms({ silent: true });
        if (typeof window.scheduleHubSyncDebounced === 'function') window.scheduleHubSyncDebounced();
      }
      function loadPets() {
        try { return JSON.parse(localStorage.getItem(PETS_KEY) || '[]'); } catch (e) { return []; }
      }
      function savePets(list) {
        try { localStorage.setItem(PETS_KEY, JSON.stringify(list)); } catch (e) {}
        if (typeof renderTodaySummaryStrip === 'function') renderTodaySummaryStrip();
        if (typeof syncAllUpcomingNativeAlarms === 'function') syncAllUpcomingNativeAlarms({ silent: true });
        if (typeof window.triggerAllRoomsSync === 'function') window.triggerAllRoomsSync();
      }

      const CARE_SUBTAB_KEY = 'omnitask_care_subtab_v1';
      const MF_SUBTAB_KEY = 'omnitask_mf_subtab_v1';
      const SUBTAB_OFF_CLS = 'py-2.5 px-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all text-slate-400 hover:text-slate-200 active:scale-95';

      window.updateCareSubTabUI = function (sub) {
        const s = (sub === 'baby' || sub === 'pets' || sub === 'fitness') ? sub : 'meds';
        try { localStorage.setItem(CARE_SUBTAB_KEY, s); } catch (_) {}
        const cfg = {
          meds: { id: 'care-subtab-meds', on: 'py-2.5 px-2 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md ot-subtab-blue active:scale-95' },
          baby: { id: 'care-subtab-baby', on: 'py-2.5 px-2 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md ot-subtab-sky active:scale-95' },
          pets: { id: 'care-subtab-pets', on: 'py-2.5 px-2 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md ot-btn-orange active:scale-95' },
          fitness: { id: 'care-subtab-fitness', on: 'py-2.5 px-2 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md ot-subtab-teal active:scale-95' }
        };
        Object.keys(cfg).forEach(k => {
          const el = document.getElementById(cfg[k].id);
          if (el) el.className = k === s ? cfg[k].on : SUBTAB_OFF_CLS;
        });
      };
      window.setCareSubTab = function (sub) {
        const s = (sub === 'baby' || sub === 'pets' || sub === 'fitness') ? sub : 'meds';
        try { localStorage.setItem(CARE_SUBTAB_KEY, s); } catch (_) {}
        if (typeof openViewOrPaywall === 'function') openViewOrPaywall(s);
        else switchView(s, true);
      };
      window.openCareHub = function () {
        const first = ['meds', 'baby', 'pets', 'fitness'].find(k => typeof window.isSubTabVisible !== 'function' || window.isSubTabVisible(k)) || 'meds';
        window.setCareSubTab(first);
      };

      window._activeMaintFinanceSubTab = 'turns';
      window.updateMaintFinanceSubTabUI = function (sub) {
        const s = (sub === 'bills' || sub === 'vehicles') ? sub : 'turns';
        window._activeMaintFinanceSubTab = s;
        try { localStorage.setItem(MF_SUBTAB_KEY, s); } catch (_) {}
        const cfg = {
          turns: { id: 'mf-subtab-turns', on: 'py-2.5 px-2 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md ot-subtab-purple active:scale-95' },
          bills: { id: 'mf-subtab-bills', on: 'py-2.5 px-2 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md ot-subtab-emerald active:scale-95' },
          vehicles: { id: 'mf-subtab-vehicles', on: 'py-2.5 px-2 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md ot-subtab-cyan active:scale-95' }
        };
        Object.keys(cfg).forEach(k => {
          const el = document.getElementById(cfg[k].id);
          if (el) el.className = k === s ? cfg[k].on : SUBTAB_OFF_CLS;
        });
      };
      window.setMaintFinanceSubTab = function (sub) {
        const s = (sub === 'bills' || sub === 'vehicles') ? sub : 'turns';
        window._activeMaintFinanceSubTab = s;
        try { localStorage.setItem(MF_SUBTAB_KEY, s); } catch (_) {}
        if (s === 'turns') {
          if (typeof openViewOrPaywall === 'function') openViewOrPaywall('turns');
          else switchView('turns', true);
          return;
        }
        const pVeh = document.getElementById('mf-panel-vehicles');
        const pBills = document.getElementById('mf-panel-bills');
        if (pVeh) pVeh.classList.toggle('hidden', s !== 'vehicles');
        if (pBills) pBills.classList.toggle('hidden', s !== 'bills');
        if (activeView !== 'vehicles') {
          window._pendingMaintFinanceSubTab = s;
          if (typeof openViewOrPaywall === 'function') openViewOrPaywall('vehicles');
          else switchView('vehicles', true);
          return;
        }
        window.updateMaintFinanceSubTabUI(s);
        if (s === 'vehicles' && typeof renderVehiclesView === 'function') renderVehiclesView();
        if (s === 'bills' && typeof renderBillsView === 'function') renderBillsView();
      };
      window.openMaintFinanceHub = function () {
        const first = ['turns', 'bills', 'vehicles'].find(k => typeof window.isSubTabVisible !== 'function' || window.isSubTabVisible(k)) || 'turns';
        window.setMaintFinanceSubTab(first);
      };
      window.setBillsFilter = function (f) {
        currentBillsFilter = f;
        ['all', 'pending', 'soon', 'paid'].forEach(k => {
          const b = document.getElementById('bills-filter-' + k);
          if (!b) return;
          b.className = k === f
            ? 'px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white whitespace-nowrap'
            : 'px-3 py-1.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700 whitespace-nowrap';
        });
        window.renderBillsView();
      };

      window.renderBillsView = function () {
        if (typeof window.renderBillProfilesBar === 'function') window.renderBillProfilesBar();
        const activeBpId = typeof window.getActiveBillProfileId === 'function' ? window.getActiveBillProfileId() : 'fin_1';
        const allBills = loadBills();
        const list = allBills.filter(b => b && ((b.profileId || 'fin_1') === activeBpId));
        const total = list.reduce((s, b) => s + (Number(b.amount) || 0), 0);
        const paid = list.filter(b => b.paid).reduce((s, b) => s + (Number(b.amount) || 0), 0);
        const pending = total - paid;
        const soon = list.filter(b => !b.paid && diffDaysFromToday(b.due) <= 5).length;
        const pct = total > 0 ? Math.round((paid / total) * 100) : 0;

        const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        setTxt('bills-kpi-total', fmtCLP(total));
        setTxt('bills-kpi-paid', fmtCLP(paid));
        setTxt('bills-kpi-pending', fmtCLP(pending));
        setTxt('bills-kpi-soon', String(soon));
        setTxt('bills-kpi-pct', pct + '% pagado');
        const bar = document.getElementById('bills-progress-bar');
        if (bar) bar.style.width = pct + '%';
        if (typeof window.renderUnifiedMonthlySpend === 'function') window.renderUnifiedMonthlySpend(list);

        const filtered = list.filter(b => {
          if (currentBillsFilter === 'paid') return !!b.paid;
          if (currentBillsFilter === 'pending') return !b.paid;
          if (currentBillsFilter === 'soon') return !b.paid && diffDaysFromToday(b.due) <= 5;
          return true;
        }).sort((a, b) => Number(!!a.paid) - Number(!!b.paid) || String(a.due || '').localeCompare(String(b.due || '')));

        const box = document.getElementById('bills-list-container');
        if (!box) return;
        if (filtered.length === 0) {
          box.innerHTML = `
            <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-5 text-center text-xs text-slate-300 space-y-3">
              <div class="text-2xl leading-none">💸</div>
              <p class="font-bold text-slate-100 text-sm">Sin cuentas en este filtro</p>
              <p class="text-[11px] text-slate-400">Crea una cuenta rápida en 1 toque o pulsa <strong>+ Cuenta</strong>:</p>
              <div class="flex flex-wrap items-center justify-center gap-1.5">
                <button type="button" onclick="openBillModal(null, {name:'Luz / Electricidad', cat:'⚡ Servicios'})" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-amber-300 active:scale-95">⚡ Luz</button>
                <button type="button" onclick="openBillModal(null, {name:'Agua', cat:'⚡ Servicios'})" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-sky-300 active:scale-95">💧 Agua</button>
                <button type="button" onclick="openBillModal(null, {name:'Internet / Celular', cat:'🌐 Internet'})" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-indigo-300 active:scale-95">🌐 Internet</button>
                <button type="button" onclick="openBillModal(null, {name:'Arriendo / Dividendo', cat:'🏠 Vivienda'})" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-emerald-300 active:scale-95">🏠 Vivienda</button>
              </div>
            </div>`;
          return;
        }
        box.innerHTML = filtered.map(b => {
          const d = diffDaysFromToday(b.due);
          let badge = '';
          if (b.paid) badge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">Pagada</span>';
          else if (d < 0) badge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">Vencida</span>';
          else if (d === 0) badge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">Vence hoy</span>';
          else if (d <= 5) badge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">En ${d} días</span>`;
          else badge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">${escapeHtml(b.due || '')}</span>`;
          return `
            <div class="bg-[#1e2733] border border-slate-700/60 rounded-xl p-3 flex items-center justify-between gap-2 ${b.paid ? 'opacity-75' : ''}">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs font-extrabold text-slate-100 truncate ${b.paid ? 'ot-line-through' : ''}">${escapeHtml(b.name || 'Cuenta')}</span>
                  ${badge}
                </div>
                <div class="text-[10px] text-slate-400 mt-1">${escapeHtml(b.cat || '🧾 Otros')} · ${b.recurring ? 'Mensual' : 'Única'}${b.shared === false ? ' · <span class="text-sky-300 font-semibold">🔒 Solo local</span>' : ''}</div>
              </div>
              <div class="text-right shrink-0 flex flex-col items-end gap-1.5">
                <div class="text-xs font-black text-slate-100">${fmtCLP(b.amount)}</div>
                <div class="flex items-center gap-1">
                  <button type="button" onclick="toggleBillPaid(${jsArg(b.id)})" class="px-2 py-1 rounded-lg text-[10px] font-bold ${b.paid ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-emerald-600 text-white'}">${b.paid ? 'Desmarcar' : 'Pagar ✓'}</button>
                  <button type="button" onclick="openBillModal(${jsArg(b.id)})" class="px-1.5 py-1 rounded-lg text-[10px] bg-slate-800 text-sky-300 border border-slate-700" aria-label="Editar cuenta">✏️</button>
                  <button type="button" onclick="deleteBillItem(${jsArg(b.id)})" class="px-1.5 py-1 rounded-lg text-[10px] bg-slate-800 text-rose-400 border border-slate-700" aria-label="Eliminar cuenta">🗑</button>
                </div>
              </div>
            </div>`;
        }).join('');
      };

      window.openBillModal = function (editId, preset = null) {
        const m = document.getElementById('bill-modal');
        if (!m) return;
        const list = loadBills();
        const b = editId ? list.find(x => x.id === editId) : null;
        document.getElementById('bill-edit-id').value = b ? b.id : '';
        document.getElementById('bill-modal-title').textContent = b ? '✏️ Editar Cuenta' : '💸 Nueva Cuenta';
        document.getElementById('bill-input-name').value = b ? (b.name || '') : ((preset && preset.name) || '');
        document.getElementById('bill-input-amount').value = b ? (b.amount || '') : '';
        document.getElementById('bill-input-due').value = b ? (b.due || todayLocalKey()) : todayLocalKey();
        document.getElementById('bill-input-cat').value = b ? (b.cat || '⚡ Servicios') : ((preset && preset.cat) || '⚡ Servicios');
        document.getElementById('bill-input-recurring').checked = b ? !!b.recurring : true;
        const shEl = document.getElementById('bill-input-shared');
        if (shEl) shEl.checked = b ? (b.shared !== false) : true;
        m.classList.remove('hidden');
      };
      window.closeBillModal = function () {
        const m = document.getElementById('bill-modal');
        if (m) m.classList.add('hidden');
      };
      window.saveBillForm = function () {
        const name = (document.getElementById('bill-input-name').value || '').trim();
        const amount = Number(document.getElementById('bill-input-amount').value) || 0;
        const due = document.getElementById('bill-input-due').value || todayLocalKey();
        const cat = document.getElementById('bill-input-cat').value || '⚡ Servicios';
        const recurring = !!document.getElementById('bill-input-recurring').checked;
        const shEl = document.getElementById('bill-input-shared');
        const shared = shEl ? !!shEl.checked : true;
        const tsNow = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
        if (!name) { if (typeof showToast === 'function') showToast('Falta nombre', 'Ingresa el nombre de la cuenta.', 'fa-circle-info', 'text-amber-400'); return; }
        const list = loadBills();
        const editId = document.getElementById('bill-edit-id').value;
        const activeBpId = typeof window.getActiveBillProfileId === 'function' ? window.getActiveBillProfileId() : 'fin_1';
        if (editId) {
          const item = list.find(x => x.id === editId);
          if (item) { item.name = name; item.amount = amount; item.due = due; item.cat = cat; item.recurring = recurring; item.shared = shared; if (!item.profileId) item.profileId = activeBpId; item.updatedAt = tsNow; }
        } else {
          list.push({ id: 'bill_' + Date.now(), profileId: activeBpId, name, amount, due, cat, recurring, shared, paid: false, updatedAt: tsNow });
        }
        saveBills(list);
        if (window.OmniTaskNative && typeof window.OmniTaskNative.scheduleAlarm === 'function' && /^\d{4}-\d{2}-\d{2}$/.test(due)) {
          try {
            const [yy, mm, dd] = due.split('-').map(Number);
            const dayMs = new Date(yy, mm - 1, dd, 9, 0, 0).getTime();
            const pre3Ms = dayMs - (3 * 86400000);
            const amtTxt = amount > 0 ? ` ($${amount.toLocaleString('es-CL')})` : '';
            if (pre3Ms > Date.now()) {
              window.OmniTaskNative.scheduleAlarm(pre3Ms, `💸 En 3 días vence: ${name}`, `Recuerda pagar${amtTxt} antes del ${due}.`, `bill_pre3_${tsNow}`);
            }
            if (dayMs > Date.now()) {
              window.OmniTaskNative.scheduleAlarm(dayMs, `💸 Vence hoy: ${name}`, `Último día para pagar${amtTxt}.`, `bill_day_${tsNow}`);
            }
          } catch (_) {}
        }
        window.closeBillModal();
        window.renderBillsView();
        if (typeof showToast === 'function') showToast('Cuenta guardada', name, 'fa-check', 'text-emerald-400');
      };
      function addOneMonthIso(isoStr) {
        if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return todayLocalKey();
        const [y, m, d] = isoStr.split('-').map(Number);
        const targetMonthIdx = m; // 0-based next month (since m is 1-12)
        const targetYear = y + Math.floor(targetMonthIdx / 12);
        const normMonth = targetMonthIdx % 12;
        const maxDay = new Date(targetYear, normMonth + 1, 0).getDate();
        const clampedDay = Math.min(d, maxDay);
        return `${targetYear}-${String(normMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
      }
      window.toggleBillPaid = function (id) {
        const list = loadBills();
        const b = list.find(x => x.id === id);
        if (!b) return;
        const becomingPaid = !b.paid;
        b.paid = becomingPaid;
        if (becomingPaid) {
          b.paidAt = todayLocalKey();
          if (b.recurring && b.due && /^\d{4}-\d{2}-\d{2}$/.test(b.due)) {
            const nextDue = addOneMonthIso(b.due);
            const alreadyNext = list.some(x =>
              x.id !== b.id &&
              !x.paid &&
              String(x.name || '').trim().toLowerCase() === String(b.name || '').trim().toLowerCase() &&
              x.due === nextDue
            );
            if (!alreadyNext) {
              list.push({
                id: 'bill_' + Date.now() + '_next',
                name: b.name,
                amount: b.amount,
                due: nextDue,
                cat: b.cat,
                profileId: b.profileId || 'fin_1',
                recurring: true,
                shared: b.shared !== false,
                paid: false,
                updatedAt: typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now(),
                autoRenewedFrom: b.id
              });
              if (typeof showToast === 'function') {
                showToast('Pagada y renovada ✓', `${b.name} · Próximo vencimiento: ${nextDue}`, 'fa-rotate', 'text-emerald-400');
              }
            }
          }
        } else {
          const cleaned = list.filter(x => !(x && !x.paid && x.autoRenewedFrom === b.id));
          if (cleaned.length !== list.length) {
            list.length = 0;
            cleaned.forEach(item => list.push(item));
          }
        }
        saveBills(list);
        window.renderBillsView();
      };
      window.deleteBillItem = function (id) {
        if (typeof window.recordOmniTaskHubDeletion === 'function') window.recordOmniTaskHubDeletion('bills', id);
        const list = loadBills().filter(x => x.id !== id);
        saveBills(list);
        window.renderBillsView();
        if (typeof window.scheduleHubSyncDebounced === 'function') window.scheduleHubSyncDebounced();
      };

      // ---- MASCOTAS ----
      window.selectActivePet = function (id) {
        activePetId = id;
        window.renderPetsView();
      };
      window.renderPetsView = function () {
        const list = loadPets();
        const bar = document.getElementById('pets-selector-bar');
        const box = document.getElementById('pets-active-container');
        if (!bar || !box) return;
        const setBoxHtml = (h) => { if (box._lastOtHtml !== h) { box._lastOtHtml = h; box.innerHTML = h; } };
        
        if (list.length === 0) {
          bar.innerHTML = '';
          bar.classList.add('hidden');
          setBoxHtml(`
            <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-6 text-center space-y-3 shadow-xl my-2">
              <div class="text-4xl leading-none">🐾</div>
              <h3 class="text-base font-black text-slate-100">Crea tu perfil de Mascota</h3>
              <p class="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">Registra vacunas, controles, compra de alimento y gastos veterinarios.</p>
              <button type="button" onclick="openPetProfileModal()" class="mt-1 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black shadow-lg active:scale-95 transition-all">+ Crear perfil de Mascota</button>
            </div>
          `);
          return;
        }
        const pet = list.find(p => p.id === activePetId) || list[0];
        if (pet) activePetId = pet.id;
        const events = Array.isArray(pet.events) ? pet.events : [];
        const pendingCnt = events.filter(e => !e.done).length;
        const doneCnt = events.filter(e => !!e.done).length;
        const spend = events.reduce((s, e) => s + (Number(e.cost) || 0), 0);
        const petRooms = (typeof window.getRoomsForSyncItem === 'function') ? window.getRoomsForSyncItem('pet', pet.id) : [];
        const petLiveRooms = petRooms.filter(r => r && r.lastSyncOk === true);
        const isSynced = petLiveRooms.length > 0;
        const isPetPending = !isSynced && petRooms.length > 0;
        const petSubTab = window._otPetSubTab === 'stats' ? 'stats' : 'events';
        const sorted = [...events].sort((a, b) => Number(!!a.done) - Number(!!b.done) || String(a.date || '').localeCompare(String(b.date || '')));

        setBoxHtml(`
          <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3.5 shadow-lg space-y-3">
            <div class="flex items-start justify-between gap-2.5">
              <div class="flex items-start gap-3 min-w-0 flex-1">
                <div onclick="openPetProfileModal(${jsArg(pet.id)})" title="Cambiar avatar o perfil" class="ot-hero-avatar-pet cursor-pointer active:scale-95 transition-transform" style="${(pet.avatarId && pet.avatarId !== 'emoji') ? 'padding:0;overflow:hidden;' : ''}">${(window.getOmniTaskHeroAvatarHtml && window.getOmniTaskHeroAvatarHtml(pet.avatarId, pet.emoji || '🐾')) || escapeHtml(pet.emoji || '🐾')}</div>
                <div class="min-w-0 flex-1">
                  <h3 class="text-sm font-black text-slate-100 leading-tight truncate">${escapeHtml(pet.name)}</h3>
                  <div class="mt-1">
                    <span class="${isSynced ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : (isPetPending ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-sky-500/20 text-sky-300 border border-sky-500/40')} font-bold px-2 py-0.5 rounded text-[10px]">${isSynced ? ('☁️ ' + escapeHtml(petLiveRooms.map(r => r.roomName || r.name).join(' · '))) : (isPetPending ? ('⏳ ' + escapeHtml(petRooms.map(r => r.roomName || r.name).join(' · ')) + ' (sin sincronizar)') : '📱 Solo en este celular')}</span>
                  </div>
                  <p class="text-[11px] text-slate-300 font-semibold mt-1 truncate">${escapeHtml(pet.breed || 'Mascota')}</p>
                  <p class="text-[10px] text-slate-400">Vacunas, controles y compra de alimento</p>
                </div>
              </div>
              <div class="flex flex-col items-end gap-1.5 shrink-0">
                ${isSynced ? `<button type="button" onclick="openOmniTaskSyncCenter()" class="ot-sync-pill-btn" title="En vivo en tu sala"><span class="ot-sync-dot-on"></span><span>En vivo</span></button>` : ''}
                <div class="flex items-center gap-1">
                  <button type="button" onclick="openPetProfileModal(${jsArg(pet.id)})" class="px-2.5 py-1.5 ot-btn-orange text-white rounded-lg text-[10px] font-bold shadow active:scale-95">
                    <i class="fa-solid fa-pen mr-1"></i>Perfil
                  </button>
                  <button type="button" onclick="deletePetProfile(${jsArg(pet.id)})" class="px-2 py-1.5 bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/40 rounded-lg text-[10px] font-bold active:scale-95" aria-label="Eliminar mascota" title="Eliminar mascota">
                    <i class="fa-solid fa-trash-can"></i>
                  </button>
                </div>
              </div>
            </div>
            <div class="grid grid-cols-4 gap-1.5 text-center">
              <div class="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                <strong class="block text-xs font-extrabold text-sky-300 truncate">${escapeHtml(pet.weight || '—')}</strong>
                <span class="text-[10px] text-slate-400 font-semibold">⚖️ Peso</span>
              </div>
              <div class="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                <strong class="block text-xs font-extrabold text-amber-400">${pendingCnt}</strong>
                <span class="text-[10px] text-slate-400 font-semibold">Pendientes</span>
              </div>
              <div class="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                <strong class="block text-xs font-extrabold text-teal-300">${doneCnt}</strong>
                <span class="text-[10px] text-slate-400 font-semibold">Listos</span>
              </div>
              <div class="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                <strong class="block text-xs font-extrabold text-emerald-400 truncate">${fmtCLP(spend)}</strong>
                <span class="text-[10px] text-slate-400 font-semibold">Gasto</span>
              </div>
            </div>
          </div>
          <div class="ot-pet-seg">
            <button type="button" class="${petSubTab === 'events' ? 'active' : ''}" onclick="window._otPetSubTab='events'; renderPetsView();">💉 Vacunas y Controles</button>
            <button type="button" class="${petSubTab === 'stats' ? 'active' : ''}" onclick="window._otPetSubTab='stats'; renderPetsView();">📊 Historial y Gastos</button>
          </div>
          ${petSubTab === 'stats' ? `
            <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3.5 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <div class="text-xs font-black uppercase tracking-wider text-slate-100">📊 Resumen veterinario</div>
                  <div class="text-[10px] text-slate-400">Acumulado histórico de ${escapeHtml(pet.name)}</div>
                </div>
                <div class="text-sm font-black text-emerald-400">${fmtCLP(spend)}</div>
              </div>
              <div class="grid grid-cols-2 gap-2 text-center">
                <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5">
                  <div class="text-[10px] text-slate-400">Total registros</div>
                  <div class="text-sm font-black text-slate-100">${events.length}</div>
                </div>
                <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5">
                  <div class="text-[10px] text-slate-400">Completados</div>
                  <div class="text-sm font-black text-teal-300">${doneCnt} / ${events.length}</div>
                </div>
              </div>
            </div>
          ` : `
          <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3.5 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0">
                <span class="text-xs font-black uppercase tracking-wider text-slate-100 block">🐾 Agenda veterinaria</span>
                <span class="text-[10px] text-slate-400 block">Vacunas, controles y compra de alimento</span>
              </div>
              <button type="button" onclick="openPetEventModal()" class="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow shrink-0 active:scale-95">+ Nuevo Registro</button>
            </div>
            <div class="space-y-2">
            ${sorted.length === 0 ? `<div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-4 text-center text-xs text-slate-300 space-y-2.5">
              <p class="text-[11px] text-slate-400">Sin vacunas ni controles registrados aún. Carga uno rápido:</p>
              <div class="flex flex-wrap items-center justify-center gap-1.5">
                <button type="button" onclick="openPetEventModal({title:'Vacuna Antirrábica', type:'💉 Vacuna'})" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-teal-300 active:scale-95">💉 Antirrábica</button>
                <button type="button" onclick="openPetEventModal({title:'Antiparasitario', type:'💊 Antiparasitario'})" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-sky-300 active:scale-95">💊 Antiparasitario</button>
                <button type="button" onclick="openPetEventModal({title:'Control veterinario', type:'🩺 Control'})" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-amber-300 active:scale-95">🩺 Control</button>
              </div>
            </div>` : sorted.map(ev => {
              const d = diffDaysFromToday(ev.date);
              const badge = ev.done
                ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">Listo</span>'
                : (d <= 7 ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">${d < 0 ? 'Atrasado' : (d === 0 ? 'Hoy' : 'En ' + d + 'd')}</span>` : `<span class="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 border border-slate-700">${escapeHtml(ev.date || '')}</span>`);
              return `
                <div class="bg-[#1e2733] border border-slate-700/60 rounded-xl p-3 flex items-center justify-between gap-2 ${ev.done ? 'opacity-75' : ''}">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-[11px] font-bold text-teal-400">${escapeHtml(ev.type || '🩺 Control')}</span>
                      ${badge}
                    </div>
                    <div class="text-xs font-extrabold text-slate-100 mt-0.5 ${ev.done ? 'ot-line-through' : ''}">${escapeHtml(ev.title || '')}</div>
                    <div class="text-[10px] text-slate-400 mt-0.5">${escapeHtml(ev.date || '')} · ${fmtCLP(ev.cost)}</div>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" onclick="togglePetEventDone(${jsArg(ev.id)})" class="px-2 py-1 rounded-lg text-[10px] font-bold ${ev.done ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-teal-600 text-white'}">${ev.done ? 'Reabrir' : 'Listo ✓'}</button>
                    <button type="button" onclick="deletePetEvent(${jsArg(ev.id)})" class="px-1.5 py-1 rounded-lg text-[10px] bg-slate-800 text-rose-400 border border-slate-700" aria-label="Eliminar registro">🗑</button>
                  </div>
                </div>`;
            }).join('')}
            </div>
          </div>`}`);
      };

      window.openPetProfileModal = function (editId) {
        const m = document.getElementById('pet-profile-modal');
        if (!m) return;
        if (!editId && typeof hasPaidOrTrialProAccess === 'function' && !hasPaidOrTrialProAccess() && loadPets().length >= 1) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('multi_pet');
          return;
        }
        const p = editId ? loadPets().find(x => x.id === editId) : null;
        document.getElementById('pet-edit-id').value = p ? p.id : '';
        document.getElementById('pet-profile-modal-title').textContent = p ? '✏️ Editar Mascota' : '🐾 Nueva Mascota';
        document.getElementById('pet-input-name').value = p ? (p.name || '') : '';
        document.getElementById('pet-input-emoji').value = p ? (p.emoji || '🐶') : '🐶';
        document.getElementById('pet-input-breed').value = p ? (p.breed || '') : '';
        document.getElementById('pet-input-weight').value = p ? (p.weight || '') : '';
        const pAvEl = document.getElementById('pet-input-avatar-id');
        if (pAvEl) pAvEl.value = p ? (p.avatarId || 'emoji') : 'emoji';
        if (window.renderOmniTaskAvatarPickerGrid) {
          window.renderOmniTaskAvatarPickerGrid('pet-profile-avatar-grid', pAvEl ? pAvEl.value : 'emoji', 'selectPetAvatarId');
        }
        const addAnotherPet = document.getElementById('pet-add-another-btn');
        if (addAnotherPet) addAnotherPet.classList.toggle('hidden', !p);
        m.classList.remove('hidden');
      };
      window.closePetProfileModal = function () {
        const m = document.getElementById('pet-profile-modal');
        if (m) m.classList.add('hidden');
      };
      window.selectPetAvatarId = function (aid) {
        const pAvEl = document.getElementById('pet-input-avatar-id');
        if (pAvEl) pAvEl.value = aid || 'emoji';
        if (window.renderOmniTaskAvatarPickerGrid) {
          window.renderOmniTaskAvatarPickerGrid('pet-profile-avatar-grid', aid || 'emoji', 'selectPetAvatarId');
        }
      };

      window.savePetProfileForm = function () {
        const name = (document.getElementById('pet-input-name').value || '').trim();
        if (!name) { if (typeof showToast === 'function') showToast('Falta nombre', 'Ingresa el nombre de tu mascota.', 'fa-circle-info', 'text-amber-400'); return; }
        const emoji = document.getElementById('pet-input-emoji').value || '🐶';
        const breed = (document.getElementById('pet-input-breed').value || '').trim();
        const weight = (document.getElementById('pet-input-weight').value || '').trim();
        const avatarId = (document.getElementById('pet-input-avatar-id')?.value || 'emoji').trim();
        const list = loadPets();
        const editId = document.getElementById('pet-edit-id').value;
        if (editId) {
          const p = list.find(x => x.id === editId);
          if (p) { p.name = name; p.emoji = emoji; p.breed = breed; p.weight = weight; p.avatarId = avatarId; p.updatedAt = Date.now(); }
        } else {
          const nid = 'pet_' + Date.now();
          list.push({ id: nid, name, emoji, breed, weight, avatarId, cloudSyncEnabled: false, syncRoomCode: '', updatedAt: Date.now(), events: [] });
          activePetId = nid;
        }
        savePets(list);
        if (typeof window.triggerFamilyRoomSync === 'function') window.triggerFamilyRoomSync();
        window.closePetProfileModal();
        window.renderPetsView();
      };
      window.deletePetProfile = function (id) {
        const current = loadPets().find(x => x.id === id);
        const doDelete = () => {
          try {
            const delMap = JSON.parse(localStorage.getItem('cal_pets_deleted_v1') || '{}');
            delMap[id] = Date.now();
            localStorage.setItem('cal_pets_deleted_v1', JSON.stringify(delMap));
          } catch (_) {}
          const list = loadPets().filter(x => x.id !== id);
          if (activePetId === id) activePetId = list[0] ? list[0].id : null;
          savePets(list);
          window.renderPetsView();
          if (typeof window.triggerFamilyRoomSync === 'function') window.triggerFamilyRoomSync();
          if (typeof showToast === 'function') showToast('Mascota eliminada', (current && current.name) ? current.name : 'Registro eliminado', 'fa-trash-can', 'text-amber-400');
        };
        if (typeof showConfirmModal === 'function') {
          showConfirmModal('Eliminar mascota', `¿Seguro que deseas eliminar el perfil de ${(current && current.name) ? current.name : 'esta mascota'}?`, doDelete, 'Eliminar');
        } else {
          doDelete();
        }
      };

      window.openPetEventModal = function (preset = null) {
        const m = document.getElementById('pet-event-modal');
        if (!m) return;
        if (!activePetId) {
          const _pl = loadPets();
          if (_pl[0]) activePetId = _pl[0].id;
        }
        if (!activePetId) { window.openPetProfileModal(); return; }
        document.getElementById('pet-ev-title').value = (preset && preset.title) || '';
        const typeEl = document.getElementById('pet-ev-type');
        if (typeEl && preset && preset.type) typeEl.value = preset.type;
        document.getElementById('pet-ev-date').value = todayLocalKey();
        document.getElementById('pet-ev-cost').value = '';
        const chk = document.getElementById('pet-ev-add-finance');
        const box = document.getElementById('pet-ev-finance-profile-box');
        const sel = document.getElementById('pet-ev-finance-profile');
        if (chk) chk.checked = false;
        if (box) box.classList.add('hidden');
        if (sel) {
          let profiles = [{ id: 'fin_1', name: 'Mis Finanzas', emoji: '💸' }];
          let activeBpId = 'fin_1';
          try {
            const raw = JSON.parse(localStorage.getItem('cal_bill_profiles_v1') || '{}');
            const del = raw.deletedIds || {};
            if (Array.isArray(raw.profiles) && raw.profiles.length > 0) {
              const valid = raw.profiles.filter(p => p && p.id && !del[p.id]);
              if (valid.length > 0) profiles = valid;
            }
            if (raw.activeProfileId) activeBpId = raw.activeProfileId;
          } catch (_) {}
          sel.innerHTML = profiles.map(p => `<option value="${escapeHtml(p.id)}" ${p.id === activeBpId ? 'selected' : ''}>${escapeHtml((p.emoji || '💸') + ' ' + (p.name || 'Finanzas'))}</option>`).join('');
        }
        m.classList.remove('hidden');
      };
      window.closePetEventModal = function () {
        const m = document.getElementById('pet-event-modal');
        if (m) m.classList.add('hidden');
      };
      window.savePetEventForm = function () {
        const title = (document.getElementById('pet-ev-title').value || '').trim();
        if (!title) return;
        const type = document.getElementById('pet-ev-type').value || '💉 Vacuna';
        const date = document.getElementById('pet-ev-date').value || todayLocalKey();
        const cost = Number(document.getElementById('pet-ev-cost').value) || 0;
        const addFin = !!(document.getElementById('pet-ev-add-finance') && document.getElementById('pet-ev-add-finance').checked);
        const finSel = document.getElementById('pet-ev-finance-profile');
        const finProfileId = finSel ? (finSel.value || 'fin_1') : 'fin_1';
        const finProfileLabel = finSel && finSel.selectedOptions && finSel.selectedOptions[0] ? finSel.selectedOptions[0].textContent.trim() : 'Finanzas';
        const tsNow = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
        const list = loadPets();
        const pet = list.find(p => p.id === activePetId);
        if (pet) {
          if (!Array.isArray(pet.events)) pet.events = [];
          pet.events.push({ id: 'pe_' + tsNow, type, title, date, cost, done: (type === '🥣 Compra de alimento' && date <= todayLocalKey()) });
          pet.updatedAt = tsNow;
          savePets(list);
          if (window.OmniTaskNative && typeof window.OmniTaskNative.scheduleAlarm === 'function' && !/Compra de alimento/.test(type) && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
            try {
              const [yy, mm, dd] = date.split('-').map(Number);
              const dayMs = new Date(yy, mm - 1, dd, 9, 0, 0).getTime();
              const preMs = dayMs - 86400000;
              if (preMs > Date.now()) {
                window.OmniTaskNative.scheduleAlarm(preMs, `🐾 Mañana: ${pet.name}`, `${title} (${type})`, `pet_pre_${tsNow}`);
              }
              if (dayMs > Date.now()) {
                window.OmniTaskNative.scheduleAlarm(dayMs, `🐾 Hoy: ${pet.name}`, `${title} (${type})`, `pet_day_${tsNow}`);
              }
            } catch (_) {}
          }
          if (addFin) {
            if (cost > 0) {
              const bills = loadBills();
              bills.push({
                id: 'bill_' + tsNow + '_pet',
                profileId: finProfileId,
                name: `${pet.name}: ${title}`,
                amount: cost,
                due: date,
                cat: '🐾 Mascotas',
                recurring: false,
                shared: true,
                paid: date <= todayLocalKey(),
                updatedAt: tsNow
              });
              saveBills(bills);
              if (typeof window.renderBillsView === 'function') window.renderBillsView();
              if (typeof showToast === 'function') showToast('Gasto agregado a Finanzas', `Guardado en "${finProfileLabel}".`, 'fa-check', 'text-emerald-400');
            } else if (typeof showToast === 'function') {
              showToast('Sin monto', 'Ingresa un costo mayor a $0 para sumarlo a Finanzas.', 'fa-circle-info', 'text-amber-400');
            }
          }
        }
        window.closePetEventModal();
        window.renderPetsView();
      };
      window.togglePetEventDone = function (evId) {
        const list = loadPets();
        const pet = list.find(p => p.id === activePetId);
        const ev = pet && Array.isArray(pet.events) ? pet.events.find(x => x.id === evId) : null;
        if (!ev) return;
        ev.done = !ev.done;
        savePets(list);
        window.renderPetsView();
      };
      window.deletePetEvent = function (evId) {
        const list = loadPets();
        const pet = list.find(p => p.id === activePetId);
        if (pet && Array.isArray(pet.events)) {
          pet.events = pet.events.filter(x => x.id !== evId);
          savePets(list);
        }
        window.renderPetsView();
      };
    })();
