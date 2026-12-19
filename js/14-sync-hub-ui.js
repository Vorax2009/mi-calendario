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
      let scDebounceTimer = null;
      const scLastPushedHash = {};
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
          const legacy = JSON.parse(window.OmniStore.get('cal_baby_cloud_sync_v1') || '{}');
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
          const d = JSON.parse(window.OmniStore.get(HUB_DEL_KEY) || '{}');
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
          const leg = JSON.parse(window.OmniStore.get('cal_baby_cloud_sync_v1') || '{}');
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
        const leg = (() => { try { return JSON.parse(window.OmniStore.get('cal_baby_cloud_sync_v1') || '{}'); } catch (_) { return {}; } })();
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
          const vList = JSON.parse(window.OmniStore.get(VEHICLES_KEY) || '[]');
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
          const vehs = JSON.parse(window.OmniStore.get(VEHICLES_KEY) || '[]');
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
          const bt = JSON.parse(window.OmniStore.get('baby_tracker_multi_v1') || '{}');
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
            const bills = JSON.parse(window.OmniStore.get(BILLS_KEY) || '[]');
            let changed = false;
            bills.forEach(b => { if (b && (!b.profileId || b.profileId === 'fin_1')) { b.profileId = newId; changed = true; } });
            if (changed) window.OmniStore.set(BILLS_KEY, JSON.stringify(bills));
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
          const bps = JSON.parse(window.OmniStore.get('cal_bill_profiles_v1') || '{}');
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
          const sps = JSON.parse(window.OmniStore.get('cal_shift_profiles_v1') || '{}');
          const spList = (sps && Array.isArray(sps.profiles) && sps.profiles.length > 0)
            ? sps.profiles
            : [{ id: 'sp_1', name: 'Mis Turnos', emoji: '🕒' }];
          spList.forEach(sp => {
            if (sp && sp.id) eventsFin.unshift({ type: 'sp', key: sp.id, label: `${sp.emoji || '🕒'} ${sp.name || 'Turnos'}`, on: !!(sm.shiftProfiles && sm.shiftProfiles[sp.id]) });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try {
          const vehs = JSON.parse(window.OmniStore.get(VEHICLES_KEY) || '[]');
          vehs.forEach(v => {
            if (v && v.id) eventsFin.push({ type: 'veh', key: v.id, label: `${v.vehicleType || '🚗'} ${v.name || v.plate || 'Vehículo'}`, on: !!(sm.vehicles && sm.vehicles[v.id]) });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }

        const famHealth = [];
        try {
          const bt = JSON.parse(window.OmniStore.get('baby_tracker_multi_v1') || '{}');
          const leg = JSON.parse(window.OmniStore.get('cal_baby_cloud_sync_v1') || '{}');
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
          const pets = JSON.parse(window.OmniStore.get(PETS_KEY) || '[]');
          pets.forEach(p => {
            if (p && p.id) famHealth.push({ type: 'pet', key: p.id, label: `${p.emoji || '🐾'} ${p.name || 'Mascota'}`, on: !!(sm.pets && sm.pets[p.id]) });
          });
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
        try {
          const ps = JSON.parse(window.OmniStore.get(PATIENTS_KEY) || '{}');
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
          window.renderOmniTaskAvatarPickerGrid('ot-sc-my-avatar-grid', getSavedRoomAvatarId(), 'selectMySyncRoomAvatar');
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
            const p = JSON.parse(window.OmniStore.get(PATIENTS_KEY) || '{}');
            const hit = (p.patients || []).find(x => x && x.id === it.key);
            if (hit) avId = hit.avatarId;
          } else if (it.type === 'baby') {
            const bt = typeof getBabyTrackerDataSafe === 'function' ? getBabyTrackerDataSafe() : null;
            const hit = (bt && bt.babies || []).find(x => x && x.id === it.key);
            if (hit && hit.profile) avId = hit.profile.avatarId;
          } else if (it.type === 'pet') {
            const pets = JSON.parse(window.OmniStore.get(PETS_KEY) || '[]');
            const hit = (Array.isArray(pets) ? pets : []).find(x => x && x.id === it.key);
            if (hit) avId = hit.avatarId;
          } else if (it.type === 'sp') {
            const sp = JSON.parse(window.OmniStore.get('cal_shift_profiles_v1') || '{}');
            const hit = (sp.profiles || []).find(x => x && x.id === it.key);
            if (hit) avId = hit.avatarId;
          } else if (it.type === 'bp') {
            const bp = JSON.parse(window.OmniStore.get('cal_bill_profiles_v1') || '{}');
            const hit = (bp.profiles || []).find(x => x && x.id === it.key);
            if (hit) avId = hit.avatarId;
          } else if (it.type === 'veh') {
            const vehs = JSON.parse(window.OmniStore.get(VEHICLES_KEY) || '[]');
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

      window.openOmniTaskSyncCenter = function () {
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
        rooms.push({
          id: 'room_' + Date.now(),
          name: rName,
          roomCode: code,
          dbUrl: DEFAULT_FB_URL,
          role: 'creator',
          creatorUid: (typeof window.otGetFirebaseAuthUid === 'function' ? window.otGetFirebaseAuthUid() : ''),
          hasSyncedOnce: false,
          isPendingInitialCreate: true,
          userName: uName,
          members: { [devId]: { name: uName, role: 'creator', lastSeen: Date.now() } },
          kickedMembers: {},
          manifestTimestamps: {},
          sharedModules: { bdays: false, notes: false, turns: false, bills: false, vehicles: {}, babies: {}, pets: {}, patients: {}, shiftProfiles: {}, billProfiles: {} }
        });
        saveRooms(rooms);
        scSelectedCode = code;
        scFormMode = null;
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
              roomCode: code,
              dbUrl: DEFAULT_FB_URL,
              role: 'guest',
              hasSyncedOnce: true,
              joinedAt: Date.now(),
              userName: uName,
              members: { [devId]: { name: uName, role: 'guest', lastSeen: Date.now() } },
              kickedMembers: {},
              manifestTimestamps: {},
              sharedModules: { bdays: false, notes: false, turns: false, bills: false, vehicles: {}, babies: {}, pets: {}, patients: {}, shiftProfiles: {}, billProfiles: {} }
            };
            rooms.push(existing);
          } else {
            existing.userName = uName;
            existing.joinedAt = Date.now();
            existing.members[devId] = { name: uName, role: existing.role || 'guest', lastSeen: Date.now() };
          }
          saveRooms(rooms);
          scSelectedCode = code;
          scFormMode = null;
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
              showToast('Ya compartido en otra sala', `Desactívalo primero en "${other.roomName || r.name}" para moverlo aquí.`, 'fa-lock', 'text-amber-400');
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
        window.scheduleHubSyncDebounced();
      };

      window.scKickMember = function (roomCode, targetDevId, targetName) {
        const rooms = loadRooms();
        const room = rooms.find(r => r.roomCode === roomCode);
        if (!room || room.role !== 'creator' || targetDevId === getDeviceId()) return;
        const doKick = async () => {
          delete room.members[targetDevId];
          if (!room.kickedMembers || typeof room.kickedMembers !== 'object') room.kickedMembers = {};
          room.kickedMembers[targetDevId] = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
          saveRooms(rooms);
          try {
            const kDelUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(roomCode)}/members/${encodeURIComponent(targetDevId)}.json`);
            const kPutUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(roomCode)}/kickedMembers/${encodeURIComponent(targetDevId)}.json`);
            await (window.otFetchWithTimeout || fetch)(kDelUrl, { method: 'DELETE' });
            await (window.otFetchWithTimeout || fetch)(kPutUrl, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(room.kickedMembers[targetDevId])
            });
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
          renderSyncCenter();
          if (typeof showToast === 'function') showToast('Participante quitado', `${targetName} fue removido de la sala.`, 'fa-user-minus', 'text-amber-400');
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
          saveRooms(remaining);
          try {
            if (isCreator) {
              const delRoomUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(code)}.json`);
              await (window.otFetchWithTimeout || fetch)(delRoomUrl, { method: 'DELETE' });
            } else {
              const delMemUrl = await window.otFirebaseAuthedUrl(`${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(code)}/members/${encodeURIComponent(devId)}.json`);
              await (window.otFetchWithTimeout || fetch)(delMemUrl, { method: 'DELETE' });
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
          try {
            const leg = JSON.parse(window.OmniStore.get('cal_baby_cloud_sync_v1') || '{}');
            if (leg && String(leg.roomCode || '').toUpperCase() === code) {
              window.OmniStore.remove('cal_baby_cloud_sync_v1');
              if (typeof window.applyBabySyncConfigFromUnifiedPicker === 'function') window.applyBabySyncConfigFromUnifiedPicker(null, '');
            }
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
          scSelectedCode = null;
          renderSyncCenter();
          if (typeof showToast === 'function') showToast(isCreator ? 'Sala eliminada' : 'Saliste de la sala', `"${name}" desconectada.`, 'fa-link-slash', 'text-amber-400');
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

        if (!scSelectedCode) {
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
                        <span class="text-xs font-black truncate">🏠 ${escapeHtml(r.roomName || r.name)}</span>
                        ${roleBadge}
                      </div>
                      <div class="text-[11px] text-slate-400 truncate">👥 ${escapeHtml(formatMembersNames(r))}</div>
                      <div class="text-[11px] font-bold text-emerald-400">${cnt} ${cnt === 1 ? 'menú/perfil compartido' : 'menús/perfiles compartidos'}${r.lastSyncStr ? ' · ' + escapeHtml(r.lastSyncStr) : ''}</div>
                    </div>
                    <span class="text-slate-400 text-base font-black shrink-0">›</span>
                  </button>`;
              }).join('');

          let formHtml = '';
          if (scFormMode === 'create') {
            formHtml = `
              <div class="p-3 rounded-xl bg-slate-900/90 border border-emerald-500/35 space-y-2">
                <div class="text-[11px] font-extrabold text-emerald-300">✨ Crear nueva sala</div>
                <input id="ot-sc-inp-room" type="text" placeholder="Nombre de la sala (ej. Casa, Abuela)" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
                <input id="ot-sc-inp-user" type="text" value="${escapeHtml(savedAlias)}" placeholder="Tu nombre en la sala (ej. Papá, Nico)" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
                <button type="button" data-sc-action="create-submit" class="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black active:scale-95">Crear Sala</button>
              </div>`;
          } else if (scFormMode === 'join') {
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

        const room = rooms.find(r => r.roomCode === scSelectedCode);
        if (!room) { window.scGoBack(); return; }
        const isCreator = room.role !== 'guest';
        const roleBadge = isCreator
          ? '<span class="ot-sc-role-creator">👑 Creador</span>'
          : '<span class="ot-sc-role-guest">🤝 Invitado</span>';
        hdr.innerHTML = `
          <button type="button" data-sc-action="go-back" class="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs font-black">←</button>
          <span class="truncate">🏠 ${escapeHtml(room.name)}</span>
          ${roleBadge}`;

        const isRev = !!scRevealed[room.roomCode];
        const memberEntries = Object.entries(room.members || {});
        const { eventsFin, famHealth } = getDynamicItemsForRoom(room);

        body.innerHTML = `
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
            ${scShowMyAvatarPicker ? `<div class="p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 space-y-1.5"><div class="text-[11px] font-bold text-slate-300">Elige tu avatar para esta sala:</div><div id="ot-sc-my-avatar-grid" class="grid grid-cols-5 gap-1.5 max-h-36 overflow-y-auto pr-0.5"></div></div>` : ''}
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

          <button type="button" data-sc-action="sync-now" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow active:scale-95 flex items-center justify-center gap-2">
            <span>☁️</span><span>${room.lastSyncOk ? 'Sincronizar sala ahora' : 'Conectar y sincronizar sala'}</span>
          </button>

          <button type="button" data-sc-action="leave-delete" data-code="${escapeHtml(room.roomCode)}" data-name="${escapeHtml(room.name)}" data-creator="${isCreator ? 'true' : 'false'}" class="w-full pt-1 text-[11px] font-bold text-rose-400 hover:text-rose-300 text-center">
            ${isCreator ? '🗑 Eliminar esta sala de la nube' : 'Salir de esta sala'}
          </button>`;
      }

      // Event delegation for Sync Center (zero inline XSS)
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
        else if (act === 'leave-delete') window.scLeaveOrDeleteRoom(btn.dataset.code, btn.dataset.name, btn.dataset.creator === 'true');
      }

      // ---- UNIFIED BIDIRECTIONAL MERGE (updatedAt + deletedIds) ----
      function isValidSyncId(id) { return window._otSyncHubHelpers.isValidSyncId(id); }
      function mergeByIdWithTimestamp(localArr, remoteArr, deletedMap) { return window._otSyncHubHelpers.mergeByIdWithTimestamp(localArr, remoteArr, deletedMap); }
      async function syncSingleHubRoom(room, forcePush, retryDepth) {
        const rawUrl = `${DEFAULT_FB_URL}/omnitask_hub/${encodeURIComponent(room.roomCode)}.json`;
        const url = typeof window.otFirebaseAuthedUrl === 'function' ? await window.otFirebaseAuthedUrl(rawUrl) : rawUrl;
        const devId = getDeviceId();
        try {
          const res = await (window.otFetchWithTimeout || fetch)(url, {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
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
          const btInit = JSON.parse(window.OmniStore.get('baby_tracker_multi_v1') || '{"babies":[],"deletedIds":{}}');
          const spInit = JSON.parse(window.OmniStore.get('cal_shift_profiles_v1') || '{"profiles":[],"deletedIds":{}}');
          const bpInit = JSON.parse(window.OmniStore.get('cal_bill_profiles_v1') || '{"profiles":[],"deletedIds":{}}');
          const localShiftDel = typeof getPrunedDeletedShiftIds === 'function' ? getPrunedDeletedShiftIds() : {};

          const mergedDel = {
            bills: pruneTombstoneMap(Object.assign({}, localHubDel.bills || {}, (remote && remote.deletedIds && remote.deletedIds.bills) || {}), nowMs),
            vehicles: pruneTombstoneMap(Object.assign({}, localHubDel.vehicles || {}, (remote && remote.deletedIds && remote.deletedIds.vehicles) || {}), nowMs),
            medications: pruneTombstoneMap(Object.assign({}, localHubDel.medications || {}, (remote && remote.deletedIds && remote.deletedIds.medications) || {}), nowMs),
            healthControls: pruneTombstoneMap(Object.assign({}, localHubDel.healthControls || {}, (remote && remote.deletedIds && remote.deletedIds.healthControls) || {}), nowMs),
            pets: pruneTombstoneMap(Object.assign({}, JSON.parse(window.OmniStore.get(PETS_DEL_KEY) || '{}'), (remote && remote.deletedIds && remote.deletedIds.pets) || {}), nowMs),
            patients: pruneTombstoneMap(Object.assign({}, (JSON.parse(window.OmniStore.get(PATIENTS_KEY) || '{}').deletedIds || {}), (remote && remote.deletedIds && remote.deletedIds.patients) || {}), nowMs),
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

            // 1. Bill Profiles + Bills
            if (Array.isArray(remote.billProfiles) && remote.billProfiles.length > 0) {
              const prevBpRaw = window.OmniStore.get('cal_bill_profiles_v1') || '{"activeProfileId":"","profiles":[],"deletedIds":{}}';
              const bps = JSON.parse(prevBpRaw);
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
              const merged = mergeByIdWithTimestamp(JSON.parse(prevRaw), scopedRemote, mergedDel.bills);
              const nextRaw = JSON.stringify(merged);
              if (nextRaw !== prevRaw) {
                window.OmniStore.set(BILLS_KEY, nextRaw);
                if (typeof window.renderBillsView === 'function') window.renderBillsView();
              }
            }
            // 2. Vehicles
            if (Array.isArray(remote.vehicles) && remote.vehicles.length > 0) {
              const prevRaw = window.OmniStore.get(VEHICLES_KEY) || '[]';
              const merged = mergeByIdWithTimestamp(JSON.parse(prevRaw), remote.vehicles, mergedDel.vehicles);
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
              const merged = mergeByIdWithTimestamp(JSON.parse(prevRaw), remote.pets, mergedDel.pets);
              remote.pets.forEach(rp => { if (rp && rp.id && !mergedDel.pets[rp.id]) { const ts = Number(rMTs['pet:' + rp.id] || 0); if (ts >= Number(lMTs['pet:' + rp.id] || 0)) room.sharedModules.pets[rp.id] = true; } });
              const nextRaw = JSON.stringify(merged);
              if (nextRaw !== prevRaw) {
                window.OmniStore.set(PETS_KEY, nextRaw);
                if (typeof window.renderPetsView === 'function') window.renderPetsView();
              }
            }
            // 4. Health Patients + Meds + Controls + MedLogs (with real tombstones!)
            if (Array.isArray(remote.patients) && remote.patients.length > 0) {
              const patIdsPullSet = new Set(Object.keys(room.sharedModules.patients || {}).filter(k => room.sharedModules.patients[k]));
              let healthChanged = false;
              const prevPatRaw = window.OmniStore.get(PATIENTS_KEY) || '{"activePatientId":"","patients":[],"deletedIds":{}}';
              const ps = JSON.parse(prevPatRaw);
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
                const lTsMap = JSON.parse(window.OmniStore.get('cal_medlog_ts_v1') || '{}');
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
              const bt = JSON.parse(prevBtRaw);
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
              const prevSpRaw = window.OmniStore.get('cal_shift_profiles_v1') || '{"activeProfileId":"","profiles":[],"deletedIds":{}}';
              const sps = JSON.parse(prevSpRaw);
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
          const corePayload = {
            app: 'OmniTask_HubSync_v2',
            roomCode: room.roomCode,
            roomName: room.name,
            sharedManifest: room.sharedModules,
            manifestTimestamps: room.manifestTimestamps || {},
            itemOwners: room.itemOwners || {},
            kickedMembers: room.kickedMembers || {},
            deletedIds: mergedDel
          };
          const bpIdsPush = new Set(Object.keys(room.sharedModules.billProfiles || {}).filter(k => room.sharedModules.billProfiles[k]));
          if (bpIdsPush.size > 0 || room.sharedModules.bills) {
            try {
              const bps = JSON.parse(window.OmniStore.get('cal_bill_profiles_v1') || '{"profiles":[{"id":"fin_1","name":"Mis Finanzas","emoji":"💸"}]}');
              if (bpIdsPush.size > 0) corePayload.billProfiles = (bps.profiles || []).filter(bp => bp && bpIdsPush.has(bp.id));
            } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); }
            const allBillsPush = JSON.parse(window.OmniStore.get(BILLS_KEY) || '[]');
            corePayload.bills = allBillsPush.filter(b => b && b.shared !== false && (bpIdsPush.size === 0 || bpIdsPush.has(b.profileId || 'fin_1')));
          }
          const vIds = new Set(Object.keys(room.sharedModules.vehicles || {}).filter(k => room.sharedModules.vehicles[k]));
          if (vIds.size > 0) corePayload.vehicles = JSON.parse(window.OmniStore.get(VEHICLES_KEY) || '[]').filter(v => v && vIds.has(v.id));

          const pIds = new Set(Object.keys(room.sharedModules.pets || {}).filter(k => room.sharedModules.pets[k]));
          if (pIds.size > 0) corePayload.pets = JSON.parse(window.OmniStore.get(PETS_KEY) || '[]').filter(p => p && pIds.has(p.id));

          const patIds = new Set(Object.keys(room.sharedModules.patients || {}).filter(k => room.sharedModules.patients[k]));
          if (patIds.size > 0) {
            const ps = JSON.parse(window.OmniStore.get(PATIENTS_KEY) || '{"patients":[]}');
            corePayload.patients = (ps.patients || []).filter(p => p && patIds.has(p.id));
            const sharedMeds = (Array.isArray(medications) ? medications : []).filter(m => m && patIds.has(m.patientId || 'pat_1'));
            corePayload.medications = sharedMeds;
            corePayload.healthControls = (Array.isArray(healthControls) ? healthControls : []).filter(c => c && patIds.has(c.patientId || 'pat_1'));
            const sharedMedIdSet = new Set(sharedMeds.map(m => m.id));
            const outLogs = {};
            const outLogTs = {};
            const lTsPush = JSON.parse(window.OmniStore.get('cal_medlog_ts_v1') || '{}');
            if (typeof medLogs === 'object' && medLogs) {
              Object.keys(medLogs).forEach(lk => {
                const parts = String(lk).split('_');
                const mId = parts.length >= 3 ? parts.slice(1, -1).join('_') : '';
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
            const bt = JSON.parse(window.OmniStore.get('baby_tracker_multi_v1') || '{"babies":[]}');
            corePayload.babies = (bt.babies || []).filter(b => b && bIds.has(b.id));
          }

          const spIdsPush = new Set(Object.keys(room.sharedModules.shiftProfiles || {}).filter(k => room.sharedModules.shiftProfiles[k]));
          if (spIdsPush.size > 0) {
            try {
              const sps = JSON.parse(window.OmniStore.get('cal_shift_profiles_v1') || '{"profiles":[{"id":"sp_1","name":"Mis Turnos","emoji":"🕒"}]}');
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

          const coreHash = JSON.stringify(corePayload);
          const hbDue = (nowMs - (scLastHeartbeat[room.roomCode] || 0)) > 120000;
          const needsPut = !!forcePush || (coreHash !== scLastPushedHash[room.roomCode]) || hbDue || !remote;

          if (needsPut) {
            room.members[devId] = { name: room.userName || getSavedAlias() || 'Usuario', role: room.role || 'creator', lastSeen: nowMs };
            const fullPayload = Object.assign({
              updatedAt: nowMs,
              updatedBy: room.userName || getSavedAlias() || 'Usuario',
              members: room.members
            }, corePayload);
            const putRes = await (window.otFetchWithTimeout || fetch)(url, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(fullPayload)
            });
            if (!putRes.ok) {
              room.lastSyncOk = false;
              if (putRes.status === 401) { try { window.OmniStore.remove('omnitask_fb_auth_v1'); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('14-sync-hub-ui.js', _err); } }
              return { ok: false, status: putRes.status };
            }
            scLastPushedHash[room.roomCode] = coreHash;
            scLastHeartbeat[room.roomCode] = nowMs;
            room.hasSyncedOnce = true;
            room.isPendingInitialCreate = false;
          }

          const now = new Date();
          room.lastSyncOk = true;
          room.lastSyncStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          return { ok: true };
        } catch (_) {
          room.lastSyncOk = false;
          return { ok: false };
        }
      }

      window.syncAllOmniTaskRoomsNow = async function (manualFeedback, forcePush) {
        if (scSyncRunning) return;
        if (typeof hasFullAccess === 'function' && !hasFullAccess()) return;
        let rooms = loadRooms();
        if (rooms.length === 0) return;
        if (typeof hasPaidOrTrialProAccess === 'function' && !hasPaidOrTrialProAccess() && rooms.length > 1) {
          rooms = rooms.slice(0, 1);
        }
        scSyncRunning = true;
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
              if (scSelectedCode === x.code) scSelectedCode = null;
              try {
                const leg = JSON.parse(window.OmniStore.get('cal_baby_cloud_sync_v1') || '{}');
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
          scSyncRunning = false;
        }
      };

      window.scheduleHubSyncDebounced = function () {
        clearTimeout(scDebounceTimer);
        scDebounceTimer = setTimeout(() => { window.syncAllOmniTaskRoomsNow(false, true); }, 850);
      };
      window.triggerAllRoomsSync = window.scheduleHubSyncDebounced;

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
