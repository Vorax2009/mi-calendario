// Pestaña Salud de Seguimiento del Bebé (dividida de js/02-baby-tracker.js)
(function () {
  window._otBtTabs = window._otBtTabs || {};
  window._otBtTabs.renderBtSalud = function (container, ctx) {
    const {
      BT_CONTROL_SPECIALTIES, btExpandedBabyMedStats,
      btSaludControlStatsDate, btSaludControlStatsMode, btSaludControlSubTab,
      btSaludMedStatsDate, btSaludMedStatsMode, btSaludMedSubTab,
      btSaludSubTab, btSelectedDateKey, btStore, ensureEntryDate,
      getBabyDosesForDate, getBtVaxStats, getCurrentBaby, getTodayDateKey, initBtGrowthChart
    } = ctx;
        const btState = getCurrentBaby();
        const vax = getBtVaxStats(btState);
        const todayStr = getTodayDateKey();
        const metric = btStore.growthChartMetric || 'all';
        if (!btState.health.medLogs) btState.health.medLogs = {};

        const vaccinesList = Array.isArray(btState.health.vaccines) ? btState.health.vaccines : [];
        const medControls = Array.isArray(btState.health.medicalControls) ? btState.health.medicalControls : [];
        const medications = Array.isArray(btState.health.medications) ? btState.health.medications : [];
        const growthList = Array.isArray(btState.growth) ? btState.growth : [];

        // Sub-vista 1: VACUNAS
        const renderVacunasPanel = () => {
          const pctVax = vax.total > 0 ? Math.round((vax.done / vax.total) * 100) : 0;
          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-emerald-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  ${(() => {
                    const _lang = (typeof window.getOmniTaskLang === 'function') ? window.getOmniTaskLang() : 'es';
                    const _hc = (typeof holidaysCountry !== 'undefined' && holidaysCountry) ? holidaysCountry : (window.OmniStore.get('cal_holidays_country') || 'auto');
                    let _isChile = (_hc === 'CL');
                    if (_hc === 'auto') {
                      const _tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) { return ''; } })();
                      _isChile = (_lang === 'es') && /Santiago|Punta_Arenas|Easter/i.test(_tz);
                    }
                    if (_lang !== 'es') _isChile = false;
                    return _isChile
                      ? `<h5 class="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5"><i class="fa-solid fa-syringe"></i> Esquema PNI Chile (MINSAL) y Vacunas</h5><p class="text-[11px] text-slate-400">Calendario oficial PNI actualizado (sin Rotavirus; incluye Meningocócica B y VRS). Usa «+ Nueva Vacuna» para vacunas complementarias.</p>`
                      : `<h5 class="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5"><i class="fa-solid fa-syringe"></i> Esquema Pediátrico de Vacunas (Referencia OMS)</h5><p class="text-[11px] text-slate-400">Calendario pediátrico adaptable por país. Usa «+ Nueva Vacuna» para agregar o ajustar según tu pediatra.</p>`;
                  })()}
                </div>
                <button type="button" data-action="openBabyVaccineQuickModal" data-arg="${escapeHtml(btSelectedDateKey)}" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                  <i class="fa-solid fa-plus"></i> Nueva Vacuna
                </button>
              </div>

              <!-- KPIs de Vacunas -->
              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-500/40">
                  <span class="text-[11px] text-emerald-200 font-semibold block">✔ Tomadas / Aplicadas</span>
                  <strong class="text-base font-black text-emerald-400">${vax.done}</strong>
                </div>
                <div class="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span class="text-[11px] text-slate-400 font-semibold block">⏳ Pendientes</span>
                  <strong class="text-base font-black text-amber-300">${Math.max(0, vax.total - vax.done)}</strong>
                </div>
                <div class="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span class="text-[11px] text-slate-400 font-semibold block">📊 Avance Total</span>
                  <strong class="text-base font-black text-sky-300">${pctVax}% <span class="text-[11px] font-normal text-slate-400">(${vax.done}/${vax.total})</span></strong>
                </div>
              </div>

              <div class="h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300" style="width:${pctVax}%"></div>
              </div>

              <!-- Listado completo de todas las vacunas con fecha y marcado en verde -->
              <div class="space-y-2 pt-1">
                ${vaccinesList.map(v => {
                  const isDone = v.done === true;
                  const formattedDate = v.date
                    ? formatHealthControlDate(v.date, { day: 'numeric', month: 'short', year: 'numeric' })
                    : '';
                  return `
                    <div class="p-3 rounded-xl border transition-all flex items-center justify-between gap-2.5 ${isDone ? 'bg-emerald-950/35 border-emerald-500/60 shadow-sm' : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'}">
                      <div class="flex items-center gap-2.5 min-w-0 flex-1">
                        <button type="button" data-bt-quick-toggle-vax="${escapeHtml(v.id)}" title="${isDone ? 'Desmarcar vacuna' : 'Marcar vacuna como aplicada en verde'}" class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 transition-all active:scale-95 ${isDone ? 'bg-emerald-500 text-slate-950 shadow ring-2 ring-emerald-400/40' : 'bg-slate-950 border-2 border-slate-600 text-transparent hover:border-emerald-400'}">
                          <i class="fa-solid fa-check"></i>
                        </button>
                        <div data-bt-open-vaccine="${escapeHtml(v.id)}" class="min-w-0 flex-1 cursor-pointer">
                          <div class="flex items-center gap-1.5 flex-wrap">
                            <span class="text-xs font-bold ${isDone ? 'text-emerald-100' : 'text-slate-100'} truncate">${escapeHtml(v.name)}</span>
                            <span class="text-[11px] font-bold px-1.5 py-0.5 rounded ${isDone ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-500/40' : 'bg-slate-800 text-slate-300 border border-slate-700'}">${escapeHtml(v.age || 'Vacuna')}</span>
                            ${isDone ? '<span class="text-[11px] font-black px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">✔ Aplicada</span>' : ''}
                          </div>
                          <p class="text-[11px] mt-0.5 ${isDone ? 'text-emerald-300 font-semibold' : 'text-slate-400'}">
                            ${isDone
                              ? `📅 Fecha: <strong>${escapeHtml(formattedDate || v.date || todayStr)}</strong>${v.location ? ` · 🏥 ${escapeHtml(v.location)}` : ''}`
                              : '📅 Pendiente · Toca para registrar fecha o marca el cuadro'}
                          </p>
                          ${v.notes ? `<p class="text-[11px] text-slate-300 italic truncate mt-0.5">${escapeHtml(v.notes)}</p>` : ''}
                        </div>
                      </div>
                      <button type="button" data-bt-open-vaccine="${escapeHtml(v.id)}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition-all active:scale-95 ${isDone ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-200 hover:bg-emerald-500/30' : 'bg-sky-600 hover:bg-sky-500 text-white shadow'}">
                        ${isDone ? '📅 Fecha' : 'Poner Fecha'}
                      </button>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        };

        // Sub-vista 2: CONTROLES MÉDICOS (Próximos más cercanos + Historial por Mes, Año e Histórico)
        const renderControlesPanel = () => {
          const upcomingControls = medControls
            .filter(c => c && c.date >= todayStr)
            .slice()
            .sort((a, b) => `${a.date} ${a.time || '10:00'}`.localeCompare(`${b.date} ${b.time || '10:00'}`));

          const selYear = btSaludControlStatsDate.getFullYear();
          const selMonth = btSaludControlStatsDate.getMonth();
          const selMonthKey = formatDateKey(selYear, selMonth, 1).slice(0, 7);
          const periodTitle = btSaludControlStatsMode === 'month'
            ? `${monthNames[selMonth]} ${selYear}`
            : String(selYear);

          let periodControls = medControls.slice();
          if (btSaludControlStatsMode === 'month') {
            periodControls = periodControls.filter(c => c && String(c.date || '').slice(0, 7) === selMonthKey);
          } else if (btSaludControlStatsMode === 'year') {
            periodControls = periodControls.filter(c => c && Number(String(c.date || '').slice(0, 4)) === selYear);
          }
          periodControls.sort((a, b) => `${b.date} ${b.time || '10:00'}`.localeCompare(`${a.date} ${a.time || '10:00'}`));

          const attendedCount = periodControls.filter(c => c.attended === true).length;
          const pendingCount = periodControls.length - attendedCount;
          const upcomingInPeriod = periodControls.filter(c => c.date >= todayStr).length;

          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-indigo-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-calendar-check"></i> Controles Médicos del Bebé
                  </h5>
                  <p class="text-[11px] text-slate-400">Controles más cercanos e historial por mes, año e histórico</p>
                </div>
                <button type="button" data-action="openBabyControlModal" data-arg="${escapeHtml(btSelectedDateKey)}" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                  <i class="fa-solid fa-plus"></i> Agendar Control
                </button>
              </div>

              <!-- Sub-pestañas de Control: Próximos controles vs Historial / Estadísticas -->
              <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                <button type="button" data-bt-control-subtab="upcoming" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludControlSubTab === 'upcoming' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Próximos controles (${upcomingControls.length})
                </button>
                <button type="button" data-bt-control-subtab="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludControlSubTab === 'history' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Historial y Estadísticas (${medControls.length})
                </button>
              </div>

              ${btSaludControlSubTab === 'upcoming' ? `
                <div class="space-y-2">
                  <h6 class="text-[11px] font-black uppercase tracking-wider text-slate-400 px-1">Controles más cercanos</h6>
                  ${upcomingControls.length > 0 ? upcomingControls.map(c => {
                    const spec = BT_CONTROL_SPECIALTIES[c.type] || BT_CONTROL_SPECIALTIES.cita_medica;
                    const specLabel = c.type === 'otro' && c.customType ? c.customType : spec.name;
                    const attended = c.attended === true;
                    return `
                      <div class="p-3 rounded-xl border ${attended ? 'border-emerald-500/60 bg-emerald-950/25' : 'border-indigo-800/60 bg-indigo-950/20'} space-y-2">
                        <div class="flex items-start justify-between gap-2">
                          <div class="flex items-start gap-2.5 min-w-0">
                            <span class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${spec.badge}">
                              <i class="fa-solid ${spec.icon} text-xs"></i>
                            </span>
                            <div class="min-w-0">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <h4 class="font-bold text-xs text-slate-100">${escapeHtml(specLabel)}</h4>
                                ${attended ? '<span class="text-[11px] font-black px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">✔ Realizado</span>' : '<span class="text-[11px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">Próximo</span>'}
                              </div>
                              <p class="mt-0.5 text-[11px] text-indigo-200 font-semibold">📅 ${escapeHtml(formatHealthControlDate(c.date))} · 🕒 ${escapeHtml(formatTime(c.time || '10:00'))}</p>
                              ${c.doctor ? `<p class="mt-0.5 text-[11px] text-slate-300">🩺 ${escapeHtml(c.doctor)}</p>` : ''}
                              ${c.notes ? `<p class="mt-0.5 text-[11px] text-slate-400 italic">${escapeHtml(c.notes)}</p>` : ''}
                            </div>
                          </div>
                          <div class="flex items-center gap-1 shrink-0">
                            <button type="button" data-action="openBabyControlModal" data-args="${escapeHtml(JSON.stringify([c.date, c.id]))}" class="p-1.5 text-slate-400 hover:text-indigo-300" title="Editar control"><i class="fa-solid fa-pen"></i></button>
                            <button type="button" data-bt-del-medcontrol="${escapeHtml(c.id)}" class="p-1.5 text-slate-500 hover:text-red-400" title="Eliminar control"><i class="fa-solid fa-trash-can"></i></button>
                          </div>
                        </div>
                        <button type="button" data-bt-toggle-medcontrol="${escapeHtml(c.id)}" class="w-full flex items-center justify-center gap-2 py-1.5 rounded-lg text-xs font-bold border transition-all active:scale-95 ${attended ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300' : 'bg-indigo-500/15 border-indigo-500/40 text-indigo-200 hover:bg-indigo-500/25'}">
                          <i class="fa-solid ${attended ? 'fa-circle-check' : 'fa-circle'}"></i>
                          <span>${attended ? 'Asistió al control' : 'Marcar como asistido'}</span>
                        </button>
                      </div>
                    `;
                  }).join('') : `
                    <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1.5">
                      <i class="fa-solid fa-calendar-check text-2xl text-slate-600"></i>
                      <p class="text-xs text-slate-400">No hay próximos controles programados para el bebé.</p>
                    </div>
                  `}
                </div>
              ` : `
                <div class="space-y-3">
                  <!-- Selector Mes / Año / Histórico -->
                  <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                    <button type="button" data-bt-control-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludControlStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                    <button type="button" data-bt-control-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludControlStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                    <button type="button" data-bt-control-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludControlStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                  </div>

                  ${btSaludControlStatsMode !== 'history' ? `
                    <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                      <button type="button" data-bt-control-period-delta="-1" class="min-h-8 min-w-8 text-indigo-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                      <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(periodTitle)}</h4>
                      <button type="button" data-bt-control-period-delta="1" class="min-h-8 min-w-8 text-indigo-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                    </div>
                  ` : ''}

                  <!-- KPIs del periodo -->
                  <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-indigo-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🩺 Registrados</span>
                      <strong class="text-base font-black text-indigo-300">${periodControls.length}</strong>
                    </div>
                    <div class="bg-emerald-950/25 p-2.5 rounded-xl border border-emerald-500/30">
                      <span class="text-[11px] text-emerald-200 font-semibold block">✔ Realizados</span>
                      <strong class="text-base font-black text-emerald-400">${attendedCount}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">Pendientes / Próx.</span>
                      <strong class="text-base font-black text-amber-300">${pendingCount} <span class="text-[11px] font-normal text-slate-400">(${upcomingInPeriod})</span></strong>
                    </div>
                  </div>

                  <!-- Lista de controles del periodo -->
                  <div class="space-y-1.5">
                    ${periodControls.length > 0 ? periodControls.map(c => {
                      const spec = BT_CONTROL_SPECIALTIES[c.type] || BT_CONTROL_SPECIALTIES.cita_medica;
                      const specLabel = c.type === 'otro' && c.customType ? c.customType : spec.name;
                      const attended = c.attended === true;
                      return `
                        <div class="p-2.5 rounded-xl border ${attended ? 'bg-emerald-950/20 border-emerald-500/50' : 'bg-slate-900 border-slate-800'} flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${spec.badge}">
                              <i class="fa-solid ${spec.icon} text-xs"></i>
                            </span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100 truncate">${escapeHtml(specLabel)}</span>
                                ${attended ? '<span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">✔ Asistió</span>' : '<span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">Pendiente</span>'}
                              </div>
                              <p class="text-[11px] text-indigo-200 mt-0.5 capitalize">📅 ${escapeHtml(formatHealthControlDate(c.date))} · 🕒 ${escapeHtml(formatTime(c.time || '10:00'))}${c.doctor ? ` · 🩺 ${escapeHtml(c.doctor)}` : ''}</p>
                              ${c.notes ? `<p class="text-[11px] text-slate-400 italic mt-0.5 truncate">${escapeHtml(c.notes)}</p>` : ''}
                            </div>
                          </div>
                          <div class="flex items-center gap-1 shrink-0">
                            <button type="button" data-bt-toggle-medcontrol="${escapeHtml(c.id)}" class="px-2 py-1 rounded text-[11px] font-bold border transition-colors ${attended ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'}">
                              ${attended ? 'Asistió' : 'Marcar'}
                            </button>
                            <button type="button" data-action="openBabyControlModal" data-args="${escapeHtml(JSON.stringify([c.date, c.id]))}" class="p-1.5 text-slate-400 hover:text-indigo-300" title="Editar control"><i class="fa-solid fa-pen"></i></button>
                            <button type="button" data-bt-del-medcontrol="${escapeHtml(c.id)}" class="p-1.5 text-slate-500 hover:text-red-400" title="Eliminar control"><i class="fa-solid fa-trash-can"></i></button>
                          </div>
                        </div>
                      `;
                    }).join('') : '<p class="text-center py-4 text-slate-500 text-xs italic">No hay controles registrados en este periodo.</p>'}
                  </div>
                </div>
              `}
            </div>
          `;
        };

        // Sub-vista 3: MEDICINA (Hoy, Tratamientos y Estadísticas)
        const renderMedicinaPanel = () => {
          const todayDoses = getBabyDosesForDate(btState, todayStr);
          const now = new Date();
          const selYear = btSaludMedStatsDate.getFullYear();
          const selMonth = btSaludMedStatsDate.getMonth();
          const periodTitle = btSaludMedStatsMode === 'month'
            ? `${monthNames[selMonth]} ${selYear}`
            : String(selYear);

          // Calcular estadísticas de medicamentos del bebé en el rango
          let rangeStart, rangeEnd;
          if (btSaludMedStatsMode === 'month') {
            rangeStart = new Date(selYear, selMonth, 1);
            rangeEnd = new Date(selYear, selMonth + 1, 0);
          } else if (btSaludMedStatsMode === 'year') {
            rangeStart = new Date(selYear, 0, 1);
            rangeEnd = new Date(selYear, 11, 31);
          } else {
            let earliest = null, latest = null;
            medications.forEach(med => {
              const [y, m, d] = String(med.startDate || '').split('-').map(Number);
              if (!y || !m || !d) return;
              const s = new Date(y, m - 1, d);
              const e = new Date(y, m - 1, d + Math.max(Number(med.duration) || 1, 1) - 1);
              if (!earliest || s < earliest) earliest = s;
              if (!latest || e > latest) latest = e;
            });
            rangeStart = earliest || new Date(now.getFullYear(), now.getMonth(), now.getDate());
            rangeEnd = latest || rangeStart;
          }

          const medGroups = new Map();
          if (medications.length > 0) {
            const cursor = new Date(rangeStart);
            let guard = 0;
            while (cursor <= rangeEnd && guard < 1500) {
              const dKey = formatDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
              getBabyDosesForDate(btState, dKey).forEach(({ med, doseId, time }) => {
                const [hh, mm] = (time || '08:00').split(':').map(Number);
                const sched = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), hh || 0, mm || 0);
                const taken = !!(btState.health.medLogs && btState.health.medLogs[`${dKey}_${doseId}`]);
                const status = taken ? 'taken' : (sched <= now ? 'missed' : 'upcoming');
                if (!medGroups.has(med.id)) medGroups.set(med.id, { med, taken: 0, missed: 0, upcoming: 0, items: [] });
                const grp = medGroups.get(med.id);
                grp[status] += 1;
                grp.items.push({ dateKey: dKey, time, status, logKey: `${dKey}_${doseId}` });
              });
              cursor.setDate(cursor.getDate() + 1);
              guard += 1;
            }
          }

          const medTotals = Array.from(medGroups.values()).reduce((acc, g) => ({
            taken: acc.taken + g.taken,
            missed: acc.missed + g.missed,
            upcoming: acc.upcoming + g.upcoming
          }), { taken: 0, missed: 0, upcoming: 0 });
          const adhPct = (medTotals.taken + medTotals.missed) > 0
            ? `${Math.round((medTotals.taken / (medTotals.taken + medTotals.missed)) * 100)}%`
            : '—';

          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-blue-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-blue-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-pills"></i> Medicamentos del Bebé
                  </h5>
                  <p class="text-[11px] text-slate-400">Tomas para hoy, tratamientos activos y estadísticas de adherencia</p>
                </div>
                <button type="button" data-action="openBabyMedModal" data-arg="${escapeHtml(btSelectedDateKey)}" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                  <i class="fa-solid fa-plus"></i> Nuevo Medicamento
                </button>
              </div>

              <!-- Sub-pestañas: Hoy | Tratamientos | Estadísticas -->
              <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                <button type="button" data-bt-med-subtab="today" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedSubTab === 'today' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Hoy (${todayDoses.length})
                </button>
                <button type="button" data-bt-med-subtab="treatments" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedSubTab === 'treatments' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Tratamientos (${medications.length})
                </button>
                <button type="button" data-bt-med-subtab="stats" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedSubTab === 'stats' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Estadísticas
                </button>
              </div>

              ${btSaludMedSubTab === 'today' ? `
                <div class="space-y-2.5">
                  <div class="rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 p-3 shadow">
                    <p class="text-[11px] font-bold uppercase tracking-wider text-blue-100">Medicamentos para Hoy</p>
                    <p class="text-xs font-black text-white capitalize mt-0.5">${escapeHtml(formatHealthControlDate(todayStr, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p>
                  </div>
                  ${todayDoses.length > 0 ? `
                    <div class="space-y-1.5">
                      ${todayDoses.map(dose => {
                        const logKey = `${todayStr}_${dose.doseId}`;
                        const isTaken = !!(btState.health.medLogs && btState.health.medLogs[logKey]);
                        return `
                          <div class="p-2.5 rounded-xl border ${isTaken ? 'bg-emerald-950/30 border-emerald-500/60' : 'bg-slate-900 border-slate-800'} flex items-center justify-between gap-2 text-xs">
                            <div class="flex items-center gap-2.5 min-w-0 flex-1">
                              <span class="font-mono font-bold ${isTaken ? 'text-emerald-300' : 'text-blue-300'} text-xs shrink-0">${escapeHtml(formatTime(dose.time))}</span>
                              <div class="min-w-0 flex-1">
                                <span class="block font-bold ${isTaken ? 'ot-line-through text-slate-400' : 'text-slate-100'} truncate">${escapeHtml(dose.med.name)}</span>
                                <span class="block text-[11px] text-slate-400 mt-0.5">${escapeHtml(formatMedicationDoseDetails(dose.med))} · cada ${escapeHtml(dose.med.frequency)}h</span>
                              </div>
                            </div>
                            <button type="button" data-bt-toggle-babydose="${escapeHtml(logKey)}" class="px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-bold text-xs transition-all active:scale-95 shrink-0 ${isTaken ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300' : 'bg-blue-600 hover:bg-blue-500 text-white border-transparent shadow'}">
                              <i class="fa-solid ${isTaken ? 'fa-circle-check text-emerald-400' : 'fa-circle text-white'}"></i>
                              <span>${isTaken ? 'Tomada' : 'Dar Toma'}</span>
                            </button>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  ` : `
                    <div class="rounded-xl border border-slate-800 bg-slate-900/50 py-6 text-center space-y-1">
                      <i class="fa-solid fa-circle-check text-2xl text-slate-600"></i>
                      <p class="text-xs text-slate-400">No hay tomas de medicamentos programadas para hoy.</p>
                    </div>
                  `}
                </div>
              ` : btSaludMedSubTab === 'treatments' ? `
                <div class="space-y-2">
                  ${medications.length > 0 ? medications.map(m => `
                    <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs">
                      <div class="flex items-center justify-between gap-2">
                        <h4 class="font-extrabold text-sm text-slate-100 flex items-center gap-1.5">
                          <i class="fa-solid fa-prescription-bottle-medical text-blue-400 text-xs"></i>
                          <span>${escapeHtml(m.name)}</span>
                        </h4>
                        <div class="flex items-center gap-1">
                          <button type="button" data-action="openBabyMedModal" data-args="${escapeHtml(JSON.stringify([m.startDate, m.id]))}" class="p-1.5 text-slate-400 hover:text-blue-300 rounded" title="Editar tratamiento"><i class="fa-solid fa-pen"></i></button>
                          <button type="button" data-bt-del-babymed="${escapeHtml(m.id)}" class="p-1.5 text-slate-400 hover:text-red-400 rounded" title="Eliminar tratamiento"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                      </div>
                      <div class="text-[11px] text-slate-400 space-y-0.5">
                        <p><strong class="text-slate-300">Dosis:</strong> ${escapeHtml(m.calculatedDoseStr ? `${m.doseVal || m.dose} ${m.doseUnit || ''} (${m.calculatedDoseStr}) - Frasco: ${m.formType}` : `${m.doseVal ? `${m.doseVal} ${m.doseUnit || ''}` : m.dose}${m.formType ? ` (Frasco: ${m.formType})` : ''}`)}</p>
                        <p><strong class="text-slate-300">Horarios:</strong> Cada ${escapeHtml(m.frequency)} horas desde las ${escapeHtml(formatTime(m.time || '08:00'))}</p>
                        <p><strong class="text-slate-300">Duración:</strong> ${escapeHtml(m.duration)} días (Inicio: ${escapeHtml(m.startDate)})</p>
                        ${m.notes ? `<p class="italic text-slate-400 pt-0.5">"${escapeHtml(m.notes)}"</p>` : ''}
                      </div>
                    </div>
                  `).join('') : `
                    <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1">
                      <i class="fa-solid fa-pills text-2xl text-slate-600"></i>
                      <p class="text-xs text-slate-400">Aún no has registrado ningún tratamiento o medicamento para el bebé.</p>
                    </div>
                  `}
                </div>
              ` : `
                <div class="space-y-3">
                  <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                    <button type="button" data-bt-med-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                    <button type="button" data-bt-med-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                    <button type="button" data-bt-med-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                  </div>

                  ${btSaludMedStatsMode !== 'history' ? `
                    <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                      <button type="button" data-bt-med-period-delta="-1" class="min-h-8 min-w-8 text-blue-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                      <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(periodTitle)}</h4>
                      <button type="button" data-bt-med-period-delta="1" class="min-h-8 min-w-8 text-blue-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                    </div>
                  ` : ''}

                  <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                      <span class="text-[11px] text-slate-400 font-semibold block">💊 Total Tomas</span>
                      <strong class="text-sm font-black text-blue-300">${medTotals.taken + medTotals.missed + medTotals.upcoming}</strong>
                    </div>
                    <div class="bg-emerald-950/25 p-2.5 rounded-xl border border-emerald-500/30">
                      <span class="text-[11px] text-emerald-200 font-semibold block">✔ Tomadas</span>
                      <strong class="text-sm font-black text-emerald-400">${medTotals.taken}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-rose-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">✖ Sin tomar</span>
                      <strong class="text-sm font-black text-rose-300">${medTotals.missed}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">⏳ Próximas</span>
                      <strong class="text-sm font-black text-amber-300">${medTotals.upcoming}</strong>
                    </div>
                    <div class="col-span-2 sm:col-span-1 bg-slate-900/90 p-2.5 rounded-xl border border-teal-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🎯 Adherencia</span>
                      <strong class="text-sm font-black text-teal-300">${adhPct}</strong>
                    </div>
                  </div>

                  <div class="space-y-2">
                    ${medGroups.size > 0 ? Array.from(medGroups.entries()).map(([id, grp]) => {
                      const total = grp.taken + grp.missed + grp.upcoming;
                      const grpPct = (grp.taken + grp.missed) > 0 ? `${Math.round((grp.taken / (grp.taken + grp.missed)) * 100)}%` : '—';
                      const expanded = btExpandedBabyMedStats.has(id);
                      const statusBadge = {
                        taken: '<span class="font-bold text-emerald-300">✔ Tomada</span>',
                        missed: '<span class="font-bold text-rose-300">✖ Sin tomar</span>',
                        upcoming: '<span class="font-bold text-amber-300">Próxima</span>'
                      };
                      return `
                        <div class="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
                          <button type="button" data-bt-toggle-medstat-exp="${escapeHtml(id)}" class="w-full flex items-center justify-between gap-2 p-2.5 text-left hover:bg-slate-800/70 transition-colors">
                            <span class="text-xs font-bold text-slate-100 truncate">${escapeHtml(grp.med.name)} <span class="text-[11px] text-blue-300 font-normal">(${escapeHtml(grp.med.dose)})</span></span>
                            <span class="text-[11px] text-slate-400 whitespace-nowrap flex items-center gap-2">
                              <span>${grp.taken} de ${total} · <strong class="text-teal-300">${grpPct}</strong></span>
                              <i class="fa-solid fa-chevron-right text-[11px] transition-transform ${expanded ? 'rotate-90' : ''}"></i>
                            </span>
                          </button>
                          <div class="${expanded ? 'block' : 'hidden'} border-t border-slate-800 p-2 space-y-1 max-h-56 overflow-y-auto bg-slate-950/60">
                            ${grp.items.map(it => `
                              <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px]">
                                <span class="text-slate-300 capitalize">${escapeHtml(formatHealthControlDate(it.dateKey, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))} · ${escapeHtml(formatTime(it.time))}</span>
                                ${statusBadge[it.status]}
                              </div>
                            `).join('')}
                          </div>
                        </div>
                      `;
                    }).join('') : '<p class="text-center py-4 text-slate-500 text-xs italic">Aún no hay estadísticas de medicamentos para mostrar.</p>'}
                  </div>
                </div>
              `}
            </div>
          `;
        };

        // Sub-vista 4: CURVA DE CRECIMIENTO (Opciones: Todas, Peso (kg), Altura (cm), Perímetro (cm))
        const renderCurvaPanel = () => {
          const lastG = growthList.length > 0 ? growthList[growthList.length - 1] : null;
          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-sky-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div class="flex items-center gap-2">
                  <span class="w-7 h-7 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 text-xs">
                    <i class="fa-solid fa-chart-line"></i>
                  </span>
                  <div>
                    <h4 class="text-xs font-black uppercase tracking-wider text-slate-100">📈 Curva de Crecimiento (${growthList.length})</h4>
                    <p class="text-[11px] text-slate-400">
                      ${lastG ? `Última (${escapeHtml(lastG.label)}): <strong class="text-sky-300">${escapeHtml(lastG.weight)} kg</strong> · <strong class="text-emerald-300">${escapeHtml(lastG.height)} cm</strong> · <strong class="text-purple-300">${escapeHtml(lastG.head)} cm</strong>` : 'Seguimiento de Peso, Altura y Perímetro Cefálico'}
                    </p>
                  </div>
                </div>
                <button type="button" data-action="openBabyGrowthQuickModal" data-arg="${escapeHtml(btSelectedDateKey)}" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-[11px] font-bold shadow flex items-center gap-1.5 active:scale-95">
                  <i class="fa-solid fa-plus"></i> Nueva Medición
                </button>
              </div>

              <!-- Selector de métrica del gráfico: Todas | Peso (kg) | Altura (cm) | Perímetro (cm) -->
              <div class="grid grid-cols-4 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-[11px] text-center">
                <button type="button" data-bt-growth-metric="all" class="py-1.5 px-1 rounded-lg font-bold transition-all ${metric === 'all' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Todas</button>
                <button type="button" data-bt-growth-metric="weight" class="py-1.5 px-1 rounded-lg font-bold transition-all ${metric === 'weight' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Peso (kg)</button>
                <button type="button" data-bt-growth-metric="height" class="py-1.5 px-1 rounded-lg font-bold transition-all ${metric === 'height' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Altura (cm)</button>
                <button type="button" data-bt-growth-metric="head" class="py-1.5 px-1 rounded-lg font-bold transition-all ${metric === 'head' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Perímetro (cm)</button>
              </div>

              ${growthList.length > 0 ? `
                <!-- KPIs actuales de biometría -->
                <div class="grid grid-cols-3 gap-2 text-center">
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-sky-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">⚖️ Peso Actual</span>
                    <strong class="text-sm font-black text-sky-300">${escapeHtml(lastG.weight)} kg</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-emerald-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">📏 Altura Actual</span>
                    <strong class="text-sm font-black text-emerald-300">${escapeHtml(lastG.height)} cm</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-purple-500/30">
                    <span class="text-[11px] text-slate-400 font-semibold block">🧠 Perímetro Actual</span>
                    <strong class="text-sm font-black text-purple-300">${escapeHtml(lastG.head)} cm</strong>
                  </div>
                </div>

                <div data-bt-growth-box class="relative h-56 w-full rounded-xl p-2 overflow-x-auto overflow-y-hidden" style="min-height: 224px; background: ${(typeof appTheme !== 'undefined' && appTheme === 'light') ? 'rgba(255, 255, 255, 0.90)' : 'rgba(15, 23, 42, 0.86)'}; border: 1px solid ${(typeof appTheme !== 'undefined' && appTheme === 'light') ? 'rgba(148, 163, 184, 0.55)' : 'rgba(51, 65, 85, 0.85)'};">
                  <canvas id="btGrowthCanvas"></canvas>
                </div>

                <div class="space-y-1.5 pt-1">
                  <h6 class="text-[11px] font-black uppercase tracking-wider text-slate-400 px-1">Historial de Mediciones (${growthList.length})</h6>
                  ${growthList.slice().reverse().map(g => {
                    const gDate = ensureEntryDate(g);
                    return `
                      <div class="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <div class="min-w-0">
                          <div class="flex items-center gap-1.5">
                            <span class="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30 font-black text-[11px]">${escapeHtml(g.label)}</span>
                            <span class="text-[11px] text-slate-400">📅 ${escapeHtml(gDate)}</span>
                          </div>
                          <p class="text-[11px] text-slate-200 font-semibold mt-1">⚖️ ${escapeHtml(g.weight)} kg · 📏 ${escapeHtml(g.height)} cm · 🧠 ${escapeHtml(g.head)} cm</p>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                          <button type="button" data-bt-edit-growth="${escapeHtml(g.id)}" class="w-8 h-8 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 flex items-center justify-center active:scale-95" style="width: 32px; height: 32px; background: rgba(14, 165, 233, 0.16); border: 1px solid rgba(56, 189, 248, 0.35);" title="Editar medición" aria-label="Editar medición">
                            <i class="fa-solid fa-pen text-[11px]"></i>
                          </button>
                          <button type="button" data-bt-del-growth="${escapeHtml(g.id)}" class="w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/25 text-rose-300 flex items-center justify-center active:scale-95" style="width: 32px; height: 32px; background: rgba(244, 63, 94, 0.14); border: 1px solid rgba(251, 113, 133, 0.32);" title="Eliminar medición" aria-label="Eliminar medición">
                            <i class="fa-solid fa-trash-can text-[11px]"></i>
                          </button>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : `
                <div class="bg-slate-900/60 p-6 rounded-xl border border-slate-800/80 text-center space-y-2.5">
                  <span class="text-2xl block">📈</span>
                  <p class="text-xs font-bold text-slate-300">Aún no hay mediciones en la curva de crecimiento.</p>
                  <p class="text-[11px] text-slate-400">Registra peso, altura y perímetro cefálico para generar el gráfico comparativo.</p>
                  <button type="button" data-action="openBabyGrowthQuickModal" data-arg="${escapeHtml(btSelectedDateKey)}" class="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow active:scale-95">
                    <i class="fa-solid fa-chart-line"></i> Registrar 1ª Medición
                  </button>
                </div>
              `}
            </div>
          `;
        };

        container.innerHTML = `
          <!-- Barra selectora de Estadísticas de Salud y Vacunas -->
          <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 shadow-lg space-y-2.5">
            <div>
              <h4 class="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
                <i class="fa-solid fa-chart-pie text-sky-400"></i>
                <span>Estadísticas de Salud y Vacunas</span>
              </h4>
              <p class="text-[11px] text-slate-400">Selecciona una categoría para ver sus estadísticas y registros</p>
            </div>

            <div class="grid grid-cols-4 gap-1.5">
              <button type="button" data-bt-salud-tab="control" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btSaludSubTab === 'control' ? 'bg-indigo-600 text-white shadow-md ring-1 ring-indigo-400/50' : 'bg-indigo-600/15 hover:bg-indigo-600/25 text-indigo-300 border border-indigo-500/30'}">
                <i class="fa-solid fa-calendar-check text-[11px]"></i>
                <span>Control</span>
              </button>
              <button type="button" data-bt-salud-tab="medicina" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btSaludSubTab === 'medicina' ? 'bg-blue-600 text-white shadow-md ring-1 ring-blue-400/50' : 'bg-blue-600/15 hover:bg-blue-600/25 text-blue-300 border border-blue-500/30'}">
                <i class="fa-solid fa-pills text-[11px]"></i>
                <span>Medicina</span>
              </button>
              <button type="button" data-bt-salud-tab="curva" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btSaludSubTab === 'curva' ? 'bg-sky-600 text-white shadow-md ring-1 ring-sky-400/50' : 'bg-sky-600/15 hover:bg-sky-600/25 text-sky-300 border border-sky-500/30'}">
                <i class="fa-solid fa-chart-line text-[11px]"></i>
                <span>Curva</span>
              </button>
              <button type="button" data-bt-salud-tab="vacunas" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btSaludSubTab === 'vacunas' ? 'bg-emerald-600 text-white shadow-md ring-1 ring-emerald-400/50' : 'bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-300 border border-emerald-500/30'}">
                <i class="fa-solid fa-syringe text-[11px]"></i>
                <span>Vacuna</span>
              </button>
            </div>
          </div>

          ${btSaludSubTab === 'vacunas' ? renderVacunasPanel() : ''}
          ${btSaludSubTab === 'control' ? renderControlesPanel() : ''}
          ${btSaludSubTab === 'medicina' ? renderMedicinaPanel() : ''}
          ${btSaludSubTab === 'curva' ? renderCurvaPanel() : ''}
        `;

        if (btSaludSubTab === 'curva' && growthList.length > 0) {
          requestAnimationFrame(() => initBtGrowthChart(btState, 'btGrowthCanvas'));
        }
  };
})();
