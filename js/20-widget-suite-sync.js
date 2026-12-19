// =========================================================================
// MÓDULO 20: SINCRONIZACIÓN CON SUITE DE 10 WIDGETS NATIVOS ANDROID
// =========================================================================
(function () {
  function readJSON(key, fallback) {
    try {
      const raw = window.OmniStore.get(key);
      return raw ? (JSON.parse(raw) || fallback) : fallback;
    } catch (_) { return fallback; }
  }

  function readArrayJSON(key) {
    const val = readJSON(key, []);
    return Array.isArray(val) ? val : [];
  }

  function todayISO(offset) {
    const d = new Date();
    if (offset) d.setDate(d.getDate() + offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function buildSuitePayload() {
    const today = todayISO(0);
    const notesMap = (typeof dayDetailsMap !== 'undefined' && dayDetailsMap) ? dayDetailsMap : readJSON('cal_day_details_map', {});

    // 1. Turnos 7 días
    const dayLetters = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
    const turnsDays = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const list = Array.isArray(notesMap[iso]) ? notesMap[iso] : [];
      const sh = list.find(n => n && (n.type === 'shift' || n.shiftType || n.shiftProfileId || (n.status && n.status !== 'note' && n.status !== 'event')));
      const lbl = sh ? String(sh.title || sh.text || sh.shiftType || sh.status || 'Turno') : 'Libre';
      const icon = sh ? (/noche|noct/i.test(lbl) ? '🌙' : '☀️') : '✨';
      turnsDays.push(`${dayLetters[d.getDay()]} ${d.getDate()}: ${icon} ${lbl.slice(0, 14)}`);
    }

    // 2. Fitness & Agua
    const fitProfs = readArrayJSON('omnitask_fitness_profiles_v1');
    const activeFitId = window.OmniStore.get('omnitask_fitness_active_v1') || (fitProfs[0] && fitProfs[0].id) || '';
    const fitProf = fitProfs.find(p => p && p.id === activeFitId) || fitProfs[0] || null;
    const waterMap = readJSON('omnitask_fitness_water_v1', {});
    const waterCur = fitProf ? Number(waterMap[`${fitProf.id}_${today}`] || 0) : 0;
    const waterTarget = fitProf ? (Number(fitProf.waterTargetMl) || 2000) : 2000;
    const fitLogs = readArrayJSON('omnitask_fitness_logs_v1');
    const fitStreak = fitProf ? new Set(fitLogs.filter(l => l && l.profileId === fitProf.id).slice(0, 7).map(l => l.date)).size : 0;
    const fitTarget = fitProf ? (Number(fitProf.weeklyTarget) || 4) : 4;

    // 3. Medicinas de Hoy (mimedicina_meds_v2)
    const meds = readArrayJSON('mimedicina_meds_v2');
    const medLogsMap = readJSON('mimedicina_logs_v2', {});
    let medLines = [];
    if (typeof getDosesForMedDate === 'function') {
      const todayDoses = getDosesForMedDate(today, true, false) || [];
      medLines = todayDoses.slice(0, 3).map(d => {
        const taken = !!medLogsMap[`${today}_${d.doseId}`];
        return `${taken ? '✅' : '💊'} ${d.time || ''} ${(d.med && d.med.name) || 'Medicina'}`.trim();
      });
    } else {
      medLines = meds.slice(0, 3).map(m => `💊 ${m.time || (Array.isArray(m.times) && m.times[0]) || ''} ${m.name || 'Medicina'}`.trim());
    }

    // 4. Finanzas / Cuentas (cal_bills_v1)
    const bills = readArrayJSON('cal_bills_v1').filter(b => b && !b.paid);
    const totalPending = bills.reduce((s, b) => s + (Number(b.amount) || 0), 0);
    const billLines = bills.slice(0, 3).map(b => `💸 ${b.title || b.name || 'Cuenta'} · $${Number(b.amount || 0).toLocaleString('es-CL')}`);

    // 5. Mascotas (cal_pets_v1)
    const pets = readArrayJSON('cal_pets_v1');
    const widgetPetId = window.OmniStore.get('omnitask_widget_pet_id') || '';
    const pet = (widgetPetId && pets.find(p => p && p.id === widgetPetId)) || pets[0] || null;
    const petEvents = readArrayJSON('omnitask_pet_events_v1');
    const lastPetEv = pet ? petEvents.find(e => e && e.petId === pet.id) : null;

    // 6. Ciclo (Discreto - mimedicina_patients_v1)
    const rawPatients = readJSON('mimedicina_patients_v1', []);
    const patients = Array.isArray(rawPatients) ? rawPatients : (rawPatients && Array.isArray(rawPatients.patients) ? rawPatients.patients : []);
    const cycPat = patients.find(p => p && p.cycleConfig && p.cycleConfig.enabled);
    const cycTitle = cycPat ? '🌸 Bienestar' : '🌸 Ciclo';
    const cycLine1 = cycPat ? 'Seguimiento activo (privado)' : 'Activa Ciclo en Salud';

    // 7. Vehículo (cal_vehicles_v1)
    const vehs = readArrayJSON('cal_vehicles_v1');
    const veh = vehs[0] || null;
    const vehName = veh ? (`${veh.brand || ''} ${veh.model || veh.name || ''}`.trim() || 'Vehículo') : '';

    // 8. Cumpleaños & Feriados (desde cal_day_details_map)
    const bdayList = [];
    Object.keys(notesMap || {}).sort().forEach(k => {
      const arr = Array.isArray(notesMap[k]) ? notesMap[k] : [];
      arr.forEach(item => {
        if (item && (item.isBirthday || item.type === 'birthday' || item.eventType === 'birthday')) {
          bdayList.push({ name: item.title || item.text || 'Cumpleaños', date: k });
        }
      });
    });
    const bdayLine = bdayList[0] ? `🎂 ${bdayList[0].name} (${bdayList[0].date})` : '🎂 Sin cumpleaños próximos';

    // 9. Nota Fijada / Hoy
    const todayNotes = Array.isArray(notesMap[today])
      ? notesMap[today].filter(n => n && n.type !== 'shift' && !n.shiftType && !n.shiftProfileId)
      : [];
    const noteLines = todayNotes.slice(0, 3).map(n => `📝 ${String(n.title || n.text || 'Nota').slice(0, 36)}`);

    // 10. Mini Calendario
    const dNow = new Date();
    const meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const calTitle = `🗓️ ${meses[dNow.getMonth()]} ${dNow.getFullYear()}`;
    const calLine1 = `Hoy ${dNow.getDate()} · ${todayNotes.length} notas · ${bills.length} cuentas`;

    return {
      turns: { title: '🕒 Turnos · 7 días', sub: turnsDays[0] || 'Sin turnos', rows: turnsDays.slice(0, 4), tab: 'turns' },
      fitness: {
        title: fitProf ? `💪 ${fitProf.name}` : '💪 Fitness & Agua',
        sub: `${fitStreak}/${fitTarget} ent · ${(waterCur / 1000).toFixed(1)}/${(waterTarget / 1000).toFixed(1)}L`,
        rows: [
          `💧 Hidratación: ${waterCur} / ${waterTarget} ml`,
          `🏋️ Meta semanal: ${fitStreak} de ${fitTarget} días`,
          fitProf ? `📋 Rutina: ${fitProf.routineName || 'Activa'}` : 'Crea tu perfil Fitness'
        ],
        tab: 'fitness',
        btn1Label: '+250 ml 💧', btn1Act: 'fit_water_250',
        btn2Label: '🏋️ Entrenar', btn2Act: 'open_fitness'
      },
      meds: { title: '💊 Medicinas Hoy', sub: `${meds.length} activas`, rows: medLines.length ? medLines : ['✅ Sin tomas pendientes'], tab: 'meds', btn1Label: '✓ Tomar dosis', btn1Act: 'med_take_next', btn2Label: '💊 Abrir', btn2Act: 'open_meds' },
      bills: { title: '💸 Cuentas del Mes', sub: `$${totalPending.toLocaleString('es-CL')}`, rows: billLines.length ? billLines : ['✅ Todas pagadas'], tab: 'bills' },
      pets: {
        title: pet ? `🐾 ${pet.name}` : '🐾 Mascotas',
        sub: pet ? (pet.species || 'Mascota') : 'Sin perfil',
        rows: [
          lastPetEv ? `Último: ${lastPetEv.type || 'Evento'} (${lastPetEv.date || today})` : 'Sin registros hoy',
          pet ? 'Toca un botón para registrar rápido' : 'Agrega tu mascota en OmniTask'
        ],
        tab: 'pets',
        btn1Label: '🍖 Comida', btn1Act: 'pet_food',
        btn2Label: '🚶 Paseo', btn2Act: 'pet_walk'
      },
      cycle: { title: cycTitle, sub: 'Privado', rows: [cycLine1, 'Modo discreto activo'], tab: 'meds' },
      vehicle: {
        title: veh ? `🚗 ${vehName}` : '🚗 Vehículo & Docs',
        sub: veh && (veh.km || veh.mileage) ? `${veh.km || veh.mileage} km` : 'Al día',
        rows: veh ? [`Patente: ${veh.plate || '—'}`, `Revisión: ${veh.techReviewMonth || veh.techReviewDate || 'Revisar en app'}`] : ['Agrega tu vehículo en OmniTask'],
        tab: 'vehicles'
      },
      birthdays: { title: '🎉 Cumpleaños & Feriados', sub: 'Próximos', rows: [bdayLine, 'Revisa feriados en Calendario'], tab: 'month' },
      notes: { title: '📝 Notas de Hoy', sub: `${todayNotes.length} hoy`, rows: noteLines.length ? noteLines : ['Sin notas fijadas hoy'], tab: 'summary' },
      minical: { title: calTitle, sub: 'OmniTask', rows: [calLine1, turnsDays[0] || '', turnsDays[1] || ''].filter(Boolean), tab: 'month' }
    };
  }

  let _syncTimer = null;
  window.syncOmniTaskSuiteWidgets = function () {
    try {
      if (!window.OmniTaskNative || typeof window.OmniTaskNative.updateSuiteWidgetData !== 'function') return;
      window.OmniTaskNative.updateSuiteWidgetData(JSON.stringify(buildSuitePayload()));
    } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('20-widget-suite-sync.js', _err); }
  };

  function scheduleSync() {
    if (_syncTimer) clearTimeout(_syncTimer);
    _syncTimer = setTimeout(window.syncOmniTaskSuiteWidgets, 450);
  }

  window.consumeSuiteWidgetPendingActions = function (rawJson) {
    try {
      const arr = JSON.parse(rawJson || '[]');
      if (!Array.isArray(arr) || !arr.length) return;
      const today = todayISO(0);
      arr.forEach(act => {
        if (!act || !act.action) return;
        if (act.action === 'fit_water_250') {
          const fitProfs = readArrayJSON('omnitask_fitness_profiles_v1');
          const pid = window.OmniStore.get('omnitask_fitness_active_v1') || (fitProfs[0] && fitProfs[0].id);
          if (pid) {
            const wMap = readJSON('omnitask_fitness_water_v1', {});
            const k = `${pid}_${today}`;
            wMap[k] = Number(wMap[k] || 0) + 250;
            window.OmniStore.set('omnitask_fitness_water_v1', JSON.stringify(wMap));
          }
        } else if (act.action === 'med_take_next') {
          if (typeof getDosesForMedDate === 'function' && typeof toggleDoseLog === 'function') {
            const mLogs = readJSON('mimedicina_logs_v2', {});
            const dList = (getDosesForMedDate(today, true, false) || []).filter(d => d && d.doseId && !mLogs[`${today}_${d.doseId}`]);
            if (dList.length) {
              const dt = new Date(Number(act.ts || Date.now()));
              const tapMins = dt.getHours() * 60 + dt.getMinutes();
              dList.sort((a, b) => {
                const [ah, am] = String(a.time || '00:00').split(':').map(Number);
                const [bh, bm] = String(b.time || '00:00').split(':').map(Number);
                return Math.abs((ah * 60 + am) - tapMins) - Math.abs((bh * 60 + bm) - tapMins);
              });
              toggleDoseLog(today, dList[0].doseId);
            }
          }
        } else if (act.action === 'pet_food' || act.action === 'pet_walk') {
          const pets = readArrayJSON('cal_pets_v1');
          const wPid = window.OmniStore.get('omnitask_widget_pet_id') || '';
          const targetPet = (wPid && pets.find(p => p && p.id === wPid)) || pets[0];
          if (targetPet) {
            const evs = readArrayJSON('omnitask_pet_events_v1');
            evs.unshift({
              id: 'pew_' + Date.now().toString(36),
              petId: targetPet.id,
              type: act.action === 'pet_food' ? 'Alimento' : 'Paseo',
              date: today,
              notes: 'Registrado desde widget'
            });
            window.OmniStore.set('omnitask_pet_events_v1', JSON.stringify(evs));
          }
        }
      });
      if (window.OmniTaskNative && typeof window.OmniTaskNative.clearSuiteWidgetPendingActions === 'function') {
        window.OmniTaskNative.clearSuiteWidgetPendingActions();
      }
      window.syncOmniTaskSuiteWidgets();
    } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('20-widget-suite-sync.js', _err); }
  };

  // Auto-sync cuando cambia localStorage o la app vuelve a primer plano
  try {
    const origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      origSetItem.apply(this, arguments);
      if (k && k !== 'omnitask_update_dismissed') scheduleSync();
    };
  } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('20-widget-suite-sync.js', _err); }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) scheduleSync();
  });
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(window.syncOmniTaskSuiteWidgets, 900);
  });
})();
