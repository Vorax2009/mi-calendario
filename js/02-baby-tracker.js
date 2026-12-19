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
          const raw = window.OmniStore.get(BT_STORAGE_KEY);
          if (raw) return normalizeStore(JSON.parse(raw));
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('02-baby-tracker.js', e); }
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
            const ab = getCurrentBaby();
            if (ab) ab.updatedAt = nowTs;
          } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('02-baby-tracker.js', _err); }
        }
        try {
          window.OmniStore.set(BT_STORAGE_KEY, JSON.stringify(btStore));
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
        if (!options.skipCloudPush && typeof window.scheduleBabyCloudPush === 'function') {
          window.scheduleBabyCloudPush();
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
          if (typeof refreshPrimaryCalendarMarkers === 'function') refreshPrimaryCalendarMarkers();
          if (typeof renderMonthCalendar === 'function') renderMonthCalendar();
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

      window.shareBabySummary = async function () {
        try {
          const b = getCurrentBaby();
          if (!b || !b.profile || !b.profile.name) {
            notifyBt('Completa el perfil', 'Agrega el nombre y fecha de nacimiento para compartir su resumen.');
            return;
          }
          const name = b.profile.name;
          const ageBadge = (document.getElementById('btProfileAgeBadge') && document.getElementById('btProfileAgeBadge').textContent) || '';
          const hTxt = (document.getElementById('btStatHeight') && document.getElementById('btStatHeight').textContent) || '—';
          const wTxt = (document.getElementById('btStatWeight') && document.getElementById('btStatWeight').textContent) || '—';
          const ms = (b.development && Array.isArray(b.development.milestones)) ? b.development.milestones : [];
          const doneMs = ms.filter(m => m.done);
          const lastMs = doneMs.length ? (doneMs[doneMs.length - 1].title || '') : '';
          const vacs = (b.health && Array.isArray(b.health.vaccines)) ? b.health.vaccines.filter(v => v.done).length : 0;

          const lines = [
            `👶 *Resumen de ${name}*${ageBadge ? ` (${ageBadge})` : ''}`,
            `📏 Talla: ${hTxt} · ⚖️ Peso: ${wTxt}`
          ];
          if (ms.length > 0) {
            lines.push(`🌟 Hitos logrados: ${doneMs.length}/${ms.length}${lastMs ? ` (último: ${lastMs})` : ''}`);
          }
          if (vacs > 0) {
            lines.push(`💉 Vacunas aplicadas: ${vacs}`);
          }
          lines.push('', '📲 Organizado con *OmniTask*: https://play.google.com/store/apps/details?id=cl.vorax2009.micalendario');
          const txt = lines.join('\n');

          if (navigator.share) {
            await navigator.share({ title: `Resumen de ${name}`, text: txt });
            return;
          }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(txt);
            notifyBt('Resumen copiado', 'Listo para pegar en WhatsApp.');
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      };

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

      function calculateMoonSign(dateString, timeString = '12:00') { return (window._otBtHelpers && typeof window._otBtHelpers.calculateMoonSign === 'function') ? window._otBtHelpers.calculateMoonSign(dateString, timeString) : null; }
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
        const pillsHtml = btStore.babies.map((b, idx) => {
          const isSelected = b.id === btStore.activeBabyId;
          const label = getBabyDisplayName(b, idx);
          const avatar = (b.profile && b.profile.avatar) || '👶';
          const timerDot = b.sleepTimer && b.sleepTimer.running ? '<span class="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping"></span>' : '';
          return `
            <button type="button" data-bt-select-baby="${escapeHtml(b.id)}" class="py-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all ${isSelected ? 'bg-sky-600 text-white shadow' : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700/70'}">
              ${(b.profile && b.profile.avatarId && b.profile.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml) ? window.getOmniTaskAvatarHtml(b.profile.avatarId, avatar, 18) : `<span>${avatar}</span>`}
              <span>${escapeHtml(label)}</span>
              ${timerDot}
            </button>
          `;
        }).join('') + `
          <button type="button" data-bt-add-baby="1" class="py-1.5 px-2.5 rounded-xl text-xs font-bold text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 flex items-center gap-1 whitespace-nowrap transition-all shrink-0" title="Agregar otro bebé">
            <i class="fa-solid fa-plus text-[11px]"></i>
            <span>Otro bebé</span>
          </button>
        `;
        const activeBaby = getCurrentBaby();
        const activeIdx = btStore.babies.indexOf(activeBaby);
        const activeLabel = getBabyDisplayName(activeBaby, activeIdx);
        const activeAvStr = (activeBaby.profile && activeBaby.profile.avatar) || '👶';
        const activeAvHtml = (activeBaby.profile && activeBaby.profile.avatarId && activeBaby.profile.avatarId !== 'emoji' && window.getOmniTaskAvatarHtml) ? window.getOmniTaskAvatarHtml(activeBaby.profile.avatarId, activeAvStr, 18) : `<span>${activeAvStr}</span>`;
        if (typeof window.otRenderCollapsibleProfileBar === 'function') {
          window.otRenderCollapsibleProfileBar(bar, {
            activeName: activeLabel,
            activeAvatarHtml: activeAvHtml,
            count: btStore.babies.length,
            pillsHtml,
            rerender: renderBabiesSelectorBar
          });
        } else {
          bar.classList.remove('hidden');
          bar.innerHTML = pillsHtml;
        }
      }

      const BT_CONTROL_SPECIALTIES = window.BT_CONTROL_SPECIALTIES;
      const getBabyDosesForDate = window.getBabyDosesForDate;

      function parseBtEntryMs(dateStr, timeStr, fallbackTs) {
        if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
          const [y, m, d] = dateStr.split('-').map(Number);
          let hh = 12, mm = 0;
          if (timeStr && /^\d{1,2}:\d{2}/.test(timeStr)) {
            const pts = timeStr.split(':').map(Number);
            hh = pts[0] || 0;
            mm = pts[1] || 0;
          }
          return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
        }
        return Number(fallbackTs) || 0;
      }

      function updateBt24hSummaryBar(btState) {
        const txtEl = document.getElementById('bt-24h-summary-text');
        if (!txtEl || !btState) return;
        const nowMs = Date.now();
        const cutoff = nowMs - 86400000;
        const feedEntries = Array.isArray(btState.feeding && btState.feeding.entries) ? btState.feeding.entries : [];
        const diaperEntries = Array.isArray(btState.diapers && btState.diapers.entries) ? btState.diapers.entries : [];
        const sleepEntries = Array.isArray(btState.sleep && btState.sleep.entries) ? btState.sleep.entries : [];

        let milkMl = 0;
        feedEntries.forEach(e => {
          if (!e) return;
          const ms = parseBtEntryMs(e.date, e.time, e.createdAt || e.timestamp);
          if (ms >= cutoff && ms <= nowMs + 3600000) {
            const isMilk = e.kind === 'milk' || e.type === 'milk' || (!e.kind && !e.type);
            if (isMilk) milkMl += Number(e.amountMl ?? e.ml ?? 0) || 0;
          }
        });

        let diapersCnt = 0;
        diaperEntries.forEach(e => {
          if (!e) return;
          const ms = parseBtEntryMs(e.date, e.time, e.createdAt || e.timestamp);
          if (ms >= cutoff && ms <= nowMs + 3600000) diapersCnt++;
        });

        let sleepMins = 0;
        sleepEntries.forEach(e => {
          if (!e) return;
          const ms = parseBtEntryMs(e.date, e.endTime || e.startTime || e.time, e.createdAt || e.timestamp);
          if (ms >= cutoff && ms <= nowMs + 3600000) {
            const mins = Number(e.durationMin ?? e.minutes ?? (e.hours ? Number(e.hours) * 60 : 0)) || 0;
            sleepMins += mins;
          }
        });
        const sleepH = Math.floor(sleepMins / 60);
        const sleepM = Math.round(sleepMins % 60);
        const sleepStr = sleepMins > 0 ? (sleepM > 0 ? `${sleepH}h ${sleepM}m` : `${sleepH}h`) : '0h';
        txtEl.textContent = `🍼 ${Math.round(milkMl)} ml · 🧷 ${diapersCnt} pañales · 😴 ${sleepStr}`;
        const lastEl = document.getElementById('bt-24h-last-text');
        if (lastEl) {
          let lastMilkMs = 0;
          feedEntries.forEach(e => {
            if (!e) return;
            const ms = parseBtEntryMs(e.date, e.time, e.createdAt || e.timestamp);
            if (ms > lastMilkMs && ms <= nowMs + 60000) lastMilkMs = ms;
          });
          let lastDiaperMs = 0;
          diaperEntries.forEach(e => {
            if (!e) return;
            const ms = parseBtEntryMs(e.date, e.time, e.createdAt || e.timestamp);
            if (ms > lastDiaperMs && ms <= nowMs + 60000) lastDiaperMs = ms;
          });
          const fmtAgo = (ms) => {
            if (!ms) return '—';
            const mins = Math.max(0, Math.round((nowMs - ms) / 60000));
            if (mins < 60) return `hace ${mins}m`;
            const h = Math.floor(mins / 60), m = mins % 60;
            return m > 0 ? `hace ${h}h ${m}m` : `hace ${h}h`;
          };
          lastEl.textContent = `Última toma: ${fmtAgo(lastMilkMs)} · Último pañal: ${fmtAgo(lastDiaperMs)}`;
        }
      }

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
        updateBt24hSummaryBar(btState);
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
        updateBt24hSummaryBar(getCurrentBaby());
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
        return window._otBtTabs.renderBtCuidados(container, {
          btCuidadosDiaperStatsDate, btCuidadosDiaperStatsMode, btCuidadosDiaperSubTab,
          btCuidadosFeedStatsDate, btCuidadosFeedStatsMode, btCuidadosFeedSubTab,
          btCuidadosSleepStatsDate, btCuidadosSleepStatsMode, btCuidadosSleepSubTab,
          btCuidadosSubTab, btSelectedDateKey,
          setBtSelectedDateKey: (v) => { btSelectedDateKey = v; },
          ensureEntryDate, fmtBtTime, getBtDevStats, getCurrentBaby, getTodayDateKey, updateBtSleepTimerDisplay
        });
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
        if (!window._otBtHelpers || typeof window._otBtHelpers.initBtGrowthChart !== 'function') return;
        return window._otBtHelpers.initBtGrowthChart(btState, canvasId, {
          metric: (btStore && btStore.growthChartMetric) ? btStore.growthChartMetric : 'all',
          theme: (typeof appTheme !== 'undefined' ? appTheme : undefined)
        });
      }
      function renderBtSalud(container) {
        return window._otBtTabs.renderBtSalud(container, {
          BT_CONTROL_SPECIALTIES, btExpandedBabyMedStats,
          btSaludControlStatsDate, btSaludControlStatsMode, btSaludControlSubTab,
          btSaludMedStatsDate, btSaludMedStatsMode, btSaludMedSubTab,
          btSaludSubTab, btSelectedDateKey, btStore, ensureEntryDate,
          getBabyDosesForDate, getBtVaxStats, getCurrentBaby, getTodayDateKey, initBtGrowthChart
        });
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
        return window._otBtTabs.renderBtInventario(container, opts, {
          btCuidadosCanStatsDate, btCuidadosCanStatsMode,
          btCuidadosPickupStatsDate, btCuidadosPickupStatsMode,
          btInvDiaperStatsDate, btInvDiaperStatsMode,
          btInventarioSubTab, btSelectedDateKey, ensureEntryDate,
          getCurrentBaby, getTodayDateKey
        });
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
                  <label class="block text-[11px] font-semibold text-slate-300 mb-1">Nombre del Bebé</label>
                  <input type="text" name="name" value="${escapeHtml(btState.profile.name)}" placeholder="Ej. Sofía Martínez" required class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100" aria-label="Nombre del bebé">
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-300 mb-1">Fecha de Nacimiento</label>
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
                  <label class="block text-[11px] font-semibold text-slate-300 mb-1">Pediatra (opcional)</label>
                  <input type="text" name="pediatrician" value="${escapeHtml(btState.profile.pediatrician)}" placeholder="Nombre del pediatra" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100" aria-label="Nombre del pediatra">
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-300 mb-1">Grupo Sanguíneo (opcional)</label>
                  <input type="text" name="bloodType" value="${escapeHtml(btState.profile.bloodType)}" placeholder="Ej. O+" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100" aria-label="Grupo sanguíneo">
                </div>
                <div class="col-span-2">
                  <label class="block text-[11px] font-semibold text-slate-300 mb-1">Avatar ilustrado (incluye Bebé Niña y Bebé Niño)</label>
                  <input type="hidden" id="btAvatarIdInput" name="avatarId" value="${escapeHtml(btState.profile.avatarId || 'emoji')}">
                  <div id="bt-profile-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-0.5"></div>
                </div>
                <label class="col-span-2 flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 cursor-pointer">
                  <div class="min-w-0">
                    <div class="text-xs font-bold text-slate-100">📅 Mostrar en el calendario</div>
                    <div class="text-[11px] text-slate-400">Ver medicamentos y controles de este bebé en la agenda principal</div>
                  </div>
                  <input type="checkbox" name="showInCalendar" ${(typeof window.isEntityShownInLocalCalendar === "function" ? window.isEntityShownInLocalCalendar("baby", btState.id, btState.profile.showInCalendar) : btState.profile.showInCalendar !== false) ? "checked" : ""} class="w-4 h-4 accent-sky-500 shrink-0">
                </label>



                <div class="col-span-2 bg-slate-900/90 p-3 rounded-xl border border-slate-700/70 text-xs space-y-1.5">
                  <span class="text-[11px] font-bold text-slate-300 block flex items-center gap-1.5">
                    <i class="fa-solid fa-star text-amber-400"></i> Cartas calculadas automáticamente:
                  </span>
                  <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-slate-950 p-2 rounded-lg border border-slate-800">
                      <span class="text-[11px] text-slate-400 block font-semibold mb-0.5">Zodiaco Solar</span>
                      <strong id="btPreviewZodiac" class="text-xs text-amber-300 font-black">${escapeHtml(computed.zodiac)}</strong>
                    </div>
                    <div class="bg-slate-950 p-2 rounded-lg border border-slate-800">
                      <span class="text-[11px] text-slate-400 block font-semibold mb-0.5">Horóscopo Chino</span>
                      <strong id="btPreviewChinese" class="text-xs text-rose-300 font-black">${escapeHtml(computed.chinese)}</strong>
                    </div>
                    <div class="bg-slate-950 p-2 rounded-lg border border-slate-800">
                      <span class="text-[11px] text-slate-400 block font-semibold mb-0.5">Carta Lunar (Luna)</span>
                      <strong id="btPreviewMoon" class="text-xs text-sky-300 font-black">${escapeHtml(computed.moon)}</strong>
                    </div>
                  </div>
                </div>
              </div>
              <div class="space-y-2 pt-2 border-t border-slate-700/60">
                <button type="submit" class="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black shadow active:scale-95">Guardar Perfil</button>
                <button type="button" data-action="addNewBabyFromProfileModal" class="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/40 text-xs font-bold active:scale-95">+ Agregar otro bebé</button>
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
          const _btLocalCal = !!form.querySelector('input[name="showInCalendar"]')?.checked;
          if (typeof window.setEntityShownInLocalCalendar === 'function') {
            window.setEntityShownInLocalCalendar('baby', btState.id, _btLocalCal);
          }
          btState.profile.showInCalendar = true;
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
          const raw = window.OmniStore.get(BT_STORAGE_KEY);
          if (raw) {
            btStore = normalizeStore(JSON.parse(raw));
          }
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('02-baby-tracker.js', e); }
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

        const heroQuickBtn = e.target.closest('[data-bt-hero-quick]');
        if (heroQuickBtn) {
          e.stopPropagation();
          const act = heroQuickBtn.getAttribute('data-bt-hero-quick');
          if (act === 'milk') {
            btState.feeding.entries.push({ id: 'f_' + Date.now(), date: dateKey, time: getNowTimeStr(), kind: 'milk', amountMl: 120, label: 'Toma rápida de leche' });
            saveBtState();
            renderBtMainContent();
            notifyBt('Alimentación', `+120 ml de leche (${dateKey})`);
          } else if (act === 'diaper') {
            btState.diapers.entries.push({
              id: 'd_' + Date.now(),
              date: dateKey,
              time: getNowTimeStr(),
              type: 'Mojado',
              icon: '💧',
              note: 'Registro rápido',
              ...btDiaperStockFields(btState, btDiaperDefaultKey(btState))
            });
            saveBtState();
            renderBtMainContent();
            notifyBt('Pañales', `Pañal mojado (${dateKey})`);
          } else if (act === 'sleep') {
            if (btState.sleepTimer && btState.sleepTimer.running) {
              openBtLiveSleepScreen();
            } else {
              const hr = new Date().getHours();
              const sleepType = (hr >= 20 || hr < 7) ? 'Nocturno' : 'Siesta';
              btState.sleepTimer = {
                running: true,
                startTime: Date.now(),
                startTimeStr: getNowTimeStr(),
                startDateKey: dateKey,
                type: sleepType,
                updatedAt: Date.now()
              };
              saveBtState();
              renderBtMainContent();
              openBtLiveSleepScreen();
            }
          }
          return;
        }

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
          } else if (kind === 'breast_left' || kind === 'breast_right') {
            const sideLbl = kind === 'breast_left' ? 'Pecho izquierdo' : 'Pecho derecho';
            btState.feeding.entries.push({ id: 'f_' + Date.now(), date: dateKey, time, kind: 'milk', amountMl: 0, label: `Lactancia (${sideLbl})` });
            notifyBt('Lactancia', `${sideLbl} registrado (${time})`);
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

      });

      document.addEventListener('visibilitychange', function() {
        if (document.visibilityState === 'visible') {
          checkAndShowRunningSleepScreenOnResume();

        }
      });

      window.addEventListener('pageshow', function() {
        checkAndShowRunningSleepScreenOnResume();
      });



      window.__btInternal = {
        getStore: () => btStore,
        setStore: (s) => { btStore = s; },
        saveState: saveBtState,
        normalizeStore: normalizeStore,
        renderMain: renderBtMainContent,
        pruneDeletedIds: pruneBtDeletedIds,
        getDeletedTtlDays: () => BT_DELETED_TTL_DAYS_DEFAULT
      };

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
