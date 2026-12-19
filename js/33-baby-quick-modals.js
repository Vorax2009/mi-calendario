// ===== MÓDULO 33: MODALES RÁPIDOS DE BEBÉ =====
    function openBabyRegistrationChooserFromDay() {
      if (!requirePremium('baby')) return;
      const bt = getBabyTrackerDataSafe();
      let babyName = 'el bebé';
      if (bt && Array.isArray(bt.babies) && bt.babies.length > 0) {
        const b = bt.babies.find(item => item.id === bt.activeBabyId) || bt.babies[0];
        if (b && b.profile && b.profile.name) babyName = b.profile.name.trim();
      }
      const labelEl = document.getElementById('baby-chooser-name');
      if (labelEl) labelEl.textContent = babyName;

      const chooser = document.getElementById('babyRegistrationChooser');
      if (chooser) {
        chooser.classList.remove('hidden');
        chooser.classList.add('flex');
      }
    }

    function closeBabyRegistrationChooser() {
      const chooser = document.getElementById('babyRegistrationChooser');
      if (chooser) {
        chooser.classList.add('hidden');
        chooser.classList.remove('flex');
      }
    }


    function getActiveBabyObjectSafe() {
      const store = getBabyTrackerDataSafe();
      if (!store || !Array.isArray(store.babies) || store.babies.length === 0) return { store: null, baby: null, name: 'el bebé' };
      const baby = store.babies.find(b => b.id === store.activeBabyId) || store.babies[0];
      const name = (baby && baby.profile && baby.profile.name) ? baby.profile.name.trim() : 'el bebé';
      return { store, baby, name };
    }

    function persistBabyTrackerStoreSafe(store) {
      if (!store) return;
      try {
        store.lastUpdatedAt = Date.now();
        if (Array.isArray(store.babies)) {
          const ab = store.babies.find(b => b && b.id === store.activeBabyId) || store.babies[0];
          if (ab) ab.updatedAt = Date.now();
        }
        window.OmniStore.set('baby_tracker_multi_v1', JSON.stringify(store));
        if (typeof window.setBabyTrackerState === 'function') {
          window.setBabyTrackerState(store);
        }
        if (typeof window.syncOmniTaskWidgetData === 'function') {
          setTimeout(window.syncOmniTaskWidgetData, 50);
        }
      } catch (err) {
        console.error('Error saving baby tracker store:', err);
      }
      saveToLocalStorage();
    }

    function getCurrentHHMM() {
      const now = new Date();
      return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    }

    // 1. MODAL INDIVIDUAL: AGENDAR O EDITAR CONTROL MÉDICO DEL BEBÉ
    function openBabyControlModal(presetDateKey = null, editId = null) {
      closeBabyRegistrationChooser();
      closeHealthRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyControlModal');
      const form = document.getElementById('babyControlModalForm');
      if (form) form.reset();

      const editInput = document.getElementById('babyControlModalEditId');
      if (editInput) editInput.value = editId || '';

      const nameInput = document.getElementById('babyControlModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const existing = (editId && btState && btState.health && Array.isArray(btState.health.medicalControls))
        ? btState.health.medicalControls.find(c => c && c.id === editId)
        : null;

      const titleSpan = document.getElementById('babyControlModalTitle');
      const typeSelect = document.getElementById('babyControlModalSpecialty');
      const customBox = document.getElementById('babyControlModalCustomContainer');
      const customText = document.getElementById('babyControlModalCustomText');
      const dateInput = document.getElementById('babyControlModalDate');
      const timeInput = document.getElementById('babyControlModalTime');
      const doctorInput = document.getElementById('babyControlModalDoctor');
      const notesText = document.getElementById('babyControlModalNotes');

      if (existing) {
        if (titleSpan) titleSpan.textContent = `Editar Control de ${babyName}`;
        if (typeSelect) typeSelect.value = existing.type || 'cita_medica';
        const isOther = (existing.type === 'otro');
        if (customBox) customBox.classList.toggle('hidden', !isOther);
        if (customText) customText.value = existing.customType || '';
        if (dateInput) dateInput.value = existing.date || defaultDate;
        if (timeInput) timeInput.value = existing.time || '10:00';
        if (doctorInput) doctorInput.value = existing.doctor || '';
        if (notesText) notesText.value = existing.notes || '';
        const bcAlEn = document.getElementById('babyControlModalAlarmEnabled');
        const bcAlWrap = document.getElementById('babyControlModalAlarmTimeWrap');
        const bcAlTime = document.getElementById('babyControlModalAlarmTime');
        if (bcAlEn) bcAlEn.checked = !!existing.alarmEnabled;
        if (bcAlWrap) bcAlWrap.classList.toggle('hidden', !existing.alarmEnabled);
        if (bcAlTime) bcAlTime.value = existing.alarmTime || existing.time || '08:00';
      } else {
        if (titleSpan) titleSpan.textContent = `Agendar Control para ${babyName}`;
        if (typeSelect) typeSelect.value = 'cita_medica';
        if (customBox) customBox.classList.add('hidden');
        if (customText) customText.value = '';
        if (dateInput) dateInput.value = defaultDate;
        if (timeInput) timeInput.value = '10:00';
        if (doctorInput) doctorInput.value = '';
        if (notesText) notesText.value = '';
        const bcAlEn = document.getElementById('babyControlModalAlarmEnabled');
        const bcAlWrap = document.getElementById('babyControlModalAlarmTimeWrap');
        const bcAlTime = document.getElementById('babyControlModalAlarmTime');
        if (bcAlEn) bcAlEn.checked = false;
        if (bcAlWrap) bcAlWrap.classList.add('hidden');
        if (bcAlTime) bcAlTime.value = '08:00';
      }

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyControlModal() {
      const modal = document.getElementById('babyControlModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function handleBabyControlModalSpecialtyChange() {
      const select = document.getElementById('babyControlModalSpecialty');
      const customBox = document.getElementById('babyControlModalCustomContainer');
      const customInput = document.getElementById('babyControlModalCustomText');
      if (select && customBox) {
        const isOther = select.value === 'otro';
        customBox.classList.toggle('hidden', !isOther);
        if (isOther && customInput) customInput.focus();
      }
    }

    function saveBabyControlFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const editId = document.getElementById('babyControlModalEditId')?.value || '';
      const typeSelect = document.getElementById('babyControlModalSpecialty');
      const customText = document.getElementById('babyControlModalCustomText');
      const dateInput = document.getElementById('babyControlModalDate');
      const timeInput = document.getElementById('babyControlModalTime');
      const doctorInput = document.getElementById('babyControlModalDoctor');
      const notesText = document.getElementById('babyControlModalNotes');

      const type = (typeSelect && typeSelect.value) || 'cita_medica';
      const customType = (customText && customText.value ? customText.value.trim() : '');
      const date = (dateInput && dateInput.value) || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const time = (timeInput && timeInput.value) || '10:00';
      const doctor = (doctorInput && doctorInput.value ? doctorInput.value.trim() : '');
      const notes = (notesText && notesText.value ? notesText.value.trim() : '');
      const alarmEnabled = !!document.getElementById('babyControlModalAlarmEnabled')?.checked;
      const alarmTime = document.getElementById('babyControlModalAlarmTime')?.value || time || '08:00';

      if (!btState.health) btState.health = {};
      if (!Array.isArray(btState.health.medicalControls)) btState.health.medicalControls = [];

      const existingIdx = editId ? btState.health.medicalControls.findIndex(c => c && c.id === editId) : -1;
      if (existingIdx >= 0) {
        btState.health.medicalControls[existingIdx] = {
          ...btState.health.medicalControls[existingIdx],
          type,
          customType,
          date,
          time,
          doctor,
          notes,
          alarmEnabled,
          alarmTime
        };
      } else {
        btState.health.medicalControls.push({
          id: 'bmc_' + Date.now(),
          type,
          customType,
          date,
          time,
          doctor,
          notes,
          alarmEnabled,
          alarmTime,
          attended: false
        });
      }

      persistBabyTrackerStoreSafe(store);
      if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh(alarmEnabled);
      closeBabyControlModal();
      renderAll();
      if (!document.getElementById('day-detail-modal')?.classList.contains('hidden')) {
        renderModalNotesList();
      }

      const specNames = {
        cita_medica: 'Cita médica',
        examenes: 'Exámenes',
        nutricionista: 'Nutricionista',
        dentista: 'Dentista',
        traumatologo: 'Traumatólogo'
      };
      const specLabel = type === 'otro' && customType ? customType : (specNames[type] || 'Control médico');
      showToast(existingIdx >= 0 ? 'Control Actualizado' : 'Control Agendado', `${specLabel} para ${bName} (${date}).`, 'fa-calendar-check', 'text-indigo-400');
    }

    // 2. MODAL INDIVIDUAL: MEDICAMENTO DEL BEBÉ
    function calculateBabyDoseHelper() {
      const doseVal = document.getElementById('babyMedModalDose')?.value || '';
      const doseUnit = document.getElementById('babyMedModalDoseUnit')?.value || 'mg';
      const formType = (document.getElementById('babyMedModalFormType')?.value || '').trim();
      const calcBox = document.getElementById('babyDoseCalcResult');
      const calcText = document.getElementById('babyDoseCalcText');
      if (!calcBox || !calcText) return;

      const calculation = getDoseCalculation(doseVal, doseUnit, formType);
      if (!calculation) {
        calcBox.classList.add('hidden');
        return;
      }

      calcText.innerHTML = `Equivalencia matemática: <strong class="text-slate-100">${calculation.equivalence}</strong>. ${calculation.warning}`;
      calcBox.classList.remove('hidden');
    }

    function openBabyMedModal(presetDateKey = null, editId = null) {
      closeBabyRegistrationChooser();
      closeHealthRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyMedModal');
      const form = document.getElementById('babyMedModalForm');
      if (form) form.reset();

      const calcBox = document.getElementById('babyDoseCalcResult');
      if (calcBox) calcBox.classList.add('hidden');

      const editInput = document.getElementById('babyMedModalEditId');
      if (editInput) editInput.value = editId || '';

      const nameInput = document.getElementById('babyMedModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const existing = (editId && btState && btState.health && Array.isArray(btState.health.medications))
        ? btState.health.medications.find(m => m && m.id === editId)
        : null;

      const titleSpan = document.getElementById('babyMedModalTitle');
      const medNameInput = document.getElementById('babyMedModalName');
      const doseValInput = document.getElementById('babyMedModalDose');
      const doseUnitSelect = document.getElementById('babyMedModalDoseUnit');
      const formTypeInput = document.getElementById('babyMedModalFormType');
      const freqSelect = document.getElementById('babyMedModalFrequency');
      const timeInput = document.getElementById('babyMedModalTime');
      const durInput = document.getElementById('babyMedModalDuration');
      const dateInput = document.getElementById('babyMedModalStartDate');
      const notesInput = document.getElementById('babyMedModalNotes');

      if (existing) {
        if (titleSpan) titleSpan.textContent = `Editar Medicamento de ${babyName}`;
        if (medNameInput) medNameInput.value = existing.name || '';

        let parsedVal = existing.doseVal || '';
        let parsedUnit = existing.doseUnit || 'mg';
        if (!parsedVal && existing.dose) {
          const m = String(existing.dose).trim().match(/^(\d+(?:[.,]\d+)?)\s*(mg|ml|gotas|g|mcg|UI)?/i);
          if (m) {
            parsedVal = m[1].replace(',', '.');
            if (m[2]) {
              const uLower = m[2].toLowerCase();
              parsedUnit = uLower === 'ui' ? 'UI' : uLower;
            }
          }
        }
        if (doseValInput) doseValInput.value = parsedVal;
        if (doseUnitSelect) doseUnitSelect.value = parsedUnit;
        if (formTypeInput) formTypeInput.value = existing.formType || '';
        if (freqSelect) freqSelect.value = String(existing.frequency || 8);
        if (timeInput) timeInput.value = existing.time || '08:00';
        if (durInput) durInput.value = String(existing.duration || 7);
        if (dateInput) dateInput.value = existing.startDate || defaultDate;
        if (notesInput) notesInput.value = existing.notes || '';
        const bmAlEn = document.getElementById('babyMedModalAlarmEnabled');
        if (bmAlEn) bmAlEn.checked = !!existing.alarmEnabled;
        calculateBabyDoseHelper();
      } else {
        if (titleSpan) titleSpan.textContent = `Medicamento para ${babyName}`;
        if (doseUnitSelect) doseUnitSelect.value = 'mg';
        if (formTypeInput) formTypeInput.value = '';
        if (dateInput) dateInput.value = defaultDate;
        if (timeInput) timeInput.value = '08:00';
        if (freqSelect) freqSelect.value = '8';
        if (durInput) durInput.value = '7';
        const bmAlEn = document.getElementById('babyMedModalAlarmEnabled');
        if (bmAlEn) bmAlEn.checked = true;
      }

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyMedModal() {
      const modal = document.getElementById('babyMedModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyMedFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const editId = document.getElementById('babyMedModalEditId')?.value || '';
      const name = (document.getElementById('babyMedModalName')?.value || '').trim();
      const doseVal = (document.getElementById('babyMedModalDose')?.value || '').trim();
      const doseUnit = document.getElementById('babyMedModalDoseUnit')?.value || 'mg';
      const formType = (document.getElementById('babyMedModalFormType')?.value || '').trim();
      const frequency = parseInt(document.getElementById('babyMedModalFrequency')?.value, 10) || 8;
      const time = document.getElementById('babyMedModalTime')?.value || '08:00';
      const duration = parseInt(document.getElementById('babyMedModalDuration')?.value, 10) || 7;
      const startDate = document.getElementById('babyMedModalStartDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const notes = (document.getElementById('babyMedModalNotes')?.value || '').trim();
      const alarmEnabled = !!document.getElementById('babyMedModalAlarmEnabled')?.checked;

      if (!name || !doseVal) return;

      const calculation = getDoseCalculation(doseVal, doseUnit, formType);
      const calculatedDoseStr = calculation
        ? `${calculation.equivalence} (${calculation.warning})`
        : '';
      const dose = `${doseVal} ${doseUnit}`.trim();
      const formKind = inferMedFormKind(formType);

      if (!btState.health) btState.health = {};
      if (!Array.isArray(btState.health.medications)) btState.health.medications = [];

      const existingIdx = editId ? btState.health.medications.findIndex(m => m && m.id === editId) : -1;
      if (existingIdx >= 0) {
        btState.health.medications[existingIdx] = {
          ...btState.health.medications[existingIdx],
          name,
          dose,
          doseVal,
          doseUnit,
          formType,
          formKind,
          calculatedDoseStr,
          frequency,
          time,
          duration,
          startDate,
          notes,
          alarmEnabled,
          updatedAt: Date.now()
        };
      } else {
        btState.health.medications.push({
          id: 'bmed_' + Date.now(),
          name,
          dose,
          doseVal,
          doseUnit,
          formType,
          formKind,
          calculatedDoseStr,
          frequency,
          time,
          duration,
          startDate,
          notes,
          alarmEnabled,
          updatedAt: Date.now()
        });
      }

      persistBabyTrackerStoreSafe(store);
      if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh(alarmEnabled);
      closeBabyMedModal();
      renderAll();
      if (!document.getElementById('day-detail-modal')?.classList.contains('hidden')) {
        renderModalNotesList();
      }

      showToast(existingIdx >= 0 ? 'Medicamento Actualizado' : 'Medicamento Registrado', `${name} (${dose}) para ${bName} guardado con éxito.`, 'fa-pills', 'text-blue-400');
    }

    // 3. MODAL INDIVIDUAL: ALIMENTACIÓN DEL BEBÉ
    function openBabyFeedingModal(presetDateKey = null) {
      closeBabyRegistrationChooser();
      const { name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyFeedingModal');
      const form = document.getElementById('babyFeedingModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyFeedingModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const titleSpan = document.getElementById('babyFeedingModalTitle');
      if (titleSpan) titleSpan.textContent = `Alimentación de ${babyName}`;

      const dateInput = document.getElementById('babyFeedingModalDate');
      if (dateInput) {
        const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        dateInput.value = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;
      }

      const timeInput = document.getElementById('babyFeedingModalTime');
      if (timeInput) timeInput.value = getCurrentHHMM();

      const kindSelect = document.getElementById('babyFeedingModalKind');
      if (kindSelect) kindSelect.value = 'milk';
      handleBabyFeedingModalKindChange();

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyFeedingModal() {
      const modal = document.getElementById('babyFeedingModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function handleBabyFeedingModalKindChange() {
      const kindSelect = document.getElementById('babyFeedingModalKind');
      const amountBox = document.getElementById('babyFeedingModalAmountContainer');
      const labelInput = document.getElementById('babyFeedingModalLabel');
      if (!kindSelect) return;

      const kind = kindSelect.value;
      if (amountBox) {
        amountBox.classList.toggle('opacity-50', kind === 'solid');
      }
      if (labelInput && !labelInput.value) {
        if (kind === 'milk') labelInput.placeholder = 'Ej. Biberón de fórmula, Leche materna...';
        else if (kind === 'solid') labelInput.placeholder = 'Ej. Papilla de pera, Puré de verduras...';
        else labelInput.placeholder = 'Ej. Agua en vasito...';
      }
    }

    function saveBabyFeedingFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const kind = document.getElementById('babyFeedingModalKind')?.value || 'milk';
      const rawAmount = parseInt(document.getElementById('babyFeedingModalAmount')?.value, 10) || 0;
      const amountMl = kind === 'solid' ? 0 : rawAmount;
      const entryDate = document.getElementById('babyFeedingModalDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const time = document.getElementById('babyFeedingModalTime')?.value || getCurrentHHMM();
      const label = (document.getElementById('babyFeedingModalLabel')?.value || '').trim();

      if (!label) return;

      if (!btState.feeding) btState.feeding = { milkGoalMl: 600, entries: [] };
      if (!Array.isArray(btState.feeding.entries)) btState.feeding.entries = [];
      btState.feeding.entries.push({
        id: 'f_' + Date.now(),
        date: entryDate,
        time,
        kind,
        amountMl,
        label
      });

      persistBabyTrackerStoreSafe(store);
      closeBabyFeedingModal();
      renderAll();

      showToast('Alimentación Registrada', `${label}${amountMl ? ` (${amountMl} ml)` : ''} para ${bName} guardado.`, 'fa-bottle-droplet', 'text-amber-400');
    }

    // 3B. MODAL INDIVIDUAL: FECHA DE RETIRO DE LECHE
    function openBabyMilkPickupModal(presetDateKey = null, editId = null) {
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyMilkPickupModal');
      const form = document.getElementById('babyMilkPickupModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyMilkPickupModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const editInput = document.getElementById('babyMilkPickupModalEditId');
      if (editInput) editInput.value = editId || '';

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babyMilkPickupModalDate');
      const nextDateInput = document.getElementById('babyMilkPickupModalNextDate');
      const cansInput = document.getElementById('babyMilkPickupModalCans');
      const gramsInput = document.getElementById('babyMilkPickupModalGrams');
      const brandInput = document.getElementById('babyMilkPickupModalBrand');
      const placeInput = document.getElementById('babyMilkPickupModalPlace');
      const notesInput = document.getElementById('babyMilkPickupModalNotes');
      const titleSpan = document.getElementById('babyMilkPickupModalTitle');

      const existing = (editId && btState && btState.feeding && Array.isArray(btState.feeding.milkPickups))
        ? btState.feeding.milkPickups.find(p => p && p.id === editId)
        : null;

      if (existing) {
        if (titleSpan) titleSpan.textContent = `Editar Retiro de Leche`;
        if (dateInput) dateInput.value = existing.date || defaultDate;
        if (nextDateInput) nextDateInput.value = existing.nextDate || '';
        if (cansInput) cansInput.value = existing.cans || 2;
        if (gramsInput) gramsInput.value = existing.gramsPerCan || 800;
        if (brandInput) brandInput.value = existing.brand || '';
        if (placeInput) placeInput.value = existing.place || '';
        if (notesInput) notesInput.value = existing.notes || '';
      } else {
        if (titleSpan) titleSpan.textContent = `Registrar Retiro de Leche`;
        if (dateInput) dateInput.value = defaultDate;
        // Sugerir próximo retiro a 30 días
        const dParts = defaultDate.split('-').map(Number);
        const nextD = new Date(dParts[0], dParts[1] - 1, dParts[2]);
        nextD.setDate(nextD.getDate() + 30);
        if (nextDateInput) nextDateInput.value = formatDateKey(nextD.getFullYear(), nextD.getMonth(), nextD.getDate());
        if (cansInput) cansInput.value = 2;
        if (gramsInput) gramsInput.value = 800;
      }

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyMilkPickupModal() {
      const modal = document.getElementById('babyMilkPickupModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyMilkPickupFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const editId = document.getElementById('babyMilkPickupModalEditId')?.value || '';
      const date = document.getElementById('babyMilkPickupModalDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const nextDate = document.getElementById('babyMilkPickupModalNextDate')?.value || '';
      const cans = Math.max(1, parseInt(document.getElementById('babyMilkPickupModalCans')?.value, 10) || 1);
      const gramsPerCan = Math.max(50, parseInt(document.getElementById('babyMilkPickupModalGrams')?.value, 10) || 800);
      const brand = (document.getElementById('babyMilkPickupModalBrand')?.value || '').trim() || 'Leche / Fórmula';
      const place = (document.getElementById('babyMilkPickupModalPlace')?.value || '').trim();
      const notes = (document.getElementById('babyMilkPickupModalNotes')?.value || '').trim();

      if (!btState.feeding) btState.feeding = { milkGoalMl: 600, entries: [], milkPickups: [], formulaCans: [] };
      if (!Array.isArray(btState.feeding.milkPickups)) btState.feeding.milkPickups = [];

      const record = {
        id: editId || ('mp_' + Date.now()),
        date,
        nextDate,
        cans,
        gramsPerCan,
        brand,
        place,
        notes
      };

      const existingIdx = editId ? btState.feeding.milkPickups.findIndex(p => p && p.id === editId) : -1;
      if (existingIdx >= 0) {
        btState.feeding.milkPickups[existingIdx] = record;
      } else {
        btState.feeding.milkPickups.push(record);
      }

      persistBabyTrackerStoreSafe(store);
      closeBabyMilkPickupModal();
      renderAll();

      showToast(existingIdx >= 0 ? 'Retiro Actualizado' : 'Retiro de Leche Guardado', `${cans} tarro(s) de ${brand} (${date}) para ${bName}.`, 'fa-box-open', 'text-amber-400');
    }

    // 3C. MODAL INDIVIDUAL: CONTADOR DE TARRO DE LECHE (DESDE APERTURA HASTA CUÁNDO DURA)
    function updateFormulaCanEndDatePreview() {
      const openDateVal = document.getElementById('babyFormulaCanModalOpenDate')?.value;
      const durationVal = Math.max(1, parseInt(document.getElementById('babyFormulaCanModalDuration')?.value, 10) || 15);
      const endDateInput = document.getElementById('babyFormulaCanModalEndDate');
      const previewText = document.getElementById('babyFormulaCanPreviewText');

      if (openDateVal && /^\d{4}-\d{2}-\d{2}$/.test(openDateVal)) {
        const parts = openDateVal.split('-').map(Number);
        const endD = new Date(parts[0], parts[1] - 1, parts[2]);
        endD.setDate(endD.getDate() + durationVal);
        const endIso = formatDateKey(endD.getFullYear(), endD.getMonth(), endD.getDate());
        if (endDateInput) endDateInput.value = endIso;
        if (previewText) {
          previewText.textContent = `Dura ${durationVal} día${durationVal === 1 ? '' : 's'} (hasta el ${formatHealthControlDate(endIso, { day: 'numeric', month: 'short' })})`;
        }
      }
    }

    function updateFormulaCanDurationFromEndDate() {
      const openDateVal = document.getElementById('babyFormulaCanModalOpenDate')?.value;
      const endDateVal = document.getElementById('babyFormulaCanModalEndDate')?.value;
      const durationInput = document.getElementById('babyFormulaCanModalDuration');
      const previewText = document.getElementById('babyFormulaCanPreviewText');

      if (openDateVal && endDateVal && /^\d{4}-\d{2}-\d{2}$/.test(openDateVal) && /^\d{4}-\d{2}-\d{2}$/.test(endDateVal)) {
        const [oy, om, od] = openDateVal.split('-').map(Number);
        const [ey, em, ed] = endDateVal.split('-').map(Number);
        const diffDays = Math.max(1, Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(oy, om - 1, od)) / 86400000));
        if (durationInput) durationInput.value = diffDays;
        if (previewText) {
          previewText.textContent = `Dura ${diffDays} día${diffDays === 1 ? '' : 's'} (hasta el ${formatHealthControlDate(endDateVal, { day: 'numeric', month: 'short' })})`;
        }
      }
    }

    function openBabyFormulaCanModal(presetDateKey = null, editId = null) {
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyFormulaCanModal');
      const form = document.getElementById('babyFormulaCanModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyFormulaCanModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const editInput = document.getElementById('babyFormulaCanModalEditId');
      if (editInput) editInput.value = editId || '';

      const fallbackDate = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const brandInput = document.getElementById('babyFormulaCanModalBrand');
      const weightSelect = document.getElementById('babyFormulaCanModalWeight');
      const durationInput = document.getElementById('babyFormulaCanModalDuration');
      const openDateInput = document.getElementById('babyFormulaCanModalOpenDate');
      const endDateInput = document.getElementById('babyFormulaCanModalEndDate');
      const notesInput = document.getElementById('babyFormulaCanModalNotes');
      const titleSpan = document.getElementById('babyFormulaCanModalTitle');

      const existing = (editId && btState && btState.feeding && Array.isArray(btState.feeding.formulaCans))
        ? btState.feeding.formulaCans.find(c => c && c.id === editId)
        : null;

      if (existing) {
        if (titleSpan) titleSpan.textContent = 'Editar Contador del Tarro';
        if (brandInput) brandInput.value = existing.brand || '';
        if (weightSelect) weightSelect.value = String(existing.weightGrams || 800);
        if (durationInput) durationInput.value = existing.expectedDays || 15;
        if (openDateInput) openDateInput.value = existing.openDate || defaultDate;
        if (endDateInput && existing.endDate) {
          endDateInput.value = existing.endDate;
          updateFormulaCanDurationFromEndDate();
        } else {
          updateFormulaCanEndDatePreview();
        }
        if (notesInput) notesInput.value = existing.notes || '';
      } else {
        if (titleSpan) titleSpan.textContent = 'Abrir Nuevo Tarro de Leche';
        if (weightSelect) weightSelect.value = '800';
        if (durationInput) durationInput.value = '15';
        if (openDateInput) openDateInput.value = defaultDate;
        updateFormulaCanEndDatePreview();
      }

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyFormulaCanModal() {
      const modal = document.getElementById('babyFormulaCanModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyFormulaCanFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const editId = document.getElementById('babyFormulaCanModalEditId')?.value || '';
      const brand = (document.getElementById('babyFormulaCanModalBrand')?.value || '').trim() || 'Tarro de Leche';
      const weightGrams = parseInt(document.getElementById('babyFormulaCanModalWeight')?.value, 10) || 800;
      const expectedDays = Math.max(1, parseInt(document.getElementById('babyFormulaCanModalDuration')?.value, 10) || 15);
      const openDate = document.getElementById('babyFormulaCanModalOpenDate')?.value || formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const endDate = document.getElementById('babyFormulaCanModalEndDate')?.value || '';
      const notes = (document.getElementById('babyFormulaCanModalNotes')?.value || '').trim();

      if (!btState.feeding) btState.feeding = { milkGoalMl: 600, entries: [], milkPickups: [], formulaCans: [] };
      if (!Array.isArray(btState.feeding.formulaCans)) btState.feeding.formulaCans = [];

      const existingIdx = editId ? btState.feeding.formulaCans.findIndex(c => c && c.id === editId) : -1;
      if (existingIdx >= 0) {
        const prev = btState.feeding.formulaCans[existingIdx];
        btState.feeding.formulaCans[existingIdx] = {
          ...prev,
          brand,
          weightGrams,
          expectedDays,
          openDate,
          endDate,
          notes
        };
      } else {
        // Si abre un nuevo tarro, marcar cualquier tarro activo anterior como terminado hoy
        const todayIso = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
        btState.feeding.formulaCans.forEach(c => {
          if (c && c.status === 'active') {
            c.status = 'finished';
            if (!c.finishedDate) c.finishedDate = openDate || todayIso;
          }
        });

        btState.feeding.formulaCans.push({
          id: 'can_' + Date.now(),
          brand,
          weightGrams,
          expectedDays,
          openDate,
          endDate,
          finishedDate: '',
          status: 'active',
          notes
        });
      }

      persistBabyTrackerStoreSafe(store);
      closeBabyFormulaCanModal();
      renderAll();

      showToast(existingIdx >= 0 ? 'Tarro Actualizado' : 'Contador de Tarro Iniciado', `${brand} (${weightGrams}g) abierto el ${openDate}.`, 'fa-jar', 'text-sky-400');
    }

    // 3D. MODAL INDIVIDUAL: COMPRA / INGRESO DE PAÑALES EN INVENTARIO
    function updateDiaperPurchaseTotalPreview() {
      const packs = Math.max(1, parseInt(document.getElementById('babyDiaperPurchaseModalPacks')?.value, 10) || 1);
      const unitsPerPack = Math.max(1, parseInt(document.getElementById('babyDiaperPurchaseModalUnitsPerPack')?.value, 10) || 40);
      const total = packs * unitsPerPack;
      const previewEl = document.getElementById('babyDiaperPurchaseTotalPreviewText');
      if (previewEl) {
        previewEl.textContent = `+${total} ${total === 1 ? 'unidad' : 'unidades'}`;
      }
    }


    // ===== PAÑALES: stock específico por nombre/marca y talla =====
    function btDiaperKey(brand, size) {
      return String(brand || 'Pañales').trim().toLowerCase() + '|' + String(size || 'M').trim().toUpperCase();
    }
    function btDiaperGroups(btState) {
      const dia = (btState && btState.diapers) || {};
      const map = {};
      const order = [];
      const ensure = (key, brand, size) => {
        if (!map[key]) {
          map[key] = { key, brand: brand || 'Pañales', size: size || 'M', added: 0, used: 0, available: 0 };
          order.push(key);
        }
        return map[key];
      };
      (Array.isArray(dia.purchases) ? dia.purchases : []).forEach(p => {
        if (!p) return;
        const g = ensure(btDiaperKey(p.brand, p.size), String(p.brand || 'Pañales').trim() || 'Pañales', p.size);
        g.added += Number(p.quantity) || ((Number(p.packs) || 1) * (Number(p.unitsPerPack) || 40));
      });
      let unassigned = 0;
      (Array.isArray(dia.entries) ? dia.entries : []).forEach(en => {
        if (!en) return;
        if (en.stockKey) ensure(en.stockKey, en.brand, en.size).used += 1;
        else unassigned += 1;
      });
      const groups = order.map(k => { const g = map[k]; g.available = g.added - g.used; return g; });
      return { groups, unassigned };
    }
    function btDiaperDefaultKey(btState) {
      const info = btDiaperGroups(btState);
      const act = btState && btState.diapers && btState.diapers.activeStockKey;
      const a = info.groups.find(g => g.key === act);
      if (a && a.available > 0) return a.key;
      const f = info.groups.find(g => g.available > 0);
      if (f) return f.key;
      return a ? a.key : '';
    }
    function btDiaperStockFields(btState, key) {
      if (!key) return {};
      const g = btDiaperGroups(btState).groups.find(x => x.key === key);
      return g ? { stockKey: g.key, brand: g.brand, size: g.size } : {};
    }
    function btDiaperOptionsHtml(btState, selectedKey) {
      const info = btDiaperGroups(btState);
      const opts = info.groups.map(g =>
        `<option value="${escapeHtml(g.key)}"${g.key === selectedKey ? ' selected' : ''}>${escapeHtml(g.brand)} · Talla ${escapeHtml(g.size)} — ${Math.max(0, g.available)} disp.</option>`
      ).join('');
      return opts + `<option value=""${!selectedKey ? ' selected' : ''}>Sin descontar de un stock específico</option>`;
    }
    function btDiaperEntryChipHtml(dp) {
      if (!dp || !dp.brand) return '';
      return `<span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">${escapeHtml(dp.brand)} · T${escapeHtml(dp.size || '')}</span>`;
    }
    function btDiaperStockByGroupHtml(btState) {
      const info = btDiaperGroups(btState);
      if (!info.groups.length) return '';
      return `
        <div class="space-y-1.5">
          <h6 class="text-[11px] font-black uppercase tracking-wider text-teal-300">📦 Disponibles por nombre y talla</h6>
          ${info.groups.map(g => `
            <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950/80 border ${g.available <= 15 ? 'border-rose-500/50' : 'border-teal-500/30'}">
              <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                <span class="text-xs font-bold text-slate-100 truncate">${escapeHtml(g.brand)}</span>
                <span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">Talla ${escapeHtml(g.size)}</span>
              </div>
              <strong class="text-sm font-black shrink-0 ${g.available <= 15 ? 'text-rose-400' : 'text-teal-300'}">${Math.max(0, g.available)} u.</strong>
            </div>
          `).join('')}
          ${info.unassigned > 0 ? `<p class="text-[11px] text-slate-500">Hay ${info.unassigned} cambio(s) antiguos sin pañal asignado; se descuentan solo del total.</p>` : ''}
        </div>`;
    }
    // Bloque "Stock y Control de Pañales" (se muestra en Cuidados > Pañal > Stock)
    function btDiaperStockBlockHtml(btState, c) {
      const { currentDiaperStock, diaperDaysAutonomy, effectiveDailyRate, estimatedDepletionDateStr, todayStr, activeDayKey } = c;
      return `
              <div class="p-3 rounded-2xl bg-slate-900/90 border border-teal-500/35 space-y-2.5">
                  <div class="flex items-center justify-between flex-wrap gap-1.5">
                    <span class="text-[11px] font-black uppercase tracking-wider text-teal-300">📦 Stock y Control de Pañales</span>
                    <span class="text-[11px] text-slate-400">Se descuenta automáticamente con cada cambio registrado</span>
                  </div>

                  <div class="flex items-center gap-1.5 flex-wrap">
                    <button type="button" data-action="openBabyDiaperPurchaseModal" data-arg="${escapeHtml(todayStr)}" class="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                      <i class="fa-solid fa-plus"></i> Agregar Paquete
                    </button>
                    <button type="button" data-action="openBabyDiaperModal" data-arg="${escapeHtml(activeDayKey)}" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/40 rounded-lg text-[11px] font-bold flex items-center gap-1 active:scale-95">
                      🚼 Registrar cambio (-1)
                    </button>
                  </div>

                  <div class="bg-slate-950/80 p-3 rounded-xl border ${currentDiaperStock <= 15 ? 'border-rose-500/50 bg-rose-950/25' : 'border-teal-500/40'} text-center">
                    <span class="text-[11px] text-slate-400 font-semibold block">🚼 Total de pañales disponibles</span>
                    <strong class="text-2xl font-black ${currentDiaperStock <= 15 ? 'text-rose-400' : 'text-teal-300'}">${currentDiaperStock} u.</strong>
                  </div>

                  ${btDiaperStockByGroupHtml(btState)}

                  <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-slate-950/80 p-2.5 rounded-xl border border-sky-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">⏳ Alcanzan para</span>
                      <strong class="text-base font-black text-sky-300">${diaperDaysAutonomy} ${diaperDaysAutonomy === 1 ? 'día' : 'días'}</strong>
                    </div>
                    <div class="bg-slate-950/80 p-2.5 rounded-xl border border-amber-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">📊 Consumo Diario</span>
                      <strong class="text-base font-black text-amber-300">~${effectiveDailyRate}/día</strong>
                    </div>
                    <div class="bg-slate-950/80 p-2.5 rounded-xl border border-purple-500/30">
                      <span class="text-[11px] text-slate-400 font-semibold block">🏁 Duran hasta</span>
                      <strong class="text-xs font-black text-purple-300 capitalize block mt-1">${estimatedDepletionDateStr ? escapeHtml(formatHealthControlDate(estimatedDepletionDateStr, { day: 'numeric', month: 'short' })) : 'Sin stock'}</strong>
                    </div>
                  </div>

                  <div class="pt-1.5 border-t border-slate-800/80 flex items-center justify-between gap-2 flex-wrap">
                    <div class="flex items-center gap-1.5">
                      <span class="text-[11px] font-bold text-slate-300">Ajuste rápido de unidades:</span>
                      <button type="button" data-bt-diaper-stock-adj="-5" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-300 font-bold text-[11px] border border-slate-700 active:scale-95">-5</button>
                      <button type="button" data-bt-diaper-stock-adj="-1" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-300 font-bold text-[11px] border border-slate-700 active:scale-95">-1</button>
                      <button type="button" data-bt-diaper-stock-adj="1" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold text-[11px] border border-slate-700 active:scale-95">+1</button>
                      <button type="button" data-bt-diaper-stock-adj="10" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold text-[11px] border border-slate-700 active:scale-95">+10</button>
                    </div>
                    <div class="flex items-center gap-1">
                      <button type="button" data-bt-quick-diaper="Mojado" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-[11px] border border-slate-700 active:scale-95">💧 +Pipí</button>
                      <button type="button" data-bt-quick-diaper="Sucio" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-[11px] border border-slate-700 active:scale-95">💩 +Popó</button>
                      <button type="button" data-bt-quick-diaper="Ambos" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 font-bold text-[11px] border border-slate-700 active:scale-95">✨ +Ambos</button>
                    </div>
                  </div>
                </div>
      `;
    }

    function btDiaperSummaryHtml(btState, periodUsed, periodPurchases) {
      const info = btDiaperGroups(btState);
      const rows = {};
      const row = (key, brand, size) => rows[key] || (rows[key] = { key, brand, size, used: 0, wet: 0, dirty: 0, both: 0, added: 0 });
      (periodUsed || []).forEach(d => {
        if (!d) return;
        const r = d.stockKey ? row(d.stockKey, d.brand || 'Pañales', d.size || '') : row('__none', 'Sin pañal asignado', '');
        r.used += 1;
        if (d.type === 'Mojado') r.wet += 1; else if (d.type === 'Sucio') r.dirty += 1; else if (d.type === 'Ambos') r.both += 1;
      });
      (periodPurchases || []).forEach(p => {
        if (!p) return;
        const r = row(btDiaperKey(p.brand, p.size), String(p.brand || 'Pañales').trim() || 'Pañales', p.size || 'M');
        r.added += Number(p.quantity) || ((Number(p.packs) || 1) * (Number(p.unitsPerPack) || 40));
      });
      const list = Object.values(rows).sort((a, b) => (b.used - a.used) || (b.added - a.added));
      if (!list.length) return '';
      return `
        <div class="space-y-1.5 pt-1">
          <h6 class="text-[11px] font-black uppercase tracking-wider text-sky-300">📊 Resumen por pañal y talla</h6>
          ${list.map(r => {
            const g = info.groups.find(x => x.key === r.key);
            return `
              <div class="p-2.5 rounded-xl bg-slate-900 border border-sky-500/25 text-xs space-y-1">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="font-bold text-slate-100">${escapeHtml(r.brand)}</span>
                    ${r.size ? `<span class="text-[11px] px-1.5 py-0.2 rounded font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">Talla ${escapeHtml(r.size)}</span>` : ''}
                  </div>
                  ${g ? `<span class="text-[11px] font-black ${g.available <= 15 ? 'text-rose-300' : 'text-emerald-300'}">📦 ${Math.max(0, g.available)} disp.</span>` : ''}
                </div>
                <p class="text-[11px] text-slate-400">🚼 Usados <strong class="text-slate-200">${r.used}</strong> · 💧 ${r.wet} · 💩 ${r.dirty} · ✨ ${r.both}${r.added ? ` · 📥 +${r.added} ingresados` : ''}</p>
              </div>`;
          }).join('')}
        </div>`;
    }


    // Nombres de pañales ya creados (para ingresarlos rápido): marca + talla, con los datos del último ingreso
    function btDiaperSavedNames(btState) {
      const purchases = (btState && btState.diapers && Array.isArray(btState.diapers.purchases)) ? btState.diapers.purchases.filter(Boolean) : [];
      const sorted = purchases.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id || '').localeCompare(String(a.id || '')));
      const seen = {};
      const out = [];
      sorted.forEach(p => {
        const brand = String(p.brand || '').trim();
        if (!brand || brand === 'Pañales') return;
        const key = btDiaperKey(brand, p.size);
        if (seen[key]) return;
        seen[key] = true;
        out.push({ brand, size: p.size || 'M', unitsPerPack: Number(p.unitsPerPack) || 40 });
      });
      return out;
    }
    function renderBabyDiaperBrandChips() {
      const box = document.getElementById('babyDiaperBrandChips');
      const list = document.getElementById('babyDiaperBrandList');
      const { baby } = getActiveBabyObjectSafe();
      const names = btDiaperSavedNames(baby);
      if (list) list.innerHTML = Array.from(new Set(names.map(n => n.brand))).map(b => `<option value="${escapeHtml(b)}"></option>`).join('');
      if (!box) return;
      if (!names.length) { box.innerHTML = ''; box.classList.add('hidden'); return; }
      box.classList.remove('hidden');
      box.innerHTML = `
        <span class="w-full text-[11px] font-bold text-teal-300">⚡ Pañales guardados (toca para usar):</span>
        ${names.map(n => `
          <button type="button" data-brand="${escapeHtml(n.brand)}" data-size="${escapeHtml(n.size)}" data-units="${n.unitsPerPack}" data-action="applyBabyDiaperSavedName" data-arg-el="1" class="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-200 border border-teal-500/40 text-[11px] font-bold active:scale-95">
            🚼 ${escapeHtml(n.brand)} · ${escapeHtml(n.size)} · ${n.unitsPerPack}/paq.
          </button>`).join('')}`;
    }
    function applyBabyDiaperSavedName(btn) {
      if (!btn) return;
      const brandInput = document.getElementById('babyDiaperPurchaseModalBrand');
      const sizeSelect = document.getElementById('babyDiaperPurchaseModalSize');
      const unitsInput = document.getElementById('babyDiaperPurchaseModalUnitsPerPack');
      if (brandInput) brandInput.value = btn.getAttribute('data-brand') || '';
      if (sizeSelect) sizeSelect.value = btn.getAttribute('data-size') || 'M';
      if (unitsInput) unitsInput.value = btn.getAttribute('data-units') || 40;
      updateDiaperPurchaseTotalPreview();
    }

    function openBabyDiaperPurchaseModal(presetDateKey = null, editId = null) {
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyDiaperPurchaseModal');
      const form = document.getElementById('babyDiaperPurchaseModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyDiaperPurchaseModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const editInput = document.getElementById('babyDiaperPurchaseModalEditId');
      if (editInput) editInput.value = editId || '';

      const fallbackDate = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babyDiaperPurchaseModalDate');
      const sizeSelect = document.getElementById('babyDiaperPurchaseModalSize');
      const packsInput = document.getElementById('babyDiaperPurchaseModalPacks');
      const unitsInput = document.getElementById('babyDiaperPurchaseModalUnitsPerPack');
      const brandInput = document.getElementById('babyDiaperPurchaseModalBrand');
      const notesInput = document.getElementById('babyDiaperPurchaseModalNotes');
      const titleSpan = document.getElementById('babyDiaperPurchaseModalTitle');

      const existing = (editId && btState && btState.diapers && Array.isArray(btState.diapers.purchases))
        ? btState.diapers.purchases.find(p => p && p.id === editId)
        : null;

      if (existing) {
        if (titleSpan) titleSpan.textContent = 'Editar Ingreso de Pañales';
        if (dateInput) dateInput.value = existing.date || defaultDate;
        if (sizeSelect) sizeSelect.value = existing.size || 'M';
        if (packsInput) packsInput.value = existing.packs || 1;
        if (unitsInput) unitsInput.value = existing.unitsPerPack || existing.quantity || 40;
        if (brandInput) brandInput.value = existing.brand || '';
        if (notesInput) notesInput.value = existing.notes || '';
      } else {
        if (titleSpan) titleSpan.textContent = 'Agregar Pañales al Stock';
        if (dateInput) dateInput.value = defaultDate;
        if (sizeSelect) sizeSelect.value = 'M';
        if (packsInput) packsInput.value = 1;
        if (unitsInput) unitsInput.value = 40;
      }
      updateDiaperPurchaseTotalPreview();
      renderBabyDiaperBrandChips();

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyDiaperPurchaseModal() {
      const modal = document.getElementById('babyDiaperPurchaseModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyDiaperPurchaseFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const editId = document.getElementById('babyDiaperPurchaseModalEditId')?.value || '';
      const date = document.getElementById('babyDiaperPurchaseModalDate')?.value || formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const size = document.getElementById('babyDiaperPurchaseModalSize')?.value || 'M';
      const packs = Math.max(1, parseInt(document.getElementById('babyDiaperPurchaseModalPacks')?.value, 10) || 1);
      const unitsPerPack = Math.max(1, parseInt(document.getElementById('babyDiaperPurchaseModalUnitsPerPack')?.value, 10) || 40);
      const quantity = packs * unitsPerPack;
      const brand = (document.getElementById('babyDiaperPurchaseModalBrand')?.value || '').trim() || 'Pañales';
      const notes = (document.getElementById('babyDiaperPurchaseModalNotes')?.value || '').trim();

      if (!btState.diapers) btState.diapers = { entries: [], purchases: [], stockAdjustment: 0 };
      if (!Array.isArray(btState.diapers.purchases)) btState.diapers.purchases = [];

      const record = {
        id: editId || ('dp_' + Date.now()),
        date,
        size,
        packs,
        unitsPerPack,
        quantity,
        brand,
        notes
      };

      const existingIdx = editId ? btState.diapers.purchases.findIndex(p => p && p.id === editId) : -1;
      if (existingIdx >= 0) {
        const oldP = btState.diapers.purchases[existingIdx];
        const oldKey = btDiaperKey(oldP.brand, oldP.size);
        const newKey = btDiaperKey(record.brand, record.size);
        const otherSame = btState.diapers.purchases.some((x, i) => i !== existingIdx && x && btDiaperKey(x.brand, x.size) === oldKey);
        if (oldKey !== newKey && !otherSame && Array.isArray(btState.diapers.entries)) {
          btState.diapers.entries.forEach(en => {
            if (en && en.stockKey === oldKey) { en.stockKey = newKey; en.brand = record.brand; en.size = record.size; }
          });
          if (btState.diapers.activeStockKey === oldKey) btState.diapers.activeStockKey = newKey;
        }
        btState.diapers.purchases[existingIdx] = record;
      } else {
        btState.diapers.purchases.push(record);
      }

      persistBabyTrackerStoreSafe(store);
      closeBabyDiaperPurchaseModal();
      renderAll();

      showToast(existingIdx >= 0 ? 'Stock de Pañales Actualizado' : 'Pañales Sumados al Stock', `+${quantity} pañales (${brand} Talla ${size}) para ${bName}.`, 'fa-box-open', 'text-teal-400');
    }

    // 4. MODAL INDIVIDUAL: PAÑAL DEL BEBÉ
    function openBabyDiaperModal(presetDateKey = null) {
      closeBabyRegistrationChooser();
      const { name: babyName, baby: diaperBabyState } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyDiaperModal');
      const form = document.getElementById('babyDiaperModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyDiaperModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const titleSpan = document.getElementById('babyDiaperModalTitle');
      if (titleSpan) titleSpan.textContent = `Cambio de Pañal de ${babyName}`;

      const dateInput = document.getElementById('babyDiaperModalDate');
      if (dateInput) {
        const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        dateInput.value = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;
      }

      const timeInput = document.getElementById('babyDiaperModalTime');
      if (timeInput) timeInput.value = getCurrentHHMM();

      const typeSelect = document.getElementById('babyDiaperModalType');
      if (typeSelect) typeSelect.value = 'Mojado';

      const stockSelect = document.getElementById('babyDiaperModalStock');
      if (stockSelect) stockSelect.innerHTML = btDiaperOptionsHtml(diaperBabyState, btDiaperDefaultKey(diaperBabyState));

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyDiaperModal() {
      const modal = document.getElementById('babyDiaperModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyDiaperFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const type = document.getElementById('babyDiaperModalType')?.value || 'Mojado';
      const entryDate = document.getElementById('babyDiaperModalDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const time = document.getElementById('babyDiaperModalTime')?.value || getCurrentHHMM();
      const note = (document.getElementById('babyDiaperModalNote')?.value || '').trim() || 'Cambio normal';
      const icon = type === 'Mojado' ? '💧' : (type === 'Sucio' ? '💩' : '✨');

      if (!btState.diapers) btState.diapers = { entries: [] };
      if (!Array.isArray(btState.diapers.entries)) btState.diapers.entries = [];
      const chosenStockKey = document.getElementById('babyDiaperModalStock')?.value || '';
      btState.diapers.entries.push({
        id: 'd_' + Date.now(),
        date: entryDate,
        time,
        type,
        icon,
        note,
        ...btDiaperStockFields(btState, chosenStockKey)
      });
      if (chosenStockKey) btState.diapers.activeStockKey = chosenStockKey;

      persistBabyTrackerStoreSafe(store);
      closeBabyDiaperModal();
      renderAll();

      showToast('Pañal Registrado', `Pañal ${type.toLowerCase()} de ${bName} registrado a las ${time}.`, 'fa-baby', 'text-teal-400');
    }


    // 5. MENÚ FLOTANTE "OTROS" (VACUNAS, CURVA DE CRECIMIENTO, HITOS)
    function openBabyOthersChooser() {
      closeBabyRegistrationChooser();
      const { name: babyName } = getActiveBabyObjectSafe();
      const nameEl = document.getElementById('baby-others-chooser-name');
      if (nameEl) nameEl.textContent = babyName;

      const modal = document.getElementById('babyOthersChooser');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyOthersChooser() {
      const modal = document.getElementById('babyOthersChooser');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function backToBabyRegistrationChooser() {
      closeBabyOthersChooser();
      openBabyRegistrationChooserFromDay();
    }

    // 5A. MODAL INDIVIDUAL UNIFICADO: VACUNAS CON FECHA
    function openBabyVaccineQuickModal(presetDateKey = null, presetVaccineId = null) {
      closeBabyOthersChooser();
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyVaccineQuickModal');
      const form = document.getElementById('babyVaccineQuickModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyVaccineQuickBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const selectEl = document.getElementById('babyVaccineQuickSelect');
      if (selectEl && btState && btState.health && Array.isArray(btState.health.vaccines)) {
        const vaccines = btState.health.vaccines;
        let optionsHtml = '';
        let firstPendingId = '';
        vaccines.forEach(v => {
          if (!v.done && !firstPendingId) firstPendingId = v.id;
          const statusIcon = v.done ? '✅' : '⏳';
          const dateSuffix = v.done && v.date ? ` [Aplicada: ${v.date}]` : '';
          optionsHtml += `<option value="${escapeHtml(v.id)}">${statusIcon} ${escapeHtml(v.name)} (${escapeHtml(v.age)})${escapeHtml(dateSuffix)}</option>`;
        });
        optionsHtml += `<option value="__custom__">➕ Agregar nueva vacuna personalizada...</option>`;
        selectEl.innerHTML = optionsHtml;
        if (presetVaccineId && vaccines.some(v => v.id === presetVaccineId)) {
          selectEl.value = presetVaccineId;
        } else if (firstPendingId) {
          selectEl.value = firstPendingId;
        }
      }

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babyVaccineQuickDate');
      if (dateInput) dateInput.value = defaultDate;

      handleBabyVaccineQuickSelectChange(defaultDate);

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyVaccineQuickModal() {
      const modal = document.getElementById('babyVaccineQuickModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function handleBabyVaccineQuickSelectChange(defaultDateOverride = null) {
      const selectEl = document.getElementById('babyVaccineQuickSelect');
      const customBox = document.getElementById('babyVaccineQuickCustomContainer');
      const customName = document.getElementById('babyVaccineQuickCustomName');
      const dateInput = document.getElementById('babyVaccineQuickDate');
      const locInput = document.getElementById('babyVaccineQuickLocation');
      const notesInput = document.getElementById('babyVaccineQuickNotes');
      const unmarkBtn = document.getElementById('babyVaccineQuickUnmarkBtn');
      const titleEl = document.getElementById('babyVaccineQuickModalTitle');

      if (!selectEl) return;
      const val = selectEl.value;
      const isCustom = val === '__custom__';
      if (customBox) customBox.classList.toggle('hidden', !isCustom);
      if (customName) customName.required = isCustom;

      if (!isCustom) {
        const { baby: btState } = getActiveBabyObjectSafe();
        const vax = btState?.health?.vaccines?.find(x => x.id === val);
        const fallbackDate = defaultDateOverride || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        if (vax) {
          const isCustomVax = String(vax.id || '').startsWith('v_custom_');
          if (dateInput) dateInput.value = vax.date || fallbackDate;
          if (locInput) locInput.value = vax.location || '';
          if (notesInput) notesInput.value = vax.notes || '';
          if (unmarkBtn) {
            unmarkBtn.classList.toggle('hidden', !vax.done && !isCustomVax);
            unmarkBtn.textContent = isCustomVax && !vax.done ? 'Eliminar Vacuna' : (isCustomVax ? 'Desmarcar / Eliminar' : 'Marcar Pendiente');
          }
          if (titleEl) titleEl.textContent = vax.done ? 'Editar Vacunación' : 'Registrar Vacuna con Fecha';
        }
      } else {
        if (locInput) locInput.value = '';
        if (notesInput) notesInput.value = '';
        if (unmarkBtn) unmarkBtn.classList.add('hidden');
        if (titleEl) titleEl.textContent = 'Nueva Vacuna Personalizada';
      }
    }

    function unmarkBabyVaccineFromQuickModal() {
      const selectEl = document.getElementById('babyVaccineQuickSelect');
      if (!selectEl || selectEl.value === '__custom__') return;
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      const vax = btState?.health?.vaccines?.find(x => x.id === selectEl.value);
      if (!vax) return;
      const isCustomVax = String(vax.id || '').startsWith('v_custom_');
      if (isCustomVax && !vax.done) {
        if (typeof window.recordBtDeletedId === 'function') window.recordBtDeletedId(vax.id);
        btState.health.vaccines = btState.health.vaccines.filter(x => x.id !== vax.id);
        persistBabyTrackerStoreSafe(store);
        closeBabyVaccineQuickModal();
        renderAll();
        showToast('Vacuna eliminada', `${vax.name} fue eliminada de la lista.`, 'fa-trash-can', 'text-amber-400');
        return;
      }
      const dateVal = document.getElementById('babyVaccineQuickDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      vax.done = false;
      vax.date = '';
      vax.location = '';
      vax.notes = '';
      persistBabyTrackerStoreSafe(store);
      closeBabyVaccineQuickModal();
      renderAll();
      showToast('Vacuna desmarcada', `${vax.name} marcada como pendiente.`, 'fa-syringe', 'text-amber-400');
    }

    function saveBabyVaccineFromQuickModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) return;

      const selectVal = document.getElementById('babyVaccineQuickSelect')?.value;
      const dateVal = document.getElementById('babyVaccineQuickDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const locVal = (document.getElementById('babyVaccineQuickLocation')?.value || '').trim();
      const notesVal = (document.getElementById('babyVaccineQuickNotes')?.value || '').trim();

      if (!btState.health) btState.health = {};
      if (!Array.isArray(btState.health.vaccines)) btState.health.vaccines = [];

      let vaxName = 'Vacuna';
      if (selectVal === '__custom__') {
        const customName = (document.getElementById('babyVaccineQuickCustomName')?.value || '').trim();
        const customAge = (document.getElementById('babyVaccineQuickCustomAge')?.value || '').trim() || 'Extra';
        if (!customName) {
          showToast('Campo requerido', 'Ingresa el nombre de la vacuna.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        vaxName = customName;
        btState.health.vaccines.push({
          id: 'v_custom_' + Date.now(),
          name: customName,
          age: customAge,
          done: true,
          date: dateVal,
          location: locVal,
          notes: notesVal
        });
      } else {
        const vax = btState.health.vaccines.find(x => x.id === selectVal);
        if (!vax) return;
        vaxName = vax.name;
        vax.done = true;
        vax.date = dateVal;
        vax.location = locVal;
        vax.notes = notesVal;
      }

      if (!Array.isArray(btState.health.logs)) btState.health.logs = [];
      btState.health.logs.unshift({
        id: 'hl_vax_' + Date.now(),
        date: dateVal,
        time: getCurrentHHMM(),
        type: 'Vacuna',
        value: vaxName,
        note: `${locVal ? locVal + ' - ' : ''}${notesVal || 'Aplicada'}`
      });

      persistBabyTrackerStoreSafe(store);
      closeBabyVaccineQuickModal();
      renderAll();

      showToast('Vacuna Registrada', `${vaxName} registrada con fecha ${dateVal} para ${bName}.`, 'fa-syringe', 'text-emerald-400');
    }

    // 5B. MODAL INDIVIDUAL: CURVA DE CRECIMIENTO
    function openBabyGrowthQuickModal(presetDateKey = null) {
      closeBabyOthersChooser();
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyGrowthQuickModal');
      const form = document.getElementById('babyGrowthQuickModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyGrowthQuickBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babyGrowthQuickDate');
      if (dateInput) dateInput.value = defaultDate;

      const labelInput = document.getElementById('babyGrowthQuickLabel');
      if (labelInput) {
        const parts = defaultDate.split('-');
        labelInput.value = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0].slice(-2)}` : 'Control';
      }

      if (btState && btState.health) {
        const wInput = document.getElementById('babyGrowthQuickWeight');
        const hInput = document.getElementById('babyGrowthQuickHeight');
        const headInput = document.getElementById('babyGrowthQuickHead');
        if (wInput && btState.health.weightKg !== null) wInput.value = btState.health.weightKg;
        if (hInput && btState.health.heightCm !== null) hInput.value = btState.health.heightCm;
        if (headInput && btState.health.headCm !== null) headInput.value = btState.health.headCm;
      }

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyGrowthQuickModal() {
      const modal = document.getElementById('babyGrowthQuickModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyGrowthFromQuickModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) return;

      const dateVal = document.getElementById('babyGrowthQuickDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const label = (document.getElementById('babyGrowthQuickLabel')?.value || '').trim() || dateVal;
      const weight = parseFloat(document.getElementById('babyGrowthQuickWeight')?.value);
      const height = parseFloat(document.getElementById('babyGrowthQuickHeight')?.value);
      const head = parseFloat(document.getElementById('babyGrowthQuickHead')?.value);

      if (isNaN(weight) || isNaN(height) || isNaN(head)) {
        showToast('Datos incompletos', 'Ingresa peso, altura y perímetro cefálico válidos.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const wRounded = Math.round(weight * 10) / 10;
      const hRounded = Math.round(height * 10) / 10;
      const headRounded = Math.round(head * 10) / 10;

      if (!Array.isArray(btState.growth)) btState.growth = [];
      btState.growth.push({
        id: 'g_' + Date.now(),
        date: dateVal,
        label,
        weight: wRounded,
        height: hRounded,
        head: headRounded
      });

      if (!btState.health) btState.health = {};
      btState.health.weightKg = wRounded;
      btState.health.heightCm = hRounded;
      btState.health.headCm = headRounded;

      if (!Array.isArray(btState.health.logs)) btState.health.logs = [];
      btState.health.logs.unshift({
        id: 'hl_growth_' + Date.now(),
        date: dateVal,
        time: getCurrentHHMM(),
        type: 'Crecimiento',
        value: `${wRounded} kg · ${hRounded} cm · PC ${headRounded} cm`,
        note: `Etapa: ${label}`
      });

      persistBabyTrackerStoreSafe(store);
      closeBabyGrowthQuickModal();
      renderAll();

      showToast('Curva Actualizada', `Medición (${wRounded} kg, ${hRounded} cm) guardada para ${bName}.`, 'fa-chart-line', 'text-sky-400');
    }

    // 5C. MODAL INDIVIDUAL: HITOS DEL DESARROLLO
    function openBabyMilestoneQuickModal(presetDateKey = null) {
      closeBabyOthersChooser();
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyMilestoneQuickModal');
      const form = document.getElementById('babyMilestoneQuickModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyMilestoneQuickBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const selectEl = document.getElementById('babyMilestoneQuickSelect');
      if (selectEl) {
        const milestones = (btState && btState.development && Array.isArray(btState.development.milestones))
          ? btState.development.milestones
          : [];
        let optionsHtml = `<option value="__new__">➕ Crear nuevo hito personalizado...</option>`;
        let firstPendingId = '';
        milestones.forEach(m => {
          if (!m.done && !firstPendingId) firstPendingId = m.id;
          const icon = m.done ? '✅' : '⏳';
          optionsHtml += `<option value="${escapeHtml(m.id)}">${icon} ${escapeHtml(m.title)} (${escapeHtml(m.category)})</option>`;
        });
        selectEl.innerHTML = optionsHtml;
        selectEl.value = firstPendingId || '__new__';
      }

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babyMilestoneQuickDate');
      if (dateInput) dateInput.value = defaultDate;

      const statusSelect = document.getElementById('babyMilestoneQuickStatus');
      if (statusSelect) statusSelect.value = 'done';

      handleBabyMilestoneQuickSelectChange();

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyMilestoneQuickModal() {
      const modal = document.getElementById('babyMilestoneQuickModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function handleBabyMilestoneQuickSelectChange() {
      const selectEl = document.getElementById('babyMilestoneQuickSelect');
      const newContainer = document.getElementById('babyMilestoneQuickNewContainer');
      const titleInput = document.getElementById('babyMilestoneQuickTitle');
      if (!selectEl || !newContainer) return;

      const isNew = selectEl.value === '__new__';
      newContainer.classList.toggle('hidden', !isNew);
      if (titleInput) {
        titleInput.required = isNew;
        if (isNew) titleInput.focus();
      }
    }

    function saveBabyMilestoneFromQuickModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) return;

      const selectVal = document.getElementById('babyMilestoneQuickSelect')?.value;
      const dateVal = document.getElementById('babyMilestoneQuickDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const isDone = (document.getElementById('babyMilestoneQuickStatus')?.value || 'done') === 'done';

      if (!btState.development) btState.development = { milestones: [] };
      if (!Array.isArray(btState.development.milestones)) btState.development.milestones = [];

      let milestoneTitle = '';
      if (selectVal === '__new__') {
        const customTitle = (document.getElementById('babyMilestoneQuickTitle')?.value || '').trim();
        const customCategory = document.getElementById('babyMilestoneQuickCategory')?.value || 'Motricidad Gruesa';
        if (!customTitle) {
          showToast('Campo requerido', 'Ingresa el título del nuevo hito.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        milestoneTitle = customTitle;
        btState.development.milestones.push({
          id: 'm_' + Date.now(),
          title: customTitle,
          category: customCategory,
          done: isDone,
          date: dateVal
        });
      } else {
        const m = btState.development.milestones.find(x => x.id === selectVal);
        if (!m) return;
        milestoneTitle = m.title;
        m.done = isDone;
        m.date = dateVal;
      }

      persistBabyTrackerStoreSafe(store);
      closeBabyMilestoneQuickModal();
      renderAll();

      showToast('Hito Guardado', `"${milestoneTitle}" registrado como ${isDone ? 'logrado' : 'pendiente'} para ${bName}.`, 'fa-star', 'text-amber-400');
    }

    // Helpers para calcular y formatear sueño en Horas y Minutos (ej. 1h 30m, 0h 45m)
    function getBabySleepEntryMinutes(s) {
      if (!s || typeof s !== 'object') return 0;
      if (Number.isFinite(Number(s.totalMinutes)) && Number(s.totalMinutes) > 0) {
        return Math.round(Number(s.totalMinutes));
      }
      if (s.hoursInt !== undefined || s.minsInt !== undefined) {
        const hm = (Math.max(0, parseInt(s.hoursInt, 10) || 0) * 60) + Math.max(0, parseInt(s.minsInt, 10) || 0);
        if (hm > 0) return hm;
      }
      if (typeof s.start === 'string' && typeof s.end === 'string') {
        const mStart = s.start.match(/^(\d{1,2}):(\d{2})$/);
        const mEnd = s.end.match(/^(\d{1,2}):(\d{2})$/);
        if (mStart && mEnd) {
          let diff = (parseInt(mEnd[1], 10) * 60 + parseInt(mEnd[2], 10)) - (parseInt(mStart[1], 10) * 60 + parseInt(mStart[2], 10));
          if (diff < 0) diff += 1440;
          if (diff > 0) {
            const rawHoursMins = Math.round((Number(s.hours) || 0) * 60);
            if (!rawHoursMins || Math.abs(diff - rawHoursMins) <= 10) {
              return diff;
            }
          }
        }
      }
      const h = Number(s.hours) || 0;
      return Math.max(0, Math.round(h * 60));
    }

    function formatBabySleepHm(totalMinutes) {
      const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return `${h}h ${m}m`;
    }
    window.getBabySleepEntryMinutes = getBabySleepEntryMinutes;
    window.formatBabySleepHm = formatBabySleepHm;

    // 5D. MODAL INDIVIDUAL: SUEÑO DEL BEBÉ
    function openBabySleepQuickModal(presetDateKey = null) {
      closeBabyOthersChooser();
      closeBabyRegistrationChooser();
      const { name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babySleepQuickModal');
      const form = document.getElementById('babySleepQuickModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babySleepQuickBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babySleepQuickDate');
      if (dateInput) dateInput.value = defaultDate;

      const startInput = document.getElementById('babySleepQuickStart');
      if (startInput) startInput.value = getCurrentHHMM();

      const hoursInput = document.getElementById('babySleepQuickHours');
      if (hoursInput) hoursInput.value = '1';
      const minsInput = document.getElementById('babySleepQuickMinutes');
      if (minsInput) minsInput.value = '30';

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabySleepQuickModal() {
      const modal = document.getElementById('babySleepQuickModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabySleepFromQuickModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) return;

      const type = document.getElementById('babySleepQuickType')?.value || 'Siesta';
      const hoursVal = Math.max(0, parseInt(document.getElementById('babySleepQuickHours')?.value, 10) || 0);
      const minsVal = Math.max(0, parseInt(document.getElementById('babySleepQuickMinutes')?.value, 10) || 0);
      const totalMinutes = hoursVal * 60 + minsVal;
      const dateVal = document.getElementById('babySleepQuickDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const startVal = document.getElementById('babySleepQuickStart')?.value || getCurrentHHMM();
      const noteVal = (document.getElementById('babySleepQuickNote')?.value || '').trim() || 'Sesión de sueño';

      if (totalMinutes <= 0) {
        showToast('Tiempo requerido', 'Ingresa al menos 1 minuto de sueño.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const hoursInt = Math.floor(totalMinutes / 60);
      const minsInt = totalMinutes % 60;
      const hours = Math.round((totalMinutes / 60) * 100) / 100;
      if (!btState.sleep) btState.sleep = { entries: [] };
      if (!Array.isArray(btState.sleep.entries)) btState.sleep.entries = [];

      btState.sleep.entries.push({
        id: 's_' + Date.now(),
        date: dateVal,
        type,
        start: startVal,
        end: '',
        hours,
        hoursInt,
        minsInt,
        totalMinutes,
        note: noteVal
      });

      persistBabyTrackerStoreSafe(store);
      closeBabySleepQuickModal();
      renderAll();

      showToast('Sueño Registrado', `${type} (${formatBabySleepHm(totalMinutes)}) guardado para ${bName}.`, 'fa-moon', 'text-indigo-400');
    }
