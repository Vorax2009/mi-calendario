// Módulo Generador de Ciclos Rotativos de Turnos (extraído de js/01-app-core.js)
    // ===== GENERADOR DE CICLOS ROTATIVOS DE TURNOS =====
    let currentShiftCycleSteps = ['L', 'N', 'O', 'O'];
    const SHIFT_CYCLE_STEP_META = {
      M: { label: 'Mañana', abbrev: 'M', shiftType: 'Mañana', start: '08:00', end: '16:00', hours: 8, mins: 0, color: '#06B6D4', isDayOff: false },
      D: { label: 'Diurno', abbrev: 'D', shiftType: 'Diurno', start: '08:00', end: '17:00', hours: 9, mins: 0, color: '#2563EB', isDayOff: false },
      T: { label: 'Tarde', abbrev: 'T', shiftType: 'Tarde', start: '16:00', end: '00:00', hours: 8, mins: 0, color: '#F97316', isDayOff: false },
      L: { label: 'Largo', abbrev: 'LG', shiftType: 'Largo (Día)', start: '08:00', end: '20:00', hours: 12, mins: 0, color: '#16A34A', isDayOff: false },
      N: { label: 'Noche', abbrev: 'N', shiftType: 'Noche', start: '20:00', end: '08:00', hours: 12, mins: 0, color: '#6366F1', isDayOff: false },
      G: { label: 'Turno 24h', abbrev: '24H', shiftType: 'Guardia 24h', start: '08:00', end: '08:00', hours: 24, mins: 0, color: '#EC4899', isDayOff: false },
      O: { label: 'Día libre', abbrev: 'L', shiftType: 'Día libre', start: '', end: '', hours: 0, mins: 0, color: '#64748B', isDayOff: true }
    };

    function renderShiftCycleStepsPreview() {
      const box = document.getElementById('shift-cycle-steps-preview');
      if (!box) return;
      if (!currentShiftCycleSteps.length) {
        box.innerHTML = '<span class="text-[11px] text-slate-500 italic">Secuencia vacía. Toca los botones de arriba para armar tu ciclo.</span>';
        return;
      }
      box.innerHTML = currentShiftCycleSteps.map((code, idx) => {
        const meta = SHIFT_CYCLE_STEP_META[code] || SHIFT_CYCLE_STEP_META.M;
        return `<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-extrabold bg-slate-950 border border-slate-700 text-slate-100">
          <span class="w-2 h-2 rounded-full" style="background-color:${meta.color}"></span>
          <span>${idx + 1}. ${escapeHtml(meta.label)}</span>
          <button type="button" data-action="removeShiftCycleStep" data-arg="${idx}" class="ml-0.5 text-slate-400 hover:text-rose-400" aria-label="Quitar paso ${idx + 1}">✕</button>
        </span>`;
      }).join('');
    }

    async function openShiftCycleModal() {
      if (!requirePremium('turns')) return;
      if (typeof window.otEnsureModal === 'function' && window.otModalLoaders && window.otModalLoaders['shift-cycle-modal']) {
        await window.otEnsureModal('shift-cycle-modal', window.otModalLoaders['shift-cycle-modal']);
      }
      const modal = document.getElementById('shift-cycle-modal');
      if (!modal) return;
      const startInp = document.getElementById('shift-cycle-start-date');
      if (startInp && !startInp.value) {
        const now = selectedDate || new Date();
        startInp.value = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
      }
      renderShiftCycleStepsPreview();
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeShiftCycleModal() {
      const modal = document.getElementById('shift-cycle-modal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function setShiftCyclePreset(seq) {
      if (Array.isArray(seq) && seq.length) {
        currentShiftCycleSteps = [...seq];
        renderShiftCycleStepsPreview();
      }
    }

    function addShiftCycleStep(code) {
      if (SHIFT_CYCLE_STEP_META[code] && currentShiftCycleSteps.length < 28) {
        currentShiftCycleSteps.push(code);
        renderShiftCycleStepsPreview();
      }
    }

    function removeShiftCycleStep(index) {
      currentShiftCycleSteps.splice(index, 1);
      renderShiftCycleStepsPreview();
    }

    function clearShiftCycleSteps() {
      currentShiftCycleSteps = [];
      renderShiftCycleStepsPreview();
    }

    function applyShiftCyclePattern(event) {
      if (event) event.preventDefault();
      if (!currentShiftCycleSteps.length) {
        showToast('Secuencia vacía', 'Agrega al menos un día al ciclo antes de generar.', 'fa-triangle-exclamation', 'text-amber-400');
      if (typeof window.triggerInAppReviewAfterWin === 'function') window.triggerInAppReviewAfterWin();
        return;
      }
      const startVal = document.getElementById('shift-cycle-start-date')?.value || '';
      const totalDays = Math.max(1, Math.min(365, parseInt(document.getElementById('shift-cycle-days-count')?.value, 10) || 30));
      const overwrite = !!document.getElementById('shift-cycle-overwrite')?.checked;
      const parts = startVal.split('-').map(Number);
      if (parts.length !== 3 || parts.some(p => !Number.isInteger(p))) {
        showToast('Fecha requerida', 'Selecciona una fecha de inicio válida.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const groupId = generateId('cycle_group');
      let createdCount = 0;
      for (let i = 0; i < totalDays; i++) {
        const d = new Date(parts[0], parts[1] - 1, parts[2] + i, 0, 0, 0, 0);
        const dateKey = formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
        const code = currentShiftCycleSteps[i % currentShiftCycleSteps.length];
        const meta = SHIFT_CYCLE_STEP_META[code] || SHIFT_CYCLE_STEP_META.M;

        if (!Array.isArray(dayDataMap[dateKey])) dayDataMap[dateKey] = [];
        if (overwrite) {
          const _actSpOv = typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1';
          dayDataMap[dateKey] = dayDataMap[dateKey].filter(n => !n || !n.isShift || ((n.shiftProfileId || 'sp_1') !== _actSpOv));
        }

        const shiftNote = {
          id: generateId('shift'),
          repeatGroupId: groupId,
          title: meta.label,
          text: meta.label,
          description: `Ciclo rotativo (${currentShiftCycleSteps.join('-')})`,
          noteTime: '',
          abbrev: meta.abbrev,
          color: meta.color,
          isShift: true,
        shiftProfileId: (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1'),
          isBirthday: false,
          isEvent: false,
          isFavorite: false,
          eventTypes: [],
          repeat: 'none',
          shiftType: meta.shiftType,
          shiftStart: meta.start,
          shiftEnd: meta.end,
          hours: meta.hours,
          mins: meta.mins
        };
        if (meta.isDayOff) {
          shiftNote.shiftStatus = 'dayOff';
        }
        dayDataMap[dateKey].push(shiftNote);
        createdCount++;
      }

      if (typeof window.otTrackEvent === 'function') window.otTrackEvent('shift_cycle_generated', { steps: currentShiftCycleSteps.length || 0 });
      saveToLocalStorage();
      renderAll();
      closeShiftCycleModal();
      showToast('Ciclo generado', `Se programaron ${createdCount} días en tu calendario de turnos.`, 'fa-user-doctor', 'text-purple-300');
    }


