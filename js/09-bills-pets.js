(function () {
      const BILLS_KEY = 'cal_bills_v1';
      const BILLS_BUDGET_KEY = 'cal_bills_budget_v1';
      function loadBillsBudgets() {
        try { return JSON.parse(window.OmniStore.get(BILLS_BUDGET_KEY) || '{}') || {}; } catch (_) { return {}; }
      }
      window.saveBillsBudget = function (val) {
        const activeBpId = typeof window.getActiveBillProfileId === 'function' ? window.getActiveBillProfileId() : 'fin_1';
        const map = loadBillsBudgets();
        const num = Math.max(0, Number(val) || 0);
        if (num > 0) map[activeBpId] = num;
        else delete map[activeBpId];
        try { window.OmniStore.set(BILLS_BUDGET_KEY, JSON.stringify(map)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('09-bills-pets.js', _err); }
        window.renderBillsView();
      };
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
        try { return JSON.parse(window.OmniStore.get(BILLS_KEY) || '[]'); } catch (e) { return []; }
      }
      function saveBills(list) {
        try { window.OmniStore.set(BILLS_KEY, JSON.stringify(list)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('09-bills-pets.js', e); }
        if (typeof renderTodaySummaryStrip === 'function') renderTodaySummaryStrip();
        if (typeof syncAllUpcomingNativeAlarms === 'function') syncAllUpcomingNativeAlarms({ silent: true });
        if (typeof window.scheduleHubSyncDebounced === 'function') window.scheduleHubSyncDebounced();
      }
      function loadPets() {
        try { return JSON.parse(window.OmniStore.get(PETS_KEY) || '[]'); } catch (e) { return []; }
      }
      function savePets(list) {
        try { window.OmniStore.set(PETS_KEY, JSON.stringify(list)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('09-bills-pets.js', e); }
        if (typeof renderTodaySummaryStrip === 'function') renderTodaySummaryStrip();
        if (typeof syncAllUpcomingNativeAlarms === 'function') syncAllUpcomingNativeAlarms({ silent: true });
        if (typeof window.triggerAllRoomsSync === 'function') window.triggerAllRoomsSync();
      }

      const CARE_SUBTAB_KEY = 'omnitask_care_subtab_v1';
      const MF_SUBTAB_KEY = 'omnitask_mf_subtab_v1';
      const SUBTAB_OFF_CLS = 'py-2.5 px-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all text-slate-400 hover:text-slate-200 active:scale-95';
      const CARE_SUBTAB_OFF_CLS = 'py-2.5 px-1 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition-all text-slate-400 hover:text-slate-200 active:scale-95';

      window.updateCareSubTabUI = function (sub) {
        const s = (sub === 'baby' || sub === 'pets' || sub === 'fitness') ? sub : 'meds';
        try { window.OmniStore.set(CARE_SUBTAB_KEY, s); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('09-bills-pets.js', _err); }
        const cfg = {
          meds: { id: 'care-subtab-meds', on: 'py-2.5 px-1 rounded-xl font-black text-[11px] flex items-center justify-center gap-1 transition-all shadow-md ot-subtab-blue active:scale-95' },
          baby: { id: 'care-subtab-baby', on: 'py-2.5 px-1 rounded-xl font-black text-[11px] flex items-center justify-center gap-1 transition-all shadow-md ot-subtab-sky active:scale-95' },
          pets: { id: 'care-subtab-pets', on: 'py-2.5 px-1 rounded-xl font-black text-[11px] flex items-center justify-center gap-1 transition-all shadow-md ot-btn-orange active:scale-95' },
          fitness: { id: 'care-subtab-fitness', on: 'py-2.5 px-1 rounded-xl font-black text-[11px] flex items-center justify-center gap-1 transition-all shadow-md ot-subtab-teal active:scale-95' }
        };
        Object.keys(cfg).forEach(k => {
          const el = document.getElementById(cfg[k].id);
          if (el) el.className = k === s ? cfg[k].on : SUBTAB_OFF_CLS;
        });
      };
      window.setCareSubTab = function (sub) {
        const s = (sub === 'baby' || sub === 'pets' || sub === 'fitness') ? sub : 'meds';
        try { window.OmniStore.set(CARE_SUBTAB_KEY, s); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('09-bills-pets.js', _err); }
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
        try { window.OmniStore.set(MF_SUBTAB_KEY, s); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('09-bills-pets.js', _err); }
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
        try { window.OmniStore.set(MF_SUBTAB_KEY, s); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('09-bills-pets.js', _err); }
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
        if (typeof window.otTrackScreen === 'function') window.otTrackScreen(s);
        if (s === 'vehicles' && typeof renderVehiclesView === 'function') renderVehiclesView();
        if (s === 'bills' && typeof renderBillsView === 'function') renderBillsView();
      };
      window.openMaintFinanceHub = function () {
        const first = ['turns', 'bills', 'vehicles'].find(k => typeof window.isSubTabVisible !== 'function' || window.isSubTabVisible(k)) || 'turns';
        window.setMaintFinanceSubTab(first);
      };

      const FX_RATES_KEY = 'omnitask_fx_rates_v1';
      function loadFxRates() {
        try {
          const raw = window.OmniStore.get(FX_RATES_KEY);
          const p = raw ? JSON.parse(raw) : {};
          return { USD: Number(p.USD) > 0 ? Number(p.USD) : 950, EUR: Number(p.EUR) > 0 ? Number(p.EUR) : 1020 };
        } catch (_err) {
          if (typeof window.reportAppError === 'function') window.reportAppError('bills:fx', _err);
          return { USD: 950, EUR: 1020 };
        }
      }
      window.otBillToBaseCLP = function (b) {
        if (!b) return 0;
        const amt = Number(b.amount) || 0;
        const cur = String(b.currency || 'CLP').toUpperCase();
        if (cur === 'CLP') return amt;
        const fx = loadFxRates();
        return Math.round(amt * (fx[cur] || 1));
      };
      window.configureFxRatesPrompt = function () {
        const fx = loadFxRates();
        const u = window.prompt('Valor de 1 USD en CLP:', String(fx.USD));
        if (u === null) return;
        const e = window.prompt('Valor de 1 EUR en CLP:', String(fx.EUR));
        if (e === null) return;
        const next = { USD: Math.max(1, Number(u) || fx.USD), EUR: Math.max(1, Number(e) || fx.EUR) };
        if (typeof window.safeStorageSet === 'function') window.safeStorageSet(FX_RATES_KEY, JSON.stringify(next));
        else { try { window.OmniStore.set(FX_RATES_KEY, JSON.stringify(next)); } catch (_err) { if (typeof window.reportAppError === 'function') window.reportAppError('bills:fxSave', _err); } }
        window.renderBillsView();
        if (typeof showToast === 'function') showToast('Tasas actualizadas', `1 USD = $${next.USD} · 1 EUR = $${next.EUR}`, 'fa-coins', 'text-emerald-400');
      };

      window.setBillsFilter = function (f) {
        currentBillsFilter = f;
        ['all', 'pending', 'soon', 'paid', 'archived'].forEach(k => {
          const b = document.getElementById('bills-filter-' + k);
          if (!b) return;
          b.className = k === f
            ? 'px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white whitespace-nowrap'
            : 'px-3 py-1.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700 whitespace-nowrap';
        });
        window.renderBillsView();
      };

      function renderBills6MonthChart(list) {
        const host = document.getElementById('bills-6m-chart-container');
        if (!host) return;
        const arr = Array.isArray(list) ? list : [];
        const now = new Date();
        const monthShort = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
        const buckets = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          const mItems = arr.filter(b => b && String(b.due || '').startsWith(ym));
          const paidAmt = mItems.filter(b => b.paid).reduce((acc, b) => acc + (Number(b.amount) || 0), 0);
          const pendAmt = mItems.filter(b => !b.paid).reduce((acc, b) => acc + (Number(b.amount) || 0), 0);
          buckets.push({ ym, label: monthShort[d.getMonth()], paid: paidAmt, pending: pendAmt, total: paidAmt + pendAmt, isCurrent: i === 0 });
        }
        const maxTotal = Math.max(1, ...buckets.map(b => b.total));
        const nonZero = buckets.filter(b => b.total > 0);
        const avg = nonZero.length ? Math.round(nonZero.reduce((a, b) => a + b.total, 0) / nonZero.length) : 0;
        const barsHtml = buckets.map(b => {
          const totalPct = Math.round((b.total / maxTotal) * 100);
          const paidPct = b.total > 0 ? Math.round((b.paid / b.total) * 100) : 0;
          const compactAmt = b.total >= 1000000 ? `${(b.total / 1000000).toFixed(1)}M` : (b.total >= 1000 ? `${Math.round(b.total / 1000)}k` : (b.total > 0 ? String(b.total) : '—'));
          return `
            <div class="flex-1 flex flex-col items-center gap-1 min-w-0">
              <span class="text-[11px] font-bold ${b.isCurrent ? 'text-emerald-300' : 'text-slate-400'} truncate">${compactAmt}</span>
              <div class="w-full max-w-[28px] h-16 bg-slate-900/90 border ${b.isCurrent ? 'border-emerald-500/50' : 'border-slate-800'} rounded-lg flex flex-col justify-end overflow-hidden p-0.5">
                ${b.total > 0 ? `
                  <div class="w-full rounded-sm overflow-hidden flex flex-col justify-end" style="height:${Math.max(8, totalPct)}%">
                    <div class="w-full bg-amber-500/80" style="height:${100 - paidPct}%"></div>
                    <div class="w-full bg-emerald-500" style="height:${paidPct}%"></div>
                  </div>
                ` : ''}
              </div>
              <span class="text-[11px] font-extrabold ${b.isCurrent ? 'text-emerald-300' : 'text-slate-400'}">${typeof escapeHtml === 'function' ? escapeHtml(b.label) : b.label}</span>
            </div>
          `;
        }).join('');
        host.innerHTML = `
          <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div class="text-[11px] font-black uppercase tracking-wider text-slate-200">📊 Comparativa últimos 6 meses</div>
              <div class="text-[11px] font-bold text-slate-400">Prom: <span class="text-emerald-300">${fmtCLP(avg)}</span></div>
            </div>
            <div class="flex items-end gap-1.5 pt-1">${barsHtml}</div>
            <div class="flex items-center justify-end gap-3 text-[11px] text-slate-400 font-semibold">
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-xs bg-emerald-500 inline-block"></span>Pagado</span>
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-xs bg-amber-500/80 inline-block"></span>Pendiente</span>
            </div>
          </div>
        `;
      }

      window.cloneRecurringBillsNextMonth = function () {
        const activeBpId = typeof window.getActiveBillProfileId === 'function' ? window.getActiveBillProfileId() : 'fin_1';
        const list = loadBills();
        const mine = list.filter(b => b && ((b.profileId || 'fin_1') === activeBpId) && b.recurring);
        if (mine.length === 0) {
          if (typeof showToast === 'function') showToast('Sin recurrentes', 'No hay cuentas marcadas como mensuales en este perfil.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        const tsNow = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
        let added = 0;
        mine.forEach((b, idx) => {
          if (b.installmentTotal > 0 && (b.installmentCurrent || 1) >= b.installmentTotal) return;
          const baseDue = /^\d{4}-\d{2}-\d{2}$/.test(b.due || '') ? b.due : todayLocalKey();
          const [yy, mm, dd] = baseDue.split('-').map(Number);
          const nextDt = new Date(yy, mm, Math.min(dd, new Date(yy, mm + 1, 0).getDate()));
          const nextDue = `${nextDt.getFullYear()}-${String(nextDt.getMonth() + 1).padStart(2, '0')}-${String(nextDt.getDate()).padStart(2, '0')}`;
          const nextYm = nextDue.slice(0, 7);
          const exists = list.some(x => x && ((x.profileId || 'fin_1') === activeBpId) && x.name === b.name && String(x.due || '').startsWith(nextYm));
          if (!exists) {
            list.push({
              id: 'bill_' + (Date.now() + idx),
              profileId: activeBpId,
              name: b.name,
              amount: Number(b.amount) || 0,
              due: nextDue,
              cat: b.cat || '⚡ Servicios',
              recurring: true,
              variableAmount: !!b.variableAmount,
              needsConfirm: !!b.variableAmount,
              installmentCurrent: b.installmentTotal > 0 ? ((b.installmentCurrent || 1) + 1) : null,
              installmentTotal: b.installmentTotal > 0 ? b.installmentTotal : null,
              shared: b.shared !== false,
              paid: false,
              updatedAt: tsNow
            });
            added++;
          }
        });
        if (added > 0) saveBills(list);
        window.renderBillsView();
        if (typeof showToast === 'function') {
          showToast('Clonación mensual', added > 0 ? `Se copiaron ${added} cuenta${added === 1 ? '' : 's'} al mes siguiente.` : 'Las cuentas recurrentes ya existían en el mes siguiente.', 'fa-circle-check', 'text-emerald-400');
        }
      };

      window.renderBillsView = function () {
        if (typeof window.renderBillProfilesBar === 'function') window.renderBillProfilesBar();
        const activeBpId = typeof window.getActiveBillProfileId === 'function' ? window.getActiveBillProfileId() : 'fin_1';
        const allBills = loadBills();
        const rawList = allBills.filter(b => b && ((b.profileId || 'fin_1') === activeBpId));
        const list = currentBillsFilter === 'archived' ? rawList.filter(b => !!b.archived) : rawList.filter(b => !b.archived);
        const total = rawList.filter(b => !b.archived).reduce((s, b) => s + window.otBillToBaseCLP(b), 0);
        const paid = rawList.filter(b => !b.archived && b.paid).reduce((s, b) => s + window.otBillToBaseCLP(b), 0);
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
        const budgetMap = loadBillsBudgets();
        const budgetVal = Number(budgetMap[activeBpId]) || 0;
        const budgetInp = document.getElementById('bills-budget-input');
        if (budgetInp && document.activeElement !== budgetInp) {
          budgetInp.value = budgetVal > 0 ? String(budgetVal) : '';
        }
        const budgetRemEl = document.getElementById('bills-budget-rem');
        if (budgetRemEl) {
          if (budgetVal > 0) {
            const rem = budgetVal - total;
            if (rem >= 0) {
              budgetRemEl.textContent = `Disponible: ${fmtCLP(rem)}`;
              budgetRemEl.className = 'text-[11px] font-bold text-emerald-400';
            } else {
              budgetRemEl.textContent = `Excedido: ${fmtCLP(Math.abs(rem))}`;
              budgetRemEl.className = 'text-[11px] font-bold text-rose-400';
            }
          } else {
            budgetRemEl.textContent = '';
          }
        }
        if (typeof window.renderUnifiedMonthlySpend === 'function') window.renderUnifiedMonthlySpend(list);
        renderBills6MonthChart(list);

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
                <button type="button" data-action="openBillModalPreset" data-arg="Luz / Electricidad|⚡ Servicios" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-amber-300 active:scale-95">⚡ Luz</button>
                <button type="button" data-action="openBillModalPreset" data-arg="Agua|⚡ Servicios" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-sky-300 active:scale-95">💧 Agua</button>
                <button type="button" data-action="openBillModalPreset" data-arg="Internet / Celular|🌐 Internet" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-indigo-300 active:scale-95">🌐 Internet</button>
                <button type="button" data-action="openBillModalPreset" data-arg="Arriendo / Dividendo|🏠 Vivienda" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-emerald-300 active:scale-95">🏠 Vivienda</button>
              </div>
            </div>`;
          return;
        }
        box.innerHTML = filtered.map(b => {
          const d = diffDaysFromToday(b.due);
          let badge = '';
          const varBadge = b.needsConfirm
            ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">⏳ Monto por confirmar</span>'
            : (b.variableAmount ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30">~ Variable</span>' : '');
          const instBadge = (b.installmentTotal > 0)
            ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40">💳 Cuota ${b.installmentCurrent || 1}/${b.installmentTotal}</span>`
            : '';
          if (b.paid) badge = '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">Pagada</span>';
          else if (d < 0) badge = '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">Vencida</span>';
          else if (d === 0) badge = '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">Vence hoy</span>';
          else if (d <= 5) badge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">En ${d} días</span>`;
          else badge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">${escapeHtml(b.due || '')}</span>`;
          return `
            <div class="bg-[#1e2733] border border-slate-700/60 rounded-xl p-3 flex items-center justify-between gap-2 ${b.paid ? 'opacity-75' : ''}">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs font-extrabold text-slate-100 truncate ${b.paid ? 'ot-line-through' : ''}">${escapeHtml(b.name || 'Cuenta')}</span>
                  ${badge}${varBadge}${instBadge}
                </div>
                <div class="text-[11px] text-slate-400 mt-1">${escapeHtml(b.cat || '🧾 Otros')} · ${b.recurring ? 'Mensual' : 'Única'}${b.shared === false ? ' · <span class="text-sky-300 font-semibold">🔒 Solo local</span>' : ''}</div>
              </div>
              <div class="text-right shrink-0 flex flex-col items-end gap-1.5">
                <div class="text-xs font-black ${b.needsConfirm ? 'text-amber-300' : 'text-slate-100'}">${b.needsConfirm ? '~ ' : ''}${b.currency && b.currency !== 'CLP' ? `${b.currency} ${Number(b.amount || 0).toLocaleString('en-US')} (~${fmtCLP(window.otBillToBaseCLP(b))})` : fmtCLP(b.amount)}</div>
                <div class="flex items-center gap-1">
                  <button type="button" data-action="toggleBillPaid" data-arg="${escapeHtml(b.id)}" class="px-2 py-1 rounded-lg text-[11px] font-bold ${b.paid ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-emerald-600 text-white'}">${b.paid ? 'Desmarcar' : 'Pagar ✓'}</button>
                  <button type="button" data-action="openBillModal" data-arg="${escapeHtml(b.id)}" class="px-1.5 py-1 rounded-lg text-[11px] bg-slate-800 text-sky-300 border border-slate-700" aria-label="Editar cuenta">✏️</button>
                  <button type="button" data-action="deleteBillItem" data-arg="${escapeHtml(b.id)}" class="px-1.5 py-1 rounded-lg text-[11px] bg-slate-800 text-rose-400 border border-slate-700" aria-label="Eliminar cuenta">🗑</button>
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
        const curEl = document.getElementById('bill-input-currency');
        if (curEl) curEl.value = b ? (b.currency || 'CLP') : 'CLP';
        document.getElementById('bill-input-due').value = b ? (b.due || todayLocalKey()) : todayLocalKey();
        document.getElementById('bill-input-cat').value = b ? (b.cat || '⚡ Servicios') : ((preset && preset.cat) || '⚡ Servicios');
        document.getElementById('bill-input-recurring').checked = b ? !!b.recurring : true;
        const varEl = document.getElementById('bill-input-variable');
        if (varEl) varEl.checked = b ? !!b.variableAmount : false;
        const icEl = document.getElementById('bill-input-inst-cur');
        const itEl = document.getElementById('bill-input-inst-tot');
        if (icEl) icEl.value = (b && b.installmentTotal > 0) ? String(b.installmentCurrent || 1) : '';
        if (itEl) itEl.value = (b && b.installmentTotal > 0) ? String(b.installmentTotal) : '';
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
        const currency = (document.getElementById('bill-input-currency')?.value || 'CLP').toUpperCase();
        const due = document.getElementById('bill-input-due').value || todayLocalKey();
        const cat = document.getElementById('bill-input-cat').value || '⚡ Servicios';
        const recurring = !!document.getElementById('bill-input-recurring').checked;
        const varEl = document.getElementById('bill-input-variable');
        const variableAmount = varEl ? !!varEl.checked : false;
        const instTotRaw = parseInt(document.getElementById('bill-input-inst-tot')?.value || '0', 10);
        const instCurRaw = parseInt(document.getElementById('bill-input-inst-cur')?.value || '1', 10);
        const installmentTotal = instTotRaw > 0 ? instTotRaw : null;
        const installmentCurrent = installmentTotal ? Math.max(1, Math.min(installmentTotal, instCurRaw || 1)) : null;
        const shEl = document.getElementById('bill-input-shared');
        const shared = shEl ? !!shEl.checked : true;
        const tsNow = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
        if (!name) { if (typeof showToast === 'function') showToast('Falta nombre', 'Ingresa el nombre de la cuenta.', 'fa-circle-info', 'text-amber-400'); return; }
        const list = loadBills();
        const editId = document.getElementById('bill-edit-id').value;
        const activeBpId = typeof window.getActiveBillProfileId === 'function' ? window.getActiveBillProfileId() : 'fin_1';
        if (editId) {
          const item = list.find(x => x.id === editId);
          if (item) { item.name = name; item.amount = amount; item.currency = currency; item.due = due; item.cat = cat; item.recurring = recurring; item.variableAmount = variableAmount; item.installmentCurrent = installmentCurrent; item.installmentTotal = installmentTotal; item.needsConfirm = false; item.shared = shared; if (!item.profileId) item.profileId = activeBpId; item.updatedAt = tsNow; }
        } else {
          list.push({ id: 'bill_' + Date.now(), profileId: activeBpId, name, amount, currency, due, cat, recurring, variableAmount, installmentCurrent, installmentTotal, needsConfirm: false, shared, paid: false, updatedAt: tsNow });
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
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('09-bills-pets.js', _err); }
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
        if (becomingPaid && typeof window.otTrackEvent === 'function') window.otTrackEvent('bill_paid', { currency: b.currency || 'CLP' });
        if (becomingPaid) {
          b.paidAt = todayLocalKey();
          const hasMoreInstallments = !(b.installmentTotal > 0 && (b.installmentCurrent || 1) >= b.installmentTotal);
          if (b.recurring && hasMoreInstallments && b.due && /^\d{4}-\d{2}-\d{2}$/.test(b.due)) {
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
                currency: b.currency || 'CLP',
                due: nextDue,
                cat: b.cat,
                profileId: b.profileId || 'fin_1',
                recurring: true,
                variableAmount: !!b.variableAmount,
                needsConfirm: !!b.variableAmount,
                installmentCurrent: b.installmentTotal > 0 ? ((b.installmentCurrent || 1) + 1) : null,
                installmentTotal: b.installmentTotal > 0 ? b.installmentTotal : null,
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
          if (b.installmentTotal > 0 && (b.installmentCurrent || 1) >= b.installmentTotal) {
            b.archived = true;
            b.archivedAt = todayLocalKey();
            if (typeof showToast === 'function') {
              showToast('🎉 Deuda completada', `${b.name} (${b.installmentCurrent || 1}/${b.installmentTotal}) quedó archivada.`, 'fa-box-archive', 'text-emerald-400');
            }
          }
        } else {
          b.archived = false;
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
      window.setWidgetPet = function (id) {
        if (!id) return;
        window.OmniStore.set('omnitask_widget_pet_id', id);
        if (typeof window.syncOmniTaskSuiteWidgets === 'function') window.syncOmniTaskSuiteWidgets();
        window.renderPetsView();
        if (typeof showToast === 'function') showToast('Widget actualizado', 'Mascota fijada para el widget de Android.', 'fa-mobile-screen', 'text-teal-400');
      };
      function parsePetWeightKg(raw) {
        const m = String(raw || '').replace(',', '.').match(/\d+(\.\d+)?/);
        if (!m) return null;
        const n = parseFloat(m[0]);
        return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
      }
      function upsertPetWeightHistory(pet, kgNum, dateKey) {
        if (!pet || !kgNum || kgNum <= 0) return;
        const dk = dateKey || todayLocalKey();
        if (!Array.isArray(pet.weightHistory)) pet.weightHistory = [];
        const existing = pet.weightHistory.find(w => w && w.date === dk);
        if (existing) existing.weight = kgNum;
        else pet.weightHistory.push({ date: dk, weight: kgNum });
        pet.weightHistory.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
        if (pet.weightHistory.length > 36) pet.weightHistory = pet.weightHistory.slice(-36);
      }
      window.addPetWeightEntry = function (petId) {
        const inp = document.getElementById('pet-weight-quick-input');
        const dateInp = document.getElementById('pet-weight-quick-date');
        const kg = parsePetWeightKg(inp ? inp.value : '');
        const dk = (dateInp && /^\d{4}-\d{2}-\d{2}$/.test(dateInp.value)) ? dateInp.value : todayLocalKey();
        if (!kg) {
          if (typeof showToast === 'function') showToast('Peso inválido', 'Ingresa el peso en kg (ej. 4.5).', 'fa-circle-info', 'text-amber-400');
          return;
        }
        const list = loadPets();
        const pet = list.find(p => p.id === petId);
        if (!pet) return;
        upsertPetWeightHistory(pet, kg, dk);
        const latest = pet.weightHistory[pet.weightHistory.length - 1];
        if (latest) pet.weight = `${latest.weight} kg`;
        pet.updatedAt = Date.now();
        savePets(list);
        window.renderPetsView();
        if (typeof showToast === 'function') showToast('Peso registrado', `${pet.name}: ${kg} kg (${dk})`, 'fa-weight-scale', 'text-sky-400');
      };
      window.deletePetWeightEntry = function (petId, dateKey) {
        const list = loadPets();
        const pet = list.find(p => p.id === petId);
        if (!pet || !Array.isArray(pet.weightHistory)) return;
        pet.weightHistory = pet.weightHistory.filter(w => w && w.date !== dateKey);
        const latest = pet.weightHistory[pet.weightHistory.length - 1];
        if (latest) pet.weight = `${latest.weight} kg`;
        pet.updatedAt = Date.now();
        savePets(list);
        window.renderPetsView();
      };
      function renderPetWeightCurveHtml(pet) {
        const hist = Array.isArray(pet && pet.weightHistory) ? pet.weightHistory.filter(w => w && Number(w.weight) > 0) : [];
        let svgContent = '';
        let deltaBadge = '';
        if (hist.length >= 2) {
          const vals = hist.map(h => Number(h.weight));
          const minV = Math.min(...vals);
          const maxV = Math.max(...vals);
          const span = Math.max(0.2, maxV - minV);
          const W = 280, H = 76, padX = 12, padY = 12;
          const pts = hist.map((h, idx) => {
            const x = padX + (idx / (hist.length - 1)) * (W - padX * 2);
            const y = H - padY - ((Number(h.weight) - minV) / span) * (H - padY * 2);
            return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, w: Number(h.weight), d: h.date };
          });
          const polyPts = pts.map(p => `${p.x},${p.y}`).join(' ');
          const areaPts = `${pts[0].x},${H - padY} ${polyPts} ${pts[pts.length - 1].x},${H - padY}`;
          const diff = Math.round((vals[vals.length - 1] - vals[0]) * 100) / 100;
          const diffStr = (diff > 0 ? '+' : '') + diff + ' kg';
          deltaBadge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${diff >= 0 ? 'bg-sky-500/20 text-sky-300' : 'bg-amber-500/20 text-amber-300'}">${diffStr}</span>`;
          svgContent = `
            <svg viewBox="0 0 ${W} ${H}" class="w-full h-20 overflow-visible">
              <defs>
                <linearGradient id="petWeightGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35"/>
                  <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <polygon points="${areaPts}" fill="url(#petWeightGrad)" />
              <polyline fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${polyPts}" />
              ${pts.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="${i === pts.length - 1 ? 4 : 2.5}" fill="${i === pts.length - 1 ? '#38bdf8' : '#7dd3fc'}" />`).join('')}
            </svg>
            <div class="flex items-center justify-between text-[11px] text-slate-400">
              <span>${escapeHtml(hist[0].date)} (${hist[0].weight} kg)</span>
              <span>Mín ${minV} · Máx ${maxV} kg</span>
              <span class="text-sky-300 font-bold">${escapeHtml(hist[hist.length - 1].date)} (${hist[hist.length - 1].weight} kg)</span>
            </div>
          `;
        } else if (hist.length === 1) {
          svgContent = `<p class="text-[11px] text-slate-300">Primer registro: <strong class="text-sky-300">${hist[0].weight} kg</strong> (${escapeHtml(hist[0].date)}). Agrega otro peso para ver la curva.</p>`;
        } else {
          svgContent = `<p class="text-[11px] text-slate-400">Sin historial de peso aún. Registra el peso actual arriba para trazar la evolución.</p>`;
        }
        return `
          <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3.5 space-y-2.5">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <div class="flex items-center gap-1.5">
                <span class="text-xs font-black uppercase tracking-wider text-slate-100">⚖️ Evolución de Peso</span>
                ${deltaBadge}
              </div>
              <div class="flex items-center gap-1 flex-wrap">
                <input id="pet-weight-quick-date" type="date" value="${todayLocalKey()}" class="bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-sky-400">
                <input id="pet-weight-quick-input" type="number" step="0.1" min="0.1" placeholder="kg" class="w-14 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-100 focus:outline-none focus:border-sky-400">
                <button type="button" data-action="addPetWeightEntry" data-arg="${escapeHtml(pet.id)}" class="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold active:scale-95">+ Peso</button>
              </div>
            </div>
            ${svgContent}
            ${hist.length > 0 ? `<div class="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-800">${hist.slice(-5).reverse().map(w => `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-[11px] text-slate-300">${escapeHtml(w.date)}: <strong class="text-sky-300">${w.weight} kg</strong> <button type="button" data-action="deletePetWeightEntry" data-args="${escapeHtml(JSON.stringify([pet.id, w.date]))}" class="text-slate-400 hover:text-rose-400 font-bold" aria-label="Eliminar registro">✕</button></span>`).join('')}</div>` : ''}
          </div>
        `;
      }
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
              <button type="button" data-action="openPetProfileModal" class="mt-1 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black shadow-lg active:scale-95 transition-all">+ Crear perfil de Mascota</button>
            </div>
          `);
          return;
        }
        const pet = list.find(p => p.id === activePetId) || list[0];
        if (pet) activePetId = pet.id;
        if (list.length <= 1) {
          bar.innerHTML = '';
          bar.classList.add('hidden');
        } else {
        const pillsHtml = list.map(p => `
          <button type="button" data-action="selectActivePet" data-arg="${escapeHtml(p.id)}" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all active:scale-95 ${p.id === pet.id ? 'ot-btn-orange text-white shadow' : 'bg-[#1e2733] text-slate-300 border border-slate-700/60'}">
            ${(p.avatarId && p.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml) ? window.getOmniTaskAvatarHtml(p.avatarId, escapeHtml(p.emoji || '🐾'), 18) : `<span>${escapeHtml(p.emoji || '🐾')}</span>`}<span>${escapeHtml(p.name || 'Mascota')}</span>
          </button>`).join('') + `
          <button type="button" data-action="openPetProfileModal" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap bg-slate-900/80 text-orange-300 border border-orange-500/40 active:scale-95 shrink-0">+ Otra mascota</button>`;
        const activeAv = (pet.avatarId && pet.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml) ? window.getOmniTaskAvatarHtml(pet.avatarId, escapeHtml(pet.emoji || '🐾'), 18) : `<span>${escapeHtml(pet.emoji || '🐾')}</span>`;
        if (typeof window.otRenderCollapsibleProfileBar === 'function') {
          window.otRenderCollapsibleProfileBar(bar, {
            activeName: pet.name || 'Mascota',
            activeAvatarHtml: activeAv,
            count: list.length,
            pillsHtml,
            rerender: window.renderPetsView
          });
        } else {
          bar.classList.remove('hidden');
          bar.innerHTML = pillsHtml;
        }
        }
        const events = Array.isArray(pet.events) ? pet.events : [];
        const pendingCnt = events.filter(e => !e.done).length;
        const doneCnt = events.filter(e => !!e.done).length;
        const spend = events.reduce((s, e) => s + (Number(e.cost) || 0), 0);
        const petRooms = (typeof window.getRoomsForSyncItem === 'function') ? window.getRoomsForSyncItem('pet', pet.id) : [];
        const petLiveRooms = petRooms.filter(r => r && r.lastSyncOk === true);
        const isSynced = petLiveRooms.length > 0;
        const isPetPending = !isSynced && petRooms.length > 0;
        const petSubTab = window._otPetSubTab === 'stats' ? 'stats' : 'events';
        const widgetPetId = window.OmniStore.get('omnitask_widget_pet_id') || (list[0] && list[0].id) || '';
        const isWidgetPet = pet.id === widgetPetId;
        const sorted = [...events].sort((a, b) => Number(!!a.done) - Number(!!b.done) || String(a.date || '').localeCompare(String(b.date || '')));

        setBoxHtml(`
          <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3.5 shadow-lg space-y-3">
            <div class="flex items-start justify-between gap-2.5">
              <div class="flex items-start gap-3 min-w-0 flex-1">
                <div data-action="openPetProfileModal" data-arg="${escapeHtml(pet.id)}" title="Cambiar avatar o perfil" class="ot-hero-avatar-pet cursor-pointer active:scale-95 transition-transform" style="${(pet.avatarId && pet.avatarId !== 'emoji') ? 'padding:0;overflow:hidden;' : ''}">${(window.getOmniTaskHeroAvatarHtml && window.getOmniTaskHeroAvatarHtml(pet.avatarId, pet.emoji || '🐾')) || escapeHtml(pet.emoji || '🐾')}</div>
                <div class="min-w-0 flex-1">
                  <h3 class="text-sm font-black text-slate-100 leading-tight truncate">${escapeHtml(pet.name)}</h3>
                  <div class="mt-1 flex items-center gap-1 flex-wrap">
                    <span class="${isSynced ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : (isPetPending ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-sky-500/20 text-sky-300 border border-sky-500/40')} font-bold px-2 py-0.5 rounded text-[11px]">${isSynced ? ('☁️ ' + escapeHtml(petLiveRooms.map(r => r.roomName || r.name).join(' · '))) : (isPetPending ? ('⏳ ' + escapeHtml(petRooms.map(r => r.roomName || r.name).join(' · ')) + ' (sin sincronizar)') : '📱 Solo en este celular')}</span>
                    <button type="button" data-action="setWidgetPet" data-arg="${escapeHtml(pet.id)}" class="px-2 py-0.5 rounded text-[11px] font-bold border transition-all active:scale-95 ${isWidgetPet ? 'bg-teal-500/20 text-teal-300 border-teal-500/40' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'}" title="Elegir mascota para el widget">${isWidgetPet ? '📲 En Widget' : '☆ Fijar Widget'}</button>
                  </div>
                  <p class="text-[11px] text-slate-300 font-semibold mt-1 truncate">${escapeHtml(pet.breed || 'Mascota')}</p>
                  ${(() => {
                    const nextEv = sorted.find(ev => !ev.done);
                    return nextEv
                      ? `<div class="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-500/15 border border-teal-500/35 text-[11px] font-bold text-teal-200 max-w-full truncate"><span>💉 Próximo: ${escapeHtml(nextEv.title || 'Control')}</span>${nextEv.date ? `<span class="text-teal-300/80">(${escapeHtml(nextEv.date)})</span>` : ''}</div>`
                      : `<p class="text-[11px] text-emerald-300 font-semibold mt-0.5">✅ Sin vacunas o controles pendientes</p>`;
                  })()}
                </div>
              </div>
              <div class="flex flex-col items-end gap-1.5 shrink-0">
                ${isSynced ? `<button type="button" data-action="openOmniTaskSyncCenter" class="ot-sync-pill-btn" title="En vivo en tu sala"><span class="ot-sync-dot-on"></span><span>En vivo</span></button>` : ''}
                <div class="flex items-center gap-1">
                  <button type="button" data-action="openPetProfileModal" data-arg="${escapeHtml(pet.id)}" class="px-2.5 py-1.5 ot-btn-orange text-white rounded-lg text-[11px] font-bold shadow active:scale-95">
                    <i class="fa-solid fa-pen mr-1"></i>Perfil
                  </button>
                  <button type="button" data-action="deletePetProfile" data-arg="${escapeHtml(pet.id)}" class="px-2 py-1.5 bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/40 rounded-lg text-[11px] font-bold active:scale-95" aria-label="Eliminar mascota" title="Eliminar mascota">
                    <i class="fa-solid fa-trash-can"></i>
                  </button>
                </div>
              </div>
            </div>
            <div class="grid grid-cols-4 gap-1.5 text-center">
              <div class="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                <strong class="block text-xs font-extrabold text-sky-300 truncate">${escapeHtml(pet.weight || '—')}</strong>
                <span class="text-[11px] text-slate-400 font-semibold">⚖️ Peso</span>
              </div>
              <div class="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                <strong class="block text-xs font-extrabold text-amber-400">${pendingCnt}</strong>
                <span class="text-[11px] text-slate-400 font-semibold">Pendientes</span>
              </div>
              <div class="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                <strong class="block text-xs font-extrabold text-teal-300">${doneCnt}</strong>
                <span class="text-[11px] text-slate-400 font-semibold">Listos</span>
              </div>
              <div class="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                <strong class="block text-xs font-extrabold text-emerald-400 truncate">${fmtCLP(spend)}</strong>
                <span class="text-[11px] text-slate-400 font-semibold">Gasto</span>
              </div>
            </div>
          </div>
          <div class="ot-pet-seg">
            <button type="button" class="${petSubTab === 'events' ? 'active' : ''}" data-action="setPetSubTab" data-arg="events">💉 Vacunas y Controles</button>
            <button type="button" class="${petSubTab === 'stats' ? 'active' : ''}" data-action="setPetSubTab" data-arg="stats">📊 Historial y Gastos</button>
          </div>
          ${petSubTab === 'stats' ? `
            <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3.5 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <div class="text-xs font-black uppercase tracking-wider text-slate-100">📊 Resumen veterinario</div>
                  <div class="text-[11px] text-slate-400">Acumulado histórico de ${escapeHtml(pet.name)}</div>
                </div>
                <div class="text-sm font-black text-emerald-400">${fmtCLP(spend)}</div>
              </div>
              <div class="grid grid-cols-2 gap-2 text-center">
                <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5">
                  <div class="text-[11px] text-slate-400">Total registros</div>
                  <div class="text-sm font-black text-slate-100">${events.length}</div>
                </div>
                <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5">
                  <div class="text-[11px] text-slate-400">Completados</div>
                  <div class="text-sm font-black text-teal-300">${doneCnt} / ${events.length}</div>
                </div>
              </div>
            </div>
            ${renderPetWeightCurveHtml(pet)}
          ` : `
          <div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-3.5 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0">
                <span class="text-xs font-black uppercase tracking-wider text-slate-100 block">🐾 Agenda veterinaria</span>
                <span class="text-[11px] text-slate-400 block">Vacunas, controles y compra de alimento</span>
              </div>
              <button type="button" data-action="openPetEventModal" class="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow shrink-0 active:scale-95">+ Nuevo Registro</button>
            </div>
            <div class="space-y-2">
            ${sorted.length === 0 ? `<div class="bg-[#1e2733] border border-slate-700/60 rounded-2xl p-4 text-center text-xs text-slate-300 space-y-2.5">
              <p class="text-[11px] text-slate-400">Sin vacunas ni controles registrados aún. Carga uno rápido:</p>
              <div class="flex flex-wrap items-center justify-center gap-1.5">
                <button type="button" data-action="openPetEventModalPreset" data-arg="Vacuna Antirrábica|💉 Vacuna" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-teal-300 active:scale-95">💉 Antirrábica</button>
                <button type="button" data-action="openPetEventModalPreset" data-arg="Antiparasitario|💊 Antiparasitario" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-sky-300 active:scale-95">💊 Antiparasitario</button>
                <button type="button" data-action="openPetEventModalPreset" data-arg="Control veterinario|🩺 Control" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-amber-300 active:scale-95">🩺 Control</button>
              </div>
            </div>` : sorted.map(ev => {
              const d = diffDaysFromToday(ev.date);
              const badge = ev.done
                ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">Listo</span>'
                : (d <= 7 ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">${d < 0 ? 'Atrasado' : (d === 0 ? 'Hoy' : 'En ' + d + 'd')}</span>` : `<span class="px-2 py-0.5 rounded-full text-[11px] bg-slate-800 text-slate-300 border border-slate-700">${escapeHtml(ev.date || '')}</span>`);
              return `
                <div class="bg-[#1e2733] border border-slate-700/60 rounded-xl p-3 flex items-center justify-between gap-2 ${ev.done ? 'opacity-75' : ''}">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-[11px] font-bold text-teal-400">${escapeHtml(ev.type || '🩺 Control')}</span>
                      ${badge}
                    </div>
                    <div class="text-xs font-extrabold text-slate-100 mt-0.5 ${ev.done ? 'ot-line-through' : ''}">${escapeHtml(ev.title || '')}</div>
                    <div class="text-[11px] text-slate-400 mt-0.5">${escapeHtml(ev.date || '')} · ${fmtCLP(ev.cost)}</div>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" data-action="togglePetEventDone" data-arg="${escapeHtml(ev.id)}" class="px-2 py-1 rounded-lg text-[11px] font-bold ${ev.done ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-teal-600 text-white'}">${ev.done ? 'Reabrir' : 'Listo ✓'}</button>
                    <button type="button" data-action="deletePetEvent" data-arg="${escapeHtml(ev.id)}" class="px-1.5 py-1 rounded-lg text-[11px] bg-slate-800 text-rose-400 border border-slate-700" aria-label="Eliminar registro">🗑</button>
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
        const parsedW = parsePetWeightKg(weight);
        if (editId) {
          const p = list.find(x => x.id === editId);
          if (p) { p.name = name; p.emoji = emoji; p.breed = breed; p.weight = weight; p.avatarId = avatarId; p.updatedAt = Date.now(); if (parsedW) upsertPetWeightHistory(p, parsedW, todayLocalKey()); }
        } else {
          const nid = 'pet_' + Date.now();
          const newPet = { id: nid, name, emoji, breed, weight, avatarId, cloudSyncEnabled: false, syncRoomCode: '', updatedAt: Date.now(), events: [], weightHistory: [] };
          if (parsedW) upsertPetWeightHistory(newPet, parsedW, todayLocalKey());
          list.push(newPet);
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
            const delMap = JSON.parse(window.OmniStore.get('cal_pets_deleted_v1') || '{}');
            delMap[id] = Date.now();
            window.OmniStore.set('cal_pets_deleted_v1', JSON.stringify(delMap));
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('09-bills-pets.js', _err); }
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
        const recurEl = document.getElementById('pet-ev-recur');
        if (recurEl) recurEl.value = (preset && preset.recurMonths) ? String(preset.recurMonths) : '0';
        const chk = document.getElementById('pet-ev-add-finance');
        const box = document.getElementById('pet-ev-finance-profile-box');
        const sel = document.getElementById('pet-ev-finance-profile');
        if (chk) chk.checked = false;
        if (box) box.classList.add('hidden');
        if (sel) {
          let profiles = [{ id: 'fin_1', name: 'Mis Finanzas', emoji: '💸' }];
          let activeBpId = 'fin_1';
          try {
            const raw = JSON.parse(window.OmniStore.get('cal_bill_profiles_v1') || '{}');
            const del = raw.deletedIds || {};
            if (Array.isArray(raw.profiles) && raw.profiles.length > 0) {
              const valid = raw.profiles.filter(p => p && p.id && !del[p.id]);
              if (valid.length > 0) profiles = valid;
            }
            if (raw.activeProfileId) activeBpId = raw.activeProfileId;
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('09-bills-pets.js', _err); }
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
        const recurMonths = Math.max(0, Number((document.getElementById('pet-ev-recur') || {}).value) || 0);
        const tsNow = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
        const list = loadPets();
        const pet = list.find(p => p.id === activePetId);
        if (pet) {
          if (!Array.isArray(pet.events)) pet.events = [];
          pet.events.push({ id: 'pe_' + tsNow, type, title, date, cost, recurMonths, done: (type === '🥣 Compra de alimento' && date <= todayLocalKey()) });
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
            } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('09-bills-pets.js', _err); }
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
        if (ev.done && Number(ev.recurMonths) > 0 && !ev.nextSpawned) {
          const rm = Number(ev.recurMonths);
          const baseStr = /^\d{4}-\d{2}-\d{2}$/.test(ev.date || '') ? ev.date : todayLocalKey();
          const [yy, mm, dd] = baseStr.split('-').map(Number);
          const targetMonthZero = (mm - 1) + rm;
          const tYear = yy + Math.floor(targetMonthZero / 12);
          const tMonth = targetMonthZero % 12;
          const maxDay = new Date(tYear, tMonth + 1, 0).getDate();
          const nextDate = `${tYear}-${String(tMonth + 1).padStart(2, '0')}-${String(Math.min(dd, maxDay)).padStart(2, '0')}`;
          const tsNext = (typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now()) + 1;
          pet.events.push({
            id: 'pe_' + tsNext,
            type: ev.type,
            title: ev.title,
            date: nextDate,
            cost: Number(ev.cost) || 0,
            recurMonths: rm,
            done: false
          });
          ev.nextSpawned = true;
          if (typeof showToast === 'function') {
            showToast('Próxima fecha agendada', `${ev.title} → ${nextDate}`, 'fa-calendar-plus', 'text-orange-400');
          }
        }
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
