// UI de creación, unión y render de salas compartidas (extraído de js/14-sync-hub-ui.js)
(function () {
  const _rc = window._otSyncHubRoomsCtx;
  if (!_rc) return;
  const {
    DEFAULT_FB_URL, countSharedInRoom, ensureUniqueShareableId, findOtherRoomUsingItem, formatMembersNames, genCode, getDeviceId, getDynamicItemsForRoom, getRoomAvatarHtml, getSavedAlias, getSavedRoomAvatarId, getSyncItemAvatarHtml, isItemActiveInRoom, loadRooms, purgeCloudOnlyProfilesForRoom, refreshAllSyncedProfileViews, saveAlias, saveRooms, scCreateRoomAvatarId, scLastHeartbeat, scLastPushedHash, scLastSectionHash, scRevealed, scShowCreateAvatarPicker, scShowEditRoomAvatarPicker, scShowMyAvatarPicker
  } = _rc;
      window.scCreateRoomSubmit = function () {
        const rName = (document.getElementById('ot-sc-inp-room')?.value || '').trim();
        const uName = (document.getElementById('ot-sc-inp-user')?.value || '').trim();
        if (!rName || !uName) {
          if (typeof showToast === 'function') showToast('Completa los datos', 'Ingresa el nombre de la sala y tu nombre.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        saveAlias(uName);
        const rooms = loadRooms();
        if (typeof hasPaidOrTrialProAccess === 'function' && !hasPaidOrTrialProAccess() && rooms.length >= 1) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('multi_sync');
          return;
        }
        const code = genCode();
        const devId = getDeviceId();
        const chosenRoomAv = scCreateRoomAvatarId || 'emoji';
        const chosenMyAv = getSavedRoomAvatarId();
        rooms.push({
          id: 'room_' + Date.now(),
          name: rName,
          roomAvatarId: chosenRoomAv,
          roomCode: code,
          dbUrl: DEFAULT_FB_URL,
          role: 'creator',
          creatorUid: (typeof window.otGetFirebaseAuthUid === 'function' ? window.otGetFirebaseAuthUid() : ''),
          hasSyncedOnce: false,
          isPendingInitialCreate: true,
          userName: uName,
          members: { [devId]: { name: uName, role: 'creator', avatarId: chosenMyAv, lastSeen: Date.now() } },
          kickedMembers: {},
          manifestTimestamps: {},
          sharedModules: { bdays: false, notes: false, turns: false, bills: false, vehicles: {}, babies: {}, pets: {}, patients: {}, shiftProfiles: {}, billProfiles: {} }
        });
        saveRooms(rooms);
        _rc.scSelectedCode = code;
        _rc.scFormMode = null;
        renderSyncCenter();
        window.syncAllOmniTaskRoomsNow(false, true);
        if (typeof showToast === 'function') showToast('Sala creada ✓', `Elige qué compartir en "${rName}".`, 'fa-cloud', 'text-emerald-400');
      };

      window.scJoinRoomSubmit = async function () {
        const enteredCode = (document.getElementById('ot-sc-inp-code')?.value || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
        const uName = (document.getElementById('ot-sc-inp-user')?.value || '').trim();
        if (enteredCode.length < 4 || !uName) {
          if (typeof showToast === 'function') showToast('Completa los datos', 'Ingresa el código de la sala y tu nombre.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        try {
          let code = enteredCode;
          let oneTimeInviteCode = null;
          if (enteredCode.startsWith('INV-')) {
            const invUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub_invites/${encodeURIComponent(enteredCode)}.json`);
            const invRes = await (window.otFetchWithTimeout || fetch)(invUrl, { method: 'GET', cache: 'no-store' });
            if (!invRes.ok) {
              if (typeof showToast === 'function') showToast('Sin conexión', 'No pudimos verificar el código en Firebase.', 'fa-wifi', 'text-rose-400');
              return;
            }
            const invite = await invRes.json();
            if (!invite || typeof invite !== 'object' || !invite.roomCode) {
              if (typeof showToast === 'function') showToast('Código no válido', `El código "${enteredCode}" no existe o ya venció.`, 'fa-circle-exclamation', 'text-amber-400');
              return;
            }
            if (invite.expiresAt && Date.now() > Number(invite.expiresAt)) {
              try {
                const delUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub_invites/${encodeURIComponent(enteredCode)}.json`);
                await (window.otFetchWithTimeout || fetch)(delUrl, { method: 'DELETE' });
              } catch (_err) {
                if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err);
              }
              if (typeof showToast === 'function') showToast('Código vencido', 'Esta invitación expiró después de 48 horas. Pide una nueva.', 'fa-clock', 'text-amber-400');
              return;
            }
            if (invite.used === true) {
              if (typeof showToast === 'function') showToast('Código ya usado', 'Este código personal ya fue utilizado. Pide una invitación nueva.', 'fa-lock', 'text-amber-400');
              return;
            }
            code = String(invite.roomCode).trim().toUpperCase();
            oneTimeInviteCode = enteredCode;
          }
          const joinUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(code)}.json`);
          const checkRes = await (window.otFetchWithTimeout || fetch)(joinUrl, { method: 'GET', cache: 'no-store' });
          if (!checkRes.ok) {
            if (typeof showToast === 'function') showToast('Sin conexión', 'No pudimos verificar la sala en Firebase.', 'fa-wifi', 'text-rose-400');
            return;
          }
          const remote = await checkRes.json();
          if (!remote || typeof remote !== 'object') {
            if (typeof showToast === 'function') showToast('Sala no encontrada', `El código "${code}" no existe o fue eliminado.`, 'fa-circle-exclamation', 'text-amber-400');
            return;
          }
          const joiningDevId = getDeviceId();
          if (remote.kickedMembers && remote.kickedMembers[joiningDevId] && !oneTimeInviteCode) {
            if (typeof showToast === 'function') showToast('Acceso restringido', 'Fuiste removido de esta sala. Pide una nueva invitación personal para volver a entrar.', 'fa-ban', 'text-rose-400');
            return;
          }
          if (oneTimeInviteCode) {
            try {
              const markUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub_invites/${encodeURIComponent(oneTimeInviteCode)}.json`);
              await (window.otFetchWithTimeout || fetch)(markUrl, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ used: true, usedBy: getDeviceId(), usedByName: uName, usedAt: Date.now() })
              });
            } catch (_err) {
              if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err);
            }
          }
          saveAlias(uName);
          const rooms = loadRooms();
          const devId = getDeviceId();
          let existing = rooms.find(r => r.roomCode === code);
          if (!existing && typeof hasPaidOrTrialProAccess === 'function' && !hasPaidOrTrialProAccess() && rooms.length >= 1) {
            if (typeof openPremiumPaywall === 'function') openPremiumPaywall('multi_sync');
            return;
          }
          if (!existing) {
            existing = {
              id: 'room_' + Date.now(),
              name: remote.roomName || ('Sala ' + code),
              roomAvatarId: remote.roomAvatarId || 'emoji',
              roomCode: code,
              dbUrl: DEFAULT_FB_URL,
              role: 'guest',
              hasSyncedOnce: true,
              joinedAt: Date.now(),
              userName: uName,
              members: { [devId]: { name: uName, role: 'guest', avatarId: getSavedRoomAvatarId(), lastSeen: Date.now() } },
              kickedMembers: {},
              manifestTimestamps: {},
              sharedModules: { bdays: false, notes: false, turns: false, bills: false, vehicles: {}, babies: {}, pets: {}, patients: {}, shiftProfiles: {}, billProfiles: {} }
            };
            rooms.push(existing);
          } else {
            existing.userName = uName;
            existing.joinedAt = Date.now();
            if (remote.roomAvatarId) existing.roomAvatarId = remote.roomAvatarId;
            existing.members[devId] = { name: uName, role: existing.role || 'guest', avatarId: getSavedRoomAvatarId(), lastSeen: Date.now() };
          }
          saveRooms(rooms);
          _rc.scSelectedCode = code;
          _rc.scFormMode = null;
          renderSyncCenter();
          await window.syncAllOmniTaskRoomsNow(false, true);
          if (typeof showToast === 'function') showToast('Conectado ✓', 'Datos compartidos descargados correctamente.', 'fa-cloud', 'text-emerald-400');
        } catch (_) {
          if (typeof showToast === 'function') showToast('Error de red', 'Revisa tu conexión e inténtalo nuevamente.', 'fa-wifi', 'text-rose-400');
        }
      };

      window.scToggleChip = function (roomCode, type, key) {
        const rooms = loadRooms();
        const room = rooms.find(r => r.roomCode === roomCode);
        if (!room) return;
        const myDevId = getDeviceId();
        const myName = room.userName || getSavedAlias() || 'Usuario';
        const sm = room.sharedModules;
        const owners = room.itemOwners || (room.itemOwners = {});
        const mTs = room.manifestTimestamps || (room.manifestTimestamps = {});
        const nowTs = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();

        const currentlyOn = isItemActiveInRoom(room, type, key);
        if (!currentlyOn) {
          const other = findOtherRoomUsingItem(roomCode, type, key);
          if (other) {
            if (typeof showToast === 'function') {
              showToast('Ya compartido en otra sala', `Desactívalo primero en "${other.roomName || other.name}" para moverlo aquí.`, 'fa-lock', 'text-amber-400');
            }
            return;
          }
          const safeKey = ensureUniqueShareableId(type, key, room);
          if (type === 'mod') sm[safeKey] = true;
          else if (type === 'veh') sm.vehicles[safeKey] = true;
          else if (type === 'sp') sm.shiftProfiles[safeKey] = true;
          else if (type === 'bp') sm.billProfiles[safeKey] = true;
          else if (type === 'pat') sm.patients[safeKey] = true;
          else if (type === 'pet') sm.pets[safeKey] = true;
          else if (type === 'baby') sm.babies[safeKey] = true;
          owners[`${type}:${safeKey}`] = { devId: myDevId, name: myName };
          mTs[`${type}:${safeKey}`] = nowTs;
        } else {
          const own = owners[`${type}:${key}`];
          if (room.role === 'guest' && own && own.devId && own.devId !== myDevId) {
            if (typeof showToast === 'function') {
              showToast('Aporte de ' + (own.name || 'otro miembro'), 'Solo su dueño o el creador puede quitar este elemento.', 'fa-lock', 'text-amber-400');
            }
            return;
          }
          if (type === 'mod') sm[key] = false;
          else if (type === 'veh') sm.vehicles[key] = false;
          else if (type === 'sp') sm.shiftProfiles[key] = false;
          else if (type === 'bp') { sm.billProfiles[key] = false; if (key === 'fin_1') sm.bills = false; }
          else if (type === 'pat') sm.patients[key] = false;
          else if (type === 'pet') sm.pets[key] = false;
          else if (type === 'baby') sm.babies[key] = false;
          delete owners[`${type}:${key}`];
          mTs[`${type}:${key}`] = nowTs;
        }
        saveRooms(rooms);
        renderSyncCenter();
        refreshAllSyncedProfileViews();
        window.scheduleHubSyncDebounced();
      };

      window.scKickMember = function (roomCode, targetDevId, targetName) {
        const rooms = loadRooms();
        const room = rooms.find(r => r.roomCode === roomCode);
        if (!room || room.role !== 'creator' || targetDevId === getDeviceId()) return;
        const doKick = async () => {
          delete room.members[targetDevId];
          if (!room.kickedMembers || typeof room.kickedMembers !== 'object') room.kickedMembers = {};
          const kickTs = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
          room.kickedMembers[targetDevId] = kickTs;
          saveRooms(rooms);
          renderSyncCenter();
          if (typeof showToast === 'function') showToast('Participante quitado', `${targetName} fue removido de la sala.`, 'fa-user-minus', 'text-amber-400');
          try {
            const [kDelUrl, kPutUrl] = await Promise.all([
              window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(roomCode)}/members/${encodeURIComponent(targetDevId)}.json`),
              window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(roomCode)}/kickedMembers/${encodeURIComponent(targetDevId)}.json`)
            ]);
            await Promise.allSettled([
              (window.otFetchWithTimeout || fetch)(kDelUrl, { method: 'DELETE' }),
              (window.otFetchWithTimeout || fetch)(kPutUrl, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(kickTs)
              })
            ]);
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        };
        if (typeof showConfirmModal === 'function') {
          showConfirmModal('Quitar participante', `¿Quitar a ${targetName} de la sala "${room.name}"?`, doKick, 'Quitar');
        } else doKick();
      };

      window.scLeaveOrDeleteRoom = function (code, name, isCreator) {
        const title = isCreator ? 'Eliminar sala de la nube' : 'Salir de la sala';
        const msg = isCreator
          ? `Como eres el creador, esto eliminará la sala "${name}" de Firebase para todos. Tus datos locales se conservan intactos.`
          : `Saldrás de "${name}" y tu nombre desaparecerá de los participantes. La sala del creador seguirá funcionando normal.`;
        const doAction = async () => {
          const devId = getDeviceId();
          const rooms = loadRooms();
          const remaining = rooms.filter(r => r.roomCode !== code);
          delete scLastPushedHash[code];
          delete scLastSectionHash[code];
          delete scLastHeartbeat[code];
          saveRooms(remaining);
          try {
            const leg = JSON.parse(window.OmniStore.get('cal_baby_cloud_sync_v1') || '{}');
            if (leg && String(leg.roomCode || '').toUpperCase() === code) {
              window.OmniStore.remove('cal_baby_cloud_sync_v1');
              if (typeof window.applyBabySyncConfigFromUnifiedPicker === 'function') window.applyBabySyncConfigFromUnifiedPicker(null, '');
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
          purgeCloudOnlyProfilesForRoom(code);
          _rc.scSelectedCode = null;
          _rc.scShowCloudCreateForm = false;
          renderSyncCenter();
          refreshAllSyncedProfileViews();
          if (typeof showToast === 'function') showToast(isCreator ? 'Sala eliminada' : 'Saliste de la sala', `"${name}" desconectada.`, 'fa-link-slash', 'text-amber-400');
          try {
            if (isCreator) {
              const delRoomUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(code)}.json`);
              const delRes = await (window.otFetchWithTimeout || fetch)(delRoomUrl, { method: 'DELETE' });
              if (!delRes.ok && typeof window.reportAppError === 'function') {
                window.reportAppError('14-sync-hub-ui.js', new Error(`DELETE room HTTP ${delRes.status}`));
              }
            } else {
              const delMemUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(code)}/members/${encodeURIComponent(devId)}.json`);
              const delRes = await (window.otFetchWithTimeout || fetch)(delMemUrl, { method: 'DELETE' });
              if (!delRes.ok && typeof window.reportAppError === 'function') {
                window.reportAppError('14-sync-hub-ui.js', new Error(`DELETE member HTTP ${delRes.status}`));
              }
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        };
        if (typeof showConfirmModal === 'function') showConfirmModal(title, msg, doAction, isCreator ? 'Eliminar sala' : 'Salir');
        else doAction();
      };

      function renderSyncCenter() {
        const hdr = document.getElementById('ot-sc-header-title');
        const body = document.getElementById('ot-sc-body');
        if (!hdr || !body) return;
        const rooms = loadRooms();
        const savedAlias = getSavedAlias();
        const myDevId = getDeviceId();

        if (!_rc.scSelectedCode) {
          hdr.innerHTML = '<span>☁️ Mis Salas</span>';
          const listHtml = rooms.length === 0
            ? '<div class="text-center py-4 text-xs text-slate-400">Aún no tienes salas vinculadas. Crea una sala o únete con un código para compartir en tiempo real.</div>'
            : rooms.map(r => {
                const cnt = countSharedInRoom(r);
                const roleBadge = r.role === 'guest'
                  ? '<span class="ot-sc-role-guest">🤝 Invitado</span>'
                  : '<span class="ot-sc-role-creator">👑 Creador</span>';
                return `
                  <button type="button" class="ot-sc-room-row" data-sc-action="select-room" data-code="${escapeHtml(r.roomCode)}">
                    <div class="min-w-0 flex-1 space-y-1">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-xs font-black truncate inline-flex items-center gap-1.5">${getRoomAvatarHtml(r, 20)} <span>${escapeHtml(r.roomName || r.name)}</span></span>
                        ${roleBadge}
                      </div>
                      <div class="text-[11px] text-slate-400 truncate">👥 ${escapeHtml(formatMembersNames(r))}</div>
                      <div class="text-[11px] font-bold text-emerald-400">${cnt} ${cnt === 1 ? 'menú/perfil compartido' : 'menús/perfiles compartidos'}${r.lastSyncStr ? ' · ' + escapeHtml(r.lastSyncStr) : ''}</div>
                    </div>
                    <span class="text-slate-400 text-base font-black shrink-0">›</span>
                  </button>`;
              }).join('');

          let formHtml = '';
          if (_rc.scFormMode === 'create') {
            const createAvHtml = (scCreateRoomAvatarId && scCreateRoomAvatarId !== 'emoji' && window.getOmniTaskAvatarHtml)
              ? window.getOmniTaskAvatarHtml(scCreateRoomAvatarId, '🏠', 24)
              : '<span class="text-base leading-none">🏠</span>';
            formHtml = `
              <div class="p-3 rounded-xl bg-slate-900/90 border border-emerald-500/35 space-y-2">
                <div class="text-[11px] font-extrabold text-emerald-300">✨ Crear nueva sala</div>
                <div class="flex items-center gap-2">
                  <button type="button" data-action="toggleCreateRoomAvatarPicker" class="shrink-0 px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-200 cursor-pointer" title="Elegir avatar de la sala">
                    ${createAvHtml}
                    <span>Avatar</span>
                  </button>
                  <input id="ot-sc-inp-room" type="text" placeholder="Nombre de la sala (ej. Casa, Abuela)" class="min-w-0 flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
                </div>
                ${scShowCreateAvatarPicker ? `<div class="p-2 rounded-xl bg-slate-950/90 border border-slate-700/80 space-y-1.5"><div class="text-[11px] font-bold text-slate-300">Elige el avatar de la sala:</div><div id="ot-sc-create-room-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-44 overflow-y-auto pr-0.5" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0.375rem;"></div></div>` : ''}
                <input id="ot-sc-inp-user" type="text" value="${escapeHtml(savedAlias)}" placeholder="Tu nombre en la sala (ej. Papá, Nico)" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
                <button type="button" data-sc-action="create-submit" class="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black active:scale-95">Crear Sala</button>
              </div>`;
          } else if (_rc.scFormMode === 'join') {
            formHtml = `
              <div class="p-3 rounded-xl bg-slate-900/90 border border-sky-500/35 space-y-2">
                <div class="text-[11px] font-extrabold text-sky-300">🔗 Unirme a una sala</div>
                <input id="ot-sc-inp-code" type="text" placeholder="Código de invitación (ej. OT-4821-ABCD)" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 uppercase">
                <input id="ot-sc-inp-user" type="text" value="${escapeHtml(savedAlias)}" placeholder="Tu nombre en la sala (ej. Mamá, Tío)" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
                <button type="button" data-sc-action="join-submit" class="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black active:scale-95">Unirme</button>
              </div>`;
          }

          body.innerHTML = `
            <div class="space-y-2">${listHtml}</div>
            <div class="grid grid-cols-2 gap-2 pt-1">
              <button type="button" data-sc-action="toggle-form" data-mode="create" class="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black active:scale-95">+ Nueva sala</button>
              <button type="button" data-sc-action="toggle-form" data-mode="join" class="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-bold active:scale-95">🔗 Tengo código</button>
            </div>
            ${formHtml}`;
          return;
        }

        const room = rooms.find(r => r.roomCode === _rc.scSelectedCode);
        if (!room) { window.scGoBack(); return; }
        const isCreator = room.role !== 'guest';
        const roleBadge = isCreator
          ? '<span class="ot-sc-role-creator">👑 Creador</span>'
          : '<span class="ot-sc-role-guest">🤝 Invitado</span>';
        hdr.innerHTML = `
          <button type="button" data-sc-action="go-back" class="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs font-black">←</button>
          <span class="truncate inline-flex items-center gap-1.5">${getRoomAvatarHtml(room, 22)} <span>${escapeHtml(room.name)}</span></span>
          ${isCreator ? `<button type="button" data-action="toggleEditRoomAvatarPicker" class="px-1.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-cyan-300 shrink-0 cursor-pointer" title="Cambiar avatar de sala">🎭</button>` : ''}
          ${roleBadge}`;

        const isRev = !!scRevealed[room.roomCode];
        const memberEntries = Object.entries(room.members || {});
        const { eventsFin, famHealth } = getDynamicItemsForRoom(room);

        body.innerHTML = `
          ${scShowEditRoomAvatarPicker && isCreator ? `<div class="p-2.5 rounded-xl bg-slate-900/90 border border-cyan-500/40 space-y-1.5"><div class="text-[11px] font-bold text-cyan-300">Elige el avatar de la sala:</div><div id="ot-sc-edit-room-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-44 overflow-y-auto pr-0.5" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0.375rem;"></div></div>` : ''}
          <div class="p-3 rounded-xl bg-slate-900/90 border border-slate-700/70 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Código de invitación</div>
                <div class="text-xs font-black text-slate-100 mt-0.5">${isRev ? escapeHtml(room.roomCode) : '🔒 ••••••'}</div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" data-sc-action="toggle-reveal" data-code="${escapeHtml(room.roomCode)}" class="px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs" title="${isRev ? 'Ocultar' : 'Mostrar'}">${isRev ? '🙈' : '👁️'}</button>
                <button type="button" data-sc-action="copy-code" data-code="${escapeHtml(room.roomCode)}" class="px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs" title="Copiar">📋</button>
                <button type="button" data-sc-action="share-invite" data-name="${escapeHtml(room.name)}" data-code="${escapeHtml(room.roomCode)}" class="px-2 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold" title="Compartir">📤</button>
              </div>
            </div>
            <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800 text-[11px] text-slate-400">
              <span class="truncate">${room.lastSyncStr ? '✓ Sincronizado ' + escapeHtml(room.lastSyncStr) + (room.lastUpdatedBy ? ' · ' + escapeHtml(room.lastUpdatedBy) : '') : 'Listo para sincronizar'}</span>
              <button type="button" data-sc-action="sync-now" class="text-sky-300 font-bold shrink-0">🔄 Actualizar</button>
            </div>
          </div>

          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">👥 Participantes (${memberEntries.length})</div>
              <button type="button" data-action="toggleSyncRoomAvatarPicker" class="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-cyan-300 border border-slate-700 cursor-pointer">🎭 Mi avatar</button>
            </div>
            ${scShowMyAvatarPicker ? `<div class="p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 space-y-1.5"><div class="text-[11px] font-bold text-slate-300">Elige tu avatar para esta sala:</div><div id="ot-sc-my-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-44 overflow-y-auto pr-0.5" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0.375rem;"></div></div>` : ''}
            <div class="flex flex-wrap gap-1.5">
              ${memberEntries.map(([dId, m]) => {
                const avId = (dId === myDevId) ? getSavedRoomAvatarId() : (m.avatarId || 'emoji');
                const avHtml = (avId && avId !== 'emoji' && window.getOmniTaskAvatarHtml)
                  ? window.getOmniTaskAvatarHtml(avId, m.role === 'creator' ? '👑' : '👤', 18)
                  : `<span>${m.role === 'creator' ? '👑' : '👤'}</span>`;
                return `
                <span class="ot-sc-member inline-flex items-center gap-1.5">
                  ${avHtml}
                  <span>${escapeHtml(m.name || 'Usuario')}</span>
                  ${isCreator && dId !== myDevId ? `<button type="button" data-sc-action="kick-member" data-code="${escapeHtml(room.roomCode)}" data-devid="${escapeHtml(dId)}" data-name="${escapeHtml(m.name || 'Usuario')}" class="text-rose-400 font-black ml-0.5" title="Quitar">✕</button>` : ''}
                </span>`;
              }).join('')}
            </div>
          </div>

          <div class="space-y-2 pt-1">
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Mantenciones y Finanzas (toca los tuyos para compartir)</div>
            <div class="flex flex-wrap gap-1.5">
              ${eventsFin.map(it => {
                const locked = !!it.lockedByRoom;
                const avPrefix = getSyncItemAvatarHtml(it);
                const txt = locked ? `🔒 ${it.label} (${it.lockedByRoom})` : `${it.on ? '✓ ' : ''}${it.label}${it.ownerName ? ' · ' + it.ownerName : ''}`;
                return `<button type="button" data-sc-action="toggle-chip" data-code="${escapeHtml(room.roomCode)}" data-type="${escapeHtml(it.type)}" data-key="${escapeHtml(it.key)}" class="ot-sc-chip inline-flex items-center gap-1 ${it.on ? 'on' : ''} ${locked ? 'opacity-50' : ''}">${avPrefix}${escapeHtml(txt)}</button>`;
              }).join('')}
            </div>
          </div>

          <div class="space-y-2 pt-1">
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Familia y Salud</div>
            <div class="flex flex-wrap gap-1.5">
              ${famHealth.length ? famHealth.map(it => {
                const locked = !!it.lockedByRoom;
                const avPrefix = getSyncItemAvatarHtml(it);
                const txt = locked ? `🔒 ${it.label} (${it.lockedByRoom})` : `${it.on ? '✓ ' : ''}${it.label}${it.ownerName ? ' · ' + it.ownerName : ''}`;
                return `<button type="button" data-sc-action="toggle-chip" data-code="${escapeHtml(room.roomCode)}" data-type="${escapeHtml(it.type)}" data-key="${escapeHtml(it.key)}" class="ot-sc-chip inline-flex items-center gap-1 ${it.on ? 'on' : ''} ${locked ? 'opacity-50' : ''}">${avPrefix}${escapeHtml(txt)}</button>`;
              }).join('') : '<span class="text-[11px] text-slate-400">Sin perfiles registrados aún.</span>'}
            </div>
          </div>

          <div class="pt-1 space-y-2">
            <button type="button" data-sc-action="toggle-cloud-create" class="w-full py-2 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-300 text-xs font-bold active:scale-95 flex items-center justify-center gap-1.5">
              <span>☁️</span><span>+ Crear perfil de nube en esta sala</span>
            </button>
            ${_rc.scShowCloudCreateForm ? `
              <div class="p-3 rounded-xl bg-slate-900/90 border border-sky-500/35 space-y-2">
                <div class="text-[11px] font-bold text-sky-300">Nuevo perfil directo en la nube (no se mezcla con tus perfiles personales)</div>
                <select id="ot-sc-cloud-type" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
                  <option value="pat">🏥 Salud / Paciente</option>
                  <option value="baby">👶 Bebé</option>
                  <option value="veh">🚗 Vehículo</option>
                  <option value="pet">🐾 Mascota</option>
                  <option value="sp">🕒 Turnos</option>
                  <option value="bp">💸 Finanzas</option>
                </select>
                <input id="ot-sc-cloud-name" type="text" placeholder="Ej. Abuela, Auto familiar, Gastos casa" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
                <button type="button" data-sc-action="cloud-create-submit" data-code="${escapeHtml(room.roomCode)}" class="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black active:scale-95">Crear en la nube</button>
              </div>` : ''}
          </div>

          <button type="button" data-sc-action="sync-now" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow active:scale-95 flex items-center justify-center gap-2">
            <span>☁️</span><span>${room.lastSyncOk ? 'Sincronizar sala ahora' : 'Conectar y sincronizar sala'}</span>
          </button>

          <button type="button" data-sc-action="leave-delete" data-code="${escapeHtml(room.roomCode)}" data-name="${escapeHtml(room.name)}" data-creator="${isCreator ? 'true' : 'false'}" class="w-full pt-1 text-[11px] font-bold text-rose-400 hover:text-rose-300 text-center">
            ${isCreator ? '🗑 Eliminar esta sala de la nube' : 'Salir de esta sala'}
          </button>`;
      }

      // Event delegation for Sync Center (zero inline XSS)

  window._otRenderSyncCenter = renderSyncCenter;
})();
