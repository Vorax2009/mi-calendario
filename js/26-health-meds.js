// Módulo independiente: Salud, Medicamentos y Estadísticas Médicas
    function switchMedSubTab(tab) {
      if (tab !== 'hoy' && tab !== 'stats') return;
      if (tab !== 'stats') {
        const now = new Date();
        healthControlStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
        healthControlStatsMode = 'month';
      }
      activeHealthControlSubTab = tab;
      document.getElementById('healthControlSubTabs').classList.remove('hidden');
      document.getElementById('medicationSubTabs').classList.add('hidden');
      ['medSubViewHoy', 'medSubViewStats', 'medSubViewMeds', 'medicationViewToday', 'medicationViewStats'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });

      ['medSubTabHoy', 'medSubTabMeds'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.className = "flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all";
      });

      ['medRegistrationControl', 'medRegistrationMeds'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.className = "flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all";
      });
      document.getElementById('medRegistrationControl').className = "flex-1 py-1.5 rounded-lg font-bold bg-blue-600 text-white transition-all shadow";

      if (tab === 'hoy') {
        document.getElementById('medSubViewHoy').classList.remove('hidden');
        document.getElementById('medSubTabHoy').className = "flex-1 py-1.5 rounded-lg font-bold bg-blue-600 text-white transition-all shadow";
        renderUpcomingHealthControls();
      } else if (tab === 'stats') {
        document.getElementById('medSubViewStats').classList.remove('hidden');
        document.getElementById('medSubTabMeds').className = "flex-1 py-1.5 rounded-lg font-bold bg-blue-600 text-white transition-all shadow";
        renderHealthControlStats();
      }
      ['medSubViewHoy', 'medSubViewStats'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.scrollTop = 0;
      });
    }

    function switchMedRegistration(tab) {
      const now = new Date();
      const cycBox = document.getElementById('medSubViewCycle');
      const cycBtn = document.getElementById('medRegistrationCycle');
      if (cycBox) cycBox.classList.add('hidden');
      if (cycBtn) cycBtn.className = cycBtn.classList.contains('hidden')
        ? 'hidden flex-1 py-2 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all'
        : 'flex-1 py-2 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
      if (tab === 'cycle') {
        activeMedRegistration = 'cycle';
        document.getElementById('healthControlSubTabs').classList.add('hidden');
        document.getElementById('medicationSubTabs').classList.add('hidden');
        ['medSubViewHoy', 'medSubViewStats', 'medSubViewMeds', 'medicationViewToday', 'medicationViewStats'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.classList.add('hidden');
        });
        document.getElementById('medRegistrationControl').className = 'flex-1 py-2 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
        document.getElementById('medRegistrationMeds').className = 'flex-1 py-2 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
        if (cycBtn) cycBtn.className = 'flex-1 py-2 rounded-lg font-bold bg-rose-600 text-white transition-all shadow';
        if (cycBox) cycBox.classList.remove('hidden');
        if (typeof window.renderHealthCycleView === 'function') window.renderHealthCycleView();
        return;
      }
      if (tab === 'control') {
        if (activeMedRegistration !== 'control') {
          healthControlStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
          healthControlStatsMode = 'month';
        }
        activeMedRegistration = 'control';
        switchMedSubTab(activeHealthControlSubTab);
        return;
      }

      if (activeMedRegistration !== 'meds') {
        medStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
        medStatsMode = 'month';
      }
      activeMedRegistration = 'meds';
      document.getElementById('healthControlSubTabs').classList.add('hidden');
      document.getElementById('medicationSubTabs').classList.remove('hidden');
      ['medSubViewHoy', 'medSubViewStats', 'medSubViewMeds', 'medicationViewToday', 'medicationViewStats'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      document.getElementById('medRegistrationControl').className = "flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all";
      document.getElementById('medRegistrationMeds').className = "flex-1 py-1.5 rounded-lg font-bold bg-blue-600 text-white transition-all shadow";
      switchMedicationSubTab(activeMedicationSubTab);
    }

    function switchMedicationSubTab(tab) {
      if (!['today', 'treatments', 'stats'].includes(tab)) return;
      if (tab !== 'stats') {
        const now = new Date();
        medStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
        medStatsMode = 'month';
      }
      activeMedicationSubTab = tab;
      document.getElementById('healthControlSubTabs').classList.add('hidden');
      document.getElementById('medicationSubTabs').classList.remove('hidden');
      ['medSubViewHoy', 'medSubViewStats', 'medSubViewMeds', 'medicationViewToday', 'medicationViewStats'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      ['medicationTabToday', 'medicationTabTreatments', 'medicationTabStats'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.className = 'flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
      });

      const selectedTab = {
        today: ['medicationTabToday', 'medicationViewToday'],
        treatments: ['medicationTabTreatments', 'medSubViewMeds'],
        stats: ['medicationTabStats', 'medicationViewStats']
      }[tab];
      document.getElementById(selectedTab[0]).className = 'flex-1 py-1.5 rounded-lg font-bold bg-blue-600 text-white transition-all shadow';
      document.getElementById(selectedTab[1]).classList.remove('hidden');

      if (tab === 'today') renderTodayMedView();
      else if (tab === 'stats') renderMedicationStats();
      else renderAllMedsList();
      ['medicationViewToday', 'medSubViewMeds', 'allMedsList', 'medicationViewStats'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.scrollTop = 0;
      });
    }

    function renderMedsView() {
      if (typeof window.renderHealthPatientsBar === 'function') window.renderHealthPatientsBar();
      switchMedRegistration(activeMedRegistration);
      const todayEl = document.getElementById('todayMedFullDate');
      if (todayEl) {
        todayEl.textContent = new Date().toLocaleDateString('es-ES', {
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
      }
      renderTodayMedView();
      renderUpcomingHealthControls();
      renderHealthControlStats();
      renderMedCalendar();
      renderAllMedsList();
      renderMedicationStats();
    }

    async function openMedModal(editId = null, presetDateKey = null) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('medModal');
      const modal = document.getElementById('medModal');
      const form = document.getElementById('medForm');
      const _editMObj = editId ? medications.find(m => m.id === editId) : null;
      populateHealthPatientSelect('medPatientSelectWrap', 'medPatientSelect', _editMObj && _editMObj.patientId);
      form.reset();
      document.getElementById('doseCalcResult').classList.add('hidden');

      if (editId) {
        const med = medications.find(m => m.id === editId);
        if (med) {
          document.getElementById('medModalTitle').innerHTML = '<i class="fa-solid fa-pen-to-square text-blue-400"></i> Editar Medicamento';
          document.getElementById('medId').value = med.id;
          document.getElementById('medName').value = med.name;
          document.getElementById('medPerson').value = med.person || '';
          document.getElementById('medDoseVal').value = med.doseVal || '';
          document.getElementById('medDoseUnit').value = med.doseUnit || 'mg';
          document.getElementById('medFormType').value = med.formType || '';
          document.getElementById('medTime').value = med.time;
          document.getElementById('medFrequency').value = med.frequency;
          document.getElementById('medStartDate').value = med.startDate;
          document.getElementById('medDuration').value = med.duration;
          document.getElementById('medNotes').value = med.notes || '';
          const mAlEn = document.getElementById('medAlarmEnabled');
          if (mAlEn) mAlEn.checked = !!med.alarmEnabled;
          const mStockEl = document.getElementById('medStockRemaining');
          if (mStockEl) mStockEl.value = (typeof med.stockRemaining === 'number' && !isNaN(med.stockRemaining)) ? String(med.stockRemaining) : '';
          calculateDoseHelper();
        }
      } else {
        document.getElementById('medModalTitle').innerHTML = '<i class="fa-solid fa-pills text-blue-400"></i> Registrar Medicamento';
        document.getElementById('medId').value = '';
        const todayStr = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey))
          ? presetDateKey
          : formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
        document.getElementById('medStartDate').value = todayStr;
        document.getElementById('medTime').value = '08:00';
        const mAlEn = document.getElementById('medAlarmEnabled');
        if (mAlEn) mAlEn.checked = true;
        const mStockEl = document.getElementById('medStockRemaining');
        if (mStockEl) mStockEl.value = '';
        const pInput = document.getElementById('medPerson');
        if (pInput && typeof window.getActiveHealthPatient === 'function') {
          const ap = window.getActiveHealthPatient();
          if (ap && ap.name) pInput.value = ap.name;
        }
      }

      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeMedModal() {
      const modal = document.getElementById('medModal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function inferMedFormKind(formType) {
      return /comprimidos?|tabletas?|pastillas?|comp\b/i.test(formType) ? 'tablet' : 'liquid';
    }

    function parseDoseNum(str) {
      let s = String(str || '').trim();
      if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
      s = s.replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1').replace(',', '.');
      return parseFloat(s);
    }

    function getDoseCalculation(doseValue, doseUnit, formType) {
      const dose = parseDoseNum(doseValue);
      const rawForm = String(formType || '');
      const normalizedForm = rawForm.toLowerCase().replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1').replace(/,/g, '.');
      if (!Number.isFinite(dose) || dose <= 0 || doseUnit !== 'mg') return null;

      // Rechazar presentaciones compuestas (ej: 400 mg / 57 mg / 5 ml) para evitar usar el componente secundario
      const mgMatches = normalizedForm.match(/\d+(?:\.\d+)?\s*mg\b/gi);
      if (mgMatches && mgMatches.length > 1) return null;

      if (inferMedFormKind(normalizedForm) === 'tablet') {
        const tabletMatch = normalizedForm.match(/(\d+(?:\.\d+)?)\s*mg\s*(?:\/|\bpor\b|\bde\b)?\s*(?:(\d+(?:\.\d+)?)\s*)?(comprimidos?|tabletas?|pastillas?|comp)\b/i);
        if (tabletMatch) {
          const mgPerPack = parseFloat(tabletMatch[1]);
          const tabletsPerPack = tabletMatch[2] ? parseFloat(tabletMatch[2]) : 1;
          if (mgPerPack > 0 && tabletsPerPack > 0) {
            const mgPerTablet = mgPerPack / tabletsPerPack;
            const calculatedTablets = dose / mgPerTablet;
            if (!Number.isFinite(calculatedTablets) || calculatedTablets <= 0 || calculatedTablets > 20) return null;
            const tabletsText = Number(calculatedTablets.toFixed(3)).toString();
            return {
              equivalence: `${tabletsText} comprimidos de ${mgPerTablet.toFixed(2)} mg`,
              warning: 'Es una equivalencia matemática; no partas ni tritures el comprimido sin confirmarlo con un profesional.'
            };
          }
        }
      } else {
        const liquidMatch = normalizedForm.match(/(\d+(?:\.\d+)?)\s*mg\s*(?:\/|\bpor\b|\ben\b)\s*(?:(\d+(?:\.\d+)?)\s*)?ml\b/i);
        if (liquidMatch) {
          const mgPerPack = parseFloat(liquidMatch[1]);
          const mlPerPack = liquidMatch[2] ? parseFloat(liquidMatch[2]) : 1;
          if (mgPerPack > 0 && mlPerPack > 0) {
            const calculatedMl = (dose * mlPerPack) / mgPerPack;
            if (!Number.isFinite(calculatedMl) || calculatedMl <= 0 || calculatedMl > 50) return null;
            const calculatedDrops = calculatedMl * 20;
            const dropsText = Number.isInteger(calculatedDrops) ? calculatedDrops : calculatedDrops.toFixed(2);
            return {
              drops: calculatedDrops,
              equivalence: `${calculatedMl.toFixed(2)} ml (${dropsText} gotas, usando 20 gotas/ml)`,
              warning: 'Es una estimación: confirma el factor de tu gotero y la dosis con el envase o un profesional.'
            };
          }
        }
      }

      return null;
    }

    function getMedicationDoseInDrops(medication) {
      const dose = parseFloat(String(medication.doseVal).replace(',', '.'));
      if (!Number.isFinite(dose) || dose <= 0) return 0;
      if (medication.doseUnit === 'gotas') return dose;
      if (medication.doseUnit === 'ml') return dose * 20;
      if (medication.doseUnit === 'mg') {
        return getDoseCalculation(medication.doseVal, medication.doseUnit, medication.formType || '')?.drops || 0;
      }
      return 0;
    }

    function formatMedicationDose(medication) {
      const drops = getMedicationDoseInDrops(medication);
      if (drops > 0) {
        const mlVal = drops / 20;
        const dropsStr = Number(drops.toFixed(2)).toLocaleString('es-ES');
        const mlStr = Number(mlVal.toFixed(2)).toLocaleString('es-ES');
        return `${dropsStr} gotas (${mlStr} ml)`;
      }
      if (medication && medication.doseUnit === 'mg' && medication.formType) {
        const calc = getDoseCalculation(medication.doseVal, medication.doseUnit, medication.formType);
        if (calc && calc.equivalence) return calc.equivalence;
      }
      return `${medication.doseVal} ${medication.doseUnit}`.trim();
    }

    function formatMedicationDoseDetails(medication) {
      if (!medication) return '';
      if (medication.dose && !medication.doseVal) {
        return `Dosis: ${medication.dose}${medication.frequency ? ` · cada ${medication.frequency}h` : ''}`;
      }
      const val = medication.doseVal || medication.dose || '';
      const unit = medication.doseUnit || '';
      const prescribedDose = `${val} ${unit}`.trim() || 'Según indicación';
      const presentation = medication.formType ? ` · Frasco: ${medication.formType}` : '';
      const takeCalc = formatMedicationDose(medication);
      return `Dosis: ${prescribedDose}${presentation}${takeCalc ? ` · Toma: ${takeCalc}` : ''}`;
    }

    function calculateDoseHelper() {
      const doseVal = document.getElementById('medDoseVal').value;
      const doseUnit = document.getElementById('medDoseUnit').value;
      const formType = document.getElementById('medFormType').value.trim();
      const calcBox = document.getElementById('doseCalcResult');
      const calcText = document.getElementById('doseCalcText');
      const calculation = getDoseCalculation(doseVal, doseUnit, formType);

      if (!calculation) {
        calcBox.classList.add('hidden');
        return;
      }

      calcText.innerHTML = `Equivalencia matemática: <strong class="text-slate-100">${calculation.equivalence}</strong>. ${calculation.warning}`;
      calcBox.classList.remove('hidden');
    }

    function handleMedFormSubmit(e) {
      e.preventDefault();

      const id = document.getElementById('medId').value || 'med_' + Date.now();
      const name = document.getElementById('medName').value.trim();
      const person = document.getElementById('medPerson').value.trim();
      const doseVal = document.getElementById('medDoseVal').value;
      const doseUnit = document.getElementById('medDoseUnit').value;
      const formType = document.getElementById('medFormType').value.trim();
      const time = document.getElementById('medTime').value;
      const frequency = parseInt(document.getElementById('medFrequency').value, 10);
      const startDate = document.getElementById('medStartDate').value;
      const duration = parseInt(document.getElementById('medDuration').value, 10);
      const notes = document.getElementById('medNotes').value.trim();

      const calculation = getDoseCalculation(doseVal, doseUnit, formType);
      const calculatedDoseStr = calculation
        ? `${calculation.equivalence} (${calculation.warning})`
        : '';

      const alarmEnabled = !!document.getElementById('medAlarmEnabled')?.checked;
      const stockRaw = document.getElementById('medStockRemaining')?.value?.trim();
      const stockRemaining = (stockRaw !== undefined && stockRaw !== '') ? Math.max(0, parseInt(stockRaw, 10) || 0) : null;
      const activePatId = (typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1');
      const prevMed = medications.find(m => m.id === id);
      const newMed = { id, patientId: document.getElementById('medPatientSelect')?.value || (prevMed && prevMed.patientId) || activePatId, person, name, doseVal, doseUnit, formType, formKind: inferMedFormKind(formType), calculatedDoseStr, time, frequency, startDate, duration, notes, alarmEnabled, paused: prevMed ? !!prevMed.paused : false, stockRemaining };

      const existingIndex = medications.findIndex(m => m.id === id);
      if (existingIndex >= 0) {
        medications[existingIndex] = newMed;
        showToast('Medicamento Actualizado', 'Modificación guardada exitosamente.', 'fa-circle-check', 'text-teal-400');
      } else {
        medications.push(newMed);
        showToast('Medicamento Registrado', 'Se agregó correctamente.', 'fa-circle-check', 'text-teal-400');
      }

      persistMedicationData();

      closeMedModal();
      renderTodayMedView();
      renderMedCalendar();
      renderAllMedsList();
      refreshPrimaryCalendarMarkers();
    }

    function deleteMed(id) {
      showConfirmModal('Eliminar medicamento', '¿Deseas eliminar este medicamento de tus tratamientos?', () => {
        if (typeof window.recordOmniTaskHubDeletion === 'function') window.recordOmniTaskHubDeletion('medications', id);
        medications = medications.filter(m => m.id !== id);
        persistMedicationData();
        showToast('Eliminado', 'Medicamento removido.', 'fa-trash-can', 'text-amber-400');
        renderTodayMedView();
        renderMedCalendar();
        renderAllMedsList();
        refreshPrimaryCalendarMarkers();
      }, 'Eliminar');
    }


    const SOS_MEDS_KEY = 'omnitask_sos_meds_v1';
    function loadSosMeds() {
      try { const a = JSON.parse(window.OmniStore.get(SOS_MEDS_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (_) { return []; }
    }
    function saveSosMeds(arr) {
      try { window.OmniStore.set(SOS_MEDS_KEY, JSON.stringify(arr || [])); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('26-health-meds.js', _err); }
    }
    window.logSosMedPrompt = function () {
      const txt = window.prompt('Toma SOS / única (ej. Paracetamol 500mg):', '');
      if (txt === null || !txt.trim()) return;
      const now = new Date();
      const dateKey = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const list = loadSosMeds();
      list.unshift({ id: 'sos_' + Date.now(), patientId: activePatId, dateKey, time: timeStr, name: txt.trim() });
      saveSosMeds(list.slice(0, 100));
      renderTodayMedView();
      if (typeof showToast === 'function') showToast('Toma SOS registrada', `${txt.trim()} (${timeStr})`, 'fa-bolt', 'text-amber-400');
    };
    window.deleteSosMed = function (id) {
      saveSosMeds(loadSosMeds().filter(x => x && x.id !== id));
      renderTodayMedView();
    };
    window.restockMedPrompt = function (id) {
      const med = medications.find(m => m && m.id === id);
      if (!med) return;
      const val = window.prompt(`Reponer dosis de ${med.name} (¿cuántas sumar?):`, '10');
      if (val === null) return;
      const add = parseInt(String(val).replace(/[^0-9]/g, ''), 10);
      if (!Number.isFinite(add) || add <= 0) return;
      med.stockRemaining = (typeof med.stockRemaining === 'number' && !isNaN(med.stockRemaining) ? med.stockRemaining : 0) + add;
      persistMedicationData();
      renderAllMedsList();
      if (typeof showToast === 'function') showToast('Stock actualizado', `${med.name}: ${med.stockRemaining} dosis disponibles.`, 'fa-boxes-stacked', 'text-emerald-400');
    };

    function toggleMedPause(id) {
      const med = medications.find(m => m && m.id === id);
      if (!med) return;
      med.paused = !med.paused;
      persistMedicationData();
      showToast(
        med.paused ? 'Tratamiento pausado' : 'Tratamiento reanudado',
        med.paused ? `${med.name} quedó en pausa (sin recordatorios).` : `${med.name} volvió a estar activo.`,
        med.paused ? 'fa-circle-pause' : 'fa-circle-play',
        med.paused ? 'text-amber-400' : 'text-emerald-400'
      );
      renderTodayMedView();
      renderMedCalendar();
      renderAllMedsList();
      refreshPrimaryCalendarMarkers();
      renderMonthCalendar();
    }
    window.toggleMedPause = toggleMedPause;

    function toggleDoseLog(dateKey, doseId) {
      if (typeof window.otTrackEvent === 'function') window.otTrackEvent('med_dose_logged', { is_baby: (typeof doseId === 'string' && (doseId.startsWith('baby::') || doseId.startsWith('baby_'))) ? 1 : 0 });
      if (typeof doseId === 'string' && (doseId.startsWith('baby::') || doseId.startsWith('baby_'))) {
        const bt = getBabyTrackerDataSafe();
        let babyId = null;
        let rawDoseId = null;
        if (doseId.startsWith('baby::')) {
          const parts = doseId.split('::');
          babyId = parts[1];
          rawDoseId = parts.slice(2).join('::');
        } else if (bt && Array.isArray(bt.babies)) {
          const stripped = doseId.slice(5);
          for (const b of bt.babies) {
            if (stripped.startsWith(b.id + '_')) {
              babyId = b.id;
              rawDoseId = stripped.slice(b.id.length + 1);
              break;
            }
          }
        }
        if (babyId && rawDoseId) {
          if (bt && Array.isArray(bt.babies)) {
            const baby = bt.babies.find(b => b.id === babyId);
            if (baby) {
              if (!baby.health) baby.health = {};
              if (!baby.health.medLogs) baby.health.medLogs = {};
              if (!baby.health.medLogTs) baby.health.medLogTs = {};
              const logKey = `${dateKey}_${rawDoseId}`;
              baby.health.medLogs[logKey] = !baby.health.medLogs[logKey];
              baby.health.medLogTs[logKey] = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
              const isTaken = baby.health.medLogs[logKey];

              try {
                window.OmniStore.set('baby_tracker_multi_v1', JSON.stringify(bt));
              } catch (e) {
                console.error('Error saving baby tracker medLogs', e);
              }

              if (typeof window.setBabyTrackerState === 'function') {
                window.setBabyTrackerState(bt);
              } else if (typeof window.renderBabyTrackerView === 'function') {
                window.renderBabyTrackerView();
              }

              const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : 'bebé';
              showToast(isTaken ? 'Toma completada' : 'Toma pendiente', `Medicamento de ${bName} actualizado.`, 'fa-pills', isTaken ? 'text-emerald-400' : 'text-sky-400');
              renderTodayMedView();
              renderMedCalendar();
              refreshPrimaryCalendarMarkers();
              renderMonthCalendar();
              renderModalNotesList();
              return;
            }
          }
        }
      }

      const logKey = `${dateKey}_${doseId}`;
      medLogs[logKey] = !medLogs[logKey];
      const medIdPart = String(doseId).split('_')[0];
      const medObj = medications.find(m => m && m.id === medIdPart);
      let lowStockMsg = '';
      if (medObj && typeof medObj.stockRemaining === 'number' && !isNaN(medObj.stockRemaining)) {
        if (medLogs[logKey]) {
          medObj.stockRemaining = Math.max(0, medObj.stockRemaining - 1);
          if (medObj.stockRemaining <= 3) {
            lowStockMsg = ` ⚠️ Quedan ${medObj.stockRemaining} dosis — hora de reponer.`;
          }
        } else {
          medObj.stockRemaining = medObj.stockRemaining + 1;
        }
      }
      try {
        const tsMap = JSON.parse(window.OmniStore.get('cal_medlog_ts_v1') || '{}');
        tsMap[logKey] = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
        window.OmniStore.set('cal_medlog_ts_v1', JSON.stringify(tsMap));
      } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('26-health-meds.js', _err); }
      persistMedicationData();
      
      showToast(
        medLogs[logKey] ? (lowStockMsg ? 'Stock bajo' : 'Completado') : 'Pendiente',
        (medLogs[logKey] ? 'Toma registrada como completada.' : 'Toma marcada como pendiente.') + lowStockMsg,
        lowStockMsg ? 'fa-triangle-exclamation' : 'fa-pills',
        lowStockMsg ? 'text-amber-400' : (medLogs[logKey] ? 'text-emerald-400' : 'text-blue-400')
      );

      renderTodayMedView();
      renderMedCalendar();
      renderAllMedsList();
      refreshPrimaryCalendarMarkers();
      renderMonthCalendar();
      renderModalNotesList();
    }

    function toggleHealthControlAttended(controlId, isBaby = false, babyId = null) {
      if (isBaby && babyId) {
        const bt = getBabyTrackerDataSafe();
        if (bt && Array.isArray(bt.babies)) {
          const baby = bt.babies.find(b => b.id === babyId);
          if (baby && baby.health && Array.isArray(baby.health.medicalControls)) {
            const ctrl = baby.health.medicalControls.find(c => c.id === controlId);
            if (ctrl) {
              ctrl.attended = !ctrl.attended;
            ctrl.updatedAt = Date.now();
              try {
                window.OmniStore.set('baby_tracker_multi_v1', JSON.stringify(bt));
              } catch (e) { console.error(e); }
              if (typeof window.setBabyTrackerState === 'function') {
                window.setBabyTrackerState(bt);
              } else if (typeof window.renderBabyTrackerView === 'function') {
                window.renderBabyTrackerView();
              }
              showToast(ctrl.attended ? 'Control realizado' : 'Control pendiente', 'Estado del control del bebé actualizado.', 'fa-house-medical', 'text-indigo-400');
              renderModalNotesList();
              renderUpcomingHealthControls();
              renderHealthControlStats();
              refreshPrimaryCalendarMarkers();
              return;
            }
          }
        }
      }

      const control = healthControls.find(c => c.id === controlId);
      if (control) {
        const previousAttended = control.attended === true;
        control.attended = !previousAttended;
        if (!persistHealthControls()) {
          control.attended = previousAttended;
          return;
        }
        showToast(control.attended ? 'Control realizado' : 'Control pendiente', 'Estado del control actualizado.', 'fa-house-medical', 'text-indigo-400');
        renderModalNotesList();
        renderUpcomingHealthControls();
        renderHealthControlStats();
        refreshPrimaryCalendarMarkers();
      }
    }

    function getHiddenCalendarPatientIdsSet() {
      const hidden = new Set();
      try {
        const raw = window.OmniStore.get('mimedicina_patients_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.patients)) {
            parsed.patients.forEach(p => {
              if (p && (typeof window.isEntityShownInLocalCalendar === 'function' ? !window.isEntityShownInLocalCalendar('patient', p.id, p.showInCalendar) : p.showInCalendar === false)) hidden.add(p.id);
            });
          }
        }
      } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('26-health-meds.js', _err); }
      return hidden;
    }

    function getDosesForMedDate(dateKey, includeBaby = true, respectCalendarVisibility = false) {
      const parts = dateKey.split('-').map(Number);
      const targetDate = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
      const doses = [];
      const hiddenPats = respectCalendarVisibility ? getHiddenCalendarPatientIdsSet() : null;

      medications.forEach(med => {
        if (med && med.paused) return;
        if (hiddenPats && hiddenPats.has((med && med.patientId) || 'pat_1')) return;
        const times = getMedicationDoseTimesForDate(
          med.startDate, med.time || '08:00', med.duration, med.frequency, dateKey
        );
        times.forEach(timeStr => {
          const doseId = `${med.id}_${timeStr}`;
          doses.push({ doseId, med, time: timeStr, isBaby: false });
        });
      });

      const bt = includeBaby ? getBabyTrackerDataSafe() : null;
      if (bt && Array.isArray(bt.babies)) {
        bt.babies.forEach((baby, bIdx) => {
          if (respectCalendarVisibility && baby && (typeof window.isEntityShownInLocalCalendar === 'function' ? !window.isEntityShownInLocalCalendar('baby', baby.id, baby.profile && baby.profile.showInCalendar) : (baby.profile && baby.profile.showInCalendar === false))) return;
          const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
          const bDoses = getBabyDosesForDate(baby, dateKey);
          bDoses.forEach(bd => {
            doses.push({
              doseId: `baby::${baby.id}::${bd.doseId}`,
              rawDoseId: bd.doseId,
              med: {
                id: bd.med.id,
                name: `👶 ${bName}: ${bd.med.name}`,
                doseVal: bd.med.doseVal || bd.med.dose,
                dose: bd.med.dose || `${bd.med.doseVal || ''} ${bd.med.doseUnit || ''}`.trim(),
                doseUnit: bd.med.doseUnit || '',
                formType: bd.med.formType || '',
                calculatedDoseStr: bd.med.calculatedDoseStr || '',
                frequency: bd.med.frequency,
                notes: bd.med.notes || '',
                alarmEnabled: !!bd.med.alarmEnabled
              },
              time: bd.time,
              isBaby: true,
              babyId: baby.id,
              babyName: bName
            });
          });
        });
      }

      return doses.sort((a, b) => a.time.localeCompare(b.time));
    }

    function escapeIcsText(value) {
      return String(value || '')
        .replace(/\\/g, '\\\\')
        .replace(/\r?\n/g, '\\n')
        .replace(/,/g, '\\,')
        .replace(/;/g, '\\;');
    }

    function foldIcsLine(line) {
      const parts = [];
      let current = '';
      let byteLength = 0;
      for (const character of line) {
        const characterLength = new TextEncoder().encode(character).length;
        if (byteLength + characterLength > 75) {
          parts.push(current);
          current = ` ${character}`;
          byteLength = 1 + characterLength;
        } else {
          current += character;
          byteLength += characterLength;
        }
      }
      parts.push(current);
      return parts.join('\r\n');
    }

    function exportMedicationCalendar() {
      if (!requirePremiumFeature('gcal')) return;
      const bt = typeof getBabyTrackerDataSafe === 'function' ? getBabyTrackerDataSafe() : null;
      const babyMedList = [];
      const babyCtrlList = [];
      if (bt && Array.isArray(bt.babies)) {
        bt.babies.forEach((baby, bIdx) => {
          const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
          if (baby.health && Array.isArray(baby.health.medications)) {
            baby.health.medications.forEach(bm => {
              if (bm) babyMedList.push({ ...bm, name: `${bName}: ${bm.name}`, isBaby: true });
            });
          }
          if (baby.health && Array.isArray(baby.health.medicalControls)) {
            baby.health.medicalControls.forEach(bc => {
              if (bc && bc.date) {
                const specLabel = (bc.type === 'otro' && bc.customType)
                  ? bc.customType
                  : ((window.BT_CONTROL_SPECIALTIES && window.BT_CONTROL_SPECIALTIES[bc.type] && window.BT_CONTROL_SPECIALTIES[bc.type].name) || bc.customType || bc.type || 'Control pediátrico');
                babyCtrlList.push({
                  id: bc.id,
                  date: bc.date,
                  time: bc.time || '10:00',
                  customType: `${bName}: ${specLabel}`,
                  doctor: bc.doctor || '',
                  location: bc.clinic || bc.location || '',
                  notes: bc.notes || ''
                });
              }
            });
          }
        });
      }
      const allMedsToExport = [...medications, ...babyMedList];
      const allCtrlsToExport = [...(Array.isArray(healthControls) ? healthControls : []), ...babyCtrlList];
      if (allMedsToExport.length === 0 && allCtrlsToExport.length === 0) {
        showToast('Sin registros de salud', 'Agrega un medicamento o control médico antes de exportar a Google Calendar.', 'fa-pills', 'text-amber-400');
        return;
      }

      const events = [];
      let skippedMedications = 0;
      allMedsToExport.forEach(med => {
        const duration = Number(med.duration);
        const startParts = String(med.startDate || '').split('-').map(Number);
        if (!Number.isInteger(duration) || duration < 1 || duration > 365 ||
            startParts.length !== 3 || startParts.some(part => !Number.isInteger(part) || part < 1)) {
          skippedMedications++;
          return;
        }

        const start = new Date(startParts[0], startParts[1] - 1, startParts[2]);
        if (start.getFullYear() !== startParts[0] || start.getMonth() !== startParts[1] - 1 || start.getDate() !== startParts[2]) {
          skippedMedications++;
          return;
        }

        for (let dayOffset = 0; dayOffset < duration; dayOffset++) {
          const date = new Date(start);
          date.setDate(start.getDate() + dayOffset);
          const dateKey = formatDateKey(date.getFullYear(), date.getMonth(), date.getDate());
          const times = getMedicationDoseTimesForDate(med.startDate, med.time || '08:00', med.duration, med.frequency, dateKey);
          times.forEach(timeStr => {
            events.push({ dateKey, med, time: timeStr });
          });
        }
      });

      const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      const calendarLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//OmniTask//Salud y Medicamentos Google Calendar//ES',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'X-WR-CALNAME:OmniTask Salud y Medicamentos'
      ];

      let totalExported = 0;
      events.forEach(({ dateKey, med, time }) => {
        const dateTime = `${dateKey.replace(/-/g, '')}T${time.replace(':', '')}00`;
        const [year, month, day] = dateKey.split('-');
        const [hour, minute] = time.split(':');
        const endDate = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute) + 15);
        const endDateTime = `${formatDateKey(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).replace(/-/g, '')}T${String(endDate.getHours()).padStart(2, '0')}${String(endDate.getMinutes()).padStart(2, '0')}00`;
        const doseDetails = med.dose
          ? String(med.dose)
          : (med.calculatedDoseStr
              ? `${med.doseVal} ${med.doseUnit} (${med.calculatedDoseStr})`
              : `${med.doseVal || ''} ${med.doseUnit || ''}`.trim());
        const uid = `med-${encodeURIComponent(med.id || med.name)}-${dateKey}-${time.replace(':', '')}@omnitask`;

        const gcalPrefs = typeof getGoogleCalExportPrefs === 'function' ? getGoogleCalExportPrefs() : {};
        calendarLines.push(
          'BEGIN:VEVENT',
          `UID:${uid}`,
          `DTSTAMP:${dtStamp}`,
          `DTSTART:${dateTime}`,
          `DTEND:${endDateTime}`,
          `SUMMARY:${escapeIcsText(`💊 ${med.name}`)}`,
          `DESCRIPTION:${escapeIcsText(`Dosis: ${doseDetails}${med.notes ? ' | Nota: ' + med.notes : ''}`)}`,
          'CATEGORIES:SALUD,MEDICAMENTOS',
          ...buildVAlarmLines(gcalPrefs.valarmMeds || '-PT10M,-PT0M', `Tomar medicamento: ${med.name} (${doseDetails})`),
          'END:VEVENT'
        );
        totalExported++;
      });

      allCtrlsToExport.forEach((ctrl, idx) => {
        if (!ctrl || !ctrl.date || !/^\d{4}-\d{2}-\d{2}$/.test(ctrl.date)) return;
        const [y, m, d] = ctrl.date.split('-').map(Number);
        const [hh, mm] = String(ctrl.time || '09:00').split(':').map(Number);
        const startDt = new Date(y, m - 1, d, Number.isFinite(hh) ? hh : 9, Number.isFinite(mm) ? mm : 0);
        const endDt = new Date(startDt.getTime() + 30 * 60000);
        const dtStartStr = `${formatDateKey(startDt.getFullYear(), startDt.getMonth(), startDt.getDate()).replace(/-/g, '')}T${String(startDt.getHours()).padStart(2, '0')}${String(startDt.getMinutes()).padStart(2, '0')}00`;
        const dtEndStr = `${formatDateKey(endDt.getFullYear(), endDt.getMonth(), endDt.getDate()).replace(/-/g, '')}T${String(endDt.getHours()).padStart(2, '0')}${String(endDt.getMinutes()).padStart(2, '0')}00`;
        const label = String(ctrl.customType || (Array.isArray(ctrl.type) ? ctrl.type.join(', ') : ctrl.type) || 'Control médico');
        const descParts = [];
        if (ctrl.doctor) descParts.push(`Profesional: ${ctrl.doctor}`);
        if (ctrl.specialty) descParts.push(`Especialidad: ${ctrl.specialty}`);
        if (ctrl.notes) descParts.push(`Notas: ${ctrl.notes}`);
        const gcalPrefs = typeof getGoogleCalExportPrefs === 'function' ? getGoogleCalExportPrefs() : {};
        calendarLines.push(
          'BEGIN:VEVENT',
          `UID:ctrl-${encodeURIComponent(ctrl.id || idx)}-${ctrl.date}@omnitask`,
          `DTSTAMP:${dtStamp}`,
          `DTSTART:${dtStartStr}`,
          `DTEND:${dtEndStr}`,
          `SUMMARY:${escapeIcsText(`🩺 Control Salud: ${label}`)}`,
          ...(ctrl.location ? [`LOCATION:${escapeIcsText(ctrl.location)}`] : []),
          ...(descParts.length ? [`DESCRIPTION:${escapeIcsText(descParts.join(' | '))}`] : []),
          'CATEGORIES:SALUD,CONTROLES',
          ...buildVAlarmLines(gcalPrefs.valarmControls || '-P1D,-PT60M', `Control médico: ${label}`),
          'END:VEVENT'
        );
        totalExported++;
      });

      if (totalExported === 0) {
        showToast('No se pudo exportar', 'Revisa la fecha de inicio, duración y frecuencia de tus tratamientos.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      calendarLines.push('END:VCALENDAR');
      const calendarContent = calendarLines.map(foldIcsLine).join('\r\n') + '\r\n';
      const todayKey = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const fileName = `omnitask_salud_${todayKey}.ics`;
      deliverIcsFileToUser(calendarContent, fileName, `${totalExported} evento(s) de salud listos para Google Calendar.${skippedMedications > 0 ? ` (${skippedMedications} omitidos)` : ''}`);
    }

    function renderTodayMedView() {
      if (typeof window.renderHealthPatientsBar === 'function') window.renderHealthPatientsBar();
      const today = new Date();
      const dateKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const title = document.getElementById('todayMedicationTitle');
      const container = document.getElementById('todayMedicationList');
      if (!title || !container) return;
      title.textContent = today.toLocaleDateString('es-ES', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
      }).toLocaleUpperCase('es-ES');

      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const doses = getDosesForMedDate(dateKey, false).filter(d => ((d.med && d.med.patientId) || 'pat_1') === activePatId);
      const adhEl = document.getElementById('med-adherence-badge');
      if (adhEl) {
        let sched7 = 0, taken7 = 0;
        for (let off = 0; off < 7; off++) {
          const dt7 = new Date(today.getFullYear(), today.getMonth(), today.getDate() - off);
          const dk7 = formatDateKey(dt7.getFullYear(), dt7.getMonth(), dt7.getDate());
          const d7 = getDosesForMedDate(dk7, false).filter(d => ((d.med && d.med.patientId) || 'pat_1') === activePatId);
          d7.forEach(item => {
            sched7++;
            if (medLogs[`${dk7}_${item.doseId}`]) taken7++;
          });
        }
        if (sched7 > 0) {
          const pct7 = Math.round((taken7 / sched7) * 100);
          adhEl.textContent = `📊 Adherencia 7d: ${pct7}% (${taken7}/${sched7})`;
          adhEl.classList.remove('hidden');
        } else {
          adhEl.classList.add('hidden');
        }
      }

      const sosToday = loadSosMeds().filter(s => s && s.dateKey === dateKey && (s.patientId || 'pat_1') === activePatId);
      const sosHtml = sosToday.map(s => `
        <div class="p-2.5 rounded-xl border border-amber-500/35 bg-amber-950/15 flex items-center justify-between text-xs gap-2">
          <div class="flex min-w-0 flex-1 items-center gap-2.5">
            <span class="font-mono font-bold text-amber-300 shrink-0">${formatTime(s.time)}</span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-semibold text-slate-100 truncate">${escapeHtml(s.name)}</span>
                <span class="text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">⚡ SOS</span>
              </div>
              <span class="block text-[11px] text-slate-400">Toma única registrada</span>
            </div>
          </div>
          <button type="button" data-action="deleteSosMed" data-arg="${escapeHtml(s.id)}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400" aria-label="Eliminar toma SOS"><i class="fa-solid fa-trash-can"></i></button>
        </div>
      `).join('');

      if (doses.length === 0 && sosToday.length === 0) {
        container.innerHTML = `
          <div class="rounded-xl border border-slate-800 bg-slate-900/50 py-6 text-center">
            <i class="fa-solid fa-circle-check mb-2 text-3xl text-slate-600"></i>
            <p class="text-xs text-slate-400">No tienes tomas de medicamentos programadas para hoy.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = doses.map(item => {
        const logKey = `${dateKey}_${item.doseId}`;
        let isTaken = false;
        if (item.isBaby) {
          const bt = getBabyTrackerDataSafe();
          if (bt && Array.isArray(bt.babies)) {
            const b = bt.babies.find(baby => baby.id === item.babyId);
            if (b && b.health && b.health.medLogs) {
              isTaken = !!b.health.medLogs[`${dateKey}_${item.rawDoseId}`];
            }
          }
        } else {
          isTaken = !!medLogs[logKey];
        }
        const doseDetails = formatMedicationDoseDetails(item.med);
        return `
          <div class="p-2.5 rounded-xl border ${isTaken ? 'bg-emerald-950/20 border-emerald-800/40' : (item.isBaby ? 'bg-slate-900 border-sky-900/50' : 'bg-slate-900 border-slate-800')} flex items-center justify-between text-xs gap-2">
            <div class="flex min-w-0 flex-1 items-center gap-2.5">
              <span class="font-mono font-bold ${item.isBaby ? 'text-sky-300' : 'text-slate-300'} shrink-0">${formatTime(item.time)}</span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-semibold ${isTaken ? 'ot-line-through text-slate-500' : 'text-slate-100'} truncate">${escapeHtml(item.med.name)}</span>
                  ${item.isBaby ? '<span class="text-[11px] font-bold px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40">BEBÉ</span>' : ''}
                </div>
                <span class="block break-words text-[11px] text-slate-400 mt-0.5">${escapeHtml(doseDetails)}</span>
              </div>
            </div>
            <button type="button" data-action="toggleDoseLog" data-args="${escapeHtml(JSON.stringify([dateKey, item.doseId]))}" aria-label="${isTaken ? 'Marcar toma como pendiente' : 'Marcar toma como tomada'}" title="${isTaken ? 'Marcar como pendiente' : 'Marcar como tomada'}" class="px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-bold text-xs transition-all active:scale-95 shrink-0 ${isTaken ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300' : (item.isBaby ? 'border-sky-500 bg-sky-600 hover:bg-sky-500 text-white shadow' : 'border-blue-500 bg-blue-600 hover:bg-blue-500 text-white shadow')}">
              <i class="fa-solid ${isTaken ? 'fa-circle-check text-emerald-400' : 'fa-circle text-white'}"></i>
              <span>${isTaken ? 'Tomada' : 'Dar Toma'}</span>
            </button>
          </div>
        `;
      }).join('') + sosHtml;
    }

    function setHealthControlStatsMode(mode) {
      if (mode === 'history') mode = 'month';
      if (!['month', 'year'].includes(mode)) return;
      if (mode !== healthControlStatsMode) {
        const now = new Date();
        healthControlStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }
      healthControlStatsMode = mode;
      renderHealthControlStats();
    }

    function changeHealthControlStatsPeriod(delta) {
      window._manualHealthStatsNav = true;
      if (healthControlStatsMode === 'month') {
        healthControlStatsDate = new Date(
          healthControlStatsDate.getFullYear(),
          healthControlStatsDate.getMonth() + delta,
          1
        );
      } else if (healthControlStatsMode === 'year') {
        healthControlStatsDate = new Date(
          healthControlStatsDate.getFullYear() + delta,
          healthControlStatsDate.getMonth(),
          1
        );
      }
      renderHealthControlStats();
    }

    function renderHealthControlStats() {
      const today = new Date();
      const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const selectedYear = healthControlStatsDate.getFullYear();
      const selectedMonth = healthControlStatsDate.getMonth();
      if (healthControlStatsMode === 'history') healthControlStatsMode = 'month';
      const modeTabs = [
        ['month', 'controlStatsTabMonth'],
        ['year', 'controlStatsTabYear']
      ];
      modeTabs.forEach(([mode, id]) => {
        const button = document.getElementById(id);
        if (button) button.className = mode === healthControlStatsMode
          ? 'flex-1 py-1.5 rounded-lg font-bold bg-slate-600 text-white transition-all shadow'
          : 'flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
      });

      const navigator = document.getElementById('controlStatsPeriodNavigator');
      const periodTitle = document.getElementById('controlStatsPeriodTitle');
      if (navigator) navigator.classList.toggle('hidden', healthControlStatsMode === 'history');
      if (periodTitle) {
        periodTitle.textContent = healthControlStatsMode === 'month'
          ? `${monthNames[selectedMonth]} ${selectedYear}`
          : String(selectedYear);
      }

      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const allUnifiedControls = getAllUnifiedHealthControls(false).filter(control => (control.patientId || 'pat_1') === activePatId);
      let periodControls = allUnifiedControls;
      if (healthControlStatsMode === 'month') {
        let monthKey = formatDateKey(selectedYear, selectedMonth, 1).slice(0, 7);
        periodControls = allUnifiedControls.filter(control => control.date.slice(0, 7) === monthKey);
        if (periodControls.length === 0 && allUnifiedControls.length > 0 && !window._manualHealthStatsNav) {
          const latestCtrl = allUnifiedControls.map(c => c.date).sort().pop();
          if (latestCtrl) {
            const [ly, lm] = latestCtrl.split('-').map(Number);
            healthControlStatsDate = new Date(ly, lm - 1, 1);
            monthKey = latestCtrl.slice(0, 7);
            if (periodTitle) periodTitle.textContent = `${monthNames[lm - 1]} ${ly}`;
            periodControls = allUnifiedControls.filter(control => control.date.slice(0, 7) === monthKey);
          }
        }
      } else if (healthControlStatsMode === 'year') {
        periodControls = allUnifiedControls.filter(control => Number(control.date.slice(0, 4)) === selectedYear);
      }
      const upcomingControls = periodControls.filter(control => control.date >= todayKey);
      const hasControlType = (control, type) => {
        const types = Array.isArray(control.type) ? control.type : [control.type];
        return types.includes(type);
      };

      const groups = new Map();
      periodControls.forEach(control => {
        const name = String(control.person || '').trim() || 'Sin nombre';
        const key = name.toLocaleLowerCase('es');
        if (!groups.has(key)) groups.set(key, { name, controls: [] });
        groups.get(key).controls.push(control);
      });
      if (selectedControlStatsPerson !== null && !groups.has(selectedControlStatsPerson)) {
        selectedControlStatsPerson = null;
      }

      const scopeControls = selectedControlStatsPerson === null
        ? periodControls
        : groups.get(selectedControlStatsPerson).controls;
      const selectedLabel = selectedControlStatsPerson === null
        ? 'Todos'
        : groups.get(selectedControlStatsPerson).name;
      const card = (label, value, colorClass) => `
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[11px] text-slate-400 font-semibold">${label}</span>
          <strong class="block text-xl ${colorClass} font-black truncate">${value}</strong>
        </div>`;
      const overview = document.getElementById('controlStatsOverview');
      if (overview) {
        overview.innerHTML =
          card('Controles registrados', scopeControls.length, 'text-indigo-300') +
          card('Próximos', scopeControls.filter(control => control.date >= todayKey).length, 'text-blue-300') +
          card('Citas médicas', scopeControls.filter(control => hasControlType(control, 'appointment')).length, 'text-violet-300') +
          card('Exámenes', scopeControls.filter(control => hasControlType(control, 'exam')).length, 'text-amber-300') +
          card('Otros', scopeControls.filter(control => hasControlType(control, 'other')).length, 'text-teal-300') +
          card('Paciente seleccionado', escapeHtml(selectedLabel), 'text-slate-100');
      }

      const breakdown = document.getElementById('controlStatsBreakdown');
      if (!breakdown) return;
      if (groups.size === 0) {
        breakdown.innerHTML = '<p class="text-center py-3 text-slate-500 text-xs italic">Aún no hay estadísticas para mostrar.</p>';
        return;
      }

      breakdown.innerHTML = Array.from(groups.entries())
        .sort((a, b) => b[1].controls.length - a[1].controls.length || a[1].name.localeCompare(b[1].name, 'es'))
        .map(([key, group]) => {
          const expanded = expandedControlStatsPeople.has(key);
          const isSelected = selectedControlStatsPerson === key;
          const count = group.controls.length;
          const itemsHTML = [...group.controls]
            .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
            .map(control => `
              <div class="p-2 rounded-lg bg-slate-950/80 border border-slate-800 space-y-0.5">
                <span class="block text-[11px] font-semibold text-slate-200 capitalize">${escapeHtml(formatHealthControlDate(control.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</span>
                <span class="block text-[11px] text-slate-400"><span class="text-slate-500">Hora:</span> ${escapeHtml(control.time)} · <span class="text-indigo-300">${escapeHtml(formatHealthControlTypes(control))}</span></span>
                ${control.attended === true ? '<span class="block text-[11px] font-bold text-emerald-300">✔ Asistió</span>' : ''}
                <span class="block text-[11px] text-slate-400"><span class="text-slate-500">Lugar:</span> ${escapeHtml(control.location) || '—'}</span>
                <span class="block text-[11px] text-slate-400"><span class="text-slate-500">Detalle:</span> ${escapeHtml(control.notes) || '—'}</span>
                <div class="flex items-center justify-end gap-1 pt-1">
                  <button type="button" data-action="openHealthOrBabyControl" data-args="${escapeHtml(JSON.stringify([!!control.isBaby, control.date || '', control.id]))}" aria-label="Editar control" class="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300 hover:text-indigo-300 flex items-center gap-1"><i class="fa-solid fa-pen"></i> Editar</button>
                  <button type="button" data-action="deleteHealthControl" data-args="${escapeHtml(JSON.stringify([control.id, !!control.isBaby, control.babyId || '']))}" aria-label="Eliminar control" class="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300 hover:text-red-400 flex items-center gap-1"><i class="fa-solid fa-trash-can"></i> Eliminar</button>
                </div>
              </div>`).join('');
          return `<div class="rounded-lg bg-slate-900 border ${isSelected ? 'border-indigo-400/70' : 'border-slate-800'} overflow-hidden">
            <div class="flex items-center gap-2">
              <button type="button" data-person-key="${escapeHtml(key)}" aria-pressed="${isSelected}" data-action="selectHealthControlStatsPerson" data-arg-dataset="personKey" class="flex-1 min-w-0 flex items-center justify-between gap-3 p-2.5 text-left hover:bg-slate-800/70 transition-colors">
                <span class="text-xs font-bold text-slate-100 truncate">${escapeHtml(group.name)}</span>
                <span class="text-[11px] text-slate-400 whitespace-nowrap">${count} control${count !== 1 ? 'es' : ''}</span>
              </button>
              <button type="button" data-person-key="${escapeHtml(key)}" aria-label="${expanded ? 'Ocultar' : 'Mostrar'} detalle de ${escapeHtml(group.name)}" aria-expanded="${expanded}" data-action="toggleHealthControlStatsPerson" data-arg-dataset="personKey" class="px-3 py-2.5 text-slate-400 hover:text-white transition-colors">
                <i class="fa-solid fa-chevron-right text-[11px] transition-transform ${expanded ? 'rotate-90' : ''}"></i>
              </button>
            </div>
            <div class="${expanded ? 'block' : 'hidden'} border-t border-slate-800 p-2 space-y-1.5">${itemsHTML}</div>
          </div>`;
        }).join('');
    }

    function toggleHealthControlStatsPerson(key) {
      if (expandedControlStatsPeople.has(key)) expandedControlStatsPeople.delete(key);
      else expandedControlStatsPeople.add(key);
      renderHealthControlStats();
    }

    function selectHealthControlStatsPerson(key) {
      selectedControlStatsPerson = selectedControlStatsPerson === key ? null : key;
      renderHealthControlStats();
    }

    // renderMedCalendar se invoca tras cada cambio de tomas o tratamientos; aquí refresca también las estadísticas.
    function renderMedCalendar() { renderMedicationStats(); }

    function renderAllMedsList() {
      const container = document.getElementById('allMedsList');
      if (!container) return;

      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const patientMeds = medications.filter(m => ((m && m.patientId) || 'pat_1') === activePatId);
      if (patientMeds.length === 0) {
        container.innerHTML = `
          <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800">
            <i class="fa-solid fa-pills text-3xl text-slate-600 mb-1"></i>
            <p class="text-xs font-medium text-slate-400">Aún no has registrado tratamientos para este paciente.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = patientMeds.map(med => {
        const doseDisplay = med.calculatedDoseStr 
          ? `${med.doseVal} ${med.doseUnit} (${med.calculatedDoseStr}) - Frasco: ${med.formType}`
          : `${med.doseVal} ${med.doseUnit} ${med.formType ? `(${med.formType})` : ''}`;

        const hasStock = typeof med.stockRemaining === 'number' && !isNaN(med.stockRemaining);
        const lowStock = hasStock && med.stockRemaining <= 3;
        const stockBadge = hasStock
          ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold border ${lowStock ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-sky-500/15 text-sky-300 border-sky-500/30'}">${lowStock ? `⚠️ Quedan ${med.stockRemaining} · Reponer` : `📦 ${med.stockRemaining} dosis`}</span><button type="button" data-action="restockMedPrompt" data-arg="${escapeHtml(med.id)}" class="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/40 active:scale-95" title="Sumar dosis al stock">+ Reponer</button>`
          : '';
        const pausedBadge = med.paused
          ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">⏸ Pausado</span>`
          : '';
        return `
          <div class="p-3 rounded-xl border ${med.paused ? 'border-amber-500/35 opacity-80' : 'border-slate-800'} bg-slate-900 shadow-sm space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                <h4 class="font-extrabold text-sm text-slate-100 truncate">${escapeHtml(med.name)}</h4>
                ${pausedBadge}${stockBadge}
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" data-action="toggleMedPause" data-arg="${escapeHtml(med.id)}" class="px-2 py-1 rounded-lg text-[11px] font-bold border transition-all active:scale-95 ${med.paused ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40' : 'bg-slate-800 text-amber-300 border-slate-700'}" title="${med.paused ? 'Reanudar tratamiento' : 'Pausar tratamiento'}">
                  ${med.paused ? '▶ Reanudar' : '⏸ Pausar'}
                </button>
                <button data-action="openMedModal" data-arg="${escapeHtml(med.id)}" class="p-1 text-slate-400 hover:text-blue-400 rounded" aria-label="Editar medicamento">
                  <i class="fa-solid fa-pen"></i>
                </button>
                <button data-action="deleteMed" data-arg="${escapeHtml(med.id)}" class="p-1 text-slate-400 hover:text-red-400 rounded" aria-label="Eliminar medicamento">
                  <i class="fa-solid fa-trash-can"></i>
                </button>
              </div>
            </div>
            <div class="text-[11px] text-slate-400 space-y-0.5">
              <p><strong class="text-slate-300">Dosis:</strong> ${escapeHtml(doseDisplay)}</p>
              <p><strong class="text-slate-300">Horarios:</strong> Cada ${med.frequency} horas desde las ${escapeHtml(formatTime(med.time))}</p>
              <p><strong class="text-slate-300">Duración:</strong> ${med.duration} días (Inicio: ${escapeHtml(med.startDate)})</p>
              ${med.notes ? `<p class="italic text-slate-400 pt-0.5">"${escapeHtml(med.notes)}"</p>` : ''}
            </div>
          </div>
        `;
      }).join('');
    }

    function setMedicationStatsMode(mode) {
      if (mode === 'history') mode = 'month';
      if (!['month', 'year'].includes(mode)) return;
      if (mode !== medStatsMode) {
        const now = new Date();
        medStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }
      medStatsMode = mode;
      renderMedicationStats();
    }

    function changeMedicationStatsPeriod(delta) {
      window._manualMedStatsNav = true;
      if (medStatsMode === 'month') {
        medStatsDate = new Date(medStatsDate.getFullYear(), medStatsDate.getMonth() + delta, 1);
      } else if (medStatsMode === 'year') {
        medStatsDate = new Date(medStatsDate.getFullYear() + delta, medStatsDate.getMonth(), 1);
      }
      renderMedicationStats();
    }

    function toggleMedicationStatsGroup(id) {
      if (expandedMedStatsIds.has(id)) expandedMedStatsIds.delete(id);
      else expandedMedStatsIds.add(id);
      renderMedicationStats();
    }

    function selectMedicationStatsMed(id) {
      selectedMedStatsId = selectedMedStatsId === id ? null : id;
      renderMedicationStats();
    }

    function renderMedicationStats() {
      const overview = document.getElementById('medStatsOverview');
      const breakdown = document.getElementById('medStatsBreakdown');
      if (!overview) return;

      const now = new Date();
      const selectedYear = medStatsDate.getFullYear();
      const selectedMonth = medStatsDate.getMonth();

      if (medStatsMode === 'history') medStatsMode = 'month';
      [['month', 'medStatsTabMonth'], ['year', 'medStatsTabYear']].forEach(([mode, id]) => {
        const button = document.getElementById(id);
        if (button) button.className = mode === medStatsMode
          ? 'flex-1 py-1.5 rounded-lg font-bold bg-slate-600 text-white transition-all shadow'
          : 'flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
      });
      const navigator = document.getElementById('medStatsPeriodNavigator');
      const periodTitle = document.getElementById('medStatsPeriodTitle');
      if (navigator) navigator.classList.toggle('hidden', medStatsMode === 'history');
      if (periodTitle) {
        periodTitle.textContent = medStatsMode === 'month' ? `${monthNames[selectedMonth]} ${selectedYear}` : String(selectedYear);
      }

      let rangeStart;
      let rangeEnd;
      if (medStatsMode === 'month') {
        rangeStart = new Date(selectedYear, selectedMonth, 1);
        rangeEnd = new Date(selectedYear, selectedMonth + 1, 0);
        const activePatIdForRange = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
        const patMedsForRange = medications.filter(m => !m.isBaby && ((m && m.patientId) || 'pat_1') === activePatIdForRange);
        if (patMedsForRange.length > 0 && !window._manualMedStatsNav) {
          const hasAnyInMonth = patMedsForRange.some(m => {
            const [y, mo, d] = String(m.startDate || '').split('-').map(Number);
            if (!y || !mo || !d) return false;
            const st = new Date(y, mo - 1, d);
            const en = new Date(y, mo - 1, d + Math.max(1, Number(m.duration) || 1) - 1);
            return st <= rangeEnd && en >= rangeStart;
          });
          if (!hasAnyInMonth) {
            const latestMed = patMedsForRange.map(m => m.startDate).filter(Boolean).sort().pop();
            if (latestMed) {
              const [ly, lm] = latestMed.split('-').map(Number);
              medStatsDate = new Date(ly, lm - 1, 1);
              rangeStart = new Date(ly, lm - 1, 1);
              rangeEnd = new Date(ly, lm, 0);
              if (periodTitle) periodTitle.textContent = `${monthNames[lm - 1]} ${ly}`;
            }
          }
        }
      } else if (medStatsMode === 'year') {
        rangeStart = new Date(selectedYear, 0, 1);
        rangeEnd = new Date(selectedYear, 11, 31);
      } else {
        let earliest = null;
        let latest = null;
        const allMedsForRange = [...medications];
        allMedsForRange.forEach(med => {
          const [year, month, day] = String(med.startDate || '').split('-').map(Number);
          if (!year || !month || !day) return;
          const start = new Date(year, month - 1, day);
          const end = new Date(year, month - 1, day + Math.max(Number(med.duration) || 1, 1) - 1);
          if (!earliest || start < earliest) earliest = start;
          if (!latest || end > latest) latest = end;
        });
        rangeStart = earliest || new Date(now.getFullYear(), now.getMonth(), now.getDate());
        rangeEnd = latest || rangeStart;
      }

      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const btForStats = getBabyTrackerDataSafe();
      const groups = new Map();
      const cursor = new Date(rangeStart);
      let guard = 0;
      while (cursor <= rangeEnd && guard < 4000) {
        const dateKey = formatDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
        getDosesForMedDate(dateKey, false).filter(item => !item.isBaby && ((item.med && item.med.patientId) || 'pat_1') === activePatId).forEach(item => {
          const { med, doseId, time } = item;
          const [hours, minutes] = time.split(':').map(Number);
          const scheduled = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), hours, minutes);
          let taken = false;
          if (item.isBaby) {
            const b = (btForStats && Array.isArray(btForStats.babies)) ? btForStats.babies.find(x => x.id === item.babyId) : null;
            taken = !!(b && b.health && b.health.medLogs && b.health.medLogs[`${dateKey}_${item.rawDoseId}`]);
          } else {
            taken = !!medLogs[`${dateKey}_${doseId}`];
          }
          const status = taken ? 'taken' : (scheduled <= now ? 'missed' : 'upcoming');
          const groupKey = item.isBaby ? `baby::${item.babyId}::${med.id}` : med.id;
          if (!groups.has(groupKey)) groups.set(groupKey, { med, taken: 0, missed: 0, upcoming: 0, items: [] });
          const group = groups.get(groupKey);
          group[status] += 1;
          group.items.push({ dateKey, time, status });
        });
        cursor.setDate(cursor.getDate() + 1);
        guard += 1;
      }

      if (selectedMedStatsId !== null && !groups.has(selectedMedStatsId)) selectedMedStatsId = null;

      const scope = selectedMedStatsId === null ? Array.from(groups.values()) : [groups.get(selectedMedStatsId)];
      const totals = scope.reduce((acc, group) => ({
        taken: acc.taken + group.taken,
        missed: acc.missed + group.missed,
        upcoming: acc.upcoming + group.upcoming
      }), { taken: 0, missed: 0, upcoming: 0 });
      const percent = (taken, missed) => taken + missed > 0 ? `${Math.round(taken / (taken + missed) * 100)}%` : '—';
      const selectedLabel = selectedMedStatsId === null ? 'Todos' : groups.get(selectedMedStatsId).med.name;
      const card = (label, value, colorClass) => `
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[11px] text-slate-400 font-semibold">${label}</span>
          <strong class="block text-xl ${colorClass} font-black truncate">${value}</strong>
        </div>`;
      overview.innerHTML =
        card('Total de tomas', totals.taken + totals.missed + totals.upcoming, 'text-blue-300') +
        card('Tomadas', totals.taken, 'text-emerald-300') +
        card('Sin tomar', totals.missed, 'text-rose-300') +
        card('Próximas', totals.upcoming, 'text-amber-300') +
        card('Adherencia', percent(totals.taken, totals.missed), 'text-teal-300') +
        card('Medicamento seleccionado', escapeHtml(selectedLabel), 'text-slate-100');

      if (!breakdown) return;
      if (groups.size === 0) {
        breakdown.innerHTML = '<p class="text-center py-3 text-slate-500 text-xs italic">Aún no hay estadísticas para mostrar.</p>';
        return;
      }

      const statusLabel = {
        taken: '<span class="font-bold text-emerald-300">✔ Tomada</span>',
        missed: '<span class="font-bold text-rose-300">✖ Sin tomar</span>',
        upcoming: '<span class="font-bold text-amber-300">Próxima</span>'
      };
      breakdown.innerHTML = Array.from(groups.entries())
        .sort((a, b) => (b[1].taken + b[1].missed + b[1].upcoming) - (a[1].taken + a[1].missed + a[1].upcoming) || a[1].med.name.localeCompare(b[1].med.name, 'es'))
        .map(([id, group]) => {
          const total = group.taken + group.missed + group.upcoming;
          const expanded = expandedMedStatsIds.has(id);
          const isSelected = selectedMedStatsId === id;
          const itemsHTML = [...group.items]
            .sort((a, b) => `${a.dateKey} ${a.time}`.localeCompare(`${b.dateKey} ${b.time}`))
            .map(item => `
              <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px]">
                <span class="text-slate-300 capitalize">${escapeHtml(formatHealthControlDate(item.dateKey, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))} · ${escapeHtml(formatTime(item.time))}</span>
                ${statusLabel[item.status]}
              </div>`).join('');
          return `<div class="rounded-lg bg-slate-900 border ${isSelected ? 'border-blue-400/70' : 'border-slate-800'} overflow-hidden">
            <div class="flex items-center gap-2">
              <button type="button" data-med-id="${escapeHtml(id)}" aria-pressed="${isSelected}" data-action="selectMedicationStatsMed" data-arg-dataset="medId" class="flex-1 min-w-0 flex items-center justify-between gap-3 p-2.5 text-left hover:bg-slate-800/70 transition-colors">
                <span class="text-xs font-bold text-slate-100 truncate">${escapeHtml(group.med.name)}</span>
                <span class="text-[11px] text-slate-400 whitespace-nowrap">${group.taken} de ${total} toma${total !== 1 ? 's' : ''} · ${percent(group.taken, group.missed)}</span>
              </button>
              <button type="button" data-med-id="${escapeHtml(id)}" aria-label="${expanded ? 'Ocultar' : 'Mostrar'} tomas de ${escapeHtml(group.med.name)}" aria-expanded="${expanded}" data-action="toggleMedicationStatsGroup" data-arg-dataset="medId" class="px-3 py-2.5 text-slate-400 hover:text-white transition-colors">
                <i class="fa-solid fa-chevron-right text-[11px] transition-transform ${expanded ? 'rotate-90' : ''}"></i>
              </button>
            </div>
            <div class="${expanded ? 'block' : 'hidden'} border-t border-slate-800 p-2 space-y-1.5 max-h-64 overflow-y-auto">${itemsHTML}</div>
          </div>`;
        }).join('');
    }

