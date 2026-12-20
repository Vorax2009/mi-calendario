// ===== MÓDULO 34: RESPALDOS, IMPORTACIÓN, EXPORTACIÓN Y COMPARTIR =====
    function buildFullOmniTaskBackup() {
      let tabVis = undefined;
      let btCloudCfg = undefined;
      try {
        const rawVis = window.OmniStore.get('cal_tab_visibility');
        if (rawVis) tabVis = JSON.parse(rawVis);
      } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      try {
        const rawBtSync = window.OmniStore.get('cal_baby_cloud_sync_v1');
        if (rawBtSync) btCloudCfg = JSON.parse(rawBtSync);
      } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      const btState = typeof getBabyTrackerDataSafe === 'function'
        ? getBabyTrackerDataSafe()
        : (typeof window.getBabyTrackerState === 'function' ? window.getBabyTrackerState() : undefined);
      return {
        app: 'OmniTask',
        version: 3,
        exportedAt: new Date().toISOString(),
        calendar: dayDataMap,
        medications,
        medicationLogs: medLogs,
        healthControls,
        babyTracker: btState,
        settings: {
          theme: appTheme,
          timeFormat: timeFormat === 'ampm' ? '12h' : '24h',
          weekStart: weekStart === 0 ? 'sunday' : 'monday',
          holidayCountryMode: holidayCountryMode || 'AUTO',
          holidaysEnabled: holidaysEnabled,
          tabVisibility: tabVis,
          gcalExportPrefs: typeof getGoogleCalExportPrefs === 'function' ? getGoogleCalExportPrefs() : undefined,
          babyCloudSync: btCloudCfg,
          vehicles: (() => { try { return window.otSafeParseJSON(window.OmniStore.get('cal_vehicles_v1'), []); } catch (e) { return []; } })(),
          bills: (() => { try { return window.otSafeParseJSON(window.OmniStore.get('cal_bills_v1'), []); } catch (e) { return []; } })(),
          pets: (() => { try { return window.otSafeParseJSON(window.OmniStore.get('cal_pets_v1'), []); } catch (e) { return []; } })(),
          navPosition: (() => { try { return window.OmniStore.get('omnitask_nav_position_v1') || 'bottom'; } catch (e) { return 'bottom'; } })(),
          navFeedback: (() => { try { return window.OmniStore.get('omnitask_nav_feedback_v1') || 'both'; } catch (e) { return 'both'; } })(),
          shiftsCloudSync: (() => { try { const raw = window.OmniStore.get('cal_shifts_cloud_sync_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })(),
          weeklySummaryEnabled: (() => { try { return window.OmniStore.get('omnitask_weekly_summary_v1') !== '0'; } catch (e) { return true; } })(),
          weeklyHoursGoal: (() => { try { const v = window.OmniStore.get('cal_weekly_hours_goal_v1'); return v !== null ? Number(v) : undefined; } catch (e) { return undefined; } })(),
          healthPatients: (() => { try { const raw = window.OmniStore.get('mimedicina_patients_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })(),
          sharedRooms: (() => { try { const raw = window.OmniStore.get('omnitask_shared_rooms_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })(),
          shiftProfiles: (() => { try { const raw = window.OmniStore.get('cal_shift_profiles_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })(),
          billProfiles: (() => { try { const raw = window.OmniStore.get('cal_bill_profiles_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })(),
          vehicleOwners: (() => { try { const raw = window.OmniStore.get('omnitask_veh_owners_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })(),
          activeVehicleOwner: (() => { try { return window.OmniStore.get('omnitask_veh_active_owner_v1') || undefined; } catch (e) { return undefined; } })(),
          fitnessProfiles: (() => { try { const raw = window.OmniStore.get('omnitask_fitness_profiles_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })(),
          activeFitnessProfile: (() => { try { return window.OmniStore.get('omnitask_fitness_active_v1') || undefined; } catch (e) { return undefined; } })(),
          fitnessLogs: (() => { try { const raw = window.OmniStore.get('omnitask_fitness_logs_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })(),
          masterProfiles: (() => { try { const raw = window.OmniStore.get('omnitask_master_profiles_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })()
        }
      };
    }

    function mergeArrayById(existingArr, incomingArr) {
      const out = Array.isArray(existingArr) ? existingArr.slice() : [];
      const seen = new Set(out.map(x => x && x.id).filter(Boolean));
      (Array.isArray(incomingArr) ? incomingArr : []).forEach(item => {
        if (item && (!item.id || !seen.has(item.id))) {
          if (item.id) seen.add(item.id);
          out.push(item);
        }
      });
      return out;
    }

    function restoreOmniTaskSettings(settingsObj, opts = {}) {
      const mergeProfiles = !!(opts && opts.mergeProfiles);
      if (!settingsObj || typeof settingsObj !== 'object') return;
      try {
        if (settingsObj.theme === 'light' || settingsObj.theme === 'dark') {
          if (typeof setAppTheme === 'function') setAppTheme(settingsObj.theme);
        }
        // Acepta el formato nuevo ('12h'/'24h', 'sunday'/'monday') y el que escribían respaldos antiguos ('ampm'/'24', '0'/'1')
        const tf = String(settingsObj.timeFormat || '');
        if (tf === '12h' || tf === 'ampm' || tf === '24h' || tf === '24') {
          timeFormat = (tf === '12h' || tf === 'ampm') ? 'ampm' : '24';
          try { window.OmniStore.set('cal_time_format', timeFormat); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
        }
        const ws = String(settingsObj.weekStart || '');
        if (ws === 'sunday' || ws === 'monday' || ws === '0' || ws === '1') {
          weekStart = (ws === 'sunday' || ws === '0') ? 0 : 1;
          try { window.OmniStore.set('cal_week_start', String(weekStart)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
        }
        if (typeof settingsObj.holidayCountryMode === 'string' && (settingsObj.holidayCountryMode === 'AUTO' || HOLIDAY_COUNTRIES[settingsObj.holidayCountryMode])) {
          holidayCountryMode = settingsObj.holidayCountryMode;
          try { window.OmniStore.set(HOLIDAY_COUNTRY_STORAGE_KEY, holidayCountryMode); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
        }
        if (typeof settingsObj.holidaysEnabled === 'boolean') {
          holidaysEnabled = settingsObj.holidaysEnabled;
          try { window.OmniStore.set(HOLIDAY_ENABLED_STORAGE_KEY, String(holidaysEnabled)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
        }
        if (typeof renderWeekdayHeader === 'function') renderWeekdayHeader();
        if (typeof syncHolidayUIControls === 'function') syncHolidayUIControls();
        if (settingsObj.tabVisibility && typeof settingsObj.tabVisibility === 'object') {
          window.OmniStore.set('cal_tab_visibility', JSON.stringify(settingsObj.tabVisibility));
          if (typeof applyTabVisibility === 'function') applyTabVisibility();
        }
        const safeSetBackupKey = (k, val) => {
          try {
            window.OmniStore.set(k, JSON.stringify(val));
          } catch (err) {
            console.warn('Error guardando clave de respaldo:', k, err);
            if (typeof showToast === 'function') showToast('Espacio lleno', 'No se pudo guardar ' + k + ' por límite de almacenamiento.', 'fa-triangle-exclamation', 'text-amber-400');
          }
        };
        if (settingsObj.gcalExportPrefs && typeof settingsObj.gcalExportPrefs === 'object') {
          safeSetBackupKey('cal_gcal_export_prefs_v1', settingsObj.gcalExportPrefs);
        }
        if (settingsObj.babyCloudSync && typeof settingsObj.babyCloudSync === 'object' && settingsObj.babyCloudSync.dbUrl && settingsObj.babyCloudSync.roomCode) {
          safeSetBackupKey('cal_baby_cloud_sync_v1', settingsObj.babyCloudSync);
        }
        if (Array.isArray(settingsObj.bills)) {
          const nextBills = mergeProfiles ? mergeArrayById(window.otSafeParseJSON(window.OmniStore.get('cal_bills_v1'), []), settingsObj.bills) : settingsObj.bills;
          safeSetBackupKey('cal_bills_v1', nextBills);
          if (typeof renderBillsView === 'function') renderBillsView();
        }
        if (Array.isArray(settingsObj.pets)) {
          const nextPets = mergeProfiles ? mergeArrayById(window.otSafeParseJSON(window.OmniStore.get('cal_pets_v1'), []), settingsObj.pets) : settingsObj.pets;
          safeSetBackupKey('cal_pets_v1', nextPets);
          if (typeof renderPetsView === 'function') renderPetsView();
        }
        if (Array.isArray(settingsObj.vehicles)) {
          const nextVeh = mergeProfiles ? mergeArrayById(window.otSafeParseJSON(window.OmniStore.get('cal_vehicles_v1'), []), settingsObj.vehicles) : settingsObj.vehicles;
          safeSetBackupKey('cal_vehicles_v1', nextVeh);
          if (typeof renderVehiclesView === 'function') renderVehiclesView();
        }
        if (settingsObj.navPosition === 'top' || settingsObj.navPosition === 'bottom') {
          try { window.OmniStore.set('omnitask_nav_position_v1', settingsObj.navPosition); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
          if (typeof applyNavPosition === 'function') applyNavPosition(settingsObj.navPosition);
        }
        if (typeof settingsObj.weeklySummaryEnabled === 'boolean') {
          try { window.OmniStore.set('omnitask_weekly_summary_v1', settingsObj.weeklySummaryEnabled ? '1' : '0'); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
        }
        if (typeof settingsObj.weeklyHoursGoal === 'number' && !Number.isNaN(settingsObj.weeklyHoursGoal)) {
          try { window.OmniStore.set('cal_weekly_hours_goal_v1', String(settingsObj.weeklyHoursGoal)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
        }
        if (settingsObj.healthPatients && typeof settingsObj.healthPatients === 'object') {
          let nextHp = settingsObj.healthPatients;
          if (mergeProfiles) {
            const curHp = window.otSafeParseJSON(window.OmniStore.get('mimedicina_patients_v1'), {"activePatientId":"","patients":[]});
            nextHp = Object.assign({}, curHp, { patients: mergeArrayById(curHp.patients, settingsObj.healthPatients.patients) });
            if (!nextHp.activePatientId) nextHp.activePatientId = settingsObj.healthPatients.activePatientId || '';
          }
          safeSetBackupKey('mimedicina_patients_v1', nextHp);
          if (typeof window.renderHealthPatientsBar === 'function') window.renderHealthPatientsBar();
        }
        if (Array.isArray(settingsObj.sharedRooms)) {
          const nextRooms = mergeProfiles ? mergeArrayById(window.otSafeParseJSON(window.OmniStore.get('omnitask_shared_rooms_v1'), []), settingsObj.sharedRooms) : settingsObj.sharedRooms;
          safeSetBackupKey('omnitask_shared_rooms_v1', nextRooms);
        }
        if (settingsObj.shiftProfiles && typeof settingsObj.shiftProfiles === 'object') {
          let nextSp = settingsObj.shiftProfiles;
          if (mergeProfiles) {
            const curSp = window.otSafeParseJSON(window.OmniStore.get('cal_shift_profiles_v1'), {"activeProfileId":"","profiles":[]});
            nextSp = Object.assign({}, curSp, { profiles: mergeArrayById(curSp.profiles, settingsObj.shiftProfiles.profiles) });
            if (!nextSp.activeProfileId) nextSp.activeProfileId = settingsObj.shiftProfiles.activeProfileId || '';
          }
          safeSetBackupKey('cal_shift_profiles_v1', nextSp);
          if (typeof window.renderShiftProfilesBar === 'function') window.renderShiftProfilesBar();
        }
        if (settingsObj.billProfiles && typeof settingsObj.billProfiles === 'object') {
          let nextBp = settingsObj.billProfiles;
          if (mergeProfiles) {
            const curBp = window.otSafeParseJSON(window.OmniStore.get('cal_bill_profiles_v1'), {"activeProfileId":"","profiles":[]});
            nextBp = Object.assign({}, curBp, { profiles: mergeArrayById(curBp.profiles, settingsObj.billProfiles.profiles) });
            if (!nextBp.activeProfileId) nextBp.activeProfileId = settingsObj.billProfiles.activeProfileId || '';
          }
          safeSetBackupKey('cal_bill_profiles_v1', nextBp);
          if (typeof window.renderBillProfilesBar === 'function') window.renderBillProfilesBar();
        }
        if (Array.isArray(settingsObj.vehicleOwners)) {
          const nextVo = mergeProfiles ? mergeArrayById(window.otSafeParseJSON(window.OmniStore.get('omnitask_veh_owners_v1'), []), settingsObj.vehicleOwners) : settingsObj.vehicleOwners;
          safeSetBackupKey('omnitask_veh_owners_v1', nextVo);
        }
        if (!mergeProfiles && typeof settingsObj.activeVehicleOwner === 'string') {
          try { window.OmniStore.set('omnitask_veh_active_owner_v1', settingsObj.activeVehicleOwner); } catch (e) { /* ok */ }
        }
        if (Array.isArray(settingsObj.fitnessProfiles)) {
          const nextFp = mergeProfiles ? mergeArrayById(window.otSafeParseJSON(window.OmniStore.get('omnitask_fitness_profiles_v1'), []), settingsObj.fitnessProfiles) : settingsObj.fitnessProfiles;
          safeSetBackupKey('omnitask_fitness_profiles_v1', nextFp);
        }
        if (!mergeProfiles && typeof settingsObj.activeFitnessProfile === 'string') {
          try { window.OmniStore.set('omnitask_fitness_active_v1', settingsObj.activeFitnessProfile); } catch (e) { /* ok */ }
        }
        if (settingsObj.fitnessLogs && typeof settingsObj.fitnessLogs === 'object') {
          const nextLogs = mergeProfiles ? Object.assign({}, window.otSafeParseJSON(window.OmniStore.get('omnitask_fitness_logs_v1'), {}), settingsObj.fitnessLogs) : settingsObj.fitnessLogs;
          safeSetBackupKey('omnitask_fitness_logs_v1', nextLogs);
        }
        if (settingsObj.masterProfiles && typeof settingsObj.masterProfiles === 'object') {
          let nextMp = settingsObj.masterProfiles;
          if (mergeProfiles) {
            const curMp = window.otSafeParseJSON(window.OmniStore.get('omnitask_master_profiles_v1'), {"activeId":"","profiles":[]});
            nextMp = Object.assign({}, curMp, { profiles: mergeArrayById(curMp.profiles, settingsObj.masterProfiles.profiles) });
            if (!nextMp.activeId) nextMp.activeId = settingsObj.masterProfiles.activeId || '';
          }
          safeSetBackupKey('omnitask_master_profiles_v1', nextMp);
        }
        if (typeof settingsObj.navFeedback === 'string') {
          try { window.OmniStore.set('omnitask_nav_feedback_v1', settingsObj.navFeedback); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
        }
        if (settingsObj.shiftsCloudSync && typeof settingsObj.shiftsCloudSync === 'object' && settingsObj.shiftsCloudSync.roomCode) {
          safeSetBackupKey('cal_shifts_cloud_sync_v1', settingsObj.shiftsCloudSync);
        }
      } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
    }

    function chooseBackupFilenamePrompt(dateStr) {
      return new Promise(resolve => {
        if (typeof document === 'undefined' || !document.body) {
          resolve(`backup_omnitask_${dateStr}.json`);
          return;
        }
        let modal = document.getElementById('ot-backup-mode-modal');
        if (!modal) {
          modal = document.createElement('div');
          modal.id = 'ot-backup-mode-modal';
          modal.className = 'hidden fixed inset-0 z-[97] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4';
          modal.innerHTML = `
            <div class="w-full max-w-xs rounded-2xl bg-[#16181e] border border-slate-700/70 shadow-2xl p-4 space-y-3">
              <div class="flex items-center justify-between">
                <h3 class="text-sm font-black text-white">Guardar copia de seguridad</h3>
                <button type="button" data-bm-close="1" class="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold">Cerrar</button>
              </div>
              <p class="text-[11px] text-slate-400">Elige si prefieres usar un archivo único para sobrescribir o crear uno nuevo con la fecha de hoy.</p>
              <div class="space-y-2">
                <button type="button" data-bm-choice="single" class="w-full text-left px-3 py-2.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 transition">
                  <div class="text-xs font-black text-white">Sobrescribir copia única</div>
                  <div class="text-[11px] text-sky-300">backup_omnitask.json</div>
                </button>
                <button type="button" data-bm-choice="dated" class="w-full text-left px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 transition">
                  <div class="text-xs font-black text-white">Crear copia nueva con fecha</div>
                  <div id="ot-bm-dated-lbl" class="text-[11px] text-slate-400"></div>
                </button>
              </div>
            </div>`;
          document.body.appendChild(modal);
        }
        const datedLbl = document.getElementById('ot-bm-dated-lbl');
        if (datedLbl) datedLbl.textContent = `backup_omnitask_${dateStr}.json`;

        const cleanup = (val) => {
          modal.classList.add('hidden');
          window.otSetClick(modal, null);
          resolve(val);
        };
        window.otSetClick(modal, (e) => {
          if (e.target === modal || e.target.closest('[data-bm-close]')) {
            cleanup(null);
            return;
          }
          const ch = e.target.closest('[data-bm-choice]');
          if (ch) {
            const mode = ch.getAttribute('data-bm-choice');
            cleanup(mode === 'single' ? 'backup_omnitask.json' : `backup_omnitask_${dateStr}.json`);
          }
        });
        modal.classList.remove('hidden');
      });
    }

    async function exportDataJSON(options = {}) {
      const isAutoBackup = options && options.auto === true;
      const backup = buildFullOmniTaskBackup();
      const jsonStr = JSON.stringify(backup, null, 2);
      if (isAutoBackup) {
        try {
          await OmniTaskIDB.set(SAFETY_UNDO_BACKUP_KEY, jsonStr);
          try { window.OmniStore.remove(SAFETY_UNDO_BACKUP_KEY); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
          if (typeof syncUndoSafetyBackupButton === 'function') syncUndoSafetyBackupButton();
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
        return;
      }
      const dateStr = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const fileName = (options && options.fileName) || await chooseBackupFilenamePrompt(dateStr);
      if (!fileName) return;
      try { window.OmniStore.set(LAST_BACKUP_KEY, String(Date.now())); } catch (error) { /* sin acceso */ }
      updateStorageStatus();
      updateBackupReminderDot();
      if (typeof window.deliverOmniTaskFile === 'function') {
        const res = await window.deliverOmniTaskFile({
          content: jsonStr,
          fileName,
          mimeType: 'application/json;charset=utf-8',
          title: 'Respaldo Completo OmniTask',
          preferShare: !!(window.OmniTaskNative || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()))
        });
        if (res && res.aborted) return;
      }
      showToast('Exportación Exitosa', 'Respaldo completo descargado (calendario, turnos, salud, bebé y ajustes).', 'fa-file-export', 'text-teal-400');
    }

    // [Modularizado en js/23-pdf-export.js]
    const DELETED_SHIFT_IDS_KEY = 'cal_deleted_shift_ids_v1';
    function getPrunedDeletedShiftIds() {
      const cutoff = Date.now() - (90 * 86400000);
      let map = {};
      try {
        const raw = window.otSafeParseJSON(window.OmniStore.get(DELETED_SHIFT_IDS_KEY), {});
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          Object.keys(raw).forEach(k => {
            if (Number(raw[k]) >= cutoff) map[k] = Number(raw[k]);
          });
        }
      } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      return map;
    }
    function recordDeletedShiftIds(ids) {
      if (!Array.isArray(ids) || ids.length === 0) return;
      const map = getPrunedDeletedShiftIds();
      const now = Date.now();
      ids.forEach(id => { if (id) map[String(id)] = now; });
      try { window.OmniStore.set(DELETED_SHIFT_IDS_KEY, JSON.stringify(map)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
    }
    const SAFETY_UNDO_BACKUP_KEY = 'cal_safety_undo_backup_v1';
    const OmniTaskIDB = (function () {
      const DB_NAME = 'omnitask_storage_v1';
      const STORE = 'kv';
      function openDb() {
        return new Promise((resolve, reject) => {
          if (typeof indexedDB === 'undefined') return reject(new Error('No IDB'));
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
      return {
        async get(key) {
          try {
            const db = await openDb();
            return await new Promise((resolve, reject) => {
              const tx = db.transaction(STORE, 'readonly');
              const req = tx.objectStore(STORE).get(key);
              req.onsuccess = () => resolve(req.result ?? null);
              req.onerror = () => reject(req.error);
            });
          } catch (e) { return null; }
        },
        async set(key, val) {
          try {
            const db = await openDb();
            return await new Promise((resolve, reject) => {
              const tx = db.transaction(STORE, 'readwrite');
              const req = tx.objectStore(STORE).put(val, key);
              req.onsuccess = () => resolve(true);
              req.onerror = () => reject(req.error);
            });
          } catch (e) { return false; }
        },
        async del(key) {
          try {
            const db = await openDb();
            return await new Promise((resolve, reject) => {
              const tx = db.transaction(STORE, 'readwrite');
              const req = tx.objectStore(STORE).delete(key);
              req.onsuccess = () => resolve(true);
              req.onerror = () => reject(req.error);
            });
          } catch (e) { return false; }
        }
      };
    })();

    // === MOTOR HÍBRIDO INDEXEDDB + LOCALSTORAGE (v1.1.40: SIN LÍMITE DE 5 MB) ===
    (function () {
      const OT_IDB_KEYS = new Set([
        'cal_day_details_map',
        'baby_tracker_multi_v1',
        'mimedicina_meds_v2',
        'mimedicina_logs_v2',
        'mimedicina_controls_v1',
        'cal_bills_v1',
        'cal_vehicles_v1',
        'cal_pets_v1',
        'omnitask_shared_rooms_v1'
      ]);
      const IDB_SENTINEL = '__OT_IDB__';
      const memKV = new Map();
      const origGet = Storage.prototype.getItem;
      const origSet = Storage.prototype.setItem;
      const origDel = Storage.prototype.removeItem;

      // Precargar en memoria lo que ya exista en localStorage
      OT_IDB_KEYS.forEach(k => {
        try {
          const v = origGet.call(window.localStorage, k);
          if (v && v !== IDB_SENTINEL) memKV.set(k, v);
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
      });

      Storage.prototype.getItem = function (key) {
        if (this === window.localStorage && OT_IDB_KEYS.has(key)) {
          if (memKV.has(key)) return memKV.get(key);
          const raw = origGet.call(this, key);
          return raw === IDB_SENTINEL ? null : raw;
        }
        return origGet.call(this, key);
      };

      Storage.prototype.setItem = function (key, val) {
        const str = String(val);
        if (this === window.localStorage && OT_IDB_KEYS.has(key)) {
          memKV.set(key, str);
          if (typeof OmniTaskIDB !== 'undefined') OmniTaskIDB.set(key, str);
          try {
            origSet.call(this, key, str);
          } catch (err) {
            // Si localStorage supera los ~5 MB del WebView, queda guardado en IndexedDB + memoria sin perder datos
            try { origSet.call(this, key, IDB_SENTINEL); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
          }
          return;
        }
        return origSet.call(this, key, str);
      };

      Storage.prototype.removeItem = function (key) {
        if (this === window.localStorage && OT_IDB_KEYS.has(key)) {
          memKV.delete(key);
          if (typeof OmniTaskIDB !== 'undefined') OmniTaskIDB.del(key);
        }
        return origDel.call(this, key);
      };

      async function hydrateLargeKeysFromIDB() {
        if (typeof OmniTaskIDB === 'undefined') return;
        let hydratedAny = false;
        for (const k of OT_IDB_KEYS) {
          try {
            const lsVal = origGet.call(window.localStorage, k);
            const idbVal = await OmniTaskIDB.get(k);
            if (typeof idbVal === 'string' && idbVal.length > 0) {
              if (!lsVal || lsVal === IDB_SENTINEL || idbVal.length > lsVal.length) {
                memKV.set(k, idbVal);
                if (lsVal === IDB_SENTINEL || !lsVal) hydratedAny = true;
              }
            } else if (lsVal && lsVal !== IDB_SENTINEL) {
              // Respaldo inicial silencioso en IndexedDB para usuarios existentes
              await OmniTaskIDB.set(k, lsVal);
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
        }
        if (hydratedAny) {
          try {
            const dRaw = memKV.get('cal_day_details_map');
            if (dRaw && typeof dayDataMap !== 'undefined') { dayDataMap = JSON.parse(dRaw); }
            const mRaw = memKV.get('mimedicina_meds_v2');
            if (mRaw && typeof medications !== 'undefined') { medications = JSON.parse(mRaw); }
            const lRaw = memKV.get('mimedicina_logs_v2');
            if (lRaw && typeof medLogs !== 'undefined') { medLogs = JSON.parse(lRaw); }
            const cRaw = memKV.get('mimedicina_controls_v1');
            if (cRaw && typeof healthControls !== 'undefined') { healthControls = JSON.parse(cRaw); }
            const bRaw = memKV.get('baby_tracker_multi_v1');
            if (bRaw && typeof window.setBabyTrackerState === 'function') { window.setBabyTrackerState(JSON.parse(bRaw)); }
            if (typeof renderAll === 'function') renderAll();
            if (typeof renderMedsView === 'function') renderMedsView();
            if (typeof window.renderBillsView === 'function') window.renderBillsView();
            if (typeof window.renderPetsView === 'function') window.renderPetsView();
            if (typeof window.renderVehiclesView === 'function') window.renderVehiclesView();
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
        }
      }

      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(hydrateLargeKeysFromIDB, 120);
      });
    })();

    async function exportJsonOrDrive() {
      const isNativeAndroid = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) || !!window.OmniTaskNative;
      if (isNativeAndroid && typeof shareBackupFileToDriveApp === 'function') {
        return shareBackupFileToDriveApp();
      }
      return exportDataJSON();
    }

    async function shareBackupFileToDriveApp(options = {}) {
      if (!requirePremiumFeature('drive')) return false;
      try {
        const now = new Date();
        const dateKey = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
        const jsonFileName = (options && options.fileName) || await chooseBackupFilenamePrompt(dateKey);
        if (!jsonFileName) return false;
        const backup = buildFullOmniTaskBackup();
        const jsonText = JSON.stringify(backup, null, 2);

        try { window.OmniStore.set(LAST_BACKUP_KEY, String(Date.now())); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
        updateStorageStatus();

        if (window.OmniTaskNative && typeof window.OmniTaskNative.uploadBackupToGoogleDrive === 'function') {
          const wantOverwrite = jsonFileName === 'backup_omnitask.json';
          window.onOmniTaskDriveUploadResult = function (res) {
            if (res && res.ok) {
              const title = res.mode === 'overwrite' ? 'Copia actualizada en Drive' : 'Copia guardada en Drive';
              const desc = res.mode === 'overwrite'
                ? 'Se sobrescribió tu copia anterior en Google Drive sin duplicados.'
                : `Se creó ${res.fileName || jsonFileName} en Google Drive.`;
              showToast(title, desc, 'fa-brands fa-google-drive', 'text-emerald-400');
              return;
            }
            if (res && res.cancelled) return;
            if (res && res.fallbackShare && typeof window.OmniTaskNative.shareFileToDrive === 'function') {
              window.OmniTaskNative.shareFileToDrive(jsonText, jsonFileName);
              showToast('Abriendo Google Drive', 'Confirma guardar tu respaldo en Drive.', 'fa-brands fa-google-drive', 'text-sky-400');
              return;
            }
            showToast('Error en Google Drive', (res && res.error) ? String(res.error) : 'No se pudo subir a Drive.', 'fa-circle-exclamation', 'text-red-400');
          };
          if (window.OmniTaskNative.uploadBackupToGoogleDrive(jsonText, jsonFileName, wantOverwrite)) {
            showToast('Conectando con Drive', 'Subiendo respaldo a tu Google Drive...', 'fa-brands fa-google-drive', 'text-sky-400');
            return true;
          }
        }

        if (window.OmniTaskNative && typeof window.OmniTaskNative.shareFileToDrive === 'function') {
          if (window.OmniTaskNative.shareFileToDrive(jsonText, jsonFileName)) {
            showToast('Abriendo Google Drive', 'Confirma guardar tu respaldo en Drive.', 'fa-brands fa-google-drive', 'text-emerald-400');
            return true;
          }
        }

        if (typeof window.deliverOmniTaskFile === 'function') {
          const res = await window.deliverOmniTaskFile({
            content: jsonText,
            fileName: jsonFileName,
            mimeType: 'application/json;charset=utf-8',
            title: 'Copia de seguridad OmniTask',
            text: 'Elige "Guardar en Drive" para respaldar todos tus datos de OmniTask.',
            dialogTitle: 'Guardar en Google Drive',
            preferShare: true
          });
          if (res && res.aborted) return false;
          if (res && (res.method === 'capacitor-share' || res.method === 'web-share')) {
            showToast('Listo para Google Drive', 'Toca el ícono de Google Drive en el menú para guardarlo en un toque.', 'fa-cloud-arrow-up', 'text-sky-400');
            return true;
          }
        }

        showToast('Respaldo descargado', `Se descargó ${jsonFileName}. Súbelo a Google Drive desde tu app de archivos.`, 'fa-cloud-arrow-up', 'text-sky-400');
        return true;
      } catch (err) {
        console.warn('Error al enviar a Google Drive:', err);
        showToast('Error al respaldar', 'No se pudo preparar la copia para Google Drive.', 'fa-circle-exclamation', 'text-red-400');
        return false;
      }
    }


    // [Modularizado en js/24-ics-calendar.js]
    // =========================================================================
    function updateShareModalPreviewCounts() {
      const countEl = document.getElementById('share-summary-count');
      if (!countEl) return;
      const categories = {
        turns: !!document.getElementById('share-opt-turns')?.checked,
        events: !!document.getElementById('share-opt-events')?.checked,
        notes: !!document.getElementById('share-opt-notes')?.checked,
        health: !!document.getElementById('share-opt-health')?.checked,
        baby: !!document.getElementById('share-opt-baby')?.checked
      };
      const payload = generateSharePayload(categories);
      let calItems = 0;
      Object.values(payload.calendar || {}).forEach(arr => { if (Array.isArray(arr)) calItems += arr.length; });
      const healthItems = (Array.isArray(payload.medications) ? payload.medications.length : 0) +
                          (Array.isArray(payload.healthControls) ? payload.healthControls.length : 0);
      let babyItems = 0;
      if (payload.babyTracker && Array.isArray(payload.babyTracker.babies)) {
        payload.babyTracker.babies.forEach(b => {
          babyItems += (b.feeding?.entries?.length || 0) + (b.diapers?.entries?.length || 0) +
                       (b.sleep?.entries?.length || 0) + (b.growth?.length || 0) +
                       (b.health?.medicalControls?.length || 0) + (b.health?.medications?.length || 0);
        });
      }
      const total = calItems + healthItems + (categories.baby && payload.babyTracker ? Math.max(1, babyItems) : 0);
      countEl.textContent = `${total} registro(s) listos`;
    }

    async function openShareModal() {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('share-modal');
      const modal = document.getElementById('share-modal');
      if (modal) {
        updateShareModalPreviewCounts();
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeShareModal() {
      const modal = document.getElementById('share-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function generateSharePayload(categories) {
      const payload = {
        app: 'OmniTask',
        type: 'shared_data',
        version: 3,
        sharedAt: new Date().toISOString(),
        categories: Object.assign({}, categories),
        calendar: {},
        medications: [],
        medicationLogs: {},
        healthControls: [],
        babyTracker: undefined
      };

      Object.entries(dayDataMap || {}).forEach(([dateKey, notes]) => {
        if (!Array.isArray(notes)) return;
        const filtered = notes.filter(n => {
          if (!n || n.isHiddenCounter || String(n.id || '').startsWith('bday_cnt_')) return false;
          if (n.isShift) return categories.turns;
          if (n.isBirthday || n.isEvent || (Array.isArray(n.eventTypes) && n.eventTypes.length > 0)) return categories.events;
          return categories.notes;
        });
        if (filtered.length > 0) {
          payload.calendar[dateKey] = JSON.parse(JSON.stringify(filtered));
        }
      });

      if (categories.health) {
        payload.medications = JSON.parse(JSON.stringify(medications || []));
        payload.medicationLogs = JSON.parse(JSON.stringify(medLogs || {}));
        payload.healthControls = JSON.parse(JSON.stringify(healthControls || []));
      }

      if (categories.baby) {
        const bt = getBabyTrackerDataSafe();
        if (bt) {
          payload.babyTracker = JSON.parse(JSON.stringify(bt));
        }
      }

      return payload;
    }

    async function executeShareData(mode = 'file') {
      const categories = {
        turns: !!document.getElementById('share-opt-turns')?.checked,
        events: !!document.getElementById('share-opt-events')?.checked,
        notes: !!document.getElementById('share-opt-notes')?.checked,
        health: !!document.getElementById('share-opt-health')?.checked,
        baby: !!document.getElementById('share-opt-baby')?.checked
      };

      if (!categories.turns && !categories.events && !categories.notes && !categories.health && !categories.baby) {
        showToast('Selecciona un apartado', 'Elige al menos una opción para compartir.', 'fa-circle-exclamation', 'text-amber-400');
        return;
      }

      const payload = generateSharePayload(categories);
      const jsonStr = JSON.stringify(payload, null, 2);
      const dateStr = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const fileName = `omnitask_compartido_${dateStr}.json`;

      if (typeof window.deliverOmniTaskFile === 'function') {
        const res = await window.deliverOmniTaskFile({
          content: jsonStr,
          fileName,
          mimeType: 'application/json;charset=utf-8',
          title: 'Datos Compartidos de OmniTask',
          text: 'Te comparto mis datos de OmniTask. En tu app ve a Ajustes > Importar JSON y elige "Combinar con mis datos".',
          dialogTitle: 'Compartir datos con otra persona',
          preferShare: mode === 'direct'
        });
        if (res && res.aborted) return;
        closeShareModal();
        if (res && (res.method === 'capacitor-share' || res.method === 'web-share')) {
          showToast('Compartido con éxito', 'Se abrió el menú para enviar el archivo a la otra persona.', 'fa-paper-plane', 'text-sky-400');
        } else {
          showToast('Archivo listo para compartir', 'Envía este archivo a la otra persona. Al cargarlo, se combinará sin borrar sus datos.', 'fa-file-export', 'text-teal-400');
        }
        return;
      }
    }

    // FUSIÓN NO DESTRUCTIVA: COMBINA DATOS SIN BORRAR NADA DE LO EXISTENTE
    function mergeImportedData(importedData) {
      window._manualTurnsStatsNav = false;
      window._manualHealthStatsNav = false;
      window._manualMedStatsNav = false;
      window._manualSummaryNav = false;

      const isLegacy = isValidCalendarMap(importedData);
      const incomingCalendar = isLegacy ? importedData : (importedData && importedData.calendar);
      let addedNotesCount = 0;
      let addedMedsCount = 0;
      let addedControlsCount = 0;
      let addedBabyCount = 0;

      if (incomingCalendar && typeof incomingCalendar === 'object') {
        sanitizeImportedCalendar(incomingCalendar);
        Object.entries(incomingCalendar).forEach(([dateKey, incomingNotes]) => {
          if (!Array.isArray(incomingNotes)) return;
          if (!dayDataMap[dateKey]) dayDataMap[dateKey] = [];

          incomingNotes.forEach(incNote => {
            if (!incNote || incNote.isHiddenCounter || String(incNote.id || '').startsWith('bday_cnt_')) return;
            const isDuplicate = dayDataMap[dateKey].some(ex => {
              if (!ex) return false;
              if (ex.id && incNote.id && ex.id === incNote.id) return true;
              if (incNote.isShift && ex.isShift && ex.shiftType === incNote.shiftType && (ex.shiftStart || '') === (incNote.shiftStart || '')) return true;
              if ((incNote.isBirthday || incNote.isEvent) && (ex.isBirthday || ex.isEvent)) {
                return (ex.title || ex.text || '').trim().toLowerCase() === (incNote.title || incNote.text || '').trim().toLowerCase();
              }
              if (!incNote.isShift && !incNote.isBirthday && !ex.isShift && !ex.isBirthday) {
                return (ex.title || ex.text || '').trim().toLowerCase() === (incNote.title || incNote.text || '').trim().toLowerCase() &&
                       (ex.noteTime || '') === (incNote.noteTime || '');
              }
              return false;
            });

            if (!isDuplicate) {
              const noteCopy = JSON.parse(JSON.stringify(incNote));
              if (!noteCopy.id || getNoteById(noteCopy.id)) {
                noteCopy.id = generateId(noteCopy.isShift ? 'shift' : 'note');
              }
              dayDataMap[dateKey].push(noteCopy);
              addedNotesCount++;
            }
          });
        });
        syncBirthdayCalendarEvents();
      }

      if (importedData.medications && Array.isArray(importedData.medications)) {
        importedData.medications.forEach(incMed => {
          if (!incMed || !incMed.name) return;
          const exists = medications.some(m => m.id === incMed.id || (m.name.toLowerCase().trim() === incMed.name.toLowerCase().trim() && m.startDate === incMed.startDate));
          if (!exists) {
            medications.push(JSON.parse(JSON.stringify(incMed)));
            addedMedsCount++;
          }
        });
      }

      if (importedData.medicationLogs && typeof importedData.medicationLogs === 'object' && !Array.isArray(importedData.medicationLogs)) {
        Object.entries(importedData.medicationLogs).forEach(([k, val]) => {
          if (val && !medLogs[k]) medLogs[k] = true;
        });
      }

      if (importedData.healthControls && Array.isArray(importedData.healthControls)) {
        importedData.healthControls.forEach(incCtrl => {
          if (!incCtrl || !incCtrl.date) return;
          const exists = healthControls.some(c => c.id === incCtrl.id || (c.date === incCtrl.date && c.time === incCtrl.time && (c.person || '').toLowerCase() === (incCtrl.person || '').toLowerCase() && (c.notes || '') === (incCtrl.notes || '')));
          if (!exists) {
            healthControls.push(JSON.parse(JSON.stringify(incCtrl)));
            addedControlsCount++;
          }
        });
      }

      if (importedData.babyTracker && Array.isArray(importedData.babyTracker.babies)) {
        let bt = getBabyTrackerDataSafe() || { activeBabyId: null, babies: [] };
        if (!Array.isArray(bt.babies)) bt.babies = [];

        importedData.babyTracker.babies.forEach(incBaby => {
          if (!incBaby || typeof incBaby !== 'object') return;
          const incName = (incBaby.profile && incBaby.profile.name) ? incBaby.profile.name.trim().toLowerCase() : '';
          let matchBaby = bt.babies.find(b => b.id === incBaby.id);
          if (!matchBaby && incName) {
            matchBaby = bt.babies.find(b => b.profile && b.profile.name && b.profile.name.trim().toLowerCase() === incName);
          }
          if (!matchBaby && bt.babies.length === 1 && (!bt.babies[0].profile || !bt.babies[0].profile.name)) {
            matchBaby = bt.babies[0];
          }

          if (matchBaby) {
            if (!matchBaby.profile) matchBaby.profile = {};
            if (incBaby.profile && typeof incBaby.profile === 'object') {
              ['name', 'birthDate', 'moonSign', 'bloodType', 'pediatrician', 'allergies', 'avatar'].forEach(field => {
                if (!matchBaby.profile[field] && incBaby.profile[field]) {
                  matchBaby.profile[field] = incBaby.profile[field];
                  addedBabyCount++;
                }
              });
            }

            if (!matchBaby.health) matchBaby.health = {};
            if (incBaby.health && typeof incBaby.health === 'object') {
              ['weightKg', 'heightCm', 'headCm', 'temperatureC'].forEach(metric => {
                if ((matchBaby.health[metric] === null || matchBaby.health[metric] === undefined) && incBaby.health[metric] !== null && incBaby.health[metric] !== undefined) {
                  matchBaby.health[metric] = incBaby.health[metric];
                }
              });
            }
            if (!Array.isArray(matchBaby.health.medicalControls)) matchBaby.health.medicalControls = [];
            if (!Array.isArray(matchBaby.health.medications)) matchBaby.health.medications = [];
            if (!matchBaby.health.medLogs) matchBaby.health.medLogs = {};

            if (incBaby.health && Array.isArray(incBaby.health.medicalControls)) {
              incBaby.health.medicalControls.forEach(ctrl => {
                if (!ctrl) return;
                const exists = matchBaby.health.medicalControls.some(c => c.id === ctrl.id || (c.date === ctrl.date && c.type === ctrl.type && c.notes === ctrl.notes));
                if (!exists) {
                  matchBaby.health.medicalControls.push(JSON.parse(JSON.stringify(ctrl)));
                  addedBabyCount++;
                }
              });
            }

            if (incBaby.health && Array.isArray(incBaby.health.medications)) {
              incBaby.health.medications.forEach(med => {
                if (!med || !med.name) return;
                const exists = matchBaby.health.medications.some(m => m.id === med.id || (m.name.toLowerCase().trim() === med.name.toLowerCase().trim() && m.startDate === med.startDate));
                if (!exists) {
                  matchBaby.health.medications.push(JSON.parse(JSON.stringify(med)));
                  addedBabyCount++;
                }
              });
            }

            if (incBaby.health && incBaby.health.medLogs && typeof incBaby.health.medLogs === 'object') {
              Object.assign(matchBaby.health.medLogs, incBaby.health.medLogs);
            }

            ['feeding', 'diapers', 'sleep'].forEach(cat => {
              if (incBaby[cat] && Array.isArray(incBaby[cat].entries)) {
                if (!matchBaby[cat]) matchBaby[cat] = { entries: [] };
                if (!Array.isArray(matchBaby[cat].entries)) matchBaby[cat].entries = [];
                incBaby[cat].entries.forEach(e => {
                  if (e && !matchBaby[cat].entries.some(x => x && (x.id === e.id || (x.date === e.date && x.time === e.time && x.type === e.type && x.note === e.note)))) {
                    matchBaby[cat].entries.push(JSON.parse(JSON.stringify(e)));
                    addedBabyCount++;
                  }
                });
              }
            });

            if (incBaby.feeding && typeof incBaby.feeding === 'object') {
              if (!matchBaby.feeding) matchBaby.feeding = { entries: [], milkPickups: [], formulaCans: [] };
              ['milkGoalMl', 'waterGoalMl', 'mealsGoal', 'milkStockAdjustment'].forEach(fk => {
                if (incBaby.feeding[fk] !== undefined && !matchBaby.feeding[fk]) {
                  matchBaby.feeding[fk] = incBaby.feeding[fk];
                }
              });
            }

            if (incBaby.feeding && Array.isArray(incBaby.feeding.milkPickups)) {
              if (!Array.isArray(matchBaby.feeding.milkPickups)) matchBaby.feeding.milkPickups = [];
              incBaby.feeding.milkPickups.forEach(mp => {
                if (mp && !matchBaby.feeding.milkPickups.some(x => x && x.id === mp.id)) {
                  matchBaby.feeding.milkPickups.push(JSON.parse(JSON.stringify(mp)));
                  addedBabyCount++;
                }
              });
            }

            if (incBaby.feeding && Array.isArray(incBaby.feeding.formulaCans)) {
              if (!Array.isArray(matchBaby.feeding.formulaCans)) matchBaby.feeding.formulaCans = [];
              incBaby.feeding.formulaCans.forEach(fc => {
                if (fc && !matchBaby.feeding.formulaCans.some(x => x && (x.id === fc.id || x.openDate === fc.openDate))) {
                  matchBaby.feeding.formulaCans.push(JSON.parse(JSON.stringify(fc)));
                  addedBabyCount++;
                }
              });
            }

            if (incBaby.diapers && typeof incBaby.diapers === 'object') {
              if (!matchBaby.diapers) matchBaby.diapers = { entries: [], purchases: [], stockAdjustment: 0 };
              if (incBaby.diapers.stockAdjustment && !matchBaby.diapers.stockAdjustment) {
                matchBaby.diapers.stockAdjustment = Number(incBaby.diapers.stockAdjustment) || 0;
              }
              if (Array.isArray(incBaby.diapers.purchases)) {
                if (!Array.isArray(matchBaby.diapers.purchases)) matchBaby.diapers.purchases = [];
                incBaby.diapers.purchases.forEach(dp => {
                  if (dp && !matchBaby.diapers.purchases.some(x => x && x.id === dp.id)) {
                    matchBaby.diapers.purchases.push(JSON.parse(JSON.stringify(dp)));
                    addedBabyCount++;
                  }
                });
              }
            }

            const incVaxList = (incBaby.health && Array.isArray(incBaby.health.vaccines))
              ? incBaby.health.vaccines
              : (Array.isArray(incBaby.vaccines) ? incBaby.vaccines : []);
            if (incVaxList.length > 0) {
              if (!Array.isArray(matchBaby.health.vaccines)) matchBaby.health.vaccines = [];
              incVaxList.forEach(v => {
                if (!v) return;
                const mv = matchBaby.health.vaccines.find(x => x && (x.id === v.id || x.name === v.name));
                if (mv) {
                  if (v.done && !mv.done) { mv.done = true; addedBabyCount++; }
                  if (v.date && !mv.date) { mv.date = v.date; addedBabyCount++; }
                  if (v.location && !mv.location) mv.location = v.location;
                  if (v.notes && !mv.notes) mv.notes = v.notes;
                } else {
                  matchBaby.health.vaccines.push(JSON.parse(JSON.stringify(v)));
                  addedBabyCount++;
                }
              });
            }

            if (incBaby.health && Array.isArray(incBaby.health.logs)) {
              if (!Array.isArray(matchBaby.health.logs)) matchBaby.health.logs = [];
              incBaby.health.logs.forEach(lg => {
                if (lg && !matchBaby.health.logs.some(x => x && x.id === lg.id)) {
                  matchBaby.health.logs.push(JSON.parse(JSON.stringify(lg)));
                  addedBabyCount++;
                }
              });
            }

            if (Array.isArray(incBaby.growth)) {
              if (!Array.isArray(matchBaby.growth)) matchBaby.growth = [];
              incBaby.growth.forEach(g => {
                if (g && !matchBaby.growth.some(x => x && (x.id === g.id || (x.date === g.date && x.label === g.label)))) {
                  matchBaby.growth.push(JSON.parse(JSON.stringify(g)));
                  addedBabyCount++;
                }
              });
            }

            if (incBaby.development && Array.isArray(incBaby.development.milestones)) {
              if (!matchBaby.development) matchBaby.development = { milestones: [] };
              if (!Array.isArray(matchBaby.development.milestones)) matchBaby.development.milestones = [];
              incBaby.development.milestones.forEach(m => {
                if (!m) return;
                const existingM = matchBaby.development.milestones.find(x => x && (x.id === m.id || x.title === m.title));
                if (existingM) {
                  if (m.done && !existingM.done) {
                    existingM.done = true;
                    if (m.date) existingM.date = m.date;
                    addedBabyCount++;
                  }
                } else {
                  matchBaby.development.milestones.push(JSON.parse(JSON.stringify(m)));
                  addedBabyCount++;
                }
              });
            }

          } else {
            bt.babies.push(JSON.parse(JSON.stringify(incBaby)));
            if (!bt.activeBabyId) bt.activeBabyId = incBaby.id;
            addedBabyCount++;
          }
        });

        try {
          window.OmniStore.set('baby_tracker_multi_v1', JSON.stringify(bt));
        } catch (e) { console.error('Error guardando baby tracker fusionado', e); }

        if (typeof window.setBabyTrackerState === 'function') {
          window.setBabyTrackerState(bt);
        } else if (typeof window.renderBabyTrackerView === 'function') {
          window.renderBabyTrackerView();
        }
      }

      if (importedData.settings && typeof restoreOmniTaskSettings === 'function') {
        restoreOmniTaskSettings(importedData.settings, { mergeProfiles: true });
      }
      if (typeof window.hasMasterProfile === 'function') window.hasMasterProfile();

      saveToLocalStorage();
      persistMedicationData();
      persistHealthControls();
      renderAll();
      refreshPrimaryCalendarMarkers();

      const totalAdded = addedNotesCount + addedMedsCount + addedControlsCount + addedBabyCount;
      showToast('Datos Combinados', `Se fusionaron ${totalAdded} registro(s) en Calendario, Turnos, Cumpleaños, Salud y Bebé.`, 'fa-circle-check', 'text-teal-400');
    }

    let pendingImportData = null;

    function buildImportSummaryHtml(data) {
      const isLegacy = isValidCalendarMap(data);
      const cal = isLegacy ? data : (data && data.calendar);
      let shiftCount = 0;
      let eventNoteCount = 0;
      let bdayAnnivCount = 0;
      if (cal && typeof cal === 'object') {
        Object.values(cal).forEach(arr => {
          if (!Array.isArray(arr)) return;
          arr.forEach(it => {
            if (!it || it.isHiddenCounter || String(it.id || '').startsWith('bday_cnt_') || it.birthdayOwnerId) return;
            if (it.isShift) shiftCount++;
            else if (it.isBirthday || (Array.isArray(it.eventTypes) && it.eventTypes.includes('anniversary')) || it.anniversaryDate) bdayAnnivCount++;
            else eventNoteCount++;
          });
        });
      }
      const medCount = (!isLegacy && Array.isArray(data?.medications)) ? data.medications.length : 0;
      const ctrlCount = (!isLegacy && Array.isArray(data?.healthControls)) ? data.healthControls.length : 0;
      let babyRecordsCount = 0;
      if (!isLegacy && Array.isArray(data?.babyTracker?.babies)) {
        data.babyTracker.babies.forEach(b => {
          babyRecordsCount += (b.feeding?.entries?.length || 0) + (b.diapers?.entries?.length || 0) +
                              (b.sleep?.entries?.length || 0) + (b.growth?.length || 0) +
                              (b.health?.medicalControls?.length || 0) + (b.feeding?.formulaCans?.length || 0);
        });
      }
      const originLabel = data?.type === 'shared_data' ? 'Archivo compartido' : 'Copia de seguridad';

      return `
        <div class="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800 pb-1">
          <span>Origen: <strong class="text-slate-200">${escapeHtml(originLabel)}</strong></span>
          <span>Listo para estadísticas</span>
        </div>
        <div class="grid grid-cols-2 gap-1 pt-1 text-[11px]">
          <span>🩺 Turnos: <strong class="text-purple-300">${shiftCount}</strong></span>
          <span>🎂 Cumple/Aniv: <strong class="text-amber-300">${bdayAnnivCount}</strong></span>
          <span>📝 Notas: <strong class="text-teal-300">${eventNoteCount}</strong></span>
          <span>💊 Salud/Controles: <strong class="text-blue-300">${medCount + ctrlCount}</strong></span>
          <span class="col-span-2">👶 Registros Bebé (Controles, Pañales, Tomas, Leche): <strong class="text-sky-300">${babyRecordsCount}</strong></span>
        </div>
      `;
    }

    async function openImportChoiceModal(importedData) {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('import-choice-modal');
      pendingImportData = importedData;
      const summaryEl = document.getElementById('import-choice-summary');
      if (summaryEl) {
        summaryEl.innerHTML = buildImportSummaryHtml(importedData);
      }
      const modal = document.getElementById('import-choice-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeImportChoiceModal() {
      pendingImportData = null;
      const modal = document.getElementById('import-choice-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function syncUndoSafetyBackupButton() {
      const btn = document.getElementById('undo-last-restore-btn');
      if (!btn) return;
      let hasUndo = false;
      try {
        hasUndo = !!window.OmniStore.get(SAFETY_UNDO_BACKUP_KEY);
      } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      if (!hasUndo && typeof OmniTaskIDB !== 'undefined') {
        OmniTaskIDB.get(SAFETY_UNDO_BACKUP_KEY).then(val => {
          if (val && btn) {
            btn.classList.remove('hidden');
            btn.classList.add('flex');
          }
        }).catch(_err => { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('34-backup-share.js', _err); });
      }
      btn.classList.toggle('hidden', !hasUndo);
      btn.classList.toggle('flex', hasUndo);
    }

    async function restoreLastAutoSafetyBackup() {
      try {
        let raw = null;
        try { raw = window.OmniStore.get(SAFETY_UNDO_BACKUP_KEY); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
        if (!raw && typeof OmniTaskIDB !== 'undefined') {
          raw = await OmniTaskIDB.get(SAFETY_UNDO_BACKUP_KEY);
        }
        if (!raw) {
          showToast('Sin copia previa', 'No hay un reemplazo reciente para deshacer.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        const parsed = JSON.parse(raw);
        try { window.OmniStore.remove(SAFETY_UNDO_BACKUP_KEY); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
        if (typeof OmniTaskIDB !== 'undefined') await OmniTaskIDB.del(SAFETY_UNDO_BACKUP_KEY);
        syncUndoSafetyBackupButton();
        pendingImportData = parsed;
        confirmImportChoice('replace', { skipSafetySave: true });
        showToast('Restauración Deshecha', 'Se recuperaron tus datos anteriores al reemplazo.', 'fa-rotate-left', 'text-emerald-400');
      } catch (e) {
        showToast('Error al deshacer', 'No se pudo recuperar la copia previa.', 'fa-triangle-exclamation', 'text-red-400');
      }
    }

    function confirmImportChoice(mode, opts = {}) {
      if (!pendingImportData) return;
      const data = pendingImportData;
      closeImportChoiceModal();
      closeSettingsModal();

      window._manualTurnsStatsNav = false;
      window._manualHealthStatsNav = false;
      window._manualMedStatsNav = false;
      window._manualSummaryNav = false;

      if (mode === 'merge') {
        mergeImportedData(data);
      } else {
        if (!opts.skipSafetySave) {
          try { exportDataJSON({ auto: true }); } catch (backupError) { console.warn('Copia previa:', backupError); }
        }

        // Limpiar perfiles y datos previos antes de restaurar para no mezclar perfiles de prueba
        [
          'omnitask_master_profiles_v1', 'cal_shift_profiles_v1', 'cal_bill_profiles_v1',
          'omnitask_veh_owners_v1', 'omnitask_veh_active_owner_v1', 'mimedicina_patients_v1',
          'omnitask_fitness_profiles_v1', 'omnitask_fitness_active_v1', 'omnitask_fitness_logs_v1',
          'cal_bills_v1', 'cal_vehicles_v1', 'cal_pets_v1', 'cal_deleted_shift_ids_v1'
        ].forEach(k => { try { window.OmniStore.remove(k); } catch (_e) { /* ok */ } });

        const isLegacy = isValidCalendarMap(data);
        if (!isLegacy) {
          medications = [];
          medLogs = {};
          healthControls = [];
        }
        const calendar = isLegacy ? data : (data && data.calendar);
        if (calendar && typeof calendar === 'object') {
          dayDataMap = sanitizeImportedCalendar(calendar);
        } else if (!isLegacy) {
          dayDataMap = {};
        }
        syncBirthdayCalendarEvents();
        if (!isLegacy && Array.isArray(data.medications)) medications = data.medications;
        if (!isLegacy && data.medicationLogs && typeof data.medicationLogs === 'object') medLogs = data.medicationLogs;
        if (!isLegacy && Array.isArray(data.healthControls)) healthControls = data.healthControls;
        if (!isLegacy && data.babyTracker && typeof window.setBabyTrackerState === 'function') {
          window.setBabyTrackerState(data.babyTracker);
        }
        if (!isLegacy && data.settings && typeof restoreOmniTaskSettings === 'function') {
          restoreOmniTaskSettings(data.settings);
        }
        if (typeof window.hasMasterProfile === 'function') window.hasMasterProfile();
        saveToLocalStorage();
        persistMedicationData();
        persistHealthControls();
        renderAll();
        if (typeof window.renderShiftProfilesBar === 'function') window.renderShiftProfilesBar();
        if (typeof window.renderBillProfilesBar === 'function') window.renderBillProfilesBar();
        if (typeof window.renderHealthPatientsBar === 'function') window.renderHealthPatientsBar();
        if (typeof window.renderVehiclesView === 'function') window.renderVehiclesView();
        if (typeof window.renderFitnessView === 'function') window.renderFitnessView();
        refreshPrimaryCalendarMarkers();
        if (!opts.skipSafetySave) {
          showToast('Restauración Completa', 'Se cargaron los datos y estadísticas en todos los menús.', 'fa-file-import', 'text-teal-400');
        }
      }
    }

    function validateAndOpenImportModal(importedData) {
      if (!importedData || typeof importedData !== 'object' || Array.isArray(importedData)) {
        throw new Error('El archivo no contiene un objeto de respaldo válido.');
      }
      const isLegacyBackup = isValidCalendarMap(importedData);
      const calendar = isLegacyBackup ? importedData : (importedData && importedData.calendar);
      if (calendar && !isValidCalendarMap(calendar)) {
        throw new Error('La estructura del calendario no es válida.');
      }

      const hasMeds = !isLegacyBackup && Object.prototype.hasOwnProperty.call(importedData, 'medications');
      const hasLogs = !isLegacyBackup && Object.prototype.hasOwnProperty.call(importedData, 'medicationLogs');
      const hasHealthControls = !isLegacyBackup && Object.prototype.hasOwnProperty.call(importedData, 'healthControls');
      if (hasMeds && !isValidMedicationList(importedData.medications)) {
        throw new Error('La lista de medicamentos no es válida.');
      }
      if (hasLogs && (!importedData.medicationLogs || typeof importedData.medicationLogs !== 'object' || Array.isArray(importedData.medicationLogs))) {
        throw new Error('Los registros de tomas no son válidos.');
      }
      if (hasHealthControls && !isValidHealthControlList(importedData.healthControls)) {
        throw new Error('Los registros de controles de salud no son válidos.');
      }

      if (calendar) sanitizeImportedCalendar(calendar);
      openImportChoiceModal(importedData);
    }

    // =========================================================================
    // IMPORTADOR OFFLINE DE ARCHIVOS .SHIFTER (SQLite 3 puro en JS o JSON)
    // =========================================================================
    // [Modularizado en js/25-shifter-import.js]
    function importDataJSON(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          const buffer = e.target.result;
          if (/\.(shifter|db|sqlite)$/i.test(file.name) || isSQLite3Buffer(buffer)) {
            importShifterBuffer(buffer);
            return;
          }
          const rawText = new TextDecoder('utf-8').decode(buffer).replace(/^\uFEFF/, '').trim();
          const importedData = JSON.parse(rawText);
          validateAndOpenImportModal(importedData);
        } catch(err) {
          console.error('Error al leer archivo para importar:', err);
          showToast('Error de Lectura', (err instanceof SyntaxError) ? 'El archivo no es un respaldo JSON válido de OmniTask.' : (err.message || 'No se pudo leer el archivo seleccionado (.json).'), 'fa-triangle-exclamation', 'text-red-400');
        } finally {
          event.target.value = '';
        }
      };
      reader.onerror = () => {
        showToast('Error de Lectura', 'No se pudo leer el archivo seleccionado.', 'fa-triangle-exclamation', 'text-red-400');
        event.target.value = '';
      };
      reader.readAsArrayBuffer(file);
    }

    function confirmResetAllData() {
      showConfirmModal('Borrar todos los datos', '¿Estás seguro de que deseas borrar TODOS los datos del calendario, medicamentos, tomas y controles de salud? Esta acción no se puede deshacer.', () => {
        dayDataMap = {};
        medications = [];
        medLogs = {};
        healthControls = [];
        if (typeof window.resetBabyTrackerState === 'function') window.resetBabyTrackerState();
        try {
          try {
            const roomsDel = window.otSafeParseJSON(window.OmniStore.get('omnitask_shared_rooms_v1'), []);
            if (Array.isArray(roomsDel) && typeof window.otGetFirebaseAuthToken === 'function') {
              window.otGetFirebaseAuthToken().then(tok => {
                roomsDel.forEach(rm => {
                  if (rm && rm.role === 'creator' && rm.roomCode) {
                    const url = `https://omnitask-12556-default-rtdb.firebaseio.com/omnitask_hub/${encodeURIComponent(rm.roomCode)}.json` + (tok ? `?auth=${encodeURIComponent(tok)}` : '');
                    const _delReq = window.otFetchWithTimeout(url, { method: 'DELETE' }, 8000);
                    _delReq.catch(_err => { if (typeof window.reportAppError === 'function') window.reportAppError('34-backup-share.js', _err); });
                  }
                });
              }).catch(_err => { if (typeof window.reportAppError === 'function') window.reportAppError('34-backup-share.js', _err); });
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
          ['cal_bills_v1', 'cal_bill_profiles_v1', 'cal_pets_v1', 'cal_pets_deleted_v1', 'cal_vehicles_v1', 'omnitask_weekly_summary_v1', 'cal_weekly_hours_goal_v1', 'cal_deleted_shift_ids_v1', 'mimedicina_patients_v1', 'mimedicina_logs_v2', 'mimedicina_meds_logs_v2', 'cal_medlog_ts_v1', 'cal_safety_undo_backup_v1', 'omnitask_shared_rooms_v1', 'cal_baby_cloud_sync_v1', 'cal_shifts_cloud_sync_v1', 'cal_shift_profiles_v1', 'omnitask_hub_deleted_v1', 'omnitask_device_id_v1', 'omnitask_user_alias_v1', 'omnitask_fb_auth_cache_v1', 'omnitask_widget_theme_v1'].forEach(k => window.OmniStore.remove(k));
          if (typeof OmniTaskIDB !== 'undefined') {
            try { OmniTaskIDB.del(SAFETY_UNDO_BACKUP_KEY); OmniTaskIDB.del('mimedicina_logs_v2'); OmniTaskIDB.del('mimedicina_meds_logs_v2'); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
          }
          if (window.OmniTaskNative) {
            try { if (typeof window.OmniTaskNative.updateWidgetData === 'function') window.OmniTaskNative.updateWidgetData('{}'); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
            try { if (typeof window.OmniTaskNative.updateBabyWidgetData === 'function') window.OmniTaskNative.updateBabyWidgetData('{}'); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
          }
          if (typeof window.refreshAllLivePillsUI === 'function') window.refreshAllLivePillsUI(false);
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', _err); }
        saveToLocalStorage();
        persistMedicationData();
        persistHealthControls();
        if (typeof window.renderBillsView === 'function') window.renderBillsView();
        if (typeof window.renderPetsView === 'function') window.renderPetsView();
        if (typeof window.renderVehiclesView === 'function') window.renderVehiclesView();
        if (typeof window.renderUnifiedMonthlySpend === 'function') window.renderUnifiedMonthlySpend([]);
        if (typeof window.syncOmniTaskWidgetData === 'function') window.syncOmniTaskWidgetData();
        if (typeof window.syncAllUpcomingNativeAlarms === 'function') window.syncAllUpcomingNativeAlarms({ silent: true });
        renderAll();
        closeSettingsModal();
        showToast('Datos Borrados', 'Se han restablecido todos los registros.', 'fa-trash-can', 'text-amber-400');
      }, 'Borrar Todo');
    }


    // Respaldo automático semanal en Google Drive (opt-in, usa overwrite sin duplicados)
    const AUTO_DRIVE_BACKUP_KEY = 'omnitask_auto_drive_backup_v1';
    window.isAutoDriveBackupEnabled = function () {
      try { return window.OmniStore.get(AUTO_DRIVE_BACKUP_KEY) === '1'; } catch (_err) { return false; }
    };
    window.setAutoDriveBackup = function (enabled) {
      try { window.OmniStore.set(AUTO_DRIVE_BACKUP_KEY, enabled ? '1' : '0'); }
      catch (_err) { if (typeof window.reportAppError === 'function') window.reportAppError('34-backup-share.js', _err); }
    };
    window.maybeAutoBackupToGoogleDrive = function () {
      try {
        if (!window.isAutoDriveBackupEnabled()) return false;
        if (!window.OmniTaskNative || typeof window.OmniTaskNative.uploadBackupToGoogleDrive !== 'function') return false;
        const last = Number(window.OmniStore.get(LAST_BACKUP_KEY) || '0') || 0;
        const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
        if (last > 0 && (Date.now() - last) < sevenDaysMs) return false;
        exportDataJSON({ auto: true });
        return true;
      } catch (_err) {
        if (typeof window.reportAppError === 'function') window.reportAppError('34-backup-share.js', _err);
        return false;
      }
    };
    setTimeout(() => {
      try { if (navigator.onLine) window.maybeAutoBackupToGoogleDrive(); }
      catch (_err) { if (typeof window.reportAppError === 'function') window.reportAppError('34-backup-share.js', _err); }
    }, 6500);
