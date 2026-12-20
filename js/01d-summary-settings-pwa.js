/* Vista Resumen, Ajustes y PWA (dividido desde 01c-day-modal-and-pwa.js en v380) */
    function changeSummaryPeriod(delta) {
      window._manualSummaryNav = true;
      if (summaryMode === 'month') {
        const target = new Date(summaryDate.getFullYear(), summaryDate.getMonth() + delta, 1);
        summaryDate = createLocalDate(target.getFullYear(), target.getMonth(), 1);
      } else if (summaryMode === 'year') {
        summaryDate = createLocalDate(summaryDate.getFullYear() + delta, summaryDate.getMonth(), 1);
      }
      renderSummaryView();
    }

    function setSummaryMode(mode) {
      summaryMode = mode;
      document.querySelectorAll('#summary-mode-month, #summary-mode-year, #summary-mode-all, #summary-mode-vehicles').forEach(btn => {
        btn.className = "py-1.5 text-xs font-bold rounded-lg text-slate-400 hover:text-slate-200 transition-all";
        btn.setAttribute('aria-selected', 'false');
      });
      const activeBtn = document.getElementById(`summary-mode-${mode}`);
      if (activeBtn) {
        activeBtn.className = "py-1.5 text-xs font-bold rounded-lg bg-teal-600 text-white transition-all shadow";
        activeBtn.setAttribute('aria-selected', 'true');
      }
      renderSummaryView();
    }

    function renderSummaryView() {
      summaryCategory = 'labels';
      const breakdownContainer = document.getElementById('summary-stats-breakdown');
      const bannerTitle = document.getElementById('summary-period-title');
      const headerName = document.getElementById('summary-header-name');
      const headerTime = document.getElementById('summary-header-time');
      if (headerName) {
        headerName.textContent = 'Nota';
        headerName.className = 'col-span-8';
      }
      if (headerTime) headerTime.classList.add('hidden');
      const countHeader = document.querySelector('#summary-table-header > div:nth-child(2)');
      if (countHeader) countHeader.className = 'col-span-4 text-center';
      const globalTime = document.getElementById('summary-global-time-wrapper');
      if (globalTime) globalTime.classList.add('hidden');

      if (summaryMode === 'month') {
        bannerTitle.textContent = `${monthNames[summaryDate.getMonth()]} ${summaryDate.getFullYear()}`;
      } else if (summaryMode === 'year') {
        bannerTitle.textContent = `${summaryDate.getFullYear()}`;
      } else {
        bannerTitle.textContent = `HISTÓRICO COMPLETO`;
      }

      breakdownContainer.innerHTML = '';
      const statsMap = {};
      const _noteQ = (document.getElementById('notes-local-search')?.value || '').trim().toLowerCase();

      Object.keys(dayDataMap).forEach(dateKey => {
        const parts = dateKey.split('-').map(Number);
        const y = parts[0], m = parts[1] - 1, d = parts[2];
        const dateObj = new Date(y, m, d);

        let inRange = false;
        if (summaryMode === 'month') {
          inRange = (y === summaryDate.getFullYear() && m === summaryDate.getMonth());
        } else if (summaryMode === 'year') {
          inRange = (y === summaryDate.getFullYear());
        } else {
          inRange = true;
        }
        if (inRange && Array.isArray(dayDataMap[dateKey])) {
          dayDataMap[dateKey].forEach(n => {
            if (!isRegularNote(n)) return;
              const name = n.title || n.text || 'Sin Título';
              if (_noteQ) {
                const hay = (name + ' ' + (n.description || '') + ' ' + (n.text || '')).toLowerCase();
                if (!hay.includes(_noteQ)) return;
              }
              if (_otNotesColorFilter && String(n.color || '#14B8A6').toUpperCase() !== _otNotesColorFilter.toUpperCase()) return;
              if (!statsMap[name]) {
                statsMap[name] = {
                  count: 0,
                  hours: 0,
                  mins: 0,
                  color: n.color || '#14B8A6',
                  items: []
                };
              }
              statsMap[name].count += 1;
              statsMap[name].hours += (n.hours || 0);
              statsMap[name].mins += (n.mins || 0);
              statsMap[name].items.push({ dateKey, dateObj, note: n });
          });
        }
      });

      let totalGlobalMins = 0;
      let totalGlobalCount = 0;

      Object.keys(statsMap).forEach((name, idx) => {
        const data = statsMap[name];
        const totalMins = data.hours * 60 + data.mins;
        totalGlobalMins += totalMins;
        totalGlobalCount += data.count;

        const formatH = Math.floor(totalMins / 60);
        const formatM = totalMins % 60;

        const groupDiv = document.createElement('div');
        groupDiv.className = 'rounded-lg bg-slate-900 border border-slate-800 overflow-hidden';

        const mainHeader = document.createElement('div');
        mainHeader.className = 'grid grid-cols-12 text-xs items-center p-2.5 cursor-pointer hover:bg-slate-800/60 transition-colors select-none font-bold text-slate-200';
        mainHeader.innerHTML = `
          <div class="col-span-8 flex items-center gap-2 truncate">
            <i class="fa-solid fa-chevron-right text-[11px] text-slate-400 transition-transform duration-200 chevron-icon"></i>
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${safeColor(data.color, '#14B8A6')}"></span>
            <span class="truncate">${escapeHtml(name)}</span>
          </div>
          <div class="col-span-4 text-center text-slate-300 font-semibold">${data.count} ${data.count === 1 ? 'vez' : 'veces'}</div>
        `;

        const detailsContainer = document.createElement('div');
        detailsContainer.className = 'hidden bg-slate-950/70 border-t border-slate-800 p-2 space-y-1.5';

          data.items.forEach(i => {
            const dateRow = document.createElement('div');
            dateRow.className = 'p-2 rounded bg-slate-900 border border-slate-800 hover:border-slate-700 cursor-pointer text-[11px]';
            window.otSetClick(dateRow, (e) => {
              e.stopPropagation();
              jumpToSpecificDate(i.dateObj.getFullYear(), i.dateObj.getMonth(), i.dateObj.getDate());
            });

            const d = i.dateObj.getDate();
            const m = i.dateObj.getMonth() + 1;
            const yStr = i.dateObj.getFullYear();

            dateRow.innerHTML = `
              <div class="flex items-center justify-between font-bold text-slate-200">
                <span class="flex items-center gap-1.5"><i class="fa-regular fa-calendar text-teal-400"></i> ${d}/${m}/${yStr}</span>
                ${i.note.noteTime ? `<span class="text-teal-300 font-mono"><i class="fa-regular fa-clock"></i> ${escapeHtml(formatTime(i.note.noteTime))}</span>` : ''}
              </div>
              ${i.note.description ? `<p class="text-[11px] text-slate-400 italic mt-1 font-sans pl-4 border-l border-teal-500/30">${escapeHtml(i.note.description)}</p>` : ''}
            `;
            detailsContainer.appendChild(dateRow);
          });

        window.otSetClick(mainHeader, () => {
          const isHidden = detailsContainer.classList.contains('hidden');
          detailsContainer.classList.toggle('hidden', !isHidden);
          const icon = mainHeader.querySelector('.chevron-icon');
          if (icon) icon.style.transform = isHidden ? 'rotate(90deg)' : 'rotate(0deg)';
        });

        groupDiv.appendChild(mainHeader);
        groupDiv.appendChild(detailsContainer);
        breakdownContainer.appendChild(groupDiv);
      });

      if (Object.keys(statsMap).length === 0 && summaryMode === 'month' && !window._manualSummaryNav) {
        const allNoteDates = Object.keys(dayDataMap).filter(k => Array.isArray(dayDataMap[k]) && dayDataMap[k].some(isRegularNote)).sort();
        if (allNoteDates.length > 0) {
          const latestKey = allNoteDates[allNoteDates.length - 1];
          const [ly, lm] = latestKey.split('-').map(Number);
          if (ly && lm && (ly !== summaryDate.getFullYear() || (lm - 1) !== summaryDate.getMonth())) {
            summaryDate = createLocalDate(ly, lm - 1, 1);
            window._manualSummaryNav = true;
            renderSummaryView();
            window._manualSummaryNav = false;
            return;
          }
        }
      }
      if (Object.keys(statsMap).length === 0) {
        breakdownContainer.innerHTML = `
          <div class="text-center py-4 text-slate-500 text-xs italic">
            No hay registros para este período.
          </div>
        `;
      }

      const gH = Math.floor(totalGlobalMins / 60);
      const gM = totalGlobalMins % 60;
      document.getElementById('summary-global-time').textContent = `${gH}h ${gM}m`;
      if (_noteQ && totalGlobalCount === 0 && summaryMode !== 'all') {
        setSummaryMode('all');
        return;
      }
      document.getElementById('summary-global-count').textContent = `${totalGlobalCount} ${summaryCategory === 'turns' ? 'Turnos' : 'Notas'}`;

      renderNearbyNotes();
    }

    function renderNearbyNotes() {
      const container = document.getElementById('nearby-notes-list');
      const titleEl = document.getElementById('nearby-section-title');
      if (!container) return;
      container.innerHTML = '';

      const isTurnsTab = summaryCategory === 'turns';
      if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-clock text-teal-400"></i><span>${isTurnsTab ? 'TURNOS CERCANOS' : 'NOTAS CERCANAS'}</span>`;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const items = [];

      Object.keys(dayDataMap).forEach(key => {
        const parts = key.split('-').map(Number);
        const itemDate = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
        const diffDays = Math.round((itemDate - today) / (1000 * 60 * 60 * 24));

        const inRange = notesTab === 'next' && diffDays >= 0;

        if (inRange && Array.isArray(dayDataMap[key])) {
          dayDataMap[key].forEach(n => {
            if (!isRegularNote(n)) return;
            items.push({ date: itemDate, key: key, note: n });
          });
        }
      });

      items.sort((a, b) => a.date - b.date);

      if (items.length === 0) {
        container.innerHTML = `
          <div class="text-center py-3 text-slate-500 text-xs italic">
            No hay ${isTurnsTab ? 'turnos cercanos' : 'notas cercanas'} próximos.
          </div>
        `;
        return;
      }

      items.slice(0, 5).forEach(i => {
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs cursor-pointer hover:border-slate-700 transition-colors';
        
        const d = i.date.getDate();
        const m = i.date.getMonth() + 1;
        const yStr = String(i.date.getFullYear()).slice(-2);

        window.otSetClick(row, () => {
          jumpToSpecificDate(i.date.getFullYear(), i.date.getMonth(), i.date.getDate());
        });

        row.innerHTML = `
          <div class="flex items-center gap-2 font-bold text-slate-200">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${safeColor(i.note.color, '#14B8A6')}"></span>
            <span>${escapeHtml(i.note.title || i.note.text)}</span>
            ${i.note.isShift ? `<span class="text-[11px] px-1.5 py-0.5 rounded bg-purple-900/60 text-purple-300 font-semibold border border-purple-700/50">${escapeHtml(i.note.shiftType || 'Turno')}</span>` : ''}
          </div>
          <span class="flex items-center gap-1.5">
            ${!i.note.isShift && i.note.noteTime ? `<span class="text-[11px] text-teal-300 font-mono"><i class="fa-regular fa-clock"></i> ${escapeHtml(formatTime(i.note.noteTime))}</span>` : ''}
            <span class="text-[11px] text-slate-400 font-mono bg-slate-950 px-2 py-0.5 rounded border border-slate-800">${d}/${m}/${yStr}</span>
          </span>
        `;
        container.appendChild(row);
      });
    }

