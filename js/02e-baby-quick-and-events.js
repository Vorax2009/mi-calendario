// Eventos y modal rápido de Baby Tracker (extraído de js/02-baby-tracker.js)
(function () {
  const _btCtx = window.__btSplitCtx;
  if (!_btCtx) return;
  const {
    addNewBaby, btExpandedBabyMedStats, btStore, cancelBtLiveSleep, checkAndShowRunningSleepScreenOnResume, closeBtLiveSleepScreen, getCurrentBaby, getNowTimeStr, getTodayDateKey, mapLegacyTabName, notifyBt, openBtLiveSleepScreen, openBtVaccineModal, recordBtDeletedId, renderBtMainContent, renderBtPerfil, resetBtSubTabsToFirst, saveBtState, selectBabyById, setBtActiveTab, stopAndSaveBtLiveSleep, updateBtSleepTimerDisplay
  } = _btCtx;
      function openBtQuickModal() {
        if (typeof window.openBabyRegistrationChooserFromDay === 'function') {
          window.openBabyRegistrationChooserFromDay();
        }
      }

      document.addEventListener('click', function(e) {
        const selectBabyBtn = e.target.closest('[data-bt-select-baby]');
        if (selectBabyBtn) {
          selectBabyById(selectBabyBtn.getAttribute('data-bt-select-baby'));
          return;
        }
        if (e.target.closest('[data-bt-add-baby]')) {
          addNewBaby();
          return;
        }

        const deltaBtn = e.target.closest('[data-bt-date-delta]');
        if (deltaBtn) {
          const deltaDays = parseInt(deltaBtn.getAttribute('data-bt-date-delta'), 10) || 0;
          const baseParts = String(_btCtx.btSelectedDateKey || getTodayDateKey()).split('-').map(Number);
          if (baseParts.length === 3 && baseParts.every(Number.isInteger)) {
            const dObj = new Date(baseParts[0], baseParts[1] - 1, baseParts[2] + deltaDays);
            _btCtx.btSelectedDateKey = formatDateKey(dObj.getFullYear(), dObj.getMonth(), dObj.getDate());
            renderBtMainContent();
          }
          return;
        }
        if (e.target.closest('[data-bt-goto-today]')) {
          _btCtx.btSelectedDateKey = getTodayDateKey();
          renderBtMainContent();
          return;
        }
        const selectDayKeyBtn = e.target.closest('[data-bt-select-day-key]');
        if (selectDayKeyBtn) {
          _btCtx.btSelectedDateKey = selectDayKeyBtn.getAttribute('data-bt-select-day-key');
          _btCtx.btCuidadosFilter = 'all';
          renderBtMainContent();
          return;
        }

        const tabBtn = e.target.closest('[data-bt-tab]');
        if (tabBtn) {
          const nextTab = mapLegacyTabName(tabBtn.getAttribute('data-bt-tab'));
          if (nextTab !== mapLegacyTabName(btStore.activeTab || 'cuidados')) resetBtSubTabsToFirst();
          setBtActiveTab(nextTab);
          return;
        }

        const careFilterBtn = e.target.closest('[data-bt-care-filter]');
        if (careFilterBtn) {
          _btCtx.btCuidadosFilter = careFilterBtn.getAttribute('data-bt-care-filter');
          renderBtMainContent();
          return;
        }

        const saludTabBtn = e.target.closest('[data-bt-salud-tab]');
        if (saludTabBtn) {
          _btCtx.btSaludSubTab = saludTabBtn.getAttribute('data-bt-salud-tab') || 'vacunas';
          renderBtMainContent();
          return;
        }

        const quickToggleVaxBtn = e.target.closest('[data-bt-quick-toggle-vax]');
        if (quickToggleVaxBtn) {
          e.stopPropagation();
          const vId = quickToggleVaxBtn.getAttribute('data-bt-quick-toggle-vax');
          const btSt = getCurrentBaby();
          const vaxItem = (btSt.health.vaccines || []).find(x => x.id === vId);
          if (vaxItem) {
            vaxItem.done = !vaxItem.done;
            vaxItem.updatedAt = Date.now();
            if (vaxItem.done && !vaxItem.date) {
              vaxItem.date = _btCtx.btSelectedDateKey || getTodayDateKey();
            }
            saveBtState();
            renderBtMainContent();
            notifyBt('Vacuna', vaxItem.done ? `${vaxItem.name} marcada como aplicada (${vaxItem.date})` : `${vaxItem.name} marcada como pendiente`);
          }
          return;
        }

        const ctrlSubTabBtn = e.target.closest('[data-bt-control-subtab]');
        if (ctrlSubTabBtn) {
          _btCtx.btSaludControlSubTab = ctrlSubTabBtn.getAttribute('data-bt-control-subtab') || 'upcoming';
          renderBtMainContent();
          return;
        }

        const ctrlModeBtn = e.target.closest('[data-bt-control-mode]');
        if (ctrlModeBtn) {
          _btCtx.btSaludControlStatsMode = ctrlModeBtn.getAttribute('data-bt-control-mode') || 'month';
          renderBtMainContent();
          return;
        }

        const ctrlDeltaBtn = e.target.closest('[data-bt-control-period-delta]');
        if (ctrlDeltaBtn) {
          const delta = parseInt(ctrlDeltaBtn.getAttribute('data-bt-control-period-delta'), 10) || 0;
          if (_btCtx.btSaludControlStatsMode === 'month') {
            _btCtx.btSaludControlStatsDate = new Date(_btCtx.btSaludControlStatsDate.getFullYear(), _btCtx.btSaludControlStatsDate.getMonth() + delta, 1);
          } else if (_btCtx.btSaludControlStatsMode === 'year') {
            _btCtx.btSaludControlStatsDate = new Date(_btCtx.btSaludControlStatsDate.getFullYear() + delta, _btCtx.btSaludControlStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const medSubTabBtn = e.target.closest('[data-bt-med-subtab]');
        if (medSubTabBtn) {
          _btCtx.btSaludMedSubTab = medSubTabBtn.getAttribute('data-bt-med-subtab') || 'today';
          renderBtMainContent();
          return;
        }

        const medModeBtn = e.target.closest('[data-bt-med-mode]');
        if (medModeBtn) {
          _btCtx.btSaludMedStatsMode = medModeBtn.getAttribute('data-bt-med-mode') || 'month';
          renderBtMainContent();
          return;
        }

        const medDeltaBtn = e.target.closest('[data-bt-med-period-delta]');
        if (medDeltaBtn) {
          const delta = parseInt(medDeltaBtn.getAttribute('data-bt-med-period-delta'), 10) || 0;
          if (_btCtx.btSaludMedStatsMode === 'month') {
            _btCtx.btSaludMedStatsDate = new Date(_btCtx.btSaludMedStatsDate.getFullYear(), _btCtx.btSaludMedStatsDate.getMonth() + delta, 1);
          } else if (_btCtx.btSaludMedStatsMode === 'year') {
            _btCtx.btSaludMedStatsDate = new Date(_btCtx.btSaludMedStatsDate.getFullYear() + delta, _btCtx.btSaludMedStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const medExpBtn = e.target.closest('[data-bt-toggle-medstat-exp]');
        if (medExpBtn) {
          const mId = medExpBtn.getAttribute('data-bt-toggle-medstat-exp');
          if (btExpandedBabyMedStats.has(mId)) btExpandedBabyMedStats.delete(mId);
          else btExpandedBabyMedStats.add(mId);
          renderBtMainContent();
          return;
        }

        const cuidadosTabBtn = e.target.closest('[data-bt-cuidados-tab]');
        if (cuidadosTabBtn) {
          _btCtx.btCuidadosSubTab = cuidadosTabBtn.getAttribute('data-bt-cuidados-tab') || 'comida';
          renderBtMainContent();
          return;
        }

        const feedSubTabBtn = e.target.closest('[data-bt-feed-subtab]');
        if (feedSubTabBtn) {
          _btCtx.btCuidadosFeedSubTab = feedSubTabBtn.getAttribute('data-bt-feed-subtab') || 'today';
          renderBtMainContent();
          return;
        }
        const feedModeBtn = e.target.closest('[data-bt-feed-mode]');
        if (feedModeBtn) {
          _btCtx.btCuidadosFeedStatsMode = feedModeBtn.getAttribute('data-bt-feed-mode') || 'month';
          renderBtMainContent();
          return;
        }
        const feedDeltaBtn = e.target.closest('[data-bt-feed-period-delta]');
        if (feedDeltaBtn) {
          const delta = parseInt(feedDeltaBtn.getAttribute('data-bt-feed-period-delta'), 10) || 0;
          if (_btCtx.btCuidadosFeedStatsMode === 'month') {
            _btCtx.btCuidadosFeedStatsDate = new Date(_btCtx.btCuidadosFeedStatsDate.getFullYear(), _btCtx.btCuidadosFeedStatsDate.getMonth() + delta, 1);
          } else if (_btCtx.btCuidadosFeedStatsMode === 'year') {
            _btCtx.btCuidadosFeedStatsDate = new Date(_btCtx.btCuidadosFeedStatsDate.getFullYear() + delta, _btCtx.btCuidadosFeedStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const pickupModeBtn = e.target.closest('[data-bt-pickup-mode]');
        if (pickupModeBtn) {
          _btCtx.btCuidadosPickupStatsMode = pickupModeBtn.getAttribute('data-bt-pickup-mode') || 'month';
          renderBtMainContent();
          return;
        }
        const pickupDeltaBtn = e.target.closest('[data-bt-pickup-period-delta]');
        if (pickupDeltaBtn) {
          const delta = parseInt(pickupDeltaBtn.getAttribute('data-bt-pickup-period-delta'), 10) || 0;
          if (_btCtx.btCuidadosPickupStatsMode === 'month') {
            _btCtx.btCuidadosPickupStatsDate = new Date(_btCtx.btCuidadosPickupStatsDate.getFullYear(), _btCtx.btCuidadosPickupStatsDate.getMonth() + delta, 1);
          } else if (_btCtx.btCuidadosPickupStatsMode === 'year') {
            _btCtx.btCuidadosPickupStatsDate = new Date(_btCtx.btCuidadosPickupStatsDate.getFullYear() + delta, _btCtx.btCuidadosPickupStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const canModeBtn = e.target.closest('[data-bt-can-mode]');
        if (canModeBtn) {
          _btCtx.btCuidadosCanStatsMode = canModeBtn.getAttribute('data-bt-can-mode') || 'month';
          renderBtMainContent();
          return;
        }
        const canDeltaBtn = e.target.closest('[data-bt-can-period-delta]');
        if (canDeltaBtn) {
          const delta = parseInt(canDeltaBtn.getAttribute('data-bt-can-period-delta'), 10) || 0;
          if (_btCtx.btCuidadosCanStatsMode === 'month') {
            _btCtx.btCuidadosCanStatsDate = new Date(_btCtx.btCuidadosCanStatsDate.getFullYear(), _btCtx.btCuidadosCanStatsDate.getMonth() + delta, 1);
          } else if (_btCtx.btCuidadosCanStatsMode === 'year') {
            _btCtx.btCuidadosCanStatsDate = new Date(_btCtx.btCuidadosCanStatsDate.getFullYear() + delta, _btCtx.btCuidadosCanStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const invTabBtn = e.target.closest('[data-bt-inv-tab]');
        if (invTabBtn) {
          _btCtx.btInventarioSubTab = invTabBtn.getAttribute('data-bt-inv-tab') || 'leche';
          renderBtMainContent();
          return;
        }

        const gotoInvBtn = e.target.closest('[data-bt-goto-inv]');
        if (gotoInvBtn) {
          const gotoInvTarget = gotoInvBtn.getAttribute('data-bt-goto-inv') || 'leche';
          _btCtx.btCuidadosSubTab = gotoInvTarget === 'panales' ? 'panal' : 'comida';
          if (gotoInvTarget === 'panales') _btCtx.btCuidadosDiaperSubTab = 'stock';
          else _btCtx.btCuidadosFeedSubTab = 'stock';
          setBtActiveTab('cuidados');
          return;
        }

        const milkAdjBtn = e.target.closest('[data-bt-milk-stock-adj]');
        if (milkAdjBtn) {
          const delta = parseInt(milkAdjBtn.getAttribute('data-bt-milk-stock-adj'), 10) || 0;
          const btSt = getCurrentBaby();
          if (!btSt.feeding) btSt.feeding = { milkGoalMl: 600, entries: [], milkPickups: [], formulaCans: [], milkStockAdjustment: 0 };
          btSt.feeding.milkStockAdjustment = (Number(btSt.feeding.milkStockAdjustment) || 0) + delta;
          btSt.feeding.milkStockAdjUpdatedAt = Date.now();
          saveBtState();
          renderBtMainContent();
          return;
        }

        const diaperAdjBtn = e.target.closest('[data-bt-diaper-stock-adj]');
        if (diaperAdjBtn) {
          const delta = parseInt(diaperAdjBtn.getAttribute('data-bt-diaper-stock-adj'), 10) || 0;
          const btSt = getCurrentBaby();
          if (!btSt.diapers) btSt.diapers = { entries: [], purchases: [], stockAdjustment: 0 };
          btSt.diapers.stockAdjustment = (Number(btSt.diapers.stockAdjustment) || 0) + delta;
          btSt.diapers.stockAdjUpdatedAt = Date.now();
          saveBtState();
          renderBtMainContent();
          return;
        }

        const invDiaperModeBtn = e.target.closest('[data-bt-inv-diaper-mode]');
        if (invDiaperModeBtn) {
          _btCtx.btInvDiaperStatsMode = invDiaperModeBtn.getAttribute('data-bt-inv-diaper-mode') || 'month';
          renderBtMainContent();
          return;
        }

        const invDiaperDeltaBtn = e.target.closest('[data-bt-inv-diaper-delta]');
        if (invDiaperDeltaBtn) {
          const delta = parseInt(invDiaperDeltaBtn.getAttribute('data-bt-inv-diaper-delta'), 10) || 0;
          if (_btCtx.btInvDiaperStatsMode === 'month') {
            _btCtx.btInvDiaperStatsDate = new Date(_btCtx.btInvDiaperStatsDate.getFullYear(), _btCtx.btInvDiaperStatsDate.getMonth() + delta, 1);
          } else if (_btCtx.btInvDiaperStatsMode === 'year') {
            _btCtx.btInvDiaperStatsDate = new Date(_btCtx.btInvDiaperStatsDate.getFullYear() + delta, _btCtx.btInvDiaperStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        if (e.target.closest('[data-bt-goto-diaper-stock]')) {
          _btCtx.btCuidadosSubTab = 'panal';
          _btCtx.btCuidadosDiaperSubTab = 'stock';
          setBtActiveTab('cuidados');
          return;
        }
        const diaperSubTabBtn = e.target.closest('[data-bt-diaper-subtab]');
        if (diaperSubTabBtn) {
          _btCtx.btCuidadosDiaperSubTab = diaperSubTabBtn.getAttribute('data-bt-diaper-subtab') || 'today';
          renderBtMainContent();
          return;
        }
        const diaperModeBtn = e.target.closest('[data-bt-diaper-mode]');
        if (diaperModeBtn) {
          _btCtx.btCuidadosDiaperStatsMode = diaperModeBtn.getAttribute('data-bt-diaper-mode') || 'month';
          renderBtMainContent();
          return;
        }
        const diaperDeltaBtn = e.target.closest('[data-bt-diaper-period-delta]');
        if (diaperDeltaBtn) {
          const delta = parseInt(diaperDeltaBtn.getAttribute('data-bt-diaper-period-delta'), 10) || 0;
          if (_btCtx.btCuidadosDiaperStatsMode === 'month') {
            _btCtx.btCuidadosDiaperStatsDate = new Date(_btCtx.btCuidadosDiaperStatsDate.getFullYear(), _btCtx.btCuidadosDiaperStatsDate.getMonth() + delta, 1);
          } else if (_btCtx.btCuidadosDiaperStatsMode === 'year') {
            _btCtx.btCuidadosDiaperStatsDate = new Date(_btCtx.btCuidadosDiaperStatsDate.getFullYear() + delta, _btCtx.btCuidadosDiaperStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const sleepSubTabBtn = e.target.closest('[data-bt-sleep-subtab]');
        if (sleepSubTabBtn) {
          _btCtx.btCuidadosSleepSubTab = sleepSubTabBtn.getAttribute('data-bt-sleep-subtab') || 'today';
          renderBtMainContent();
          return;
        }
        const sleepModeBtn = e.target.closest('[data-bt-sleep-mode]');
        if (sleepModeBtn) {
          _btCtx.btCuidadosSleepStatsMode = sleepModeBtn.getAttribute('data-bt-sleep-mode') || 'month';
          renderBtMainContent();
          return;
        }
        const sleepDeltaBtn = e.target.closest('[data-bt-sleep-period-delta]');
        if (sleepDeltaBtn) {
          const delta = parseInt(sleepDeltaBtn.getAttribute('data-bt-sleep-period-delta'), 10) || 0;
          if (_btCtx.btCuidadosSleepStatsMode === 'month') {
            _btCtx.btCuidadosSleepStatsDate = new Date(_btCtx.btCuidadosSleepStatsDate.getFullYear(), _btCtx.btCuidadosSleepStatsDate.getMonth() + delta, 1);
          } else if (_btCtx.btCuidadosSleepStatsMode === 'year') {
            _btCtx.btCuidadosSleepStatsDate = new Date(_btCtx.btCuidadosSleepStatsDate.getFullYear() + delta, _btCtx.btCuidadosSleepStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const btState = getCurrentBaby();
        const dateKey = _btCtx.btSelectedDateKey;

        const heroQuickBtn = e.target.closest('[data-bt-hero-quick]');
        if (heroQuickBtn) {
          e.stopPropagation();
          const act = heroQuickBtn.getAttribute('data-bt-hero-quick');
          if (act === 'milk') {
            btState.feeding.entries.push({ id: 'f_' + Date.now(), date: dateKey, time: getNowTimeStr(), kind: 'milk', amountMl: 120, label: 'Toma rápida de leche' });
            saveBtState();
            renderBtMainContent();
            notifyBt('Alimentación', `+120 ml de leche (${dateKey})`);
          } else if (act === 'diaper') {
            btState.diapers.entries.push({
              id: 'd_' + Date.now(),
              date: dateKey,
              time: getNowTimeStr(),
              type: 'Mojado',
              icon: '💧',
              note: 'Registro rápido',
              ...btDiaperStockFields(btState, btDiaperDefaultKey(btState))
            });
            saveBtState();
            renderBtMainContent();
            notifyBt('Pañales', `Pañal mojado (${dateKey})`);
          } else if (act === 'sleep') {
            if (btState.sleepTimer && btState.sleepTimer.running) {
              openBtLiveSleepScreen();
            } else {
              const hr = new Date().getHours();
              const sleepType = (hr >= 20 || hr < 7) ? 'Nocturno' : 'Siesta';
              btState.sleepTimer = {
                running: true,
                startTime: Date.now(),
                startTimeStr: getNowTimeStr(),
                startDateKey: dateKey,
                type: sleepType,
                updatedAt: Date.now()
              };
              saveBtState();
              renderBtMainContent();
              openBtLiveSleepScreen();
            }
          }
          return;
        }

        const quickFeedBtn = e.target.closest('[data-bt-quick-feed]');
        if (quickFeedBtn) {
          e.stopPropagation();
          const kind = quickFeedBtn.getAttribute('data-bt-quick-feed');
          const time = getNowTimeStr();
          if (kind === 'milk') {
            btState.feeding.entries.push({ id: 'f_' + Date.now(), date: dateKey, time, kind: 'milk', amountMl: 120, label: 'Toma rápida de leche' });
            notifyBt('Alimentación', `+120 ml de leche (${dateKey})`);
          } else if (kind === 'water') {
            btState.feeding.entries.push({ id: 'f_' + Date.now(), date: dateKey, time, kind: 'water', amountMl: 50, label: 'Agua fresca' });
            notifyBt('Hidratación', `+50 ml de agua (${dateKey})`);
          } else if (kind === 'solid') {
            btState.feeding.entries.push({ id: 'f_' + Date.now(), date: dateKey, time, kind: 'solid', amountMl: 0, label: 'Comida sólida / fruta' });
            notifyBt('Alimentación', `Comida sólida registrada (${dateKey})`);
          } else if (kind === 'breast_left' || kind === 'breast_right') {
            const sideLbl = kind === 'breast_left' ? 'Pecho izquierdo' : 'Pecho derecho';
            btState.feeding.entries.push({ id: 'f_' + Date.now(), date: dateKey, time, kind: 'milk', amountMl: 0, label: `Lactancia (${sideLbl})` });
            notifyBt('Lactancia', `${sideLbl} registrado (${time})`);
          }
          saveBtState();
          renderBtMainContent();
          return;
        }

        const quickDiaperBtn = e.target.closest('[data-bt-quick-diaper]');
        if (quickDiaperBtn) {
          e.stopPropagation();
          const type = quickDiaperBtn.getAttribute('data-bt-quick-diaper');
          const icon = type === 'Mojado' ? '💧' : (type === 'Sucio' ? '💩' : '✨');
          btState.diapers.entries.push({
            id: 'd_' + Date.now(),
            date: dateKey,
            time: getNowTimeStr(),
            type,
            icon,
            note: 'Registro rápido',
            ...btDiaperStockFields(btState, btDiaperDefaultKey(btState))
          });
          saveBtState();
          renderBtMainContent();
          notifyBt('Pañales', `Pañal ${type.toLowerCase()} (${dateKey})`);
          return;
        }

        if (e.target.closest('[data-bt-quick-action="temp"]')) {
          e.stopPropagation();
          openBtQuickModal();
          return;
        }

        const gotoEl = e.target.closest('[data-bt-goto]');
        if (gotoEl) {
          setBtActiveTab(gotoEl.getAttribute('data-bt-goto'));
          return;
        }

        const vaxOpenBtn = e.target.closest('[data-bt-open-vaccine]');
        if (vaxOpenBtn) {
          e.stopPropagation();
          openBtVaccineModal(vaxOpenBtn.getAttribute('data-bt-open-vaccine'));
          return;
        }

        const mileEl = e.target.closest('[data-bt-toggle-milestone]');
        if (mileEl) {
          const id = mileEl.getAttribute('data-bt-toggle-milestone');
          const m = btState.development.milestones.find(x => x.id === id);
          if (m) {
            m.done = !m.done;
            m.updatedAt = Date.now();
            if (m.done && !m.date) m.date = _btCtx.btSelectedDateKey || getTodayDateKey();
            saveBtState();
            renderBtMainContent();
            notifyBt('Desarrollo', m.title);
          }
          return;
        }
        const delMilestone = e.target.closest('[data-bt-del-milestone]');
        if (delMilestone) {
          const id = delMilestone.getAttribute('data-bt-del-milestone');
          recordBtDeletedId(id);
          btState.development.milestones = btState.development.milestones.filter(x => x.id !== id);
          saveBtState();
          renderBtMainContent();
          return;
        }

        const editGrowth = e.target.closest('[data-bt-edit-growth]');
        if (editGrowth) {
          const id = editGrowth.getAttribute('data-bt-edit-growth');
          if (id && typeof window.openBabyGrowthQuickModal === 'function') {
            window.openBabyGrowthQuickModal(null, id);
          }
          return;
        }

        const delGrowth = e.target.closest('[data-bt-del-growth]');
        if (delGrowth) {
          const id = delGrowth.getAttribute('data-bt-del-growth');
          const target = (btState.growth || []).find(x => x && x.id === id);
          if (!target) return;
          const doDeleteGrowth = () => {
            recordBtDeletedId(id);
            btState.growth = (btState.growth || []).filter(x => x.id !== id);
            if (btState.health && btState.growth.length > 0) {
              const sorted = btState.growth.slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
              const latest = sorted[sorted.length - 1];
              if (latest) {
                btState.health.weightKg = latest.weight;
                btState.health.heightCm = latest.height;
                btState.health.headCm = latest.head;
              }
            }
            saveBtState();
            renderBtMainContent();
            if (typeof showToast === 'function') showToast('Medición eliminada', `Se quitó el registro "${target.label || target.date || ''}".`, 'fa-trash-can', 'text-amber-400');
          };
          const desc = `¿Eliminar la medición "${target.label || target.date || 'sin etiqueta'}" (${target.weight} kg · ${target.height} cm · PC ${target.head} cm)?`;
          if (typeof showConfirmModal === 'function') {
            showConfirmModal('Eliminar medición', desc, doDeleteGrowth, 'Eliminar');
          } else if (typeof window.confirm === 'function' && window.confirm(desc)) {
            doDeleteGrowth();
          }
          return;
        }

        const delFeed = e.target.closest('[data-bt-del-feed]');
        if (delFeed) {
          const id = delFeed.getAttribute('data-bt-del-feed');
          recordBtDeletedId(id);
          btState.feeding.entries = btState.feeding.entries.filter(x => x.id !== id);
          saveBtState();
          renderBtMainContent();
          return;
        }
        const delMilkPickup = e.target.closest('[data-bt-del-milkpickup]');
        if (delMilkPickup) {
          const id = delMilkPickup.getAttribute('data-bt-del-milkpickup');
          if (btState.feeding && Array.isArray(btState.feeding.milkPickups)) {
            recordBtDeletedId(id);
            btState.feeding.milkPickups = btState.feeding.milkPickups.filter(x => x && x.id !== id);
            saveBtState();
            renderBtMainContent();
            notifyBt('Retiro eliminado', 'Se eliminó el registro de retiro de leche');
          }
          return;
        }
        const finishCanBtn = e.target.closest('[data-bt-finish-can]');
        if (finishCanBtn) {
          const id = finishCanBtn.getAttribute('data-bt-finish-can');
          if (btState.feeding && Array.isArray(btState.feeding.formulaCans)) {
            const targetCan = btState.feeding.formulaCans.find(x => x && x.id === id);
            if (targetCan) {
              targetCan.status = 'finished';
              targetCan.updatedAt = Date.now();
              targetCan.finishedDate = getTodayDateKey();
              saveBtState();
              renderBtMainContent();
              notifyBt('Tarro finalizado', `${targetCan.brand} marcado como terminado hoy`);
            }
          }
          return;
        }
        const delCanBtn = e.target.closest('[data-bt-del-can]');
        if (delCanBtn) {
          const id = delCanBtn.getAttribute('data-bt-del-can');
          if (btState.feeding && Array.isArray(btState.feeding.formulaCans)) {
            recordBtDeletedId(id);
            btState.feeding.formulaCans = btState.feeding.formulaCans.filter(x => x && x.id !== id);
            saveBtState();
            renderBtMainContent();
            notifyBt('Tarro eliminado', 'Se eliminó el registro del tarro');
          }
          return;
        }
        const delDiaperPurchaseBtn = e.target.closest('[data-bt-del-diaperpurchase]');
        if (delDiaperPurchaseBtn) {
          const id = delDiaperPurchaseBtn.getAttribute('data-bt-del-diaperpurchase');
          if (btState.diapers && Array.isArray(btState.diapers.purchases)) {
            recordBtDeletedId(id);
            btState.diapers.purchases = btState.diapers.purchases.filter(x => x && x.id !== id);
            saveBtState();
            renderBtMainContent();
            notifyBt('Paquete eliminado', 'Se actualizó el stock de pañales');
          }
          return;
        }
        const delHealth = e.target.closest('[data-bt-del-health]');
        if (delHealth) {
          const id = delHealth.getAttribute('data-bt-del-health');
          btState.health.logs = btState.health.logs.filter(x => x.id !== id);
          saveBtState();
          renderBtMainContent();
          return;
        }
        const delSleep = e.target.closest('[data-bt-del-sleep]');
        if (delSleep) {
          const id = delSleep.getAttribute('data-bt-del-sleep');
          recordBtDeletedId(id);
          btState.sleep.entries = btState.sleep.entries.filter(x => x.id !== id);
          saveBtState();
          renderBtMainContent();
          return;
        }
        const delDiaper = e.target.closest('[data-bt-del-diaper]');
        if (delDiaper) {
          const id = delDiaper.getAttribute('data-bt-del-diaper');
          recordBtDeletedId(id);
          btState.diapers.entries = btState.diapers.entries.filter(x => x.id !== id);
          saveBtState();
          renderBtMainContent();
          return;
        }

        const toggleControlBtn = e.target.closest('[data-bt-toggle-medcontrol]');
        if (toggleControlBtn) {
          const id = toggleControlBtn.getAttribute('data-bt-toggle-medcontrol');
          const ctrl = (btState.health.medicalControls || []).find(c => c.id === id);
          if (ctrl) {
            ctrl.attended = !ctrl.attended;
            ctrl.updatedAt = Date.now();
            saveBtState();
            renderBtMainContent();
            notifyBt('Control médico', ctrl.attended ? 'Marcado como realizado' : 'Marcado como pendiente');
          }
          return;
        }
        const delControlBtn = e.target.closest('[data-bt-del-medcontrol]');
        if (delControlBtn) {
          const id = delControlBtn.getAttribute('data-bt-del-medcontrol');
          recordBtDeletedId(id);
          btState.health.medicalControls = (btState.health.medicalControls || []).filter(c => c.id !== id);
          saveBtState();
          renderBtMainContent();
          notifyBt('Control médico', 'Registro eliminado');
          return;
        }

        const toggleDoseBtn = e.target.closest('[data-bt-toggle-babydose]');
        if (toggleDoseBtn) {
          const logKey = toggleDoseBtn.getAttribute('data-bt-toggle-babydose');
          if (!btState.health.medLogs) btState.health.medLogs = {};
          btState.health.medLogs[logKey] = !btState.health.medLogs[logKey];
          saveBtState();
          renderBtMainContent();
          notifyBt('Medicamento', btState.health.medLogs[logKey] ? 'Toma registrada como completada' : 'Toma marcada como pendiente');
          return;
        }
        const delMedBtn = e.target.closest('[data-bt-del-babymed]');
        if (delMedBtn) {
          const id = delMedBtn.getAttribute('data-bt-del-babymed');
          recordBtDeletedId(id);
          btState.health.medications = (btState.health.medications || []).filter(m => m.id !== id);
          saveBtState();
          renderBtMainContent();
          notifyBt('Medicamento', 'Tratamiento eliminado');
          return;
        }

        const openLiveSleepBtn = e.target.closest('[data-bt-open-live-sleep]');
        if (openLiveSleepBtn) {
          openBtLiveSleepScreen();
          return;
        }
        const startSleepBtn = e.target.closest('[data-bt-start-sleep]');
        if (startSleepBtn) {
          const type = startSleepBtn.getAttribute('data-bt-start-sleep');
          btState.sleepTimer = {
            running: true,
            startTime: Date.now(),
            startTimeStr: getNowTimeStr(),
            startDateKey: dateKey,
            type,
            updatedAt: Date.now()
          };
          saveBtState();
          renderBtMainContent();
          openBtLiveSleepScreen();
          notifyBt('Sueño en vivo', `Cronómetro de ${type.toLowerCase()} iniciado`);
          return;
        }
        if (e.target.closest('#btStopSleepBtn')) {
          stopAndSaveBtLiveSleep();
          return;
        }

        const metricBtn = e.target.closest('[data-bt-growth-metric]');
        if (metricBtn) {
          btStore.growthChartMetric = metricBtn.getAttribute('data-bt-growth-metric');
          saveBtState();
          renderBtMainContent();
          return;
        }

      });

      document.addEventListener('change', function(e) {
        if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-bt-diaper-active')) {
          const b = getCurrentBaby();
          if (b) {
            if (!b.diapers) b.diapers = { entries: [], purchases: [], stockAdjustment: 0 };
            b.diapers.activeStockKey = e.target.value || '';
            b.diapers.activeStockUpdatedAt = Date.now();
            saveBtState();
            renderBtMainContent();
          }
          return;
        }
        if (e.target && e.target.id === 'btDateNavigatorInput') {
          const val = e.target.value;
          if (val && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
            _btCtx.btSelectedDateKey = val;
            renderBtMainContent();
          }
        }
      });

      document.addEventListener('DOMContentLoaded', function() {
        window.openBabyProfileModal = async function () {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('baby-profile-modal');
          const m = document.getElementById('baby-profile-modal');
          const b = document.getElementById('baby-profile-modal-body');
          if (!m || !b) return;
          renderBtPerfil(b);
          m.classList.remove('hidden');
        };
        window.closeBabyProfileModal = function () {
          const m = document.getElementById('baby-profile-modal');
          if (m) m.classList.add('hidden');
        };
        window.addNewBabyProfile = addNewBaby;

        const editBtn = document.getElementById('btBtnEditProfile');
        if (editBtn) editBtn.addEventListener('click', () => window.openBabyProfileModal());
        const avatarEl = document.getElementById('btProfileAvatar');
        if (avatarEl) avatarEl.addEventListener('click', () => window.openBabyProfileModal());
        const heightCard = document.getElementById('btStatHeightCard');
        if (heightCard) heightCard.addEventListener('click', () => openBabyGrowthQuickModal());
        const weightCard = document.getElementById('btStatWeightCard');
        if (weightCard) weightCard.addEventListener('click', () => openBabyGrowthQuickModal());
        const zodiacCard = document.getElementById('btStatZodiacCard');
        if (zodiacCard) zodiacCard.addEventListener('click', () => window.openBabyProfileModal());
        const chineseCard = document.getElementById('btStatChineseCard');
        if (chineseCard) chineseCard.addEventListener('click', () => window.openBabyProfileModal());

        const liveStopSaveBtn = document.getElementById('btLiveSleepStopSaveBtn');
        if (liveStopSaveBtn) liveStopSaveBtn.addEventListener('click', () => stopAndSaveBtLiveSleep());
        const liveMinimizeBtn = document.getElementById('btLiveSleepMinimizeBtn');
        if (liveMinimizeBtn) liveMinimizeBtn.addEventListener('click', closeBtLiveSleepScreen);
        const liveCloseTopBtn = document.getElementById('btLiveSleepCloseTopBtn');
        if (liveCloseTopBtn) liveCloseTopBtn.addEventListener('click', closeBtLiveSleepScreen);
        const liveCancelBtn = document.getElementById('btLiveSleepCancelTimerBtn');
        if (liveCancelBtn) liveCancelBtn.addEventListener('click', cancelBtLiveSleep);

        const bannerOpenBtn = document.getElementById('btOpenLiveSleepScreenFromBannerBtn');
        if (bannerOpenBtn) bannerOpenBtn.addEventListener('click', openBtLiveSleepScreen);
        const bannerExpandBtn = document.getElementById('btBannerExpandSleepBtn');
        if (bannerExpandBtn) bannerExpandBtn.addEventListener('click', openBtLiveSleepScreen);
        const bannerStopBtn = document.getElementById('btBannerStopSleepBtn');
        if (bannerStopBtn) bannerStopBtn.addEventListener('click', () => stopAndSaveBtLiveSleep());

        if (_btCtx.btSleepInterval) clearInterval(_btCtx.btSleepInterval);
        _btCtx.btSleepInterval = setInterval(updateBtSleepTimerDisplay, 1000);

        // Si había un cronómetro de sueño en vivo activo al abrir la app, mostrar de inmediato la pantalla del cronómetro
        checkAndShowRunningSleepScreenOnResume();

      });

      document.addEventListener('visibilitychange', function() {
        if (document.visibilityState === 'visible') {
          checkAndShowRunningSleepScreenOnResume();

        }
      });

      window.addEventListener('pageshow', function() {
        checkAndShowRunningSleepScreenOnResume();
      });




  window.__btSplitOpenQuickModal = openBtQuickModal;
})();
