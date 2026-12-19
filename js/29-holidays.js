// Módulo de Feriados por País (extraído de js/01-app-core.js)
    // ===== SISTEMA DE FERIADOS AUTOMÁTICOS POR PAÍS (OFFLINE + ONLINE API) =====
    const HOLIDAY_COUNTRY_STORAGE_KEY = 'cal_holiday_country_mode';
    const HOLIDAY_ENABLED_STORAGE_KEY = 'cal_holidays_enabled';
    const HOLIDAY_API_CACHE_PREFIX = 'cal_holidays_api_v1_';

    const HOLIDAY_COUNTRIES = {
      CL: { code: 'CL', name: 'Chile', flag: '🇨🇱' },
      AR: { code: 'AR', name: 'Argentina', flag: '🇦🇷' },
      PE: { code: 'PE', name: 'Perú', flag: '🇵🇪' },
      CO: { code: 'CO', name: 'Colombia', flag: '🇨🇴' },
      MX: { code: 'MX', name: 'México', flag: '🇲🇽' },
      ES: { code: 'ES', name: 'España', flag: '🇪🇸' },
      UY: { code: 'UY', name: 'Uruguay', flag: '🇺🇾' },
      PY: { code: 'PY', name: 'Paraguay', flag: '🇵🇾' },
      BO: { code: 'BO', name: 'Bolivia', flag: '🇧🇴' },
      EC: { code: 'EC', name: 'Ecuador', flag: '🇪🇨' },
      VE: { code: 'VE', name: 'Venezuela', flag: '🇻🇪' },
      BR: { code: 'BR', name: 'Brasil', flag: '🇧🇷' },
      PA: { code: 'PA', name: 'Panamá', flag: '🇵🇦' },
      CR: { code: 'CR', name: 'Costa Rica', flag: '🇨🇷' },
      DO: { code: 'DO', name: 'República Dominicana', flag: '🇩🇴' },
      GT: { code: 'GT', name: 'Guatemala', flag: '🇬🇹' },
      SV: { code: 'SV', name: 'El Salvador', flag: '🇸🇻' },
      HN: { code: 'HN', name: 'Honduras', flag: '🇭🇳' },
      NI: { code: 'NI', name: 'Nicaragua', flag: '🇳🇮' },
      CU: { code: 'CU', name: 'Cuba', flag: '🇨🇺' },
      PR: { code: 'PR', name: 'Puerto Rico', flag: '🇵🇷' },
      US: { code: 'US', name: 'Estados Unidos', flag: '🇺🇸' },
      CA: { code: 'CA', name: 'Canadá', flag: '🇨🇦' },
      PT: { code: 'PT', name: 'Portugal', flag: '🇵🇹' },
      IT: { code: 'IT', name: 'Italia', flag: '🇮🇹' },
      FR: { code: 'FR', name: 'Francia', flag: '🇫🇷' },
      DE: { code: 'DE', name: 'Alemania', flag: '🇩🇪' },
      GB: { code: 'GB', name: 'Reino Unido', flag: '🇬🇧' }
    };

    const TIMEZONE_TO_COUNTRY = {
      'America/Santiago': 'CL', 'America/Punta_Arenas': 'CL', 'Pacific/Easter': 'CL', 'Chile/Continental': 'CL', 'Chile/EasterIsland': 'CL',
      'America/Buenos_Aires': 'AR', 'America/Cordoba': 'AR', 'America/Mendoza': 'AR', 'America/Argentina/Buenos_Aires': 'AR',
      'America/Argentina/Cordoba': 'AR', 'America/Argentina/Mendoza': 'AR', 'America/Argentina/Salta': 'AR', 'America/Argentina/Jujuy': 'AR',
      'America/Argentina/Tucuman': 'AR', 'America/Argentina/Catamarca': 'AR', 'America/Argentina/La_Rioja': 'AR', 'America/Argentina/San_Juan': 'AR',
      'America/Argentina/San_Luis': 'AR', 'America/Argentina/Rio_Gallegos': 'AR', 'America/Argentina/Ushuaia': 'AR',
      'America/Lima': 'PE',
      'America/Bogota': 'CO',
      'America/Mexico_City': 'MX', 'America/Monterrey': 'MX', 'America/Cancun': 'MX', 'America/Tijuana': 'MX', 'America/Chihuahua': 'MX',
      'America/Hermosillo': 'MX', 'America/Mazatlan': 'MX', 'America/Merida': 'MX', 'America/Matamoros': 'MX', 'America/Ciudad_Juarez': 'MX',
      'America/Bahia_Banderas': 'MX', 'America/Ojinaga': 'MX',
      'Europe/Madrid': 'ES', 'Atlantic/Canary': 'ES', 'Africa/Ceuta': 'ES',
      'America/Montevideo': 'UY',
      'America/Asuncion': 'PY',
      'America/La_Paz': 'BO',
      'America/Guayaquil': 'EC', 'Pacific/Galapagos': 'EC',
      'America/Caracas': 'VE',
      'America/Sao_Paulo': 'BR', 'America/Manaus': 'BR', 'America/Fortaleza': 'BR', 'America/Recife': 'BR', 'America/Belem': 'BR',
      'America/Cuiaba': 'BR', 'America/Campo_Grande': 'BR', 'America/Porto_Velho': 'BR', 'America/Boa_Vista': 'BR', 'America/Maceio': 'BR', 'America/Bahia': 'BR',
      'America/Panama': 'PA',
      'America/Costa_Rica': 'CR',
      'America/Santo_Domingo': 'DO',
      'America/Guatemala': 'GT',
      'America/El_Salvador': 'SV',
      'America/Tegucigalpa': 'HN',
      'America/Managua': 'NI',
      'America/Havana': 'CU',
      'America/Puerto_Rico': 'PR',
      'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US', 'America/Phoenix': 'US',
      'America/Anchorage': 'US', 'Pacific/Honolulu': 'US', 'America/Detroit': 'US', 'America/Boise': 'US', 'America/Indiana/Indianapolis': 'US',
      'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Montreal': 'CA', 'America/Edmonton': 'CA', 'America/Winnipeg': 'CA',
      'America/Halifax': 'CA', 'America/St_Johns': 'CA', 'America/Regina': 'CA',
      'Europe/Lisbon': 'PT', 'Atlantic/Madeira': 'PT', 'Atlantic/Azores': 'PT',
      'Europe/Rome': 'IT',
      'Europe/Paris': 'FR',
      'Europe/Berlin': 'DE',
      'Europe/London': 'GB'
    };

    let holidayCountryMode = readStoredValue(HOLIDAY_COUNTRY_STORAGE_KEY, 'AUTO') || 'AUTO';
    let holidaysEnabled = readStoredValue(HOLIDAY_ENABLED_STORAGE_KEY, 'true') !== 'false';
    let holidaysModalYear = new Date().getFullYear();
    const holidayMemoryCache = {};
    const holidayApiFetchInFlight = new Set();

    function detectExecutionCountryCode() {
      // 1. Zona horaria del teléfono
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        if (tz && TIMEZONE_TO_COUNTRY[tz]) {
          return TIMEZONE_TO_COUNTRY[tz];
        }
        if (tz.startsWith('America/Argentina/')) return 'AR';
        if (tz.startsWith('America/Indiana/') || tz.startsWith('America/Kentucky/') || tz.startsWith('America/North_Dakota/')) return 'US';
      } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }

      // 3. Revisar configuración regional del navegador (navigator.languages / navigator.language)
      try {
        const langs = Array.isArray(navigator.languages) && navigator.languages.length > 0
          ? navigator.languages
          : [navigator.language || ''];
        for (const lang of langs) {
          const parts = String(lang || '').replace('_', '-').split('-');
          if (parts.length >= 2) {
            const region = parts[parts.length - 1].toUpperCase();
            if (HOLIDAY_COUNTRIES[region]) return region;
          }
        }
      } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }

      return 'CL';
    }

    function getActiveHolidayCountryCode() {
      if (holidayCountryMode && holidayCountryMode !== 'AUTO' && HOLIDAY_COUNTRIES[holidayCountryMode]) {
        return holidayCountryMode;
      }
      return detectExecutionCountryCode();
    }

    function getActiveCountryMeta() {
      const code = getActiveHolidayCountryCode();
      return HOLIDAY_COUNTRIES[code] || HOLIDAY_COUNTRIES.CL;
    }

    function setHolidaysEnabled(enabled) {
      if (!requirePremiumFeature('holidays')) { syncHolidayUIControls(); return; }
      holidaysEnabled = !!enabled;
      try { window.OmniStore.set(HOLIDAY_ENABLED_STORAGE_KEY, String(holidaysEnabled)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      syncHolidayUIControls();
      renderAll();
      if (!document.getElementById('holidays-modal')?.classList.contains('hidden')) {
        renderHolidaysModalList();
      }
    }

    function setHolidayCountryMode(mode) {
      if (!requirePremiumFeature('holidays')) { syncHolidayUIControls(); return; }
      holidayCountryMode = (mode && (mode === 'AUTO' || HOLIDAY_COUNTRIES[mode])) ? mode : 'AUTO';
      try { window.OmniStore.set(HOLIDAY_COUNTRY_STORAGE_KEY, holidayCountryMode); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      const activeCode = getActiveHolidayCountryCode();
      ensureCountryHolidaysLoaded(currentDate.getFullYear(), activeCode);
      ensureCountryHolidaysLoaded(holidaysModalYear, activeCode);
      syncHolidayUIControls();
      renderAll();
      if (!document.getElementById('holidays-modal')?.classList.contains('hidden')) {
        renderHolidaysModalList();
      }
      const meta = getActiveCountryMeta();
      showToast('Feriados actualizados', `Mostrando feriados de ${meta.flag} ${meta.name}${holidayCountryMode === 'AUTO' ? ' (Automático)' : ''}.`, 'fa-flag-checkered', 'text-rose-400');
    }

    // Algoritmo de Meeus/Jones/Butcher para calcular Domingo de Pascua (Gregoriano)
    function getEasterSundayDate(year) {
      const a = year % 19;
      const b = Math.floor(year / 100);
      const c = year % 100;
      const d = Math.floor(b / 4);
      const e = b % 4;
      const f = Math.floor((b + 8) / 25);
      const g = Math.floor((b - f + 1) / 3);
      const h = (19 * a + b - d - g + 15) % 30;
      const i = Math.floor(c / 4);
      const k = c % 4;
      const l = (32 + 2 * e + 2 * i - h - k) % 7;
      const m = Math.floor((a + 11 * h + 22 * l) / 451);
      const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
      const day = ((h + l - 7 * m + 114) % 31) + 1;
      return createLocalDate(year, month, day);
    }

    function addDaysLocal(baseDate, offsetDays) {
      return createLocalDate(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays);
    }

    // N-ésimo día de la semana en un mes (ej. 3er lunes de enero: nthWeekdayOfMonth(y, 0, 1, 3))
    function nthWeekdayOfMonth(year, monthIndex, targetDow, n) {
      if (n < 0) {
        const lastDay = new Date(year, monthIndex + 1, 0).getDate();
        let d = createLocalDate(year, monthIndex, lastDay);
        while (d.getDay() !== targetDow) {
          d = addDaysLocal(d, -1);
        }
        return d;
      }
      let d = createLocalDate(year, monthIndex, 1);
      while (d.getDay() !== targetDow) {
        d = addDaysLocal(d, 1);
      }
      return addDaysLocal(d, (n - 1) * 7);
    }

    // Ley 19.668 (Chile): traslada al lunes previo si cae martes, miércoles o jueves; o al lunes siguiente si cae viernes
    function applyChileMondayLaw(dateObj) {
      const dow = dateObj.getDay();
      if (dow === 2) return addDaysLocal(dateObj, -1);
      if (dow === 3) return addDaysLocal(dateObj, -2);
      if (dow === 4) return addDaysLocal(dateObj, -3);
      if (dow === 5) return addDaysLocal(dateObj, 3);
      return dateObj;
    }

    // Ley Emiliani (Colombia): si no es lunes, se traslada al lunes siguiente
    function applyColombiaEmilianiLaw(dateObj) {
      const dow = dateObj.getDay();
      if (dow === 1) return dateObj;
      const delta = dow === 0 ? 1 : (8 - dow);
      return addDaysLocal(dateObj, delta);
    }

    // Traslado argentino (Ley 27.399): martes/miércoles -> lunes previo; jueves/viernes -> lunes siguiente
    function applyArgentinaMovableLaw(dateObj) {
      const dow = dateObj.getDay();
      if (dow === 2) return addDaysLocal(dateObj, -1);
      if (dow === 3) return addDaysLocal(dateObj, -2);
      if (dow === 4) return addDaysLocal(dateObj, 4);
      if (dow === 5) return addDaysLocal(dateObj, 3);
      return dateObj;
    }

    function makeShortHolidayName(name) {
      const clean = String(name || '').trim();
      if (clean.length <= 14) return clean;
      const replacements = [
        [/^Día Nacional del Trabajo$/i, 'Día del Trabajo'],
        [/^Día Internacional de los Trabajadores$/i, 'Día del Trabajo'],
        [/^Día de las Glorias Navales$/i, 'Glorias Navales'],
        [/^Día Nacional de los Pueblos Indígenas$/i, 'Pueblos Indígenas'],
        [/^Día de la Virgen del Carmen$/i, 'Virgen del Carmen'],
        [/^Asunción de la Virgen$/i, 'Asunción Virgen'],
        [/^Independencia Nacional$/i, 'Independencia'],
        [/^Día de las Glorias del Ejército$/i, 'Glorias Ejército'],
        [/^Encuentro de Dos Mundos$/i, 'Dos Mundos'],
        [/^Día de las Iglesias Evangélicas y Protestantes$/i, 'Iglesias Evang.'],
        [/^Día de Todos los Santos$/i, 'Todos los Santos'],
        [/^Inmaculada Concepción$/i, 'Inmac. Concepción'],
        [/^Feriado Adicional Fiestas Patrias$/i, 'Fiestas Patrias']
      ];
      for (const [regex, shortVal] of replacements) {
        if (regex.test(clean)) return shortVal;
      }
      return clean.length > 16 ? clean.slice(0, 15).trim() + '…' : clean;
    }

    function computeBuiltInHolidaysForYear(year, countryCode) {
      const map = {};
      const easter = getEasterSundayDate(year);
      const addH = (dateOrMonth, dayOrName, maybeName, irrenunciable = false, type = 'Feriado Nacional') => {
        let dObj;
        let name;
        let isIrren = irrenunciable;
        let hType = type;
        if (dateOrMonth instanceof Date) {
          dObj = dateOrMonth;
          name = dayOrName;
          isIrren = !!maybeName;
          if (typeof irrenunciable === 'string') hType = irrenunciable;
        } else {
          dObj = createLocalDate(year, dateOrMonth - 1, dayOrName);
          name = maybeName;
        }
        if (dObj.getFullYear() !== year) return;
        const key = formatDateKey(dObj.getFullYear(), dObj.getMonth(), dObj.getDate());
        map[key] = {
          date: key,
          name: name,
          shortName: makeShortHolidayName(name),
          irrenunciable: !!isIrren,
          countryCode: countryCode,
          type: hType || 'Feriado Nacional'
        };
      };

      const viernesSanto = addDaysLocal(easter, -2);
      const juevesSanto = addDaysLocal(easter, -3);
      const sabadoSanto = addDaysLocal(easter, -1);
      const lunesPascua = addDaysLocal(easter, 1);

      if (countryCode === 'CL') {
        addH(1, 1, 'Año Nuevo', true);
        // Ley 20.983: si 1 de enero cae domingo, el lunes 2 de enero es feriado
        if (createLocalDate(year, 0, 1).getDay() === 0) {
          addH(1, 2, 'Feriado Adicional Año Nuevo', false);
        }
        addH(viernesSanto, 'Viernes Santo', false);
        addH(sabadoSanto, 'Sábado Santo', false);
        addH(5, 1, 'Día Nacional del Trabajo', true);
        addH(5, 21, 'Día de las Glorias Navales', false);
        // Día Nacional de los Pueblos Indígenas (Solsticio de invierno en junio)
        const indigenousDay = (year % 4 === 0 || year % 4 === 1) ? 20 : 21;
        addH(6, indigenousDay, 'Día Nacional de los Pueblos Indígenas', false);
        addH(applyChileMondayLaw(createLocalDate(year, 5, 29)), 'San Pedro y San Pablo', false);
        addH(7, 16, 'Día de la Virgen del Carmen', false);
        addH(8, 15, 'Asunción de la Virgen', false);
        // Fiestas Patrias: Ley 20.215 y Ley 20.983
        const sep18Dow = createLocalDate(year, 8, 18).getDay();
        const sep19Dow = createLocalDate(year, 8, 19).getDay();
        if (sep18Dow === 2 || sep18Dow === 6) {
          addH(9, 17, 'Feriado Adicional Fiestas Patrias', false);
        }
        addH(9, 18, 'Independencia Nacional', true);
        addH(9, 19, 'Día de las Glorias del Ejército', true);
        if (sep19Dow === 0) {
          addH(9, 20, 'Feriado Adicional Fiestas Patrias', false);
        }
        addH(applyChileMondayLaw(createLocalDate(year, 9, 12)), 'Encuentro de Dos Mundos', false);
        // Ley 20.299: Día de las Iglesias Evangélicas (31 oct; martes -> viernes previo, miércoles -> viernes siguiente)
        let evangDate = createLocalDate(year, 9, 31);
        if (evangDate.getDay() === 2) evangDate = addDaysLocal(evangDate, -4);
        else if (evangDate.getDay() === 3) evangDate = addDaysLocal(evangDate, 2);
        addH(evangDate, 'Día de las Iglesias Evangélicas y Protestantes', false);
        addH(11, 1, 'Día de Todos los Santos', false);
        addH(12, 8, 'Inmaculada Concepción', false);
        addH(12, 25, 'Navidad', true);
      } else if (countryCode === 'AR') {
        addH(1, 1, 'Año Nuevo');
        addH(addDaysLocal(easter, -48), 'Lunes de Carnaval');
        addH(addDaysLocal(easter, -47), 'Martes de Carnaval');
        addH(3, 24, 'Día Nacional de la Memoria por la Verdad y la Justicia');
        addH(4, 2, 'Día del Veterano y de los Caídos en la Guerra de Malvinas');
        addH(viernesSanto, 'Viernes Santo');
        addH(5, 1, 'Día del Trabajador');
        addH(5, 25, 'Día de la Revolución de Mayo');
        addH(applyArgentinaMovableLaw(createLocalDate(year, 5, 17)), 'Paso a la Inmortalidad del Gral. Martín Miguel de Güemes');
        addH(6, 20, 'Paso a la Inmortalidad del Gral. Manuel Belgrano');
        addH(7, 9, 'Día de la Independencia');
        addH(applyArgentinaMovableLaw(createLocalDate(year, 7, 17)), 'Paso a la Inmortalidad del Gral. José de San Martín');
        addH(applyArgentinaMovableLaw(createLocalDate(year, 9, 12)), 'Día del Respeto a la Diversidad Cultural');
        addH(applyArgentinaMovableLaw(createLocalDate(year, 10, 20)), 'Día de la Soberanía Nacional');
        addH(12, 8, 'Inmaculada Concepción de María');
        addH(12, 25, 'Navidad');
      } else if (countryCode === 'PE') {
        addH(1, 1, 'Año Nuevo');
        addH(juevesSanto, 'Jueves Santo');
        addH(viernesSanto, 'Viernes Santo');
        addH(5, 1, 'Día del Trabajo');
        addH(6, 7, 'Batalla de Arica y Día de la Bandera');
        addH(6, 29, 'San Pedro y San Pablo');
        addH(7, 23, 'Día de la Fuerza Aérea del Perú');
        addH(7, 28, 'Fiestas Patrias - Independencia del Perú');
        addH(7, 29, 'Fiestas Patrias');
        addH(8, 6, 'Batalla de Junín');
        addH(8, 30, 'Santa Rosa de Lima');
        addH(10, 8, 'Combate de Angamos');
        addH(11, 1, 'Día de Todos los Santos');
        addH(12, 8, 'Inmaculada Concepción');
        addH(12, 9, 'Batalla de Ayacucho');
        addH(12, 25, 'Navidad');
      } else if (countryCode === 'CO') {
        addH(1, 1, 'Año Nuevo');
        addH(applyColombiaEmilianiLaw(createLocalDate(year, 0, 6)), 'Día de los Reyes Magos');
        addH(applyColombiaEmilianiLaw(createLocalDate(year, 2, 19)), 'Día de San José');
        addH(juevesSanto, 'Jueves Santo');
        addH(viernesSanto, 'Viernes Santo');
        addH(5, 1, 'Día del Trabajo');
        addH(addDaysLocal(easter, 43), 'Ascensión del Señor');
        addH(addDaysLocal(easter, 64), 'Corpus Christi');
        addH(addDaysLocal(easter, 71), 'Sagrado Corazón de Jesús');
        addH(applyColombiaEmilianiLaw(createLocalDate(year, 5, 29)), 'San Pedro y San Pablo');
        addH(7, 20, 'Día de la Independencia');
        addH(8, 7, 'Batalla de Boyacá');
        addH(applyColombiaEmilianiLaw(createLocalDate(year, 7, 15)), 'Asunción de la Virgen');
        addH(applyColombiaEmilianiLaw(createLocalDate(year, 9, 12)), 'Día de la Raza');
        addH(applyColombiaEmilianiLaw(createLocalDate(year, 10, 1)), 'Día de Todos los Santos');
        addH(applyColombiaEmilianiLaw(createLocalDate(year, 10, 11)), 'Independencia de Cartagena');
        addH(12, 8, 'Inmaculada Concepción');
        addH(12, 25, 'Navidad');
      } else if (countryCode === 'MX') {
        addH(1, 1, 'Año Nuevo');
        addH(nthWeekdayOfMonth(year, 1, 1, 1), 'Día de la Constitución');
        addH(nthWeekdayOfMonth(year, 2, 1, 3), 'Natalicio de Benito Juárez');
        addH(juevesSanto, 'Jueves Santo');
        addH(viernesSanto, 'Viernes Santo');
        addH(5, 1, 'Día del Trabajo');
        addH(9, 16, 'Día de la Independencia');
        addH(11, 2, 'Día de Muertos');
        addH(nthWeekdayOfMonth(year, 10, 1, 3), 'Día de la Revolución Mexicana');
        addH(12, 12, 'Día de la Virgen de Guadalupe');
        addH(12, 25, 'Navidad');
      } else if (countryCode === 'ES') {
        addH(1, 1, 'Año Nuevo');
        addH(1, 6, 'Epifanía del Señor (Día de Reyes)');
        addH(juevesSanto, 'Jueves Santo');
        addH(viernesSanto, 'Viernes Santo');
        addH(5, 1, 'Fiesta del Trabajo');
        addH(8, 15, 'Asunción de la Virgen');
        addH(10, 12, 'Fiesta Nacional de España');
        addH(11, 1, 'Todos los Santos');
        addH(12, 6, 'Día de la Constitución Española');
        addH(12, 8, 'Inmaculada Concepción');
        addH(12, 25, 'Natividad del Señor (Navidad)');
      } else if (countryCode === 'US') {
        addH(1, 1, "New Year's Day (Año Nuevo)");
        addH(nthWeekdayOfMonth(year, 0, 1, 3), 'Martin Luther King Jr. Day');
        addH(nthWeekdayOfMonth(year, 1, 1, 3), "Presidents' Day");
        addH(nthWeekdayOfMonth(year, 4, 1, -1), 'Memorial Day');
        addH(6, 19, 'Juneteenth');
        addH(7, 4, 'Independence Day (4 de Julio)');
        addH(nthWeekdayOfMonth(year, 8, 1, 1), 'Labor Day (Día del Trabajo)');
        addH(nthWeekdayOfMonth(year, 9, 1, 2), 'Columbus Day');
        addH(11, 11, 'Veterans Day');
        addH(nthWeekdayOfMonth(year, 10, 4, 4), 'Thanksgiving Day (Acción de Gracias)');
        addH(12, 25, 'Christmas Day (Navidad)');
      } else if (countryCode === 'UY') {
        addH(1, 1, 'Año Nuevo');
        addH(1, 6, 'Día de los Niños (Reyes)');
        addH(addDaysLocal(easter, -48), 'Carnaval');
        addH(addDaysLocal(easter, -47), 'Carnaval');
        addH(juevesSanto, 'Semana de Turismo (Jueves)');
        addH(viernesSanto, 'Semana de Turismo (Viernes)');
        addH(4, 19, 'Desembarco de los 33 Orientales');
        addH(5, 1, 'Día de los Trabajadores');
        addH(5, 18, 'Batalla de Las Piedras');
        addH(6, 19, 'Natalicio de Artigas');
        addH(7, 18, 'Jura de la Constitución');
        addH(8, 25, 'Declaratoria de la Independencia');
        addH(10, 12, 'Día de la Raza');
        addH(11, 2, 'Día de los Difuntos');
        addH(12, 25, 'Día de la Familia (Navidad)');
      } else if (countryCode === 'BR') {
        addH(1, 1, 'Confraternização Universal (Año Nuevo)');
        addH(addDaysLocal(easter, -47), 'Carnaval');
        addH(viernesSanto, 'Sexta-feira Santa');
        addH(4, 21, 'Tiradentes');
        addH(5, 1, 'Dia do Trabalhador');
        addH(addDaysLocal(easter, 60), 'Corpus Christi');
        addH(9, 7, 'Independência do Brasil');
        addH(10, 12, 'Nossa Senhora Aparecida');
        addH(11, 2, 'Finados');
        addH(11, 15, 'Proclamação da República');
        addH(11, 20, 'Dia Nacional de Zumbi e da Consciência Negra');
        addH(12, 25, 'Natal');
      } else {
        // Base universal para otros países de Latinoamérica y Europa (complementado automáticamente vía API Nager.Date)
        addH(1, 1, 'Año Nuevo');
        addH(juevesSanto, 'Jueves Santo');
        addH(viernesSanto, 'Viernes Santo');
        addH(lunesPascua, 'Lunes de Pascua');
        addH(5, 1, 'Día del Trabajo');
        if (countryCode === 'PY') { addH(5, 14, 'Día de la Independencia'); addH(5, 15, 'Día de la Independencia'); addH(8, 15, 'Fundación de Asunción'); addH(12, 8, 'Virgen de Caacupé'); }
        if (countryCode === 'BO') { addH(addDaysLocal(easter, -48), 'Carnaval'); addH(addDaysLocal(easter, -47), 'Carnaval'); addH(addDaysLocal(easter, 60), 'Corpus Christi'); addH(6, 21, 'Año Nuevo Andino Amazónico'); addH(8, 6, 'Día de la Independencia'); addH(11, 2, 'Día de Todos los Difuntos'); }
        if (countryCode === 'EC') { addH(addDaysLocal(easter, -48), 'Carnaval'); addH(addDaysLocal(easter, -47), 'Carnaval'); addH(5, 24, 'Batalla de Pichincha'); addH(8, 10, 'Primer Grito de Independencia'); addH(10, 9, 'Independencia de Guayaquil'); addH(11, 2, 'Día de los Difuntos'); addH(11, 3, 'Independencia de Cuenca'); }
        if (countryCode === 'VE') { addH(addDaysLocal(easter, -48), 'Carnaval'); addH(addDaysLocal(easter, -47), 'Carnaval'); addH(4, 19, 'Declaración de la Independencia'); addH(6, 24, 'Batalla de Carabobo'); addH(7, 5, 'Día de la Independencia'); addH(7, 24, 'Natalicio de Simón Bolívar'); addH(10, 12, 'Día de la Resistencia Indígena'); }
        if (countryCode === 'CR' || countryCode === 'GT' || countryCode === 'SV' || countryCode === 'HN' || countryCode === 'NI') {
          addH(9, 15, 'Día de la Independencia');
        }
        if (countryCode === 'PA') { addH(11, 3, 'Separación de Panamá de Colombia'); addH(11, 28, 'Independencia de Panamá'); addH(12, 8, 'Día de las Madres'); }
        if (countryCode === 'DO') { addH(2, 27, 'Día de la Independencia Nacional'); addH(8, 16, 'Día de la Restauración'); }
        addH(12, 25, 'Navidad');
      }

      return map;
    }

    function getHolidaysMapForYear(year, countryCode = getActiveHolidayCountryCode()) {
      const y = Number(year) || new Date().getFullYear();
      const code = (countryCode || 'CL').toUpperCase();
      const cacheKey = `${code}_${y}`;
      if (holidayMemoryCache[cacheKey]) {
        return holidayMemoryCache[cacheKey];
      }

      const merged = computeBuiltInHolidaysForYear(y, code);

      // Combinar con feriados sincronizados desde la API pública (si están en caché local)
      try {
        const rawApi = window.OmniStore.get(`${HOLIDAY_API_CACHE_PREFIX}${code}_${y}`);
        if (rawApi) {
          const parsedApi = JSON.parse(rawApi);
          if (Array.isArray(parsedApi)) {
            parsedApi.forEach(item => {
              if (!item || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) return;
              const localName = (item.localName || item.name || '').trim();
              if (!localName) return;
              if (!merged[item.date]) {
                merged[item.date] = {
                  date: item.date,
                  name: localName,
                  shortName: makeShortHolidayName(localName),
                  irrenunciable: false,
                  countryCode: code,
                  type: 'Feriado Oficial'
                };
              }
            });
          }
        }
      } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }

      holidayMemoryCache[cacheKey] = merged;
      return merged;
    }

    function getHolidayForDateKey(dateKey) {
      if (!holidaysEnabled || !canUseFeature('holidays') || !dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
      const year = Number(dateKey.slice(0, 4));
      const code = getActiveHolidayCountryCode();
      const map = getHolidaysMapForYear(year, code);
      return map[dateKey] || null;
    }

    async function ensureCountryHolidaysLoaded(year, countryCode = getActiveHolidayCountryCode(), forceRefresh = false) {
      if (!canUseFeature('holidays')) return false;
      const y = Number(year) || new Date().getFullYear();
      const code = (countryCode || 'CL').toUpperCase();
      const flightKey = `${code}_${y}`;
      if (holidayApiFetchInFlight.has(flightKey)) return false;

      if (!forceRefresh) {
        try {
          if (window.OmniStore.get(`${HOLIDAY_API_CACHE_PREFIX}${code}_${y}`)) {
            return true;
          }
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
      holidayApiFetchInFlight.add(flightKey);
      try {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), 5000) : null;
        const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${y}/${code}`, controller ? { signal: controller.signal } : {});
        if (timer) clearTimeout(timer);
        if (!res.ok) return false;
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          try {
            window.OmniStore.set(`${HOLIDAY_API_CACHE_PREFIX}${code}_${y}`, JSON.stringify(data));
          } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
          delete holidayMemoryCache[flightKey];
          getHolidaysMapForYear(y, code);
          if (activeView === 'month' || activeView === 'year') {
            renderAll();
          }
          if (!document.getElementById('holidays-modal')?.classList.contains('hidden')) {
            renderHolidaysModalList();
          }
          return true;
        }
      } catch (e) {
        // Modo offline o sin acceso a red externa: usa motor interno de feriados sin error
      } finally {
        holidayApiFetchInFlight.delete(flightKey);
      }
      return false;
    }

    async function detectCountryFromEnvironmentAsync() {
      syncHolidayUIControls();
      const currentCode = getActiveHolidayCountryCode();
      ensureCountryHolidaysLoaded(currentDate.getFullYear(), currentCode);

      // El país se detecta solo con la zona horaria y el idioma del teléfono (sin consultar por IP).
    }

    function syncHolidayUIControls() {
      const meta = getActiveCountryMeta();
      const detectedCode = detectExecutionCountryCode();
      const detectedMeta = HOLIDAY_COUNTRIES[detectedCode] || HOLIDAY_COUNTRIES.CL;

      const flagEl = document.getElementById('holiday-country-flag');
      const codeEl = document.getElementById('holiday-country-code-label');
      const badgeEl = document.getElementById('holiday-country-badge');
      if (flagEl) flagEl.textContent = meta.flag;
      if (codeEl) codeEl.textContent = holidaysEnabled ? meta.code : `${meta.code} (Oculto)`;
      if (badgeEl) {
        badgeEl.title = `Feriados de ${meta.name}${holidayCountryMode === 'AUTO' ? ' (Detectado automáticamente)' : ''} · Toca para configurar`;
      }

      const yFlagEl = document.getElementById('year-holiday-country-flag');
      const yCodeEl = document.getElementById('year-holiday-country-code');
      if (yFlagEl) yFlagEl.textContent = meta.flag;
      if (yCodeEl) yCodeEl.textContent = meta.code;

      const settingSelect = document.getElementById('holiday-country-setting');
      if (settingSelect) settingSelect.value = holidayCountryMode;
      const settingToggle = document.getElementById('holiday-enabled-setting');
      if (settingToggle) settingToggle.checked = holidaysEnabled;
      const settingStatus = document.getElementById('holiday-detected-status');
      if (settingStatus) {
        settingStatus.textContent = holidayCountryMode === 'AUTO'
          ? `Detectado en tu ubicación: ${detectedMeta.flag} ${detectedMeta.name}`
          : `País fijado manualmente: ${meta.flag} ${meta.name}`;
      }

      const modalSelect = document.getElementById('holidays-modal-country-select');
      if (modalSelect) modalSelect.value = holidayCountryMode;
      const modalToggle = document.getElementById('holidays-modal-enabled-toggle');
      if (modalToggle) modalToggle.checked = holidaysEnabled;
      const modalDetected = document.getElementById('holidays-modal-detected-label');
      if (modalDetected) {
        modalDetected.textContent = holidayCountryMode === 'AUTO'
          ? `Ubicación detectada: ${detectedMeta.flag} ${detectedMeta.name}`
          : `Mostrando: ${meta.flag} ${meta.name} (Manual)`;
      }
    }

    function openHolidaysModal() {
      if (!requirePremiumFeature('holidays')) return;
      holidaysModalYear = currentDate.getFullYear();
      syncHolidayUIControls();
      ensureCountryHolidaysLoaded(holidaysModalYear, getActiveHolidayCountryCode());
      renderHolidaysModalList();
      const modal = document.getElementById('holidays-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeHolidaysModal() {
      const modal = document.getElementById('holidays-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function changeHolidaysModalYear(delta) {
      holidaysModalYear += delta;
      ensureCountryHolidaysLoaded(holidaysModalYear, getActiveHolidayCountryCode());
      renderHolidaysModalList();
    }

    async function refreshCountryHolidaysOnline() {
      const code = getActiveHolidayCountryCode();
      const meta = getActiveCountryMeta();
      const updated = await ensureCountryHolidaysLoaded(holidaysModalYear, code, true);
      renderHolidaysModalList();
      renderAll();
      if (updated) {
        showToast('Feriados sincronizados', `Calendario de ${meta.flag} ${meta.name} (${holidaysModalYear}) actualizado.`, 'fa-circle-check', 'text-emerald-400');
      } else {
        showToast('Calendario oficial activo', `Feriados oficiales de ${meta.flag} ${meta.name} (${holidaysModalYear}) cargados.`, 'fa-flag-checkered', 'text-rose-400');
      }
    }

    function renderHolidaysModalList() {
      const container = document.getElementById('holidays-modal-list');
      const titleEl = document.getElementById('holidays-modal-year-title');
      const meta = getActiveCountryMeta();
      if (titleEl) {
        titleEl.textContent = `${meta.flag} FERIADOS ${meta.name.toUpperCase()} ${holidaysModalYear}`;
      }
      if (!container) return;

      const map = getHolidaysMapForYear(holidaysModalYear, meta.code);
      const list = Object.values(map).sort((a, b) => a.date.localeCompare(b.date));

      if (list.length === 0) {
        container.innerHTML = `<div class="text-center py-6 text-slate-400 text-xs italic">No hay feriados registrados para este año.</div>`;
        return;
      }

      const todayKey = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

      container.innerHTML = list.map(h => {
        const [y, m, d] = h.date.split('-').map(Number);
        const dObj = createLocalDate(y, m - 1, d);
        const dateFormatted = dObj.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
        const isPast = h.date < todayKey;
        const isToday = h.date === todayKey;

        return `
          <div data-action="jumpFromHolidays" data-args="[${y}, ${m - 1}, ${d}]" role="button" tabindex="0" class="p-2.5 rounded-xl border ${isToday ? 'bg-rose-950/60 border-amber-400' : (isPast ? 'bg-slate-900/50 border-slate-800 opacity-75' : 'bg-slate-900 border-rose-500/30 hover:border-rose-400')} flex items-center justify-between gap-2 cursor-pointer transition-all">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-10 h-10 rounded-lg bg-rose-600/20 border border-rose-500/40 flex flex-col items-center justify-center shrink-0 text-rose-300">
                <span class="text-[11px] font-bold uppercase leading-none">${escapeHtml(String(monthNames[m - 1]).slice(0, 3))}</span>
                <span class="text-xs font-black text-slate-100 leading-tight">${d}</span>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-bold text-xs text-slate-100 truncate">${escapeHtml(h.name)}</span>
                  ${h.irrenunciable ? `<span class="text-[11px] font-black uppercase px-1.5 py-0.5 rounded bg-rose-600 text-white">Irrenunciable</span>` : ''}
                </div>
                <span class="text-[11px] text-slate-400 capitalize block">${escapeHtml(dateFormatted)} · ${escapeHtml(meta.flag)} ${escapeHtml(meta.name)}</span>
              </div>
            </div>
            <i class="fa-solid fa-chevron-right text-[11px] text-slate-500 shrink-0"></i>
          </div>
        `;
      }).join('');
    }

