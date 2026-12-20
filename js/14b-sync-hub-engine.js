// Motor de sincronización de salas compartidas OmniTask (extraído de js/14-sync-hub-ui.js)
(function () {
  const _ctx = window._otSyncHubCtx;
  if (!_ctx) return;
  const {
    BILLS_KEY, DEFAULT_FB_URL, HUB_DEL_KEY, PATIENTS_KEY, PETS_DEL_KEY, PETS_KEY, VEHICLES_KEY,
    ensureUniqueShareableId, getDeviceId, getSavedAlias, loadHubDeleted, loadRooms,
    pruneTombstoneMap, purgeCloudOnlyProfilesForRoom, refreshAllSyncedProfileViews, renderSyncCenter,
    saveRooms, scLastHeartbeat, scLastPushedHash, scLastSectionHash
  } = _ctx;
      function isValidSyncId(id) { return window._otSyncHubHelpers.isValidSyncId(id); }
      function mergeByIdWithTimestamp(localArr, remoteArr, deletedMap) { return window._otSyncHubHelpers.mergeByIdWithTimestamp(localArr, remoteArr, deletedMap); }
      async function syncSingleHubRoom(room, forcePush, retryDepth) {
        const rawUrl = `${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(room.roomCode)}.json`;
        const url = typeof window.otFirebaseAuthedUrl === 'function' ? await window.otFirebaseAuthedUrl(rawUrl) : rawUrl;
        const devId = getDeviceId();
        try {
          const res = await (window.otFetchWithTimeout || fetch)(url, {
            method: 'GET',
            headers: { 'Accept': 'application/json', 'X-Firebase-ETag': 'true' },
            cache: 'no-store'
          });
          if (!res.ok) {
            room.lastSyncOk = false;
            if (res.status === 401) { try { window.OmniStore.remove('omnitask_fb_auth_v1'); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); } }
            return { ok: false, status: res.status };
          }
          try {
            const srvDate = res.headers.get('Date');
            if (srvDate) {
              const srvMs = Date.parse(srvDate);
              if (Number.isFinite(srvMs)) window._otServerClockOffsetMs = srvMs - Date.now();
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
          const etag = res.headers.get('ETag') || '';
          const remote = await res.json();

          // Detect room deleted in Firebase (both creator and guest, or restored from an older backup)
          if (remote === null && room.hasSyncedOnce && !room.isPendingInitialCreate) {
            return { ok: true, removedByCreator: true, roomCode: room.roomCode, roomName: room.name };
          }

          // Detect if this guest was kicked by creator
          if (remote && remote.kickedMembers && remote.kickedMembers[devId]) {
            const kickedTs = Number(remote.kickedMembers[devId] || 0);
            const joinedTs = Number(room.joinedAt || 0);
            if (room.role === 'guest' && kickedTs > joinedTs) {
              return { ok: true, kicked: true, roomCode: room.roomCode, roomName: room.name };
            }
          }

          const nowMs = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
          const localHubDel = loadHubDeleted();
          const btInit = window.otSafeParseJSON(window.OmniStore.get('baby_tracker_multi_v1'), {"babies":[],"deletedIds":{}});
          const spInit = window.otSafeParseJSON(window.OmniStore.get('cal_shift_profiles_v1'), {"profiles":[],"deletedIds":{}});
          const bpInit = window.otSafeParseJSON(window.OmniStore.get('cal_bill_profiles_v1'), {"profiles":[],"deletedIds":{}});
          const localShiftDel = typeof getPrunedDeletedShiftIds === 'function' ? getPrunedDeletedShiftIds() : {};

          const mergedDel = {
            bills: pruneTombstoneMap(Object.assign({}, localHubDel.bills || {}, (remote && remote.deletedIds && remote.deletedIds.bills) || {}), nowMs),
            vehicles: pruneTombstoneMap(Object.assign({}, localHubDel.vehicles || {}, (remote && remote.deletedIds && remote.deletedIds.vehicles) || {}), nowMs),
            medications: pruneTombstoneMap(Object.assign({}, localHubDel.medications || {}, (remote && remote.deletedIds && remote.deletedIds.medications) || {}), nowMs),
            healthControls: pruneTombstoneMap(Object.assign({}, localHubDel.healthControls || {}, (remote && remote.deletedIds && remote.deletedIds.healthControls) || {}), nowMs),
            pets: pruneTombstoneMap(Object.assign({}, window.otSafeParseJSON(window.OmniStore.get(PETS_DEL_KEY), {}), (remote && remote.deletedIds && remote.deletedIds.pets) || {}), nowMs),
            patients: pruneTombstoneMap(Object.assign({}, (window.otSafeParseJSON(window.OmniStore.get(PATIENTS_KEY), {}).deletedIds || {}), (remote && remote.deletedIds && remote.deletedIds.patients) || {}), nowMs),
            babies: pruneTombstoneMap(Object.assign({}, btInit.deletedIds || {}, (remote && remote.deletedIds && remote.deletedIds.babies) || {}), nowMs),
            shiftProfiles: pruneTombstoneMap(Object.assign({}, spInit.deletedIds || {}, (remote && remote.deletedIds && remote.deletedIds.shiftProfiles) || {}), nowMs),
            billProfiles: pruneTombstoneMap(Object.assign({}, bpInit.deletedIds || {}, (remote && remote.deletedIds && remote.deletedIds.billProfiles) || {}), nowMs),
            shifts: pruneTombstoneMap(Object.assign({}, localShiftDel, (remote && remote.deletedIds && remote.deletedIds.shifts) || {}), nowMs)
          };
          window.OmniStore.set(HUB_DEL_KEY, JSON.stringify({
            bills: mergedDel.bills,
            vehicles: mergedDel.vehicles,
            medications: mergedDel.medications,
            healthControls: mergedDel.healthControls
          }));
          window.OmniStore.set(PETS_DEL_KEY, JSON.stringify(mergedDel.pets));

          if (remote && typeof remote === 'object') {
            room.hasSyncedOnce = true;
            room.isPendingInitialCreate = false;
            // Auto-stampar creatorUid en salas antiguas cuando las abre el creador
            if (room.role === 'creator' && (!remote.creatorUid || remote.creatorUid === '')) {
              const myUid = typeof window.otGetFirebaseAuthUid === 'function' ? window.otGetFirebaseAuthUid() : '';
              if (myUid) {
                room.creatorUid = myUid;
                (window.otFetchWithTimeout || fetch)(
                  await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(room.roomCode)}.json`),
                  { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ creatorUid: myUid }) }
                ).catch(_err => { if (typeof window.reportAppError === 'function') window.reportAppError('creatorUid-autostamp', _err); });
              }
            }
            if (remote.roomName && room.role === 'guest') room.name = remote.roomName;
            if (remote.roomAvatarId) room.roomAvatarId = remote.roomAvatarId;
            if (remote.updatedBy) room.lastUpdatedBy = remote.updatedBy;
            if (remote.kickedMembers && typeof remote.kickedMembers === 'object') {
              room.kickedMembers = Object.assign({}, remote.kickedMembers, room.kickedMembers || {});
            }
            if (remote.members && typeof remote.members === 'object') {
              const cleaned = Object.assign({}, remote.members);
              Object.keys(room.kickedMembers || {}).forEach(kd => {
                if (cleaned[kd] && Number(room.kickedMembers[kd] || 0) > Number(cleaned[kd].lastSeen || 0)) {
                  delete cleaned[kd];
                }
              });
              room.members = cleaned;
            }
            if (remote.itemOwners && typeof remote.itemOwners === 'object') {
              room.itemOwners = Object.assign({}, remote.itemOwners, room.itemOwners);
            }

            // Timestamp-aware sharedManifest merge (turning OFF locally never gets reverted!)
            const rMan = (remote.sharedManifest && typeof remote.sharedManifest === 'object') ? remote.sharedManifest : {};
            const rMTs = (remote.manifestTimestamps && typeof remote.manifestTimestamps === 'object') ? remote.manifestTimestamps : {};
            const lMTs = room.manifestTimestamps || (room.manifestTimestamps = {});
            const applyManifestKey = (fullKey, rVal, setter) => {
              const rT = Number(rMTs[fullKey] || 0);
              const lT = Number(lMTs[fullKey] || 0);
              if (rT > lT || (lT === 0 && rVal)) {
                setter(!!rVal);
                if (rT > lT) lMTs[fullKey] = rT;
              }
            };
            if (Object.prototype.hasOwnProperty.call(rMan, 'bills')) {
              applyManifestKey('mod:bills', rMan.bills, (v) => { room.sharedModules.bills = v; });
            }
            ['vehicles', 'babies', 'pets', 'patients', 'shiftProfiles', 'billProfiles'].forEach(mapK => {
              const typePrefix = mapK === 'vehicles' ? 'veh' : mapK === 'babies' ? 'baby' : mapK === 'pets' ? 'pet' : mapK === 'patients' ? 'pat' : mapK === 'shiftProfiles' ? 'sp' : 'bp';
              const rmMap = rMan[mapK];
              if (rmMap && typeof rmMap === 'object') {
                Object.keys(rmMap).forEach(itemId => {
                  applyManifestKey(`${typePrefix}:${itemId}`, rmMap[itemId], (v) => { room.sharedModules[mapK][itemId] = v; });
                });
              }
            });

            // 0. Sub-nodos individuales remote.profiles (Fase 2)
            if (remote.profiles && typeof remote.profiles === 'object') {
              const pList = Object.values(remote.profiles).filter(x => x && typeof x === 'object' && x.id && x.type);
              const byType = { pat: [], baby: [], veh: [], pet: [], sp: [], bp: [] };
              pList.forEach(item => { if (byType[item.type]) byType[item.type].push(item); });
              const mergeSubArr = (storeKey, arrField, activeField, items, delMap, mapKey, typePrefix) => {
                if (!items || items.length === 0) return;
                try {
                  const prevRaw = window.OmniStore.get(storeKey) || (arrField ? `{"${activeField}":"","${arrField}":[],"deletedIds":{}}` : '[]');
                  const data = window.otSafeParseJSON(prevRaw, []);
                  const arr = arrField ? (data[arrField] || []) : (Array.isArray(data) ? data : []);
                  const tagged = items.map(it => Object.assign({}, it, { isCloudShared: true, cloudOrigin: it.cloudOrigin || 'cloud', roomCode: room.roomCode }));
                  const merged = mergeByIdWithTimestamp(arr, tagged, delMap || {});
                  tagged.forEach(it => {
                    if (!delMap || !delMap[it.id]) {
                      if (!room.sharedModules[mapKey]) room.sharedModules[mapKey] = {};
                      room.sharedModules[mapKey][it.id] = true;
                    }
                  });
                  if (arrField) {
                    data[arrField] = merged;
                    if (!data[activeField] && merged[0]) data[activeField] = merged[0].id;
                    const nextRaw = JSON.stringify(data);
                    if (nextRaw !== prevRaw) {
                      window.OmniStore.set(storeKey, nextRaw);
                      if (typePrefix === 'baby' && typeof window.setBabyTrackerState === 'function') window.setBabyTrackerState(data);
                    }
                  } else {
                    const nextRaw = JSON.stringify(merged);
                    if (nextRaw !== prevRaw) window.OmniStore.set(storeKey, nextRaw);
                  }
                } catch (_subPullErr) {
                  if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _subPullErr);
                }
              };
              mergeSubArr(PATIENTS_KEY, 'patients', 'activePatientId', byType.pat, mergedDel.patients, 'patients', 'pat');
              mergeSubArr('baby_tracker_multi_v1', 'babies', 'activeBabyId', byType.baby, mergedDel.babies, 'babies', 'baby');
              mergeSubArr(VEHICLES_KEY, null, null, byType.veh, mergedDel.vehicles, 'vehicles', 'veh');
              mergeSubArr(PETS_KEY, null, null, byType.pet, mergedDel.pets, 'pets', 'pet');
              mergeSubArr('cal_shift_profiles_v1', 'profiles', 'activeProfileId', byType.sp, mergedDel.shiftProfiles, 'shiftProfiles', 'sp');
              mergeSubArr('cal_bill_profiles_v1', 'profiles', 'activeProfileId', byType.bp, mergedDel.billProfiles, 'billProfiles', 'bp');
            }

            // 1. Bill Profiles + Bills
            if (Array.isArray(remote.billProfiles) && remote.billProfiles.length > 0) {
              if (remote.billProfiles.some(rbp => rbp && rbp.id === 'fin_1')) {
                const bpCheck = window.otSafeParseJSON(window.OmniStore.get('cal_bill_profiles_v1'), {"profiles":[]});
                const localFin1 = (bpCheck.profiles || []).find(x => x && x.id === 'fin_1' && !x.isCloudShared);
                const ownFin = room && room.itemOwners ? room.itemOwners['bp:fin_1'] : null;
                if (localFin1 && (room.role === 'guest' || (ownFin && ownFin.devId && ownFin.devId !== devId))) {
                  ensureUniqueShareableId('bp', 'fin_1', room);
                }
              }
              const prevBpRaw = window.OmniStore.get('cal_bill_profiles_v1') || '{"activeProfileId":"","profiles":[],"deletedIds":{}}';
              const bps = window.otSafeParseJSON(prevBpRaw, {"profiles":[]});
              const localBpIds = new Set((bps.profiles || []).filter(x => x && !x.isCloudShared).map(x => x.id));
              bps.deletedIds = mergedDel.billProfiles;
              const taggedRemoteBp = remote.billProfiles.map(rbp => (rbp && rbp.id && !localBpIds.has(rbp.id)) ? Object.assign({}, rbp, { isCloudShared: true }) : rbp);
              bps.profiles = mergeByIdWithTimestamp(bps.profiles || [], taggedRemoteBp, mergedDel.billProfiles);
              if (!bps.activeProfileId && bps.profiles[0]) bps.activeProfileId = bps.profiles[0].id;
              remote.billProfiles.forEach(rbp => { if (rbp && rbp.id && !mergedDel.billProfiles[rbp.id]) { const ts = Number(rMTs['bp:' + rbp.id] || 0); if (ts >= Number(lMTs['bp:' + rbp.id] || 0)) room.sharedModules.billProfiles[rbp.id] = true; } });
              const nextBpRaw = JSON.stringify(bps);
              if (nextBpRaw !== prevBpRaw) {
                window.OmniStore.set('cal_bill_profiles_v1', nextBpRaw);
                if (typeof window.renderBillProfilesBar === 'function') window.renderBillProfilesBar();
              }
            }
            const activeBpIdsPull = new Set(Object.keys(room.sharedModules.billProfiles || {}).filter(k => room.sharedModules.billProfiles[k]));
            if ((activeBpIdsPull.size > 0 || room.sharedModules.bills) && Array.isArray(remote.bills)) {
              const prevRaw = window.OmniStore.get(BILLS_KEY) || '[]';
              const scopedRemote = activeBpIdsPull.size > 0
                ? remote.bills.filter(rb => rb && activeBpIdsPull.has(rb.profileId || 'fin_1'))
                : remote.bills;
              const merged = mergeByIdWithTimestamp(window.otSafeParseJSON(prevRaw, []), scopedRemote, mergedDel.bills);
              const nextRaw = JSON.stringify(merged);
              if (nextRaw !== prevRaw) {
                window.OmniStore.set(BILLS_KEY, nextRaw);
                if (typeof window.renderBillsView === 'function') window.renderBillsView();
              }
            }
            // 2. Vehicles
            if (Array.isArray(remote.vehicles) && remote.vehicles.length > 0) {
              const prevRaw = window.OmniStore.get(VEHICLES_KEY) || '[]';
              const merged = mergeByIdWithTimestamp(window.otSafeParseJSON(prevRaw, []), remote.vehicles, mergedDel.vehicles);
              remote.vehicles.forEach(rv => { if (rv && rv.id && !mergedDel.vehicles[rv.id]) { const ts = Number(rMTs['veh:' + rv.id] || 0); if (ts >= Number(lMTs['veh:' + rv.id] || 0)) room.sharedModules.vehicles[rv.id] = true; } });
              const nextRaw = JSON.stringify(merged);
              if (nextRaw !== prevRaw) {
                window.OmniStore.set(VEHICLES_KEY, nextRaw);
                if (typeof window.renderVehiclesView === 'function') window.renderVehiclesView();
              }
            }
            // 3. Pets
            if (Array.isArray(remote.pets) && remote.pets.length > 0) {
              const prevRaw = window.OmniStore.get(PETS_KEY) || '[]';
              const merged = mergeByIdWithTimestamp(window.otSafeParseJSON(prevRaw, []), remote.pets, mergedDel.pets);
              remote.pets.forEach(rp => { if (rp && rp.id && !mergedDel.pets[rp.id]) { const ts = Number(rMTs['pet:' + rp.id] || 0); if (ts >= Number(lMTs['pet:' + rp.id] || 0)) room.sharedModules.pets[rp.id] = true; } });
              const nextRaw = JSON.stringify(merged);
              if (nextRaw !== prevRaw) {
                window.OmniStore.set(PETS_KEY, nextRaw);
                if (typeof window.renderPetsView === 'function') window.renderPetsView();
              }
            }
            // 4. Health Patients + Meds + Controls + MedLogs (with real tombstones!)
            if (Array.isArray(remote.patients) && remote.patients.length > 0) {
              if (remote.patients.some(rp => rp && rp.id === 'pat_1')) {
                const patCheck = window.otSafeParseJSON(window.OmniStore.get(PATIENTS_KEY), {"patients":[]});
                const localPat1 = (patCheck.patients || []).find(x => x && x.id === 'pat_1' && !x.isCloudShared);
                const ownPat = room && room.itemOwners ? room.itemOwners['pat:pat_1'] : null;
                if (localPat1 && (room.role === 'guest' || (ownPat && ownPat.devId && ownPat.devId !== devId))) {
                  ensureUniqueShareableId('pat', 'pat_1', room);
                }
              }
              const patIdsPullSet = new Set(Object.keys(room.sharedModules.patients || {}).filter(k => room.sharedModules.patients[k]));
              let healthChanged = false;
              const prevPatRaw = window.OmniStore.get(PATIENTS_KEY) || '{"activePatientId":"","patients":[],"deletedIds":{}}';
              const ps = window.otSafeParseJSON(prevPatRaw, {"patients":[]});
              const localPatIds = new Set((ps.patients || []).filter(x => x && !x.isCloudShared).map(x => x.id));
              ps.deletedIds = mergedDel.patients;
              const taggedRemotePat = remote.patients.map(rp => (rp && rp.id && !localPatIds.has(rp.id)) ? Object.assign({}, rp, { isCloudShared: true }) : rp);
              ps.patients = mergeByIdWithTimestamp(ps.patients || [], taggedRemotePat, mergedDel.patients);
              remote.patients.forEach(rp => { if (rp && rp.id && !mergedDel.patients[rp.id]) { const ts = Number(rMTs['pat:' + rp.id] || 0); if (ts >= Number(lMTs['pat:' + rp.id] || 0)) room.sharedModules.patients[rp.id] = true; } });
              if (ps.patients.length > 0 && !ps.patients.some(x => x.id === ps.activePatientId)) ps.activePatientId = ps.patients[0].id;
              const nextPatRaw = JSON.stringify(ps);
              if (nextPatRaw !== prevPatRaw) { window.OmniStore.set(PATIENTS_KEY, nextPatRaw); healthChanged = true; }
              if (Array.isArray(remote.medications) && Array.isArray(medications)) {
                const prevM = JSON.stringify(medications);
                const nextM = mergeByIdWithTimestamp(medications, remote.medications, mergedDel.medications);
                if (JSON.stringify(nextM) !== prevM) {
                  medications = nextM;
                  try { window.OmniStore.set('mimedicina_meds_v2', JSON.stringify(medications)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
                  healthChanged = true;
                }
              }
              if (Array.isArray(remote.healthControls) && Array.isArray(healthControls)) {
                const prevC = JSON.stringify(healthControls);
                const nextC = mergeByIdWithTimestamp(healthControls, remote.healthControls, mergedDel.healthControls);
                if (JSON.stringify(nextC) !== prevC) {
                  healthControls = nextC;
                  try { window.OmniStore.set('mimedicina_controls_v1', JSON.stringify(healthControls)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
                  healthChanged = true;
                }
              }
              if (remote.medLogs && typeof remote.medLogs === 'object' && typeof medLogs === 'object' && medLogs) {
                const patMedIds = new Set((Array.isArray(medications) ? medications : []).filter(m => m && patIdsPullSet.has(m.patientId || 'pat_1')).map(m => m.id));
                const lTsMap = window.otSafeParseJSON(window.OmniStore.get('cal_medlog_ts_v1'), {});
                const rTsMap = (remote.medLogTs && typeof remote.medLogTs === 'object') ? remote.medLogTs : {};
                const prevLogs = JSON.stringify(medLogs);
                Object.keys(remote.medLogs).forEach(lk => {
                  const parts = String(lk).split('_');
                  const mId = parts.length >= 3 ? parts.slice(1, -1).join('_') : '';
                  if (!mId || patMedIds.size === 0 || patMedIds.has(mId)) {
                    const rTs = Number(rTsMap[lk] || 0);
                    const lTs = Number(lTsMap[lk] || 0);
                    if (rTs > lTs || (lTs === 0 && remote.medLogs[lk])) {
                      medLogs[lk] = !!remote.medLogs[lk];
                      if (rTs > lTs) lTsMap[lk] = rTs;
                    }
                  }
                });
                if (JSON.stringify(medLogs) !== prevLogs) {
                  if (typeof window.syncAllUpcomingNativeAlarms === 'function') {
                    setTimeout(() => window.syncAllUpcomingNativeAlarms({ silent: true }), 400);
                  }
                  try {
                    window.OmniStore.set('mimedicina_logs_v2', JSON.stringify(medLogs));
                    window.OmniStore.set('cal_medlog_ts_v1', JSON.stringify(lTsMap));
                  } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
                  healthChanged = true;
                }
              }
              if (healthChanged && typeof renderMedsView === 'function') renderMedsView();
            }
            // 5. Babies (deep item-level merge with tombstones + live UI refresh!)
            const mergeSubArr = (lArr, rArr, delObj) => {
              const map = new Map();
              const del = delObj || {};
              (Array.isArray(lArr) ? lArr : []).forEach(it => {
                if (!it || !isValidSyncId(it.id) || del[it.id]) return;
                map.set(it.id, it);
              });
              (Array.isArray(rArr) ? rArr : []).forEach(it => {
                if (!it || !isValidSyncId(it.id) || del[it.id]) return;
                const ex = map.get(it.id);
                if (!ex) { map.set(it.id, it); return; }
                const lTs = Number(ex.updatedAt || 0);
                const rTs = Number(it.updatedAt || 0);
                if (rTs > lTs) map.set(it.id, it);
              });
              return Array.from(map.values());
            };
            const mergeSingleBabyDeep = (lb, rb, delObj) => {
              if (!lb) return rb;
              if (!rb) return lb;
              const lTs = Number(lb.updatedAt || 0);
              const rTs = Number(rb.updatedAt || 0);
              const newer = rTs > lTs ? rb : lb;
              const older = rTs > lTs ? lb : rb;
              const out = JSON.parse(JSON.stringify(newer));
              out.updatedAt = Math.max(lTs, rTs);
              out.feeding = Object.assign({}, older.feeding || {}, newer.feeding || {});
              out.feeding.entries = mergeSubArr(lb.feeding && lb.feeding.entries, rb.feeding && rb.feeding.entries, delObj);
              out.feeding.milkPickups = mergeSubArr(lb.feeding && lb.feeding.milkPickups, rb.feeding && rb.feeding.milkPickups, delObj);
              out.feeding.formulaCans = mergeSubArr(lb.feeding && lb.feeding.formulaCans, rb.feeding && rb.feeding.formulaCans, delObj);
              out.diapers = Object.assign({}, older.diapers || {}, newer.diapers || {});
              out.diapers.entries = mergeSubArr(lb.diapers && lb.diapers.entries, rb.diapers && rb.diapers.entries, delObj);
              out.diapers.purchases = mergeSubArr(lb.diapers && lb.diapers.purchases, rb.diapers && rb.diapers.purchases, delObj);
              out.sleep = Object.assign({}, older.sleep || {}, newer.sleep || {});
              out.sleep.entries = mergeSubArr(lb.sleep && lb.sleep.entries, rb.sleep && rb.sleep.entries, delObj);
              out.growth = mergeSubArr(lb.growth, rb.growth, delObj);
              out.health = Object.assign({}, older.health || {}, newer.health || {});
              out.health.logs = mergeSubArr(lb.health && lb.health.logs, rb.health && rb.health.logs, delObj);
              out.health.medicalControls = mergeSubArr(lb.health && lb.health.medicalControls, rb.health && rb.health.medicalControls, delObj);
              out.health.medications = mergeSubArr(lb.health && lb.health.medications, rb.health && rb.health.medications, delObj);
              out.health.vaccines = mergeSubArr(lb.health && lb.health.vaccines, rb.health && rb.health.vaccines, delObj);
              const lMl = (lb.health && lb.health.medLogs) || {};
              const rMl = (rb.health && rb.health.medLogs) || {};
              const lMlTs = (lb.health && lb.health.medLogTs) || {};
              const rMlTs = (rb.health && rb.health.medLogTs) || {};
              const mergedMl = Object.assign({}, lMl);
              const mergedMlTs = Object.assign({}, lMlTs);
              Object.keys(rMl).forEach(lk => {
                const lt = Number(lMlTs[lk] || 0);
                const rt = Number(rMlTs[lk] || 0);
                if (rt > lt || (lt === 0 && rMl[lk])) {
                  mergedMl[lk] = !!rMl[lk];
                  if (rt > lt) mergedMlTs[lk] = rt;
                }
              });
              out.health.medLogs = mergedMl;
              out.health.medLogTs = mergedMlTs;
              out.development = Object.assign({}, older.development || {}, newer.development || {});
              out.development.milestones = mergeSubArr(lb.development && lb.development.milestones, rb.development && rb.development.milestones, delObj);
              return out;
            };
            if (Array.isArray(remote.babies) && remote.babies.length > 0) {
              const prevBtRaw = window.OmniStore.get('baby_tracker_multi_v1') || '{"babies":[],"deletedIds":{}}';
              const bt = window.otSafeParseJSON(prevBtRaw, {"babies":[]});
              bt.deletedIds = mergedDel.babies;
              const bMap = new Map();
              (bt.babies || []).forEach(lb => { if (lb && lb.id && !mergedDel.babies[lb.id]) bMap.set(lb.id, lb); });
              remote.babies.forEach(rb => {
                if (!rb || !rb.id || mergedDel.babies[rb.id]) return;
                const ex = bMap.get(rb.id);
                bMap.set(rb.id, ex ? mergeSingleBabyDeep(ex, rb, mergedDel.babies) : rb);
              });
              bt.babies = Array.from(bMap.values());
              // Deduplicate babies with identical name (e.g. legacy baby_1 vs migrated baby_xxx)
              if (bt.babies.length > 1) {
                const byName = new Map();
                const scoreBaby = (b) => {
                  const feed = (b.feeding && Array.isArray(b.feeding.entries)) ? b.feeding.entries.length : 0;
                  const diap = (b.diapers && Array.isArray(b.diapers.entries)) ? b.diapers.entries.length : 0;
                  const slp = (b.sleep && Array.isArray(b.sleep.entries)) ? b.sleep.entries.length : 0;
                  return (feed + diap + slp) * 1000000000 + Number(b.updatedAt || 0);
                };
                bt.babies.forEach(b => {
                  if (!b || !b.id) return;
                  const nm = String((b.profile && b.profile.name) || '').trim().toLowerCase();
                  if (!nm) { byName.set('__id_' + b.id, b); return; }
                  const prev = byName.get(nm);
                  if (!prev) { byName.set(nm, b); return; }
                  const keep = scoreBaby(b) >= scoreBaby(prev) ? b : prev;
                  const drop = keep === b ? prev : b;
                  mergedDel.babies[drop.id] = nowMs;
                  if (bt.activeBabyId === drop.id) bt.activeBabyId = keep.id;
                  if (room.sharedModules.babies && room.sharedModules.babies[drop.id]) {
                    room.sharedModules.babies[keep.id] = true;
                    delete room.sharedModules.babies[drop.id];
                  }
                  byName.set(nm, keep);
                });
                bt.babies = Array.from(byName.values());
                bt.deletedIds = mergedDel.babies;
              }
              remote.babies.forEach(rb => { if (rb && rb.id && !mergedDel.babies[rb.id]) { const ts = Number(rMTs['baby:' + rb.id] || 0); if (ts >= Number(lMTs['baby:' + rb.id] || 0)) room.sharedModules.babies[rb.id] = true; } });
              const nextBtRaw = JSON.stringify(bt);
              if (nextBtRaw !== prevBtRaw) {
                window.OmniStore.set('baby_tracker_multi_v1', nextBtRaw);
                if (typeof window.setBabyTrackerState === 'function') window.setBabyTrackerState(bt);
                if (typeof window.renderBabyTrackerView === 'function') window.renderBabyTrackerView();
              }
            }
            // 6. Perfiles de Turnos + turnos diarios (with shift tombstones!)
            if (Array.isArray(remote.shiftProfiles) && remote.shiftProfiles.length > 0) {
              if (remote.shiftProfiles.some(rsp => rsp && rsp.id === 'sp_1')) {
                const spCheck = window.otSafeParseJSON(window.OmniStore.get('cal_shift_profiles_v1'), {"profiles":[]});
                const localSp1 = (spCheck.profiles || []).find(x => x && x.id === 'sp_1' && !x.isCloudShared);
                const ownSp = room && room.itemOwners ? room.itemOwners['sp:sp_1'] : null;
                if (localSp1 && (room.role === 'guest' || (ownSp && ownSp.devId && ownSp.devId !== devId))) {
                  ensureUniqueShareableId('sp', 'sp_1', room);
                }
              }
              const prevSpRaw = window.OmniStore.get('cal_shift_profiles_v1') || '{"activeProfileId":"","profiles":[],"deletedIds":{}}';
              const sps = window.otSafeParseJSON(prevSpRaw, {"profiles":[]});
              const localSpIds = new Set((sps.profiles || []).filter(x => x && !x.isCloudShared).map(x => x.id));
              sps.deletedIds = mergedDel.shiftProfiles;
              const taggedRemoteSp = remote.shiftProfiles.map(rsp => (rsp && rsp.id && !localSpIds.has(rsp.id)) ? Object.assign({}, rsp, { isCloudShared: true }) : rsp);
              sps.profiles = mergeByIdWithTimestamp(sps.profiles || [], taggedRemoteSp, mergedDel.shiftProfiles);
              if (!sps.activeProfileId && sps.profiles[0]) sps.activeProfileId = sps.profiles[0].id;
              remote.shiftProfiles.forEach(rsp => { if (rsp && rsp.id && !mergedDel.shiftProfiles[rsp.id]) { const ts = Number(rMTs['sp:' + rsp.id] || 0); if (ts >= Number(lMTs['sp:' + rsp.id] || 0)) room.sharedModules.shiftProfiles[rsp.id] = true; } });
              const nextSpRaw = JSON.stringify(sps);
              if (nextSpRaw !== prevSpRaw) {
                window.OmniStore.set('cal_shift_profiles_v1', nextSpRaw);
                if (typeof window.renderShiftProfilesBar === 'function') window.renderShiftProfilesBar();
              }
            }
            const activeSpIdsPull = new Set(Object.keys(room.sharedModules.shiftProfiles || {}).filter(k => room.sharedModules.shiftProfiles[k]));
            if (activeSpIdsPull.size > 0 && remote.dayItems && typeof remote.dayItems === 'object' && typeof dayDataMap === 'object' && dayDataMap) {
              let changed = false;
              Object.keys(remote.dayItems).forEach(dk => {
                const rArr = (Array.isArray(remote.dayItems[dk]) ? remote.dayItems[dk] : []).filter(n => n && n.isShift && activeSpIdsPull.has(n.shiftProfileId || 'sp_1'));
                if (rArr.length === 0) return;
                if (!Array.isArray(dayDataMap[dk])) dayDataMap[dk] = [];
                const prevD = JSON.stringify(dayDataMap[dk]);
                const mergedDay = mergeByIdWithTimestamp(dayDataMap[dk], rArr, mergedDel.shifts);
                if (JSON.stringify(mergedDay) !== prevD) { dayDataMap[dk] = mergedDay; changed = true; }
              });
              if (changed && typeof saveToLocalStorage === 'function') {
                saveToLocalStorage();
                if (typeof renderAll === 'function') renderAll();
              }
            }
          }

          // Build deterministic core payload to avoid redundant PUTs every 20s
          const isCreatorRole = room.role === 'creator';
          const myUidForPush = (typeof window.otGetFirebaseAuthUid === 'function' ? window.otGetFirebaseAuthUid() : '') || '';
          const corePayload = {
            app: 'OmniTask_HubSync_v2',
            roomCode: room.roomCode,
            roomName: room.name,
            roomAvatarId: room.roomAvatarId || 'emoji',
            sharedManifest: room.sharedModules,
            manifestTimestamps: room.manifestTimestamps || {},
            itemOwners: room.itemOwners || {},
            deletedIds: mergedDel
          };
          if (isCreatorRole) {
            const stableCreatorUid = (remote && remote.creatorUid) || room.creatorUid || myUidForPush;
            if (stableCreatorUid) {
              room.creatorUid = stableCreatorUid;
              corePayload.creatorUid = stableCreatorUid;
            }
            corePayload.kickedMembers = room.kickedMembers || {};
          }
          const bpIdsPush = new Set(Object.keys(room.sharedModules.billProfiles || {}).filter(k => room.sharedModules.billProfiles[k]));
          if (bpIdsPush.size > 0 || room.sharedModules.bills) {
            try {
              const bps = window.otSafeParseJSON(window.OmniStore.get('cal_bill_profiles_v1'), {"profiles":[{"id":"fin_1","name":"Mis Finanzas","emoji":"💸"}]});
              if (bpIdsPush.size > 0) corePayload.billProfiles = (bps.profiles || []).filter(bp => bp && bpIdsPush.has(bp.id));
            } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
            const allBillsPush = window.otSafeParseJSON(window.OmniStore.get(BILLS_KEY), []);
            corePayload.bills = allBillsPush.filter(b => b && b.shared !== false && (bpIdsPush.size === 0 || bpIdsPush.has(b.profileId || 'fin_1')));
          }
          const vIds = new Set(Object.keys(room.sharedModules.vehicles || {}).filter(k => room.sharedModules.vehicles[k]));
          if (vIds.size > 0) corePayload.vehicles = window.otSafeParseJSON(window.OmniStore.get(VEHICLES_KEY), []).filter(v => v && vIds.has(v.id));

          const pIds = new Set(Object.keys(room.sharedModules.pets || {}).filter(k => room.sharedModules.pets[k]));
          if (pIds.size > 0) corePayload.pets = window.otSafeParseJSON(window.OmniStore.get(PETS_KEY), []).filter(p => p && pIds.has(p.id));

          const patIds = new Set(Object.keys(room.sharedModules.patients || {}).filter(k => room.sharedModules.patients[k]));
          if (patIds.size > 0) {
            const ps = window.otSafeParseJSON(window.OmniStore.get(PATIENTS_KEY), {"patients":[]});
            corePayload.patients = (ps.patients || []).filter(p => p && patIds.has(p.id));
            const sharedMeds = (Array.isArray(medications) ? medications : []).filter(m => m && patIds.has(m.patientId || 'pat_1'));
            corePayload.medications = sharedMeds;
            corePayload.healthControls = (Array.isArray(healthControls) ? healthControls : []).filter(c => c && patIds.has(c.patientId || 'pat_1'));
            const sharedMedIdSet = new Set(sharedMeds.map(m => m.id));
            const outLogs = {};
            const outLogTs = {};
            const lTsPush = window.otSafeParseJSON(window.OmniStore.get('cal_medlog_ts_v1'), {});
            if (typeof medLogs === 'object' && medLogs) {
              Object.keys(medLogs).forEach(lk => {
                const keyStr = String(lk);
                const parts = keyStr.split('_');
                let mId = parts.length >= 3 ? parts.slice(1, -1).join('_') : '';
                if (!sharedMedIdSet.has(mId) && parts.length >= 2) {
                  for (const candId of sharedMedIdSet) {
                    if (candId && (keyStr.includes(`_${candId}_`) || keyStr.endsWith(`_${candId}`))) {
                      mId = candId;
                      break;
                    }
                  }
                }
                if (sharedMedIdSet.has(mId)) {
                  if (medLogs[lk] || lTsPush[lk]) {
                    outLogs[lk] = !!medLogs[lk];
                    if (lTsPush[lk]) outLogTs[lk] = Number(lTsPush[lk]);
                  }
                }
              });
            }
            corePayload.medLogs = outLogs;
            corePayload.medLogTs = outLogTs;
          }

          const bIds = new Set(Object.keys(room.sharedModules.babies || {}).filter(k => room.sharedModules.babies[k]));
          if (bIds.size > 0) {
            const bt = window.otSafeParseJSON(window.OmniStore.get('baby_tracker_multi_v1'), {"babies":[]});
            corePayload.babies = (bt.babies || []).filter(b => b && bIds.has(b.id));
          }

          const spIdsPush = new Set(Object.keys(room.sharedModules.shiftProfiles || {}).filter(k => room.sharedModules.shiftProfiles[k]));
          if (spIdsPush.size > 0) {
            try {
              const sps = window.otSafeParseJSON(window.OmniStore.get('cal_shift_profiles_v1'), {"profiles":[{"id":"sp_1","name":"Mis Turnos","emoji":"🕒"}]});
              corePayload.shiftProfiles = (sps.profiles || []).filter(sp => sp && spIdsPush.has(sp.id));
            } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
            if (typeof dayDataMap === 'object' && dayDataMap) {
              const outDays = {};
              Object.keys(dayDataMap).forEach(dk => {
                const filtered = (dayDataMap[dk] || []).filter(n => n && !n.isHiddenCounter && n.isShift && spIdsPush.has(n.shiftProfileId || 'sp_1'));
                if (filtered.length > 0) outDays[dk] = filtered;
              });
              corePayload.dayItems = outDays;
            }
          }

          const sectionGroups = {
            meta: ['app', 'roomCode', 'roomName', 'roomAvatarId', 'sharedManifest', 'manifestTimestamps', 'itemOwners', 'deletedIds', 'creatorUid', 'kickedMembers'],
            bills: ['billProfiles', 'bills'],
            vehicles: ['vehicles'],
            pets: ['pets'],
            patients: ['patients', 'medications', 'healthControls', 'medLogs', 'medLogTs'],
            babies: ['babies'],
            shiftProfiles: ['shiftProfiles', 'dayItems']
          };
          const prevSecHashes = scLastSectionHash[room.roomCode] || {};
          const nextSecHashes = {};
          const deltaPayload = {};
          let changedSections = 0;
          Object.keys(sectionGroups).forEach(secName => {
            const chunk = {};
            sectionGroups[secName].forEach(k => {
              if (Object.prototype.hasOwnProperty.call(corePayload, k)) chunk[k] = corePayload[k];
            });
            const secHash = JSON.stringify(chunk);
            nextSecHashes[secName] = secHash;
            if (forcePush && !scLastSectionHash[room.roomCode]) {
              Object.assign(deltaPayload, chunk);
              changedSections++;
            } else if (secHash !== prevSecHashes[secName]) {
              Object.assign(deltaPayload, chunk);
              changedSections++;
            }
          });
          const coreHash = JSON.stringify(nextSecHashes);
          const hbDue = (nowMs - (scLastHeartbeat[room.roomCode] || 0)) > 120000;
          const isInitialCreate = !remote && !!room.isPendingInitialCreate;
          const needsPut = isInitialCreate || (changedSections > 0) || hbDue || (!!forcePush && coreHash !== scLastPushedHash[room.roomCode]);

          if (needsPut) {
            const memberEntry = { name: room.userName || getSavedAlias() || 'Usuario', role: room.role || 'creator', lastSeen: nowMs };
            room.members[devId] = memberEntry;
            const writeHeaders = { 'Content-Type': 'application/json' };
            let writeMethod = 'PATCH';
            let writePayload;
            if (isInitialCreate) {
              writeMethod = 'PUT';
              if (etag) writeHeaders['If-Match'] = etag;
              writePayload = Object.assign({
                updatedAt: nowMs,
                updatedBy: room.userName || getSavedAlias() || 'Usuario',
                members: room.members
              }, corePayload);
            } else {
              const patchData = (changedSections > 0) ? deltaPayload : (forcePush ? corePayload : {});
              writePayload = Object.assign({
                updatedAt: nowMs,
                updatedBy: room.userName || getSavedAlias() || 'Usuario',
                [`members/${devId}`]: memberEntry
              }, patchData);
            }
            const putRes = await (window.otFetchWithTimeout || fetch)(url, {
              method: writeMethod,
              headers: writeHeaders,
              body: JSON.stringify(writePayload)
            });
            if (!putRes.ok) {
              room.lastSyncOk = false;
              if (putRes.status === 401) { try { window.OmniStore.remove('omnitask_fb_auth_v1'); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); } }
              if (putRes.status === 412) {
                return { ok: false, status: 412, conflict: true };
              }
              return { ok: false, status: putRes.status };
            }
            scLastSectionHash[room.roomCode] = nextSecHashes;
            scLastPushedHash[room.roomCode] = coreHash;
            scLastHeartbeat[room.roomCode] = nowMs;
            room.hasSyncedOnce = true;
            room.isPendingInitialCreate = false;
          }

          const now = new Date();
          room.lastSyncOk = true;
          room.lastSyncStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          return { ok: true };
        } catch (_err) {
          room.lastSyncOk = false;
          if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') {
            window.reportAppError('14-sync-hub-ui.js', _err);
          }
          return { ok: false };
        }
      }

      window.syncAllOmniTaskRoomsNow = async function (manualFeedback, forcePush) {
        if (_ctx.scSyncRunning) {
          _ctx.scPendingResync = {
            manualFeedback: !!(manualFeedback || (_ctx.scPendingResync && _ctx.scPendingResync.manualFeedback)),
            forcePush: !!(forcePush || (_ctx.scPendingResync && _ctx.scPendingResync.forcePush))
          };
          return;
        }
        if (typeof hasFullAccess === 'function' && !hasFullAccess()) return;
        let rooms = loadRooms();
        if (rooms.length === 0) return;
        if (typeof hasPaidOrTrialProAccess === 'function' && !hasPaidOrTrialProAccess() && rooms.length > 1) {
          rooms = rooms.slice(0, 1);
        }
        _ctx.scSyncRunning = true;
        let anyFail = false;
        let failStatus = 0;
        const removedCodes = [];
        try {
          for (const r of rooms) {
            const res = await syncSingleHubRoom(r, !!forcePush, 0);
            if (!res || !res.ok) { anyFail = true; failStatus = (res && res.status) || failStatus; }
            else if (res.kicked || res.removedByCreator) {
              removedCodes.push({ code: res.roomCode, name: res.roomName, kicked: !!res.kicked });
            }
          }
          if (removedCodes.length > 0) {
            const rmSet = new Set(removedCodes.map(x => x.code));
            rooms = rooms.filter(r => !rmSet.has(r.roomCode));
            removedCodes.forEach(x => {
              delete scLastPushedHash[x.code];
              delete scLastSectionHash[x.code];
              purgeCloudOnlyProfilesForRoom(x.code);
              if (_ctx.scSelectedCode === x.code) { _ctx.scSelectedCode = null; _ctx.scShowCloudCreateForm = false; }
              try {
                const leg = window.otSafeParseJSON(window.OmniStore.get('cal_baby_cloud_sync_v1'), {});
                if (leg && String(leg.roomCode || '').toUpperCase() === x.code) window.OmniStore.remove('cal_baby_cloud_sync_v1');
              } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
              if (typeof showToast === 'function') {
                showToast(
                  x.kicked ? 'Removido de sala' : 'Sala cerrada',
                  x.kicked ? `El creador te quitó de "${x.name}".` : `El creador eliminó "${x.name}".`,
                  'fa-link-slash',
                  'text-amber-400'
                );
              }
            });
          }
          saveRooms(rooms, true);
          const m = document.getElementById('ot-sync-center-modal');
          if (m && !m.classList.contains('hidden')) renderSyncCenter();
          if (removedCodes.length > 0) refreshAllSyncedProfileViews();
          if (manualFeedback && typeof showToast === 'function') {
            if (anyFail) {
              const authHint = window._otLastAuthError ? ' (' + window._otLastAuthError + ')' : '';
              showToast(
                failStatus === 401 || failStatus === 403 ? 'Acceso bloqueado (' + failStatus + ')' : 'Sin conexión',
                (function(){ if (typeof window.otTrackEvent === 'function') window.otTrackEvent('sync_error', { status: failStatus || 0 }); return failStatus ? 'Firebase respondió código ' + failStatus + authHint + '.' : 'No se pudo completar la sincronización.'; })(),
                'fa-wifi',
                'text-amber-400'
              );
            }
            else showToast('Sincronizado ✓', 'Todas tus salas están al día.', 'fa-cloud', 'text-emerald-400');
          }
        } finally {
          _ctx.scSyncRunning = false;
          if (_ctx.scPendingResync) {
            const next = _ctx.scPendingResync;
            _ctx.scPendingResync = null;
            setTimeout(() => { window.syncAllOmniTaskRoomsNow(next.manualFeedback, next.forcePush); }, 80);
          }
        }
      };

      window.scheduleHubSyncDebounced = function () {
        clearTimeout(_ctx.scDebounceTimer);
        _ctx.scDebounceTimer = setTimeout(() => { window.syncAllOmniTaskRoomsNow(false, true); }, 850);
      };
      window.triggerAllRoomsSync = window.scheduleHubSyncDebounced;

})();
