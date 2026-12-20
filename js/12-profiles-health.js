(function () {
      const WEEKLY_SUMMARY_KEY = 'omnitask_weekly_summary_v1';
      let lastWidgetActionTs = 0;

      function fmtCLP(n) {
        return '$' + Math.round(Number(n) || 0).toLocaleString('es-CL');
      }
      function isoFromDate(d) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }

      // ---------------------------------------------------------
      // 1. GASTO MENSUAL COMBINADO (Finanzas+)
      // ---------------------------------------------------------
      window.renderUnifiedMonthlySpend = function (billsListOpt) {
        const now = new Date();
        const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
        const lbl = document.getElementById('ot-spend-month-label');
        if (lbl) lbl.textContent = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;

        let billsSum = 0;
        try {
          const bList = Array.isArray(billsListOpt) ? billsListOpt : window.otSafeParseJSON(window.OmniStore.get('cal_bills_v1'), []);
          const monthBills = bList.filter(b => b && String(b.due || '').startsWith(ym));
          const sourceBills = monthBills.length > 0 ? monthBills : bList;
          billsSum = sourceBills.reduce((s, b) => s + (Number(b.amount) || 0), 0);
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

        let vehSum = 0;
        try {
          const vList = window.otSafeParseJSON(window.OmniStore.get('cal_vehicles_v1'), []);
          vList.forEach(v => {
            (Array.isArray(v?.history) ? v.history : []).forEach(h => {
              const dt = String(h?.completedDate || h?.dueDate || '');
              if (dt.startsWith(ym)) vehSum += (Number(h.cost) || 0);
            });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

        let petSum = 0;
        try {
          const pList = window.otSafeParseJSON(window.OmniStore.get('cal_pets_v1'), []);
          pList.forEach(p => {
            (Array.isArray(p?.events) ? p.events : []).forEach(ev => {
              if (String(ev?.date || '').startsWith(ym)) petSum += (Number(ev.cost) || 0);
            });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

        const grand = billsSum + vehSum + petSum;
        const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        setTxt('ot-spend-grand-total', fmtCLP(grand));
        setTxt('ot-spend-bills-val', fmtCLP(billsSum));
        setTxt('ot-spend-veh-val', fmtCLP(vehSum));
        setTxt('ot-spend-pets-val', fmtCLP(petSum));

        const pB = grand > 0 ? Math.round((billsSum / grand) * 100) : 0;
        const pV = grand > 0 ? Math.round((vehSum / grand) * 100) : 0;
        const pP = grand > 0 ? Math.max(0, 100 - pB - pV) : 0;
        const sB = document.getElementById('ot-spend-seg-bills');
        const sV = document.getElementById('ot-spend-seg-veh');
        const sP = document.getElementById('ot-spend-seg-pets');
        if (sB) sB.style.width = (billsSum > 0 ? Math.max(pB, 4) : 0) + '%';
        if (sV) sV.style.width = (vehSum > 0 ? Math.max(pV, 4) : 0) + '%';
        if (sP) sP.style.width = (petSum > 0 ? Math.max(pP, 4) : 0) + '%';
      };

      // ---------------------------------------------------------
      // 2. RESUMEN DOMINICAL (Dom 20:00)
      // ---------------------------------------------------------
      function collectNext7DaysData(startDateOpt) {
        const base = startDateOpt ? new Date(startDateOpt.getFullYear(), startDateOpt.getMonth(), startDateOpt.getDate()) : new Date();
        const keys = [];
        for (let i = 0; i < 7; i++) {
          const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
          keys.push(isoFromDate(d));
        }
        const keySet = new Set(keys);
        let shifts = 0, notes = 0, bdays = 0;
        try {
          if (typeof dayDataMap === 'object' && dayDataMap) {
            keys.forEach(k => {
              const arr = Array.isArray(dayDataMap[k]) ? dayDataMap[k] : [];
              arr.forEach(n => {
                if (!n || n.isHiddenCounter || String(n.id || '').startsWith('bday_cnt_')) return;
                if (n.isShift) shifts++;
                else if (n.isBirthday || (Array.isArray(n.eventTypes) && n.eventTypes.includes('birthday'))) bdays++;
                else notes++;
              });
            });
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

        let billsCount = 0, billsTotal = 0;
        try {
          const bList = window.otSafeParseJSON(window.OmniStore.get('cal_bills_v1'), []);
          bList.forEach(b => {
            if (b && !b.paid && keySet.has(b.due)) { billsCount++; billsTotal += (Number(b.amount) || 0); }
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

        let vehDue = 0;
        try {
          const vList = window.otSafeParseJSON(window.OmniStore.get('cal_vehicles_v1'), []);
          vList.forEach(v => {
            ['prtDate', 'permisoDate', 'soapDate', 'oilDate'].forEach(f => {
              if (v && keySet.has(v[f])) vehDue++;
            });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

        let petDue = 0;
        try {
          const pList = window.otSafeParseJSON(window.OmniStore.get('cal_pets_v1'), []);
          pList.forEach(p => {
            (Array.isArray(p?.events) ? p.events : []).forEach(ev => {
              if (ev && !ev.done && keySet.has(ev.date)) petDue++;
            });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

        return { shifts, notes, bdays, billsCount, billsTotal, vehDue, petDue, from: keys[0], to: keys[6] };
      }

      window.buildWeeklySummaryText = function (startDateOpt) {
        const s = collectNext7DaysData(startDateOpt);
        const parts = [];
        if (s.shifts > 0) parts.push(`${s.shifts} ${s.shifts === 1 ? 'turno' : 'turnos'}`);
        if (s.billsCount > 0) parts.push(`${s.billsCount} ${s.billsCount === 1 ? 'cuenta' : 'cuentas'} (${fmtCLP(s.billsTotal)})`);
        if (s.bdays > 0) parts.push(`${s.bdays} cumple`);
        if (s.vehDue > 0) parts.push(`${s.vehDue} trámite auto`);
        if (s.petDue > 0) parts.push(`${s.petDue} mascota`);
        if (s.notes > 0) parts.push(`${s.notes} ${s.notes === 1 ? 'nota' : 'notas'}`);
        return parts.length > 0 ? parts.join(' · ') : 'Semana despejada. ¡Buen descanso y excelente inicio de semana!';
      };

      window.toggleWeeklySummarySetting = function () {
        const cur = window.OmniStore.get(WEEKLY_SUMMARY_KEY) !== '0';
        try { window.OmniStore.set(WEEKLY_SUMMARY_KEY, cur ? '0' : '1'); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }
        window.refreshV117SettingsUI();
        if (typeof window.syncAllUpcomingNativeAlarms === 'function') window.syncAllUpcomingNativeAlarms({ silent: true });
        if (typeof showToast === 'function') {
          showToast(cur ? 'Resumen dominical pausado' : 'Resumen dominical activado', cur ? 'No se enviará alerta los domingos.' : 'Recibirás tu resumen cada domingo a las 20:00.', 'fa-bell', cur ? 'text-amber-400' : 'text-emerald-400');
        }
      };

      window.openWeeklySummaryModal = async function () {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('ot-weekly-summary-modal');
        if (typeof closeSettingsModal === 'function') closeSettingsModal();
        const m = document.getElementById('ot-weekly-summary-modal');
        const body = document.getElementById('ot-weekly-summary-body');
        if (!m || !body) return;
        const s = collectNext7DaysData();
        const rows = [
          { icon: '🕒', label: 'Turnos programados', val: String(s.shifts), cls: 'text-purple-300' },
          { icon: '💸', label: 'Cuentas por vencer', val: s.billsCount > 0 ? `${s.billsCount} (${fmtCLP(s.billsTotal)})` : '0', cls: 'text-emerald-400' },
          { icon: '📝', label: 'Notas y eventos', val: String(s.notes), cls: 'text-amber-300' },
          { icon: '🎂', label: 'Cumpleaños', val: String(s.bdays), cls: 'ot-weekly-bday-val' },
          { icon: '🚗', label: 'Trámites de vehículos', val: String(s.vehDue), cls: 'text-cyan-300' },
          { icon: '🐾', label: 'Controles de mascotas', val: String(s.petDue), cls: 'text-amber-400' }
        ];
        body.innerHTML = `
          <div class="text-[11px] text-slate-400">Próximos 7 días (${escapeHtml(s.from)} al ${escapeHtml(s.to)})</div>
          <div class="space-y-2">
            ${rows.map(r => `
              <div class="ot-v117-row">
                <span class="text-xs font-bold">${r.icon} ${typeof escapeHtml === 'function' ? escapeHtml(r.label) : r.label}</span>
                <span class="text-xs font-black ${r.cls}">${r.val}</span>
              </div>
            `).join('')}
          </div>
          <div class="ot-weekly-note-box">
            <strong>Resumen notificación:</strong> ${escapeHtml(window.buildWeeklySummaryText())}
          </div>`;
        m.classList.remove('hidden');
      };
      window.closeWeeklySummaryModal = function () {
        const m = document.getElementById('ot-weekly-summary-modal');
        if (m) m.classList.add('hidden');
      };

      // ---------------------------------------------------------
      // 3. WIDGET ANDROID 4×2 (Sincronización JS -> Native)
      // ---------------------------------------------------------
      window.syncOmniTaskWidgetData = function () {
        try {
          if (!window.OmniTaskNative || typeof window.OmniTaskNative.updateWidgetData !== 'function') return;
          const now = new Date();
          const todayIso = isoFromDate(now);
          const daysShort = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
          const monthsShort = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
          const todayLabel = `${daysShort[now.getDay()]} ${now.getDate()} ${monthsShort[now.getMonth()]}`;

          let shiftTxt = 'Sin turno hoy';
          let reminderTxt = 'Todo al día';
          try {
            const arr = (typeof dayDataMap === 'object' && dayDataMap && Array.isArray(dayDataMap[todayIso])) ? dayDataMap[todayIso] : [];
            const sh = arr.find(n => n && n.isShift);
            if (sh) shiftTxt = `${sh.shiftType || sh.title || 'Turno'}${sh.time ? ' · ' + sh.time : ''}`;
            const nt = arr.find(n => n && !n.isShift && !n.isHiddenCounter);
            if (nt) reminderTxt = nt.title || nt.text || 'Nota hoy';
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

          let nextBillTxt = 'Sin cuentas próximas';
          try {
            const bList = window.otSafeParseJSON(window.OmniStore.get('cal_bills_v1'), [])
              .filter(b => b && !b.paid && b.due)
              .sort((a, b) => String(a.due).localeCompare(String(b.due)));
            if (bList.length > 0) {
              const b = bList[0];
              nextBillTxt = `${b.name || 'Cuenta'} · ${fmtCLP(b.amount)} (${b.due.slice(5)})`;
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

          if (reminderTxt === 'Todo al día') {
            try {
              const pList = window.otSafeParseJSON(window.OmniStore.get('cal_pets_v1'), []);
              for (const p of pList) {
                const ev = (Array.isArray(p?.events) ? p.events : []).find(e => e && !e.done && e.date && e.date >= todayIso);
                if (ev) { reminderTxt = `${p.name}: ${ev.title} (${ev.date.slice(5)})`; break; }
              }
            } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }
          }

          let birthdayTxt = '';
          try {
            const arrToday = (typeof dayDataMap === 'object' && dayDataMap && Array.isArray(dayDataMap[todayIso])) ? dayDataMap[todayIso] : [];
            const bd = arrToday.find(n => n && n.isBirthday);
            if (bd) birthdayTxt = '🎂 Cumpleaños de ' + (bd.title || bd.text || 'Hoy');
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

          let healthTxt = '';
          try {
            const hParts = [];
            if (Array.isArray(healthControls)) {
              const hc = healthControls.find(c => c && c.date === todayIso);
              if (hc) hParts.push('🩺 ' + (hc.person || 'Control') + (hc.time ? ' ' + hc.time : ''));
            }
            if (Array.isArray(medications)) {
              const medToday = medications.find(m => m && (!m.endDate || m.endDate >= todayIso) && (!m.startDate || m.startDate <= todayIso) && Array.isArray(m.times) && m.times.length > 0);
              if (medToday) hParts.push('💊 ' + (medToday.name || 'Medicamento') + ' ' + (medToday.times[0] || ''));
            }
            if (hParts.length > 0) healthTxt = hParts.join(' · ');
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

          let vehicleTxt = '';
          try {
            const vList = window.otSafeParseJSON(window.OmniStore.get('cal_vehicles_v1'), []);
            const vLabels = { prtDate: 'Rev. Técnica', permisoDate: 'Permiso Circ.', soapDate: 'SOAP', oilDate: 'Aceite' };
            const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
            let bestVeh = null;
            vList.forEach(v => {
              if (!v) return;
              Object.keys(vLabels).forEach(f => {
                if (v[f] && /^\d{4}-\d{2}-\d{2}$/.test(v[f])) {
                  const [yy, mm, dd] = v[f].split('-').map(Number);
                  const diff = Math.round((new Date(yy, mm - 1, dd).getTime() - todayStart) / 86400000);
                  if (!bestVeh || diff < bestVeh.diff) bestVeh = { diff, label: vLabels[f], name: v.name || 'Auto' };
                }
              });
            });
            if (bestVeh) {
              const when = bestVeh.diff < 0 ? 'Vencido' : (bestVeh.diff === 0 ? 'Hoy' : `En ${bestVeh.diff}d`);
              vehicleTxt = `🚗 ${bestVeh.label} · ${bestVeh.name} (${when})`;
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }

          const payload = {
            todayLabel,
            shift: shiftTxt,
            nextBill: nextBillTxt,
            reminder: reminderTxt,
            birthday: birthdayTxt,
            health: healthTxt,
            vehicle: vehicleTxt,
            updatedAt: `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`
          };
          window.OmniTaskNative.updateWidgetData(JSON.stringify(payload));

          if (typeof window.OmniTaskNative.updateBabyWidgetData === 'function') {
            const bt = window.otSafeParseJSON(window.OmniStore.get('baby_tracker_multi_v1'), {});
            const babies = Array.isArray(bt.babies) ? bt.babies : [];
            const summarizeBaby = (b, idx) => {
              let bName = (b.profile && b.profile.name && b.profile.name.trim()) ? b.profile.name.trim() : `Bebé ${idx + 1}`;
              let ageBadge = 'Hoy', waterMl = 0, milkMl = 0, mealsCount = 0, peeCount = 0, poopCount = 0, bothCount = 0, sleepRunning = false, sleepStartTime = 0;
              if (b.profile && b.profile.birthDate) {
                const bd = new Date(b.profile.birthDate + 'T00:00:00');
                const diffD = Math.max(0, Math.floor((now - bd) / 86400000));
                const mos = Math.floor(diffD / 30.4375);
                const remD = Math.floor(diffD - mos * 30.4375);
                ageBadge = mos > 0 ? `${mos}m ${remD}d` : `${diffD}d`;
              }
              const fEnt = (b.feeding && Array.isArray(b.feeding.entries)) ? b.feeding.entries : [];
              fEnt.forEach(e => {
                if (!e || e.date !== todayIso) return;
                if (e.type === 'water') waterMl += Number(e.amountMl) || 0;
                else if (e.type === 'milk') milkMl += Number(e.amountMl) || 0;
                else if (e.type === 'solid') mealsCount += 1;
              });
              const dEnt = (b.diapers && Array.isArray(b.diapers.entries)) ? b.diapers.entries : [];
              dEnt.forEach(e => {
                if (!e || e.date !== todayIso) return;
                if (e.type === 'pee') peeCount += 1;
                else if (e.type === 'poop') poopCount += 1;
                else if (e.type === 'both') bothCount += 1;
              });
              if (b.sleepTimer && b.sleepTimer.running && b.sleepTimer.startTime) {
                sleepRunning = true;
                sleepStartTime = Number(b.sleepTimer.startTime) || 0;
              }
              return { id: b.id, babyName: bName, ageBadge, waterMl, milkMl, mealsCount, peeCount, poopCount, bothCount, sleepRunning, sleepStartTime };
            };
            const babySummaries = babies.map((b, i) => summarizeBaby(b, i));
            const activeSummary = babySummaries.find(x => x.id === bt.activeBabyId) || babySummaries[0] || { id: 'baby_1', babyName: 'Mi Bebé', ageBadge: 'Hoy', waterMl: 0, milkMl: 0, mealsCount: 0, peeCount: 0, poopCount: 0, bothCount: 0, sleepRunning: false, sleepStartTime: 0 };
            const isPro = (typeof hasPaidOrTrialProAccess === 'function') ? !!hasPaidOrTrialProAccess() : true;
            window.OmniTaskNative.updateBabyWidgetData(JSON.stringify(Object.assign({}, activeSummary, {
              activeBabyId: bt.activeBabyId || activeSummary.id,
              todayIso,
              isPro,
              babies: babySummaries
            })));
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }
      };

      window.consumeBabyWidgetPendingActions = function (rawJson) {
        try {
          const actions = typeof rawJson === 'string' ? JSON.parse(rawJson || '[]') : (Array.isArray(rawJson) ? rawJson : []);
          if (!Array.isArray(actions) || actions.length === 0) return;
          const store = window.otSafeParseJSON(window.OmniStore.get('baby_tracker_multi_v1'), {});
          if (!Array.isArray(store.babies) || store.babies.length === 0) return;
          const nowTs = Date.now();
          let changed = false;
          actions.forEach(act => {
            if (!act || !act.id || !act.kind) return;
            const baby = (act.babyId ? store.babies.find(b => b && b.id === act.babyId) : null)
              || store.babies.find(b => b && b.id === store.activeBabyId)
              || store.babies[0];
            if (!baby) return;
            if (!baby.feeding) baby.feeding = { entries: [], milkPickups: [], formulaCans: [], milkStockAdjustment: 0 };
            if (!Array.isArray(baby.feeding.entries)) baby.feeding.entries = [];
            if (!baby.diapers) baby.diapers = { entries: [], purchases: [], stockAdjustment: 0 };
            if (!Array.isArray(baby.diapers.entries)) baby.diapers.entries = [];
            if (!baby.sleep) baby.sleep = { entries: [] };
            if (!Array.isArray(baby.sleep.entries)) baby.sleep.entries = [];
            if (act.kind === 'feeding') {
              if (!baby.feeding.entries.some(e => e && e.id === act.id)) {
                baby.feeding.entries.unshift({
                  id: act.id,
                  date: act.date,
                  time: act.time || '12:00',
                  type: act.subType || 'milk',
                  amountMl: Number(act.amountMl) || 0,
                  foodText: act.foodText || '',
                  notes: act.notes || 'Desde widget',
                  updatedAt: Number(act.updatedAt) || nowTs
                });
                changed = true;
              }
            } else if (act.kind === 'diaper') {
              if (!baby.diapers.entries.some(e => e && e.id === act.id)) {
                baby.diapers.entries.unshift({
                  id: act.id,
                  date: act.date,
                  time: act.time || '12:00',
                  type: act.subType || 'pee',
                  notes: 'Desde widget',
                  updatedAt: Number(act.updatedAt) || nowTs
                });
                changed = true;
              }
            } else if (act.kind === 'sleep_start') {
              baby.sleepTimer = { running: true, startTime: Number(act.startTime) || nowTs, type: 'Siesta' };
              changed = true;
            } else if (act.kind === 'sleep_stop') {
              baby.sleepTimer = { running: false, startTime: null, type: 'Siesta' };
              if (!baby.sleep.entries.some(e => e && e.id === act.id)) {
                baby.sleep.entries.unshift({
                  id: act.id,
                  date: act.date,
                  type: 'Siesta',
                  startTime: act.startHHMM || '12:00',
                  endTime: act.endHHMM || '12:30',
                  durationMin: Math.max(1, Number(act.durationMin) || 1),
                  notes: 'Desde widget',
                  updatedAt: Number(act.updatedAt) || nowTs
                });
              }
              changed = true;
            }
          });
          if (changed) {
            store.babies.forEach(b => { if (b) b.updatedAt = b.updatedAt || nowTs; });
            const lastAct = actions[actions.length - 1];
            if (lastAct && lastAct.babyId) {
              const tb = store.babies.find(b => b && b.id === lastAct.babyId);
              if (tb) tb.updatedAt = nowTs;
            }
            store.lastUpdatedAt = nowTs;
            window.OmniStore.set('baby_tracker_multi_v1', JSON.stringify(store));
            if (typeof window.setBabyTrackerState === 'function') window.setBabyTrackerState(store);
            if (typeof window.renderBabyTrackerView === 'function') window.renderBabyTrackerView();
          }
          if (window.OmniTaskNative && typeof window.OmniTaskNative.clearBabyWidgetPendingActions === 'function') {
            window.OmniTaskNative.clearBabyWidgetPendingActions();
          }
          if (typeof window.syncOmniTaskWidgetData === 'function') setTimeout(window.syncOmniTaskWidgetData, 80);
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }
      };

      window.handleOmniTaskWidgetAction = function (action) {
        if (action === 'open_baby_paywall') {
          window._otPendingWidgetAction = null;
          setTimeout(() => {
            if (typeof switchView === 'function') switchView('baby');
            if (typeof openPremiumPaywall === 'function') openPremiumPaywall('baby');
          }, 250);
          return;
        }
        if (action === 'open_tab_meds' || action === 'open_tab_fitness') {
          window._otPendingWidgetAction = null;
          const targetTab = action === 'open_tab_meds' ? 'meds' : 'fitness';
          setTimeout(() => {
            if (typeof switchView === 'function') switchView(targetTab);
          }, 200);
          return;
        }
        if (action === 'open_baby') {
          window._otPendingWidgetAction = null;
          setTimeout(() => {
            if (typeof switchView === 'function') switchView('baby');
          }, 200);
          return;
        }
        if (action === 'quick_note') {
          const nowTs = Date.now();
          if (nowTs - lastWidgetActionTs < 1500) return;
          lastWidgetActionTs = nowTs;
          window._otPendingWidgetAction = null;
          try {
            if (typeof switchView === 'function') switchView('month');
            if (typeof selectedDate !== 'undefined') selectedDate = new Date();
            if (typeof openDayDetailModal === 'function') openDayDetailModal();
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }
        }
      };

      window.refreshV117SettingsUI = function () {
        const wsOn = window.OmniStore.get(WEEKLY_SUMMARY_KEY) !== '0';
        const wsSw = document.getElementById('ot-weekly-summary-toggle');
        if (wsSw) { wsSw.classList.toggle('on', wsOn); wsSw.setAttribute('aria-checked', String(wsOn)); }
      };

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') window.closeWeeklySummaryModal();
      });

      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
          window.refreshV117SettingsUI();
          if (typeof window.renderUnifiedMonthlySpend === 'function') window.renderUnifiedMonthlySpend();
          window.syncOmniTaskWidgetData();
          try {
            const p = new URLSearchParams(window.location.search);
            const queued = window._otPendingWidgetAction || p.get('action');
            if (queued === 'quick_note') window.handleOmniTaskWidgetAction('quick_note');
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('12-profiles-health.js', _err); }
        }, 900);
      });
    })();
