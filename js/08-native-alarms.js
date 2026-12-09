// PROGRAMADOR DE ALARMAS NATIVAS ANDROID (AlarmManager + OmniTaskAlarmReceiver)
    (function () {
      function hashAlarmId(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
          h ^= str.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return (Math.abs(h) % 900000) + 10000;
      }

      let pendingNotifAction = null;
      let autoAlarmRefreshTimer = null;

      function hasAnyUserAlarmEnabled() {
        try {
          if (typeof dayDataMap === 'object' && dayDataMap) {
            for (const arr of Object.values(dayDataMap)) {
              if (Array.isArray(arr) && arr.some(it => it && it.alarmEnabled)) return true;
            }
          }
          if (typeof getAllUnifiedHealthControls === 'function') {
            if (getAllUnifiedHealthControls(true).some(c => c && !c.attended && c.alarmEnabled)) return true;
          }
          if (Array.isArray(medications) && medications.some(m => m && m.alarmEnabled)) return true;
          const bt = (typeof getBabyTrackerDataSafe === 'function') ? getBabyTrackerDataSafe() : null;
          if (bt && Array.isArray(bt.babies)) {
            for (const b of bt.babies) {
              if (b && b.health && Array.isArray(b.health.medications) && b.health.medications.some(m => m && m.alarmEnabled)) return true;
            }
          }
          const vList = JSON.parse(localStorage.getItem('cal_vehicles_v1') || '[]');
          if (Array.isArray(vList) && vList.some(v => v && v.alarmEnabled)) return true;
          const bList = JSON.parse(localStorage.getItem('cal_bills_v1') || '[]');
          if (Array.isArray(bList) && bList.some(b => b && !b.paid && b.due)) return true;
          const pList = JSON.parse(localStorage.getItem('cal_pets_v1') || '[]');
          if (Array.isArray(pList) && pList.some(p => Array.isArray(p?.events) && p.events.some(ev => ev && !ev.done && ev.date))) return true;
          if (localStorage.getItem('omnitask_weekly_summary_v1') !== '0') return true;
        } catch (e) {}
        return false;
      }

      window.scheduleAutoNativeAlarmsRefresh = function (forcePrompt = false) {
        const anyEnabled = hasAnyUserAlarmEnabled();
        if (anyEnabled) {
          try { localStorage.setItem('cal_native_alarms_enabled_v1', '1'); } catch (e) {}
        }
        try {
          if (!anyEnabled && localStorage.getItem('cal_native_alarms_enabled_v1') !== '1') return;
        } catch (e) { return; }
        if (autoAlarmRefreshTimer) clearTimeout(autoAlarmRefreshTimer);
        autoAlarmRefreshTimer = setTimeout(() => {
          if (typeof window.syncAllUpcomingNativeAlarms === 'function') {
            window.syncAllUpcomingNativeAlarms({ silent: true, requestPermissionIfNeeded: !!forcePrompt || anyEnabled });
          }
          if (forcePrompt && anyEnabled) {
            maybeOfferExactAlarmGuide();
          }
        }, 600);
      };

      window.updateNativeAlarmsStatusUI = function () {
        const badge = document.getElementById('native-alarms-count-badge');
        const permEl = document.getElementById('native-alarms-perm-label');
        const autoEl = document.getElementById('native-alarms-auto-label');
        if (!badge && !permEl && !autoEl) return;

        const isAndroidNative = !!(window.OmniTaskNative && typeof window.OmniTaskNative.scheduleNativeAlarm === 'function');
        let enabled = false;
        let lastCount = 0;
        try {
          enabled = localStorage.getItem('cal_native_alarms_enabled_v1') === '1';
          lastCount = parseInt(localStorage.getItem('cal_native_alarms_count_v1') || '0', 10) || 0;
        } catch (e) {}

        if (permEl) {
          if (!isAndroidNative) {
            permEl.textContent = '📱 Disponible en app Android';
            permEl.className = 'text-slate-400 font-semibold';
          } else {
            const hasPerm = typeof window.OmniTaskNative.hasNotificationPermission === 'function'
              ? !!window.OmniTaskNative.hasNotificationPermission()
              : true;
            permEl.textContent = hasPerm ? '🔔 Permiso activo' : '⚠️ Permiso sin conceder';
            permEl.className = hasPerm ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold';
          }
        }
        if (autoEl) {
          autoEl.textContent = enabled ? 'Auto: activo' : 'Auto: apagado';
          autoEl.className = enabled ? 'text-emerald-300 font-bold' : 'text-slate-400 font-semibold';
        }
        if (badge) {
          if (!enabled) {
            badge.textContent = 'Desactivadas';
            badge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700';
          } else {
            badge.textContent = `${lastCount} ${lastCount === 1 ? 'alerta activa' : 'alertas activas'}`;
            badge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/40';
          }
        }
        const exactBtn = document.getElementById('native-exact-alarm-btn');
        if (exactBtn) {
          const needsExact = isAndroidNative && typeof window.OmniTaskNative.hasExactAlarmPermission === 'function' && !window.OmniTaskNative.hasExactAlarmPermission();
          exactBtn.classList.toggle('hidden', !needsExact);
        }
        const batBtn = document.getElementById('native-battery-opt-btn');
        if (batBtn) {
          const needsBat = isAndroidNative && typeof window.OmniTaskNative.hasBatteryOptimizationIgnored === 'function' && !window.OmniTaskNative.hasBatteryOptimizationIgnored();
          batBtn.classList.toggle('hidden', !needsBat);
        }
      };

      window.requestExactAlarmFromSettings = function () {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.requestExactAlarmPermission === 'function') {
          window.OmniTaskNative.requestExactAlarmPermission();
        }
      };

      window.requestBatteryOptFromSettings = function () {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.openBatteryOptimizationSettings === 'function') {
          window.OmniTaskNative.openBatteryOptimizationSettings();
        }
      };

      window.consumeNativeMedTaken = function (jsonStr) {
        try {
          const items = JSON.parse(jsonStr || '[]');
          if (!Array.isArray(items) || !items.length) return;
          if (typeof getDosesForMedDate !== 'function' || typeof formatDateKey !== 'function' || typeof toggleDoseLog !== 'function') return;
          const nowDt = new Date();
          const todayKey = formatDateKey(nowDt.getFullYear(), nowDt.getMonth(), nowDt.getDate());
          const doses = getDosesForMedDate(todayKey, true, false) || [];
          let marked = 0;
          items.forEach(it => {
            const rawTitle = String(it && it.title || '').replace(/^Medicina:\s*/i, '').trim();
            if (!rawTitle) return;
            const match = doses.find(d => d && d.med && String(d.med.name || '').trim() === rawTitle);
            if (match && match.doseId) {
              const logs = (typeof medLogs === 'object' && medLogs && medLogs[todayKey]) ? medLogs[todayKey] : {};
              if (!(logs[match.doseId] && logs[match.doseId].taken)) {
                toggleDoseLog(todayKey, match.doseId);
                marked++;
              }
            }
          });
          if (marked > 0 && typeof showToast === 'function') {
            showToast('Toma registrada ✓', `${marked} ${marked === 1 ? 'dosis marcada' : 'dosis marcadas'} desde la notificación.`, 'fa-pills', 'text-emerald-400');
          }
        } catch (e) {}
      };

      window.onOmniTaskExactAlarmPermissionResult = function (granted) {
        window.updateNativeAlarmsStatusUI();
        if (granted) {
          if (typeof window.syncAllUpcomingNativeAlarms === 'function') {
            window.syncAllUpcomingNativeAlarms({ silent: true });
          }
          showToast('Alarmas exactas activadas ✓', 'Tus medicamentos, turnos y recordatorios sonarán puntuales.', 'fa-bell', 'text-emerald-400');
        } else {
          showToast('Permiso exacto pendiente', 'En Android 14+ activa "Alarmas y recordatorios" para máxima puntualidad.', 'fa-triangle-exclamation', 'text-amber-400');
        }
      };

      function maybeOfferExactAlarmGuide() {
        try {
          if (!(window.OmniTaskNative && typeof window.OmniTaskNative.hasExactAlarmPermission === 'function')) return;
          if (window.OmniTaskNative.hasExactAlarmPermission()) return;
          if (localStorage.getItem('omnitask_exact_alarm_prompted_v1') === '1') return;
          localStorage.setItem('omnitask_exact_alarm_prompted_v1', '1');
          if (typeof showConfirmModal === 'function') {
            showConfirmModal(
              '⏰ Activar alarmas exactas',
              'En Android 14 o superior debes permitir "Alarmas y recordatorios" para que tus medicamentos, turnos y alertas suenen puntuales incluso con la pantalla bloqueada.',
              () => window.requestExactAlarmFromSettings(),
              'Activar ahora'
            );
          }
        } catch (e) {}
      }

      window.onOmniTaskNotifPermissionResult = function (granted) {
        const act = pendingNotifAction;
        pendingNotifAction = null;
        window.updateNativeAlarmsStatusUI();
        if (!granted) {
          showToast('Permiso denegado', 'Activa las Notificaciones en Ajustes del teléfono para recibir alarmas.', 'fa-triangle-exclamation', 'text-rose-400');
          return;
        }
        if (act === 'test10s') window.testNativeAlarm10s();
        else if (act === 'syncAll') window.syncAllUpcomingNativeAlarms();
      };

      function ensureNotifPermissionOrDefer(actionName) {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.hasNotificationPermission === 'function') {
          if (!window.OmniTaskNative.hasNotificationPermission()) {
            pendingNotifAction = actionName;
            if (typeof window.OmniTaskNative.requestNotificationPermission === 'function') {
              window.OmniTaskNative.requestNotificationPermission();
            }
            return false;
          }
        }
        return true;
      }

      window.testNativeAlarm10s = function () {
        if (!(window.OmniTaskNative && typeof window.OmniTaskNative.scheduleNativeAlarm === 'function')) {
          showToast('Solo en Android APK', 'La alarma nativa con app cerrada funciona dentro de la app instalada en Android.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        if (!ensureNotifPermissionOrDefer('test10s')) return;
        const triggerMs = Date.now() + 10000;
        const ok = window.OmniTaskNative.scheduleNativeAlarm(
          99901,
          '🔔 Prueba de Alarma OmniTask',
          '¡Funcionó! La alerta sonó con el sistema nativo de Android.',
          triggerMs
        );
        if (ok) {
          const needsExact = typeof window.OmniTaskNative.hasExactAlarmPermission === 'function' && !window.OmniTaskNative.hasExactAlarmPermission();
          if (needsExact) {
            showToast('Alarma en 10s (sin permiso exacto)', 'Activa "Alarmas y recordatorios" en Ajustes para que suene puntual con pantalla bloqueada.', 'fa-triangle-exclamation', 'text-amber-400');
          } else {
            showToast('Alarma en 10 segundos', 'Cierra OmniTask por completo y bloquea la pantalla para probarla.', 'fa-bell', 'text-amber-400');
          }
        } else {
          showToast('No se pudo programar', 'Verifica que las notificaciones estén activadas en tu teléfono.', 'fa-triangle-exclamation', 'text-rose-400');
        }
      };

      window.disableAllNativeAlarms = function () {
        try {
          localStorage.setItem('cal_native_alarms_enabled_v1', '0');
          localStorage.setItem('cal_native_alarms_count_v1', '0');
        } catch (e) {}
        if (window.OmniTaskNative && typeof window.OmniTaskNative.cancelAllNativeAlarms === 'function') {
          window.OmniTaskNative.cancelAllNativeAlarms();
        }
        window.updateNativeAlarmsStatusUI();
        showToast('Alarmas canceladas', 'Se desactivaron todas las alarmas nativas programadas.', 'fa-bell-slash', 'text-amber-400');
      };

      window.syncAllUpcomingNativeAlarms = function (opts = {}) {
        const silent = !!(opts && opts.silent);
        const reqPerm = !!(opts && opts.requestPermissionIfNeeded);
        if (!(window.OmniTaskNative && typeof window.OmniTaskNative.scheduleNativeAlarm === 'function')) {
          if (!silent) showToast('Solo en Android APK', 'Disponible en la versión Android instalada desde Play Store.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        if ((!silent || reqPerm) && !ensureNotifPermissionOrDefer('syncAll')) return;
        if (silent && !reqPerm && window.OmniTaskNative.hasNotificationPermission && !window.OmniTaskNative.hasNotificationPermission()) return;
        try { localStorage.setItem('cal_native_alarms_enabled_v1', '1'); } catch (e) {}
        if (typeof window.OmniTaskNative.cancelAllNativeAlarms === 'function') {
          window.OmniTaskNative.cancelAllNativeAlarms();
        }
        const safeSchedule = (id, title, body, ts) => {
          try {
            return !!(window.OmniTaskNative && typeof window.OmniTaskNative.scheduleNativeAlarm === 'function' && window.OmniTaskNative.scheduleNativeAlarm(id, title, body, ts));
          } catch (e) { return false; }
        };
        let count = 0;
        const now = Date.now();
        const horizonMs = now + 30 * 86400000;

        // 1. Turnos, Eventos/Cumpleaños y Notas (solo los que tengan alarmEnabled = true, a la hora elegida)
        try {
          if (typeof dayDataMap === 'object' && dayDataMap) {
            Object.entries(dayDataMap).forEach(([dk, arr]) => {
              if (!/^\d{4}-\d{2}-\d{2}$/.test(dk) || !Array.isArray(arr)) return;
              const [y, m, d] = dk.split('-').map(Number);
              arr.forEach(item => {
                if (!item || !item.alarmEnabled) return;
                const chosenTime = item.alarmTime || (item.isShift ? item.shiftStart : (item.noteTime || '09:00')) || '09:00';
                const [hh, mm] = String(chosenTime).split(':').map(Number);
                if (!Number.isFinite(hh) || !Number.isFinite(mm)) return;
                const ts = new Date(y, m - 1, d, hh, mm, 0).getTime();
                if (ts <= now || ts > horizonMs) return;

                if (item.isShift && !item.shiftStatus) {
                  const id = hashAlarmId(`shift_${dk}_${item.id || chosenTime}`);
                  if (window.OmniTaskNative.scheduleNativeAlarm(id, `Turno: ${item.title || item.shiftType || 'Turno'}`, item.shiftStart ? `Comienza a las ${item.shiftStart} hrs.` : `Alarma ${chosenTime} hrs.`, ts)) count++;
                } else if (item.isBirthday || item.isEvent || (Array.isArray(item.eventTypes) && item.eventTypes.length > 0)) {
                  const emoji = item.isBirthday ? '🎂' : '🥂';
                  const title = item.title || item.text || 'Evento';
                  const id = hashAlarmId(`evt_${dk}_${item.id || title}`);
                  if (window.OmniTaskNative.scheduleNativeAlarm(id, `${emoji} ${title}`, `Hoy ${dk} · ${chosenTime} hrs.`, ts)) count++;
                } else if (!item.isDayMarker && !item.isDayOff) {
                  const title = item.title || item.text || 'Nota';
                  const id = hashAlarmId(`note_${dk}_${item.id || chosenTime}`);
                  if (window.OmniTaskNative.scheduleNativeAlarm(id, `🗒 ${title}`, item.description ? item.description.slice(0, 80) : `Alarma programada ${chosenTime} hrs.`, ts)) count++;
                }
              });
            });
          }
        } catch (e) {}

        // 2. Controles de Salud (adulto y bebé, solo los que tengan alarmEnabled = true, a la hora elegida)
        try {
          if (typeof getAllUnifiedHealthControls === 'function') {
            getAllUnifiedHealthControls(true).forEach(ctrl => {
              if (!ctrl || !ctrl.date || ctrl.attended || !ctrl.alarmEnabled) return;
              const [y, m, d] = ctrl.date.split('-').map(Number);
              const chosenTime = ctrl.alarmTime || ctrl.time || '08:00';
              const [hh, mm] = String(chosenTime).split(':').map(Number);
              if (!Number.isFinite(hh) || !Number.isFinite(mm)) return;
              const ts = new Date(y, m - 1, d, hh, mm, 0).getTime();
              if (ts > now && ts <= horizonMs) {
                const id = hashAlarmId(`ctrl_${ctrl.id || ctrl.date}`);
                if (window.OmniTaskNative.scheduleNativeAlarm(id, `Control: ${ctrl.person || ctrl.name}`, `Cita a las ${ctrl.time || chosenTime}${ctrl.location ? ' · ' + ctrl.location : ''}`, ts)) count++;
              }
            });
          }
        } catch (e) {}

        // 3. Dosis de medicamentos (adulto y bebé, solo los que tengan alarmEnabled = true)
        try {
          if (typeof getDosesForMedDate === 'function' && typeof formatDateKey === 'function') {
            for (let offset = 0; offset <= 7; offset++) {
              const dt = new Date(now + offset * 86400000);
              const dk = formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
              getDosesForMedDate(dk, true, false).forEach(item => {
                if (!item || !item.med || !item.med.alarmEnabled) return;
                const [hh, mm] = String(item.time || '').split(':').map(Number);
                if (!Number.isFinite(hh) || !Number.isFinite(mm)) return;
                const ts = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), hh, mm, 0).getTime();
                if (ts > now && ts <= horizonMs) {
                  const id = hashAlarmId(`med_${dk}_${item.doseId}`);
                  if (window.OmniTaskNative.scheduleNativeAlarm(id, `Medicina: ${item.med.name}`, `Dosis programada a las ${item.time} hrs.`, ts)) count++;
                }
              });
            }
          }
        } catch (e) {}

        // 4. Vehículos (solo los que tengan alarmEnabled = true, a la hora elegida el día y 3 días antes)
        try {
          const vList = JSON.parse(localStorage.getItem('cal_vehicles_v1') || '[]');
          if (Array.isArray(vList)) {
            vList.forEach(v => {
              if (!v || !v.alarmEnabled) return;
              const chosenTime = v.alarmTime || '09:00';
              const [hh, mm] = String(chosenTime).split(':').map(Number);
              const aH = Number.isFinite(hh) ? hh : 9;
              const aM = Number.isFinite(mm) ? mm : 0;
              [
                { lbl: 'Revisión Técnica', dt: v.prtDate },
                { lbl: 'Permiso de Circulación', dt: v.permisoDate },
                { lbl: 'SOAP', dt: v.soapDate },
                { lbl: 'Cambio de Aceite', dt: v.oilDate }
              ].forEach(it => {
                if (!it.dt || !/^\d{4}-\d{2}-\d{2}$/.test(it.dt)) return;
                const [y, m, d] = it.dt.split('-').map(Number);
                const tsDay = new Date(y, m - 1, d, aH, aM, 0).getTime();
                const ts3d = tsDay - (3 * 86400000);
                [tsDay, ts3d].forEach((ts, idx) => {
                  if (ts > now && ts <= horizonMs) {
                    const id = hashAlarmId(`veh_${v.id}_${it.lbl}_${idx}`);
                    if (window.OmniTaskNative.scheduleNativeAlarm(id, `🚗 ${it.lbl}: ${v.name}`, `${v.plate ? v.plate + ' · ' : ''}Vence el ${it.dt}`, ts)) count++;
                  }
                });
              });
            });
          }
        } catch (e) {}

        // 5. Cuentas por pagar (día de vencimiento y 2 días antes a las 09:00)
        try {
          const bList = JSON.parse(localStorage.getItem('cal_bills_v1') || '[]');
          if (Array.isArray(bList)) {
            bList.forEach(b => {
              if (!b || b.paid || !b.due || !/^\d{4}-\d{2}-\d{2}$/.test(b.due)) return;
              const [y, m, d] = b.due.split('-').map(Number);
              const tsDay = new Date(y, m - 1, d, 9, 0, 0).getTime();
              const ts2d = tsDay - (2 * 86400000);
              [tsDay, ts2d].forEach((ts, idxB) => {
                if (ts > now && ts <= horizonMs) {
                  const id = hashAlarmId(`bill_${b.id}_${idxB}`);
                  if (safeSchedule(id, `💸 Cuenta por pagar: ${b.name || 'Cuenta'}`, `Vence el ${b.due}${b.amount ? ' · $' + Math.round(b.amount).toLocaleString('es-CL') : ''}`, ts)) count++;
                }
              });
            });
          }
        } catch (e) {}

        // 6. Mascotas: vacunas, antiparasitarios y controles (día y 2 días antes a las 09:00)
        try {
          const pList = JSON.parse(localStorage.getItem('cal_pets_v1') || '[]');
          if (Array.isArray(pList)) {
            pList.forEach(p => {
              (Array.isArray(p?.events) ? p.events : []).forEach(ev => {
                if (!ev || ev.done || !ev.date || !/^\d{4}-\d{2}-\d{2}$/.test(ev.date)) return;
                const [y, m, d] = ev.date.split('-').map(Number);
                const tsDay = new Date(y, m - 1, d, 9, 0, 0).getTime();
                const ts2d = tsDay - (2 * 86400000);
                [tsDay, ts2d].forEach((ts, idxP) => {
                  if (ts > now && ts <= horizonMs) {
                    const id = hashAlarmId(`pet_${p.id}_${ev.id}_${idxP}`);
                    if (safeSchedule(id, `🐾 ${p.name || 'Mascota'}: ${ev.title || 'Control'}`, `${ev.type || 'Recordatorio'} · Fecha ${ev.date}`, ts)) count++;
                  }
                });
              });
            });
          }
        } catch (e) {}

        // 7. Resumen dominical (próximos 4 domingos a las 20:00)
        try {
          if (localStorage.getItem('omnitask_weekly_summary_v1') !== '0') {
            const baseNow = new Date();
            const daysToSun = (7 - baseNow.getDay()) % 7;
            for (let w = 0; w < 4; w++) {
              const sun = new Date(baseNow.getFullYear(), baseNow.getMonth(), baseNow.getDate() + daysToSun + (w * 7), 20, 0, 0);
              const sunTs = sun.getTime();
              if (sunTs > now && sunTs <= horizonMs) {
                const sunIso = `${sun.getFullYear()}-${String(sun.getMonth() + 1).padStart(2, '0')}-${String(sun.getDate()).padStart(2, '0')}`;
                const summaryBody = typeof window.buildWeeklySummaryText === 'function'
                  ? window.buildWeeklySummaryText(new Date(sun.getFullYear(), sun.getMonth(), sun.getDate() + 1))
                  : 'Revisa tus turnos, cuentas por vencer y pendientes de la semana en OmniTask.';
                const id = hashAlarmId(`weekly_summary_${sunIso}`);
                if (safeSchedule(id, '📅 Resumen de tu semana en OmniTask', summaryBody, sunTs)) count++;
              }
            }
          }
        } catch (e) {}

        if (typeof window.syncOmniTaskWidgetData === 'function') window.syncOmniTaskWidgetData();
        try { localStorage.setItem('cal_native_alarms_count_v1', String(count)); } catch (e) {}
        window.updateNativeAlarmsStatusUI();
        if (!silent) {
          try { if (window.OmniTaskNative && typeof window.OmniTaskNative.logAnalyticsEvent === 'function') window.OmniTaskNative.logAnalyticsEvent('alarm_synced', String(count)); } catch (_) {}
          const needsExact = count > 0 && typeof window.OmniTaskNative.hasExactAlarmPermission === 'function' && !window.OmniTaskNative.hasExactAlarmPermission();
          if (needsExact) {
            showToast(`${count} alertas (activa permiso exacto)`, 'Pulsa "Permitir alarmas exactas" en Ajustes para que no se retrasen en reposo.', 'fa-triangle-exclamation', 'text-amber-400');
          } else {
            showToast(count > 0 ? 'Alarmas programadas' : 'Sin alertas pendientes', count > 0 ? `Se activaron ${count} alertas nativas en Android (con actualización automática).` : 'No hay turnos, eventos, notas con hora, medicinas ni vencimientos próximos.', 'fa-bell', count > 0 ? 'text-emerald-400' : 'text-amber-400');
          }
        }
      };
      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
          try {
            if (hasAnyUserAlarmEnabled() || localStorage.getItem('cal_native_alarms_enabled_v1') === '1') {
              window.syncAllUpcomingNativeAlarms({ silent: true });
            }
          } catch (e) {}
        }, 3500);
      });
    })();
