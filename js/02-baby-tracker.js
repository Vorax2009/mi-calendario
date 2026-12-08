(function() {
      const BT_STORAGE_KEY = 'baby_tracker_multi_v1';

      function createEmptyBabyRecord(id, indexNum) {
        return {
          id: id || generateId('baby'),
          sleepTimer: {
            running: false,
            startTime: null,
            type: 'Siesta'
          },
          profile: {
            name: '',
            placeholderLabel: 'Bebé ' + (indexNum || 1),
            avatar: '👶🎀',
            birthDate: '',
            moonSign: '',
            bloodType: '',
            pediatrician: '',
            allergies: ''
          },
          health: {
            weightKg: null,
            heightCm: null,
            headCm: null,
            temperatureC: null,
            vaccines: [
              { id: 'v1', name: 'BCG (Tuberculosis)', age: 'RN', done: false, date: '', location: '', notes: '' },
              { id: 'v2', name: 'Hepatitis B (Recién nacido)', age: 'RN', done: false, date: '', location: '', notes: '' },
              { id: 'v_vrs', name: 'Inmunización VRS (Nirsevimab)', age: 'RN / Lactante', done: false, date: '', location: '', notes: '' },
              { id: 'v3', name: 'Hexavalente 1ª Dosis', age: '2 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v4', name: 'Neumocócica Conjugada 1ª (PCV)', age: '2 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v5', name: 'Meningocócica Serogrupo B 1ª (Bexsero)', age: '2 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v6', name: 'Hexavalente 2ª Dosis', age: '4 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v7', name: 'Neumocócica Conjugada 2ª (PCV)', age: '4 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v8', name: 'Meningocócica Serogrupo B 2ª (Bexsero)', age: '4 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v9', name: 'Hexavalente 3ª Dosis', age: '6 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v_flu', name: 'Influenza (Campaña anual MINSAL)', age: '6 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v10', name: 'Tres Vírica (SRP) 1ª Dosis', age: '12 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v11', name: 'Meningocócica Conjugada Tetravalente (ACWY)', age: '12 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v12', name: 'Neumocócica Conjugada Refuerzo (PCV)', age: '12 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v13', name: 'Hexavalente Refuerzo', age: '18 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v14', name: 'Hepatitis A (Dosis única)', age: '18 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v15', name: 'Varicela 1ª Dosis', age: '18 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v16', name: 'Meningocócica Serogrupo B Refuerzo (Bexsero)', age: '18 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v17', name: 'Tres Vírica (SRP) 2ª Dosis', age: '36 meses', done: false, date: '', location: '', notes: '' },
              { id: 'v18', name: 'Varicela 2ª Dosis', age: '36 meses', done: false, date: '', location: '', notes: '' }
            ],
            logs: [],
            medicalControls: [],
            medications: [],
            medLogs: {}
          },
          feeding: {
            milkGoalMl: 600,
            waterGoalMl: 400,
            mealsGoal: 4,
            entries: [],
            milkPickups: [],
            formulaCans: [],
            milkStockAdjustment: 0
          },
          development: {
            milestones: [
              { id: 'm1', title: 'Primer diente', category: 'Crecimiento Físico', done: false },
              { id: 'm2', title: 'Primeras palabras', category: 'Lenguaje', done: false },
              { id: 'm3', title: 'Camina sin apoyo', category: 'Motricidad Gruesa', done: false },
              { id: 'm4', title: 'Estimulación diaria', category: 'Rutina Cognitiva', done: false }
            ]
          },
          sleep: {
            entries: []
          },
          diapers: {
            entries: [],
            purchases: [],
            stockAdjustment: 0
          },
          growth: []
        };
      }

      function createDefaultStore() {
        const firstBaby = createEmptyBabyRecord('baby_1', 1);
        return {
          activeTab: 'cuidados',
          growthChartMetric: 'all',
          activeBabyId: firstBaby.id,
          babies: [firstBaby]
        };
      }

      function ensureEntryDate(item) {
        if (!item || typeof item !== 'object') return getTodayDateKey();
        if (typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
          return item.date;
        }
        if (typeof item.id === 'string' && item.id.includes('_')) {
          const parts = item.id.split('_');
          for (let i = 0; i < parts.length; i++) {
            const ts = parseInt(parts[i], 10);
            if (Number.isFinite(ts) && ts > 1600000000000 && ts < 2500000000000) {
              const d = new Date(ts);
              return formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
            }
          }
        }
        const fallbackTs = Number(item.createdAt || item.updatedAt || 0);
        if (Number.isFinite(fallbackTs) && fallbackTs > 1600000000000 && fallbackTs < 2500000000000) {
          const d = new Date(fallbackTs);
          return formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
        }
        return getTodayDateKey();
      }

      function getTodayDateKey() {
        const now = new Date();
        return formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
      }

      let btStore = loadBtStore();
      let btGrowthChart = null;
      let btSleepInterval = null;

      // Estado de navegación temporal y subfiltros
      let btSelectedDateKey = getTodayDateKey();
      let btCuidadosFilter = 'all'; // 'all', 'feeding', 'diapers', 'sleep', 'history'

      const BT_DELETED_TTL_DAYS_DEFAULT = 90;
      const BT_DELETED_MAX_ENTRIES = 500;

      function pruneBtDeletedIds(rawMap, maxAgeDays = BT_DELETED_TTL_DAYS_DEFAULT, maxEntries = BT_DELETED_MAX_ENTRIES) {
        if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return {};
        const now = Date.now();
        const cutoffTs = now - (maxAgeDays * 24 * 60 * 60 * 1000);
        const validPairs = [];
        Object.keys(rawMap).forEach(k => {
          if (!k) return;
          const ts = Number(rawMap[k]) || 0;
          if (ts >= cutoffTs && ts <= now + 86400000) {
            validPairs.push([k, ts]);
          }
        });
        validPairs.sort((a, b) => b[1] - a[1]);
        const pruned = {};
        const limit = Math.min(validPairs.length, maxEntries);
        for (let i = 0; i < limit; i++) {
          pruned[validPairs[i][0]] = validPairs[i][1];
        }
        return pruned;
      }

      function normalizeStore(parsed) {
        if (!parsed || typeof parsed !== 'object') return createDefaultStore();
        if (!Array.isArray(parsed.babies) && parsed.profile) {
          const migratedBaby = Object.assign(createEmptyBabyRecord('baby_1', 1), parsed);
          return {
            activeTab: mapLegacyTabName(parsed.activeTab || 'cuidados'),
            growthChartMetric: parsed.growthChartMetric || 'all',
            activeBabyId: migratedBaby.id,
            babies: [migratedBaby]
          };
        }
        if (!Array.isArray(parsed.babies) || parsed.babies.length === 0) {
          return createDefaultStore();
        }
        const babies = parsed.babies.map((b, idx) => {
          const base = createEmptyBabyRecord(b && b.id ? b.id : ('baby_' + (idx + 1)), idx + 1);
          const rawHealth = (b && b.health) || {};
          const healthData = Object.assign({}, base.health, rawHealth);
          healthData.medicalControls = Array.isArray(rawHealth.medicalControls) ? rawHealth.medicalControls : [];
          healthData.medications = Array.isArray(rawHealth.medications)
            ? rawHealth.medications.filter(m => m && typeof m.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.startDate))
            : [];
          healthData.medLogs = rawHealth.medLogs && typeof rawHealth.medLogs === 'object' && !Array.isArray(rawHealth.medLogs) ? rawHealth.medLogs : {};

          // Asegurar esquema oficial PNI Chile (reemplazando Rotavirus heredado por Meningocócica B y manteniendo personalizadas)
          if (Array.isArray(rawHealth.vaccines)) {
            const mergedVaccines = base.health.vaccines.map(baseVax => {
              const userVax = rawHealth.vaccines.find(x => x && (x.id === baseVax.id || x.name === baseVax.name));
              if (userVax) {
                const isLegacyRotavirus = /rotavirus/i.test(String(userVax.name || ''));
                if (isLegacyRotavirus) {
                  return { ...baseVax };
                }
                return {
                  ...userVax,
                  id: baseVax.id,
                  name: baseVax.name,
                  age: baseVax.age,
                  done: !!userVax.done,
                  date: userVax.date || '',
                  location: userVax.location || '',
                  notes: userVax.notes || ''
                };
              }
              return baseVax;
            });
            rawHealth.vaccines.forEach(userVax => {
              if (!userVax || !userVax.id) return;
              const isLegacyRotavirus = /rotavirus/i.test(String(userVax.name || '')) && !String(userVax.id).startsWith('v_custom_');
              if (isLegacyRotavirus) return;
              if (!mergedVaccines.some(v => v.id === userVax.id || v.name === userVax.name)) {
                mergedVaccines.push({
                  id: userVax.id,
                  name: userVax.name || 'Vacuna',
                  age: userVax.age || 'Complementaria',
                  done: !!userVax.done,
                  date: userVax.date || '',
                  location: userVax.location || '',
                  notes: userVax.notes || ''
                });
              }
            });
            healthData.vaccines = mergedVaccines;
          }

          const sanitizeListWithDate = (list) => {
            if (!Array.isArray(list)) return [];
            return list.map(item => {
              if (!item || typeof item !== 'object') return item;
              if (!item.date) item.date = ensureEntryDate(item);
              return item;
            });
          };

          const rawFeeding = (b && b.feeding) || {};
          const feedingData = Object.assign({}, base.feeding, rawFeeding);
          feedingData.entries = sanitizeListWithDate(feedingData.entries);
          feedingData.milkPickups = sanitizeListWithDate(feedingData.milkPickups);
          feedingData.formulaCans = Array.isArray(rawFeeding.formulaCans)
            ? rawFeeding.formulaCans.filter(c => c && typeof c === 'object')
            : [];

          const rawDiapers = (b && b.diapers) || {};
          const diapersData = Object.assign({}, base.diapers, rawDiapers);
          diapersData.entries = sanitizeListWithDate(diapersData.entries);
          diapersData.purchases = sanitizeListWithDate(diapersData.purchases);
          diapersData.stockAdjustment = Number(rawDiapers.stockAdjustment) || 0;

          const rawSleep = (b && b.sleep) || {};
          const sleepData = Object.assign({}, base.sleep, rawSleep);
          sleepData.entries = sanitizeListWithDate(sleepData.entries);

          healthData.logs = sanitizeListWithDate(healthData.logs);
          const growthData = sanitizeListWithDate(Array.isArray(b && b.growth) ? b.growth : base.growth);

          return Object.assign({}, base, b, {
            growth: growthData,
            profile: Object.assign({}, base.profile, (b && b.profile) || {}),
            health: healthData,
            feeding: feedingData,
            development: Object.assign({}, base.development, (b && b.development) || {}),
            sleep: sleepData,
            diapers: diapersData,
            sleepTimer: Object.assign({}, base.sleepTimer, (b && b.sleepTimer) || {})
          });
        });

        const activeId = babies.some(b => b.id === parsed.activeBabyId) ? parsed.activeBabyId : babies[0].id;
        const deletedIds = pruneBtDeletedIds(parsed.deletedIds, 90, 500);
        return {
          activeTab: mapLegacyTabName(parsed.activeTab || 'cuidados'),
          growthChartMetric: parsed.growthChartMetric || 'all',
          activeBabyId: activeId,
          lastUpdatedAt: Number(parsed.lastUpdatedAt) || 0,
          deletedIds,
          babies
        };
      }

      function mapLegacyTabName(tab) {
        if (!tab) return 'cuidados';
        const t = tab.toLowerCase();
        if (t === 'inicio' || t === 'resumen' || t === 'cuidados' || t === 'alimentacion' || t === 'comida' || t === 'panales' || t === 'sueno') return 'cuidados';
        if (t === 'salud') return 'salud';
        if (t === 'crecimiento' || t === 'curva') return 'salud';
        if (t === 'inventario' || t === 'desarrollo' || t === 'fotos') return 'cuidados';
        if (t === 'perfil') return 'perfil';
        return 'cuidados';
      }

      function loadBtStore() {
        try {
          const raw = localStorage.getItem(BT_STORAGE_KEY);
          if (raw) return normalizeStore(JSON.parse(raw));
        } catch (e) {}
        return createDefaultStore();
      }

      function recordBtDeletedId(itemId) {
        if (!itemId) return;
        if (!btStore.deletedIds || typeof btStore.deletedIds !== 'object') btStore.deletedIds = {};
        btStore.deletedIds[itemId] = Date.now();
        btStore.deletedIds = pruneBtDeletedIds(btStore.deletedIds, BT_DELETED_TTL_DAYS_DEFAULT, BT_DELETED_MAX_ENTRIES);
      }
      window.recordBtDeletedId = recordBtDeletedId;

      function saveBtState(options = {}) {
        let saved = true;
        if (!options.skipCloudPush) {
          const nowTs = Date.now();
          btStore.lastUpdatedAt = nowTs;
          try {
            const ab = getActiveBaby();
            if (ab) ab.updatedAt = nowTs;
          } catch (_) {}
        }
        try {
          localStorage.setItem(BT_STORAGE_KEY, JSON.stringify(btStore));
        } catch (e) {
          saved = false;
          console.error('No se pudo guardar el registro del bebé.', e);
          if (typeof showToast === 'function') {
            showToast('No se pudo guardar', 'El espacio del navegador está lleno.', 'fa-triangle-exclamation', 'text-red-400');
          }
        }
        if (typeof refreshPrimaryCalendarMarkers === 'function') refreshPrimaryCalendarMarkers();
        if (!options.skipCloudPush && typeof window.syncOmniTaskWidgetData === 'function') setTimeout(window.syncOmniTaskWidgetData, 50);
        if (typeof renderMonthCalendar === 'function') renderMonthCalendar();
        if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
        if (!options.skipCloudPush && typeof scheduleBabyCloudPush === 'function') {
          scheduleBabyCloudPush();
        }
        return saved;
      }

      function getCurrentBaby() {
        let baby = btStore.babies.find(b => b.id === btStore.activeBabyId);
        if (!baby) {
          if (btStore.babies.length === 0) {
            btStore.babies.push(createEmptyBabyRecord('baby_1', 1));
          }
          baby = btStore.babies[0];
          btStore.activeBabyId = baby.id;
        }
        return baby;
      }

      function getBabyDisplayName(baby, index) {
        const clean = baby && baby.profile && baby.profile.name ? baby.profile.name.trim() : '';
        if (clean) return clean;
        return (baby && baby.profile && baby.profile.placeholderLabel) || ('Bebé ' + ((index ?? 0) + 1));
      }

      function addNewBaby() {
        if (typeof hasPaidOrTrialProAccess === 'function' && !hasPaidOrTrialProAccess() && Array.isArray(btStore.babies) && btStore.babies.length >= 1) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('multi_baby');
          return;
        }
        const nextNum = btStore.babies.length + 1;
        const newBaby = createEmptyBabyRecord('baby_' + Date.now(), nextNum);
        newBaby.cloudSyncEnabled = false;
        btStore.babies.push(newBaby);
        btStore.activeBabyId = newBaby.id;
        btStore.activeTab = 'cuidados';
        saveBtState({ skipCloudPush: true });
        renderBtProfileBanner();
        renderBtMainContent();
        if (typeof window.openBabyProfileModal === 'function') window.openBabyProfileModal();
        notifyBt('Nuevo bebé agregado (solo local)', `Completa los datos de ${newBaby.profile.placeholderLabel}. Puedes activar su sincronización en Perfil.`);
      }

      function selectBabyById(babyId) {
        if (!btStore.babies.some(b => b.id === babyId)) return;
        btStore.activeBabyId = babyId;
        saveBtState();
        renderBtMainContent();
      }

      function deleteCurrentBaby() {
        const current = getCurrentBaby();
        const displayName = getBabyDisplayName(current, btStore.babies.indexOf(current));
        if (btStore.babies.length <= 1) {
          if (typeof showConfirmModal === 'function') {
            showConfirmModal('Limpiar registro del bebé', `¿Deseas limpiar todos los datos registrados de ${displayName}?`, function() {
              btStore.babies = [createEmptyBabyRecord('baby_1', 1)];
              btStore.activeBabyId = btStore.babies[0].id;
              btStore.activeTab = 'inicio';
              saveBtState();
              setBtActiveTab('cuidados');
              notifyBt('Datos reiniciados', 'El registro del bebé quedó vacío.');
            }, 'Limpiar');
          }
          return;
        }

        if (typeof showConfirmModal === 'function') {
          showConfirmModal('Eliminar bebé', `¿Seguro que deseas eliminar el registro de ${displayName}? Los demás bebés se conservarán.`, function() {
            if (!btStore.deletedIds || typeof btStore.deletedIds !== 'object') btStore.deletedIds = {};
            btStore.deletedIds[current.id] = Date.now();
            btStore.babies = btStore.babies.filter(b => b.id !== current.id);
            btStore.activeBabyId = btStore.babies[0].id;
            btStore.activeTab = 'inicio';
            saveBtState();
            if (typeof window.closeBabyProfileModal === 'function') window.closeBabyProfileModal();
            setBtActiveTab('cuidados');
            notifyBt('Registro eliminado', `${displayName} fue eliminado.`);
          }, 'Eliminar');
        }
      }
      window.deleteCurrentBabyProfile = deleteCurrentBaby;

      function notifyBt(title, body) {
        if (typeof showToast === 'function') {
          showToast(title, body || '', 'fa-circle-check', 'text-sky-400');
        }
      }

      function fmtBtTime(t) {
        if (!t || t === '--:--') return '--:--';
        return typeof formatTime === 'function' ? formatTime(t) : t;
      }

      function getNowTimeStr() {
        const now = new Date();
        return String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      }

      function calculateMoonSign(dateString, timeString = '12:00') {
        if (!dateString) return null;
        const parts = dateString.split('-').map(Number);
        if (parts.length !== 3 || parts.some(p => !Number.isInteger(p))) return null;
        let [year, month, day] = parts;
        let hour = 12, min = 0;
        if (timeString && timeString.includes(':')) {
          const tParts = timeString.split(':').map(Number);
          if (!isNaN(tParts[0])) hour = tParts[0];
          if (!isNaN(tParts[1])) min = tParts[1];
        }

        if (month <= 2) {
          year -= 1;
          month += 12;
        }
        const A = Math.floor(year / 100);
        const B = 2 - A + Math.floor(A / 4);
        let jd = Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
        jd += (hour + min / 60.0) / 24.0;

        const T = (jd - 2451545.0) / 36525.0;
        const toRad = deg => (deg * Math.PI) / 180.0;

        const L_prime = 218.3164477 + 481267.88123421 * T;
        const D = 297.8501921 + 445267.1114034 * T;
        const M = 357.5291092 + 35999.0502909 * T;
        const M_prime = 134.9633964 + 477198.8675055 * T;
        const F = 93.2720950 + 483202.0175233 * T;

        let l = L_prime
          + 6.288774 * Math.sin(toRad(M_prime))
          + 1.274027 * Math.sin(toRad(2 * D - M_prime))
          + 0.658314 * Math.sin(toRad(2 * D))
          + 0.213618 * Math.sin(toRad(2 * M_prime))
          - 0.185116 * Math.sin(toRad(M))
          - 0.114332 * Math.sin(toRad(2 * F))
          + 0.058793 * Math.sin(toRad(2 * D - 2 * M_prime))
          + 0.057066 * Math.sin(toRad(2 * D - M - M_prime))
          + 0.053322 * Math.sin(toRad(2 * D + M_prime))
          + 0.045758 * Math.sin(toRad(2 * D - M))
          - 0.040923 * Math.sin(toRad(M - M_prime))
          - 0.034720 * Math.sin(toRad(D))
          - 0.030383 * Math.sin(toRad(M + M_prime));

        l = ((l % 360) + 360) % 360;

        const signs = [
          '♈ Aries', '♉ Tauro', '♊ Géminis', '♋ Cáncer',
          '♌ Leo', '♍ Virgo', '♎ Libra', '♏ Escorpio',
          '♐ Sagitario', '♑ Capricornio', '♒ Acuario', '♓ Piscis'
        ];
        const signIndex = Math.floor(l / 30);
        return {
          sign: signs[signIndex] || '—',
          degrees: Math.floor(l % 30),
          longitude: Math.round(l * 100) / 100
        };
      }

      function getBtProfileComputed(btState) {
        if (!btState.profile.birthDate) {
          return {
            ageText: 'Completa los datos en el botón Perfil',
            daysText: 'Edad y signos se calculan automáticamente',
            totalDaysBadge: 'Sin fecha',
            zodiac: '—',
            chinese: '—',
            moon: '—'
          };
        }

        const birth = new Date(btState.profile.birthDate + 'T00:00:00');
        if (isNaN(birth.getTime())) {
          return {
            ageText: 'Fecha de nacimiento no válida',
            daysText: 'Verifica la fecha en Perfil',
            totalDaysBadge: 'Sin fecha',
            zodiac: '—',
            chinese: '—',
            moon: '—'
          };
        }

        const now = new Date();
        let years = now.getFullYear() - birth.getFullYear();
        let months = now.getMonth() - birth.getMonth();
        let days = now.getDate() - birth.getDate();

        if (days < 0) {
          months -= 1;
          const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
          days += prevMonth.getDate();
        }
        if (months < 0) {
          years -= 1;
          months += 12;
        }
        if (years < 0) { years = 0; months = 0; days = 0; }

        const totalDays = Math.max(0, Math.floor((now - birth) / (1000 * 60 * 60 * 24)));
        const m = birth.getMonth() + 1;
        const d = birth.getDate();
        let zodiac = '♈ Piscis';
        if ((m === 3 && d >= 21) || (m === 4 && d <= 19)) zodiac = '♈ Aries';
        else if ((m === 4 && d >= 20) || (m === 5 && d <= 20)) zodiac = '♉ Tauro';
        else if ((m === 5 && d >= 21) || (m === 6 && d <= 20)) zodiac = '♊ Géminis';
        else if ((m === 6 && d >= 21) || (m === 7 && d <= 22)) zodiac = '♋ Cáncer';
        else if ((m === 7 && d >= 23) || (m === 8 && d <= 22)) zodiac = '♌ Leo';
        else if ((m === 8 && d >= 23) || (m === 9 && d <= 22)) zodiac = '♍ Virgo';
        else if ((m === 9 && d >= 23) || (m === 10 && d <= 22)) zodiac = '♎ Libra';
        else if ((m === 10 && d >= 23) || (m === 11 && d <= 21)) zodiac = '♏ Escorpio';
        else if ((m === 11 && d >= 22) || (m === 12 && d <= 21)) zodiac = '♐ Sagitario';
        else if ((m === 12 && d >= 22) || (m === 1 && d <= 19)) zodiac = '♑ Capricornio';
        else if ((m === 1 && d >= 20) || (m === 2 && d <= 18)) zodiac = '♒ Acuario';

        const chineseAnimals = [
          '🐒 Mono', '🐓 Gallo', '🐕 Perro', '🐖 Cerdo',
          '🐀 Rata', '🐂 Buey', '🐅 Tigre', '🐇 Conejo',
          '🐉 Dragón', '🐍 Serpiente', '🐎 Caballo', '🐐 Cabra'
        ];
        const chinese = chineseAnimals[birth.getFullYear() % 12] || '—';
        const autoMoon = calculateMoonSign(btState.profile.birthDate);
        const moonDisplay = autoMoon ? `🌙 ${autoMoon.sign}` : '—';

        return {
          ageText: `${years} ${years === 1 ? 'año' : 'años'} • ${months} ${months === 1 ? 'mes' : 'meses'} • ${days} días`,
          daysText: `${totalDays} días desde su nacimiento`,
          totalDaysBadge: `${totalDays} días`,
          zodiac,
          chinese,
          moon: moonDisplay
        };
      }

      function getBtDevStats(btState) {
        const total = btState.development.milestones.length;
        if (total === 0) return { total: 0, done: 0, pct: 0 };
        const done = btState.development.milestones.filter(m => m.done).length;
        const pct = Math.round((done / total) * 100);
        return { total, done, pct };
      }

      function getBtVaxStats(btState) {
        const total = btState.health.vaccines.length;
        const done = btState.health.vaccines.filter(v => v.done).length;
        return { total, done };
      }

      function renderBabiesSelectorBar() {
        const bar = document.getElementById('btBabiesSelectorBar');
        if (!bar) return;

        if (btStore.babies.length <= 1) {
          bar.innerHTML = '';
          bar.classList.add('hidden');
          return;
        }
        bar.classList.remove('hidden');

        bar.innerHTML = btStore.babies.map((b, idx) => {
          const isSelected = b.id === btStore.activeBabyId;
          const label = getBabyDisplayName(b, idx);
          const avatar = (b.profile && b.profile.avatar) || '👶';
          const timerDot = b.sleepTimer && b.sleepTimer.running ? '<span class="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping"></span>' : '';
          return `
            <button type="button" data-bt-select-baby="${escapeHtml(b.id)}" class="py-1.5 px-3 rounded-lg font-bold flex items-center gap-1.5 whitespace-nowrap transition-all ${isSelected ? 'bg-sky-600 text-white shadow' : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700/70'}">
              ${(b.profile && b.profile.avatarId && b.profile.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml) ? window.getOmniTaskAvatarHtml(b.profile.avatarId, avatar, 18) : `<span>${avatar}</span>`}
              <span>${escapeHtml(label)}</span>
              ${timerDot}
            </button>
          `;
        }).join('') + `
          <button type="button" data-bt-add-baby="1" class="py-1.5 px-2.5 rounded-lg font-bold text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 flex items-center gap-1 whitespace-nowrap transition-all ml-auto shrink-0" title="Agregar otro bebé">
            <i class="fa-solid fa-plus text-[10px]"></i>
            <span>Otro bebé</span>
          </button>
        `;
      }

      const BT_CONTROL_SPECIALTIES = window.BT_CONTROL_SPECIALTIES;
      const getBabyDosesForDate = window.getBabyDosesForDate;

      function renderBtProfileBanner() {
        const btState = getCurrentBaby();
        const idx = btStore.babies.indexOf(btState);
        const computed = getBtProfileComputed(btState);
        const dev = getBtDevStats(btState);
        renderBabiesSelectorBar();

        const avatarEl = document.getElementById('btProfileAvatar');
        if (!avatarEl) return;
        if (!btState.profile.avatarBabyGirlMigrated) {
          if (!btState.profile.avatar || btState.profile.avatar === '👶' || btState.profile.avatar === '👧') btState.profile.avatar = '👶🎀';
          btState.profile.avatarBabyGirlMigrated = true;
          saveBtState();
        }
        if (btState.profile.avatarId && btState.profile.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml) {
          avatarEl.innerHTML = (window.getOmniTaskHeroAvatarHtml && window.getOmniTaskHeroAvatarHtml(btState.profile.avatarId, btState.profile.avatar || '👶🎀')) || window.getOmniTaskAvatarHtml(btState.profile.avatarId, btState.profile.avatar || '👶🎀', 48);
          avatarEl.style.fontSize = '';
          avatarEl.style.padding = '0';
          avatarEl.style.overflow = 'hidden';
        } else {
          avatarEl.textContent = btState.profile.avatar || '👶🎀';
          avatarEl.style.fontSize = (btState.profile.avatar || '').length > 2 ? '1.25rem' : '';
          avatarEl.style.padding = '';
        }
        document.getElementById('btProfileName').textContent = btState.profile.name
          ? btState.profile.name
          : `${getBabyDisplayName(btState, idx)} (Sin nombre)`;
        document.getElementById('btProfileAgeText').textContent = computed.ageText;
        document.getElementById('btProfileDaysText').textContent = computed.daysText;
        const badgeEl = document.getElementById('btProfileAgeBadge');
        if (badgeEl) badgeEl.textContent = computed.totalDaysBadge;
        const editBtn = document.getElementById('btBtnEditProfile');
        if (editBtn) {
          editBtn.innerHTML = btState.profile.name
            ? '<i class="fa-solid fa-pen mr-1"></i>Perfil'
            : '<i class="fa-solid fa-pen mr-1"></i>Completar Perfil';
        }
        const quickDelBtn = document.getElementById('btBtnQuickDeleteBaby');
        if (quickDelBtn) quickDelBtn.classList.toggle('hidden', !(btStore && Array.isArray(btStore.babies) && btStore.babies.length > 1));
        if (typeof window.refreshAllLivePillsUI === 'function') window.refreshAllLivePillsUI(true);
        document.getElementById('btStatZodiac').textContent = computed.zodiac;
        document.getElementById('btStatChinese').textContent = computed.chinese;
        const hCm = btState.health && btState.health.heightCm;
        const wKg = btState.health && btState.health.weightKg;
        document.getElementById('btStatHeight').textContent = (hCm || hCm === 0) && hCm !== null ? `${hCm} cm` : '—';
        document.getElementById('btStatWeight').textContent = (wKg || wKg === 0) && wKg !== null ? `${wKg} kg` : '—';
      }

      function resetBtSubTabsToFirst() {
        btCuidadosSubTab = 'comida';
        btCuidadosFeedSubTab = 'today';
        btCuidadosDiaperSubTab = 'today';
        btCuidadosSleepSubTab = 'today';
        btSaludSubTab = 'control';
        btSaludControlSubTab = 'upcoming';
        btSaludMedSubTab = 'today';
        btInventarioSubTab = 'leche';
      }

      window.resetBtAllToFirst = function () {
        resetBtSubTabsToFirst();
        btStore.activeTab = 'cuidados';
      };

      function setBtActiveTab(tabName) {
        btStore.activeTab = mapLegacyTabName(tabName);
        saveBtState();

        document.querySelectorAll('#btTabsContainer .bt-subtab').forEach(btn => {
          const isActive = btn.getAttribute('data-bt-tab') === btStore.activeTab;
          btn.className = isActive
            ? 'bt-subtab flex-1 py-1.5 px-1.5 rounded-lg font-bold bg-sky-600 text-white transition-all shadow whitespace-nowrap'
            : 'bt-subtab flex-1 py-1.5 px-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all whitespace-nowrap';
        });

        renderBtMainContent();
      }

      function hasCreatedBabyProfile() {
        if (!btStore || !Array.isArray(btStore.babies) || btStore.babies.length === 0) return false;
        if (btStore.babies.length > 1) return true;
        const b = btStore.babies[0];
        if (b.profile && String(b.profile.name || '').trim()) return true;
        const hasLogs = Array.isArray(b.logs) && b.logs.length > 0;
        const hasVac = Array.isArray(b.vaccines) && b.vaccines.length > 0;
        const hasMeds = Array.isArray(b.meds) && b.meds.length > 0;
        const hasGrowth = Array.isArray(b.growth) && b.growth.length > 0;
        return hasLogs || hasVac || hasMeds || hasGrowth;
      }

      function renderBtMainContent() {
        const viewBaby = document.getElementById('view-baby');
        const needGate = !hasCreatedBabyProfile();
        if (typeof window.otRenderProfileGate === 'function') {
          window.otRenderProfileGate(viewBaby, 'bt-onboarding-gate', needGate, {
            emoji: '👶',
            title: 'Crea el perfil de tu Bebé',
            desc: 'Registra tomas, pañales, sueño, vacunas, crecimiento y estadísticas.',
            btnText: '+ Crear perfil de Bebé',
            btnClass: 'bg-sky-600 hover:bg-sky-500',
            onclick: 'openBabyProfileModal()'
          });
          if (needGate) return;
        }
        const container = document.getElementById('btMainContent');
        const prevScroll = container ? container.scrollTop : 0;
        renderBtProfileBanner();
        if (!container) return;
        if (btGrowthChart) {
          btGrowthChart.destroy();
          btGrowthChart = null;
        }

        const tab = mapLegacyTabName(btStore.activeTab || 'cuidados');
        btStore.activeTab = tab;
        document.querySelectorAll('#btTabsContainer .bt-subtab').forEach(btn => {
          const isActive = btn.getAttribute('data-bt-tab') === tab;
          btn.className = isActive
            ? 'bt-subtab flex-1 py-1.5 px-1.5 rounded-lg font-bold bg-sky-600 text-white transition-all shadow whitespace-nowrap'
            : 'bt-subtab flex-1 py-1.5 px-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all whitespace-nowrap';
        });

        if (tab === 'cuidados') renderBtCuidados(container);
        else if (tab === 'salud') renderBtSalud(container);
        else if (tab === 'inventario' || tab === 'crecimiento') renderBtInventario(container);
        else if (tab === 'perfil') renderBtPerfil(container);
        else renderBtCuidados(container);

        if (container && prevScroll > 0) {
          container.scrollTop = prevScroll;
        }
      }

      let btCuidadosSubTab = 'comida'; // 'comida' | 'panal' | 'sueno' | 'hitos'
      let btCuidadosFeedSubTab = 'today'; // 'today' | 'stock' | 'stats'
      let btCuidadosFeedStatsMode = 'month'; // 'month' | 'year' | 'history'
      let btCuidadosFeedStatsDate = new Date();
      let btCuidadosPickupStatsMode = 'month'; // 'month' | 'year' | 'history'
      let btCuidadosPickupStatsDate = new Date();
      let btCuidadosCanStatsMode = 'month'; // 'month' | 'year' | 'history'
      let btCuidadosCanStatsDate = new Date();
      let btCuidadosDiaperSubTab = 'today'; // 'today' | 'stock' | 'stats'
      let btCuidadosDiaperStatsMode = 'month'; // 'month' | 'year' | 'history'
      let btCuidadosDiaperStatsDate = new Date();
      let btCuidadosSleepSubTab = 'today'; // 'today' | 'stats'
      let btCuidadosSleepStatsMode = 'month'; // 'month' | 'year' | 'history'
      let btCuidadosSleepStatsDate = new Date();

      function renderBtCuidados(container) {
        const btState = getCurrentBaby();
        const dev = getBtDevStats(btState);
        const todayStr = getTodayDateKey();
        btSelectedDateKey = todayStr;
        const activeDayKey = todayStr;

        const feedEntries = Array.isArray(btState.feeding && btState.feeding.entries) ? btState.feeding.entries : [];
        const diaperEntries = Array.isArray(btState.diapers && btState.diapers.entries) ? btState.diapers.entries : [];
        const sleepEntries = Array.isArray(btState.sleep && btState.sleep.entries) ? btState.sleep.entries : [];
        const milestonesList = Array.isArray(btState.development && btState.development.milestones)
          ? btState.development.milestones
          : [];

        // Sub-vista 1: COMIDA / ALIMENTACIÓN
        const renderComidaPanel = () => {
          const todayFeed = feedEntries
            .filter(f => f && ensureEntryDate(f) === activeDayKey)
            .slice()
            .sort((a, b) => String(b.time || '00:00').localeCompare(String(a.time || '00:00')));

          let todayMilk = 0, todayWater = 0, todaySolids = 0;
          todayFeed.forEach(f => {
            if (f.kind === 'milk') todayMilk += Number(f.amountMl) || 0;
            else if (f.kind === 'water') todayWater += Number(f.amountMl) || 0;
            else if (f.kind === 'solid') todaySolids += 1;
          });
          const milkGoal = (btState.feeding && btState.feeding.milkGoalMl) || 600;
          const milkPct = Math.min(100, Math.round((todayMilk / milkGoal) * 100));

          const selYear = btCuidadosFeedStatsDate.getFullYear();
          const selMonth = btCuidadosFeedStatsDate.getMonth();
          const selMonthKey = formatDateKey(selYear, selMonth, 1).slice(0, 7);
          const periodTitle = btCuidadosFeedStatsMode === 'month'
            ? `${monthNames[selMonth]} ${selYear}`
            : String(selYear);

          let periodFeed = feedEntries.filter(Boolean).map(f => ({ ...f, _date: ensureEntryDate(f) }));
          if (btCuidadosFeedStatsMode === 'month') {
            periodFeed = periodFeed.filter(f => f._date.slice(0, 7) === selMonthKey);
          } else if (btCuidadosFeedStatsMode === 'year') {
            periodFeed = periodFeed.filter(f => Number(f._date.slice(0, 4)) === selYear);
          }
          periodFeed.sort((a, b) => `${b._date} ${b.time || '00:00'}`.localeCompare(`${a._date} ${a.time || '00:00'}`));

          let pMilk = 0, pWater = 0, pSolids = 0;
          periodFeed.forEach(f => {
            if (f.kind === 'milk') pMilk += Number(f.amountMl) || 0;
            else if (f.kind === 'water') pWater += Number(f.amountMl) || 0;
            else if (f.kind === 'solid') pSolids += 1;
          });

          const activeFeedTab = (btCuidadosFeedSubTab === 'stats' || btCuidadosFeedSubTab === 'stock') ? btCuidadosFeedSubTab : 'today';
          let milkStockHtml = '';
          if (activeFeedTab === 'stock') {
            const milkTmp = document.createElement('div');
            renderBtInventario(milkTmp, { milkOnly: true });
            milkStockHtml = milkTmp.innerHTML;
          }

          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-amber-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-bottle-droplet"></i> Alimentación y Tomas del Bebé
                  </h5>
                  <p class="text-[10px] text-slate-400">Tomas del día, comidas sólidas y estadísticas por mes, año e histórico</p>
                </div>
                <div class="flex items-center gap-1.5">
                  <button type="button" onclick="openBabyFeedingModal('${activeDayKey}')" class="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                    <i class="fa-solid fa-plus"></i> Nueva Comida
                  </button>
                </div>
              </div>

              <!-- Sub-pestañas: Hoy vs Historial y Estadísticas -->
              <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                <button type="button" data-bt-feed-subtab="today" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${activeFeedTab === 'today' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Hoy (${todayFeed.length})
                </button>
                <button type="button" data-bt-feed-subtab="stock" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${activeFeedTab === 'stock' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  📦 Stock
                </button>
                <button type="button" data-bt-feed-subtab="stats" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${activeFeedTab === 'stats' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Historial y Estadísticas (${feedEntries.length})
                </button>
              </div>

              ${activeFeedTab === 'today' ? `
                <div class="space-y-3">
                  <!-- Botones rápidos de toma -->
                  <div class="grid grid-cols-3 gap-1.5">
                    <button type="button" data-bt-quick-feed="milk" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-sky-300 border border-slate-700 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 active:scale-95">🍼 +120 ml Leche</button>
                    <button type="button" data-bt-quick-feed="solid" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 active:scale-95">🍎 +Comida Sólida</button>
                    <button type="button" data-bt-quick-feed="water" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-teal-300 border border-slate-700 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 active:scale-95">💧 +50 ml Agua</button>
                  </div>

                  <!-- KPIs de Hoy -->
                  <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-sky-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🍼 Leche Hoy</span>
                      <strong class="text-sm font-black text-sky-300">${todayMilk} ml <span class="text-[9px] text-slate-400 font-normal">(${milkPct}%)</span></strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🍎 Sólidos Hoy</span>
                      <strong class="text-sm font-black text-amber-300">${todaySolids} ${todaySolids === 1 ? 'porción' : 'porciones'}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-teal-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">💧 Agua Hoy</span>
                      <strong class="text-sm font-black text-teal-300">${todayWater} ml</strong>
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    ${todayFeed.length > 0 ? todayFeed.map(f => {
                      const icon = f.kind === 'milk' ? '🍼' : (f.kind === 'water' ? '💧' : '🍎');
                      const amountBadge = f.amountMl > 0 ? `${f.amountMl} ml` : 'Porción sólida';
                      return `
                        <div class="p-2.5 rounded-xl bg-slate-900 border border-amber-900/40 flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center text-sm shrink-0">${icon}</span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100 truncate">${escapeHtml(f.label || 'Alimentación')}</span>
                                <span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">${escapeHtml(amountBadge)}</span>
                              </div>
                              <p class="text-[10px] text-slate-400 mt-0.5">🕒 ${escapeHtml(fmtBtTime(f.time || '12:00'))} · 📅 ${escapeHtml(activeDayKey)}</p>
                            </div>
                          </div>
                          <button type="button" data-bt-del-feed="${escapeHtml(f.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                      `;
                    }).join('') : `
                      <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1">
                        <span class="text-2xl block">🍼</span>
                        <p class="text-xs text-slate-400">No hay registros de comida para esta fecha (${escapeHtml(activeDayKey)}).</p>
                      </div>
                    `}
                  </div>
                </div>
              ` : (activeFeedTab === 'stock' ? `
                ${milkStockHtml}
              ` : `
                <div class="space-y-3">
                  <!-- Selector Mes / Año / Histórico -->
                  <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                    <button type="button" data-bt-feed-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosFeedStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                    <button type="button" data-bt-feed-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosFeedStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                    <button type="button" data-bt-feed-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosFeedStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                  </div>

                  ${btCuidadosFeedStatsMode !== 'history' ? `
                    <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                      <button type="button" data-bt-feed-period-delta="-1" class="min-h-8 min-w-8 text-amber-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                      <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(periodTitle)}</h4>
                      <button type="button" data-bt-feed-period-delta="1" class="min-h-8 min-w-8 text-amber-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                    </div>
                  ` : ''}

                  <!-- KPIs del periodo -->
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🍼 Total Tomas</span>
                      <strong class="text-sm font-black text-amber-300">${periodFeed.length}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-sky-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🍼 Total Leche</span>
                      <strong class="text-sm font-black text-sky-300">${pMilk} ml</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-emerald-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🍎 Sólidos</span>
                      <strong class="text-sm font-black text-emerald-300">${pSolids}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-teal-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">💧 Total Agua</span>
                      <strong class="text-sm font-black text-teal-300">${pWater} ml</strong>
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    ${periodFeed.length > 0 ? periodFeed.map(f => {
                      const icon = f.kind === 'milk' ? '🍼' : (f.kind === 'water' ? '💧' : '🍎');
                      const amountBadge = f.amountMl > 0 ? `${f.amountMl} ml` : 'Porción sólida';
                      return `
                        <div class="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center text-sm shrink-0">${icon}</span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100 truncate">${escapeHtml(f.label || 'Alimentación')}</span>
                                <span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">${escapeHtml(amountBadge)}</span>
                              </div>
                              <p class="text-[10px] text-slate-400 mt-0.5 capitalize">📅 ${escapeHtml(formatHealthControlDate(f._date))} · 🕒 ${escapeHtml(fmtBtTime(f.time || '12:00'))}</p>
                            </div>
                          </div>
                          <button type="button" data-bt-del-feed="${escapeHtml(f.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                      `;
                    }).join('') : '<p class="text-center py-4 text-slate-500 text-xs italic">No hay registros de comida en este periodo.</p>'}
                  </div>
                </div>
              `)}
            </div>
          `;
        };

        // Sub-vista 2: PAÑALES (Incorpora Stock y Control de Pañales + Cambios del Día + Estadísticas Mes/Año/Histórico)
        const renderPanalPanel = () => {
          const diaperPurchases = Array.isArray(btState.diapers && btState.diapers.purchases) ? btState.diapers.purchases : [];
          const diaperAdj = Number(btState.diapers && btState.diapers.stockAdjustment) || 0;

          let totalDiapersPurchasedAll = 0;
          diaperPurchases.forEach(p => {
            if (!p) return;
            totalDiapersPurchasedAll += Number(p.quantity) || ((Number(p.packs) || 1) * (Number(p.unitsPerPack) || 40));
          });
          const totalDiapersUsedAll = diaperEntries.length;
          const currentDiaperStock = Math.max(0, totalDiapersPurchasedAll - totalDiapersUsedAll + diaperAdj);

          const uniqueDiaperDays = new Set(diaperEntries.map(d => ensureEntryDate(d))).size;
          const avgDailyDiapers = uniqueDiaperDays > 0
            ? Math.round((totalDiapersUsedAll / uniqueDiaperDays) * 10) / 10
            : 6;
          const effectiveDailyRate = avgDailyDiapers > 0 ? avgDailyDiapers : 6;
          const diaperDaysAutonomy = currentDiaperStock > 0 ? Math.floor(currentDiaperStock / effectiveDailyRate) : 0;

          const [tY, tM, tD] = todayStr.split('-').map(Number);
          let estimatedDepletionDateStr = '';
          if (currentDiaperStock > 0) {
            const depDate = new Date(tY, tM - 1, tD);
            depDate.setDate(depDate.getDate() + diaperDaysAutonomy);
            estimatedDepletionDateStr = formatDateKey(depDate.getFullYear(), depDate.getMonth(), depDate.getDate());
          }

          const todayDiapers = diaperEntries
            .filter(d => d && ensureEntryDate(d) === activeDayKey)
            .slice()
            .sort((a, b) => String(b.time || '00:00').localeCompare(String(a.time || '00:00')));

          const todayWet = todayDiapers.filter(d => d.type === 'Mojado').length;
          const todayDirty = todayDiapers.filter(d => d.type === 'Sucio').length;
          const todayBoth = todayDiapers.filter(d => d.type === 'Ambos').length;

          const selYear = btCuidadosDiaperStatsDate.getFullYear();
          const selMonth = btCuidadosDiaperStatsDate.getMonth();
          const selMonthKey = formatDateKey(selYear, selMonth, 1).slice(0, 7);
          const periodTitle = btCuidadosDiaperStatsMode === 'month'
            ? `${monthNames[selMonth]} ${selYear}`
            : String(selYear);

          let periodDiapers = diaperEntries.filter(Boolean).map(d => ({ ...d, _date: ensureEntryDate(d) }));
          let periodPurchases = diaperPurchases.filter(Boolean).map(p => ({ ...p, _date: ensureEntryDate(p) }));
          if (btCuidadosDiaperStatsMode === 'month') {
            periodDiapers = periodDiapers.filter(d => d._date.slice(0, 7) === selMonthKey);
            periodPurchases = periodPurchases.filter(p => p._date.slice(0, 7) === selMonthKey);
          } else if (btCuidadosDiaperStatsMode === 'year') {
            periodDiapers = periodDiapers.filter(d => Number(d._date.slice(0, 4)) === selYear);
            periodPurchases = periodPurchases.filter(p => Number(p._date.slice(0, 4)) === selYear);
          }
          periodDiapers.sort((a, b) => `${b._date} ${b.time || '00:00'}`.localeCompare(`${a._date} ${a.time || '00:00'}`));
          periodPurchases.sort((a, b) => b._date.localeCompare(a._date));

          let periodAddedUnits = 0;
          let periodPacksCount = 0;
          periodPurchases.forEach(p => {
            const packs = Number(p.packs) || 1;
            const units = Number(p.quantity) || (packs * (Number(p.unitsPerPack) || 40));
            periodPacksCount += packs;
            periodAddedUnits += units;
          });

          const pWet = periodDiapers.filter(d => d.type === 'Mojado').length;
          const pDirty = periodDiapers.filter(d => d.type === 'Sucio').length;
          const pBoth = periodDiapers.filter(d => d.type === 'Ambos').length;

          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-teal-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-teal-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-baby-symbol"></i> Control y Estadísticas de Pañales
                  </h5>
                  <p class="text-[10px] text-slate-400">Stock, cambios del día y estadísticas por mes, año e histórico</p>
                </div>
                <div class="flex items-center gap-1.5 flex-wrap">
                  <button type="button" onclick="openBabyDiaperModal('${activeDayKey}')" class="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                    <i class="fa-solid fa-plus"></i> Nuevo Pañal
                  </button>
                </div>
              </div>

              <!-- Sub-pestañas: Hoy vs Historial y Estadísticas -->
              <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                <button type="button" data-bt-diaper-subtab="today" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperSubTab === 'today' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Hoy (${todayDiapers.length})
                </button>
                <button type="button" data-bt-diaper-subtab="stock" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperSubTab === 'stock' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  📦 Stock
                </button>
                <button type="button" data-bt-diaper-subtab="stats" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperSubTab === 'stats' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Historial y Estadísticas (${diaperEntries.length})
                </button>
              </div>

              ${btCuidadosDiaperSubTab === 'today' ? `
                <div class="space-y-3">
                  <!-- Pañal en uso (descuenta del stock específico) -->
                  <div class="bg-slate-900/80 p-2.5 rounded-xl border border-teal-500/30 space-y-1">
                    <label class="text-[10px] font-bold text-teal-300 block">🚼 Pañal en uso (se descuenta de este stock)</label>
                    ${btDiaperGroups(btState).groups.length > 0 ? `
                      <select data-bt-diaper-active class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-teal-400" aria-label="Pañal en uso">
                        ${btDiaperOptionsHtml(btState, btDiaperDefaultKey(btState))}
                      </select>
                    ` : `<p class="text-[10px] text-slate-400">Agrega un paquete en la pestaña Stock (nombre y talla) para elegir qué pañal se usa.</p>`}
                  </div>

                  <!-- Botones rápidos de pañal -->
                  <div class="grid grid-cols-3 gap-1.5">
                    <button type="button" data-bt-quick-diaper="Mojado" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-sky-300 border border-slate-700 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 active:scale-95">💧 +Pipí (Mojado)</button>
                    <button type="button" data-bt-quick-diaper="Sucio" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 active:scale-95">💩 +Popó (Sucio)</button>
                    <button type="button" data-bt-quick-diaper="Ambos" class="py-2 px-2 bg-slate-900 hover:bg-slate-800 text-purple-300 border border-slate-700 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 active:scale-95">✨ +Ambos</button>
                  </div>

                  <!-- KPIs de Hoy -->
                  <div class="grid grid-cols-4 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-teal-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🚼 Total Hoy</span>
                      <strong class="text-sm font-black text-teal-300">${todayDiapers.length}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-sky-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">💧 Mojados</span>
                      <strong class="text-sm font-black text-sky-300">${todayWet}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-amber-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">💩 Sucios</span>
                      <strong class="text-sm font-black text-amber-300">${todayDirty}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-purple-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">✨ Ambos</span>
                      <strong class="text-sm font-black text-purple-300">${todayBoth}</strong>
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    ${todayDiapers.length > 0 ? todayDiapers.map(dp => `
                      <div class="p-2.5 rounded-xl bg-slate-900 border border-teal-900/40 flex items-center justify-between gap-2 text-xs">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                          <span class="w-7 h-7 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center text-sm shrink-0">${escapeHtml(dp.icon || '🚼')}</span>
                          <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                              <span class="font-bold text-slate-100">Pañal ${escapeHtml(dp.type)}</span>
                              ${btDiaperEntryChipHtml(dp) || '<span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">Pañal</span>'}
                            </div>
                            <p class="text-[10px] text-slate-400 mt-0.5">🕒 ${escapeHtml(fmtBtTime(dp.time || '12:00'))}${dp.note ? ` · ${escapeHtml(dp.note)}` : ''}</p>
                          </div>
                        </div>
                        <button type="button" data-bt-del-diaper="${escapeHtml(dp.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                      </div>
                    `).join('') : `
                      <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1">
                        <span class="text-2xl block">🚼</span>
                        <p class="text-xs text-slate-400">No hay cambios de pañal registrados hoy (${escapeHtml(activeDayKey)}).</p>
                      </div>
                    `}
                  </div>
                </div>
              ` : (btCuidadosDiaperSubTab === 'stock' ? `
                ${btDiaperStockBlockHtml(btState, { currentDiaperStock, diaperDaysAutonomy, effectiveDailyRate, estimatedDepletionDateStr, todayStr, activeDayKey })}
              ` : `
                <div class="space-y-3">
                  <!-- Selector Mes / Año / Histórico -->
                  <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                    <button type="button" data-bt-diaper-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                    <button type="button" data-bt-diaper-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                    <button type="button" data-bt-diaper-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosDiaperStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                  </div>

                  ${btCuidadosDiaperStatsMode !== 'history' ? `
                    <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                      <button type="button" data-bt-diaper-period-delta="-1" class="min-h-8 min-w-8 text-teal-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                      <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(periodTitle)}</h4>
                      <button type="button" data-bt-diaper-period-delta="1" class="min-h-8 min-w-8 text-teal-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                    </div>
                  ` : ''}

                  <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-emerald-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">📦 Ingresados</span>
                      <strong class="text-sm font-black text-emerald-300">+${periodAddedUnits} u. <span class="text-[9px] text-slate-400 font-normal">(${periodPacksCount} paq.)</span></strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-teal-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🚼 Usados</span>
                      <strong class="text-sm font-black text-teal-300">${periodDiapers.length}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-sky-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">💧 Mojados</span>
                      <strong class="text-sm font-black text-sky-300">${pWet}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-amber-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">💩 Sucios</span>
                      <strong class="text-sm font-black text-amber-300">${pDirty}</strong>
                    </div>
                    <div class="col-span-2 sm:col-span-1 bg-slate-900/90 p-2 rounded-xl border border-purple-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">✨ Ambos</span>
                      <strong class="text-sm font-black text-purple-300">${pBoth}</strong>
                    </div>
                  </div>

                  ${btDiaperSummaryHtml(btState, periodDiapers, periodPurchases)}

                  ${periodPurchases.length > 0 ? `
                    <div class="space-y-1.5 pt-1">
                      <h6 class="text-[10px] font-black uppercase tracking-wider text-teal-300">📦 Paquetes Ingresados en este Periodo (${periodPurchases.length})</h6>
                      ${periodPurchases.map(p => {
                        const packs = Number(p.packs) || 1;
                        const units = Number(p.quantity) || (packs * (Number(p.unitsPerPack) || 40));
                        return `
                          <div class="p-2.5 rounded-xl bg-slate-900 border border-teal-500/30 flex items-center justify-between gap-2 text-xs">
                            <div class="flex items-center gap-2.5 min-w-0 flex-1">
                              <span class="w-7 h-7 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center text-sm shrink-0">📦</span>
                              <div class="min-w-0 flex-1">
                                <div class="flex items-center gap-1.5 flex-wrap">
                                  <span class="font-bold text-slate-100">${escapeHtml(p.brand || 'Pañales')}</span>
                                  <span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">Talla ${escapeHtml(p.size || 'M')}</span>
                                  <span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">+${units} u. (${packs} paq.)</span>
                                </div>
                                <p class="text-[10px] text-slate-400 mt-0.5 capitalize">📅 ${escapeHtml(formatHealthControlDate(p._date))}${p.notes ? ` · ${escapeHtml(p.notes)}` : ''}</p>
                              </div>
                            </div>
                            <div class="flex items-center gap-1 shrink-0">
                              <button type="button" onclick="openBabyDiaperPurchaseModal('${p._date}', ${jsArg(p.id)})" class="p-1.5 text-slate-400 hover:text-teal-300"><i class="fa-solid fa-pen"></i></button>
                              <button type="button" data-bt-del-diaperpurchase="${escapeHtml(p.id)}" class="p-1.5 text-slate-500 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button>
                            </div>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  ` : ''}

                  <div class="space-y-1.5">
                    <h6 class="text-[10px] font-black uppercase tracking-wider text-slate-400">🚼 Cambios de Pañal en este Periodo (${periodDiapers.length})</h6>
                    ${periodDiapers.length > 0 ? periodDiapers.map(dp => `
                      <div class="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                          <span class="w-7 h-7 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center text-sm shrink-0">${escapeHtml(dp.icon || '🚼')}</span>
                          <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                              <span class="font-bold text-slate-100">Pañal ${escapeHtml(dp.type)}</span>
                              ${btDiaperEntryChipHtml(dp) || '<span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">Pañal</span>'}
                            </div>
                            <p class="text-[10px] text-slate-400 mt-0.5 capitalize">📅 ${escapeHtml(formatHealthControlDate(dp._date))} · 🕒 ${escapeHtml(fmtBtTime(dp.time || '12:00'))}${dp.note ? ` · ${escapeHtml(dp.note)}` : ''}</p>
                          </div>
                        </div>
                        <button type="button" data-bt-del-diaper="${escapeHtml(dp.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                      </div>
                    `).join('') : '<p class="text-center py-4 text-slate-500 text-xs italic">No hay cambios de pañal registrados en este periodo.</p>'}
                  </div>
                </div>
              `)}
            </div>
          `;
        };

        // Sub-vista 3: SUEÑO
        const renderSuenoPanel = () => {
          const todaySleep = sleepEntries
            .filter(s => s && ensureEntryDate(s) === activeDayKey)
            .slice()
            .sort((a, b) => String(b.start || '00:00').localeCompare(String(a.start || '00:00')));

          let todayTotalMins = 0, todayNaps = 0, todayNightMins = 0;
          todaySleep.forEach(s => {
            const mins = getBabySleepEntryMinutes(s);
            todayTotalMins += mins;
            if (s.type === 'Nocturno') todayNightMins += mins;
            else todayNaps += 1;
          });
          const todaySleepFormatted = formatBabySleepHm(todayTotalMins);
          const todayNightFormatted = formatBabySleepHm(todayNightMins);

          const selYear = btCuidadosSleepStatsDate.getFullYear();
          const selMonth = btCuidadosSleepStatsDate.getMonth();
          const selMonthKey = formatDateKey(selYear, selMonth, 1).slice(0, 7);
          const periodTitle = btCuidadosSleepStatsMode === 'month'
            ? `${monthNames[selMonth]} ${selYear}`
            : String(selYear);

          let periodSleep = sleepEntries.filter(Boolean).map(s => ({ ...s, _date: ensureEntryDate(s) }));
          if (btCuidadosSleepStatsMode === 'month') {
            periodSleep = periodSleep.filter(s => s._date.slice(0, 7) === selMonthKey);
          } else if (btCuidadosSleepStatsMode === 'year') {
            periodSleep = periodSleep.filter(s => Number(s._date.slice(0, 4)) === selYear);
          }
          periodSleep.sort((a, b) => `${b._date} ${b.start || '00:00'}`.localeCompare(`${a._date} ${a.start || '00:00'}`));

          let pTotalMins = 0, pNaps = 0, pNights = 0;
          periodSleep.forEach(s => {
            pTotalMins += getBabySleepEntryMinutes(s);
            if (s.type === 'Nocturno') pNights += 1;
            else pNaps += 1;
          });
          const pSleepFormatted = formatBabySleepHm(pTotalMins);

          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-indigo-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-moon"></i> Control y Estadísticas de Sueño
                  </h5>
                  <p class="text-[10px] text-slate-400">Cronómetro en vivo, sesiones del día e historial por mes, año e histórico</p>
                </div>
                <button type="button" onclick="openBabySleepQuickModal('${activeDayKey}')" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                  <i class="fa-solid fa-plus"></i> Nuevo Sueño
                </button>
              </div>

              <!-- Cronómetro rápido de sueño (compacto) -->
              <div class="rounded-xl bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 p-2.5 border border-indigo-500/30 flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-2">
                  <span class="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center text-xs">😴</span>
                  <div>
                    <span class="text-[10px] font-black uppercase tracking-wider text-sky-300 block">${btState.sleepTimer && btState.sleepTimer.running ? `Durmiendo (${btState.sleepTimer.type})` : 'Cronómetro de Sueño en Vivo'}</span>
                    <span id="btSleepTimerDisplay" class="text-sm font-black text-slate-100 font-mono tracking-wider">00:00:00</span>
                  </div>
                </div>
                <div class="flex gap-1.5">
                  ${!(btState.sleepTimer && btState.sleepTimer.running) ? `
                    <button type="button" data-bt-start-sleep="Siesta" class="px-2.5 py-1 bg-sky-600/30 hover:bg-sky-600/50 text-sky-200 border border-sky-500/40 rounded-lg text-[10px] font-bold">☀️ Iniciar Siesta</button>
                    <button type="button" data-bt-start-sleep="Nocturno" class="px-2.5 py-1 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 rounded-lg text-[10px] font-bold">🌙 Iniciar Noche</button>
                  ` : `
                    <button type="button" data-bt-open-live-sleep="1" class="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold shadow">🖥️ Pantalla</button>
                    <button type="button" id="btStopSleepBtn" class="px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg text-[10px] font-bold shadow animate-pulse">⏹️ Despertó (Guardar)</button>
                  `}
                </div>
              </div>

              <!-- Sub-pestañas: Hoy vs Historial y Estadísticas -->
              <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                <button type="button" data-bt-sleep-subtab="today" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosSleepSubTab === 'today' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Hoy (${todaySleep.length})
                </button>
                <button type="button" data-bt-sleep-subtab="stats" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosSleepSubTab === 'stats' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Historial y Estadísticas (${sleepEntries.length})
                </button>
              </div>

              ${btCuidadosSleepSubTab === 'today' ? `
                <div class="space-y-3">
                  <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-indigo-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">😴 Total Hoy</span>
                      <strong class="text-sm font-black text-indigo-300">${todaySleepFormatted}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-sky-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">☀️ Siestas Hoy</span>
                      <strong class="text-sm font-black text-sky-300">${todayNaps}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-purple-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🌙 Sueño Nocturno</span>
                      <strong class="text-sm font-black text-purple-300">${todayNightFormatted}</strong>
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    ${todaySleep.length > 0 ? todaySleep.map(s => {
                      const isNight = s.type === 'Nocturno';
                      const durFormatted = formatBabySleepHm(getBabySleepEntryMinutes(s));
                      return `
                        <div class="p-2.5 rounded-xl bg-slate-900 border border-indigo-900/40 flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 flex items-center justify-center text-sm shrink-0">${isNight ? '🌙' : '☀️'}</span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100">${escapeHtml(s.type || 'Sueño')}</span>
                                <span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">${escapeHtml(durFormatted)}</span>
                              </div>
                              <p class="text-[10px] text-slate-400 mt-0.5">🕒 Inicio: ${escapeHtml(fmtBtTime(s.start || '21:00'))}${s.end ? ` · Fin: ${escapeHtml(fmtBtTime(s.end))}` : ''}${s.note ? ` · ${escapeHtml(s.note)}` : ''}</p>
                            </div>
                          </div>
                          <button type="button" data-bt-del-sleep="${escapeHtml(s.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                      `;
                    }).join('') : `
                      <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1">
                        <span class="text-2xl block">😴</span>
                        <p class="text-xs text-slate-400">No hay sesiones de sueño registradas hoy (${escapeHtml(activeDayKey)}).</p>
                      </div>
                    `}
                  </div>
                </div>
              ` : `
                <div class="space-y-3">
                  <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                    <button type="button" data-bt-sleep-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosSleepStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                    <button type="button" data-bt-sleep-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosSleepStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                    <button type="button" data-bt-sleep-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosSleepStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                  </div>

                  ${btCuidadosSleepStatsMode !== 'history' ? `
                    <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                      <button type="button" data-bt-sleep-period-delta="-1" class="min-h-8 min-w-8 text-indigo-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                      <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(periodTitle)}</h4>
                      <button type="button" data-bt-sleep-period-delta="1" class="min-h-8 min-w-8 text-indigo-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                    </div>
                  ` : ''}

                  <div class="grid grid-cols-4 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-indigo-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">😴 Tiempo Total</span>
                      <strong class="text-sm font-black text-indigo-300">${pSleepFormatted}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
                      <span class="text-[10px] text-slate-400 font-semibold block">🔢 Sesiones</span>
                      <strong class="text-sm font-black text-slate-200">${periodSleep.length}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-sky-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">☀️ Siestas</span>
                      <strong class="text-sm font-black text-sky-300">${pNaps}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2 rounded-xl border border-purple-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🌙 Noches</span>
                      <strong class="text-sm font-black text-purple-300">${pNights}</strong>
                    </div>
                  </div>

                  <div class="space-y-1.5">
                    ${periodSleep.length > 0 ? periodSleep.map(s => {
                      const isNight = s.type === 'Nocturno';
                      const durFormatted = formatBabySleepHm(getBabySleepEntryMinutes(s));
                      return `
                        <div class="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 flex items-center justify-center text-sm shrink-0">${isNight ? '🌙' : '☀️'}</span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100">${escapeHtml(s.type || 'Sueño')}</span>
                                <span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">${escapeHtml(durFormatted)}</span>
                              </div>
                              <p class="text-[10px] text-slate-400 mt-0.5 capitalize">📅 ${escapeHtml(formatHealthControlDate(s._date))} · 🕒 Inicio: ${escapeHtml(fmtBtTime(s.start || '21:00'))}${s.end ? ` · Fin: ${escapeHtml(fmtBtTime(s.end))}` : ''}${s.note ? ` · ${escapeHtml(s.note)}` : ''}</p>
                            </div>
                          </div>
                          <button type="button" data-bt-del-sleep="${escapeHtml(s.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                      `;
                    }).join('') : '<p class="text-center py-4 text-slate-500 text-xs italic">No hay sesiones de sueño en este periodo.</p>'}
                  </div>
                </div>
              `}
            </div>
          `;
        };

        // Sub-vista 4: HITOS DEL DESARROLLO (Todos los hitos con fecha y marcado en verde si están logrados)
        const renderHitosPanel = () => {
          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-purple-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-star"></i> Esquema y Estadísticas de Hitos
                  </h5>
                  <p class="text-[10px] text-slate-400">Marca en verde los hitos alcanzados por el bebé o agrega nuevos logros</p>
                </div>
                <button type="button" onclick="openBabyMilestoneQuickModal('${activeDayKey}')" class="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                  <i class="fa-solid fa-plus"></i> Nuevo Hito
                </button>
              </div>

              <!-- KPIs de Hitos -->
              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-500/40">
                  <span class="text-[10px] text-emerald-200 font-semibold block">✔ Logrados</span>
                  <strong class="text-base font-black text-emerald-400">${dev.done}</strong>
                </div>
                <div class="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span class="text-[10px] text-slate-400 font-semibold block">⏳ Pendientes</span>
                  <strong class="text-base font-black text-amber-300">${Math.max(0, dev.total - dev.done)}</strong>
                </div>
                <div class="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span class="text-[10px] text-slate-400 font-semibold block">📊 Avance Total</span>
                  <strong class="text-base font-black text-purple-300">${dev.pct}% <span class="text-[10px] font-normal text-slate-400">(${dev.done}/${dev.total})</span></strong>
                </div>
              </div>

              <div class="h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div class="h-full bg-gradient-to-r from-emerald-500 to-purple-500 transition-all duration-300" style="width:${dev.pct}%"></div>
              </div>

              <!-- Listado completo de todos los hitos con fecha y marcado en verde -->
              <div class="space-y-2 pt-1">
                ${milestonesList.length > 0 ? milestonesList.map(m => {
                  const isDone = m.done === true;
                  const formattedDate = m.date && /^\d{4}-\d{2}-\d{2}$/.test(m.date)
                    ? formatHealthControlDate(m.date, { day: 'numeric', month: 'short', year: 'numeric' })
                    : (m.date || '');
                  return `
                    <div class="p-3 rounded-xl border transition-all flex items-center justify-between gap-2.5 ${isDone ? 'bg-emerald-950/35 border-emerald-500/60 shadow-sm' : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'}">
                      <div data-bt-toggle-milestone="${escapeHtml(m.id)}" class="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                        <span class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 transition-all active:scale-95 ${isDone ? 'bg-emerald-500 text-slate-950 shadow ring-2 ring-emerald-400/40' : 'bg-slate-950 border-2 border-slate-600 text-transparent hover:border-emerald-400'}">
                          <i class="fa-solid fa-check"></i>
                        </span>
                        <div class="min-w-0 flex-1">
                          <div class="flex items-center gap-1.5 flex-wrap">
                            <span class="text-xs font-bold ${isDone ? 'text-emerald-100' : 'text-slate-100'} truncate">${escapeHtml(m.title)}</span>
                            <span class="text-[9px] font-bold px-1.5 py-0.5 rounded ${isDone ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-500/40' : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'}">${escapeHtml(m.category || 'Desarrollo')}</span>
                            ${isDone ? '<span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">✔ Logrado</span>' : ''}
                          </div>
                          <p class="text-[10px] mt-0.5 ${isDone ? 'text-emerald-300 font-semibold' : 'text-slate-400'}">
                            ${isDone
                              ? `📅 Fecha del logro: <strong>${escapeHtml(formattedDate || todayStr)}</strong>`
                              : '⏳ Pendiente · Toca para marcar como logrado en verde'}
                          </p>
                        </div>
                      </div>
                      <button type="button" data-bt-del-milestone="${escapeHtml(m.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0" title="Eliminar hito">
                        <i class="fa-solid fa-trash-can"></i>
                      </button>
                    </div>
                  `;
                }).join('') : '<p class="text-center py-4 text-xs text-slate-500 italic">Añade hitos de desarrollo con el botón superior.</p>'}
              </div>
            </div>
          `;
        };

        container.innerHTML = `
          <!-- Barra selectora de Estadísticas de Cuidados e Hitos -->
          <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 shadow-lg space-y-2.5">
            <div>
              <h4 class="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
                <i class="fa-solid fa-chart-simple text-sky-400"></i>
                <span>Estadísticas de Cuidados e Hitos</span>
              </h4>
              <p class="text-[10px] text-slate-400">Selecciona una categoría para ver sus estadísticas y registros</p>
            </div>

            <div class="grid grid-cols-4 gap-1.5">
              <button type="button" data-bt-cuidados-tab="comida" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btCuidadosSubTab === 'comida' ? 'bg-amber-600 text-white shadow-md ring-1 ring-amber-400/50' : 'bg-amber-600/15 hover:bg-amber-600/25 text-amber-300 border border-amber-500/30'}">
                <i class="fa-solid fa-bottle-droplet text-[10px]"></i>
                <span>Comida</span>
              </button>
              <button type="button" data-bt-cuidados-tab="panal" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btCuidadosSubTab === 'panal' ? 'bg-teal-600 text-white shadow-md ring-1 ring-teal-400/50' : 'bg-teal-600/15 hover:bg-teal-600/25 text-teal-300 border border-teal-500/30'}">
                <i class="fa-solid fa-baby text-[10px]"></i>
                <span>Pañal</span>
              </button>
              <button type="button" data-bt-cuidados-tab="sueno" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btCuidadosSubTab === 'sueno' ? 'bg-indigo-600 text-white shadow-md ring-1 ring-indigo-400/50' : 'bg-indigo-600/15 hover:bg-indigo-600/25 text-indigo-300 border border-indigo-500/30'}">
                <i class="fa-solid fa-moon text-[10px]"></i>
                <span>Sueño</span>
              </button>
              <button type="button" data-bt-cuidados-tab="hitos" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btCuidadosSubTab === 'hitos' ? 'bg-purple-600 text-white shadow-md ring-1 ring-purple-400/50' : 'bg-purple-600/15 hover:bg-purple-600/25 text-purple-300 border border-purple-500/30'}">
                <i class="fa-solid fa-star text-[10px]"></i>
                <span>Hitos</span>
              </button>
            </div>
          </div>

          ${btCuidadosSubTab === 'comida' ? renderComidaPanel() : ''}
          ${btCuidadosSubTab === 'panal' ? renderPanalPanel() : ''}
          ${btCuidadosSubTab === 'sueno' ? renderSuenoPanel() : ''}
          ${btCuidadosSubTab === 'hitos' ? renderHitosPanel() : ''}
        `;

        updateBtSleepTimerDisplay();
      }

      let btSaludSubTab = 'control'; // 'control' | 'medicina' | 'curva' | 'vacunas' (el primero de la fila es 'control')
      let btSaludControlSubTab = 'upcoming'; // 'upcoming' | 'history'
      let btSaludControlStatsMode = 'month'; // 'month' | 'year' | 'history'
      let btSaludControlStatsDate = new Date();
      let btSaludMedSubTab = 'today'; // 'today' | 'treatments' | 'stats'
      let btSaludMedStatsMode = 'month'; // 'month' | 'year' | 'history'
      let btSaludMedStatsDate = new Date();
      let btExpandedBabyMedStats = new Set();

      function initBtGrowthChart(btState, canvasId = 'btGrowthCanvas') {
        if (btGrowthChart && typeof btGrowthChart.destroy === 'function') {
          btGrowthChart.destroy();
          btGrowthChart = null;
        }
        const canvas = document.getElementById(canvasId);
        if (!canvas || !btState || !Array.isArray(btState.growth) || btState.growth.length === 0) return;
        // Mediciones ordenadas por fecha (las sin fecha conservan su orden de ingreso)
        const growthData = btState.growth.slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
        let scrolledToEnd = false;

        const metric = btStore.growthChartMetric || 'all';
        const seriesDefs = {
          weight: { key: 'weight', label: 'Peso (kg)', unit: 'kg', stroke: '#38bdf8', fillTop: 'rgba(56, 189, 248, 0.30)', fillBottom: 'rgba(56, 189, 248, 0.02)' },
          height: { key: 'height', label: 'Altura (cm)', unit: 'cm', stroke: '#34d399', fillTop: 'rgba(52, 211, 153, 0.30)', fillBottom: 'rgba(52, 211, 153, 0.02)' },
          head:   { key: 'head',   label: 'Perímetro (cm)', unit: 'cm', stroke: '#a855f7', fillTop: 'rgba(168, 85, 247, 0.30)', fillBottom: 'rgba(168, 85, 247, 0.02)' }
        };

        const draw = () => {
          if (!canvas.isConnected) return;
          const parent = canvas.parentElement;
          const parentW = (parent && parent.clientWidth) ? parent.clientWidth - 16 : 340;
          // Ancho mínimo por medición para que se vean todos los meses; si no caben, el gráfico se desplaza horizontalmente
          const MIN_PER_POINT = 62;
          const cssWidth = Math.max(260, parentW, growthData.length * MIN_PER_POINT + 60);
          const cssHeight = Math.max(195, (parent && parent.clientHeight) ? parent.clientHeight - 16 : 220);
          const dpr = window.devicePixelRatio || 1;

          canvas.width = Math.round(cssWidth * dpr);
          canvas.height = Math.round(cssHeight * dpr);
          canvas.style.width = cssWidth + 'px';
          canvas.style.height = cssHeight + 'px';

          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, cssWidth, cssHeight);

          if (metric === 'all') {
            // Modo TODAS: graficar Peso (kg), Altura (cm) y Perímetro (cm) simultáneamente con leyenda superior
            const padLeft = 24;
            const padRight = 24;
            const padTop = 38;
            const padBottom = 34;
            const plotW = Math.max(60, cssWidth - padLeft - padRight);
            const plotH = Math.max(60, cssHeight - padTop - padBottom);

            // Leyenda superior
            const legendItems = [
              { text: 'Peso (kg)', color: '#38bdf8' },
              { text: 'Altura (cm)', color: '#34d399' },
              { text: 'Perímetro (cm)', color: '#a855f7' }
            ];
            ctx.font = 'bold 10px Inter, system-ui, sans-serif';
            ctx.textBaseline = 'middle';
            let lx = padLeft;
            legendItems.forEach(item => {
              ctx.beginPath();
              ctx.arc(lx + 4, 14, 4, 0, Math.PI * 2);
              ctx.fillStyle = item.color;
              ctx.fill();
              ctx.fillStyle = appTheme === 'light' ? '#0f172a' : '#e2e8f0';
              ctx.textAlign = 'left';
              ctx.fillText(item.text, lx + 12, 14);
              lx += ctx.measureText(item.text).width + 26;
            });

            // Líneas guía horizontales
            for (let i = 0; i <= 3; i++) {
              const y = padTop + (i / 3) * plotH;
              ctx.beginPath();
              ctx.strokeStyle = appTheme === 'light' ? 'rgba(100, 116, 139, 0.25)' : 'rgba(148, 163, 184, 0.14)';
              ctx.lineWidth = 1;
              ctx.setLineDash([3, 3]);
              ctx.moveTo(padLeft, y);
              ctx.lineTo(padLeft + plotW, y);
              ctx.stroke();
              ctx.setLineDash([]);
            }

            // Bandas verticales para separar claramente Altura (arriba), Perímetro (medio) y Peso (abajo)
            const bands = {
              height: { top: padTop + plotH * 0.04, bottom: padTop + plotH * 0.30 },
              head:   { top: padTop + plotH * 0.38, bottom: padTop + plotH * 0.64 },
              weight: { top: padTop + plotH * 0.72, bottom: padTop + plotH * 0.96 }
            };

            ['height', 'head', 'weight'].forEach(k => {
              const def = seriesDefs[k];
              const band = bands[k];
              const pts = growthData
                .map((g, idx) => ({
                  idx,
                  label: g.label || (`M${idx + 1}`),
                  val: parseFloat(g[k])
                }))
                .filter(p => Number.isFinite(p.val));

              if (pts.length === 0) return;
              const vals = pts.map(p => p.val);
              let minV = Math.min(...vals);
              let maxV = Math.max(...vals);
              if (minV === maxV) {
                minV -= 1;
                maxV += 1;
              }

              const coords = pts.map((p, i) => {
                const x = pts.length === 1
                  ? padLeft + plotW / 2
                  : padLeft + (i / (pts.length - 1)) * plotW;
                const norm = (p.val - minV) / (maxV - minV || 1);
                const y = band.bottom - norm * (band.bottom - band.top);
                return { x, y, ...p };
              });

              if (coords.length > 1) {
                ctx.beginPath();
                coords.forEach((pt, idx) => {
                  if (idx === 0) ctx.moveTo(pt.x, pt.y);
                  else {
                    const prev = coords[idx - 1];
                    const cx = (prev.x + pt.x) / 2;
                    ctx.bezierCurveTo(cx, prev.y, cx, pt.y, pt.x, pt.y);
                  }
                });
                ctx.strokeStyle = def.stroke;
                ctx.lineWidth = 2.4;
                ctx.lineCap = 'round';
                ctx.stroke();
              }

              coords.forEach(pt => {
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
                ctx.fillStyle = def.stroke;
                ctx.fill();
                ctx.lineWidth = 1.5;
                ctx.strokeStyle = appTheme === 'light' ? '#ffffff' : '#0f172a';
                ctx.stroke();

                ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'bottom';
                ctx.fillStyle = def.stroke;
                ctx.fillText(`${pt.val}${def.unit}`, pt.x, pt.y - 5);
              });
            });

            // Etiquetas del eje X
            const totalN = growthData.length;
            growthData.forEach((g, idx) => {
              const x = totalN === 1
                ? padLeft + plotW / 2
                : padLeft + (idx / (totalN - 1)) * plotW;
              const lbl = g.label || (`M${idx + 1}`);
              const shortLbl = String(lbl).length > 10 ? String(lbl).slice(0, 9) + '…' : String(lbl);
              ctx.font = 'bold 10px Inter, system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'top';
              ctx.fillStyle = appTheme === 'light' ? '#334155' : '#cbd5e1';
              ctx.fillText(shortLbl, x, padTop + plotH + 8);
            });

            ctx.restore();
            return;
          }

          // Modo individual: Peso (kg), Altura (cm) o Perímetro (cm)
          const metricMeta = seriesDefs[metric] || seriesDefs.weight;
          const dataPoints = growthData
            .map((g, idx) => ({
              label: g.label || (`M${idx + 1}`),
              date: g.date || '',
              val: parseFloat(g[metricMeta.key])
            }))
            .filter(p => Number.isFinite(p.val));

          if (dataPoints.length === 0) {
            ctx.restore();
            return;
          }

          const padLeft = 42;
          const padRight = 20;
          const padTop = 26;
          const padBottom = 34;
          const plotW = Math.max(60, cssWidth - padLeft - padRight);
          const plotH = Math.max(60, cssHeight - padTop - padBottom);

          const vals = dataPoints.map(p => p.val);
          let minVal = Math.min(...vals);
          let maxVal = Math.max(...vals);
          if (minVal === maxVal) {
            const delta = Math.max(1, Math.round(minVal * 0.1 * 10) / 10);
            minVal = Math.max(0, minVal - delta);
            maxVal = maxVal + delta;
          } else {
            const spread = maxVal - minVal;
            minVal = Math.max(0, Math.floor((minVal - spread * 0.15) * 10) / 10);
            maxVal = Math.ceil((maxVal + spread * 0.15) * 10) / 10;
          }

          const gridSteps = 4;
          ctx.font = 'bold 10px Inter, system-ui, sans-serif';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';

          for (let i = 0; i <= gridSteps; i++) {
            const ratio = i / gridSteps;
            const y = padTop + plotH - ratio * plotH;
            const valLabel = (minVal + ratio * (maxVal - minVal)).toFixed(1);

            ctx.beginPath();
            ctx.strokeStyle = appTheme === 'light' ? 'rgba(100, 116, 139, 0.25)' : 'rgba(148, 163, 184, 0.14)';
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.moveTo(padLeft, y);
            ctx.lineTo(padLeft + plotW, y);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = appTheme === 'light' ? '#475569' : '#94a3b8';
            ctx.fillText(`${valLabel}`, padLeft - 6, y);
          }

          const coords = dataPoints.map((p, i) => {
            const x = dataPoints.length === 1
              ? padLeft + plotW / 2
              : padLeft + (i / (dataPoints.length - 1)) * plotW;
            const norm = (p.val - minVal) / (maxVal - minVal || 1);
            const y = padTop + plotH - norm * plotH;
            return { x, y, ...p };
          });

          if (coords.length > 1) {
            const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
            grad.addColorStop(0, metricMeta.fillTop);
            grad.addColorStop(1, metricMeta.fillBottom);

            ctx.beginPath();
            ctx.moveTo(coords[0].x, padTop + plotH);
            coords.forEach((pt, idx) => {
              if (idx === 0) ctx.lineTo(pt.x, pt.y);
              else {
                const prev = coords[idx - 1];
                const cx = (prev.x + pt.x) / 2;
                ctx.bezierCurveTo(cx, prev.y, cx, pt.y, pt.x, pt.y);
              }
            });
            ctx.lineTo(coords[coords.length - 1].x, padTop + plotH);
            ctx.closePath();
            ctx.fillStyle = grad;
            ctx.fill();

            ctx.beginPath();
            coords.forEach((pt, idx) => {
              if (idx === 0) ctx.moveTo(pt.x, pt.y);
              else {
                const prev = coords[idx - 1];
                const cx = (prev.x + pt.x) / 2;
                ctx.bezierCurveTo(cx, prev.y, cx, pt.y, pt.x, pt.y);
              }
            });
            ctx.strokeStyle = metricMeta.stroke;
            ctx.lineWidth = 2.75;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
          }

          coords.forEach((pt, idx) => {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
            ctx.fillStyle = metricMeta.stroke;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = appTheme === 'light' ? '#ffffff' : '#0f172a';
            ctx.stroke();

            const valText = `${pt.val}${metricMeta.unit}`;
            ctx.font = 'bold 10px Inter, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillStyle = appTheme === 'light' ? '#0f172a' : '#f8fafc';
            ctx.fillText(valText, pt.x, Math.max(12, pt.y - 7));

            {
              ctx.font = 'bold 10px Inter, system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'top';
              ctx.fillStyle = appTheme === 'light' ? '#334155' : '#cbd5e1';
              const shortLbl = String(pt.label).length > 10 ? String(pt.label).slice(0, 9) + '…' : String(pt.label);
              ctx.fillText(shortLbl, pt.x, padTop + plotH + 8);
            }
          });

          ctx.restore();
        };

        draw();
        const chartParent = canvas.parentElement;
        if (chartParent && !scrolledToEnd) {
          chartParent.scrollLeft = chartParent.scrollWidth;
          scrolledToEnd = true;
        }
        const onResize = () => draw();
        window.addEventListener('resize', onResize);
        btGrowthChart = {
          destroy() {
            window.removeEventListener('resize', onResize);
          }
        };
      }

      function renderBtSalud(container) {
        const btState = getCurrentBaby();
        const vax = getBtVaxStats(btState);
        const todayStr = getTodayDateKey();
        const metric = btStore.growthChartMetric || 'all';
        if (!btState.health.medLogs) btState.health.medLogs = {};

        const vaccinesList = Array.isArray(btState.health.vaccines) ? btState.health.vaccines : [];
        const medControls = Array.isArray(btState.health.medicalControls) ? btState.health.medicalControls : [];
        const medications = Array.isArray(btState.health.medications) ? btState.health.medications : [];
        const growthList = Array.isArray(btState.growth) ? btState.growth : [];

        // Sub-vista 1: VACUNAS
        const renderVacunasPanel = () => {
          const pctVax = vax.total > 0 ? Math.round((vax.done / vax.total) * 100) : 0;
          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-emerald-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  ${(() => {
                    const _lang = (typeof window.getOmniTaskLang === 'function') ? window.getOmniTaskLang() : 'es';
                    const _hc = (typeof holidaysCountry !== 'undefined' && holidaysCountry) ? holidaysCountry : (localStorage.getItem('cal_holidays_country') || 'auto');
                    let _isChile = (_hc === 'CL');
                    if (_hc === 'auto') {
                      const _tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) { return ''; } })();
                      _isChile = (_lang === 'es') && /Santiago|Punta_Arenas|Easter/i.test(_tz);
                    }
                    if (_lang !== 'es') _isChile = false;
                    return _isChile
                      ? `<h5 class="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5"><i class="fa-solid fa-syringe"></i> Esquema PNI Chile (MINSAL) y Vacunas</h5><p class="text-[10px] text-slate-400">Calendario oficial PNI actualizado (sin Rotavirus; incluye Meningocócica B y VRS). Usa «+ Nueva Vacuna» para vacunas complementarias.</p>`
                      : `<h5 class="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5"><i class="fa-solid fa-syringe"></i> Esquema Pediátrico de Vacunas (Referencia OMS)</h5><p class="text-[10px] text-slate-400">Calendario pediátrico adaptable por país. Usa «+ Nueva Vacuna» para agregar o ajustar según tu pediatra.</p>`;
                  })()}
                </div>
                <button type="button" onclick="openBabyVaccineQuickModal('${btSelectedDateKey}')" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                  <i class="fa-solid fa-plus"></i> Nueva Vacuna
                </button>
              </div>

              <!-- KPIs de Vacunas -->
              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-500/40">
                  <span class="text-[10px] text-emerald-200 font-semibold block">✔ Tomadas / Aplicadas</span>
                  <strong class="text-base font-black text-emerald-400">${vax.done}</strong>
                </div>
                <div class="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span class="text-[10px] text-slate-400 font-semibold block">⏳ Pendientes</span>
                  <strong class="text-base font-black text-amber-300">${Math.max(0, vax.total - vax.done)}</strong>
                </div>
                <div class="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span class="text-[10px] text-slate-400 font-semibold block">📊 Avance Total</span>
                  <strong class="text-base font-black text-sky-300">${pctVax}% <span class="text-[10px] font-normal text-slate-400">(${vax.done}/${vax.total})</span></strong>
                </div>
              </div>

              <div class="h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300" style="width:${pctVax}%"></div>
              </div>

              <!-- Listado completo de todas las vacunas con fecha y marcado en verde -->
              <div class="space-y-2 pt-1">
                ${vaccinesList.map(v => {
                  const isDone = v.done === true;
                  const formattedDate = v.date
                    ? formatHealthControlDate(v.date, { day: 'numeric', month: 'short', year: 'numeric' })
                    : '';
                  return `
                    <div class="p-3 rounded-xl border transition-all flex items-center justify-between gap-2.5 ${isDone ? 'bg-emerald-950/35 border-emerald-500/60 shadow-sm' : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'}">
                      <div class="flex items-center gap-2.5 min-w-0 flex-1">
                        <button type="button" data-bt-quick-toggle-vax="${escapeHtml(v.id)}" title="${isDone ? 'Desmarcar vacuna' : 'Marcar vacuna como aplicada en verde'}" class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 transition-all active:scale-95 ${isDone ? 'bg-emerald-500 text-slate-950 shadow ring-2 ring-emerald-400/40' : 'bg-slate-950 border-2 border-slate-600 text-transparent hover:border-emerald-400'}">
                          <i class="fa-solid fa-check"></i>
                        </button>
                        <div data-bt-open-vaccine="${escapeHtml(v.id)}" class="min-w-0 flex-1 cursor-pointer">
                          <div class="flex items-center gap-1.5 flex-wrap">
                            <span class="text-xs font-bold ${isDone ? 'text-emerald-100' : 'text-slate-100'} truncate">${escapeHtml(v.name)}</span>
                            <span class="text-[9px] font-bold px-1.5 py-0.5 rounded ${isDone ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-500/40' : 'bg-slate-800 text-slate-300 border border-slate-700'}">${escapeHtml(v.age || 'Vacuna')}</span>
                            ${isDone ? '<span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">✔ Aplicada</span>' : ''}
                          </div>
                          <p class="text-[10px] mt-0.5 ${isDone ? 'text-emerald-300 font-semibold' : 'text-slate-400'}">
                            ${isDone
                              ? `📅 Fecha: <strong>${escapeHtml(formattedDate || v.date || todayStr)}</strong>${v.location ? ` · 🏥 ${escapeHtml(v.location)}` : ''}`
                              : '📅 Pendiente · Toca para registrar fecha o marca el cuadro'}
                          </p>
                          ${v.notes ? `<p class="text-[10px] text-slate-300 italic truncate mt-0.5">${escapeHtml(v.notes)}</p>` : ''}
                        </div>
                      </div>
                      <button type="button" data-bt-open-vaccine="${escapeHtml(v.id)}" class="px-2.5 py-1.5 rounded-lg text-[10px] font-bold shrink-0 transition-all active:scale-95 ${isDone ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-200 hover:bg-emerald-500/30' : 'bg-sky-600 hover:bg-sky-500 text-white shadow'}">
                        ${isDone ? '📅 Fecha' : 'Poner Fecha'}
                      </button>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        };

        // Sub-vista 2: CONTROLES MÉDICOS (Próximos más cercanos + Historial por Mes, Año e Histórico)
        const renderControlesPanel = () => {
          const upcomingControls = medControls
            .filter(c => c && c.date >= todayStr)
            .slice()
            .sort((a, b) => `${a.date} ${a.time || '10:00'}`.localeCompare(`${b.date} ${b.time || '10:00'}`));

          const selYear = btSaludControlStatsDate.getFullYear();
          const selMonth = btSaludControlStatsDate.getMonth();
          const selMonthKey = formatDateKey(selYear, selMonth, 1).slice(0, 7);
          const periodTitle = btSaludControlStatsMode === 'month'
            ? `${monthNames[selMonth]} ${selYear}`
            : String(selYear);

          let periodControls = medControls.slice();
          if (btSaludControlStatsMode === 'month') {
            periodControls = periodControls.filter(c => c && String(c.date || '').slice(0, 7) === selMonthKey);
          } else if (btSaludControlStatsMode === 'year') {
            periodControls = periodControls.filter(c => c && Number(String(c.date || '').slice(0, 4)) === selYear);
          }
          periodControls.sort((a, b) => `${b.date} ${b.time || '10:00'}`.localeCompare(`${a.date} ${a.time || '10:00'}`));

          const attendedCount = periodControls.filter(c => c.attended === true).length;
          const pendingCount = periodControls.length - attendedCount;
          const upcomingInPeriod = periodControls.filter(c => c.date >= todayStr).length;

          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-indigo-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-calendar-check"></i> Controles Médicos del Bebé
                  </h5>
                  <p class="text-[10px] text-slate-400">Controles más cercanos e historial por mes, año e histórico</p>
                </div>
                <button type="button" onclick="openBabyControlModal('${btSelectedDateKey}')" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                  <i class="fa-solid fa-plus"></i> Agendar Control
                </button>
              </div>

              <!-- Sub-pestañas de Control: Próximos controles vs Historial / Estadísticas -->
              <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                <button type="button" data-bt-control-subtab="upcoming" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludControlSubTab === 'upcoming' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Próximos controles (${upcomingControls.length})
                </button>
                <button type="button" data-bt-control-subtab="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludControlSubTab === 'history' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Historial y Estadísticas (${medControls.length})
                </button>
              </div>

              ${btSaludControlSubTab === 'upcoming' ? `
                <div class="space-y-2">
                  <h6 class="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">Controles más cercanos</h6>
                  ${upcomingControls.length > 0 ? upcomingControls.map(c => {
                    const spec = BT_CONTROL_SPECIALTIES[c.type] || BT_CONTROL_SPECIALTIES.cita_medica;
                    const specLabel = c.type === 'otro' && c.customType ? c.customType : spec.name;
                    const attended = c.attended === true;
                    return `
                      <div class="p-3 rounded-xl border ${attended ? 'border-emerald-500/60 bg-emerald-950/25' : 'border-indigo-800/60 bg-indigo-950/20'} space-y-2">
                        <div class="flex items-start justify-between gap-2">
                          <div class="flex items-start gap-2.5 min-w-0">
                            <span class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${spec.badge}">
                              <i class="fa-solid ${spec.icon} text-xs"></i>
                            </span>
                            <div class="min-w-0">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <h4 class="font-bold text-xs text-slate-100">${escapeHtml(specLabel)}</h4>
                                ${attended ? '<span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">✔ Realizado</span>' : '<span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">Próximo</span>'}
                              </div>
                              <p class="mt-0.5 text-[11px] text-indigo-200 font-semibold">📅 ${escapeHtml(formatHealthControlDate(c.date))} · 🕒 ${escapeHtml(formatTime(c.time || '10:00'))}</p>
                              ${c.doctor ? `<p class="mt-0.5 text-[11px] text-slate-300">🩺 ${escapeHtml(c.doctor)}</p>` : ''}
                              ${c.notes ? `<p class="mt-0.5 text-[11px] text-slate-400 italic">${escapeHtml(c.notes)}</p>` : ''}
                            </div>
                          </div>
                          <div class="flex items-center gap-1 shrink-0">
                            <button type="button" onclick="openBabyControlModal(${jsArg(c.date)}, ${jsArg(c.id)})" class="p-1.5 text-slate-400 hover:text-indigo-300" title="Editar control"><i class="fa-solid fa-pen"></i></button>
                            <button type="button" data-bt-del-medcontrol="${escapeHtml(c.id)}" class="p-1.5 text-slate-500 hover:text-red-400" title="Eliminar control"><i class="fa-solid fa-trash-can"></i></button>
                          </div>
                        </div>
                        <button type="button" data-bt-toggle-medcontrol="${escapeHtml(c.id)}" class="w-full flex items-center justify-center gap-2 py-1.5 rounded-lg text-xs font-bold border transition-all active:scale-95 ${attended ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300' : 'bg-indigo-500/15 border-indigo-500/40 text-indigo-200 hover:bg-indigo-500/25'}">
                          <i class="fa-solid ${attended ? 'fa-circle-check' : 'fa-circle'}"></i>
                          <span>${attended ? 'Asistió al control' : 'Marcar como asistido'}</span>
                        </button>
                      </div>
                    `;
                  }).join('') : `
                    <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1.5">
                      <i class="fa-solid fa-calendar-check text-2xl text-slate-600"></i>
                      <p class="text-xs text-slate-400">No hay próximos controles programados para el bebé.</p>
                    </div>
                  `}
                </div>
              ` : `
                <div class="space-y-3">
                  <!-- Selector Mes / Año / Histórico -->
                  <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                    <button type="button" data-bt-control-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludControlStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                    <button type="button" data-bt-control-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludControlStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                    <button type="button" data-bt-control-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludControlStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                  </div>

                  ${btSaludControlStatsMode !== 'history' ? `
                    <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                      <button type="button" data-bt-control-period-delta="-1" class="min-h-8 min-w-8 text-indigo-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                      <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(periodTitle)}</h4>
                      <button type="button" data-bt-control-period-delta="1" class="min-h-8 min-w-8 text-indigo-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                    </div>
                  ` : ''}

                  <!-- KPIs del periodo -->
                  <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-indigo-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🩺 Registrados</span>
                      <strong class="text-base font-black text-indigo-300">${periodControls.length}</strong>
                    </div>
                    <div class="bg-emerald-950/25 p-2.5 rounded-xl border border-emerald-500/30">
                      <span class="text-[10px] text-emerald-200 font-semibold block">✔ Realizados</span>
                      <strong class="text-base font-black text-emerald-400">${attendedCount}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">Pendientes / Próx.</span>
                      <strong class="text-base font-black text-amber-300">${pendingCount} <span class="text-[10px] font-normal text-slate-400">(${upcomingInPeriod})</span></strong>
                    </div>
                  </div>

                  <!-- Lista de controles del periodo -->
                  <div class="space-y-1.5">
                    ${periodControls.length > 0 ? periodControls.map(c => {
                      const spec = BT_CONTROL_SPECIALTIES[c.type] || BT_CONTROL_SPECIALTIES.cita_medica;
                      const specLabel = c.type === 'otro' && c.customType ? c.customType : spec.name;
                      const attended = c.attended === true;
                      return `
                        <div class="p-2.5 rounded-xl border ${attended ? 'bg-emerald-950/20 border-emerald-500/50' : 'bg-slate-900 border-slate-800'} flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${spec.badge}">
                              <i class="fa-solid ${spec.icon} text-xs"></i>
                            </span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100 truncate">${escapeHtml(specLabel)}</span>
                                ${attended ? '<span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">✔ Asistió</span>' : '<span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">Pendiente</span>'}
                              </div>
                              <p class="text-[10px] text-indigo-200 mt-0.5 capitalize">📅 ${escapeHtml(formatHealthControlDate(c.date))} · 🕒 ${escapeHtml(formatTime(c.time || '10:00'))}${c.doctor ? ` · 🩺 ${escapeHtml(c.doctor)}` : ''}</p>
                              ${c.notes ? `<p class="text-[10px] text-slate-400 italic mt-0.5 truncate">${escapeHtml(c.notes)}</p>` : ''}
                            </div>
                          </div>
                          <div class="flex items-center gap-1 shrink-0">
                            <button type="button" data-bt-toggle-medcontrol="${escapeHtml(c.id)}" class="px-2 py-1 rounded text-[10px] font-bold border transition-colors ${attended ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'}">
                              ${attended ? 'Asistió' : 'Marcar'}
                            </button>
                            <button type="button" onclick="openBabyControlModal(${jsArg(c.date)}, ${jsArg(c.id)})" class="p-1.5 text-slate-400 hover:text-indigo-300" title="Editar control"><i class="fa-solid fa-pen"></i></button>
                            <button type="button" data-bt-del-medcontrol="${escapeHtml(c.id)}" class="p-1.5 text-slate-500 hover:text-red-400" title="Eliminar control"><i class="fa-solid fa-trash-can"></i></button>
                          </div>
                        </div>
                      `;
                    }).join('') : '<p class="text-center py-4 text-slate-500 text-xs italic">No hay controles registrados en este periodo.</p>'}
                  </div>
                </div>
              `}
            </div>
          `;
        };

        // Sub-vista 3: MEDICINA (Hoy, Tratamientos y Estadísticas)
        const renderMedicinaPanel = () => {
          const todayDoses = getBabyDosesForDate(btState, todayStr);
          const now = new Date();
          const selYear = btSaludMedStatsDate.getFullYear();
          const selMonth = btSaludMedStatsDate.getMonth();
          const periodTitle = btSaludMedStatsMode === 'month'
            ? `${monthNames[selMonth]} ${selYear}`
            : String(selYear);

          // Calcular estadísticas de medicamentos del bebé en el rango
          let rangeStart, rangeEnd;
          if (btSaludMedStatsMode === 'month') {
            rangeStart = new Date(selYear, selMonth, 1);
            rangeEnd = new Date(selYear, selMonth + 1, 0);
          } else if (btSaludMedStatsMode === 'year') {
            rangeStart = new Date(selYear, 0, 1);
            rangeEnd = new Date(selYear, 11, 31);
          } else {
            let earliest = null, latest = null;
            medications.forEach(med => {
              const [y, m, d] = String(med.startDate || '').split('-').map(Number);
              if (!y || !m || !d) return;
              const s = new Date(y, m - 1, d);
              const e = new Date(y, m - 1, d + Math.max(Number(med.duration) || 1, 1) - 1);
              if (!earliest || s < earliest) earliest = s;
              if (!latest || e > latest) latest = e;
            });
            rangeStart = earliest || new Date(now.getFullYear(), now.getMonth(), now.getDate());
            rangeEnd = latest || rangeStart;
          }

          const medGroups = new Map();
          if (medications.length > 0) {
            const cursor = new Date(rangeStart);
            let guard = 0;
            while (cursor <= rangeEnd && guard < 1500) {
              const dKey = formatDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
              getBabyDosesForDate(btState, dKey).forEach(({ med, doseId, time }) => {
                const [hh, mm] = (time || '08:00').split(':').map(Number);
                const sched = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), hh || 0, mm || 0);
                const taken = !!(btState.health.medLogs && btState.health.medLogs[`${dKey}_${doseId}`]);
                const status = taken ? 'taken' : (sched <= now ? 'missed' : 'upcoming');
                if (!medGroups.has(med.id)) medGroups.set(med.id, { med, taken: 0, missed: 0, upcoming: 0, items: [] });
                const grp = medGroups.get(med.id);
                grp[status] += 1;
                grp.items.push({ dateKey: dKey, time, status, logKey: `${dKey}_${doseId}` });
              });
              cursor.setDate(cursor.getDate() + 1);
              guard += 1;
            }
          }

          const medTotals = Array.from(medGroups.values()).reduce((acc, g) => ({
            taken: acc.taken + g.taken,
            missed: acc.missed + g.missed,
            upcoming: acc.upcoming + g.upcoming
          }), { taken: 0, missed: 0, upcoming: 0 });
          const adhPct = (medTotals.taken + medTotals.missed) > 0
            ? `${Math.round((medTotals.taken / (medTotals.taken + medTotals.missed)) * 100)}%`
            : '—';

          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-blue-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h5 class="text-xs font-black uppercase tracking-wider text-blue-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-pills"></i> Medicamentos del Bebé
                  </h5>
                  <p class="text-[10px] text-slate-400">Tomas para hoy, tratamientos activos y estadísticas de adherencia</p>
                </div>
                <button type="button" onclick="openBabyMedModal('${btSelectedDateKey}')" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                  <i class="fa-solid fa-plus"></i> Nuevo Medicamento
                </button>
              </div>

              <!-- Sub-pestañas: Hoy | Tratamientos | Estadísticas -->
              <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                <button type="button" data-bt-med-subtab="today" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedSubTab === 'today' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Hoy (${todayDoses.length})
                </button>
                <button type="button" data-bt-med-subtab="treatments" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedSubTab === 'treatments' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Tratamientos (${medications.length})
                </button>
                <button type="button" data-bt-med-subtab="stats" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedSubTab === 'stats' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">
                  Estadísticas
                </button>
              </div>

              ${btSaludMedSubTab === 'today' ? `
                <div class="space-y-2.5">
                  <div class="rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 p-3 shadow">
                    <p class="text-[10px] font-bold uppercase tracking-wider text-blue-100">Medicamentos para Hoy</p>
                    <p class="text-xs font-black text-white capitalize mt-0.5">${escapeHtml(formatHealthControlDate(todayStr, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p>
                  </div>
                  ${todayDoses.length > 0 ? `
                    <div class="space-y-1.5">
                      ${todayDoses.map(dose => {
                        const logKey = `${todayStr}_${dose.doseId}`;
                        const isTaken = !!(btState.health.medLogs && btState.health.medLogs[logKey]);
                        return `
                          <div class="p-2.5 rounded-xl border ${isTaken ? 'bg-emerald-950/30 border-emerald-500/60' : 'bg-slate-900 border-slate-800'} flex items-center justify-between gap-2 text-xs">
                            <div class="flex items-center gap-2.5 min-w-0 flex-1">
                              <span class="font-mono font-bold ${isTaken ? 'text-emerald-300' : 'text-blue-300'} text-xs shrink-0">${escapeHtml(formatTime(dose.time))}</span>
                              <div class="min-w-0 flex-1">
                                <span class="block font-bold ${isTaken ? 'ot-line-through text-slate-400' : 'text-slate-100'} truncate">${escapeHtml(dose.med.name)}</span>
                                <span class="block text-[10px] text-slate-400 mt-0.5">${escapeHtml(formatMedicationDoseDetails(dose.med))} · cada ${escapeHtml(dose.med.frequency)}h</span>
                              </div>
                            </div>
                            <button type="button" data-bt-toggle-babydose="${escapeHtml(logKey)}" class="px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-bold text-xs transition-all active:scale-95 shrink-0 ${isTaken ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300' : 'bg-blue-600 hover:bg-blue-500 text-white border-transparent shadow'}">
                              <i class="fa-solid ${isTaken ? 'fa-circle-check text-emerald-400' : 'fa-circle text-white'}"></i>
                              <span>${isTaken ? 'Tomada' : 'Dar Toma'}</span>
                            </button>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  ` : `
                    <div class="rounded-xl border border-slate-800 bg-slate-900/50 py-6 text-center space-y-1">
                      <i class="fa-solid fa-circle-check text-2xl text-slate-600"></i>
                      <p class="text-xs text-slate-400">No hay tomas de medicamentos programadas para hoy.</p>
                    </div>
                  `}
                </div>
              ` : btSaludMedSubTab === 'treatments' ? `
                <div class="space-y-2">
                  ${medications.length > 0 ? medications.map(m => `
                    <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs">
                      <div class="flex items-center justify-between gap-2">
                        <h4 class="font-extrabold text-sm text-slate-100 flex items-center gap-1.5">
                          <i class="fa-solid fa-prescription-bottle-medical text-blue-400 text-xs"></i>
                          <span>${escapeHtml(m.name)}</span>
                        </h4>
                        <div class="flex items-center gap-1">
                          <button type="button" onclick="openBabyMedModal(${jsArg(m.startDate)}, ${jsArg(m.id)})" class="p-1.5 text-slate-400 hover:text-blue-300 rounded" title="Editar tratamiento"><i class="fa-solid fa-pen"></i></button>
                          <button type="button" data-bt-del-babymed="${escapeHtml(m.id)}" class="p-1.5 text-slate-400 hover:text-red-400 rounded" title="Eliminar tratamiento"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                      </div>
                      <div class="text-[11px] text-slate-400 space-y-0.5">
                        <p><strong class="text-slate-300">Dosis:</strong> ${escapeHtml(m.calculatedDoseStr ? `${m.doseVal || m.dose} ${m.doseUnit || ''} (${m.calculatedDoseStr}) - Frasco: ${m.formType}` : `${m.doseVal ? `${m.doseVal} ${m.doseUnit || ''}` : m.dose}${m.formType ? ` (Frasco: ${m.formType})` : ''}`)}</p>
                        <p><strong class="text-slate-300">Horarios:</strong> Cada ${escapeHtml(m.frequency)} horas desde las ${escapeHtml(formatTime(m.time || '08:00'))}</p>
                        <p><strong class="text-slate-300">Duración:</strong> ${escapeHtml(m.duration)} días (Inicio: ${escapeHtml(m.startDate)})</p>
                        ${m.notes ? `<p class="italic text-slate-400 pt-0.5">"${escapeHtml(m.notes)}"</p>` : ''}
                      </div>
                    </div>
                  `).join('') : `
                    <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1">
                      <i class="fa-solid fa-pills text-2xl text-slate-600"></i>
                      <p class="text-xs text-slate-400">Aún no has registrado ningún tratamiento o medicamento para el bebé.</p>
                    </div>
                  `}
                </div>
              ` : `
                <div class="space-y-3">
                  <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                    <button type="button" data-bt-med-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                    <button type="button" data-bt-med-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                    <button type="button" data-bt-med-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btSaludMedStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                  </div>

                  ${btSaludMedStatsMode !== 'history' ? `
                    <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                      <button type="button" data-bt-med-period-delta="-1" class="min-h-8 min-w-8 text-blue-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                      <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(periodTitle)}</h4>
                      <button type="button" data-bt-med-period-delta="1" class="min-h-8 min-w-8 text-blue-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                    </div>
                  ` : ''}

                  <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                      <span class="text-[10px] text-slate-400 font-semibold block">💊 Total Tomas</span>
                      <strong class="text-sm font-black text-blue-300">${medTotals.taken + medTotals.missed + medTotals.upcoming}</strong>
                    </div>
                    <div class="bg-emerald-950/25 p-2.5 rounded-xl border border-emerald-500/30">
                      <span class="text-[10px] text-emerald-200 font-semibold block">✔ Tomadas</span>
                      <strong class="text-sm font-black text-emerald-400">${medTotals.taken}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-rose-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">✖ Sin tomar</span>
                      <strong class="text-sm font-black text-rose-300">${medTotals.missed}</strong>
                    </div>
                    <div class="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">⏳ Próximas</span>
                      <strong class="text-sm font-black text-amber-300">${medTotals.upcoming}</strong>
                    </div>
                    <div class="col-span-2 sm:col-span-1 bg-slate-900/90 p-2.5 rounded-xl border border-teal-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🎯 Adherencia</span>
                      <strong class="text-sm font-black text-teal-300">${adhPct}</strong>
                    </div>
                  </div>

                  <div class="space-y-2">
                    ${medGroups.size > 0 ? Array.from(medGroups.entries()).map(([id, grp]) => {
                      const total = grp.taken + grp.missed + grp.upcoming;
                      const grpPct = (grp.taken + grp.missed) > 0 ? `${Math.round((grp.taken / (grp.taken + grp.missed)) * 100)}%` : '—';
                      const expanded = btExpandedBabyMedStats.has(id);
                      const statusBadge = {
                        taken: '<span class="font-bold text-emerald-300">✔ Tomada</span>',
                        missed: '<span class="font-bold text-rose-300">✖ Sin tomar</span>',
                        upcoming: '<span class="font-bold text-amber-300">Próxima</span>'
                      };
                      return `
                        <div class="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
                          <button type="button" data-bt-toggle-medstat-exp="${escapeHtml(id)}" class="w-full flex items-center justify-between gap-2 p-2.5 text-left hover:bg-slate-800/70 transition-colors">
                            <span class="text-xs font-bold text-slate-100 truncate">${escapeHtml(grp.med.name)} <span class="text-[10px] text-blue-300 font-normal">(${escapeHtml(grp.med.dose)})</span></span>
                            <span class="text-[10px] text-slate-400 whitespace-nowrap flex items-center gap-2">
                              <span>${grp.taken} de ${total} · <strong class="text-teal-300">${grpPct}</strong></span>
                              <i class="fa-solid fa-chevron-right text-[10px] transition-transform ${expanded ? 'rotate-90' : ''}"></i>
                            </span>
                          </button>
                          <div class="${expanded ? 'block' : 'hidden'} border-t border-slate-800 p-2 space-y-1 max-h-56 overflow-y-auto bg-slate-950/60">
                            ${grp.items.map(it => `
                              <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900 border border-slate-800 text-[10px]">
                                <span class="text-slate-300 capitalize">${escapeHtml(formatHealthControlDate(it.dateKey, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))} · ${escapeHtml(formatTime(it.time))}</span>
                                ${statusBadge[it.status]}
                              </div>
                            `).join('')}
                          </div>
                        </div>
                      `;
                    }).join('') : '<p class="text-center py-4 text-slate-500 text-xs italic">Aún no hay estadísticas de medicamentos para mostrar.</p>'}
                  </div>
                </div>
              `}
            </div>
          `;
        };

        // Sub-vista 4: CURVA DE CRECIMIENTO (Opciones: Todas, Peso (kg), Altura (cm), Perímetro (cm))
        const renderCurvaPanel = () => {
          const lastG = growthList.length > 0 ? growthList[growthList.length - 1] : null;
          return `
            <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-sky-500/40 shadow-lg space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div class="flex items-center gap-2">
                  <span class="w-7 h-7 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 text-xs">
                    <i class="fa-solid fa-chart-line"></i>
                  </span>
                  <div>
                    <h4 class="text-xs font-black uppercase tracking-wider text-slate-100">📈 Curva de Crecimiento (${growthList.length})</h4>
                    <p class="text-[10px] text-slate-400">
                      ${lastG ? `Última (${escapeHtml(lastG.label)}): <strong class="text-sky-300">${escapeHtml(lastG.weight)} kg</strong> · <strong class="text-emerald-300">${escapeHtml(lastG.height)} cm</strong> · <strong class="text-purple-300">${escapeHtml(lastG.head)} cm</strong>` : 'Seguimiento de Peso, Altura y Perímetro Cefálico'}
                    </p>
                  </div>
                </div>
                <button type="button" onclick="openBabyGrowthQuickModal('${btSelectedDateKey}')" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-[10px] font-bold shadow flex items-center gap-1.5 active:scale-95">
                  <i class="fa-solid fa-plus"></i> Nueva Medición
                </button>
              </div>

              <!-- Selector de métrica del gráfico: Todas | Peso (kg) | Altura (cm) | Perímetro (cm) -->
              <div class="grid grid-cols-4 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-[10px] text-center">
                <button type="button" data-bt-growth-metric="all" class="py-1.5 px-1 rounded-lg font-bold transition-all ${metric === 'all' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Todas</button>
                <button type="button" data-bt-growth-metric="weight" class="py-1.5 px-1 rounded-lg font-bold transition-all ${metric === 'weight' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Peso (kg)</button>
                <button type="button" data-bt-growth-metric="height" class="py-1.5 px-1 rounded-lg font-bold transition-all ${metric === 'height' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Altura (cm)</button>
                <button type="button" data-bt-growth-metric="head" class="py-1.5 px-1 rounded-lg font-bold transition-all ${metric === 'head' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Perímetro (cm)</button>
              </div>

              ${growthList.length > 0 ? `
                <!-- KPIs actuales de biometría -->
                <div class="grid grid-cols-3 gap-2 text-center">
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-sky-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">⚖️ Peso Actual</span>
                    <strong class="text-sm font-black text-sky-300">${escapeHtml(lastG.weight)} kg</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-emerald-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">📏 Altura Actual</span>
                    <strong class="text-sm font-black text-emerald-300">${escapeHtml(lastG.height)} cm</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-purple-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">🧠 Perímetro Actual</span>
                    <strong class="text-sm font-black text-purple-300">${escapeHtml(lastG.head)} cm</strong>
                  </div>
                </div>

                <div class="relative h-56 w-full bg-slate-950/60 rounded-xl border border-slate-800/80 p-2 overflow-x-auto overflow-y-hidden">
                  <canvas id="btGrowthCanvas"></canvas>
                </div>

                <div class="space-y-1.5 pt-1">
                  <h6 class="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">Historial de Mediciones (${growthList.length})</h6>
                  ${growthList.slice().reverse().map(g => {
                    const gDate = ensureEntryDate(g);
                    return `
                      <div class="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <div class="min-w-0">
                          <div class="flex items-center gap-1.5">
                            <span class="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30 font-black text-[10px]">${escapeHtml(g.label)}</span>
                            <span class="text-[10px] text-slate-400">📅 ${escapeHtml(gDate)}</span>
                          </div>
                          <p class="text-[11px] text-slate-200 font-semibold mt-1">⚖️ ${escapeHtml(g.weight)} kg · 📏 ${escapeHtml(g.height)} cm · 🧠 ${escapeHtml(g.head)} cm</p>
                        </div>
                        <button type="button" data-bt-del-growth="${escapeHtml(g.id)}" class="p-1.5 text-slate-500 hover:text-red-400 shrink-0" title="Eliminar medición">
                          <i class="fa-solid fa-trash-can"></i>
                        </button>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : `
                <div class="bg-slate-900/60 p-6 rounded-xl border border-slate-800/80 text-center space-y-2.5">
                  <span class="text-2xl block">📈</span>
                  <p class="text-xs font-bold text-slate-300">Aún no hay mediciones en la curva de crecimiento.</p>
                  <p class="text-[11px] text-slate-400">Registra peso, altura y perímetro cefálico para generar el gráfico comparativo.</p>
                  <button type="button" onclick="openBabyGrowthQuickModal('${btSelectedDateKey}')" class="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow active:scale-95">
                    <i class="fa-solid fa-chart-line"></i> Registrar 1ª Medición
                  </button>
                </div>
              `}
            </div>
          `;
        };

        container.innerHTML = `
          <!-- Barra selectora de Estadísticas de Salud y Vacunas -->
          <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 shadow-lg space-y-2.5">
            <div>
              <h4 class="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
                <i class="fa-solid fa-chart-pie text-sky-400"></i>
                <span>Estadísticas de Salud y Vacunas</span>
              </h4>
              <p class="text-[10px] text-slate-400">Selecciona una categoría para ver sus estadísticas y registros</p>
            </div>

            <div class="grid grid-cols-4 gap-1.5">
              <button type="button" data-bt-salud-tab="control" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btSaludSubTab === 'control' ? 'bg-indigo-600 text-white shadow-md ring-1 ring-indigo-400/50' : 'bg-indigo-600/15 hover:bg-indigo-600/25 text-indigo-300 border border-indigo-500/30'}">
                <i class="fa-solid fa-calendar-check text-[10px]"></i>
                <span>Control</span>
              </button>
              <button type="button" data-bt-salud-tab="medicina" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btSaludSubTab === 'medicina' ? 'bg-blue-600 text-white shadow-md ring-1 ring-blue-400/50' : 'bg-blue-600/15 hover:bg-blue-600/25 text-blue-300 border border-blue-500/30'}">
                <i class="fa-solid fa-pills text-[10px]"></i>
                <span>Medicina</span>
              </button>
              <button type="button" data-bt-salud-tab="curva" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btSaludSubTab === 'curva' ? 'bg-sky-600 text-white shadow-md ring-1 ring-sky-400/50' : 'bg-sky-600/15 hover:bg-sky-600/25 text-sky-300 border border-sky-500/30'}">
                <i class="fa-solid fa-chart-line text-[10px]"></i>
                <span>Curva</span>
              </button>
              <button type="button" data-bt-salud-tab="vacunas" class="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${btSaludSubTab === 'vacunas' ? 'bg-emerald-600 text-white shadow-md ring-1 ring-emerald-400/50' : 'bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-300 border border-emerald-500/30'}">
                <i class="fa-solid fa-syringe text-[10px]"></i>
                <span>Vacuna</span>
              </button>
            </div>
          </div>

          ${btSaludSubTab === 'vacunas' ? renderVacunasPanel() : ''}
          ${btSaludSubTab === 'control' ? renderControlesPanel() : ''}
          ${btSaludSubTab === 'medicina' ? renderMedicinaPanel() : ''}
          ${btSaludSubTab === 'curva' ? renderCurvaPanel() : ''}
        `;

        if (btSaludSubTab === 'curva' && growthList.length > 0) {
          requestAnimationFrame(() => initBtGrowthChart(btState, 'btGrowthCanvas'));
        }
      }

      function openBtVaccineModal(vaccineId) {
        if (typeof window.openBabyVaccineQuickModal === 'function') {
          window.openBabyVaccineQuickModal(btSelectedDateKey || getTodayDateKey(), vaccineId);
        }
      }
      function closeBtVaccineModal() {
        if (typeof window.closeBabyVaccineQuickModal === 'function') {
          window.closeBabyVaccineQuickModal();
        }
      }
      window.closeBtVaccineModal = closeBtVaccineModal;

      let btInventarioSubTab = 'leche'; // 'leche' | 'panales'
      let btInvDiaperStatsMode = 'month'; // 'month' | 'year' | 'history'
      let btInvDiaperStatsDate = new Date();

      function renderBtInventario(container, opts) {
        const btState = getCurrentBaby();
        const todayStr = getTodayDateKey();
        const activeDayKey = btSelectedDateKey || todayStr;
        const [tY, tM, tD] = todayStr.split('-').map(Number);
        const todayUtc = Date.UTC(tY, tM - 1, tD);

        const milkPickups = Array.isArray(btState.feeding && btState.feeding.milkPickups) ? btState.feeding.milkPickups : [];
        const formulaCans = Array.isArray(btState.feeding && btState.feeding.formulaCans) ? btState.feeding.formulaCans : [];
        const milkAdj = Number(btState.feeding && btState.feeding.milkStockAdjustment) || 0;

        const diaperEntries = Array.isArray(btState.diapers && btState.diapers.entries) ? btState.diapers.entries : [];
        const diaperPurchases = Array.isArray(btState.diapers && btState.diapers.purchases) ? btState.diapers.purchases : [];
        const diaperAdj = Number(btState.diapers && btState.diapers.stockAdjustment) || 0;

        // Cálculos de Stock de Leche
        let allTotalCansPicked = 0;
        let allTotalGramsPicked = 0;
        milkPickups.forEach(mp => {
          if (!mp) return;
          const c = Number(mp.cans) || 1;
          const g = Number(mp.gramsPerCan) || 800;
          allTotalCansPicked += c;
          allTotalGramsPicked += c * g;
        });

        const activeCan = formulaCans.find(c => c && c.status === 'active') || null;
        const finishedCansAll = formulaCans.filter(c => c && c.status === 'finished');
        const openedOrFinishedCount = formulaCans.length;
        const sealedCansInStock = Math.max(0, allTotalCansPicked - openedOrFinishedCount + milkAdj);

        const calcCanMetrics = (can) => {
          const openIso = (can && can.openDate && /^\d{4}-\d{2}-\d{2}$/.test(can.openDate)) ? can.openDate : todayStr;
          const [oY, oM, oD] = openIso.split('-').map(Number);
          const openUtc = Date.UTC(oY, oM - 1, oD);
          const expectedDays = Math.max(1, Number(can && can.expectedDays) || 15);

          let endIso = can && can.endDate && /^\d{4}-\d{2}-\d{2}$/.test(can.endDate) ? can.endDate : '';
          if (!endIso) {
            const endD = new Date(oY, oM - 1, oD);
            endD.setDate(endD.getDate() + expectedDays);
            endIso = formatDateKey(endD.getFullYear(), endD.getMonth(), endD.getDate());
          }
          const [eY, eM, eD] = endIso.split('-').map(Number);
          const endUtc = Date.UTC(eY, eM - 1, eD);

          if (can && can.status === 'finished') {
            const finIso = (can.finishedDate && /^\d{4}-\d{2}-\d{2}$/.test(can.finishedDate)) ? can.finishedDate : endIso;
            const [fY, fM, fD] = finIso.split('-').map(Number);
            const finUtc = Date.UTC(fY, fM - 1, fD);
            const lastedDays = Math.max(1, Math.round((finUtc - openUtc) / 86400000));
            return { openIso, endIso, finIso, expectedDays, elapsedDays: lastedDays, remainingDays: 0, lastedDays, pctUsed: 100 };
          }

          const elapsedDays = Math.max(0, Math.round((todayUtc - openUtc) / 86400000));
          const totalSpanDays = Math.max(1, Math.round((endUtc - openUtc) / 86400000));
          const remainingDays = Math.round((endUtc - todayUtc) / 86400000);
          const pctUsed = Math.min(100, Math.max(0, Math.round((elapsedDays / totalSpanDays) * 100)));
          return { openIso, endIso, finIso: '', expectedDays: totalSpanDays, elapsedDays, remainingDays, lastedDays: elapsedDays, pctUsed };
        };

        const activeCanMetrics = activeCan ? calcCanMetrics(activeCan) : null;
        const avgCanDurationDays = finishedCansAll.length > 0
          ? Math.round(finishedCansAll.reduce((acc, c) => acc + calcCanMetrics(c).lastedDays, 0) / finishedCansAll.length)
          : (activeCanMetrics ? activeCanMetrics.expectedDays : 15);

        const totalStockAutonomyDays = (sealedCansInStock * avgCanDurationDays) + (activeCanMetrics ? Math.max(0, activeCanMetrics.remainingDays) : 0);
        const activeCanRemainingGrams = activeCan && activeCanMetrics
          ? Math.round(((Number(activeCan.weightGrams) || 800) * Math.max(0, 100 - activeCanMetrics.pctUsed)) / 100)
          : 0;
        const estimatedStockGrams = (sealedCansInStock * 800) + activeCanRemainingGrams;

        // Cálculos de Stock de Pañales
        let totalDiapersPurchasedAll = 0;
        diaperPurchases.forEach(p => {
          if (!p) return;
          totalDiapersPurchasedAll += Number(p.quantity) || ((Number(p.packs) || 1) * (Number(p.unitsPerPack) || 40));
        });
        const totalDiapersUsedAll = diaperEntries.length;
        const currentDiaperStock = Math.max(0, totalDiapersPurchasedAll - totalDiapersUsedAll + diaperAdj);

        // Promedio diario de pañales usados
        const uniqueDiaperDays = new Set(diaperEntries.map(d => ensureEntryDate(d))).size;
        const avgDailyDiapers = uniqueDiaperDays > 0
          ? Math.round((totalDiapersUsedAll / uniqueDiaperDays) * 10) / 10
          : 6;
        const effectiveDailyRate = avgDailyDiapers > 0 ? avgDailyDiapers : 6;
        const diaperDaysAutonomy = currentDiaperStock > 0 ? Math.floor(currentDiaperStock / effectiveDailyRate) : 0;

        let estimatedDepletionDateStr = '';
        if (currentDiaperStock > 0) {
          const depDate = new Date(tY, tM - 1, tD);
          depDate.setDate(depDate.getDate() + diaperDaysAutonomy);
          estimatedDepletionDateStr = formatDateKey(depDate.getFullYear(), depDate.getMonth(), depDate.getDate());
        }

        // Sub-panel 1: INVENTARIO DE LECHE (Stock Actual + Contador del Tarro + Retiro de Leche Mes/Año/Histórico)
        const renderLecheInventoryPanel = () => {
          const pSelYear = btCuidadosPickupStatsDate.getFullYear();
          const pSelMonth = btCuidadosPickupStatsDate.getMonth();
          const pSelMonthKey = formatDateKey(pSelYear, pSelMonth, 1).slice(0, 7);
          const pickupPeriodTitle = btCuidadosPickupStatsMode === 'month'
            ? `${monthNames[pSelMonth]} ${pSelYear}`
            : String(pSelYear);

          let periodPickups = milkPickups.filter(Boolean).map(mp => ({ ...mp, _date: ensureEntryDate(mp) }));
          if (btCuidadosPickupStatsMode === 'month') {
            periodPickups = periodPickups.filter(mp => mp._date.slice(0, 7) === pSelMonthKey);
          } else if (btCuidadosPickupStatsMode === 'year') {
            periodPickups = periodPickups.filter(mp => Number(mp._date.slice(0, 4)) === pSelYear);
          }
          periodPickups.sort((a, b) => b._date.localeCompare(a._date));

          let periodCansPicked = 0;
          let periodGramsPicked = 0;
          periodPickups.forEach(mp => {
            const c = Number(mp.cans) || 1;
            const g = Number(mp.gramsPerCan) || 800;
            periodCansPicked += c;
            periodGramsPicked += c * g;
          });
          const periodKgPicked = (periodGramsPicked / 1000).toFixed(1).replace(/\.0$/, '');

          const allSortedPickups = milkPickups
            .filter(Boolean)
            .map(mp => ({ ...mp, _date: ensureEntryDate(mp) }))
            .sort((a, b) => b._date.localeCompare(a._date));
          const latestPickup = allSortedPickups[0] || null;
          const nextPickupDateStr = latestPickup && latestPickup.nextDate ? latestPickup.nextDate : '';
          let nextPickupDaysDiff = null;
          if (nextPickupDateStr && /^\d{4}-\d{2}-\d{2}$/.test(nextPickupDateStr)) {
            const [ny, nm, nd] = nextPickupDateStr.split('-').map(Number);
            nextPickupDaysDiff = Math.round((Date.UTC(ny, nm - 1, nd) - todayUtc) / 86400000);
          }

          // Historial de tarros abiertos
          const cSelYear = btCuidadosCanStatsDate.getFullYear();
          const cSelMonth = btCuidadosCanStatsDate.getMonth();
          const cSelMonthKey = formatDateKey(cSelYear, cSelMonth, 1).slice(0, 7);
          const canPeriodTitle = btCuidadosCanStatsMode === 'month'
            ? `${monthNames[cSelMonth]} ${cSelYear}`
            : String(cSelYear);

          let periodCans = formulaCans.filter(Boolean).map(c => ({
            ...c,
            _date: (c.openDate && /^\d{4}-\d{2}-\d{2}$/.test(c.openDate)) ? c.openDate : todayStr,
            _metrics: calcCanMetrics(c)
          }));
          if (btCuidadosCanStatsMode === 'month') {
            periodCans = periodCans.filter(c => c._date.slice(0, 7) === cSelMonthKey);
          } else if (btCuidadosCanStatsMode === 'year') {
            periodCans = periodCans.filter(c => Number(c._date.slice(0, 4)) === cSelYear);
          }
          periodCans.sort((a, b) => b._date.localeCompare(a._date));

          return `
            <div class="space-y-3">
              <!-- 1. TARJETA DE STOCK ACTUAL DE LECHE -->
              <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-amber-500/40 shadow-lg space-y-3">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h5 class="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <i class="fa-solid fa-boxes-stacked"></i> Stock Actual de Leche
                    </h5>
                    <p class="text-[10px] text-slate-400">Tarros sellados disponibles, tarro en uso y autonomía estimada</p>
                  </div>
                  <div class="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-xl border border-slate-700">
                    <span class="text-[10px] text-slate-400 font-bold mr-1">Ajustar sellados:</span>
                    <button type="button" data-bt-milk-stock-adj="-1" class="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-black text-xs flex items-center justify-center active:scale-95">−</button>
                    <span class="text-xs font-black text-slate-100 px-1.5">${sealedCansInStock}</span>
                    <button type="button" data-bt-milk-stock-adj="1" class="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-black text-xs flex items-center justify-center active:scale-95">+</button>
                  </div>
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border ${sealedCansInStock === 0 ? 'border-rose-500/40 bg-rose-950/20' : 'border-amber-500/30'}">
                    <span class="text-[10px] text-slate-400 font-semibold block">🥫 Tarros Sellados</span>
                    <strong class="text-base font-black ${sealedCansInStock === 0 ? 'text-rose-300' : 'text-amber-300'}">${sealedCansInStock} ${sealedCansInStock === 1 ? 'tarro' : 'tarros'}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-sky-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">🍼 Tarro en Uso</span>
                    <strong class="text-base font-black text-sky-300">${activeCan && activeCanMetrics ? `${100 - activeCanMetrics.pctUsed}% libre` : 'Ninguno'}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-emerald-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">⏳ Stock alcanza para</span>
                    <strong class="text-base font-black text-emerald-400">~${totalStockAutonomyDays} días</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-purple-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">⚖️ Leche Estimada</span>
                    <strong class="text-base font-black text-purple-300">${(estimatedStockGrams / 1000).toFixed(1).replace(/\.0$/, '')} kg</strong>
                  </div>
                </div>
              </div>

              <!-- 2. CONTADOR DEL TARRO DESDE LA FECHA QUE SE ABRIÓ HASTA CUÁNDO LE DURA -->
              <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-sky-500/40 shadow-lg space-y-3">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h5 class="text-xs font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                      <i class="fa-solid fa-jar"></i> Contador del Tarro de Leche
                    </h5>
                    <p class="text-[10px] text-slate-400">Control desde la fecha en que se abrió hasta cuándo le dura</p>
                  </div>
                  <button type="button" onclick="openBabyFormulaCanModal('${todayStr}')" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                    <i class="fa-solid fa-plus"></i> Abrir Tarro
                  </button>
                </div>

                ${activeCan && activeCanMetrics ? `
                  <div class="p-3.5 rounded-2xl bg-gradient-to-br from-sky-950/60 via-slate-900 to-slate-900 border border-sky-500/50 space-y-3">
                    <div class="flex items-start justify-between gap-2 flex-wrap">
                      <div class="flex items-center gap-2.5">
                        <span class="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-xl shrink-0">🥫</span>
                        <div>
                          <div class="flex items-center gap-1.5 flex-wrap">
                            <h6 class="text-sm font-black text-slate-100">${escapeHtml(activeCan.brand)}</h6>
                            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 border border-sky-500/40">${escapeHtml(activeCan.weightGrams || 800)} g</span>
                            <span class="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">ABIERTO</span>
                          </div>
                          <p class="text-[11px] text-slate-300 mt-0.5">Quedan aprox. <strong>${activeCanRemainingGrams} g</strong> disponibles en este tarro</p>
                        </div>
                      </div>
                      <button type="button" onclick="openBabyFormulaCanModal('${activeCanMetrics.openIso}', ${jsArg(activeCan.id)})" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 rounded-lg text-[10px] font-bold flex items-center gap-1">
                        <i class="fa-solid fa-pen"></i> Editar
                      </button>
                    </div>

                    <div class="grid grid-cols-2 gap-2 text-xs">
                      <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                        <span class="text-[10px] text-slate-400 font-semibold block">📅 Fecha en que se abrió</span>
                        <strong class="text-xs font-black text-sky-300 capitalize block mt-0.5">${escapeHtml(formatHealthControlDate(activeCanMetrics.openIso, { day: 'numeric', month: 'short', year: 'numeric' }))}</strong>
                      </div>
                      <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                        <span class="text-[10px] text-slate-400 font-semibold block">🏁 Hasta cuándo le dura</span>
                        <strong class="text-xs font-black text-emerald-300 capitalize block mt-0.5">${escapeHtml(formatHealthControlDate(activeCanMetrics.endIso, { day: 'numeric', month: 'short', year: 'numeric' }))}</strong>
                      </div>
                    </div>

                    <div class="grid grid-cols-3 gap-2 text-center">
                      <div class="p-2.5 rounded-xl bg-slate-900/90 border border-sky-500/30">
                        <span class="text-[10px] text-slate-400 font-semibold block">⏱️ Lleva abierto</span>
                        <strong class="text-base font-black text-sky-300">${activeCanMetrics.elapsedDays} ${activeCanMetrics.elapsedDays === 1 ? 'día' : 'días'}</strong>
                      </div>
                      <div class="p-2.5 rounded-xl bg-slate-900/90 border ${activeCanMetrics.remainingDays <= 2 ? 'border-rose-500/50 bg-rose-950/20' : 'border-emerald-500/30'}">
                        <span class="text-[10px] text-slate-400 font-semibold block">⏳ Le quedan</span>
                        <strong class="text-base font-black ${activeCanMetrics.remainingDays < 0 ? 'text-rose-400' : (activeCanMetrics.remainingDays <= 2 ? 'text-amber-300' : 'text-emerald-400')}">
                          ${activeCanMetrics.remainingDays >= 0 ? `${activeCanMetrics.remainingDays} ${activeCanMetrics.remainingDays === 1 ? 'día' : 'días'}` : `+${Math.abs(activeCanMetrics.remainingDays)}d extra`}
                        </strong>
                      </div>
                      <div class="p-2.5 rounded-xl bg-slate-900/90 border border-purple-500/30">
                        <span class="text-[10px] text-slate-400 font-semibold block">📊 Duración total</span>
                        <strong class="text-base font-black text-purple-300">${activeCanMetrics.expectedDays} días</strong>
                      </div>
                    </div>

                    <div class="space-y-1">
                      <div class="flex justify-between text-[10px] font-bold">
                        <span class="text-slate-300">Consumo del tarro actual</span>
                        <span class="${activeCanMetrics.pctUsed >= 85 ? 'text-amber-300' : 'text-sky-300'}">${activeCanMetrics.pctUsed}% consumido (${Math.max(0, 100 - activeCanMetrics.pctUsed)}% restante)</span>
                      </div>
                      <div class="h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                        <div class="h-full transition-all duration-300 ${activeCanMetrics.pctUsed >= 90 ? 'bg-gradient-to-r from-amber-500 to-rose-500' : 'bg-gradient-to-r from-sky-500 to-emerald-400'}" style="width:${activeCanMetrics.pctUsed}%"></div>
                      </div>
                    </div>

                    ${activeCan.notes ? `<p class="text-[11px] text-slate-300 italic bg-slate-950/50 p-2 rounded-lg border border-slate-800">"${escapeHtml(activeCan.notes)}"</p>` : ''}

                    <div class="grid grid-cols-2 gap-2 pt-1">
                      <button type="button" data-bt-finish-can="${escapeHtml(activeCan.id)}" class="py-2 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all">
                        <i class="fa-solid fa-flag-checkered"></i> Se acabó hoy
                      </button>
                      <button type="button" onclick="openBabyFormulaCanModal('${todayStr}')" class="py-2 px-3 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow active:scale-95 transition-all">
                        <i class="fa-solid fa-plus"></i> Abrir otro tarro
                      </button>
                    </div>
                  </div>
                ` : `
                  <div class="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 text-center space-y-2">
                    <span class="text-2xl block">🥫</span>
                    <p class="text-xs font-bold text-slate-200">No hay ningún tarro abierto en este momento</p>
                    <p class="text-[11px] text-slate-400">Registra cuando abras un tarro para activar el contador de días desde su apertura hasta que se termine.</p>
                    <button type="button" onclick="openBabyFormulaCanModal('${todayStr}')" class="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow active:scale-95">
                      <i class="fa-solid fa-jar"></i> Iniciar Contador de Tarro
                    </button>
                  </div>
                `}

                ${formulaCans.length > 0 ? `
                  <div class="pt-2 border-t border-slate-800 space-y-2">
                    <div class="flex items-center justify-between flex-wrap gap-1">
                      <span class="text-[10px] font-black uppercase tracking-wider text-slate-400">Historial de Tarros Abiertos (${periodCans.length}/${formulaCans.length})</span>
                      <span class="text-[10px] text-slate-400">Promedio: <strong class="text-sky-300">${avgCanDurationDays} días/tarro</strong></span>
                    </div>

                    <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                      <button type="button" data-bt-can-mode="month" class="flex-1 py-1 rounded-lg font-bold transition-all ${btCuidadosCanStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                      <button type="button" data-bt-can-mode="year" class="flex-1 py-1 rounded-lg font-bold transition-all ${btCuidadosCanStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                      <button type="button" data-bt-can-mode="history" class="flex-1 py-1 rounded-lg font-bold transition-all ${btCuidadosCanStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                    </div>

                    ${btCuidadosCanStatsMode !== 'history' ? `
                      <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1">
                        <button type="button" data-bt-can-period-delta="-1" class="min-h-7 min-w-7 text-sky-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                        <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(canPeriodTitle)}</h4>
                        <button type="button" data-bt-can-period-delta="1" class="min-h-7 min-w-7 text-sky-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                      </div>
                    ` : ''}

                    ${periodCans.length > 0 ? `
                      <div class="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        ${periodCans.map(c => {
                          const m = c._metrics;
                          const isAct = c.status === 'active';
                          return `
                            <div class="p-2.5 rounded-xl bg-slate-900 border ${isAct ? 'border-sky-500/40' : 'border-slate-800'} flex items-center justify-between gap-2 text-xs">
                              <div class="min-w-0 flex-1">
                                <div class="flex items-center gap-1.5 flex-wrap">
                                  <span class="font-bold text-slate-100">${escapeHtml(c.brand)} (${escapeHtml(c.weightGrams || 800)}g)</span>
                                  ${isAct
                                    ? `<span class="text-[9px] px-1.5 py-0.2 rounded font-black bg-sky-500/20 text-sky-300 border border-sky-500/40">En uso · Día ${m.elapsedDays}/${m.expectedDays}</span>`
                                    : `<span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Duró ${m.lastedDays} ${m.lastedDays === 1 ? 'día' : 'días'}</span>`
                                  }
                                </div>
                                <p class="text-[10px] text-slate-400 mt-0.5 capitalize">
                                  📅 Abierto: ${escapeHtml(formatHealthControlDate(m.openIso, { day: 'numeric', month: 'short', year: 'numeric' }))}
                                  · 🏁 ${isAct ? `Dura hasta: ${escapeHtml(formatHealthControlDate(m.endIso, { day: 'numeric', month: 'short', year: 'numeric' }))}` : `Terminó: ${escapeHtml(formatHealthControlDate(m.finIso || m.endIso, { day: 'numeric', month: 'short', year: 'numeric' }))}`}
                                </p>
                              </div>
                              <div class="flex items-center gap-1 shrink-0">
                                <button type="button" onclick="openBabyFormulaCanModal('${m.openIso}', ${jsArg(c.id)})" class="p-1.5 text-slate-400 hover:text-sky-300"><i class="fa-solid fa-pen"></i></button>
                                <button type="button" data-bt-del-can="${escapeHtml(c.id)}" class="p-1.5 text-slate-500 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button>
                              </div>
                            </div>
                          `;
                        }).join('')}
                      </div>
                    ` : '<p class="text-center py-3 text-slate-500 text-xs italic">No hay tarros abiertos en este periodo.</p>'}
                  </div>
                ` : ''}
              </div>

              <!-- 3. FECHA DE RETIRO DE LECHE CON HISTORIAL DE MES, AÑO E HISTÓRICO -->
              <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-amber-500/40 shadow-lg space-y-3">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h5 class="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <i class="fa-solid fa-box-open"></i> Fecha de Retiro de Leche e Historial
                    </h5>
                    <p class="text-[10px] text-slate-400">Control de fechas de retiro y estadísticas por mes, año e histórico</p>
                  </div>
                  <button type="button" onclick="openBabyMilkPickupModal('${activeDayKey}')" class="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                    <i class="fa-solid fa-plus"></i> Registrar Retiro
                  </button>
                </div>

                ${latestPickup ? `
                  <div class="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/40 flex items-center justify-between gap-2 flex-wrap text-xs">
                    <div>
                      <span class="text-[10px] text-amber-300 font-bold block">Último retiro: ${escapeHtml(formatHealthControlDate(latestPickup._date, { day: 'numeric', month: 'short', year: 'numeric' }))} (${escapeHtml(latestPickup.cans)} tarros)</span>
                      ${nextPickupDateStr ? `
                        <span class="text-[11px] text-emerald-300 font-black block mt-0.5 capitalize">
                          ⏭️ Próximo retiro: ${escapeHtml(formatHealthControlDate(nextPickupDateStr, { day: 'numeric', month: 'short', year: 'numeric' }))}
                          ${nextPickupDaysDiff !== null ? `(${nextPickupDaysDiff === 0 ? '¡Es hoy!' : (nextPickupDaysDiff > 0 ? `faltan ${nextPickupDaysDiff} días` : `hace ${Math.abs(nextPickupDaysDiff)} días`)})` : ''}
                        </span>
                      ` : ''}
                    </div>
                  </div>
                ` : ''}

                <!-- Selector Mes / Año / Histórico -->
                <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                  <button type="button" data-bt-pickup-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosPickupStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                  <button type="button" data-bt-pickup-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosPickupStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                  <button type="button" data-bt-pickup-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btCuidadosPickupStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                </div>

                ${btCuidadosPickupStatsMode !== 'history' ? `
                  <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                    <button type="button" data-bt-pickup-period-delta="-1" class="min-h-8 min-w-8 text-amber-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                    <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(pickupPeriodTitle)}</h4>
                    <button type="button" data-bt-pickup-period-delta="1" class="min-h-8 min-w-8 text-amber-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                  </div>
                ` : ''}

                <!-- KPIs del periodo -->
                <div class="grid grid-cols-3 gap-2 text-center">
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">📦 Retiros</span>
                    <strong class="text-sm font-black text-amber-300">${periodPickups.length}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-sky-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">🥫 Tarros Retirados</span>
                    <strong class="text-sm font-black text-sky-300">${periodCansPicked}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2.5 rounded-xl border border-emerald-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">⚖️ Total Leche</span>
                    <strong class="text-sm font-black text-emerald-300">${periodKgPicked} kg <span class="text-[9px] font-normal text-slate-400">(${periodGramsPicked}g)</span></strong>
                  </div>
                </div>

                <div class="space-y-2">
                  ${periodPickups.length > 0 ? periodPickups.map(mp => {
                    const c = Number(mp.cans) || 1;
                    const g = Number(mp.gramsPerCan) || 800;
                    return `
                      <div class="p-3 rounded-xl bg-slate-900 border border-amber-500/30 flex items-center justify-between gap-2.5 text-xs">
                        <div class="flex items-start gap-2.5 min-w-0 flex-1">
                          <span class="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center text-sm shrink-0">📦</span>
                          <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                              <span class="font-extrabold text-slate-100">${escapeHtml(mp.brand || 'Leche / Fórmula')}</span>
                              <span class="text-[10px] px-2 py-0.5 rounded-md font-black bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                🥫 +${c} ${c === 1 ? 'tarro' : 'tarros'} (${g}g c/u)
                              </span>
                            </div>
                            <p class="text-[11px] text-amber-200 font-semibold mt-1 capitalize">
                              📅 Retirado el: ${escapeHtml(formatHealthControlDate(mp._date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}
                            </p>
                            ${mp.nextDate ? `
                              <p class="text-[10px] text-emerald-300 font-semibold mt-0.5 capitalize">
                                ⏭️ Próximo retiro: ${escapeHtml(formatHealthControlDate(mp.nextDate, { day: 'numeric', month: 'short', year: 'numeric' }))}
                              </p>
                            ` : ''}
                            ${mp.place ? `<p class="text-[10px] text-slate-300 mt-0.5">🏥 Lugar: ${escapeHtml(mp.place)}</p>` : ''}
                            ${mp.notes ? `<p class="text-[10px] text-slate-400 italic mt-0.5">"${escapeHtml(mp.notes)}"</p>` : ''}
                          </div>
                        </div>
                        <div class="flex flex-col items-center gap-1 shrink-0">
                          <button type="button" onclick="openBabyMilkPickupModal('${mp._date}', ${jsArg(mp.id)})" class="p-1.5 text-slate-400 hover:text-amber-300 rounded" title="Editar retiro">
                            <i class="fa-solid fa-pen"></i>
                          </button>
                          <button type="button" data-bt-del-milkpickup="${escapeHtml(mp.id)}" class="p-1.5 text-slate-500 hover:text-red-400 rounded" title="Eliminar retiro">
                            <i class="fa-solid fa-trash-can"></i>
                          </button>
                        </div>
                      </div>
                    `;
                  }).join('') : `
                    <div class="text-center py-5 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1">
                      <span class="text-2xl block">📦</span>
                      <p class="text-xs text-slate-400">No hay retiros de leche registrados en este periodo.</p>
                    </div>
                  `}
                </div>
              </div>
            </div>
          `;
        };

        // Sub-panel 2: CONTROL Y ESTADÍSTICAS DE PAÑALES (Con Stock y Control Integrado)
        const renderPanalesInventoryPanel = () => {
          const dSelYear = btInvDiaperStatsDate.getFullYear();
          const dSelMonth = btInvDiaperStatsDate.getMonth();
          const dSelMonthKey = formatDateKey(dSelYear, dSelMonth, 1).slice(0, 7);
          const diaperInvPeriodTitle = btInvDiaperStatsMode === 'month'
            ? `${monthNames[dSelMonth]} ${dSelYear}`
            : String(dSelYear);

          let periodPurchases = diaperPurchases.filter(Boolean).map(p => ({ ...p, _date: ensureEntryDate(p) }));
          let periodUsed = diaperEntries.filter(Boolean).map(d => ({ ...d, _date: ensureEntryDate(d) }));

          if (btInvDiaperStatsMode === 'month') {
            periodPurchases = periodPurchases.filter(p => p._date.slice(0, 7) === dSelMonthKey);
            periodUsed = periodUsed.filter(d => d._date.slice(0, 7) === dSelMonthKey);
          } else if (btInvDiaperStatsMode === 'year') {
            periodPurchases = periodPurchases.filter(p => Number(p._date.slice(0, 4)) === dSelYear);
            periodUsed = periodUsed.filter(d => Number(d._date.slice(0, 4)) === dSelYear);
          }
          periodPurchases.sort((a, b) => b._date.localeCompare(a._date));

          let periodAddedUnits = 0;
          let periodPacksCount = 0;
          periodPurchases.forEach(p => {
            const packs = Number(p.packs) || 1;
            const units = Number(p.quantity) || (packs * (Number(p.unitsPerPack) || 40));
            periodPacksCount += packs;
            periodAddedUnits += units;
          });

          const periodWet = periodUsed.filter(d => d.type === 'Mojado').length;
          const periodDirty = periodUsed.filter(d => d.type === 'Sucio').length;
          const periodBoth = periodUsed.filter(d => d.type === 'Ambos').length;

          return `
            <div class="space-y-3">
              ${btDiaperStockBlockHtml(btState, { currentDiaperStock, diaperDaysAutonomy, effectiveDailyRate, estimatedDepletionDateStr, todayStr, activeDayKey })}

              <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-teal-500/40 shadow-lg space-y-3">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h5 class="text-xs font-black uppercase tracking-wider text-teal-300 flex items-center gap-1.5">
                      <i class="fa-solid fa-chart-column"></i> Historial de Ingresos y Consumo de Pañales
                    </h5>
                    <p class="text-[10px] text-slate-400">Paquetes comprados y pañales utilizados por mes, año e histórico</p>
                  </div>
                </div>

                <div class="flex bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-xs">
                  <button type="button" data-bt-inv-diaper-mode="month" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btInvDiaperStatsMode === 'month' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Mes</button>
                  <button type="button" data-bt-inv-diaper-mode="year" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btInvDiaperStatsMode === 'year' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Año</button>
                  <button type="button" data-bt-inv-diaper-mode="history" class="flex-1 py-1.5 rounded-lg font-bold transition-all ${btInvDiaperStatsMode === 'history' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">Histórico</button>
                </div>

                ${btInvDiaperStatsMode !== 'history' ? `
                  <div class="flex items-center justify-between bg-slate-900/70 rounded-lg border border-slate-800 px-2 py-1.5">
                    <button type="button" data-bt-inv-diaper-delta="-1" class="min-h-8 min-w-8 text-teal-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-left"></i></button>
                    <h4 class="text-xs font-bold uppercase text-slate-200">${escapeHtml(diaperInvPeriodTitle)}</h4>
                    <button type="button" data-bt-inv-diaper-delta="1" class="min-h-8 min-w-8 text-teal-300 hover:bg-slate-800 rounded-lg"><i class="fa-solid fa-chevron-right"></i></button>
                  </div>
                ` : ''}

                <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-emerald-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">📦 Ingresados</span>
                    <strong class="text-sm font-black text-emerald-300">+${periodAddedUnits} u. <span class="text-[9px] text-slate-400 font-normal">(${periodPacksCount} paq.)</span></strong>
                  </div>
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-teal-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">🚼 Usados</span>
                    <strong class="text-sm font-black text-teal-300">${periodUsed.length}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-sky-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">💧 Mojados</span>
                    <strong class="text-sm font-black text-sky-300">${periodWet}</strong>
                  </div>
                  <div class="bg-slate-900/90 p-2 rounded-xl border border-amber-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">💩 Sucios</span>
                    <strong class="text-sm font-black text-amber-300">${periodDirty}</strong>
                  </div>
                  <div class="col-span-2 sm:col-span-1 bg-slate-900/90 p-2 rounded-xl border border-purple-500/30">
                    <span class="text-[10px] text-slate-400 font-semibold block">✨ Ambos</span>
                    <strong class="text-sm font-black text-purple-300">${periodBoth}</strong>
                  </div>
                </div>

                ${btDiaperSummaryHtml(btState, periodUsed, periodPurchases)}

                ${periodPurchases.length > 0 ? `
                  <div class="space-y-1.5 pt-1">
                    <h6 class="text-[10px] font-black uppercase tracking-wider text-teal-300">📦 Paquetes Ingresados en este Periodo (${periodPurchases.length})</h6>
                    ${periodPurchases.map(p => {
                      const packs = Number(p.packs) || 1;
                      const units = Number(p.quantity) || (packs * (Number(p.unitsPerPack) || 40));
                      return `
                        <div class="p-2.5 rounded-xl bg-slate-900 border border-teal-500/30 flex items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <span class="w-7 h-7 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 flex items-center justify-center text-sm shrink-0">📦</span>
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-slate-100">${escapeHtml(p.brand || 'Pañales')}</span>
                                <span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">Talla ${escapeHtml(p.size || 'M')}</span>
                                <span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">+${units} u. (${packs} paq.)</span>
                              </div>
                              <p class="text-[10px] text-slate-400 mt-0.5 capitalize">📅 ${escapeHtml(formatHealthControlDate(p._date))}${p.notes ? ` · ${escapeHtml(p.notes)}` : ''}</p>
                            </div>
                          </div>
                          <div class="flex items-center gap-1 shrink-0">
                            <button type="button" onclick="openBabyDiaperPurchaseModal('${p._date}', ${jsArg(p.id)})" class="p-1.5 text-slate-400 hover:text-teal-300"><i class="fa-solid fa-pen"></i></button>
                            <button type="button" data-bt-del-diaperpurchase="${escapeHtml(p.id)}" class="p-1.5 text-slate-500 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                ` : '<p class="text-center py-3 text-slate-500 text-xs italic">No hay paquetes de pañales registrados en este periodo.</p>'}
              </div>
            </div>
          `;
        };

        if (opts && opts.milkOnly) {
          container.innerHTML = renderLecheInventoryPanel();
          return;
        }
        container.innerHTML = `
          <!-- Selector superior del módulo INVENTARIO: Leche vs Pañales -->
          <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 shadow-lg space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h4 class="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
                  <i class="fa-solid fa-box-open text-amber-400"></i>
                  <span>Inventario y Stock del Bebé</span>
                </h4>
                <p class="text-[10px] text-slate-400">Control de stock de leche (retiros y duración del tarro) y stock de pañales</p>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <button type="button" data-bt-inv-tab="leche" class="py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${btInventarioSubTab === 'leche' ? 'bg-amber-600 text-white shadow-md ring-1 ring-amber-400/50' : 'bg-amber-600/15 hover:bg-amber-600/25 text-amber-300 border border-amber-500/30'}">
                <span>🍼 Leche (${sealedCansInStock} sellados${activeCan ? ' + 1 abierto' : ''})</span>
              </button>
              <button type="button" data-bt-inv-tab="panales" class="py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${btInventarioSubTab === 'panales' ? 'bg-teal-600 text-white shadow-md ring-1 ring-teal-400/50' : 'bg-teal-600/15 hover:bg-teal-600/25 text-teal-300 border border-teal-500/30'}">
                <span>🚼 Pañales (${currentDiaperStock} disp.)</span>
              </button>
            </div>
          </div>

          ${btInventarioSubTab === 'leche' ? renderLecheInventoryPanel() : renderPanalesInventoryPanel()}
        `;
      }

      function renderBtPerfil(container) {
        const btState = getCurrentBaby();
        const idx = btStore.babies.indexOf(btState);
        const label = getBabyDisplayName(btState, idx);
        const computed = getBtProfileComputed(btState);

        container.innerHTML = `
          <div class="space-y-3">
            <form id="btProfileForm" class="space-y-3">
              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[10px] font-semibold text-slate-300 mb-1">Nombre del Bebé</label>
                  <input type="text" name="name" value="${escapeHtml(btState.profile.name)}" placeholder="Ej. Sofía Martínez" required class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100" aria-label="Nombre del bebé">
                </div>
                <div>
                  <label class="block text-[10px] font-semibold text-slate-300 mb-1">Fecha de Nacimiento</label>
                  <input type="date" id="btBirthDateInput" name="birthDate" value="${escapeHtml(btState.profile.birthDate)}" required class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400" aria-label="Fecha de nacimiento">
                </div>
                <div class="hidden">
                  <select name="avatar" aria-label="Avatar">
                    <option value="👶🎀" ${btState.profile.avatar === '👶🎀' ? 'selected' : ''}>👶🎀</option>
                    <option value="👶" ${btState.profile.avatar === '👶' ? 'selected' : ''}>👶</option>
                    <option value="👧" ${btState.profile.avatar === '👧' ? 'selected' : ''}>👧</option>
                    <option value="🧒" ${btState.profile.avatar === '🧒' ? 'selected' : ''}>🧒</option>
                    <option value="👼" ${btState.profile.avatar === '👼' ? 'selected' : ''}>👼</option>
                    <option value="🌟" ${btState.profile.avatar === '🌟' ? 'selected' : ''}>🌟</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[10px] font-semibold text-slate-300 mb-1">Pediatra (opcional)</label>
                  <input type="text" name="pediatrician" value="${escapeHtml(btState.profile.pediatrician)}" placeholder="Nombre del pediatra" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100" aria-label="Nombre del pediatra">
                </div>
                <div>
                  <label class="block text-[10px] font-semibold text-slate-300 mb-1">Grupo Sanguíneo (opcional)</label>
                  <input type="text" name="bloodType" value="${escapeHtml(btState.profile.bloodType)}" placeholder="Ej. O+" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100" aria-label="Grupo sanguíneo">
                </div>
                <div class="col-span-2">
                  <label class="block text-[10px] font-semibold text-slate-300 mb-1">Avatar ilustrado (incluye Bebé Niña y Bebé Niño)</label>
                  <input type="hidden" id="btAvatarIdInput" name="avatarId" value="${escapeHtml(btState.profile.avatarId || 'emoji')}">
                  <div id="bt-profile-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-0.5"></div>
                </div>
                <label class="col-span-2 flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 cursor-pointer">
                  <div class="min-w-0">
                    <div class="text-xs font-bold text-slate-100">📅 Mostrar en el calendario</div>
                    <div class="text-[10px] text-slate-400">Ver medicamentos y controles de este bebé en la agenda principal</div>
                  </div>
                  <input type="checkbox" name="showInCalendar" ${btState.profile.showInCalendar !== false ? 'checked' : ''} class="w-4 h-4 accent-sky-500 shrink-0">
                </label>



                <div class="col-span-2 bg-slate-900/90 p-3 rounded-xl border border-slate-700/70 text-xs space-y-1.5">
                  <span class="text-[10px] font-bold text-slate-300 block flex items-center gap-1.5">
                    <i class="fa-solid fa-star text-amber-400"></i> Cartas calculadas automáticamente:
                  </span>
                  <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-slate-950 p-2 rounded-lg border border-slate-800">
                      <span class="text-[9px] text-slate-400 block font-semibold mb-0.5">Zodiaco Solar</span>
                      <strong id="btPreviewZodiac" class="text-xs text-amber-300 font-black">${escapeHtml(computed.zodiac)}</strong>
                    </div>
                    <div class="bg-slate-950 p-2 rounded-lg border border-slate-800">
                      <span class="text-[9px] text-slate-400 block font-semibold mb-0.5">Horóscopo Chino</span>
                      <strong id="btPreviewChinese" class="text-xs text-rose-300 font-black">${escapeHtml(computed.chinese)}</strong>
                    </div>
                    <div class="bg-slate-950 p-2 rounded-lg border border-slate-800">
                      <span class="text-[9px] text-slate-400 block font-semibold mb-0.5">Carta Lunar (Luna)</span>
                      <strong id="btPreviewMoon" class="text-xs text-sky-300 font-black">${escapeHtml(computed.moon)}</strong>
                    </div>
                  </div>
                </div>
              </div>
              <div class="space-y-2 pt-2 border-t border-slate-700/60">
                <button type="submit" class="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black shadow active:scale-95">Guardar Perfil</button>
                <button type="button" onclick="closeBabyProfileModal(); window.addNewBabyProfile && window.addNewBabyProfile();" class="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/40 text-xs font-bold active:scale-95">+ Agregar otro bebé</button>
                <button type="button" id="btDeleteCurrentBabyBtn" class="w-full py-2 bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95">
                  <i class="fa-solid fa-trash-can"></i> ${btStore.babies.length > 1 ? 'Eliminar este bebé' : 'Limpiar datos'}
                </button>
              </div>
            </form>
          </div>
        `;

        window.selectBtBabyAvatarId = function (aid) {
          const inp = document.getElementById('btAvatarIdInput');
          if (inp) inp.value = aid || 'emoji';
          if (window.renderOmniTaskAvatarPickerGrid) {
            window.renderOmniTaskAvatarPickerGrid('bt-profile-avatar-grid', aid || 'emoji', 'selectBtBabyAvatarId');
          }
        };
        if (window.renderOmniTaskAvatarPickerGrid) {
          window.renderOmniTaskAvatarPickerGrid('bt-profile-avatar-grid', btState.profile.avatarId || 'emoji', 'selectBtBabyAvatarId');
        }
        const form = document.getElementById('btProfileForm');
        form.addEventListener('submit', function(e) {
          e.preventDefault();
          const fd = new FormData(form);
          btState.profile.name = (fd.get('name') || '').trim();
          btState.profile.birthDate = fd.get('birthDate') || '';
          btState.profile.avatar = fd.get('avatar') || '👶🎀';
          btState.profile.avatarId = (fd.get('avatarId') || 'emoji').trim();
          btState.profile.showInCalendar = !!form.querySelector('input[name="showInCalendar"]')?.checked;
          const autoM = calculateMoonSign(btState.profile.birthDate);
          btState.profile.moonSign = autoM ? autoM.sign : '';
          btState.profile.pediatrician = (fd.get('pediatrician') || '').trim();
          btState.profile.bloodType = (fd.get('bloodType') || '').trim();
          btState.profile.updatedAt = Date.now();
          saveBtState({ skipCloudPush: btState.cloudSyncEnabled === false });
          if (typeof window.closeBabyProfileModal === 'function') window.closeBabyProfileModal();
          renderBtProfileBanner();
          renderBtMainContent();
          notifyBt('Perfil guardado', btState.profile.name || 'Datos actualizados');
        });

        const birthInput = document.getElementById('btBirthDateInput');
        if (birthInput) {
          const updatePreviews = function() {
            const tempVal = birthInput.value;
            const tempComp = getBtProfileComputed({ profile: { birthDate: tempVal } });
            const zEl = document.getElementById('btPreviewZodiac');
            const cEl = document.getElementById('btPreviewChinese');
            const mEl = document.getElementById('btPreviewMoon');
            if (zEl) zEl.textContent = tempComp.zodiac;
            if (cEl) cEl.textContent = tempComp.chinese;
            if (mEl) mEl.textContent = tempComp.moon;
          };
          birthInput.addEventListener('input', updatePreviews);
          birthInput.addEventListener('change', updatePreviews);
        }

        const delBtn = document.getElementById('btDeleteCurrentBabyBtn');
        if (delBtn) delBtn.addEventListener('click', deleteCurrentBaby);
      }

      function getRunningSleepBaby() {
        const current = getCurrentBaby();
        if (current && current.sleepTimer && current.sleepTimer.running && current.sleepTimer.startTime) {
          return current;
        }
        if (btStore && Array.isArray(btStore.babies)) {
          const found = btStore.babies.find(b => b && b.sleepTimer && b.sleepTimer.running && b.sleepTimer.startTime);
          if (found) return found;
        }
        return null;
      }

      function formatTimeFromTimestamp(ts) {
        if (!ts) return getNowTimeStr();
        const d = new Date(ts);
        if (isNaN(d.getTime())) return getNowTimeStr();
        return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      }

      function formatDateKeyFromTimestamp(ts) {
        if (!ts) return getTodayDateKey();
        const d = new Date(ts);
        if (isNaN(d.getTime())) return getTodayDateKey();
        return formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
      }

      function updateBtSleepTimerDisplay() {
        const el = document.getElementById('btSleepTimerDisplay');
        const btState = getCurrentBaby();
        const activeTimerBaby = getRunningSleepBaby();

        if (el) {
          if (!btState.sleepTimer || !btState.sleepTimer.running || !btState.sleepTimer.startTime) {
            el.textContent = '00:00:00';
          } else {
            const elapsedSec = Math.max(0, Math.floor((Date.now() - btState.sleepTimer.startTime) / 1000));
            const hh = String(Math.floor(elapsedSec / 3600)).padStart(2, '0');
            const mm = String(Math.floor((elapsedSec % 3600) / 60)).padStart(2, '0');
            const ss = String(elapsedSec % 60).padStart(2, '0');
            el.textContent = `${hh}:${mm}:${ss}`;
          }
        }

        const modal = document.getElementById('btLiveSleepScreenModal');
        const banner = document.getElementById('btLiveSleepFloatingBanner');

        if (!activeTimerBaby || !activeTimerBaby.sleepTimer || !activeTimerBaby.sleepTimer.running || !activeTimerBaby.sleepTimer.startTime) {
          if (modal && !modal.classList.contains('hidden')) {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
          }
          if (banner && !banner.classList.contains('hidden')) {
            banner.classList.add('hidden');
            banner.classList.remove('flex');
          }
          return;
        }

        const st = activeTimerBaby.sleepTimer;
        const elapsedSec = Math.max(0, Math.floor((Date.now() - st.startTime) / 1000));
        const hh = String(Math.floor(elapsedSec / 3600)).padStart(2, '0');
        const mm = String(Math.floor((elapsedSec % 3600) / 60)).padStart(2, '0');
        const ss = String(elapsedSec % 60).padStart(2, '0');
        const clockStr = `${hh}:${mm}:${ss}`;

        const totalMin = Math.floor(elapsedSec / 60);
        const hPart = Math.floor(totalMin / 60);
        const mPart = totalMin % 60;
        const durationHuman = `${hPart}h ${mPart}m`;

        const idx = btStore.babies.indexOf(activeTimerBaby);
        const babyName = getBabyDisplayName(activeTimerBaby, idx >= 0 ? idx : 0);
        const avatar = (activeTimerBaby.profile && activeTimerBaby.profile.avatar) || '👶🎀';
        const isNight = st.type === 'Nocturno';
        const startTimeStr = st.startTimeStr || formatTimeFromTimestamp(st.startTime);
        const startDateStr = st.startDateKey || formatDateKeyFromTimestamp(st.startTime);

        const clockEl = document.getElementById('btLiveSleepClockDisplay');
        if (clockEl) clockEl.textContent = clockStr;
        const hoursPrevEl = document.getElementById('btLiveSleepHoursPreview');
        if (hoursPrevEl) hoursPrevEl.textContent = `${durationHuman} acumulados`;
        const babyLblEl = document.getElementById('btLiveSleepBabyLabel');
        if (babyLblEl) babyLblEl.textContent = `${avatar} ${babyName}`;
        const iconCircleEl = document.getElementById('btLiveSleepIconCircle');
        if (iconCircleEl) iconCircleEl.textContent = isNight ? '🌙' : '☀️';
        const badgeEl = document.getElementById('btLiveSleepTypeBadge');
        if (badgeEl) {
          badgeEl.textContent = isNight ? '🌙 Sueño Nocturno en curso' : '☀️ Siesta en curso';
          badgeEl.className = isNight
            ? 'text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/40'
            : 'text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/40';
        }
        const startTimeEl = document.getElementById('btLiveSleepStartTime');
        if (startTimeEl) startTimeEl.textContent = fmtBtTime(startTimeStr);
        const startDateEl = document.getElementById('btLiveSleepStartDate');
        if (startDateEl) startDateEl.textContent = formatHealthControlDate(startDateStr, { day: 'numeric', month: 'short' });

        const bannerTitleEl = document.getElementById('btLiveSleepBannerTitle');
        if (bannerTitleEl) bannerTitleEl.textContent = `${isNight ? '🌙' : '☀️'} ${babyName} · Durmiendo (${st.type || 'Siesta'})`;
        const bannerClockEl = document.getElementById('btLiveSleepBannerClock');
        if (bannerClockEl) bannerClockEl.textContent = clockStr;

        const isModalOpen = modal && !modal.classList.contains('hidden');
        if (banner) {
          if (isModalOpen) {
            banner.classList.add('hidden');
            banner.classList.remove('flex');
          } else {
            banner.classList.remove('hidden');
            banner.classList.add('flex');
          }
        }
      }

      function openBtLiveSleepScreen() {
        const activeTimerBaby = getRunningSleepBaby();
        if (!activeTimerBaby) return;
        if (btStore.activeBabyId !== activeTimerBaby.id) {
          btStore.activeBabyId = activeTimerBaby.id;
        }
        const modal = document.getElementById('btLiveSleepScreenModal');
        if (!modal) return;
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        updateBtSleepTimerDisplay();
      }

      function closeBtLiveSleepScreen() {
        const modal = document.getElementById('btLiveSleepScreenModal');
        if (!modal) return;
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        updateBtSleepTimerDisplay();
      }

      function stopAndSaveBtLiveSleep(optionalNote) {
        const activeTimerBaby = getRunningSleepBaby() || getCurrentBaby();
        if (!activeTimerBaby || !activeTimerBaby.sleepTimer || !activeTimerBaby.sleepTimer.running) {
          closeBtLiveSleepScreen();
          return;
        }
        const st = activeTimerBaby.sleepTimer;
        const startMs = st.startTime || Date.now();
        const elapsedSec = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
        const totalMinutes = Math.max(1, Math.round(elapsedSec / 60));
        const hoursInt = Math.floor(totalMinutes / 60);
        const minsInt = totalMinutes % 60;
        const roundedHours = Math.round((totalMinutes / 60) * 100) / 100;
        const entryDate = st.startDateKey || formatDateKeyFromTimestamp(startMs);
        const startStr = st.startTimeStr || formatTimeFromTimestamp(startMs);
        const endStr = getNowTimeStr();
        const noteInput = document.getElementById('btLiveSleepNoteInput');
        const userNote = (typeof optionalNote === 'string' && optionalNote.trim())
          ? optionalNote.trim()
          : (noteInput && noteInput.value ? noteInput.value.trim() : '');

        if (!activeTimerBaby.sleep || !Array.isArray(activeTimerBaby.sleep.entries)) {
          activeTimerBaby.sleep = { entries: [] };
        }
        activeTimerBaby.sleep.entries.push({
          id: 's_' + Date.now(),
          date: entryDate,
          type: st.type || 'Siesta',
          start: startStr,
          end: endStr,
          hours: roundedHours,
          hoursInt,
          minsInt,
          totalMinutes,
          note: userNote || 'Registrado con cronómetro en vivo'
        });

        activeTimerBaby.sleepTimer = { running: false, startTime: null, startTimeStr: '', startDateKey: '', type: 'Siesta', updatedAt: Date.now() };
        if (noteInput) noteInput.value = '';
        saveBtState();
        closeBtLiveSleepScreen();
        renderBtMainContent();
        notifyBt('Sueño guardado', `${formatBabySleepHm(totalMinutes)} registrados (${entryDate})`);
      }

      function cancelBtLiveSleep() {
        const activeTimerBaby = getRunningSleepBaby() || getCurrentBaby();
        if (activeTimerBaby) {
          activeTimerBaby.sleepTimer = { running: false, startTime: null, startTimeStr: '', startDateKey: '', type: 'Siesta', updatedAt: Date.now() };
        }
        const noteInput = document.getElementById('btLiveSleepNoteInput');
        if (noteInput) noteInput.value = '';
        saveBtState();
        closeBtLiveSleepScreen();
        renderBtMainContent();
        notifyBt('Cronómetro cancelado', 'Se detuvo el cronómetro sin guardar');
      }

      function checkAndShowRunningSleepScreenOnResume() {
        try {
          const raw = localStorage.getItem(BT_STORAGE_KEY);
          if (raw) {
            btStore = normalizeStore(JSON.parse(raw));
          }
        } catch (e) {}
        const runningBaby = getRunningSleepBaby();
        if (runningBaby) {
          btStore.activeBabyId = runningBaby.id;
          openBtLiveSleepScreen();
          renderBtMainContent();
        }
      }

      function openBtQuickModal() {
        if (typeof window.openBabyRegistrationChooserFromDay === 'function') {
          window.openBabyRegistrationChooserFromDay();
        }
      }

      document.addEventListener('click', function(e) {
        const selectBabyBtn = e.target.closest('[data-bt-select-baby]');
        if (selectBabyBtn) {
          selectBabyById(selectBabyBtn.getAttribute('data-bt-select-baby'));
          return;
        }
        if (e.target.closest('[data-bt-add-baby]')) {
          addNewBaby();
          return;
        }

        const deltaBtn = e.target.closest('[data-bt-date-delta]');
        if (deltaBtn) {
          const deltaDays = parseInt(deltaBtn.getAttribute('data-bt-date-delta'), 10) || 0;
          const baseParts = String(btSelectedDateKey || getTodayDateKey()).split('-').map(Number);
          if (baseParts.length === 3 && baseParts.every(Number.isInteger)) {
            const dObj = new Date(baseParts[0], baseParts[1] - 1, baseParts[2] + deltaDays);
            btSelectedDateKey = formatDateKey(dObj.getFullYear(), dObj.getMonth(), dObj.getDate());
            renderBtMainContent();
          }
          return;
        }
        if (e.target.closest('[data-bt-goto-today]')) {
          btSelectedDateKey = getTodayDateKey();
          renderBtMainContent();
          return;
        }
        const selectDayKeyBtn = e.target.closest('[data-bt-select-day-key]');
        if (selectDayKeyBtn) {
          btSelectedDateKey = selectDayKeyBtn.getAttribute('data-bt-select-day-key');
          btCuidadosFilter = 'all';
          renderBtMainContent();
          return;
        }

        const tabBtn = e.target.closest('[data-bt-tab]');
        if (tabBtn) {
          const nextTab = mapLegacyTabName(tabBtn.getAttribute('data-bt-tab'));
          if (nextTab !== mapLegacyTabName(btStore.activeTab || 'cuidados')) resetBtSubTabsToFirst();
          setBtActiveTab(nextTab);
          return;
        }

        const careFilterBtn = e.target.closest('[data-bt-care-filter]');
        if (careFilterBtn) {
          btCuidadosFilter = careFilterBtn.getAttribute('data-bt-care-filter');
          renderBtMainContent();
          return;
        }

        const saludTabBtn = e.target.closest('[data-bt-salud-tab]');
        if (saludTabBtn) {
          btSaludSubTab = saludTabBtn.getAttribute('data-bt-salud-tab') || 'vacunas';
          renderBtMainContent();
          return;
        }

        const quickToggleVaxBtn = e.target.closest('[data-bt-quick-toggle-vax]');
        if (quickToggleVaxBtn) {
          e.stopPropagation();
          const vId = quickToggleVaxBtn.getAttribute('data-bt-quick-toggle-vax');
          const btSt = getCurrentBaby();
          const vaxItem = (btSt.health.vaccines || []).find(x => x.id === vId);
          if (vaxItem) {
            vaxItem.done = !vaxItem.done;
            vaxItem.updatedAt = Date.now();
            if (vaxItem.done && !vaxItem.date) {
              vaxItem.date = btSelectedDateKey || getTodayDateKey();
            }
            saveBtState();
            renderBtMainContent();
            notifyBt('Vacuna', vaxItem.done ? `${vaxItem.name} marcada como aplicada (${vaxItem.date})` : `${vaxItem.name} marcada como pendiente`);
          }
          return;
        }

        const ctrlSubTabBtn = e.target.closest('[data-bt-control-subtab]');
        if (ctrlSubTabBtn) {
          btSaludControlSubTab = ctrlSubTabBtn.getAttribute('data-bt-control-subtab') || 'upcoming';
          renderBtMainContent();
          return;
        }

        const ctrlModeBtn = e.target.closest('[data-bt-control-mode]');
        if (ctrlModeBtn) {
          btSaludControlStatsMode = ctrlModeBtn.getAttribute('data-bt-control-mode') || 'month';
          renderBtMainContent();
          return;
        }

        const ctrlDeltaBtn = e.target.closest('[data-bt-control-period-delta]');
        if (ctrlDeltaBtn) {
          const delta = parseInt(ctrlDeltaBtn.getAttribute('data-bt-control-period-delta'), 10) || 0;
          if (btSaludControlStatsMode === 'month') {
            btSaludControlStatsDate = new Date(btSaludControlStatsDate.getFullYear(), btSaludControlStatsDate.getMonth() + delta, 1);
          } else if (btSaludControlStatsMode === 'year') {
            btSaludControlStatsDate = new Date(btSaludControlStatsDate.getFullYear() + delta, btSaludControlStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const medSubTabBtn = e.target.closest('[data-bt-med-subtab]');
        if (medSubTabBtn) {
          btSaludMedSubTab = medSubTabBtn.getAttribute('data-bt-med-subtab') || 'today';
          renderBtMainContent();
          return;
        }

        const medModeBtn = e.target.closest('[data-bt-med-mode]');
        if (medModeBtn) {
          btSaludMedStatsMode = medModeBtn.getAttribute('data-bt-med-mode') || 'month';
          renderBtMainContent();
          return;
        }

        const medDeltaBtn = e.target.closest('[data-bt-med-period-delta]');
        if (medDeltaBtn) {
          const delta = parseInt(medDeltaBtn.getAttribute('data-bt-med-period-delta'), 10) || 0;
          if (btSaludMedStatsMode === 'month') {
            btSaludMedStatsDate = new Date(btSaludMedStatsDate.getFullYear(), btSaludMedStatsDate.getMonth() + delta, 1);
          } else if (btSaludMedStatsMode === 'year') {
            btSaludMedStatsDate = new Date(btSaludMedStatsDate.getFullYear() + delta, btSaludMedStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const medExpBtn = e.target.closest('[data-bt-toggle-medstat-exp]');
        if (medExpBtn) {
          const mId = medExpBtn.getAttribute('data-bt-toggle-medstat-exp');
          if (btExpandedBabyMedStats.has(mId)) btExpandedBabyMedStats.delete(mId);
          else btExpandedBabyMedStats.add(mId);
          renderBtMainContent();
          return;
        }

        const cuidadosTabBtn = e.target.closest('[data-bt-cuidados-tab]');
        if (cuidadosTabBtn) {
          btCuidadosSubTab = cuidadosTabBtn.getAttribute('data-bt-cuidados-tab') || 'comida';
          renderBtMainContent();
          return;
        }

        const feedSubTabBtn = e.target.closest('[data-bt-feed-subtab]');
        if (feedSubTabBtn) {
          btCuidadosFeedSubTab = feedSubTabBtn.getAttribute('data-bt-feed-subtab') || 'today';
          renderBtMainContent();
          return;
        }
        const feedModeBtn = e.target.closest('[data-bt-feed-mode]');
        if (feedModeBtn) {
          btCuidadosFeedStatsMode = feedModeBtn.getAttribute('data-bt-feed-mode') || 'month';
          renderBtMainContent();
          return;
        }
        const feedDeltaBtn = e.target.closest('[data-bt-feed-period-delta]');
        if (feedDeltaBtn) {
          const delta = parseInt(feedDeltaBtn.getAttribute('data-bt-feed-period-delta'), 10) || 0;
          if (btCuidadosFeedStatsMode === 'month') {
            btCuidadosFeedStatsDate = new Date(btCuidadosFeedStatsDate.getFullYear(), btCuidadosFeedStatsDate.getMonth() + delta, 1);
          } else if (btCuidadosFeedStatsMode === 'year') {
            btCuidadosFeedStatsDate = new Date(btCuidadosFeedStatsDate.getFullYear() + delta, btCuidadosFeedStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const pickupModeBtn = e.target.closest('[data-bt-pickup-mode]');
        if (pickupModeBtn) {
          btCuidadosPickupStatsMode = pickupModeBtn.getAttribute('data-bt-pickup-mode') || 'month';
          renderBtMainContent();
          return;
        }
        const pickupDeltaBtn = e.target.closest('[data-bt-pickup-period-delta]');
        if (pickupDeltaBtn) {
          const delta = parseInt(pickupDeltaBtn.getAttribute('data-bt-pickup-period-delta'), 10) || 0;
          if (btCuidadosPickupStatsMode === 'month') {
            btCuidadosPickupStatsDate = new Date(btCuidadosPickupStatsDate.getFullYear(), btCuidadosPickupStatsDate.getMonth() + delta, 1);
          } else if (btCuidadosPickupStatsMode === 'year') {
            btCuidadosPickupStatsDate = new Date(btCuidadosPickupStatsDate.getFullYear() + delta, btCuidadosPickupStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const canModeBtn = e.target.closest('[data-bt-can-mode]');
        if (canModeBtn) {
          btCuidadosCanStatsMode = canModeBtn.getAttribute('data-bt-can-mode') || 'month';
          renderBtMainContent();
          return;
        }
        const canDeltaBtn = e.target.closest('[data-bt-can-period-delta]');
        if (canDeltaBtn) {
          const delta = parseInt(canDeltaBtn.getAttribute('data-bt-can-period-delta'), 10) || 0;
          if (btCuidadosCanStatsMode === 'month') {
            btCuidadosCanStatsDate = new Date(btCuidadosCanStatsDate.getFullYear(), btCuidadosCanStatsDate.getMonth() + delta, 1);
          } else if (btCuidadosCanStatsMode === 'year') {
            btCuidadosCanStatsDate = new Date(btCuidadosCanStatsDate.getFullYear() + delta, btCuidadosCanStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const invTabBtn = e.target.closest('[data-bt-inv-tab]');
        if (invTabBtn) {
          btInventarioSubTab = invTabBtn.getAttribute('data-bt-inv-tab') || 'leche';
          renderBtMainContent();
          return;
        }

        const gotoInvBtn = e.target.closest('[data-bt-goto-inv]');
        if (gotoInvBtn) {
          const gotoInvTarget = gotoInvBtn.getAttribute('data-bt-goto-inv') || 'leche';
          btCuidadosSubTab = gotoInvTarget === 'panales' ? 'panal' : 'comida';
          if (gotoInvTarget === 'panales') btCuidadosDiaperSubTab = 'stock';
          else btCuidadosFeedSubTab = 'stock';
          setBtActiveTab('cuidados');
          return;
        }

        const milkAdjBtn = e.target.closest('[data-bt-milk-stock-adj]');
        if (milkAdjBtn) {
          const delta = parseInt(milkAdjBtn.getAttribute('data-bt-milk-stock-adj'), 10) || 0;
          const btSt = getCurrentBaby();
          if (!btSt.feeding) btSt.feeding = { milkGoalMl: 600, entries: [], milkPickups: [], formulaCans: [], milkStockAdjustment: 0 };
          btSt.feeding.milkStockAdjustment = (Number(btSt.feeding.milkStockAdjustment) || 0) + delta;
          btSt.feeding.milkStockAdjUpdatedAt = Date.now();
          saveBtState();
          renderBtMainContent();
          return;
        }

        const diaperAdjBtn = e.target.closest('[data-bt-diaper-stock-adj]');
        if (diaperAdjBtn) {
          const delta = parseInt(diaperAdjBtn.getAttribute('data-bt-diaper-stock-adj'), 10) || 0;
          const btSt = getCurrentBaby();
          if (!btSt.diapers) btSt.diapers = { entries: [], purchases: [], stockAdjustment: 0 };
          btSt.diapers.stockAdjustment = (Number(btSt.diapers.stockAdjustment) || 0) + delta;
          btSt.diapers.stockAdjUpdatedAt = Date.now();
          saveBtState();
          renderBtMainContent();
          return;
        }

        const invDiaperModeBtn = e.target.closest('[data-bt-inv-diaper-mode]');
        if (invDiaperModeBtn) {
          btInvDiaperStatsMode = invDiaperModeBtn.getAttribute('data-bt-inv-diaper-mode') || 'month';
          renderBtMainContent();
          return;
        }

        const invDiaperDeltaBtn = e.target.closest('[data-bt-inv-diaper-delta]');
        if (invDiaperDeltaBtn) {
          const delta = parseInt(invDiaperDeltaBtn.getAttribute('data-bt-inv-diaper-delta'), 10) || 0;
          if (btInvDiaperStatsMode === 'month') {
            btInvDiaperStatsDate = new Date(btInvDiaperStatsDate.getFullYear(), btInvDiaperStatsDate.getMonth() + delta, 1);
          } else if (btInvDiaperStatsMode === 'year') {
            btInvDiaperStatsDate = new Date(btInvDiaperStatsDate.getFullYear() + delta, btInvDiaperStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        if (e.target.closest('[data-bt-goto-diaper-stock]')) {
          btCuidadosSubTab = 'panal';
          btCuidadosDiaperSubTab = 'stock';
          setBtActiveTab('cuidados');
          return;
        }
        const diaperSubTabBtn = e.target.closest('[data-bt-diaper-subtab]');
        if (diaperSubTabBtn) {
          btCuidadosDiaperSubTab = diaperSubTabBtn.getAttribute('data-bt-diaper-subtab') || 'today';
          renderBtMainContent();
          return;
        }
        const diaperModeBtn = e.target.closest('[data-bt-diaper-mode]');
        if (diaperModeBtn) {
          btCuidadosDiaperStatsMode = diaperModeBtn.getAttribute('data-bt-diaper-mode') || 'month';
          renderBtMainContent();
          return;
        }
        const diaperDeltaBtn = e.target.closest('[data-bt-diaper-period-delta]');
        if (diaperDeltaBtn) {
          const delta = parseInt(diaperDeltaBtn.getAttribute('data-bt-diaper-period-delta'), 10) || 0;
          if (btCuidadosDiaperStatsMode === 'month') {
            btCuidadosDiaperStatsDate = new Date(btCuidadosDiaperStatsDate.getFullYear(), btCuidadosDiaperStatsDate.getMonth() + delta, 1);
          } else if (btCuidadosDiaperStatsMode === 'year') {
            btCuidadosDiaperStatsDate = new Date(btCuidadosDiaperStatsDate.getFullYear() + delta, btCuidadosDiaperStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const sleepSubTabBtn = e.target.closest('[data-bt-sleep-subtab]');
        if (sleepSubTabBtn) {
          btCuidadosSleepSubTab = sleepSubTabBtn.getAttribute('data-bt-sleep-subtab') || 'today';
          renderBtMainContent();
          return;
        }
        const sleepModeBtn = e.target.closest('[data-bt-sleep-mode]');
        if (sleepModeBtn) {
          btCuidadosSleepStatsMode = sleepModeBtn.getAttribute('data-bt-sleep-mode') || 'month';
          renderBtMainContent();
          return;
        }
        const sleepDeltaBtn = e.target.closest('[data-bt-sleep-period-delta]');
        if (sleepDeltaBtn) {
          const delta = parseInt(sleepDeltaBtn.getAttribute('data-bt-sleep-period-delta'), 10) || 0;
          if (btCuidadosSleepStatsMode === 'month') {
            btCuidadosSleepStatsDate = new Date(btCuidadosSleepStatsDate.getFullYear(), btCuidadosSleepStatsDate.getMonth() + delta, 1);
          } else if (btCuidadosSleepStatsMode === 'year') {
            btCuidadosSleepStatsDate = new Date(btCuidadosSleepStatsDate.getFullYear() + delta, btCuidadosSleepStatsDate.getMonth(), 1);
          }
          renderBtMainContent();
          return;
        }

        const btState = getCurrentBaby();
        const dateKey = btSelectedDateKey;

        const quickFeedBtn = e.target.closest('[data-bt-quick-feed]');
        if (quickFeedBtn) {
          e.stopPropagation();
          const kind = quickFeedBtn.getAttribute('data-bt-quick-feed');
          const time = getNowTimeStr();
          if (kind === 'milk') {
            btState.feeding.entries.push({ id: 'f_' + Date.now(), date: dateKey, time, kind: 'milk', amountMl: 120, label: 'Toma rápida de leche' });
            notifyBt('Alimentación', `+120 ml de leche (${dateKey})`);
          } else if (kind === 'water') {
            btState.feeding.entries.push({ id: 'f_' + Date.now(), date: dateKey, time, kind: 'water', amountMl: 50, label: 'Agua fresca' });
            notifyBt('Hidratación', `+50 ml de agua (${dateKey})`);
          } else if (kind === 'solid') {
            btState.feeding.entries.push({ id: 'f_' + Date.now(), date: dateKey, time, kind: 'solid', amountMl: 0, label: 'Comida sólida / fruta' });
            notifyBt('Alimentación', `Comida sólida registrada (${dateKey})`);
          }
          saveBtState();
          renderBtMainContent();
          return;
        }

        const quickDiaperBtn = e.target.closest('[data-bt-quick-diaper]');
        if (quickDiaperBtn) {
          e.stopPropagation();
          const type = quickDiaperBtn.getAttribute('data-bt-quick-diaper');
          const icon = type === 'Mojado' ? '💧' : (type === 'Sucio' ? '💩' : '✨');
          btState.diapers.entries.push({
            id: 'd_' + Date.now(),
            date: dateKey,
            time: getNowTimeStr(),
            type,
            icon,
            note: 'Registro rápido',
            ...btDiaperStockFields(btState, btDiaperDefaultKey(btState))
          });
          saveBtState();
          renderBtMainContent();
          notifyBt('Pañales', `Pañal ${type.toLowerCase()} (${dateKey})`);
          return;
        }

        if (e.target.closest('[data-bt-quick-action="temp"]')) {
          e.stopPropagation();
          openBtQuickModal();
          return;
        }

        const gotoEl = e.target.closest('[data-bt-goto]');
        if (gotoEl) {
          setBtActiveTab(gotoEl.getAttribute('data-bt-goto'));
          return;
        }

        const vaxOpenBtn = e.target.closest('[data-bt-open-vaccine]');
        if (vaxOpenBtn) {
          e.stopPropagation();
          openBtVaccineModal(vaxOpenBtn.getAttribute('data-bt-open-vaccine'));
          return;
        }

        const mileEl = e.target.closest('[data-bt-toggle-milestone]');
        if (mileEl) {
          const id = mileEl.getAttribute('data-bt-toggle-milestone');
          const m = btState.development.milestones.find(x => x.id === id);
          if (m) {
            m.done = !m.done;
            m.updatedAt = Date.now();
            if (m.done && !m.date) m.date = btSelectedDateKey || getTodayDateKey();
            saveBtState();
            renderBtMainContent();
            notifyBt('Desarrollo', m.title);
          }
          return;
        }
        const delMilestone = e.target.closest('[data-bt-del-milestone]');
        if (delMilestone) {
          const id = delMilestone.getAttribute('data-bt-del-milestone');
          recordBtDeletedId(id);
          btState.development.milestones = btState.development.milestones.filter(x => x.id !== id);
          saveBtState();
          renderBtMainContent();
          return;
        }

        const delGrowth = e.target.closest('[data-bt-del-growth]');
        if (delGrowth) {
          const id = delGrowth.getAttribute('data-bt-del-growth');
          recordBtDeletedId(id);
          btState.growth = btState.growth.filter(x => x.id !== id);
          saveBtState();
          renderBtMainContent();
          return;
        }

        const delFeed = e.target.closest('[data-bt-del-feed]');
        if (delFeed) {
          const id = delFeed.getAttribute('data-bt-del-feed');
          recordBtDeletedId(id);
          btState.feeding.entries = btState.feeding.entries.filter(x => x.id !== id);
          saveBtState();
          renderBtMainContent();
          return;
        }
        const delMilkPickup = e.target.closest('[data-bt-del-milkpickup]');
        if (delMilkPickup) {
          const id = delMilkPickup.getAttribute('data-bt-del-milkpickup');
          if (btState.feeding && Array.isArray(btState.feeding.milkPickups)) {
            recordBtDeletedId(id);
            btState.feeding.milkPickups = btState.feeding.milkPickups.filter(x => x && x.id !== id);
            saveBtState();
            renderBtMainContent();
            notifyBt('Retiro eliminado', 'Se eliminó el registro de retiro de leche');
          }
          return;
        }
        const finishCanBtn = e.target.closest('[data-bt-finish-can]');
        if (finishCanBtn) {
          const id = finishCanBtn.getAttribute('data-bt-finish-can');
          if (btState.feeding && Array.isArray(btState.feeding.formulaCans)) {
            const targetCan = btState.feeding.formulaCans.find(x => x && x.id === id);
            if (targetCan) {
              targetCan.status = 'finished';
              targetCan.updatedAt = Date.now();
              targetCan.finishedDate = getTodayDateKey();
              saveBtState();
              renderBtMainContent();
              notifyBt('Tarro finalizado', `${targetCan.brand} marcado como terminado hoy`);
            }
          }
          return;
        }
        const delCanBtn = e.target.closest('[data-bt-del-can]');
        if (delCanBtn) {
          const id = delCanBtn.getAttribute('data-bt-del-can');
          if (btState.feeding && Array.isArray(btState.feeding.formulaCans)) {
            recordBtDeletedId(id);
            btState.feeding.formulaCans = btState.feeding.formulaCans.filter(x => x && x.id !== id);
            saveBtState();
            renderBtMainContent();
            notifyBt('Tarro eliminado', 'Se eliminó el registro del tarro');
          }
          return;
        }
        const delDiaperPurchaseBtn = e.target.closest('[data-bt-del-diaperpurchase]');
        if (delDiaperPurchaseBtn) {
          const id = delDiaperPurchaseBtn.getAttribute('data-bt-del-diaperpurchase');
          if (btState.diapers && Array.isArray(btState.diapers.purchases)) {
            recordBtDeletedId(id);
            btState.diapers.purchases = btState.diapers.purchases.filter(x => x && x.id !== id);
            saveBtState();
            renderBtMainContent();
            notifyBt('Paquete eliminado', 'Se actualizó el stock de pañales');
          }
          return;
        }
        const delHealth = e.target.closest('[data-bt-del-health]');
        if (delHealth) {
          const id = delHealth.getAttribute('data-bt-del-health');
          btState.health.logs = btState.health.logs.filter(x => x.id !== id);
          saveBtState();
          renderBtMainContent();
          return;
        }
        const delSleep = e.target.closest('[data-bt-del-sleep]');
        if (delSleep) {
          const id = delSleep.getAttribute('data-bt-del-sleep');
          recordBtDeletedId(id);
          btState.sleep.entries = btState.sleep.entries.filter(x => x.id !== id);
          saveBtState();
          renderBtMainContent();
          return;
        }
        const delDiaper = e.target.closest('[data-bt-del-diaper]');
        if (delDiaper) {
          const id = delDiaper.getAttribute('data-bt-del-diaper');
          recordBtDeletedId(id);
          btState.diapers.entries = btState.diapers.entries.filter(x => x.id !== id);
          saveBtState();
          renderBtMainContent();
          return;
        }

        const toggleControlBtn = e.target.closest('[data-bt-toggle-medcontrol]');
        if (toggleControlBtn) {
          const id = toggleControlBtn.getAttribute('data-bt-toggle-medcontrol');
          const ctrl = (btState.health.medicalControls || []).find(c => c.id === id);
          if (ctrl) {
            ctrl.attended = !ctrl.attended;
            ctrl.updatedAt = Date.now();
            saveBtState();
            renderBtMainContent();
            notifyBt('Control médico', ctrl.attended ? 'Marcado como realizado' : 'Marcado como pendiente');
          }
          return;
        }
        const delControlBtn = e.target.closest('[data-bt-del-medcontrol]');
        if (delControlBtn) {
          const id = delControlBtn.getAttribute('data-bt-del-medcontrol');
          recordBtDeletedId(id);
          btState.health.medicalControls = (btState.health.medicalControls || []).filter(c => c.id !== id);
          saveBtState();
          renderBtMainContent();
          notifyBt('Control médico', 'Registro eliminado');
          return;
        }

        const toggleDoseBtn = e.target.closest('[data-bt-toggle-babydose]');
        if (toggleDoseBtn) {
          const logKey = toggleDoseBtn.getAttribute('data-bt-toggle-babydose');
          if (!btState.health.medLogs) btState.health.medLogs = {};
          btState.health.medLogs[logKey] = !btState.health.medLogs[logKey];
          saveBtState();
          renderBtMainContent();
          notifyBt('Medicamento', btState.health.medLogs[logKey] ? 'Toma registrada como completada' : 'Toma marcada como pendiente');
          return;
        }
        const delMedBtn = e.target.closest('[data-bt-del-babymed]');
        if (delMedBtn) {
          const id = delMedBtn.getAttribute('data-bt-del-babymed');
          recordBtDeletedId(id);
          btState.health.medications = (btState.health.medications || []).filter(m => m.id !== id);
          saveBtState();
          renderBtMainContent();
          notifyBt('Medicamento', 'Tratamiento eliminado');
          return;
        }

        const openLiveSleepBtn = e.target.closest('[data-bt-open-live-sleep]');
        if (openLiveSleepBtn) {
          openBtLiveSleepScreen();
          return;
        }
        const startSleepBtn = e.target.closest('[data-bt-start-sleep]');
        if (startSleepBtn) {
          const type = startSleepBtn.getAttribute('data-bt-start-sleep');
          btState.sleepTimer = {
            running: true,
            startTime: Date.now(),
            startTimeStr: getNowTimeStr(),
            startDateKey: dateKey,
            type,
            updatedAt: Date.now()
          };
          saveBtState();
          renderBtMainContent();
          openBtLiveSleepScreen();
          notifyBt('Sueño en vivo', `Cronómetro de ${type.toLowerCase()} iniciado`);
          return;
        }
        if (e.target.closest('#btStopSleepBtn')) {
          stopAndSaveBtLiveSleep();
          return;
        }

        const metricBtn = e.target.closest('[data-bt-growth-metric]');
        if (metricBtn) {
          btStore.growthChartMetric = metricBtn.getAttribute('data-bt-growth-metric');
          saveBtState();
          renderBtMainContent();
          return;
        }

      });

      document.addEventListener('change', function(e) {
        if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-bt-diaper-active')) {
          const b = getCurrentBaby();
          if (b) {
            if (!b.diapers) b.diapers = { entries: [], purchases: [], stockAdjustment: 0 };
            b.diapers.activeStockKey = e.target.value || '';
            b.diapers.activeStockUpdatedAt = Date.now();
            saveBtState();
            renderBtMainContent();
          }
          return;
        }
        if (e.target && e.target.id === 'btDateNavigatorInput') {
          const val = e.target.value;
          if (val && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
            btSelectedDateKey = val;
            renderBtMainContent();
          }
        }
      });

      document.addEventListener('DOMContentLoaded', function() {
        window.openBabyProfileModal = function () {
          const m = document.getElementById('baby-profile-modal');
          const b = document.getElementById('baby-profile-modal-body');
          if (!m || !b) return;
          renderBtPerfil(b);
          m.classList.remove('hidden');
        };
        window.closeBabyProfileModal = function () {
          const m = document.getElementById('baby-profile-modal');
          if (m) m.classList.add('hidden');
        };
        window.addNewBabyProfile = addNewBaby;

        const editBtn = document.getElementById('btBtnEditProfile');
        if (editBtn) editBtn.addEventListener('click', () => window.openBabyProfileModal());
        const avatarEl = document.getElementById('btProfileAvatar');
        if (avatarEl) avatarEl.addEventListener('click', () => window.openBabyProfileModal());
        const heightCard = document.getElementById('btStatHeightCard');
        if (heightCard) heightCard.addEventListener('click', () => openBabyGrowthQuickModal());
        const weightCard = document.getElementById('btStatWeightCard');
        if (weightCard) weightCard.addEventListener('click', () => openBabyGrowthQuickModal());
        const zodiacCard = document.getElementById('btStatZodiacCard');
        if (zodiacCard) zodiacCard.addEventListener('click', () => window.openBabyProfileModal());
        const chineseCard = document.getElementById('btStatChineseCard');
        if (chineseCard) chineseCard.addEventListener('click', () => window.openBabyProfileModal());

        const liveStopSaveBtn = document.getElementById('btLiveSleepStopSaveBtn');
        if (liveStopSaveBtn) liveStopSaveBtn.addEventListener('click', () => stopAndSaveBtLiveSleep());
        const liveMinimizeBtn = document.getElementById('btLiveSleepMinimizeBtn');
        if (liveMinimizeBtn) liveMinimizeBtn.addEventListener('click', closeBtLiveSleepScreen);
        const liveCloseTopBtn = document.getElementById('btLiveSleepCloseTopBtn');
        if (liveCloseTopBtn) liveCloseTopBtn.addEventListener('click', closeBtLiveSleepScreen);
        const liveCancelBtn = document.getElementById('btLiveSleepCancelTimerBtn');
        if (liveCancelBtn) liveCancelBtn.addEventListener('click', cancelBtLiveSleep);

        const bannerOpenBtn = document.getElementById('btOpenLiveSleepScreenFromBannerBtn');
        if (bannerOpenBtn) bannerOpenBtn.addEventListener('click', openBtLiveSleepScreen);
        const bannerExpandBtn = document.getElementById('btBannerExpandSleepBtn');
        if (bannerExpandBtn) bannerExpandBtn.addEventListener('click', openBtLiveSleepScreen);
        const bannerStopBtn = document.getElementById('btBannerStopSleepBtn');
        if (bannerStopBtn) bannerStopBtn.addEventListener('click', () => stopAndSaveBtLiveSleep());

        if (btSleepInterval) clearInterval(btSleepInterval);
        btSleepInterval = setInterval(updateBtSleepTimerDisplay, 1000);

        // Si había un cronómetro de sueño en vivo activo al abrir la app, mostrar de inmediato la pantalla del cronómetro
        checkAndShowRunningSleepScreenOnResume();
        updateBtCloudSyncUI();
        if (btCloudConfig && btCloudConfig.enabled) {
          startBabyCloudRealtimeListener();
        }
      });

      document.addEventListener('visibilitychange', function() {
        if (document.visibilityState === 'visible') {
          checkAndShowRunningSleepScreenOnResume();
          if (btCloudConfig && btCloudConfig.enabled) {
            performBabyCloudSync(false);
          }
        }
      });

      window.addEventListener('pageshow', function() {
        checkAndShowRunningSleepScreenOnResume();
      });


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
          const raw = localStorage.getItem(BT_CLOUD_CONFIG_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.dbUrl && parsed.roomCode) return parsed;
          }
        } catch (e) {}
        return { enabled: false, dbUrl: '', roomCode: '', deviceName: '' };
      }

      function saveBtCloudConfigState(cfg) {
        btCloudConfig = cfg;
        try {
          localStorage.setItem(BT_CLOUD_CONFIG_KEY, JSON.stringify(cfg));
        } catch (e) {}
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
        } catch (e) {}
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
        try { localStorage.setItem('cal_deleted_shift_ids_v1', JSON.stringify(delMap)); } catch (e) {}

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
          try { if (typeof saveToLocalStorage === 'function') saveToLocalStorage({ skipCloudPush: true }); } catch (e) {}
          try { if (typeof renderCalendar === 'function') renderCalendar(); } catch (e) {}
        }
        return changed;
      }

      function getBtCloudEndpointUrl() {
        if (!btCloudConfig || !btCloudConfig.enabled || !btCloudConfig.roomCode) return '';
        const base = normalizeFirebaseDbUrl(DEFAULT_OMNITASK_FIREBASE_URL || btCloudConfig.dbUrl);
        if (DEFAULT_OMNITASK_FIREBASE_URL && btCloudConfig.dbUrl !== DEFAULT_OMNITASK_FIREBASE_URL) {
          btCloudConfig.dbUrl = DEFAULT_OMNITASK_FIREBASE_URL;
          try { localStorage.setItem(BT_CLOUD_SYNC_KEY, JSON.stringify(btCloudConfig)); } catch (e) {}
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
        } catch (e) {}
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
        const local = normalizeStore(localRaw);
        const remote = normalizeStore(remoteRaw);

        const rawMergedDeleted = Object.assign({}, local.deletedIds || {});
        Object.entries(remote.deletedIds || {}).forEach(([k, rTs]) => {
          const lTs = Number(rawMergedDeleted[k]) || 0;
          rawMergedDeleted[k] = Math.max(lTs, Number(rTs) || 0);
        });
        const mergedDeleted = pruneBtDeletedIds(rawMergedDeleted, BT_DELETED_TTL_DAYS_DEFAULT, BT_DELETED_MAX_ENTRIES);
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

        return normalizeStore({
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
          const count = (btStore && btStore.deletedIds && typeof btStore.deletedIds === 'object')
            ? Object.keys(btStore.deletedIds).length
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
                  renderBtMainContent();
                }
              }, 180);
            }, { once: true });
          }
          return;
        }
        btPendingCloudRender = false;
        renderBtMainContent();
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
            const prevSnapshot = JSON.stringify({ babies: btStore.babies, deletedIds: btStore.deletedIds });
            const mergedStore = mergeBabyStoresForCloudSync(btStore, remotePayload.babyTracker);
            const nextSnapshot = JSON.stringify({ babies: mergedStore.babies, deletedIds: mergedStore.deletedIds });
            if (prevSnapshot !== nextSnapshot) {
              btStore = mergedStore;
              btStore.lastUpdatedAt = Math.max(Number(btStore.lastUpdatedAt || 0), Number(remotePayload.updatedAt || 0));
              saveBtState({ skipCloudPush: true });
              safeRenderBtFromCloudSync();
              updateBtSleepTimerDisplay();
            }
          }
          if (remotePayload && typeof window.mergeFamilyExtrasFromCloud === 'function') {
            window.mergeFamilyExtrasFromCloud(remotePayload);
          }

          if (pushAfterMerge || btCloudLocalVersion !== btCloudPushedVersion || !remotePayload || !remotePayload.babyTracker) {
            const versionAtPush = btCloudLocalVersion;
            const syncedBabiesOnly = (btStore.babies || []).filter(b => b && b.cloudSyncEnabled !== false);
            const cloudSafeStore = Object.assign({}, btStore, {
              babies: syncedBabiesOnly,
              activeBabyId: syncedBabiesOnly.some(b => b.id === btStore.activeBabyId)
                ? btStore.activeBabyId
                : (syncedBabiesOnly[0] ? syncedBabiesOnly[0].id : btStore.activeBabyId)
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
                if (remoteData && remoteData.babyTracker && Number(remoteData.updatedAt) > Number(btStore.lastUpdatedAt || 0)) {
                  const prevSnapshot = JSON.stringify({ babies: btStore.babies, deletedIds: btStore.deletedIds });
                  const mergedStore = mergeBabyStoresForCloudSync(btStore, remoteData.babyTracker);
                  const nextSnapshot = JSON.stringify({ babies: mergedStore.babies, deletedIds: mergedStore.deletedIds });
                  btStore = mergedStore;
                  btStore.lastUpdatedAt = Math.max(Number(btStore.lastUpdatedAt || 0), Number(remoteData.updatedAt || 0));
                  saveBtState({ skipCloudPush: true });
                  if (prevSnapshot !== nextSnapshot) {
                    safeRenderBtFromCloudSync();
                  }
                  updateBtSleepTimerDisplay();
                  const nowStr = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                  updateBtCloudSyncUI('online', `✔ Actualizado en vivo (${nowStr}) por ${remoteData.updatedBy || 'otro celular'}.`);
                }
              } catch (e) {}
            };
            btCloudEventSource.addEventListener('put', handleFirebaseSseEvent);
            btCloudEventSource.addEventListener('patch', handleFirebaseSseEvent);
          } catch (e) {}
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
          try { btCloudEventSource.close(); } catch (e) {}
          btCloudEventSource = null;
        }
        if (btCloudPollInterval) {
          clearInterval(btCloudPollInterval);
          btCloudPollInterval = null;
        }
      }

      function openBabyCloudSyncModal() {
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
          }).catch(() => {});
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
          try { await fetch(endpoint, { method: 'DELETE' }); } catch (e) {}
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
          if (babyId && btStore && Array.isArray(btStore.babies)) {
            const b = btStore.babies.find(x => x.id === babyId);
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
          saveBtState({ skipCloudPush: !roomCode });
          if (typeof renderBtHeader === 'function') renderBtHeader();
          if (typeof updateBtCloudSyncUI === 'function') updateBtCloudSyncUI();
        } catch (_) {}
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
        const beforeCount = (btStore && btStore.deletedIds && typeof btStore.deletedIds === 'object')
          ? Object.keys(btStore.deletedIds).length
          : 0;
        // Conserva solo las bajas de los últimos 7 días (máximo 100) para aligerar localStorage y Firebase
        btStore.deletedIds = pruneBtDeletedIds(btStore.deletedIds, 7, 100);
        const afterCount = Object.keys(btStore.deletedIds).length;
        saveBtState();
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
          }).catch(() => {});
        } else if (rulesEl) {
          rulesEl.select();
          document.execCommand('copy');
          showToast('Reglas Copiadas', 'Pégalas en la pestaña "Reglas" de Firebase Realtime Database y pulsa Publicar.', 'fa-shield-halved', 'text-emerald-400');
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

      window.setBtActiveTab = setBtActiveTab;
      window.openBtQuickModal = openBtQuickModal;
      window.openBtVaccineModal = openBtVaccineModal;
      window.closeBtVaccineModal = closeBtVaccineModal;
      window.openBtLiveSleepScreen = openBtLiveSleepScreen;
      window.closeBtLiveSleepScreen = closeBtLiveSleepScreen;
      window.stopAndSaveBtLiveSleepGlobal = stopAndSaveBtLiveSleep;
      window.renderBabyTrackerView = function() {
        renderBtMainContent();
      };
      window.getBabyTrackerState = function() {
        return btStore;
      };
      window.setBabyTrackerState = function(newState) {
        if (newState && typeof newState === 'object') {
          btStore = normalizeStore(newState);
          btSelectedDateKey = getTodayDateKey();
          saveBtState();
          renderBtMainContent();
        }
      };
      window.resetBabyTrackerState = function() {
        btStore = createDefaultStore();
        saveBtState();
        renderBtMainContent();
      };
    })();
