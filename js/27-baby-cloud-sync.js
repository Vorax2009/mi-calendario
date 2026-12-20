// Módulo independiente: Sincronización Multi-Celular en Tiempo Real (Bebé)
(function() {
  function __bt() {
    return window.__btInternal || {
      getStore: () => ({ babies: [], deletedIds: {} }),
      setStore: () => {},
      saveState: () => {},
      normalizeStore: (x) => x,
      renderMain: () => {},
      pruneDeletedIds: (m) => m || {},
      getDeletedTtlDays: () => 30
    };
  }
      // =========================================================================
      // MOTOR DE SINCRONIZACIÓN MULTI-CELULAR EN TIEMPO REAL (EXCLUSIVO BEBÉ)
      // =========================================================================
      const BT_CLOUD_CONFIG_KEY = 'cal_baby_cloud_sync_v1';
      let btCloudConfig = loadBtCloudConfig();
      let btCloudPushTimeout = null;
      let btCloudPollInterval = null;
      let btCloudEventSource = null;
      let btCloudIsSyncing = false;
      let btCloudSyncStartedAt = 0;
      let btCloudLastPollAt = 0;
      let btCloudLocalVersion = 0;
      let btCloudPushedVersion = 0;
      let btLastSyncedIso = '';

      function loadBtCloudConfig() {
        try {
          const raw = window.OmniStore.get(BT_CLOUD_CONFIG_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.dbUrl && parsed.roomCode) return parsed;
          }
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
        return { enabled: false, dbUrl: '', roomCode: '', deviceName: '' };
      }

      function saveBtCloudConfigState(cfg) {
        btCloudConfig = cfg;
        try {
          window.OmniStore.set(BT_CLOUD_CONFIG_KEY, JSON.stringify(cfg));
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
        updateBtCloudSyncUI();
      }

      function normalizeFirebaseDbUrl(url) {
        return String(url || '').trim().replace(/\/+$/, '').replace(/\.json$/i, '');
      }

      function isValidFirebaseDbUrl(url) {
        try {
          const u = new URL(String(url || ''));
          return u.protocol === 'https:' && /\.(firebaseio\.com|firebasedatabase\.app)$/i.test(u.hostname);
        } catch (e) {
          return false;
        }
      }

      function sanitizeRoomCode(code) {
        return String(code || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
      }

      // URL de Firebase preconfigurada (pega aquí tu URL .firebaseio.com para sincronización en 1 clic sin consola Firebase)
      const DEFAULT_OMNITASK_FIREBASE_URL = 'https://omnitask-12556-default-rtdb.firebaseio.com';

      window.generateStrongOmniTaskRoomCode = function () {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const seg = (n) => Array.from({ length: n }, () => { const arr = new Uint32Array(1); (window.crypto || window.msCrypto).getRandomValues(arr); return chars[arr[0] % chars.length]; }).join('');
        const code = `OT-${seg(4)}-${seg(4)}-${seg(4)}`;
        const input = document.getElementById('babyCloudSyncRoomCode');
        if (input) input.value = code;
        return code;
      };

      window.buildSharedShiftsSnapshot = function buildSharedShiftsSnapshot() {
        const out = {};
        try {
          if (typeof dayDataMap === 'object' && dayDataMap) {
            Object.keys(dayDataMap).forEach(dk => {
              const arr = Array.isArray(dayDataMap[dk]) ? dayDataMap[dk] : [];
              const shifts = arr.filter(it => it && it.isShift);
              if (shifts.length > 0) out[dk] = shifts;
            });
          }
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
        return {
          calendarShifts: out,
          deletedShiftIds: (typeof getPrunedDeletedShiftIds === 'function') ? getPrunedDeletedShiftIds() : {},
          shiftPatternConfig: (typeof shiftPatternConfig !== 'undefined') ? shiftPatternConfig : null
        };
      }

      window.mergeRemoteShiftsSnapshot = function mergeRemoteShiftsSnapshot(remoteShifts) {
        if (!remoteShifts || typeof remoteShifts !== 'object' || typeof dayDataMap !== 'object') return false;
        let changed = false;
        const delMap = (typeof getPrunedDeletedShiftIds === 'function') ? getPrunedDeletedShiftIds() : {};
        const remoteDel = remoteShifts.deletedShiftIds || {};
        Object.keys(remoteDel).forEach(id => {
          if (!delMap[id] || Number(remoteDel[id]) > Number(delMap[id])) {
            delMap[id] = Number(remoteDel[id]) || Date.now();
          }
        });
        try { window.OmniStore.set('cal_deleted_shift_ids_v1', JSON.stringify(delMap)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }

        // Remove locally deleted shifts that appear in delMap
        Object.keys(dayDataMap).forEach(dk => {
          if (!Array.isArray(dayDataMap[dk])) return;
          const before = dayDataMap[dk].length;
          dayDataMap[dk] = dayDataMap[dk].filter(it => !(it && it.isShift && it.id && delMap[String(it.id)]));
          if (dayDataMap[dk].length !== before) changed = true;
        });

        const cal = remoteShifts.calendarShifts || {};
        Object.keys(cal).forEach(dk => {
          const rShifts = Array.isArray(cal[dk]) ? cal[dk] : [];
          if (rShifts.length === 0) return;
          if (!Array.isArray(dayDataMap[dk])) dayDataMap[dk] = [];
          rShifts.forEach(rs => {
            if (!rs || !rs.isShift) return;
            if (rs.id && delMap[String(rs.id)]) return;
            const exists = dayDataMap[dk].some(ls => ls && ls.isShift && (
              (ls.id && rs.id && ls.id === rs.id) ||
              (ls.shiftType === rs.shiftType && ls.shiftStart === rs.shiftStart && ls.shiftEnd === rs.shiftEnd)
            ));
            if (!exists) {
              dayDataMap[dk].push(rs);
              changed = true;
            }
          });
        });
        if (changed) {
          try { if (typeof saveToLocalStorage === 'function') saveToLocalStorage({ skipCloudPush: true }); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
          try { if (typeof renderCalendar === 'function') renderCalendar(); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
        }
        return changed;
      }

      function getBtCloudEndpointUrl() {
        if (!btCloudConfig || !btCloudConfig.enabled || !btCloudConfig.roomCode) return '';
        const base = normalizeFirebaseDbUrl(DEFAULT_OMNITASK_FIREBASE_URL || btCloudConfig.dbUrl);
        if (DEFAULT_OMNITASK_FIREBASE_URL && btCloudConfig.dbUrl !== DEFAULT_OMNITASK_FIREBASE_URL) {
          btCloudConfig.dbUrl = DEFAULT_OMNITASK_FIREBASE_URL;
          try { window.OmniStore.set(BT_CLOUD_SYNC_KEY, JSON.stringify(btCloudConfig)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
        }
        const room = sanitizeRoomCode(btCloudConfig.roomCode);
        if (!base || !room) return '';
        return ''; // Migrado a omnitask_hub con Firebase Auth
      }

      function generateBtInviteToken(dbUrl, roomCode) {
        const cleanUrl = normalizeFirebaseDbUrl(dbUrl);
        const cleanRoom = sanitizeRoomCode(roomCode);
        if (!cleanUrl || !cleanRoom) return '';
        try {
          const payload = JSON.stringify({ u: cleanUrl, r: cleanRoom });
          return 'BSYNC-' + btoa(unescape(encodeURIComponent(payload)));
        } catch (e) {
          return '';
        }
      }

      function parseBtInviteToken(token) {
        const raw = String(token || '').trim();
        if (!raw.startsWith('BSYNC-')) return null;
        try {
          const jsonStr = decodeURIComponent(escape(atob(raw.slice(6))));
          const obj = JSON.parse(jsonStr);
          if (obj && obj.u && obj.r) {
            return { dbUrl: normalizeFirebaseDbUrl(obj.u), roomCode: sanitizeRoomCode(obj.r) };
          }
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
        return null;
      }

      function mergeArrayByIdWithDeletes(localArr, remoteArr, deletedMap) {
        const map = new Map();
        const del = deletedMap || {};
        (Array.isArray(localArr) ? localArr : []).forEach(item => {
          if (!item || !item.id || del[item.id]) return;
          map.set(item.id, item);
        });
        (Array.isArray(remoteArr) ? remoteArr : []).forEach(rItem => {
          if (!rItem || !rItem.id || del[rItem.id]) return;
          const lItem = map.get(rItem.id);
          if (!lItem) {
            map.set(rItem.id, JSON.parse(JSON.stringify(rItem)));
          } else {
            const lTime = Number(lItem.updatedAt) || 0;
            const rTime = Number(rItem.updatedAt) || 0;
            if (rTime >= lTime) {
              map.set(rItem.id, JSON.parse(JSON.stringify(rItem)));
            }
          }
        });
        return Array.from(map.values());
      }

      function mergeBabyStoresForCloudSync(localRaw, remoteRaw) {
        const local = __bt().normalizeStore(localRaw);
        const remote = __bt().normalizeStore(remoteRaw);

        const rawMergedDeleted = Object.assign({}, local.deletedIds || {});
        Object.entries(remote.deletedIds || {}).forEach(([k, rTs]) => {
          const lTs = Number(rawMergedDeleted[k]) || 0;
          rawMergedDeleted[k] = Math.max(lTs, Number(rTs) || 0);
        });
        const mergedDeleted = __bt().pruneDeletedIds(rawMergedDeleted, __bt().getDeletedTtlDays(), BT_DELETED_MAX_ENTRIES);
        const babyMap = new Map();

        local.babies.forEach(b => {
          if (b && b.id && !mergedDeleted[b.id]) {
            babyMap.set(b.id, JSON.parse(JSON.stringify(b)));
          }
        });

        remote.babies.forEach((rb, rIdx) => {
          if (!rb || !rb.id || mergedDeleted[rb.id]) return;
          let lb = babyMap.get(rb.id);
          if (!lb && rb.profile && rb.profile.name) {
            const rName = rb.profile.name.trim().toLowerCase();
            if (rName) {
              lb = Array.from(babyMap.values()).find(x => x.profile && x.profile.name && x.profile.name.trim().toLowerCase() === rName);
            }
          }
          // Si el bebé local aún está en blanco ("baby_1" sin nombre) y el remoto es "baby_1", fusionar sobre baby_1
          if (!lb && rb.id === 'baby_1' && babyMap.has('baby_1')) {
            lb = babyMap.get('baby_1');
          }

          if (!lb) {
            const clonedRb = JSON.parse(JSON.stringify(rb));
            clonedRb.cloudSyncEnabled = true;
            babyMap.set(rb.id, clonedRb);
            return;
          }
          if (lb.cloudSyncEnabled === false) {
            return;
          }

          // 1. Perfil
          const lProfTime = Number(lb.profile && lb.profile.updatedAt) || 0;
          const rProfTime = Number(rb.profile && rb.profile.updatedAt) || 0;
          if (rProfTime > lProfTime || (!lb.profile.name && rb.profile && rb.profile.name)) {
            lb.profile = Object.assign({}, lb.profile, rb.profile);
          }

          // 2. Cronómetro de sueño en vivo
          const lSleepT = Number(lb.sleepTimer && lb.sleepTimer.updatedAt) || Number(lb.sleepTimer && lb.sleepTimer.startTime) || 0;
          const rSleepT = Number(rb.sleepTimer && rb.sleepTimer.updatedAt) || Number(rb.sleepTimer && rb.sleepTimer.startTime) || 0;
          if (rSleepT > lSleepT) {
            lb.sleepTimer = Object.assign({}, rb.sleepTimer);
          }

          // 3. Alimentación, Retiros, Tarros y Ajuste de Leche
          if (!lb.feeding) lb.feeding = { milkGoalMl: 600, entries: [], milkPickups: [], formulaCans: [], milkStockAdjustment: 0 };
          const rf = rb.feeding || {};
          lb.feeding.entries = mergeArrayByIdWithDeletes(lb.feeding.entries, rf.entries, mergedDeleted);
          lb.feeding.milkPickups = mergeArrayByIdWithDeletes(lb.feeding.milkPickups, rf.milkPickups, mergedDeleted);
          lb.feeding.formulaCans = mergeArrayByIdWithDeletes(lb.feeding.formulaCans, rf.formulaCans, mergedDeleted);
          if ((Number(rf.milkStockAdjUpdatedAt) || 0) > (Number(lb.feeding.milkStockAdjUpdatedAt) || 0)) {
            lb.feeding.milkStockAdjustment = Number(rf.milkStockAdjustment) || 0;
            lb.feeding.milkStockAdjUpdatedAt = rf.milkStockAdjUpdatedAt;
          }

          // 4. Pañales, Compras, Stock activo y Ajuste
          if (!lb.diapers) lb.diapers = { entries: [], purchases: [], stockAdjustment: 0 };
          const rd = rb.diapers || {};
          lb.diapers.entries = mergeArrayByIdWithDeletes(lb.diapers.entries, rd.entries, mergedDeleted);
          lb.diapers.purchases = mergeArrayByIdWithDeletes(lb.diapers.purchases, rd.purchases, mergedDeleted);
          if ((Number(rd.stockAdjUpdatedAt) || 0) > (Number(lb.diapers.stockAdjUpdatedAt) || 0)) {
            lb.diapers.stockAdjustment = Number(rd.stockAdjustment) || 0;
            lb.diapers.stockAdjUpdatedAt = rd.stockAdjUpdatedAt;
          }
          if ((Number(rd.activeStockUpdatedAt) || 0) > (Number(lb.diapers.activeStockUpdatedAt) || 0)) {
            lb.diapers.activeStockKey = rd.activeStockKey || '';
            lb.diapers.activeStockUpdatedAt = rd.activeStockUpdatedAt;
          }

          // 5. Sueño
          if (!lb.sleep) lb.sleep = { entries: [] };
          const rs = rb.sleep || {};
          lb.sleep.entries = mergeArrayByIdWithDeletes(lb.sleep.entries, rs.entries, mergedDeleted);

          // 6. Salud: Vacunas, Controles, Medicamentos, Tomas (medLogs) y Logs
          if (!lb.health) lb.health = { vaccines: [], medicalControls: [], medications: [], medLogs: {}, logs: [] };
          const rh = rb.health || {};
          lb.health.medicalControls = mergeArrayByIdWithDeletes(lb.health.medicalControls, rh.medicalControls, mergedDeleted);
          lb.health.medications = mergeArrayByIdWithDeletes(lb.health.medications, rh.medications, mergedDeleted);
          lb.health.logs = mergeArrayByIdWithDeletes(lb.health.logs, rh.logs, mergedDeleted);

          // Vacunas (base + personalizadas)
          const vaxMap = new Map();
          (Array.isArray(lb.health.vaccines) ? lb.health.vaccines : []).forEach(v => {
            if (v && v.id && !mergedDeleted[v.id]) vaxMap.set(v.id, v);
          });
          (Array.isArray(rh.vaccines) ? rh.vaccines : []).forEach(rv => {
            if (!rv || !rv.id || mergedDeleted[rv.id]) return;
            const lv = vaxMap.get(rv.id);
            if (!lv) {
              vaxMap.set(rv.id, JSON.parse(JSON.stringify(rv)));
            } else {
              const lVt = Number(lv.updatedAt) || (lv.done ? 1 : 0);
              const rVt = Number(rv.updatedAt) || (rv.done ? 1 : 0);
              if (rVt > lVt || (rVt === lVt && rv.done && !lv.done)) {
                vaxMap.set(rv.id, Object.assign({}, lv, rv));
              }
            }
          });
          const baseCanonicalVax = createEmptyBabyRecord('tmp', 1).health.vaccines;
          const baseCanonicalMap = new Map(baseCanonicalVax.map(v => [v.id, v]));
          lb.health.vaccines = Array.from(vaxMap.values()).filter(v => {
            if (!v || !v.id) return false;
            if (/rotavirus/i.test(String(v.name || '')) && !String(v.id).startsWith('v_custom_')) {
              if (baseCanonicalMap.has(v.id)) {
                const canon = baseCanonicalMap.get(v.id);
                v.name = canon.name;
                v.age = canon.age;
                v.done = false;
                v.date = '';
                v.location = '';
                v.notes = '';
                return true;
              }
              return false;
            }
            if (baseCanonicalMap.has(v.id)) {
              const canon = baseCanonicalMap.get(v.id);
              v.name = canon.name;
              v.age = canon.age;
            }
            return true;
          });

          // Tomas de medicamentos (medLogs)
          if (!lb.health.medLogs) lb.health.medLogs = {};
          if (rh.medLogs && typeof rh.medLogs === 'object') {
            Object.entries(rh.medLogs).forEach(([k, val]) => {
              if (val) lb.health.medLogs[k] = true;
            });
          }

          // 7. Curva de Crecimiento e Hitos
          lb.growth = mergeArrayByIdWithDeletes(lb.growth, rb.growth, mergedDeleted);
          if (lb.growth.length > 0) {
            const lastG = lb.growth[lb.growth.length - 1];
            lb.health.weightKg = lastG.weight;
            lb.health.heightCm = lastG.height;
            lb.health.headCm = lastG.head;
          }

          if (!lb.development) lb.development = { milestones: [] };
          const rdM = (rb.development && Array.isArray(rb.development.milestones)) ? rb.development.milestones : [];
          lb.development.milestones = mergeArrayByIdWithDeletes(lb.development.milestones, rdM, mergedDeleted);
        });

        const mergedBabies = Array.from(babyMap.values());
        if (mergedBabies.length === 0) {
          mergedBabies.push(createEmptyBabyRecord('baby_1', 1));
        }

        return __bt().normalizeStore({
          activeTab: local.activeTab || 'cuidados',
          growthChartMetric: local.growthChartMetric || 'all',
          activeBabyId: mergedBabies.some(b => b.id === local.activeBabyId) ? local.activeBabyId : mergedBabies[0].id,
          lastUpdatedAt: Math.max(Number(local.lastUpdatedAt) || 0, Number(remote.lastUpdatedAt) || 0, Date.now()),
          deletedIds: mergedDeleted,
          babies: mergedBabies
        });
      }

      function updateBtCloudSyncUI(statusState = null, detailText = null) {
        const dot = null;
        const btnLabel = null;
        const modalDot = document.getElementById('babyCloudSyncModalStatusDot');
        const modalStatus = document.getElementById('babyCloudSyncModalStatusText');
        const modalLastTime = document.getElementById('babyCloudSyncLastTime');
        const syncNowBtn = document.getElementById('babyCloudSyncNowBtn');
        const discBtn = document.getElementById('babyCloudSyncDisconnectBtn');
        const shareBox = document.getElementById('babyCloudSyncInviteShareBox');
        const genCodeInput = document.getElementById('babyCloudSyncGeneratedCode');

        const isEnabled = !!(btCloudConfig && btCloudConfig.enabled && btCloudConfig.dbUrl && btCloudConfig.roomCode);
        const state = statusState || (isEnabled ? 'online' : 'offline');

        const dotClass = state === 'syncing'
          ? 'w-2 h-2 rounded-full bg-amber-400 animate-ping'
          : (state === 'online'
            ? 'w-2 h-2 rounded-full bg-emerald-400'
            : (state === 'error' ? 'w-2 h-2 rounded-full bg-rose-400' : 'w-2 h-2 rounded-full bg-slate-500'));

        if (modalDot) modalDot.className = dotClass.replace('w-2 h-2', 'w-2.5 h-2.5');
        if (typeof window.refreshAllLivePillsUI === 'function') window.refreshAllLivePillsUI(true);

        if (modalStatus) {
          if (!isEnabled) {
            modalStatus.textContent = 'Desconectado (Solo guardado en este celular)';
          } else if (state === 'syncing') {
            modalStatus.textContent = `Sincronizando sala "${btCloudConfig.roomCode}"...`;
          } else if (state === 'error') {
            modalStatus.textContent = `Sin conexión temporal con la sala "${btCloudConfig.roomCode}"`;
          } else {
            modalStatus.textContent = `Conectado en vivo · Sala "${btCloudConfig.roomCode}"`;
          }
        }

        if (modalLastTime && detailText) {
          modalLastTime.textContent = detailText;
        }

        if (syncNowBtn) syncNowBtn.classList.toggle('hidden', !isEnabled);
        if (discBtn) discBtn.classList.toggle('hidden', !isEnabled);
        const babyGenBtn = document.getElementById('babyCloudSyncGenBtn');
        const babyRoomIn = document.getElementById('babyCloudSyncRoomCode');
        if (babyGenBtn) babyGenBtn.classList.toggle('hidden', isEnabled);
        const babyDelCloudBtn = document.getElementById('babyCloudSyncDeleteCloudBtn');
        if (babyDelCloudBtn) babyDelCloudBtn.classList.toggle('hidden', !isEnabled);
        if (babyRoomIn) {
          babyRoomIn.readOnly = isEnabled;
          babyRoomIn.classList.toggle('opacity-75', isEnabled);
        }
        if (shareBox) {
          shareBox.classList.toggle('hidden', !isEnabled);
          if (isEnabled && genCodeInput) {
            genCodeInput.value = generateBtInviteToken(btCloudConfig.dbUrl, btCloudConfig.roomCode);
          }
        }

        const delCountEl = document.getElementById('babyCloudSyncDeletedCount');
        if (delCountEl) {
          const count = (__bt().getStore() && __bt().getStore().deletedIds && typeof __bt().getStore().deletedIds === 'object')
            ? Object.keys(__bt().getStore().deletedIds).length
            : 0;
          delCountEl.textContent = `Historial de bajas (deletedIds): ${count} registro${count === 1 ? '' : 's'} (poda automática a 90 días)`;
        }
      }

      let btPendingCloudRender = false;
      let btPendingBlurTimeout = null;
      const BT_MODAL_IDS_PROTECTED = [
        'babyFeedingModal', 'babyDiaperModal', 'babyVaccineQuickModal',
        'babyGrowthQuickModal', 'babyMilestoneQuickModal', 'babySleepQuickModal',
        'babyMilkPickupModal', 'babyFormulaCanModal', 'babyDiaperPurchaseModal',
        'babyControlModal', 'babyMedModal'
      ];

      function isUserEditingInBabyModule() {
        const activeEl = document.activeElement;
        const babyViewEl = document.getElementById('btMainContent');
        if (activeEl && babyViewEl && babyViewEl.contains(activeEl)) {
          const tag = (activeEl.tagName || '').toUpperCase();
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || activeEl.isContentEditable) {
            return { editing: true, activeEl };
          }
        }
        for (let i = 0; i < BT_MODAL_IDS_PROTECTED.length; i++) {
          const m = document.getElementById(BT_MODAL_IDS_PROTECTED[i]);
          if (m && !m.classList.contains('hidden')) {
            return { editing: true, activeEl: activeEl || m };
          }
        }
        return { editing: false, activeEl: null };
      }

      function safeRenderBtFromCloudSync() {
        const state = isUserEditingInBabyModule();
        if (state.editing) {
          btPendingCloudRender = true;
          updateBtCloudSyncUI('online', '✏️ Editando en curso: los cambios remotos se guardaron en memoria y se mostrarán al terminar de escribir.');
          if (state.activeEl && typeof state.activeEl.addEventListener === 'function') {
            state.activeEl.addEventListener('blur', function onBlurDeferredRender() {
              if (btPendingBlurTimeout) clearTimeout(btPendingBlurTimeout);
              btPendingBlurTimeout = setTimeout(() => {
                const recheck = isUserEditingInBabyModule();
                if (!recheck.editing && btPendingCloudRender) {
                  btPendingCloudRender = false;
                  __bt().renderMain();
                }
              }, 180);
            }, { once: true });
          }
          return;
        }
        btPendingCloudRender = false;
        __bt().renderMain();
      }

      async function btFetchWithTimeout(url, options, timeoutMs) {
        const ms = timeoutMs || 15000;
        if (typeof AbortController === 'undefined') {
          return Promise.race([
            fetch(url, options),
            new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), ms))
          ]);
        }
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), ms);
        try {
          return await fetch(url, Object.assign({}, options, { signal: controller.signal }));
        } finally {
          clearTimeout(timer);
        }
      }

      async function performBabyCloudSync(pushAfterMerge = true) {
        const endpoint = getBtCloudEndpointUrl();
        if (!endpoint) return false;
        // Si una sincronización quedó colgada más de 30 s, se libera para no bloquear las siguientes
        if (btCloudIsSyncing && (Date.now() - btCloudSyncStartedAt) > 30000) btCloudIsSyncing = false;
        if (btCloudIsSyncing) return false;
        btCloudIsSyncing = true;
        btCloudSyncStartedAt = Date.now();
        updateBtCloudSyncUI('syncing');

        try {
          const res = await btFetchWithTimeout(endpoint, {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
            cache: 'no-store'
          }, 15000);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const remotePayload = await res.json();

          if (remotePayload && remotePayload.babyTracker) {
            const prevSnapshot = JSON.stringify({ babies: __bt().getStore().babies, deletedIds: __bt().getStore().deletedIds });
            const mergedStore = mergeBabyStoresForCloudSync(__bt().getStore(), remotePayload.babyTracker);
            const nextSnapshot = JSON.stringify({ babies: mergedStore.babies, deletedIds: mergedStore.deletedIds });
            if (prevSnapshot !== nextSnapshot) {
              __bt().setStore(mergedStore);
              __bt().getStore().lastUpdatedAt = Math.max(Number(__bt().getStore().lastUpdatedAt || 0), Number(remotePayload.updatedAt || 0));
              __bt().saveState({ skipCloudPush: true });
              safeRenderBtFromCloudSync();
              updateBtSleepTimerDisplay();
            }
          }
          if (remotePayload && typeof window.mergeFamilyExtrasFromCloud === 'function') {
            window.mergeFamilyExtrasFromCloud(remotePayload);
          }

          if (pushAfterMerge || btCloudLocalVersion !== btCloudPushedVersion || !remotePayload || !remotePayload.babyTracker) {
            const versionAtPush = btCloudLocalVersion;
            const syncedBabiesOnly = (__bt().getStore().babies || []).filter(b => b && b.cloudSyncEnabled !== false);
            const cloudSafeStore = Object.assign({}, __bt().getStore(), {
              babies: syncedBabiesOnly,
              activeBabyId: syncedBabiesOnly.some(b => b.id === __bt().getStore().activeBabyId)
                ? __bt().getStore().activeBabyId
                : (syncedBabiesOnly[0] ? syncedBabiesOnly[0].id : __bt().getStore().activeBabyId)
            });
            const extrasPayload = typeof window.buildFamilyExtrasForCloud === 'function' ? window.buildFamilyExtrasForCloud() : {};
            const payloadToPush = Object.assign({
              app: 'Calendario_BabySync',
              roomCode: sanitizeRoomCode(btCloudConfig.roomCode),
              updatedAt: Date.now(),
              updatedBy: btCloudConfig.deviceName || 'Familiar',
              babyTracker: cloudSafeStore
            }, extrasPayload);
            const putRes = await btFetchWithTimeout(endpoint, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payloadToPush)
            }, 15000);
            if (!putRes.ok) throw new Error(`PUT HTTP ${putRes.status}`);
            btCloudPushedVersion = versionAtPush;
          }

          const nowStr = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          btLastSyncedIso = nowStr;
          const byWho = (remotePayload && remotePayload.updatedBy) ? ` · Últ. edición: ${remotePayload.updatedBy}` : '';
          updateBtCloudSyncUI('online', `✔ Sincronizado a las ${nowStr}${byWho}. Todos los celulares conectados ven la misma información del bebé.`);
          btCloudIsSyncing = false;
          if (btCloudLocalVersion !== btCloudPushedVersion) {
            setTimeout(() => performBabyCloudSync(true), 500);
          }
          return true;
        } catch (err) {
          console.warn('Error en sincronización en la nube del bebé:', err);
          const msg = String((err && err.message) || '');
          const code = (msg.match(/HTTP (\d{3})/) || [])[1];
          let hint;
          if (err && (err.roomName || r.name === 'AbortError' || msg === 'TIMEOUT')) {
            hint = 'Firebase tardó demasiado en responder. Se reintentará automáticamente.';
          } else if (code === '401' || code === '403') {
            hint = 'Firebase rechazó el acceso (HTTP ' + code + '). Revisa las Reglas de Realtime Database y pulsa Publicar.';
          } else if (code === '404') {
            hint = 'La URL de la base no existe (HTTP 404). Cópiala de nuevo desde Realtime Database > Datos.';
          } else if (code) {
            hint = 'Firebase respondió con error HTTP ' + code + '. Inténtalo de nuevo en unos minutos.';
          } else {
            hint = 'No hay conexión con Firebase. Verifica tu internet y que la URL esté completa.';
          }
          updateBtCloudSyncUI('error', '⚠️ ' + hint);
          btCloudIsSyncing = false;
          return false;
        }
      }

      function scheduleBabyCloudPush() {
        if (!getBtCloudEndpointUrl()) return;
        btCloudLocalVersion++;
        if (btCloudPushTimeout) clearTimeout(btCloudPushTimeout);
        btCloudPushTimeout = setTimeout(() => {
          performBabyCloudSync(true);
        }, 500);
      }

      function startBabyCloudRealtimeListener() {
        stopBabyCloudRealtimeListener();
        const endpoint = getBtCloudEndpointUrl();
        if (!endpoint) {
          updateBtCloudSyncUI('offline');
          return;
        }

        performBabyCloudSync(true);

        // 1. Server-Sent Events (SSE) nativo de Firebase para actualización instantánea (< 1s)
        if (typeof EventSource !== 'undefined') {
          try {
            btCloudEventSource = new EventSource(endpoint);
            const handleFirebaseSseEvent = function(ev) {
              try {
                const parsed = JSON.parse(ev.data);
                const remoteData = parsed && parsed.data;
                if (remoteData && remoteData.babyTracker && Number(remoteData.updatedAt) > Number(__bt().getStore().lastUpdatedAt || 0)) {
                  const prevSnapshot = JSON.stringify({ babies: __bt().getStore().babies, deletedIds: __bt().getStore().deletedIds });
                  const mergedStore = mergeBabyStoresForCloudSync(__bt().getStore(), remoteData.babyTracker);
                  const nextSnapshot = JSON.stringify({ babies: mergedStore.babies, deletedIds: mergedStore.deletedIds });
                  __bt().setStore(mergedStore);
                  __bt().getStore().lastUpdatedAt = Math.max(Number(__bt().getStore().lastUpdatedAt || 0), Number(remoteData.updatedAt || 0));
                  __bt().saveState({ skipCloudPush: true });
                  if (prevSnapshot !== nextSnapshot) {
                    safeRenderBtFromCloudSync();
                  }
                  updateBtSleepTimerDisplay();
                  const nowStr = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                  updateBtCloudSyncUI('online', `✔ Actualizado en vivo (${nowStr}) por ${remoteData.updatedBy || 'otro celular'}.`);
                }
              } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
            };
            btCloudEventSource.addEventListener('put', handleFirebaseSseEvent);
            btCloudEventSource.addEventListener('patch', handleFirebaseSseEvent);
          } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
        }

        // 2. Respaldo por consulta periódica (ideal para WebView / APK móvil)
        btCloudLastPollAt = Date.now();
        // Si la conexión en vivo (SSE) está abierta, solo se consulta cada 2 minutos; si no, cada 15 s.
        btCloudPollInterval = setInterval(() => {
          if (document.visibilityState !== 'visible') return;
          const sseOpen = !!(btCloudEventSource && btCloudEventSource.readyState === 1);
          const minGapMs = sseOpen ? 120000 : 15000;
          if (Date.now() - btCloudLastPollAt < minGapMs) return;
          btCloudLastPollAt = Date.now();
          performBabyCloudSync(false);
        }, 15000);
      }

      function stopBabyCloudRealtimeListener() {
        if (btCloudEventSource) {
          try { btCloudEventSource.close(); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
          btCloudEventSource = null;
        }
        if (btCloudPollInterval) {
          clearInterval(btCloudPollInterval);
          btCloudPollInterval = null;
        }
      }

      async function openBabyCloudSyncModal() {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('babyCloudSyncModal');
        if (typeof hasFullAccess === 'function' && !hasFullAccess()) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('cloud_sync');
          return;
        }
        const modal = document.getElementById('babyCloudSyncModal');
        if (!modal) return;
        const urlInput = document.getElementById('babyCloudSyncDbUrl');
        const roomInput = document.getElementById('babyCloudSyncRoomCode');
        const devInput = document.getElementById('babyCloudSyncDeviceName');
        const invInput = document.getElementById('babyCloudSyncInviteInput');

        if (urlInput) urlInput.value = DEFAULT_OMNITASK_FIREBASE_URL || btCloudConfig.dbUrl || '';
        if (roomInput) roomInput.value = btCloudConfig.roomCode || '';
        if (devInput) devInput.value = btCloudConfig.deviceName || '';
        if (invInput) invInput.value = '';

        updateBtCloudSyncUI();
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }

      function closeBabyCloudSyncModal() {
        const modal = document.getElementById('babyCloudSyncModal');
        if (modal) {
          modal.classList.add('hidden');
          modal.classList.remove('flex');
        }
      }

      async function saveBabyCloudSyncConfig(e) {
        if (e) e.preventDefault();
        const dbUrl = normalizeFirebaseDbUrl(DEFAULT_OMNITASK_FIREBASE_URL || document.getElementById('babyCloudSyncDbUrl')?.value || '');
        const roomCode = sanitizeRoomCode(document.getElementById('babyCloudSyncRoomCode')?.value || '');
        const deviceName = (document.getElementById('babyCloudSyncDeviceName')?.value || '').trim() || 'Familiar';

        if (!dbUrl || !isValidFirebaseDbUrl(dbUrl)) {
          showToast('URL no válida', 'Ingresa la URL completa de Firebase Realtime Database (termina en .firebaseio.com o .firebasedatabase.app).', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        let finalRoomCode = roomCode;
        if (!finalRoomCode) {
          finalRoomCode = window.generateStrongOmniTaskRoomCode();
        }
        if (finalRoomCode.length < 12) {
          showToast('Código muy corto', 'Usa al menos 12 caracteres o pulsa "Generar" para crear un código seguro.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }

        saveBtCloudConfigState({
          enabled: true,
          dbUrl,
          roomCode: finalRoomCode,
          deviceName
        });

        startBabyCloudRealtimeListener();
        showToast('Sincronización Activada', `Conectado a la sala familiar "${finalRoomCode}".`, 'fa-cloud', 'text-emerald-400');
      }

      function applyBabyCloudSyncInviteCode() {
        const rawCode = document.getElementById('babyCloudSyncInviteInput')?.value || '';
        const parsed = parseBtInviteToken(rawCode);
        if (!parsed) {
          showToast('Código inválido', 'El código debe comenzar con BSYNC-. Pídele al primer celular que lo copie desde este menú.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }

        if (!isValidFirebaseDbUrl(parsed.dbUrl)) {
          showToast('Código inválido', 'La invitación no apunta a una base de Firebase válida.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }

        const urlInput = document.getElementById('babyCloudSyncDbUrl');
        const roomInput = document.getElementById('babyCloudSyncRoomCode');
        if (urlInput) urlInput.value = parsed.dbUrl;
        if (roomInput) roomInput.value = parsed.roomCode;

        const deviceName = (document.getElementById('babyCloudSyncDeviceName')?.value || '').trim() || 'Familiar';
        saveBtCloudConfigState({
          enabled: true,
          dbUrl: parsed.dbUrl,
          roomCode: parsed.roomCode,
          deviceName
        });

        startBabyCloudRealtimeListener();
        showToast('¡Celular Vinculado!', `Conectado a la sala familiar "${parsed.roomCode}".`, 'fa-link', 'text-emerald-400');
      }

      function copyBabyCloudSyncInviteCode() {
        const code = generateBtInviteToken(btCloudConfig.dbUrl, btCloudConfig.roomCode);
        if (!code) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(() => {
            showToast('Código Copiado', 'Envíalo por WhatsApp para vincular el otro celular.', 'fa-copy', 'text-emerald-400');
          }).catch(_err => { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', _err); });
        } else {
          const input = document.getElementById('babyCloudSyncGeneratedCode');
          if (input) {
            input.select();
            document.execCommand('copy');
            showToast('Código Copiado', 'Envíalo por WhatsApp para vincular el otro celular.', 'fa-copy', 'text-emerald-400');
          }
        }
      }

      let babyDelConfirmAt = 0;
      async function deleteBabyCloudRoomFromFirebase() {
        const now = Date.now();
        if (now - babyDelConfirmAt > 5000) {
          babyDelConfirmAt = now;
          showToast('Confirmar borrado en la nube', 'Toca "Borrar nube" otra vez para eliminar la sala en Firebase (tus datos locales NO se borran).', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        babyDelConfirmAt = 0;
        const endpoint = getBtCloudEndpointUrl();
        stopBabyCloudRealtimeListener();
        if (endpoint) {
          try { await btFetchWithTimeout(endpoint, { method: 'DELETE' }); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
        }
        saveBtCloudConfigState({
          enabled: false,
          dbUrl: DEFAULT_OMNITASK_FIREBASE_URL || '',
          roomCode: '',
          deviceName: btCloudConfig.deviceName || ''
        });
        const rIn = document.getElementById('babyCloudSyncRoomCode');
        if (rIn) rIn.value = '';
        showToast('Sala borrada de la nube', 'Se eliminó la sala de Firebase. Tus datos del bebé siguen guardados en tu celular.', 'fa-circle-check', 'text-emerald-400');
      }
      window.deleteBabyCloudRoomFromFirebase = deleteBabyCloudRoomFromFirebase;
      window.triggerFamilyRoomSync = function () { if (typeof scheduleBabyCloudPush === 'function') scheduleBabyCloudPush(); if (typeof window.logOmniTaskRoomActivity === 'function') window.logOmniTaskRoomActivity('☁️ Sincronización', 'Actualizó datos compartidos', '', true); };
      window.applyBabySyncConfigFromUnifiedPicker = function (babyId, roomCode) {
        try {
          if (babyId && __bt().getStore() && Array.isArray(__bt().getStore().babies)) {
            const b = __bt().getStore().babies.find(x => x.id === babyId);
            if (b) {
              b.syncRoomCode = roomCode || '';
              b.cloudSyncEnabled = !!roomCode;
            }
          }
          if (roomCode) {
            btCloudConfig.dbUrl = (btCloudConfig.dbUrl || DEFAULT_OMNITASK_FIREBASE_URL || '').replace(/\/+$/, '');
            btCloudConfig.roomCode = roomCode;
            btCloudConfig.deviceName = btCloudConfig.deviceName || 'Familiar';
            saveBtCloudConfig();
            if (typeof startBabyCloudSyncPolling === 'function') startBabyCloudSyncPolling();
            if (typeof performBabyCloudSync === 'function') performBabyCloudSync(true);
          } else if (!babyId) {
            btCloudConfig.roomCode = '';
            saveBtCloudConfig();
            if (typeof stopBabyCloudSyncPolling === 'function') stopBabyCloudSyncPolling();
          }
          __bt().saveState({ skipCloudPush: !roomCode });
          if (typeof renderBtHeader === 'function') renderBtHeader();
          if (typeof updateBtCloudSyncUI === 'function') updateBtCloudSyncUI();
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', _err); }
      };

      function disconnectBabyCloudSync() {
        stopBabyCloudRealtimeListener();
        saveBtCloudConfigState({
          enabled: false,
          dbUrl: DEFAULT_OMNITASK_FIREBASE_URL || '',
          roomCode: btCloudConfig.roomCode || '',
          deviceName: btCloudConfig.deviceName || ''
        });
        showToast('Sincronización Desconectada', 'Los cambios del bebé ahora se guardan solo en este celular.', 'fa-cloud', 'text-amber-400');
      }

      function triggerBabyCloudSyncNow() {
        performBabyCloudSync(true).then(ok => {
          if (ok) showToast('Sincronizado', 'Los datos del bebé están al día en todos los celulares.', 'fa-circle-check', 'text-emerald-400');
        });
      }

      function compactBabyCloudDeletedIdsNow() {
        const beforeCount = (__bt().getStore() && __bt().getStore().deletedIds && typeof __bt().getStore().deletedIds === 'object')
          ? Object.keys(__bt().getStore().deletedIds).length
          : 0;
        // Conserva solo las bajas de los últimos 7 días (máximo 100) para aligerar localStorage y Firebase
        __bt().getStore().deletedIds = __bt().pruneDeletedIds(__bt().getStore().deletedIds, 7, 100);
        const afterCount = Object.keys(__bt().getStore().deletedIds).length;
        __bt().saveState();
        updateBtCloudSyncUI();
        const removed = Math.max(0, beforeCount - afterCount);
        showToast('Historial Compactado', `Se liberaron ${removed} registros antiguos (${afterCount} recientes activos).`, 'fa-broom', 'text-emerald-400');
      }

      function copyBabyCloudFirebaseRules() {
        const rulesEl = document.getElementById('babyCloudSyncRulesText');
        const rulesText = rulesEl ? rulesEl.value : '';
        if (!rulesText) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(rulesText).then(() => {
            showToast('Reglas Copiadas', 'Pégalas en la pestaña "Reglas" de Firebase Realtime Database y pulsa Publicar.', 'fa-shield-halved', 'text-emerald-400');
          }).catch(_err => { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', _err); });
        } else if (rulesEl) {
          rulesEl.select();
          showToast('Texto seleccionado', 'Usa Copiar en tu dispositivo para copiar las reglas de Firebase.', 'fa-shield-halved', 'text-sky-400');
        }
      }

      window.addEventListener('online', function() {
        if (btCloudConfig && btCloudConfig.enabled && btCloudConfig.dbUrl && btCloudConfig.roomCode) {
          startBabyCloudRealtimeListener();
        }
      });

      window.openBabyCloudSyncModal = openBabyCloudSyncModal;
      window.closeBabyCloudSyncModal = closeBabyCloudSyncModal;
      window.saveBabyCloudSyncConfig = saveBabyCloudSyncConfig;
      window.applyBabyCloudSyncInviteCode = applyBabyCloudSyncInviteCode;
      window.copyBabyCloudSyncInviteCode = copyBabyCloudSyncInviteCode;
      window.disconnectBabyCloudSync = disconnectBabyCloudSync;
      window.triggerBabyCloudSyncNow = triggerBabyCloudSyncNow;
      window.compactBabyCloudDeletedIdsNow = compactBabyCloudDeletedIdsNow;
      window.copyBabyCloudFirebaseRules = copyBabyCloudFirebaseRules;
      window.scheduleBabyCloudPush = scheduleBabyCloudPush;

  document.addEventListener('DOMContentLoaded', function() {
    try {
      updateBtCloudSyncUI();
      if (btCloudConfig && btCloudConfig.enabled) {
        startBabyCloudRealtimeListener();
      }
    } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('27-baby-cloud-sync.js', e); }
  });
  document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'visible' && btCloudConfig && btCloudConfig.enabled) {
      performBabyCloudSync(false);
    }
  });
})();
