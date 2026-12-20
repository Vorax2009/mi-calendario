// Pestaña Cuidados de Seguimiento del Bebé (dividida de js/02-baby-tracker.js)
(function () {
  window._otBtTabs = window._otBtTabs || {};
  window._otBtTabs.renderBtCuidados = function (container, ctx) {
    const {
      btCuidadosDiaperStatsDate, btCuidadosDiaperStatsMode, btCuidadosDiaperSubTab,
      btCuidadosFeedStatsDate, btCuidadosFeedStatsMode, btCuidadosFeedSubTab,
      btCuidadosSleepStatsDate, btCuidadosSleepStatsMode, btCuidadosSleepSubTab,
      btCuidadosSubTab, ensureEntryDate, fmtBtTime, getBtDevStats,
      getCurrentBaby, getTodayDateKey, updateBtSleepTimerDisplay
    } = ctx;
    let btSelectedDateKey = ctx.btSelectedDateKey;
        const btState = getCurrentBaby();
        const dev = getBtDevStats(btState);
        const todayStr = getTodayDateKey();
        if (typeof ctx.setBtSelectedDateKey === "function") ctx.setBtSelectedDateKey(todayStr);
        const activeDayKey = todayStr;

        const feedEntries = Array.isArray(btState.feeding && btState.feeding.entries) ? btState.feeding.entries : [];
        const diaperEntries = Array.isArray(btState.diapers && btState.diapers.entries) ? btState.diapers.entries : [];
        const sleepEntries = Array.isArray(btState.sleep && btState.sleep.entries) ? btState.sleep.entries : [];
        const milestonesList = Array.isArray(btState.development && btState.development.milestones)
          ? btState.development.milestones
          : [];

        // Sub-vista 1: COMIDA / ALIMENTACIÓN
        const renderComidaPanel = () => {
          const todayFeed = feedEntries
            .filter(f => f && ensureEntryDate(f) === activeDayKey)
            .slice()
            .sort((a, b) => String(b.time || '00:00').localeCompare(String(a.time || '00:00')));

          let todayMilk = 0, todayWater = 0, todaySolids = 0;
          todayFeed.forEach(f => {
            if (f.kind === 'milk') todayMilk += Number(f.amountMl) || 0;
            else if (f.kind === 'water') todayWater += Number(f.amountMl) || 0;
            else if (f.kind === 'solid') todaySolids += 1;
          });
          const milkGoal = (btState.feeding && btState.feeding.milkGoalMl) || 600;
          const milkPct = Math.min(100, Math.round((todayMilk / milkGoal) * 100));

          const selYear = btCuidadosFeedStatsDate.getFullYear();
          const selMonth = btCuidadosFeedStatsDate.getMonth();
          const selMonthKey = formatDateKey(selYear, selMonth, 1).slice(0, 7);
          const periodTitle = btCuidadosFeedStatsMode === 'month'
            ? `${monthNames[selMonth]} ${selYear}`
            : String(selYear);

          let periodFeed = feedEntries.filter(Boolean).map(f => ({ ...f, _date: ensureEntryDate(f) }));
          if (btCuidadosFeedStatsMode === 'month') {
            periodFeed = periodFeed.filter(f => f._date.slice(0, 7) === selMonthKey);
          } else if (btCuidadosFeedStatsMode === 'year') {
            periodFeed = periodFeed.filter(f => Number(f._date.slice(0, 4)) === selYear);
          }
          periodFeed.sort((a, b) => `${b._date} ${b.time || '00:00'}`.localeCompare(`${a._date} ${a.time || '00:00'}`));

          let pMilk = 0, pWater = 0, pSolids = 0;
          periodFeed.forEach(f => {
            if (f.kind === 'milk') pMilk += Number(f.amountMl) || 0;
            else if (f.kind === 'water') pWater += Number(f.amountMl) || 0;
            else if (f.kind === 'solid') pSolids += 1;
          });

          const activeFeedTab = (btCuidadosFeedSubTab === 'stats' || btCuidadosFeedSubTab === 'stock') ? btCuidadosFeedSubTab : 'today';
          let milkStockHtml = '';
          if (activeFeedTab === 'stock') {
            const milkTmp = document.createElement('div');
            renderBtInventario(milkTmp, { milkOnly: true });
            milkStockHtml = milkTmp.innerHTML;
          }

          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-amber-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-bottle-droplet"></i> Alimentación y Tomas del Bebé
                  </h5>
                  <p class="text-[11px] text-slate-400">Tomas del día, comidas sólidas y estadísticas por mes, año e histórico</p>
                </div>
                <div class="flex items-center gap-1.5">
                  <button type="button" data-action="openBabyFeedingModal" data-arg="${escapeHtml(activeDayKey)}" class="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                    <i class="fa-solid fa-plus"></i> Nueva Comida
                  </button>
                </div>
              </div>

              <!-- Sub-pestañas: Hoy vs Historial y Estadísticas -->
              <div class="flex items-stretch bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs gap-1">
                <button type="button" data-bt-feed-subtab="today" class="flex-1 py-1.5 px-1.5 rounded-lg font-bold transition-all flex items-center justify-center leading-tight ${activeFeedTab === 'today' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Hoy (${todayFeed.length})
                </button>
                <button type="button" data-bt-feed-subtab="stock" class="flex-1 py-1.5 px-1.5 rounded-lg font-bold transition-all flex items-center justify-center leading-tight ${activeFeedTab === 'stock' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  📦 Stock
                </button>
                <button type="button" data-bt-feed-subtab="stats" class="flex-1 py-1.5 px-1.5 rounded-lg font-bold transition-all flex items-center justify-center leading-tight ${activeFeedTab === 'stats' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Historial (${feedEntries.length})
                </button>
              </div>

              ${activeFeedTab === 'today' ? `
                <div class="space-y-3">
                  <!-- Botones rápidos de toma -->
                  <div class="space-y-1.5">
                    <div class="grid grid-cols-3 gap-1.5">
                      <button type="button" data-bt-quick-feed="milk" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-sky-300 border border-slate-700 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95">🍼 +120 ml Leche</button>
                      <button type="button" data-bt-quick-feed="solid" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95">🍎 +Comida Sólida</button>
                      <button type="button" data-bt-quick-feed="water" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-teal-300 border border-slate-700 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95">💧 +50 ml Agua</button>
                    </div>
                    <div class="grid grid-cols-2 gap-1.5">
                      <button type="button" data-bt-quick-feed="breast_left" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-pink-300 border border-pink-500/35 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95">🤱 Pecho Izq</button>
                      <button type="button" data-bt-quick-feed="breast_right" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-pink-300 border border-pink-500/35 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95">🤱 Pecho Der</button>
                    </div>
                  </div>

                  <!-- KPIs de Hoy -->
                  <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-sky-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🍼 Leche Hoy</span>
                      <strong class="text-sm font-black text-sky-300">${todayMilk} ml <span class="text-[11px] text-slate-400 font-normal">(${milkPct}%)</span></strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🍎 Sólidos Hoy</span>
                      <strong class="text-sm font-black text-amber-300">${todaySolids} ${todaySolids === 1 ? 'porción' : 'porciones'}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-teal-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">💧 Agua Hoy</span>
                      <strong class="text-sm font-black text-teal-300">${todayWater} ml</strong>
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    ${todayFeed.length > 0 ? todayFeed.map(f => {
                      const icon = f.kind === 'milk' ? '🍼' : (f.kind === 'water' ? '💧' : '🍎');
                      const amountBadge = f.amountMl > 0 ? `${f.amountMl} ml` : 'Porción sólida';
                      return `
                        <div class="p-2.5 rounded-xl bg-slate-900 border border-amber-900/40 flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center text-sm shrink-0">${icon}</span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100 truncate">${escapeHtml(f.label || 'Alimentación')}</span>
                                <span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">${escapeHtml(amountBadge)}</span>
                              </div>
                              <p class="text-[11px] text-slate-400 mt-0.5">🕒 ${escapeHtml(fmtBtTime(f.time || '12:00'))} · 📅 ${escapeHtml(activeDayKey)}</p>
                            </div>
                          </div>
                          <button type="button" data-bt-del-feed="${escapeHtml(f.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                      `;
                    }).join('') : `
                      <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1">
                        <span class="text-2xl block">🍼</span>
                        <p class="text-xs text-slate-400">No hay registros de comida para esta fecha (${escapeHtml(activeDayKey)}).</p>
                      </div>
                    `}
                  </div>
                </div>
              ` : (activeFeedTab === 'stock' ? `
                ${milkStockHtml}
              ` : `
                <div class="space-y-3">
                  <!-- Selector Mes / Año / Histórico -->
                  <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                    <button type="button" data-bt-feed-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosFeedStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                    <button type="button" data-bt-feed-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosFeedStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                    <button type="button" data-bt-feed-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosFeedStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                  </div>

                  ${btCuidadosFeedStatsMode !== 'history' ? `
                    <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                      <button type="button" data-bt-feed-period-delta="-1" class="min-h-8 min-w-8 text-amber-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                      <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(periodTitle)}</h4>
                      <button type="button" data-bt-feed-period-delta="1" class="min-h-8 min-w-8 text-amber-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                    </div>
                  ` : ''}

                  <!-- KPIs del periodo -->
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🍼 Total Tomas</span>
                      <strong class="text-sm font-black text-amber-300">${periodFeed.length}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-sky-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🍼 Total Leche</span>
                      <strong class="text-sm font-black text-sky-300">${pMilk} ml</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-emerald-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🍎 Sólidos</span>
                      <strong class="text-sm font-black text-emerald-300">${pSolids}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-teal-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">💧 Total Agua</span>
                      <strong class="text-sm font-black text-teal-300">${pWater} ml</strong>
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    ${periodFeed.length > 0 ? periodFeed.map(f => {
                      const icon = f.kind === 'milk' ? '🍼' : (f.kind === 'water' ? '💧' : '🍎');
                      const amountBadge = f.amountMl > 0 ? `${f.amountMl} ml` : 'Porción sólida';
                      return `
                        <div class="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center text-sm shrink-0">${icon}</span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100 truncate">${escapeHtml(f.label || 'Alimentación')}</span>
                                <span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">${escapeHtml(amountBadge)}</span>
                              </div>
                              <p class="text-[11px] text-slate-400 mt-0.5 capitalize">📅 ${escapeHtml(formatHealthControlDate(f._date))} · 🕒 ${escapeHtml(fmtBtTime(f.time || '12:00'))}</p>
                            </div>
                          </div>
                          <button type="button" data-bt-del-feed="${escapeHtml(f.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                      `;
                    }).join('') : '<p class="text-center py-4 text-slate-500 text-xs italic">No hay registros de comida en este periodo.</p>'}
                  </div>
                </div>
              `)}
            </div>
          `;
        };

        // Sub-vista 2: PAÑALES (Incorpora Stock y Control de Pañales + Cambios del Día + Estadísticas Mes/Año/Histórico)
        const renderPanalPanel = () => {
          const diaperPurchases = Array.isArray(btState.diapers && btState.diapers.purchases) ? btState.diapers.purchases : [];
          const diaperAdj = Number(btState.diapers && btState.diapers.stockAdjustment) || 0;

          let totalDiapersPurchasedAll = 0;
          diaperPurchases.forEach(p => {
            if (!p) return;
            totalDiapersPurchasedAll += Number(p.quantity) || ((Number(p.packs) || 1) * (Number(p.unitsPerPack) || 40));
          });
          const totalDiapersUsedAll = diaperEntries.length;
          const currentDiaperStock = Math.max(0, totalDiapersPurchasedAll - totalDiapersUsedAll + diaperAdj);

          const uniqueDiaperDays = new Set(diaperEntries.map(d => ensureEntryDate(d))).size;
          const avgDailyDiapers = uniqueDiaperDays > 0
            ? Math.round((totalDiapersUsedAll / uniqueDiaperDays) * 10) / 10
            : 6;
          const effectiveDailyRate = avgDailyDiapers > 0 ? avgDailyDiapers : 6;
          const diaperDaysAutonomy = currentDiaperStock > 0 ? Math.floor(currentDiaperStock / effectiveDailyRate) : 0;

          const [tY, tM, tD] = todayStr.split('-').map(Number);
          let estimatedDepletionDateStr = '';
          if (currentDiaperStock > 0) {
            const depDate = new Date(tY, tM - 1, tD);
            depDate.setDate(depDate.getDate() + diaperDaysAutonomy);
            estimatedDepletionDateStr = formatDateKey(depDate.getFullYear(), depDate.getMonth(), depDate.getDate());
          }

          const todayDiapers = diaperEntries
            .filter(d => d && ensureEntryDate(d) === activeDayKey)
            .slice()
            .sort((a, b) => String(b.time || '00:00').localeCompare(String(a.time || '00:00')));

          const todayWet = todayDiapers.filter(d => d.type === 'Mojado').length;
          const todayDirty = todayDiapers.filter(d => d.type === 'Sucio').length;
          const todayBoth = todayDiapers.filter(d => d.type === 'Ambos').length;

          const selYear = btCuidadosDiaperStatsDate.getFullYear();
          const selMonth = btCuidadosDiaperStatsDate.getMonth();
          const selMonthKey = formatDateKey(selYear, selMonth, 1).slice(0, 7);
          const periodTitle = btCuidadosDiaperStatsMode === 'month'
            ? `${monthNames[selMonth]} ${selYear}`
            : String(selYear);

          let periodDiapers = diaperEntries.filter(Boolean).map(d => ({ ...d, _date: ensureEntryDate(d) }));
          let periodPurchases = diaperPurchases.filter(Boolean).map(p => ({ ...p, _date: ensureEntryDate(p) }));
          if (btCuidadosDiaperStatsMode === 'month') {
            periodDiapers = periodDiapers.filter(d => d._date.slice(0, 7) === selMonthKey);
            periodPurchases = periodPurchases.filter(p => p._date.slice(0, 7) === selMonthKey);
          } else if (btCuidadosDiaperStatsMode === 'year') {
            periodDiapers = periodDiapers.filter(d => Number(d._date.slice(0, 4)) === selYear);
            periodPurchases = periodPurchases.filter(p => Number(p._date.slice(0, 4)) === selYear);
          }
          periodDiapers.sort((a, b) => `${b._date} ${b.time || '00:00'}`.localeCompare(`${a._date} ${a.time || '00:00'}`));
          periodPurchases.sort((a, b) => b._date.localeCompare(a._date));

          let periodAddedUnits = 0;
          let periodPacksCount = 0;
          periodPurchases.forEach(p => {
            const packs = Number(p.packs) || 1;
            const units = Number(p.quantity) || (packs * (Number(p.unitsPerPack) || 40));
            periodPacksCount += packs;
            periodAddedUnits += units;
          });

          const pWet = periodDiapers.filter(d => d.type === 'Mojado').length;
          const pDirty = periodDiapers.filter(d => d.type === 'Sucio').length;
          const pBoth = periodDiapers.filter(d => d.type === 'Ambos').length;

          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-teal-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-teal-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-baby-symbol"></i> Control y Estadísticas de Pañales
                  </h5>
                  <p class="text-[11px] text-slate-400">Stock, cambios del día y estadísticas por mes, año e histórico</p>
                </div>
                <div class="flex items-center gap-1.5 flex-wrap">
                  <button type="button" data-action="openBabyDiaperModal" data-arg="${escapeHtml(activeDayKey)}" class="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                    <i class="fa-solid fa-plus"></i> Nuevo Pañal
                  </button>
                </div>
              </div>

              <!-- Sub-pestañas: Hoy vs Historial y Estadísticas -->
              <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                <button type="button" data-bt-diaper-subtab="today" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperSubTab === 'today' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Hoy (${todayDiapers.length})
                </button>
                <button type="button" data-bt-diaper-subtab="stock" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperSubTab === 'stock' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  📦 Stock
                </button>
                <button type="button" data-bt-diaper-subtab="stats" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperSubTab === 'stats' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Historial y Estadísticas (${diaperEntries.length})
                </button>
              </div>

              ${btCuidadosDiaperSubTab === 'today' ? `
                <div class="space-y-3">
                  <!-- Pañal en uso (descuenta del stock específico) -->
                  <div class="bg-slate-900/80 p-2.5 rounded-xl border border-teal-500/30 space-y-1">
                    <label class="text-[11px] font-bold text-teal-300 block">🚼 Pañal en uso (se descuenta de este stock)</label>
                    ${btDiaperGroups(btState).groups.length > 0 ? `
                      <select data-bt-diaper-active class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-teal-400" aria-label="Pañal en uso">
                        ${btDiaperOptionsHtml(btState, btDiaperDefaultKey(btState))}
                      </select>
                    ` : `<p class="text-[11px] text-slate-400">Agrega un paquete en la pestaña Stock (nombre y talla) para elegir qué pañal se usa.</p>`}
                  </div>

                  <!-- Botones rápidos de pañal -->
                  <div class="grid grid-cols-3 gap-1.5">
                    <button type="button" data-bt-quick-diaper="Mojado" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-sky-300 border border-slate-700 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95">💧 +Pipí (Mojado)</button>
                    <button type="button" data-bt-quick-diaper="Sucio" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95">💩 +Popó (Sucio)</button>
                    <button type="button" data-bt-quick-diaper="Ambos" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-purple-300 border border-slate-700 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95">✨ +Ambos</button>
                  </div>

                  <!-- KPIs de Hoy -->
                  <div class="grid grid-cols-4 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-teal-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🚼 Total Hoy</span>
                      <strong class="text-sm font-black text-teal-300">${todayDiapers.length}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-sky-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">💧 Mojados</span>
                      <strong class="text-sm font-black text-sky-300">${todayWet}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-amber-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">💩 Sucios</span>
                      <strong class="text-sm font-black text-amber-300">${todayDirty}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-purple-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">✨ Ambos</span>
                      <strong class="text-sm font-black text-purple-300">${todayBoth}</strong>
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    ${todayDiapers.length > 0 ? todayDiapers.map(dp => `
                      <div class="p-2.5 rounded-xl bg-slate-900 border border-teal-900/40 flex items-center justify-between gap-2 text-xs">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                          <span class="w-7 h-7 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center text-sm shrink-0">${escapeHtml(dp.icon || '🚼')}</span>
                          <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                              <span class="font-bold text-slate-100">Pañal ${escapeHtml(dp.type)}</span>
                              ${btDiaperEntryChipHtml(dp) || '<span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">Pañal</span>'}
                            </div>
                            <p class="text-[11px] text-slate-400 mt-0.5">🕒 ${escapeHtml(fmtBtTime(dp.time || '12:00'))}${dp.note ? ` · ${escapeHtml(dp.note)}` : ''}</p>
                          </div>
                        </div>
                        <button type="button" data-bt-del-diaper="${escapeHtml(dp.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                      </div>
                    `).join('') : `
                      <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1">
                        <span class="text-2xl block">🚼</span>
                        <p class="text-xs text-slate-400">No hay cambios de pañal registrados hoy (${escapeHtml(activeDayKey)}).</p>
                      </div>
                    `}
                  </div>
                </div>
              ` : (btCuidadosDiaperSubTab === 'stock' ? `
                ${btDiaperStockBlockHtml(btState, { currentDiaperStock, diaperDaysAutonomy, effectiveDailyRate, estimatedDepletionDateStr, todayStr, activeDayKey })}
              ` : `
                <div class="space-y-3">
                  <!-- Selector Mes / Año / Histórico -->
                  <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                    <button type="button" data-bt-diaper-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                    <button type="button" data-bt-diaper-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                    <button type="button" data-bt-diaper-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                  </div>

                  ${btCuidadosDiaperStatsMode !== 'history' ? `
                    <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                      <button type="button" data-bt-diaper-period-delta="-1" class="min-h-8 min-w-8 text-teal-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                      <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(periodTitle)}</h4>
                      <button type="button" data-bt-diaper-period-delta="1" class="min-h-8 min-w-8 text-teal-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                    </div>
                  ` : ''}

                  <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-emerald-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">📦 Ingresados</span>
                      <strong class="text-sm font-black text-emerald-300">+${periodAddedUnits} u. <span class="text-[11px] text-slate-400 font-normal">(${periodPacksCount} paq.)</span></strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-teal-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🚼 Usados</span>
                      <strong class="text-sm font-black text-teal-300">${periodDiapers.length}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-sky-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">💧 Mojados</span>
                      <strong class="text-sm font-black text-sky-300">${pWet}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-amber-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">💩 Sucios</span>
                      <strong class="text-sm font-black text-amber-300">${pDirty}</strong>
                    </div>
                    <div class="col-span-2 sm:col-span-1 bg-slate-900/90 p-2 rounded-xl border border-purple-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">✨ Ambos</span>
                      <strong class="text-sm font-black text-purple-300">${pBoth}</strong>
                    </div>
                  </div>

                  ${btDiaperSummaryHtml(btState, periodDiapers, periodPurchases)}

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
                  ` : ''}

                  <div class="space-y-1.5">
                    <h6 class="text-[11px] font-black uppercase tracking-wider text-slate-400">🚼 Cambios de Pañal en este Periodo (${periodDiapers.length})</h6>
                    ${periodDiapers.length > 0 ? periodDiapers.map(dp => `
                      <div class="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                          <span class="w-7 h-7 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center text-sm shrink-0">${escapeHtml(dp.icon || '🚼')}</span>
                          <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                              <span class="font-bold text-slate-100">Pañal ${escapeHtml(dp.type)}</span>
                              ${btDiaperEntryChipHtml(dp) || '<span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">Pañal</span>'}
                            </div>
                            <p class="text-[11px] text-slate-400 mt-0.5 capitalize">📅 ${escapeHtml(formatHealthControlDate(dp._date))} · 🕒 ${escapeHtml(fmtBtTime(dp.time || '12:00'))}${dp.note ? ` · ${escapeHtml(dp.note)}` : ''}</p>
                          </div>
                        </div>
                        <button type="button" data-bt-del-diaper="${escapeHtml(dp.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                      </div>
                    `).join('') : '<p class="text-center py-4 text-slate-500 text-xs italic">No hay cambios de pañal registrados en este periodo.</p>'}
                  </div>
                </div>
              `)}
            </div>
          `;
        };

        // Sub-vista 3: SUEÑO
        const renderSuenoPanel = () => {
          const todaySleep = sleepEntries
            .filter(s => s && ensureEntryDate(s) === activeDayKey)
            .slice()
            .sort((a, b) => String(b.start || '00:00').localeCompare(String(a.start || '00:00')));

          let todayTotalMins = 0, todayNaps = 0, todayNightMins = 0;
          todaySleep.forEach(s => {
            const mins = getBabySleepEntryMinutes(s);
            todayTotalMins += mins;
            if (s.type === 'Nocturno') todayNightMins += mins;
            else todayNaps += 1;
          });
          const todaySleepFormatted = formatBabySleepHm(todayTotalMins);
          const todayNightFormatted = formatBabySleepHm(todayNightMins);

          const selYear = btCuidadosSleepStatsDate.getFullYear();
          const selMonth = btCuidadosSleepStatsDate.getMonth();
          const selMonthKey = formatDateKey(selYear, selMonth, 1).slice(0, 7);
          const periodTitle = btCuidadosSleepStatsMode === 'month'
            ? `${monthNames[selMonth]} ${selYear}`
            : String(selYear);

          let periodSleep = sleepEntries.filter(Boolean).map(s => ({ ...s, _date: ensureEntryDate(s) }));
          if (btCuidadosSleepStatsMode === 'month') {
            periodSleep = periodSleep.filter(s => s._date.slice(0, 7) === selMonthKey);
          } else if (btCuidadosSleepStatsMode === 'year') {
            periodSleep = periodSleep.filter(s => Number(s._date.slice(0, 4)) === selYear);
          }
          periodSleep.sort((a, b) => `${b._date} ${b.start || '00:00'}`.localeCompare(`${a._date} ${a.start || '00:00'}`));

          let pTotalMins = 0, pNaps = 0, pNights = 0;
          periodSleep.forEach(s => {
            pTotalMins += getBabySleepEntryMinutes(s);
            if (s.type === 'Nocturno') pNights += 1;
            else pNaps += 1;
          });
          const pSleepFormatted = formatBabySleepHm(pTotalMins);

          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-indigo-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-moon"></i> Control y Estadísticas de Sueño
                  </h5>
                  <p class="text-[11px] text-slate-400">Cronómetro en vivo, sesiones del día e historial por mes, año e histórico</p>
                </div>
                <button type="button" data-action="openBabySleepQuickModal" data-arg="${escapeHtml(activeDayKey)}" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                  <i class="fa-solid fa-plus"></i> Nuevo Sueño
                </button>
              </div>

              <!-- Cronómetro rápido de sueño (compacto) -->
              <div class="rounded-xl bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 p-2.5 border border-indigo-500/30 flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-2">
                  <span class="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center text-xs">😴</span>
                  <div>
                    <span class="text-[11px] font-black uppercase tracking-wider text-sky-300 block">${btState.sleepTimer && btState.sleepTimer.running ? `Durmiendo (${btState.sleepTimer.type})` : 'Cronómetro de Sueño en Vivo'}</span>
                    <span id="btSleepTimerDisplay" class="text-sm font-black text-slate-100 font-mono tracking-wider">00:00:00</span>
                  </div>
                </div>
                <div class="flex gap-1.5">
                  ${!(btState.sleepTimer && btState.sleepTimer.running) ? `
                    <button type="button" data-bt-start-sleep="Siesta" class="px-2.5 py-1 bg-sky-600/30 hover:bg-sky-600/50 text-sky-200 border border-sky-500/40 rounded-lg text-[11px] font-bold">☀️ Iniciar Siesta</button>
                    <button type="button" data-bt-start-sleep="Nocturno" class="px-2.5 py-1 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 rounded-lg text-[11px] font-bold">🌙 Iniciar Noche</button>
                  ` : `
                    <button type="button" data-bt-open-live-sleep="1" class="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[11px] font-bold shadow">🖥️ Pantalla</button>
                    <button type="button" id="btStopSleepBtn" class="px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg text-[11px] font-bold shadow animate-pulse">⏹️ Despertó (Guardar)</button>
                  `}
                </div>
              </div>

              <!-- Sub-pestañas: Hoy vs Historial y Estadísticas -->
              <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                <button type="button" data-bt-sleep-subtab="today" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosSleepSubTab === 'today' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Hoy (${todaySleep.length})
                </button>
                <button type="button" data-bt-sleep-subtab="stats" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosSleepSubTab === 'stats' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Historial y Estadísticas (${sleepEntries.length})
                </button>
              </div>

              ${btCuidadosSleepSubTab === 'today' ? `
                <div class="space-y-3">
                  <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-indigo-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">😴 Total Hoy</span>
                      <strong class="text-sm font-black text-indigo-300">${todaySleepFormatted}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-sky-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">☀️ Siestas Hoy</span>
                      <strong class="text-sm font-black text-sky-300">${todayNaps}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-purple-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🌙 Sueño Nocturno</span>
                      <strong class="text-sm font-black text-purple-300">${todayNightFormatted}</strong>
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    ${todaySleep.length > 0 ? todaySleep.map(s => {
                      const isNight = s.type === 'Nocturno';
                      const durFormatted = formatBabySleepHm(getBabySleepEntryMinutes(s));
                      return `
                        <div class="p-2.5 rounded-xl bg-slate-900 border border-indigo-900/40 flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 flex items-center justify-center text-sm shrink-0">${isNight ? '🌙' : '☀️'}</span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100">${escapeHtml(s.type || 'Sueño')}</span>
                                <span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">${escapeHtml(durFormatted)}</span>
                              </div>
                              <p class="text-[11px] text-slate-400 mt-0.5">🕒 Inicio: ${escapeHtml(fmtBtTime(s.start || '21:00'))}${s.end ? ` · Fin: ${escapeHtml(fmtBtTime(s.end))}` : ''}${s.note ? ` · ${escapeHtml(s.note)}` : ''}</p>
                            </div>
                          </div>
                          <button type="button" data-bt-del-sleep="${escapeHtml(s.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                      `;
                    }).join('') : `
                      <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1">
                        <span class="text-2xl block">😴</span>
                        <p class="text-xs text-slate-400">No hay sesiones de sueño registradas hoy (${escapeHtml(activeDayKey)}).</p>
                      </div>
                    `}
                  </div>
                </div>
              ` : `
                <div class="space-y-3">
                  <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                    <button type="button" data-bt-sleep-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosSleepStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                    <button type="button" data-bt-sleep-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosSleepStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                    <button type="button" data-bt-sleep-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosSleepStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                  </div>

                  ${btCuidadosSleepStatsMode !== 'history' ? `
                    <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                      <button type="button" data-bt-sleep-period-delta="-1" class="min-h-8 min-w-8 text-indigo-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                      <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(periodTitle)}</h4>
                      <button type="button" data-bt-sleep-period-delta="1" class="min-h-8 min-w-8 text-indigo-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                    </div>
                  ` : ''}

                  <div class="grid grid-cols-4 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-indigo-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">😴 Tiempo Total</span>
                      <strong class="text-sm font-black text-indigo-300">${pSleepFormatted}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
                      <span class="text-[11px] text-slate-400 font-semibold block">🔢 Sesiones</span>
                      <strong class="text-sm font-black text-slate-200">${periodSleep.length}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-sky-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">☀️ Siestas</span>
                      <strong class="text-sm font-black text-sky-300">${pNaps}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-purple-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🌙 Noches</span>
                      <strong class="text-sm font-black text-purple-300">${pNights}</strong>
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    ${periodSleep.length > 0 ? periodSleep.map(s => {
                      const isNight = s.type === 'Nocturno';
                      const durFormatted = formatBabySleepHm(getBabySleepEntryMinutes(s));
                      return `
                        <div class="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 flex items-center justify-center text-sm shrink-0">${isNight ? '🌙' : '☀️'}</span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100">${escapeHtml(s.type || 'Sueño')}</span>
                                <span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">${escapeHtml(durFormatted)}</span>
                              </div>
                              <p class="text-[11px] text-slate-400 mt-0.5 capitalize">📅 ${escapeHtml(formatHealthControlDate(s._date))} · 🕒 Inicio: ${escapeHtml(fmtBtTime(s.start || '21:00'))}${s.end ? ` · Fin: ${escapeHtml(fmtBtTime(s.end))}` : ''}${s.note ? ` · ${escapeHtml(s.note)}` : ''}</p>
                            </div>
                          </div>
                          <button type="button" data-bt-del-sleep="${escapeHtml(s.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                      `;
                    }).join('') : '<p class="text-center py-4 text-slate-500 text-xs italic">No hay sesiones de sueño en este periodo.</p>'}
                  </div>
                </div>
              `}
            </div>
          `;
        };

        // Sub-vista 4: HITOS DEL DESARROLLO (Todos los hitos con fecha y marcado en verde si están logrados)
        const renderHitosPanel = () => {
          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-purple-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-star"></i> Esquema y Estadísticas de Hitos
                  </h5>
                  <p class="text-[11px] text-slate-400">Marca en verde los hitos alcanzados por el bebé o agrega nuevos logros</p>
                </div>
                <button type="button" data-action="openBabyMilestoneQuickModal" data-arg="${escapeHtml(activeDayKey)}" class="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                  <i class="fa-solid fa-plus"></i> Nuevo Hito
                </button>
              </div>

              <!-- KPIs de Hitos -->
              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-500/40">
                  <span class="text-[11px] text-emerald-200 font-semibold block">✔ Logrados</span>
                  <strong class="text-base font-black text-emerald-400">${dev.done}</strong>
                </div>
                <div class="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span class="text-[11px] text-slate-400 font-semibold block">⏳ Pendientes</span>
                  <strong class="text-base font-black text-amber-300">${Math.max(0, dev.total - dev.done)}</strong>
                </div>
                <div class="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span class="text-[11px] text-slate-400 font-semibold block">📊 Avance Total</span>
                  <strong class="text-base font-black text-purple-300">${dev.pct}% <span class="text-[11px] font-normal text-slate-400">(${dev.done}/${dev.total})</span></strong>
                </div>
              </div>

              <div class="h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div class="h-full bg-gradient-to-r from-emerald-500 to-purple-500 transition-all duration-300" style="width:${dev.pct}%"></div>
              </div>

              <!-- Listado completo de todos los hitos con fecha y marcado en verde -->
              <div class="space-y-2 pt-1">
                ${milestonesList.length > 0 ? milestonesList.map(m => {
                  const isDone = m.done === true;
                  const formattedDate = m.date && /^\d{4}-\d{2}-\d{2}$/.test(m.date)
                    ? formatHealthControlDate(m.date, { day: 'numeric', month: 'short', year: 'numeric' })
                    : (m.date || '');
                  return `
                    <div class="p-3 rounded-xl border transition-all flex items-center justify-between gap-2.5 ${isDone ? 'bg-emerald-950/35 border-emerald-500/60 shadow-sm' : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'}">
                      <div data-bt-toggle-milestone="${escapeHtml(m.id)}" class="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                        <span class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 transition-all active:scale-95 ${isDone ? 'bg-emerald-500 text-slate-950 shadow ring-2 ring-emerald-400/40' : 'bg-slate-950 border-2 border-slate-600 text-transparent hover:border-emerald-400'}">
                          <i class="fa-solid fa-check"></i>
                        </span>
                        <div class="min-w-0 flex-1">
                          <div class="flex items-center gap-1.5 flex-wrap">
                            <span class="text-xs font-bold ${isDone ? 'text-emerald-100' : 'text-slate-100'} truncate">${escapeHtml(m.title)}</span>
                            <span class="text-[11px] font-bold px-1.5 py-0.5 rounded ${isDone ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-500/40' : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'}">${escapeHtml(m.category || 'Desarrollo')}</span>
                            ${isDone ? '<span class="text-[11px] font-black px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">✔ Logrado</span>' : ''}
                          </div>
                          <p class="text-[11px] mt-0.5 ${isDone ? 'text-emerald-300 font-semibold' : 'text-slate-400'}">
                            ${isDone
                              ? `📅 Fecha del logro: <strong>${escapeHtml(formattedDate || todayStr)}</strong>`
                              : '⏳ Pendiente · Toca para marcar como logrado en verde'}
                          </p>
                        </div>
                      </div>
                      <button type="button" data-bt-del-milestone="${escapeHtml(m.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0" title="Eliminar hito">
                        <i class="fa-solid fa-trash-can"></i>
                      </button>
                    </div>
                  `;
                }).join('') : '<p class="text-center py-4 text-xs text-slate-500 italic">Añade hitos de desarrollo con el botón superior.</p>'}
              </div>
            </div>
          `;
        };

        container.innerHTML = `
          <!-- Barra selectora de Estadísticas de Cuidados e Hitos -->
          <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 shadow-lg space-y-2.5">
            <div>
              <h4 class="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
                <i class="fa-solid fa-chart-simple text-sky-400"></i>
                <span>Estadísticas de Cuidados e Hitos</span>
              </h4>
              <p class="text-[11px] text-slate-400">Selecciona una categoría para ver sus estadísticas y registros</p>
            </div>

            <div class="grid grid-cols-4 gap-1.5">
              <button type="button" data-bt-cuidados-tab="comida" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btCuidadosSubTab === 'comida' ? 'bg-amber-600 text-white shadow-md ring-1 ring-amber-400/50' : 'bg-amber-600/15 hover:bg-amber-600/25 text-amber-300 border border-amber-500/30'}">
                <i class="fa-solid fa-bottle-droplet text-[11px]"></i>
                <span>Comida</span>
              </button>
              <button type="button" data-bt-cuidados-tab="panal" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btCuidadosSubTab === 'panal' ? 'bg-teal-600 text-white shadow-md ring-1 ring-teal-400/50' : 'bg-teal-600/15 hover:bg-teal-600/25 text-teal-300 border border-teal-500/30'}">
                <i class="fa-solid fa-baby text-[11px]"></i>
                <span>Pañal</span>
              </button>
              <button type="button" data-bt-cuidados-tab="sueno" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btCuidadosSubTab === 'sueno' ? 'bg-indigo-600 text-white shadow-md ring-1 ring-indigo-400/50' : 'bg-indigo-600/15 hover:bg-indigo-600/25 text-indigo-300 border border-indigo-500/30'}">
                <i class="fa-solid fa-moon text-[11px]"></i>
                <span>Sueño</span>
              </button>
              <button type="button" data-bt-cuidados-tab="hitos" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btCuidadosSubTab === 'hitos' ? 'bg-purple-600 text-white shadow-md ring-1 ring-purple-400/50' : 'bg-purple-600/15 hover:bg-purple-600/25 text-purple-300 border border-purple-500/30'}">
                <i class="fa-solid fa-star text-[11px]"></i>
                <span>Hitos</span>
              </button>
            </div>
          </div>

          ${btCuidadosSubTab === 'comida' ? renderComidaPanel() : ''}
          ${btCuidadosSubTab === 'panal' ? renderPanalPanel() : ''}
          ${btCuidadosSubTab === 'sueno' ? renderSuenoPanel() : ''}
          ${btCuidadosSubTab === 'hitos' ? renderHitosPanel() : ''}
        `;

        updateBtSleepTimerDisplay();
  };
})();
