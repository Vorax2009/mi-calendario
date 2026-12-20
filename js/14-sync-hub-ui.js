(function () {
      const ROOMS_KEY = 'omnitask_shared_rooms_v1';
      const DEV_ID_KEY = 'omnitask_device_id_v1';
      const ALIAS_KEY = 'omnitask_user_alias_v1';
      const HUB_DEL_KEY = 'omnitask_hub_deleted_v1';
      const PATIENTS_KEY = 'mimedicina_patients_v1';
      const PETS_KEY = 'cal_pets_v1';
      const PETS_DEL_KEY = 'cal_pets_deleted_v1';
      const BILLS_KEY = 'cal_bills_v1';
      const VEHICLES_KEY = 'cal_vehicles_v1';
      const DEFAULT_FB_URL = 'https://omnitask-12556-default-rtdb.firebaseio.com';
      const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000;

      let scSelectedCode = null;
      let scFormMode = null;
      let scRevealed = {};
      let scSyncRunning = false;
      let scPendingResync = null;
      let scDebounceTimer = null;

      function refreshAllSyncedProfileViews() {
        const fns = [
          'renderHealthPatientsBar',
          'renderShiftProfilesBar',
          'renderBillProfilesBar',
          'renderPetsView',
          'renderVehiclesView',
          'renderBabyTrackerView',
          'renderMedicineView',
          'renderMasterProfilesList',
          'renderCalendar'
        ];
        fns.forEach(name => {
          try { if (typeof window[name] === 'function') window[name](); } catch (_err) {
            if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err);
          }
        });
      }

      let scShowCloudCreateForm = false;

      function genCloudProfileId(roomCode, type) {
        const roomPrefix = String(roomCode || 'ROOM').replace(/[^A-Za-z0-9]/g, '').toLowerCase().slice(0, 6) || 'room';
        const rand = Math.random().toString(36).slice(2, 6);
        return `c_${roomPrefix}_${type}_${Date.now().toString(36)}${rand}`;
      }

      function purgeCloudOnlyProfilesForRoom(roomCode) {
        const codeUp = String(roomCode || '').trim().toUpperCase();
        if (!codeUp) return;
        const isTargetCloud = (item) => !!(item && item.cloudOrigin === 'cloud' && String(item.roomCode || '').trim().toUpperCase() === codeUp);
        // 1. Patients (Salud)
        try {
          const ps = window.otSafeParseJSON(window.OmniStore.get(PATIENTS_KEY), {"activePatientId":"","patients":[],"deletedIds":{}});
          if (Array.isArray(ps.patients)) {
            const removedPatIds = ps.patients.filter(isTargetCloud).map(x => x.id);
            if (removedPatIds.length > 0) {
              ps.patients = ps.patients.filter(x => !isTargetCloud(x));
              if (removedPatIds.includes(ps.activePatientId)) ps.activePatientId = (ps.patients[0] && ps.patients[0].id) || '';
              window.OmniStore.set(PATIENTS_KEY, JSON.stringify(ps));
              if (typeof window.purgeHealthDataForPatientIds === 'function') window.purgeHealthDataForPatientIds(removedPatIds);
            }
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        // 2. Shift Profiles (Turnos)
        try {
          const sps = window.otSafeParseJSON(window.OmniStore.get('cal_shift_profiles_v1'), {"activeProfileId":"","profiles":[],"deletedIds":{}});
          if (Array.isArray(sps.profiles)) {
            const next = sps.profiles.filter(x => !isTargetCloud(x));
            if (next.length !== sps.profiles.length) {
              sps.profiles = next;
              if (!sps.profiles.some(x => x && x.id === sps.activeProfileId)) sps.activeProfileId = (sps.profiles[0] && sps.profiles[0].id) || '';
              window.OmniStore.set('cal_shift_profiles_v1', JSON.stringify(sps));
            }
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        // 3. Bill Profiles (Finanzas)
        try {
          const bps = window.otSafeParseJSON(window.OmniStore.get('cal_bill_profiles_v1'), {"activeProfileId":"","profiles":[],"deletedIds":{}});
          if (Array.isArray(bps.profiles)) {
            const next = bps.profiles.filter(x => !isTargetCloud(x));
            if (next.length !== bps.profiles.length) {
              bps.profiles = next;
              if (!bps.profiles.some(x => x && x.id === bps.activeProfileId)) bps.activeProfileId = (bps.profiles[0] && bps.profiles[0].id) || '';
              window.OmniStore.set('cal_bill_profiles_v1', JSON.stringify(bps));
            }
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        // 4. Babies (Bebé)
        try {
          const bt = window.otSafeParseJSON(window.OmniStore.get('baby_tracker_multi_v1'), {"activeBabyId":"","babies":[],"deletedIds":{}});
          if (Array.isArray(bt.babies)) {
            const next = bt.babies.filter(x => !isTargetCloud(x));
            if (next.length !== bt.babies.length) {
              bt.babies = next;
              if (!bt.babies.some(x => x && x.id === bt.activeBabyId)) bt.activeBabyId = (bt.babies[0] && bt.babies[0].id) || '';
              window.OmniStore.set('baby_tracker_multi_v1', JSON.stringify(bt));
              if (typeof window.setBabyTrackerState === 'function') window.setBabyTrackerState(bt);
            }
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        // 5. Pets (Mascotas)
        try {
          const pets = window.otSafeParseJSON(window.OmniStore.get(PETS_KEY), []);
          if (Array.isArray(pets)) {
            const next = pets.filter(x => !isTargetCloud(x));
            if (next.length !== pets.length) window.OmniStore.set(PETS_KEY, JSON.stringify(next));
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        // 6. Vehicles (Vehículos)
        try {
          const vehs = window.otSafeParseJSON(window.OmniStore.get(VEHICLES_KEY), []);
          if (Array.isArray(vehs)) {
            const next = vehs.filter(x => !isTargetCloud(x));
            if (next.length !== vehs.length) window.OmniStore.set(VEHICLES_KEY, JSON.stringify(next));
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
      }

      async function deleteCloudProfileSubnode(roomCode, profileId) {
        try {
          const rawSubUrl = `${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(roomCode)}/profiles/${encodeURIComponent(profileId)}.json`;
          const subUrl = typeof window.otFirebaseAuthedUrl === 'function' ? await window.otFirebaseAuthedUrl(rawSubUrl) : rawSubUrl;
          await (window.otFetchWithTimeout || fetch)(subUrl, { method: 'DELETE' });
        } catch (_err) {
          if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err);
        }
      }
      window.deleteCloudProfileSubnode = deleteCloudProfileSubnode;

      window.scUnlinkOrDeleteSharedProfile = function (roomCode, type, key, label) {
        const rooms = loadRooms();
        const room = rooms.find(r => r.roomCode === roomCode);
        if (!room) return;
        const sm = room.sharedModules || {};
        const owners = room.itemOwners || {};
        const mTs = room.manifestTimestamps || {};
        const nowTs = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
        const storeMap = {
          pat: { key: PATIENTS_KEY, field: 'patients', active: 'activePatientId', delKey: 'patients' },
          baby: { key: 'baby_tracker_multi_v1', field: 'babies', active: 'activeBabyId', delKey: 'babies' },
          sp: { key: 'cal_shift_profiles_v1', field: 'profiles', active: 'activeProfileId', delKey: 'shiftProfiles' },
          bp: { key: 'cal_bill_profiles_v1', field: 'profiles', active: 'activeProfileId', delKey: 'billProfiles' },
          veh: { key: VEHICLES_KEY, field: null },
          pet: { key: PETS_KEY, field: null }
        };
        const cfg = storeMap[type];
        if (!cfg) return;
        const unlinkOnly = () => {
          if (type === 'veh') sm.vehicles[key] = false;
          else if (type === 'sp') sm.shiftProfiles[key] = false;
          else if (type === 'bp') { sm.billProfiles[key] = false; if (key === 'fin_1') sm.bills = false; }
          else if (type === 'pat') sm.patients[key] = false;
          else if (type === 'pet') sm.pets[key] = false;
          else if (type === 'baby') sm.babies[key] = false;
          delete owners[`${type}:${key}`];
          mTs[`${type}:${key}`] = nowTs;
          saveRooms(rooms);
          deleteCloudProfileSubnode(roomCode, key);
          renderSyncCenter();
          refreshAllSyncedProfileViews();
          window.scheduleHubSyncDebounced();
          if (typeof showToast === 'function') showToast('Dejado de compartir', `"${label}" sigue guardado en tu celular.`, 'fa-link-slash', 'text-amber-400');
        };
        const deleteEverywhere = () => {
          try {
            const raw = window.OmniStore.get(cfg.key);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (cfg.field && Array.isArray(parsed[cfg.field])) {
                parsed[cfg.field] = parsed[cfg.field].filter(x => x && x.id !== key);
                if (parsed[cfg.active] === key) parsed[cfg.active] = (parsed[cfg.field][0] && parsed[cfg.field][0].id) || '';
                if (!parsed.deletedIds || typeof parsed.deletedIds !== 'object') parsed.deletedIds = {};
                parsed.deletedIds[key] = nowTs;
                window.OmniStore.set(cfg.key, JSON.stringify(parsed));
                if (type === 'baby' && typeof window.setBabyTrackerState === 'function') window.setBabyTrackerState(parsed);
                if (type === 'pat' && typeof window.purgeHealthDataForPatientIds === 'function') window.purgeHealthDataForPatientIds([key]);
              } else if (Array.isArray(parsed)) {
                window.OmniStore.set(cfg.key, JSON.stringify(parsed.filter(x => x && x.id !== key)));
              }
            }
          } catch (_err) {
            if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err);
          }
          if (type === 'veh') sm.vehicles[key] = false;
          else if (type === 'sp') sm.shiftProfiles[key] = false;
          else if (type === 'bp') { sm.billProfiles[key] = false; if (key === 'fin_1') sm.bills = false; }
          else if (type === 'pat') sm.patients[key] = false;
          else if (type === 'pet') sm.pets[key] = false;
          else if (type === 'baby') sm.babies[key] = false;
          delete owners[`${type}:${key}`];
          mTs[`${type}:${key}`] = nowTs;
          saveRooms(rooms);
          deleteCloudProfileSubnode(roomCode, key);
          renderSyncCenter();
          refreshAllSyncedProfileViews();
          window.scheduleHubSyncDebounced();
          if (typeof showToast === 'function') showToast('Perfil eliminado', `"${label}" se borró de tu celular y de la sala.`, 'fa-trash-can', 'text-rose-400');
        };
        if (typeof showConfirmModal === 'function') {
          showConfirmModal(
            'Quitar perfil compartido',
            `¿Quieres SOLO dejar de compartir "${label}" en la sala (conservándolo en tu celular)? Si cancelas, puedes elegir eliminarlo definitivamente.`,
            unlinkOnly,
            'Solo dejar de compartir'
          );
        } else {
          unlinkOnly();
        }
        window._otPendingFullDeleteShared = deleteEverywhere;
      };

      window.scToggleCloudCreateForm = function () {
        scShowCloudCreateForm = !scShowCloudCreateForm;
        renderSyncCenter();
        if (scShowCloudCreateForm) {
          setTimeout(() => {
            const inp = document.getElementById('ot-sc-cloud-name');
            if (inp) inp.focus();
          }, 40);
        }
      };

      window.scCreateCloudProfileSubmit = function (roomCode) {
        const typeEl = document.getElementById('ot-sc-cloud-type');
        const nameEl = document.getElementById('ot-sc-cloud-name');
        const type = typeEl ? String(typeEl.value || '').trim() : 'pat';
        const name = nameEl ? String(nameEl.value || '').trim() : '';
        if (!name) {
          if (typeof showToast === 'function') showToast('Falta el nombre', 'Escribe un nombre para el perfil de nube.', 'fa-circle-exclamation', 'text-amber-400');
          return;
        }
        const rooms = loadRooms();
        const room = rooms.find(r => r.roomCode === roomCode);
        if (!room) return;
        const myDevId = getDeviceId();
        const myName = room.userName || getSavedAlias() || 'Usuario';
        const nowTs = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
        const newId = genCloudProfileId(roomCode, type);
        const myAuthUid = (typeof window.otGetFirebaseAuthUid === 'function' ? window.otGetFirebaseAuthUid() : '') || '';
        const cloudMeta = {
          id: newId,
          name,
          updatedAt: nowTs,
          cloudOrigin: 'cloud',
          roomCode: room.roomCode,
          isCloudShared: true,
          ownerDevId: myDevId,
          ownerUid: myAuthUid,
          ownerName: myName
        };

        try {
          if (type === 'pat') {
            const ps = window.otSafeParseJSON(window.OmniStore.get(PATIENTS_KEY), {"activePatientId":"","patients":[],"deletedIds":{}});
            if (!Array.isArray(ps.patients)) ps.patients = [];
            ps.patients.push(Object.assign({ emoji: '🏥', avatarId: 'emoji' }, cloudMeta));
            if (!ps.activePatientId) ps.activePatientId = newId;
            window.OmniStore.set(PATIENTS_KEY, JSON.stringify(ps));
            room.sharedModules.patients[newId] = true;
          } else if (type === 'baby') {
            const bt = window.otSafeParseJSON(window.OmniStore.get('baby_tracker_multi_v1'), {"activeBabyId":"","babies":[],"deletedIds":{}});
            if (!Array.isArray(bt.babies)) bt.babies = [];
            bt.babies.push(Object.assign({
              profile: { name, emoji: '👶', avatarId: 'emoji', birthDate: '' },
              feeding: { entries: [] },
              sleep: { entries: [] },
              diapers: { entries: [] },
              growth: [],
              health: { logs: [], vaccines: [], weightKg: null, heightCm: null, headCm: null },
              development: { milestones: [] }
            }, cloudMeta));
            if (!bt.activeBabyId) bt.activeBabyId = newId;
            window.OmniStore.set('baby_tracker_multi_v1', JSON.stringify(bt));
            if (typeof window.setBabyTrackerState === 'function') window.setBabyTrackerState(bt);
            room.sharedModules.babies[newId] = true;
          } else if (type === 'veh') {
            const vehs = window.otSafeParseJSON(window.OmniStore.get(VEHICLES_KEY), []);
            vehs.push(Object.assign({ vehicleType: '🚗', plate: '', notes: '', logs: [] }, cloudMeta));
            window.OmniStore.set(VEHICLES_KEY, JSON.stringify(vehs));
            room.sharedModules.vehicles[newId] = true;
          } else if (type === 'pet') {
            const pets = window.otSafeParseJSON(window.OmniStore.get(PETS_KEY), []);
            pets.push(Object.assign({ emoji: '🐾', species: '', logs: [], vaccines: [] }, cloudMeta));
            window.OmniStore.set(PETS_KEY, JSON.stringify(pets));
            room.sharedModules.pets[newId] = true;
          } else if (type === 'sp') {
            const sps = window.otSafeParseJSON(window.OmniStore.get('cal_shift_profiles_v1'), {"activeProfileId":"","profiles":[],"deletedIds":{}});
            if (!Array.isArray(sps.profiles)) sps.profiles = [];
            sps.profiles.push(Object.assign({ emoji: '🕒', avatarId: 'emoji' }, cloudMeta));
            if (!sps.activeProfileId) sps.activeProfileId = newId;
            window.OmniStore.set('cal_shift_profiles_v1', JSON.stringify(sps));
            room.sharedModules.shiftProfiles[newId] = true;
          } else if (type === 'bp') {
            const bps = window.otSafeParseJSON(window.OmniStore.get('cal_bill_profiles_v1'), {"activeProfileId":"","profiles":[],"deletedIds":{}});
            if (!Array.isArray(bps.profiles)) bps.profiles = [];
            bps.profiles.push(Object.assign({ emoji: '💸', avatarId: 'emoji' }, cloudMeta));
            if (!bps.activeProfileId) bps.activeProfileId = newId;
            window.OmniStore.set('cal_bill_profiles_v1', JSON.stringify(bps));
            room.sharedModules.billProfiles[newId] = true;
          }
          if (!room.itemOwners || typeof room.itemOwners !== 'object') room.itemOwners = {};
          if (!room.manifestTimestamps || typeof room.manifestTimestamps !== 'object') room.manifestTimestamps = {};
          room.itemOwners[`${type}:${newId}`] = { devId: myDevId, name: myName };
          room.manifestTimestamps[`${type}:${newId}`] = nowTs;
          saveRooms(rooms);
          scShowCloudCreateForm = false;
          renderSyncCenter();
          refreshAllSyncedProfileViews();
          if (typeof showToast === 'function') showToast('Perfil de nube creado', `"${name}" se añadió a "${room.name}".`, 'fa-cloud', 'text-emerald-400');
          // Fase 2: escritura directa al sub-nodo individual del perfil en Firebase
          (async () => {
            try {
              const rawSubUrl = `${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(room.roomCode)}/profiles/${encodeURIComponent(newId)}.json`;
              const subUrl = typeof window.otFirebaseAuthedUrl === 'function' ? await window.otFirebaseAuthedUrl(rawSubUrl) : rawSubUrl;
              await (window.otFetchWithTimeout || fetch)(subUrl, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(Object.assign({ type }, cloudMeta))
              });
            } catch (_subErr) {
              if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _subErr);
            }
          })();
          window.scheduleHubSyncDebounced();
        } catch (_err) {
          if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err);
        }
      };
      const scLastPushedHash = {};
      const scLastSectionHash = {};
      const scLastHeartbeat = {};
      if (typeof window.otNowMs !== 'function') {
        window._otServerClockOffsetMs = 0;
        window.otNowMs = function () { return Date.now() + (Number(window._otServerClockOffsetMs) || 0); };
      }

      function getDeviceId() {
        try {
          let id = window.OmniStore.get(DEV_ID_KEY);
          if (id) return id;
          const arr = new Uint8Array(6);
          window.crypto.getRandomValues(arr);
          id = 'dev_' + Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
          window.OmniStore.set(DEV_ID_KEY, id);
          return id;
        } catch (_) {
          return 'dev_' + Date.now();
        }
      }

      function getSavedAlias() {
        try {
          const a = window.OmniStore.get(ALIAS_KEY);
          if (a) return a;
          const legacy = window.otSafeParseJSON(window.OmniStore.get('cal_baby_cloud_sync_v1'), {});
          if (legacy && legacy.deviceName) return legacy.deviceName;
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        return '';
      }

      function saveAlias(name) {
        try { if (name) window.OmniStore.set(ALIAS_KEY, name); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
      }

      function pruneTombstoneMap(map, now) {
        const out = {};
        if (!map || typeof map !== 'object') return out;
        Object.keys(map).forEach(k => {
          const ts = Number(map[k] || 0);
          if (ts && (now - ts) < TOMBSTONE_TTL_MS) out[k] = ts;
        });
        return out;
      }

      function loadHubDeleted() {
        try {
          const d = window.otSafeParseJSON(window.OmniStore.get(HUB_DEL_KEY), {});
          if (d && typeof d === 'object') {
            const now = Date.now();
            const clean = {};
            ['bills', 'vehicles', 'medications', 'healthControls'].forEach(b => {
              clean[b] = pruneTombstoneMap(d[b], now);
            });
            return clean;
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        return { bills: {}, vehicles: {}, medications: {}, healthControls: {} };
      }

      window.recordOmniTaskHubDeletion = function (bucket, id) {
        if (!bucket || !id) return;
        try {
          const all = loadHubDeleted();
          if (!all[bucket] || typeof all[bucket] !== 'object') all[bucket] = {};
          all[bucket][id] = Date.now();
          window.OmniStore.set(HUB_DEL_KEY, JSON.stringify(all));
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
      };

      function genCode() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const pick = (n) => {
          let s = '';
          try {
            const arr = new Uint8Array(n);
            window.crypto.getRandomValues(arr);
            for (let i = 0; i < n; i++) s += chars[arr[i] % chars.length];
          } catch (_) {
            for (let i = 0; i < n; i++) s += chars[Math.floor(Math.random() * chars.length)];
          }
          return s;
        };
        return `OT-${pick(4)}-${pick(4)}`;
      }

      function loadRooms() {
        let list = [];
        try {
          const raw = window.OmniStore.get(ROOMS_KEY);
          if (raw) {
            const p = JSON.parse(raw);
            if (Array.isArray(p)) list = p.filter(r => r && r.roomCode);
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try {
          const leg = window.otSafeParseJSON(window.OmniStore.get('cal_baby_cloud_sync_v1'), {});
          if (leg && leg.roomCode) {
            const c = String(leg.roomCode).trim().toUpperCase();
            if (!list.some(r => r.roomCode === c)) {
              list.unshift({
                id: 'room_primary',
                name: 'Sala Familiar',
                roomCode: c,
                dbUrl: DEFAULT_FB_URL,
                role: 'creator',
          creatorUid: (typeof window.otGetFirebaseAuthUid === 'function' ? window.otGetFirebaseAuthUid() : ''),
                userName: leg.deviceName || getSavedAlias() || 'Yo',
                members: {},
                kickedMembers: {},
                manifestTimestamps: {},
                sharedModules: { bdays: false, notes: false, turns: false, bills: false, vehicles: {}, babies: {}, pets: {}, patients: {}, shiftProfiles: {}, billProfiles: {} }
              });
              window.OmniStore.set(ROOMS_KEY, JSON.stringify(list));
            }
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        const devId = getDeviceId();
        list.forEach(r => {
          r.dbUrl = DEFAULT_FB_URL;
          if (!r.role) r.role = 'creator';
          if (!r.userName) r.userName = getSavedAlias() || 'Yo';
          if (!r.members || typeof r.members !== 'object') r.members = {};
          if (!r.kickedMembers || typeof r.kickedMembers !== 'object') r.kickedMembers = {};
          if (!r.manifestTimestamps || typeof r.manifestTimestamps !== 'object') r.manifestTimestamps = {};
          if (!r.sharedModules || typeof r.sharedModules !== 'object') r.sharedModules = {};
          ['vehicles', 'babies', 'pets', 'patients', 'shiftProfiles', 'billProfiles'].forEach(k => {
            if (!r.sharedModules[k] || typeof r.sharedModules[k] !== 'object') r.sharedModules[k] = {};
          });
          if (!r.itemOwners || typeof r.itemOwners !== 'object') r.itemOwners = {};
          if (!r.members[devId]) r.members[devId] = { name: r.userName, role: r.role, lastSeen: Date.now() };
        });
        return list;
      }

      function saveRooms(list, silentUI) {
        try { window.OmniStore.set(ROOMS_KEY, JSON.stringify(list)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        refreshAllLivePillsUI(!!silentUI);
      }

      window.getRoomsForSyncItem = function (type, key) {
        const rooms = loadRooms();
        const leg = (() => { try { return window.otSafeParseJSON(window.OmniStore.get('cal_baby_cloud_sync_v1'), {}); } catch (_) { return {}; } })();
        const legCode = leg && leg.roomCode ? String(leg.roomCode).trim().toUpperCase() : '';
        return rooms.filter(r => {
          const sm = r.sharedModules || {};
          if (type === 'mod') return !!sm[key];
          if (type === 'veh') return !!(sm.vehicles && sm.vehicles[key]);
          if (type === 'sp') return !!(sm.shiftProfiles && sm.shiftProfiles[key]);
          if (type === 'bp') return !!(sm.billProfiles && sm.billProfiles[key]) || (key === 'fin_1' && !!sm.bills);
          if (type === 'pat') return !!(sm.patients && sm.patients[key]);
          if (type === 'pet') return !!(sm.pets && sm.pets[key]);
          if (type === 'baby') {
            if (sm.babies && Object.prototype.hasOwnProperty.call(sm.babies, key)) return !!sm.babies[key];
            return legCode === r.roomCode;
          }
          return false;
        });
      };

      window.updateMaintFinanceHeroStats = function () {
        const setT = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        const now = new Date();
        const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const ym = todayIso.slice(0, 7);
        try {
          let upc = 0, mo = 0, tot = 0, todayLbl = 'Libre';
          if (typeof dayDataMap === 'object' && dayDataMap) {
            Object.keys(dayDataMap).forEach(dk => {
              (Array.isArray(dayDataMap[dk]) ? dayDataMap[dk] : []).forEach(n => {
                const _actSp = typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1';
                if (!n || !n.isShift || ((n.shiftProfileId || 'sp_1') !== _actSp)) return;
                tot++;
                if (dk >= todayIso) upc++;
                if (dk.startsWith(ym)) mo++;
                if (dk === todayIso) todayLbl = n.shiftType || n.title || 'Turno';
              });
            });
          }
          setT('turns-hero-upcoming', String(upc));
          setT('turns-hero-month', String(mo));
          setT('turns-hero-today', todayLbl);
          setT('turns-hero-total', String(tot));
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try {
          const vList = window.otSafeParseJSON(window.OmniStore.get(VEHICLES_KEY), []);
          const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
          let soon = 0, ok = 0, hist = 0;
          vList.forEach(v => {
            if (!v) return;
            hist += Array.isArray(v.history) ? v.history.length : 0;
            ['prtDate', 'permisoDate', 'soapDate', 'oilDate'].forEach(f => {
              if (v[f] && /^\d{4}-\d{2}-\d{2}$/.test(v[f])) {
                const [y, m, d] = v[f].split('-').map(Number);
                const diff = Math.round((new Date(y, m - 1, d).getTime() - todayStart) / 86400000);
                if (diff <= 30) soon++; else ok++;
              }
            });
          });
          setT('veh-hero-count', String(vList.length));
          setT('veh-hero-soon', String(soon));
          setT('veh-hero-ok', String(ok));
          setT('veh-hero-hist', String(hist));
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
      };

      function refreshAllLivePillsUI(onlyBadges) {
        const rooms = loadRooms();
        const hasLiveRoom = rooms.some(r => r && r.lastSyncOk === true);
        const topBtn = document.getElementById('top-sync-center-btn');
        const topDot = document.getElementById('top-sync-live-dot');
        if (topBtn) topBtn.classList.toggle('sync-live', hasLiveRoom);
        if (topDot) topDot.classList.toggle('hidden', !hasLiveRoom);

        const setSyncBadge = (elId, rList) => {
          const el = document.getElementById(elId);
          if (!el) return;
          const liveList = rList.filter(r => r && r.lastSyncOk === true);
          const on = liveList.length > 0;
          const pending = !on && rList.length > 0;
          el.textContent = on
            ? `☁️ ${liveList.map(r => r.roomName || r.name).join(' · ')}`
            : (pending ? `⏳ ${rList.map(r => r.roomName || r.name).join(' · ')} (sin sincronizar)` : '📱 Solo en este celular');
          el.className = on
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold px-2 py-0.5 rounded text-[11px]'
            : (pending
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold px-2 py-0.5 rounded text-[11px]'
              : 'bg-sky-500/20 text-sky-300 border border-sky-500/40 font-bold px-2 py-0.5 rounded text-[11px]');
        };
        try {
          const actSp = typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1';
          const tRooms = window.getRoomsForSyncItem('sp', actSp);
          const tBtn = document.getElementById('turns-live-sync-btn');
          if (tBtn) tBtn.classList.toggle('hidden', !tRooms.some(r => r && r.lastSyncOk === true));
          setSyncBadge('turns-hero-sync-badge', tRooms);
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try {
          const actBp = typeof window.getActiveBillProfileId === 'function' ? window.getActiveBillProfileId() : 'fin_1';
          const bRooms = window.getRoomsForSyncItem('bp', actBp);
          const blBtn = document.getElementById('bills-live-sync-btn');
          if (blBtn) blBtn.classList.toggle('hidden', !bRooms.some(r => r && r.lastSyncOk === true));
          setSyncBadge('bills-hero-sync-badge', bRooms);
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try {
          const vehs = window.otSafeParseJSON(window.OmniStore.get(VEHICLES_KEY), []);
          const vRoomMap = new Map();
          vehs.forEach(v => {
            if (!v || !v.id) return;
            window.getRoomsForSyncItem('veh', v.id).forEach(r => vRoomMap.set(r.roomCode, r));
          });
          const vRooms = Array.from(vRoomMap.values());
          const vBtn = document.getElementById('vehicles-live-sync-btn');
          if (vBtn) vBtn.classList.toggle('hidden', !vRooms.some(r => r && r.lastSyncOk === true));
          setSyncBadge('veh-hero-sync-badge', vRooms);
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        window.updateMaintFinanceHeroStats();
        try {
          const bt = window.otSafeParseJSON(window.OmniStore.get('baby_tracker_multi_v1'), {});
          const activeBId = (bt && bt.activeBabyId) || 'baby_1';
          const bRooms = window.getRoomsForSyncItem('baby', activeBId);
          const babyLive = bRooms.some(r => r && r.lastSyncOk === true);
          const bBtn = document.getElementById('btCloudSyncBtn');
          if (bBtn) {
            bBtn.classList.toggle('hidden', !babyLive);
            const lbl = document.getElementById('btCloudSyncBtnLabel');
            if (lbl) lbl.textContent = 'En vivo';
          }
          setSyncBadge('btLocalOnlyBadge', bRooms);
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        if (!onlyBadges) {
          if (typeof window.renderHealthPatientsBar === 'function') window.renderHealthPatientsBar();
          if (typeof window.renderPetsView === 'function') window.renderPetsView();
        }
      }
      window.refreshAllLivePillsUI = refreshAllLivePillsUI;

      function isItemActiveInRoom(r, type, key) {
        const sm = (r && r.sharedModules) || {};
        if (type === 'mod') return !!sm[key];
        if (type === 'veh') return !!(sm.vehicles && sm.vehicles[key]);
        if (type === 'sp') return !!(sm.shiftProfiles && sm.shiftProfiles[key]);
        if (type === 'bp') return !!(sm.billProfiles && sm.billProfiles[key]);
        if (type === 'pat') return !!(sm.patients && sm.patients[key]);
        if (type === 'pet') return !!(sm.pets && sm.pets[key]);
        if (type === 'baby') return !!(sm.babies && sm.babies[key]);
        return false;
      }

      function findOtherRoomUsingItem(currentCode, type, key) {
        const all = loadRooms();
        return all.find(r => r && r.roomCode !== currentCode && isItemActiveInRoom(r, type, key)) || null;
      }

      function updateMasterProfileLink(linkField, oldId, newId) {
        try {
          const mpRaw = window.OmniStore.get('omnitask_master_profiles_v1');
          if (!mpRaw) return;
          const mp = JSON.parse(mpRaw);
          if (!mp || !Array.isArray(mp.profiles)) return;
          let changed = false;
          mp.profiles.forEach(pr => {
            if (pr && pr.links && pr.links[linkField] === oldId) {
              pr.links[linkField] = newId;
              changed = true;
            }
          });
          if (changed) window.OmniStore.set('omnitask_master_profiles_v1', JSON.stringify(mp));
        } catch (_err) {
          if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err);
        }
      }

      function ensureUniqueShareableId(type, key, room) {
        const myDevId = getDeviceId();
        const own = room && room.itemOwners ? room.itemOwners[`${type}:${key}`] : null;
        const ownedByOther = !!(own && own.devId && own.devId !== myDevId);
        if (room && room.role !== 'guest' && !ownedByOther) return key;
        const shortDev = myDevId.replace(/^dev_/, '').slice(0, 6);
        if (type === 'sp' && key === 'sp_1') {
          const newId = 'sp_' + shortDev;
          try {
            const raw = window.OmniStore.get('cal_shift_profiles_v1');
            const s = raw ? JSON.parse(raw) : { activeProfileId: 'sp_1', profiles: [{ id: 'sp_1', name: 'Mis Turnos', emoji: '🕒', updatedAt: Date.now() }], deletedIds: {} };
            const p = (s.profiles || []).find(x => x.id === 'sp_1');
            if (p) { p.id = newId; p.updatedAt = Date.now(); }
            if (s.activeProfileId === 'sp_1') s.activeProfileId = newId;
            window.OmniStore.set('cal_shift_profiles_v1', JSON.stringify(s));
            if (typeof dayDataMap === 'object' && dayDataMap) {
              Object.keys(dayDataMap).forEach(dk => {
                (dayDataMap[dk] || []).forEach(n => {
                  if (n && n.isShift && (!n.shiftProfileId || n.shiftProfileId === 'sp_1')) n.shiftProfileId = newId;
                });
              });
              if (typeof saveToLocalStorage === 'function') saveToLocalStorage();
            }
            updateMasterProfileLink('shiftId', 'sp_1', newId);
            return newId;
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        }
        if (type === 'pat' && key === 'pat_1') {
          const newId = 'pat_' + shortDev;
          try {
            const raw = window.OmniStore.get(PATIENTS_KEY);
            const s = raw ? JSON.parse(raw) : { activePatientId: 'pat_1', patients: [{ id: 'pat_1', name: 'Paciente 1', emoji: '🧑', updatedAt: Date.now() }], deletedIds: {} };
            const p = (s.patients || []).find(x => x.id === 'pat_1');
            if (p) { p.id = newId; p.updatedAt = Date.now(); }
            if (s.activePatientId === 'pat_1') s.activePatientId = newId;
            window.OmniStore.set(PATIENTS_KEY, JSON.stringify(s));
            if (Array.isArray(medications)) {
              medications.forEach(m => { if (m && (!m.patientId || m.patientId === 'pat_1')) m.patientId = newId; });
              try { window.OmniStore.set('mimedicina_meds_v2', JSON.stringify(medications)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
            }
            if (Array.isArray(healthControls)) {
              healthControls.forEach(c => { if (c && (!c.patientId || c.patientId === 'pat_1')) c.patientId = newId; });
              try { window.OmniStore.set('mimedicina_controls_v1', JSON.stringify(healthControls)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
            }
            updateMasterProfileLink('healthId', 'pat_1', newId);
            return newId;
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        }
        if (type === 'bp' && key === 'fin_1') {
          const newId = 'fin_' + shortDev;
          try {
            const raw = window.OmniStore.get('cal_bill_profiles_v1');
            const s = raw ? JSON.parse(raw) : { activeProfileId: 'fin_1', profiles: [{ id: 'fin_1', name: 'Mis Finanzas', emoji: '💸', updatedAt: Date.now() }], deletedIds: {} };
            const p = (s.profiles || []).find(x => x.id === 'fin_1');
            if (p) { p.id = newId; p.updatedAt = Date.now(); }
            if (s.activeProfileId === 'fin_1') s.activeProfileId = newId;
            window.OmniStore.set('cal_bill_profiles_v1', JSON.stringify(s));
            const bills = window.otSafeParseJSON(window.OmniStore.get(BILLS_KEY), []);
            let changed = false;
            bills.forEach(b => { if (b && (!b.profileId || b.profileId === 'fin_1')) { b.profileId = newId; changed = true; } });
            if (changed) window.OmniStore.set(BILLS_KEY, JSON.stringify(bills));
            updateMasterProfileLink('billId', 'fin_1', newId);
            return newId;
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        }
        if (type === 'baby' && key === 'baby_1') {
          const newId = 'baby_' + shortDev;
          try {
            const raw = window.OmniStore.get('baby_tracker_multi_v1');
            const bt = raw ? JSON.parse(raw) : null;
            if (bt && Array.isArray(bt.babies)) {
              const b = bt.babies.find(x => x && x.id === 'baby_1');
              if (b) {
                b.id = newId;
                b.updatedAt = Date.now();
                if (bt.activeBabyId === 'baby_1') bt.activeBabyId = newId;
                window.OmniStore.set('baby_tracker_multi_v1', JSON.stringify(bt));
                if (typeof window.setBabyTrackerState === 'function') window.setBabyTrackerState(bt);
                return newId;
              }
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        }
        return key;
      }

      function getDynamicItemsForRoom(room) {
        const code = room.roomCode;
        const sm = room.sharedModules || {};
        const owners = room.itemOwners || {};
        const myDevId = getDeviceId();
        const annotate = (item) => {
          const other = !item.on ? findOtherRoomUsingItem(code, item.type, item.key) : null;
          const own = owners[`${item.type}:${item.key}`] || null;
          item.lockedByRoom = other ? (other.roomName || other.name || '') : '';
          item.ownerName = (own && own.devId !== myDevId) ? (own.name || 'Otro') : '';
          item.ownedByOther = !!(own && own.devId && own.devId !== myDevId);
          return item;
        };
        const eventsFin = [];
        try {
          const bps = window.otSafeParseJSON(window.OmniStore.get('cal_bill_profiles_v1'), {});
          const bpList = (bps && Array.isArray(bps.profiles) && bps.profiles.length > 0)
            ? bps.profiles
            : [{ id: 'fin_1', name: 'Mis Finanzas', emoji: '💸' }];
          bpList.forEach(bp => {
            if (bp && bp.id) {
              const isOn = !!(sm.billProfiles && sm.billProfiles[bp.id]) || (bp.id === 'fin_1' && !!sm.bills);
              eventsFin.push({ type: 'bp', key: bp.id, label: `${bp.emoji || '💸'} ${bp.name || 'Finanzas'}`, on: isOn });
            }
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try {
          const sps = window.otSafeParseJSON(window.OmniStore.get('cal_shift_profiles_v1'), {});
          const spList = (sps && Array.isArray(sps.profiles) && sps.profiles.length > 0)
            ? sps.profiles
            : [{ id: 'sp_1', name: 'Mis Turnos', emoji: '🕒' }];
          spList.forEach(sp => {
            if (sp && sp.id) eventsFin.unshift({ type: 'sp', key: sp.id, label: `${sp.emoji || '🕒'} ${sp.name || 'Turnos'}`, on: !!(sm.shiftProfiles && sm.shiftProfiles[sp.id]) });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try {
          const vehs = window.otSafeParseJSON(window.OmniStore.get(VEHICLES_KEY), []);
          vehs.forEach(v => {
            if (v && v.id) eventsFin.push({ type: 'veh', key: v.id, label: `${v.vehicleType || '🚗'} ${v.name || v.plate || 'Vehículo'}`, on: !!(sm.vehicles && sm.vehicles[v.id]) });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }

        const famHealth = [];
        try {
          const bt = window.otSafeParseJSON(window.OmniStore.get('baby_tracker_multi_v1'), {});
          const leg = window.otSafeParseJSON(window.OmniStore.get('cal_baby_cloud_sync_v1'), {});
          const legCode = leg && leg.roomCode ? String(leg.roomCode).trim().toUpperCase() : '';
          (bt.babies || []).forEach((b, i) => {
            if (!b || !b.id) return;
            const explicit = sm.babies && Object.prototype.hasOwnProperty.call(sm.babies, b.id);
            const isOn = explicit ? !!sm.babies[b.id] : (legCode === code && b.cloudSyncEnabled !== false);
            const bName = (b.profile && b.profile.name && b.profile.name.trim()) || ((b.profile && b.profile.placeholderLabel) || ('Bebé ' + (i + 1)));
            famHealth.push({ type: 'baby', key: b.id, label: `👶 ${bName}`, on: isOn });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try {
          const pets = window.otSafeParseJSON(window.OmniStore.get(PETS_KEY), []);
          pets.forEach(p => {
            if (p && p.id) famHealth.push({ type: 'pet', key: p.id, label: `${p.emoji || '🐾'} ${p.name || 'Mascota'}`, on: !!(sm.pets && sm.pets[p.id]) });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try {
          const ps = window.otSafeParseJSON(window.OmniStore.get(PATIENTS_KEY), {});
          (ps.patients || []).forEach(p => {
            if (p && p.id) famHealth.push({ type: 'pat', key: p.id, label: `${p.emoji || '🧑'} ${p.name || 'Paciente'}`, on: !!(sm.patients && sm.patients[p.id]) });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }

        return { eventsFin: eventsFin.map(annotate), famHealth: famHealth.map(annotate) };
      }

      function countSharedInRoom(room) {
        const { eventsFin, famHealth } = getDynamicItemsForRoom(room);
        return eventsFin.filter(x => x.on).length + famHealth.filter(x => x.on).length;
      }

      function formatMembersNames(room) {
        const vals = Object.values(room.members || {});
        if (vals.length === 0) return room.userName || 'Tú';
        return vals.map(m => m.name || 'Usuario').join(', ');
      }

      window.copySharedRoomCode = function (code) {
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        if (typeof showToast === 'function') showToast('Código copiado', 'Listo para pegar y compartir por WhatsApp.', 'fa-copy', 'text-sky-400');
      };

      function genOneTimeInviteCode() { return window._otSyncHubHelpers.genOneTimeInviteCode(); }
      window.shareSharedRoomInvite = async function (roomName, code) {
        const roomCode = String(code || '').trim().toUpperCase();
        let shareCode = roomCode;
        let isOneTime = false;
        try {
          const oneTime = genOneTimeInviteCode();
          const invUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub_invites/${encodeURIComponent(oneTime)}.json`);
          const res = await (window.otFetchWithTimeout || fetch)(invUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              roomCode,
              roomName: String(roomName || 'Sala'),
              createdBy: getDeviceId(),
              creatorUid: (typeof window.otGetFirebaseAuthUid === 'function' ? window.otGetFirebaseAuthUid() : ''),
              createdAt: Date.now(),
              expiresAt: Date.now() + (48 * 60 * 60 * 1000),
              used: false
            })
          });
          if (res.ok) {
            shareCode = oneTime;
            isOneTime = true;
            try {
              const rList = loadRooms();
              const targetR = rList.find(x => x && x.roomCode === roomCode);
              if (targetR) {
                if (!Array.isArray(targetR.sentInvites)) targetR.sentInvites = [];
                targetR.sentInvites.push({ code: oneTime, expiresAt: Date.now() + (48 * 60 * 60 * 1000) });
                if (targetR.sentInvites.length > 30) targetR.sentInvites = targetR.sentInvites.slice(-30);
                saveRooms(rList);
              }
            } catch (_err) { if (typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
          }
        } catch (_err) {
          if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err);
        }
        if (!isOneTime && typeof showToast === 'function') {
          showToast('Sin conexión para código único', 'Se compartirá el código general de la sala.', 'fa-wifi', 'text-amber-400');
        }
        const inviteUrl = `https://vorax2009.github.io/mi-calendario/?join=${encodeURIComponent(shareCode)}`;
        const codeLabel = isOneTime ? `Código personal (1 uso · válido 48h): ${shareCode}` : `Código: ${shareCode}`;
        const msg = `Únete ya a mi sala "${roomName}" en OmniTask:\n${inviteUrl}\n${codeLabel}`;
        try {
          if (window.OmniTaskNative && typeof window.OmniTaskNative.shareText === 'function') {
            if (window.OmniTaskNative.shareText('Invitación OmniTask', msg)) return;
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try { if (navigator.share) { await navigator.share({ title: 'Invitación OmniTask', text: msg }); return; } } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        window.copySharedRoomCode(shareCode);
        try { window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener'); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
      };

      const SC_ACT_LAST_SEEN_KEY = 'omnitask_sc_act_last_seen_v1';
      const SC_ACT_IMP_ONLY_KEY = 'omnitask_sc_act_imp_only_v1';
      let scActiveTab = 'rooms';
      let scActivityCache = {};
      let scSelectedActRoom = null;

      function getActLastSeen() {
        try { return Number(window.OmniStore.get(SC_ACT_LAST_SEEN_KEY) || '0') || 0; } catch (_) { return 0; }
      }
      function setActLastSeen(ts) {
        try { window.OmniStore.set(SC_ACT_LAST_SEEN_KEY, String(ts || Date.now())); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
      }
      function isActImportantOnly() {
        try { return window.OmniStore.get(SC_ACT_IMP_ONLY_KEY) !== 'false'; } catch (_) { return true; }
      }

      const USER_AVATAR_KEY = 'omnitask_user_avatar_v1';
      let scShowMyAvatarPicker = false;
      let scShowCreateAvatarPicker = false;
      let scCreateRoomAvatarId = 'emoji';
      let scShowEditRoomAvatarPicker = false;
      function getRoomAvatarHtml(room, size = 20) {
        const avId = (room && room.roomAvatarId) ? room.roomAvatarId : 'emoji';
        if (avId && avId !== 'emoji' && window.getOmniTaskAvatarHtml) {
          return window.getOmniTaskAvatarHtml(avId, '🏠', size);
        }
        return '<span>🏠</span>';
      }
      window.toggleCreateRoomAvatarPicker = function () {
        scShowCreateAvatarPicker = !scShowCreateAvatarPicker;
        renderSyncCenter();
        if (scShowCreateAvatarPicker && window.renderOmniTaskAvatarPickerGrid) {
          const _cg = document.getElementById('ot-sc-create-room-avatar-grid'); if (_cg) _cg.dataset.otOpen = '1'; window.renderOmniTaskAvatarPickerGrid('ot-sc-create-room-avatar-grid', scCreateRoomAvatarId || 'emoji', 'selectCreateRoomAvatarId');
        }
      };
      window.selectCreateRoomAvatarId = function (aid) {
        scCreateRoomAvatarId = aid || 'emoji';
        scShowCreateAvatarPicker = false;
        renderSyncCenter();
      };
      window.toggleEditRoomAvatarPicker = function () {
        scShowEditRoomAvatarPicker = !scShowEditRoomAvatarPicker;
        renderSyncCenter();
        if (scShowEditRoomAvatarPicker && window.renderOmniTaskAvatarPickerGrid) {
          const rooms = loadRooms();
          const cur = rooms.find(r => r.roomCode === scSelectedCode);
          const _eg = document.getElementById('ot-sc-edit-room-avatar-grid'); if (_eg) _eg.dataset.otOpen = '1'; window.renderOmniTaskAvatarPickerGrid('ot-sc-edit-room-avatar-grid', (cur && cur.roomAvatarId) || 'emoji', 'selectEditRoomAvatarId');
        }
      };
      window.selectEditRoomAvatarId = async function (aid) {
        const val = aid || 'emoji';
        const rooms = loadRooms();
        const cur = rooms.find(r => r.roomCode === scSelectedCode);
        if (!cur) return;
        cur.roomAvatarId = val;
        saveRooms(rooms);
        scShowEditRoomAvatarPicker = false;
        renderSyncCenter();
        try {
          const rawUrl = `${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(cur.roomCode)}/roomAvatarId.json`;
          const url = typeof window.otFirebaseAuthedUrl === 'function' ? await window.otFirebaseAuthedUrl(rawUrl) : rawUrl;
          await (window.otFetchWithTimeout || fetch)(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(val) });
        } catch (_err) {
          if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err);
        }
        if (typeof showToast === 'function') showToast('Avatar de sala actualizado', 'Visible para todos los miembros.', 'fa-check', 'text-emerald-400');
      };
      function getSavedRoomAvatarId() {
        try {
          const v = window.OmniStore.get(USER_AVATAR_KEY);
          if (v && v !== 'emoji') return v;
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        return getActiveUserAvatarForSyncFallback();
      }
      function getActiveUserAvatarForSyncFallback() {
        try {
          const raw = window.OmniStore.get(PATIENTS_KEY);
          if (raw) {
            const p = JSON.parse(raw);
            const cur = (p && Array.isArray(p.patients)) ? (p.patients.find(x => x.id === p.activePatientId) || p.patients[0]) : null;
            if (cur && cur.avatarId && cur.avatarId !== 'emoji') return cur.avatarId;
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        return 'emoji';
      }
      function getActiveUserAvatarForSync() {
        return getSavedRoomAvatarId();
      }
      window.toggleSyncRoomAvatarPicker = function () {
        scShowMyAvatarPicker = !scShowMyAvatarPicker;
        renderSyncCenter();
        if (scShowMyAvatarPicker && window.renderOmniTaskAvatarPickerGrid) {
          const _mg = document.getElementById('ot-sc-my-avatar-grid'); if (_mg) _mg.dataset.otOpen = '1'; window.renderOmniTaskAvatarPickerGrid('ot-sc-my-avatar-grid', getSavedRoomAvatarId(), 'selectMySyncRoomAvatar');
        }
      };
      window.selectMySyncRoomAvatar = async function (aid) {
        const val = aid || 'emoji';
        try { window.OmniStore.set(USER_AVATAR_KEY, val); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        const myDev = getDeviceId();
        const rooms = loadRooms();
        for (const r of rooms) {
          if (r.members && r.members[myDev]) r.members[myDev].avatarId = val;
          try {
            const rawUrl = `${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(r.roomCode)}/members/${encodeURIComponent(myDev)}/avatarId.json`;
            const url = typeof window.otFirebaseAuthedUrl === 'function' ? await window.otFirebaseAuthedUrl(rawUrl) : rawUrl;
            await (window.otFetchWithTimeout || fetch)(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(val) });
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        }
        try { window.OmniStore.set(ROOMS_KEY, JSON.stringify(rooms)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        scShowMyAvatarPicker = false;
        renderSyncCenter();
        if (typeof showToast === 'function') showToast('Avatar actualizado', 'Visible para todos en la sala.', 'fa-check', 'text-emerald-400');
      };
      function getSyncItemAvatarHtml(it) {
        if (!it || !window.getOmniTaskAvatarHtml) return '';
        let avId = null;
        try {
          if (it.type === 'pat') {
            const p = window.otSafeParseJSON(window.OmniStore.get(PATIENTS_KEY), {});
            const hit = (p.patients || []).find(x => x && x.id === it.key);
            if (hit) avId = hit.avatarId;
          } else if (it.type === 'baby') {
            const bt = typeof getBabyTrackerDataSafe === 'function' ? getBabyTrackerDataSafe() : null;
            const hit = (bt && bt.babies || []).find(x => x && x.id === it.key);
            if (hit && hit.profile) avId = hit.profile.avatarId;
          } else if (it.type === 'pet') {
            const pets = window.otSafeParseJSON(window.OmniStore.get(PETS_KEY), []);
            const hit = (Array.isArray(pets) ? pets : []).find(x => x && x.id === it.key);
            if (hit) avId = hit.avatarId;
          } else if (it.type === 'sp') {
            const sp = window.otSafeParseJSON(window.OmniStore.get('cal_shift_profiles_v1'), {});
            const hit = (sp.profiles || []).find(x => x && x.id === it.key);
            if (hit) avId = hit.avatarId;
          } else if (it.type === 'bp') {
            const bp = window.otSafeParseJSON(window.OmniStore.get('cal_bill_profiles_v1'), {});
            const hit = (bp.profiles || []).find(x => x && x.id === it.key);
            if (hit) avId = hit.avatarId;
          } else if (it.type === 'veh') {
            const vehs = window.otSafeParseJSON(window.OmniStore.get(VEHICLES_KEY), []);
            const hit = (Array.isArray(vehs) ? vehs : []).find(x => x && x.id === it.key);
            if (hit) avId = hit.avatarId;
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        if (avId && avId !== 'emoji') {
          return window.getOmniTaskAvatarHtml(avId, '', 16) + ' ';
        }
        return '';
      }

      function updateActivityUnreadBadges() {
        const rooms = loadRooms();
        const myDev = getDeviceId();
        const lastSeen = getActLastSeen();
        const impOnly = isActImportantOnly();
        let unread = 0;
        rooms.forEach(r => {
          const items = scActivityCache[r.roomCode || r.code] || [];
          items.forEach(it => {
            if (it && it.ts > lastSeen && it.devId !== myDev) {
              if (!impOnly || it.important !== false) unread++;
            }
          });
        });
        const topB = document.getElementById('top-sync-activity-badge');
        const tabB = document.getElementById('ot-sc-tab-act-badge');
        const txt = unread > 9 ? '9+' : String(unread);
        if (topB) {
          topB.textContent = txt;
          topB.classList.toggle('hidden', unread <= 0);
        }
        if (tabB) {
          tabB.textContent = txt;
          tabB.classList.toggle('hidden', unread <= 0);
        }
      }

      window.fetchOmniTaskRoomActivity = async function () {
        const rooms = loadRooms();
        if (!rooms.length) { updateActivityUnreadBadges(); return; }
        for (const r of rooms) {
          try {
            const rawUrl = `${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(r.roomCode || r.code)}/activity.json`;
            const url = typeof window.otFirebaseAuthedUrl === 'function' ? await window.otFirebaseAuthedUrl(rawUrl) : rawUrl;
            const res = await (window.otFetchWithTimeout || fetch)(url);
            if (res.ok) {
              const data = await res.json();
              const arr = data && typeof data === 'object' ? Object.values(data).filter(Boolean) : [];
              arr.sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0));
              scActivityCache[r.roomCode || r.code] = arr.slice(0, 30);
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        }
        updateActivityUnreadBadges();
        if (scActiveTab === 'activity') renderSyncActivityTab();
      };

      window.logOmniTaskRoomActivity = async function (moduleLabel, actionText, noteText = '', important = true) {
        try {
          const rooms = loadRooms();
          if (!rooms.length) return { ok: false, error: 'No tienes una sala compartida activa.' };
          const myDev = getDeviceId();
          const who = (typeof getSavedAlias === 'function' ? getSavedAlias() : '') || 'Usuario';
          const avatarId = getActiveUserAvatarForSync();
          const ts = Date.now();
          const eid = `act_${ts}_${Math.random().toString(36).slice(2, 6)}`;
          const payload = { id: eid, devId: myDev, who, avatarId, module: moduleLabel, action: actionText, note: String(noteText || '').trim().slice(0, 140), ts, important: !!important };
          let sentCount = 0;
          let lastErr = '';
          for (const r of rooms) {
            const code = r.roomCode || r.code;
            if (!code) continue;
            const rawUrl = `${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(code)}/activity/${eid}.json`;
            const url = typeof window.otFirebaseAuthedUrl === 'function' ? await window.otFirebaseAuthedUrl(rawUrl) : rawUrl;
            const putRes = await (window.otFetchWithTimeout || fetch)(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            if (!putRes.ok) {
              lastErr = (putRes.status === 401 || putRes.status === 403) ? 'Sin permiso en la sala (HTTP ' + putRes.status + ')' : 'Error HTTP ' + putRes.status;
              continue;
            }
            const prev = (scActivityCache[code] || []).filter(it => it && it.id !== eid);
            scActivityCache[code] = [payload, ...prev].slice(0, 30);
            sentCount++;
          }
          if (sentCount === 0) return { ok: false, error: lastErr || 'No se pudo guardar en la nube.' };
          setActLastSeen(ts);
          updateActivityUnreadBadges();
          if (scActiveTab === 'activity') renderSyncActivityTab();
          return { ok: true, payload };
        } catch (err) {
          const msg = (err && err.message) ? String(err.message) : '';
          return { ok: false, error: msg && !/failed to fetch|network/i.test(msg) ? msg : 'Sin conexión a internet.' };
        }
      };

      window.sendSyncActivityNote = async function (presetText) {
        const inp = document.getElementById('ot-sc-act-note-inp');
        const txt = String(presetText || (inp ? inp.value : '') || '').trim();
        if (!txt) return;
        const btn = document.getElementById('ot-sc-act-send-btn');
        if (btn) { btn.disabled = true; btn.textContent = '...'; }
        const res = await window.logOmniTaskRoomActivity('💬 Nota de sala', 'Dejó un mensaje para la sala', txt, true);
        if (btn) { btn.disabled = false; btn.textContent = 'Enviar'; }
        if (res && res.ok) {
          const inpAfter = document.getElementById('ot-sc-act-note-inp');
          if (inpAfter && !presetText) inpAfter.value = '';
          if (typeof showToast === 'function') showToast('Nota enviada', 'Visible para tu sala compartida.', 'fa-check', 'text-emerald-400');
        } else {
          if (typeof showToast === 'function') showToast('No se pudo enviar', (res && res.error) || 'Revisa tu conexión e inténtalo de nuevo.', 'fa-triangle-exclamation', 'text-amber-400');
        }
      };

      window.clearSyncActivityRoom = async function (code) {
        try {
          const rawUrl = `${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(code)}/activity.json`;
          const url = typeof window.otFirebaseAuthedUrl === 'function' ? await window.otFirebaseAuthedUrl(rawUrl) : rawUrl;
          await (window.otFetchWithTimeout || fetch)(url, { method: 'DELETE' });
          scActivityCache[code] = [];
          renderSyncActivityTab();
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
      };

      window.toggleSyncActImpOnly = function (checked) {
        try { window.OmniStore.set(SC_ACT_IMP_ONLY_KEY, checked ? 'true' : 'false'); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        updateActivityUnreadBadges();
      };

      function renderSyncActivityTab() {
        const box = document.getElementById('ot-sc-activity-body');
        if (!box) return;
        const prevInp = document.getElementById('ot-sc-act-note-inp');
        const draftVal = prevInp ? prevInp.value : '';
        const wasFocused = prevInp && document.activeElement === prevInp;
        const rooms = loadRooms();
        if (!rooms.length) {
          box.innerHTML = '<div class="text-center py-6 text-xs text-slate-400">Únete o crea una sala en <strong>Mis Salas</strong> para ver la actividad y dejar notas.</div>';
          return;
        }
        if (!scSelectedActRoom || !rooms.some(r => (r.roomCode || r.code) === scSelectedActRoom)) scSelectedActRoom = rooms[0].roomCode || rooms[0].code;
        const items = scActivityCache[scSelectedActRoom] || [];
        const impOnly = isActImportantOnly();

        const roomOpts = rooms.length > 1
          ? `<select data-change="scSelectActRoom" data-pass="value" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100">${rooms.map(r => `<option value="${escapeHtml(r.roomCode || r.code)}" ${(r.roomCode || r.code) === scSelectedActRoom ? 'selected' : ''}>☁️ ${escapeHtml(r.roomName || r.name)}</option>`).join('')}</select>`
          : '';

        const feedHtml = items.length === 0
          ? '<div class="text-center py-5 text-xs text-slate-400 bg-slate-900/60 rounded-xl border border-slate-800">Sin movimientos recientes en esta sala.</div>'
          : items.map(it => {
              const av = (window.getOmniTaskAvatarHtml && it.avatarId) ? window.getOmniTaskAvatarHtml(it.avatarId, '🧑', 30) : '<span>🧑</span>';
              const dt = it.ts ? new Date(it.ts).toLocaleString('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
              return `
                <div class="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-start gap-2.5">
                  <div class="shrink-0 mt-0.5">${av}</div>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-xs font-extrabold text-white truncate">${escapeHtml(it.who || 'Usuario')} <span class="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 ml-1">${escapeHtml(it.module || '')}</span></span>
                      <span class="text-[11px] text-slate-400 shrink-0">${escapeHtml(dt)}</span>
                    </div>
                    <p class="text-[11px] text-slate-200 mt-0.5">${escapeHtml(it.action || '')}</p>
                    ${it.note ? `<div class="mt-1 text-[11px] bg-slate-950/80 border border-slate-800 rounded-lg px-2 py-1 text-amber-200">💬 "${escapeHtml(it.note)}"</div>` : ''}
                  </div>
                </div>
              `;
            }).join('');

        box.innerHTML = `
          ${roomOpts}
          <label class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer">
            <span class="text-[11px] font-semibold text-slate-200">Avisar solo notas y cambios importantes</span>
            <input type="checkbox" ${impOnly ? 'checked' : ''} data-change="toggleSyncActImpOnly" data-pass="checked" class="w-4 h-4 accent-emerald-500">
          </label>
          <div class="space-y-2">${feedHtml}</div>
          <div class="pt-2 border-t border-slate-800 space-y-2">
            <div class="flex flex-wrap gap-1.5">
              <button type="button" data-action="sendSyncActivityNote" data-arg="Listo ✓" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-emerald-300 border border-slate-700">Listo ✓</button>
              <button type="button" data-action="sendSyncActivityNote" data-arg="Voy en camino" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-sky-300 border border-slate-700">Voy en camino</button>
              <button type="button" data-action="sendSyncActivityNote" data-arg="Revisado 👍" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-amber-300 border border-slate-700">Revisado 👍</button>
            </div>
            <div class="flex gap-1.5">
              <input id="ot-sc-act-note-inp" type="text" maxlength="140" placeholder="Escribe una nota rápida para la sala..." class="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
              <button id="ot-sc-act-send-btn" type="button" data-action="sendSyncActivityNote" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shrink-0">Enviar</button>
            </div>
            ${items.length ? `<button type="button" data-action="clearSyncActivityRoom" data-arg="${escapeHtml(scSelectedActRoom)}" class="w-full py-1.5 rounded-lg bg-red-500/10 text-red-300 text-[11px] font-bold border border-red-500/20">Limpiar historial de esta sala</button>` : ''}
          </div>
        `;
        if (draftVal) {
          const newInp = document.getElementById('ot-sc-act-note-inp');
          if (newInp) {
            newInp.value = draftVal;
            if (wasFocused) try { newInp.focus(); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
          }
        }
      }

      window.scSelectActRoom = function (c) { scSelectedActRoom = c; renderSyncActivityTab(); };

      window.switchSyncCenterTab = function (tab) {
        scActiveTab = tab === 'activity' ? 'activity' : 'rooms';
        const bRooms = document.getElementById('ot-sc-body');
        const bAct = document.getElementById('ot-sc-activity-body');
        const tRooms = document.getElementById('ot-sc-tab-rooms');
        const tAct = document.getElementById('ot-sc-tab-activity');
        if (scActiveTab === 'activity') {
          if (bRooms) bRooms.classList.add('hidden');
          if (bAct) bAct.classList.remove('hidden');
          if (tRooms) tRooms.className = 'py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700 cursor-pointer';
          if (tAct) tAct.className = 'relative py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white shadow cursor-pointer';
          setActLastSeen(Date.now());
          updateActivityUnreadBadges();
          renderSyncActivityTab();
          window.fetchOmniTaskRoomActivity();
        } else {
          if (bAct) bAct.classList.add('hidden');
          if (bRooms) bRooms.classList.remove('hidden');
          if (tRooms) tRooms.className = 'py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white shadow cursor-pointer';
          if (tAct) tAct.className = 'relative py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700 cursor-pointer';
        }
      };

      window.openOmniTaskSyncCenter = async function () {
      if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('ot-sync-center-modal');
        if (typeof hasFullAccess === 'function' && !hasFullAccess()) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('cloud_sync');
          return;
        }
        scSelectedCode = null;
        scFormMode = null;
        const m = document.getElementById('ot-sync-center-modal');
        if (m) m.classList.remove('hidden');
        try { window.switchSyncCenterTab('rooms'); } catch (e) { console.error(e); }
        try { renderSyncCenter(); } catch (e) {
          console.error(e);
          const b = document.getElementById('ot-sc-body');
          if (b) b.innerHTML = '<div class="p-4 text-xs text-rose-300 text-center">No se pudo cargar una sala guardada. Intenta recargar o crear una nueva sala.</div>';
        }
        try { window.syncAllOmniTaskRoomsNow(false, true); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try { window.fetchOmniTaskRoomActivity(); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
      };

      window.handleOmniTaskJoinLink = function (rawCode) {
        const cleanCode = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
        if (!cleanCode) return;
        window._otPendingJoinCode = null;
        if (typeof hasFullAccess === 'function' && !hasFullAccess()) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('cloud_sync');
          return;
        }
        window.openOmniTaskSyncCenter();
        scSelectedCode = null;
        scFormMode = 'join';
        renderSyncCenter();
        setTimeout(() => {
          const codeInp = document.getElementById('ot-sc-inp-code');
          if (codeInp) codeInp.value = cleanCode;
          const userInp = document.getElementById('ot-sc-inp-user');
          if (userInp && !userInp.value.trim()) userInp.focus();
          else if (codeInp) codeInp.focus();
        }, 50);
        if (typeof showToast === 'function') showToast('Código listo', `Sala ${cleanCode} cargada. Pulsa Unirme.`, 'fa-cloud', 'text-sky-400');
      };

      // Check unread room activity and ?join= invite link on startup
      setTimeout(() => {
        if (typeof window.fetchOmniTaskRoomActivity === 'function') window.fetchOmniTaskRoomActivity();
        try {
          const params = new URLSearchParams(window.location.search || '');
          const joinFromUrl = params.get('join') || '';
          const pending = window._otPendingJoinCode || joinFromUrl;
          if (pending) {
            if (joinFromUrl && window.history && typeof window.history.replaceState === 'function') {
              params.delete('join');
              const qs = params.toString();
              window.history.replaceState({}, '', window.location.pathname + (qs ? '?' + qs : '') + (window.location.hash || ''));
            }
            window.handleOmniTaskJoinLink(pending);
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
      }, 950);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && typeof window.fetchOmniTaskRoomActivity === 'function') {
          window.fetchOmniTaskRoomActivity();
        }
      });

      window.closeOmniTaskSyncCenter = function () {
        const m = document.getElementById('ot-sync-center-modal');
        if (m) m.classList.add('hidden');
      };

      window.cleanupRoomExpiredInvites = async function (roomCode) {
        try {
          const rList = loadRooms();
          const room = rList.find(x => x && x.roomCode === roomCode);
          if (!room || room.role === 'guest' || !Array.isArray(room.sentInvites) || room.sentInvites.length === 0) return 0;
          const now = Date.now();
          const keep = [];
          let removed = 0;
          for (const item of room.sentInvites) {
            if (!item || !item.code) continue;
            if (item.expiresAt && now > Number(item.expiresAt)) {
              try {
                const delUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub_invites/${encodeURIComponent(item.code)}.json`);
                await (window.otFetchWithTimeout || fetch)(delUrl, { method: 'DELETE' });
                removed++;
              } catch (_err) { if (typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
            } else {
              keep.push(item);
            }
          }
          if (keep.length !== room.sentInvites.length) {
            room.sentInvites = keep;
            saveRooms(rList);
          }
          return removed;
        } catch (_err) {
          if (typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err);
          return 0;
        }
      };

      window.scSelectRoom = function (code) {
        scSelectedCode = code;
        scFormMode = null;
        scShowCreateAvatarPicker = false;
        scCreateRoomAvatarId = 'emoji';
        renderSyncCenter();
        setTimeout(() => { window.cleanupRoomExpiredInvites(code); }, 300);
      };
      window.scGoBack = function () { scSelectedCode = null; scFormMode = null; renderSyncCenter(); };
      window.scToggleFormMode = function (mode) {
        if ((mode === 'create' || mode === 'join') && typeof hasPaidOrTrialProAccess === 'function' && !hasPaidOrTrialProAccess() && loadRooms().length >= 1) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('multi_sync');
          return;
        }
        scFormMode = (scFormMode === mode ? null : mode);
        renderSyncCenter();
      };
      window.scToggleReveal = function (code) { scRevealed[code] = !scRevealed[code]; renderSyncCenter(); };

      window._otSyncHubRoomsCtx = {
        DEFAULT_FB_URL,
        countSharedInRoom,
        ensureUniqueShareableId,
        findOtherRoomUsingItem,
        formatMembersNames,
        genCode,
        getDeviceId,
        getDynamicItemsForRoom,
        getRoomAvatarHtml,
        getSavedAlias,
        getSavedRoomAvatarId,
        getSyncItemAvatarHtml,
        isItemActiveInRoom,
        loadRooms,
        purgeCloudOnlyProfilesForRoom,
        refreshAllSyncedProfileViews,
        saveAlias,
        saveRooms,
        scCreateRoomAvatarId,
        scLastHeartbeat,
        scLastPushedHash,
        scLastSectionHash,
        scRevealed,
        scShowCreateAvatarPicker,
        scShowEditRoomAvatarPicker,
        scShowMyAvatarPicker,
        get scFormMode() { return scFormMode; },
        set scFormMode(_v) { scFormMode = _v; },
        get scSelectedCode() { return scSelectedCode; },
        set scSelectedCode(_v) { scSelectedCode = _v; },
        get scShowCloudCreateForm() { return scShowCloudCreateForm; },
        set scShowCloudCreateForm(_v) { scShowCloudCreateForm = _v; }
      };
      function renderSyncCenter() { return window._otRenderSyncCenter ? window._otRenderSyncCenter() : undefined; }
      function handleSyncCenterClick(e) {
        const btn = e.target.closest('[data-sc-action]');
        if (!btn) return;
        const act = btn.dataset.scAction;
        if (act === 'select-room') window.scSelectRoom(btn.dataset.code);
        else if (act === 'go-back') window.scGoBack();
        else if (act === 'toggle-form') window.scToggleFormMode(btn.dataset.mode);
        else if (act === 'create-submit') window.scCreateRoomSubmit();
        else if (act === 'join-submit') window.scJoinRoomSubmit();
        else if (act === 'toggle-reveal') window.scToggleReveal(btn.dataset.code);
        else if (act === 'copy-code') window.copySharedRoomCode(btn.dataset.code);
        else if (act === 'share-invite') window.shareSharedRoomInvite(btn.dataset.name, btn.dataset.code);
        else if (act === 'sync-now') window.syncAllOmniTaskRoomsNow(true, true);
        else if (act === 'kick-member') window.scKickMember(btn.dataset.code, btn.dataset.devid, btn.dataset.name);
        else if (act === 'toggle-chip') window.scToggleChip(btn.dataset.code, btn.dataset.type, btn.dataset.key);
        else if (act === 'toggle-cloud-create') window.scToggleCloudCreateForm();
        else if (act === 'cloud-create-submit') window.scCreateCloudProfileSubmit(btn.dataset.code);
        else if (act === 'leave-delete') window.scLeaveOrDeleteRoom(btn.dataset.code, btn.dataset.name, btn.dataset.creator === 'true');
      }

      // ---- UNIFIED BIDIRECTIONAL MERGE (updatedAt + deletedIds) ----
      window._otSyncHubCtx = {
        BILLS_KEY, DEFAULT_FB_URL, HUB_DEL_KEY, PATIENTS_KEY, PETS_DEL_KEY, PETS_KEY, VEHICLES_KEY,
        ensureUniqueShareableId, getDeviceId, getSavedAlias, loadHubDeleted, loadRooms,
        pruneTombstoneMap, purgeCloudOnlyProfilesForRoom, refreshAllSyncedProfileViews, renderSyncCenter,
        saveRooms, scLastHeartbeat, scLastPushedHash, scLastSectionHash,
        get scDebounceTimer() { return scDebounceTimer; },
        set scDebounceTimer(v) { scDebounceTimer = v; },
        get scPendingResync() { return scPendingResync; },
        set scPendingResync(v) { scPendingResync = v; },
        get scSelectedCode() { return scSelectedCode; },
        set scSelectedCode(v) { scSelectedCode = v; },
        get scShowCloudCreateForm() { return scShowCloudCreateForm; },
        set scShowCloudCreateForm(v) { scShowCloudCreateForm = v; },
        get scSyncRunning() { return scSyncRunning; },
        set scSyncRunning(v) { scSyncRunning = v; }
      };

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') window.closeOmniTaskSyncCenter();
      });

      window.addEventListener('DOMContentLoaded', () => {
        const hdr = document.getElementById('ot-sc-header-title');
        const body = document.getElementById('ot-sc-body');
        if (hdr) hdr.addEventListener('click', handleSyncCenterClick);
        if (body) body.addEventListener('click', handleSyncCenterClick);
        setTimeout(() => {
          refreshAllLivePillsUI();
          window.syncAllOmniTaskRoomsNow(false, false);
          setInterval(() => { if (!document.hidden) window.syncAllOmniTaskRoomsNow(false, false); }, 20000);
        }, 2400);
      });
    })();