// [Modularizado -> js/35-turns-birthdays-views.js]

    async function openSettingsModal() {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('settings-modal');
      if (typeof window.refreshV117SettingsUI === 'function') window.refreshV117SettingsUI();
      if (typeof applyTabVisibility === 'function') applyTabVisibility();
      if (typeof updatePlanStatusUI === 'function') updatePlanStatusUI();
      document.getElementById('time-format-setting').value = timeFormat;
      const themeSel = document.getElementById('app-theme-setting');
      if (themeSel) themeSel.value = appTheme;
      const weekStartSel = document.getElementById('week-start-setting');
      if (weekStartSel) weekStartSel.value = String(weekStart);
      syncHolidayUIControls();
      applyTabVisibility();
      updateStorageStatus();
      if (typeof syncUndoSafetyBackupButton === 'function') syncUndoSafetyBackupButton();
      if (typeof window.updateNativeAlarmsStatusUI === 'function') window.updateNativeAlarmsStatusUI();
      if (typeof window.renderBgThemePicker === 'function') window.renderBgThemePicker();
      if (typeof window.backToSettingsHome === 'function') window.backToSettingsHome();
      document.getElementById('settings-modal').classList.remove('hidden');
      document.getElementById('settings-modal').classList.add('flex');
      const settingsBody = document.querySelector('#settings-modal .overflow-y-auto');
      if (settingsBody) settingsBody.scrollTop = 0;
    }

    function closeSettingsModal(forceAll) {
      const wrap = document.getElementById('settings-subview-wrap');
      if (forceAll !== true && wrap && !wrap.classList.contains('hidden')) {
        if (typeof window.backToSettingsHome === 'function') window.backToSettingsHome();
        return;
      }
      document.getElementById('settings-modal').classList.add('hidden');
      document.getElementById('settings-modal').classList.remove('flex');
    }

    async function openPrivacyPolicyModal() {
      if (typeof window.otEnsureModal === 'function' && window.otModalLoaders && window.otModalLoaders['privacy-medical-modal']) {
        await window.otEnsureModal('privacy-medical-modal', window.otModalLoaders['privacy-medical-modal']);
      }
      const m = document.getElementById('privacy-medical-modal');
      if (!m) return;
      if (m.parentNode !== document.body) document.body.appendChild(m);
      m.style.zIndex = '200';
      m.classList.remove('hidden');
      m.classList.add('flex');
    }

    function closePrivacyPolicyModal() {
      const m = document.getElementById('privacy-medical-modal');
      if (!m) return;
      m.classList.add('hidden');
      m.classList.remove('flex');
    }

