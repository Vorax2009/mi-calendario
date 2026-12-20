// Modales rápidos de vacunas, crecimiento, hitos y sueño del bebé (extraído de js/33-baby-quick-modals.js)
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
    async function openBabyVaccineQuickModal(presetDateKey = null, presetVaccineId = null) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('babyVaccineQuickModal');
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
    let btEditingGrowthId = null;
    async function openBabyGrowthQuickModal(presetDateKey = null, editId = null) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('babyGrowthQuickModal');
      closeBabyOthersChooser();
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();
      const editingItem = (editId && btState && Array.isArray(btState.growth))
        ? btState.growth.find(x => x && x.id === editId)
        : null;
      btEditingGrowthId = editingItem ? editingItem.id : null;

      const modal = document.getElementById('babyGrowthQuickModal');
      const form = document.getElementById('babyGrowthQuickModalForm');
      if (form) form.reset();

      const titleEl = document.getElementById('babyGrowthQuickModalTitle');
      if (titleEl) titleEl.textContent = editingItem ? 'Editar Medición' : 'Curva de Crecimiento';

      const nameInput = document.getElementById('babyGrowthQuickBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = editingItem
        ? (editingItem.date || fallbackDate)
        : ((typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate);

      const dateInput = document.getElementById('babyGrowthQuickDate');
      if (dateInput) dateInput.value = defaultDate;

      const labelInput = document.getElementById('babyGrowthQuickLabel');
      if (labelInput) {
        if (editingItem && editingItem.label) {
          labelInput.value = editingItem.label;
        } else {
          const parts = defaultDate.split('-');
          labelInput.value = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0].slice(-2)}` : 'Control';
        }
      }

      const wInput = document.getElementById('babyGrowthQuickWeight');
      const hInput = document.getElementById('babyGrowthQuickHeight');
      const headInput = document.getElementById('babyGrowthQuickHead');
      if (editingItem) {
        if (wInput) wInput.value = editingItem.weight;
        if (hInput) hInput.value = editingItem.height;
        if (headInput) headInput.value = editingItem.head;
      } else if (btState && btState.health) {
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
      btEditingGrowthId = null;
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
      const wasEditing = !!btEditingGrowthId;
      if (wasEditing) {
        const idx = btState.growth.findIndex(x => x && x.id === btEditingGrowthId);
        if (idx !== -1) {
          btState.growth[idx] = Object.assign({}, btState.growth[idx], {
            date: dateVal,
            label,
            weight: wRounded,
            height: hRounded,
            head: headRounded,
            updatedAt: Date.now()
          });
        }
        btState.growth.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
      } else {
        btState.growth.push({
          id: 'g_' + Date.now(),
          date: dateVal,
          label,
          weight: wRounded,
          height: hRounded,
          head: headRounded
        });
      }

      if (!btState.health) btState.health = {};
      const sortedG = btState.growth.slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
      const latestG = sortedG[sortedG.length - 1];
      if (latestG) {
        btState.health.weightKg = latestG.weight;
        btState.health.heightCm = latestG.height;
        btState.health.headCm = latestG.head;
      }

      if (!wasEditing) {
        if (!Array.isArray(btState.health.logs)) btState.health.logs = [];
        btState.health.logs.unshift({
          id: 'hl_growth_' + Date.now(),
          date: dateVal,
          time: getCurrentHHMM(),
          type: 'Crecimiento',
          value: `${wRounded} kg · ${hRounded} cm · PC ${headRounded} cm`,
          note: `Etapa: ${label}`
        });
      }

      persistBabyTrackerStoreSafe(store);
      closeBabyGrowthQuickModal();
      renderAll();

      showToast(
        wasEditing ? 'Medición Actualizada' : 'Curva Actualizada',
        wasEditing ? `Se actualizó "${label}" (${wRounded} kg, ${hRounded} cm) para ${bName}.` : `Medición (${wRounded} kg, ${hRounded} cm) guardada para ${bName}.`,
        'fa-chart-line',
        'text-sky-400'
      );
    }

    // 5C. MODAL INDIVIDUAL: HITOS DEL DESARROLLO
    async function openBabyMilestoneQuickModal(presetDateKey = null) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('babyMilestoneQuickModal');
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
    async function openBabySleepQuickModal(presetDateKey = null) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('babySleepQuickModal');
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
