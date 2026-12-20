// Módulo independiente de Sincronización en Vivo para Turnos (usa /baby_rooms/shifts_<sala>.json)
    (function () {
      const SHIFTS_CLOUD_KEY = 'cal_shifts_cloud_sync_v1';
      const FIREBASE_BASE = 'https://omnitask-12556-default-rtdb.firebaseio.com';
      let shiftsCloudConfig = { enabled: false, roomCode: '', deviceName: '' };
      let shiftsSyncing = false;
      let shiftsPushTimer = null;
      let shiftsEventSource = null;
      let shiftsPollInterval = null;
      let shiftsLastUpdatedAt = 0;

      function loadShiftsCloudConfig() {
        try {
          const raw = JSON.parse(window.OmniStore.get(SHIFTS_CLOUD_KEY) || 'null');
          if (raw && typeof raw === 'object') {
            shiftsCloudConfig = {
              enabled: !!raw.enabled,
              roomCode: String(raw.roomCode || '').trim(),
              deviceName: String(raw.deviceName || '').trim()
            };
          }
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('06-shifts-sync.js', e); }
      }

      function saveShiftsCloudConfigState(cfg) {
        shiftsCloudConfig = cfg;
        try { window.OmniStore.set(SHIFTS_CLOUD_KEY, JSON.stringify(cfg)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('06-shifts-sync.js', e); }
        updateShiftsCloudUI();
      }

      function sanitizeShiftsRoom(raw) {
        return String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 50);
      }

      function getShiftsEndpoint() {
        if (!shiftsCloudConfig.enabled || !shiftsCloudConfig.roomCode) return '';
        const room = sanitizeShiftsRoom(shiftsCloudConfig.roomCode);
        if (!room || room.length < 12) return '';
        return ''; // Migrado a omnitask_hub con Firebase Auth
      }

      function updateShiftsCloudUI(state, msg) {
        const dot = document.getElementById('shiftsCloudSyncStatusDot');
        const mDot = document.getElementById('shiftsCloudSyncModalStatusDot');
        const mTxt = document.getElementById('shiftsCloudSyncModalStatusText');
        const mLast = document.getElementById('shiftsCloudSyncLastTime');
        const nowBtn = document.getElementById('shiftsCloudSyncNowBtn');
        const discBtn = document.getElementById('shiftsCloudSyncDisconnectBtn');
        const shareBox = document.getElementById('shiftsCloudSyncInviteShareBox');
        const genCode = document.getElementById('shiftsCloudSyncGeneratedCode');

        const active = !!(shiftsCloudConfig.enabled && shiftsCloudConfig.roomCode);
        const effState = state || (active ? 'online' : 'offline');
        const dotCls = effState === 'online' ? 'bg-emerald-400' : (effState === 'syncing' ? 'bg-amber-400 animate-pulse' : (effState === 'error' ? 'bg-rose-400' : 'bg-slate-500'));

        if (dot) dot.className = `w-2 h-2 rounded-full ${dotCls}`;
        if (typeof window.refreshAllLivePillsUI === 'function') window.refreshAllLivePillsUI(true);
        if (mDot) mDot.className = `w-2.5 h-2.5 rounded-full ${dotCls}`;
        if (mTxt) {
          mTxt.textContent = effState === 'online'
            ? `Conectado en vivo · Sala "${shiftsCloudConfig.roomCode}"`
            : (effState === 'syncing' ? 'Sincronizando turnos...' : (effState === 'error' ? `Error en sala "${shiftsCloudConfig.roomCode}"` : 'Desconectado (Solo en este celular)'));
        }
        if (mLast && msg) mLast.textContent = msg;
        if (nowBtn) nowBtn.classList.toggle('hidden', !active);
        if (discBtn) discBtn.classList.toggle('hidden', !active);
        const sGenBtn = document.getElementById('shiftsCloudSyncGenBtn');
        const sRoomIn = document.getElementById('shiftsCloudSyncRoomCode');
        if (sGenBtn) sGenBtn.classList.toggle('hidden', active);
        const sDelCloudBtn = document.getElementById('shiftsCloudSyncDeleteCloudBtn');
        if (sDelCloudBtn) sDelCloudBtn.classList.toggle('hidden', !active);
        if (sRoomIn) {
          sRoomIn.readOnly = active;
          sRoomIn.classList.toggle('opacity-75', active);
        }
        if (shareBox && genCode) {
          shareBox.classList.toggle('hidden', !active);
          if (active) {
            try {
              const b64 = btoa(unescape(encodeURIComponent(JSON.stringify({ r: shiftsCloudConfig.roomCode }))));
              genCode.value = 'TSYNC-' + b64;
            } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('06-shifts-sync.js', e); }
          }
        }
      }

      window.generateStrongShiftsRoomCode = function () {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const seg = (n) => Array.from({ length: n }, () => { const arr = new Uint32Array(1); (window.crypto || window.msCrypto).getRandomValues(arr); return chars[arr[0] % chars.length]; }).join('');
        const code = `TR-${seg(4)}-${seg(4)}-${seg(4)}`;
        const input = document.getElementById('shiftsCloudSyncRoomCode');
        if (input) input.value = code;
        return code;
      };

      window.openShiftsCloudSyncModal = async function () {
        if (typeof hasFullAccess === 'function' && !hasFullAccess()) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('cloud_sync');
          return;
        }
        if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('shiftsCloudSyncModal');
        const modal = document.getElementById('shiftsCloudSyncModal');
        if (!modal) return;
        const rIn = document.getElementById('shiftsCloudSyncRoomCode');
        const dIn = document.getElementById('shiftsCloudSyncDeviceName');
        const iIn = document.getElementById('shiftsCloudSyncInviteInput');
        if (rIn) rIn.value = shiftsCloudConfig.roomCode || '';
        if (dIn) dIn.value = shiftsCloudConfig.deviceName || '';
        if (iIn) iIn.value = '';
        updateShiftsCloudUI();
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      };

      window.closeShiftsCloudSyncModal = function () {
        const modal = document.getElementById('shiftsCloudSyncModal');
        if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
      };

      async function performShiftsCloudSync(pushAfterMerge = true) {
        const endpoint = getShiftsEndpoint();
        if (!endpoint || shiftsSyncing) return false;
        shiftsSyncing = true;
        updateShiftsCloudUI('syncing');
        try {
          const res = await (window.otFetchWithTimeout || fetch)(endpoint, { method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-store' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const remote = await res.json();
          if (remote && remote.sharedShifts && typeof mergeRemoteShiftsSnapshot === 'function') {
            mergeRemoteShiftsSnapshot(remote.sharedShifts);
            shiftsLastUpdatedAt = Math.max(shiftsLastUpdatedAt, Number(remote.updatedAt || 0));
          }
          if (pushAfterMerge && typeof buildSharedShiftsSnapshot === 'function') {
            const payload = {
              app: 'OmniTask_ShiftsSync',
              roomCode: sanitizeShiftsRoom(shiftsCloudConfig.roomCode),
              updatedAt: Date.now(),
              updatedBy: shiftsCloudConfig.deviceName || 'Familiar',
              sharedShifts: buildSharedShiftsSnapshot()
            };
            const putRes = await (window.otFetchWithTimeout || fetch)(endpoint, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            if (!putRes.ok) throw new Error(`PUT HTTP ${putRes.status}`);
            shiftsLastUpdatedAt = payload.updatedAt;
          }
          const tStr = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          updateShiftsCloudUI('online', `✔ Turnos sincronizados a las ${tStr}.`);
          shiftsSyncing = false;
          return true;
        } catch (err) {
          updateShiftsCloudUI('error', `⚠️ No se pudo sincronizar Turnos (${err.message || 'sin conexión'}).`);
          shiftsSyncing = false;
          return false;
        }
      }

      function startShiftsCloudListener() {
        stopShiftsCloudListener();
        const endpoint = getShiftsEndpoint();
        if (!endpoint) { updateShiftsCloudUI('offline'); return; }
        performShiftsCloudSync(true);
        if (typeof EventSource !== 'undefined') {
          try {
            shiftsEventSource = new EventSource(endpoint);
            const onEv = (ev) => {
              try {
                const parsed = JSON.parse(ev.data);
                const remote = parsed && parsed.data;
                if (remote && remote.sharedShifts && Number(remote.updatedAt) > shiftsLastUpdatedAt) {
                  if (typeof mergeRemoteShiftsSnapshot === 'function') mergeRemoteShiftsSnapshot(remote.sharedShifts);
                  shiftsLastUpdatedAt = Number(remote.updatedAt);
                  const tStr = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                  updateShiftsCloudUI('online', `✔ Turnos actualizados en vivo (${tStr}) por ${remote.updatedBy || 'otro celular'}.`);
                }
              } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('06-shifts-sync.js', e); }
            };
            shiftsEventSource.addEventListener('put', onEv);
            shiftsEventSource.addEventListener('patch', onEv);
          } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('06-shifts-sync.js', e); }
        }
        shiftsPollInterval = setInterval(() => {
          if (document.visibilityState === 'visible') performShiftsCloudSync(false);
        }, 30000);
      }

      function stopShiftsCloudListener() {
        if (shiftsEventSource) { try { shiftsEventSource.close(); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('06-shifts-sync.js', e); } shiftsEventSource = null; }
        if (shiftsPollInterval) { clearInterval(shiftsPollInterval); shiftsPollInterval = null; }
      }

      window.scheduleShiftsCloudPush = function () {
        if (!getShiftsEndpoint()) return;
        if (shiftsPushTimer) clearTimeout(shiftsPushTimer);
        shiftsPushTimer = setTimeout(() => performShiftsCloudSync(true), 500);
      };

      window.saveShiftsCloudSyncConfig = function (e) {
        if (e) e.preventDefault();
        let code = sanitizeShiftsRoom(document.getElementById('shiftsCloudSyncRoomCode')?.value || '');
        if (!code) code = sanitizeShiftsRoom(window.generateStrongShiftsRoomCode());
        if (code.length < 12) {
          showToast('Código muy corto', 'Usa al menos 12 caracteres o pulsa "Generar".', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        const dev = (document.getElementById('shiftsCloudSyncDeviceName')?.value || '').trim() || 'Familiar';
        saveShiftsCloudConfigState({ enabled: true, roomCode: code, deviceName: dev });
        startShiftsCloudListener();
        showToast('Turnos Conectados', `Sala de turnos "${code}" activa.`, 'fa-cloud', 'text-purple-300');
      };

      window.applyShiftsCloudSyncInviteCode = function () {
        const raw = (document.getElementById('shiftsCloudSyncInviteInput')?.value || '').trim();
        if (!raw.startsWith('TSYNC-')) {
          showToast('Código inválido', 'El código debe comenzar con TSYNC-.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        try {
          const obj = JSON.parse(decodeURIComponent(escape(atob(raw.slice(6)))));
          const code = sanitizeShiftsRoom(obj.r);
          if (code.length < 12) throw new Error('bad');
          const rIn = document.getElementById('shiftsCloudSyncRoomCode');
          if (rIn) rIn.value = code;
          const dev = (document.getElementById('shiftsCloudSyncDeviceName')?.value || '').trim() || 'Familiar';
          saveShiftsCloudConfigState({ enabled: true, roomCode: code, deviceName: dev });
          startShiftsCloudListener();
          showToast('¡Turnos Vinculados!', `Conectado a la sala "${code}".`, 'fa-link', 'text-purple-300');
        } catch (e) {
          showToast('Código inválido', 'No se pudo leer el código de invitación de turnos.', 'fa-triangle-exclamation', 'text-amber-400');
        }
      };

      window.copyShiftsCloudSyncInviteCode = function () {
        const val = document.getElementById('shiftsCloudSyncGeneratedCode')?.value || '';
        if (!val) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(() => showToast('Copiado', 'Código de Turnos copiado.', 'fa-copy', 'text-purple-300')).catch(_err => { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('06-shifts-sync.js', _err); });
        }
      };

      let shiftsDelConfirmAt = 0;
      window.deleteShiftsCloudRoomFromFirebase = async function () {
        const now = Date.now();
        if (now - shiftsDelConfirmAt > 5000) {
          shiftsDelConfirmAt = now;
          showToast('Confirmar borrado en la nube', 'Toca "Borrar nube" otra vez para eliminar la sala de Turnos en Firebase (tus turnos locales NO se borran).', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        shiftsDelConfirmAt = 0;
        const endpoint = getShiftsEndpoint();
        stopShiftsCloudListener();
        if (endpoint) {
          try { await (window.otFetchWithTimeout || fetch)(endpoint, { method: 'DELETE' }); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('06-shifts-sync.js', e); }
        }
        saveShiftsCloudConfigState({ enabled: false, roomCode: '', deviceName: shiftsCloudConfig.deviceName || '' });
        const rIn = document.getElementById('shiftsCloudSyncRoomCode');
        if (rIn) rIn.value = '';
        showToast('Sala de Turnos borrada', 'Se eliminó la sala de Firebase. Tus turnos siguen guardados en tu celular.', 'fa-circle-check', 'text-purple-300');
      };

      window.disconnectShiftsCloudSync = function () {
        stopShiftsCloudListener();
        saveShiftsCloudConfigState({ enabled: false, roomCode: shiftsCloudConfig.roomCode || '', deviceName: shiftsCloudConfig.deviceName || '' });
        showToast('Turnos Desconectados', 'Tus turnos ahora se guardan solo en este celular.', 'fa-cloud', 'text-amber-400');
      };

      window.triggerShiftsCloudSyncNow = function () {
        performShiftsCloudSync(true).then(ok => {
          if (ok) showToast('Turnos al día', 'Turnos sincronizados correctamente.', 'fa-circle-check', 'text-purple-300');
        });
      };

      loadShiftsCloudConfig();
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startShiftsCloudListener);
      } else {
        startShiftsCloudListener();
      }
    })();