// [Modularizado -> js/34-backup-share.js]

    function injectInlineManifest() {
      if (!/^https?:$/.test(location.protocol) || document.querySelector('link[rel="manifest"]')) return;
      try {
        const manifest = {
          name: 'OmniTask: Turnos, Salud y Bebé',
          short_name: 'OmniTask',
          start_url: location.href.split('#')[0],
          scope: location.href.split('#')[0].replace(/[^/]*$/, ''),
          display: 'standalone',
          background_color: '#0f172a',
          theme_color: '#0f172a',
          icons: [{ src: './omnitask-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }]
        };
        const link = document.createElement('link');
        link.rel = 'manifest';
        link.href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
        document.head.appendChild(link);
      } catch (error) {
        console.warn('No se pudo crear el manifest incrustado:', error);
      }
    }

    function initPWAAndServiceWorker() {
      injectInlineManifest();
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        const installBtn = document.getElementById('pwa-install-btn');
        if (installBtn) installBtn.classList.remove('hidden');
      });

      const isNativeCap = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
      if (!isNativeCap && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
            .then((registration) => {
              console.info('Service Worker activo:', registration.scope);
            })
            .catch(error => console.warn('Service worker opcional no registrado:', error.message || error));
        });
      }
    }

    function installPWA() {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then((choiceResult) => {
          if (choiceResult.outcome === 'accepted') {
            const installBtn = document.getElementById('pwa-install-btn');
            if (installBtn) installBtn.classList.add('hidden');
          }
          deferredPrompt = null;
        });
      }
    }


    // Generador de ciclos rotativos de turnos movido a js/30-shift-cycles.js

    // escapeHtml() provisto por js/00-boot-splash.js
