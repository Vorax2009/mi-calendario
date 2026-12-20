// CRUD de notas diarias, recurrencias, cumpleaños y confirmación de borrado (extraído de js/01c-day-modal-and-pwa.js)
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

    async function deleteNoteFromModal(id) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('delete-confirm-modal');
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

    
