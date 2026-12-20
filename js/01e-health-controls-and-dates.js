// Controles de salud, dosis unificadas y utilidades de fechas de cumpleaños (extraído de js/01-app-core.js)
    function openHealthRegistrationChooser(presetDateKey = null) {
      currentHealthPresetDate = presetDateKey;
      const chooser = document.getElementById('healthRegistrationChooser');
      if (!chooser) return;
      chooser.classList.remove('hidden');
      chooser.classList.add('flex');
    }

    function openHealthRegistrationChooserFromDay() {
      if (typeof requirePremium === 'function' && !requirePremium('meds')) return;
      if (typeof window.hasCreatedHealthProfile === 'function' && !window.hasCreatedHealthProfile()) {
        closeDayDetailModal();
        if (typeof showToast === 'function') showToast('Crea tu perfil primero', 'Configura tu perfil de Salud antes de agregar registros.', 'fa-circle-info', 'text-sky-300');
        if (typeof openMasterProfileModal === 'function') openMasterProfileModal(false); else if (typeof openPatientProfileModal === 'function') openPatientProfileModal(true);
        return;
      }
      if (!requirePremium('meds')) return;
      const selectedDateKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      openHealthRegistrationChooser(selectedDateKey);
    }

    function closeHealthRegistrationChooser() {
      const chooser = document.getElementById('healthRegistrationChooser');
      if (!chooser) return;
      chooser.classList.add('hidden');
      chooser.classList.remove('flex');
      currentHealthPresetDate = null;
    }

    function openMedicationRegistration(presetDateKey = null) {
      closeHealthRegistrationChooser();
      switchMedRegistration('meds');
      openMedModal(null, presetDateKey);
    }



