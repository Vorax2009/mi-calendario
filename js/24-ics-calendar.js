// Módulo independiente: Exportación e Importación ICS / Google Calendar y Turnos
    async function deliverIcsFileToUser(icsContent, fileName, successMessage) {
      // 1. En la App Android: insertar eventos y alarmas (VALARM) directamente en el Calendario del teléfono (Google Calendar)
      // y redirigir inmediatamente a la app de Calendario sin abrir el menú Compartir (WhatsApp/Bluetooth)
      if (window.OmniTaskNative && typeof window.OmniTaskNative.syncIcsToCalendar === 'function') {
        const ok = window.OmniTaskNative.syncIcsToCalendar(icsContent, fileName);
        if (ok) {
          closeSettingsModal();
          showToast('Guardando en tu Calendario', 'Eventos y alarmas enviados a Google Calendar.', 'fa-calendar-check', 'text-emerald-400');
          return;
        }
      }

      // 2. Respaldo en navegador web (PC/móvil sin puente nativo): descargar .ics sin navigator.share y abrir Google Calendar
      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.dataset.skipNativeIntercept = '1';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      showToast('Exportado para Google Calendar', successMessage, 'fa-calendar-plus', 'text-emerald-400');
      window.open('https://calendar.google.com/calendar/r/settings/export', '_blank', 'noopener');
    }

    const GCAL_EXPORT_PREFS_KEY = 'cal_gcal_export_prefs_v1';

    function getGoogleCalExportPrefs() {
      const defaults = {
        incTurns: true,
        incEvents: true,
        incControls: true,
        incMeds: true,
        valarmShifts: '-PT60M',
        valarmControls: '-P1D,-PT60M',
        valarmMeds: '-PT10M,-PT0M',
        valarmAllDay: '-PT4H,PT9H'
      };
      try {
        const raw = window.OmniStore.get(GCAL_EXPORT_PREFS_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return Object.assign({}, defaults, parsed && typeof parsed === 'object' ? parsed : {});
      } catch (e) {
        return defaults;
      }
    }

    function saveGoogleCalExportPrefsFromUI() {
      const prefs = {
        incTurns: document.getElementById('gcal-opt-turns') ? !!document.getElementById('gcal-opt-turns').checked : true,
        incEvents: document.getElementById('gcal-opt-events') ? !!document.getElementById('gcal-opt-events').checked : true,
        incControls: document.getElementById('gcal-opt-controls') ? !!document.getElementById('gcal-opt-controls').checked : true,
        incMeds: document.getElementById('gcal-opt-meds') ? !!document.getElementById('gcal-opt-meds').checked : true,
        valarmShifts: document.getElementById('gcal-valarm-shifts')?.value || '-PT60M',
        valarmControls: document.getElementById('gcal-valarm-controls')?.value || '-P1D,-PT60M',
        valarmMeds: document.getElementById('gcal-valarm-meds')?.value || '-PT10M,-PT0M',
        valarmAllDay: document.getElementById('gcal-valarm-allday')?.value || '-PT4H,PT9H'
      };
      try { window.OmniStore.set(GCAL_EXPORT_PREFS_KEY, JSON.stringify(prefs)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('24-ics-calendar.js', e); }
      return prefs;
    }

    async function openGoogleCalExportModal() {
      if (!requirePremiumFeature('gcal')) return;
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('google-cal-export-modal');
      const modal = document.getElementById('google-cal-export-modal');
      if (!modal) {
        exportAllToGoogleCalendarICS();
        return;
      }
      const prefs = getGoogleCalExportPrefs();
      const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = val !== false; };
      const setSel = (id, val) => { const el = document.getElementById(id); if (el && val) el.value = val; };
      setChk('gcal-opt-turns', prefs.incTurns);
      setChk('gcal-opt-events', prefs.incEvents);
      setChk('gcal-opt-controls', prefs.incControls);
      setChk('gcal-opt-meds', prefs.incMeds);
      setSel('gcal-valarm-shifts', prefs.valarmShifts);
      setSel('gcal-valarm-controls', prefs.valarmControls);
      setSel('gcal-valarm-meds', prefs.valarmMeds);
      setSel('gcal-valarm-allday', prefs.valarmAllDay);
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeGoogleCalExportModal() {
      const modal = document.getElementById('google-cal-export-modal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function executeGoogleCalExportFromModal() {
      const prefs = saveGoogleCalExportPrefsFromUI();
      if (!prefs.incTurns && !prefs.incEvents && !prefs.incControls && !prefs.incMeds) {
        showToast('Selecciona un apartado', 'Marca al menos una categoría para exportar a Google Calendar.', 'fa-circle-exclamation', 'text-amber-400');
        return;
      }
      closeGoogleCalExportModal();
      exportAllToGoogleCalendarICS(prefs);
    }

    function buildVAlarmLines(triggerSpec, descriptionText) {
      if (!triggerSpec || triggerSpec === 'none') return [];
      const triggers = String(triggerSpec).split(',').map(t => t.trim()).filter(Boolean);
      const out = [];
      const cleanDesc = escapeIcsText(descriptionText || 'Recordatorio OmniTask');
      triggers.forEach(trig => {
        out.push(
          'BEGIN:VALARM',
          'ACTION:DISPLAY',
          `DESCRIPTION:${cleanDesc}`,
          `TRIGGER:${trig}`,
          'END:VALARM'
        );
      });
      return out;
    }

    function getNextCalendarDateCompact(y, m, d) {
      const next = new Date(Number(y), Number(m) - 1, Number(d) + 1);
      return `${next.getFullYear()}${String(next.getMonth() + 1).padStart(2, '0')}${String(next.getDate()).padStart(2, '0')}`;
    }

    function exportAllToGoogleCalendarICS(customOpts = null) {
      if (!requirePremiumFeature('gcal')) return;
      try {
        const prefs = Object.assign({}, getGoogleCalExportPrefs(), customOpts && typeof customOpts === 'object' ? customOpts : {});
        const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        const lines = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//OmniTask//Google Calendar Full Export//ES',
          'CALSCALE:GREGORIAN',
          'METHOD:PUBLISH',
          'X-WR-CALNAME:OmniTask'
        ];
        let count = 0;

        Object.entries(dayDataMap || {}).forEach(([dateKey, items]) => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Array.isArray(items)) return;
          const [y, m, d] = dateKey.split('-');
          items.forEach((item, idx) => {
            if (!item || item.isHiddenCounter || String(item.id || '').startsWith('bday_cnt_')) return;
            if (item.isShift && !prefs.incTurns) return;
            if (!item.isShift && !prefs.incEvents) return;

            const rawTitle = item.title || item.text || (item.isShift ? 'Turno' : 'Evento');
            const summaryPrefix = item.isShift
              ? (item.shiftStatus === 'dayOff' ? '🏖️ ' : '🩺 Turno: ')
              : (item.isBirthday ? '🎂 ' : '');
            const summary = `${summaryPrefix}${rawTitle}`.replace(/[\r\n]+/g, ' ').trim();

            let dtStart = `${y}${m}${d}`;
            let dtEnd = getNextCalendarDateCompact(y, m, d);
            let isAllDay = true;
            let category = item.isShift ? 'TURNOS' : (item.isBirthday ? 'CUMPLEANOS' : 'EVENTOS');

            if (item.isShift && item.shiftStatus !== 'dayOff' && item.shiftStart) {
              const [sh, sm] = String(item.shiftStart).split(':');
              if (sh !== undefined && sm !== undefined && /^\d{1,2}$/.test(sh) && /^\d{2}$/.test(sm)) {
                isAllDay = false;
                const shPad = sh.padStart(2, '0');
                const smPad = sm.padStart(2, '0');
                dtStart = `${y}${m}${d}T${shPad}${smPad}00`;
                const [ehRaw, emRaw] = String(item.shiftEnd || item.shiftStart).split(':');
                const eh = (ehRaw && /^\d{1,2}$/.test(ehRaw)) ? ehRaw : shPad;
                const em = (emRaw && /^\d{2}$/.test(emRaw)) ? emRaw : smPad;
                const startTotal = (parseInt(shPad, 10) || 0) * 60 + (parseInt(smPad, 10) || 0);
                const endTotal = (parseInt(eh, 10) || 0) * 60 + (parseInt(em, 10) || 0);
                let endY = y, endM = m, endD = d;
                if (endTotal <= startTotal) {
                  const nextDayStr = getNextCalendarDateCompact(y, m, d);
                  endY = nextDayStr.slice(0, 4);
                  endM = nextDayStr.slice(4, 6);
                  endD = nextDayStr.slice(6, 8);
                }
                dtEnd = `${endY}${endM}${endD}T${eh.padStart(2, '0')}${em.padStart(2, '0')}00`;
              }
            } else if (!item.isShift && (item.noteTime || item.birthTime)) {
              const timeVal = item.noteTime || item.birthTime;
              const [nh, nm] = String(timeVal).split(':');
              if (nh !== undefined && nm !== undefined && /^\d{1,2}$/.test(nh) && /^\d{2}$/.test(nm)) {
                isAllDay = false;
                const startObj = new Date(Number(y), Number(m) - 1, Number(d), parseInt(nh, 10), parseInt(nm, 10));
                const endObj = new Date(startObj.getTime() + 30 * 60000);
                dtStart = `${y}${m}${d}T${String(startObj.getHours()).padStart(2, '0')}${String(startObj.getMinutes()).padStart(2, '0')}00`;
                dtEnd = `${formatDateKey(endObj.getFullYear(), endObj.getMonth(), endObj.getDate()).replace(/-/g, '')}T${String(endObj.getHours()).padStart(2, '0')}${String(endObj.getMinutes()).padStart(2, '0')}00`;
              }
            }

            const descParts = [];
            if (item.description) descParts.push(String(item.description));
            if (item.isShift && (item.hours || item.mins)) {
              descParts.push(`Duración: ${item.hours || 0}h ${item.mins ? item.mins + 'm' : ''}`.trim());
            }

            lines.push('BEGIN:VEVENT');
            lines.push(`UID:${encodeURIComponent(item.id || `${dateKey}-${idx}`)}@omnitask`);
            lines.push(`DTSTAMP:${dtStamp}`);
            lines.push(isAllDay ? `DTSTART;VALUE=DATE:${dtStart}` : `DTSTART:${dtStart}`);
            lines.push(isAllDay ? `DTEND;VALUE=DATE:${dtEnd}` : `DTEND:${dtEnd}`);
            lines.push(`SUMMARY:${escapeIcsText(summary)}`);
            if (descParts.length > 0) {
              lines.push(`DESCRIPTION:${escapeIcsText(descParts.join(' | '))}`);
            }
            lines.push(`CATEGORIES:${category}`);
            const alarmLines = buildVAlarmLines(isAllDay ? prefs.valarmAllDay : prefs.valarmShifts, summary);
            lines.push(...alarmLines);
            lines.push('END:VEVENT');
            count++;
          });
        });

        const allControlsForICS = [...(Array.isArray(healthControls) ? healthControls : [])];
        const babyMedsForICS = [];
        const babyVaccinesForICS = [];
        const btForICS = typeof getBabyTrackerDataSafe === 'function' ? getBabyTrackerDataSafe() : null;
        if (btForICS && Array.isArray(btForICS.babies)) {
          btForICS.babies.forEach((baby, bIdx) => {
            const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
            if (baby.health && Array.isArray(baby.health.medicalControls)) {
              baby.health.medicalControls.forEach(bc => {
                if (bc && bc.date) {
                  const specLabel = (bc.type === 'otro' && bc.customType)
                    ? bc.customType
                    : ((window.BT_CONTROL_SPECIALTIES && window.BT_CONTROL_SPECIALTIES[bc.type] && window.BT_CONTROL_SPECIALTIES[bc.type].name) || bc.customType || bc.type || 'Control pediátrico');
                  allControlsForICS.push({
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
            if (baby.health && Array.isArray(baby.health.medications)) {
              baby.health.medications.forEach(bm => {
                if (bm) babyMedsForICS.push({ ...bm, name: `${bName}: ${bm.name}` });
              });
            }
            const vaxList = (baby.health && Array.isArray(baby.health.vaccines))
              ? baby.health.vaccines
              : (Array.isArray(baby.vaccines) ? baby.vaccines : []);
            vaxList.forEach(vx => {
              if (vx && vx.date && /^\d{4}-\d{2}-\d{2}$/.test(vx.date)) {
                babyVaccinesForICS.push({
                  id: vx.id || vx.name,
                  date: vx.date,
                  name: `${bName}: Vacuna ${vx.name}${vx.age ? ' (' + vx.age + ')' : ''}`.trim(),
                  location: vx.location || '',
                  notes: vx.notes || '',
                  done: !!vx.done
                });
              }
            });
          });
        }

        if (prefs.incControls) {
          allControlsForICS.forEach((ctrl, idx) => {
            if (!ctrl || !ctrl.date || !/^\d{4}-\d{2}-\d{2}$/.test(ctrl.date)) return;
            const [y, m, d] = ctrl.date.split('-').map(Number);
            const [hh, mm] = String(ctrl.time || '09:00').split(':').map(Number);
            const startDt = new Date(y, m - 1, d, Number.isFinite(hh) ? hh : 9, Number.isFinite(mm) ? mm : 0);
            const endDt = new Date(startDt.getTime() + 30 * 60000);
            const dtStartStr = `${formatDateKey(startDt.getFullYear(), startDt.getMonth(), startDt.getDate()).replace(/-/g, '')}T${String(startDt.getHours()).padStart(2, '0')}${String(startDt.getMinutes()).padStart(2, '0')}00`;
            const dtEndStr = `${formatDateKey(endDt.getFullYear(), endDt.getMonth(), endDt.getDate()).replace(/-/g, '')}T${String(endDt.getHours()).padStart(2, '0')}${String(endDt.getMinutes()).padStart(2, '0')}00`;
            const label = String(ctrl.customType || (Array.isArray(ctrl.type) ? ctrl.type.join(', ') : ctrl.type) || 'Control');
            const descParts = [];
            if (ctrl.doctor) descParts.push(`Profesional: ${ctrl.doctor}`);
            if (ctrl.specialty) descParts.push(`Especialidad: ${ctrl.specialty}`);
            if (ctrl.notes) descParts.push(`Notas: ${ctrl.notes}`);
            lines.push('BEGIN:VEVENT');
            lines.push(`UID:ctrl-${encodeURIComponent(ctrl.id || idx)}-${ctrl.date}@omnitask`);
            lines.push(`DTSTAMP:${dtStamp}`);
            lines.push(`DTSTART:${dtStartStr}`);
            lines.push(`DTEND:${dtEndStr}`);
            lines.push(`SUMMARY:${escapeIcsText(`🩺 Control Salud - ${label}`)}`);
            if (ctrl.location) lines.push(`LOCATION:${escapeIcsText(ctrl.location)}`);
            if (descParts.length > 0) lines.push(`DESCRIPTION:${escapeIcsText(descParts.join(' | '))}`);
            lines.push('CATEGORIES:SALUD,CONTROLES');
            lines.push(...buildVAlarmLines(prefs.valarmControls, `Control Salud: ${label}`));
            lines.push('END:VEVENT');
            count++;
          });

          babyVaccinesForICS.forEach((vx, idx) => {
            const [y, m, d] = vx.date.split('-');
            const dtStart = `${y}${m}${d}`;
            const dtEnd = getNextCalendarDateCompact(y, m, d);
            lines.push('BEGIN:VEVENT');
            lines.push(`UID:vax-${encodeURIComponent(vx.id || idx)}-${vx.date}@omnitask`);
            lines.push(`DTSTAMP:${dtStamp}`);
            lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
            lines.push(`DTEND;VALUE=DATE:${dtEnd}`);
            lines.push(`SUMMARY:${escapeIcsText(`💉 ${vx.name}${vx.done ? ' (Aplicada)' : ''}`)}`);
            if (vx.location) lines.push(`LOCATION:${escapeIcsText(vx.location)}`);
            if (vx.notes) lines.push(`DESCRIPTION:${escapeIcsText(vx.notes)}`);
            lines.push('CATEGORIES:BEBE,VACUNAS');
            lines.push(...buildVAlarmLines(prefs.valarmAllDay, vx.name));
            lines.push('END:VEVENT');
            count++;
          });
        }

        if (prefs.incMeds) {
          const allMedsForICS = [...(Array.isArray(medications) ? medications : []), ...babyMedsForICS];
          allMedsForICS.forEach((med, mIdx) => {
            const duration = Number(med.duration);
            const startParts = String(med.startDate || '').split('-').map(Number);
            if (!Number.isInteger(duration) || duration < 1 || duration > 365 ||
                startParts.length !== 3 || startParts.some(p => !Number.isInteger(p) || p < 1)) {
              return;
            }
            const start = new Date(startParts[0], startParts[1] - 1, startParts[2]);
            const doseDetails = med.dose
              ? String(med.dose)
              : (med.calculatedDoseStr
                  ? `${med.doseVal} ${med.doseUnit} (${med.calculatedDoseStr})`
                  : `${med.doseVal || ''} ${med.doseUnit || ''}`.trim());

            for (let dayOffset = 0; dayOffset < duration; dayOffset++) {
              const date = new Date(start);
              date.setDate(start.getDate() + dayOffset);
              const dateKey = formatDateKey(date.getFullYear(), date.getMonth(), date.getDate());
              const times = getMedicationDoseTimesForDate(med.startDate, med.time || '08:00', med.duration, med.frequency, dateKey);
              times.forEach(timeStr => {
                const [year, month, day] = dateKey.split('-');
                const [hour, minute] = timeStr.split(':');
                const dtStartStr = `${year}${month}${day}T${hour}${minute}00`;
                const endDate = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute) + 15);
                const dtEndStr = `${formatDateKey(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).replace(/-/g, '')}T${String(endDate.getHours()).padStart(2, '0')}${String(endDate.getMinutes()).padStart(2, '0')}00`;
                lines.push(
                  'BEGIN:VEVENT',
                  `UID:med-${encodeURIComponent(med.id || mIdx)}-${dateKey}-${hour}${minute}@omnitask`,
                  `DTSTAMP:${dtStamp}`,
                  `DTSTART:${dtStartStr}`,
                  `DTEND:${dtEndStr}`,
                  `SUMMARY:${escapeIcsText(`💊 ${med.name}`)}`,
                  `DESCRIPTION:${escapeIcsText(`Dosis: ${doseDetails}${med.notes ? ' | Nota: ' + med.notes : ''}`)}`,
                  'CATEGORIES:SALUD,MEDICAMENTOS',
                  ...buildVAlarmLines(prefs.valarmMeds, `Tomar ${med.name} (${doseDetails})`),
                  'END:VEVENT'
                );
                count++;
              });
            }
          });
        }

        lines.push('END:VCALENDAR');
        if (count === 0) {
          showToast('Sin eventos', 'No hay registros en las categorías seleccionadas para exportar.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        const icsContent = lines.map(foldIcsLine).join('\r\n') + '\r\n';
        const todayKey = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
        const fileName = `omnitask_google_calendar_${todayKey}.ics`;
        deliverIcsFileToUser(icsContent, fileName, `${count} registro(s) exportados con recordatorios ajustados para Google Calendar.`);
      } catch (e) {
        console.error('Error exportando Google Calendar:', e);
        showToast('Error al exportar', 'No se pudo generar el archivo .ics.', 'fa-circle-exclamation', 'text-red-400');
      }
    }

    function parseICSDateAndTime(rawVal) {
      if (!rawVal) return null;
      const clean = String(rawVal).trim();
      const m = clean.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(?:\d{2})?(Z)?)?/i);
      if (!m) return null;
      const yr = Number(m[1]);
      const mo = Number(m[2]);
      const dy = Number(m[3]);
      if (!m[4] || !m[5]) {
        return {
          dateKey: `${m[1]}-${m[2]}-${m[3]}`,
          time: '',
          isAllDay: true
        };
      }
      const hh = Number(m[4]);
      const mm = Number(m[5]);
      if (m[6] && m[6].toUpperCase() === 'Z') {
        const utcDate = new Date(Date.UTC(yr, mo - 1, dy, hh, mm, 0));
        return {
          dateKey: formatDateKey(utcDate.getFullYear(), utcDate.getMonth(), utcDate.getDate()),
          time: `${String(utcDate.getHours()).padStart(2, '0')}:${String(utcDate.getMinutes()).padStart(2, '0')}`,
          isAllDay: false
        };
      }
      return {
        dateKey: `${m[1]}-${m[2]}-${m[3]}`,
        time: `${m[4]}:${m[5]}`,
        isAllDay: false
      };
    }

    function unescapeIcsValue(val) {
      return String(val || '')
        .replace(/\\n/gi, '\n')
        .replace(/\\,/g, ',')
        .replace(/\\;/g, ';')
        .replace(/\\\\/g, '\\')
        .trim();
    }

    function parseICSFileContent(text) {
      const unfolded = String(text || '').replace(/^\uFEFF/, '').replace(/\r?\n[ \t]/g, '');
      const rawLines = unfolded.split(/\r?\n/);
      const events = [];
      let current = null;
      let inAlarm = false;
      for (const line of rawLines) {
        if (line === 'BEGIN:VEVENT') { current = {}; inAlarm = false; continue; }
        if (line === 'BEGIN:VALARM') { inAlarm = true; continue; }
        if (line === 'END:VALARM') { inAlarm = false; continue; }
        if (line === 'END:VEVENT') { if (current) events.push(current); current = null; inAlarm = false; continue; }
        if (!current || inAlarm) continue;
        const idx = line.indexOf(':');
        if (idx === -1) continue;
        const prop = line.slice(0, idx).split(';')[0].toUpperCase();
        const val = unescapeIcsValue(line.slice(idx + 1));
        if (prop === 'DTSTART') current.dtStart = parseICSDateAndTime(val);
        else if (prop === 'DTEND') current.dtEnd = parseICSDateAndTime(val);
        else if (prop === 'SUMMARY') current.summary = val.replace(/[\r\n]+/g, ' ').trim();
        else if (prop === 'DESCRIPTION') current.description = val;
        else if (prop === 'LOCATION') current.location = val;
        else if (prop === 'CATEGORIES') current.categories = val.toUpperCase();
      }
      return events.filter(ev => ev.dtStart && ev.dtStart.dateKey);
    }

    function triggerImportCalendarICS() {
      const inp = document.getElementById('import-ics-file-input');
      if (inp) { inp.value = ''; inp.click(); }
    }

    function triggerImportShifts() {
      const inp = document.getElementById('import-shifts-file-input');
      if (inp) { inp.value = ''; inp.click(); }
    }

    function expandAllDayDateKeys(startKey, endKey) {
      const keys = [startKey];
      if (!endKey || endKey <= startKey) return keys;
      const [sy, sm, sd] = startKey.split('-').map(Number);
      const [ey, em, ed] = endKey.split('-').map(Number);
      const startDt = new Date(sy, sm - 1, sd);
      const endDt = new Date(ey, em - 1, ed);
      const spanDays = Math.min(60, Math.round((endDt - startDt) / 86400000));
      for (let i = 1; i < spanDays; i++) {
        const d = new Date(sy, sm - 1, sd + i);
        keys.push(formatDateKey(d.getFullYear(), d.getMonth(), d.getDate()));
      }
      return keys;
    }

    function handleImportICSFile(event, asShift = false) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = parseICSFileContent(reader.result);
          let imported = 0;
          let importedControls = 0;

          parsed.forEach(ev => {
            const rawSummary = ev.summary || (asShift ? 'Turno importado' : 'Evento importado');
            const cats = String(ev.categories || '');

            const isHealthControl = !asShift && (cats.includes('CONTROLES') || /^🩺\s*Control Salud\s*[-:]/i.test(rawSummary));
            if (isHealthControl) {
              const cleanCtrlLabel = rawSummary.replace(/^🩺\s*Control Salud\s*[-:]\s*/i, '').trim() || 'Control médico';
              const ctrlDate = ev.dtStart.dateKey;
              const ctrlTime = ev.dtStart.time || '09:00';
              const existsCtrl = healthControls.some(c => c && c.date === ctrlDate && (c.time || '09:00') === ctrlTime && String(c.customType || '').toLowerCase() === cleanCtrlLabel.toLowerCase());
              if (!existsCtrl) {
                healthControls.push({
                  id: generateId('ctrl'),
                  name: 'Control de salud',
                  person: 'Familiar',
                  date: ctrlDate,
                  time: ctrlTime,
                  type: ['appointment'],
                  customType: cleanCtrlLabel,
                  location: ev.location || '',
                  notes: ev.description || cleanCtrlLabel
                });
                importedControls++;
                imported++;
              }
              return;
            }

            const isDetectedShift = asShift || cats.includes('TURNOS') || /^🩺\s*Turno:\s*/i.test(rawSummary) || /^🏖️\s*/i.test(rawSummary);
            const isDetectedBirthday = !isDetectedShift && (cats.includes('CUMPLEANOS') || /^🎂\s*/i.test(rawSummary));
            const cleanTitle = rawSummary.replace(/^(?:🩺\s*Turno:\s*|🏖️\s*|🎂\s*|💉\s*|💊\s*)/i, '').trim() || rawSummary;

            const targetKeys = (!isDetectedShift && ev.dtStart.isAllDay && ev.dtEnd && ev.dtEnd.isAllDay)
              ? expandAllDayDateKeys(ev.dtStart.dateKey, ev.dtEnd.dateKey)
              : [ev.dtStart.dateKey];

            targetKeys.forEach(key => {
              if (!dayDataMap[key]) dayDataMap[key] = [];
              const exists = dayDataMap[key].some(x => x && (x.title === cleanTitle || x.text === cleanTitle) && (x.noteTime || x.shiftStart || '') === (ev.dtStart.time || ''));
              if (exists) return;

              const descParts = [];
              if (ev.description) descParts.push(ev.description);
              if (ev.location) descParts.push(`Lugar: ${ev.location}`);

              const noteObj = {
                id: generateId(isDetectedShift ? 'shift' : 'note'),
                title: cleanTitle,
                text: cleanTitle,
                description: descParts.join(' | '),
                noteTime: !isDetectedShift && ev.dtStart.time ? ev.dtStart.time : '',
                color: isDetectedShift ? '#8B5CF6' : (isDetectedBirthday ? '#F59E0B' : '#14B8A6')
              };
              if (isDetectedBirthday) {
                noteObj.isBirthday = true;
                noteObj.isEvent = true;
                noteObj.eventTypes = ['birthday'];
                noteObj.abbrev = 'CUMPL';
              } else if (isDetectedShift) {
                const dur = computeShiftDurationFromHHMM(ev.dtStart.time || '', ev.dtEnd?.time || '');
                noteObj.isShift = true;
                noteObj.shiftType = cleanTitle;
                noteObj.shiftStart = ev.dtStart.time || '';
                noteObj.shiftEnd = ev.dtEnd?.time || '';
                noteObj.hours = dur.hours;
                noteObj.mins = dur.mins;
                noteObj.abbrev = generateSmartAbbrev(cleanTitle, 'TURN');
                if ((/d[ií]a libre|descanso|feriado/i.test(cleanTitle) || /^🏖️/.test(rawSummary)) && !ev.dtStart.time) {
                  noteObj.shiftStatus = 'dayOff';
                  noteObj.color = '#34D399';
                }
              }
              dayDataMap[key].push(noteObj);
              imported++;
            });
          });

          if (importedControls > 0) persistHealthControls();
          syncBirthdayCalendarEvents();
          saveToLocalStorage();
          renderAll();
          showToast('Importación completada', `Se importaron ${imported} ${asShift ? 'turno(s)' : 'registro(s)'} desde Google Calendar (.ics).`, 'fa-file-import', 'text-indigo-400');
        } catch (err) {
          console.error('Error importando .ics:', err);
          showToast('Error al importar', 'El archivo .ics no tiene un formato válido.', 'fa-circle-exclamation', 'text-red-400');
        } finally {
          if (event && event.target) event.target.value = '';
        }
      };
      reader.readAsText(file, 'utf-8');
    }

    function computeShiftDurationFromHHMM(startVal, endVal) {
      if (!startVal || !endVal) return { hours: 0, mins: 0 };
      const sParts = String(startVal).split(':').map(Number);
      const eParts = String(endVal).split(':').map(Number);
      if (sParts.length < 2 || eParts.length < 2 || sParts.some(isNaN) || eParts.some(isNaN)) {
        return { hours: 0, mins: 0 };
      }
      const startMins = sParts[0] * 60 + sParts[1];
      let endMins = eParts[0] * 60 + eParts[1];
      if (endMins < startMins) endMins += 24 * 60;
      const diffMins = endMins === startMins ? 24 * 60 : (endMins - startMins);
      return { hours: Math.floor(diffMins / 60), mins: diffMins % 60 };
    }

    function handleImportShiftsFile(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      const lowerName = file.name.toLowerCase();
      if (lowerName.endsWith('.ics')) {
        handleImportICSFile(event, true);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const lines = String(reader.result || '').replace(/^\uFEFF/, '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
          let imported = 0;
          let skippedDuplicates = 0;
          lines.forEach((line, idx) => {
            const cols = line.split(/[;,\t]/).map(c => c.trim().replace(/^"|"$/g, ''));
            if (idx === 0 && /fecha|date/i.test(cols[0])) return;
            let dateKey = cols[0] || '';
            if (/^\d{2}[\/-]\d{2}[\/-]\d{4}$/.test(dateKey)) {
              const [dd, mm, yy] = dateKey.split(/[\/-]/);
              dateKey = `${yy}-${mm}-${dd}`;
            }
            if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
            const title = (cols[1] || 'Turno').trim();
            const start = /^\d{1,2}:\d{2}$/.test(cols[2] || '') ? cols[2].padStart(5, '0') : '';
            const end = /^\d{1,2}:\d{2}$/.test(cols[3] || '') ? cols[3].padStart(5, '0') : '';
            if (!dayDataMap[dateKey]) dayDataMap[dateKey] = [];

            const isDup = dayDataMap[dateKey].some(ex =>
              ex && ex.isShift && String(ex.shiftType || ex.title || '').toLowerCase() === title.toLowerCase() &&
              (ex.shiftStart || '') === start && (ex.shiftEnd || '') === end
            );
            if (isDup) {
              skippedDuplicates++;
              return;
            }

            const dur = computeShiftDurationFromHHMM(start, end);
            const isDayOff = !start && /libre|descanso|feriado|vacaciones/i.test(title);
            dayDataMap[dateKey].push({
              id: generateId('shift'),
              title,
              text: title,
              abbrev: generateSmartAbbrev(title, 'TURN'),
              isShift: true,
        shiftProfileId: (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1'),
              shiftType: title,
              shiftStatus: isDayOff ? 'dayOff' : undefined,
              shiftStart: start,
              shiftEnd: end,
              hours: dur.hours,
              mins: dur.mins,
              color: isDayOff ? '#34D399' : '#8B5CF6'
            });
            imported++;
          });
          saveToLocalStorage();
          renderAll();
          const dupMsg = skippedDuplicates > 0 ? ` (${skippedDuplicates} duplicados omitidos)` : '';
          showToast('Turnos importados', `Se agregaron ${imported} turno(s) desde CSV${dupMsg}.`, 'fa-user-doctor', 'text-purple-300');
        } catch (err) {
          console.error('Error importando CSV de turnos:', err);
          showToast('Error al importar', 'Usa columnas: YYYY-MM-DD,Nombre,Inicio,Fin.', 'fa-circle-exclamation', 'text-red-400');
        } finally {
          if (event && event.target) event.target.value = '';
        }
      };
      reader.readAsText(file, 'utf-8');
    }

    function isValidCalendarMap(value) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
      return Object.entries(value).every(([key, notes]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(key) && Array.isArray(notes)
      );
    }

    function sanitizeImportedCalendar(map) {
      Object.keys(map).forEach(key => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) {
          delete map[key];
          return;
        }
        map[key] = map[key].filter(note => note && typeof note === 'object' && !Array.isArray(note));
        map[key].forEach(note => {
          if (note.color !== undefined && !isSafeColor(note.color)) delete note.color;
          if (note.bdayColors && typeof note.bdayColors === 'object') {
            Object.keys(note.bdayColors).forEach(colorKey => {
              if (!isSafeColor(note.bdayColors[colorKey])) delete note.bdayColors[colorKey];
            });
          } else if (note.bdayColors !== undefined) {
            delete note.bdayColors;
          }
          if (typeof note.id !== 'string' || !note.id || note.id.length > 120) note.id = generateId('note');
        });
      });
      return map;
    }

    // =========================================================================
    // FUNCIONES DE COMPARTIR Y COMBINAR DATOS (SIN BORRAR EXISTENTES)
