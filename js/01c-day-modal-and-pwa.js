// Modal de día, formularios de notas/turnos/cumpleaños, resumen, ajustes y PWA (dividido de js/01-app-core.js)
    function selectNoteColor(color) {
      selectedColor = color.toUpperCase();
      const customColorInput = document.getElementById('custom-note-color');
      if (customColorInput) customColorInput.value = selectedColor;
      document.querySelectorAll('.color-btn').forEach(btn => {
        if (btn.getAttribute('data-color') === selectedColor) {
          btn.classList.add('border-white', 'ring-2', 'ring-teal-400');
          btn.classList.remove('border-transparent');
        } else {
          btn.classList.remove('border-white', 'ring-2', 'ring-teal-400');
          btn.classList.add('border-transparent');
        }
      });
    }

    function getCurrentShiftColorContext() {
      const isShift = !!document.getElementById('is-shift-checkbox')?.checked;
      if (!isShift) return null;
      const shiftStatus = document.getElementById('new-shift-status')?.value || 'regular';
      const shiftPermissionType = document.getElementById('special-permission-kind')?.value || '';
      const rawType = document.getElementById('new-shift-type')?.value || '';
      const customName = document.getElementById('new-shift-custom-name')?.value || '';
      const shiftType = rawType === 'Personalizado' ? customName : rawType;
      const title = document.getElementById('new-note-title')?.value || '';
      const editingId = document.getElementById('editing-note-id')?.value || '';
      return { shiftStatus, shiftPermissionType, shiftType, title, editingId };
    }

    function selectFormColor(color) {
      const ctx = getCurrentShiftColorContext();
      if (ctx && typeof window.findConflictingShiftColorOwner === 'function') {
        const owner = window.findConflictingShiftColorOwner(color, ctx);
        if (owner) {
          const customColorInput = document.getElementById('custom-note-color');
          if (customColorInput) customColorInput.value = selectedColor;
          if (typeof showToast === 'function') {
            showToast('Color ya en uso', `Ese color ya está asignado a "${owner}". Elige otro color.`, 'fa-ban', 'text-amber-400');
          }
          return;
        }
      }
      selectNoteColor(color);
    }

    function openDayDetailModal() {
      const d = selectedDate.getDate();
      const m = selectedDate.getMonth() + 1;
      const yStr = String(selectedDate.getFullYear()).slice(-2);
      
      document.getElementById('modal-date-format').textContent = `${d}/${m}/${yStr}`;

      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const existingNotes = dayDataMap[key];
      currentModalNotes = existingNotes && Array.isArray(existingNotes) ? JSON.parse(JSON.stringify(existingNotes)) : [];

      showListInModal();
      renderModalNotesList();

      const modal = document.getElementById('day-detail-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeDayDetailModal() {
      const modal = document.getElementById('day-detail-modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function updatePasteNoteButton() {
      const button = document.getElementById('paste-note-button');
      if (button) button.classList.toggle('hidden', !copiedNote);
    }

    function copyNote(note) {
      if (!note || note.isShift || note.isBirthday || note.birthdayOwnerId || note.isHiddenCounter) {
        showToast('No se pudo copiar', 'Selecciona una nota para copiar.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      copiedNote = JSON.parse(JSON.stringify(note));
      selectedPasteDateKeys.clear();
      pasteRangeStartDateKey = null;
      updatePasteNoteButton();
      if (activeView === 'month') renderMonthCalendar();
      renderPasteSelectionToolbar();
      showToast('Nota copiada', 'Selecciona otro día y usa “Pegar nota”.', 'fa-copy', 'text-indigo-300');
    }

    function pasteNoteToCurrentDay() {
      if (!copiedNote) {
        showToast('No hay nota copiada', 'Primero copia una nota asignada.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const previousNotes = dayDataMap[key];
      const noteId = generateId('note');
      const pastedNote = {
        ...JSON.parse(JSON.stringify(copiedNote)),
        id: noteId,
        repeatGroupId: generateId('group'),
        repeat: 'none'
      };

      dayDataMap[key] = [...(Array.isArray(previousNotes) ? previousNotes : []), pastedNote];
      if (!saveToLocalStorage()) {
        if (previousNotes === undefined) delete dayDataMap[key];
        else dayDataMap[key] = previousNotes;
        return;
      }

      copiedNote = null;
      selectedPasteDateKeys.clear();
      pasteRangeStartDateKey = null;
      updatePasteNoteButton();
      currentModalNotes = JSON.parse(JSON.stringify(dayDataMap[key]));
      renderModalNotesList();
      renderAll();
      showToast('Nota pegada', 'La nota se añadió a este día.', 'fa-circle-check', 'text-teal-400');
    }

    function showListInModal() {
      document.getElementById('modal-view-list').classList.remove('hidden');
      document.getElementById('modal-view-list').classList.add('flex');
      document.getElementById('modal-view-note-preview').classList.add('hidden');
      document.getElementById('modal-view-note-preview').classList.remove('flex');
      document.getElementById('modal-view-form').classList.add('hidden');
      document.getElementById('modal-view-form').classList.remove('flex');
      const bottomActions = document.getElementById('modal-bottom-actions');
      if (bottomActions) bottomActions.classList.remove('hidden');
      document.getElementById('modal-title-text').textContent = "Notas Asignadas";
      updatePasteNoteButton();
    }

    window.moveNoteToDatePrompt = function (noteId) {
      if (!noteId) return;
      let srcKey = null, srcIdx = -1, targetNote = null;
      for (const k in dayDataMap) {
        if (!Array.isArray(dayDataMap[k])) continue;
        const idx = dayDataMap[k].findIndex(n => n && n.id === noteId);
        if (idx >= 0) { srcKey = k; srcIdx = idx; targetNote = dayDataMap[k][idx]; break; }
      }
      if (!targetNote || !srcKey) return;
      const destKey = window.prompt('Mover a fecha (AAAA-MM-DD):', srcKey);
      if (!destKey || !/^\d{4}-\d{2}-\d{2}$/.test(destKey.trim()) || destKey.trim() === srcKey) return;
      const cleanDest = destKey.trim();
      dayDataMap[srcKey].splice(srcIdx, 1);
      if (!Array.isArray(dayDataMap[cleanDest])) dayDataMap[cleanDest] = [];
      dayDataMap[cleanDest].push(targetNote);
      saveToLocalStorage();
      currentModalNotes = dayDataMap[srcKey] ? JSON.parse(JSON.stringify(dayDataMap[srcKey])) : [];
      renderModalNotesList();
      showListInModal();
      renderAll();
      showToast('Fecha actualizada', `Movido al ${cleanDest}.`, 'fa-calendar-day', 'text-sky-400');
    };

    let _otNotesColorFilter = '';
    window.setNotesColorFilter = function (hex) {
      _otNotesColorFilter = (_otNotesColorFilter === hex) ? '' : (hex || '');
      document.querySelectorAll('.notes-color-chip').forEach(btn => {
        const active = (btn.getAttribute('data-color-filter') || '') === _otNotesColorFilter;
        btn.classList.toggle('ring-2', active);
        btn.classList.toggle('ring-white', active);
      });
      renderSummaryView();
    };

    window.clearShiftsRangePrompt = function () {
      const today = new Date();
      const todayStr = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const fromStr = window.prompt('Borrar turnos DESDE (AAAA-MM-DD):', todayStr);
      if (!fromStr || !/^\d{4}-\d{2}-\d{2}$/.test(fromStr.trim())) return;
      const toStr = window.prompt('Borrar turnos HASTA (AAAA-MM-DD):', fromStr.trim());
      if (!toStr || !/^\d{4}-\d{2}-\d{2}$/.test(toStr.trim())) return;
      const f = fromStr.trim(), t = toStr.trim();
      if (f > t) { showToast('Rango inválido', 'La fecha inicial debe ser menor o igual a la final.', 'fa-triangle-exclamation', 'text-amber-400'); return; }
      const spId = typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1';
      let removed = 0;
      const removedIds = [];
      Object.keys(dayDataMap).forEach(dk => {
        if (dk < f || dk > t || !Array.isArray(dayDataMap[dk])) return;
        dayDataMap[dk] = dayDataMap[dk].filter(n => {
          if (n && n.isShift && ((n.shiftProfileId || 'sp_1') === spId)) {
            removed++;
            if (n.id) removedIds.push(n.id);
            return false;
          }
          return true;
        });
      });
      if (removedIds.length > 0) recordDeletedShiftIds(removedIds);
      if (removed > 0) {
        saveToLocalStorage();
        renderAll();
      }
      showToast('Turnos eliminados', removed > 0 ? `Se borraron ${removed} turnos entre ${f} y ${t}.` : 'No había turnos en ese rango.', 'fa-trash-can', removed > 0 ? 'text-amber-400' : 'text-slate-400');
    };

    function showAssignedNotePreview(noteOrId) {
      const note = typeof noteOrId === 'string'
        ? currentModalNotes.find(item => item && item.id === noteOrId)
        : noteOrId;
      if (!note) {
        showToast('No se pudo mostrar', 'No se encontró la nota seleccionada.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const preview = document.getElementById('note-preview-content');
      const eventTypes = Array.isArray(note.eventTypes) ? note.eventTypes : [];
      const typeLabel = note.previewType || (note.isBirthday
        ? 'Evento'
        : (note.isShift ? 'Turno' : (note.isEvent || eventTypes.length ? 'Evento' : 'Nota')));
      const dateLabel = note.assignedDate
        ? formatHealthControlDate(note.assignedDate, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
        : selectedDate.toLocaleDateString('es-ES', {
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
      const details = [];
      if (note.noteTime) details.push(`<p class="text-xs text-teal-300"><i class="fa-regular fa-clock mr-2"></i>${escapeHtml(formatTime(note.noteTime))}</p>`);
      if (note.assignedMedication) {
        details.push(`<p class="text-sm text-slate-300">${escapeHtml(formatMedicationDoseDetails(note.assignedMedication))}</p>`);
        details.push(`<p class="text-xs ${note.medicationTaken ? 'text-emerald-300' : 'text-slate-400'}"><i class="fa-solid ${note.medicationTaken ? 'fa-circle-check' : 'fa-circle'} mr-2"></i>${note.medicationTaken ? 'Tomado' : 'Pendiente'}</p>`);
      }
      if (note.assignedHealthControl) {
        const control = note.assignedHealthControl;
        if (control.type) details.push(`<p class="text-xs text-indigo-300"><i class="fa-solid fa-house-medical mr-2"></i>${escapeHtml(formatHealthControlTypes(control))}</p>`);
        if (control.location) details.push(`<p class="text-xs text-slate-300"><i class="fa-solid fa-location-dot mr-2 text-indigo-300"></i>${escapeHtml(control.location)}</p>`);
      }
      if (note.isShift) {
        details.push(`<p class="text-xs text-purple-300"><i class="fa-solid fa-user-doctor mr-2"></i>${escapeHtml(note.shiftType || 'Turno')}${note.shiftStatus ? '' : ` · ${escapeHtml(formatTime(note.shiftStart))} - ${escapeHtml(formatTime(note.shiftEnd))}`}</p>`);
      }
      if (note.description) details.push(`<p class="text-sm text-slate-300 whitespace-pre-wrap break-words">${escapeHtml(note.description)}</p>`);
      if (note.isBirthday && note.birthDate) details.push(`<p class="text-xs text-amber-300"><i class="fa-solid fa-cake-candles mr-2"></i>Fecha del evento: ${escapeHtml(formatHealthControlDate(note.birthDate, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>`);
      if (eventTypes.includes('anniversary') && note.anniversaryDate) details.push(`<p class="text-xs text-amber-300"><i class="fa-solid fa-calendar-day mr-2"></i>Aniversario: ${escapeHtml(formatHealthControlDate(note.anniversaryDate, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>`);
      if (note.repeat && note.repeat !== 'none') {
        const occCount = note.repeatGroupId ? countRepeatGroupOccurrences(note.repeatGroupId) : 1;
        details.push(`<p class="text-xs text-slate-400"><i class="fa-solid fa-arrows-rotate mr-2"></i>Nota con repetición${occCount > 1 ? ` · <span class="text-teal-300 font-bold">🔁 ${occCount} fechas</span>` : ''}</p>`);
      }
      if (note.isShift && note.isExtra) {
        details.push('<p class="text-xs text-amber-300 font-bold"><i class="fa-solid fa-bolt mr-2"></i>Hora extra / Festivo</p>');
      }

      preview.innerHTML = `
        <div class="rounded-xl border border-slate-700 bg-slate-900 p-4 space-y-3">
          <div class="flex items-start gap-3">
            <span class="mt-1 h-3 w-3 shrink-0 rounded-full" style="background-color:${safeColor(note.color, '#14B8A6')}"></span>
            <div class="min-w-0 flex-1">
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">${typeLabel}</span>
              <h3 class="mt-1 break-words text-base font-extrabold text-slate-100">${escapeHtml(note.title || note.text || 'Sin título')}</h3>
              <p class="mt-1 text-xs capitalize text-slate-400">${escapeHtml(dateLabel)}</p>
            </div>
          </div>
          ${details.length ? `<div class="space-y-2 border-t border-slate-700 pt-3">${details.join('')}</div>` : ''}
          ${(!note.assignedMedication && !note.assignedHealthControl && note.id) ? `
            <div class="pt-2 border-t border-slate-800 flex justify-end">
              <button type="button" data-action="moveNoteToDatePrompt" data-arg="${escapeHtml(note.id)}" class="px-3 py-1.5 rounded-lg bg-sky-600/20 hover:bg-sky-600/35 text-sky-300 border border-sky-500/40 text-xs font-bold active:scale-95">📅 Mover a otra fecha</button>
            </div>` : ''}
        </div>
      `;

      document.getElementById('modal-view-list').classList.add('hidden');
      document.getElementById('modal-view-list').classList.remove('flex');
      document.getElementById('modal-view-note-preview').classList.remove('hidden');
      document.getElementById('modal-view-note-preview').classList.add('flex');
      document.getElementById('modal-view-form').classList.add('hidden');
      document.getElementById('modal-view-form').classList.remove('flex');
      document.getElementById('modal-title-text').textContent = 'Vista previa';
      const bottomActions = document.getElementById('modal-bottom-actions');
      if (bottomActions) bottomActions.classList.add('hidden');
    }

    function showCreateFormInModal(editNote = null) {
      document.getElementById('modal-view-list').classList.add('hidden');
      document.getElementById('modal-view-list').classList.remove('flex');
      document.getElementById('modal-view-note-preview').classList.add('hidden');
      document.getElementById('modal-view-note-preview').classList.remove('flex');
      const formView = document.getElementById('modal-view-form');
      formView.classList.remove('hidden');
      formView.classList.add('flex');
      formView.scrollTop = 0;
      const bottomActions = document.getElementById('modal-bottom-actions');
      if (bottomActions) bottomActions.classList.add('hidden');

      hideTitleSuggestions();
      setLockExistingTagFields(false);
      clearBirthdayDuplicateError();

      const _alChk = document.getElementById('new-note-alarm-enabled');
      const _alWrap = document.getElementById('new-note-alarm-time-wrap');
      const _alTime = document.getElementById('new-note-alarm-time');
      if (_alChk) _alChk.checked = !!(editNote && editNote.alarmEnabled);
      if (_alWrap) _alWrap.classList.toggle('hidden', !(editNote && editNote.alarmEnabled));
      if (_alTime) _alTime.value = (editNote && (editNote.alarmTime || editNote.noteTime || editNote.shiftStart)) || '09:00';
      const _repSel = document.getElementById('new-note-repeat');
      if (_repSel) _repSel.value = (editNote && editNote.repeat) || 'none';
      const _exChk = document.getElementById('new-shift-is-extra');
      if (_exChk) _exChk.checked = !!(editNote && editNote.isExtra);

      if (editNote) {
        const eventTypes = Array.isArray(editNote.eventTypes)
          ? editNote.eventTypes
          : (editNote.isBirthday ? ['birthday'] : []);
        const isShift = !!(editNote.isShift || editNote.isDayOff);
        const shiftCb = document.getElementById('is-shift-checkbox');
        if (shiftCb) shiftCb.checked = isShift;
        const isBirthday = eventTypes.includes('birthday') || !!editNote.isBirthday;
        const isAnniversary = eventTypes.includes('anniversary');
        const isNote = !isShift && !isBirthday && !isAnniversary;
        const isEventForm = !isNote && (isShift || !!editNote.isEvent || isBirthday || isAnniversary || eventTypes.length > 0);
        setEventFormMode(isEventForm);

        // Determinar el título según el tipo de nota
        let titleText = "Editar Nota";
        let submitText = "Guardar Nota";
        if (editNote.isShift) {
          titleText = "Editar Turno";
          submitText = "Guardar Turno";
        } else if (isBirthday) {
          titleText = "Editar Cumpleaños";
          submitText = "Guardar Cumpleaños";
        } else if (isAnniversary) {
          titleText = "Editar Aniversario";
          submitText = "Guardar Aniversario";
        }
        document.getElementById('modal-title-text').textContent = titleText;
        document.getElementById('form-submit-label').textContent = submitText;
        document.getElementById('editing-note-id').value = editNote.id;
        document.getElementById('new-note-title').value = editNote.title || editNote.text || '';
        document.getElementById('new-note-textarea').value = editNote.description || '';
        configureNoteTimeControls(editNote.noteTime || '');
        document.getElementById('new-note-abbrev').value = editNote.abbrev || '';
        document.getElementById('new-note-hours').value = editNote.hours || '';
        document.getElementById('new-note-mins').value = editNote.mins || '';
        if (document.getElementById('is-note-checkbox')) document.getElementById('is-note-checkbox').checked = isNote;
        document.getElementById('is-birthday-checkbox').checked = isBirthday;
        document.getElementById('is-anniversary-checkbox').checked = isAnniversary;
        updateEventTypeVisualButtons(isBirthday ? 'birthday' : (isAnniversary ? 'anniversary' : 'note'));
        
        const selectedDateKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        const legacyBirthDate = editNote.birthYear
          ? `${editNote.birthYear}-${selectedDateKey.slice(5)}`
          : '';
        document.getElementById('new-note-birthdate').value = birthdayDateToInputValue(editNote.birthDate || legacyBirthDate);
        document.getElementById('new-note-birthtime').value = editNote.birthTime || '';
        document.getElementById('new-note-anniversary-date').value = birthdayDateToInputValue(editNote.anniversaryDate || (isAnniversary ? selectedDateKey : ''));
        
        document.getElementById('is-shift-checkbox').checked = !!editNote.isShift;
        populateShiftProfileSelect(editNote.shiftProfileId);
        const knownShiftTypes = ['Mañana', 'Diurno', 'Tarde', 'Noche', 'Largo'];
        const editTypeVal = editNote.shiftType || 'Mañana';
        const customEditEl = document.getElementById('new-shift-custom-name');
        if (knownShiftTypes.includes(editTypeVal)) {
          document.getElementById('new-shift-type').value = editTypeVal;
          if (customEditEl) { customEditEl.value = ''; customEditEl.classList.add('hidden'); }
        } else {
          document.getElementById('new-shift-type').value = 'Personalizado';
          if (customEditEl) { customEditEl.value = editTypeVal; customEditEl.classList.remove('hidden'); }
        }
        document.getElementById('new-shift-start').value = editNote.shiftStart || '';
        document.getElementById('new-shift-end').value = editNote.shiftEnd || '';
        document.getElementById('new-shift-status').value = editNote.shiftStatus || 'regular';
        document.getElementById('special-permission-kind').value = editNote.shiftPermissionType || '';
        selectNoteColor(editNote.color || '#14B8A6');
        toggleSpecialTypeInput(isBirthday ? 'birthday' : (isAnniversary ? 'anniversary' : (editNote.isShift ? 'shift' : 'none')));
        if (editNote.isShift) {
          const shiftDateInput = document.getElementById('new-shift-date');
          if (shiftDateInput) {
            const currentSelectedKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            shiftDateInput.value = birthdayDateToInputValue(editNote.shiftDate || currentSelectedKey);
          }
          selectShiftStatus(editNote.shiftStatus || 'regular');
          if (editNote.shiftStatus && DAY_MARKER_TYPES[editNote.shiftStatus]) {
            const groupSize = editNote.repeatGroupId
              ? Object.values(dayDataMap).reduce((count, notes) =>
                count + (Array.isArray(notes)
                  ? notes.filter(note => note.repeatGroupId === editNote.repeatGroupId && note.shiftStatus === editNote.shiftStatus).length
                  : 0), 0)
              : 1;
            document.getElementById('shift-status-duration').value = String(Math.max(1, Math.min(30, groupSize)));
          }
          if (!editNote.shiftStatus || editNote.shiftStatus === 'regular') {
            const allKnownTypes = ['Mañana', 'Diurno', 'Tarde', 'Noche', 'Largo'];
            if (allKnownTypes.includes(editTypeVal)) {
              document.getElementById('new-shift-type').value = editTypeVal;
              if (customEditEl) { customEditEl.value = ''; customEditEl.classList.add('hidden'); }
            } else {
              document.getElementById('new-shift-type').value = 'Personalizado';
              if (customEditEl) { customEditEl.value = editTypeVal; customEditEl.classList.remove('hidden'); }
            }
            document.getElementById('new-shift-start').value = editNote.shiftStart || '';
            document.getElementById('new-shift-end').value = editNote.shiftEnd || '';
            document.getElementById('new-note-hours').value = editNote.hours || 0;
            document.getElementById('new-note-mins').value = editNote.mins || 0;
            selectNoteColor(editNote.color || '#14B8A6');
          }
        }

        checkAndApplyExistingTagLock((editNote.title || editNote.text || '').trim().toLowerCase());
      } else {
        setEventFormMode(false);
        document.getElementById('modal-title-text').textContent = "Nueva Nota";
        document.getElementById('form-submit-label').textContent = "Guardar e Incluir Nota";
        document.getElementById('editing-note-id').value = '';
        document.getElementById('new-note-title').value = '';
        document.getElementById('new-note-textarea').value = '';
        configureNoteTimeControls();
        document.getElementById('new-note-abbrev').value = '';
        document.getElementById('new-note-hours').value = '';
        document.getElementById('new-note-mins').value = '';
        if (document.getElementById('is-note-checkbox')) document.getElementById('is-note-checkbox').checked = true;
        document.getElementById('is-birthday-checkbox').checked = false;
        document.getElementById('is-anniversary-checkbox').checked = false;
        updateEventTypeVisualButtons('note');
        document.getElementById('new-note-birthdate').value = '';
      if (document.getElementById('new-note-alarm-enabled')) document.getElementById('new-note-alarm-enabled').checked = false;
      if (document.getElementById('new-note-alarm-time-wrap')) document.getElementById('new-note-alarm-time-wrap').classList.add('hidden');
      if (document.getElementById('new-note-alarm-time')) document.getElementById('new-note-alarm-time').value = '09:00';
        document.getElementById('new-note-birthtime').value = '';
        document.getElementById('new-note-anniversary-date').value = '';
        document.getElementById('is-shift-checkbox').checked = false;
        document.getElementById('new-shift-type').value = 'Mañana';
        document.getElementById('new-shift-start').value = '08:00';
        document.getElementById('new-shift-end').value = '16:00';
        document.getElementById('new-shift-status').value = 'regular';
        document.getElementById('shift-status-duration').value = '1';
        document.getElementById('special-permission-kind').value = '';
        toggleSpecialTypeInput('none');
        selectShiftStatus('regular');
        selectNoteColor('#14B8A6');
        document.getElementById('modal-title-text').textContent = "Nueva Nota";
        document.getElementById('form-submit-label').textContent = "Guardar e Incluir Nota";
      }
    }

    function populateShiftProfileSelect(selectedId) {
      const wrap = document.getElementById('shift-profile-select-wrap');
      const sel = document.getElementById('new-shift-profile-id');
      if (!wrap || !sel) return;
      const list = typeof window.getShiftProfilesList === 'function' ? window.getShiftProfilesList() : [];
      if (list.length === 0) { wrap.classList.add('hidden'); return; }
      const act = selectedId || (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1');
      sel.innerHTML = list.map(p => `<option value="${escapeHtml(p.id)}" ${p.id === act ? 'selected' : ''}>${escapeHtml((p.emoji || '🕒') + ' ' + (p.name || 'Turnos'))}</option>`).join('');
      wrap.classList.remove('hidden');
    }

    function populateHealthPatientSelect(wrapId, selId, selectedId) {
      const wrap = document.getElementById(wrapId);
      const sel = document.getElementById(selId);
      if (!wrap || !sel) return;
      const list = typeof window.getHealthPatientsList === 'function' ? window.getHealthPatientsList() : [];
      if (list.length === 0) { wrap.classList.add('hidden'); return; }
      const act = selectedId || (typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1');
      sel.innerHTML = list.map(p => `<option value="${escapeHtml(p.id)}" ${p.id === act ? 'selected' : ''}>${escapeHtml((p.emoji || '🧑') + ' ' + (p.name || 'Salud'))}</option>`).join('');
      wrap.classList.remove('hidden');
    }

    function showCreateShiftFormInModal() {
      if (typeof requirePremium === 'function' && !requirePremium('turns')) return;
      if (typeof window.hasCreatedShiftProfile === 'function' && !window.hasCreatedShiftProfile()) {
        closeDayDetailModal();
        if (typeof showToast === 'function') showToast('Crea tu perfil primero', 'Configura tu perfil de Turnos antes de agregar turnos.', 'fa-circle-info', 'text-purple-300');
        if (typeof openMasterProfileModal === 'function') openMasterProfileModal(false); else if (typeof openShiftProfileModal === 'function') openShiftProfileModal(true);
        return;
      }
      if (!requirePremium('turns')) return;
      // Primero limpiar y configurar campos antes de llamar a showCreateFormInModal
      hideTitleSuggestions();
      setLockExistingTagFields(false);
      document.getElementById('editing-note-id').value = '';
      document.getElementById('new-note-title').value = '';
      document.getElementById('new-note-textarea').value = '';
      document.getElementById('new-note-abbrev').value = '';
      document.getElementById('new-note-abbrev').disabled = false;
      const shiftDateInput = document.getElementById('new-shift-date');
      if (shiftDateInput) {
        const currentSelectedKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        const formattedDay = birthdayDateToInputValue(currentSelectedKey);
        shiftDateInput.value = formattedDay;
        shiftDateInput.placeholder = 'DD/MM/AAAA';
      }
      configureNoteTimeControls('');
      if (document.getElementById('is-note-checkbox')) document.getElementById('is-note-checkbox').checked = false;
      document.getElementById('is-shift-checkbox').checked = true;
      populateShiftProfileSelect();
      document.getElementById('new-shift-type').value = 'Mañana';
      document.getElementById('new-shift-start').value = '08:00';
      document.getElementById('new-shift-end').value = '16:00';
      document.getElementById('new-shift-status').value = 'regular';
      document.getElementById('shift-status-duration').value = '1';
      document.getElementById('special-permission-kind').value = '';
      selectNoteColor('#14B8A6');

      // Mostrar el formulario
      document.getElementById('modal-view-list').classList.add('hidden');
      document.getElementById('modal-view-list').classList.remove('flex');
      document.getElementById('modal-view-note-preview').classList.add('hidden');
      document.getElementById('modal-view-note-preview').classList.remove('flex');
      const formView = document.getElementById('modal-view-form');
      formView.classList.remove('hidden');
      formView.classList.add('flex');
      formView.scrollTop = 0;
      const bottomActions = document.getElementById('modal-bottom-actions');
      if (bottomActions) bottomActions.classList.add('hidden');

      // Configurar el modo de turno
      document.getElementById('modal-title-text').textContent = "Nuevo Turno";
      document.getElementById('form-submit-label').textContent = "Guardar e Incluir Turno";
      document.getElementById('note-description-container').classList.add('hidden');
      document.getElementById('event-type-options').classList.add('hidden');
      toggleSpecialTypeInput('shift');
      selectShiftStatus('regular');
      clearBirthdayDuplicateError();
    }

    function showCreateBirthdayFormInModal() {
      // Primero limpiar y configurar campos antes de llamar a showCreateFormInModal
      document.getElementById('editing-note-id').value = '';
      document.getElementById('new-note-title').value = '';
      document.getElementById('new-note-textarea').value = '';
      document.getElementById('new-note-abbrev').value = '';
      configureNoteTimeControls('');
      if (document.getElementById('is-note-checkbox')) document.getElementById('is-note-checkbox').checked = false;
      document.getElementById('is-birthday-checkbox').checked = false;
      document.getElementById('is-anniversary-checkbox').checked = false;
      document.getElementById('new-note-birthdate').value = '';
      document.getElementById('new-note-birthtime').value = '';
      document.getElementById('new-note-anniversary-date').value = '';
      document.getElementById('is-shift-checkbox').checked = false;
      selectNoteColor('#14B8A6');

      // Mostrar el formulario
      document.getElementById('modal-view-list').classList.add('hidden');
      document.getElementById('modal-view-list').classList.remove('flex');
      document.getElementById('modal-view-note-preview').classList.add('hidden');
      document.getElementById('modal-view-note-preview').classList.remove('flex');
      const formView = document.getElementById('modal-view-form');
      formView.classList.remove('hidden');
      formView.classList.add('flex');
      formView.scrollTop = 0;
      const bottomActions = document.getElementById('modal-bottom-actions');
      if (bottomActions) bottomActions.classList.add('hidden');

      // Configurar el modo de evento (preseleccionar según pestaña activa)
      const defaultAnniversary = (activeView === 'summary' || activeView === 'birthdays') && notesEventsActiveSubTab === 'events' && birthdayFilterTab === 'anniversaries';
      if (document.getElementById('is-note-checkbox')) document.getElementById('is-note-checkbox').checked = false;
      document.getElementById('is-birthday-checkbox').checked = !defaultAnniversary;
      document.getElementById('is-anniversary-checkbox').checked = defaultAnniversary;
      document.getElementById('modal-title-text').textContent = defaultAnniversary ? "Nuevo Aniversario" : "Nota de Cumpleaños";
      document.getElementById('form-submit-label').textContent = defaultAnniversary ? "Guardar e Incluir Aniversario" : "Guardar e Incluir Cumpleaños";
      setEventFormMode(true);
      updateEventTypeVisualButtons(defaultAnniversary ? 'anniversary' : 'birthday');
      toggleSpecialTypeInput(defaultAnniversary ? 'anniversary' : 'birthday');
      clearBirthdayDuplicateError();

      const dStr = String(selectedDate.getDate()).padStart(2, '0');
      const mStr = String(selectedDate.getMonth() + 1).padStart(2, '0');
      if (!defaultAnniversary) {
        document.getElementById('new-note-birthdate').value = `${dStr}/${mStr}/2000`;
      } else {
        document.getElementById('new-note-anniversary-date').value = `${dStr}/${mStr}/${selectedDate.getFullYear()}`;
      }
    }

    function showTitleSuggestions(query) {
      const container = document.getElementById('title-suggestions-container');
      if (!container) return;

      const isShift = document.getElementById('is-shift-checkbox').checked;
      const isBirthday = document.getElementById('is-birthday-checkbox').checked;

      if (isBirthday) {
        hideTitleSuggestions();
        return;
      }

      const suggestionsMap = new Map();
      Object.keys(dayDataMap).forEach(key => {
        const notesArr = dayDataMap[key];
        if (Array.isArray(notesArr)) {
          notesArr.forEach(note => {
            const title = (note.title || note.text || '').trim();
            if (!title) return;

            if (isShift && !note.isShift) return;
            if (!isShift && (note.isShift || note.isBirthday)) return;

            const lowerTitle = title.toLowerCase();
            if (!query || lowerTitle.includes(query)) {
              if (!suggestionsMap.has(lowerTitle)) {
                suggestionsMap.set(lowerTitle, note);
              }
            }
          });
        }
      });

      const matches = Array.from(suggestionsMap.values());
      if (matches.length === 0) {
        hideTitleSuggestions();
        return;
      }

      container.innerHTML = '';
      matches.forEach(item => {
        const row = document.createElement('div');
        row.className = 'px-2.5 py-1.5 hover:bg-slate-800 rounded cursor-pointer flex items-center justify-between text-xs text-slate-200 transition-colors border-b border-slate-800/50 last:border-0';
        const displayTitle = item.title || item.text;
        
        row.innerHTML = `
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${safeColor(item.color, '#14B8A6')}"></span>
            <span class="font-bold">${escapeHtml(displayTitle)}</span>
          </div>
          <span class="text-[11px] text-slate-400 uppercase bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">${escapeHtml(item.abbrev || 'NOTA')}</span>
        `;

        row.onmousedown = (e) => {
          e.preventDefault();
          pasteSuggestedNoteTemplate(item);
          hideTitleSuggestions();
        };
        container.appendChild(row);
      });

      container.classList.remove('hidden');
    }

    function hideTitleSuggestions() {
      const container = document.getElementById('title-suggestions-container');
      if (container) container.classList.add('hidden');
    }

    function pasteSuggestedNoteTemplate(note) {
      document.getElementById('new-note-title').value = note.title || note.text || '';
      document.getElementById('new-note-textarea').value = '';
      document.getElementById('new-note-abbrev').value = note.abbrev || '';
      
      if (note.isShift) {
        document.getElementById('is-shift-checkbox').checked = true;
        toggleSpecialTypeInput('shift');
        selectShiftStatus(note.shiftStatus || 'regular');
        if (!note.shiftStatus || note.shiftStatus === 'regular') {
          document.getElementById('new-shift-type').value = note.shiftType || 'Mañana';
          document.getElementById('new-shift-start').value = note.shiftStart || '08:00';
          document.getElementById('new-shift-end').value = note.shiftEnd || '16:00';
          calculateShiftDuration();
        }
      } else if (note.isBirthday) {
        document.getElementById('is-birthday-checkbox').checked = true;
        toggleSpecialTypeInput('birthday');
      } else {
        toggleSpecialTypeInput('none');
      }

      selectNoteColor(note.color || '#14B8A6');
      checkAndApplyExistingTagLock((note.title || note.text || '').trim().toLowerCase());
    }

    function checkAndApplyExistingTagLock(titleLower) {
      if (!titleLower) {
        setLockExistingTagFields(false);
        return;
      }

      const isShift = document.getElementById('is-shift-checkbox').checked;
      const currentShiftType = document.getElementById('new-shift-type').value;

      let foundNote = null;
      Object.keys(dayDataMap).forEach(key => {
        const notesArr = dayDataMap[key];
        if (Array.isArray(notesArr) && !foundNote) {
          const match = notesArr.find(n => {
            const nameMatch = (n.title || n.text || '').trim().toLowerCase() === titleLower;
            if (!nameMatch) return false;
            if (isShift) {
              return n.isShift && n.shiftType === currentShiftType;
            }
            return !n.isShift;
          });
          if (match) foundNote = match;
        }
      });

      if (foundNote) {
        document.getElementById('new-note-abbrev').value = foundNote.abbrev || '';
        selectNoteColor(foundNote.color || '#14B8A6');
        setLockExistingTagFields(true);
      } else {
        setLockExistingTagFields(false);
      }
    }

    function setLockExistingTagFields(lock) {
      const isBirthday = document.getElementById('is-birthday-checkbox').checked;
      const colorBtns = document.querySelectorAll('#general-color-wrapper .color-btn');
      colorBtns.forEach(btn => {
        btn.disabled = lock && !isBirthday;
        if (lock && !isBirthday) {
          btn.classList.add('opacity-40', 'cursor-not-allowed');
        } else {
          btn.classList.remove('opacity-40', 'cursor-not-allowed');
        }
      });

      const abbrevInput = document.getElementById('new-note-abbrev');
      const customColorInput = document.getElementById('custom-note-color');
      if (abbrevInput) {
        abbrevInput.disabled = lock || isBirthday;
        if (isBirthday) abbrevInput.value = 'CUMPL';
      }
      if (customColorInput) customColorInput.disabled = lock && !isBirthday;
    }

    function handleTitleInput(val) {
      const isBirthday = document.getElementById('is-birthday-checkbox').checked;
      
      if (isBirthday) {
        checkDuplicateBirthdayTitle(val);
        hideTitleSuggestions();
        setLockExistingTagFields(false);
        return;
      } else {
        clearBirthdayDuplicateError();
      }

      if (val.trim().length > 0) {
        showTitleSuggestions(val.trim().toLowerCase());
        checkAndApplyExistingTagLock(val.trim().toLowerCase());
      } else {
        showTitleSuggestions('');
        checkAndApplyExistingTagLock('');
      }
    }

    function handleTitleSuggestions() {
      const val = document.getElementById('new-note-title').value;
      showTitleSuggestions(val ? val.trim().toLowerCase() : '');
    }

    function checkDuplicateBirthdayTitle(val) {
      const isBirthday = document.getElementById('is-birthday-checkbox').checked;
      if (!isBirthday) {
        clearBirthdayDuplicateError();
        return false;
      }

      const titleLower = val.trim().toLowerCase();
      const editingId = document.getElementById('editing-note-id').value;
      const editingNote = editingId ? getNoteById(editingId) : null;
      const editingGroupId = editingNote?.repeatGroupId;
      const errorMsg = document.getElementById('bday-duplicate-error');
      const submitBtn = document.querySelector('#modal-view-form button[data-action="addNoteToCurrentDay"]');
      const inputEl = document.getElementById('new-note-title');

      if (!titleLower) {
        clearBirthdayDuplicateError();
        return false;
      }

      let exists = false;
      Object.keys(dayDataMap).forEach(key => {
        const notesArr = dayDataMap[key];
        if (Array.isArray(notesArr) && !exists) {
          const match = notesArr.find(n => {
            if (editingId && (n.id === editingId || n.birthdayOwnerId === editingId)) return false;
            if (editingGroupId && n.repeatGroupId === editingGroupId) return false;
            return n.isBirthday && (n.title || n.text || '').trim().toLowerCase() === titleLower;
          });
          if (match) exists = true;
        }
      });

      if (exists) {
        if (errorMsg) errorMsg.classList.remove('hidden');
        if (inputEl) inputEl.classList.add('border-red-500', 'ring-1', 'ring-red-500');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.classList.add('opacity-50', 'cursor-not-allowed');
        }
        return true;
      } else {
        clearBirthdayDuplicateError();
        return false;
      }
    }

    function clearBirthdayDuplicateError() {
      const errorMsg = document.getElementById('bday-duplicate-error');
      const submitBtn = document.querySelector('#modal-view-form button[data-action="addNoteToCurrentDay"]');
      const inputEl = document.getElementById('new-note-title');

      if (errorMsg) errorMsg.classList.add('hidden');
      if (inputEl) inputEl.classList.remove('border-red-500', 'ring-1', 'ring-red-500');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove('opacity-50', 'cursor-not-allowed');
      }
    }

    function setEventFormMode(isEvent) {
      document.getElementById('is-event-form').value = String(isEvent);
      document.getElementById('note-description-container').classList.toggle('hidden', isEvent);
      const isShift = document.getElementById('is-shift-checkbox')?.checked;
      const eventTypeOptions = document.getElementById('event-type-options');
      if (eventTypeOptions) {
        eventTypeOptions.classList.toggle('hidden', !!isShift);
        eventTypeOptions.classList.toggle('flex', !isShift);
      }
    }

    function toggleSpecialTypeInput(type) {
      const shiftContainer = document.getElementById('shift-details-container');
      const noteTimeContainer = document.getElementById('note-time-container');
      const bdayContainer = document.getElementById('birthday-date-container');
      const anniversaryContainer = document.getElementById('anniversary-date-container');
      const isBirthday = type === 'birthday';
      const isAnniversary = type === 'anniversary';
      const isFixedAbbrev = isBirthday || isAnniversary;
      if (noteTimeContainer) noteTimeContainer.classList.toggle('hidden', type !== 'none' || isEventFormActive());
      const repeatWrap = document.getElementById('note-repeat-wrapper');
      if (repeatWrap) repeatWrap.classList.toggle('hidden', type !== 'none');
      const titleLabel = document.getElementById('new-note-title-label');
      const abbrevLabel = document.getElementById('new-note-abbrev-label');
      const abbrevInput = document.getElementById('new-note-abbrev');

      if (titleLabel) titleLabel.textContent = isEventFormActive() ? 'Nombre:' : 'Título de la nota:';
      if (abbrevLabel) abbrevLabel.textContent = isFixedAbbrev ? 'Abreviatura fija:' : 'Abreviatura (Auto si está vacía):';
      if (abbrevInput) {
        abbrevInput.disabled = isFixedAbbrev;
        if (isBirthday) {
          abbrevInput.value = 'CUMPL';
        } else if (isAnniversary) {
          abbrevInput.value = 'ANIV';
        } else if (type === 'shift' || type === 'none') {
          if (['CUMPL', 'ANIV'].includes(abbrevInput.value)) {
            abbrevInput.value = '';
          }
        }
      }

      if (type === 'shift') {
        shiftContainer.classList.remove('hidden');
        shiftContainer.classList.add('flex');
        bdayContainer.classList.add('hidden');
        bdayContainer.classList.remove('flex');
        anniversaryContainer.classList.add('hidden');
      } else if (type === 'birthday') {
        bdayContainer.classList.remove('hidden');
        bdayContainer.classList.add('flex');
        shiftContainer.classList.add('hidden');
        shiftContainer.classList.remove('flex');
        anniversaryContainer.classList.add('hidden');
      } else if (type === 'anniversary') {
        bdayContainer.classList.add('hidden');
        bdayContainer.classList.remove('flex');
        shiftContainer.classList.add('hidden');
        shiftContainer.classList.remove('flex');
        anniversaryContainer.classList.remove('hidden');
      } else {
        shiftContainer.classList.add('hidden');
        shiftContainer.classList.remove('flex');
        bdayContainer.classList.add('hidden');
        bdayContainer.classList.remove('flex');
        anniversaryContainer.classList.add('hidden');
      }
    }

    function isEventFormActive() {
      return document.getElementById('is-event-form').value === 'true';
    }

    function selectFormEventType(type) {
      const isNoteRadio = document.getElementById('is-note-checkbox');
      const isBdayRadio = document.getElementById('is-birthday-checkbox');
      const isAnivRadio = document.getElementById('is-anniversary-checkbox');

      if (isNoteRadio) isNoteRadio.checked = (type === 'note');
      if (isBdayRadio) isBdayRadio.checked = (type === 'birthday');
      if (isAnivRadio) isAnivRadio.checked = (type === 'anniversary');

      updateEventTypeVisualButtons(type);
      handleEventTypeChange();
    }

    function updateEventTypeVisualButtons(type) {
      const btnNote = document.getElementById('event-type-btn-note');
      const btnBday = document.getElementById('event-type-btn-birthday');
      const btnAniv = document.getElementById('event-type-btn-anniversary');

      const isNote = type === 'note';
      const isBday = type === 'birthday';
      const isAniv = type === 'anniversary';

      if (btnNote) {
        btnNote.className = `py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 transition-all active:scale-95 ${isNote ? 'bg-teal-500/20 border-teal-400 text-teal-300 font-bold shadow-sm ring-1 ring-teal-400/50' : 'bg-slate-900 border-slate-700/80 text-slate-400 font-medium hover:bg-slate-800 hover:text-slate-200'}`;
      }

      if (btnBday) {
        btnBday.className = `py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 transition-all active:scale-95 ${isBday ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold shadow-sm ring-1 ring-amber-400/50' : 'bg-slate-900 border-slate-700/80 text-slate-400 font-medium hover:bg-slate-800 hover:text-slate-200'}`;
      }

      if (btnAniv) {
        btnAniv.className = `py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 transition-all active:scale-95 ${isAniv ? 'bg-rose-500/20 border-rose-400 text-rose-300 font-bold shadow-sm ring-1 ring-rose-400/50' : 'bg-slate-900 border-slate-700/80 text-slate-400 font-medium hover:bg-slate-800 hover:text-slate-200'}`;
      }
    }

    function handleEventTypeChange() {
      const isNote = document.getElementById('is-note-checkbox')?.checked;
      const isBirthday = document.getElementById('is-birthday-checkbox').checked;
      const isAnniversary = document.getElementById('is-anniversary-checkbox').checked;
      updateEventTypeVisualButtons(isNote ? 'note' : (isBirthday ? 'birthday' : (isAnniversary ? 'anniversary' : 'note')));
      const isShift = document.getElementById('is-shift-checkbox').checked;
      const abbrevInput = document.getElementById('new-note-abbrev');
      const isEditing = !!document.getElementById('editing-note-id').value;

      setLockExistingTagFields(false);
      if (isNote) {
        document.getElementById('is-event-form').value = 'false';
        document.getElementById('modal-title-text').textContent = isEditing ? "Editar Nota" : "Nueva Nota";
        document.getElementById('form-submit-label').textContent = isEditing ? "Guardar Nota" : "Guardar e Incluir Nota";
        document.getElementById('note-description-container').classList.remove('hidden');
        document.getElementById('note-time-container').classList.remove('hidden');
        
        if (['CUMPL', 'ANIV'].includes(abbrevInput.value)) {
          abbrevInput.value = '';
        }
        toggleSpecialTypeInput('none');
        clearBirthdayDuplicateError();
        return;
      }

      // Modo Cumpleaños o Aniversario
      document.getElementById('is-event-form').value = 'true';
      document.getElementById('note-description-container').classList.add('hidden');
      document.getElementById('note-time-container').classList.add('hidden');

      if (isBirthday) {
        document.getElementById('modal-title-text').textContent = isEditing ? "Editar Cumpleaños" : "Nota de Cumpleaños";
        document.getElementById('form-submit-label').textContent = isEditing ? "Guardar Cumpleaños" : "Guardar e Incluir Cumpleaños";
        const birthInput = document.getElementById('new-note-birthdate');
        if (birthInput && (!birthInput.value || !isEditing)) {
          const dStr = String(selectedDate.getDate()).padStart(2, '0');
          const mStr = String(selectedDate.getMonth() + 1).padStart(2, '0');
          birthInput.value = `${dStr}/${mStr}/2000`;
        }
      } else if (isAnniversary) {
        document.getElementById('modal-title-text').textContent = isEditing ? "Editar Aniversario" : "Nuevo Aniversario";
        document.getElementById('form-submit-label').textContent = isEditing ? "Guardar Aniversario" : "Guardar e Incluir Aniversario";
        const annivInput = document.getElementById('new-note-anniversary-date');
        if (annivInput && (!annivInput.value || !isEditing)) {
          const dStr = String(selectedDate.getDate()).padStart(2, '0');
          const mStr = String(selectedDate.getMonth() + 1).padStart(2, '0');
          annivInput.value = `${dStr}/${mStr}/${selectedDate.getFullYear()}`;
        }
      }

      if (!isBirthday && !isAnniversary && ['CUMPL', 'ANIV'].includes(abbrevInput.value)) {
        abbrevInput.value = '';
      }
      toggleSpecialTypeInput(isShift ? 'shift' : (isBirthday ? 'birthday' : (isAnniversary ? 'anniversary' : 'none')));
      if (!isBirthday) clearBirthdayDuplicateError();
    }

    function calculateShiftDuration() {
      const startVal = document.getElementById('new-shift-start').value;
      const endVal = document.getElementById('new-shift-end').value;
      const hoursInput = document.getElementById('new-note-hours');
      const minsInput = document.getElementById('new-note-mins');
      
      if (!startVal || !endVal) {
        if (hoursInput) hoursInput.value = 0;
        if (minsInput) minsInput.value = 0;
        return;
      }

      const sParts = startVal.split(':').map(Number);
      const eParts = endVal.split(':').map(Number);
      if (sParts.length < 2 || eParts.length < 2 || isNaN(sParts[0]) || isNaN(eParts[0]) || isNaN(sParts[1]) || isNaN(eParts[1])) {
        if (hoursInput) hoursInput.value = 0;
        if (minsInput) minsInput.value = 0;
        return;
      }

      let startMins = sParts[0] * 60 + sParts[1];
      let endMins = eParts[0] * 60 + eParts[1];

      if (endMins < startMins) {
        endMins += 24 * 60;
      }

      // Si las horas son exactamente iguales, se asume un turno completo de 24 horas (1440 mins)
      const diffMins = (endMins === startMins && startVal !== "") ? 24 * 60 : (endMins - startMins);
      if (hoursInput) hoursInput.value = Math.floor(diffMins / 60);
      if (minsInput) minsInput.value = diffMins % 60;
    }

    function isVisibleModalNoteItem(n) {
      return !!(n &&
        !n.isHiddenCounter &&
        !String(n.id || '').startsWith('bday_cnt_') &&
        (!n.birthdayOwnerId || n.isBirthday || n.isEvent || (Array.isArray(n.eventTypes) && n.eventTypes.includes('anniversary'))) &&
        (isCalendarNote(n) || n.isDayMarker || n.isDayOff || DAY_MARKER_TYPES[n.markerType] || (n.isShift && DAY_MARKER_TYPES[n.shiftStatus])));
    }

    function applyDayNotesOrderFromIds(orderedIds) {
      if (!Array.isArray(orderedIds) || orderedIds.length < 2) return;
      const dateKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const arr = Array.isArray(dayDataMap[dateKey]) ? [...dayDataMap[dateKey]] : [];
      const visIndices = [];
      const visMap = new Map();
      arr.forEach((n, idx) => {
        if (isVisibleModalNoteItem(n)) {
          visIndices.push(idx);
          visMap.set(n.id, n);
        }
      });
      if (visIndices.length < 2) return;
      const reordered = [];
      orderedIds.forEach(id => {
        if (visMap.has(id)) {
          reordered.push(visMap.get(id));
          visMap.delete(id);
        }
      });
      visMap.forEach(n => reordered.push(n));
      visIndices.forEach((idx, i) => { arr[idx] = reordered[i]; });
      dayDataMap[dateKey] = arr;
      if (!saveToLocalStorage()) return;
      currentModalNotes = JSON.parse(JSON.stringify(dayDataMap[dateKey]));
      renderAll();
    }

    function initDayNoteTouchDrag(container) {
      if (!container || container._touchDragBound) return;
      container._touchDragBound = true;
      container._suppressClickUntil = 0;
      let dragItem = null;
      let moved = false;

      container.addEventListener('click', ev => {
        if (Date.now() < (container._suppressClickUntil || 0)) {
          ev.stopPropagation();
          ev.preventDefault();
        }
      }, true);

      const getClientY = ev => (ev.touches && ev.touches[0] ? ev.touches[0].clientY : ev.clientY);

      const onStart = ev => {
        const handle = ev.target && ev.target.closest ? ev.target.closest('[data-note-drag-handle]') : null;
        if (!handle) return;
        const row = handle.closest('.day-note-sortable-item');
        if (!row) return;
        dragItem = row;
        moved = false;
        dragItem.classList.add('ring-2', 'ring-teal-400', 'bg-slate-800', 'opacity-90', 'scale-[1.02]');
        try { if (navigator.vibrate) navigator.vibrate(15); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      };

      const onMove = ev => {
        if (!dragItem) return;
        if (ev.cancelable) ev.preventDefault();
        const y = getClientY(ev);
        const rows = Array.from(container.querySelectorAll('.day-note-sortable-item'));
        for (const row of rows) {
          if (row === dragItem) continue;
          const rect = row.getBoundingClientRect();
          const mid = rect.top + rect.height / 2;
          if (y < mid && dragItem.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_PRECEDING) {
            container.insertBefore(dragItem, row);
            moved = true;
            break;
          } else if (y > mid && dragItem.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING) {
            container.insertBefore(dragItem, row.nextSibling);
            moved = true;
            break;
          }
        }
      };

      const onEnd = () => {
        if (!dragItem) return;
        dragItem.classList.remove('ring-2', 'ring-teal-400', 'bg-slate-800', 'opacity-90', 'scale-[1.02]');
        dragItem = null;
        if (moved) {
          container._suppressClickUntil = Date.now() + 350;
          const orderedIds = Array.from(container.querySelectorAll('.day-note-sortable-item'))
            .map(el => el.getAttribute('data-note-id'))
            .filter(Boolean);
          applyDayNotesOrderFromIds(orderedIds);
        }
      };

      container.addEventListener('touchstart', onStart, { passive: true });
      container.addEventListener('touchmove', onMove, { passive: false });
      container.addEventListener('touchend', onEnd);
      container.addEventListener('touchcancel', onEnd);
      container.addEventListener('mousedown', onStart);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onEnd);
    }

    function renderModalNotesList() {
      const container = document.getElementById('modal-notes-list');
      if (!container) return;
      container.innerHTML = '';

      const visibleNotes = currentModalNotes.filter(n =>
        n &&
        !n.isHiddenCounter &&
        !String(n.id || '').startsWith('bday_cnt_') &&
        (!n.birthdayOwnerId || n.isBirthday || n.isEvent || (Array.isArray(n.eventTypes) && n.eventTypes.includes('anniversary'))) &&
        (isCalendarNote(n) || n.isDayMarker || n.isDayOff || DAY_MARKER_TYPES[n.markerType] || (n.isShift && DAY_MARKER_TYPES[n.shiftStatus]))
      );
      const selectedDateKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const scheduledDoses = getDosesForMedDate(selectedDateKey, true, true);
      const scheduledControls = getHealthControlsForDate(selectedDateKey, true);
      const scheduledVehicles = (typeof getVehicleEventsForDate === 'function') ? getVehicleEventsForDate(selectedDateKey) : [];
      const dayHoliday = getHolidayForDateKey(selectedDateKey);
      updatePasteNoteButton();

      if (dayHoliday) {
        const countryMeta = getActiveCountryMeta();
        const holidayItem = document.createElement('div');
        holidayItem.className = 'bg-rose-950/35 p-2.5 rounded-lg border border-rose-500/50 hover:border-rose-400 flex items-center justify-between gap-2 shadow-sm cursor-pointer transition-colors';
        holidayItem.setAttribute('role', 'button');
        holidayItem.setAttribute('tabindex', '0');
        const openHolidayPreview = () => showAssignedNotePreview({
          title: dayHoliday.name,
          text: dayHoliday.name,
          assignedDate: selectedDateKey,
          previewType: `Feriado en ${countryMeta.flag} ${countryMeta.name}`,
          description: `${dayHoliday.type || 'Feriado Nacional'}${dayHoliday.irrenunciable ? ' · Feriado Irrenunciable' : ''}. Actualizado automáticamente según el país de ejecución (${countryMeta.name}).`,
          color: '#E11D48'
        });
        window.otSetClick(holidayItem, openHolidayPreview);
        holidayItem.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openHolidayPreview();
          }
        };
        holidayItem.innerHTML = `
          <div class="flex items-center gap-2.5 flex-1 min-w-0">
            <span class="w-3 h-3 rounded-full shrink-0 bg-rose-500"></span>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-xs text-rose-100 truncate">${escapeHtml(dayHoliday.name)}</span>
                <span class="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 border border-rose-500/40 flex items-center gap-1">
                  <span>${escapeHtml(countryMeta.flag)}</span> FERIADO
                </span>
                ${dayHoliday.irrenunciable ? `<span class="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-rose-600 text-white">IRRENUNCIABLE</span>` : ''}
              </div>
              <span class="text-[11px] text-rose-300/90 font-semibold mt-0.5">
                Feriado oficial de ${escapeHtml(countryMeta.name)}
              </span>
            </div>
          </div>
          <button type="button" data-stop-prop="1" data-action="openHolidaysFromDay" class="shrink-0 px-2 py-1 rounded-lg bg-rose-900/50 hover:bg-rose-800/60 text-rose-200 border border-rose-500/40 text-[11px] font-bold transition-colors">
            Ver todos
          </button>
        `;
        container.appendChild(holidayItem);
      }

      if (visibleNotes.length === 0 && scheduledDoses.length === 0 && scheduledControls.length === 0 && scheduledVehicles.length === 0 && !dayHoliday) {
        container.innerHTML = `
          <div class="text-center py-6 text-slate-400 text-xs italic bg-slate-900/50 rounded-lg border border-slate-800">
            ${getDayMarker(currentModalNotes) ? `Este día está marcado como ${escapeHtml((getDayMarker(currentModalNotes).title || DAY_MARKER_TYPES[getDayMarkerType(getDayMarker(currentModalNotes))].title).toLowerCase())}.` : 'No hay notas asignadas para este día.'}
          </div>
        `;
        return;
      }

      if (visibleNotes.length >= 2) {
        const dragHint = document.createElement('p');
        dragHint.className = 'text-[11px] text-slate-400 px-1 flex items-center gap-1.5';
        dragHint.innerHTML = '<span>⠿</span><span>Mantén y arrastra con el dedo para ordenar las notas del día</span>';
        container.appendChild(dragHint);
      }

      visibleNotes.forEach(note => {
        const item = document.createElement('div');
        item.className = 'day-note-sortable-item bg-slate-900 p-2.5 rounded-lg border border-slate-700/80 flex items-center justify-between gap-2 shadow-sm cursor-pointer hover:border-teal-500/60 transition-all';
        item.setAttribute('data-note-id', note.id || '');
        item.setAttribute('role', 'button');
        item.setAttribute('tabindex', '0');
        item.setAttribute('aria-label', `Vista previa de ${note.title || note.text || 'nota'}`);
        window.otSetClick(item, () => showAssignedNotePreview(note.id));
        item.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            showAssignedNotePreview(note.id);
          }
        };

        const labelText = note.abbrev ? note.abbrev : generateSmartAbbrev(note.title || note.text);

        let typeBadgeHTML = '';
        if (note.isBirthday || note.isEvent || (Array.isArray(note.eventTypes) && note.eventTypes.length > 0)) {
          typeBadgeHTML = `<span class="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1"><i class="fa-solid ${note.isBirthday ? 'fa-cake-candles' : 'fa-calendar-day'} text-[11px]"></i> EVENTO</span>`;
        } else if (note.isShift) {
          const dProf = window.getShiftProfileBadgeInfo(note.shiftProfileId);
          const ownerHtml = (dProf && dProf.totalProfiles >= 2)
            ? `<span class="text-[11px] font-extrabold px-1.5 py-0.5 rounded flex items-center gap-1 border" style="background-color:rgba(15,23,42,0.9);color:${dProf.color};border-color:${dProf.color}66;">${dProf.isCloudShared ? '☁ ' : ''}${escapeHtml(dProf.name)}</span>`
            : '';
          typeBadgeHTML = `<span class="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center gap-1"><i class="fa-solid fa-user-doctor text-[11px]"></i> TURNO</span>${ownerHtml}`;
        } else {
          typeBadgeHTML = `<span class="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/40 flex items-center gap-1"><i class="fa-solid fa-note-sticky text-[11px]"></i> NOTA</span>`;
        }

        const editableNote = (note.birthdayOwnerId && getNoteById(note.birthdayOwnerId)) || note;
        const safeNoteJSON = escapeHtml(JSON.stringify(editableNote));

        item.innerHTML = `
          <div class="flex items-center gap-2 flex-1 min-w-0">
            ${visibleNotes.length >= 2 ? `<span data-note-drag-handle="1" data-stop-prop="1" data-action="noop" title="Arrastra para ordenar" aria-label="Arrastrar para ordenar" style="touch-action:none;" class="px-1.5 py-2 -ml-1 text-slate-400 hover:text-teal-300 cursor-grab active:cursor-grabbing select-none text-sm leading-none shrink-0">⠿</span>` : ''}
            <span class="w-3 h-3 rounded-full shrink-0" style="background-color: ${safeColor(note.color, '#14B8A6')}"></span>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-xs text-slate-100 truncate">${escapeHtml(note.title || note.text)}</span>
                <span class="text-[11px] font-extrabold px-1.5 py-0.5 rounded uppercase bg-slate-800 text-slate-300 border border-slate-700">${escapeHtml(labelText)}</span>
                ${typeBadgeHTML}
                ${note.repeat && note.repeat !== 'none' ? `<i class="fa-solid fa-arrows-rotate text-[11px] text-teal-400" title="Repetición activa"></i>` : ''}
              </div>
              ${note.noteTime ? `<span class="text-[11px] text-teal-300 font-semibold mt-0.5"><i class="fa-regular fa-clock text-[11px] mr-1"></i>${escapeHtml(formatTime(note.noteTime))}</span>` : ''}
              ${note.description ? `<p class="text-[11px] text-slate-400 truncate mt-0.5">${escapeHtml(note.description)}</p>` : ''}
              ${note.isShift ? `<span class="text-[11px] text-purple-400 font-semibold mt-0.5"><i class="fa-solid ${note.shiftStatus ? 'fa-tag' : 'fa-clock'} text-[11px] mr-1"></i>${escapeHtml(note.shiftType || 'Turno')}${note.shiftStatus ? '' : `: ${escapeHtml(formatTime(note.shiftStart))} - ${escapeHtml(formatTime(note.shiftEnd))}`}</span>` : ''}
            </div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-note-data="${safeNoteJSON}" data-stop-prop="1" data-action="showCreateFromNoteData" class="p-1.5 text-slate-400 hover:text-teal-400 hover:bg-slate-800 rounded transition-colors">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button type="button" data-stop-prop="1" data-action="deleteNoteFromModal" data-arg="${escapeHtml(note.id)}" class="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded transition-colors">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        `;
        container.appendChild(item);
      });

      initDayNoteTouchDrag(container);

      scheduledDoses.forEach(({ med, time, doseId, isBaby, rawDoseId, babyId }) => {
        let isTaken = false;
        if (isBaby) {
          const bt = getBabyTrackerDataSafe();
          if (bt && Array.isArray(bt.babies)) {
            const b = bt.babies.find(item => item.id === babyId);
            if (b && b.health && b.health.medLogs) {
              isTaken = !!b.health.medLogs[`${selectedDateKey}_${rawDoseId}`];
            }
          }
        } else {
          isTaken = !!medLogs[`${selectedDateKey}_${doseId}`];
        }

        const item = document.createElement('div');
        item.className = `bg-slate-900 p-2.5 rounded-lg border ${isBaby ? 'border-sky-800/60 hover:border-sky-500/70' : 'border-blue-800/60 hover:border-blue-500/70'} flex items-center justify-between gap-2 shadow-sm cursor-pointer transition-colors`;
        item.setAttribute('role', 'button');
        item.setAttribute('tabindex', '0');
        item.setAttribute('aria-label', `Vista previa del medicamento ${med.name}`);
        const showMedicationPreview = () => showAssignedNotePreview({
          title: med.name,
          text: med.name,
          noteTime: time,
          assignedDate: selectedDateKey,
          previewType: isBaby ? 'Medicamento de Bebé' : 'Medicamento',
          assignedMedication: med,
          medicationTaken: isTaken,
          color: isBaby ? '#0ea5e9' : '#3B82F6'
        });
        window.otSetClick(item, showMedicationPreview);
        item.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            showMedicationPreview();
          }
        };

        const baseDoseStr = med.doseVal ? `${med.doseVal} ${med.doseUnit || ''}`.trim() : (med.dose || '');
        const formText = med.formType ? ` · Frasco: ${med.formType}` : '';
        const takeCalc = (med.doseVal && med.doseUnit) ? formatMedicationDose(med) : '';
        const calcPart = (takeCalc && takeCalc !== baseDoseStr) ? ` · Toma: ${takeCalc}` : '';
        const doseDetails = `${baseDoseStr}${formText}${calcPart}`;
        const freqText = med.frequency ? ` · cada ${med.frequency}h` : '';

        item.innerHTML = `
          <div class="flex items-center gap-2.5 flex-1 min-w-0">
            <span class="w-3 h-3 rounded-full shrink-0 ${isBaby ? 'bg-sky-400' : 'bg-blue-500'}"></span>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-xs text-slate-100 truncate">${escapeHtml(med.name)}</span>
                <span class="text-[11px] font-extrabold px-1.5 py-0.5 rounded ${isBaby ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'} flex items-center gap-1">
                  <i class="fa-solid fa-pills text-[11px]"></i> ${isBaby ? 'BEBÉ TOMA' : 'MEDICAMENTO'}
                </span>
              </div>
              <span class="text-[11px] ${isBaby ? 'text-sky-200' : 'text-blue-200'} font-semibold mt-0.5 flex items-center gap-1">
                <i class="fa-regular fa-clock text-[11px]"></i> ${escapeHtml(formatTime(time))}
                ${doseDetails ? `<span class="text-slate-400 font-normal">(${escapeHtml(doseDetails)}${escapeHtml(freqText)})</span>` : ''}
              </span>
              ${med.notes ? `<p class="text-[11px] text-slate-400 truncate mt-0.5">${escapeHtml(med.notes)}</p>` : ''}
            </div>
          </div>
          <button type="button" data-stop-prop="1" data-action="toggleDoseLog" data-args="${escapeHtml(JSON.stringify([selectedDateKey, doseId]))}" class="shrink-0 px-2.5 py-1.5 rounded-lg border font-bold text-[11px] flex items-center gap-1.5 transition-all shadow-sm active:scale-95 ${isTaken ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' : 'bg-blue-600 hover:bg-blue-500 text-white border-transparent'}">
            <i class="fa-solid ${isTaken ? 'fa-circle-check text-emerald-400' : 'fa-circle text-white'}"></i>
            <span>${isTaken ? 'Tomada' : 'Dar Toma'}</span>
          </button>
        `;
        container.appendChild(item);
      });

      scheduledControls.forEach(control => {
        const item = document.createElement('div');
        item.className = `bg-slate-900 p-2.5 rounded-lg border ${control.isBaby ? 'border-purple-800/60 hover:border-purple-500/70' : 'border-indigo-800/60 hover:border-indigo-500/70'} flex items-center justify-between gap-2 shadow-sm cursor-pointer transition-colors`;
        item.setAttribute('role', 'button');
        item.setAttribute('tabindex', '0');
        item.setAttribute('aria-label', `Vista previa del control de salud de ${control.person || control.name}`);
        const showControlPreview = () => showAssignedNotePreview({
          title: control.person || control.name,
          text: control.person || control.name,
          noteTime: control.time,
          assignedDate: control.date,
          description: control.notes,
          previewType: control.isBaby ? 'Control de Bebé' : 'Control de salud',
          assignedHealthControl: control,
          color: control.isBaby ? '#a855f7' : '#6366F1'
        });
        window.otSetClick(item, showControlPreview);
        item.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            showControlPreview();
          }
        };

        const isAttended = control.attended === true;
        const typeLabel = control.customType || (control.type ? formatHealthControlTypes(control) : 'Control');

        item.innerHTML = `
          <div class="flex items-center gap-2.5 flex-1 min-w-0">
            <span class="w-3 h-3 rounded-full shrink-0 ${control.isBaby ? 'bg-purple-400' : 'bg-indigo-500'}"></span>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-xs text-slate-100 truncate">${escapeHtml(control.person || control.name)}</span>
                <span class="text-[11px] font-extrabold px-1.5 py-0.5 rounded ${control.isBaby ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'} flex items-center gap-1">
                  <i class="fa-solid fa-house-medical text-[11px]"></i> ${escapeHtml(typeLabel)}
                </span>
              </div>
              <span class="text-[11px] ${control.isBaby ? 'text-purple-200' : 'text-indigo-200'} font-semibold mt-0.5">
                <i class="fa-regular fa-clock text-[11px] mr-1"></i>${escapeHtml(formatTime(control.time))}
              </span>
              ${control.location ? `<p class="text-[11px] text-slate-400 truncate mt-0.5"><i class="fa-solid fa-location-dot mr-1"></i>${escapeHtml(control.location)}</p>` : ''}
              ${control.notes ? `<p class="text-[11px] text-slate-400 truncate mt-0.5">${escapeHtml(control.notes)}</p>` : ''}
            </div>
          </div>
          <button type="button" data-stop-prop="1" data-action="toggleHealthControlAttended" data-args="${escapeHtml(JSON.stringify([control.id, !!control.isBaby, control.babyId || null]))}" class="shrink-0 px-2.5 py-1.5 rounded-lg border font-bold text-[11px] flex items-center gap-1.5 transition-all shadow-sm active:scale-95 ${isAttended ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' : 'bg-indigo-600 hover:bg-indigo-500 text-white border-transparent'}">
            <i class="fa-solid ${isAttended ? 'fa-circle-check text-emerald-400' : 'fa-circle text-white'}"></i>
            <span>${isAttended ? 'Realizado' : 'Marcar'}</span>
          </button>
        `;
        container.appendChild(item);
      });

      scheduledVehicles.forEach(veh => {
        const item = document.createElement('div');
        item.className = 'bg-slate-900 p-2.5 rounded-lg border border-sky-800/60 hover:border-sky-500/70 flex items-center justify-between gap-2 shadow-sm cursor-pointer transition-colors';
        item.setAttribute('role', 'button');
        item.setAttribute('tabindex', '0');
        item.setAttribute('aria-label', `Vehículo ${veh.vehicleName}: ${veh.label}`);
        const openVehEdit = () => {
          closeDayDetailModal();
          if (typeof openVehicleModal === 'function') openVehicleModal(veh.vehicleId);
        };
        window.otSetClick(item, openVehEdit);
        item.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openVehEdit();
          }
        };
        item.innerHTML = `
          <div class="flex items-center gap-2.5 flex-1 min-w-0">
            <span class="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sm shrink-0">🚗</span>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-xs text-slate-100 truncate">${escapeHtml(veh.label)}</span>
                <span class="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40">VEHÍCULO</span>
              </div>
              <span class="text-[11px] text-sky-200 font-semibold mt-0.5 truncate">${escapeHtml(veh.vehicleName)}${veh.plate ? ` · ${escapeHtml(veh.plate)}` : ''}</span>
            </div>
          </div>
          <button type="button" data-stop-prop="1" data-action="renewVehAndRefreshDay" data-args="${escapeHtml(JSON.stringify([veh.vehicleId, veh.field]))}" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/40 font-bold text-[11px] transition-all active:scale-95">✓ +1 año</button>
        `;
        container.appendChild(item);
      });
    }

    function addNoteToCurrentDay() {
      const titleInput = document.getElementById('new-note-title').value.trim();
      const descInput = document.getElementById('new-note-textarea').value.trim();
      const abbrevInput = document.getElementById('new-note-abbrev').value.trim().toUpperCase();
      const editingId = document.getElementById('editing-note-id').value;

      const isShift = document.getElementById('is-shift-checkbox').checked;
      const isNote = document.getElementById('is-note-checkbox')?.checked;
      const isBirthday = !isNote && document.getElementById('is-birthday-checkbox').checked;
      const isAnniversary = !isNote && document.getElementById('is-anniversary-checkbox').checked;
      const isEventForm = !isNote && document.getElementById('is-event-form').value === 'true';
      const shiftStatus = isShift ? document.getElementById('new-shift-status').value : 'regular';
      const shiftStatusConfig = DAY_MARKER_TYPES[shiftStatus] || null;
      const shiftPermissionType = shiftStatus === 'specialPermission'
        ? document.getElementById('special-permission-kind').value
        : '';
      const permissionTitle = shiftPermissionType === 'vacation'
        ? 'Permiso vacacional'
        : (shiftPermissionType === 'administrative' ? 'Permiso administrativo' : '');
      const selectedShiftTypeRaw = document.getElementById('new-shift-type').value || 'Turno';
      const customShiftName = (document.getElementById('new-shift-custom-name')?.value || '').trim();
      const resolvedShiftType = (selectedShiftTypeRaw === 'Personalizado' && customShiftName) ? customShiftName : selectedShiftTypeRaw;
      const defaultShiftTitle = isShift ? resolvedShiftType : '';
      const noteTitle = shiftStatusConfig
        ? (shiftStatus === 'specialPermission' ? permissionTitle : shiftStatusConfig.title)
        : (titleInput || defaultShiftTitle);
      const eventTypes = [
        isBirthday ? 'birthday' : null,
        isAnniversary ? 'anniversary' : null
      ].filter(Boolean);

      if (!noteTitle) {
        showToast('Campo Requerido', 'Por favor ingresa un título para la nota.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }
      if (isEventForm && !isBirthday && !isAnniversary) {
        showToast('Tipo de evento requerido', 'Selecciona si el evento es un Cumpleaños o un Aniversario.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }
      if (shiftStatus === 'specialPermission' && !shiftPermissionType) {
        showToast('Tipo requerido', 'Selecciona si el permiso especial es vacacional o administrativo.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      if (isBirthday && checkDuplicateBirthdayTitle(noteTitle)) {
        return;
      }

      let shiftTargetDate = selectedDate;
      if (isShift) {
        const manualShiftDateVal = document.getElementById('new-shift-date')?.value.trim();
        if (manualShiftDateVal) {
          const parsedShift = parseBirthdayDateInput(manualShiftDateVal);
          if (!parsedShift) {
            showToast('Fecha no válida', 'Ingresa una fecha válida en formato DD/MM/AAAA o déjala vacía para usar el día seleccionado.', 'fa-triangle-exclamation', 'text-amber-400');
            return;
          }
          shiftTargetDate = parsedShift.date;
        }
      }

      let birthdayDate = null;
      let birthDateISO = null;
      let anniversaryDate = null;
      let anniversaryDateISO = null;
      if (isBirthday) {
        const parsedBirthDate = parseBirthdayDateInput(document.getElementById('new-note-birthdate').value);
        if (!document.getElementById('new-note-birthdate').value.trim()) {
          showToast('Fecha requerida', 'Ingresa la fecha en formato día/mes/año (DD/MM/AAAA).', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        if (!parsedBirthDate) {
          showToast('Fecha no válida', 'Usa una fecha válida en formato DD/MM/AAAA.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }

        birthdayDate = parsedBirthDate.date;
        birthDateISO = parsedBirthDate.iso;
        const today = new Date();
        const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
        if (birthDateISO > todayKey) {
          showToast('Fecha no válida', 'La fecha de nacimiento no puede estar en el futuro.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
      }

      if (isAnniversary) {
        const anniversaryInput = document.getElementById('new-note-anniversary-date');
        const parsedAnniversaryDate = parseBirthdayDateInput(anniversaryInput.value);
        if (!anniversaryInput.value.trim()) {
          showToast('Fecha requerida', 'Ingresa la fecha del aniversario en formato día/mes/año (DD/MM/AAAA).', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        if (!parsedAnniversaryDate) {
          showToast('Fecha no válida', 'Usa una fecha válida en formato DD/MM/AAAA.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }

        anniversaryDate = parsedAnniversaryDate.date;
        anniversaryDateISO = parsedAnniversaryDate.iso;
        const today = new Date();
        const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
        if (anniversaryDateISO > todayKey) {
          showToast('Fecha no válida', 'La fecha del aniversario no puede estar en el futuro.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
      }

      const repeatType = (!isShift && !isBirthday && !isAnniversary) ? (document.getElementById('new-note-repeat')?.value || 'none') : 'none';
      const statusDuration = shiftStatusConfig
        ? Math.max(1, Math.min(30, Number(document.getElementById('shift-status-duration').value) || 1))
        : 1;
      const existingNote = editingId ? getNoteById(editingId) : null;
      const needsRepeatGroup = statusDuration > 1 || repeatType !== 'none' || isBirthday || isAnniversary;
      const baseGroupId = needsRepeatGroup
        ? (existingNote && existingNote.repeatGroupId ? existingNote.repeatGroupId : generateId('group'))
        : '';
      const noteAbbrev = shiftStatus === 'specialPermission'
        ? (shiftPermissionType === 'vacation' ? 'VAC' : 'PER')
        : (shiftStatusConfig
          ? shiftStatusConfig.label
          : (isBirthday ? 'CUMPL' : (isAnniversary ? 'ANIV' : (abbrevInput || generateSmartAbbrev(noteTitle)))));

      // Si se está editando una nota que tenía repeticiones o grupo de cumpleaños, limpiar la serie anterior
      if (existingNote) {
        if (existingNote.repeatGroupId || existingNote.birthdayOwnerId || existingNote.isBirthday) {
          const groupId = existingNote.repeatGroupId;
          const ownerId = existingNote.birthdayOwnerId || existingNote.id;

          for (const k in dayDataMap) {
            if (Array.isArray(dayDataMap[k])) {
              dayDataMap[k] = dayDataMap[k].filter(n => {
                if (groupId && n.repeatGroupId === groupId) return false;
                if (ownerId && (n.birthdayOwnerId === ownerId || n.id === ownerId)) return false;
                if (existingNote.isBirthday && n.isBirthday && n.title === existingNote.title) return false;
                if ((existingNote.isEvent || existingNote.anniversaryDate) && (n.isEvent || n.anniversaryDate) && !n.isBirthday && (n.title === existingNote.title)) return false;
                return true;
              });
            }
          }
        } else {
          removeNoteById(editingId);
        }
      }

      const noteObj = {
        id: editingId || generateId('note'),
        repeatGroupId: baseGroupId,
        title: noteTitle,
        text: noteTitle,
        description: isEventForm ? (existingNote && existingNote.description || '') : descInput,
        noteTime: !isShift && !isBirthday && !isAnniversary && !isEventForm
          ? document.getElementById('new-note-time').value
          : '',
        abbrev: noteAbbrev,
        color: shiftStatus === 'specialPermission'
          ? (typeof window.getEffectiveShiftPresetColor === 'function' ? window.getEffectiveShiftPresetColor(shiftPermissionType === 'vacation' ? 'preset_vacation' : 'preset_admin', PERMISSION_TYPE_COLORS[shiftPermissionType]) : PERMISSION_TYPE_COLORS[shiftPermissionType])
          : selectedColor,
        isShift: isShift,
        isBirthday: isBirthday,
        isEvent: isEventForm,
        isFavorite: !!(existingNote && existingNote.isFavorite),
        eventTypes: eventTypes,
        repeat: repeatType,
        alarmEnabled: !!document.getElementById('new-note-alarm-enabled')?.checked,
        alarmTime: document.getElementById('new-note-alarm-time')?.value || '09:00'
      };

      if (isShift) {
        noteObj.shiftProfileId = document.getElementById('new-shift-profile-id')?.value
          || (existingNote && existingNote.shiftProfileId)
          || (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1');
        noteObj.shiftType = shiftStatus === 'specialPermission' ? noteTitle : (shiftStatusConfig ? shiftStatusConfig.title : resolvedShiftType);
        noteObj.shiftStart = shiftStatusConfig ? '' : document.getElementById('new-shift-start').value;
        noteObj.shiftEnd = shiftStatusConfig ? '' : document.getElementById('new-shift-end').value;
        noteObj.hours = shiftStatusConfig ? 0 : (parseInt(document.getElementById('new-note-hours').value) || 0);
        noteObj.mins = shiftStatusConfig ? 0 : (parseInt(document.getElementById('new-note-mins').value) || 0);
        if (shiftStatusConfig) noteObj.shiftStatus = shiftStatus;
        if (shiftStatus === 'specialPermission') noteObj.shiftPermissionType = shiftPermissionType;
        noteObj.isExtra = !!document.getElementById('new-shift-is-extra')?.checked;
      }

      if (isBirthday) {
        noteObj.birthDate = birthDateISO;
        noteObj.birthYear = String(birthdayDate.getFullYear());
        noteObj.birthTime = document.getElementById('new-note-birthtime').value;
        noteObj.selectedUnits = ['days', 'weeks', 'months'];

        noteObj.bdayColors = {
          anniversary: selectedColor,
          day: '#F59E0B',
          week: '#38BDF8',
          month: '#10B981'
        };
        noteObj.color = selectedColor;
      }

      if (isAnniversary) noteObj.anniversaryDate = anniversaryDateISO;

      if (isBirthday) selectedDate = birthdayDate;
      else if (isAnniversary) selectedDate = anniversaryDate;
      else if (isShift) selectedDate = shiftTargetDate;
      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());

      if (shiftStatusConfig) {
        for (let dayOffset = 0; dayOffset < statusDuration; dayOffset++) {
          const dayOffDate = createLocalDate(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
          dayOffDate.setDate(dayOffDate.getDate() + dayOffset);
          const dayKey = formatDateKey(dayOffDate.getFullYear(), dayOffDate.getMonth(), dayOffDate.getDate());
          if (!dayDataMap[dayKey]) dayDataMap[dayKey] = [];
          const dayOffNote = {
            ...noteObj,
            id: dayOffset === 0
              ? noteObj.id
              : generateId('note')
          };
          dayDataMap[dayKey].push(dayOffNote);
        }
      } else {
        if (!dayDataMap[key]) dayDataMap[key] = [];
        dayDataMap[key].push(noteObj);
      }

      if (isBirthday) {
        generateBirthdayEvents(selectedDate, noteObj);
      } else if (isAnniversary) {
        generateAnniversaryEvents(selectedDate, noteObj);
      } else if (repeatType !== 'none') {
        generateRecurringEvents(selectedDate, noteObj);
      }

      saveToLocalStorage();
      renderAll();
      closeDayDetailModal();
      showToast('Guardado Exitoso', 'El registro se guardó correctamente.', 'fa-circle-check', 'text-teal-400');
    }

    function getNoteById(id) {
      for (const k in dayDataMap) {
        const arr = dayDataMap[k];
        if (Array.isArray(arr)) {
          const match = arr.find(n => n.id === id);
          if (match) return match;
        }
      }
      return null;
    }

    function removeNoteById(id) {
      for (const k in dayDataMap) {
        if (Array.isArray(dayDataMap[k])) {
          dayDataMap[k] = dayDataMap[k].filter(n => n.id !== id);
        }
      }
    }

    function generateBirthdayEvents(birthDate, birthday) {
      const currentYear = new Date().getFullYear();
      const birthYear = birthDate.getFullYear();
      const month = birthDate.getMonth();
      const day = birthDate.getDate();

      for (let year = Math.max(currentYear - 1, birthYear + 1); year <= currentYear + 5; year++) {
        const eventDay = Math.min(day, new Date(year, month + 1, 0).getDate());
        const eventKey = formatDateKey(year, month, eventDay);
        if (!dayDataMap[eventKey]) dayDataMap[eventKey] = [];
        dayDataMap[eventKey].push({
          id: generateId('bday_event'),
          birthdayOwnerId: birthday.id,
          repeatGroupId: birthday.repeatGroupId || birthday.id,
          title: birthday.title || birthday.text,
          text: birthday.title || birthday.text,
          description: birthday.description || '',
          abbrev: 'CUMPL',
          color: getValidBirthdayColor(
            birthday.bdayColors && birthday.bdayColors.anniversary,
            birthday.color || '#EC4899'
          ),
          isBirthday: true,
          isEvent: true,
          isFavorite: !!birthday.isFavorite,
          eventTypes: birthday.eventTypes || ['birthday'],
          birthDate: birthday.birthDate,
          birthYear: birthday.birthYear,
          birthTime: birthday.birthTime || ''
        });
      }
    }
    function generateAnniversaryEvents(annivDate, anniversary) {
      const currentYear = new Date().getFullYear();
      const startYear = annivDate.getFullYear();
      const month = annivDate.getMonth();
      const day = annivDate.getDate();

      for (let year = Math.max(currentYear - 1, startYear + 1); year <= currentYear + 5; year++) {
        const eventDay = Math.min(day, new Date(year, month + 1, 0).getDate());
        const eventKey = formatDateKey(year, month, eventDay);
        if (!dayDataMap[eventKey]) dayDataMap[eventKey] = [];
        dayDataMap[eventKey].push({
          id: generateId('anniv_event'),
          birthdayOwnerId: anniversary.id,
          repeatGroupId: anniversary.repeatGroupId || anniversary.id,
          title: anniversary.title || anniversary.text,
          text: anniversary.title || anniversary.text,
          description: anniversary.description || '',
          abbrev: anniversary.abbrev || 'ANIV',
          color: anniversary.color || '#F59E0B',
          isBirthday: false,
          isEvent: true,
          eventTypes: ['anniversary'],
          anniversaryDate: anniversary.anniversaryDate || `${startYear}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
        });
      }
    }


    function generateRecurringEvents(startDate, baseNote) {
      const yearsLimit = 2;
      let curr = new Date(startDate.getTime());
      const originalDay = startDate.getDate();
      const originalMonth = startDate.getMonth();
      
      for (let i = 0; i < 300; i++) {
        if (baseNote.repeat === 'daily') {
          curr.setDate(curr.getDate() + 1);
        } else if (baseNote.repeat === 'weekly') {
          curr.setDate(curr.getDate() + 7);
        } else if (baseNote.repeat === 'biweekly') {
          curr.setDate(curr.getDate() + 14);
        } else if (baseNote.repeat === 'monthly') {
          curr.setDate(1);
          curr.setMonth(curr.getMonth() + 1);
          const lastDay = new Date(curr.getFullYear(), curr.getMonth() + 1, 0).getDate();
          curr.setDate(Math.min(originalDay, lastDay));
        } else if (baseNote.repeat === 'yearly') {
          curr.setDate(1);
          curr.setFullYear(curr.getFullYear() + 1);
          curr.setMonth(originalMonth);
          const lastDay = new Date(curr.getFullYear(), originalMonth + 1, 0).getDate();
          curr.setDate(Math.min(originalDay, lastDay));
        }

        if (curr.getFullYear() > startDate.getFullYear() + yearsLimit) break;

        const k = formatDateKey(curr.getFullYear(), curr.getMonth(), curr.getDate());
        if (!dayDataMap[k]) dayDataMap[k] = [];
        const clone = JSON.parse(JSON.stringify(baseNote));
        clone.id = generateId('note');
        dayDataMap[k].push(clone);
      }
    }

    function saveDayDetails() {
      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      dayDataMap[key] = currentModalNotes;
      saveToLocalStorage();
      renderAll();
      closeDayDetailModal();
      showToast('Cambios Guardados', 'Notas actualizadas para este día.', 'fa-circle-check', 'text-teal-400');
    }

    function countRepeatGroupOccurrences(groupId) {
      if (!groupId) return 0;
      let count = 0;
      Object.values(dayDataMap).forEach(notes => {
        if (!Array.isArray(notes)) return;
        notes.forEach(item => {
          if (item && item.repeatGroupId === groupId) count++;
        });
      });
      return count;
    }

    function isRepeatedNoteSeries(note) {
      if (!note) return false;
      if (note.repeat && note.repeat !== 'none') return true;
      if (note.isBirthday || note.birthdayOwnerId || note.isEvent || note.anniversaryDate) return true;
      if (Array.isArray(note.eventTypes) && note.eventTypes.length > 0) return true;
      if (note.repeatGroupId && countRepeatGroupOccurrences(note.repeatGroupId) > 1) return true;
      return false;
    }

    function deleteNoteFromModal(id) {
      const noteToDelete = getNoteById(id);
      if (!noteToDelete) return;

      noteIdPendingDelete = id;

      if (isRepeatedNoteSeries(noteToDelete)) {
        document.getElementById('delete-confirm-modal').classList.remove('hidden');
        document.getElementById('delete-confirm-modal').classList.add('flex');
      } else {
        confirmDeleteAction('single');
      }
    }

    function closeDeleteConfirmModal() {
      document.getElementById('delete-confirm-modal').classList.add('hidden');
      document.getElementById('delete-confirm-modal').classList.remove('flex');
      noteIdPendingDelete = null;
    }

    function confirmDeleteAction(mode) {
      if (!noteIdPendingDelete) return;

      const targetNote = getNoteById(noteIdPendingDelete);
      const currentKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());

      const undoSnapshot = [];
      if (mode === 'single' || !targetNote) {
        if (targetNote && targetNote.isShift && targetNote.id) {
          recordDeletedShiftIds([targetNote.id]);
        }
        if (dayDataMap[currentKey]) {
          const removed = dayDataMap[currentKey].filter(n => n.id === noteIdPendingDelete);
          if (removed.length) undoSnapshot.push({ key: currentKey, items: JSON.parse(JSON.stringify(removed)) });
          dayDataMap[currentKey] = dayDataMap[currentKey].filter(n => n.id !== noteIdPendingDelete);
        }
      } else if (mode === 'all') {
        const groupId = targetNote.repeatGroupId;
        const ownerId = targetNote.birthdayOwnerId || targetNote.id;
        const removedShiftIds = [];

        for (const k in dayDataMap) {
          if (Array.isArray(dayDataMap[k])) {
            const removedForDay = [];
            dayDataMap[k] = dayDataMap[k].filter(n => {
              const shouldRemove =
                (groupId && n.repeatGroupId && n.repeatGroupId === groupId) ||
                (ownerId && (n.birthdayOwnerId === ownerId || n.id === ownerId)) ||
                (targetNote.isBirthday && n.isBirthday && (n.title || n.text || '').trim().toLowerCase() === (targetNote.title || targetNote.text || '').trim().toLowerCase()) ||
                ((targetNote.isEvent || targetNote.anniversaryDate) && (n.isEvent || n.anniversaryDate) && !n.isBirthday && (n.title || n.text || '').trim().toLowerCase() === (targetNote.title || targetNote.text || '').trim().toLowerCase());
              if (shouldRemove) {
                if (n.isShift && n.id) removedShiftIds.push(n.id);
                removedForDay.push(n);
              }
              return !shouldRemove;
            });
            if (removedForDay.length) undoSnapshot.push({ key: k, items: JSON.parse(JSON.stringify(removedForDay)) });
          }
        }
        if (removedShiftIds.length > 0) recordDeletedShiftIds(removedShiftIds);
      }

      saveToLocalStorage();
      currentModalNotes = dayDataMap[currentKey] ? JSON.parse(JSON.stringify(dayDataMap[currentKey])) : [];
      renderModalNotesList();
      renderAll();
      closeDeleteConfirmModal();
      const undoFn = undoSnapshot.length > 0 ? () => {
        undoSnapshot.forEach(entry => {
          if (!Array.isArray(dayDataMap[entry.key])) dayDataMap[entry.key] = [];
          entry.items.forEach(item => {
            if (!dayDataMap[entry.key].some(x => x && x.id === item.id)) {
              dayDataMap[entry.key].push(item);
            }
          });
        });
        saveToLocalStorage();
        currentModalNotes = dayDataMap[currentKey] ? JSON.parse(JSON.stringify(dayDataMap[currentKey])) : [];
        renderModalNotesList();
        renderAll();
        showToast('Restaurado', 'Registro recuperado correctamente.', 'fa-rotate-left', 'text-emerald-400');
      } : null;
      showToast('Eliminado', mode === 'all' ? 'Se eliminaron todas las repeticiones.' : 'Nota eliminada para este día.', 'fa-trash-can', 'text-amber-400', undoFn);
    }

    function handleShiftTypeChange() {
      const type = document.getElementById('new-shift-type').value;
      const titleLower = document.getElementById('new-note-title').value.trim().toLowerCase();

      if (type === 'Mañana') {
        document.getElementById('new-shift-start').value = '08:00';
        document.getElementById('new-shift-end').value = '16:00';
        selectNoteColor('#38BDF8');
      } else if (type === 'Diurno') {
        document.getElementById('new-shift-start').value = '08:00';
        document.getElementById('new-shift-end').value = '17:00';
        selectNoteColor('#0EA5E9');
      } else if (type === 'Tarde') {
        document.getElementById('new-shift-start').value = '16:00';
        document.getElementById('new-shift-end').value = '00:00';
        selectNoteColor('#F59E0B');
      } else if (type === 'Noche') {
        document.getElementById('new-shift-start').value = '00:00';
        document.getElementById('new-shift-end').value = '08:00';
        selectNoteColor('#8B5CF6');
      } else if (type === 'Largo') {
        document.getElementById('new-shift-start').value = '08:00';
        document.getElementById('new-shift-end').value = '22:00';
        selectNoteColor('#10B981');
      }
      const customNameEl = document.getElementById('new-shift-custom-name');
      if (customNameEl) {
        customNameEl.classList.toggle('hidden', type !== 'Personalizado');
      }

      calculateShiftDuration();
      checkAndApplyExistingTagLock(titleLower);
    }

    function handlePermissionKindChange() {
      const permissionKind = document.getElementById('special-permission-kind').value;
      const abbrevInput = document.getElementById('new-note-abbrev');

      if (abbrevInput) {
        if (permissionKind === 'vacation') {
          abbrevInput.value = 'VAC';
        } else if (permissionKind === 'administrative') {
          abbrevInput.value = 'PER';
        } else {
          abbrevInput.value = DAY_MARKER_TYPES.specialPermission.label;
        }
      }
      updateShiftTypeLabels('specialPermission', permissionKind);
    }

    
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

    function openSettingsModal() {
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