// [Modularizado -> js/33-baby-quick-modals.js]

    function handleHealthControlTypeOtherChange() {
      const checkbox = document.getElementById('healthControlTypeOtherCheckbox');
      const container = document.getElementById('healthControlOtherTypeContainer');
      const input = document.getElementById('healthControlOtherTypeText');
      if (!checkbox || !container) return;
      const isChecked = checkbox.checked;
      container.classList.toggle('hidden', !isChecked);
      if (isChecked && input) {
        input.focus();
      } else if (input) {
        input.value = '';
      }
    }

    async function openHealthControlForm(controlId = null, presetDateKey = null) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('healthControlModal');
      closeHealthRegistrationChooser();
      switchMedRegistration('control');
      const form = document.querySelector('#healthControlModal form');
      form.reset();
      editingHealthControlId = controlId;
      const control = controlId ? healthControls.find(item => item.id === controlId) : null;
      if (controlId && !control) {
        showToast('No se pudo editar', 'No se encontró el control seleccionado.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      if (control) {
        document.getElementById('healthControlPerson').value = control.person || '';
        document.getElementById('healthControlLocation').value = control.location || '';
        document.getElementById('healthControlDate').value = control.date;
        document.getElementById('healthControlTime').value = control.time;
        document.getElementById('healthControlNotes').value = control.notes || '';
        const selectedTypes = Array.isArray(control.type) ? control.type : [control.type];
        selectedTypes.forEach(type => {
          const typeCheckbox = document.querySelector(`input[name="healthControlType"][value="${type}"]`);
          if (typeCheckbox) typeCheckbox.checked = true;
        });
        const hasOther = selectedTypes.includes('other');
        const otherContainer = document.getElementById('healthControlOtherTypeContainer');
        const otherInput = document.getElementById('healthControlOtherTypeText');
        if (otherContainer) otherContainer.classList.toggle('hidden', !hasOther);
        if (otherInput) otherInput.value = control.customType || '';
        const hcAlEn = document.getElementById('healthControlAlarmEnabled');
        const hcAlWrap = document.getElementById('healthControlAlarmTimeWrap');
        const hcAlTime = document.getElementById('healthControlAlarmTime');
        if (hcAlEn) hcAlEn.checked = !!control.alarmEnabled;
        if (hcAlWrap) hcAlWrap.classList.toggle('hidden', !control.alarmEnabled);
        if (hcAlTime) hcAlTime.value = control.alarmTime || control.time || '08:00';
      } else {
        const today = new Date();
        document.getElementById('healthControlDate').value = typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)
          ? presetDateKey
          : formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
        document.getElementById('healthControlTime').value = '09:00';
        const hcP = document.getElementById('healthControlPerson');
        if (hcP && typeof window.getActiveHealthPatient === 'function') {
          const ap = window.getActiveHealthPatient();
          if (ap && ap.name) hcP.value = ap.name;
        }
        const otherContainer = document.getElementById('healthControlOtherTypeContainer');
        const otherInput = document.getElementById('healthControlOtherTypeText');
        if (otherContainer) otherContainer.classList.add('hidden');
        if (otherInput) otherInput.value = '';
        const hcAlEn = document.getElementById('healthControlAlarmEnabled');
        const hcAlWrap = document.getElementById('healthControlAlarmTimeWrap');
        const hcAlTime = document.getElementById('healthControlAlarmTime');
        if (hcAlEn) hcAlEn.checked = false;
        if (hcAlWrap) hcAlWrap.classList.add('hidden');
        if (hcAlTime) hcAlTime.value = '08:00';
      }
      document.querySelector('#healthControlModalTitle span').textContent = control ? 'Editar control de salud' : 'Nuevo control de salud';
      const _editCtrlObj = editingHealthControlId ? healthControls.find(c => c.id === editingHealthControlId) : null;
      populateHealthPatientSelect('healthControlPatientSelectWrap', 'healthControlPatientSelect', _editCtrlObj && _editCtrlObj.patientId);
      const modal = document.getElementById('healthControlModal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      document.getElementById('healthControlPerson').focus();
    }

    function closeHealthControlForm() {
      const modal = document.getElementById('healthControlModal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      editingHealthControlId = null;
    }

    function persistHealthControls() {
      try {
        window.OmniStore.set(STORAGE_KEY_CONTROLS, JSON.stringify(healthControls));
        if (typeof window.triggerAllRoomsSync === 'function') window.triggerAllRoomsSync();
        if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
        return true;
      } catch (error) {
        console.error('No se pudieron guardar los controles de salud.', error);
        showToast('No se pudo guardar', 'Revisa el espacio disponible del navegador e inténtalo nuevamente.', 'fa-triangle-exclamation', 'text-red-400');
        return false;
      }
    }

    function saveHealthControl(event) {
      event.preventDefault();
      const person = document.getElementById('healthControlPerson').value.trim();
      const date = document.getElementById('healthControlDate').value;
      const time = document.getElementById('healthControlTime').value;
      const types = Array.from(document.querySelectorAll('input[name="healthControlType"]:checked'), input => input.value);
      if (!person || !date || !time) return;
      if (types.length === 0) {
        showToast('Selecciona un tipo', 'Elige cita médica, examen u otros.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const otherChecked = types.includes('other');
      const otherInput = document.getElementById('healthControlOtherTypeText');
      const customType = otherChecked ? (otherInput ? otherInput.value.trim() : '') : '';
      if (otherChecked && !customType) {
        showToast('Especifica el control', 'Escribe el tipo de control en el espacio de Otros.', 'fa-triangle-exclamation', 'text-amber-400');
        if (otherInput) otherInput.focus();
        return;
      }

      const previousIndex = healthControls.findIndex(control => control.id === editingHealthControlId);
      const previousControl = previousIndex >= 0 ? healthControls[previousIndex] : null;
      const control = {
        ...(previousControl || {}),
        id: previousControl ? previousControl.id : generateId('control'),
        name: 'Control de salud',
        patientId: document.getElementById('healthControlPatientSelect')?.value || (typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1'),
        person,
        type: types,
        customType: customType,
        date,
        time,
        location: document.getElementById('healthControlLocation').value.trim(),
        notes: document.getElementById('healthControlNotes').value.trim(),
        alarmEnabled: !!document.getElementById('healthControlAlarmEnabled')?.checked,
        alarmTime: document.getElementById('healthControlAlarmTime')?.value || time || '08:00',
        updatedAt: typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now()
      };
      if (previousIndex >= 0) healthControls[previousIndex] = control;
      else healthControls.push(control);
      if (!persistHealthControls()) {
        if (previousControl) healthControls[previousIndex] = previousControl;
        else healthControls.pop();
        return;
      }

      closeHealthControlForm();
      renderUpcomingHealthControls();
      renderHealthControlStats();
      refreshPrimaryCalendarMarkers();
      showToast(previousControl ? 'Control actualizado' : 'Control registrado', previousControl ? 'Se guardaron los cambios.' : 'Se agregó a tus próximos controles.', 'fa-circle-check', 'text-indigo-300');
    }

    function formatHealthControlDate(dateKey, options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
      const [year, month, day] = dateKey.split('-').map(Number);
      return createLocalDate(year, month - 1, day).toLocaleDateString('es-ES', options);
    }

    const BT_CONTROL_SPECIALTIES = {
      cita_medica: {
        label: 'Cita médica (Pediatría / General)',
        name: 'Cita médica',
        short: 'Cita médica',
        icon: 'fa-user-doctor',
        badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
      },
      examenes: {
        label: 'Exámenes clínicos / Laboratorio',
        name: 'Exámenes',
        short: 'Exámenes',
        icon: 'fa-calendar-check',
        badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40'
      },
      nutricionista: {
        label: 'Nutricionista infantil',
        name: 'Nutricionista',
        short: 'Nutricionista',
        icon: 'fa-apple-whole',
        badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
      },
      dentista: {
        label: 'Dentista / Odontopediatría',
        name: 'Dentista',
        short: 'Dentista',
        icon: 'fa-tooth',
        badge: 'bg-teal-500/20 text-teal-300 border-teal-500/40'
      },
      traumatologo: {
        label: 'Traumatólogo / Ortopedia',
        name: 'Traumatólogo',
        short: 'Traumatólogo',
        icon: 'fa-bone',
        badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40'
      },
      otro: {
        label: 'Otro control médico especializado',
        name: 'Control médico',
        short: 'Control médico',
        icon: 'fa-stethoscope',
        badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40'
      }
    };
    window.BT_CONTROL_SPECIALTIES = BT_CONTROL_SPECIALTIES;

    function getBabyTrackerDataSafe() {
      try {
        if (typeof window.getBabyTrackerState === 'function') {
          const st = window.getBabyTrackerState();
          if (st && Array.isArray(st.babies)) return st;
        }
        const raw = window.OmniStore.get('baby_tracker_multi_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.babies)) return parsed;
        }
      } catch (e) {
        console.error('Error fetching baby tracker state', e);
      }
      return null;
    }
    window.getBabyTrackerDataSafe = getBabyTrackerDataSafe;

    function getMedicationDoseTimesForDate(startDateKey, startTime, durationDays, frequencyHours, dateKey) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(startDateKey || ''))) return [];
      const [sy, sm, sd] = startDateKey.split('-').map(Number);
      const [ty, tm, td] = dateKey.split('-').map(Number);
      const startDay = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
      const targetDay = new Date(ty, tm - 1, td, 0, 0, 0, 0);
      const duration = Math.max(1, Number(durationDays) || 1);
      const endDay = new Date(startDay);
      endDay.setDate(endDay.getDate() + duration);
      if (targetDay < startDay || targetDay >= endDay) return [];

      const [hour, minute] = String(startTime || '08:00').split(':').map(Number);
      const firstDose = new Date(sy, sm - 1, sd, Number(hour) || 0, Number(minute) || 0, 0, 0);
      const intervalMs = (Number(frequencyHours) || 24) * 60 * 60 * 1000;
      if (!(intervalMs > 0)) return [];

      const targetStart = new Date(ty, tm - 1, td, 0, 0, 0, 0).getTime();
      const targetEnd = new Date(ty, tm - 1, td + 1, 0, 0, 0, 0).getTime();
      const firstMs = firstDose.getTime();
      const firstIndex = Math.max(0, Math.ceil((targetStart - firstMs) / intervalMs));
      const lastIndex = Math.floor((targetEnd - 1 - firstMs) / intervalMs);
      const times = [];

      for (let index = firstIndex; index <= lastIndex && times.length < 100; index++) {
        const doseDate = new Date(firstMs + index * intervalMs);
        times.push(String(doseDate.getHours()).padStart(2, '0') + ':' +
          String(doseDate.getMinutes()).padStart(2, '0'));
      }
      return times;
    }

    function getBabyDosesForDate(baby, dateKey) {
      if (!baby || !baby.health || !Array.isArray(baby.health.medications)) return [];
      const doses = [];
      baby.health.medications.forEach(med => {
        const times = getMedicationDoseTimesForDate(
          med.startDate, med.time || '08:00', med.duration, med.frequency, dateKey
        );
        times.forEach(timeStr => {
          doses.push({ doseId: `${med.id}_${timeStr}`, med, time: timeStr, dateKey });
        });
      });
      return doses.sort((a, b) => a.time.localeCompare(b.time));
    }
    window.getBabyDosesForDate = getBabyDosesForDate;

    function getHealthControlsForDate(dateKey, respectCalendarVisibility = false) {
      const hiddenPats = respectCalendarVisibility ? getHiddenCalendarPatientIdsSet() : null;
      const controls = healthControls
        .filter(control => control.date === dateKey && (!hiddenPats || !hiddenPats.has((control && control.patientId) || 'pat_1')))
        .map(c => ({ ...c, isBaby: false }));

      const bt = getBabyTrackerDataSafe();
      if (bt && Array.isArray(bt.babies)) {
        bt.babies.forEach((baby, bIdx) => {
          if (respectCalendarVisibility && baby && (typeof window.isEntityShownInLocalCalendar === 'function' ? !window.isEntityShownInLocalCalendar('baby', baby.id, baby.profile && baby.profile.showInCalendar) : (baby.profile && baby.profile.showInCalendar === false))) return;
          const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
          const bControls = (baby.health && Array.isArray(baby.health.medicalControls)) ? baby.health.medicalControls : [];
          bControls.forEach(bc => {
            if (bc && bc.date === dateKey) {
              const spec = (typeof BT_CONTROL_SPECIALTIES !== 'undefined' && BT_CONTROL_SPECIALTIES[bc.type]) || { name: 'Control médico', short: 'Control' };
              const specName = bc.type === 'otro' && bc.customType ? bc.customType : (spec.name || 'Control médico');
              controls.push({
                id: bc.id,
                date: bc.date,
                time: bc.time || '10:00',
                person: `👶 ${bName}`,
                name: `Control de ${bName}`,
                doctor: bc.doctor || '',
                location: bc.doctor || '',
                notes: bc.notes || '',
                type: [bc.type || 'cita_medica'],
                customType: specName,
                attended: bc.attended === true,
                isBaby: true,
                babyId: baby.id,
                babyName: bName
              });
            }
          });
        });
      }

      return controls.sort((a, b) => a.time.localeCompare(b.time));
    }

    function formatHealthControlTypes(control) {
      const types = Array.isArray(control.type) ? control.type : control.type ? [control.type] : [];
      return types.map(type => {
        if (type === 'exam') return 'Examen';
        if (type === 'appointment') return 'Cita médica';
        if (type === 'other') return control.customType || 'Otro control';
        return type;
      }).join(' y ');
    }

    function getAllUnifiedHealthControls(includeBaby = true, respectCalendarVisibility = false) {
      const list = healthControls.map(c => ({ ...c, isBaby: false }));
      const bt = includeBaby ? getBabyTrackerDataSafe() : null;
      if (bt && Array.isArray(bt.babies)) {
        bt.babies.forEach((baby, bIdx) => {
          if (respectCalendarVisibility && baby && (typeof window.isEntityShownInLocalCalendar === 'function' ? !window.isEntityShownInLocalCalendar('baby', baby.id, baby.profile && baby.profile.showInCalendar) : (baby.profile && baby.profile.showInCalendar === false))) return;
          const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
          const bControls = (baby.health && Array.isArray(baby.health.medicalControls)) ? baby.health.medicalControls : [];
          bControls.forEach(bc => {
            if (!bc || !bc.date) return;
            const spec = (typeof BT_CONTROL_SPECIALTIES !== 'undefined' && BT_CONTROL_SPECIALTIES[bc.type]) || { name: 'Control médico', short: 'Control' };
            const specName = bc.type === 'otro' && bc.customType ? bc.customType : (spec.name || 'Control médico');
            const mappedType = bc.type === 'examenes' ? 'exam' : (bc.type === 'cita_medica' ? 'appointment' : 'other');
            list.push({
              id: bc.id,
              date: bc.date,
              time: bc.time || '10:00',
              person: `👶 ${bName}`,
              name: `Control de ${bName}`,
              location: bc.doctor || '',
              notes: bc.notes || '',
              type: [mappedType],
              customType: specName,
              attended: bc.attended === true,
              isBaby: true,
              babyId: baby.id
            });
          });
        });
      }
      return list;
    }

    function renderUpcomingHealthControls() {
      if (typeof window.renderHealthPatientsBar === 'function') window.renderHealthPatientsBar();
      const container = document.getElementById('upcomingHealthControlsList');
      if (!container) return;
      const today = new Date();
      const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const upcomingControls = getAllUnifiedHealthControls(false)
        .filter(control => control.date >= todayKey && control.attended !== true && ((control.patientId || 'pat_1') === activePatId))
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

      renderPastHealthControls(activePatId, todayKey);
      const displayControls = upcomingControls;
      if (displayControls.length === 0) {
        container.innerHTML = '<div class="text-center py-4 bg-slate-900/50 rounded-xl border border-slate-800"><p class="text-xs text-slate-500">No tienes próximos controles pendientes.</p></div>';
        return;
      }

      container.innerHTML = displayControls.map(control => {
        const attended = control.attended === true;
        const label = escapeHtml(control.person || control.name);
        const typeDesc = control.isBaby ? escapeHtml(control.customType || 'Control pediátrico') : escapeHtml(formatHealthControlTypes(control));
        return `
        <div class="p-3 rounded-xl border ${attended ? 'border-emerald-500/50 bg-emerald-950/20' : 'border-indigo-800/50 bg-indigo-950/20'}">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h4 class="font-bold text-xs text-slate-100"><i class="fa-solid ${control.isBaby ? 'fa-baby text-sky-300' : 'fa-user text-indigo-300'} mr-1"></i>${label}</h4>
              ${typeDesc ? `<p class="mt-1 text-[11px] text-indigo-300">${typeDesc}</p>` : ''}
              <p class="mt-1 text-[11px] text-indigo-200">${escapeHtml(formatHealthControlDate(control.date))} · ${escapeHtml(formatTime(control.time))}</p>
              ${control.location ? `<p class="mt-1 text-[11px] text-slate-300"><i class="fa-solid fa-location-dot mr-1 text-indigo-300"></i>${escapeHtml(control.location)}</p>` : ''}
              ${control.notes ? `<p class="mt-1 text-[11px] text-slate-400 whitespace-pre-wrap">${escapeHtml(control.notes)}</p>` : ''}
            </div>
            <div class="flex shrink-0 items-center">
              <button type="button" data-action="openHealthOrBabyControl" data-args="${escapeHtml(JSON.stringify([!!control.isBaby, control.date || '', control.id]))}" aria-label="Editar control de ${label}" class="p-2 text-slate-500 hover:text-indigo-300"><i class="fa-solid fa-pen"></i></button>
              <button type="button" data-action="deleteHealthControl" data-args="${escapeHtml(JSON.stringify([control.id, !!control.isBaby, control.babyId || '']))}" aria-label="Eliminar control de ${label}" class="p-2 text-slate-500 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button>
            </div>
          </div>
          <button type="button" data-action="toggleHealthControlAttended" data-args="${escapeHtml(JSON.stringify([control.id, !!control.isBaby, control.babyId || '']))}" aria-pressed="${attended}" class="mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold border transition-all active:scale-95 ${attended ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300' : 'bg-indigo-500/10 border-indigo-500/40 text-indigo-200 hover:bg-indigo-500/20'}">
            <i class="fa-solid ${attended ? 'fa-circle-check' : 'fa-circle'}"></i>
            <span>${attended ? 'Asistió al control' : 'Marcar como asistido'}</span>
          </button>
        </div>
      `;
      }).join('');
    }

    function renderPastHealthControls(activePatId, todayKey) {
      const pastContainer = document.getElementById('pastHealthControlsList');
      if (!pastContainer) return;
      const pastControls = getAllUnifiedHealthControls(false)
        .filter(control => (control.date < todayKey || control.attended === true) && ((control.patientId || 'pat_1') === activePatId))
        .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
      if (pastControls.length === 0) {
        pastContainer.innerHTML = '<div class="text-center py-3 bg-slate-900/50 rounded-xl border border-slate-800"><p class="text-xs text-slate-500">Aún no hay controles realizados o pasados para este perfil.</p></div>';
        return;
      }
      pastContainer.innerHTML = pastControls.map(control => {
        const attended = control.attended === true;
        const label = escapeHtml(control.person || control.name);
        const typeDesc = escapeHtml(formatHealthControlTypes(control));
        return `
        <div class="p-3 rounded-xl border ${attended ? 'border-emerald-500/40 bg-emerald-950/15' : 'border-slate-700/70 bg-slate-900/70'}">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <h4 class="font-bold text-xs text-slate-100"><i class="fa-solid fa-user text-indigo-300 mr-1"></i>${label}</h4>
                <span class="px-1.5 py-0.5 rounded text-[11px] font-bold ${attended ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-700/60 text-slate-300'}">${attended ? '✔ Asistió' : 'Pasado'}</span>
              </div>
              ${typeDesc ? `<p class="mt-1 text-[11px] text-indigo-300">${typeDesc}</p>` : ''}
              <p class="mt-1 text-[11px] text-slate-200">${escapeHtml(formatHealthControlDate(control.date))} · ${escapeHtml(formatTime(control.time))}</p>
              ${control.location ? `<p class="mt-1 text-[11px] text-slate-300"><i class="fa-solid fa-location-dot mr-1 text-indigo-300"></i>${escapeHtml(control.location)}</p>` : ''}
              ${control.notes ? `<p class="mt-1 text-[11px] text-slate-400 whitespace-pre-wrap">${escapeHtml(control.notes)}</p>` : ''}
            </div>
            <div class="flex shrink-0 items-center">
              <button type="button" data-action="openHealthControlForm" data-arg="${escapeHtml(control.id)}" aria-label="Editar control de ${label}" class="p-2 text-slate-400 hover:text-indigo-300"><i class="fa-solid fa-pen"></i></button>
              <button type="button" data-action="deleteHealthControl" data-args="${escapeHtml(JSON.stringify([control.id, false, '']))}" aria-label="Eliminar control de ${label}" class="p-2 text-slate-400 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button>
            </div>
          </div>
          <button type="button" data-action="toggleHealthControlAttended" data-args="${escapeHtml(JSON.stringify([control.id, false, '']))}" aria-pressed="${attended}" class="mt-2 w-full flex items-center justify-center gap-2 py-1.5 rounded-lg text-[11px] font-bold border transition-all active:scale-95 ${attended ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'}">
            <i class="fa-solid ${attended ? 'fa-circle-check' : 'fa-circle'}"></i>
            <span>${attended ? 'Asistió al control' : 'Marcar como asistido'}</span>
          </button>
        </div>`;
      }).join('');
    }

    function deleteHealthControl(id, isBaby = false, babyId = '') {
      if (isBaby) {
        showConfirmModal('Eliminar control del bebé', '¿Deseas eliminar este control médico del bebé?', () => {
          const bt = getBabyTrackerDataSafe();
          if (bt && Array.isArray(bt.babies)) {
            const baby = bt.babies.find(b => b.id === babyId) || bt.babies[0];
            if (baby && baby.health && Array.isArray(baby.health.medicalControls)) {
              if (typeof window.recordBtDeletedId === 'function') window.recordBtDeletedId(id);
              baby.health.medicalControls = baby.health.medicalControls.filter(c => c.id !== id);
              persistBabyTrackerStoreSafe(bt);
              renderUpcomingHealthControls();
              renderHealthControlStats();
              refreshPrimaryCalendarMarkers();
              showToast('Control eliminado', 'El control médico del bebé fue eliminado.', 'fa-trash-can', 'text-amber-400');
            }
          }
        }, 'Eliminar');
        return;
      }
      const controlIndex = healthControls.findIndex(control => control.id === id);
      if (controlIndex < 0) return;
      showConfirmModal('Eliminar control', '¿Deseas eliminar este control de salud?', () => {
        if (typeof window.recordOmniTaskHubDeletion === 'function') window.recordOmniTaskHubDeletion('healthControls', id);
        const [deletedControl] = healthControls.splice(controlIndex, 1);
        if (!persistHealthControls()) {
          healthControls.splice(controlIndex, 0, deletedControl);
          return;
        }
        renderUpcomingHealthControls();
        renderHealthControlStats();
        refreshPrimaryCalendarMarkers();
        showToast('Control eliminado', 'El registro se eliminó correctamente.', 'fa-trash-can', 'text-amber-400');
      }, 'Eliminar');
    }

    // [Modularizado en js/26-health-meds.js]
    function setBirthdayDateMax() {
      const input = document.getElementById('new-note-birthdate');
      if (input) input.placeholder = 'DD/MM/AAAA';
    }

    function formatBirthdayDateInput(input) {
      input.value = input.value.replace(/[^\d/]/g, '').slice(0, 10);
    }

    function normalizeBirthdayDateInput(input) {
      const parsed = parseBirthdayDateInput(input.value);
      if (parsed) input.value = birthdayDateToInputValue(parsed.iso);
    }

    function updateShiftDateBadge(input) {
      if (!input || !input.value) return;
      const parsed = parseBirthdayDateInput(input.value);
      if (parsed) {
        const d = parsed.date.getDate();
        const m = parsed.date.getMonth() + 1;
        const yStr = String(parsed.date.getFullYear()).slice(-2);
        const badge = document.getElementById('modal-date-format');
        if (badge) badge.textContent = `${d}/${m}/${yStr}`;
      }
    }

    function birthdayDateToInputValue(value) {
      const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
    }

    function parseBirthdayDateInput(value) {
      const inputValue = String(value || '').trim();
      const match = inputValue.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/) ||
        inputValue.match(/^(\d{2})(\d{2})(\d{4})$/);
      if (!match) return null;

      const day = Number(match[1]);
      const month = Number(match[2]);
      const year = Number(match[3]);
      const date = new Date(0);
      date.setHours(0, 0, 0, 0);
      date.setFullYear(year, month - 1, day);
      if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;

      return {
        date,
        iso: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      };
    }

