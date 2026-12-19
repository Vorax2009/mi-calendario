// Pestaña Inventario de Seguimiento del Bebé (dividida de js/02-baby-tracker.js)
(function () {
  window._otBtTabs = window._otBtTabs || {};
  window._otBtTabs.renderBtInventario = function (container, opts, ctx) {
    const {
      btCuidadosCanStatsDate, btCuidadosCanStatsMode,
      btCuidadosPickupStatsDate, btCuidadosPickupStatsMode,
      btInvDiaperStatsDate, btInvDiaperStatsMode,
      btInventarioSubTab, btSelectedDateKey, ensureEntryDate,
      getCurrentBaby, getTodayDateKey
    } = ctx;
        const btState = getCurrentBaby();
        const todayStr = getTodayDateKey();
        const activeDayKey = btSelectedDateKey || todayStr;
        const [tY, tM, tD] = todayStr.split('-').map(Number);
        const todayUtc = Date.UTC(tY, tM - 1, tD);

        const milkPickups = Array.isArray(btState.feeding && btState.feeding.milkPickups) ? btState.feeding.milkPickups : [];
        const formulaCans = Array.isArray(btState.feeding && btState.feeding.formulaCans) ? btState.feeding.formulaCans : [];
        const milkAdj = Number(btState.feeding && btState.feeding.milkStockAdjustment) || 0;

        const diaperEntries = Array.isArray(btState.diapers && btState.diapers.entries) ? btState.diapers.entries : [];
        const diaperPurchases = Array.isArray(btState.diapers && btState.diapers.purchases) ? btState.diapers.purchases : [];
        const diaperAdj = Number(btState.diapers && btState.diapers.stockAdjustment) || 0;

        // Cálculos de Stock de Leche
        let allTotalCansPicked = 0;
        let allTotalGramsPicked = 0;
        milkPickups.forEach(mp => {
          if (!mp) return;
          const c = Number(mp.cans) || 1;
          const g = Number(mp.gramsPerCan) || 800;
          allTotalCansPicked += c;
          allTotalGramsPicked += c * g;
        });

        const activeCan = formulaCans.find(c => c && c.status === 'active') || null;
        const finishedCansAll = formulaCans.filter(c => c && c.status === 'finished');
        const openedOrFinishedCount = formulaCans.length;
        const sealedCansInStock = Math.max(0, allTotalCansPicked - openedOrFinishedCount + milkAdj);

        const calcCanMetrics = (can) => {
          const openIso = (can && can.openDate && /^\d{4}-\d{2}-\d{2}$/.test(can.openDate)) ? can.openDate : todayStr;
          const [oY, oM, oD] = openIso.split('-').map(Number);
          const openUtc = Date.UTC(oY, oM - 1, oD);
          const expectedDays = Math.max(1, Number(can && can.expectedDays) || 15);

          let endIso = can && can.endDate && /^\d{4}-\d{2}-\d{2}$/.test(can.endDate) ? can.endDate : '';
          if (!endIso) {
            const endD = new Date(oY, oM - 1, oD);
            endD.setDate(endD.getDate() + expectedDays);
            endIso = formatDateKey(endD.getFullYear(), endD.getMonth(), endD.getDate());
          }
          const [eY, eM, eD] = endIso.split('-').map(Number);
          const endUtc = Date.UTC(eY, eM - 1, eD);

          if (can && can.status === 'finished') {
            const finIso = (can.finishedDate && /^\d{4}-\d{2}-\d{2}$/.test(can.finishedDate)) ? can.finishedDate : endIso;
            const [fY, fM, fD] = finIso.split('-').map(Number);
            const finUtc = Date.UTC(fY, fM - 1, fD);
            const lastedDays = Math.max(1, Math.round((finUtc - openUtc) / 86400000));
            return { openIso, endIso, finIso, expectedDays, elapsedDays: lastedDays, remainingDays: 0, lastedDays, pctUsed: 100 };
          }

          const elapsedDays = Math.max(0, Math.round((todayUtc - openUtc) / 86400000));
          const totalSpanDays = Math.max(1, Math.round((endUtc - openUtc) / 86400000));
          const remainingDays = Math.round((endUtc - todayUtc) / 86400000);
          const pctUsed = Math.min(100, Math.max(0, Math.round((elapsedDays / totalSpanDays) * 100)));
          return { openIso, endIso, finIso: '', expectedDays: totalSpanDays, elapsedDays, remainingDays, lastedDays: elapsedDays, pctUsed };
        };

        const activeCanMetrics = activeCan ? calcCanMetrics(activeCan) : null;
        const avgCanDurationDays = finishedCansAll.length > 0
          ? Math.round(finishedCansAll.reduce((acc, c) => acc + calcCanMetrics(c).lastedDays, 0) / finishedCansAll.length)
          : (activeCanMetrics ? activeCanMetrics.expectedDays : 15);

        const totalStockAutonomyDays = (sealedCansInStock * avgCanDurationDays) + (activeCanMetrics ? Math.max(0, activeCanMetrics.remainingDays) : 0);
        const activeCanRemainingGrams = activeCan && activeCanMetrics
          ? Math.round(((Number(activeCan.weightGrams) || 800) * Math.max(0, 100 - activeCanMetrics.pctUsed)) / 100)
          : 0;
        const estimatedStockGrams = (sealedCansInStock * 800) + activeCanRemainingGrams;

        // Cálculos de Stock de Pañales
        let totalDiapersPurchasedAll = 0;
        diaperPurchases.forEach(p => {
          if (!p) return;
          totalDiapersPurchasedAll += Number(p.quantity) || ((Number(p.packs) || 1) * (Number(p.unitsPerPack) || 40));
        });
        const totalDiapersUsedAll = diaperEntries.length;
        const currentDiaperStock = Math.max(0, totalDiapersPurchasedAll - totalDiapersUsedAll + diaperAdj);

        // Promedio diario de pañales usados
        const uniqueDiaperDays = new Set(diaperEntries.map(d => ensureEntryDate(d))).size;
        const avgDailyDiapers = uniqueDiaperDays > 0
          ? Math.round((totalDiapersUsedAll / uniqueDiaperDays) * 10) / 10
          : 6;
        const effectiveDailyRate = avgDailyDiapers > 0 ? avgDailyDiapers : 6;
        const diaperDaysAutonomy = currentDiaperStock > 0 ? Math.floor(currentDiaperStock / effectiveDailyRate) : 0;

        let estimatedDepletionDateStr = '';
        if (currentDiaperStock > 0) {
          const depDate = new Date(tY, tM - 1, tD);
          depDate.setDate(depDate.getDate() + diaperDaysAutonomy);
          estimatedDepletionDateStr = formatDateKey(depDate.getFullYear(), depDate.getMonth(), depDate.getDate());
        }

        // Sub-panel 1: INVENTARIO DE LECHE (Stock Actual + Contador del Tarro + Retiro de Leche Mes/Año/Histórico)
        const renderLecheInventoryPanel = () => {
          const pSelYear = btCuidadosPickupStatsDate.getFullYear();
          const pSelMonth = btCuidadosPickupStatsDate.getMonth();
          const pSelMonthKey = formatDateKey(pSelYear, pSelMonth, 1).slice(0, 7);
          const pickupPeriodTitle = btCuidadosPickupStatsMode === 'month'
            ? `${monthNames[pSelMonth]} ${pSelYear}`
            : String(pSelYear);

          let periodPickups = milkPickups.filter(Boolean).map(mp => ({ ...mp, _date: ensureEntryDate(mp) }));
          if (btCuidadosPickupStatsMode === 'month') {
            periodPickups = periodPickups.filter(mp => mp._date.slice(0, 7) === pSelMonthKey);
          } else if (btCuidadosPickupStatsMode === 'year') {
            periodPickups = periodPickups.filter(mp => Number(mp._date.slice(0, 4)) === pSelYear);
          }
          periodPickups.sort((a, b) => b._date.localeCompare(a._date));

          let periodCansPicked = 0;
          let periodGramsPicked = 0;
          periodPickups.forEach(mp => {
            const c = Number(mp.cans) || 1;
            const g = Number(mp.gramsPerCan) || 800;
            periodCansPicked += c;
            periodGramsPicked += c * g;
          });
          const periodKgPicked = (periodGramsPicked / 1000).toFixed(1).replace(/\.0$/, '');

          const allSortedPickups = milkPickups
            .filter(Boolean)
            .map(mp => ({ ...mp, _date: ensureEntryDate(mp) }))
            .sort((a, b) => b._date.localeCompare(a._date));
          const latestPickup = allSortedPickups[0] || null;
          const nextPickupDateStr = latestPickup && latestPickup.nextDate ? latestPickup.nextDate : '';
          let nextPickupDaysDiff = null;
          if (nextPickupDateStr && /^\d{4}-\d{2}-\d{2}$/.test(nextPickupDateStr)) {
            const [ny, nm, nd] = nextPickupDateStr.split('-').map(Number);
            nextPickupDaysDiff = Math.round((Date.UTC(ny, nm - 1, nd) - todayUtc) / 86400000);
          }

          // Historial de tarros abiertos
          const cSelYear = btCuidadosCanStatsDate.getFullYear();
          const cSelMonth = btCuidadosCanStatsDate.getMonth();
          const cSelMonthKey = formatDateKey(cSelYear, cSelMonth, 1).slice(0, 7);
          const canPeriodTitle = btCuidadosCanStatsMode === 'month'
            ? `${monthNames[cSelMonth]} ${cSelYear}`
            : String(cSelYear);

          let periodCans = formulaCans.filter(Boolean).map(c => ({
            ...c,
            _date: (c.openDate && /^\d{4}-\d{2}-\d{2}$/.test(c.openDate)) ? c.openDate : todayStr,
            _metrics: calcCanMetrics(c)
          }));
          if (btCuidadosCanStatsMode === 'month') {
            periodCans = periodCans.filter(c => c._date.slice(0, 7) === cSelMonthKey);
          } else if (btCuidadosCanStatsMode === 'year') {
            periodCans = periodCans.filter(c => Number(c._date.slice(0, 4)) === cSelYear);
          }
          periodCans.sort((a, b) => b._date.localeCompare(a._date));

          return `
            <div class="space-y-3">
              <!-- 1. TARJETA DE STOCK ACTUAL DE LECHE -->
              <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-amber-500/40 shadow-lg space-y-3">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h5 class="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <i class="fa-solid fa-boxes-stacked"></i> Stock Actual de Leche
                    </h5>
                    <p class="text-[11px] text-slate-400">Tarros sellados disponibles, tarro en uso y autonomía estimada</p>
                  </div>
                  <div class="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-xl border border-slate-700">
                    <span class="text-[11px] text-slate-400 font-bold mr-1">Ajustar sellados:</span>
                    <button type="button" data-bt-milk-stock-adj="-1" class="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-black text-xs flex items-center justify-center active:scale-95">−</button>
                    <span class="text-xs font-black text-slate-100 px-1.5">${sealedCansInStock}</span>
                    <button type="button" data-bt-milk-stock-adj="1" class="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-black text-xs flex items-center justify-center active:scale-95">+</button>
                  </div>
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border ${sealedCansInStock === 0 ? 'border-rose-500/40 bg-rose-950/20' : 'border-amber-500/30'}">
                    <span class="text-[11px] text-slate-400 font-semibold block">🥫 Tarros Sellados</span>
                    <strong class="text-base font-black ${sealedCansInStock === 0 ? 'text-rose-300' : 'text-amber-300'}">${sealedCansInStock} ${sealedCansInStock === 1 ? 'tarro' : 'tarros'}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-sky-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">🍼 Tarro en Uso</span>
                    <strong class="text-base font-black text-sky-300">${activeCan && activeCanMetrics ? `${100 - activeCanMetrics.pctUsed}% libre` : 'Ninguno'}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-emerald-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">⏳ Stock alcanza para</span>
                    <strong class="text-base font-black text-emerald-400">~${totalStockAutonomyDays} días</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-purple-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">⚖️ Leche Estimada</span>
                    <strong class="text-base font-black text-purple-300">${(estimatedStockGrams / 1000).toFixed(1).replace(/\.0$/, '')} kg</strong>
                  </div>
                </div>
              </div>

              <!-- 2. CONTADOR DEL TARRO DESDE LA FECHA QUE SE ABRIÓ HASTA CUÁNDO LE DURA -->
              <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-sky-500/40 shadow-lg space-y-3">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h5 class="text-xs font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                      <i class="fa-solid fa-jar"></i> Contador del Tarro de Leche
                    </h5>
                    <p class="text-[11px] text-slate-400">Control desde la fecha en que se abrió hasta cuándo le dura</p>
                  </div>
                  <button type="button" data-action="openBabyFormulaCanModal" data-arg="${escapeHtml(todayStr)}" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                    <i class="fa-solid fa-plus"></i> Abrir Tarro
                  </button>
                </div>

                ${activeCan && activeCanMetrics ? `
                  <div class="p-3.5 rounded-2xl bg-gradient-to-br from-sky-950/60 via-slate-900 to-slate-900 border border-sky-500/50 space-y-3">
                    <div class="flex items-start justify-between gap-2 flex-wrap">
                      <div class="flex items-center gap-2.5">
                        <span class="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-xl shrink-0">🥫</span>
                        <div>
                          <div class="flex items-center gap-1.5 flex-wrap">
                            <h6 class="text-sm font-black text-slate-100">${escapeHtml(activeCan.brand)}</h6>
                            <span class="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 border border-sky-500/40">${escapeHtml(activeCan.weightGrams || 800)} g</span>
                            <span class="text-[11px] font-black px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">ABIERTO</span>
                          </div>
                          <p class="text-[11px] text-slate-300 mt-0.5">Quedan aprox. <strong>${activeCanRemainingGrams} g</strong> disponibles en este tarro</p>
                        </div>
                      </div>
                      <button type="button" data-action="openBabyFormulaCanModal" data-args="${escapeHtml(JSON.stringify([activeCanMetrics.openIso, activeCan.id]))}" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1">
                        <i class="fa-solid fa-pen"></i> Editar
                      </button>
                    </div>

                    <div class="grid grid-cols-2 gap-2 text-xs">
                      <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                        <span class="text-[11px] text-slate-400 font-semibold block">📅 Fecha en que se abrió</span>
                        <strong class="text-xs font-black text-sky-300 capitalize block mt-0.5">${escapeHtml(formatHealthControlDate(activeCanMetrics.openIso, { day: 'numeric', month: 'short', year: 'numeric' }))}</strong>
                      </div>
                      <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                        <span class="text-[11px] text-slate-400 font-semibold block">🏁 Hasta cuándo le dura</span>
                        <strong class="text-xs font-black text-emerald-300 capitalize block mt-0.5">${escapeHtml(formatHealthControlDate(activeCanMetrics.endIso, { day: 'numeric', month: 'short', year: 'numeric' }))}</strong>
                      </div>
                    </div>

                    <div class="grid grid-cols-3 gap-2 text-center">
                      <div class="p-2.5 rounded-xl bg-slate-900/90 border border-sky-500/30">
                        <span class="text-[11px] text-slate-400 font-semibold block">⏱️ Lleva abierto</span>
                        <strong class="text-base font-black text-sky-300">${activeCanMetrics.elapsedDays} ${activeCanMetrics.elapsedDays === 1 ? 'día' : 'días'}</strong>
                      </div>
                      <div class="p-2.5 rounded-xl bg-slate-900/90 border ${activeCanMetrics.remainingDays <= 2 ? 'border-rose-500/50 bg-rose-950/20' : 'border-emerald-500/30'}">
                        <span class="text-[11px] text-slate-400 font-semibold block">⏳ Le quedan</span>
                        <strong class="text-base font-black ${activeCanMetrics.remainingDays < 0 ? 'text-rose-400' : (activeCanMetrics.remainingDays <= 2 ? 'text-amber-300' : 'text-emerald-400')}">
                          ${activeCanMetrics.remainingDays >= 0 ? `${activeCanMetrics.remainingDays} ${activeCanMetrics.remainingDays === 1 ? 'día' : 'días'}` : `+${Math.abs(activeCanMetrics.remainingDays)}d extra`}
                        </strong>
                      </div>
                      <div class="p-2.5 rounded-xl bg-slate-900/90 border border-purple-500/30">
                        <span class="text-[11px] text-slate-400 font-semibold block">📊 Duración total</span>
                        <strong class="text-base font-black text-purple-300">${activeCanMetrics.expectedDays} días</strong>
                      </div>
                    </div>

                    <div class="space-y-1">
                      <div class="flex justify-between text-[11px] font-bold">
                        <span class="text-slate-300">Consumo del tarro actual</span>
                        <span class="${activeCanMetrics.pctUsed >= 85 ? 'text-amber-300' : 'text-sky-300'}">${activeCanMetrics.pctUsed}% consumido (${Math.max(0, 100 - activeCanMetrics.pctUsed)}% restante)</span>
                      </div>
                      <div class="h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                        <div class="h-full transition-all duration-300 ${activeCanMetrics.pctUsed >= 90 ? 'bg-gradient-to-r from-amber-500 to-rose-500' : 'bg-gradient-to-r from-sky-500 to-emerald-400'}" style="width:${activeCanMetrics.pctUsed}%"></div>
                      </div>
                    </div>

                    ${activeCan.notes ? `<p class="text-[11px] text-slate-300 italic bg-slate-950/50 p-2 rounded-lg border border-slate-800">"${escapeHtml(activeCan.notes)}"</p>` : ''}

                    <div class="grid grid-cols-2 gap-2 pt-1">
                      <button type="button" data-bt-finish-can="${escapeHtml(activeCan.id)}" class="py-2 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all">
                        <i class="fa-solid fa-flag-checkered"></i> Se acabó hoy
                      </button>
                      <button type="button" data-action="openBabyFormulaCanModal" data-arg="${escapeHtml(todayStr)}" class="py-2 px-3 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow active:scale-95 transition-all">
                        <i class="fa-solid fa-plus"></i> Abrir otro tarro
                      </button>
                    </div>
                  </div>
                ` : `
                  <div class="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 text-center space-y-2">
                    <span class="text-2xl block">🥫</span>
                    <p class="text-xs font-bold text-slate-200">No hay ningún tarro abierto en este momento</p>
                    <p class="text-[11px] text-slate-400">Registra cuando abras un tarro para activar el contador de días desde su apertura hasta que se termine.</p>
                    <button type="button" data-action="openBabyFormulaCanModal" data-arg="${escapeHtml(todayStr)}" class="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow active:scale-95">
                      <i class="fa-solid fa-jar"></i> Iniciar Contador de Tarro
                    </button>
                  </div>
                `}

                ${formulaCans.length > 0 ? `
                  <div class="pt-2 border-t border-slate-800 space-y-2">
                    <div class="flex items-center justify-between flex-wrap gap-1">
                      <span class="text-[11px] font-black uppercase tracking-wider text-slate-400">Historial de Tarros Abiertos (${periodCans.length}/${formulaCans.length})</span>
                      <span class="text-[11px] text-slate-400">Promedio: <strong class="text-sky-300">${avgCanDurationDays} días/tarro</strong></span>
                    </div>

                    <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                      <button type="button" data-bt-can-mode="month" class="flex-1 py-1 rounded-lg font-bold transition-all ${btCuidadosCanStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                      <button type="button" data-bt-can-mode="year" class="flex-1 py-1 rounded-lg font-bold transition-all ${btCuidadosCanStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                      <button type="button" data-bt-can-mode="history" class="flex-1 py-1 rounded-lg font-bold transition-all ${btCuidadosCanStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                    </div>

                    ${btCuidadosCanStatsMode !== 'history' ? `
                      <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1">
                        <button type="button" data-bt-can-period-delta="-1" class="min-h-7 min-w-7 text-sky-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                        <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(canPeriodTitle)}</h4>
                        <button type="button" data-bt-can-period-delta="1" class="min-h-7 min-w-7 text-sky-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                      </div>
                    ` : ''}

                    ${periodCans.length > 0 ? `
                      <div class="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        ${periodCans.map(c => {
                          const m = c._metrics;
                          const isAct = c.status === 'active';
                          return `
                            <div class="p-2.5 rounded-xl bg-slate-900 border ${isAct ? 'border-sky-500/40' : 'border-slate-800'} flex items-center justify-between gap-2 text-xs">
                              <div class="min-w-0 flex-1">
                                <div class="flex items-center gap-1.5 flex-wrap">
                                  <span class="font-bold text-slate-100">${escapeHtml(c.brand)} (${escapeHtml(c.weightGrams || 800)}g)</span>
                                  ${isAct
                                    ? `<span class="text-[11px] px-1.5 py-0.2 rounded font-black bg-sky-500/20 text-sky-300 border border-sky-500/40">En uso · Día ${m.elapsedDays}/${m.expectedDays}</span>`
                                    : `<span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Duró ${m.lastedDays} ${m.lastedDays === 1 ? 'día' : 'días'}</span>`
                                  }
                                </div>
                                <p class="text-[11px] text-slate-400 mt-0.5 capitalize">
                                  📅 Abierto: ${escapeHtml(formatHealthControlDate(m.openIso, { day: 'numeric', month: 'short', year: 'numeric' }))}
                                  · 🏁 ${isAct ? `Dura hasta: ${escapeHtml(formatHealthControlDate(m.endIso, { day: 'numeric', month: 'short', year: 'numeric' }))}` : `Terminó: ${escapeHtml(formatHealthControlDate(m.finIso || m.endIso, { day: 'numeric', month: 'short', year: 'numeric' }))}`}
                                </p>
                              </div>
                              <div class="flex items-center gap-1 shrink-0">
                                <button type="button" data-action="openBabyFormulaCanModal" data-args="${escapeHtml(JSON.stringify([m.openIso, c.id]))}" class="p-1.5 text-slate-400 hover:text-sky-300"><i class="fa-solid fa-pen"></i></button>
                                <button type="button" data-bt-del-can="${escapeHtml(c.id)}" class="p-1.5 text-slate-500 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button>
                              </div>
                            </div>
                          `;
                        }).join('')}
                      </div>
                    ` : '<p class="text-center py-3 text-slate-500 text-xs italic">No hay tarros abiertos en este periodo.</p>'}
                  </div>
                ` : ''}
              </div>

              <!-- 3. FECHA DE RETIRO DE LECHE CON HISTORIAL DE MES, AÑO E HISTÓRICO -->
              <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-amber-500/40 shadow-lg space-y-3">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h5 class="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <i class="fa-solid fa-box-open"></i> Fecha de Retiro de Leche e Historial
                    </h5>
                    <p class="text-[11px] text-slate-400">Control de fechas de retiro y estadísticas por mes, año e histórico</p>
                  </div>
                  <button type="button" data-action="openBabyMilkPickupModal" data-arg="${escapeHtml(activeDayKey)}" class="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                    <i class="fa-solid fa-plus"></i> Registrar Retiro
                  </button>
                </div>

                ${latestPickup ? `
                  <div class="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/40 flex items-center justify-between gap-2 flex-wrap text-xs">
                    <div>
                      <span class="text-[11px] text-amber-300 font-bold block">Último retiro: ${escapeHtml(formatHealthControlDate(latestPickup._date, { day: 'numeric', month: 'short', year: 'numeric' }))} (${escapeHtml(latestPickup.cans)} tarros)</span>
                      ${nextPickupDateStr ? `
                        <span class="text-[11px] text-emerald-300 font-black block mt-0.5 capitalize">
                          ⏭️ Próximo retiro: ${escapeHtml(formatHealthControlDate(nextPickupDateStr, { day: 'numeric', month: 'short', year: 'numeric' }))}
                          ${nextPickupDaysDiff !== null ? `(${nextPickupDaysDiff === 0 ? '¡Es hoy!' : (nextPickupDaysDiff > 0 ? `faltan ${nextPickupDaysDiff} días` : `hace ${Math.abs(nextPickupDaysDiff)} días`)})` : ''}
                        </span>
                      ` : ''}
                    </div>
                  </div>
                ` : ''}

                <!-- Selector Mes / Año / Histórico -->
                <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                  <button type="button" data-bt-pickup-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosPickupStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                  <button type="button" data-bt-pickup-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosPickupStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                  <button type="button" data-bt-pickup-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosPickupStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                </div>

                ${btCuidadosPickupStatsMode !== 'history' ? `
                  <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                    <button type="button" data-bt-pickup-period-delta="-1" class="min-h-8 min-w-8 text-amber-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                    <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(pickupPeriodTitle)}</h4>
                    <button type="button" data-bt-pickup-period-delta="1" class="min-h-8 min-w-8 text-amber-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                  </div>
                ` : ''}

                <!-- KPIs del periodo -->
                <div class="grid grid-cols-3 gap-2 text-center">
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">📦 Retiros</span>
                    <strong class="text-sm font-black text-amber-300">${periodPickups.length}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-sky-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">🥫 Tarros Retirados</span>
                    <strong class="text-sm font-black text-sky-300">${periodCansPicked}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-emerald-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">⚖️ Total Leche</span>
                    <strong class="text-sm font-black text-emerald-300">${periodKgPicked} kg <span class="text-[11px] font-normal text-slate-400">(${periodGramsPicked}g)</span></strong>
                  </div>
                </div>

                <div class="space-y-2">
                  ${periodPickups.length > 0 ? periodPickups.map(mp => {
                    const c = Number(mp.cans) || 1;
                    const g = Number(mp.gramsPerCan) || 800;
                    return `
                      <div class="p-3 rounded-xl bg-slate-900 border border-amber-500/30 flex items-center justify-between gap-2.5 text-xs">
                        <div class="flex items-start gap-2.5 min-w-0 flex-1">
                          <span class="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center text-sm shrink-0">📦</span>
                          <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                              <span class="font-extrabold text-slate-100">${escapeHtml(mp.brand || 'Leche / Fórmula')}</span>
                              <span class="text-[11px] px-2 py-0.5 rounded-md font-black bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                🥫 +${c} ${c === 1 ? 'tarro' : 'tarros'} (${g}g c/u)
                              </span>
                            </div>
                            <p class="text-[11px] text-amber-200 font-semibold mt-1 capitalize">
                              📅 Retirado el: ${escapeHtml(formatHealthControlDate(mp._date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}
                            </p>
                            ${mp.nextDate ? `
                              <p class="text-[11px] text-emerald-300 font-semibold mt-0.5 capitalize">
                                ⏭️ Próximo retiro: ${escapeHtml(formatHealthControlDate(mp.nextDate, { day: 'numeric', month: 'short', year: 'numeric' }))}
                              </p>
                            ` : ''}
                            ${mp.place ? `<p class="text-[11px] text-slate-300 mt-0.5">🏥 Lugar: ${escapeHtml(mp.place)}</p>` : ''}
                            ${mp.notes ? `<p class="text-[11px] text-slate-400 italic mt-0.5">"${escapeHtml(mp.notes)}"</p>` : ''}
                          </div>
                        </div>
                        <div class="flex flex-col items-center gap-1 shrink-0">
                          <button type="button" data-action="openBabyMilkPickupModal" data-args="${escapeHtml(JSON.stringify([mp._date, mp.id]))}" class="p-1.5 text-slate-400 hover:text-amber-300 rounded" title="Editar retiro">
                            <i class="fa-solid fa-pen"></i>
                          </button>
                          <button type="button" data-bt-del-milkpickup="${escapeHtml(mp.id)}" class="p-1.5 text-slate-500 hover:text-red-400 rounded" title="Eliminar retiro">
                            <i class="fa-solid fa-trash-can"></i>
                          </button>
                        </div>
                      </div>
                    `;
                  }).join('') : `
                    <div class="text-center py-5 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1">
                      <span class="text-2xl block">📦</span>
                      <p class="text-xs text-slate-400">No hay retiros de leche registrados en este periodo.</p>
                    </div>
                  `}
                </div>
              </div>
            </div>
          `;
        };

        // Sub-panel 2: CONTROL Y ESTADÍSTICAS DE PAÑALES (Con Stock y Control Integrado)
        const renderPanalesInventoryPanel = () => {
          const dSelYear = btInvDiaperStatsDate.getFullYear();
          const dSelMonth = btInvDiaperStatsDate.getMonth();
          const dSelMonthKey = formatDateKey(dSelYear, dSelMonth, 1).slice(0, 7);
          const diaperInvPeriodTitle = btInvDiaperStatsMode === 'month'
            ? `${monthNames[dSelMonth]} ${dSelYear}`
            : String(dSelYear);

          let periodPurchases = diaperPurchases.filter(Boolean).map(p => ({ ...p, _date: ensureEntryDate(p) }));
          let periodUsed = diaperEntries.filter(Boolean).map(d => ({ ...d, _date: ensureEntryDate(d) }));

          if (btInvDiaperStatsMode === 'month') {
            periodPurchases = periodPurchases.filter(p => p._date.slice(0, 7) === dSelMonthKey);
            periodUsed = periodUsed.filter(d => d._date.slice(0, 7) === dSelMonthKey);
          } else if (btInvDiaperStatsMode === 'year') {
            periodPurchases = periodPurchases.filter(p => Number(p._date.slice(0, 4)) === dSelYear);
            periodUsed = periodUsed.filter(d => Number(d._date.slice(0, 4)) === dSelYear);
          }
          periodPurchases.sort((a, b) => b._date.localeCompare(a._date));

          let periodAddedUnits = 0;
          let periodPacksCount = 0;
          periodPurchases.forEach(p => {
            const packs = Number(p.packs) || 1;
            const units = Number(p.quantity) || (packs * (Number(p.unitsPerPack) || 40));
            periodPacksCount += packs;
            periodAddedUnits += units;
          });

          const periodWet = periodUsed.filter(d => d.type === 'Mojado').length;
          const periodDirty = periodUsed.filter(d => d.type === 'Sucio').length;
          const periodBoth = periodUsed.filter(d => d.type === 'Ambos').length;

          return `
            <div class="space-y-3">
              ${btDiaperStockBlockHtml(btState, { currentDiaperStock, diaperDaysAutonomy, effectiveDailyRate, estimatedDepletionDateStr, todayStr, activeDayKey })}

              <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-teal-500/40 shadow-lg space-y-3">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h5 class="text-xs font-black uppercase tracking-wider text-teal-300 flex items-center gap-1.5">
                      <i class="fa-solid fa-chart-column"></i> Historial de Ingresos y Consumo de Pañales
                    </h5>
                    <p class="text-[11px] text-slate-400">Paquetes comprados y pañales utilizados por mes, año e histórico</p>
                  </div>
                </div>

                <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                  <button type="button" data-bt-inv-diaper-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btInvDiaperStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                  <button type="button" data-bt-inv-diaper-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btInvDiaperStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                  <button type="button" data-bt-inv-diaper-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btInvDiaperStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                </div>

                ${btInvDiaperStatsMode !== 'history' ? `
                  <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                    <button type="button" data-bt-inv-diaper-delta="-1" class="min-h-8 min-w-8 text-teal-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                    <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(diaperInvPeriodTitle)}</h4>
                    <button type="button" data-bt-inv-diaper-delta="1" class="min-h-8 min-w-8 text-teal-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                  </div>
                ` : ''}

                <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-emerald-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">📦 Ingresados</span>
                    <strong class="text-sm font-black text-emerald-300">+${periodAddedUnits} u. <span class="text-[11px] text-slate-400 font-normal">(${periodPacksCount} paq.)</span></strong>
                  </div>
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-teal-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">🚼 Usados</span>
                    <strong class="text-sm font-black text-teal-300">${periodUsed.length}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-sky-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">💧 Mojados</span>
                    <strong class="text-sm font-black text-sky-300">${periodWet}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-amber-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">💩 Sucios</span>
                    <strong class="text-sm font-black text-amber-300">${periodDirty}</strong>
                  </div>
                  <div class="col-span-2 sm:col-span-1 bg-slate-900/90 p-2 rounded-xl border border-purple-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">✨ Ambos</span>
                    <strong class="text-sm font-black text-purple-300">${periodBoth}</strong>
                  </div>
                </div>

                ${btDiaperSummaryHtml(btState, periodUsed, periodPurchases)}

                ${periodPurchases.length > 0 ? `
                  <div class="space-y-1.5 pt-1">
                    <h6 class="text-[11px] font-black uppercase tracking-wider text-teal-300">📦 Paquetes Ingresados en este Periodo (${periodPurchases.length})</h6>
                    ${periodPurchases.map(p => {
                      const packs = Number(p.packs) || 1;
                      const units = Number(p.quantity) || (packs * (Number(p.unitsPerPack) || 40));
                      return `
                        <div class="p-2.5 rounded-xl bg-slate-900 border border-teal-500/30 flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center text-sm shrink-0">📦</span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100">${escapeHtml(p.brand || 'Pañales')}</span>
                                <span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">Talla ${escapeHtml(p.size || 'M')}</span>
                                <span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">+${units} u. (${packs} paq.)</span>
                              </div>
                              <p class="text-[11px] text-slate-400 mt-0.5 capitalize">📅 ${escapeHtml(formatHealthControlDate(p._date))}${p.notes ? ` · ${escapeHtml(p.notes)}` : ''}</p>
                            </div>
                          </div>
                          <div class="flex items-center gap-1 shrink-0">
                            <button type="button" data-action="openBabyDiaperPurchaseModal" data-args="${escapeHtml(JSON.stringify([p._date, p.id]))}" class="p-1.5 text-slate-400 hover:text-teal-300"><i class="fa-solid fa-pen"></i></button>
                            <button type="button" data-bt-del-diaperpurchase="${escapeHtml(p.id)}" class="p-1.5 text-slate-500 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                ` : '<p class="text-center py-3 text-slate-500 text-xs italic">No hay paquetes de pañales registrados en este periodo.</p>'}
              </div>
            </div>
          `;
        };

        if (opts && opts.milkOnly) {
          container.innerHTML = renderLecheInventoryPanel();
          return;
        }
        container.innerHTML = `
          <!-- Selector superior del módulo INVENTARIO: Leche vs Pañales -->
          <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 shadow-lg space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h4 class="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
                  <i class="fa-solid fa-box-open text-amber-400"></i>
                  <span>Inventario y Stock del Bebé</span>
                </h4>
                <p class="text-[11px] text-slate-400">Control de stock de leche (retiros y duración del tarro) y stock de pañales</p>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <button type="button" data-bt-inv-tab="leche" class="py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${btInventarioSubTab === 'leche' ? 'bg-amber-600 text-white shadow-md ring-1 ring-amber-400/50' : 'bg-amber-600/15 hover:bg-amber-600/25 text-amber-300 border border-amber-500/30'}">
                <span>🍼 Leche (${sealedCansInStock} sellados${activeCan ? ' + 1 abierto' : ''})</span>
              </button>
              <button type="button" data-bt-inv-tab="panales" class="py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${btInventarioSubTab === 'panales' ? 'bg-teal-600 text-white shadow-md ring-1 ring-teal-400/50' : 'bg-teal-600/15 hover:bg-teal-600/25 text-teal-300 border border-teal-500/30'}">
                <span>🚼 Pañales (${currentDiaperStock} disp.)</span>
              </button>
            </div>
          </div>

          ${btInventarioSubTab === 'leche' ? renderLecheInventoryPanel() : renderPanalesInventoryPanel()}
        `;
  };
})();
