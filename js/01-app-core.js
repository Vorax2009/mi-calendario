// ===== Protección automática contra superposición de barra de estado y navegación en Android 15/16 =====
    (function setupAndroidEdgeToEdgeSafePadding() {
      function updateAndroidSafePads() {
        try {
          const cap = window.Capacitor;
          const isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
          if (!isNative) return;
          const probe = document.createElement('div');
          probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top,0px);pointer-events:none;visibility:hidden;';
          document.body.appendChild(probe);
          const envTop = probe.getBoundingClientRect().height || 0;
          probe.remove();

          const screenH = window.screen ? (window.screen.height || 0) : 0;
          const innerH = window.innerHeight || 0;
          const heightDiff = screenH - innerH;

          if (screenH > 0 && heightDiff < 24 && envTop < 8) {
            document.documentElement.style.setProperty('--android-status-bar-pad', '32px');
            document.documentElement.style.setProperty('--android-nav-bar-pad', '44px');
          } else {
            document.documentElement.style.setProperty('--android-status-bar-pad', '0px');
            document.documentElement.style.setProperty('--android-nav-bar-pad', '0px');
          }
        } catch (e) {}
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateAndroidSafePads);
      } else {
        updateAndroidSafePads();
      }
      window.addEventListener('resize', updateAndroidSafePads);
    })();
    // ===== Archivos en la app Android (Capacitor) =====
    // En el APK las descargas por <a download> con blob: no hacen nada. Aquí se guardan en caché y se abre
    // el menú de compartir (Guardar en Drive, WhatsApp, Archivos...). En el navegador todo sigue igual.
    (function installNativeFileDelivery() {
      function blobToBase64(blob) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
      }

      window.deliverOmniTaskFile = async function (opts = {}) {
        const fileName = String(opts.fileName || 'omnitask_archivo.json').replace(/[^\w.\-]+/g, '_');
        const mimeType = opts.mimeType || 'application/octet-stream';
        const title = opts.title || fileName;
        const text = opts.text || '';
        const preferShare = !!opts.preferShare;
        const blob = opts.blob instanceof Blob
          ? opts.blob
          : new Blob([opts.content !== undefined ? opts.content : ''], { type: mimeType });

        const cap = window.Capacitor;
        const isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
        const plugins = (cap && cap.Plugins) || {};

        if (isNative && plugins.Filesystem && plugins.Share) {
          try {
            const base64Data = await blobToBase64(blob);
            const res = await plugins.Filesystem.writeFile({ path: fileName, data: base64Data, directory: 'CACHE' });
            await plugins.Share.share({
              title: title,
              text: text || undefined,
              url: res.uri,
              dialogTitle: opts.dialogTitle || 'Guardar o compartir archivo'
            });
            return { method: 'capacitor-share', ok: true };
          } catch (error) {
            if (error && /cancel|abort/i.test(String(error.message || error))) {
              return { method: 'capacitor-share', ok: false, aborted: true };
            }
            console.warn('Error en Capacitor Share:', error);
          }
        }

        if (preferShare && window.isSecureContext && navigator.share && navigator.canShare) {
          const candidates = [
            new File([blob], fileName, { type: mimeType.split(';')[0] })
          ];
          if (fileName.endsWith('.json')) {
            candidates.push(new File([blob], fileName.replace(/\.json$/i, '.txt'), { type: 'text/plain' }));
          }
          for (const shareFile of candidates) {
            let canShareFile = false;
            try { canShareFile = navigator.canShare({ files: [shareFile] }); } catch (e) { canShareFile = false; }
            if (!canShareFile) continue;
            try {
              await navigator.share({
                title: title,
                text: text || undefined,
                files: [shareFile]
              });
              return { method: 'web-share', ok: true };
            } catch (shareErr) {
              if (shareErr && shareErr.roomName || r.name === 'AbortError') {
                return { method: 'web-share', ok: false, aborted: true };
              }
            }
          }
        }

        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = fileName;
        anchor.dataset.skipNativeIntercept = '1';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        return { method: 'download', ok: true };
      };

      const cap = window.Capacitor;
      if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) return;
      const nativeAnchorClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        const anchor = this;
        const plugins = cap.Plugins || {};
        if (anchor.dataset.skipNativeIntercept === '1' || !anchor.download || !String(anchor.href).startsWith('blob:') || !plugins.Filesystem || !plugins.Share) {
          return nativeAnchorClick.call(anchor);
        }
        const fileName = anchor.download.replace(/[^\w.\-]+/g, '_');
        fetch(anchor.href).then(r => r.blob()).then(blobToBase64).then(data =>
          plugins.Filesystem.writeFile({ path: fileName, data, directory: 'CACHE' })
        ).then(res =>
          plugins.Share.share({ title: fileName, url: res.uri, dialogTitle: 'Guardar o compartir archivo' })
        ).catch(error => {
          if (error && /cancel/i.test(String(error.message || error))) return;
          console.warn('No se pudo guardar el archivo:', error);
          if (typeof showToast === 'function') showToast('No se pudo guardar', 'Revisa que la app tenga los plugins Archivos y Compartir instalados.', 'fa-triangle-exclamation', 'text-red-400');
        });
      };
    })();

    const monthNames = [
      "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
      "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];

    let currentDate = new Date();
    let selectedDate = new Date();
    let selectedColor = '#14B8A6';
    let activeView = 'month';

    // ===== PLAN FREE / PREMIUM (MODELO C HÍBRIDO) =====
    // Free siempre: Calendario, Eventos y Notas, Cumpleaños y 1 vehículo.
    // 7 días de prueba gratis -> luego 1 video (+2h, tope 12h) o Pago Único $4.990 CLP.
    // PREMIUM_ENFORCED = false mantiene la app 100% libre para testers de Prueba cerrada.
    const PREMIUM_ENFORCED = false;
    const PLAY_BILLING_PRODUCT_ID = 'omnitask_premium_lifetime';
    const PREMIUM_PRICE_LABEL = '$4.990';
    const TRIAL_DAYS = 7;
    const TRIAL_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;
    const VIDEO_REWARD_HOURS = 2;
    const VIDEO_MAX_CAP_HOURS = 12;
    const FREE_VEHICLE_LIMIT = 1;
    const PREMIUM_VIEWS = ['vehicles', 'bills', 'turns', 'meds', 'baby', 'pets'];
    const PREMIUM_VIEW_NAMES = { vehicles: 'Mantenimiento y Finanzas', bills: 'Mantenimiento y Finanzas', turns: 'Turnos', meds: 'Salud y Familia', baby: 'Bebé', pets: 'Mascotas', tabs: 'Pestañas visibles', plan: 'OmniTask Premium' };
    const PAID_ONLY_FEATURES = ['pdf', 'cloud_sync', 'multi_vehicle', 'multi_pet', 'multi_baby', 'multi_patient', 'multi_turns'];
    const PREMIUM_FEATURES = {
      tabs: 'Personalizar pestañas visibles',
      turns: 'Turnos',
      meds: 'Salud',
      pdf: 'Reportes en PDF',
      cloud_sync: 'Sincronización en la Nube',
      multi_vehicle: 'Vehículos ilimitados',
      multi_pet: 'Mascotas ilimitadas',
      multi_baby: 'Bebés ilimitados',
      multi_patient: 'Pacientes ilimitados',
      multi_turns: 'Perfiles de turnos ilimitados'
    };
    const PREMIUM_STORAGE_KEY = 'appPlanPremium';
    const TRIAL_START_STORAGE_KEY = 'omnitask_trial_start_v1';
    const VIDEO_UNLOCK_STORAGE_KEY = 'omnitask_video_unlock_until_v1';
    const MONETIZATION_TEST_MODE_KEY = 'omnitask_monetization_test_mode';
    const OMNITASK_TRIAL_FIREBASE_URL = 'https://omnitask-12556-default-rtdb.firebaseio.com';
    // Pega aquí tu Web API Key de Firebase (Configuración del proyecto -> General) para activar Anonymous Auth:
    const OMNITASK_FIREBASE_WEB_API_KEY = 'AIzaSyAVawL6o-gkfO2pMw-mzK7EurNz1LIk034';
    const FB_AUTH_CACHE_KEY = 'omnitask_fb_auth_v1';

    window.otGetFirebaseAuthToken = async function () {
      const apiKey = (typeof OMNITASK_FIREBASE_WEB_API_KEY === 'string' ? OMNITASK_FIREBASE_WEB_API_KEY.trim() : '');
      if (!apiKey) return '';
      try {
        const cached = JSON.parse(localStorage.getItem(FB_AUTH_CACHE_KEY) || 'null');
        if (cached && cached.idToken && Number(cached.expiresAt || 0) > (Date.now() + 60000)) {
          return cached.idToken;
        }
        if (cached && cached.refreshToken) {
          const rRes = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(cached.refreshToken)}`
          });
          if (rRes.ok) {
            const rd = await rRes.json();
            if (rd && rd.id_token) {
              const next = {
                idToken: rd.id_token,
                refreshToken: rd.refresh_token || cached.refreshToken,
                uid: rd.user_id || cached.uid || '',
                expiresAt: Date.now() + (Number(rd.expires_in || 3600) * 1000)
              };
              localStorage.setItem(FB_AUTH_CACHE_KEY, JSON.stringify(next));
              return next.idToken;
            }
          }
        }
        const sRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ returnSecureToken: true })
        });
        if (sRes.ok) {
          const sd = await sRes.json();
          if (sd && sd.idToken) {
            const next = {
              idToken: sd.idToken,
              refreshToken: sd.refreshToken || '',
              uid: sd.localId || '',
              expiresAt: Date.now() + (Number(sd.expiresIn || 3600) * 1000)
            };
            localStorage.setItem(FB_AUTH_CACHE_KEY, JSON.stringify(next));
            window._otLastAuthError = '';
            return next.idToken;
          }
        } else {
          try {
            const errBody = await sRes.json();
            window._otLastAuthError = (errBody && errBody.error && errBody.error.message) || ('HTTP ' + sRes.status);
          } catch (_) { window._otLastAuthError = 'HTTP ' + sRes.status; }
        }
      } catch (err) {
        window._otLastAuthError = (err && err.message) ? err.message : 'Red';
      }
      return '';
    };

    window.otFirebaseAuthedUrl = async function (rawUrl) {
      const tok = await window.otGetFirebaseAuthToken();
      if (!tok) return rawUrl;
      return rawUrl + (rawUrl.includes('?') ? '&' : '?') + 'auth=' + encodeURIComponent(tok);
    };
    let _paywallTeaserView = null;
    let _paywallPendingView = null;
    let _versionTapCount = 0;
    let _versionTapTimer = null;
    let turnsSubTab = 'upcoming';
    let turnsStatsMode = 'month';
    let turnsStatsDate = new Date();
    let expandedShiftTypes = new Set();
    let selectedShiftStatsName = null;
    let selectedControlStatsPerson = null;
    let expandedControlStatsPeople = new Set();
    let copiedNote = null;
    const selectedPasteDateKeys = new Set();
    let pasteRangeStartDateKey = null;
    let summaryMode = 'month';
    let summaryCategory = 'labels';
    let notesTab = 'next';
    let birthdayFilterTab = 'upcoming';
    let summaryDate = new Date();
    let deferredPrompt = null;
    let noteIdPendingDelete = null;
    // Variables de Estado de Medicamentos
    const STORAGE_KEY_MEDS = 'mimedicina_meds_v2';
    const STORAGE_KEY_LOGS = 'mimedicina_logs_v2';
    const STORAGE_KEY_CONTROLS = 'mimedicina_controls_v1';
    window.OmniTaskStore = {
      getStr(key, fallback = null) {
        try { return localStorage.getItem(key) ?? fallback; } catch (_) { return fallback; }
      },
      setStr(key, val) {
        try { localStorage.setItem(key, String(val)); return true; } catch (_) { return false; }
      },
      getJSON(key, fallback = null) {
        try {
          const raw = localStorage.getItem(key);
          return raw ? JSON.parse(raw) : fallback;
        } catch (_) { return fallback; }
      },
      setJSON(key, obj) {
        try { localStorage.setItem(key, JSON.stringify(obj)); return true; } catch (_) { return false; }
      },
      remove(key) {
        try { localStorage.removeItem(key); } catch (_) {}
      }
    };
    function readStoredValue(key, fallback = null) {
      try {
        return localStorage.getItem(key) ?? fallback;
      } catch (error) {
        console.warn(`No se pudo leer ${key} desde el almacenamiento local.`, error);
        return fallback;
      }
    }

    let appTheme = readStoredValue('cal_app_theme', 'dark') === 'light' ? 'light' : 'dark';
    function applyAppTheme() {
      const isLight = appTheme === 'light';
      document.documentElement.classList.toggle('theme-light', isLight);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', isLight ? '#f8fafc' : '#0f172a');
      const iconEl = document.getElementById('theme-toggle-icon');
      if (iconEl) iconEl.className = isLight ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
      const labelEl = document.getElementById('theme-toggle-label');
      if (labelEl) labelEl.textContent = isLight ? 'Noche' : 'Día';
      const selectEl = document.getElementById('app-theme-setting');
      if (selectEl) selectEl.value = appTheme;
    }
    function setAppTheme(mode) {
      appTheme = mode === 'light' ? 'light' : 'dark';
      try { localStorage.setItem('cal_app_theme', appTheme); } catch (e) {}
      applyAppTheme();
      if (typeof renderShiftStatistics === 'function') {
        try { renderShiftStatistics(); } catch (e) {}
      }
      if (typeof window.renderBabyTrackerView === 'function' && activeView === 'baby') {
        try { window.renderBabyTrackerView(); } catch (e) {}
      }
    }
    function toggleAppTheme() {
      setAppTheme(appTheme === 'light' ? 'dark' : 'light');
    }
    applyAppTheme();
    // === TEMAS ILUSTRADOS (v1.1.112) ===
    const STORAGE_KEY_BG_THEME = 'cal_bg_theme_v1';
    const OMNITASK_BG_THEMES = [
      { id: 'default', name: 'Clásico', mode: null, free: true, img: '' },
      { id: 'cerezos', name: 'Cerezos', mode: 'light', free: true, img: './themes/cerezos.webp' },
      { id: 'noche', name: 'Noche', mode: 'dark', free: true, img: './themes/noche.webp' },
      { id: 'aurora', name: 'Aurora', mode: 'dark', free: true, img: './themes/aurora.webp' },
      { id: 'osito', name: 'Osito Pastel', mode: 'light', free: false, img: './themes/osito.webp' },
      { id: 'montanas', name: 'Montañas', mode: 'dark', free: false, img: './themes/montanas.webp' },
      { id: 'gatito', name: 'Gatito', mode: 'light', free: false, img: './themes/gatito.webp' },
      { id: 'bosque', name: 'Bosque', mode: 'dark', free: false, img: './themes/bosque.webp' },
      { id: 'oceano', name: 'Océano Coral', mode: 'light', free: false, img: './themes/oceano.webp' },
      { id: 'cafe', name: 'Café Tarde', mode: 'light', free: false, img: './themes/cafe.webp' },
      { id: 'lavanda', name: 'Lavanda', mode: 'light', free: false, img: './themes/lavanda.webp' }
    ];
    let activeBgTheme = readStoredValue(STORAGE_KEY_BG_THEME, 'default') || 'default';
    function applyBgTheme(skipModeSync = false) {
      const themeObj = OMNITASK_BG_THEMES.find(t => t.id === activeBgTheme) || OMNITASK_BG_THEMES[0];
      const imgEl = document.getElementById('ot-bg-theme-img');
      if (themeObj.id === 'default' || !themeObj.img) {
        document.documentElement.removeAttribute('data-bg-theme');
        if (imgEl) imgEl.removeAttribute('src');
      } else {
        document.documentElement.setAttribute('data-bg-theme', themeObj.id);
        if (imgEl) imgEl.setAttribute('src', themeObj.img);
        if (!skipModeSync && themeObj.mode && appTheme !== themeObj.mode) {
          setAppTheme(themeObj.mode);
        }
      }
      const badge = document.getElementById('ot-bg-theme-active-badge');
      if (badge) badge.textContent = themeObj.name;
      renderBgThemePicker();
    }
    function selectBgTheme(themeId) {
      const themeObj = OMNITASK_BG_THEMES.find(t => t.id === themeId);
      if (!themeObj) return;
      if (!themeObj.free && typeof PREMIUM_ENFORCED !== 'undefined' && PREMIUM_ENFORCED) {
        const hasPro = typeof hasPaidOrTrialProAccess === 'function' && hasPaidOrTrialProAccess();
        if (!hasPro) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('themes');
          return;
        }
      }
      activeBgTheme = themeObj.id;
      try { localStorage.setItem(STORAGE_KEY_BG_THEME, activeBgTheme); } catch (e) {}
      applyBgTheme(false);
    }
    function renderBgThemePicker() {
      const grid = document.getElementById('ot-bg-theme-grid');
      if (!grid) return;
      const hasPro = (typeof PREMIUM_ENFORCED === 'undefined' || !PREMIUM_ENFORCED) || (typeof hasPaidOrTrialProAccess === 'function' && hasPaidOrTrialProAccess());
      grid.innerHTML = OMNITASK_BG_THEMES.map(t => {
        const isSel = t.id === activeBgTheme;
        const locked = !t.free && !hasPro;
        const previewHtml = t.img
          ? `<img src="${t.img}" alt="${t.name}" class="w-full h-14 object-cover object-bottom" loading="lazy" />`
          : `<div class="w-full h-14 bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center text-base">🌙</div>`;
        return `
          <button type="button" onclick="selectBgTheme('${t.id}')"
            class="relative rounded-xl overflow-hidden border text-left transition ${isSel ? 'ot-theme-selected border-cyan-400' : 'border-slate-700 hover:border-slate-500'}">
            ${previewHtml}
            <div class="px-1.5 py-1 bg-slate-950/85 text-[10px] font-semibold text-slate-100 truncate flex items-center justify-between gap-1">
              <span class="truncate">${t.name}</span>
              ${locked ? '<span class="text-amber-300 shrink-0">🔒</span>' : (t.free ? '' : '<span class="text-emerald-300 shrink-0">★</span>')}
            </div>
          </button>
        `;
      }).join('');
    }
    window.applyBgTheme = applyBgTheme;
    window.selectBgTheme = selectBgTheme;
    const STORAGE_KEY_BG_OPACITY = 'cal_bg_opacity_v1';
    let activeBgOpacity = Math.min(85, Math.max(10, Number(readStoredValue(STORAGE_KEY_BG_OPACITY, '42')) || 42));
    function applyBgOpacity() {
      const a = activeBgOpacity / 100;
      const cellA = Math.max(0.05, +(a * 0.40).toFixed(2));
      const headA = Math.min(0.90, +(a + 0.16).toFixed(2));
      document.documentElement.style.setProperty('--ot-bg-card-alpha', String(a));
      document.documentElement.style.setProperty('--ot-cal-cell-alpha', String(cellA));
      document.documentElement.style.setProperty('--ot-header-alpha', String(headA));
      const lbl = document.getElementById('ot-bg-opacity-label');
      if (lbl) lbl.textContent = activeBgOpacity + '%';
      const sld = document.getElementById('ot-bg-opacity-slider');
      if (sld && Number(sld.value) !== activeBgOpacity) sld.value = String(activeBgOpacity);
    }
    function setBgThemeOpacity(val) {
      activeBgOpacity = Math.min(85, Math.max(10, Number(val) || 42));
      try { localStorage.setItem(STORAGE_KEY_BG_OPACITY, String(activeBgOpacity)); } catch (e) {}
      applyBgOpacity();
    }
    window.toggleSettingsBgThemesBox = function () {
      const box = document.getElementById('ot-bg-theme-collapse-body');
      const chev = document.getElementById('ot-bg-theme-chevron');
      if (!box) return;
      const isHidden = box.classList.toggle('hidden');
      if (chev) chev.textContent = isHidden ? '▸' : '▾';
    };
    window.setBgThemeOpacity = setBgThemeOpacity;
    window.renderBgThemePicker = renderBgThemePicker;
    applyBgOpacity();
    applyBgTheme(true);

    // === AVATARES OFFLINE (v1.1.112) ===
    window.OMNITASK_AVATARS = [
      // Bebés (7)
      { id: 'bebe_nina', cat: 'baby', name: 'Bebé Niña', img: './avatars/bebe_nina.webp' },
      { id: 'bebe_nino', cat: 'baby', name: 'Bebé Niño', img: './avatars/bebe_nino.webp' },
      { id: 'bebe', cat: 'baby', name: 'Bebé', img: './avatars/bebe.webp' },
      { id: 'bebe_durmiendo', cat: 'baby', name: 'Durmiendo', img: './avatars/bebe_durmiendo.webp' },
      { id: 'bebe_gorrito', cat: 'baby', name: 'Gorrito', img: './avatars/bebe_gorrito.webp' },
      { id: 'bebe_rizos', cat: 'baby', name: 'Rizos', img: './avatars/bebe_rizos.webp' },
      { id: 'bebe_lazo', cat: 'baby', name: 'Moñito', img: './avatars/bebe_lazo.webp' },
      // Personas simples sin oficio (14) - Salud, Finanzas, Vehículos
      { id: 'papa_adulto', cat: 'simple', name: 'Papá', img: './avatars/papa_adulto.webp' },
      { id: 'mama_adulta', cat: 'simple', name: 'Mamá', img: './avatars/mama_adulta.webp' },
      { id: 'papa_joven', cat: 'simple', name: 'Hombre Joven', img: './avatars/papa_joven.webp' },
      { id: 'mama_joven', cat: 'simple', name: 'Mujer Joven', img: './avatars/mama_joven.webp' },
      { id: 'joven_m_2', cat: 'simple', name: 'Chico Lentes', img: './avatars/joven_m_2.webp' },
      { id: 'joven_f_2', cat: 'simple', name: 'Chica Joven', img: './avatars/joven_f_2.webp' },
      { id: 'chico', cat: 'simple', name: 'Chico', img: './avatars/chico.webp' },
      { id: 'chica', cat: 'simple', name: 'Chica', img: './avatars/chica.webp' },
      { id: 'hombre_barba', cat: 'simple', name: 'Hombre Adulto', img: './avatars/hombre_barba.webp' },
      { id: 'mujer_lentes', cat: 'simple', name: 'Mujer Adulta', img: './avatars/mujer_lentes.webp' },
      { id: 'abuelo', cat: 'simple', name: 'Abuelo', img: './avatars/abuelo.webp' },
      { id: 'abuela', cat: 'simple', name: 'Abuela', img: './avatars/abuela.webp' },
      { id: 'nino', cat: 'simple', name: 'Niño', img: './avatars/nino.webp' },
      { id: 'nina', cat: 'simple', name: 'Niña', img: './avatars/nina.webp' },
      // Oficios / Profesiones M y F (33) - Turnos (sin TENS, solo Paramédico/a)
      { id: 'medico', cat: 'turns', name: 'Médico', img: './avatars/medico.webp' },
      { id: 'medica', cat: 'turns', name: 'Médica', img: './avatars/medica.webp' },
      { id: 'enfermero', cat: 'turns', name: 'Enfermero', img: './avatars/enfermero.webp' },
      { id: 'enfermera', cat: 'turns', name: 'Enfermera', img: './avatars/enfermera.webp' },
      { id: 'tens', cat: 'turns', name: 'Paramédico', img: './avatars/tens.webp' },
      { id: 'paramedica', cat: 'turns', name: 'Paramédica', img: './avatars/paramedica.webp' },
      { id: 'matron', cat: 'turns', name: 'Matrón', img: './avatars/matron.webp' },
      { id: 'matrona', cat: 'turns', name: 'Matrona', img: './avatars/matrona.webp' },
      { id: 'policia', cat: 'turns', name: 'Carabinero / Policía', img: './avatars/policia.webp' },
      { id: 'policia_f', cat: 'turns', name: 'Carabinera / Policía', img: './avatars/policia_f.webp' },
      { id: 'guardia_m', cat: 'turns', name: 'Guardia (H)', img: './avatars/guardia_m.webp' },
      { id: 'guardia', cat: 'turns', name: 'Guardia (M)', img: './avatars/guardia.webp' },
      { id: 'bombero', cat: 'turns', name: 'Bombero', img: './avatars/bombero.webp' },
      { id: 'bombera', cat: 'turns', name: 'Bombera', img: './avatars/bombera.webp' },
      { id: 'minero', cat: 'turns', name: 'Minero', img: './avatars/minero.webp' },
      { id: 'minera', cat: 'turns', name: 'Minera', img: './avatars/minera.webp' },
      { id: 'constructor', cat: 'turns', name: 'Constructor', img: './avatars/constructor.webp' },
      { id: 'constructora', cat: 'turns', name: 'Constructora', img: './avatars/constructora.webp' },
      { id: 'tecnico', cat: 'turns', name: 'Técnico', img: './avatars/tecnico.webp' },
      { id: 'tecnica', cat: 'turns', name: 'Técnica', img: './avatars/tecnica.webp' },
      { id: 'mecanico', cat: 'turns', name: 'Mecánico', img: './avatars/mecanico.webp' },
      { id: 'mecanica', cat: 'turns', name: 'Mecánica', img: './avatars/mecanica.webp' },
      { id: 'chofer', cat: 'turns', name: 'Chofer (H)', img: './avatars/chofer.webp' },
      { id: 'chofer_f', cat: 'turns', name: 'Chofer (M)', img: './avatars/chofer_f.webp' },
      { id: 'profesor_m', cat: 'turns', name: 'Profesor', img: './avatars/profesor_m.webp' },
      { id: 'profesor', cat: 'turns', name: 'Profesora', img: './avatars/profesor.webp' },
      { id: 'chef', cat: 'turns', name: 'Chef (H)', img: './avatars/chef.webp' },
      { id: 'chef_f', cat: 'turns', name: 'Chef (M)', img: './avatars/chef_f.webp' },
      { id: 'vendedor', cat: 'turns', name: 'Vendedor', img: './avatars/vendedor.webp' },
      { id: 'vendedora', cat: 'turns', name: 'Vendedora', img: './avatars/vendedora.webp' },
      { id: 'oficina', cat: 'turns', name: 'Ejecutivo', img: './avatars/oficina.webp' },
      { id: 'oficina_f', cat: 'turns', name: 'Ejecutiva', img: './avatars/oficina_f.webp' },
      { id: 'astronauta', cat: 'turns', name: 'Astronauta', img: './avatars/astronauta.webp' },
      // Mascotas (11)
      { id: 'pug', cat: 'pets', name: 'Pug', img: './avatars/pug.webp' },
      { id: 'husky', cat: 'pets', name: 'Husky', img: './avatars/husky.webp' },
      { id: 'cachorro', cat: 'pets', name: 'Cachorro', img: './avatars/cachorro.webp' },
      { id: 'gatito', cat: 'pets', name: 'Gatito', img: './avatars/gatito.webp' },
      { id: 'gato_gris', cat: 'pets', name: 'Gato Siamés', img: './avatars/gato_gris.webp' },
      { id: 'gato_negro', cat: 'pets', name: 'Gato Tuxedo', img: './avatars/gato_negro.webp' },
      { id: 'conejito', cat: 'pets', name: 'Conejito', img: './avatars/conejito.webp' },
      { id: 'loro', cat: 'pets', name: 'Lorito', img: './avatars/loro.webp' },
      { id: 'hamster', cat: 'pets', name: 'Hámster', img: './avatars/hamster.webp' },
      { id: 'tortuga', cat: 'pets', name: 'Tortuga', img: './avatars/tortuga.webp' },
      { id: 'pez', cat: 'pets', name: 'Pez Dorado', img: './avatars/pez.webp' },
      // Extras (9)
      { id: 'zorro', cat: 'extra', name: 'Zorro', img: './avatars/zorro.webp' },
      { id: 'osito', cat: 'extra', name: 'Osito', img: './avatars/osito.webp' },
      { id: 'panda', cat: 'extra', name: 'Panda', img: './avatars/panda.webp' },
      { id: 'buho', cat: 'extra', name: 'Búho', img: './avatars/buho.webp' },
      { id: 'leon', cat: 'extra', name: 'León', img: './avatars/leon.webp' },
      { id: 'koala', cat: 'extra', name: 'Koala', img: './avatars/koala.webp' },
      { id: 'estrella', cat: 'extra', name: 'Estrella', img: './avatars/estrella.webp' },
      { id: 'robot', cat: 'extra', name: 'Robot', img: './avatars/robot.webp' },
      { id: 'corona', cat: 'extra', name: 'Corona', img: './avatars/corona.webp' }
    ];
    window.getOmniTaskAvatarHtml = function (avatarId, fallbackEmoji = '🧑', px = 22) {
      if (avatarId && avatarId !== 'emoji') {
        const found = window.OMNITASK_AVATARS.find(a => a.id === avatarId);
        if (found) {
          return `<img src="${found.img}" alt="${found.name}" style="width:${px}px;height:${px}px;border-radius:9999px;object-fit:cover;display:inline-block;vertical-align:middle;" />`;
        }
      }
      return `<span>${fallbackEmoji || '🧑'}</span>`;
    };
    window.getOmniTaskHeroAvatarHtml = function (avatarId, fallbackEmoji = '🧑') {
      if (avatarId && avatarId !== 'emoji') {
        const found = window.OMNITASK_AVATARS.find(a => a.id === avatarId);
        if (found) {
          return `<img src="${found.img}" alt="${found.name}" style="width:100%;height:100%;border-radius:inherit;object-fit:cover;display:block;" />`;
        }
      }
      return null;
    };
    window.renderOmniTaskAvatarPickerGrid = function (gridId, selectedId, onSelectFnName) {
      const grid = document.getElementById(gridId);
      if (!grid) return;
      const cur = selectedId || 'emoji';
      const catByGrid = {
        'turns-profile-avatar-grid': 'turns',
        'bt-profile-avatar-grid': 'baby',
        'pet-profile-avatar-grid': 'pets',
        'health-patient-avatar-grid': 'simple',
        'veh-profile-avatar-grid': 'simple',
        'bills-profile-avatar-grid': 'simple'
      };
      const targetCat = catByGrid[gridId] || '';
      const filteredAvs = targetCat
        ? window.OMNITASK_AVATARS.filter(a => a.cat === targetCat || a.id === cur)
        : window.OMNITASK_AVATARS.filter(a => a.cat === 'simple' || a.cat === 'turns' || a.cat === 'extra' || a.id === cur);
      grid.innerHTML = `<button type="button" onclick="${onSelectFnName}('emoji')" aria-label="Usar ícono" class="p-1.5 rounded-xl border flex items-center justify-center transition ${cur === 'emoji' ? 'ot-avatar-selected border-cyan-400' : 'border-slate-700 bg-slate-950/70'}"><div class="w-11 h-11 rounded-full bg-slate-800 flex items-center justify-center text-base">😀</div></button>` +
        filteredAvs.map(a => `
          <button type="button" onclick="${onSelectFnName}('${a.id}')" aria-label="${escapeHtml(a.name)}" class="p-1.5 rounded-xl border flex items-center justify-center transition ${cur === a.id ? 'ot-avatar-selected border-cyan-400' : 'border-slate-700 bg-slate-950/70'}">
            <img src="${a.img}" alt="${escapeHtml(a.name)}" loading="lazy" class="w-11 h-11 rounded-full object-cover object-top bg-slate-800">
          </button>
        `).join('');
    };


    let timeFormat = readStoredValue('cal_time_format', '24') === 'ampm' ? 'ampm' : '24';
    let weekStart = readStoredValue('cal_week_start', '1') === '0' ? 0 : 1; // 0 = domingo, 1 = lunes
    const WEEKDAY_LABELS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
    const WEEKDAY_LETTERS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
    function renderWeekdayHeader() {
      const header = document.getElementById('weekdays-header');
      if (!header) return;
      header.innerHTML = '';
      for (let k = 0; k < 7; k++) {
        const dow = (weekStart + k) % 7;
        const isWeekend = dow === 0 || dow === 6;
        const el = document.createElement('div');
        el.className = isWeekend ? 'py-2 bg-[#C81E1E] text-white font-black' : 'py-2 bg-[#1e293b] text-slate-300';
        el.textContent = WEEKDAY_LABELS[dow];
        header.appendChild(el);
      }
    }
    function setWeekStart(value) {
      weekStart = String(value) === '0' ? 0 : 1;
      try {
        localStorage.setItem('cal_week_start', String(weekStart));
      } catch (error) {
        console.error('No se pudo guardar el inicio de semana.', error);
        showToast('No se pudo guardar', 'El cambio se aplicará hasta cerrar esta página.', 'fa-triangle-exclamation', 'text-red-400');
      }
      renderAll();
    }
    const TAB_VISIBILITY_KEY = 'cal_tab_visibility';
    const DEFAULT_SUBTAB_VIS = { turns: true, bills: true, vehicles: true, meds: true, baby: true, pets: true };
    let tabVisibility = (() => {
      const defaults = { vehicles: true, meds: true, subTabs: { ...DEFAULT_SUBTAB_VIS } };
      try {
        const saved = JSON.parse(readStoredValue(TAB_VISIBILITY_KEY, '{}'));
        if (saved && typeof saved === 'object') {
          // Eventos queda siempre visible
          if (saved.birthdays !== undefined) {
            delete saved.birthdays;
            try { localStorage.setItem(TAB_VISIBILITY_KEY, JSON.stringify(saved)); } catch(e){}
          }
          ['vehicles', 'meds'].forEach(key => {
            if (typeof saved[key] === 'boolean') defaults[key] = saved[key];
          });
          if (saved.subTabs && typeof saved.subTabs === 'object') {
            Object.keys(DEFAULT_SUBTAB_VIS).forEach(sk => {
              if (typeof saved.subTabs[sk] === 'boolean') defaults.subTabs[sk] = saved.subTabs[sk];
            });
          } else {
            if (defaults.vehicles === false) { defaults.subTabs.turns = false; defaults.subTabs.bills = false; defaults.subTabs.vehicles = false; }
            if (defaults.meds === false) { defaults.subTabs.meds = false; defaults.subTabs.baby = false; defaults.subTabs.pets = false; }
          }
        }
      } catch (error) {
        console.warn('No se pudo leer la visibilidad de los menús.', error);
      }
      return defaults;
    })();

    window.isSubTabVisible = function (subKey) {
      if (typeof hasFullAccess === 'function' && !hasFullAccess()) return true;
      const subs = tabVisibility && tabVisibility.subTabs;
      return !subs || subs[subKey] !== false;
    };

    function isTabVisible(view) {
      if (view === 'birthdays') return true;
      if (typeof hasFullAccess === 'function' && !hasFullAccess()) return true;
      if (view === 'vehicles') return ['turns', 'bills', 'vehicles'].some(k => window.isSubTabVisible(k));
      if (view === 'meds') return ['meds', 'baby', 'pets'].some(k => window.isSubTabVisible(k));
      return !Object.prototype.hasOwnProperty.call(tabVisibility, view) || tabVisibility[view] !== false;
    }

    window.toggleSettingsSubTabsPanel = function (group) {
      const el = document.getElementById(`tab-vis-subs-${group}`);
      const ch = document.getElementById(`tab-vis-chev-${group}`);
      if (!el) return;
      const open = el.classList.toggle('hidden');
      if (ch) ch.textContent = open ? '▾' : '▴';
    };

    function applyTabVisibility() {
      if (typeof applyNavBarPosition === 'function') applyNavBarPosition();
      if (typeof applyNavFeedbackUI === 'function') applyNavFeedbackUI();
      applyPlanLocks();
      const groups = {
        vehicles: ['turns', 'bills', 'vehicles'],
        meds: ['meds', 'baby', 'pets']
      };
      Object.keys(groups).forEach(key => {
        const vis = isTabVisible(key);
        const button = document.getElementById(`tab-${key}-btn`);
        if (button) button.style.display = vis ? '' : 'none';
        const toggle = document.getElementById(`tab-visible-${key}`);
        if (toggle) toggle.checked = vis;
        const subKeys = groups[key];
        const onCount = subKeys.filter(sk => window.isSubTabVisible(sk)).length;
        const modeLbl = document.getElementById(`tab-vis-mode-${key}`);
        if (modeLbl) {
          modeLbl.textContent = onCount === subKeys.length ? 'Todas' : (onCount === 0 ? 'Oculta' : `${onCount} de ${subKeys.length}`);
        }
        subKeys.forEach(sk => {
          const sVis = window.isSubTabVisible(sk);
          const sb = document.getElementById(`subtab-vis-${sk}`);
          if (sb) sb.checked = sVis;
          const btnId = (key === 'vehicles') ? `mf-subtab-${sk}` : `care-subtab-${sk}`;
          const sBtn = document.getElementById(btnId);
          if (sBtn) sBtn.style.display = sVis ? '' : 'none';
        });
      });
      const tDayBtn = document.getElementById('day-add-turns-btn');
      if (tDayBtn) tDayBtn.style.display = window.isSubTabVisible('turns') ? '' : 'none';
      const mDayBtn = document.getElementById('day-add-meds-btn');
      if (mDayBtn) mDayBtn.style.display = window.isSubTabVisible('meds') ? '' : 'none';
      const dayActions = document.getElementById('day-add-actions');
      if (dayActions) {
        const visibleButtons = Array.from(dayActions.children).filter(child => child.style.display !== 'none').length;
        dayActions.style.gridTemplateColumns = `repeat(${Math.max(visibleButtons, 1)}, minmax(0, 1fr))`;
      }
      if (typeof window.updateOmniTaskNavSlider === 'function') {
        requestAnimationFrame(() => window.updateOmniTaskNavSlider());
      }
    }

    const NAV_FEEDBACK_KEY = 'omnitask_nav_feedback_v1';
    let _navAudioCtx = null;

    function getNavFeedbackMode() {
      try {
        const v = localStorage.getItem(NAV_FEEDBACK_KEY);
        if (v === 'vibrate' || v === 'sound' || v === 'both' || v === 'off') return v;
      } catch (_) {}
      return 'vibrate';
    }

    function applyNavFeedbackUI() {
      const sel = document.getElementById('nav-feedback-setting');
      if (sel) sel.value = getNavFeedbackMode();
    }

    let _lastNavFeedbackTs = 0;

    function playSubtleNavSound() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!_navAudioCtx) _navAudioCtx = new AudioCtx();
        const triggerTone = () => {
          try {
            const now = _navAudioCtx.currentTime;
            const osc = _navAudioCtx.createOscillator();
            const gain = _navAudioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(720, now);
            osc.frequency.exponentialRampToValueAtTime(440, now + 0.055);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.exponentialRampToValueAtTime(0.32, now + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
            osc.connect(gain);
            gain.connect(_navAudioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.08);
          } catch (_) {}
        };
        if (_navAudioCtx.state === 'suspended') {
          _navAudioCtx.resume().then(triggerTone).catch(() => {});
        } else {
          triggerTone();
        }
      } catch (_) {}
    }

    function playNavFeedback(forceMode) {
      const mode = forceMode || getNavFeedbackMode();
      if (mode === 'off') return;
      const nowMs = Date.now();
      if (!forceMode && nowMs - _lastNavFeedbackTs < 65) return;
      _lastNavFeedbackTs = nowMs;
      if (mode === 'vibrate' || mode === 'both') {
        try {
          if (window.OmniTaskNative && typeof window.OmniTaskNative.performHapticTap === 'function') {
            window.OmniTaskNative.performHapticTap();
          } else if (navigator.vibrate) {
            navigator.vibrate(25);
          }
        } catch (_) {}
      }
      if (mode === 'sound' || mode === 'both') {
        try {
          if (window.OmniTaskNative && typeof window.OmniTaskNative.playNativeClickSound === 'function') {
            window.OmniTaskNative.playNativeClickSound();
          }
        } catch (_) {}
        playSubtleNavSound();
      }
    }

    function setNavFeedbackMode(mode) {
      const valid = (mode === 'vibrate' || mode === 'sound' || mode === 'both' || mode === 'off') ? mode : 'vibrate';
      try { localStorage.setItem(NAV_FEEDBACK_KEY, valid); } catch (_) {}
      applyNavFeedbackUI();
      if (valid !== 'off') playNavFeedback(valid);
    }

    document.addEventListener('click', function (ev) {
      const target = ev.target && ev.target.closest
        ? ev.target.closest('button, [role="button"], [role="tab"], #calendar-grid > div, label.cursor-pointer')
        : null;
      if (target && !target.disabled && target.id !== 'nav-feedback-setting') {
        playNavFeedback();
      }
    }, true);

    const NAV_POSITION_KEY = 'omnitask_nav_position_v1';

    function applyNavBarPosition() {
      let pos = 'top';
      try { pos = localStorage.getItem(NAV_POSITION_KEY) === 'bottom' ? 'bottom' : 'top'; } catch (_) {}
      document.documentElement.classList.toggle('nav-bottom', pos === 'bottom');
      const sel = document.getElementById('nav-position-setting');
      if (sel) sel.value = pos;
    }

    function setNavBarPosition(pos) {
      const val = pos === 'bottom' ? 'bottom' : 'top';
      try { localStorage.setItem(NAV_POSITION_KEY, val); } catch (_) {}
      applyNavBarPosition();
      showToast('Barra de menús actualizada', val === 'bottom' ? 'Ahora la barra está abajo para usar con una mano.' : 'Ahora la barra está arriba (modo clásico).', 'fa-circle-check', 'text-teal-400');
    }

    function setTabVisibility(key, visible) {
      if (!Object.prototype.hasOwnProperty.call(tabVisibility, key)) return;
      if (typeof requirePremiumFeature === 'function' && !requirePremiumFeature('tabs')) {
        const cb = document.getElementById(`tab-visible-${key}`);
        if (cb) cb.checked = true;
        return;
      }
      const v = visible === true;
      tabVisibility[key] = v;
      if (!tabVisibility.subTabs) tabVisibility.subTabs = { ...DEFAULT_SUBTAB_VIS };
      const groupMap = { vehicles: ['turns', 'bills', 'vehicles'], meds: ['meds', 'baby', 'pets'] };
      (groupMap[key] || []).forEach(sk => { tabVisibility.subTabs[sk] = v; });
      try {
        localStorage.setItem(TAB_VISIBILITY_KEY, JSON.stringify(tabVisibility));
      } catch (error) {
        console.error('No se pudo guardar la visibilidad de los menús.', error);
        showToast('No se pudo guardar', 'El cambio se aplicará hasta cerrar esta página.', 'fa-triangle-exclamation', 'text-red-400');
      }
      applyTabVisibility();
      const dlg = document.querySelector('#settings-modal > [role="dialog"]');
      if (dlg) dlg.scrollTop = 0;
      if (!v && (groupMap[key] || []).includes(activeView)) switchView('month');
    }

    function setSubTabVisibility(group, subKey, visible) {
      if (typeof requirePremiumFeature === 'function' && !requirePremiumFeature('tabs')) {
        const sb = document.getElementById(`subtab-vis-${subKey}`);
        if (sb) sb.checked = true;
        return;
      }
      if (!tabVisibility.subTabs) tabVisibility.subTabs = { ...DEFAULT_SUBTAB_VIS };
      tabVisibility.subTabs[subKey] = visible === true;
      const groupMap = { vehicles: ['turns', 'bills', 'vehicles'], meds: ['meds', 'baby', 'pets'] };
      tabVisibility[group] = (groupMap[group] || []).some(sk => tabVisibility.subTabs[sk] !== false);
      try { localStorage.setItem(TAB_VISIBILITY_KEY, JSON.stringify(tabVisibility)); } catch (_) {}
      applyTabVisibility();
      if (!visible && activeView === subKey) switchView('month');
    }

    function readStoredJSON(key, fallback, validator) {
      try {
        const raw = readStoredValue(key);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (validator && !validator(parsed)) {
          console.warn(`Los datos de ${key} no tienen el formato esperado.`);
          return fallback;
        }
        return parsed;
      } catch (error) {
        console.warn(`No se pudo leer ${key} desde el almacenamiento local.`, error);
        return fallback;
      }
    }

    function isValidHealthControlList(value) {
      return Array.isArray(value) && value.every(control =>
        control && typeof control.id === 'string' &&
        typeof control.name === 'string' &&
        (control.person === undefined || typeof control.person === 'string') &&
        (control.type === undefined ||
          control.type === 'appointment' || control.type === 'exam' || control.type === 'other' ||
          (Array.isArray(control.type) && control.type.length > 0 &&
            control.type.every(type => type === 'appointment' || type === 'exam' || type === 'other'))) &&
        /^\d{4}-\d{2}-\d{2}$/.test(control.date) &&
        /^\d{2}:\d{2}$/.test(control.time) &&
        typeof control.notes === 'string'
      );
    }

    // Validación mínima (solo lo que la app necesita para no fallar al renderizar).
    function isValidMedicationList(value) {
      return Array.isArray(value) && value.every(med =>
        med && typeof med === 'object' &&
        (typeof med.id === 'string' || typeof med.id === 'number') &&
        typeof med.name === 'string' &&
        typeof med.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(med.startDate) &&
        typeof med.time === 'string' && /^\d{1,2}:\d{2}$/.test(med.time) &&
        Number.isFinite(Number(med.frequency)) && Number(med.frequency) > 0 &&
        Number.isFinite(Number(med.duration)) && Number(med.duration) >= 0
      );
    }

    let medications = readStoredJSON(STORAGE_KEY_MEDS, [], Array.isArray);
    let medLogs = readStoredJSON(STORAGE_KEY_LOGS, {}, value =>
      value && typeof value === 'object' && !Array.isArray(value)
    );
    let healthControls = readStoredJSON(STORAGE_KEY_CONTROLS, [], isValidHealthControlList);
    let editingHealthControlId = null;
    let activeMedRegistration = 'control';
    let activeHealthControlSubTab = 'hoy';
    let activeMedicationSubTab = 'today';
    let healthControlStatsMode = 'month';
    let healthControlStatsDate = new Date();
    let medStatsMode = 'month';
    let medStatsDate = new Date();
    let selectedMedStatsId = null;
    let expandedMedStatsIds = new Set();

    let dayDataMap = readStoredJSON('cal_day_details_map', {}, value =>
      value && typeof value === 'object' && !Array.isArray(value)
    );

    let currentModalNotes = [];

    function isCalendarNote(note) {
      return !!note &&
        !(note.isShift && note.shiftStatus && DAY_MARKER_TYPES[note.shiftStatus]) &&
        !note.isDayMarker &&
        !note.isDayOff &&
        !note.isHiddenCounter &&
        (!note.birthdayOwnerId || note.isBirthday || note.isEvent || (Array.isArray(note.eventTypes) && note.eventTypes.includes('anniversary'))) &&
        !String(note.id || '').startsWith('bday_cnt_');
    }

    function isRegularNote(note) {
      if (!note) return false;
      if (note.isShift) return false;
      if (note.isBirthday || note.birthdayOwnerId) return false;
      if (note.isEvent || note.anniversaryDate) return false;
      if (Array.isArray(note.eventTypes) && note.eventTypes.length > 0) return false;
      if (note.isHiddenCounter || String(note.id || '').startsWith('bday_cnt_')) return false;
      if (note.isDayMarker || note.isDayOff || (note.markerType && DAY_MARKER_TYPES[note.markerType]) || (note.shiftStatus && DAY_MARKER_TYPES[note.shiftStatus])) return false;
      return true;
    }

    const DAY_MARKER_TYPES = {
      dayOff: { title: 'Día libre', label: 'LIBRE', color: '#34D399', icon: 'fa-umbrella-beach' },
      medicalLeave: { title: 'Licencia médica', label: 'LIC. MÉDICA', color: '#38BDF8', icon: 'fa-house-medical' },
      specialPermission: { title: 'Permiso especial', label: 'PERMISO', color: '#FBBF24', icon: 'fa-clipboard-check' }
    };
    const PERMISSION_TYPE_COLORS = {
      vacation: '#C084FC',
      administrative: DAY_MARKER_TYPES.specialPermission.color
    };

    let migratedDayMarkers = false;
    let updatedPermissionColors = false;
    Object.values(dayDataMap).forEach(notes => {
      if (!Array.isArray(notes)) return;
      notes.forEach(note => {
        if (note && note.isShift && note.shiftStatus === 'specialPermission' && PERMISSION_TYPE_COLORS[note.shiftPermissionType] && note.color !== PERMISSION_TYPE_COLORS[note.shiftPermissionType]) {
          note.color = PERMISSION_TYPE_COLORS[note.shiftPermissionType];
          updatedPermissionColors = true;
        }
        if (!note || (!note.isDayMarker && !note.isDayOff && !DAY_MARKER_TYPES[note.markerType])) return;
        const status = note.markerType && DAY_MARKER_TYPES[note.markerType]
          ? note.markerType
          : (note.isDayOff ? 'dayOff' : null);
        const config = DAY_MARKER_TYPES[status];
        if (!config) return;
        note.isShift = true;
        note.shiftStatus = status;
        note.shiftType = config.title;
        note.shiftStart = '';
        note.shiftEnd = '';
        note.hours = 0;
        note.mins = 0;
        note.abbrev = config.label;
        note.color = config.color;
        delete note.isDayMarker;
        delete note.isDayOff;
        delete note.markerType;
        migratedDayMarkers = true;
      });
    });
    if (migratedDayMarkers) saveToLocalStorage();
    else if (updatedPermissionColors) saveToLocalStorage();

    function getDayMarker(notes) {
      if (!Array.isArray(notes)) return null;
      return notes.find(note => note && (
        note.isDayMarker ||
        note.isDayOff ||
        (note.isShift && DAY_MARKER_TYPES[note.shiftStatus]) ||
        Object.prototype.hasOwnProperty.call(DAY_MARKER_TYPES, note.markerType)
      )) || null;
    }

    function getDayMarkerType(marker) {
      if (!marker) return null;
      if (marker.shiftStatus && DAY_MARKER_TYPES[marker.shiftStatus]) return marker.shiftStatus;
      if (marker.markerType && DAY_MARKER_TYPES[marker.markerType]) return marker.markerType;
      return marker.isDayOff ? 'dayOff' : null;
    }

    function getDayMarkerColor(marker) {
      if (marker && marker.shiftStatus === 'specialPermission' && PERMISSION_TYPE_COLORS[marker.shiftPermissionType]) {
        return PERMISSION_TYPE_COLORS[marker.shiftPermissionType];
      }
      return DAY_MARKER_TYPES[getDayMarkerType(marker)].color;
    }

    function updateShiftTypeLabels(status, permissionKind = '') {
      const shiftDateLabel = document.getElementById('shift-date-label');
      const modalTitle = document.getElementById('modal-title-text');
      const submitLabel = document.getElementById('form-submit-label');
      const isEditing = !!document.getElementById('editing-note-id').value;

      if (status === 'dayOff') {
        if (shiftDateLabel) shiftDateLabel.innerHTML = '<i class="fa-solid fa-umbrella-beach text-emerald-400 text-xs mr-1.5"></i><span>Fecha del día libre:</span>';
        if (modalTitle) modalTitle.textContent = isEditing ? "Editar Día Libre" : "Nuevo Día Libre";
        if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Día Libre" : "Guardar e Incluir Día Libre";
      } else if (status === 'medicalLeave') {
        if (shiftDateLabel) shiftDateLabel.innerHTML = '<i class="fa-solid fa-house-medical text-sky-400 text-xs mr-1.5"></i><span>Fecha de inicio de licencia:</span>';
        if (modalTitle) modalTitle.textContent = isEditing ? "Editar Licencia Médica" : "Nueva Licencia Médica";
        if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Licencia Médica" : "Guardar e Incluir Licencia";
      } else if (status === 'specialPermission') {
        const kind = permissionKind || document.getElementById('special-permission-kind')?.value || '';
        if (kind === 'vacation') {
          if (shiftDateLabel) shiftDateLabel.innerHTML = '<i class="fa-solid fa-plane-departure text-amber-400 text-xs mr-1.5"></i><span>Fecha de inicio de vacaciones:</span>';
          if (modalTitle) modalTitle.textContent = isEditing ? "Editar Vacaciones" : "Nuevas Vacaciones";
          if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Vacaciones" : "Guardar e Incluir Vacaciones";
        } else if (kind === 'administrative') {
          if (shiftDateLabel) shiftDateLabel.innerHTML = '<i class="fa-solid fa-file-signature text-amber-400 text-xs mr-1.5"></i><span>Fecha de permiso administrativo:</span>';
          if (modalTitle) modalTitle.textContent = isEditing ? "Editar Permiso Administrativo" : "Nuevo Permiso Administrativo";
          if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Permiso" : "Guardar e Incluir Permiso";
        } else {
          if (shiftDateLabel) shiftDateLabel.innerHTML = '<i class="fa-solid fa-clipboard-check text-amber-400 text-xs mr-1.5"></i><span>Fecha del permiso especial:</span>';
          if (modalTitle) modalTitle.textContent = isEditing ? "Editar Permiso Especial" : "Nuevo Permiso Especial";
          if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Permiso" : "Guardar e Incluir Permiso";
        }
      } else {
        if (shiftDateLabel) shiftDateLabel.innerHTML = '<span class="mr-1.5">🕒</span><span>Fecha del turno:</span>';
        if (modalTitle) modalTitle.textContent = isEditing ? "Editar Turno" : "Nuevo Turno";
        if (submitLabel) submitLabel.textContent = isEditing ? "Guardar Turno" : "Guardar e Incluir Turno";
      }
    }

    function selectShiftStatus(status) {
      const statusInput = document.getElementById('new-shift-status');
      const config = DAY_MARKER_TYPES[status];
      const titleInput = document.getElementById('new-note-title');
      const abbrevInput = document.getElementById('new-note-abbrev');
      const workDetails = document.getElementById('shift-work-details');
      const statusDurationContainer = document.getElementById('shift-status-duration-container');
      const statusDurationLabel = document.getElementById('shift-status-duration-label');
      const permissionKindContainer = document.getElementById('special-permission-kind-container');
      const titleContainer = document.getElementById('note-title-container');
      const abbrevFields = document.getElementById('note-abbrev-fields');
      const colorWrapper = document.getElementById('general-color-wrapper');
      if (!statusInput || !titleInput || !workDetails) return;

      statusInput.value = config ? status : 'regular';
      document.querySelectorAll('.shift-status-option').forEach(button => {
        const active = button.dataset.shiftStatus === statusInput.value;
        button.classList.toggle('bg-purple-700', active);
        button.classList.toggle('text-white', active);
        button.classList.toggle('bg-slate-800', !active);
        button.classList.toggle('text-slate-300', !active);
        button.setAttribute('aria-pressed', String(active));
      });

      const isSpecialStatus = !!config;
      workDetails.classList.toggle('hidden', isSpecialStatus);
      statusDurationContainer.classList.toggle('hidden', !isSpecialStatus);
      permissionKindContainer.classList.toggle('hidden', status !== 'specialPermission');
      if (status === 'dayOff') statusDurationLabel.textContent = '¿Cuántos días libres?';
      if (status === 'medicalLeave') statusDurationLabel.textContent = '¿Cuántos días de licencia médica?';
      if (status === 'specialPermission') statusDurationLabel.textContent = '¿Cuántos días de permiso especial?';
      titleContainer.classList.toggle('hidden', isSpecialStatus);
      abbrevFields.classList.toggle('hidden', isSpecialStatus);
      colorWrapper.classList.toggle('hidden', isSpecialStatus);
      titleInput.readOnly = isSpecialStatus;
      if (isSpecialStatus) {
        titleInput.value = config.title;
        document.getElementById('new-shift-type').value = config.title;
        document.getElementById('new-shift-start').value = '';
        document.getElementById('new-shift-end').value = '';
        document.getElementById('new-note-hours').value = '0';
        document.getElementById('new-note-mins').value = '0';
        if (status !== 'specialPermission') document.getElementById('special-permission-kind').value = '';
        if (abbrevInput) {
          const permissionKind = document.getElementById('special-permission-kind').value;
          if (status === 'specialPermission' && permissionKind === 'vacation') {
            abbrevInput.value = 'VACAC';
          } else if (status === 'specialPermission' && permissionKind === 'administrative') {
            abbrevInput.value = 'ADMIN';
          } else {
            abbrevInput.value = config.label;
          }
        }
        selectNoteColor(config.color);
      } else {
        if (Object.values(DAY_MARKER_TYPES).some(item => titleInput.value === item.title)) titleInput.value = '';
        if (abbrevInput && Object.values(DAY_MARKER_TYPES).some(item => abbrevInput.value === item.label)) abbrevInput.value = '';
        document.getElementById('new-shift-type').value = 'Mañana';
        document.getElementById('new-shift-start').value = '08:00';
      if (document.getElementById('new-note-alarm-enabled')) document.getElementById('new-note-alarm-enabled').checked = false;
      if (document.getElementById('new-note-alarm-time-wrap')) document.getElementById('new-note-alarm-time-wrap').classList.add('hidden');
      if (document.getElementById('new-note-alarm-time')) document.getElementById('new-note-alarm-time').value = '07:30';
        document.getElementById('new-shift-end').value = '16:00';
        // repeatWrapper handled safely
        handleShiftTypeChange();
      }
      updateShiftTypeLabels(status);
    }

    function syncBirthdayCalendarEvents() {
      const eventsToSync = [];
      Object.keys(dayDataMap).forEach(key => {
        if (!Array.isArray(dayDataMap[key])) return;
        const remainingNotes = dayDataMap[key].filter(note =>
          !note.birthdayOwnerId && !String(note.id || '').startsWith('bday_cnt_')
        );
        if (remainingNotes.length !== dayDataMap[key].length) {
          dayDataMap[key] = remainingNotes;
        }
        remainingNotes.forEach(note => {
          const eventTypes = Array.isArray(note.eventTypes) ? note.eventTypes : [];
          if (note.isBirthday) {
            eventsToSync.push({ key, note, type: 'birthday' });
          } else if (eventTypes.includes('anniversary') || !!note.anniversaryDate) {
            eventsToSync.push({ key, note, type: 'anniversary' });
          }
        });
      });

      eventsToSync.forEach(({ key, note, type }) => {
        if (type === 'birthday') {
          const [year, month, day] = key.split('-').map(Number);
          const birthDate = note.birthDate || `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const [birthYear, birthMonth, birthDay] = birthDate.split('-').map(Number);
          const parsedBirthDate = new Date(birthYear, birthMonth - 1, birthDay);
          if (parsedBirthDate.getFullYear() !== birthYear ||
              parsedBirthDate.getMonth() !== birthMonth - 1 ||
              parsedBirthDate.getDate() !== birthDay) return;
          generateBirthdayEvents(parsedBirthDate, note);
        } else if (type === 'anniversary') {
          const annivDateStr = note.anniversaryDate || key;
          const [annivYear, annivMonth, annivDay] = annivDateStr.split('-').map(Number);
          const parsedAnnivDate = new Date(annivYear, annivMonth - 1, annivDay);
          if (parsedAnnivDate.getFullYear() !== annivYear ||
              parsedAnnivDate.getMonth() !== annivMonth - 1 ||
              parsedAnnivDate.getDate() !== annivDay) return;
          generateAnniversaryEvents(parsedAnnivDate, note);
        }
      });
      saveToLocalStorage();
    }

    // ALMACENAMIENTO: persistencia, limpieza de claves viejas, estado y aviso de respaldo
    const LAST_BACKUP_KEY = 'cal_last_backup';
    const FIRST_SEEN_KEY = 'cal_first_seen';
    const BACKUP_NAG_DAY_KEY = 'cal_backup_nag_day';
    const BACKUP_MAX_AGE_DAYS = 30;
    let lastActiveDayKey = null;

    function requestPersistentStorage() {
      try {
        if (navigator.storage && typeof navigator.storage.persist === 'function') {
          navigator.storage.persist().catch(() => {});
        }
      } catch (error) { /* no disponible */ }
    }

    function getStorageUsage() {
      let chars = 0;
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (!key) continue;
          chars += key.length + (localStorage.getItem(key) || '').length;
        }
      } catch (error) { /* sin acceso */ }
      // Los navegadores suelen permitir ~5 millones de caracteres por sitio (cifra aproximada).
      return { chars, bytes: chars * 2, percent: Math.min(100, Math.round(chars / 5000000 * 100)) };
    }

    function formatStorageSize(bytes) {
      if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB';
      return Math.max(1, Math.round(bytes / 1024)) + ' KB';
    }

    function updateStorageStatus() {
      if (typeof updateBackupReminderDot === 'function') updateBackupReminderDot();
      const box = document.getElementById('storage-status');
      if (!box) return;
      const usage = getStorageUsage();
      let last = NaN;
      try { last = parseInt(localStorage.getItem(LAST_BACKUP_KEY) || '', 10); } catch (error) { /* sin acceso */ }
      const days = Number.isFinite(last) ? Math.floor((Date.now() - last) / 86400000) : null;
      const backupText = days === null
        ? 'Aún no has hecho un respaldo.'
        : (days <= 0 ? 'Último respaldo: hoy.' : `Último respaldo: hace ${days} día${days === 1 ? '' : 's'}.`);
      const warn = usage.percent >= 70;
      box.innerHTML = `
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-semibold text-slate-300">Almacenamiento del navegador</span>
          <span class="${warn ? 'text-amber-300' : 'text-slate-400'}">${formatStorageSize(usage.bytes)} · ≈ ${usage.percent}%</span>
        </div>
        <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full ${warn ? 'bg-amber-400' : 'bg-teal-500'}" style="width:${usage.percent}%"></div></div>
        <p class="text-[10px] text-slate-400">${backupText}${warn ? ' Exporta un respaldo y revisa las fotos pesadas.' : ''}</p>`;
    }

    function maybeRemindBackup() {
      try {
        const hasData = Object.keys(dayDataMap).length > 0 || medications.length > 0 || healthControls.length > 0;
        if (!hasData) return;
        const now = Date.now();
        let first = parseInt(localStorage.getItem(FIRST_SEEN_KEY) || '', 10);
        if (!Number.isFinite(first)) {
          first = now;
          localStorage.setItem(FIRST_SEEN_KEY, String(now));
        }
        const last = parseInt(localStorage.getItem(LAST_BACKUP_KEY) || '', 10);
        const reference = Number.isFinite(last) ? last : first;
        if ((now - reference) / 86400000 < BACKUP_MAX_AGE_DAYS) return;
        const todayKey = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
        if (localStorage.getItem(BACKUP_NAG_DAY_KEY) === todayKey) return;
        localStorage.setItem(BACKUP_NAG_DAY_KEY, todayKey);
        showToast('Haz un respaldo', 'Pasaron más de 30 días sin copia de seguridad. Ve a Ajustes > Exportar.', 'fa-triangle-exclamation', 'text-amber-400');
      } catch (error) { /* sin acceso */ }
    }

    // Al volver a la app (desde segundo plano), si cambió el día se refresca la vista.
    function handleAppResume() {
      const now = new Date();
      const dayKey = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
      if (lastActiveDayKey && lastActiveDayKey !== dayKey) {
        renderAll();
      }
      lastActiveDayKey = dayKey;
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') handleAppResume();
    });
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) handleAppResume();
    });

    // INICIALIZACIÓN
    document.addEventListener('DOMContentLoaded', function() {
      requestPersistentStorage();
      applyTabVisibility();
      syncGooglePlayEntitlementOnBoot();
      initPWAAndServiceWorker();
      try {
        const params = new URLSearchParams(window.location.search);
        const initialTab = params.get('tab');
        const tabMap = { calendar: 'month', month: 'month', notes: 'summary', summary: 'summary', turns: 'turns', meds: 'meds', baby: 'baby' };
        if (initialTab && tabMap[initialTab] && typeof switchView === 'function') {
          setTimeout(() => openViewOrPaywall(tabMap[initialTab]), 60);
        }
      } catch (e) {}
      setBirthdayDateMax();
      syncBirthdayCalendarEvents();
      detectCountryFromEnvironmentAsync();
      setupSwipeGestures();
      renderAll();
      lastActiveDayKey = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      setTimeout(maybeRemindBackup, 1500);
    });

    // Gestos táctiles (Swipe)
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;
    let touchTargetId = '';

    function setupSwipeGestures() {
      const calendarGrid = document.getElementById('calendar-grid');
      const yearMonthsGrid = document.getElementById('year-months-grid');
      const topTabHeader = document.getElementById('top-tab-header');

      const handleTouchStart = (e, target) => {
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
        touchTargetId = target;
      };

      const handleTouchEnd = (e) => {
        touchEndX = e.changedTouches[0].screenX;
        touchEndY = e.changedTouches[0].screenY;
        handleSwipeGesture();
      };

      if (calendarGrid) {
        calendarGrid.addEventListener('touchstart', (e) => handleTouchStart(e, 'grid'), { passive: true });
        calendarGrid.addEventListener('touchend', handleTouchEnd, { passive: true });
      }

      if (yearMonthsGrid) {
        yearMonthsGrid.addEventListener('touchstart', (e) => handleTouchStart(e, 'grid'), { passive: true });
        yearMonthsGrid.addEventListener('touchend', handleTouchEnd, { passive: true });
      }

      if (topTabHeader) {
        topTabHeader.addEventListener('touchstart', (e) => handleTouchStart(e, 'header'), { passive: true });
        topTabHeader.addEventListener('touchend', handleTouchEnd, { passive: true });
      }

      const mainEl = document.querySelector('main');
      if (mainEl) {
        mainEl.addEventListener('touchstart', (e) => {
          if (!e.touches || e.touches.length !== 1) return;
          const tgt = e.target;
          if (tgt && tgt.closest) {
            if (tgt.closest('#calendar-grid, #year-months-grid, input, select, textarea, canvas, [data-note-drag-handle], .overflow-x-auto')) return;
          }
          // Ignorar si hay algún modal abierto
          const openModal = document.querySelector('.fixed.inset-0:not(.hidden)');
          if (openModal) return;
          handleTouchStart(e, 'main');
        }, { passive: true });
        mainEl.addEventListener('touchend', (e) => {
          if (touchTargetId === 'main') handleTouchEnd(e);
        }, { passive: true });
      }
    }

    function navigateBySwipeTab(direction, forceMain) {
      // 1. Si desliza dentro del contenido (no sobre la barra de menú), cambia sub-menús primero
      if (!forceMain) {
      if (activeView === 'summary' && typeof setNotesEventsSubTab === 'function') {
        const sub = (typeof notesEventsActiveSubTab !== 'undefined' && notesEventsActiveSubTab === 'notes') ? 'notes' : 'events';
        if (direction > 0 && sub === 'events') {
          if (typeof playNavFeedback === 'function') playNavFeedback();
          setNotesEventsSubTab('notes');
          return;
        }
        if (direction < 0 && sub === 'notes') {
          if (typeof playNavFeedback === 'function') playNavFeedback();
          setNotesEventsSubTab('events');
          return;
        }
      }
      if ((activeView === 'turns' || activeView === 'vehicles') && typeof setMaintFinanceSubTab === 'function') {
        const mfOrder = ['turns', 'bills', 'vehicles'];
        const curMf = activeView === 'turns' ? 'turns' : (window._activeMaintFinanceSubTab === 'bills' ? 'bills' : 'vehicles');
        const mIdx = mfOrder.indexOf(curMf);
        const nextMfIdx = mIdx + direction;
        if (nextMfIdx >= 0 && nextMfIdx < mfOrder.length) {
          if (typeof playNavFeedback === 'function') playNavFeedback();
          setMaintFinanceSubTab(mfOrder[nextMfIdx]);
          return;
        }
      }
      if ((activeView === 'meds' || activeView === 'baby' || activeView === 'pets') && typeof setCareSubTab === 'function') {
        const careOrder = ['meds', 'baby', 'pets'];
        const cIdx = careOrder.indexOf(activeView);
        const nextCareIdx = cIdx + direction;
        if (nextCareIdx >= 0 && nextCareIdx < careOrder.length) {
          if (typeof playNavFeedback === 'function') playNavFeedback();
          setCareSubTab(careOrder[nextCareIdx]);
          return;
        }
      }

      }

      // 2. Cambio inmediato entre menús principales
      const views = ['calendar', 'summary', 'vehicles', 'meds'].filter(isTabVisible);
      const isCare = (activeView === 'meds' || activeView === 'baby' || activeView === 'pets');
      const isMf = (activeView === 'turns' || activeView === 'vehicles' || activeView === 'bills');
      const currentView = (activeView === 'month' || activeView === 'year') ? 'calendar' : (isCare ? 'meds' : (isMf ? 'vehicles' : activeView));
      const currentIndex = views.indexOf(currentView);
      if (currentIndex === -1) return;
      const targetIndex = currentIndex + direction;
      if (targetIndex < 0 || targetIndex >= views.length) return;
      const nextView = views[targetIndex];
      if (typeof playNavFeedback === 'function') playNavFeedback();
      if (nextView === 'calendar') {
        openCurrentCalendarView();
      } else if (nextView === 'vehicles' && typeof openMaintFinanceHub === 'function') {
        openMaintFinanceHub();
      } else if (nextView === 'meds' && typeof openCareHub === 'function') {
        openCareHub();
      } else if (typeof openViewOrPaywall === 'function' && PREMIUM_VIEWS.includes(nextView)) {
        openViewOrPaywall(nextView);
      } else {
        switchView(nextView, true);
      }
    }

    function handleSwipeGesture() {
      const diffX = touchEndX - touchStartX;
      const diffY = touchEndY - touchStartY;

      if (touchTargetId === 'header' || touchTargetId === 'main') {
        const isMenuBar = touchTargetId === 'header';
        const minDist = isMenuBar ? 38 : 60;
        if (Math.abs(diffX) > minDist && Math.abs(diffX) > Math.abs(diffY) * 1.3) {
          navigateBySwipeTab(diffX < 0 ? 1 : -1, isMenuBar);
        }
        touchTargetId = '';
        return;
      }

      if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
        if (activeView === 'month') {
          if (typeof playNavFeedback === 'function') playNavFeedback();
          if (diffX < 0) changeMonth(1);
          else changeMonth(-1);
        } else if (activeView === 'year') {
          if (typeof playNavFeedback === 'function') playNavFeedback();
          if (diffX < 0) changeYear(1);
          else changeYear(-1);
        }
      }
      touchTargetId = '';
    }

    const TODAY_SUMMARY_OPEN_KEY = 'omnitask_today_summary_open_v1';

    function toggleTodaySummaryStrip() {
      const body = document.getElementById('today-summary-body');
      const chev = document.getElementById('today-summary-chevron');
      if (!body) return;
      const willOpen = body.classList.contains('hidden');
      body.classList.toggle('hidden', !willOpen);
      if (chev) chev.style.transform = willOpen ? 'rotate(180deg)' : '';
      try { localStorage.setItem(TODAY_SUMMARY_OPEN_KEY, willOpen ? '1' : '0'); } catch (_) {}
    }

    function updateBackupReminderDot() {
      const dot = document.getElementById('settings-backup-dot');
      if (!dot) return;
      try {
        const lastTs = parseInt(localStorage.getItem(LAST_BACKUP_KEY) || '0', 10) || 0;
        const hasAnyData = Object.keys(dayDataMap || {}).length > 0 || (Array.isArray(medsList) && medsList.length > 0);
        const daysSince = lastTs > 0 ? ((Date.now() - lastTs) / 86400000) : 999;
        const firstTrial = typeof getTrialStartMs === 'function' ? getTrialStartMs() : Date.now();
        const usedDays = (Date.now() - firstTrial) / 86400000;
        const needsReminder = hasAnyData && ((lastTs > 0 && daysSince >= 30) || (lastTs === 0 && usedDays >= 14));
        dot.classList.toggle('hidden', !needsReminder);
      } catch (_) {}
    }

    function renderTodaySummaryStrip() {
      const strip = document.getElementById('today-summary-strip');
      const inlineEl = document.getElementById('today-summary-inline');
      const bodyEl = document.getElementById('today-summary-body');
      const chev = document.getElementById('today-summary-chevron');
      if (!strip || !inlineEl || !bodyEl) return;

      const now = new Date();
      const todayKey = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
      const dayItems = Array.isArray(dayDataMap[todayKey]) ? dayDataMap[todayKey] : [];
      const shifts = dayItems.filter(n => n && n.isShift);
      const isBdayItem = n => !!(n && (n.isBirthday || (Array.isArray(n.eventTypes) && n.eventTypes.includes('birthday'))));
      const isAnivItem = n => !!(n && !isBdayItem(n) && (n.isAnniversary || (Array.isArray(n.eventTypes) && n.eventTypes.includes('anniversary'))));
      const birthdaysToday = dayItems.filter(n => n && !n.isShift && !n.isHiddenCounter && !String(n.id || '').startsWith('bday_cnt_') && isBdayItem(n));
      const anniversariesToday = dayItems.filter(n => n && !n.isShift && !n.isHiddenCounter && !String(n.id || '').startsWith('bday_cnt_') && isAnivItem(n));
      const notes = dayItems.filter(n => n && !n.isShift && !n.isHiddenCounter && !String(n.id || '').startsWith('bday_cnt_') && !isBdayItem(n) && !isAnivItem(n));

      const doses = typeof getDosesForMedDate === 'function' ? getDosesForMedDate(todayKey, true, true) : [];
      const controls = typeof getHealthControlsForDate === 'function' ? getHealthControlsForDate(todayKey, true) : [];
      const adultDoses = doses.filter(d => d && !d.isBaby);
      const babyDoses = doses.filter(d => d && d.isBaby);
      const adultControls = controls.filter(c => c && !c.isBaby);
      const babyControls = controls.filter(c => c && c.isBaby);

      const vehDueList = [];
      const vehLabels = { prtDate: 'Rev. Técnica', permisoDate: 'Permiso', soapDate: 'SOAP', oilDate: 'Cambio de Aceite' };
      try {
        const vList = JSON.parse(localStorage.getItem('cal_vehicles_v1') || '[]');
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        vList.forEach(v => {
          ['prtDate', 'permisoDate', 'soapDate', 'oilDate'].forEach(f => {
            if (v && v[f] && /^\d{4}-\d{2}-\d{2}$/.test(v[f])) {
              const [y, m, d] = v[f].split('-').map(Number);
              const diff = Math.round((new Date(y, m - 1, d).getTime() - todayStart) / 86400000);
              if (diff <= 30) vehDueList.push({ label: vehLabels[f] || 'Trámite', diff });
            }
          });
        });
        vehDueList.sort((a, b) => a.diff - b.diff);
      } catch (_) {}

      const parts = [];
      const chips = [];

      if (shifts.length > 0) {
        const sLbl = shifts[0].shiftType || shifts[0].title || 'Turno';
        parts.push('🕒 Turno');
        chips.push(`<button type="button" onclick="openViewOrPaywall('turns')" class="px-2 py-0.5 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-bold active:scale-95">🕒 ${escapeHtml(sLbl)}</button>`);
      }
      if (notes.length > 0) {
        const nTxt = `${notes.length} ${notes.length === 1 ? 'nota' : 'notas'}`;
        parts.push(`📝 ${nTxt}`);
        chips.push(`<button type="button" onclick="selectedDate = new Date(); openDayDetailModal();" class="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold active:scale-95">📝 ${nTxt}</button>`);
      }
      if (birthdaysToday.length > 0) {
        const bTxt = `${birthdaysToday.length} cumple`;
        parts.push(`🎂 ${bTxt}`);
        chips.push(`<button type="button" onclick="selectedDate = new Date(); openDayDetailModal();" class="px-2 py-0.5 rounded-lg bg-pink-500/20 text-pink-300 border border-pink-500/40 text-[10px] font-bold active:scale-95">🎂 ${bTxt}</button>`);
      }
      if (anniversariesToday.length > 0) {
        const aTxt = `${anniversariesToday.length} aniv.`;
        parts.push(`💍 ${aTxt}`);
        chips.push(`<button type="button" onclick="selectedDate = new Date(); openDayDetailModal();" class="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-bold active:scale-95">💍 ${aTxt}</button>`);
      }
      const adultTotal = adultControls.length + adultDoses.length;
      if (adultTotal > 0) {
        parts.push(`❤️‍🩹 ${adultTotal} salud`);
        if (adultControls.length > 0) {
          chips.push(`<button type="button" onclick="openViewOrPaywall('meds')" class="px-2 py-0.5 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/40 text-[10px] font-bold active:scale-95">❤️‍🩹 ${adultControls.length} ${adultControls.length === 1 ? 'control' : 'controles'}</button>`);
        }
        if (adultDoses.length > 0) {
          chips.push(`<button type="button" onclick="openViewOrPaywall('meds')" class="px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-[10px] font-bold active:scale-95">💊 ${adultDoses.length} ${adultDoses.length === 1 ? 'toma' : 'tomas'}</button>`);
        }
      }
      const babyTotal = babyControls.length + babyDoses.length;
      if (babyTotal > 0) {
        parts.push(`👶 ${babyTotal} bebé`);
        if (babyControls.length > 0) {
          chips.push(`<button type="button" onclick="openViewOrPaywall('baby')" class="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-bold active:scale-95">👶 ${babyControls.length} ${babyControls.length === 1 ? 'control' : 'controles'}</button>`);
        }
        if (babyDoses.length > 0) {
          chips.push(`<button type="button" onclick="openViewOrPaywall('baby')" class="px-2 py-0.5 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/40 text-[10px] font-bold active:scale-95">👶 ${babyDoses.length} ${babyDoses.length === 1 ? 'toma' : 'tomas'} med.</button>`);
        }
      }
      if (vehDueList.length > 0) {
        parts.push(`🚗 ${vehDueList.length} por vencer`);
        const first = vehDueList[0];
        const extraTxt = vehDueList.length > 1 ? ` (+${vehDueList.length - 1})` : '';
        chips.push(`<button type="button" onclick="openViewOrPaywall('vehicles')" class="px-2 py-0.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold active:scale-95">🚗 ${escapeHtml(first.label)}${extraTxt}</button>`);
      }
      // Cuentas por vencer (<= 5 días)
      try {
        const bList = JSON.parse(localStorage.getItem('cal_bills_v1') || '[]');
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const dueBills = bList.filter(b => {
          if (!b || b.paid || !b.due || !/^\d{4}-\d{2}-\d{2}$/.test(b.due)) return false;
          const [y, m, d] = b.due.split('-').map(Number);
          const diff = Math.round((new Date(y, m - 1, d).getTime() - todayStart) / 86400000);
          return diff <= 5;
        });
        if (dueBills.length > 0) {
          parts.push(`💸 ${dueBills.length} ${dueBills.length === 1 ? 'cuenta' : 'cuentas'}`);
          const firstB = dueBills[0];
          const extraB = dueBills.length > 1 ? ` (+${dueBills.length - 1})` : '';
          chips.push(`<button type="button" onclick="openViewOrPaywall('bills')" class="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold active:scale-95">💸 ${escapeHtml(firstB.name || 'Cuenta')}${extraB}</button>`);
        }
      } catch (_) {}
      // Mascotas próximas (<= 7 días)
      try {
        const pList = JSON.parse(localStorage.getItem('cal_pets_v1') || '[]');
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const duePets = [];
        pList.forEach(p => {
          (Array.isArray(p?.events) ? p.events : []).forEach(ev => {
            if (!ev || ev.done || !ev.date || !/^\d{4}-\d{2}-\d{2}$/.test(ev.date)) return;
            const [y, m, d] = ev.date.split('-').map(Number);
            const diff = Math.round((new Date(y, m - 1, d).getTime() - todayStart) / 86400000);
            if (diff <= 7) duePets.push({ pet: p.name || 'Mascota', title: ev.title || 'Control', diff });
          });
        });
        if (duePets.length > 0) {
          parts.push(`🐾 ${duePets.length} ${duePets.length === 1 ? 'mascota' : 'mascotas'}`);
          const firstP = duePets[0];
          const extraP = duePets.length > 1 ? ` (+${duePets.length - 1})` : '';
          chips.push(`<button type="button" onclick="openViewOrPaywall('pets')" class="px-2 py-0.5 rounded-lg ot-pet-avatar ot-text-orange text-[10px] font-bold active:scale-95">🐾 ${escapeHtml(firstP.pet)}: ${escapeHtml(firstP.title)}${extraP}</button>`);
        }
      } catch (_) {}

      if (parts.length === 0) {
        inlineEl.textContent = 'Día despejado · Toca un día para agendar';
        bodyEl.innerHTML = `<button type="button" onclick="selectedDate = new Date(); openDayDetailModal();" class="px-2.5 py-1 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/40 text-[11px] font-bold active:scale-95">+ Agregar algo para hoy</button>`;
      } else {
        inlineEl.textContent = parts.join(' · ');
        bodyEl.innerHTML = chips.join('');
      }

      try {
        const isOpen = localStorage.getItem(TODAY_SUMMARY_OPEN_KEY) === '1';
        bodyEl.classList.toggle('hidden', !isOpen);
        if (chev) chev.style.transform = isOpen ? 'rotate(180deg)' : '';
      } catch (_) {}
      updateBackupReminderDot();
      if (typeof window.syncOmniTaskWidgetData === 'function') window.syncOmniTaskWidgetData();
    }

    function renderAll() {
      try { renderTodaySummaryStrip(); } catch (_) {}
      updateTopHeaderLabels();
      try { renderMonthCalendar(); } catch (e) {}
      try { if (activeView === 'year') renderYearView(); } catch (e) {}
      try { renderBirthdaysView(); } catch (e) {}
      try { renderSummaryView(); } catch (e) {}
      try { renderShiftAgenda(); } catch (e) {}
      try { renderShiftStatistics(); } catch (e) {}
      try { renderUpcomingHealthControls(); } catch (e) {}
      try { renderHealthControlStats(); } catch (e) {}
      try { renderTodayMedView(); } catch (e) {}
      try { renderAllMedsList(); } catch (e) {}
      try { renderMedicationStats(); } catch (e) {}
      try { if (typeof window.renderBabyTrackerView === 'function') window.renderBabyTrackerView(); } catch (e) {}
    }

    function formatTime(time) {
      const match = String(time || '').match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
      if (!match || timeFormat === '24') return time;
      const hour = Number(match[1]);
      const hour12 = hour % 12 || 12;
      return `${hour12}:${match[2]} ${hour < 12 ? 'AM' : 'PM'}`;
    }

    function configureNoteTimeControls(timeValue = '') {
      const hourSelect = document.getElementById('new-note-time-hour');
      const minuteSelect = document.getElementById('new-note-time-minute');
      const periodSelect = document.getElementById('new-note-time-period');
      const input = document.getElementById('new-note-time');
      if (!hourSelect || !minuteSelect || !periodSelect || !input) return;

      const hourOptions = timeFormat === '24'
        ? Array.from({length: 24}, (_, hour) => String(hour).padStart(2, '0'))
        : Array.from({length: 12}, (_, index) => String(index + 1));
      hourSelect.innerHTML = '<option value="">Hora</option>' +
        hourOptions.map(hour => `<option value="${hour}">${hour}</option>`).join('');
      minuteSelect.innerHTML = '<option value="">Min</option>' +
        Array.from({length: 60}, (_, minute) => {
          const value = String(minute).padStart(2, '0');
          return `<option value="${value}">${value}</option>`;
        }).join('');
      periodSelect.classList.toggle('hidden', timeFormat !== 'ampm');

      const match = String(timeValue || '').match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
      if (match) {
        const hour24 = Number(match[1]);
        if (timeFormat === '24') {
          hourSelect.value = String(hour24).padStart(2, '0');
        } else {
          hourSelect.value = String(hour24 % 12 || 12);
          periodSelect.value = hour24 < 12 ? 'AM' : 'PM';
        }
        minuteSelect.value = match[2];
      } else {
        hourSelect.value = '';
        minuteSelect.value = '';
        periodSelect.value = 'AM';
      }

      updateNoteTimePreview();
    }

    function updateNoteTimePreview() {
      const hourSelect = document.getElementById('new-note-time-hour');
      const minuteSelect = document.getElementById('new-note-time-minute');
      const periodSelect = document.getElementById('new-note-time-period');
      const input = document.getElementById('new-note-time');
      const preview = document.getElementById('new-note-time-preview');
      if (!hourSelect || !minuteSelect || !periodSelect || !input || !preview) return;
      const hasTime = !!hourSelect.value && !!minuteSelect.value;
      if (hasTime) {
        let hour = Number(hourSelect.value);
        if (timeFormat === 'ampm') {
          hour %= 12;
          if (periodSelect.value === 'PM') hour += 12;
        }
        input.value = `${String(hour).padStart(2, '0')}:${minuteSelect.value}`;
      } else {
        input.value = '';
      }
      preview.textContent = hasTime ? `Se mostrará como: ${formatTime(input.value)}` : '';
      preview.classList.toggle('hidden', !hasTime);
    }

    function setTimeFormat(format) {
      if (format !== '24' && format !== 'ampm') return;
      timeFormat = format;
      try {
        localStorage.setItem('cal_time_format', timeFormat);
      } catch (error) {
        console.error('No se pudo guardar el formato de hora.', error);
        showToast('No se pudo guardar', 'El formato se aplicará hasta cerrar esta página.', 'fa-triangle-exclamation', 'text-red-400');
      }

      const noteTimeInput = document.getElementById('new-note-time');
      configureNoteTimeControls(noteTimeInput ? noteTimeInput.value : '');
      renderAll();
      renderTodayMedView();
      renderMedCalendar();
      renderAllMedsList();
      renderModalNotesList();
      updateNoteTimePreview();
    }

    let notesEventsActiveSubTab = 'events';

    function setNotesEventsSubTab(subTab) {
      notesEventsActiveSubTab = subTab;
      const notesPanel = document.getElementById('notes-stats-panel');
      const eventsPanel = document.getElementById('events-list-panel');
      const notesBtn = document.getElementById('notes-subtab-btn');
      const eventsBtn = document.getElementById('tab-birthdays-btn');
      const inactiveCls = "py-2.5 px-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all text-slate-400 hover:text-slate-200 active:scale-95";

      if (eventsPanel) eventsPanel.classList.toggle('hidden', subTab !== 'events');
      if (notesPanel) notesPanel.classList.toggle('hidden', subTab !== 'notes');

      if (eventsBtn) eventsBtn.className = subTab === 'events'
        ? "py-2.5 px-2 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 shadow-amber-500/20 active:scale-95"
        : inactiveCls;
      if (notesBtn) notesBtn.className = subTab === 'notes'
        ? "py-2.5 px-2 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md bg-gradient-to-r from-teal-600 to-teal-500 text-white shadow-teal-500/20 active:scale-95"
        : inactiveCls;

      const bIconWrap = document.getElementById('summary-banner-icon-wrap');
      const bIcon = document.getElementById('summary-banner-icon');
      const bTitle = document.getElementById('summary-banner-title');
      const bSub = document.getElementById('summary-banner-sub');
      const bAddEvent = document.getElementById('summary-btn-add-event');
      const bAddNote = document.getElementById('summary-btn-add-note');
      if (subTab === 'events') {
        if (bIconWrap) bIconWrap.className = 'w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-sm';
        if (bIcon) bIcon.className = 'fa-solid fa-cake-candles text-sm';
        if (bTitle) bTitle.textContent = 'EVENTOS';
        if (bSub) bSub.textContent = 'Cumpleaños, aniversarios y fechas especiales';
        if (bAddEvent) bAddEvent.classList.remove('hidden');
        if (bAddNote) bAddNote.classList.add('hidden');
        renderBirthdaysView();
      } else {
        if (bIconWrap) bIconWrap.className = 'w-8 h-8 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0 shadow-sm';
        if (bIcon) bIcon.className = 'fa-solid fa-note-sticky text-sm';
        if (bTitle) bTitle.textContent = 'NOTAS';
        if (bSub) bSub.textContent = 'Apuntes, recordatorios y tareas por fecha';
        if (bAddEvent) bAddEvent.classList.add('hidden');
        if (bAddNote) bAddNote.classList.remove('hidden');
        renderSummaryView();
      }
    }

    // ----- Plan Premium: Modelo C Híbrido (7 días + Videos 12h/48h + Pago Único $3.990) -----
    function isMonetizationEnforced() {
      if (PREMIUM_ENFORCED) return true;
      try { return localStorage.getItem(MONETIZATION_TEST_MODE_KEY) === '1'; } catch (_) { return false; }
    }

    function isLifetimePremium() {
      try { return localStorage.getItem(PREMIUM_STORAGE_KEY) === '1'; } catch (_) { return false; }
    }

    function getTrialStartMs() {
      const now = Date.now();
      let localTs = 0;
      try { localTs = parseInt(localStorage.getItem(TRIAL_START_STORAGE_KEY) || '0', 10) || 0; } catch (_) {}
      try {
        if (!PREMIUM_ENFORCED && localStorage.getItem(MONETIZATION_TEST_MODE_KEY) === '1' && localStorage.getItem('omnitask_trial_sim_override_v1') === '1' && localTs > 1700000000000) {
          return localTs;
        }
      } catch (_) {}
      let nativeTs = 0;
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.getOrInitTrialStart === 'function') {
          nativeTs = Number(window.OmniTaskNative.getOrInitTrialStart()) || 0;
        }
      } catch (_) {}
      const candidates = [localTs, nativeTs].filter(t => t > 1700000000000 && t <= now + 86400000);
      const best = candidates.length ? Math.min(...candidates) : now;
      try { localStorage.setItem(TRIAL_START_STORAGE_KEY, String(best)); } catch (_) {}
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.syncTrialStart === 'function') {
          window.OmniTaskNative.syncTrialStart(best);
        }
      } catch (_) {}
      return best;
    }

    function getTrialRemainingMs() {
      const start = getTrialStartMs();
      return Math.max(0, (start + TRIAL_MS) - Date.now());
    }

    function getVideoUnlockUntilMs() {
      let localTs = 0;
      try { localTs = parseInt(localStorage.getItem(VIDEO_UNLOCK_STORAGE_KEY) || '0', 10) || 0; } catch (_) {}
      let nativeTs = 0;
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.getVideoUnlockUntil === 'function') {
          nativeTs = Number(window.OmniTaskNative.getVideoUnlockUntil()) || 0;
        }
      } catch (_) {}
      const best = Math.max(localTs, nativeTs);
      if (best > localTs) {
        try { localStorage.setItem(VIDEO_UNLOCK_STORAGE_KEY, String(best)); } catch (_) {}
      }
      return best;
    }

    function saveVideoUnlockUntilMs(ts) {
      const val = Math.max(0, Math.floor(Number(ts) || 0));
      try { localStorage.setItem(VIDEO_UNLOCK_STORAGE_KEY, String(val)); } catch (_) {}
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.saveVideoUnlockUntil === 'function') {
          window.OmniTaskNative.saveVideoUnlockUntil(val);
        }
      } catch (_) {}
    }

    function getVideoUnlockRemainingMs() {
      return Math.max(0, getVideoUnlockUntilMs() - Date.now());
    }

    function isPremium() {
      if (!isMonetizationEnforced()) return true;
      if (isLifetimePremium()) return true;
      if (getTrialRemainingMs() > 0) return true;
      if (getVideoUnlockRemainingMs() > 0) return true;
      return false;
    }

    function hasPaidOrTrialProAccess() {
      if (!isMonetizationEnforced()) return true;
      if (isLifetimePremium()) return true;
      if (getTrialRemainingMs() > 0) return true;
      return false;
    }

    function hasFullAccess() {
      return isPremium();
    }

    function canUseView(view) {
      return !PREMIUM_VIEWS.includes(view) || hasFullAccess();
    }

    function canUseFeature(feature) {
      if (PAID_ONLY_FEATURES.includes(feature)) return hasPaidOrTrialProAccess();
      return !PREMIUM_FEATURES[feature] || hasFullAccess();
    }

    function requirePremiumFeature(feature) {
      if (canUseFeature(feature)) return true;
      openPremiumPaywall(feature);
      return false;
    }

    function formatRemainingHours(ms) {
      if (ms <= 0) return '0h';
      const totalMins = Math.ceil(ms / 60000);
      const h = Math.floor(totalMins / 60);
      const m = totalMins % 60;
      if (h <= 0) return `${m}m`;
      return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }

    function setPremium(value) {
      try { localStorage.setItem(PREMIUM_STORAGE_KEY, value ? '1' : '0'); } catch (error) {
        console.warn('No se pudo guardar el plan.', error);
      }
      applyPlanLocks();
      if (!canUseView(activeView)) switchView('month');
      try { if (typeof syncHolidayUIControls === 'function') syncHolidayUIControls(); renderAll(); } catch (error) {}
    }

    // Candado anti-reinicio de los 7 días: sincroniza fecha original con hash SHA-256 anónimo en Firebase
    async function syncAntiReinstallTrialLock() {
      try {
        const localStart = getTrialStartMs();
        let deviceHash = '';
        if (window.OmniTaskNative && typeof window.OmniTaskNative.getDeviceTrialHash === 'function') {
          deviceHash = String(window.OmniTaskNative.getDeviceTrialHash() || '').trim();
        }
        if (!deviceHash || deviceHash.length < 16) return;
        const rawTrialUrl = `${OMNITASK_TRIAL_FIREBASE_URL}/trial_devices/${encodeURIComponent(deviceHash)}.json`;
        const url = typeof window.otFirebaseAuthedUrl === 'function' ? await window.otFirebaseAuthedUrl(rawTrialUrl) : rawTrialUrl;
        const resp = await fetch(url, { method: 'GET' });
        if (!resp.ok) return;
        const remote = await resp.json();
        const remoteTs = remote && typeof remote.firstSeenMs === 'number' ? remote.firstSeenMs : 0;
        if (remoteTs > 1700000000000 && remoteTs < localStart) {
          try { localStorage.setItem(TRIAL_START_STORAGE_KEY, String(remoteTs)); } catch (_) {}
          try {
            if (window.OmniTaskNative && typeof window.OmniTaskNative.syncTrialStart === 'function') {
              window.OmniTaskNative.syncTrialStart(remoteTs);
            }
          } catch (_) {}
          applyPlanLocks();
        } else if (!remoteTs) {
          await fetch(url, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ firstSeenMs: localStart, v: OMNITASK_APP_VERSION })
          });
        }
      } catch (_) {
        // Sin conexión o Firebase no disponible: mantiene el valor local y SharedPreferences
      }
    }

    function updatePlanStatusUI() {
      const enforced = isMonetizationEnforced();
      const lifetime = isLifetimePremium();
      const trialMs = getTrialRemainingMs();
      const videoMs = getVideoUnlockRemainingMs();
      const videoHoursExact = videoMs / 3600000;
      const pct = Math.min(100, Math.round((videoHoursExact / VIDEO_MAX_CAP_HOURS) * 100));

      // 1. Píldora superior discreta
      const pill = document.getElementById('plan-status-pill');
      const pillText = document.getElementById('plan-status-pill-text');
      if (pill && pillText) {
        if (!enforced || lifetime) {
          pill.classList.add('hidden');
          pill.classList.remove('flex');
        } else {
          pill.classList.remove('hidden');
          pill.classList.add('flex');
          if (videoMs > 0) {
            pillText.textContent = `⏱️ ${formatRemainingHours(videoMs)} +2h`;
            pill.className = 'flex bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 px-2 py-1 rounded-md font-extrabold text-[10px] transition-all items-center gap-1 active:scale-95';
          } else if (trialMs > 0) {
            const daysLeft = Math.max(1, Math.ceil(trialMs / 86400000));
            pillText.textContent = `🎁 ${daysLeft}d gratis`;
            pill.className = 'flex bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 px-2 py-1 rounded-md font-extrabold text-[10px] transition-all items-center gap-1 active:scale-95';
          } else {
            pillText.textContent = '🔒 Plan Gratis';
            pill.className = 'flex bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 px-2 py-1 rounded-md font-extrabold text-[10px] transition-all items-center gap-1 active:scale-95';
          }
        }
      }

      // 1B. Aviso amigable Día 6 (últimas 36h de la prueba gratis)
      const day6Banner = document.getElementById('trial-day6-banner');
      if (day6Banner) {
        let dismissed = false;
        try { dismissed = localStorage.getItem('omnitask_day6_banner_dismissed') === '1'; } catch (_) {}
        const showDay6 = enforced && !lifetime && trialMs > 0 && trialMs <= (36 * 3600000) && !dismissed;
        day6Banner.classList.toggle('hidden', !showDay6);
        day6Banner.classList.toggle('flex', showDay6);
      }

      // 2. Tarjeta "Mi Plan" en Ajustes
      const badge = document.getElementById('settings-plan-badge');
      const desc = document.getElementById('settings-plan-desc');
      const barWrap = document.getElementById('settings-video-bar-wrap');
      const barLbl = document.getElementById('settings-video-hours-label');
      const barFill = document.getElementById('settings-video-progress');
      const buyBtn = document.getElementById('settings-buy-premium-btn');
      const vidBtn = document.getElementById('settings-watch-video-btn');
      if (badge && desc) {
        if (!enforced) {
          badge.textContent = 'Acceso libre (Beta)';
          badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
          desc.textContent = 'Todas las funciones están desbloqueadas durante la etapa de prueba cerrada.';
          if (barWrap) barWrap.classList.add('hidden');
          if (buyBtn) buyBtn.classList.add('hidden');
          if (vidBtn) vidBtn.classList.add('hidden');
        } else if (lifetime) {
          badge.textContent = '⭐ Premium Vitalicio';
          badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40';
          desc.textContent = 'Tienes OmniTask Premium de por vida, sin anuncios y con todos los módulos activos.';
          if (barWrap) barWrap.classList.add('hidden');
          if (buyBtn) buyBtn.classList.add('hidden');
          if (vidBtn) vidBtn.classList.add('hidden');
        } else {
          if (buyBtn) buyBtn.classList.remove('hidden');
          if (vidBtn) {
            vidBtn.classList.remove('hidden');
            const atCap = videoMs >= (VIDEO_MAX_CAP_HOURS * 3600000 - 600000);
            vidBtn.disabled = atCap;
            vidBtn.textContent = atCap
              ? '✅ Tope máximo alcanzado (12h acumuladas)'
              : '🎬 Ver 1 video (+2h gratis · máx. 12h)';
          }
          if (barWrap) barWrap.classList.remove('hidden');
          if (barLbl) barLbl.textContent = `${formatRemainingHours(videoMs)} / ${VIDEO_MAX_CAP_HOURS}h`;
          if (barFill) barFill.style.width = `${pct}%`;

          if (videoMs > 0) {
            badge.textContent = `⏱️ ${formatRemainingHours(videoMs)} activos`;
            badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40';
            desc.textContent = 'Acceso completo desbloqueado por videos. Puedes acumular hasta 12 horas o pasar a Premium vitalicio.';
          } else if (trialMs > 0) {
            const daysLeft = Math.max(1, Math.ceil(trialMs / 86400000));
            badge.textContent = `🎁 Prueba: ${daysLeft}d`;
            badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
            desc.textContent = `Te quedan ${daysLeft} día(s) de prueba gratis con todo desbloqueado. Luego puedes seguir viendo videos (+2h) o pagar ${PREMIUM_PRICE_LABEL} una sola vez.`;
          } else {
            badge.textContent = '🔒 Plan Gratis';
            badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/40';
            desc.textContent = `Tu prueba de 7 días finalizó. Calendario y Eventos y Notas siguen gratis siempre; desbloquea todo con 1 video (+2h) o pago único de ${PREMIUM_PRICE_LABEL}.`;
          }
        }
      }

      // 3. Panel de prueba secreto (si está visible)
      const testToggle = document.getElementById('monetization-test-toggle');
      if (testToggle) testToggle.checked = isMonetizationEnforced();
      const dbg = document.getElementById('monetization-test-debug');
      if (dbg) {
        const dLeft = (trialMs / 86400000).toFixed(1);
        dbg.textContent = `Modo: ${enforced ? 'ACTIVO' : 'OFF'} | Premium: ${lifetime ? 'SÍ' : 'NO'} | Prueba: ${dLeft}d | Video: ${formatRemainingHours(videoMs)}`;
      }
    }

    function applyPlanLocks() {
      const locked = !hasFullAccess();
      PREMIUM_VIEWS.forEach(view => {
        const btn = document.getElementById(`tab-${view}-btn`);
        if (!btn) return;
        const old = btn.querySelector('.plan-lock-badge');
        if (old) old.remove();
        if (locked) {
          const badge = document.createElement('span');
          badge.className = 'plan-lock-badge absolute top-1 right-1 text-[9px] leading-none text-amber-300';
          badge.setAttribute('aria-hidden', 'true');
          badge.textContent = '🔒';
          btn.appendChild(badge);
          btn.setAttribute('aria-label', `${PREMIUM_VIEW_NAMES[view]} (Desbloquear)`);
        } else {
          btn.removeAttribute('aria-label');
        }
      });
      document.querySelectorAll('[data-premium-feature]').forEach(el => {
        const feature = el.getAttribute('data-premium-feature');
        const old = el.querySelector('.plan-feature-lock');
        if (old) old.remove();
        if (!canUseFeature(feature)) {
          const lock = document.createElement('span');
          lock.className = 'plan-feature-lock ml-1 text-[10px] leading-none text-amber-300';
          lock.setAttribute('aria-hidden', 'true');
          lock.textContent = '🔒';
          el.appendChild(lock);
        }
      });
      if (typeof tabVisibility === 'object' && tabVisibility) {
        Object.keys(tabVisibility).forEach(key => {
          const vis = isTabVisible(key);
          const button = document.getElementById(`tab-${key}-btn`);
          if (button) button.style.display = vis ? '' : 'none';
          const toggle = document.getElementById(`tab-visible-${key}`);
          if (toggle) toggle.checked = vis;
          const dayButton = document.getElementById(`day-add-${key}-btn`);
          if (dayButton) dayButton.style.display = vis ? '' : 'none';
        });
      }
      updatePlanStatusUI();
    }

    function clearPaywallTeaserBlur() {
      if (_paywallTeaserView) {
        const el = document.getElementById(`view-${_paywallTeaserView}`);
        if (el) el.classList.remove('omnitask-paywall-blur');
        _paywallTeaserView = null;
      }
    }

    function requirePremium(view) {
      if (canUseView(view)) return true;
      openPremiumPaywall(view);
      return false;
    }

    function openViewOrPaywall(view) {
      if (canUseView(view)) {
        switchView(view, true);
        return;
      }
      // Mostrar vista previa difuminada detrás de la tarjeta de desbloqueo
      _paywallPendingView = view;
      const _careBarOv = document.getElementById('care-subtabs-bar');
      if (_careBarOv) _careBarOv.classList.add('hidden');
      const _mfBarOv = document.getElementById('mf-subtabs-bar');
      if (_mfBarOv) _mfBarOv.classList.add('hidden');
      ['view-month', 'view-year', 'view-summary', 'view-turns', 'view-meds', 'view-baby', 'view-vehicles', 'view-bills', 'view-pets'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.classList.add('hidden');
          el.classList.remove('omnitask-paywall-blur');
        }
      });
      const teaserEl = document.getElementById(`view-${view}`);
      if (teaserEl) {
        teaserEl.classList.remove('hidden');
        teaserEl.classList.add('omnitask-paywall-blur');
        _paywallTeaserView = view;
      }
      openPremiumPaywall(view);
    }

    // Al entrar a otra pestaña principal, sus sub-menús vuelven al primero de la fila
    function resetViewSubTabs(view) {
      try {
        if (view === 'summary') {
          notesEventsActiveSubTab = 'events';
          birthdayFilterTab = 'upcoming';
          if (document.getElementById('bday-tab-upcoming')) setBirthdayFilterTab('upcoming');
        } else if (view === 'turns') {
          const now = new Date();
          turnsStatsDate = createLocalDate(now.getFullYear(), now.getMonth(), 1);
          setTurnsSubTab('upcoming');
          setTurnsStatsMode('month');
          ['view-turns', 'turns-upcoming-panel', 'turns-list-container', 'turns-stats-panel'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.scrollTop = 0; el.scrollLeft = 0; }
          });
        } else if (view === 'meds') {
          const now = new Date();
          healthControlStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
          medStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
          activeHealthControlSubTab = 'hoy';
          activeMedicationSubTab = 'today';
          if (typeof setHealthControlStatsMode === 'function') setHealthControlStatsMode('month');
          if (typeof setMedicationStatsMode === 'function') setMedicationStatsMode('month');
          switchMedRegistration('control');
          ['view-meds', 'medSubViewHoy', 'medSubViewStats', 'medSubViewMeds', 'allMedsList', 'medicationViewToday', 'medicationViewStats'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.scrollTop = 0; el.scrollLeft = 0; }
          });
        } else if (view === 'baby') {
          if (typeof window.resetBtAllToFirst === 'function') window.resetBtAllToFirst();
        }
      } catch (error) {
        console.error('No se pudieron reiniciar los sub-menús de', view, error);
      }
    }

    function openPremiumPaywall(view) {
      const modal = document.getElementById('premiumPaywallModal');
      if (!modal) return;
      const name = PREMIUM_VIEW_NAMES[view] || PREMIUM_FEATURES[view] || 'OmniTask Premium';
      const title = document.getElementById('premiumPaywallFeature');
      const desc = document.getElementById('premiumPaywallDesc');
      const testBadge = document.getElementById('paywall-test-badge');
      const vidHoursText = document.getElementById('paywall-video-hours-text');
      const vidBar = document.getElementById('paywall-video-progress-bar');
      const vidBtn = document.getElementById('paywallWatchVideoBtn');
      const trialInfo = document.getElementById('paywall-trial-info');

      if (title) {
        title.textContent = view === 'plan'
          ? 'Tu Plan OmniTask'
          : `Desbloquea ${name}`;
      }
      const isPaidOnly = PAID_ONLY_FEATURES.includes(view);
      const vidBox = document.getElementById('paywall-video-progress-box');
      if (vidBox) vidBox.classList.toggle('hidden', isPaidOnly);
      if (vidBtn) vidBtn.classList.toggle('hidden', isPaidOnly);
      if (desc) {
        if (view === 'pdf') {
          desc.innerHTML = 'Los <strong>Reportes PDF con gráficos</strong> son exclusivos del <strong>Pago Único ($4.990)</strong> (también disponibles en tu prueba de 7 días). Incluye perfiles ilimitados, Sync en la Nube y cero anuncios para siempre.';
        } else if (view === 'cloud_sync') {
          desc.innerHTML = 'La <strong>Sincronización Familiar en la Nube</strong> (Turnos y Bebé en tiempo real) es exclusiva del <strong>Pago Único ($4.990)</strong>. Paga una sola vez y compártelo sin límites.';
        } else if (view === 'multi_vehicle' || view === 'multi_pet' || view === 'multi_baby' || view === 'multi_patient' || view === 'multi_turns') {
          const itemLbl = view === 'multi_vehicle' ? 'vehículos' : (view === 'multi_pet' ? 'mascotas' : (view === 'multi_patient' ? 'pacientes' : (view === 'multi_turns' ? 'perfiles de turnos' : 'bebés')));
          desc.innerHTML = `Con videos puedes gestionar <strong>1 perfil</strong>. Para agregar <strong>${itemLbl} ilimitados</strong> (además de Reportes PDF, Sync en la Nube y cero anuncios) desbloquea el <strong>Pago Único ($4.990)</strong>.`;
        } else if (view === 'tabs') {
          desc.innerHTML = 'Ocultar o mostrar pestañas es parte de <strong>OmniTask Premium</strong>. Desbloquéalo temporalmente con 1 video (+2h) o para siempre con el pago único ($4.990).';
        } else {
          desc.innerHTML = 'Con <strong>1 video (+2h)</strong> accedes a Turnos, Finanzas, Salud y hasta <strong>1 vehículo, 1 mascota y 1 bebé</strong>. Con <strong>Pago Único ($4.990)</strong> tienes perfiles ilimitados, <strong>Reportes PDF</strong>, <strong>Sync en la Nube</strong> y cero videos para siempre.';
        }
      }
      if (testBadge) {
        const isTest = !PREMIUM_ENFORCED && isMonetizationEnforced();
        testBadge.classList.toggle('hidden', !isTest);
      }
      const videoMs = getVideoUnlockRemainingMs();
      const trialMs = getTrialRemainingMs();
      const pct = Math.min(100, Math.round(((videoMs / 3600000) / VIDEO_MAX_CAP_HOURS) * 100));
      if (vidHoursText) vidHoursText.textContent = `${formatRemainingHours(videoMs)} / ${VIDEO_MAX_CAP_HOURS}h`;
      if (vidBar) vidBar.style.width = `${pct}%`;
      if (trialInfo) {
        if (trialMs > 0) {
          const dLeft = Math.max(1, Math.ceil(trialMs / 86400000));
          trialInfo.textContent = `Aún tienes ${dLeft} día(s) de prueba gratis. También puedes sumar +2h por video (máx. 12h).`;
        } else {
          trialInfo.textContent = 'Cada video corto suma +2 horas de acceso completo (acumulable hasta 12h).';
        }
      }
      if (vidBtn) {
        const atCap = videoMs >= (VIDEO_MAX_CAP_HOURS * 3600000 - 600000);
        vidBtn.disabled = atCap;
        vidBtn.innerHTML = atCap
          ? '<span>✅ Tope máximo alcanzado (12h)</span>'
          : '<span>🎬 Ver 1 video (+2 horas gratis)</span>';
      }

      modal.classList.remove('hidden');
      modal.classList.add('flex');
      const closeBtn = document.getElementById('premiumPaywallCloseBtn');
      if (closeBtn) closeBtn.focus();
    }

    function closePremiumPaywall(keepCurrentView) {
      const modal = document.getElementById('premiumPaywallModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
      const hadTeaser = !!_paywallTeaserView;
      clearPaywallTeaserBlur();
      if (!keepCurrentView && hadTeaser && !hasFullAccess()) {
        switchView(activeView && canUseView(activeView) ? activeView : 'month');
      }
    }

    function grantRewardedVideoHours(hours) {
      const addMs = (Number(hours) || VIDEO_REWARD_HOURS) * 3600000;
      const now = Date.now();
      const current = Math.max(now, getVideoUnlockUntilMs());
      const cap = now + (VIDEO_MAX_CAP_HOURS * 3600000);
      const nextUntil = Math.min(cap, current + addMs);
      saveVideoUnlockUntilMs(nextUntil);
      applyPlanLocks();
      const targetView = _paywallPendingView;
      _paywallPendingView = null;
      closePremiumPaywall(true);
      if (targetView && PREMIUM_VIEWS.includes(targetView)) {
        switchView(targetView, true);
      }
      showToast('¡+2 horas desbloqueadas!', `Tienes ${formatRemainingHours(nextUntil - now)} de acceso completo acumulados (máx. 12h).`, 'fa-circle-check', 'text-emerald-400');
    }

    window.onOmniTaskRewardedAdResult = function(result) {
      if (!result || typeof result !== 'object') return;
      if (result.ok) {
        grantRewardedVideoHours(result.rewardHours || VIDEO_REWARD_HOURS);
      } else if (result.cancelled) {
        showToast('Video incompleto', 'Debes ver el video completo para recibir las +2 horas gratis.', 'fa-circle-info', 'text-slate-300');
      } else {
        showToast('Video no disponible', result.error || 'No se pudo cargar el anuncio de prueba. Revisa tu conexión.', 'fa-triangle-exclamation', 'text-amber-400');
      }
    };

    async function startRewardedVideoUnlock() {
      const remaining = getVideoUnlockRemainingMs();
      if (remaining >= (VIDEO_MAX_CAP_HOURS * 3600000 - 600000)) {
        showToast('Tope de 12h alcanzado', 'Ya tienes el máximo de 12 horas acumuladas.', 'fa-circle-info', 'text-cyan-300');
        return;
      }
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.showRewardedAd === 'function') {
          showToast('Cargando video...', 'Preparando anuncio de prueba AdMob (+2h).', 'fa-circle-info', 'text-cyan-300');
          window.OmniTaskNative.showRewardedAd();
          return;
        }
        // En navegador web/PWA en modo prueba: simulación rápida de 2 segundos
        if (isMonetizationEnforced()) {
          showToast('🧪 Video de prueba (Web)', 'Simulando anuncio premiado de 2 segundos...', 'fa-circle-info', 'text-indigo-300');
          setTimeout(() => {
            window.onOmniTaskRewardedAdResult({ ok: true, rewardHours: VIDEO_REWARD_HOURS, source: 'web_sim' });
          }, 2000);
          return;
        }
      } catch (err) {
        showToast('Error al cargar video', String((err && err.message) || err || ''), 'fa-triangle-exclamation', 'text-amber-400');
      }
    }

    window.onOmniTaskBillingResult = function(result) {
      if (!result || typeof result !== 'object') return;
      if (result.ok && result.isPremium) {
        setPremium(true);
        const targetView = _paywallPendingView;
        _paywallPendingView = null;
        closePremiumPaywall(true);
        if (targetView && PREMIUM_VIEWS.includes(targetView)) {
          switchView(targetView, true);
        }
        showToast('¡OmniTask Premium Activado!', 'Tienes acceso de por vida a Turnos, Salud, Bebé y Vehículos ilimitados sin anuncios.', 'fa-circle-check', 'text-emerald-400');
      } else if (result.cancelled) {
        showToast('Compra cancelada', 'No se realizó ningún cobro.', 'fa-circle-info', 'text-slate-300');
      } else {
        showToast('Google Play Billing', result.error || 'No se pudo completar la compra. Verifica que el producto exista en Play Console y tu cuenta sea tester de licencia.', 'fa-triangle-exclamation', 'text-amber-400');
      }
    };

    async function syncGooglePlayEntitlementOnBoot() {
      syncAntiReinstallTrialLock();
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.checkPremiumStatus === 'function') {
          window.OmniTaskNative.checkPremiumStatus(PLAY_BILLING_PRODUCT_ID);
          return;
        }
        const capPurchases = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Purchases;
        if (capPurchases && typeof capPurchases.getCustomerInfo === 'function') {
          const info = await capPurchases.getCustomerInfo();
          const entitlements = (info && info.customerInfo && info.customerInfo.entitlements && info.customerInfo.entitlements.active) || {};
          if (Object.keys(entitlements).length > 0) setPremium(true);
        }
      } catch (err) {
        console.warn('No se pudo consultar el estado de Google Play Billing:', err);
      }
    }

    async function startPremiumPurchase() {
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.purchasePremium === 'function') {
          showToast('Conectando con Google Play...', `Cargando producto ${PLAY_BILLING_PRODUCT_ID} (${PREMIUM_PRICE_LABEL}).`, 'fa-circle-info', 'text-amber-300');
          window.OmniTaskNative.purchasePremium(PLAY_BILLING_PRODUCT_ID);
          return;
        }
        showToast('Disponible en Android (Play Store)', `En el APK Android se abrirá Google Play Billing (${PREMIUM_PRICE_LABEL} pago único). En navegador usa el panel de prueba en Ajustes.`, 'fa-circle-info', 'text-amber-400');
      } catch (err) {
        const msg = String((err && err.message) || err || '');
        if (/cancel/i.test(msg)) {
          window.onOmniTaskBillingResult({ ok: false, cancelled: true });
        } else {
          window.onOmniTaskBillingResult({ ok: false, error: msg });
        }
      }
    }

    async function restorePremiumPurchases() {
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.restorePurchases === 'function') {
          showToast('Verificando compras...', 'Consultando Google Play...', 'fa-arrows-rotate', 'text-sky-300');
          window.OmniTaskNative.restorePurchases(PLAY_BILLING_PRODUCT_ID);
          return;
        }
        showToast('Restaurar compra', 'La restauración automática funciona en la app instalada desde Google Play.', 'fa-circle-info', 'text-slate-300');
      } catch (err) {
        showToast('Error al restaurar', String((err && err.message) || err || ''), 'fa-triangle-exclamation', 'text-amber-400');
      }
    }

    // ----- Panel secreto de prueba de monetización (5 toques en la versión) -----
    function handleVersionSecretTap() {
      _versionTapCount++;
      clearTimeout(_versionTapTimer);
      _versionTapTimer = setTimeout(() => { _versionTapCount = 0; }, 2500);
      if (_versionTapCount >= 5) {
        _versionTapCount = 0;
        const panel = document.getElementById('monetization-test-panel');
        if (panel) {
          panel.classList.remove('hidden');
          panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          updatePlanStatusUI();
          showToast('🧪 Modo prueba desbloqueado', 'Puedes activar el bloqueo y simular los estados aquí.', 'fa-circle-check', 'text-indigo-300');
        }
      }
    }

    function setMonetizationTestMode(enabled) {
      try { localStorage.setItem(MONETIZATION_TEST_MODE_KEY, enabled ? '1' : '0'); } catch (_) {}
      applyPlanLocks();
      if (!enabled) {
        try { localStorage.removeItem('omnitask_trial_sim_override_v1'); } catch (_) {}
        clearPaywallTeaserBlur();
      } else if (!canUseView(activeView)) {
        switchView('month');
      }
      showToast(
        enabled ? '🧪 Modo Prueba ACTIVADO' : 'Modo Prueba desactivado',
        enabled ? 'Ahora ves la experiencia real del Modelo C Híbrido solo en este teléfono.' : 'App de vuelta en acceso libre.',
        'fa-circle-info',
        enabled ? 'text-indigo-300' : 'text-slate-300'
      );
    }

    function simMonetizationState(action) {
      if (!isMonetizationEnforced()) {
        try { localStorage.setItem(MONETIZATION_TEST_MODE_KEY, '1'); } catch (_) {}
      }
      if (action === 'trial7') {
        const now = Date.now();
        try { localStorage.setItem('omnitask_trial_sim_override_v1', '1'); } catch (_) {}
        try { localStorage.setItem(TRIAL_START_STORAGE_KEY, String(now)); } catch (_) {}
        try { localStorage.setItem(PREMIUM_STORAGE_KEY, '0'); } catch (_) {}
        saveVideoUnlockUntilMs(0);
        showToast('🧪 Simulación: Prueba 7 días', 'Reloj reiniciado a 7 días gratis.', 'fa-circle-check', 'text-emerald-400');
      } else if (action === 'expired') {
        const expiredStart = Date.now() - (TRIAL_MS + 3600000);
        try { localStorage.setItem('omnitask_trial_sim_override_v1', '1'); } catch (_) {}
        try { localStorage.setItem(TRIAL_START_STORAGE_KEY, String(expiredStart)); } catch (_) {}
        try { localStorage.setItem(PREMIUM_STORAGE_KEY, '0'); } catch (_) {}
        saveVideoUnlockUntilMs(0);
        showToast('🧪 Simulación: Prueba vencida', 'Turnos, Salud, Bebé y +1 vehículo bloqueados.', 'fa-lock', 'text-rose-300');
      } else if (action === 'add12h') {
        grantRewardedVideoHours(VIDEO_REWARD_HOURS);
        return;
      } else if (action === 'clearVideo') {
        saveVideoUnlockUntilMs(0);
        showToast('🧪 Horas de video limpiadas', 'Horas acumuladas en 0h.', 'fa-circle-info', 'text-slate-300');
      } else if (action === 'premiumOn') {
        if (typeof tabVisibility === 'object' && tabVisibility) {
          Object.keys(tabVisibility).forEach(k => { tabVisibility[k] = true; });
          try { localStorage.setItem(TAB_VISIBILITY_KEY, JSON.stringify(tabVisibility)); } catch (_) {}
        }
        setPremium(true);
        showToast('🧪 Simulación: Premium ON', 'Acceso vitalicio sin anuncios activo.', 'fa-star', 'text-amber-300');
        return;
      } else if (action === 'day6') {
        const day6Start = Date.now() - (TRIAL_MS - 20 * 3600000);
        try { localStorage.setItem('omnitask_trial_sim_override_v1', '1'); } catch (_) {}
        try { localStorage.setItem(TRIAL_START_STORAGE_KEY, String(day6Start)); } catch (_) {}
        try { localStorage.setItem(PREMIUM_STORAGE_KEY, '0'); } catch (_) {}
        try { localStorage.removeItem('omnitask_day6_banner_dismissed'); } catch (_) {}
        saveVideoUnlockUntilMs(0);
        showToast('🧪 Simulación: Día 6', 'Verás el aviso amigable de último día gratis.', 'fa-circle-info', 'text-amber-300');
      } else if (action === 'premiumOff') {
        setPremium(false);
        showToast('🧪 Simulación: Premium OFF', 'Volviste al estado normal de prueba/videos.', 'fa-circle-info', 'text-slate-300');
        return;
      }
      applyPlanLocks();
      if (!canUseView(activeView)) switchView('month');
    }

    function dismissDay6Banner() {
      try { localStorage.setItem('omnitask_day6_banner_dismissed', '1'); } catch (_) {}
      const el = document.getElementById('trial-day6-banner');
      if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
    }

    function openWelcomeOnboarding(force) {
      if (!force) {
        try { if (localStorage.getItem('omnitask_welcome_seen_v1') === '1') return; } catch (_) {}
      }
      const modal = document.getElementById('welcome-onboarding-modal');
      if (!modal) return;
      const noteEl = document.getElementById('welcome-onboarding-trial-note');
      if (noteEl) {
        noteEl.textContent = isMonetizationEnforced()
          ? '🎁 Acaban de comenzar tus 7 días de prueba gratis con todos los módulos desbloqueados y sin anuncios.'
          : '🎁 Tienes todos los módulos activos para probar la app a tu ritmo. Tus datos se guardan directo en tu teléfono.';
      }
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeWelcomeOnboarding() {
      try { localStorage.setItem('omnitask_welcome_seen_v1', '1'); } catch (_) {}
      const modal = document.getElementById('welcome-onboarding-modal');
      if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
    }

    setTimeout(() => {
      try { openWelcomeOnboarding(false); } catch (_) {}
    }, 550);

    setInterval(() => {
      if (isMonetizationEnforced()) {
        applyPlanLocks();
      }
    }, 60000);

    function switchView(view, resetSubTabs) {
      if (!canUseView(view)) view = 'month';
      const isViewChange = view !== activeView;
      if (resetSubTabs === true && isViewChange) resetViewSubTabs(view);
      if (isViewChange && typeof window !== 'undefined') {
        try { window.scrollTo(0, 0); const _m = document.querySelector('#omnitask-app-shell > main'); if (_m) _m.scrollTop = 0; } catch (_) {}
      }
      if (view === 'bills') {
        view = 'vehicles';
        window._pendingMaintFinanceSubTab = 'bills';
      }
      if (view === 'birthdays') {
        view = 'summary';
        notesEventsActiveSubTab = 'events';
      } else if (view === 'summary') {
        if (!notesEventsActiveSubTab) notesEventsActiveSubTab = 'events';
      }

      activeView = view;
      ['view-month', 'view-year', 'view-summary', 'view-turns', 'view-meds', 'view-baby', 'view-vehicles', 'view-bills', 'view-pets'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });

      ['tab-calendar', 'tab-summary', 'tab-turns', 'tab-meds', 'tab-baby', 'tab-vehicles', 'tab-bills', 'tab-pets'].forEach(prefix => {
        const ind = document.getElementById(`${prefix}-indicator`);
        const btn = document.getElementById(`${prefix}-btn`);
        if (ind) ind.className = "absolute bottom-0 left-0 right-0 h-1 bg-transparent";
        if (btn) btn.setAttribute('aria-selected', 'false');
        if (btn && btn.parentElement && btn.parentElement.id === 'top-tab-header') {
          btn.className = "flex-1 min-w-0 flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 pt-2 pb-2.5 md:py-3.5 px-0.5 relative font-semibold transition-all hover:bg-slate-800/40 focus:outline-none active:bg-slate-800/60 text-slate-300";
        }
      });

      let activeColorClass = view === 'month' || view === 'year' ? 'text-indigo-300' : (view === 'summary' ? 'text-amber-400' : 'text-teal-400');
      let activeBgClass = view === 'month' || view === 'year' ? 'bg-indigo-400' : (view === 'summary' ? 'bg-amber-400' : 'bg-teal-400');
      if (view === 'turns') {
        activeColorClass = 'text-purple-300';
        activeBgClass = 'bg-purple-400';
      } else if (view === 'meds') {
        activeColorClass = 'text-blue-400';
        activeBgClass = 'bg-blue-400';
      } else if (view === 'baby') {
        activeColorClass = 'text-sky-400';
        activeBgClass = 'bg-sky-400';
      } else if (view === 'vehicles') {
        activeColorClass = 'text-cyan-400';
        activeBgClass = 'bg-cyan-400';
      } else if (view === 'bills') {
        activeColorClass = 'text-emerald-400';
        activeBgClass = 'bg-emerald-400';
      } else if (view === 'pets') {
        activeColorClass = 'ot-text-orange';
        activeBgClass = 'bg-orange-400';
      }

      const activeViewEl = document.getElementById(`view-${view}`);
      if (activeViewEl) {
        activeViewEl.classList.remove('hidden');
        if (view === 'month' || view === 'year') {
          activeViewEl.classList.remove('calendar-view-enter');
          void activeViewEl.offsetWidth;
          activeViewEl.classList.add('calendar-view-enter');
        } else if (view === 'summary') {
          setNotesEventsSubTab(notesEventsActiveSubTab);
        } else if (view === 'vehicles') {
          const targetSub = window._pendingMaintFinanceSubTab || (resetSubTabs === true ? 'vehicles' : (window._activeMaintFinanceSubTab || 'vehicles'));
          window._pendingMaintFinanceSubTab = null;
          if (typeof setMaintFinanceSubTab === 'function') setMaintFinanceSubTab(targetSub);
          else if (typeof renderVehiclesView === 'function') renderVehiclesView();
        } else if (view === 'pets') {
          if (typeof renderPetsView === 'function') renderPetsView();
        }
      }

      const isCareView = (view === 'meds' || view === 'baby' || view === 'pets');
      const isMfView = (view === 'turns' || view === 'vehicles' || view === 'bills');
      const careBarEl = document.getElementById('care-subtabs-bar');
      if (careBarEl) careBarEl.classList.toggle('hidden', !isCareView);
      if (isCareView && typeof updateCareSubTabUI === 'function') updateCareSubTabUI(view);
      const mfBarEl = document.getElementById('mf-subtabs-bar');
      if (mfBarEl) mfBarEl.classList.toggle('hidden', !isMfView);
      if (isMfView && typeof updateMaintFinanceSubTabUI === 'function') {
        const mfKey = view === 'turns' ? 'turns' : (window._activeMaintFinanceSubTab === 'bills' ? 'bills' : 'vehicles');
        updateMaintFinanceSubTabUI(mfKey);
      }
      const tabView = (view === 'month' || view === 'year') ? 'calendar' : (isCareView ? 'meds' : (isMfView ? 'vehicles' : view));
      const activeIndEl = document.getElementById(`tab-${tabView}-indicator`);
      if (activeIndEl) activeIndEl.className = `absolute bottom-0 left-0 right-0 h-1 ${activeBgClass}`;
      const _scrollBtnEl = document.getElementById(`tab-${tabView}-btn`);
      if (_scrollBtnEl && typeof _scrollBtnEl.scrollIntoView === 'function') {
        try { _scrollBtnEl.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); } catch (_) {}
      }

      const activeBtnEl = document.getElementById(`tab-${tabView}-btn`);
      if (activeBtnEl) {
        activeBtnEl.classList.add(activeColorClass);
        activeBtnEl.setAttribute('aria-selected', 'true');
      }

      renderAll();
    }

    function toggleCalendarView() {
      if (activeView === 'month') switchView('year');
      else if (activeView === 'year') switchView('month');
      else openCurrentCalendarView();
    }

    function openCurrentCalendarView() {
      currentDate = new Date();
      selectedDate = new Date();
      switchView('month');
    }

    function openYearPicker() {
      const modal = document.getElementById('year-picker-modal');
      const input = document.getElementById('year-picker-input');
      if (input.options.length === 0) {
        const options = document.createDocumentFragment();
        for (let year = 1920; year <= 2100; year++) {
          const option = document.createElement('option');
          option.value = String(year);
          option.textContent = String(year);
          options.appendChild(option);
        }
        input.appendChild(options);
      }
      input.value = currentDate.getFullYear();
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      input.focus();
    }

    function closeYearPicker() {
      const modal = document.getElementById('year-picker-modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function applyYearSelection(event) {
      event.preventDefault();
      const input = document.getElementById('year-picker-input');
      if (!input.reportValidity()) return;

      const year = Number(input.value);
      if (!Number.isInteger(year) || year < 100 || year > 9999) {
        showToast('Año no válido', 'Selecciona un año entre 100 y 9999.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      currentDate = createLocalDate(year, currentDate.getMonth(), 1);
      selectedDate = createLocalDate(year, currentDate.getMonth(), 1);
      closeYearPicker();
      if (activeView === 'year') renderAll();
      else switchView('year');
    }

    function refreshPrimaryCalendarMarkers() {
      if (activeView === 'month') renderMonthCalendar();
      else if (activeView === 'year') renderYearView();
    }

    // LÓGICA MEDICAMENTOS (MiMedicina)
    let currentHealthPresetDate = null;
    function openHealthRegistrationChooser(presetDateKey = null) {
      currentHealthPresetDate = presetDateKey;
      const chooser = document.getElementById('healthRegistrationChooser');
      if (!chooser) return;
      chooser.classList.remove('hidden');
      chooser.classList.add('flex');
    }

    function openHealthRegistrationChooserFromDay() {
      if (typeof requirePremium === 'function' && !requirePremium('meds')) return;
      if (typeof window.hasCreatedHealthProfile === 'function' && !window.hasCreatedHealthProfile()) {
        closeDayDetailModal();
        if (typeof showToast === 'function') showToast('Crea tu perfil primero', 'Configura tu perfil de Salud antes de agregar registros.', 'fa-circle-info', 'text-sky-300');
        if (typeof openPatientProfileModal === 'function') openPatientProfileModal(true);
        return;
      }
      if (!requirePremium('meds')) return;
      const selectedDateKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      openHealthRegistrationChooser(selectedDateKey);
    }

    function closeHealthRegistrationChooser() {
      const chooser = document.getElementById('healthRegistrationChooser');
      if (!chooser) return;
      chooser.classList.add('hidden');
      chooser.classList.remove('flex');
      currentHealthPresetDate = null;
    }

    function openMedicationRegistration(presetDateKey = null) {
      closeHealthRegistrationChooser();
      switchMedRegistration('meds');
      openMedModal(null, presetDateKey);
    }



    function openBabyRegistrationChooserFromDay() {
      if (!requirePremium('baby')) return;
      const bt = getBabyTrackerDataSafe();
      let babyName = 'el bebé';
      if (bt && Array.isArray(bt.babies) && bt.babies.length > 0) {
        const b = bt.babies.find(item => item.id === bt.activeBabyId) || bt.babies[0];
        if (b && b.profile && b.profile.name) babyName = b.profile.name.trim();
      }
      const labelEl = document.getElementById('baby-chooser-name');
      if (labelEl) labelEl.textContent = babyName;

      const chooser = document.getElementById('babyRegistrationChooser');
      if (chooser) {
        chooser.classList.remove('hidden');
        chooser.classList.add('flex');
      }
    }

    function closeBabyRegistrationChooser() {
      const chooser = document.getElementById('babyRegistrationChooser');
      if (chooser) {
        chooser.classList.add('hidden');
        chooser.classList.remove('flex');
      }
    }


    function getActiveBabyObjectSafe() {
      const store = getBabyTrackerDataSafe();
      if (!store || !Array.isArray(store.babies) || store.babies.length === 0) return { store: null, baby: null, name: 'el bebé' };
      const baby = store.babies.find(b => b.id === store.activeBabyId) || store.babies[0];
      const name = (baby && baby.profile && baby.profile.name) ? baby.profile.name.trim() : 'el bebé';
      return { store, baby, name };
    }

    function persistBabyTrackerStoreSafe(store) {
      if (!store) return;
      try {
        store.lastUpdatedAt = Date.now();
        if (Array.isArray(store.babies)) {
          const ab = store.babies.find(b => b && b.id === store.activeBabyId) || store.babies[0];
          if (ab) ab.updatedAt = Date.now();
        }
        localStorage.setItem('baby_tracker_multi_v1', JSON.stringify(store));
        if (typeof window.setBabyTrackerState === 'function') {
          window.setBabyTrackerState(store);
        }
        if (typeof window.syncOmniTaskWidgetData === 'function') {
          setTimeout(window.syncOmniTaskWidgetData, 50);
        }
      } catch (err) {
        console.error('Error saving baby tracker store:', err);
      }
      saveToLocalStorage();
    }

    function getCurrentHHMM() {
      const now = new Date();
      return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    }

    // 1. MODAL INDIVIDUAL: AGENDAR O EDITAR CONTROL MÉDICO DEL BEBÉ
    function openBabyControlModal(presetDateKey = null, editId = null) {
      closeBabyRegistrationChooser();
      closeHealthRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyControlModal');
      const form = document.getElementById('babyControlModalForm');
      if (form) form.reset();

      const editInput = document.getElementById('babyControlModalEditId');
      if (editInput) editInput.value = editId || '';

      const nameInput = document.getElementById('babyControlModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const existing = (editId && btState && btState.health && Array.isArray(btState.health.medicalControls))
        ? btState.health.medicalControls.find(c => c && c.id === editId)
        : null;

      const titleSpan = document.getElementById('babyControlModalTitle');
      const typeSelect = document.getElementById('babyControlModalSpecialty');
      const customBox = document.getElementById('babyControlModalCustomContainer');
      const customText = document.getElementById('babyControlModalCustomText');
      const dateInput = document.getElementById('babyControlModalDate');
      const timeInput = document.getElementById('babyControlModalTime');
      const doctorInput = document.getElementById('babyControlModalDoctor');
      const notesText = document.getElementById('babyControlModalNotes');

      if (existing) {
        if (titleSpan) titleSpan.textContent = `Editar Control de ${babyName}`;
        if (typeSelect) typeSelect.value = existing.type || 'cita_medica';
        const isOther = (existing.type === 'otro');
        if (customBox) customBox.classList.toggle('hidden', !isOther);
        if (customText) customText.value = existing.customType || '';
        if (dateInput) dateInput.value = existing.date || defaultDate;
        if (timeInput) timeInput.value = existing.time || '10:00';
        if (doctorInput) doctorInput.value = existing.doctor || '';
        if (notesText) notesText.value = existing.notes || '';
        const bcAlEn = document.getElementById('babyControlModalAlarmEnabled');
        const bcAlWrap = document.getElementById('babyControlModalAlarmTimeWrap');
        const bcAlTime = document.getElementById('babyControlModalAlarmTime');
        if (bcAlEn) bcAlEn.checked = !!existing.alarmEnabled;
        if (bcAlWrap) bcAlWrap.classList.toggle('hidden', !existing.alarmEnabled);
        if (bcAlTime) bcAlTime.value = existing.alarmTime || existing.time || '08:00';
      } else {
        if (titleSpan) titleSpan.textContent = `Agendar Control para ${babyName}`;
        if (typeSelect) typeSelect.value = 'cita_medica';
        if (customBox) customBox.classList.add('hidden');
        if (customText) customText.value = '';
        if (dateInput) dateInput.value = defaultDate;
        if (timeInput) timeInput.value = '10:00';
        if (doctorInput) doctorInput.value = '';
        if (notesText) notesText.value = '';
        const bcAlEn = document.getElementById('babyControlModalAlarmEnabled');
        const bcAlWrap = document.getElementById('babyControlModalAlarmTimeWrap');
        const bcAlTime = document.getElementById('babyControlModalAlarmTime');
        if (bcAlEn) bcAlEn.checked = false;
        if (bcAlWrap) bcAlWrap.classList.add('hidden');
        if (bcAlTime) bcAlTime.value = '08:00';
      }

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyControlModal() {
      const modal = document.getElementById('babyControlModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function handleBabyControlModalSpecialtyChange() {
      const select = document.getElementById('babyControlModalSpecialty');
      const customBox = document.getElementById('babyControlModalCustomContainer');
      const customInput = document.getElementById('babyControlModalCustomText');
      if (select && customBox) {
        const isOther = select.value === 'otro';
        customBox.classList.toggle('hidden', !isOther);
        if (isOther && customInput) customInput.focus();
      }
    }

    function saveBabyControlFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const editId = document.getElementById('babyControlModalEditId')?.value || '';
      const typeSelect = document.getElementById('babyControlModalSpecialty');
      const customText = document.getElementById('babyControlModalCustomText');
      const dateInput = document.getElementById('babyControlModalDate');
      const timeInput = document.getElementById('babyControlModalTime');
      const doctorInput = document.getElementById('babyControlModalDoctor');
      const notesText = document.getElementById('babyControlModalNotes');

      const type = (typeSelect && typeSelect.value) || 'cita_medica';
      const customType = (customText && customText.value ? customText.value.trim() : '');
      const date = (dateInput && dateInput.value) || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const time = (timeInput && timeInput.value) || '10:00';
      const doctor = (doctorInput && doctorInput.value ? doctorInput.value.trim() : '');
      const notes = (notesText && notesText.value ? notesText.value.trim() : '');
      const alarmEnabled = !!document.getElementById('babyControlModalAlarmEnabled')?.checked;
      const alarmTime = document.getElementById('babyControlModalAlarmTime')?.value || time || '08:00';

      if (!btState.health) btState.health = {};
      if (!Array.isArray(btState.health.medicalControls)) btState.health.medicalControls = [];

      const existingIdx = editId ? btState.health.medicalControls.findIndex(c => c && c.id === editId) : -1;
      if (existingIdx >= 0) {
        btState.health.medicalControls[existingIdx] = {
          ...btState.health.medicalControls[existingIdx],
          type,
          customType,
          date,
          time,
          doctor,
          notes,
          alarmEnabled,
          alarmTime
        };
      } else {
        btState.health.medicalControls.push({
          id: 'bmc_' + Date.now(),
          type,
          customType,
          date,
          time,
          doctor,
          notes,
          alarmEnabled,
          alarmTime,
          attended: false
        });
      }

      persistBabyTrackerStoreSafe(store);
      if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh(alarmEnabled);
      closeBabyControlModal();
      renderAll();
      if (!document.getElementById('day-detail-modal')?.classList.contains('hidden')) {
        renderModalNotesList();
      }

      const specNames = {
        cita_medica: 'Cita médica',
        examenes: 'Exámenes',
        nutricionista: 'Nutricionista',
        dentista: 'Dentista',
        traumatologo: 'Traumatólogo'
      };
      const specLabel = type === 'otro' && customType ? customType : (specNames[type] || 'Control médico');
      showToast(existingIdx >= 0 ? 'Control Actualizado' : 'Control Agendado', `${specLabel} para ${bName} (${date}).`, 'fa-calendar-check', 'text-indigo-400');
    }

    // 2. MODAL INDIVIDUAL: MEDICAMENTO DEL BEBÉ
    function calculateBabyDoseHelper() {
      const doseVal = document.getElementById('babyMedModalDose')?.value || '';
      const doseUnit = document.getElementById('babyMedModalDoseUnit')?.value || 'mg';
      const formType = (document.getElementById('babyMedModalFormType')?.value || '').trim();
      const calcBox = document.getElementById('babyDoseCalcResult');
      const calcText = document.getElementById('babyDoseCalcText');
      if (!calcBox || !calcText) return;

      const calculation = getDoseCalculation(doseVal, doseUnit, formType);
      if (!calculation) {
        calcBox.classList.add('hidden');
        return;
      }

      calcText.innerHTML = `Equivalencia matemática: <strong class="text-slate-100">${calculation.equivalence}</strong>. ${calculation.warning}`;
      calcBox.classList.remove('hidden');
    }

    function openBabyMedModal(presetDateKey = null, editId = null) {
      closeBabyRegistrationChooser();
      closeHealthRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyMedModal');
      const form = document.getElementById('babyMedModalForm');
      if (form) form.reset();

      const calcBox = document.getElementById('babyDoseCalcResult');
      if (calcBox) calcBox.classList.add('hidden');

      const editInput = document.getElementById('babyMedModalEditId');
      if (editInput) editInput.value = editId || '';

      const nameInput = document.getElementById('babyMedModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const existing = (editId && btState && btState.health && Array.isArray(btState.health.medications))
        ? btState.health.medications.find(m => m && m.id === editId)
        : null;

      const titleSpan = document.getElementById('babyMedModalTitle');
      const medNameInput = document.getElementById('babyMedModalName');
      const doseValInput = document.getElementById('babyMedModalDose');
      const doseUnitSelect = document.getElementById('babyMedModalDoseUnit');
      const formTypeInput = document.getElementById('babyMedModalFormType');
      const freqSelect = document.getElementById('babyMedModalFrequency');
      const timeInput = document.getElementById('babyMedModalTime');
      const durInput = document.getElementById('babyMedModalDuration');
      const dateInput = document.getElementById('babyMedModalStartDate');
      const notesInput = document.getElementById('babyMedModalNotes');

      if (existing) {
        if (titleSpan) titleSpan.textContent = `Editar Medicamento de ${babyName}`;
        if (medNameInput) medNameInput.value = existing.name || '';

        let parsedVal = existing.doseVal || '';
        let parsedUnit = existing.doseUnit || 'mg';
        if (!parsedVal && existing.dose) {
          const m = String(existing.dose).trim().match(/^(\d+(?:[.,]\d+)?)\s*(mg|ml|gotas|g|mcg|UI)?/i);
          if (m) {
            parsedVal = m[1].replace(',', '.');
            if (m[2]) {
              const uLower = m[2].toLowerCase();
              parsedUnit = uLower === 'ui' ? 'UI' : uLower;
            }
          }
        }
        if (doseValInput) doseValInput.value = parsedVal;
        if (doseUnitSelect) doseUnitSelect.value = parsedUnit;
        if (formTypeInput) formTypeInput.value = existing.formType || '';
        if (freqSelect) freqSelect.value = String(existing.frequency || 8);
        if (timeInput) timeInput.value = existing.time || '08:00';
        if (durInput) durInput.value = String(existing.duration || 7);
        if (dateInput) dateInput.value = existing.startDate || defaultDate;
        if (notesInput) notesInput.value = existing.notes || '';
        const bmAlEn = document.getElementById('babyMedModalAlarmEnabled');
        if (bmAlEn) bmAlEn.checked = !!existing.alarmEnabled;
        calculateBabyDoseHelper();
      } else {
        if (titleSpan) titleSpan.textContent = `Medicamento para ${babyName}`;
        if (doseUnitSelect) doseUnitSelect.value = 'mg';
        if (formTypeInput) formTypeInput.value = '';
        if (dateInput) dateInput.value = defaultDate;
        if (timeInput) timeInput.value = '08:00';
        if (freqSelect) freqSelect.value = '8';
        if (durInput) durInput.value = '7';
        const bmAlEn = document.getElementById('babyMedModalAlarmEnabled');
        if (bmAlEn) bmAlEn.checked = false;
      }

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyMedModal() {
      const modal = document.getElementById('babyMedModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyMedFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const editId = document.getElementById('babyMedModalEditId')?.value || '';
      const name = (document.getElementById('babyMedModalName')?.value || '').trim();
      const doseVal = (document.getElementById('babyMedModalDose')?.value || '').trim();
      const doseUnit = document.getElementById('babyMedModalDoseUnit')?.value || 'mg';
      const formType = (document.getElementById('babyMedModalFormType')?.value || '').trim();
      const frequency = parseInt(document.getElementById('babyMedModalFrequency')?.value, 10) || 8;
      const time = document.getElementById('babyMedModalTime')?.value || '08:00';
      const duration = parseInt(document.getElementById('babyMedModalDuration')?.value, 10) || 7;
      const startDate = document.getElementById('babyMedModalStartDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const notes = (document.getElementById('babyMedModalNotes')?.value || '').trim();
      const alarmEnabled = !!document.getElementById('babyMedModalAlarmEnabled')?.checked;

      if (!name || !doseVal) return;

      const calculation = getDoseCalculation(doseVal, doseUnit, formType);
      const calculatedDoseStr = calculation
        ? `${calculation.equivalence} (${calculation.warning})`
        : '';
      const dose = `${doseVal} ${doseUnit}`.trim();
      const formKind = inferMedFormKind(formType);

      if (!btState.health) btState.health = {};
      if (!Array.isArray(btState.health.medications)) btState.health.medications = [];

      const existingIdx = editId ? btState.health.medications.findIndex(m => m && m.id === editId) : -1;
      if (existingIdx >= 0) {
        btState.health.medications[existingIdx] = {
          ...btState.health.medications[existingIdx],
          name,
          dose,
          doseVal,
          doseUnit,
          formType,
          formKind,
          calculatedDoseStr,
          frequency,
          time,
          duration,
          startDate,
          notes,
          alarmEnabled,
          updatedAt: Date.now()
        };
      } else {
        btState.health.medications.push({
          id: 'bmed_' + Date.now(),
          name,
          dose,
          doseVal,
          doseUnit,
          formType,
          formKind,
          calculatedDoseStr,
          frequency,
          time,
          duration,
          startDate,
          notes,
          alarmEnabled,
          updatedAt: Date.now()
        });
      }

      persistBabyTrackerStoreSafe(store);
      if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh(alarmEnabled);
      closeBabyMedModal();
      renderAll();
      if (!document.getElementById('day-detail-modal')?.classList.contains('hidden')) {
        renderModalNotesList();
      }

      showToast(existingIdx >= 0 ? 'Medicamento Actualizado' : 'Medicamento Registrado', `${name} (${dose}) para ${bName} guardado con éxito.`, 'fa-pills', 'text-blue-400');
    }

    // 3. MODAL INDIVIDUAL: ALIMENTACIÓN DEL BEBÉ
    function openBabyFeedingModal(presetDateKey = null) {
      closeBabyRegistrationChooser();
      const { name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyFeedingModal');
      const form = document.getElementById('babyFeedingModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyFeedingModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const titleSpan = document.getElementById('babyFeedingModalTitle');
      if (titleSpan) titleSpan.textContent = `Alimentación de ${babyName}`;

      const dateInput = document.getElementById('babyFeedingModalDate');
      if (dateInput) {
        const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        dateInput.value = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;
      }

      const timeInput = document.getElementById('babyFeedingModalTime');
      if (timeInput) timeInput.value = getCurrentHHMM();

      const kindSelect = document.getElementById('babyFeedingModalKind');
      if (kindSelect) kindSelect.value = 'milk';
      handleBabyFeedingModalKindChange();

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyFeedingModal() {
      const modal = document.getElementById('babyFeedingModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function handleBabyFeedingModalKindChange() {
      const kindSelect = document.getElementById('babyFeedingModalKind');
      const amountBox = document.getElementById('babyFeedingModalAmountContainer');
      const labelInput = document.getElementById('babyFeedingModalLabel');
      if (!kindSelect) return;

      const kind = kindSelect.value;
      if (amountBox) {
        amountBox.classList.toggle('opacity-50', kind === 'solid');
      }
      if (labelInput && !labelInput.value) {
        if (kind === 'milk') labelInput.placeholder = 'Ej. Biberón de fórmula, Leche materna...';
        else if (kind === 'solid') labelInput.placeholder = 'Ej. Papilla de pera, Puré de verduras...';
        else labelInput.placeholder = 'Ej. Agua en vasito...';
      }
    }

    function saveBabyFeedingFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const kind = document.getElementById('babyFeedingModalKind')?.value || 'milk';
      const rawAmount = parseInt(document.getElementById('babyFeedingModalAmount')?.value, 10) || 0;
      const amountMl = kind === 'solid' ? 0 : rawAmount;
      const entryDate = document.getElementById('babyFeedingModalDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const time = document.getElementById('babyFeedingModalTime')?.value || getCurrentHHMM();
      const label = (document.getElementById('babyFeedingModalLabel')?.value || '').trim();

      if (!label) return;

      if (!btState.feeding) btState.feeding = { milkGoalMl: 600, entries: [] };
      if (!Array.isArray(btState.feeding.entries)) btState.feeding.entries = [];
      btState.feeding.entries.push({
        id: 'f_' + Date.now(),
        date: entryDate,
        time,
        kind,
        amountMl,
        label
      });

      persistBabyTrackerStoreSafe(store);
      closeBabyFeedingModal();
      renderAll();

      showToast('Alimentación Registrada', `${label}${amountMl ? ` (${amountMl} ml)` : ''} para ${bName} guardado.`, 'fa-bottle-droplet', 'text-amber-400');
    }

    // 3B. MODAL INDIVIDUAL: FECHA DE RETIRO DE LECHE
    function openBabyMilkPickupModal(presetDateKey = null, editId = null) {
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyMilkPickupModal');
      const form = document.getElementById('babyMilkPickupModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyMilkPickupModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const editInput = document.getElementById('babyMilkPickupModalEditId');
      if (editInput) editInput.value = editId || '';

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babyMilkPickupModalDate');
      const nextDateInput = document.getElementById('babyMilkPickupModalNextDate');
      const cansInput = document.getElementById('babyMilkPickupModalCans');
      const gramsInput = document.getElementById('babyMilkPickupModalGrams');
      const brandInput = document.getElementById('babyMilkPickupModalBrand');
      const placeInput = document.getElementById('babyMilkPickupModalPlace');
      const notesInput = document.getElementById('babyMilkPickupModalNotes');
      const titleSpan = document.getElementById('babyMilkPickupModalTitle');

      const existing = (editId && btState && btState.feeding && Array.isArray(btState.feeding.milkPickups))
        ? btState.feeding.milkPickups.find(p => p && p.id === editId)
        : null;

      if (existing) {
        if (titleSpan) titleSpan.textContent = `Editar Retiro de Leche`;
        if (dateInput) dateInput.value = existing.date || defaultDate;
        if (nextDateInput) nextDateInput.value = existing.nextDate || '';
        if (cansInput) cansInput.value = existing.cans || 2;
        if (gramsInput) gramsInput.value = existing.gramsPerCan || 800;
        if (brandInput) brandInput.value = existing.brand || '';
        if (placeInput) placeInput.value = existing.place || '';
        if (notesInput) notesInput.value = existing.notes || '';
      } else {
        if (titleSpan) titleSpan.textContent = `Registrar Retiro de Leche`;
        if (dateInput) dateInput.value = defaultDate;
        // Sugerir próximo retiro a 30 días
        const dParts = defaultDate.split('-').map(Number);
        const nextD = new Date(dParts[0], dParts[1] - 1, dParts[2]);
        nextD.setDate(nextD.getDate() + 30);
        if (nextDateInput) nextDateInput.value = formatDateKey(nextD.getFullYear(), nextD.getMonth(), nextD.getDate());
        if (cansInput) cansInput.value = 2;
        if (gramsInput) gramsInput.value = 800;
      }

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyMilkPickupModal() {
      const modal = document.getElementById('babyMilkPickupModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyMilkPickupFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const editId = document.getElementById('babyMilkPickupModalEditId')?.value || '';
      const date = document.getElementById('babyMilkPickupModalDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const nextDate = document.getElementById('babyMilkPickupModalNextDate')?.value || '';
      const cans = Math.max(1, parseInt(document.getElementById('babyMilkPickupModalCans')?.value, 10) || 1);
      const gramsPerCan = Math.max(50, parseInt(document.getElementById('babyMilkPickupModalGrams')?.value, 10) || 800);
      const brand = (document.getElementById('babyMilkPickupModalBrand')?.value || '').trim() || 'Leche / Fórmula';
      const place = (document.getElementById('babyMilkPickupModalPlace')?.value || '').trim();
      const notes = (document.getElementById('babyMilkPickupModalNotes')?.value || '').trim();

      if (!btState.feeding) btState.feeding = { milkGoalMl: 600, entries: [], milkPickups: [], formulaCans: [] };
      if (!Array.isArray(btState.feeding.milkPickups)) btState.feeding.milkPickups = [];

      const record = {
        id: editId || ('mp_' + Date.now()),
        date,
        nextDate,
        cans,
        gramsPerCan,
        brand,
        place,
        notes
      };

      const existingIdx = editId ? btState.feeding.milkPickups.findIndex(p => p && p.id === editId) : -1;
      if (existingIdx >= 0) {
        btState.feeding.milkPickups[existingIdx] = record;
      } else {
        btState.feeding.milkPickups.push(record);
      }

      persistBabyTrackerStoreSafe(store);
      closeBabyMilkPickupModal();
      renderAll();

      showToast(existingIdx >= 0 ? 'Retiro Actualizado' : 'Retiro de Leche Guardado', `${cans} tarro(s) de ${brand} (${date}) para ${bName}.`, 'fa-box-open', 'text-amber-400');
    }

    // 3C. MODAL INDIVIDUAL: CONTADOR DE TARRO DE LECHE (DESDE APERTURA HASTA CUÁNDO DURA)
    function updateFormulaCanEndDatePreview() {
      const openDateVal = document.getElementById('babyFormulaCanModalOpenDate')?.value;
      const durationVal = Math.max(1, parseInt(document.getElementById('babyFormulaCanModalDuration')?.value, 10) || 15);
      const endDateInput = document.getElementById('babyFormulaCanModalEndDate');
      const previewText = document.getElementById('babyFormulaCanPreviewText');

      if (openDateVal && /^\d{4}-\d{2}-\d{2}$/.test(openDateVal)) {
        const parts = openDateVal.split('-').map(Number);
        const endD = new Date(parts[0], parts[1] - 1, parts[2]);
        endD.setDate(endD.getDate() + durationVal);
        const endIso = formatDateKey(endD.getFullYear(), endD.getMonth(), endD.getDate());
        if (endDateInput) endDateInput.value = endIso;
        if (previewText) {
          previewText.textContent = `Dura ${durationVal} día${durationVal === 1 ? '' : 's'} (hasta el ${formatHealthControlDate(endIso, { day: 'numeric', month: 'short' })})`;
        }
      }
    }

    function updateFormulaCanDurationFromEndDate() {
      const openDateVal = document.getElementById('babyFormulaCanModalOpenDate')?.value;
      const endDateVal = document.getElementById('babyFormulaCanModalEndDate')?.value;
      const durationInput = document.getElementById('babyFormulaCanModalDuration');
      const previewText = document.getElementById('babyFormulaCanPreviewText');

      if (openDateVal && endDateVal && /^\d{4}-\d{2}-\d{2}$/.test(openDateVal) && /^\d{4}-\d{2}-\d{2}$/.test(endDateVal)) {
        const [oy, om, od] = openDateVal.split('-').map(Number);
        const [ey, em, ed] = endDateVal.split('-').map(Number);
        const diffDays = Math.max(1, Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(oy, om - 1, od)) / 86400000));
        if (durationInput) durationInput.value = diffDays;
        if (previewText) {
          previewText.textContent = `Dura ${diffDays} día${diffDays === 1 ? '' : 's'} (hasta el ${formatHealthControlDate(endDateVal, { day: 'numeric', month: 'short' })})`;
        }
      }
    }

    function openBabyFormulaCanModal(presetDateKey = null, editId = null) {
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyFormulaCanModal');
      const form = document.getElementById('babyFormulaCanModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyFormulaCanModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const editInput = document.getElementById('babyFormulaCanModalEditId');
      if (editInput) editInput.value = editId || '';

      const fallbackDate = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const brandInput = document.getElementById('babyFormulaCanModalBrand');
      const weightSelect = document.getElementById('babyFormulaCanModalWeight');
      const durationInput = document.getElementById('babyFormulaCanModalDuration');
      const openDateInput = document.getElementById('babyFormulaCanModalOpenDate');
      const endDateInput = document.getElementById('babyFormulaCanModalEndDate');
      const notesInput = document.getElementById('babyFormulaCanModalNotes');
      const titleSpan = document.getElementById('babyFormulaCanModalTitle');

      const existing = (editId && btState && btState.feeding && Array.isArray(btState.feeding.formulaCans))
        ? btState.feeding.formulaCans.find(c => c && c.id === editId)
        : null;

      if (existing) {
        if (titleSpan) titleSpan.textContent = 'Editar Contador del Tarro';
        if (brandInput) brandInput.value = existing.brand || '';
        if (weightSelect) weightSelect.value = String(existing.weightGrams || 800);
        if (durationInput) durationInput.value = existing.expectedDays || 15;
        if (openDateInput) openDateInput.value = existing.openDate || defaultDate;
        if (endDateInput && existing.endDate) {
          endDateInput.value = existing.endDate;
          updateFormulaCanDurationFromEndDate();
        } else {
          updateFormulaCanEndDatePreview();
        }
        if (notesInput) notesInput.value = existing.notes || '';
      } else {
        if (titleSpan) titleSpan.textContent = 'Abrir Nuevo Tarro de Leche';
        if (weightSelect) weightSelect.value = '800';
        if (durationInput) durationInput.value = '15';
        if (openDateInput) openDateInput.value = defaultDate;
        updateFormulaCanEndDatePreview();
      }

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyFormulaCanModal() {
      const modal = document.getElementById('babyFormulaCanModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyFormulaCanFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const editId = document.getElementById('babyFormulaCanModalEditId')?.value || '';
      const brand = (document.getElementById('babyFormulaCanModalBrand')?.value || '').trim() || 'Tarro de Leche';
      const weightGrams = parseInt(document.getElementById('babyFormulaCanModalWeight')?.value, 10) || 800;
      const expectedDays = Math.max(1, parseInt(document.getElementById('babyFormulaCanModalDuration')?.value, 10) || 15);
      const openDate = document.getElementById('babyFormulaCanModalOpenDate')?.value || formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const endDate = document.getElementById('babyFormulaCanModalEndDate')?.value || '';
      const notes = (document.getElementById('babyFormulaCanModalNotes')?.value || '').trim();

      if (!btState.feeding) btState.feeding = { milkGoalMl: 600, entries: [], milkPickups: [], formulaCans: [] };
      if (!Array.isArray(btState.feeding.formulaCans)) btState.feeding.formulaCans = [];

      const existingIdx = editId ? btState.feeding.formulaCans.findIndex(c => c && c.id === editId) : -1;
      if (existingIdx >= 0) {
        const prev = btState.feeding.formulaCans[existingIdx];
        btState.feeding.formulaCans[existingIdx] = {
          ...prev,
          brand,
          weightGrams,
          expectedDays,
          openDate,
          endDate,
          notes
        };
      } else {
        // Si abre un nuevo tarro, marcar cualquier tarro activo anterior como terminado hoy
        const todayIso = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
        btState.feeding.formulaCans.forEach(c => {
          if (c && c.status === 'active') {
            c.status = 'finished';
            if (!c.finishedDate) c.finishedDate = openDate || todayIso;
          }
        });

        btState.feeding.formulaCans.push({
          id: 'can_' + Date.now(),
          brand,
          weightGrams,
          expectedDays,
          openDate,
          endDate,
          finishedDate: '',
          status: 'active',
          notes
        });
      }

      persistBabyTrackerStoreSafe(store);
      closeBabyFormulaCanModal();
      renderAll();

      showToast(existingIdx >= 0 ? 'Tarro Actualizado' : 'Contador de Tarro Iniciado', `${brand} (${weightGrams}g) abierto el ${openDate}.`, 'fa-jar', 'text-sky-400');
    }

    // 3D. MODAL INDIVIDUAL: COMPRA / INGRESO DE PAÑALES EN INVENTARIO
    function updateDiaperPurchaseTotalPreview() {
      const packs = Math.max(1, parseInt(document.getElementById('babyDiaperPurchaseModalPacks')?.value, 10) || 1);
      const unitsPerPack = Math.max(1, parseInt(document.getElementById('babyDiaperPurchaseModalUnitsPerPack')?.value, 10) || 40);
      const total = packs * unitsPerPack;
      const previewEl = document.getElementById('babyDiaperPurchaseTotalPreviewText');
      if (previewEl) {
        previewEl.textContent = `+${total} ${total === 1 ? 'unidad' : 'unidades'}`;
      }
    }


    // ===== PAÑALES: stock específico por nombre/marca y talla =====
    function btDiaperKey(brand, size) {
      return String(brand || 'Pañales').trim().toLowerCase() + '|' + String(size || 'M').trim().toUpperCase();
    }
    function btDiaperGroups(btState) {
      const dia = (btState && btState.diapers) || {};
      const map = {};
      const order = [];
      const ensure = (key, brand, size) => {
        if (!map[key]) {
          map[key] = { key, brand: brand || 'Pañales', size: size || 'M', added: 0, used: 0, available: 0 };
          order.push(key);
        }
        return map[key];
      };
      (Array.isArray(dia.purchases) ? dia.purchases : []).forEach(p => {
        if (!p) return;
        const g = ensure(btDiaperKey(p.brand, p.size), String(p.brand || 'Pañales').trim() || 'Pañales', p.size);
        g.added += Number(p.quantity) || ((Number(p.packs) || 1) * (Number(p.unitsPerPack) || 40));
      });
      let unassigned = 0;
      (Array.isArray(dia.entries) ? dia.entries : []).forEach(en => {
        if (!en) return;
        if (en.stockKey) ensure(en.stockKey, en.brand, en.size).used += 1;
        else unassigned += 1;
      });
      const groups = order.map(k => { const g = map[k]; g.available = g.added - g.used; return g; });
      return { groups, unassigned };
    }
    function btDiaperDefaultKey(btState) {
      const info = btDiaperGroups(btState);
      const act = btState && btState.diapers && btState.diapers.activeStockKey;
      const a = info.groups.find(g => g.key === act);
      if (a && a.available > 0) return a.key;
      const f = info.groups.find(g => g.available > 0);
      if (f) return f.key;
      return a ? a.key : '';
    }
    function btDiaperStockFields(btState, key) {
      if (!key) return {};
      const g = btDiaperGroups(btState).groups.find(x => x.key === key);
      return g ? { stockKey: g.key, brand: g.brand, size: g.size } : {};
    }
    function btDiaperOptionsHtml(btState, selectedKey) {
      const info = btDiaperGroups(btState);
      const opts = info.groups.map(g =>
        `<option value="${escapeHtml(g.key)}"${g.key === selectedKey ? ' selected' : ''}>${escapeHtml(g.brand)} · Talla ${escapeHtml(g.size)} — ${Math.max(0, g.available)} disp.</option>`
      ).join('');
      return opts + `<option value=""${!selectedKey ? ' selected' : ''}>Sin descontar de un stock específico</option>`;
    }
    function btDiaperEntryChipHtml(dp) {
      if (!dp || !dp.brand) return '';
      return `<span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">${escapeHtml(dp.brand)} · T${escapeHtml(dp.size || '')}</span>`;
    }
    function btDiaperStockByGroupHtml(btState) {
      const info = btDiaperGroups(btState);
      if (!info.groups.length) return '';
      return `
        <div class="space-y-1.5">
          <h6 class="text-[10px] font-black uppercase tracking-wider text-teal-300">📦 Disponibles por nombre y talla</h6>
          ${info.groups.map(g => `
            <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950/80 border ${g.available <= 15 ? 'border-rose-500/50' : 'border-teal-500/30'}">
              <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                <span class="text-xs font-bold text-slate-100 truncate">${escapeHtml(g.brand)}</span>
                <span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">Talla ${escapeHtml(g.size)}</span>
              </div>
              <strong class="text-sm font-black shrink-0 ${g.available <= 15 ? 'text-rose-400' : 'text-teal-300'}">${Math.max(0, g.available)} u.</strong>
            </div>
          `).join('')}
          ${info.unassigned > 0 ? `<p class="text-[10px] text-slate-500">Hay ${info.unassigned} cambio(s) antiguos sin pañal asignado; se descuentan solo del total.</p>` : ''}
        </div>`;
    }
    // Bloque "Stock y Control de Pañales" (se muestra en Cuidados > Pañal > Stock)
    function btDiaperStockBlockHtml(btState, c) {
      const { currentDiaperStock, diaperDaysAutonomy, effectiveDailyRate, estimatedDepletionDateStr, todayStr, activeDayKey } = c;
      return `
              <div class="p-3 rounded-2xl bg-slate-900/90 border border-teal-500/35 space-y-2.5">
                  <div class="flex items-center justify-between flex-wrap gap-1.5">
                    <span class="text-[10px] font-black uppercase tracking-wider text-teal-300">📦 Stock y Control de Pañales</span>
                    <span class="text-[10px] text-slate-400">Se descuenta automáticamente con cada cambio registrado</span>
                  </div>

                  <div class="flex items-center gap-1.5 flex-wrap">
                    <button type="button" onclick="openBabyDiaperPurchaseModal('${todayStr}')" class="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow active:scale-95">
                      <i class="fa-solid fa-plus"></i> Agregar Paquete
                    </button>
                    <button type="button" onclick="openBabyDiaperModal('${activeDayKey}')" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/40 rounded-lg text-[10px] font-bold flex items-center gap-1 active:scale-95">
                      🚼 Registrar cambio (-1)
                    </button>
                  </div>

                  <div class="bg-slate-950/80 p-3 rounded-xl border ${currentDiaperStock <= 15 ? 'border-rose-500/50 bg-rose-950/25' : 'border-teal-500/40'} text-center">
                    <span class="text-[10px] text-slate-400 font-semibold block">🚼 Total de pañales disponibles</span>
                    <strong class="text-2xl font-black ${currentDiaperStock <= 15 ? 'text-rose-400' : 'text-teal-300'}">${currentDiaperStock} u.</strong>
                  </div>

                  ${btDiaperStockByGroupHtml(btState)}

                  <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-slate-950/80 p-2.5 rounded-xl border border-sky-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">⏳ Alcanzan para</span>
                      <strong class="text-base font-black text-sky-300">${diaperDaysAutonomy} ${diaperDaysAutonomy === 1 ? 'día' : 'días'}</strong>
                    </div>
                    <div class="bg-slate-950/80 p-2.5 rounded-xl border border-amber-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">📊 Consumo Diario</span>
                      <strong class="text-base font-black text-amber-300">~${effectiveDailyRate}/día</strong>
                    </div>
                    <div class="bg-slate-950/80 p-2.5 rounded-xl border border-purple-500/30">
                      <span class="text-[10px] text-slate-400 font-semibold block">🏁 Duran hasta</span>
                      <strong class="text-xs font-black text-purple-300 capitalize block mt-1">${estimatedDepletionDateStr ? escapeHtml(formatHealthControlDate(estimatedDepletionDateStr, { day: 'numeric', month: 'short' })) : 'Sin stock'}</strong>
                    </div>
                  </div>

                  <div class="pt-1.5 border-t border-slate-800/80 flex items-center justify-between gap-2 flex-wrap">
                    <div class="flex items-center gap-1.5">
                      <span class="text-[11px] font-bold text-slate-300">Ajuste rápido de unidades:</span>
                      <button type="button" data-bt-diaper-stock-adj="-5" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-300 font-bold text-[10px] border border-slate-700 active:scale-95">-5</button>
                      <button type="button" data-bt-diaper-stock-adj="-1" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-300 font-bold text-[10px] border border-slate-700 active:scale-95">-1</button>
                      <button type="button" data-bt-diaper-stock-adj="1" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold text-[10px] border border-slate-700 active:scale-95">+1</button>
                      <button type="button" data-bt-diaper-stock-adj="10" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold text-[10px] border border-slate-700 active:scale-95">+10</button>
                    </div>
                    <div class="flex items-center gap-1">
                      <button type="button" data-bt-quick-diaper="Mojado" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-[10px] border border-slate-700 active:scale-95">💧 +Pipí</button>
                      <button type="button" data-bt-quick-diaper="Sucio" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-[10px] border border-slate-700 active:scale-95">💩 +Popó</button>
                      <button type="button" data-bt-quick-diaper="Ambos" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 font-bold text-[10px] border border-slate-700 active:scale-95">✨ +Ambos</button>
                    </div>
                  </div>
                </div>
      `;
    }

    function btDiaperSummaryHtml(btState, periodUsed, periodPurchases) {
      const info = btDiaperGroups(btState);
      const rows = {};
      const row = (key, brand, size) => rows[key] || (rows[key] = { key, brand, size, used: 0, wet: 0, dirty: 0, both: 0, added: 0 });
      (periodUsed || []).forEach(d => {
        if (!d) return;
        const r = d.stockKey ? row(d.stockKey, d.brand || 'Pañales', d.size || '') : row('__none', 'Sin pañal asignado', '');
        r.used += 1;
        if (d.type === 'Mojado') r.wet += 1; else if (d.type === 'Sucio') r.dirty += 1; else if (d.type === 'Ambos') r.both += 1;
      });
      (periodPurchases || []).forEach(p => {
        if (!p) return;
        const r = row(btDiaperKey(p.brand, p.size), String(p.brand || 'Pañales').trim() || 'Pañales', p.size || 'M');
        r.added += Number(p.quantity) || ((Number(p.packs) || 1) * (Number(p.unitsPerPack) || 40));
      });
      const list = Object.values(rows).sort((a, b) => (b.used - a.used) || (b.added - a.added));
      if (!list.length) return '';
      return `
        <div class="space-y-1.5 pt-1">
          <h6 class="text-[10px] font-black uppercase tracking-wider text-sky-300">📊 Resumen por pañal y talla</h6>
          ${list.map(r => {
            const g = info.groups.find(x => x.key === r.key);
            return `
              <div class="p-2.5 rounded-xl bg-slate-900 border border-sky-500/25 text-xs space-y-1">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="font-bold text-slate-100">${escapeHtml(r.brand)}</span>
                    ${r.size ? `<span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">Talla ${escapeHtml(r.size)}</span>` : ''}
                  </div>
                  ${g ? `<span class="text-[10px] font-black ${g.available <= 15 ? 'text-rose-300' : 'text-emerald-300'}">📦 ${Math.max(0, g.available)} disp.</span>` : ''}
                </div>
                <p class="text-[10px] text-slate-400">🚼 Usados <strong class="text-slate-200">${r.used}</strong> · 💧 ${r.wet} · 💩 ${r.dirty} · ✨ ${r.both}${r.added ? ` · 📥 +${r.added} ingresados` : ''}</p>
              </div>`;
          }).join('')}
        </div>`;
    }


    // Nombres de pañales ya creados (para ingresarlos rápido): marca + talla, con los datos del último ingreso
    function btDiaperSavedNames(btState) {
      const purchases = (btState && btState.diapers && Array.isArray(btState.diapers.purchases)) ? btState.diapers.purchases.filter(Boolean) : [];
      const sorted = purchases.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id || '').localeCompare(String(a.id || '')));
      const seen = {};
      const out = [];
      sorted.forEach(p => {
        const brand = String(p.brand || '').trim();
        if (!brand || brand === 'Pañales') return;
        const key = btDiaperKey(brand, p.size);
        if (seen[key]) return;
        seen[key] = true;
        out.push({ brand, size: p.size || 'M', unitsPerPack: Number(p.unitsPerPack) || 40 });
      });
      return out;
    }
    function renderBabyDiaperBrandChips() {
      const box = document.getElementById('babyDiaperBrandChips');
      const list = document.getElementById('babyDiaperBrandList');
      const { baby } = getActiveBabyObjectSafe();
      const names = btDiaperSavedNames(baby);
      if (list) list.innerHTML = Array.from(new Set(names.map(n => n.brand))).map(b => `<option value="${escapeHtml(b)}"></option>`).join('');
      if (!box) return;
      if (!names.length) { box.innerHTML = ''; box.classList.add('hidden'); return; }
      box.classList.remove('hidden');
      box.innerHTML = `
        <span class="w-full text-[10px] font-bold text-teal-300">⚡ Pañales guardados (toca para usar):</span>
        ${names.map(n => `
          <button type="button" data-brand="${escapeHtml(n.brand)}" data-size="${escapeHtml(n.size)}" data-units="${n.unitsPerPack}" onclick="applyBabyDiaperSavedName(this)" class="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-200 border border-teal-500/40 text-[10px] font-bold active:scale-95">
            🚼 ${escapeHtml(n.brand)} · ${escapeHtml(n.size)} · ${n.unitsPerPack}/paq.
          </button>`).join('')}`;
    }
    function applyBabyDiaperSavedName(btn) {
      if (!btn) return;
      const brandInput = document.getElementById('babyDiaperPurchaseModalBrand');
      const sizeSelect = document.getElementById('babyDiaperPurchaseModalSize');
      const unitsInput = document.getElementById('babyDiaperPurchaseModalUnitsPerPack');
      if (brandInput) brandInput.value = btn.getAttribute('data-brand') || '';
      if (sizeSelect) sizeSelect.value = btn.getAttribute('data-size') || 'M';
      if (unitsInput) unitsInput.value = btn.getAttribute('data-units') || 40;
      updateDiaperPurchaseTotalPreview();
    }

    function openBabyDiaperPurchaseModal(presetDateKey = null, editId = null) {
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyDiaperPurchaseModal');
      const form = document.getElementById('babyDiaperPurchaseModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyDiaperPurchaseModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const editInput = document.getElementById('babyDiaperPurchaseModalEditId');
      if (editInput) editInput.value = editId || '';

      const fallbackDate = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babyDiaperPurchaseModalDate');
      const sizeSelect = document.getElementById('babyDiaperPurchaseModalSize');
      const packsInput = document.getElementById('babyDiaperPurchaseModalPacks');
      const unitsInput = document.getElementById('babyDiaperPurchaseModalUnitsPerPack');
      const brandInput = document.getElementById('babyDiaperPurchaseModalBrand');
      const notesInput = document.getElementById('babyDiaperPurchaseModalNotes');
      const titleSpan = document.getElementById('babyDiaperPurchaseModalTitle');

      const existing = (editId && btState && btState.diapers && Array.isArray(btState.diapers.purchases))
        ? btState.diapers.purchases.find(p => p && p.id === editId)
        : null;

      if (existing) {
        if (titleSpan) titleSpan.textContent = 'Editar Ingreso de Pañales';
        if (dateInput) dateInput.value = existing.date || defaultDate;
        if (sizeSelect) sizeSelect.value = existing.size || 'M';
        if (packsInput) packsInput.value = existing.packs || 1;
        if (unitsInput) unitsInput.value = existing.unitsPerPack || existing.quantity || 40;
        if (brandInput) brandInput.value = existing.brand || '';
        if (notesInput) notesInput.value = existing.notes || '';
      } else {
        if (titleSpan) titleSpan.textContent = 'Agregar Pañales al Stock';
        if (dateInput) dateInput.value = defaultDate;
        if (sizeSelect) sizeSelect.value = 'M';
        if (packsInput) packsInput.value = 1;
        if (unitsInput) unitsInput.value = 40;
      }
      updateDiaperPurchaseTotalPreview();
      renderBabyDiaperBrandChips();

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyDiaperPurchaseModal() {
      const modal = document.getElementById('babyDiaperPurchaseModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyDiaperPurchaseFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const editId = document.getElementById('babyDiaperPurchaseModalEditId')?.value || '';
      const date = document.getElementById('babyDiaperPurchaseModalDate')?.value || formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const size = document.getElementById('babyDiaperPurchaseModalSize')?.value || 'M';
      const packs = Math.max(1, parseInt(document.getElementById('babyDiaperPurchaseModalPacks')?.value, 10) || 1);
      const unitsPerPack = Math.max(1, parseInt(document.getElementById('babyDiaperPurchaseModalUnitsPerPack')?.value, 10) || 40);
      const quantity = packs * unitsPerPack;
      const brand = (document.getElementById('babyDiaperPurchaseModalBrand')?.value || '').trim() || 'Pañales';
      const notes = (document.getElementById('babyDiaperPurchaseModalNotes')?.value || '').trim();

      if (!btState.diapers) btState.diapers = { entries: [], purchases: [], stockAdjustment: 0 };
      if (!Array.isArray(btState.diapers.purchases)) btState.diapers.purchases = [];

      const record = {
        id: editId || ('dp_' + Date.now()),
        date,
        size,
        packs,
        unitsPerPack,
        quantity,
        brand,
        notes
      };

      const existingIdx = editId ? btState.diapers.purchases.findIndex(p => p && p.id === editId) : -1;
      if (existingIdx >= 0) {
        const oldP = btState.diapers.purchases[existingIdx];
        const oldKey = btDiaperKey(oldP.brand, oldP.size);
        const newKey = btDiaperKey(record.brand, record.size);
        const otherSame = btState.diapers.purchases.some((x, i) => i !== existingIdx && x && btDiaperKey(x.brand, x.size) === oldKey);
        if (oldKey !== newKey && !otherSame && Array.isArray(btState.diapers.entries)) {
          btState.diapers.entries.forEach(en => {
            if (en && en.stockKey === oldKey) { en.stockKey = newKey; en.brand = record.brand; en.size = record.size; }
          });
          if (btState.diapers.activeStockKey === oldKey) btState.diapers.activeStockKey = newKey;
        }
        btState.diapers.purchases[existingIdx] = record;
      } else {
        btState.diapers.purchases.push(record);
      }

      persistBabyTrackerStoreSafe(store);
      closeBabyDiaperPurchaseModal();
      renderAll();

      showToast(existingIdx >= 0 ? 'Stock de Pañales Actualizado' : 'Pañales Sumados al Stock', `+${quantity} pañales (${brand} Talla ${size}) para ${bName}.`, 'fa-box-open', 'text-teal-400');
    }

    // 4. MODAL INDIVIDUAL: PAÑAL DEL BEBÉ
    function openBabyDiaperModal(presetDateKey = null) {
      closeBabyRegistrationChooser();
      const { name: babyName, baby: diaperBabyState } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyDiaperModal');
      const form = document.getElementById('babyDiaperModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyDiaperModalBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const titleSpan = document.getElementById('babyDiaperModalTitle');
      if (titleSpan) titleSpan.textContent = `Cambio de Pañal de ${babyName}`;

      const dateInput = document.getElementById('babyDiaperModalDate');
      if (dateInput) {
        const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        dateInput.value = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;
      }

      const timeInput = document.getElementById('babyDiaperModalTime');
      if (timeInput) timeInput.value = getCurrentHHMM();

      const typeSelect = document.getElementById('babyDiaperModalType');
      if (typeSelect) typeSelect.value = 'Mojado';

      const stockSelect = document.getElementById('babyDiaperModalStock');
      if (stockSelect) stockSelect.innerHTML = btDiaperOptionsHtml(diaperBabyState, btDiaperDefaultKey(diaperBabyState));

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyDiaperModal() {
      const modal = document.getElementById('babyDiaperModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyDiaperFromModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) {
        showToast('Error', 'No se encontró el registro del bebé.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const type = document.getElementById('babyDiaperModalType')?.value || 'Mojado';
      const entryDate = document.getElementById('babyDiaperModalDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const time = document.getElementById('babyDiaperModalTime')?.value || getCurrentHHMM();
      const note = (document.getElementById('babyDiaperModalNote')?.value || '').trim() || 'Cambio normal';
      const icon = type === 'Mojado' ? '💧' : (type === 'Sucio' ? '💩' : '✨');

      if (!btState.diapers) btState.diapers = { entries: [] };
      if (!Array.isArray(btState.diapers.entries)) btState.diapers.entries = [];
      const chosenStockKey = document.getElementById('babyDiaperModalStock')?.value || '';
      btState.diapers.entries.push({
        id: 'd_' + Date.now(),
        date: entryDate,
        time,
        type,
        icon,
        note,
        ...btDiaperStockFields(btState, chosenStockKey)
      });
      if (chosenStockKey) btState.diapers.activeStockKey = chosenStockKey;

      persistBabyTrackerStoreSafe(store);
      closeBabyDiaperModal();
      renderAll();

      showToast('Pañal Registrado', `Pañal ${type.toLowerCase()} de ${bName} registrado a las ${time}.`, 'fa-baby', 'text-teal-400');
    }


    // 5. MENÚ FLOTANTE "OTROS" (VACUNAS, CURVA DE CRECIMIENTO, HITOS)
    function openBabyOthersChooser() {
      closeBabyRegistrationChooser();
      const { name: babyName } = getActiveBabyObjectSafe();
      const nameEl = document.getElementById('baby-others-chooser-name');
      if (nameEl) nameEl.textContent = babyName;

      const modal = document.getElementById('babyOthersChooser');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyOthersChooser() {
      const modal = document.getElementById('babyOthersChooser');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function backToBabyRegistrationChooser() {
      closeBabyOthersChooser();
      openBabyRegistrationChooserFromDay();
    }

    // 5A. MODAL INDIVIDUAL UNIFICADO: VACUNAS CON FECHA
    function openBabyVaccineQuickModal(presetDateKey = null, presetVaccineId = null) {
      closeBabyOthersChooser();
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyVaccineQuickModal');
      const form = document.getElementById('babyVaccineQuickModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyVaccineQuickBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const selectEl = document.getElementById('babyVaccineQuickSelect');
      if (selectEl && btState && btState.health && Array.isArray(btState.health.vaccines)) {
        const vaccines = btState.health.vaccines;
        let optionsHtml = '';
        let firstPendingId = '';
        vaccines.forEach(v => {
          if (!v.done && !firstPendingId) firstPendingId = v.id;
          const statusIcon = v.done ? '✅' : '⏳';
          const dateSuffix = v.done && v.date ? ` [Aplicada: ${v.date}]` : '';
          optionsHtml += `<option value="${escapeHtml(v.id)}">${statusIcon} ${escapeHtml(v.name)} (${escapeHtml(v.age)})${escapeHtml(dateSuffix)}</option>`;
        });
        optionsHtml += `<option value="__custom__">➕ Agregar nueva vacuna personalizada...</option>`;
        selectEl.innerHTML = optionsHtml;
        if (presetVaccineId && vaccines.some(v => v.id === presetVaccineId)) {
          selectEl.value = presetVaccineId;
        } else if (firstPendingId) {
          selectEl.value = firstPendingId;
        }
      }

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babyVaccineQuickDate');
      if (dateInput) dateInput.value = defaultDate;

      handleBabyVaccineQuickSelectChange(defaultDate);

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyVaccineQuickModal() {
      const modal = document.getElementById('babyVaccineQuickModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function handleBabyVaccineQuickSelectChange(defaultDateOverride = null) {
      const selectEl = document.getElementById('babyVaccineQuickSelect');
      const customBox = document.getElementById('babyVaccineQuickCustomContainer');
      const customName = document.getElementById('babyVaccineQuickCustomName');
      const dateInput = document.getElementById('babyVaccineQuickDate');
      const locInput = document.getElementById('babyVaccineQuickLocation');
      const notesInput = document.getElementById('babyVaccineQuickNotes');
      const unmarkBtn = document.getElementById('babyVaccineQuickUnmarkBtn');
      const titleEl = document.getElementById('babyVaccineQuickModalTitle');

      if (!selectEl) return;
      const val = selectEl.value;
      const isCustom = val === '__custom__';
      if (customBox) customBox.classList.toggle('hidden', !isCustom);
      if (customName) customName.required = isCustom;

      if (!isCustom) {
        const { baby: btState } = getActiveBabyObjectSafe();
        const vax = btState?.health?.vaccines?.find(x => x.id === val);
        const fallbackDate = defaultDateOverride || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        if (vax) {
          const isCustomVax = String(vax.id || '').startsWith('v_custom_');
          if (dateInput) dateInput.value = vax.date || fallbackDate;
          if (locInput) locInput.value = vax.location || '';
          if (notesInput) notesInput.value = vax.notes || '';
          if (unmarkBtn) {
            unmarkBtn.classList.toggle('hidden', !vax.done && !isCustomVax);
            unmarkBtn.textContent = isCustomVax && !vax.done ? 'Eliminar Vacuna' : (isCustomVax ? 'Desmarcar / Eliminar' : 'Marcar Pendiente');
          }
          if (titleEl) titleEl.textContent = vax.done ? 'Editar Vacunación' : 'Registrar Vacuna con Fecha';
        }
      } else {
        if (locInput) locInput.value = '';
        if (notesInput) notesInput.value = '';
        if (unmarkBtn) unmarkBtn.classList.add('hidden');
        if (titleEl) titleEl.textContent = 'Nueva Vacuna Personalizada';
      }
    }

    function unmarkBabyVaccineFromQuickModal() {
      const selectEl = document.getElementById('babyVaccineQuickSelect');
      if (!selectEl || selectEl.value === '__custom__') return;
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      const vax = btState?.health?.vaccines?.find(x => x.id === selectEl.value);
      if (!vax) return;
      const isCustomVax = String(vax.id || '').startsWith('v_custom_');
      if (isCustomVax && !vax.done) {
        if (typeof window.recordBtDeletedId === 'function') window.recordBtDeletedId(vax.id);
        btState.health.vaccines = btState.health.vaccines.filter(x => x.id !== vax.id);
        persistBabyTrackerStoreSafe(store);
        closeBabyVaccineQuickModal();
        renderAll();
        showToast('Vacuna eliminada', `${vax.name} fue eliminada de la lista.`, 'fa-trash-can', 'text-amber-400');
        return;
      }
      const dateVal = document.getElementById('babyVaccineQuickDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      vax.done = false;
      vax.date = '';
      vax.location = '';
      vax.notes = '';
      persistBabyTrackerStoreSafe(store);
      closeBabyVaccineQuickModal();
      renderAll();
      showToast('Vacuna desmarcada', `${vax.name} marcada como pendiente.`, 'fa-syringe', 'text-amber-400');
    }

    function saveBabyVaccineFromQuickModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) return;

      const selectVal = document.getElementById('babyVaccineQuickSelect')?.value;
      const dateVal = document.getElementById('babyVaccineQuickDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const locVal = (document.getElementById('babyVaccineQuickLocation')?.value || '').trim();
      const notesVal = (document.getElementById('babyVaccineQuickNotes')?.value || '').trim();

      if (!btState.health) btState.health = {};
      if (!Array.isArray(btState.health.vaccines)) btState.health.vaccines = [];

      let vaxName = 'Vacuna';
      if (selectVal === '__custom__') {
        const customName = (document.getElementById('babyVaccineQuickCustomName')?.value || '').trim();
        const customAge = (document.getElementById('babyVaccineQuickCustomAge')?.value || '').trim() || 'Extra';
        if (!customName) {
          showToast('Campo requerido', 'Ingresa el nombre de la vacuna.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        vaxName = customName;
        btState.health.vaccines.push({
          id: 'v_custom_' + Date.now(),
          name: customName,
          age: customAge,
          done: true,
          date: dateVal,
          location: locVal,
          notes: notesVal
        });
      } else {
        const vax = btState.health.vaccines.find(x => x.id === selectVal);
        if (!vax) return;
        vaxName = vax.name;
        vax.done = true;
        vax.date = dateVal;
        vax.location = locVal;
        vax.notes = notesVal;
      }

      if (!Array.isArray(btState.health.logs)) btState.health.logs = [];
      btState.health.logs.unshift({
        id: 'hl_vax_' + Date.now(),
        date: dateVal,
        time: getCurrentHHMM(),
        type: 'Vacuna',
        value: vaxName,
        note: `${locVal ? locVal + ' - ' : ''}${notesVal || 'Aplicada'}`
      });

      persistBabyTrackerStoreSafe(store);
      closeBabyVaccineQuickModal();
      renderAll();

      showToast('Vacuna Registrada', `${vaxName} registrada con fecha ${dateVal} para ${bName}.`, 'fa-syringe', 'text-emerald-400');
    }

    // 5B. MODAL INDIVIDUAL: CURVA DE CRECIMIENTO
    function openBabyGrowthQuickModal(presetDateKey = null) {
      closeBabyOthersChooser();
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyGrowthQuickModal');
      const form = document.getElementById('babyGrowthQuickModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyGrowthQuickBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babyGrowthQuickDate');
      if (dateInput) dateInput.value = defaultDate;

      const labelInput = document.getElementById('babyGrowthQuickLabel');
      if (labelInput) {
        const parts = defaultDate.split('-');
        labelInput.value = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0].slice(-2)}` : 'Control';
      }

      if (btState && btState.health) {
        const wInput = document.getElementById('babyGrowthQuickWeight');
        const hInput = document.getElementById('babyGrowthQuickHeight');
        const headInput = document.getElementById('babyGrowthQuickHead');
        if (wInput && btState.health.weightKg !== null) wInput.value = btState.health.weightKg;
        if (hInput && btState.health.heightCm !== null) hInput.value = btState.health.heightCm;
        if (headInput && btState.health.headCm !== null) headInput.value = btState.health.headCm;
      }

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyGrowthQuickModal() {
      const modal = document.getElementById('babyGrowthQuickModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabyGrowthFromQuickModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) return;

      const dateVal = document.getElementById('babyGrowthQuickDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const label = (document.getElementById('babyGrowthQuickLabel')?.value || '').trim() || dateVal;
      const weight = parseFloat(document.getElementById('babyGrowthQuickWeight')?.value);
      const height = parseFloat(document.getElementById('babyGrowthQuickHeight')?.value);
      const head = parseFloat(document.getElementById('babyGrowthQuickHead')?.value);

      if (isNaN(weight) || isNaN(height) || isNaN(head)) {
        showToast('Datos incompletos', 'Ingresa peso, altura y perímetro cefálico válidos.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const wRounded = Math.round(weight * 10) / 10;
      const hRounded = Math.round(height * 10) / 10;
      const headRounded = Math.round(head * 10) / 10;

      if (!Array.isArray(btState.growth)) btState.growth = [];
      btState.growth.push({
        id: 'g_' + Date.now(),
        date: dateVal,
        label,
        weight: wRounded,
        height: hRounded,
        head: headRounded
      });

      if (!btState.health) btState.health = {};
      btState.health.weightKg = wRounded;
      btState.health.heightCm = hRounded;
      btState.health.headCm = headRounded;

      if (!Array.isArray(btState.health.logs)) btState.health.logs = [];
      btState.health.logs.unshift({
        id: 'hl_growth_' + Date.now(),
        date: dateVal,
        time: getCurrentHHMM(),
        type: 'Crecimiento',
        value: `${wRounded} kg · ${hRounded} cm · PC ${headRounded} cm`,
        note: `Etapa: ${label}`
      });

      persistBabyTrackerStoreSafe(store);
      closeBabyGrowthQuickModal();
      renderAll();

      showToast('Curva Actualizada', `Medición (${wRounded} kg, ${hRounded} cm) guardada para ${bName}.`, 'fa-chart-line', 'text-sky-400');
    }

    // 5C. MODAL INDIVIDUAL: HITOS DEL DESARROLLO
    function openBabyMilestoneQuickModal(presetDateKey = null) {
      closeBabyOthersChooser();
      closeBabyRegistrationChooser();
      const { baby: btState, name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babyMilestoneQuickModal');
      const form = document.getElementById('babyMilestoneQuickModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babyMilestoneQuickBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const selectEl = document.getElementById('babyMilestoneQuickSelect');
      if (selectEl) {
        const milestones = (btState && btState.development && Array.isArray(btState.development.milestones))
          ? btState.development.milestones
          : [];
        let optionsHtml = `<option value="__new__">➕ Crear nuevo hito personalizado...</option>`;
        let firstPendingId = '';
        milestones.forEach(m => {
          if (!m.done && !firstPendingId) firstPendingId = m.id;
          const icon = m.done ? '✅' : '⏳';
          optionsHtml += `<option value="${escapeHtml(m.id)}">${icon} ${escapeHtml(m.title)} (${escapeHtml(m.category)})</option>`;
        });
        selectEl.innerHTML = optionsHtml;
        selectEl.value = firstPendingId || '__new__';
      }

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babyMilestoneQuickDate');
      if (dateInput) dateInput.value = defaultDate;

      const statusSelect = document.getElementById('babyMilestoneQuickStatus');
      if (statusSelect) statusSelect.value = 'done';

      handleBabyMilestoneQuickSelectChange();

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabyMilestoneQuickModal() {
      const modal = document.getElementById('babyMilestoneQuickModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function handleBabyMilestoneQuickSelectChange() {
      const selectEl = document.getElementById('babyMilestoneQuickSelect');
      const newContainer = document.getElementById('babyMilestoneQuickNewContainer');
      const titleInput = document.getElementById('babyMilestoneQuickTitle');
      if (!selectEl || !newContainer) return;

      const isNew = selectEl.value === '__new__';
      newContainer.classList.toggle('hidden', !isNew);
      if (titleInput) {
        titleInput.required = isNew;
        if (isNew) titleInput.focus();
      }
    }

    function saveBabyMilestoneFromQuickModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) return;

      const selectVal = document.getElementById('babyMilestoneQuickSelect')?.value;
      const dateVal = document.getElementById('babyMilestoneQuickDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const isDone = (document.getElementById('babyMilestoneQuickStatus')?.value || 'done') === 'done';

      if (!btState.development) btState.development = { milestones: [] };
      if (!Array.isArray(btState.development.milestones)) btState.development.milestones = [];

      let milestoneTitle = '';
      if (selectVal === '__new__') {
        const customTitle = (document.getElementById('babyMilestoneQuickTitle')?.value || '').trim();
        const customCategory = document.getElementById('babyMilestoneQuickCategory')?.value || 'Motricidad Gruesa';
        if (!customTitle) {
          showToast('Campo requerido', 'Ingresa el título del nuevo hito.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        milestoneTitle = customTitle;
        btState.development.milestones.push({
          id: 'm_' + Date.now(),
          title: customTitle,
          category: customCategory,
          done: isDone,
          date: dateVal
        });
      } else {
        const m = btState.development.milestones.find(x => x.id === selectVal);
        if (!m) return;
        milestoneTitle = m.title;
        m.done = isDone;
        m.date = dateVal;
      }

      persistBabyTrackerStoreSafe(store);
      closeBabyMilestoneQuickModal();
      renderAll();

      showToast('Hito Guardado', `"${milestoneTitle}" registrado como ${isDone ? 'logrado' : 'pendiente'} para ${bName}.`, 'fa-star', 'text-amber-400');
    }

    // Helpers para calcular y formatear sueño en Horas y Minutos (ej. 1h 30m, 0h 45m)
    function getBabySleepEntryMinutes(s) {
      if (!s || typeof s !== 'object') return 0;
      if (Number.isFinite(Number(s.totalMinutes)) && Number(s.totalMinutes) > 0) {
        return Math.round(Number(s.totalMinutes));
      }
      if (s.hoursInt !== undefined || s.minsInt !== undefined) {
        const hm = (Math.max(0, parseInt(s.hoursInt, 10) || 0) * 60) + Math.max(0, parseInt(s.minsInt, 10) || 0);
        if (hm > 0) return hm;
      }
      if (typeof s.start === 'string' && typeof s.end === 'string') {
        const mStart = s.start.match(/^(\d{1,2}):(\d{2})$/);
        const mEnd = s.end.match(/^(\d{1,2}):(\d{2})$/);
        if (mStart && mEnd) {
          let diff = (parseInt(mEnd[1], 10) * 60 + parseInt(mEnd[2], 10)) - (parseInt(mStart[1], 10) * 60 + parseInt(mStart[2], 10));
          if (diff < 0) diff += 1440;
          if (diff > 0) {
            const rawHoursMins = Math.round((Number(s.hours) || 0) * 60);
            if (!rawHoursMins || Math.abs(diff - rawHoursMins) <= 10) {
              return diff;
            }
          }
        }
      }
      const h = Number(s.hours) || 0;
      return Math.max(0, Math.round(h * 60));
    }

    function formatBabySleepHm(totalMinutes) {
      const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return `${h}h ${m}m`;
    }
    window.getBabySleepEntryMinutes = getBabySleepEntryMinutes;
    window.formatBabySleepHm = formatBabySleepHm;

    // 5D. MODAL INDIVIDUAL: SUEÑO DEL BEBÉ
    function openBabySleepQuickModal(presetDateKey = null) {
      closeBabyOthersChooser();
      closeBabyRegistrationChooser();
      const { name: babyName } = getActiveBabyObjectSafe();

      const modal = document.getElementById('babySleepQuickModal');
      const form = document.getElementById('babySleepQuickModalForm');
      if (form) form.reset();

      const nameInput = document.getElementById('babySleepQuickBabyName');
      if (nameInput) nameInput.value = `👶 ${babyName}`;

      const fallbackDate = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const defaultDate = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)) ? presetDateKey : fallbackDate;

      const dateInput = document.getElementById('babySleepQuickDate');
      if (dateInput) dateInput.value = defaultDate;

      const startInput = document.getElementById('babySleepQuickStart');
      if (startInput) startInput.value = getCurrentHHMM();

      const hoursInput = document.getElementById('babySleepQuickHours');
      if (hoursInput) hoursInput.value = '1';
      const minsInput = document.getElementById('babySleepQuickMinutes');
      if (minsInput) minsInput.value = '30';

      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeBabySleepQuickModal() {
      const modal = document.getElementById('babySleepQuickModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function saveBabySleepFromQuickModal(e) {
      e.preventDefault();
      const { store, baby: btState, name: bName } = getActiveBabyObjectSafe();
      if (!btState) return;

      const type = document.getElementById('babySleepQuickType')?.value || 'Siesta';
      const hoursVal = Math.max(0, parseInt(document.getElementById('babySleepQuickHours')?.value, 10) || 0);
      const minsVal = Math.max(0, parseInt(document.getElementById('babySleepQuickMinutes')?.value, 10) || 0);
      const totalMinutes = hoursVal * 60 + minsVal;
      const dateVal = document.getElementById('babySleepQuickDate')?.value || formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const startVal = document.getElementById('babySleepQuickStart')?.value || getCurrentHHMM();
      const noteVal = (document.getElementById('babySleepQuickNote')?.value || '').trim() || 'Sesión de sueño';

      if (totalMinutes <= 0) {
        showToast('Tiempo requerido', 'Ingresa al menos 1 minuto de sueño.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const hoursInt = Math.floor(totalMinutes / 60);
      const minsInt = totalMinutes % 60;
      const hours = Math.round((totalMinutes / 60) * 100) / 100;
      if (!btState.sleep) btState.sleep = { entries: [] };
      if (!Array.isArray(btState.sleep.entries)) btState.sleep.entries = [];

      btState.sleep.entries.push({
        id: 's_' + Date.now(),
        date: dateVal,
        type,
        start: startVal,
        end: '',
        hours,
        hoursInt,
        minsInt,
        totalMinutes,
        note: noteVal
      });

      persistBabyTrackerStoreSafe(store);
      closeBabySleepQuickModal();
      renderAll();

      showToast('Sueño Registrado', `${type} (${formatBabySleepHm(totalMinutes)}) guardado para ${bName}.`, 'fa-moon', 'text-indigo-400');
    }

    function handleHealthControlTypeOtherChange() {
      const checkbox = document.getElementById('healthControlTypeOtherCheckbox');
      const container = document.getElementById('healthControlOtherTypeContainer');
      const input = document.getElementById('healthControlOtherTypeText');
      if (!checkbox || !container) return;
      const isChecked = checkbox.checked;
      container.classList.toggle('hidden', !isChecked);
      if (isChecked && input) {
        input.focus();
      } else if (input) {
        input.value = '';
      }
    }

    function openHealthControlForm(controlId = null, presetDateKey = null) {
      closeHealthRegistrationChooser();
      switchMedRegistration('control');
      const form = document.querySelector('#healthControlModal form');
      form.reset();
      editingHealthControlId = controlId;
      const control = controlId ? healthControls.find(item => item.id === controlId) : null;
      if (controlId && !control) {
        showToast('No se pudo editar', 'No se encontró el control seleccionado.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      if (control) {
        document.getElementById('healthControlPerson').value = control.person || '';
        document.getElementById('healthControlLocation').value = control.location || '';
        document.getElementById('healthControlDate').value = control.date;
        document.getElementById('healthControlTime').value = control.time;
        document.getElementById('healthControlNotes').value = control.notes || '';
        const selectedTypes = Array.isArray(control.type) ? control.type : [control.type];
        selectedTypes.forEach(type => {
          const typeCheckbox = document.querySelector(`input[name="healthControlType"][value="${type}"]`);
          if (typeCheckbox) typeCheckbox.checked = true;
        });
        const hasOther = selectedTypes.includes('other');
        const otherContainer = document.getElementById('healthControlOtherTypeContainer');
        const otherInput = document.getElementById('healthControlOtherTypeText');
        if (otherContainer) otherContainer.classList.toggle('hidden', !hasOther);
        if (otherInput) otherInput.value = control.customType || '';
        const hcAlEn = document.getElementById('healthControlAlarmEnabled');
        const hcAlWrap = document.getElementById('healthControlAlarmTimeWrap');
        const hcAlTime = document.getElementById('healthControlAlarmTime');
        if (hcAlEn) hcAlEn.checked = !!control.alarmEnabled;
        if (hcAlWrap) hcAlWrap.classList.toggle('hidden', !control.alarmEnabled);
        if (hcAlTime) hcAlTime.value = control.alarmTime || control.time || '08:00';
      } else {
        const today = new Date();
        document.getElementById('healthControlDate').value = typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey)
          ? presetDateKey
          : formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
        document.getElementById('healthControlTime').value = '09:00';
        const hcP = document.getElementById('healthControlPerson');
        if (hcP && typeof window.getActiveHealthPatient === 'function') {
          const ap = window.getActiveHealthPatient();
          if (ap && ap.name) hcP.value = ap.name;
        }
        const otherContainer = document.getElementById('healthControlOtherTypeContainer');
        const otherInput = document.getElementById('healthControlOtherTypeText');
        if (otherContainer) otherContainer.classList.add('hidden');
        if (otherInput) otherInput.value = '';
        const hcAlEn = document.getElementById('healthControlAlarmEnabled');
        const hcAlWrap = document.getElementById('healthControlAlarmTimeWrap');
        const hcAlTime = document.getElementById('healthControlAlarmTime');
        if (hcAlEn) hcAlEn.checked = false;
        if (hcAlWrap) hcAlWrap.classList.add('hidden');
        if (hcAlTime) hcAlTime.value = '08:00';
      }
      document.querySelector('#healthControlModalTitle span').textContent = control ? 'Editar control de salud' : 'Nuevo control de salud';
      const _editCtrlObj = editingHealthControlId ? healthControls.find(c => c.id === editingHealthControlId) : null;
      populateHealthPatientSelect('healthControlPatientSelectWrap', 'healthControlPatientSelect', _editCtrlObj && _editCtrlObj.patientId);
      const modal = document.getElementById('healthControlModal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      document.getElementById('healthControlPerson').focus();
    }

    function closeHealthControlForm() {
      const modal = document.getElementById('healthControlModal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      editingHealthControlId = null;
    }

    function persistHealthControls() {
      try {
        localStorage.setItem(STORAGE_KEY_CONTROLS, JSON.stringify(healthControls));
        if (typeof window.triggerAllRoomsSync === 'function') window.triggerAllRoomsSync();
        if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
        return true;
      } catch (error) {
        console.error('No se pudieron guardar los controles de salud.', error);
        showToast('No se pudo guardar', 'Revisa el espacio disponible del navegador e inténtalo nuevamente.', 'fa-triangle-exclamation', 'text-red-400');
        return false;
      }
    }

    function saveHealthControl(event) {
      event.preventDefault();
      const person = document.getElementById('healthControlPerson').value.trim();
      const date = document.getElementById('healthControlDate').value;
      const time = document.getElementById('healthControlTime').value;
      const types = Array.from(document.querySelectorAll('input[name="healthControlType"]:checked'), input => input.value);
      if (!person || !date || !time) return;
      if (types.length === 0) {
        showToast('Selecciona un tipo', 'Elige cita médica, examen u otros.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const otherChecked = types.includes('other');
      const otherInput = document.getElementById('healthControlOtherTypeText');
      const customType = otherChecked ? (otherInput ? otherInput.value.trim() : '') : '';
      if (otherChecked && !customType) {
        showToast('Especifica el control', 'Escribe el tipo de control en el espacio de Otros.', 'fa-triangle-exclamation', 'text-amber-400');
        if (otherInput) otherInput.focus();
        return;
      }

      const previousIndex = healthControls.findIndex(control => control.id === editingHealthControlId);
      const previousControl = previousIndex >= 0 ? healthControls[previousIndex] : null;
      const control = {
        ...(previousControl || {}),
        id: previousControl ? previousControl.id : generateId('control'),
        name: 'Control de salud',
        patientId: document.getElementById('healthControlPatientSelect')?.value || (typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1'),
        person,
        type: types,
        customType: customType,
        date,
        time,
        location: document.getElementById('healthControlLocation').value.trim(),
        notes: document.getElementById('healthControlNotes').value.trim(),
        alarmEnabled: !!document.getElementById('healthControlAlarmEnabled')?.checked,
        alarmTime: document.getElementById('healthControlAlarmTime')?.value || time || '08:00',
        updatedAt: typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now()
      };
      if (previousIndex >= 0) healthControls[previousIndex] = control;
      else healthControls.push(control);
      if (!persistHealthControls()) {
        if (previousControl) healthControls[previousIndex] = previousControl;
        else healthControls.pop();
        return;
      }

      closeHealthControlForm();
      renderUpcomingHealthControls();
      renderHealthControlStats();
      refreshPrimaryCalendarMarkers();
      showToast(previousControl ? 'Control actualizado' : 'Control registrado', previousControl ? 'Se guardaron los cambios.' : 'Se agregó a tus próximos controles.', 'fa-circle-check', 'text-indigo-300');
    }

    function formatHealthControlDate(dateKey, options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
      const [year, month, day] = dateKey.split('-').map(Number);
      return createLocalDate(year, month - 1, day).toLocaleDateString('es-ES', options);
    }

    const BT_CONTROL_SPECIALTIES = {
      cita_medica: {
        label: 'Cita médica (Pediatría / General)',
        name: 'Cita médica',
        short: 'Cita médica',
        icon: 'fa-user-doctor',
        badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
      },
      examenes: {
        label: 'Exámenes clínicos / Laboratorio',
        name: 'Exámenes',
        short: 'Exámenes',
        icon: 'fa-calendar-check',
        badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40'
      },
      nutricionista: {
        label: 'Nutricionista infantil',
        name: 'Nutricionista',
        short: 'Nutricionista',
        icon: 'fa-apple-whole',
        badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
      },
      dentista: {
        label: 'Dentista / Odontopediatría',
        name: 'Dentista',
        short: 'Dentista',
        icon: 'fa-tooth',
        badge: 'bg-teal-500/20 text-teal-300 border-teal-500/40'
      },
      traumatologo: {
        label: 'Traumatólogo / Ortopedia',
        name: 'Traumatólogo',
        short: 'Traumatólogo',
        icon: 'fa-bone',
        badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40'
      },
      otro: {
        label: 'Otro control médico especializado',
        name: 'Control médico',
        short: 'Control médico',
        icon: 'fa-stethoscope',
        badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40'
      }
    };
    window.BT_CONTROL_SPECIALTIES = BT_CONTROL_SPECIALTIES;

    function getBabyTrackerDataSafe() {
      try {
        if (typeof window.getBabyTrackerState === 'function') {
          const st = window.getBabyTrackerState();
          if (st && Array.isArray(st.babies)) return st;
        }
        const raw = localStorage.getItem('baby_tracker_multi_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.babies)) return parsed;
        }
      } catch (e) {
        console.error('Error fetching baby tracker state', e);
      }
      return null;
    }
    window.getBabyTrackerDataSafe = getBabyTrackerDataSafe;

    function getMedicationDoseTimesForDate(startDateKey, startTime, durationDays, frequencyHours, dateKey) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(startDateKey || ''))) return [];
      const [sy, sm, sd] = startDateKey.split('-').map(Number);
      const [ty, tm, td] = dateKey.split('-').map(Number);
      const startDay = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
      const targetDay = new Date(ty, tm - 1, td, 0, 0, 0, 0);
      const duration = Math.max(1, Number(durationDays) || 1);
      const endDay = new Date(startDay);
      endDay.setDate(endDay.getDate() + duration);
      if (targetDay < startDay || targetDay >= endDay) return [];

      const [hour, minute] = String(startTime || '08:00').split(':').map(Number);
      const firstDose = new Date(sy, sm - 1, sd, Number(hour) || 0, Number(minute) || 0, 0, 0);
      const intervalMs = (Number(frequencyHours) || 24) * 60 * 60 * 1000;
      if (!(intervalMs > 0)) return [];

      const targetStart = new Date(ty, tm - 1, td, 0, 0, 0, 0).getTime();
      const targetEnd = new Date(ty, tm - 1, td + 1, 0, 0, 0, 0).getTime();
      const firstMs = firstDose.getTime();
      const firstIndex = Math.max(0, Math.ceil((targetStart - firstMs) / intervalMs));
      const lastIndex = Math.floor((targetEnd - 1 - firstMs) / intervalMs);
      const times = [];

      for (let index = firstIndex; index <= lastIndex && times.length < 100; index++) {
        const doseDate = new Date(firstMs + index * intervalMs);
        times.push(String(doseDate.getHours()).padStart(2, '0') + ':' +
          String(doseDate.getMinutes()).padStart(2, '0'));
      }
      return times;
    }

    function getBabyDosesForDate(baby, dateKey) {
      if (!baby || !baby.health || !Array.isArray(baby.health.medications)) return [];
      const doses = [];
      baby.health.medications.forEach(med => {
        const times = getMedicationDoseTimesForDate(
          med.startDate, med.time || '08:00', med.duration, med.frequency, dateKey
        );
        times.forEach(timeStr => {
          doses.push({ doseId: `${med.id}_${timeStr}`, med, time: timeStr, dateKey });
        });
      });
      return doses.sort((a, b) => a.time.localeCompare(b.time));
    }
    window.getBabyDosesForDate = getBabyDosesForDate;

    function getHealthControlsForDate(dateKey, respectCalendarVisibility = false) {
      const hiddenPats = respectCalendarVisibility ? getHiddenCalendarPatientIdsSet() : null;
      const controls = healthControls
        .filter(control => control.date === dateKey && (!hiddenPats || !hiddenPats.has((control && control.patientId) || 'pat_1')))
        .map(c => ({ ...c, isBaby: false }));

      const bt = getBabyTrackerDataSafe();
      if (bt && Array.isArray(bt.babies)) {
        bt.babies.forEach((baby, bIdx) => {
          if (respectCalendarVisibility && baby && baby.profile && baby.profile.showInCalendar === false) return;
          const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
          const bControls = (baby.health && Array.isArray(baby.health.medicalControls)) ? baby.health.medicalControls : [];
          bControls.forEach(bc => {
            if (bc && bc.date === dateKey) {
              const spec = (typeof BT_CONTROL_SPECIALTIES !== 'undefined' && BT_CONTROL_SPECIALTIES[bc.type]) || { name: 'Control médico', short: 'Control' };
              const specName = bc.type === 'otro' && bc.customType ? bc.customType : (spec.name || 'Control médico');
              controls.push({
                id: bc.id,
                date: bc.date,
                time: bc.time || '10:00',
                person: `👶 ${bName}`,
                name: `Control de ${bName}`,
                doctor: bc.doctor || '',
                location: bc.doctor || '',
                notes: bc.notes || '',
                type: [bc.type || 'cita_medica'],
                customType: specName,
                attended: bc.attended === true,
                isBaby: true,
                babyId: baby.id,
                babyName: bName
              });
            }
          });
        });
      }

      return controls.sort((a, b) => a.time.localeCompare(b.time));
    }

    function formatHealthControlTypes(control) {
      const types = Array.isArray(control.type) ? control.type : control.type ? [control.type] : [];
      return types.map(type => {
        if (type === 'exam') return 'Examen';
        if (type === 'appointment') return 'Cita médica';
        if (type === 'other') return control.customType || 'Otro control';
        return type;
      }).join(' y ');
    }

    function getAllUnifiedHealthControls(includeBaby = true) {
      const list = healthControls.map(c => ({ ...c, isBaby: false }));
      const bt = includeBaby ? getBabyTrackerDataSafe() : null;
      if (bt && Array.isArray(bt.babies)) {
        bt.babies.forEach((baby, bIdx) => {
          if (respectCalendarVisibility && baby && baby.profile && baby.profile.showInCalendar === false) return;
          const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
          const bControls = (baby.health && Array.isArray(baby.health.medicalControls)) ? baby.health.medicalControls : [];
          bControls.forEach(bc => {
            if (!bc || !bc.date) return;
            const spec = (typeof BT_CONTROL_SPECIALTIES !== 'undefined' && BT_CONTROL_SPECIALTIES[bc.type]) || { name: 'Control médico', short: 'Control' };
            const specName = bc.type === 'otro' && bc.customType ? bc.customType : (spec.name || 'Control médico');
            const mappedType = bc.type === 'examenes' ? 'exam' : (bc.type === 'cita_medica' ? 'appointment' : 'other');
            list.push({
              id: bc.id,
              date: bc.date,
              time: bc.time || '10:00',
              person: `👶 ${bName}`,
              name: `Control de ${bName}`,
              location: bc.doctor || '',
              notes: bc.notes || '',
              type: [mappedType],
              customType: specName,
              attended: bc.attended === true,
              isBaby: true,
              babyId: baby.id
            });
          });
        });
      }
      return list;
    }

    function renderUpcomingHealthControls() {
      if (typeof window.renderHealthPatientsBar === 'function') window.renderHealthPatientsBar();
      const container = document.getElementById('upcomingHealthControlsList');
      if (!container) return;
      const today = new Date();
      const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const upcomingControls = getAllUnifiedHealthControls(false)
        .filter(control => control.date >= todayKey && control.attended !== true && ((control.patientId || 'pat_1') === activePatId))
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

      renderPastHealthControls(activePatId, todayKey);
      const displayControls = upcomingControls;
      if (displayControls.length === 0) {
        container.innerHTML = '<div class="text-center py-4 bg-slate-900/50 rounded-xl border border-slate-800"><p class="text-xs text-slate-500">No tienes próximos controles pendientes.</p></div>';
        return;
      }

      container.innerHTML = displayControls.map(control => {
        const attended = control.attended === true;
        const label = escapeHtml(control.person || control.name);
        const typeDesc = control.isBaby ? escapeHtml(control.customType || 'Control pediátrico') : escapeHtml(formatHealthControlTypes(control));
        return `
        <div class="p-3 rounded-xl border ${attended ? 'border-emerald-500/50 bg-emerald-950/20' : 'border-indigo-800/50 bg-indigo-950/20'}">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h4 class="font-bold text-xs text-slate-100"><i class="fa-solid ${control.isBaby ? 'fa-baby text-sky-300' : 'fa-user text-indigo-300'} mr-1"></i>${label}</h4>
              ${typeDesc ? `<p class="mt-1 text-[11px] text-indigo-300">${typeDesc}</p>` : ''}
              <p class="mt-1 text-[11px] text-indigo-200">${escapeHtml(formatHealthControlDate(control.date))} · ${escapeHtml(formatTime(control.time))}</p>
              ${control.location ? `<p class="mt-1 text-[11px] text-slate-300"><i class="fa-solid fa-location-dot mr-1 text-indigo-300"></i>${escapeHtml(control.location)}</p>` : ''}
              ${control.notes ? `<p class="mt-1 text-[11px] text-slate-400 whitespace-pre-wrap">${escapeHtml(control.notes)}</p>` : ''}
            </div>
            <div class="flex shrink-0 items-center">
              <button type="button" onclick="${control.isBaby ? `openBabyControlModal(${jsArg(control.date)}, ${jsArg(control.id)})` : `openHealthControlForm(${jsArg(control.id)})`}" aria-label="Editar control de ${label}" class="p-2 text-slate-500 hover:text-indigo-300"><i class="fa-solid fa-pen"></i></button>
              <button type="button" onclick="deleteHealthControl(${jsArg(control.id)}, ${control.isBaby ? 'true' : 'false'}, ${jsArg(control.babyId || '')})" aria-label="Eliminar control de ${label}" class="p-2 text-slate-500 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button>
            </div>
          </div>
          <button type="button" onclick="toggleHealthControlAttended(${jsArg(control.id)}, ${control.isBaby ? 'true' : 'false'}, ${jsArg(control.babyId || '')})" aria-pressed="${attended}" class="mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold border transition-all active:scale-95 ${attended ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300' : 'bg-indigo-500/10 border-indigo-500/40 text-indigo-200 hover:bg-indigo-500/20'}">
            <i class="fa-solid ${attended ? 'fa-circle-check' : 'fa-circle'}"></i>
            <span>${attended ? 'Asistió al control' : 'Marcar como asistido'}</span>
          </button>
        </div>
      `;
      }).join('');
    }

    function renderPastHealthControls(activePatId, todayKey) {
      const pastContainer = document.getElementById('pastHealthControlsList');
      if (!pastContainer) return;
      const pastControls = getAllUnifiedHealthControls(false)
        .filter(control => (control.date < todayKey || control.attended === true) && ((control.patientId || 'pat_1') === activePatId))
        .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
      if (pastControls.length === 0) {
        pastContainer.innerHTML = '<div class="text-center py-3 bg-slate-900/50 rounded-xl border border-slate-800"><p class="text-xs text-slate-500">Aún no hay controles realizados o pasados para este perfil.</p></div>';
        return;
      }
      pastContainer.innerHTML = pastControls.map(control => {
        const attended = control.attended === true;
        const label = escapeHtml(control.person || control.name);
        const typeDesc = escapeHtml(formatHealthControlTypes(control));
        return `
        <div class="p-3 rounded-xl border ${attended ? 'border-emerald-500/40 bg-emerald-950/15' : 'border-slate-700/70 bg-slate-900/70'}">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <h4 class="font-bold text-xs text-slate-100"><i class="fa-solid fa-user text-indigo-300 mr-1"></i>${label}</h4>
                <span class="px-1.5 py-0.5 rounded text-[9px] font-bold ${attended ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-700/60 text-slate-300'}">${attended ? '✔ Asistió' : 'Pasado'}</span>
              </div>
              ${typeDesc ? `<p class="mt-1 text-[11px] text-indigo-300">${typeDesc}</p>` : ''}
              <p class="mt-1 text-[11px] text-slate-200">${escapeHtml(formatHealthControlDate(control.date))} · ${escapeHtml(formatTime(control.time))}</p>
              ${control.location ? `<p class="mt-1 text-[11px] text-slate-300"><i class="fa-solid fa-location-dot mr-1 text-indigo-300"></i>${escapeHtml(control.location)}</p>` : ''}
              ${control.notes ? `<p class="mt-1 text-[11px] text-slate-400 whitespace-pre-wrap">${escapeHtml(control.notes)}</p>` : ''}
            </div>
            <div class="flex shrink-0 items-center">
              <button type="button" onclick="openHealthControlForm(${jsArg(control.id)})" aria-label="Editar control de ${label}" class="p-2 text-slate-400 hover:text-indigo-300"><i class="fa-solid fa-pen"></i></button>
              <button type="button" onclick="deleteHealthControl(${jsArg(control.id)}, false, '')" aria-label="Eliminar control de ${label}" class="p-2 text-slate-400 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button>
            </div>
          </div>
          <button type="button" onclick="toggleHealthControlAttended(${jsArg(control.id)}, false, '')" aria-pressed="${attended}" class="mt-2 w-full flex items-center justify-center gap-2 py-1.5 rounded-lg text-[11px] font-bold border transition-all active:scale-95 ${attended ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'}">
            <i class="fa-solid ${attended ? 'fa-circle-check' : 'fa-circle'}"></i>
            <span>${attended ? 'Asistió al control' : 'Marcar como asistido'}</span>
          </button>
        </div>`;
      }).join('');
    }

    function deleteHealthControl(id, isBaby = false, babyId = '') {
      if (isBaby) {
        showConfirmModal('Eliminar control del bebé', '¿Deseas eliminar este control médico del bebé?', () => {
          const bt = getBabyTrackerDataSafe();
          if (bt && Array.isArray(bt.babies)) {
            const baby = bt.babies.find(b => b.id === babyId) || bt.babies[0];
            if (baby && baby.health && Array.isArray(baby.health.medicalControls)) {
              if (typeof window.recordBtDeletedId === 'function') window.recordBtDeletedId(id);
              baby.health.medicalControls = baby.health.medicalControls.filter(c => c.id !== id);
              persistBabyTrackerStoreSafe(bt);
              renderUpcomingHealthControls();
              renderHealthControlStats();
              refreshPrimaryCalendarMarkers();
              showToast('Control eliminado', 'El control médico del bebé fue eliminado.', 'fa-trash-can', 'text-amber-400');
            }
          }
        }, 'Eliminar');
        return;
      }
      const controlIndex = healthControls.findIndex(control => control.id === id);
      if (controlIndex < 0) return;
      showConfirmModal('Eliminar control', '¿Deseas eliminar este control de salud?', () => {
        if (typeof window.recordOmniTaskHubDeletion === 'function') window.recordOmniTaskHubDeletion('healthControls', id);
        const [deletedControl] = healthControls.splice(controlIndex, 1);
        if (!persistHealthControls()) {
          healthControls.splice(controlIndex, 0, deletedControl);
          return;
        }
        renderUpcomingHealthControls();
        renderHealthControlStats();
        refreshPrimaryCalendarMarkers();
        showToast('Control eliminado', 'El registro se eliminó correctamente.', 'fa-trash-can', 'text-amber-400');
      }, 'Eliminar');
    }

    function switchMedSubTab(tab) {
      if (tab !== 'hoy' && tab !== 'stats') return;
      if (tab !== 'stats') {
        const now = new Date();
        healthControlStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
        healthControlStatsMode = 'month';
      }
      activeHealthControlSubTab = tab;
      document.getElementById('healthControlSubTabs').classList.remove('hidden');
      document.getElementById('medicationSubTabs').classList.add('hidden');
      ['medSubViewHoy', 'medSubViewStats', 'medSubViewMeds', 'medicationViewToday', 'medicationViewStats'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });

      ['medSubTabHoy', 'medSubTabMeds'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.className = "flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all";
      });

      ['medRegistrationControl', 'medRegistrationMeds'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.className = "flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all";
      });
      document.getElementById('medRegistrationControl').className = "flex-1 py-1.5 rounded-lg font-bold bg-blue-600 text-white transition-all shadow";

      if (tab === 'hoy') {
        document.getElementById('medSubViewHoy').classList.remove('hidden');
        document.getElementById('medSubTabHoy').className = "flex-1 py-1.5 rounded-lg font-bold bg-blue-600 text-white transition-all shadow";
        renderUpcomingHealthControls();
      } else if (tab === 'stats') {
        document.getElementById('medSubViewStats').classList.remove('hidden');
        document.getElementById('medSubTabMeds').className = "flex-1 py-1.5 rounded-lg font-bold bg-blue-600 text-white transition-all shadow";
        renderHealthControlStats();
      }
      ['medSubViewHoy', 'medSubViewStats'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.scrollTop = 0;
      });
    }

    function switchMedRegistration(tab) {
      const now = new Date();
      const cycBox = document.getElementById('medSubViewCycle');
      const cycBtn = document.getElementById('medRegistrationCycle');
      if (cycBox) cycBox.classList.add('hidden');
      if (cycBtn) cycBtn.className = cycBtn.classList.contains('hidden')
        ? 'hidden flex-1 py-2 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all'
        : 'flex-1 py-2 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
      if (tab === 'cycle') {
        activeMedRegistration = 'cycle';
        document.getElementById('healthControlSubTabs').classList.add('hidden');
        document.getElementById('medicationSubTabs').classList.add('hidden');
        ['medSubViewHoy', 'medSubViewStats', 'medSubViewMeds', 'medicationViewToday', 'medicationViewStats'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.classList.add('hidden');
        });
        document.getElementById('medRegistrationControl').className = 'flex-1 py-2 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
        document.getElementById('medRegistrationMeds').className = 'flex-1 py-2 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
        if (cycBtn) cycBtn.className = 'flex-1 py-2 rounded-lg font-bold bg-rose-600 text-white transition-all shadow';
        if (cycBox) cycBox.classList.remove('hidden');
        if (typeof window.renderHealthCycleView === 'function') window.renderHealthCycleView();
        return;
      }
      if (tab === 'control') {
        if (activeMedRegistration !== 'control') {
          healthControlStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
          healthControlStatsMode = 'month';
        }
        activeMedRegistration = 'control';
        switchMedSubTab(activeHealthControlSubTab);
        return;
      }

      if (activeMedRegistration !== 'meds') {
        medStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
        medStatsMode = 'month';
      }
      activeMedRegistration = 'meds';
      document.getElementById('healthControlSubTabs').classList.add('hidden');
      document.getElementById('medicationSubTabs').classList.remove('hidden');
      ['medSubViewHoy', 'medSubViewStats', 'medSubViewMeds', 'medicationViewToday', 'medicationViewStats'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      document.getElementById('medRegistrationControl').className = "flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all";
      document.getElementById('medRegistrationMeds').className = "flex-1 py-1.5 rounded-lg font-bold bg-blue-600 text-white transition-all shadow";
      switchMedicationSubTab(activeMedicationSubTab);
    }

    function switchMedicationSubTab(tab) {
      if (!['today', 'treatments', 'stats'].includes(tab)) return;
      if (tab !== 'stats') {
        const now = new Date();
        medStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
        medStatsMode = 'month';
      }
      activeMedicationSubTab = tab;
      document.getElementById('healthControlSubTabs').classList.add('hidden');
      document.getElementById('medicationSubTabs').classList.remove('hidden');
      ['medSubViewHoy', 'medSubViewStats', 'medSubViewMeds', 'medicationViewToday', 'medicationViewStats'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      ['medicationTabToday', 'medicationTabTreatments', 'medicationTabStats'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.className = 'flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
      });

      const selectedTab = {
        today: ['medicationTabToday', 'medicationViewToday'],
        treatments: ['medicationTabTreatments', 'medSubViewMeds'],
        stats: ['medicationTabStats', 'medicationViewStats']
      }[tab];
      document.getElementById(selectedTab[0]).className = 'flex-1 py-1.5 rounded-lg font-bold bg-blue-600 text-white transition-all shadow';
      document.getElementById(selectedTab[1]).classList.remove('hidden');

      if (tab === 'today') renderTodayMedView();
      else if (tab === 'stats') renderMedicationStats();
      else renderAllMedsList();
      ['medicationViewToday', 'medSubViewMeds', 'allMedsList', 'medicationViewStats'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.scrollTop = 0;
      });
    }

    function renderMedsView() {
      if (typeof window.renderHealthPatientsBar === 'function') window.renderHealthPatientsBar();
      switchMedRegistration(activeMedRegistration);
      const todayEl = document.getElementById('todayMedFullDate');
      if (todayEl) {
        todayEl.textContent = new Date().toLocaleDateString('es-ES', {
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
      }
      renderTodayMedView();
      renderUpcomingHealthControls();
      renderHealthControlStats();
      renderMedCalendar();
      renderAllMedsList();
      renderMedicationStats();
    }

    function openMedModal(editId = null, presetDateKey = null) {
      const modal = document.getElementById('medModal');
      const form = document.getElementById('medForm');
      const _editMObj = editId ? medications.find(m => m.id === editId) : null;
      populateHealthPatientSelect('medPatientSelectWrap', 'medPatientSelect', _editMObj && _editMObj.patientId);
      form.reset();
      document.getElementById('doseCalcResult').classList.add('hidden');

      if (editId) {
        const med = medications.find(m => m.id === editId);
        if (med) {
          document.getElementById('medModalTitle').innerHTML = '<i class="fa-solid fa-pen-to-square text-blue-400"></i> Editar Medicamento';
          document.getElementById('medId').value = med.id;
          document.getElementById('medName').value = med.name;
          document.getElementById('medPerson').value = med.person || '';
          document.getElementById('medDoseVal').value = med.doseVal || '';
          document.getElementById('medDoseUnit').value = med.doseUnit || 'mg';
          document.getElementById('medFormType').value = med.formType || '';
          document.getElementById('medTime').value = med.time;
          document.getElementById('medFrequency').value = med.frequency;
          document.getElementById('medStartDate').value = med.startDate;
          document.getElementById('medDuration').value = med.duration;
          document.getElementById('medNotes').value = med.notes || '';
          const mAlEn = document.getElementById('medAlarmEnabled');
          if (mAlEn) mAlEn.checked = !!med.alarmEnabled;
          calculateDoseHelper();
        }
      } else {
        document.getElementById('medModalTitle').innerHTML = '<i class="fa-solid fa-pills text-blue-400"></i> Registrar Medicamento';
        document.getElementById('medId').value = '';
        const todayStr = (typeof presetDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(presetDateKey))
          ? presetDateKey
          : formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
        document.getElementById('medStartDate').value = todayStr;
        document.getElementById('medTime').value = '08:00';
        const mAlEn = document.getElementById('medAlarmEnabled');
        if (mAlEn) mAlEn.checked = false;
        const pInput = document.getElementById('medPerson');
        if (pInput && typeof window.getActiveHealthPatient === 'function') {
          const ap = window.getActiveHealthPatient();
          if (ap && ap.name) pInput.value = ap.name;
        }
      }

      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeMedModal() {
      const modal = document.getElementById('medModal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function inferMedFormKind(formType) {
      return /comprimidos?|tabletas?|pastillas?|comp\b/i.test(formType) ? 'tablet' : 'liquid';
    }

    function parseDoseNum(str) {
      let s = String(str || '').trim();
      if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
      s = s.replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1').replace(',', '.');
      return parseFloat(s);
    }

    function getDoseCalculation(doseValue, doseUnit, formType) {
      const dose = parseDoseNum(doseValue);
      const rawForm = String(formType || '');
      const normalizedForm = rawForm.toLowerCase().replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1').replace(/,/g, '.');
      if (!Number.isFinite(dose) || dose <= 0 || doseUnit !== 'mg') return null;

      // Rechazar presentaciones compuestas (ej: 400 mg / 57 mg / 5 ml) para evitar usar el componente secundario
      const mgMatches = normalizedForm.match(/\d+(?:\.\d+)?\s*mg\b/gi);
      if (mgMatches && mgMatches.length > 1) return null;

      if (inferMedFormKind(normalizedForm) === 'tablet') {
        const tabletMatch = normalizedForm.match(/(\d+(?:\.\d+)?)\s*mg\s*(?:\/|\bpor\b|\bde\b)?\s*(?:(\d+(?:\.\d+)?)\s*)?(comprimidos?|tabletas?|pastillas?|comp)\b/i);
        if (tabletMatch) {
          const mgPerPack = parseFloat(tabletMatch[1]);
          const tabletsPerPack = tabletMatch[2] ? parseFloat(tabletMatch[2]) : 1;
          if (mgPerPack > 0 && tabletsPerPack > 0) {
            const mgPerTablet = mgPerPack / tabletsPerPack;
            const calculatedTablets = dose / mgPerTablet;
            if (!Number.isFinite(calculatedTablets) || calculatedTablets <= 0 || calculatedTablets > 20) return null;
            const tabletsText = Number(calculatedTablets.toFixed(3)).toString();
            return {
              equivalence: `${tabletsText} comprimidos de ${mgPerTablet.toFixed(2)} mg`,
              warning: 'Es una equivalencia matemática; no partas ni tritures el comprimido sin confirmarlo con un profesional.'
            };
          }
        }
      } else {
        const liquidMatch = normalizedForm.match(/(\d+(?:\.\d+)?)\s*mg\s*(?:\/|\bpor\b|\ben\b)\s*(?:(\d+(?:\.\d+)?)\s*)?ml\b/i);
        if (liquidMatch) {
          const mgPerPack = parseFloat(liquidMatch[1]);
          const mlPerPack = liquidMatch[2] ? parseFloat(liquidMatch[2]) : 1;
          if (mgPerPack > 0 && mlPerPack > 0) {
            const calculatedMl = (dose * mlPerPack) / mgPerPack;
            if (!Number.isFinite(calculatedMl) || calculatedMl <= 0 || calculatedMl > 50) return null;
            const calculatedDrops = calculatedMl * 20;
            const dropsText = Number.isInteger(calculatedDrops) ? calculatedDrops : calculatedDrops.toFixed(2);
            return {
              drops: calculatedDrops,
              equivalence: `${calculatedMl.toFixed(2)} ml (${dropsText} gotas, usando 20 gotas/ml)`,
              warning: 'Es una estimación: confirma el factor de tu gotero y la dosis con el envase o un profesional.'
            };
          }
        }
      }

      return null;
    }

    function getMedicationDoseInDrops(medication) {
      const dose = parseFloat(String(medication.doseVal).replace(',', '.'));
      if (!Number.isFinite(dose) || dose <= 0) return 0;
      if (medication.doseUnit === 'gotas') return dose;
      if (medication.doseUnit === 'ml') return dose * 20;
      if (medication.doseUnit === 'mg') {
        return getDoseCalculation(medication.doseVal, medication.doseUnit, medication.formType || '')?.drops || 0;
      }
      return 0;
    }

    function formatMedicationDose(medication) {
      const drops = getMedicationDoseInDrops(medication);
      if (drops > 0) {
        const mlVal = drops / 20;
        const dropsStr = Number(drops.toFixed(2)).toLocaleString('es-ES');
        const mlStr = Number(mlVal.toFixed(2)).toLocaleString('es-ES');
        return `${dropsStr} gotas (${mlStr} ml)`;
      }
      if (medication && medication.doseUnit === 'mg' && medication.formType) {
        const calc = getDoseCalculation(medication.doseVal, medication.doseUnit, medication.formType);
        if (calc && calc.equivalence) return calc.equivalence;
      }
      return `${medication.doseVal} ${medication.doseUnit}`.trim();
    }

    function formatMedicationDoseDetails(medication) {
      if (!medication) return '';
      if (medication.dose && !medication.doseVal) {
        return `Dosis: ${medication.dose}${medication.frequency ? ` · cada ${medication.frequency}h` : ''}`;
      }
      const val = medication.doseVal || medication.dose || '';
      const unit = medication.doseUnit || '';
      const prescribedDose = `${val} ${unit}`.trim() || 'Según indicación';
      const presentation = medication.formType ? ` · Frasco: ${medication.formType}` : '';
      const takeCalc = formatMedicationDose(medication);
      return `Dosis: ${prescribedDose}${presentation}${takeCalc ? ` · Toma: ${takeCalc}` : ''}`;
    }

    function calculateDoseHelper() {
      const doseVal = document.getElementById('medDoseVal').value;
      const doseUnit = document.getElementById('medDoseUnit').value;
      const formType = document.getElementById('medFormType').value.trim();
      const calcBox = document.getElementById('doseCalcResult');
      const calcText = document.getElementById('doseCalcText');
      const calculation = getDoseCalculation(doseVal, doseUnit, formType);

      if (!calculation) {
        calcBox.classList.add('hidden');
        return;
      }

      calcText.innerHTML = `Equivalencia matemática: <strong class="text-slate-100">${calculation.equivalence}</strong>. ${calculation.warning}`;
      calcBox.classList.remove('hidden');
    }

    function handleMedFormSubmit(e) {
      e.preventDefault();

      const id = document.getElementById('medId').value || 'med_' + Date.now();
      const name = document.getElementById('medName').value.trim();
      const person = document.getElementById('medPerson').value.trim();
      const doseVal = document.getElementById('medDoseVal').value;
      const doseUnit = document.getElementById('medDoseUnit').value;
      const formType = document.getElementById('medFormType').value.trim();
      const time = document.getElementById('medTime').value;
      const frequency = parseInt(document.getElementById('medFrequency').value, 10);
      const startDate = document.getElementById('medStartDate').value;
      const duration = parseInt(document.getElementById('medDuration').value, 10);
      const notes = document.getElementById('medNotes').value.trim();

      const calculation = getDoseCalculation(doseVal, doseUnit, formType);
      const calculatedDoseStr = calculation
        ? `${calculation.equivalence} (${calculation.warning})`
        : '';

      const alarmEnabled = !!document.getElementById('medAlarmEnabled')?.checked;
      const activePatId = (typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1');
      const prevMed = medications.find(m => m.id === id);
      const newMed = { id, patientId: document.getElementById('medPatientSelect')?.value || (prevMed && prevMed.patientId) || activePatId, person, name, doseVal, doseUnit, formType, formKind: inferMedFormKind(formType), calculatedDoseStr, time, frequency, startDate, duration, notes, alarmEnabled };

      const existingIndex = medications.findIndex(m => m.id === id);
      if (existingIndex >= 0) {
        medications[existingIndex] = newMed;
        showToast('Medicamento Actualizado', 'Modificación guardada exitosamente.', 'fa-circle-check', 'text-teal-400');
      } else {
        medications.push(newMed);
        showToast('Medicamento Registrado', 'Se agregó correctamente.', 'fa-circle-check', 'text-teal-400');
      }

      persistMedicationData();

      closeMedModal();
      renderTodayMedView();
      renderMedCalendar();
      renderAllMedsList();
      refreshPrimaryCalendarMarkers();
    }

    function deleteMed(id) {
      showConfirmModal('Eliminar medicamento', '¿Deseas eliminar este medicamento de tus tratamientos?', () => {
        if (typeof window.recordOmniTaskHubDeletion === 'function') window.recordOmniTaskHubDeletion('medications', id);
        medications = medications.filter(m => m.id !== id);
        persistMedicationData();
        showToast('Eliminado', 'Medicamento removido.', 'fa-trash-can', 'text-amber-400');
        renderTodayMedView();
        renderMedCalendar();
        renderAllMedsList();
        refreshPrimaryCalendarMarkers();
      }, 'Eliminar');
    }

    function toggleDoseLog(dateKey, doseId) {
      if (typeof doseId === 'string' && (doseId.startsWith('baby::') || doseId.startsWith('baby_'))) {
        const bt = getBabyTrackerDataSafe();
        let babyId = null;
        let rawDoseId = null;
        if (doseId.startsWith('baby::')) {
          const parts = doseId.split('::');
          babyId = parts[1];
          rawDoseId = parts.slice(2).join('::');
        } else if (bt && Array.isArray(bt.babies)) {
          const stripped = doseId.slice(5);
          for (const b of bt.babies) {
            if (stripped.startsWith(b.id + '_')) {
              babyId = b.id;
              rawDoseId = stripped.slice(b.id.length + 1);
              break;
            }
          }
        }
        if (babyId && rawDoseId) {
          if (bt && Array.isArray(bt.babies)) {
            const baby = bt.babies.find(b => b.id === babyId);
            if (baby) {
              if (!baby.health) baby.health = {};
              if (!baby.health.medLogs) baby.health.medLogs = {};
              const logKey = `${dateKey}_${rawDoseId}`;
              baby.health.medLogs[logKey] = !baby.health.medLogs[logKey];
              const isTaken = baby.health.medLogs[logKey];

              try {
                localStorage.setItem('baby_tracker_multi_v1', JSON.stringify(bt));
              } catch (e) {
                console.error('Error saving baby tracker medLogs', e);
              }

              if (typeof window.setBabyTrackerState === 'function') {
                window.setBabyTrackerState(bt);
              } else if (typeof window.renderBabyTrackerView === 'function') {
                window.renderBabyTrackerView();
              }

              const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : 'bebé';
              showToast(isTaken ? 'Toma completada' : 'Toma pendiente', `Medicamento de ${bName} actualizado.`, 'fa-pills', isTaken ? 'text-emerald-400' : 'text-sky-400');
              renderTodayMedView();
              renderMedCalendar();
              refreshPrimaryCalendarMarkers();
              renderMonthCalendar();
              renderModalNotesList();
              return;
            }
          }
        }
      }

      const logKey = `${dateKey}_${doseId}`;
      medLogs[logKey] = !medLogs[logKey];
      try {
        const tsMap = JSON.parse(localStorage.getItem('cal_medlog_ts_v1') || '{}');
        tsMap[logKey] = typeof window.otNowMs === 'function' ? window.otNowMs() : Date.now();
        localStorage.setItem('cal_medlog_ts_v1', JSON.stringify(tsMap));
      } catch (_) {}
      persistMedicationData();
      
      showToast(medLogs[logKey] ? 'Completado' : 'Pendiente', medLogs[logKey] ? 'Toma registrada como completada.' : 'Toma marcada como pendiente.', 'fa-pills', medLogs[logKey] ? 'text-emerald-400' : 'text-blue-400');

      renderTodayMedView();
      renderMedCalendar();
      refreshPrimaryCalendarMarkers();
      renderMonthCalendar();
      renderModalNotesList();
    }

    function toggleHealthControlAttended(controlId, isBaby = false, babyId = null) {
      if (isBaby && babyId) {
        const bt = getBabyTrackerDataSafe();
        if (bt && Array.isArray(bt.babies)) {
          const baby = bt.babies.find(b => b.id === babyId);
          if (baby && baby.health && Array.isArray(baby.health.medicalControls)) {
            const ctrl = baby.health.medicalControls.find(c => c.id === controlId);
            if (ctrl) {
              ctrl.attended = !ctrl.attended;
            ctrl.updatedAt = Date.now();
              try {
                localStorage.setItem('baby_tracker_multi_v1', JSON.stringify(bt));
              } catch (e) { console.error(e); }
              if (typeof window.setBabyTrackerState === 'function') {
                window.setBabyTrackerState(bt);
              } else if (typeof window.renderBabyTrackerView === 'function') {
                window.renderBabyTrackerView();
              }
              showToast(ctrl.attended ? 'Control realizado' : 'Control pendiente', 'Estado del control del bebé actualizado.', 'fa-house-medical', 'text-indigo-400');
              renderModalNotesList();
              renderUpcomingHealthControls();
              renderHealthControlStats();
              refreshPrimaryCalendarMarkers();
              return;
            }
          }
        }
      }

      const control = healthControls.find(c => c.id === controlId);
      if (control) {
        const previousAttended = control.attended === true;
        control.attended = !previousAttended;
        if (!persistHealthControls()) {
          control.attended = previousAttended;
          return;
        }
        showToast(control.attended ? 'Control realizado' : 'Control pendiente', 'Estado del control actualizado.', 'fa-house-medical', 'text-indigo-400');
        renderModalNotesList();
        renderUpcomingHealthControls();
        renderHealthControlStats();
        refreshPrimaryCalendarMarkers();
      }
    }

    function getHiddenCalendarPatientIdsSet() {
      const hidden = new Set();
      try {
        const raw = localStorage.getItem('mimedicina_patients_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.patients)) {
            parsed.patients.forEach(p => {
              if (p && p.showInCalendar === false) hidden.add(p.id);
            });
          }
        }
      } catch (_) {}
      return hidden;
    }

    function getDosesForMedDate(dateKey, includeBaby = true, respectCalendarVisibility = false) {
      const parts = dateKey.split('-').map(Number);
      const targetDate = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
      const doses = [];
      const hiddenPats = respectCalendarVisibility ? getHiddenCalendarPatientIdsSet() : null;

      medications.forEach(med => {
        if (hiddenPats && hiddenPats.has((med && med.patientId) || 'pat_1')) return;
        const times = getMedicationDoseTimesForDate(
          med.startDate, med.time || '08:00', med.duration, med.frequency, dateKey
        );
        times.forEach(timeStr => {
          const doseId = `${med.id}_${timeStr}`;
          doses.push({ doseId, med, time: timeStr, isBaby: false });
        });
      });

      const bt = includeBaby ? getBabyTrackerDataSafe() : null;
      if (bt && Array.isArray(bt.babies)) {
        bt.babies.forEach((baby, bIdx) => {
          const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
          const bDoses = getBabyDosesForDate(baby, dateKey);
          bDoses.forEach(bd => {
            doses.push({
              doseId: `baby::${baby.id}::${bd.doseId}`,
              rawDoseId: bd.doseId,
              med: {
                id: bd.med.id,
                name: `👶 ${bName}: ${bd.med.name}`,
                doseVal: bd.med.doseVal || bd.med.dose,
                dose: bd.med.dose || `${bd.med.doseVal || ''} ${bd.med.doseUnit || ''}`.trim(),
                doseUnit: bd.med.doseUnit || '',
                formType: bd.med.formType || '',
                calculatedDoseStr: bd.med.calculatedDoseStr || '',
                frequency: bd.med.frequency,
                notes: bd.med.notes || ''
              },
              time: bd.time,
              isBaby: true,
              babyId: baby.id,
              babyName: bName
            });
          });
        });
      }

      return doses.sort((a, b) => a.time.localeCompare(b.time));
    }

    function escapeIcsText(value) {
      return String(value || '')
        .replace(/\\/g, '\\\\')
        .replace(/\r?\n/g, '\\n')
        .replace(/,/g, '\\,')
        .replace(/;/g, '\\;');
    }

    function foldIcsLine(line) {
      const parts = [];
      let current = '';
      let byteLength = 0;
      for (const character of line) {
        const characterLength = new TextEncoder().encode(character).length;
        if (byteLength + characterLength > 75) {
          parts.push(current);
          current = ` ${character}`;
          byteLength = 1 + characterLength;
        } else {
          current += character;
          byteLength += characterLength;
        }
      }
      parts.push(current);
      return parts.join('\r\n');
    }

    function exportMedicationCalendar() {
      if (!requirePremiumFeature('gcal')) return;
      const bt = typeof getBabyTrackerDataSafe === 'function' ? getBabyTrackerDataSafe() : null;
      const babyMedList = [];
      const babyCtrlList = [];
      if (bt && Array.isArray(bt.babies)) {
        bt.babies.forEach((baby, bIdx) => {
          const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
          if (baby.health && Array.isArray(baby.health.medications)) {
            baby.health.medications.forEach(bm => {
              if (bm) babyMedList.push({ ...bm, name: `${bName}: ${bm.name}`, isBaby: true });
            });
          }
          if (baby.health && Array.isArray(baby.health.medicalControls)) {
            baby.health.medicalControls.forEach(bc => {
              if (bc && bc.date) {
                const specLabel = (bc.type === 'otro' && bc.customType)
                  ? bc.customType
                  : ((window.BT_CONTROL_SPECIALTIES && window.BT_CONTROL_SPECIALTIES[bc.type] && window.BT_CONTROL_SPECIALTIES[bc.type].name) || bc.customType || bc.type || 'Control pediátrico');
                babyCtrlList.push({
                  id: bc.id,
                  date: bc.date,
                  time: bc.time || '10:00',
                  customType: `${bName}: ${specLabel}`,
                  doctor: bc.doctor || '',
                  location: bc.clinic || bc.location || '',
                  notes: bc.notes || ''
                });
              }
            });
          }
        });
      }
      const allMedsToExport = [...medications, ...babyMedList];
      const allCtrlsToExport = [...(Array.isArray(healthControls) ? healthControls : []), ...babyCtrlList];
      if (allMedsToExport.length === 0 && allCtrlsToExport.length === 0) {
        showToast('Sin registros de salud', 'Agrega un medicamento o control médico antes de exportar a Google Calendar.', 'fa-pills', 'text-amber-400');
        return;
      }

      const events = [];
      let skippedMedications = 0;
      allMedsToExport.forEach(med => {
        const duration = Number(med.duration);
        const startParts = String(med.startDate || '').split('-').map(Number);
        if (!Number.isInteger(duration) || duration < 1 || duration > 365 ||
            startParts.length !== 3 || startParts.some(part => !Number.isInteger(part) || part < 1)) {
          skippedMedications++;
          return;
        }

        const start = new Date(startParts[0], startParts[1] - 1, startParts[2]);
        if (start.getFullYear() !== startParts[0] || start.getMonth() !== startParts[1] - 1 || start.getDate() !== startParts[2]) {
          skippedMedications++;
          return;
        }

        for (let dayOffset = 0; dayOffset < duration; dayOffset++) {
          const date = new Date(start);
          date.setDate(start.getDate() + dayOffset);
          const dateKey = formatDateKey(date.getFullYear(), date.getMonth(), date.getDate());
          const times = getMedicationDoseTimesForDate(med.startDate, med.time || '08:00', med.duration, med.frequency, dateKey);
          times.forEach(timeStr => {
            events.push({ dateKey, med, time: timeStr });
          });
        }
      });

      const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      const calendarLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//OmniTask//Salud y Medicamentos Google Calendar//ES',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'X-WR-CALNAME:OmniTask Salud y Medicamentos'
      ];

      let totalExported = 0;
      events.forEach(({ dateKey, med, time }) => {
        const dateTime = `${dateKey.replace(/-/g, '')}T${time.replace(':', '')}00`;
        const [year, month, day] = dateKey.split('-');
        const [hour, minute] = time.split(':');
        const endDate = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute) + 15);
        const endDateTime = `${formatDateKey(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).replace(/-/g, '')}T${String(endDate.getHours()).padStart(2, '0')}${String(endDate.getMinutes()).padStart(2, '0')}00`;
        const doseDetails = med.dose
          ? String(med.dose)
          : (med.calculatedDoseStr
              ? `${med.doseVal} ${med.doseUnit} (${med.calculatedDoseStr})`
              : `${med.doseVal || ''} ${med.doseUnit || ''}`.trim());
        const uid = `med-${encodeURIComponent(med.id || med.name)}-${dateKey}-${time.replace(':', '')}@omnitask`;

        const gcalPrefs = typeof getGoogleCalExportPrefs === 'function' ? getGoogleCalExportPrefs() : {};
        calendarLines.push(
          'BEGIN:VEVENT',
          `UID:${uid}`,
          `DTSTAMP:${dtStamp}`,
          `DTSTART:${dateTime}`,
          `DTEND:${endDateTime}`,
          `SUMMARY:${escapeIcsText(`💊 ${med.name}`)}`,
          `DESCRIPTION:${escapeIcsText(`Dosis: ${doseDetails}${med.notes ? ' | Nota: ' + med.notes : ''}`)}`,
          'CATEGORIES:SALUD,MEDICAMENTOS',
          ...buildVAlarmLines(gcalPrefs.valarmMeds || '-PT10M,-PT0M', `Tomar medicamento: ${med.name} (${doseDetails})`),
          'END:VEVENT'
        );
        totalExported++;
      });

      allCtrlsToExport.forEach((ctrl, idx) => {
        if (!ctrl || !ctrl.date || !/^\d{4}-\d{2}-\d{2}$/.test(ctrl.date)) return;
        const [y, m, d] = ctrl.date.split('-').map(Number);
        const [hh, mm] = String(ctrl.time || '09:00').split(':').map(Number);
        const startDt = new Date(y, m - 1, d, Number.isFinite(hh) ? hh : 9, Number.isFinite(mm) ? mm : 0);
        const endDt = new Date(startDt.getTime() + 30 * 60000);
        const dtStartStr = `${formatDateKey(startDt.getFullYear(), startDt.getMonth(), startDt.getDate()).replace(/-/g, '')}T${String(startDt.getHours()).padStart(2, '0')}${String(startDt.getMinutes()).padStart(2, '0')}00`;
        const dtEndStr = `${formatDateKey(endDt.getFullYear(), endDt.getMonth(), endDt.getDate()).replace(/-/g, '')}T${String(endDt.getHours()).padStart(2, '0')}${String(endDt.getMinutes()).padStart(2, '0')}00`;
        const label = String(ctrl.customType || (Array.isArray(ctrl.type) ? ctrl.type.join(', ') : ctrl.type) || 'Control médico');
        const descParts = [];
        if (ctrl.doctor) descParts.push(`Profesional: ${ctrl.doctor}`);
        if (ctrl.specialty) descParts.push(`Especialidad: ${ctrl.specialty}`);
        if (ctrl.notes) descParts.push(`Notas: ${ctrl.notes}`);
        const gcalPrefs = typeof getGoogleCalExportPrefs === 'function' ? getGoogleCalExportPrefs() : {};
        calendarLines.push(
          'BEGIN:VEVENT',
          `UID:ctrl-${encodeURIComponent(ctrl.id || idx)}-${ctrl.date}@omnitask`,
          `DTSTAMP:${dtStamp}`,
          `DTSTART:${dtStartStr}`,
          `DTEND:${dtEndStr}`,
          `SUMMARY:${escapeIcsText(`🩺 Control Salud: ${label}`)}`,
          ...(ctrl.location ? [`LOCATION:${escapeIcsText(ctrl.location)}`] : []),
          ...(descParts.length ? [`DESCRIPTION:${escapeIcsText(descParts.join(' | '))}`] : []),
          'CATEGORIES:SALUD,CONTROLES',
          ...buildVAlarmLines(gcalPrefs.valarmControls || '-P1D,-PT60M', `Control médico: ${label}`),
          'END:VEVENT'
        );
        totalExported++;
      });

      if (totalExported === 0) {
        showToast('No se pudo exportar', 'Revisa la fecha de inicio, duración y frecuencia de tus tratamientos.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      calendarLines.push('END:VCALENDAR');
      const calendarContent = calendarLines.map(foldIcsLine).join('\r\n') + '\r\n';
      const todayKey = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const fileName = `omnitask_salud_${todayKey}.ics`;
      deliverIcsFileToUser(calendarContent, fileName, `${totalExported} evento(s) de salud listos para Google Calendar.${skippedMedications > 0 ? ` (${skippedMedications} omitidos)` : ''}`);
    }

    function renderTodayMedView() {
      if (typeof window.renderHealthPatientsBar === 'function') window.renderHealthPatientsBar();
      const today = new Date();
      const dateKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const title = document.getElementById('todayMedicationTitle');
      const container = document.getElementById('todayMedicationList');
      if (!title || !container) return;
      title.textContent = today.toLocaleDateString('es-ES', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
      }).toLocaleUpperCase('es-ES');

      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const doses = getDosesForMedDate(dateKey, false).filter(d => ((d.med && d.med.patientId) || 'pat_1') === activePatId);

      if (doses.length === 0) {
        container.innerHTML = `
          <div class="rounded-xl border border-slate-800 bg-slate-900/50 py-6 text-center">
            <i class="fa-solid fa-circle-check mb-2 text-3xl text-slate-600"></i>
            <p class="text-xs text-slate-400">No tienes tomas de medicamentos programadas para hoy.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = doses.map(item => {
        const logKey = `${dateKey}_${item.doseId}`;
        let isTaken = false;
        if (item.isBaby) {
          const bt = getBabyTrackerDataSafe();
          if (bt && Array.isArray(bt.babies)) {
            const b = bt.babies.find(baby => baby.id === item.babyId);
            if (b && b.health && b.health.medLogs) {
              isTaken = !!b.health.medLogs[`${dateKey}_${item.rawDoseId}`];
            }
          }
        } else {
          isTaken = !!medLogs[logKey];
        }
        const doseDetails = formatMedicationDoseDetails(item.med);
        return `
          <div class="p-2.5 rounded-xl border ${isTaken ? 'bg-emerald-950/20 border-emerald-800/40' : (item.isBaby ? 'bg-slate-900 border-sky-900/50' : 'bg-slate-900 border-slate-800')} flex items-center justify-between text-xs gap-2">
            <div class="flex min-w-0 flex-1 items-center gap-2.5">
              <span class="font-mono font-bold ${item.isBaby ? 'text-sky-300' : 'text-slate-300'} shrink-0">${formatTime(item.time)}</span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-semibold ${isTaken ? 'ot-line-through text-slate-500' : 'text-slate-100'} truncate">${escapeHtml(item.med.name)}</span>
                  ${item.isBaby ? '<span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40">BEBÉ</span>' : ''}
                </div>
                <span class="block break-words text-[10px] text-slate-400 mt-0.5">${escapeHtml(doseDetails)}</span>
              </div>
            </div>
            <button type="button" onclick="toggleDoseLog(${jsArg(dateKey)}, ${jsArg(item.doseId)})" aria-label="${isTaken ? 'Marcar toma como pendiente' : 'Marcar toma como tomada'}" title="${isTaken ? 'Marcar como pendiente' : 'Marcar como tomada'}" class="px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-bold text-xs transition-all active:scale-95 shrink-0 ${isTaken ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300' : (item.isBaby ? 'border-sky-500 bg-sky-600 hover:bg-sky-500 text-white shadow' : 'border-blue-500 bg-blue-600 hover:bg-blue-500 text-white shadow')}">
              <i class="fa-solid ${isTaken ? 'fa-circle-check text-emerald-400' : 'fa-circle text-white'}"></i>
              <span>${isTaken ? 'Tomada' : 'Dar Toma'}</span>
            </button>
          </div>
        `;
      }).join('');
    }

    function setHealthControlStatsMode(mode) {
      if (mode === 'history') mode = 'month';
      if (!['month', 'year'].includes(mode)) return;
      if (mode !== healthControlStatsMode) {
        const now = new Date();
        healthControlStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }
      healthControlStatsMode = mode;
      renderHealthControlStats();
    }

    function changeHealthControlStatsPeriod(delta) {
      window._manualHealthStatsNav = true;
      if (healthControlStatsMode === 'month') {
        healthControlStatsDate = new Date(
          healthControlStatsDate.getFullYear(),
          healthControlStatsDate.getMonth() + delta,
          1
        );
      } else if (healthControlStatsMode === 'year') {
        healthControlStatsDate = new Date(
          healthControlStatsDate.getFullYear() + delta,
          healthControlStatsDate.getMonth(),
          1
        );
      }
      renderHealthControlStats();
    }

    function renderHealthControlStats() {
      const today = new Date();
      const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const selectedYear = healthControlStatsDate.getFullYear();
      const selectedMonth = healthControlStatsDate.getMonth();
      if (healthControlStatsMode === 'history') healthControlStatsMode = 'month';
      const modeTabs = [
        ['month', 'controlStatsTabMonth'],
        ['year', 'controlStatsTabYear']
      ];
      modeTabs.forEach(([mode, id]) => {
        const button = document.getElementById(id);
        if (button) button.className = mode === healthControlStatsMode
          ? 'flex-1 py-1.5 rounded-lg font-bold bg-slate-600 text-white transition-all shadow'
          : 'flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
      });

      const navigator = document.getElementById('controlStatsPeriodNavigator');
      const periodTitle = document.getElementById('controlStatsPeriodTitle');
      if (navigator) navigator.classList.toggle('hidden', healthControlStatsMode === 'history');
      if (periodTitle) {
        periodTitle.textContent = healthControlStatsMode === 'month'
          ? `${monthNames[selectedMonth]} ${selectedYear}`
          : String(selectedYear);
      }

      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const allUnifiedControls = getAllUnifiedHealthControls(false).filter(control => (control.patientId || 'pat_1') === activePatId);
      let periodControls = allUnifiedControls;
      if (healthControlStatsMode === 'month') {
        let monthKey = formatDateKey(selectedYear, selectedMonth, 1).slice(0, 7);
        periodControls = allUnifiedControls.filter(control => control.date.slice(0, 7) === monthKey);
        if (periodControls.length === 0 && allUnifiedControls.length > 0 && !window._manualHealthStatsNav) {
          const latestCtrl = allUnifiedControls.map(c => c.date).sort().pop();
          if (latestCtrl) {
            const [ly, lm] = latestCtrl.split('-').map(Number);
            healthControlStatsDate = new Date(ly, lm - 1, 1);
            monthKey = latestCtrl.slice(0, 7);
            if (periodTitle) periodTitle.textContent = `${monthNames[lm - 1]} ${ly}`;
            periodControls = allUnifiedControls.filter(control => control.date.slice(0, 7) === monthKey);
          }
        }
      } else if (healthControlStatsMode === 'year') {
        periodControls = allUnifiedControls.filter(control => Number(control.date.slice(0, 4)) === selectedYear);
      }
      const upcomingControls = periodControls.filter(control => control.date >= todayKey);
      const hasControlType = (control, type) => {
        const types = Array.isArray(control.type) ? control.type : [control.type];
        return types.includes(type);
      };

      const groups = new Map();
      periodControls.forEach(control => {
        const name = String(control.person || '').trim() || 'Sin nombre';
        const key = name.toLocaleLowerCase('es');
        if (!groups.has(key)) groups.set(key, { name, controls: [] });
        groups.get(key).controls.push(control);
      });
      if (selectedControlStatsPerson !== null && !groups.has(selectedControlStatsPerson)) {
        selectedControlStatsPerson = null;
      }

      const scopeControls = selectedControlStatsPerson === null
        ? periodControls
        : groups.get(selectedControlStatsPerson).controls;
      const selectedLabel = selectedControlStatsPerson === null
        ? 'Todos'
        : groups.get(selectedControlStatsPerson).name;
      const card = (label, value, colorClass) => `
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[10px] text-slate-400 font-semibold">${label}</span>
          <strong class="block text-xl ${colorClass} font-black truncate">${value}</strong>
        </div>`;
      const overview = document.getElementById('controlStatsOverview');
      if (overview) {
        overview.innerHTML =
          card('Controles registrados', scopeControls.length, 'text-indigo-300') +
          card('Próximos', scopeControls.filter(control => control.date >= todayKey).length, 'text-blue-300') +
          card('Citas médicas', scopeControls.filter(control => hasControlType(control, 'appointment')).length, 'text-violet-300') +
          card('Exámenes', scopeControls.filter(control => hasControlType(control, 'exam')).length, 'text-amber-300') +
          card('Otros', scopeControls.filter(control => hasControlType(control, 'other')).length, 'text-teal-300') +
          card('Paciente seleccionado', escapeHtml(selectedLabel), 'text-slate-100');
      }

      const breakdown = document.getElementById('controlStatsBreakdown');
      if (!breakdown) return;
      if (groups.size === 0) {
        breakdown.innerHTML = '<p class="text-center py-3 text-slate-500 text-xs italic">Aún no hay estadísticas para mostrar.</p>';
        return;
      }

      breakdown.innerHTML = Array.from(groups.entries())
        .sort((a, b) => b[1].controls.length - a[1].controls.length || a[1].name.localeCompare(b[1].name, 'es'))
        .map(([key, group]) => {
          const expanded = expandedControlStatsPeople.has(key);
          const isSelected = selectedControlStatsPerson === key;
          const count = group.controls.length;
          const itemsHTML = [...group.controls]
            .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
            .map(control => `
              <div class="p-2 rounded-lg bg-slate-950/80 border border-slate-800 space-y-0.5">
                <span class="block text-[11px] font-semibold text-slate-200 capitalize">${escapeHtml(formatHealthControlDate(control.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</span>
                <span class="block text-[10px] text-slate-400"><span class="text-slate-500">Hora:</span> ${escapeHtml(control.time)} · <span class="text-indigo-300">${escapeHtml(formatHealthControlTypes(control))}</span></span>
                ${control.attended === true ? '<span class="block text-[10px] font-bold text-emerald-300">✔ Asistió</span>' : ''}
                <span class="block text-[10px] text-slate-400"><span class="text-slate-500">Lugar:</span> ${escapeHtml(control.location) || '—'}</span>
                <span class="block text-[10px] text-slate-400"><span class="text-slate-500">Detalle:</span> ${escapeHtml(control.notes) || '—'}</span>
                <div class="flex items-center justify-end gap-1 pt-1">
                  <button type="button" onclick="${control.isBaby ? `openBabyControlModal(${jsArg(control.date)}, ${jsArg(control.id)})` : `openHealthControlForm(${jsArg(control.id)})`}" aria-label="Editar control" class="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 hover:text-indigo-300 flex items-center gap-1"><i class="fa-solid fa-pen"></i> Editar</button>
                  <button type="button" onclick="deleteHealthControl(${jsArg(control.id)}, ${control.isBaby ? 'true' : 'false'}, ${jsArg(control.babyId || '')})" aria-label="Eliminar control" class="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 hover:text-red-400 flex items-center gap-1"><i class="fa-solid fa-trash-can"></i> Eliminar</button>
                </div>
              </div>`).join('');
          return `<div class="rounded-lg bg-slate-900 border ${isSelected ? 'border-indigo-400/70' : 'border-slate-800'} overflow-hidden">
            <div class="flex items-center gap-2">
              <button type="button" data-person-key="${escapeHtml(key)}" aria-pressed="${isSelected}" onclick="selectHealthControlStatsPerson(this.dataset.personKey)" class="flex-1 min-w-0 flex items-center justify-between gap-3 p-2.5 text-left hover:bg-slate-800/70 transition-colors">
                <span class="text-xs font-bold text-slate-100 truncate">${escapeHtml(group.name)}</span>
                <span class="text-[10px] text-slate-400 whitespace-nowrap">${count} control${count !== 1 ? 'es' : ''}</span>
              </button>
              <button type="button" data-person-key="${escapeHtml(key)}" aria-label="${expanded ? 'Ocultar' : 'Mostrar'} detalle de ${escapeHtml(group.name)}" aria-expanded="${expanded}" onclick="toggleHealthControlStatsPerson(this.dataset.personKey)" class="px-3 py-2.5 text-slate-400 hover:text-white transition-colors">
                <i class="fa-solid fa-chevron-right text-[10px] transition-transform ${expanded ? 'rotate-90' : ''}"></i>
              </button>
            </div>
            <div class="${expanded ? 'block' : 'hidden'} border-t border-slate-800 p-2 space-y-1.5">${itemsHTML}</div>
          </div>`;
        }).join('');
    }

    function toggleHealthControlStatsPerson(key) {
      if (expandedControlStatsPeople.has(key)) expandedControlStatsPeople.delete(key);
      else expandedControlStatsPeople.add(key);
      renderHealthControlStats();
    }

    function selectHealthControlStatsPerson(key) {
      selectedControlStatsPerson = selectedControlStatsPerson === key ? null : key;
      renderHealthControlStats();
    }

    // renderMedCalendar se invoca tras cada cambio de tomas o tratamientos; aquí refresca también las estadísticas.
    function renderMedCalendar() { renderMedicationStats(); }

    function renderAllMedsList() {
      const container = document.getElementById('allMedsList');
      if (!container) return;

      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const patientMeds = medications.filter(m => ((m && m.patientId) || 'pat_1') === activePatId);
      if (patientMeds.length === 0) {
        container.innerHTML = `
          <div class="text-center py-6 bg-slate-900/50 rounded-xl border border-slate-800">
            <i class="fa-solid fa-pills text-3xl text-slate-600 mb-1"></i>
            <p class="text-xs font-medium text-slate-400">Aún no has registrado tratamientos para este paciente.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = patientMeds.map(med => {
        const doseDisplay = med.calculatedDoseStr 
          ? `${med.doseVal} ${med.doseUnit} (${med.calculatedDoseStr}) - Frasco: ${med.formType}`
          : `${med.doseVal} ${med.doseUnit} ${med.formType ? `(${med.formType})` : ''}`;

        return `
          <div class="p-3 rounded-xl border border-slate-800 bg-slate-900 shadow-sm space-y-1.5">
            <div class="flex items-center justify-between">
              <h4 class="font-extrabold text-sm text-slate-100">${escapeHtml(med.name)}</h4>
              <div class="flex items-center gap-1">
                <button onclick="openMedModal(${jsArg(med.id)})" class="p-1 text-slate-400 hover:text-blue-400 rounded">
                  <i class="fa-solid fa-pen"></i>
                </button>
                <button onclick="deleteMed(${jsArg(med.id)})" class="p-1 text-slate-400 hover:text-red-400 rounded">
                  <i class="fa-solid fa-trash-can"></i>
                </button>
              </div>
            </div>
            <div class="text-[11px] text-slate-400 space-y-0.5">
              <p><strong class="text-slate-300">Dosis:</strong> ${escapeHtml(doseDisplay)}</p>
              <p><strong class="text-slate-300">Horarios:</strong> Cada ${med.frequency} horas desde las ${escapeHtml(formatTime(med.time))}</p>
              <p><strong class="text-slate-300">Duración:</strong> ${med.duration} días (Inicio: ${escapeHtml(med.startDate)})</p>
              ${med.notes ? `<p class="italic text-slate-400 pt-0.5">"${escapeHtml(med.notes)}"</p>` : ''}
            </div>
          </div>
        `;
      }).join('');
    }

    function setMedicationStatsMode(mode) {
      if (mode === 'history') mode = 'month';
      if (!['month', 'year'].includes(mode)) return;
      if (mode !== medStatsMode) {
        const now = new Date();
        medStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }
      medStatsMode = mode;
      renderMedicationStats();
    }

    function changeMedicationStatsPeriod(delta) {
      window._manualMedStatsNav = true;
      if (medStatsMode === 'month') {
        medStatsDate = new Date(medStatsDate.getFullYear(), medStatsDate.getMonth() + delta, 1);
      } else if (medStatsMode === 'year') {
        medStatsDate = new Date(medStatsDate.getFullYear() + delta, medStatsDate.getMonth(), 1);
      }
      renderMedicationStats();
    }

    function toggleMedicationStatsGroup(id) {
      if (expandedMedStatsIds.has(id)) expandedMedStatsIds.delete(id);
      else expandedMedStatsIds.add(id);
      renderMedicationStats();
    }

    function selectMedicationStatsMed(id) {
      selectedMedStatsId = selectedMedStatsId === id ? null : id;
      renderMedicationStats();
    }

    function renderMedicationStats() {
      const overview = document.getElementById('medStatsOverview');
      const breakdown = document.getElementById('medStatsBreakdown');
      if (!overview) return;

      const now = new Date();
      const selectedYear = medStatsDate.getFullYear();
      const selectedMonth = medStatsDate.getMonth();

      if (medStatsMode === 'history') medStatsMode = 'month';
      [['month', 'medStatsTabMonth'], ['year', 'medStatsTabYear']].forEach(([mode, id]) => {
        const button = document.getElementById(id);
        if (button) button.className = mode === medStatsMode
          ? 'flex-1 py-1.5 rounded-lg font-bold bg-slate-600 text-white transition-all shadow'
          : 'flex-1 py-1.5 rounded-lg font-bold text-slate-400 hover:text-slate-200 transition-all';
      });
      const navigator = document.getElementById('medStatsPeriodNavigator');
      const periodTitle = document.getElementById('medStatsPeriodTitle');
      if (navigator) navigator.classList.toggle('hidden', medStatsMode === 'history');
      if (periodTitle) {
        periodTitle.textContent = medStatsMode === 'month' ? `${monthNames[selectedMonth]} ${selectedYear}` : String(selectedYear);
      }

      let rangeStart;
      let rangeEnd;
      if (medStatsMode === 'month') {
        rangeStart = new Date(selectedYear, selectedMonth, 1);
        rangeEnd = new Date(selectedYear, selectedMonth + 1, 0);
        const activePatIdForRange = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
        const patMedsForRange = medications.filter(m => !m.isBaby && ((m && m.patientId) || 'pat_1') === activePatIdForRange);
        if (patMedsForRange.length > 0 && !window._manualMedStatsNav) {
          const hasAnyInMonth = patMedsForRange.some(m => {
            const [y, mo, d] = String(m.startDate || '').split('-').map(Number);
            if (!y || !mo || !d) return false;
            const st = new Date(y, mo - 1, d);
            const en = new Date(y, mo - 1, d + Math.max(1, Number(m.duration) || 1) - 1);
            return st <= rangeEnd && en >= rangeStart;
          });
          if (!hasAnyInMonth) {
            const latestMed = patMedsForRange.map(m => m.startDate).filter(Boolean).sort().pop();
            if (latestMed) {
              const [ly, lm] = latestMed.split('-').map(Number);
              medStatsDate = new Date(ly, lm - 1, 1);
              rangeStart = new Date(ly, lm - 1, 1);
              rangeEnd = new Date(ly, lm, 0);
              if (periodTitle) periodTitle.textContent = `${monthNames[lm - 1]} ${ly}`;
            }
          }
        }
      } else if (medStatsMode === 'year') {
        rangeStart = new Date(selectedYear, 0, 1);
        rangeEnd = new Date(selectedYear, 11, 31);
      } else {
        let earliest = null;
        let latest = null;
        const allMedsForRange = [...medications];
        allMedsForRange.forEach(med => {
          const [year, month, day] = String(med.startDate || '').split('-').map(Number);
          if (!year || !month || !day) return;
          const start = new Date(year, month - 1, day);
          const end = new Date(year, month - 1, day + Math.max(Number(med.duration) || 1, 1) - 1);
          if (!earliest || start < earliest) earliest = start;
          if (!latest || end > latest) latest = end;
        });
        rangeStart = earliest || new Date(now.getFullYear(), now.getMonth(), now.getDate());
        rangeEnd = latest || rangeStart;
      }

      const activePatId = typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1';
      const btForStats = getBabyTrackerDataSafe();
      const groups = new Map();
      const cursor = new Date(rangeStart);
      let guard = 0;
      while (cursor <= rangeEnd && guard < 4000) {
        const dateKey = formatDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
        getDosesForMedDate(dateKey, false).filter(item => !item.isBaby && ((item.med && item.med.patientId) || 'pat_1') === activePatId).forEach(item => {
          const { med, doseId, time } = item;
          const [hours, minutes] = time.split(':').map(Number);
          const scheduled = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), hours, minutes);
          let taken = false;
          if (item.isBaby) {
            const b = (btForStats && Array.isArray(btForStats.babies)) ? btForStats.babies.find(x => x.id === item.babyId) : null;
            taken = !!(b && b.health && b.health.medLogs && b.health.medLogs[`${dateKey}_${item.rawDoseId}`]);
          } else {
            taken = !!medLogs[`${dateKey}_${doseId}`];
          }
          const status = taken ? 'taken' : (scheduled <= now ? 'missed' : 'upcoming');
          const groupKey = item.isBaby ? `baby::${item.babyId}::${med.id}` : med.id;
          if (!groups.has(groupKey)) groups.set(groupKey, { med, taken: 0, missed: 0, upcoming: 0, items: [] });
          const group = groups.get(groupKey);
          group[status] += 1;
          group.items.push({ dateKey, time, status });
        });
        cursor.setDate(cursor.getDate() + 1);
        guard += 1;
      }

      if (selectedMedStatsId !== null && !groups.has(selectedMedStatsId)) selectedMedStatsId = null;

      const scope = selectedMedStatsId === null ? Array.from(groups.values()) : [groups.get(selectedMedStatsId)];
      const totals = scope.reduce((acc, group) => ({
        taken: acc.taken + group.taken,
        missed: acc.missed + group.missed,
        upcoming: acc.upcoming + group.upcoming
      }), { taken: 0, missed: 0, upcoming: 0 });
      const percent = (taken, missed) => taken + missed > 0 ? `${Math.round(taken / (taken + missed) * 100)}%` : '—';
      const selectedLabel = selectedMedStatsId === null ? 'Todos' : groups.get(selectedMedStatsId).med.name;
      const card = (label, value, colorClass) => `
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[10px] text-slate-400 font-semibold">${label}</span>
          <strong class="block text-xl ${colorClass} font-black truncate">${value}</strong>
        </div>`;
      overview.innerHTML =
        card('Total de tomas', totals.taken + totals.missed + totals.upcoming, 'text-blue-300') +
        card('Tomadas', totals.taken, 'text-emerald-300') +
        card('Sin tomar', totals.missed, 'text-rose-300') +
        card('Próximas', totals.upcoming, 'text-amber-300') +
        card('Adherencia', percent(totals.taken, totals.missed), 'text-teal-300') +
        card('Medicamento seleccionado', escapeHtml(selectedLabel), 'text-slate-100');

      if (!breakdown) return;
      if (groups.size === 0) {
        breakdown.innerHTML = '<p class="text-center py-3 text-slate-500 text-xs italic">Aún no hay estadísticas para mostrar.</p>';
        return;
      }

      const statusLabel = {
        taken: '<span class="font-bold text-emerald-300">✔ Tomada</span>',
        missed: '<span class="font-bold text-rose-300">✖ Sin tomar</span>',
        upcoming: '<span class="font-bold text-amber-300">Próxima</span>'
      };
      breakdown.innerHTML = Array.from(groups.entries())
        .sort((a, b) => (b[1].taken + b[1].missed + b[1].upcoming) - (a[1].taken + a[1].missed + a[1].upcoming) || a[1].med.name.localeCompare(b[1].med.name, 'es'))
        .map(([id, group]) => {
          const total = group.taken + group.missed + group.upcoming;
          const expanded = expandedMedStatsIds.has(id);
          const isSelected = selectedMedStatsId === id;
          const itemsHTML = [...group.items]
            .sort((a, b) => `${a.dateKey} ${a.time}`.localeCompare(`${b.dateKey} ${b.time}`))
            .map(item => `
              <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-950/80 border border-slate-800 text-[10px]">
                <span class="text-slate-300 capitalize">${escapeHtml(formatHealthControlDate(item.dateKey, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))} · ${escapeHtml(formatTime(item.time))}</span>
                ${statusLabel[item.status]}
              </div>`).join('');
          return `<div class="rounded-lg bg-slate-900 border ${isSelected ? 'border-blue-400/70' : 'border-slate-800'} overflow-hidden">
            <div class="flex items-center gap-2">
              <button type="button" data-med-id="${escapeHtml(id)}" aria-pressed="${isSelected}" onclick="selectMedicationStatsMed(this.dataset.medId)" class="flex-1 min-w-0 flex items-center justify-between gap-3 p-2.5 text-left hover:bg-slate-800/70 transition-colors">
                <span class="text-xs font-bold text-slate-100 truncate">${escapeHtml(group.med.name)}</span>
                <span class="text-[10px] text-slate-400 whitespace-nowrap">${group.taken} de ${total} toma${total !== 1 ? 's' : ''} · ${percent(group.taken, group.missed)}</span>
              </button>
              <button type="button" data-med-id="${escapeHtml(id)}" aria-label="${expanded ? 'Ocultar' : 'Mostrar'} tomas de ${escapeHtml(group.med.name)}" aria-expanded="${expanded}" onclick="toggleMedicationStatsGroup(this.dataset.medId)" class="px-3 py-2.5 text-slate-400 hover:text-white transition-colors">
                <i class="fa-solid fa-chevron-right text-[10px] transition-transform ${expanded ? 'rotate-90' : ''}"></i>
              </button>
            </div>
            <div class="${expanded ? 'block' : 'hidden'} border-t border-slate-800 p-2 space-y-1.5 max-h-64 overflow-y-auto">${itemsHTML}</div>
          </div>`;
        }).join('');
    }

    function setBirthdayDateMax() {
      const input = document.getElementById('new-note-birthdate');
      if (input) input.placeholder = 'DD/MM/AAAA';
    }

    function formatBirthdayDateInput(input) {
      input.value = input.value.replace(/[^\d/]/g, '').slice(0, 10);
    }

    function normalizeBirthdayDateInput(input) {
      const parsed = parseBirthdayDateInput(input.value);
      if (parsed) input.value = birthdayDateToInputValue(parsed.iso);
    }

    function updateShiftDateBadge(input) {
      if (!input || !input.value) return;
      const parsed = parseBirthdayDateInput(input.value);
      if (parsed) {
        const d = parsed.date.getDate();
        const m = parsed.date.getMonth() + 1;
        const yStr = String(parsed.date.getFullYear()).slice(-2);
        const badge = document.getElementById('modal-date-format');
        if (badge) badge.textContent = `${d}/${m}/${yStr}`;
      }
    }

    function birthdayDateToInputValue(value) {
      const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
    }

    function parseBirthdayDateInput(value) {
      const inputValue = String(value || '').trim();
      const match = inputValue.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/) ||
        inputValue.match(/^(\d{2})(\d{2})(\d{4})$/);
      if (!match) return null;

      const day = Number(match[1]);
      const month = Number(match[2]);
      const year = Number(match[3]);
      const date = new Date(0);
      date.setHours(0, 0, 0, 0);
      date.setFullYear(year, month - 1, day);
      if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;

      return {
        date,
        iso: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      };
    }

    function calculateBirthdayCounters(birthDate, referenceDate = new Date()) {
      const birthParts = String(birthDate || '').split('-').map(Number);
      if (birthParts.length !== 3 || birthParts.some(part => !Number.isInteger(part))) return null;

      const [birthYear, birthMonth, birthDay] = birthParts;
      const birth = new Date(birthYear, birthMonth - 1, birthDay);
      if (birth.getFullYear() !== birthYear || birth.getMonth() !== birthMonth - 1 || birth.getDate() !== birthDay) return null;

      const reference = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
      if (birth > reference) return null;

      const elapsedDays = Math.floor(
        (Date.UTC(reference.getFullYear(), reference.getMonth(), reference.getDate()) -
          Date.UTC(birthYear, birthMonth - 1, birthDay)) / 86400000
      );
      let elapsedMonths = (reference.getFullYear() - birthYear) * 12 + reference.getMonth() - (birthMonth - 1);
      if (addCalendarMonthsClamped(birth, elapsedMonths) > reference) elapsedMonths--;

      return {
        days: elapsedDays,
        weeks: Math.floor(elapsedDays / 7),
        months: Math.max(0, elapsedMonths)
      };
    }

    function addCalendarDays(date, days) {
      const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      result.setDate(result.getDate() + days);
      return result;
    }

    function addCalendarMonthsClamped(date, months) {
      const targetMonth = new Date(date.getFullYear(), date.getMonth() + months, 1);
      const lastDay = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate();
      return new Date(targetMonth.getFullYear(), targetMonth.getMonth(), Math.min(date.getDate(), lastDay));
    }

    function getNextBirthdayMilestones(birthDate, referenceDate = new Date()) {
      const birthParts = String(birthDate || '').split('-').map(Number);
      if (birthParts.length !== 3 || birthParts.some(part => !Number.isInteger(part))) return null;
      const [year, month, day] = birthParts;
      const birth = new Date(year, month - 1, day);
      if (birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day) return null;

      const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
      const counters = calculateBirthdayCounters(birthDate, today);
      if (!counters) return null;

      const nextWeekNumber = counters.weeks + 1;
      const nextWeekDate = addCalendarDays(birth, nextWeekNumber * 7);
      const nextMonthNumber = counters.months + 1;
      const nextMonthDate = addCalendarMonthsClamped(birth, nextMonthNumber);
      const daysUntil = date => Math.round(
        (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
          Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000
      );

      return {
        nextWeekNumber,
        nextWeekDate,
        daysUntilWeek: daysUntil(nextWeekDate),
        nextMonthNumber,
        nextMonthDate,
        daysUntilMonth: daysUntil(nextMonthDate)
      };
    }

    function getValidBirthdayColor(color, fallback) {
      return /^#[0-9a-f]{6}$/i.test(color || '') ? color : fallback;
    }

    // Colores permitidos en estilos inline: solo hexadecimales (#RGB, #RGBA, #RRGGBB, #RRGGBBAA).
    function isSafeColor(color) {
      return typeof color === 'string' && /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color);
    }
    function safeColor(color, fallback) {
      return isSafeColor(color) ? color : fallback;
    }

    // Convierte un valor en argumento JS seguro para usar dentro de onclick="...": "texto" con comillas escapadas para HTML.
    function jsArg(value) {
      return escapeHtml(JSON.stringify(String(value == null ? '' : value)));
    }

    // IDs únicos (crypto.randomUUID requiere contexto seguro; se usa un respaldo para file://).
    function generateId(prefix) {
      const uuid = (window.crypto && typeof window.crypto.randomUUID === 'function')
        ? window.crypto.randomUUID()
        : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      return prefix ? `${prefix}_${uuid}` : uuid;
    }

    
    let genericConfirmCallback = null;
    function showConfirmModal(title, message, onConfirm, btnText = 'Confirmar') {
      const modal = document.getElementById('generic-confirm-modal');
      const titleEl = document.getElementById('generic-confirm-title');
      const msgEl = document.getElementById('generic-confirm-message');
      const btn = document.getElementById('generic-confirm-btn');
      if (titleEl) titleEl.textContent = title;
      if (msgEl) msgEl.textContent = message;
      if (btn) btn.textContent = btnText;
      genericConfirmCallback = onConfirm;
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeGenericConfirm(confirmed) {
      const modal = document.getElementById('generic-confirm-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
      if (confirmed && typeof genericConfirmCallback === 'function') {
        genericConfirmCallback();
      }
      genericConfirmCallback = null;
    }

    function showToast(title, body, iconClass = 'fa-circle-info', colorClass = 'text-teal-400') {
      const toast = document.getElementById('toast-message');
      document.getElementById('toast-title').textContent = title;
      document.getElementById('toast-body').textContent = body;
      const iconContainer = document.getElementById('toast-icon');
      iconContainer.className = `p-2 bg-slate-700/50 ${colorClass} rounded-lg text-lg`;
      iconContainer.innerHTML = `<i class="fa-solid ${iconClass}"></i>`;

      toast.classList.remove('translate-y-[-150%]');
      setTimeout(() => {
        toast.classList.add('translate-y-[-150%]');
      }, 3000);
    }

    function saveToLocalStorage(options = {}) {
      try {
        localStorage.setItem('cal_day_details_map', JSON.stringify(dayDataMap));
        if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
        if (!options.skipCloudPush && typeof window.scheduleShiftsCloudPush === 'function') {
          window.scheduleShiftsCloudPush();
        }
        return true;
      } catch (error) {
        console.error('No se pudieron guardar los datos del calendario.', error);
        showToast('No se pudo guardar', 'El almacenamiento está lleno o no está disponible. Exporta una copia de seguridad.', 'fa-triangle-exclamation', 'text-red-400');
        return false;
      }
    }

    function persistMedicationData() {
      try {
        localStorage.setItem(STORAGE_KEY_MEDS, JSON.stringify(medications));
        if (typeof window.triggerAllRoomsSync === 'function') window.triggerAllRoomsSync();
        localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(medLogs));
        if (typeof window.scheduleAutoNativeAlarmsRefresh === 'function') window.scheduleAutoNativeAlarmsRefresh();
        return true;
      } catch (error) {
        console.error('No se pudieron guardar los datos de salud.', error);
        showToast('No se pudo guardar', 'Revisa el espacio disponible del navegador y exporta un respaldo.', 'fa-triangle-exclamation', 'text-red-400');
        return false;
      }
    }

    function formatDateKey(year, month, day) {
      const m = String(month + 1).padStart(2, '0');
      const d = String(day).padStart(2, '0');
      return `${year}-${m}-${d}`;
    }

    function createLocalDate(year, month, day) {
      return new Date(year, month, day, 0, 0, 0, 0);
    }

    function generateSmartAbbrev(titleText, defaultFallback = 'NOTA') {
      if (!titleText) return defaultFallback;
      const clean = titleText.trim().replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]/g, '');
      if (clean.length === 0) return defaultFallback;
      return clean.substring(0, 4).toUpperCase();
    }

    function goToToday() {
      currentDate = new Date();
      selectedDate = new Date();
      renderAll();
    }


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
      } catch (e) {}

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
      } catch (e) {}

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
      try { localStorage.setItem(HOLIDAY_ENABLED_STORAGE_KEY, String(holidaysEnabled)); } catch (e) {}
      syncHolidayUIControls();
      renderAll();
      if (!document.getElementById('holidays-modal')?.classList.contains('hidden')) {
        renderHolidaysModalList();
      }
    }

    function setHolidayCountryMode(mode) {
      if (!requirePremiumFeature('holidays')) { syncHolidayUIControls(); return; }
      holidayCountryMode = (mode && (mode === 'AUTO' || HOLIDAY_COUNTRIES[mode])) ? mode : 'AUTO';
      try { localStorage.setItem(HOLIDAY_COUNTRY_STORAGE_KEY, holidayCountryMode); } catch (e) {}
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
        const rawApi = localStorage.getItem(`${HOLIDAY_API_CACHE_PREFIX}${code}_${y}`);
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
      } catch (e) {}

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
          if (localStorage.getItem(`${HOLIDAY_API_CACHE_PREFIX}${code}_${y}`)) {
            return true;
          }
        } catch (e) {}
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
            localStorage.setItem(`${HOLIDAY_API_CACHE_PREFIX}${code}_${y}`, JSON.stringify(data));
          } catch (e) {}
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
          <div onclick="closeHolidaysModal(); jumpToSpecificDate(${y}, ${m - 1}, ${d});" role="button" tabindex="0" class="p-2.5 rounded-xl border ${isToday ? 'bg-rose-950/60 border-amber-400' : (isPast ? 'bg-slate-900/50 border-slate-800 opacity-75' : 'bg-slate-900 border-rose-500/30 hover:border-rose-400')} flex items-center justify-between gap-2 cursor-pointer transition-all">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-10 h-10 rounded-lg bg-rose-600/20 border border-rose-500/40 flex flex-col items-center justify-center shrink-0 text-rose-300">
                <span class="text-[9px] font-bold uppercase leading-none">${escapeHtml(String(monthNames[m - 1]).slice(0, 3))}</span>
                <span class="text-xs font-black text-slate-100 leading-tight">${d}</span>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-bold text-xs text-slate-100 truncate">${escapeHtml(h.name)}</span>
                  ${h.irrenunciable ? `<span class="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-rose-600 text-white">Irrenunciable</span>` : ''}
                </div>
                <span class="text-[10px] text-slate-400 capitalize block">${escapeHtml(dateFormatted)} · ${escapeHtml(meta.flag)} ${escapeHtml(meta.name)}</span>
              </div>
            </div>
            <i class="fa-solid fa-chevron-right text-[10px] text-slate-500 shrink-0"></i>
          </div>
        `;
      }).join('');
    }

    function updateTopHeaderLabels() {
      const year = currentDate.getFullYear();
      const monthIndex = currentDate.getMonth();
      const calendarLabel = document.getElementById('tab-calendar-label');
      const calendarButton = document.getElementById('tab-calendar-btn');
      if (calendarLabel) {
        // Etiqueta corta para que quepa en la barra de un celular (el nombre completo está en el título del calendario)
        calendarLabel.textContent = activeView === 'year'
          ? year
          : `${String(monthNames[monthIndex]).slice(0, 3)} ${year}`;
      }
      if (calendarButton) {
        calendarButton.setAttribute('aria-label', activeView === 'month'
          ? `Cambiar a vista anual de ${year}`
          : activeView === 'year'
            ? `Cambiar a vista mensual de ${monthNames[monthIndex]} ${year}`
            : 'Abrir calendario');
      }
    }

    function changeMonth(delta) {
      const target = new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1);
      currentDate = createLocalDate(target.getFullYear(), target.getMonth(), 1);
      ensureCountryHolidaysLoaded(currentDate.getFullYear());
      renderAll();
    }

    function changeYear(delta) {
      currentDate = createLocalDate(currentDate.getFullYear() + delta, currentDate.getMonth(), 1);
      ensureCountryHolidaysLoaded(currentDate.getFullYear());
      renderAll();
    }

    function jumpToMonth(year, monthIndex) {
      currentDate = createLocalDate(year, monthIndex, 1);
      selectedDate = createLocalDate(year, monthIndex, 1);
      switchView('month');
    }

    function jumpToSpecificDate(year, monthIndex, day) {
      currentDate = createLocalDate(year, monthIndex, day);
      selectedDate = createLocalDate(year, monthIndex, day);
      switchView('month');
      openDayDetailModal();
    }

    function showCalendarNoteCopyAction(note, x, y) {
      const previousAction = document.getElementById('calendar-note-copy-action');
      if (previousAction) previousAction.remove();
      const action = document.createElement('div');
      action.id = 'calendar-note-copy-action';
      action.setAttribute('role', 'group');
      action.className = 'fixed z-[80] flex items-center gap-2 p-2 bg-slate-900 border border-slate-600 rounded-xl shadow-xl';
      action.style.left = `${Math.max(8, Math.min(x + 16, window.innerWidth - 250))}px`;
      action.style.top = `${Math.max(8, Math.min(y + 16, window.innerHeight - 70))}px`;
      action.innerHTML = `
        <button type="button" class="min-h-11 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs flex items-center gap-2 touch-manipulation"><i class="fa-regular fa-copy"></i><span>Copiar nota</span></button>
        <button type="button" aria-label="Cancelar" title="Cancelar" class="min-h-11 min-w-11 px-3 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-base touch-manipulation"><i class="fa-solid fa-xmark"></i></button>`;
      const [copyButton, cancelButton] = action.querySelectorAll('button');
      copyButton.onclick = event => { event.stopPropagation(); copyNote(note); action.remove(); };
      cancelButton.onclick = event => { event.stopPropagation(); action.remove(); };
      document.body.appendChild(action);
      const dismissOnOutside = event => {
        if (!action.contains(event.target)) {
          action.remove();
          document.removeEventListener('pointerdown', dismissOnOutside, true);
        }
      };
      document.addEventListener('pointerdown', dismissOnOutside, true);
    }

    function showCalendarDayPasteAction(year, month, day, x, y) {
      const previousAction = document.getElementById('calendar-note-copy-action');
      if (previousAction) previousAction.remove();
      const action = document.createElement('div');
      action.id = 'calendar-note-copy-action';
      action.setAttribute('role', 'group');
      action.className = 'fixed z-[80] flex items-center gap-2 p-2 bg-slate-900 border border-slate-600 rounded-xl shadow-xl';
      action.style.left = `${Math.max(8, Math.min(x + 16, window.innerWidth - 250))}px`;
      action.style.top = `${Math.max(8, Math.min(y + 16, window.innerHeight - 70))}px`;
      action.innerHTML = `
        <button type="button" class="min-h-11 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs flex items-center gap-2 touch-manipulation"><i class="fa-solid fa-paste"></i><span>Pegar nota</span></button>
        <button type="button" aria-label="Cancelar" title="Cancelar" class="min-h-11 min-w-11 px-3 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-base touch-manipulation"><i class="fa-solid fa-xmark"></i></button>`;
      const [pasteButton, cancelButton] = action.querySelectorAll('button');
      pasteButton.onclick = event => { event.stopPropagation(); selectedDate = createLocalDate(year, month, day); pasteNoteToCurrentDay(); action.remove(); };
      cancelButton.onclick = event => { event.stopPropagation(); action.remove(); };
      document.body.appendChild(action);
      const dismissOnOutside = event => {
        if (!action.contains(event.target)) {
          action.remove();
          document.removeEventListener('pointerdown', dismissOnOutside, true);
        }
      };
      document.addEventListener('pointerdown', dismissOnOutside, true);
    }

    function renderPasteSelectionToolbar() {
      const toolbarId = 'paste-selection-toolbar';
      let toolbar = document.getElementById(toolbarId);
      if (!copiedNote) {
        if (toolbar) toolbar.remove();
        return;
      }

      if (!toolbar) {
        toolbar = document.createElement('div');
        toolbar.id = toolbarId;
        toolbar.className = 'fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-2 bg-slate-900 border border-indigo-400/60 rounded-xl p-2 shadow-2xl';
        document.body.appendChild(toolbar);
      }
      const selectedCount = selectedPasteDateKeys.size;
      const selectionLabel = selectedCount === 0
        ? 'Nota copiada. Selecciona un día para pegar.'
        : `${selectedCount} día${selectedCount === 1 ? '' : 's'} seleccionado${selectedCount === 1 ? '' : 's'}`;
      const pasteLabel = selectedCount === 1 ? 'Pegar en este día' : `Pegar en ${selectedCount} días`;

      toolbar.innerHTML = `
        <div class="px-2 flex flex-col gap-0.5">
          <span class="text-xs font-bold text-slate-200">${selectionLabel}</span>
          ${pasteRangeStartDateKey ? '<span class="text-[10px] text-slate-400">Toca otro día para ampliar el rango</span>' : ''}
        </div>
        ${selectedCount > 0 ? `<button type="button" onclick="pasteNoteToSelectedDays()" class="min-h-11 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 touch-manipulation"><i class="fa-solid fa-paste"></i><span>${pasteLabel}</span></button>` : ''}
        ${selectedCount > 0 ? '<button type="button" onclick="clearPasteDateSelection()" aria-label="Limpiar días seleccionados" class="min-h-11 min-w-11 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold touch-manipulation">×</button>' : ''}
        <button type="button" onclick="cancelCopyNote()" aria-label="Cancelar copia y pegado" title="Cancelar" class="min-h-11 min-w-11 px-3 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-base touch-manipulation"><i class="fa-solid fa-xmark"></i></button>
      `;
    }

    function selectPasteDateRange(dateKey) {
      if (pasteRangeStartDateKey === null) {
        selectedPasteDateKeys.clear();
        selectedPasteDateKeys.add(dateKey);
        pasteRangeStartDateKey = dateKey;
        return;
      }

      const [startYear, startMonth, startDay] = pasteRangeStartDateKey.split('-').map(Number);
      const [endYear, endMonth, endDay] = dateKey.split('-').map(Number);
      const startDate = createLocalDate(startYear, startMonth - 1, startDay);
      const endDate = createLocalDate(endYear, endMonth - 1, endDay);
      const direction = startDate <= endDate ? 1 : -1;
      const rangeStart = direction === 1 ? startDate : endDate;
      const rangeEnd = direction === 1 ? endDate : startDate;
      selectedPasteDateKeys.clear();
      for (let date = rangeStart; date <= rangeEnd; date.setDate(date.getDate() + 1)) {
        selectedPasteDateKeys.add(formatDateKey(date.getFullYear(), date.getMonth(), date.getDate()));
      }
      pasteRangeStartDateKey = null;
    }

    function clearPasteDateSelection() {
      selectedPasteDateKeys.clear();
      pasteRangeStartDateKey = null;
      renderMonthCalendar();
      renderPasteSelectionToolbar();
    }

    function cancelCopyNote() {
      copiedNote = null;
      selectedPasteDateKeys.clear();
      pasteRangeStartDateKey = null;
      const action = document.getElementById('calendar-note-copy-action');
      if (action) action.remove();
      updatePasteNoteButton();
      if (activeView === 'month') renderMonthCalendar();
      renderPasteSelectionToolbar();
      showToast('Acción cancelada', 'No se pegará ninguna nota.', 'fa-circle-xmark', 'text-slate-300');
    }

    function pasteNoteToSelectedDays() {
      if (!copiedNote || selectedPasteDateKeys.size === 0) return;

      const previousNotesByDate = new Map();
      selectedPasteDateKeys.forEach(key => {
        previousNotesByDate.set(key, dayDataMap[key]);
        const pastedNote = {
          ...JSON.parse(JSON.stringify(copiedNote)),
          id: generateId('note'),
          repeatGroupId: generateId('group'),
          repeat: 'none'
        };
        dayDataMap[key] = [...(Array.isArray(dayDataMap[key]) ? dayDataMap[key] : []), pastedNote];
      });

      if (!saveToLocalStorage()) {
        previousNotesByDate.forEach((previousNotes, key) => {
          if (previousNotes === undefined) delete dayDataMap[key];
          else dayDataMap[key] = previousNotes;
        });
        return;
      }

      const pastedCount = selectedPasteDateKeys.size;
      copiedNote = null;
      selectedPasteDateKeys.clear();
      pasteRangeStartDateKey = null;
      updatePasteNoteButton();
      renderAll();
      showToast('Notas pegadas', `La nota se añadió a ${pastedCount} día${pastedCount === 1 ? '' : 's'}.`, 'fa-circle-check', 'text-teal-400');
    }

    function renderMonthCalendar() {
      syncHolidayUIControls();
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const today = new Date();

      document.getElementById('month-year-title').textContent = `${monthNames[month]} ${year}`;

      renderWeekdayHeader();
      const calendarGrid = document.getElementById('calendar-grid');
      if (!calendarGrid) return;
      calendarGrid.innerHTML = '';

      const firstDayOfMonth = createLocalDate(year, month, 1);
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      let startDayOfWeek = (firstDayOfMonth.getDay() - weekStart + 7) % 7;

      const prevMonthLastDate = new Date(year, month, 0).getDate();
      const totalSlots = Math.ceil((startDayOfWeek + daysInMonth) / 7) * 7;

      for (let i = 0; i < totalSlots; i++) {
        const cell = document.createElement('div');
        cell.className = 'relative flex flex-col transition-colors cursor-pointer min-h-[64px] border border-slate-800 overflow-hidden';

        let cellYear = year;
        let cellMonth = month;
        let dayNum = 0;
        let isCurrentMonth = false;

        if (i < startDayOfWeek) {
          dayNum = prevMonthLastDate - startDayOfWeek + i + 1;
          cellMonth = month - 1;
          if (cellMonth < 0) { cellMonth = 11; cellYear--; }
          cell.classList.add('bg-slate-900/60', 'text-slate-600');
        } else if (i >= startDayOfWeek + daysInMonth) {
          dayNum = i - (startDayOfWeek + daysInMonth) + 1;
          cellMonth = month + 1;
          if (cellMonth > 11) { cellMonth = 0; cellYear++; }
          cell.classList.add('bg-slate-900/60', 'text-slate-600');
        } else {
          dayNum = i - startDayOfWeek + 1;
          isCurrentMonth = true;
          cell.classList.add('bg-[#151d2a]', 'text-slate-200', 'hover:bg-slate-800/80');
        }

        const dateKey = formatDateKey(cellYear, cellMonth, dayNum);
        cell.dataset.dateKey = dateKey;
        const dayNotesList = dayDataMap[dateKey];

        const isToday = today.getFullYear() === cellYear &&
                        today.getMonth() === cellMonth &&
                        today.getDate() === dayNum;

        const isSelected = selectedDate.getFullYear() === cellYear &&
                           selectedDate.getMonth() === cellMonth &&
                           selectedDate.getDate() === dayNum;
        let suppressCellClick = false;
        let dayLongPressTimer = null;
        cell.onpointerdown = event => {
          if (!copiedNote || event.target.closest('[data-note-id]')) return;
          if (event.pointerType === 'mouse' && event.button !== 0) return;
          const x = event.clientX;
          const y = event.clientY;
          dayLongPressTimer = window.setTimeout(() => {
            suppressCellClick = true;
            showCalendarDayPasteAction(cellYear, cellMonth, dayNum, x, y);
          }, 600);
        };
        const cancelDayLongPress = () => {
          if (dayLongPressTimer !== null) window.clearTimeout(dayLongPressTimer);
          dayLongPressTimer = null;
        };
        cell.onpointerup = cancelDayLongPress;
        cell.onpointerleave = cancelDayLongPress;
        cell.onpointercancel = cancelDayLongPress;
        cell.oncontextmenu = event => {
          if (copiedNote) event.preventDefault();
        };

        if (isToday) {
          cell.classList.add('border-2', 'border-amber-400', 'z-10');
          cell.style.boxShadow = 'inset 0 0 0 2px #f59e0b, 0 0 10px rgba(245,158,11,0.35)';
        }

        if (isSelected && isCurrentMonth) {
          cell.classList.add('ring-2', 'ring-teal-400', 'z-10');
        }
        if (selectedPasteDateKeys.has(dateKey)) {
          cell.classList.add('ring-2', 'ring-indigo-400', 'z-20');
        }

        const dayHoliday = getHolidayForDateKey(dateKey);
        if (dayHoliday && isCurrentMonth && !isToday) {
          cell.classList.add('border-rose-500/40', 'bg-rose-950/15');
        }
        if (dayHoliday) {
          cell.title = `Feriado (${getActiveCountryMeta().name}): ${dayHoliday.name}${dayHoliday.irrenunciable ? ' (Irrenunciable)' : ''}`;
        }

        const dayHeader = document.createElement('div');
        dayHeader.className = `absolute top-0.5 right-0.5 text-xs font-bold z-10 pointer-events-none flex items-center gap-1 ${isToday ? 'font-black' : (dayHoliday && isCurrentMonth ? 'text-rose-400 font-black drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]' : (isCurrentMonth ? 'text-slate-300' : 'text-slate-600'))}`;
        if (isToday) {
          dayHeader.style.cssText = 'background:#f59e0b;color:#020617;border-radius:9999px;width:18px;height:18px;display:flex;align-items:center;justify-content:center;font-size:10px;line-height:1;border:1.5px solid #ffffff;box-shadow:0 1px 3px rgba(0,0,0,0.4);';
        }
        
        if (isToday) {
          dayHeader.textContent = dayNum;
        } else if (dayHoliday && isCurrentMonth) {
          dayHeader.innerHTML = `<span>${dayNum}</span>`;
        } else {
          dayHeader.textContent = dayNum;
        }
        cell.appendChild(dayHeader);

        if (dayNotesList && Array.isArray(dayNotesList) && dayNotesList.length > 0 && isCurrentMonth) {
          const dayMarker = getDayMarker(dayNotesList);
          const calendarNotes = dayNotesList.filter(isCalendarNote);
          const visibleNotes = calendarNotes.filter(note => !note.isHiddenCounter);
          const counterNotes = calendarNotes.filter(note => note.isHiddenCounter);

          if (counterNotes.length > 0) {
            const dotsContainer = document.createElement('div');
            dotsContainer.className = 'absolute top-1 left-1 flex gap-0.5 z-10 pointer-events-none';
            const uniqueColors = [...new Set(counterNotes.map(n => n.color || '#EC4899'))];
            uniqueColors.forEach(color => {
              const dot = document.createElement('span');
              dot.className = 'w-1.5 h-1.5 rounded-full';
              dot.style.backgroundColor = color;
              dotsContainer.appendChild(dot);
            });
            cell.appendChild(dotsContainer);
          }

          if (visibleNotes.length > 0 || dayMarker) {
            const blocksContainer = document.createElement('div');
            blocksContainer.className = 'w-full h-full flex flex-col flex-1';

            if (dayMarker) {
              const markerType = getDayMarkerType(dayMarker);
              const markerConfig = DAY_MARKER_TYPES[markerType];
              const markerBlock = document.createElement('div');
              markerBlock.className = 'flex-1 w-full flex items-center justify-center text-center font-extrabold text-[10px] text-slate-950 select-none px-0.5 leading-tight truncate';
              markerBlock.style.backgroundColor = getDayMarkerColor(dayMarker);
              markerBlock.textContent = dayMarker.abbrev || markerConfig.label;
              blocksContainer.appendChild(markerBlock);
            }

            visibleNotes.forEach(note => {
              const block = document.createElement('div');
              block.className = 'flex-1 w-full flex flex-col items-center justify-center text-center font-bold text-[9px] text-slate-950 select-none px-1 leading-tight border-b border-black/10';
              block.style.backgroundColor = note.color || '#14B8A6';

              const hasTime = note.noteTime && note.noteTime.trim();
              const hasDescription = note.description && note.description.trim();

              if (note.isShift && note.shiftType) {
                // Para turnos, mostrar abreviatura y tipo de jornada en líneas separadas
                const abbrev = note.abbrev ? note.abbrev : generateSmartAbbrev(note.title || note.text);
                const abbrevSpan = document.createElement('span');
                abbrevSpan.className = 'font-bold text-[9px] leading-tight';
                abbrevSpan.textContent = abbrev;
                block.appendChild(abbrevSpan);

                const typeSpan = document.createElement('span');
                typeSpan.className = 'truncate text-[8px] max-w-full leading-tight';
                typeSpan.textContent = note.shiftType;
                block.appendChild(typeSpan);
              } else if (note.isBirthday || note.birthdayOwnerId || note.isEvent || (Array.isArray(note.eventTypes) && note.eventTypes.length > 0)) {
                // Para cumpleaños y eventos, abreviatura y nombre en mayúsculas y en negrita (igual que las demás notas)
                const abbrev = (note.abbrev ? note.abbrev : (note.isBirthday ? 'CUMPL' : generateSmartAbbrev(note.title || note.text))).toUpperCase();
                const abbrevSpan = document.createElement('span');
                abbrevSpan.className = 'font-bold text-[9px] leading-tight uppercase';
                abbrevSpan.textContent = abbrev;
                block.appendChild(abbrevSpan);

                const personName = (note.title || note.text || '').trim().toUpperCase();
                if (personName) {
                  const nameSpan = document.createElement('span');
                  nameSpan.className = 'truncate text-[8px] max-w-full font-bold px-0.5 leading-tight uppercase';
                  nameSpan.textContent = personName;
                  nameSpan.title = personName;
                  block.appendChild(nameSpan);
                }
              } else {
                // Para notas, mostrar abreviatura, hora y descripción en líneas separadas
                const abbrev = note.abbrev ? note.abbrev : generateSmartAbbrev(note.title || note.text);
                const abbrevSpan = document.createElement('span');
                abbrevSpan.className = 'font-bold text-[9px] leading-tight';
                abbrevSpan.textContent = abbrev;
                block.appendChild(abbrevSpan);

                if (hasTime) {
                  const timeSpan = document.createElement('span');
                  timeSpan.className = 'truncate text-[8px] max-w-full leading-tight';
                  timeSpan.textContent = formatTime(note.noteTime);
                  block.appendChild(timeSpan);
                }

                if (hasDescription) {
                  const descSpan = document.createElement('span');
                  descSpan.className = 'truncate text-[8px] max-w-full leading-tight';
                  descSpan.textContent = note.description.trim();
                  block.appendChild(descSpan);
                }
              }
              if (!note.isShift && !note.isBirthday && !note.birthdayOwnerId && !note.isHiddenCounter) {
                block.dataset.noteId = note.id;
                block.setAttribute('aria-label', `Mantén presionado para copiar ${note.title || note.text || 'nota'}`);
                let longPressTimer = null;
                block.classList.add('touch-manipulation');
                block.onpointerdown = event => {
                  if (event.pointerType === 'mouse' && event.button !== 0) return;
                  const x = event.clientX;
                  const y = event.clientY;
                  longPressTimer = window.setTimeout(() => {
                    suppressCellClick = true;
                    showCalendarNoteCopyAction(note, x, y);
                  }, 600);
                };
                const cancelLongPress = () => {
                  if (longPressTimer !== null) window.clearTimeout(longPressTimer);
                  longPressTimer = null;
                };
                block.onpointerup = cancelLongPress;
                block.onpointerleave = cancelLongPress;
                block.onpointercancel = cancelLongPress;
                block.onclick = event => {
                  if (!suppressCellClick) return;
                  event.preventDefault();
                  event.stopPropagation();
                  suppressCellClick = false;
                };
                block.oncontextmenu = event => event.preventDefault();
              }

              blocksContainer.appendChild(block);
            });

            cell.appendChild(blocksContainer);
          }
        }

        if (isCurrentMonth) {
          const medicationDoses = getDosesForMedDate(dateKey, true, true);
          const dayControls = getHealthControlsForDate(dateKey, true);
          const dayVehicles = (typeof getVehicleEventsForDate === 'function') ? getVehicleEventsForDate(dateKey) : [];
          if (medicationDoses.length > 0 || dayControls.length > 0 || dayVehicles.length > 0) {
            const healthIndicators = document.createElement('div');
            healthIndicators.className = 'absolute bottom-1 left-1 flex items-center gap-1 z-20 pointer-events-none';
            if (medicationDoses.length > 0) {
              const medicationIndicator = document.createElement('span');
              medicationIndicator.className = 'flex h-5 min-w-5 items-center justify-center rounded-md border border-white/70 bg-blue-500 px-1 text-[10px] font-black leading-none text-white shadow-md ring-1 ring-blue-950/60';
              medicationIndicator.title = `${medicationDoses.length} toma${medicationDoses.length === 1 ? '' : 's'} de medicamento`;
              medicationIndicator.setAttribute('aria-label', medicationIndicator.title);
              medicationIndicator.innerHTML = '<i class="fa-solid fa-pills"></i>';
              healthIndicators.appendChild(medicationIndicator);
            }
            if (dayControls.length > 0) {
              const controlIndicator = document.createElement('span');
              controlIndicator.className = 'flex h-5 min-w-5 items-center justify-center rounded-md border border-white/70 bg-indigo-500 px-1 text-[10px] font-black leading-none text-white shadow-md ring-1 ring-indigo-950/60';
              controlIndicator.title = `${dayControls.length} control${dayControls.length === 1 ? '' : 'es'} de salud`;
              controlIndicator.setAttribute('aria-label', controlIndicator.title);
              controlIndicator.innerHTML = '<i class="fa-solid fa-house-medical"></i>';
              healthIndicators.appendChild(controlIndicator);
            }
            if (dayVehicles.length > 0) {
              const vehicleIndicator = document.createElement('span');
              vehicleIndicator.className = 'flex h-5 min-w-5 items-center justify-center rounded-md border border-white/70 bg-sky-500 px-1 text-[10px] font-black leading-none text-white shadow-md ring-1 ring-sky-950/60';
              vehicleIndicator.title = dayVehicles.map(v => `${v.label}: ${v.vehicleName}`).join(' · ');
              vehicleIndicator.setAttribute('aria-label', vehicleIndicator.title);
              vehicleIndicator.textContent = '🚗';
              healthIndicators.appendChild(vehicleIndicator);
            }
            cell.appendChild(healthIndicators);
          }
        }

        cell.onclick = () => {
          if (suppressCellClick) {
            suppressCellClick = false;
            return;
          }
          if (copiedNote) {
            selectPasteDateRange(dateKey);
            renderMonthCalendar();
            renderPasteSelectionToolbar();
            return;
          }
          selectedDate = createLocalDate(cellYear, cellMonth, dayNum);
          updateSelectedDateInfo();
          renderMonthCalendar();
          openDayDetailModal();
        };

        calendarGrid.appendChild(cell);
      }

      updateSelectedDateInfo();
      renderPasteSelectionToolbar();
    }

    function renderYearView() {
      syncHolidayUIControls();
      const year = currentDate.getFullYear();
      document.getElementById('year-title').textContent = year;
      document.getElementById('year-prev-label').textContent = year - 1;
      document.getElementById('year-next-label').textContent = year + 1;

      const grid = document.getElementById('year-months-grid');
      if (!grid) return;
      grid.innerHTML = '';

      for (let m = 0; m < 12; m++) {
        const miniCard = document.createElement('div');
        miniCard.className = 'bg-[#1e2733] p-2.5 rounded-xl border border-slate-700/60 flex flex-col hover:border-teal-500/50 transition-all cursor-pointer';
        
        miniCard.onclick = () => {
          jumpToMonth(year, m);
        };

        const monthHeader = document.createElement('div');
        monthHeader.className = 'text-xs font-black text-teal-400 uppercase mb-1.5 tracking-wider text-center';
        monthHeader.textContent = monthNames[m];
        miniCard.appendChild(monthHeader);

        const miniGrid = document.createElement('div');
        miniGrid.className = 'grid grid-cols-7 gap-1 text-[9px] text-center flex-1';

        [0, 1, 2, 3, 4, 5, 6].map(k => (weekStart + k) % 7).map(dow => WEEKDAY_LETTERS[dow]).forEach((d, idx) => {
          const dowIdx = (weekStart + idx) % 7;
          const dLabel = document.createElement('div');
          dLabel.className = `font-bold ${dowIdx === 0 || dowIdx === 6 ? 'text-red-400' : 'text-slate-400'}`;
          dLabel.textContent = d;
          miniGrid.appendChild(dLabel);
        });

        const firstDay = (createLocalDate(year, m, 1).getDay() - weekStart + 7) % 7;
        const daysInM = new Date(year, m + 1, 0).getDate();

        for (let i = 0; i < firstDay; i++) {
          const empty = document.createElement('div');
          miniGrid.appendChild(empty);
        }

        for (let d = 1; d <= daysInM; d++) {
          const dayCell = document.createElement('div');
          dayCell.className = 'aspect-square flex items-center justify-center rounded font-semibold text-slate-300 bg-slate-800/60 transition-all relative';
          dayCell.textContent = d;

          const dKey = formatDateKey(year, m, d);
          const yearHoliday = getHolidayForDateKey(dKey);
          if (yearHoliday) {
            dayCell.title = `Feriado (${getActiveCountryMeta().name}): ${yearHoliday.name}${yearHoliday.irrenunciable ? ' (Irrenunciable)' : ''}`;
          }
          if (dayDataMap[dKey] && dayDataMap[dKey].length > 0) {
            const dayMarker = getDayMarker(dayDataMap[dKey]);
            const calendarNotes = dayDataMap[dKey].filter(isCalendarNote);
            const visibleNotes = calendarNotes.filter(n => !n.isHiddenCounter);
            const counterNotes = calendarNotes.filter(n => n.isHiddenCounter);
            
            if (dayMarker) {
              const markerType = getDayMarkerType(dayMarker);
              dayCell.style.backgroundColor = getDayMarkerColor(dayMarker);
              dayCell.style.color = '#0f172a';
              dayCell.classList.add('font-black');
            } else if (visibleNotes.length > 0) {
              dayCell.style.backgroundColor = visibleNotes[0].color || '#14B8A6';
              dayCell.style.color = '#0f172a';
              dayCell.classList.add('font-black');
            } else if (counterNotes.length > 0) {
              const dot = document.createElement('span');
              dot.className = 'absolute bottom-0.5 w-1 h-1 rounded-full';
              dot.style.backgroundColor = counterNotes[0].color || '#EC4899';
              dayCell.appendChild(dot);
            }
            if (yearHoliday) {
              dayCell.classList.add('ring-1', 'ring-rose-500');
            }
          } else if (yearHoliday) {
            dayCell.className = 'aspect-square flex items-center justify-center rounded font-black text-rose-200 bg-rose-600/35 border border-rose-500/60 transition-all relative';
          }

          const hasMedicationDoses = getDosesForMedDate(dKey, true, true).length > 0;
          const hasHealthControls = getHealthControlsForDate(dKey, true).length > 0;
          const hasVehicleEvents = (typeof getVehicleEventsForDate === 'function') && getVehicleEventsForDate(dKey).length > 0;
          if (hasMedicationDoses || hasHealthControls || hasVehicleEvents) {
            const healthIndicators = document.createElement('span');
            healthIndicators.className = 'absolute bottom-0.5 flex items-center gap-0.5';
            if (hasMedicationDoses) {
              const medicationDot = document.createElement('span');
              medicationDot.className = 'h-2.5 w-2.5 rounded-full border border-white bg-blue-400 shadow-sm ring-1 ring-blue-950';
              medicationDot.title = 'Toma de medicamento';
              healthIndicators.appendChild(medicationDot);
            }
            if (hasHealthControls) {
              const controlDot = document.createElement('span');
              controlDot.className = 'h-2.5 w-2.5 rounded-full border border-white bg-indigo-400 shadow-sm ring-1 ring-indigo-950';
              controlDot.title = 'Control de salud';
              healthIndicators.appendChild(controlDot);
            }
            if (hasVehicleEvents) {
              const vehicleDot = document.createElement('span');
              vehicleDot.className = 'h-2.5 w-2.5 rounded-full border border-white bg-sky-400 shadow-sm ring-1 ring-sky-950';
              vehicleDot.title = 'Vencimiento de vehículo';
              healthIndicators.appendChild(vehicleDot);
            }
            dayCell.appendChild(healthIndicators);
          }

          miniGrid.appendChild(dayCell);
        }

        miniCard.appendChild(miniGrid);
        grid.appendChild(miniCard);
      }
    }

    function updateSelectedDateInfo() { /* Barra inferior removida */ }

    function selectNoteColor(color) {
      selectedColor = color.toUpperCase();
      const customColorInput = document.getElementById('custom-note-color');
      if (customColorInput) customColorInput.value = selectedColor;
      document.querySelectorAll('.color-btn').forEach(btn => {
        if (btn.getAttribute('data-color') === selectedColor) {
          btn.classList.add('border-white', 'ring-2', 'ring-teal-400');
          btn.classList.remove('border-transparent');
        } else {
          btn.classList.remove('border-white', 'ring-2', 'ring-teal-400');
          btn.classList.add('border-transparent');
        }
      });
    }

    function selectFormColor(color) {
      selectNoteColor(color);
    }

    function openDayDetailModal() {
      const d = selectedDate.getDate();
      const m = selectedDate.getMonth() + 1;
      const yStr = String(selectedDate.getFullYear()).slice(-2);
      
      document.getElementById('modal-date-format').textContent = `${d}/${m}/${yStr}`;

      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const existingNotes = dayDataMap[key];
      currentModalNotes = existingNotes && Array.isArray(existingNotes) ? JSON.parse(JSON.stringify(existingNotes)) : [];

      showListInModal();
      renderModalNotesList();

      const modal = document.getElementById('day-detail-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeDayDetailModal() {
      const modal = document.getElementById('day-detail-modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function updatePasteNoteButton() {
      const button = document.getElementById('paste-note-button');
      if (button) button.classList.toggle('hidden', !copiedNote);
    }

    function copyNote(note) {
      if (!note || note.isShift || note.isBirthday || note.birthdayOwnerId || note.isHiddenCounter) {
        showToast('No se pudo copiar', 'Selecciona una nota para copiar.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      copiedNote = JSON.parse(JSON.stringify(note));
      selectedPasteDateKeys.clear();
      pasteRangeStartDateKey = null;
      updatePasteNoteButton();
      if (activeView === 'month') renderMonthCalendar();
      renderPasteSelectionToolbar();
      showToast('Nota copiada', 'Selecciona otro día y usa “Pegar nota”.', 'fa-copy', 'text-indigo-300');
    }

    function pasteNoteToCurrentDay() {
      if (!copiedNote) {
        showToast('No hay nota copiada', 'Primero copia una nota asignada.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const previousNotes = dayDataMap[key];
      const noteId = generateId('note');
      const pastedNote = {
        ...JSON.parse(JSON.stringify(copiedNote)),
        id: noteId,
        repeatGroupId: generateId('group'),
        repeat: 'none'
      };

      dayDataMap[key] = [...(Array.isArray(previousNotes) ? previousNotes : []), pastedNote];
      if (!saveToLocalStorage()) {
        if (previousNotes === undefined) delete dayDataMap[key];
        else dayDataMap[key] = previousNotes;
        return;
      }

      copiedNote = null;
      selectedPasteDateKeys.clear();
      pasteRangeStartDateKey = null;
      updatePasteNoteButton();
      currentModalNotes = JSON.parse(JSON.stringify(dayDataMap[key]));
      renderModalNotesList();
      renderAll();
      showToast('Nota pegada', 'La nota se añadió a este día.', 'fa-circle-check', 'text-teal-400');
    }

    function showListInModal() {
      document.getElementById('modal-view-list').classList.remove('hidden');
      document.getElementById('modal-view-list').classList.add('flex');
      document.getElementById('modal-view-note-preview').classList.add('hidden');
      document.getElementById('modal-view-note-preview').classList.remove('flex');
      document.getElementById('modal-view-form').classList.add('hidden');
      document.getElementById('modal-view-form').classList.remove('flex');
      const bottomActions = document.getElementById('modal-bottom-actions');
      if (bottomActions) bottomActions.classList.remove('hidden');
      document.getElementById('modal-title-text').textContent = "Notas Asignadas";
      updatePasteNoteButton();
    }

    function showAssignedNotePreview(noteOrId) {
      const note = typeof noteOrId === 'string'
        ? currentModalNotes.find(item => item && item.id === noteOrId)
        : noteOrId;
      if (!note) {
        showToast('No se pudo mostrar', 'No se encontró la nota seleccionada.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const preview = document.getElementById('note-preview-content');
      const eventTypes = Array.isArray(note.eventTypes) ? note.eventTypes : [];
      const typeLabel = note.previewType || (note.isBirthday
        ? 'Evento'
        : (note.isShift ? 'Turno' : (note.isEvent || eventTypes.length ? 'Evento' : 'Nota')));
      const dateLabel = note.assignedDate
        ? formatHealthControlDate(note.assignedDate, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
        : selectedDate.toLocaleDateString('es-ES', {
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
      const details = [];
      if (note.noteTime) details.push(`<p class="text-xs text-teal-300"><i class="fa-regular fa-clock mr-2"></i>${escapeHtml(formatTime(note.noteTime))}</p>`);
      if (note.assignedMedication) {
        details.push(`<p class="text-sm text-slate-300">${escapeHtml(formatMedicationDoseDetails(note.assignedMedication))}</p>`);
        details.push(`<p class="text-xs ${note.medicationTaken ? 'text-emerald-300' : 'text-slate-400'}"><i class="fa-solid ${note.medicationTaken ? 'fa-circle-check' : 'fa-circle'} mr-2"></i>${note.medicationTaken ? 'Tomado' : 'Pendiente'}</p>`);
      }
      if (note.assignedHealthControl) {
        const control = note.assignedHealthControl;
        if (control.type) details.push(`<p class="text-xs text-indigo-300"><i class="fa-solid fa-house-medical mr-2"></i>${escapeHtml(formatHealthControlTypes(control))}</p>`);
        if (control.location) details.push(`<p class="text-xs text-slate-300"><i class="fa-solid fa-location-dot mr-2 text-indigo-300"></i>${escapeHtml(control.location)}</p>`);
      }
      if (note.isShift) {
        details.push(`<p class="text-xs text-purple-300"><i class="fa-solid fa-user-doctor mr-2"></i>${escapeHtml(note.shiftType || 'Turno')}${note.shiftStatus ? '' : ` · ${escapeHtml(formatTime(note.shiftStart))} - ${escapeHtml(formatTime(note.shiftEnd))}`}</p>`);
      }
      if (note.description) details.push(`<p class="text-sm text-slate-300 whitespace-pre-wrap break-words">${escapeHtml(note.description)}</p>`);
      if (note.isBirthday && note.birthDate) details.push(`<p class="text-xs text-amber-300"><i class="fa-solid fa-cake-candles mr-2"></i>Fecha del evento: ${escapeHtml(formatHealthControlDate(note.birthDate, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>`);
      if (eventTypes.includes('anniversary') && note.anniversaryDate) details.push(`<p class="text-xs text-amber-300"><i class="fa-solid fa-calendar-day mr-2"></i>Aniversario: ${escapeHtml(formatHealthControlDate(note.anniversaryDate, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>`);
      if (note.repeat && note.repeat !== 'none') details.push('<p class="text-xs text-slate-400"><i class="fa-solid fa-arrows-rotate mr-2"></i>Nota con repetición</p>');

      preview.innerHTML = `
        <div class="rounded-xl border border-slate-700 bg-slate-900 p-4 space-y-3">
          <div class="flex items-start gap-3">
            <span class="mt-1 h-3 w-3 shrink-0 rounded-full" style="background-color:${safeColor(note.color, '#14B8A6')}"></span>
            <div class="min-w-0 flex-1">
              <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${typeLabel}</span>
              <h3 class="mt-1 break-words text-base font-extrabold text-slate-100">${escapeHtml(note.title || note.text || 'Sin título')}</h3>
              <p class="mt-1 text-xs capitalize text-slate-400">${escapeHtml(dateLabel)}</p>
            </div>
          </div>
          ${details.length ? `<div class="space-y-2 border-t border-slate-700 pt-3">${details.join('')}</div>` : ''}
        </div>
      `;

      document.getElementById('modal-view-list').classList.add('hidden');
      document.getElementById('modal-view-list').classList.remove('flex');
      document.getElementById('modal-view-note-preview').classList.remove('hidden');
      document.getElementById('modal-view-note-preview').classList.add('flex');
      document.getElementById('modal-view-form').classList.add('hidden');
      document.getElementById('modal-view-form').classList.remove('flex');
      document.getElementById('modal-title-text').textContent = 'Vista previa';
      const bottomActions = document.getElementById('modal-bottom-actions');
      if (bottomActions) bottomActions.classList.add('hidden');
    }

    function showCreateFormInModal(editNote = null) {
      document.getElementById('modal-view-list').classList.add('hidden');
      document.getElementById('modal-view-list').classList.remove('flex');
      document.getElementById('modal-view-note-preview').classList.add('hidden');
      document.getElementById('modal-view-note-preview').classList.remove('flex');
      const formView = document.getElementById('modal-view-form');
      formView.classList.remove('hidden');
      formView.classList.add('flex');
      formView.scrollTop = 0;
      const bottomActions = document.getElementById('modal-bottom-actions');
      if (bottomActions) bottomActions.classList.add('hidden');

      hideTitleSuggestions();
      setLockExistingTagFields(false);
      clearBirthdayDuplicateError();

      const _alChk = document.getElementById('new-note-alarm-enabled');
      const _alWrap = document.getElementById('new-note-alarm-time-wrap');
      const _alTime = document.getElementById('new-note-alarm-time');
      if (_alChk) _alChk.checked = !!(editNote && editNote.alarmEnabled);
      if (_alWrap) _alWrap.classList.toggle('hidden', !(editNote && editNote.alarmEnabled));
      if (_alTime) _alTime.value = (editNote && (editNote.alarmTime || editNote.noteTime || editNote.shiftStart)) || '09:00';

      if (editNote) {
        const eventTypes = Array.isArray(editNote.eventTypes)
          ? editNote.eventTypes
          : (editNote.isBirthday ? ['birthday'] : []);
        const isShift = !!editNote.isShift;
        const isBirthday = eventTypes.includes('birthday') || !!editNote.isBirthday;
        const isAnniversary = eventTypes.includes('anniversary');
        const isNote = !isShift && !isBirthday && !isAnniversary;
        const isEventForm = !isNote && (!!editNote.isEvent || isBirthday || isAnniversary || eventTypes.length > 0);
        setEventFormMode(isEventForm);

        // Determinar el título según el tipo de nota
        let titleText = "Editar Nota";
        let submitText = "Guardar Nota";
        if (editNote.isShift) {
          titleText = "Editar Turno";
          submitText = "Guardar Turno";
        } else if (isBirthday) {
          titleText = "Editar Cumpleaños";
          submitText = "Guardar Cumpleaños";
        } else if (isAnniversary) {
          titleText = "Editar Aniversario";
          submitText = "Guardar Aniversario";
        }
        document.getElementById('modal-title-text').textContent = titleText;
        document.getElementById('form-submit-label').textContent = submitText;
        document.getElementById('editing-note-id').value = editNote.id;
        document.getElementById('new-note-title').value = editNote.title || editNote.text || '';
        document.getElementById('new-note-textarea').value = editNote.description || '';
        configureNoteTimeControls(editNote.noteTime || '');
        document.getElementById('new-note-abbrev').value = editNote.abbrev || '';
        document.getElementById('new-note-hours').value = editNote.hours || '';
        document.getElementById('new-note-mins').value = editNote.mins || '';
        if (document.getElementById('is-note-checkbox')) document.getElementById('is-note-checkbox').checked = isNote;
        document.getElementById('is-birthday-checkbox').checked = isBirthday;
        document.getElementById('is-anniversary-checkbox').checked = isAnniversary;
        updateEventTypeVisualButtons(isBirthday ? 'birthday' : (isAnniversary ? 'anniversary' : 'note'));
        
        const selectedDateKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        const legacyBirthDate = editNote.birthYear
          ? `${editNote.birthYear}-${selectedDateKey.slice(5)}`
          : '';
        document.getElementById('new-note-birthdate').value = birthdayDateToInputValue(editNote.birthDate || legacyBirthDate);
        document.getElementById('new-note-birthtime').value = editNote.birthTime || '';
        document.getElementById('new-note-anniversary-date').value = birthdayDateToInputValue(editNote.anniversaryDate || (isAnniversary ? selectedDateKey : ''));
        
        document.getElementById('is-shift-checkbox').checked = !!editNote.isShift;
        populateShiftProfileSelect(editNote.shiftProfileId);
        const knownShiftTypes = ['Mañana', 'Tarde', 'Noche', 'Largo'];
        const editTypeVal = editNote.shiftType || 'Mañana';
        const customEditEl = document.getElementById('new-shift-custom-name');
        if (knownShiftTypes.includes(editTypeVal)) {
          document.getElementById('new-shift-type').value = editTypeVal;
          if (customEditEl) { customEditEl.value = ''; customEditEl.classList.add('hidden'); }
        } else {
          document.getElementById('new-shift-type').value = 'Personalizado';
          if (customEditEl) { customEditEl.value = editTypeVal; customEditEl.classList.remove('hidden'); }
        }
        document.getElementById('new-shift-start').value = editNote.shiftStart || '';
        document.getElementById('new-shift-end').value = editNote.shiftEnd || '';
        document.getElementById('new-shift-status').value = editNote.shiftStatus || 'regular';
        document.getElementById('special-permission-kind').value = editNote.shiftPermissionType || '';
        selectNoteColor(editNote.color || '#14B8A6');
        toggleSpecialTypeInput(isBirthday ? 'birthday' : (isAnniversary ? 'anniversary' : (editNote.isShift ? 'shift' : 'none')));
        if (editNote.isShift) {
          const shiftDateInput = document.getElementById('new-shift-date');
          if (shiftDateInput) {
            const currentSelectedKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            shiftDateInput.value = birthdayDateToInputValue(editNote.shiftDate || currentSelectedKey);
          }
          selectShiftStatus(editNote.shiftStatus || 'regular');
          if (editNote.shiftStatus && DAY_MARKER_TYPES[editNote.shiftStatus]) {
            const groupSize = editNote.repeatGroupId
              ? Object.values(dayDataMap).reduce((count, notes) =>
                count + (Array.isArray(notes)
                  ? notes.filter(note => note.repeatGroupId === editNote.repeatGroupId && note.shiftStatus === editNote.shiftStatus).length
                  : 0), 0)
              : 1;
            document.getElementById('shift-status-duration').value = String(Math.max(1, Math.min(30, groupSize)));
          }
          if (!editNote.shiftStatus) {
            document.getElementById('new-shift-type').value = editNote.shiftType || 'Mañana';
            document.getElementById('new-shift-start').value = editNote.shiftStart || '';
            document.getElementById('new-shift-end').value = editNote.shiftEnd || '';
            document.getElementById('new-note-hours').value = editNote.hours || 0;
            document.getElementById('new-note-mins').value = editNote.mins || 0;
            selectNoteColor(editNote.color || '#14B8A6');
          }
        }

        checkAndApplyExistingTagLock((editNote.title || editNote.text || '').trim().toLowerCase());
      } else {
        setEventFormMode(false);
        document.getElementById('modal-title-text').textContent = "Nueva Nota";
        document.getElementById('form-submit-label').textContent = "Guardar e Incluir Nota";
        document.getElementById('editing-note-id').value = '';
        document.getElementById('new-note-title').value = '';
        document.getElementById('new-note-textarea').value = '';
        configureNoteTimeControls();
        document.getElementById('new-note-abbrev').value = '';
        document.getElementById('new-note-hours').value = '';
        document.getElementById('new-note-mins').value = '';
        if (document.getElementById('is-note-checkbox')) document.getElementById('is-note-checkbox').checked = true;
        document.getElementById('is-birthday-checkbox').checked = false;
        document.getElementById('is-anniversary-checkbox').checked = false;
        updateEventTypeVisualButtons('note');
        document.getElementById('new-note-birthdate').value = '';
      if (document.getElementById('new-note-alarm-enabled')) document.getElementById('new-note-alarm-enabled').checked = false;
      if (document.getElementById('new-note-alarm-time-wrap')) document.getElementById('new-note-alarm-time-wrap').classList.add('hidden');
      if (document.getElementById('new-note-alarm-time')) document.getElementById('new-note-alarm-time').value = '09:00';
        document.getElementById('new-note-birthtime').value = '';
        document.getElementById('new-note-anniversary-date').value = '';
        document.getElementById('is-shift-checkbox').checked = false;
        document.getElementById('new-shift-type').value = 'Mañana';
        document.getElementById('new-shift-start').value = '08:00';
        document.getElementById('new-shift-end').value = '16:00';
        document.getElementById('new-shift-status').value = 'regular';
        document.getElementById('shift-status-duration').value = '1';
        document.getElementById('special-permission-kind').value = '';
        toggleSpecialTypeInput('none');
        selectShiftStatus('regular');
        selectNoteColor('#14B8A6');
      }
    }

    function populateShiftProfileSelect(selectedId) {
      const wrap = document.getElementById('shift-profile-select-wrap');
      const sel = document.getElementById('new-shift-profile-id');
      if (!wrap || !sel) return;
      const list = typeof window.getShiftProfilesList === 'function' ? window.getShiftProfilesList() : [];
      if (list.length === 0) { wrap.classList.add('hidden'); return; }
      const act = selectedId || (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1');
      sel.innerHTML = list.map(p => `<option value="${escapeHtml(p.id)}" ${p.id === act ? 'selected' : ''}>${escapeHtml((p.emoji || '🕒') + ' ' + (p.name || 'Turnos'))}</option>`).join('');
      wrap.classList.remove('hidden');
    }

    function populateHealthPatientSelect(wrapId, selId, selectedId) {
      const wrap = document.getElementById(wrapId);
      const sel = document.getElementById(selId);
      if (!wrap || !sel) return;
      const list = typeof window.getHealthPatientsList === 'function' ? window.getHealthPatientsList() : [];
      if (list.length === 0) { wrap.classList.add('hidden'); return; }
      const act = selectedId || (typeof window.getActiveHealthPatientId === 'function' ? window.getActiveHealthPatientId() : 'pat_1');
      sel.innerHTML = list.map(p => `<option value="${escapeHtml(p.id)}" ${p.id === act ? 'selected' : ''}>${escapeHtml((p.emoji || '🧑') + ' ' + (p.name || 'Salud'))}</option>`).join('');
      wrap.classList.remove('hidden');
    }

    function showCreateShiftFormInModal() {
      if (typeof requirePremium === 'function' && !requirePremium('turns')) return;
      if (typeof window.hasCreatedShiftProfile === 'function' && !window.hasCreatedShiftProfile()) {
        closeDayDetailModal();
        if (typeof showToast === 'function') showToast('Crea tu perfil primero', 'Configura tu perfil de Turnos antes de agregar turnos.', 'fa-circle-info', 'text-purple-300');
        if (typeof openShiftProfileModal === 'function') openShiftProfileModal(true);
        return;
      }
      if (!requirePremium('turns')) return;
      // Primero limpiar y configurar campos antes de llamar a showCreateFormInModal
      hideTitleSuggestions();
      setLockExistingTagFields(false);
      document.getElementById('editing-note-id').value = '';
      document.getElementById('new-note-title').value = '';
      document.getElementById('new-note-textarea').value = '';
      document.getElementById('new-note-abbrev').value = '';
      document.getElementById('new-note-abbrev').disabled = false;
      const shiftDateInput = document.getElementById('new-shift-date');
      if (shiftDateInput) {
        const currentSelectedKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        const formattedDay = birthdayDateToInputValue(currentSelectedKey);
        shiftDateInput.value = formattedDay;
        shiftDateInput.placeholder = 'DD/MM/AAAA';
      }
      configureNoteTimeControls('');
      if (document.getElementById('is-note-checkbox')) document.getElementById('is-note-checkbox').checked = false;
      document.getElementById('is-shift-checkbox').checked = true;
      populateShiftProfileSelect();
      document.getElementById('new-shift-type').value = 'Mañana';
      document.getElementById('new-shift-start').value = '08:00';
      document.getElementById('new-shift-end').value = '16:00';
      document.getElementById('new-shift-status').value = 'regular';
      document.getElementById('shift-status-duration').value = '1';
      document.getElementById('special-permission-kind').value = '';
      selectNoteColor('#14B8A6');

      // Mostrar el formulario
      document.getElementById('modal-view-list').classList.add('hidden');
      document.getElementById('modal-view-list').classList.remove('flex');
      document.getElementById('modal-view-note-preview').classList.add('hidden');
      document.getElementById('modal-view-note-preview').classList.remove('flex');
      const formView = document.getElementById('modal-view-form');
      formView.classList.remove('hidden');
      formView.classList.add('flex');
      formView.scrollTop = 0;
      const bottomActions = document.getElementById('modal-bottom-actions');
      if (bottomActions) bottomActions.classList.add('hidden');

      // Configurar el modo de turno
      document.getElementById('modal-title-text').textContent = "Nuevo Turno";
      document.getElementById('form-submit-label').textContent = "Guardar e Incluir Turno";
      document.getElementById('note-description-container').classList.add('hidden');
      document.getElementById('event-type-options').classList.add('hidden');
      toggleSpecialTypeInput('shift');
      selectShiftStatus('regular');
      clearBirthdayDuplicateError();
    }

    function showCreateBirthdayFormInModal() {
      // Primero limpiar y configurar campos antes de llamar a showCreateFormInModal
      document.getElementById('editing-note-id').value = '';
      document.getElementById('new-note-title').value = '';
      document.getElementById('new-note-textarea').value = '';
      document.getElementById('new-note-abbrev').value = '';
      configureNoteTimeControls('');
      if (document.getElementById('is-note-checkbox')) document.getElementById('is-note-checkbox').checked = false;
      document.getElementById('is-birthday-checkbox').checked = false;
      document.getElementById('is-anniversary-checkbox').checked = false;
      document.getElementById('new-note-birthdate').value = '';
      document.getElementById('new-note-birthtime').value = '';
      document.getElementById('new-note-anniversary-date').value = '';
      document.getElementById('is-shift-checkbox').checked = false;
      selectNoteColor('#14B8A6');

      // Mostrar el formulario
      document.getElementById('modal-view-list').classList.add('hidden');
      document.getElementById('modal-view-list').classList.remove('flex');
      document.getElementById('modal-view-note-preview').classList.add('hidden');
      document.getElementById('modal-view-note-preview').classList.remove('flex');
      const formView = document.getElementById('modal-view-form');
      formView.classList.remove('hidden');
      formView.classList.add('flex');
      formView.scrollTop = 0;
      const bottomActions = document.getElementById('modal-bottom-actions');
      if (bottomActions) bottomActions.classList.add('hidden');

      // Configurar el modo de evento (preseleccionar según pestaña activa)
      const defaultAnniversary = (activeView === 'summary' || activeView === 'birthdays') && notesEventsActiveSubTab === 'events' && birthdayFilterTab === 'anniversaries';
      if (document.getElementById('is-note-checkbox')) document.getElementById('is-note-checkbox').checked = false;
      document.getElementById('is-birthday-checkbox').checked = !defaultAnniversary;
      document.getElementById('is-anniversary-checkbox').checked = defaultAnniversary;
      document.getElementById('modal-title-text').textContent = defaultAnniversary ? "Nuevo Aniversario" : "Nota de Cumpleaños";
      document.getElementById('form-submit-label').textContent = defaultAnniversary ? "Guardar e Incluir Aniversario" : "Guardar e Incluir Cumpleaños";
      setEventFormMode(true);
      updateEventTypeVisualButtons(defaultAnniversary ? 'anniversary' : 'birthday');
      toggleSpecialTypeInput(defaultAnniversary ? 'anniversary' : 'birthday');
      clearBirthdayDuplicateError();

      const dStr = String(selectedDate.getDate()).padStart(2, '0');
      const mStr = String(selectedDate.getMonth() + 1).padStart(2, '0');
      if (!defaultAnniversary) {
        document.getElementById('new-note-birthdate').value = `${dStr}/${mStr}/2000`;
      } else {
        document.getElementById('new-note-anniversary-date').value = `${dStr}/${mStr}/${selectedDate.getFullYear()}`;
      }
    }

    function showTitleSuggestions(query) {
      const container = document.getElementById('title-suggestions-container');
      if (!container) return;

      const isShift = document.getElementById('is-shift-checkbox').checked;
      const isBirthday = document.getElementById('is-birthday-checkbox').checked;

      if (isBirthday) {
        hideTitleSuggestions();
        return;
      }

      const suggestionsMap = new Map();
      Object.keys(dayDataMap).forEach(key => {
        const notesArr = dayDataMap[key];
        if (Array.isArray(notesArr)) {
          notesArr.forEach(note => {
            const title = (note.title || note.text || '').trim();
            if (!title) return;

            if (isShift && !note.isShift) return;
            if (!isShift && (note.isShift || note.isBirthday)) return;

            const lowerTitle = title.toLowerCase();
            if (!query || lowerTitle.includes(query)) {
              if (!suggestionsMap.has(lowerTitle)) {
                suggestionsMap.set(lowerTitle, note);
              }
            }
          });
        }
      });

      const matches = Array.from(suggestionsMap.values());
      if (matches.length === 0) {
        hideTitleSuggestions();
        return;
      }

      container.innerHTML = '';
      matches.forEach(item => {
        const row = document.createElement('div');
        row.className = 'px-2.5 py-1.5 hover:bg-slate-800 rounded cursor-pointer flex items-center justify-between text-xs text-slate-200 transition-colors border-b border-slate-800/50 last:border-0';
        const displayTitle = item.title || item.text;
        
        row.innerHTML = `
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${safeColor(item.color, '#14B8A6')}"></span>
            <span class="font-bold">${escapeHtml(displayTitle)}</span>
          </div>
          <span class="text-[10px] text-slate-400 uppercase bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">${escapeHtml(item.abbrev || 'NOTA')}</span>
        `;

        row.onmousedown = (e) => {
          e.preventDefault();
          pasteSuggestedNoteTemplate(item);
          hideTitleSuggestions();
        };
        container.appendChild(row);
      });

      container.classList.remove('hidden');
    }

    function hideTitleSuggestions() {
      const container = document.getElementById('title-suggestions-container');
      if (container) container.classList.add('hidden');
    }

    function pasteSuggestedNoteTemplate(note) {
      document.getElementById('new-note-title').value = note.title || note.text || '';
      document.getElementById('new-note-textarea').value = '';
      document.getElementById('new-note-abbrev').value = note.abbrev || '';
      
      if (note.isShift) {
        document.getElementById('is-shift-checkbox').checked = true;
        toggleSpecialTypeInput('shift');
        selectShiftStatus(note.shiftStatus || 'regular');
        if (!note.shiftStatus) {
          document.getElementById('new-shift-type').value = note.shiftType || 'Mañana';
          document.getElementById('new-shift-start').value = note.shiftStart || '08:00';
          document.getElementById('new-shift-end').value = note.shiftEnd || '16:00';
          calculateShiftDuration();
        }
      } else if (note.isBirthday) {
        document.getElementById('is-birthday-checkbox').checked = true;
        toggleSpecialTypeInput('birthday');
      } else {
        toggleSpecialTypeInput('none');
      }

      selectNoteColor(note.color || '#14B8A6');
      checkAndApplyExistingTagLock((note.title || note.text || '').trim().toLowerCase());
    }

    function checkAndApplyExistingTagLock(titleLower) {
      if (!titleLower) {
        setLockExistingTagFields(false);
        return;
      }

      const isShift = document.getElementById('is-shift-checkbox').checked;
      const currentShiftType = document.getElementById('new-shift-type').value;

      let foundNote = null;
      Object.keys(dayDataMap).forEach(key => {
        const notesArr = dayDataMap[key];
        if (Array.isArray(notesArr) && !foundNote) {
          const match = notesArr.find(n => {
            const nameMatch = (n.title || n.text || '').trim().toLowerCase() === titleLower;
            if (!nameMatch) return false;
            if (isShift) {
              return n.isShift && n.shiftType === currentShiftType;
            }
            return !n.isShift;
          });
          if (match) foundNote = match;
        }
      });

      if (foundNote) {
        document.getElementById('new-note-abbrev').value = foundNote.abbrev || '';
        selectNoteColor(foundNote.color || '#14B8A6');
        setLockExistingTagFields(true);
      } else {
        setLockExistingTagFields(false);
      }
    }

    function setLockExistingTagFields(lock) {
      const isBirthday = document.getElementById('is-birthday-checkbox').checked;
      const colorBtns = document.querySelectorAll('#general-color-wrapper .color-btn');
      colorBtns.forEach(btn => {
        btn.disabled = lock && !isBirthday;
        if (lock && !isBirthday) {
          btn.classList.add('opacity-40', 'cursor-not-allowed');
        } else {
          btn.classList.remove('opacity-40', 'cursor-not-allowed');
        }
      });

      const abbrevInput = document.getElementById('new-note-abbrev');
      const customColorInput = document.getElementById('custom-note-color');
      if (abbrevInput) {
        abbrevInput.disabled = lock || isBirthday;
        if (isBirthday) abbrevInput.value = 'CUMPL';
      }
      if (customColorInput) customColorInput.disabled = lock && !isBirthday;
    }

    function handleTitleInput(val) {
      const isBirthday = document.getElementById('is-birthday-checkbox').checked;
      
      if (isBirthday) {
        checkDuplicateBirthdayTitle(val);
        hideTitleSuggestions();
        setLockExistingTagFields(false);
        return;
      } else {
        clearBirthdayDuplicateError();
      }

      if (val.trim().length > 0) {
        showTitleSuggestions(val.trim().toLowerCase());
        checkAndApplyExistingTagLock(val.trim().toLowerCase());
      } else {
        showTitleSuggestions('');
        checkAndApplyExistingTagLock('');
      }
    }

    function handleTitleSuggestions() {
      const val = document.getElementById('new-note-title').value;
      showTitleSuggestions(val ? val.trim().toLowerCase() : '');
    }

    function checkDuplicateBirthdayTitle(val) {
      const isBirthday = document.getElementById('is-birthday-checkbox').checked;
      if (!isBirthday) {
        clearBirthdayDuplicateError();
        return false;
      }

      const titleLower = val.trim().toLowerCase();
      const editingId = document.getElementById('editing-note-id').value;
      const editingNote = editingId ? getNoteById(editingId) : null;
      const editingGroupId = editingNote?.repeatGroupId;
      const errorMsg = document.getElementById('bday-duplicate-error');
      const submitBtn = document.querySelector('#modal-view-form button[onclick="addNoteToCurrentDay()"]');
      const inputEl = document.getElementById('new-note-title');

      if (!titleLower) {
        clearBirthdayDuplicateError();
        return false;
      }

      let exists = false;
      Object.keys(dayDataMap).forEach(key => {
        const notesArr = dayDataMap[key];
        if (Array.isArray(notesArr) && !exists) {
          const match = notesArr.find(n => {
            if (editingId && (n.id === editingId || n.birthdayOwnerId === editingId)) return false;
            if (editingGroupId && n.repeatGroupId === editingGroupId) return false;
            return n.isBirthday && (n.title || n.text || '').trim().toLowerCase() === titleLower;
          });
          if (match) exists = true;
        }
      });

      if (exists) {
        if (errorMsg) errorMsg.classList.remove('hidden');
        if (inputEl) inputEl.classList.add('border-red-500', 'ring-1', 'ring-red-500');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.classList.add('opacity-50', 'cursor-not-allowed');
        }
        return true;
      } else {
        clearBirthdayDuplicateError();
        return false;
      }
    }

    function clearBirthdayDuplicateError() {
      const errorMsg = document.getElementById('bday-duplicate-error');
      const submitBtn = document.querySelector('#modal-view-form button[onclick="addNoteToCurrentDay()"]');
      const inputEl = document.getElementById('new-note-title');

      if (errorMsg) errorMsg.classList.add('hidden');
      if (inputEl) inputEl.classList.remove('border-red-500', 'ring-1', 'ring-red-500');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove('opacity-50', 'cursor-not-allowed');
      }
    }

    function setEventFormMode(isEvent) {
      document.getElementById('is-event-form').value = String(isEvent);
      document.getElementById('note-description-container').classList.toggle('hidden', isEvent);
      const isShift = document.getElementById('is-shift-checkbox')?.checked;
      const eventTypeOptions = document.getElementById('event-type-options');
      if (eventTypeOptions) {
        eventTypeOptions.classList.toggle('hidden', !!isShift);
        eventTypeOptions.classList.toggle('flex', !isShift);
      }
    }

    function toggleSpecialTypeInput(type) {
      const shiftContainer = document.getElementById('shift-details-container');
      const noteTimeContainer = document.getElementById('note-time-container');
      const bdayContainer = document.getElementById('birthday-date-container');
      const anniversaryContainer = document.getElementById('anniversary-date-container');
      const isBirthday = type === 'birthday';
      const isAnniversary = type === 'anniversary';
      const isFixedAbbrev = isBirthday || isAnniversary;
      if (noteTimeContainer) noteTimeContainer.classList.toggle('hidden', type !== 'none' || isEventFormActive());
      const titleLabel = document.getElementById('new-note-title-label');
      const abbrevLabel = document.getElementById('new-note-abbrev-label');
      const abbrevInput = document.getElementById('new-note-abbrev');

      if (titleLabel) titleLabel.textContent = isEventFormActive() ? 'Nombre:' : 'Título de la nota:';
      if (abbrevLabel) abbrevLabel.textContent = isFixedAbbrev ? 'Abreviatura fija:' : 'Abreviatura (Auto si está vacía):';
      if (abbrevInput) {
        abbrevInput.disabled = isFixedAbbrev;
        if (isBirthday) {
          abbrevInput.value = 'CUMPL';
        } else if (isAnniversary) {
          abbrevInput.value = 'ANIV';
        } else if (type === 'shift' || type === 'none') {
          if (['CUMPL', 'ANIV'].includes(abbrevInput.value)) {
            abbrevInput.value = '';
          }
        }
      }

      if (type === 'shift') {
        shiftContainer.classList.remove('hidden');
        shiftContainer.classList.add('flex');
        bdayContainer.classList.add('hidden');
        bdayContainer.classList.remove('flex');
        anniversaryContainer.classList.add('hidden');
      } else if (type === 'birthday') {
        bdayContainer.classList.remove('hidden');
        bdayContainer.classList.add('flex');
        shiftContainer.classList.add('hidden');
        shiftContainer.classList.remove('flex');
        anniversaryContainer.classList.add('hidden');
      } else if (type === 'anniversary') {
        bdayContainer.classList.add('hidden');
        bdayContainer.classList.remove('flex');
        shiftContainer.classList.add('hidden');
        shiftContainer.classList.remove('flex');
        anniversaryContainer.classList.remove('hidden');
      } else {
        shiftContainer.classList.add('hidden');
        shiftContainer.classList.remove('flex');
        bdayContainer.classList.add('hidden');
        bdayContainer.classList.remove('flex');
        anniversaryContainer.classList.add('hidden');
      }
    }

    function isEventFormActive() {
      return document.getElementById('is-event-form').value === 'true';
    }

    function selectFormEventType(type) {
      const isNoteRadio = document.getElementById('is-note-checkbox');
      const isBdayRadio = document.getElementById('is-birthday-checkbox');
      const isAnivRadio = document.getElementById('is-anniversary-checkbox');

      if (isNoteRadio) isNoteRadio.checked = (type === 'note');
      if (isBdayRadio) isBdayRadio.checked = (type === 'birthday');
      if (isAnivRadio) isAnivRadio.checked = (type === 'anniversary');

      updateEventTypeVisualButtons(type);
      handleEventTypeChange();
    }

    function updateEventTypeVisualButtons(type) {
      const btnNote = document.getElementById('event-type-btn-note');
      const btnBday = document.getElementById('event-type-btn-birthday');
      const btnAniv = document.getElementById('event-type-btn-anniversary');

      const isNote = type === 'note';
      const isBday = type === 'birthday';
      const isAniv = type === 'anniversary';

      if (btnNote) {
        btnNote.className = `py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 transition-all active:scale-95 ${isNote ? 'bg-teal-500/20 border-teal-400 text-teal-300 font-bold shadow-sm ring-1 ring-teal-400/50' : 'bg-slate-900 border-slate-700/80 text-slate-400 font-medium hover:bg-slate-800 hover:text-slate-200'}`;
      }

      if (btnBday) {
        btnBday.className = `py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 transition-all active:scale-95 ${isBday ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold shadow-sm ring-1 ring-amber-400/50' : 'bg-slate-900 border-slate-700/80 text-slate-400 font-medium hover:bg-slate-800 hover:text-slate-200'}`;
      }

      if (btnAniv) {
        btnAniv.className = `py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 transition-all active:scale-95 ${isAniv ? 'bg-rose-500/20 border-rose-400 text-rose-300 font-bold shadow-sm ring-1 ring-rose-400/50' : 'bg-slate-900 border-slate-700/80 text-slate-400 font-medium hover:bg-slate-800 hover:text-slate-200'}`;
      }
    }

    function handleEventTypeChange() {
      const isNote = document.getElementById('is-note-checkbox')?.checked;
      const isBirthday = document.getElementById('is-birthday-checkbox').checked;
      const isAnniversary = document.getElementById('is-anniversary-checkbox').checked;
      updateEventTypeVisualButtons(isNote ? 'note' : (isBirthday ? 'birthday' : (isAnniversary ? 'anniversary' : 'note')));
      const isShift = document.getElementById('is-shift-checkbox').checked;
      const abbrevInput = document.getElementById('new-note-abbrev');
      const isEditing = !!document.getElementById('editing-note-id').value;

      setLockExistingTagFields(false);
      if (isNote) {
        document.getElementById('is-event-form').value = 'false';
        document.getElementById('modal-title-text').textContent = isEditing ? "Editar Nota" : "Nueva Nota";
        document.getElementById('form-submit-label').textContent = isEditing ? "Guardar Nota" : "Guardar e Incluir Nota";
        document.getElementById('note-description-container').classList.remove('hidden');
        document.getElementById('note-time-container').classList.remove('hidden');
        
        if (['CUMPL', 'ANIV'].includes(abbrevInput.value)) {
          abbrevInput.value = '';
        }
        toggleSpecialTypeInput('none');
        clearBirthdayDuplicateError();
        return;
      }

      // Modo Cumpleaños o Aniversario
      document.getElementById('is-event-form').value = 'true';
      document.getElementById('note-description-container').classList.add('hidden');
      document.getElementById('note-time-container').classList.add('hidden');

      if (isBirthday) {
        document.getElementById('modal-title-text').textContent = isEditing ? "Editar Cumpleaños" : "Nota de Cumpleaños";
        document.getElementById('form-submit-label').textContent = isEditing ? "Guardar Cumpleaños" : "Guardar e Incluir Cumpleaños";
        const birthInput = document.getElementById('new-note-birthdate');
        if (birthInput && (!birthInput.value || !isEditing)) {
          const dStr = String(selectedDate.getDate()).padStart(2, '0');
          const mStr = String(selectedDate.getMonth() + 1).padStart(2, '0');
          birthInput.value = `${dStr}/${mStr}/2000`;
        }
      } else if (isAnniversary) {
        document.getElementById('modal-title-text').textContent = isEditing ? "Editar Aniversario" : "Nuevo Aniversario";
        document.getElementById('form-submit-label').textContent = isEditing ? "Guardar Aniversario" : "Guardar e Incluir Aniversario";
        const annivInput = document.getElementById('new-note-anniversary-date');
        if (annivInput && (!annivInput.value || !isEditing)) {
          const dStr = String(selectedDate.getDate()).padStart(2, '0');
          const mStr = String(selectedDate.getMonth() + 1).padStart(2, '0');
          annivInput.value = `${dStr}/${mStr}/${selectedDate.getFullYear()}`;
        }
      }

      if (!isBirthday && !isAnniversary && ['CUMPL', 'ANIV'].includes(abbrevInput.value)) {
        abbrevInput.value = '';
      }
      toggleSpecialTypeInput(isShift ? 'shift' : (isBirthday ? 'birthday' : (isAnniversary ? 'anniversary' : 'none')));
      if (!isBirthday) clearBirthdayDuplicateError();
    }

    function calculateShiftDuration() {
      const startVal = document.getElementById('new-shift-start').value;
      const endVal = document.getElementById('new-shift-end').value;
      const hoursInput = document.getElementById('new-note-hours');
      const minsInput = document.getElementById('new-note-mins');
      
      if (!startVal || !endVal) {
        if (hoursInput) hoursInput.value = 0;
        if (minsInput) minsInput.value = 0;
        return;
      }

      const sParts = startVal.split(':').map(Number);
      const eParts = endVal.split(':').map(Number);
      if (sParts.length < 2 || eParts.length < 2 || isNaN(sParts[0]) || isNaN(eParts[0]) || isNaN(sParts[1]) || isNaN(eParts[1])) {
        if (hoursInput) hoursInput.value = 0;
        if (minsInput) minsInput.value = 0;
        return;
      }

      let startMins = sParts[0] * 60 + sParts[1];
      let endMins = eParts[0] * 60 + eParts[1];

      if (endMins < startMins) {
        endMins += 24 * 60;
      }

      // Si las horas son exactamente iguales, se asume un turno completo de 24 horas (1440 mins)
      const diffMins = (endMins === startMins && startVal !== "") ? 24 * 60 : (endMins - startMins);
      if (hoursInput) hoursInput.value = Math.floor(diffMins / 60);
      if (minsInput) minsInput.value = diffMins % 60;
    }

    function isVisibleModalNoteItem(n) {
      return !!(n &&
        !n.isHiddenCounter &&
        !String(n.id || '').startsWith('bday_cnt_') &&
        (!n.birthdayOwnerId || n.isBirthday || n.isEvent || (Array.isArray(n.eventTypes) && n.eventTypes.includes('anniversary'))) &&
        (isCalendarNote(n) || n.isDayMarker || n.isDayOff || DAY_MARKER_TYPES[n.markerType] || (n.isShift && DAY_MARKER_TYPES[n.shiftStatus])));
    }

    function applyDayNotesOrderFromIds(orderedIds) {
      if (!Array.isArray(orderedIds) || orderedIds.length < 2) return;
      const dateKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const arr = Array.isArray(dayDataMap[dateKey]) ? [...dayDataMap[dateKey]] : [];
      const visIndices = [];
      const visMap = new Map();
      arr.forEach((n, idx) => {
        if (isVisibleModalNoteItem(n)) {
          visIndices.push(idx);
          visMap.set(n.id, n);
        }
      });
      if (visIndices.length < 2) return;
      const reordered = [];
      orderedIds.forEach(id => {
        if (visMap.has(id)) {
          reordered.push(visMap.get(id));
          visMap.delete(id);
        }
      });
      visMap.forEach(n => reordered.push(n));
      visIndices.forEach((idx, i) => { arr[idx] = reordered[i]; });
      dayDataMap[dateKey] = arr;
      if (!saveToLocalStorage()) return;
      currentModalNotes = JSON.parse(JSON.stringify(dayDataMap[dateKey]));
      renderAll();
    }

    function initDayNoteTouchDrag(container) {
      if (!container || container._touchDragBound) return;
      container._touchDragBound = true;
      container._suppressClickUntil = 0;
      let dragItem = null;
      let moved = false;

      container.addEventListener('click', ev => {
        if (Date.now() < (container._suppressClickUntil || 0)) {
          ev.stopPropagation();
          ev.preventDefault();
        }
      }, true);

      const getClientY = ev => (ev.touches && ev.touches[0] ? ev.touches[0].clientY : ev.clientY);

      const onStart = ev => {
        const handle = ev.target && ev.target.closest ? ev.target.closest('[data-note-drag-handle]') : null;
        if (!handle) return;
        const row = handle.closest('.day-note-sortable-item');
        if (!row) return;
        dragItem = row;
        moved = false;
        dragItem.classList.add('ring-2', 'ring-teal-400', 'bg-slate-800', 'opacity-90', 'scale-[1.02]');
        try { if (navigator.vibrate) navigator.vibrate(15); } catch (_) {}
      };

      const onMove = ev => {
        if (!dragItem) return;
        if (ev.cancelable) ev.preventDefault();
        const y = getClientY(ev);
        const rows = Array.from(container.querySelectorAll('.day-note-sortable-item'));
        for (const row of rows) {
          if (row === dragItem) continue;
          const rect = row.getBoundingClientRect();
          const mid = rect.top + rect.height / 2;
          if (y < mid && dragItem.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_PRECEDING) {
            container.insertBefore(dragItem, row);
            moved = true;
            break;
          } else if (y > mid && dragItem.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING) {
            container.insertBefore(dragItem, row.nextSibling);
            moved = true;
            break;
          }
        }
      };

      const onEnd = () => {
        if (!dragItem) return;
        dragItem.classList.remove('ring-2', 'ring-teal-400', 'bg-slate-800', 'opacity-90', 'scale-[1.02]');
        dragItem = null;
        if (moved) {
          container._suppressClickUntil = Date.now() + 350;
          const orderedIds = Array.from(container.querySelectorAll('.day-note-sortable-item'))
            .map(el => el.getAttribute('data-note-id'))
            .filter(Boolean);
          applyDayNotesOrderFromIds(orderedIds);
        }
      };

      container.addEventListener('touchstart', onStart, { passive: true });
      container.addEventListener('touchmove', onMove, { passive: false });
      container.addEventListener('touchend', onEnd);
      container.addEventListener('touchcancel', onEnd);
      container.addEventListener('mousedown', onStart);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onEnd);
    }

    function renderModalNotesList() {
      const container = document.getElementById('modal-notes-list');
      if (!container) return;
      container.innerHTML = '';

      const visibleNotes = currentModalNotes.filter(n =>
        n &&
        !n.isHiddenCounter &&
        !String(n.id || '').startsWith('bday_cnt_') &&
        (!n.birthdayOwnerId || n.isBirthday || n.isEvent || (Array.isArray(n.eventTypes) && n.eventTypes.includes('anniversary'))) &&
        (isCalendarNote(n) || n.isDayMarker || n.isDayOff || DAY_MARKER_TYPES[n.markerType] || (n.isShift && DAY_MARKER_TYPES[n.shiftStatus]))
      );
      const selectedDateKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const scheduledDoses = getDosesForMedDate(selectedDateKey, true, true);
      const scheduledControls = getHealthControlsForDate(selectedDateKey, true);
      const scheduledVehicles = (typeof getVehicleEventsForDate === 'function') ? getVehicleEventsForDate(selectedDateKey) : [];
      const dayHoliday = getHolidayForDateKey(selectedDateKey);
      updatePasteNoteButton();

      if (dayHoliday) {
        const countryMeta = getActiveCountryMeta();
        const holidayItem = document.createElement('div');
        holidayItem.className = 'bg-rose-950/35 p-2.5 rounded-lg border border-rose-500/50 hover:border-rose-400 flex items-center justify-between gap-2 shadow-sm cursor-pointer transition-colors';
        holidayItem.setAttribute('role', 'button');
        holidayItem.setAttribute('tabindex', '0');
        const openHolidayPreview = () => showAssignedNotePreview({
          title: dayHoliday.name,
          text: dayHoliday.name,
          assignedDate: selectedDateKey,
          previewType: `Feriado en ${countryMeta.flag} ${countryMeta.name}`,
          description: `${dayHoliday.type || 'Feriado Nacional'}${dayHoliday.irrenunciable ? ' · Feriado Irrenunciable' : ''}. Actualizado automáticamente según el país de ejecución (${countryMeta.name}).`,
          color: '#E11D48'
        });
        holidayItem.onclick = openHolidayPreview;
        holidayItem.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openHolidayPreview();
          }
        };
        holidayItem.innerHTML = `
          <div class="flex items-center gap-2.5 flex-1 min-w-0">
            <span class="w-3 h-3 rounded-full shrink-0 bg-rose-500"></span>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-xs text-rose-100 truncate">${escapeHtml(dayHoliday.name)}</span>
                <span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 border border-rose-500/40 flex items-center gap-1">
                  <span>${escapeHtml(countryMeta.flag)}</span> FERIADO
                </span>
                ${dayHoliday.irrenunciable ? `<span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-rose-600 text-white">IRRENUNCIABLE</span>` : ''}
              </div>
              <span class="text-[10px] text-rose-300/90 font-semibold mt-0.5">
                Feriado oficial de ${escapeHtml(countryMeta.name)}
              </span>
            </div>
          </div>
          <button type="button" onclick="event.stopPropagation(); closeDayDetailModal(); openHolidaysModal();" class="shrink-0 px-2 py-1 rounded-lg bg-rose-900/50 hover:bg-rose-800/60 text-rose-200 border border-rose-500/40 text-[10px] font-bold transition-colors">
            Ver todos
          </button>
        `;
        container.appendChild(holidayItem);
      }

      if (visibleNotes.length === 0 && scheduledDoses.length === 0 && scheduledControls.length === 0 && scheduledVehicles.length === 0 && !dayHoliday) {
        container.innerHTML = `
          <div class="text-center py-6 text-slate-400 text-xs italic bg-slate-900/50 rounded-lg border border-slate-800">
            ${getDayMarker(currentModalNotes) ? `Este día está marcado como ${escapeHtml((getDayMarker(currentModalNotes).title || DAY_MARKER_TYPES[getDayMarkerType(getDayMarker(currentModalNotes))].title).toLowerCase())}.` : 'No hay notas asignadas para este día.'}
          </div>
        `;
        return;
      }

      if (visibleNotes.length >= 2) {
        const dragHint = document.createElement('p');
        dragHint.className = 'text-[10px] text-slate-400 px-1 flex items-center gap-1.5';
        dragHint.innerHTML = '<span>⠿</span><span>Mantén y arrastra con el dedo para ordenar las notas del día</span>';
        container.appendChild(dragHint);
      }

      visibleNotes.forEach(note => {
        const item = document.createElement('div');
        item.className = 'day-note-sortable-item bg-slate-900 p-2.5 rounded-lg border border-slate-700/80 flex items-center justify-between gap-2 shadow-sm cursor-pointer hover:border-teal-500/60 transition-all';
        item.setAttribute('data-note-id', note.id || '');
        item.setAttribute('role', 'button');
        item.setAttribute('tabindex', '0');
        item.setAttribute('aria-label', `Vista previa de ${note.title || note.text || 'nota'}`);
        item.onclick = () => showAssignedNotePreview(note.id);
        item.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            showAssignedNotePreview(note.id);
          }
        };

        const labelText = note.abbrev ? note.abbrev : generateSmartAbbrev(note.title || note.text);

        let typeBadgeHTML = '';
        if (note.isBirthday || note.isEvent || (Array.isArray(note.eventTypes) && note.eventTypes.length > 0)) {
          typeBadgeHTML = `<span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1"><i class="fa-solid ${note.isBirthday ? 'fa-cake-candles' : 'fa-calendar-day'} text-[9px]"></i> EVENTO</span>`;
        } else if (note.isShift) {
          typeBadgeHTML = `<span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center gap-1"><i class="fa-solid fa-user-doctor text-[9px]"></i> TURNO</span>`;
        } else {
          typeBadgeHTML = `<span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/40 flex items-center gap-1"><i class="fa-solid fa-note-sticky text-[9px]"></i> NOTA</span>`;
        }

        const editableNote = (note.birthdayOwnerId && getNoteById(note.birthdayOwnerId)) || note;
        const safeNoteJSON = escapeHtml(JSON.stringify(editableNote));

        item.innerHTML = `
          <div class="flex items-center gap-2 flex-1 min-w-0">
            ${visibleNotes.length >= 2 ? `<span data-note-drag-handle="1" onclick="event.stopPropagation()" title="Arrastra para ordenar" aria-label="Arrastrar para ordenar" style="touch-action:none;" class="px-1.5 py-2 -ml-1 text-slate-400 hover:text-teal-300 cursor-grab active:cursor-grabbing select-none text-sm leading-none shrink-0">⠿</span>` : ''}
            <span class="w-3 h-3 rounded-full shrink-0" style="background-color: ${safeColor(note.color, '#14B8A6')}"></span>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-xs text-slate-100 truncate">${escapeHtml(note.title || note.text)}</span>
                <span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase bg-slate-800 text-slate-300 border border-slate-700">${escapeHtml(labelText)}</span>
                ${typeBadgeHTML}
                ${note.repeat && note.repeat !== 'none' ? `<i class="fa-solid fa-arrows-rotate text-[10px] text-teal-400" title="Repetición activa"></i>` : ''}
              </div>
              ${note.noteTime ? `<span class="text-[10px] text-teal-300 font-semibold mt-0.5"><i class="fa-regular fa-clock text-[9px] mr-1"></i>${escapeHtml(formatTime(note.noteTime))}</span>` : ''}
              ${note.description ? `<p class="text-[11px] text-slate-400 truncate mt-0.5">${escapeHtml(note.description)}</p>` : ''}
              ${note.isShift ? `<span class="text-[10px] text-purple-400 font-semibold mt-0.5"><i class="fa-solid ${note.shiftStatus ? 'fa-tag' : 'fa-clock'} text-[9px] mr-1"></i>${escapeHtml(note.shiftType || 'Turno')}${note.shiftStatus ? '' : `: ${escapeHtml(formatTime(note.shiftStart))} - ${escapeHtml(formatTime(note.shiftEnd))}`}</span>` : ''}
            </div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-note-data="${safeNoteJSON}" onclick="event.stopPropagation(); showCreateFormInModal(JSON.parse(this.getAttribute('data-note-data')))" class="p-1.5 text-slate-400 hover:text-teal-400 hover:bg-slate-800 rounded transition-colors">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button type="button" onclick="event.stopPropagation(); deleteNoteFromModal(${jsArg(note.id)})" class="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded transition-colors">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        `;
        container.appendChild(item);
      });

      initDayNoteTouchDrag(container);

      scheduledDoses.forEach(({ med, time, doseId, isBaby, rawDoseId, babyId }) => {
        let isTaken = false;
        if (isBaby) {
          const bt = getBabyTrackerDataSafe();
          if (bt && Array.isArray(bt.babies)) {
            const b = bt.babies.find(item => item.id === babyId);
            if (b && b.health && b.health.medLogs) {
              isTaken = !!b.health.medLogs[`${selectedDateKey}_${rawDoseId}`];
            }
          }
        } else {
          isTaken = !!medLogs[`${selectedDateKey}_${doseId}`];
        }

        const item = document.createElement('div');
        item.className = `bg-slate-900 p-2.5 rounded-lg border ${isBaby ? 'border-sky-800/60 hover:border-sky-500/70' : 'border-blue-800/60 hover:border-blue-500/70'} flex items-center justify-between gap-2 shadow-sm cursor-pointer transition-colors`;
        item.setAttribute('role', 'button');
        item.setAttribute('tabindex', '0');
        item.setAttribute('aria-label', `Vista previa del medicamento ${med.name}`);
        const showMedicationPreview = () => showAssignedNotePreview({
          title: med.name,
          text: med.name,
          noteTime: time,
          assignedDate: selectedDateKey,
          previewType: isBaby ? 'Medicamento de Bebé' : 'Medicamento',
          assignedMedication: med,
          medicationTaken: isTaken,
          color: isBaby ? '#0ea5e9' : '#3B82F6'
        });
        item.onclick = showMedicationPreview;
        item.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            showMedicationPreview();
          }
        };

        const baseDoseStr = med.doseVal ? `${med.doseVal} ${med.doseUnit || ''}`.trim() : (med.dose || '');
        const formText = med.formType ? ` · Frasco: ${med.formType}` : '';
        const takeCalc = (med.doseVal && med.doseUnit) ? formatMedicationDose(med) : '';
        const calcPart = (takeCalc && takeCalc !== baseDoseStr) ? ` · Toma: ${takeCalc}` : '';
        const doseDetails = `${baseDoseStr}${formText}${calcPart}`;
        const freqText = med.frequency ? ` · cada ${med.frequency}h` : '';

        item.innerHTML = `
          <div class="flex items-center gap-2.5 flex-1 min-w-0">
            <span class="w-3 h-3 rounded-full shrink-0 ${isBaby ? 'bg-sky-400' : 'bg-blue-500'}"></span>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-xs text-slate-100 truncate">${escapeHtml(med.name)}</span>
                <span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded ${isBaby ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'} flex items-center gap-1">
                  <i class="fa-solid fa-pills text-[9px]"></i> ${isBaby ? 'BEBÉ TOMA' : 'MEDICAMENTO'}
                </span>
              </div>
              <span class="text-[10px] ${isBaby ? 'text-sky-200' : 'text-blue-200'} font-semibold mt-0.5 flex items-center gap-1">
                <i class="fa-regular fa-clock text-[9px]"></i> ${escapeHtml(formatTime(time))}
                ${doseDetails ? `<span class="text-slate-400 font-normal">(${escapeHtml(doseDetails)}${escapeHtml(freqText)})</span>` : ''}
              </span>
              ${med.notes ? `<p class="text-[10px] text-slate-400 truncate mt-0.5">${escapeHtml(med.notes)}</p>` : ''}
            </div>
          </div>
          <button type="button" onclick="event.stopPropagation(); toggleDoseLog(${jsArg(selectedDateKey)}, ${jsArg(doseId)})" class="shrink-0 px-2.5 py-1.5 rounded-lg border font-bold text-[10px] flex items-center gap-1.5 transition-all shadow-sm active:scale-95 ${isTaken ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' : 'bg-blue-600 hover:bg-blue-500 text-white border-transparent'}">
            <i class="fa-solid ${isTaken ? 'fa-circle-check text-emerald-400' : 'fa-circle text-white'}"></i>
            <span>${isTaken ? 'Tomada' : 'Dar Toma'}</span>
          </button>
        `;
        container.appendChild(item);
      });

      scheduledControls.forEach(control => {
        const item = document.createElement('div');
        item.className = `bg-slate-900 p-2.5 rounded-lg border ${control.isBaby ? 'border-purple-800/60 hover:border-purple-500/70' : 'border-indigo-800/60 hover:border-indigo-500/70'} flex items-center justify-between gap-2 shadow-sm cursor-pointer transition-colors`;
        item.setAttribute('role', 'button');
        item.setAttribute('tabindex', '0');
        item.setAttribute('aria-label', `Vista previa del control de salud de ${control.person || control.name}`);
        const showControlPreview = () => showAssignedNotePreview({
          title: control.person || control.name,
          text: control.person || control.name,
          noteTime: control.time,
          assignedDate: control.date,
          description: control.notes,
          previewType: control.isBaby ? 'Control de Bebé' : 'Control de salud',
          assignedHealthControl: control,
          color: control.isBaby ? '#a855f7' : '#6366F1'
        });
        item.onclick = showControlPreview;
        item.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            showControlPreview();
          }
        };

        const isAttended = control.attended === true;
        const typeLabel = control.customType || (control.type ? formatHealthControlTypes(control) : 'Control');

        item.innerHTML = `
          <div class="flex items-center gap-2.5 flex-1 min-w-0">
            <span class="w-3 h-3 rounded-full shrink-0 ${control.isBaby ? 'bg-purple-400' : 'bg-indigo-500'}"></span>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-xs text-slate-100 truncate">${escapeHtml(control.person || control.name)}</span>
                <span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded ${control.isBaby ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'} flex items-center gap-1">
                  <i class="fa-solid fa-house-medical text-[9px]"></i> ${escapeHtml(typeLabel)}
                </span>
              </div>
              <span class="text-[10px] ${control.isBaby ? 'text-purple-200' : 'text-indigo-200'} font-semibold mt-0.5">
                <i class="fa-regular fa-clock text-[9px] mr-1"></i>${escapeHtml(formatTime(control.time))}
              </span>
              ${control.location ? `<p class="text-[10px] text-slate-400 truncate mt-0.5"><i class="fa-solid fa-location-dot mr-1"></i>${escapeHtml(control.location)}</p>` : ''}
              ${control.notes ? `<p class="text-[10px] text-slate-400 truncate mt-0.5">${escapeHtml(control.notes)}</p>` : ''}
            </div>
          </div>
          <button type="button" onclick="event.stopPropagation(); toggleHealthControlAttended(${jsArg(control.id)}, ${control.isBaby ? 'true' : 'false'}, ${control.babyId ? jsArg(control.babyId) : 'null'})" class="shrink-0 px-2.5 py-1.5 rounded-lg border font-bold text-[10px] flex items-center gap-1.5 transition-all shadow-sm active:scale-95 ${isAttended ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' : 'bg-indigo-600 hover:bg-indigo-500 text-white border-transparent'}">
            <i class="fa-solid ${isAttended ? 'fa-circle-check text-emerald-400' : 'fa-circle text-white'}"></i>
            <span>${isAttended ? 'Realizado' : 'Marcar'}</span>
          </button>
        `;
        container.appendChild(item);
      });

      scheduledVehicles.forEach(veh => {
        const item = document.createElement('div');
        item.className = 'bg-slate-900 p-2.5 rounded-lg border border-sky-800/60 hover:border-sky-500/70 flex items-center justify-between gap-2 shadow-sm cursor-pointer transition-colors';
        item.setAttribute('role', 'button');
        item.setAttribute('tabindex', '0');
        item.setAttribute('aria-label', `Vehículo ${veh.vehicleName}: ${veh.label}`);
        const openVehEdit = () => {
          closeDayDetailModal();
          if (typeof openVehicleModal === 'function') openVehicleModal(veh.vehicleId);
        };
        item.onclick = openVehEdit;
        item.onkeydown = event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openVehEdit();
          }
        };
        item.innerHTML = `
          <div class="flex items-center gap-2.5 flex-1 min-w-0">
            <span class="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sm shrink-0">🚗</span>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-xs text-slate-100 truncate">${escapeHtml(veh.label)}</span>
                <span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40">VEHÍCULO</span>
              </div>
              <span class="text-[10px] text-sky-200 font-semibold mt-0.5 truncate">${escapeHtml(veh.vehicleName)}${veh.plate ? ` · ${escapeHtml(veh.plate)}` : ''}</span>
            </div>
          </div>
          <button type="button" onclick="event.stopPropagation(); renewVehicleItemOneYear(${jsArg(veh.vehicleId)}, ${jsArg(veh.field)}); openDayDetailModal();" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/40 font-bold text-[10px] transition-all active:scale-95">✓ +1 año</button>
        `;
        container.appendChild(item);
      });
    }

    function addNoteToCurrentDay() {
      const titleInput = document.getElementById('new-note-title').value.trim();
      const descInput = document.getElementById('new-note-textarea').value.trim();
      const abbrevInput = document.getElementById('new-note-abbrev').value.trim().toUpperCase();
      const editingId = document.getElementById('editing-note-id').value;

      const isShift = document.getElementById('is-shift-checkbox').checked;
      const isNote = document.getElementById('is-note-checkbox')?.checked;
      const isBirthday = !isNote && document.getElementById('is-birthday-checkbox').checked;
      const isAnniversary = !isNote && document.getElementById('is-anniversary-checkbox').checked;
      const isEventForm = !isNote && document.getElementById('is-event-form').value === 'true';
      const shiftStatus = isShift ? document.getElementById('new-shift-status').value : 'regular';
      const shiftStatusConfig = DAY_MARKER_TYPES[shiftStatus] || null;
      const shiftPermissionType = shiftStatus === 'specialPermission'
        ? document.getElementById('special-permission-kind').value
        : '';
      const permissionTitle = shiftPermissionType === 'vacation'
        ? 'Permiso vacacional'
        : (shiftPermissionType === 'administrative' ? 'Permiso administrativo' : '');
      const selectedShiftTypeRaw = document.getElementById('new-shift-type').value || 'Turno';
      const customShiftName = (document.getElementById('new-shift-custom-name')?.value || '').trim();
      const resolvedShiftType = (selectedShiftTypeRaw === 'Personalizado' && customShiftName) ? customShiftName : selectedShiftTypeRaw;
      const defaultShiftTitle = isShift ? resolvedShiftType : '';
      const noteTitle = shiftStatusConfig
        ? (shiftStatus === 'specialPermission' ? permissionTitle : shiftStatusConfig.title)
        : (titleInput || defaultShiftTitle);
      const eventTypes = [
        isBirthday ? 'birthday' : null,
        isAnniversary ? 'anniversary' : null
      ].filter(Boolean);

      if (!noteTitle) {
        showToast('Campo Requerido', 'Por favor ingresa un título para la nota.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }
      if (isEventForm && !isBirthday && !isAnniversary) {
        showToast('Tipo de evento requerido', 'Selecciona si el evento es un Cumpleaños o un Aniversario.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }
      if (shiftStatus === 'specialPermission' && !shiftPermissionType) {
        showToast('Tipo requerido', 'Selecciona si el permiso especial es vacacional o administrativo.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      if (isBirthday && checkDuplicateBirthdayTitle(noteTitle)) {
        return;
      }

      let shiftTargetDate = selectedDate;
      if (isShift) {
        const manualShiftDateVal = document.getElementById('new-shift-date')?.value.trim();
        if (manualShiftDateVal) {
          const parsedShift = parseBirthdayDateInput(manualShiftDateVal);
          if (!parsedShift) {
            showToast('Fecha no válida', 'Ingresa una fecha válida en formato DD/MM/AAAA o déjala vacía para usar el día seleccionado.', 'fa-triangle-exclamation', 'text-amber-400');
            return;
          }
          shiftTargetDate = parsedShift.date;
        }
      }

      let birthdayDate = null;
      let birthDateISO = null;
      let anniversaryDate = null;
      let anniversaryDateISO = null;
      if (isBirthday) {
        const parsedBirthDate = parseBirthdayDateInput(document.getElementById('new-note-birthdate').value);
        if (!document.getElementById('new-note-birthdate').value.trim()) {
          showToast('Fecha requerida', 'Ingresa la fecha en formato día/mes/año (DD/MM/AAAA).', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        if (!parsedBirthDate) {
          showToast('Fecha no válida', 'Usa una fecha válida en formato DD/MM/AAAA.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }

        birthdayDate = parsedBirthDate.date;
        birthDateISO = parsedBirthDate.iso;
        const today = new Date();
        const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
        if (birthDateISO > todayKey) {
          showToast('Fecha no válida', 'La fecha de nacimiento no puede estar en el futuro.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
      }

      if (isAnniversary) {
        const anniversaryInput = document.getElementById('new-note-anniversary-date');
        const parsedAnniversaryDate = parseBirthdayDateInput(anniversaryInput.value);
        if (!anniversaryInput.value.trim()) {
          showToast('Fecha requerida', 'Ingresa la fecha del aniversario en formato día/mes/año (DD/MM/AAAA).', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
        if (!parsedAnniversaryDate) {
          showToast('Fecha no válida', 'Usa una fecha válida en formato DD/MM/AAAA.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }

        anniversaryDate = parsedAnniversaryDate.date;
        anniversaryDateISO = parsedAnniversaryDate.iso;
        const today = new Date();
        const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
        if (anniversaryDateISO > todayKey) {
          showToast('Fecha no válida', 'La fecha del aniversario no puede estar en el futuro.', 'fa-triangle-exclamation', 'text-amber-400');
          return;
        }
      }

      const repeatType = 'none';
      const statusDuration = shiftStatusConfig
        ? Math.max(1, Math.min(30, Number(document.getElementById('shift-status-duration').value) || 1))
        : 1;
      const existingNote = editingId ? getNoteById(editingId) : null;
      const needsRepeatGroup = statusDuration > 1 || repeatType !== 'none' || isBirthday || isAnniversary;
      const baseGroupId = needsRepeatGroup
        ? (existingNote && existingNote.repeatGroupId ? existingNote.repeatGroupId : generateId('group'))
        : '';
      const noteAbbrev = shiftStatus === 'specialPermission'
        ? (shiftPermissionType === 'vacation' ? 'VACAC' : 'ADMIN')
        : (shiftStatusConfig
          ? shiftStatusConfig.label
          : (isBirthday ? 'CUMPL' : (isAnniversary ? 'ANIV' : (abbrevInput || generateSmartAbbrev(noteTitle)))));

      // Si se está editando una nota que tenía repeticiones o grupo de cumpleaños, limpiar la serie anterior
      if (existingNote) {
        if (existingNote.repeatGroupId || existingNote.birthdayOwnerId || existingNote.isBirthday) {
          const groupId = existingNote.repeatGroupId;
          const ownerId = existingNote.birthdayOwnerId || existingNote.id;

          for (const k in dayDataMap) {
            if (Array.isArray(dayDataMap[k])) {
              dayDataMap[k] = dayDataMap[k].filter(n => {
                if (groupId && n.repeatGroupId === groupId) return false;
                if (ownerId && (n.birthdayOwnerId === ownerId || n.id === ownerId)) return false;
                if (existingNote.isBirthday && n.isBirthday && n.title === existingNote.title) return false;
                if ((existingNote.isEvent || existingNote.anniversaryDate) && (n.isEvent || n.anniversaryDate) && !n.isBirthday && (n.title === existingNote.title)) return false;
                return true;
              });
            }
          }
        } else {
          removeNoteById(editingId);
        }
      }

      const noteObj = {
        id: editingId || generateId('note'),
        repeatGroupId: baseGroupId,
        title: noteTitle,
        text: noteTitle,
        description: isEventForm ? (existingNote && existingNote.description || '') : descInput,
        noteTime: !isShift && !isBirthday && !isAnniversary && !isEventForm
          ? document.getElementById('new-note-time').value
          : '',
        abbrev: noteAbbrev,
        color: shiftStatus === 'specialPermission'
          ? PERMISSION_TYPE_COLORS[shiftPermissionType]
          : selectedColor,
        isShift: isShift,
        isBirthday: isBirthday,
        isEvent: isEventForm,
        isFavorite: !!(existingNote && existingNote.isFavorite),
        eventTypes: eventTypes,
        repeat: repeatType,
        alarmEnabled: !!document.getElementById('new-note-alarm-enabled')?.checked,
        alarmTime: document.getElementById('new-note-alarm-time')?.value || '09:00'
      };

      if (isShift) {
        noteObj.shiftProfileId = document.getElementById('new-shift-profile-id')?.value
          || (existingNote && existingNote.shiftProfileId)
          || (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1');
        noteObj.shiftType = shiftStatus === 'specialPermission' ? noteTitle : (shiftStatusConfig ? shiftStatusConfig.title : resolvedShiftType);
        noteObj.shiftStart = shiftStatusConfig ? '' : document.getElementById('new-shift-start').value;
        noteObj.shiftEnd = shiftStatusConfig ? '' : document.getElementById('new-shift-end').value;
        noteObj.hours = shiftStatusConfig ? 0 : (parseInt(document.getElementById('new-note-hours').value) || 0);
        noteObj.mins = shiftStatusConfig ? 0 : (parseInt(document.getElementById('new-note-mins').value) || 0);
        if (shiftStatusConfig) noteObj.shiftStatus = shiftStatus;
        if (shiftStatus === 'specialPermission') noteObj.shiftPermissionType = shiftPermissionType;
      }

      if (isBirthday) {
        noteObj.birthDate = birthDateISO;
        noteObj.birthYear = String(birthdayDate.getFullYear());
        noteObj.birthTime = document.getElementById('new-note-birthtime').value;
        noteObj.selectedUnits = ['days', 'weeks', 'months'];

        noteObj.bdayColors = {
          anniversary: selectedColor,
          day: '#F59E0B',
          week: '#38BDF8',
          month: '#10B981'
        };
        noteObj.color = selectedColor;
      }

      if (isAnniversary) noteObj.anniversaryDate = anniversaryDateISO;

      if (isBirthday) selectedDate = birthdayDate;
      else if (isAnniversary) selectedDate = anniversaryDate;
      else if (isShift) selectedDate = shiftTargetDate;
      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());

      if (shiftStatusConfig) {
        for (let dayOffset = 0; dayOffset < statusDuration; dayOffset++) {
          const dayOffDate = createLocalDate(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
          dayOffDate.setDate(dayOffDate.getDate() + dayOffset);
          const dayKey = formatDateKey(dayOffDate.getFullYear(), dayOffDate.getMonth(), dayOffDate.getDate());
          if (!dayDataMap[dayKey]) dayDataMap[dayKey] = [];
          const dayOffNote = {
            ...noteObj,
            id: dayOffset === 0
              ? noteObj.id
              : generateId('note')
          };
          dayDataMap[dayKey].push(dayOffNote);
        }
      } else {
        if (!dayDataMap[key]) dayDataMap[key] = [];
        dayDataMap[key].push(noteObj);
      }

      if (isBirthday) {
        generateBirthdayEvents(selectedDate, noteObj);
      } else if (isAnniversary) {
        generateAnniversaryEvents(selectedDate, noteObj);
      } else if (repeatType !== 'none') {
        generateRecurringEvents(selectedDate, noteObj);
      }

      saveToLocalStorage();
      renderAll();
      closeDayDetailModal();
      showToast('Guardado Exitoso', 'El registro se guardó correctamente.', 'fa-circle-check', 'text-teal-400');
    }

    function getNoteById(id) {
      for (const k in dayDataMap) {
        const arr = dayDataMap[k];
        if (Array.isArray(arr)) {
          const match = arr.find(n => n.id === id);
          if (match) return match;
        }
      }
      return null;
    }

    function removeNoteById(id) {
      for (const k in dayDataMap) {
        if (Array.isArray(dayDataMap[k])) {
          dayDataMap[k] = dayDataMap[k].filter(n => n.id !== id);
        }
      }
    }

    function generateBirthdayEvents(birthDate, birthday) {
      const currentYear = new Date().getFullYear();
      const birthYear = birthDate.getFullYear();
      const month = birthDate.getMonth();
      const day = birthDate.getDate();

      for (let year = Math.max(currentYear - 1, birthYear + 1); year <= currentYear + 5; year++) {
        const eventDay = Math.min(day, new Date(year, month + 1, 0).getDate());
        const eventKey = formatDateKey(year, month, eventDay);
        if (!dayDataMap[eventKey]) dayDataMap[eventKey] = [];
        dayDataMap[eventKey].push({
          id: generateId('bday_event'),
          birthdayOwnerId: birthday.id,
          repeatGroupId: birthday.repeatGroupId || birthday.id,
          title: birthday.title || birthday.text,
          text: birthday.title || birthday.text,
          description: birthday.description || '',
          abbrev: 'CUMPL',
          color: getValidBirthdayColor(
            birthday.bdayColors && birthday.bdayColors.anniversary,
            birthday.color || '#EC4899'
          ),
          isBirthday: true,
          isEvent: true,
          isFavorite: !!birthday.isFavorite,
          eventTypes: birthday.eventTypes || ['birthday'],
          birthDate: birthday.birthDate,
          birthYear: birthday.birthYear,
          birthTime: birthday.birthTime || ''
        });
      }
    }
    function generateAnniversaryEvents(annivDate, anniversary) {
      const currentYear = new Date().getFullYear();
      const startYear = annivDate.getFullYear();
      const month = annivDate.getMonth();
      const day = annivDate.getDate();

      for (let year = Math.max(currentYear - 1, startYear + 1); year <= currentYear + 5; year++) {
        const eventDay = Math.min(day, new Date(year, month + 1, 0).getDate());
        const eventKey = formatDateKey(year, month, eventDay);
        if (!dayDataMap[eventKey]) dayDataMap[eventKey] = [];
        dayDataMap[eventKey].push({
          id: generateId('anniv_event'),
          birthdayOwnerId: anniversary.id,
          repeatGroupId: anniversary.repeatGroupId || anniversary.id,
          title: anniversary.title || anniversary.text,
          text: anniversary.title || anniversary.text,
          description: anniversary.description || '',
          abbrev: anniversary.abbrev || 'ANIV',
          color: anniversary.color || '#F59E0B',
          isBirthday: false,
          isEvent: true,
          eventTypes: ['anniversary'],
          anniversaryDate: anniversary.anniversaryDate || `${startYear}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
        });
      }
    }


    function generateRecurringEvents(startDate, baseNote) {
      const yearsLimit = 2;
      let curr = new Date(startDate.getTime());
      const originalDay = startDate.getDate();
      const originalMonth = startDate.getMonth();
      
      for (let i = 0; i < 300; i++) {
        if (baseNote.repeat === 'daily') {
          curr.setDate(curr.getDate() + 1);
        } else if (baseNote.repeat === 'weekly') {
          curr.setDate(curr.getDate() + 7);
        } else if (baseNote.repeat === 'biweekly') {
          curr.setDate(curr.getDate() + 14);
        } else if (baseNote.repeat === 'monthly') {
          curr.setDate(1);
          curr.setMonth(curr.getMonth() + 1);
          const lastDay = new Date(curr.getFullYear(), curr.getMonth() + 1, 0).getDate();
          curr.setDate(Math.min(originalDay, lastDay));
        } else if (baseNote.repeat === 'yearly') {
          curr.setDate(1);
          curr.setFullYear(curr.getFullYear() + 1);
          curr.setMonth(originalMonth);
          const lastDay = new Date(curr.getFullYear(), originalMonth + 1, 0).getDate();
          curr.setDate(Math.min(originalDay, lastDay));
        }

        if (curr.getFullYear() > startDate.getFullYear() + yearsLimit) break;

        const k = formatDateKey(curr.getFullYear(), curr.getMonth(), curr.getDate());
        if (!dayDataMap[k]) dayDataMap[k] = [];
        const clone = JSON.parse(JSON.stringify(baseNote));
        clone.id = generateId('note');
        dayDataMap[k].push(clone);
      }
    }

    function saveDayDetails() {
      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      dayDataMap[key] = currentModalNotes;
      saveToLocalStorage();
      renderAll();
      closeDayDetailModal();
      showToast('Cambios Guardados', 'Notas actualizadas para este día.', 'fa-circle-check', 'text-teal-400');
    }

    function countRepeatGroupOccurrences(groupId) {
      if (!groupId) return 0;
      let count = 0;
      Object.values(dayDataMap).forEach(notes => {
        if (!Array.isArray(notes)) return;
        notes.forEach(item => {
          if (item && item.repeatGroupId === groupId) count++;
        });
      });
      return count;
    }

    function isRepeatedNoteSeries(note) {
      if (!note) return false;
      if (note.repeat && note.repeat !== 'none') return true;
      if (note.isBirthday || note.birthdayOwnerId || note.isEvent || note.anniversaryDate) return true;
      if (Array.isArray(note.eventTypes) && note.eventTypes.length > 0) return true;
      if (note.repeatGroupId && countRepeatGroupOccurrences(note.repeatGroupId) > 1) return true;
      return false;
    }

    function deleteNoteFromModal(id) {
      const noteToDelete = getNoteById(id);
      if (!noteToDelete) return;

      noteIdPendingDelete = id;

      if (isRepeatedNoteSeries(noteToDelete)) {
        document.getElementById('delete-confirm-modal').classList.remove('hidden');
        document.getElementById('delete-confirm-modal').classList.add('flex');
      } else {
        confirmDeleteAction('single');
      }
    }

    function closeDeleteConfirmModal() {
      document.getElementById('delete-confirm-modal').classList.add('hidden');
      document.getElementById('delete-confirm-modal').classList.remove('flex');
      noteIdPendingDelete = null;
    }

    function confirmDeleteAction(mode) {
      if (!noteIdPendingDelete) return;

      const targetNote = getNoteById(noteIdPendingDelete);
      const currentKey = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());

      if (mode === 'single' || !targetNote) {
        if (targetNote && targetNote.isShift && targetNote.id) {
          recordDeletedShiftIds([targetNote.id]);
        }
        if (dayDataMap[currentKey]) {
          dayDataMap[currentKey] = dayDataMap[currentKey].filter(n => n.id !== noteIdPendingDelete);
        }
      } else if (mode === 'all') {
        const groupId = targetNote.repeatGroupId;
        const ownerId = targetNote.birthdayOwnerId || targetNote.id;
        const removedShiftIds = [];

        for (const k in dayDataMap) {
          if (Array.isArray(dayDataMap[k])) {
            dayDataMap[k] = dayDataMap[k].filter(n => {
              const shouldRemove =
                (groupId && n.repeatGroupId && n.repeatGroupId === groupId) ||
                (ownerId && (n.birthdayOwnerId === ownerId || n.id === ownerId)) ||
                (targetNote.isBirthday && n.isBirthday && (n.title || n.text || '').trim().toLowerCase() === (targetNote.title || targetNote.text || '').trim().toLowerCase()) ||
                ((targetNote.isEvent || targetNote.anniversaryDate) && (n.isEvent || n.anniversaryDate) && !n.isBirthday && (n.title || n.text || '').trim().toLowerCase() === (targetNote.title || targetNote.text || '').trim().toLowerCase());
              if (shouldRemove && n.isShift && n.id) removedShiftIds.push(n.id);
              return !shouldRemove;
            });
          }
        }
        if (removedShiftIds.length > 0) recordDeletedShiftIds(removedShiftIds);
      }

      saveToLocalStorage();
      currentModalNotes = dayDataMap[currentKey] ? JSON.parse(JSON.stringify(dayDataMap[currentKey])) : [];
      renderModalNotesList();
      renderAll();
      closeDeleteConfirmModal();
      showToast('Eliminado', mode === 'all' ? 'Se eliminaron todas las repeticiones.' : 'Nota eliminada para este día.', 'fa-trash-can', 'text-amber-400');
    }

    function handleShiftTypeChange() {
      const type = document.getElementById('new-shift-type').value;
      const titleLower = document.getElementById('new-note-title').value.trim().toLowerCase();

      if (type === 'Mañana') {
        document.getElementById('new-shift-start').value = '08:00';
        document.getElementById('new-shift-end').value = '16:00';
        selectNoteColor('#38BDF8');
      } else if (type === 'Diurno') {
        document.getElementById('new-shift-start').value = '08:00';
        document.getElementById('new-shift-end').value = '17:00';
        selectNoteColor('#0EA5E9');
      } else if (type === 'Tarde') {
        document.getElementById('new-shift-start').value = '16:00';
        document.getElementById('new-shift-end').value = '00:00';
        selectNoteColor('#F59E0B');
      } else if (type === 'Noche') {
        document.getElementById('new-shift-start').value = '00:00';
        document.getElementById('new-shift-end').value = '08:00';
        selectNoteColor('#8B5CF6');
      } else if (type === 'Largo') {
        document.getElementById('new-shift-start').value = '08:00';
        document.getElementById('new-shift-end').value = '22:00';
        selectNoteColor('#10B981');
      }
      const customNameEl = document.getElementById('new-shift-custom-name');
      if (customNameEl) {
        customNameEl.classList.toggle('hidden', type !== 'Personalizado');
      }

      calculateShiftDuration();
      checkAndApplyExistingTagLock(titleLower);
    }

    function handlePermissionKindChange() {
      const permissionKind = document.getElementById('special-permission-kind').value;
      const abbrevInput = document.getElementById('new-note-abbrev');

      if (abbrevInput) {
        if (permissionKind === 'vacation') {
          abbrevInput.value = 'VACAC';
        } else if (permissionKind === 'administrative') {
          abbrevInput.value = 'ADMIN';
        } else {
          abbrevInput.value = DAY_MARKER_TYPES.specialPermission.label;
        }
      }
      updateShiftTypeLabels('specialPermission', permissionKind);
    }

    
    function changeSummaryPeriod(delta) {
      window._manualSummaryNav = true;
      if (summaryMode === 'month') {
        const target = new Date(summaryDate.getFullYear(), summaryDate.getMonth() + delta, 1);
        summaryDate = createLocalDate(target.getFullYear(), target.getMonth(), 1);
      } else if (summaryMode === 'year') {
        summaryDate = createLocalDate(summaryDate.getFullYear() + delta, summaryDate.getMonth(), 1);
      }
      renderSummaryView();
    }

    function setSummaryMode(mode) {
      summaryMode = mode;
      document.querySelectorAll('#summary-mode-month, #summary-mode-year, #summary-mode-all, #summary-mode-vehicles').forEach(btn => {
        btn.className = "py-1.5 text-xs font-bold rounded-lg text-slate-400 hover:text-slate-200 transition-all";
        btn.setAttribute('aria-selected', 'false');
      });
      const activeBtn = document.getElementById(`summary-mode-${mode}`);
      if (activeBtn) {
        activeBtn.className = "py-1.5 text-xs font-bold rounded-lg bg-teal-600 text-white transition-all shadow";
        activeBtn.setAttribute('aria-selected', 'true');
      }
      renderSummaryView();
    }

    function renderSummaryView() {
      summaryCategory = 'labels';
      const breakdownContainer = document.getElementById('summary-stats-breakdown');
      const bannerTitle = document.getElementById('summary-period-title');
      const headerName = document.getElementById('summary-header-name');
      const headerTime = document.getElementById('summary-header-time');
      if (headerName) {
        headerName.textContent = 'Nota';
        headerName.className = 'col-span-8';
      }
      if (headerTime) headerTime.classList.add('hidden');
      const countHeader = document.querySelector('#summary-table-header > div:nth-child(2)');
      if (countHeader) countHeader.className = 'col-span-4 text-center';
      const globalTime = document.getElementById('summary-global-time-wrapper');
      if (globalTime) globalTime.classList.add('hidden');

      if (summaryMode === 'month') {
        bannerTitle.textContent = `${monthNames[summaryDate.getMonth()]} ${summaryDate.getFullYear()}`;
      } else if (summaryMode === 'year') {
        bannerTitle.textContent = `${summaryDate.getFullYear()}`;
      } else {
        bannerTitle.textContent = `HISTÓRICO COMPLETO`;
      }

      breakdownContainer.innerHTML = '';
      const statsMap = {};

      Object.keys(dayDataMap).forEach(dateKey => {
        const parts = dateKey.split('-').map(Number);
        const y = parts[0], m = parts[1] - 1, d = parts[2];
        const dateObj = new Date(y, m, d);

        let inRange = false;
        if (summaryMode === 'month') {
          inRange = (y === summaryDate.getFullYear() && m === summaryDate.getMonth());
        } else if (summaryMode === 'year') {
          inRange = (y === summaryDate.getFullYear());
        } else {
          inRange = true;
        }

        if (inRange && Array.isArray(dayDataMap[dateKey])) {
          dayDataMap[dateKey].forEach(n => {
            if (!isRegularNote(n)) return;
              const name = n.title || n.text || 'Sin Título';
              if (!statsMap[name]) {
                statsMap[name] = {
                  count: 0,
                  hours: 0,
                  mins: 0,
                  color: n.color || '#14B8A6',
                  items: []
                };
              }
              statsMap[name].count += 1;
              statsMap[name].hours += (n.hours || 0);
              statsMap[name].mins += (n.mins || 0);
              statsMap[name].items.push({ dateKey, dateObj, note: n });
          });
        }
      });

      let totalGlobalMins = 0;
      let totalGlobalCount = 0;

      Object.keys(statsMap).forEach((name, idx) => {
        const data = statsMap[name];
        const totalMins = data.hours * 60 + data.mins;
        totalGlobalMins += totalMins;
        totalGlobalCount += data.count;

        const formatH = Math.floor(totalMins / 60);
        const formatM = totalMins % 60;

        const groupDiv = document.createElement('div');
        groupDiv.className = 'rounded-lg bg-slate-900 border border-slate-800 overflow-hidden';

        const mainHeader = document.createElement('div');
        mainHeader.className = 'grid grid-cols-12 text-xs items-center p-2.5 cursor-pointer hover:bg-slate-800/60 transition-colors select-none font-bold text-slate-200';
        mainHeader.innerHTML = `
          <div class="col-span-8 flex items-center gap-2 truncate">
            <i class="fa-solid fa-chevron-right text-[10px] text-slate-400 transition-transform duration-200 chevron-icon"></i>
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${safeColor(data.color, '#14B8A6')}"></span>
            <span class="truncate">${escapeHtml(name)}</span>
          </div>
          <div class="col-span-4 text-center text-slate-300 font-semibold">${data.count} ${data.count === 1 ? 'vez' : 'veces'}</div>
        `;

        const detailsContainer = document.createElement('div');
        detailsContainer.className = 'hidden bg-slate-950/70 border-t border-slate-800 p-2 space-y-1.5';

          data.items.forEach(i => {
            const dateRow = document.createElement('div');
            dateRow.className = 'p-2 rounded bg-slate-900 border border-slate-800 hover:border-slate-700 cursor-pointer text-[11px]';
            dateRow.onclick = (e) => {
              e.stopPropagation();
              jumpToSpecificDate(i.dateObj.getFullYear(), i.dateObj.getMonth(), i.dateObj.getDate());
            };

            const d = i.dateObj.getDate();
            const m = i.dateObj.getMonth() + 1;
            const yStr = i.dateObj.getFullYear();

            dateRow.innerHTML = `
              <div class="flex items-center justify-between font-bold text-slate-200">
                <span class="flex items-center gap-1.5"><i class="fa-regular fa-calendar text-teal-400"></i> ${d}/${m}/${yStr}</span>
                ${i.note.noteTime ? `<span class="text-teal-300 font-mono"><i class="fa-regular fa-clock"></i> ${escapeHtml(formatTime(i.note.noteTime))}</span>` : ''}
              </div>
              ${i.note.description ? `<p class="text-[10px] text-slate-400 italic mt-1 font-sans pl-4 border-l border-teal-500/30">${escapeHtml(i.note.description)}</p>` : ''}
            `;
            detailsContainer.appendChild(dateRow);
          });

        mainHeader.onclick = () => {
          const isHidden = detailsContainer.classList.contains('hidden');
          detailsContainer.classList.toggle('hidden', !isHidden);
          const icon = mainHeader.querySelector('.chevron-icon');
          if (icon) icon.style.transform = isHidden ? 'rotate(90deg)' : 'rotate(0deg)';
        };

        groupDiv.appendChild(mainHeader);
        groupDiv.appendChild(detailsContainer);
        breakdownContainer.appendChild(groupDiv);
      });

      if (Object.keys(statsMap).length === 0 && summaryMode === 'month' && !window._manualSummaryNav) {
        const allNoteDates = Object.keys(dayDataMap).filter(k => Array.isArray(dayDataMap[k]) && dayDataMap[k].some(isRegularNote)).sort();
        if (allNoteDates.length > 0) {
          const latestKey = allNoteDates[allNoteDates.length - 1];
          const [ly, lm] = latestKey.split('-').map(Number);
          if (ly && lm && (ly !== summaryDate.getFullYear() || (lm - 1) !== summaryDate.getMonth())) {
            summaryDate = createLocalDate(ly, lm - 1, 1);
            window._manualSummaryNav = true;
            renderSummaryView();
            window._manualSummaryNav = false;
            return;
          }
        }
      }
      if (Object.keys(statsMap).length === 0) {
        breakdownContainer.innerHTML = `
          <div class="text-center py-4 text-slate-500 text-xs italic">
            No hay registros para este período.
          </div>
        `;
      }

      const gH = Math.floor(totalGlobalMins / 60);
      const gM = totalGlobalMins % 60;
      document.getElementById('summary-global-time').textContent = `${gH}h ${gM}m`;
      document.getElementById('summary-global-count').textContent = `${totalGlobalCount} ${summaryCategory === 'turns' ? 'Turnos' : 'Notas'}`;

      renderNearbyNotes();
    }

    function renderNearbyNotes() {
      const container = document.getElementById('nearby-notes-list');
      const titleEl = document.getElementById('nearby-section-title');
      if (!container) return;
      container.innerHTML = '';

      const isTurnsTab = summaryCategory === 'turns';
      if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-clock text-teal-400"></i><span>${isTurnsTab ? 'TURNOS CERCANOS' : 'NOTAS CERCANAS'}</span>`;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const items = [];

      Object.keys(dayDataMap).forEach(key => {
        const parts = key.split('-').map(Number);
        const itemDate = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
        const diffDays = Math.round((itemDate - today) / (1000 * 60 * 60 * 24));

        const inRange = notesTab === 'next' && diffDays >= 0;

        if (inRange && Array.isArray(dayDataMap[key])) {
          dayDataMap[key].forEach(n => {
            if (!isRegularNote(n)) return;
            items.push({ date: itemDate, key: key, note: n });
          });
        }
      });

      items.sort((a, b) => a.date - b.date);

      if (items.length === 0) {
        container.innerHTML = `
          <div class="text-center py-3 text-slate-500 text-xs italic">
            No hay ${isTurnsTab ? 'turnos cercanos' : 'notas cercanas'} próximos.
          </div>
        `;
        return;
      }

      items.slice(0, 5).forEach(i => {
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs cursor-pointer hover:border-slate-700 transition-colors';
        
        const d = i.date.getDate();
        const m = i.date.getMonth() + 1;
        const yStr = String(i.date.getFullYear()).slice(-2);

        row.onclick = () => {
          jumpToSpecificDate(i.date.getFullYear(), i.date.getMonth(), i.date.getDate());
        };

        row.innerHTML = `
          <div class="flex items-center gap-2 font-bold text-slate-200">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${safeColor(i.note.color, '#14B8A6')}"></span>
            <span>${escapeHtml(i.note.title || i.note.text)}</span>
            ${i.note.isShift ? `<span class="text-[9px] px-1.5 py-0.5 rounded bg-purple-900/60 text-purple-300 font-semibold border border-purple-700/50">${escapeHtml(i.note.shiftType || 'Turno')}</span>` : ''}
          </div>
          <span class="flex items-center gap-1.5">
            ${!i.note.isShift && i.note.noteTime ? `<span class="text-[10px] text-teal-300 font-mono"><i class="fa-regular fa-clock"></i> ${escapeHtml(formatTime(i.note.noteTime))}</span>` : ''}
            <span class="text-[10px] text-slate-400 font-mono bg-slate-950 px-2 py-0.5 rounded border border-slate-800">${d}/${m}/${yStr}</span>
          </span>
        `;
        container.appendChild(row);
      });
    }

    function setBirthdayFilterTab(tab) {
      birthdayFilterTab = tab;
      const totBadge = document.getElementById('birthdays-total-badge');
      if (totBadge) totBadge.classList.toggle('hidden', tab === 'upcoming');
      const onCls = 'py-2 px-1.5 rounded-xl font-extrabold text-[11px] flex items-center justify-center gap-1 transition-all shadow bg-amber-500 text-slate-950 active:scale-95';
      const offCls = 'py-2 px-1.5 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition-all bg-slate-800/80 text-slate-300 border border-slate-700/80 hover:bg-slate-700 active:scale-95';
      ['upcoming', 'all', 'anniversaries'].forEach(k => {
        const el = document.getElementById('bday-tab-' + k);
        if (el) el.className = tab === k ? onCls : offCls;
      });
      renderBirthdaysView();
    }

    function setTurnsSubTab(tab) {
      if (!['upcoming', 'stats'].includes(tab)) return;
      if (tab !== 'stats') {
        const now = new Date();
        turnsStatsDate = createLocalDate(now.getFullYear(), now.getMonth(), 1);
        turnsStatsMode = 'month';
      }
      turnsSubTab = tab;
      const activeClass = 'py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow bg-purple-500 text-white';
      const inactiveClass = 'py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all bg-slate-800/80 text-slate-300 border border-slate-700/80 hover:bg-slate-700';
      document.getElementById('turns-subtab-upcoming').className = tab === 'upcoming' ? activeClass : inactiveClass;
      document.getElementById('turns-subtab-stats').className = tab === 'stats' ? activeClass : inactiveClass;
      document.getElementById('turns-upcoming-panel').classList.toggle('hidden', tab !== 'upcoming');
      document.getElementById('turns-stats-panel').classList.toggle('hidden', tab !== 'stats');
      ['turns-upcoming-panel', 'turns-list-container', 'turns-stats-panel'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.scrollTop = 0;
      });
      renderTurnsView();
    }

    function setTurnsStatsMode(mode) {
      if (mode === 'all') mode = 'month';
      if (!['month', 'year'].includes(mode)) return;
      if (mode !== turnsStatsMode) {
        const now = new Date();
        turnsStatsDate = createLocalDate(now.getFullYear(), now.getMonth(), 1);
      }
      turnsStatsMode = mode;
      ['month', 'year'].forEach(item => {
        const button = document.getElementById(`turns-stats-mode-${item}`);
        if (button) button.className = item === mode
          ? 'py-1.5 text-xs font-bold rounded-md bg-slate-600 text-white transition-all shadow'
          : 'py-1.5 text-xs font-bold rounded-md text-slate-400 hover:text-slate-200 transition-all';
      });
      renderShiftStatistics();
    }

    function changeTurnsStatsPeriod(delta) {
      window._manualTurnsStatsNav = true;
      if (turnsStatsMode === 'month') {
        const target = new Date(turnsStatsDate.getFullYear(), turnsStatsDate.getMonth() + delta, 1);
        turnsStatsDate = createLocalDate(target.getFullYear(), target.getMonth(), 1);
      } else if (turnsStatsMode === 'year') {
        turnsStatsDate = createLocalDate(turnsStatsDate.getFullYear() + delta, turnsStatsDate.getMonth(), 1);
      }
      renderShiftStatistics();
    }

    function renderTurnsView() {
      if (typeof window.renderShiftProfilesBar === 'function') window.renderShiftProfilesBar();
      if (typeof window.updateMaintFinanceHeroStats === 'function') window.updateMaintFinanceHeroStats();
      if (turnsSubTab === 'stats') renderShiftStatistics();
      else renderShiftAgenda();
    }

    function renderShiftAgenda() {
      const container = document.getElementById('turns-list-container');
      if (!container) return;
      const today = new Date();
      const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const shifts = [];
      Object.entries(dayDataMap).forEach(([dateKey, notes]) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Array.isArray(notes)) return;
        notes.forEach(note => {
          const _spId = typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1';
          if (note && note.isShift && ((note.shiftProfileId || 'sp_1') === _spId)) shifts.push({ dateKey, note });
        });
      });

      const upcomingCount = shifts.filter(item => item.dateKey >= todayKey).length;
      const totalBadge = document.getElementById('turns-total-badge');
      if (totalBadge) totalBadge.textContent = `${upcomingCount} Próximo${upcomingCount !== 1 ? 's' : ''}`;

      const upcomingShifts = shifts
        .filter(item => item.dateKey >= todayKey)
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey) ||
          String(a.note.shiftStart || '').localeCompare(String(b.note.shiftStart || '')))
        .slice(0, 60);

      const displayShifts = upcomingShifts.length > 0
        ? upcomingShifts
        : shifts.slice().sort((a, b) => b.dateKey.localeCompare(a.dateKey)).slice(0, 40);
      if (upcomingShifts.length === 0 && totalBadge && shifts.length > 0) {
        totalBadge.textContent = `${shifts.length} Registrado${shifts.length !== 1 ? 's' : ''}`;
      }
      if (displayShifts.length === 0) {
        container.innerHTML = '<div class="text-center py-8 text-slate-500 text-xs italic bg-slate-900/50 rounded-xl border border-slate-800">No tienes turnos registrados.</div>';
        return;
      }

      container.innerHTML = '';
      displayShifts.forEach(({ dateKey, note }) => {
        const [year, month, day] = dateKey.split('-').map(Number);
        const date = createLocalDate(year, month - 1, day);
        const dateLabel = date.toLocaleDateString('es-ES', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
        const timeLabel = note.shiftStatus
          ? ''
          : (note.shiftStart || note.shiftEnd
            ? `${formatTime(note.shiftStart) || '--:--'} - ${formatTime(note.shiftEnd) || '--:--'}`
            : 'Horario no especificado');
        const card = document.createElement('div');
        card.className = 'bg-[#1e2733] p-3 rounded-xl border border-slate-700/60 shadow-lg flex items-center justify-between gap-3';
        card.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0">
              <i class="fa-solid fa-user-doctor"></i>
            </div>
            <div class="flex flex-col min-w-0">
              <span class="font-extrabold text-sm text-slate-100 truncate">${escapeHtml(note.title || note.text || 'Turno')}</span>
              <span class="text-[11px] text-slate-300 capitalize">${escapeHtml(dateLabel)}</span>
              <span class="text-[10px] text-purple-300 font-semibold">${escapeHtml(note.shiftType || 'Turno')}${timeLabel ? ` · ${escapeHtml(timeLabel)}` : ''}</span>
            </div>
          </div>
          <div class="flex flex-col items-stretch gap-1 shrink-0">
            <button type="button" data-note-id="${escapeHtml(note.id)}" data-date-key="${dateKey}" onclick="editShiftFromAgenda(this)" class="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-purple-300 border border-slate-700 rounded-lg text-[10px] font-bold transition-all">Editar</button>
            <button type="button" data-note-id="${escapeHtml(note.id)}" data-date-key="${dateKey}" onclick="deleteShiftFromAgenda(this)" class="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-red-300 border border-slate-700 rounded-lg text-[10px] font-bold transition-all">Eliminar</button>
          </div>`;
        container.appendChild(card);
      });
    }

    function setWeeklyShiftHoursGoal(val) {
      const n = Math.max(1, Math.min(100, Number(val) || 44));
      try { localStorage.setItem('cal_weekly_hours_goal_v1', String(n)); } catch (e) {}
      renderShiftStatistics();
    }

    function renderShiftStatistics() {
      const overview = document.getElementById('turns-stats-overview');
      const breakdown = document.getElementById('turns-stats-breakdown');
      if (!overview || !breakdown) return;

      const today = new Date();
      const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
      const allShifts = [];
      Object.entries(dayDataMap).forEach(([dateKey, notes]) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Array.isArray(notes)) return;
        notes.forEach(note => {
          const _spId = typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1';
          if (note && note.isShift && ((note.shiftProfileId || 'sp_1') === _spId)) allShifts.push({ dateKey, note });
        });
      });

      const periodTitle = document.getElementById('turns-stats-period-title');
      const periodNav = document.getElementById('turns-stats-nav');
      if (turnsStatsMode === 'month') {
        periodTitle.textContent = `${monthNames[turnsStatsDate.getMonth()]} ${turnsStatsDate.getFullYear()}`;
        periodNav.classList.remove('hidden');
      } else if (turnsStatsMode === 'year') {
        periodTitle.textContent = String(turnsStatsDate.getFullYear());
        periodNav.classList.remove('hidden');
      } else {
        periodTitle.textContent = 'Histórico completo';
        periodNav.classList.add('hidden');
      }

      let shifts = allShifts.filter(({ dateKey }) => {
        if (turnsStatsMode === 'all') return true;
        const [year, month] = dateKey.split('-').map(Number);
        if (turnsStatsMode === 'year') return year === turnsStatsDate.getFullYear();
        return year === turnsStatsDate.getFullYear() && month - 1 === turnsStatsDate.getMonth();
      });

      if (shifts.length === 0 && allShifts.length > 0 && !window._manualTurnsStatsNav) {
        const sortedDates = allShifts.map(s => s.dateKey).sort();
        const latestKey = sortedDates[sortedDates.length - 1];
        const [ly, lm] = latestKey.split('-').map(Number);
        if (ly && lm) {
          turnsStatsDate = createLocalDate(ly, lm - 1, 1);
          if (turnsStatsMode === 'month') {
            periodTitle.textContent = `${monthNames[turnsStatsDate.getMonth()]} ${turnsStatsDate.getFullYear()}`;
          } else if (turnsStatsMode === 'year') {
            periodTitle.textContent = String(turnsStatsDate.getFullYear());
          }
          shifts = allShifts.filter(({ dateKey }) => {
            if (turnsStatsMode === 'all') return true;
            const [year, month] = dateKey.split('-').map(Number);
            if (turnsStatsMode === 'year') return year === turnsStatsDate.getFullYear();
            return year === turnsStatsDate.getFullYear() && month - 1 === turnsStatsDate.getMonth();
          });
        }
      }

      if (selectedShiftStatsName !== null && !shifts.some(({ note }) => String(note.title || note.text || 'Turno').trim() === selectedShiftStatsName)) {
        selectedShiftStatsName = null;
      }

      const selectedShifts = selectedShiftStatsName === null
        ? shifts
        : shifts.filter(({ note }) => String(note.title || note.text || 'Turno').trim() === selectedShiftStatsName);
      const selectedShiftColorSource = selectedShiftStatsName === null
        ? null
        : allShifts.find(({ note }) => String(note.title || note.text || 'Turno').trim() === selectedShiftStatsName);
      const selectedShiftColor = getValidBirthdayColor(
        selectedShiftColorSource && selectedShiftColorSource.note.color,
        appTheme === 'light' ? '#1E293B' : '#CBD5E1'
      );
      const upcomingCount = selectedShifts.filter(item => item.dateKey >= todayKey).length;
      const totalMinutes = selectedShifts.reduce((total, { note }) =>
        total + (Number(note.hours) || 0) * 60 + (Number(note.mins) || 0), 0);
      const totalHours = Math.floor(totalMinutes / 60);
      const remainingMinutes = totalMinutes % 60;
      const weeklyGoalHours = Math.max(1, Number(localStorage.getItem('cal_weekly_hours_goal_v1') || 44) || 44);
      const nowD = new Date();
      const dayOfWk = (nowD.getDay() + 6) % 7; // Lunes = 0
      const wkStart = createLocalDate(nowD.getFullYear(), nowD.getMonth(), nowD.getDate() - dayOfWk);
      const wkEnd = createLocalDate(wkStart.getFullYear(), wkStart.getMonth(), wkStart.getDate() + 6);
      const wkStartKey = formatDateKey(wkStart.getFullYear(), wkStart.getMonth(), wkStart.getDate());
      const wkEndKey = formatDateKey(wkEnd.getFullYear(), wkEnd.getMonth(), wkEnd.getDate());
      const wkMins = allShifts
        .filter(({ dateKey, note }) => dateKey >= wkStartKey && dateKey <= wkEndKey && (selectedShiftStatsName === null || String(note.title || note.text || 'Turno').trim() === selectedShiftStatsName))
        .reduce((acc, { note }) => acc + (Number(note.hours) || 0) * 60 + (Number(note.mins) || 0), 0);
      const wkGoalMins = weeklyGoalHours * 60;
      const wkPct = Math.min(100, Math.round((wkMins / wkGoalMins) * 100));
      const wkH = Math.floor(wkMins / 60);
      const wkM = wkMins % 60;
      const diffMins = wkGoalMins - wkMins;
      const wkStatusText = diffMins <= 0
        ? `Meta cumplida (+${Math.floor(Math.abs(diffMins) / 60)}h ${Math.abs(diffMins) % 60}m extra)`
        : `Faltan ${Math.floor(diffMins / 60)}h ${diffMins % 60}m para completar`;
      const wkBarColor = diffMins <= 0 ? 'bg-emerald-400' : 'bg-sky-400';
      const wkGoalOptions = [20, 30, 36, 40, 42, 44, 45, 48].map(h =>
        `<option value="${h}" ${h === weeklyGoalHours ? 'selected' : ''}>${h}h / sem</option>`
      ).join('');

      overview.innerHTML = `
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[10px] text-slate-400 font-semibold">Turnos registrados</span>
          <strong class="block text-xl text-purple-300 font-black">${selectedShifts.length}</strong>
        </div>
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[10px] text-slate-400 font-semibold">Horas acumuladas</span>
          <strong class="block text-xl text-teal-300 font-black">${totalHours}h ${remainingMinutes}m</strong>
        </div>
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[10px] text-slate-400 font-semibold">Próximos</span>
          <strong class="block text-xl text-amber-300 font-black">${upcomingCount}</strong>
        </div>
        <div class="bg-[#1e2733] p-3 rounded-xl border border-slate-700/60">
          <span class="text-[10px] text-slate-400 font-semibold">Turno seleccionado</span>
          <strong class="block text-xl font-black truncate" style="color:${selectedShiftColor}">${escapeHtml(selectedShiftStatsName || 'Todos')}</strong>
        </div>
        <div class="col-span-2 bg-[#1e2733] p-3 rounded-xl border border-slate-700/60 flex items-center justify-between gap-2">
          <span class="text-[11px] text-slate-400 font-semibold">Horas de esta semana (${wkStart.getDate()}/${wkStart.getMonth() + 1} - ${wkEnd.getDate()}/${wkEnd.getMonth() + 1})</span>
          <strong class="text-base text-sky-300 font-black">${wkH}h ${wkM}m</strong>
        </div>`;

      const shiftsByType = new Map();
      shifts.forEach(item => {
        const { note } = item;
        const name = String(note.title || note.text || 'Turno').trim() || 'Turno';
        const stats = shiftsByType.get(name) || { count: 0, minutes: 0, items: [] };
        stats.count += 1;
        const minutes = (Number(note.hours) || 0) * 60 + (Number(note.mins) || 0);
        stats.minutes += minutes;
        stats.items.push({ ...item, minutes });
        shiftsByType.set(name, stats);
      });

      if (shiftsByType.size === 0) {
        breakdown.innerHTML = '<p class="text-center py-3 text-slate-500 text-xs italic">Aún no hay estadísticas para mostrar.</p>';
        return;
      }

      breakdown.innerHTML = Array.from(shiftsByType.entries())
        .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
        .map(([type, stats]) => {
          const hours = Math.floor(stats.minutes / 60);
          const minutes = stats.minutes % 60;
          const expanded = expandedShiftTypes.has(type);
          const itemsHTML = stats.items
            .sort((a, b) => a.dateKey.localeCompare(b.dateKey) ||
              String(a.note.shiftStart || '').localeCompare(String(b.note.shiftStart || '')))
            .map(({ dateKey, note, minutes: itemMinutes }) => {
              const [year, month, day] = dateKey.split('-').map(Number);
              const date = createLocalDate(year, month - 1, day);
              const dateLabel = date.toLocaleDateString('es-ES', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
              const itemHours = Math.floor(itemMinutes / 60);
              const itemRemainingMinutes = itemMinutes % 60;
              const timeLabel = note.shiftStatus
                ? note.shiftType
                : (note.shiftStart || note.shiftEnd
                  ? `${formatTime(note.shiftStart) || '--:--'} - ${formatTime(note.shiftEnd) || '--:--'}`
                  : 'Horario no especificado');
              return `<div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                <div class="min-w-0">
                  <span class="block text-[11px] font-semibold text-slate-200 truncate">${escapeHtml(note.title || note.text || 'Turno')}</span>
                  <span class="block text-[10px] text-slate-400 capitalize">${escapeHtml(dateLabel)} · ${escapeHtml(timeLabel)}</span>
                </div>
                <span class="text-[10px] text-teal-300 whitespace-nowrap">${itemHours}h ${itemRemainingMinutes}m</span>
              </div>`;
            }).join('');
          const isSelected = selectedShiftStatsName === type;
          const shiftNameColor = getValidBirthdayColor(stats.items[0] && stats.items[0].note.color, appTheme === 'light' ? '#0F172A' : '#E2E8F0');
          return `<div class="rounded-lg bg-slate-900 border ${isSelected ? 'border-purple-400/70' : 'border-slate-800'} overflow-hidden">
            <div class="flex items-center gap-2">
              <button type="button" data-shift-type="${escapeHtml(type)}" aria-pressed="${isSelected}" onclick="selectShiftStatisticsName(this.dataset.shiftType)" class="flex-1 min-w-0 flex items-center justify-between gap-3 p-2.5 text-left hover:bg-slate-800/70 transition-colors">
                <span class="text-xs font-bold truncate" style="color:${shiftNameColor}">${escapeHtml(type)}</span>
                <span class="text-[10px] text-slate-400 whitespace-nowrap">${stats.count} turno${stats.count !== 1 ? 's' : ''} · ${hours}h ${minutes}m</span>
              </button>
              <button type="button" data-shift-type="${escapeHtml(type)}" aria-label="${expanded ? 'Ocultar' : 'Mostrar'} fechas de ${escapeHtml(type)}" aria-expanded="${expanded}" onclick="toggleShiftStatisticsGroup(this.dataset.shiftType)" class="px-3 py-2.5 text-slate-400 hover:text-white transition-colors">
                <i class="fa-solid fa-chevron-right text-[10px] transition-transform ${expanded ? 'rotate-90' : ''}"></i>
              </button>
            </div>
            <div class="${expanded ? 'block' : 'hidden'} border-t border-slate-800 p-2 space-y-1.5">${itemsHTML}</div>
          </div>`;
        }).join('');
    }

    function toggleShiftStatisticsGroup(type) {
      if (expandedShiftTypes.has(type)) expandedShiftTypes.delete(type);
      else expandedShiftTypes.add(type);
      renderShiftStatistics();
    }

    function selectShiftStatisticsName(type) {
      selectedShiftStatsName = selectedShiftStatsName === type ? null : type;
      renderShiftStatistics();
    }

    function openDirectShiftModal() {
      selectedDate = new Date();
      openDayDetailModal();
      showCreateShiftFormInModal();
    }

    function openDirectNoteModal() {
      selectedDate = new Date();
      openDayDetailModal();
      showCreateFormInModal();
    }

    function editShiftFromAgenda(button) {
      const note = getNoteById(button.dataset.noteId);
      const parts = button.dataset.dateKey.split('-').map(Number);
      if (!note || !note.isShift || parts.length !== 3 || parts.some(part => !Number.isInteger(part))) {
        showToast('No se pudo abrir', 'No se encontró el turno para editar.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }
      selectedDate = createLocalDate(parts[0], parts[1] - 1, parts[2]);

      // Configurar el modal directamente sin mostrar la lista primero
      const d = selectedDate.getDate();
      const m = selectedDate.getMonth() + 1;
      const yStr = String(selectedDate.getFullYear()).slice(-2);
      document.getElementById('modal-date-format').textContent = `${d}/${m}/${yStr}`;

      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const existingNotes = dayDataMap[key];
      currentModalNotes = existingNotes && Array.isArray(existingNotes) ? JSON.parse(JSON.stringify(existingNotes)) : [];

      const modal = document.getElementById('day-detail-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');

      showCreateFormInModal(note);
    }

    function deleteShiftFromAgenda(button) {
      const note = getNoteById(button.dataset.noteId);
      const parts = button.dataset.dateKey.split('-').map(Number);
      if (!note || !note.isShift || parts.length !== 3 || parts.some(part => !Number.isInteger(part))) {
        showToast('No se pudo eliminar', 'No se encontró el turno seleccionado.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      selectedDate = createLocalDate(parts[0], parts[1] - 1, parts[2]);
      noteIdPendingDelete = note.id;
      if (isRepeatedNoteSeries(note)) {
        document.getElementById('delete-confirm-modal').classList.remove('hidden');
        document.getElementById('delete-confirm-modal').classList.add('flex');
      } else {
        confirmDeleteAction('single');
      }
    }

    function renderBirthdaysView() {
      const _totB = document.getElementById('birthdays-total-badge');
      if (_totB) _totB.classList.toggle('hidden', birthdayFilterTab === 'upcoming');
      const container = document.getElementById('birthdays-list-container');
      if (!container) return;
      container.innerHTML = '';
      if (birthdayFilterTab === 'anniversaries') {
        renderAnniversaryHistory(container);
        return;
      }

      const bdaysMap = new Map();
      Object.keys(dayDataMap).forEach(key => {
        const parts = key.split('-').map(Number);
        const itemDate = new Date(parts[0], parts[1] - 1, parts[2]);

        if (Array.isArray(dayDataMap[key])) {
          dayDataMap[key].forEach(n => {
            if (n.isBirthday && !n.birthdayOwnerId) {
              const uniqueTitle = (n.title || n.text || '').trim().toLowerCase();
              if (!bdaysMap.has(uniqueTitle)) {
                bdaysMap.set(uniqueTitle, { date: itemDate, key: key, note: n });
              }
            }
          });
        }
      });

      const bdays = Array.from(bdaysMap.values());
      document.getElementById('birthdays-total-badge').textContent = `${bdays.length} Registrado${bdays.length !== 1 ? 's' : ''}`;

      if (bdays.length === 0) {
        container.innerHTML = `
          <div class="text-center py-8 text-slate-500 text-xs italic bg-slate-900/50 rounded-xl border border-slate-800">
            No hay cumpleaños registrados aún.
          </div>
        `;
        return;
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const currentYear = today.getFullYear();

      const processedBdays = bdays.map(item => {
        const d = item.date.getDate();
        const m = item.date.getMonth();
        const birthYear = item.note.birthYear ? parseInt(item.note.birthYear) : null;
        const birthDate = item.note.birthDate || (birthYear
          ? `${birthYear}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
          : null);
        const maxDayInCurrentYear = new Date(currentYear, m + 1, 0).getDate();
        const validDay = Math.min(d, maxDayInCurrentYear);

        let nextBday = new Date(currentYear, m, validDay, 0, 0, 0, 0);
        if (nextBday < today) {
          const maxDayInNextYear = new Date(currentYear + 1, m + 1, 0).getDate();
          nextBday = new Date(currentYear + 1, m, Math.min(d, maxDayInNextYear), 0, 0, 0, 0);
        }

        const diffTime = nextBday.getTime() - today.getTime();
        const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let ageToTurn = null;
        if (birthYear) {
          ageToTurn = nextBday.getFullYear() - birthYear;
        }

        return {
          ...item,
          day: d,
          month: m + 1,
          birthYear: birthYear,
          nextBdayDate: nextBday,
          daysLeft: daysLeft,
          ageToTurn: ageToTurn
        };
      });

      processedBdays.sort((a, b) => Number(!!b.note.isFavorite) - Number(!!a.note.isFavorite) || a.daysLeft - b.daysLeft);

      processedBdays.forEach(item => {
        const card = document.createElement('div');
        card.className = 'bg-gradient-to-br from-[#1e2733] to-[#161f2b] p-3.5 rounded-2xl border border-slate-700/70 shadow-lg flex items-center justify-between gap-2.5 cursor-pointer hover:border-amber-500/60 transition-all active:scale-[0.99] touch-manipulation';
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `Ver detalle de ${item.note.title || item.note.text}`);
        card.dataset.noteId = item.note.id;
        card.dataset.dateKey = item.key;
        card.onclick = () => showBirthdayDetails(card);
        card.onkeydown = (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            showBirthdayDetails(card);
          }
        };

        const nextDay = item.nextBdayDate.getDate();
        const nextMonth = item.nextBdayDate.getMonth() + 1;
        const nextYear = item.nextBdayDate.getFullYear();
        const nextBdayStr = `${nextDay}/${nextMonth}/${nextYear}`;

        let daysBadgeHTML = '';
        if (item.daysLeft === 0) {
          daysBadgeHTML = '<span class="text-[10px] font-black px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm animate-pulse flex items-center gap-1"><i class="fa-solid fa-cake-candles"></i> ¡Es Hoy! 🎉</span>';
        } else if (item.daysLeft <= 7) {
          daysBadgeHTML = `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1"><i class="fa-solid fa-hourglass-half text-[9px]"></i> Faltan ${item.daysLeft} d</span>`;
        } else {
          daysBadgeHTML = `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800/90 text-slate-300 border border-slate-700 flex items-center gap-1"><i class="fa-regular fa-calendar text-[9px]"></i> Faltan ${item.daysLeft} d</span>`;
        }

        const dateAndAgeHTML = `
          <div class="flex flex-wrap items-center gap-1.5 mt-1">
            <span class="text-[11px] text-amber-200/90 font-medium flex items-center gap-1">
              <i class="fa-regular fa-clock text-[9px] text-amber-400"></i> ${nextBdayStr}
            </span>
            ${item.ageToTurn !== null ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30">${item.ageToTurn} años</span>` : ''}
            ${daysBadgeHTML}
          </div>
        `;

        card.innerHTML = `
          <div class="flex items-center gap-2.5 min-w-0 flex-1">
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" onclick="event.stopPropagation(); toggleEventFavorite(this.dataset.noteId)" aria-label="${item.note.isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}" title="${item.note.isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}" class="w-9 h-9 shrink-0 rounded-xl bg-slate-800/90 hover:bg-slate-700 ${item.note.isFavorite ? 'text-amber-400 border-amber-500/50 bg-amber-500/10' : 'text-slate-400 border-slate-700'} border transition-all flex items-center justify-center shadow-inner active:scale-95">
              <i class="${item.note.isFavorite ? 'fa-solid text-base' : 'fa-regular text-sm'} fa-star"></i>
            </button>
            <div class="flex flex-col min-w-0 flex-1">
              <div class="flex items-center gap-1.5">
                <span class="font-black text-sm text-slate-100 truncate">${escapeHtml(item.note.title || item.note.text)}</span>
                ${item.note.isFavorite ? '<i class="fa-solid fa-heart text-[10px] text-rose-400"></i>' : ''}
              </div>
              ${item.note.description ? `<p class="text-xs text-slate-400 truncate mt-0.5">${escapeHtml(item.note.description)}</p>` : ''}
              ${dateAndAgeHTML}
            </div>
          </div>
          <div class="flex flex-col items-stretch gap-1.5 shrink-0">
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" data-date-key="${item.key}" onclick="event.stopPropagation(); editBirthdayFromList(this)" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-xl text-[10px] font-bold transition-all active:scale-95 flex items-center justify-center gap-1">
              <i class="fa-solid fa-pen text-[9px]"></i> <span>Editar</span>
            </button>
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" data-date-key="${item.key}" onclick="event.stopPropagation(); deleteEventFromList(this)" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-red-400 border border-slate-700 rounded-xl text-[10px] font-bold transition-all active:scale-95 flex items-center justify-center gap-1">
              <i class="fa-solid fa-trash-can text-[9px]"></i> <span>Borrar</span>
            </button>
          </div>
        `;
        container.appendChild(card);
      });
    }

    function renderAnniversaryHistory(container) {
      const anniversariesById = new Map();
      Object.entries(dayDataMap).forEach(([key, notes]) => {
        if (!Array.isArray(notes)) return;
        notes.forEach(note => {
          const eventTypes = Array.isArray(note.eventTypes) ? note.eventTypes : [];
          if (!eventTypes.includes('anniversary') && !note.anniversaryDate) return;

          if (note.birthdayOwnerId) return;
          const anniversaryDate = note.anniversaryDate || key;
          const originalKey = /^\d{4}-\d{2}-\d{2}$/.test(anniversaryDate) ? anniversaryDate : key;
          const historyId = note.repeatGroupId || note.id;
          if (!anniversariesById.has(historyId)) {
            anniversariesById.set(historyId, { key: originalKey, note, anniversaryDate });
          }
        });
      });

      const anniversaries = Array.from(anniversariesById.values())
        .sort((a, b) => Number(!!b.note.isFavorite) - Number(!!a.note.isFavorite) || b.anniversaryDate.localeCompare(a.anniversaryDate));
      document.getElementById('birthdays-total-badge').textContent = `${anniversaries.length} Aniversario${anniversaries.length !== 1 ? 's' : ''}`;

      if (anniversaries.length === 0) {
        container.innerHTML = `
          <div class="text-center py-8 text-slate-500 text-xs italic bg-slate-900/50 rounded-xl border border-slate-800">
            Aún no hay aniversarios ingresados.
          </div>
        `;
        return;
      }

      anniversaries.forEach(item => {
        const [year, month, day] = item.anniversaryDate.split('-').map(Number);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const nextDateForYear = targetYear => {
          const lastDayOfMonth = new Date(targetYear, month, 0).getDate();
          return new Date(targetYear, month - 1, Math.min(day, lastDayOfMonth));
        };
        let nextAnniversaryDate = nextDateForYear(today.getFullYear());
        if (nextAnniversaryDate < today) nextAnniversaryDate = nextDateForYear(today.getFullYear() + 1);
        const daysUntilAnniversary = Math.round(
          (Date.UTC(nextAnniversaryDate.getFullYear(), nextAnniversaryDate.getMonth(), nextAnniversaryDate.getDate()) -
            Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000
        );
        const nextAnniversaryLabel = `${nextAnniversaryDate.getDate()}/${nextAnniversaryDate.getMonth() + 1}/${nextAnniversaryDate.getFullYear()}`;
        const anniversaryCountLabel = nextAnniversaryDate.getFullYear() - year;
        const daysBadgeText = daysUntilAnniversary === 0
          ? '¡Es Hoy! 🎉'
          : daysUntilAnniversary === 1
            ? 'Falta 1 día'
            : `Faltan ${daysUntilAnniversary} días`;
        const card = document.createElement('div');
        card.className = 'bg-[#1e2733] p-3 rounded-xl border border-slate-700/60 shadow-lg flex items-center justify-between gap-3 cursor-pointer hover:border-amber-500/50 transition-colors';
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `Ver detalle de ${item.note.title || item.note.text}`);
        card.dataset.noteId = item.note.id;
        card.dataset.dateKey = item.key;
        card.onclick = () => showBirthdayDetails(card);
        card.onkeydown = (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            showBirthdayDetails(card);
          }
        };

        card.innerHTML = `
          <div class="flex items-center gap-2.5 min-w-0 flex-1">
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" onclick="event.stopPropagation(); toggleEventFavorite(this.dataset.noteId)" aria-label="${item.note.isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}" title="${item.note.isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}" class="w-8 h-8 shrink-0 rounded-lg bg-slate-800 hover:bg-slate-700 ${item.note.isFavorite ? 'text-amber-300' : 'text-slate-400'} border border-slate-700 transition-all">
              <i class="${item.note.isFavorite ? 'fa-solid' : 'fa-regular'} fa-star"></i>
            </button>
            <div class="flex flex-col min-w-0 flex-1">
              <span class="font-extrabold text-sm text-slate-100 truncate">${escapeHtml(item.note.title || item.note.text)}</span>
              <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
                <span class="text-[10px] text-amber-300 font-semibold">Próximo: ${nextAnniversaryLabel}</span>
                <span class="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">(Cumplirá ${anniversaryCountLabel} años de aniversario)</span>
                <span class="text-[10px] font-bold px-1.5 py-0.2 rounded ${daysUntilAnniversary === 0 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-pulse' : 'bg-slate-800 text-teal-400 border border-slate-700'}">${daysBadgeText}</span>
              </div>
            </div>
          </div>
          <div class="flex flex-col items-stretch gap-1 shrink-0">
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" data-date-key="${item.key}" onclick="event.stopPropagation(); editAnniversaryFromList(this)" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-lg text-[10px] font-bold transition-all active:scale-95">
              Editar
            </button>
            <button type="button" data-note-id="${escapeHtml(item.note.id)}" data-date-key="${item.key}" onclick="event.stopPropagation(); deleteEventFromList(this)" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-red-300 border border-slate-700 rounded-lg text-[10px] font-bold transition-all active:scale-95">
              Eliminar
            </button>
          </div>
        `;
        container.appendChild(card);
      });
    }

    function toggleEventFavorite(noteId) {
      const selectedNote = getNoteById(noteId);
      if (!selectedNote) {
        showToast('No se pudo actualizar', 'No se encontró el evento seleccionado.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const nextFavoriteState = !selectedNote.isFavorite;
      const relatedNotes = [];
      Object.values(dayDataMap).forEach(notes => {
        if (!Array.isArray(notes)) return;
        notes.forEach(note => {
          const sameRepeatGroup = selectedNote.repeatGroupId && note.repeatGroupId === selectedNote.repeatGroupId;
          const sameBirthday = selectedNote.isBirthday
            ? note.id === selectedNote.id || note.birthdayOwnerId === selectedNote.id
            : false;
          if (sameRepeatGroup || sameBirthday || note.id === selectedNote.id) {
            relatedNotes.push({ note, previousState: note.isFavorite });
            note.isFavorite = nextFavoriteState;
          }
        });
      });

      if (!saveToLocalStorage()) {
        relatedNotes.forEach(({ note, previousState }) => {
          if (previousState === undefined) delete note.isFavorite;
          else note.isFavorite = previousState;
        });
        return;
      }

      renderBirthdaysView();
    }

    function editBirthdayFromList(button) {
      const note = getNoteById(button.dataset.noteId);
      const parts = button.dataset.dateKey.split('-').map(Number);
      if (!note || !note.isBirthday || note.birthdayOwnerId || parts.length !== 3 || parts.some(part => !Number.isInteger(part))) {
        showToast('No se pudo abrir', 'No se encontró el cumpleaños para editar.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      selectedDate = new Date(parts[0], parts[1] - 1, parts[2]);

      // Configurar el modal directamente sin mostrar la lista primero
      const d = selectedDate.getDate();
      const m = selectedDate.getMonth() + 1;
      const yStr = String(selectedDate.getFullYear()).slice(-2);
      document.getElementById('modal-date-format').textContent = `${d}/${m}/${yStr}`;

      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const existingNotes = dayDataMap[key];
      currentModalNotes = existingNotes && Array.isArray(existingNotes) ? JSON.parse(JSON.stringify(existingNotes)) : [];

      const modal = document.getElementById('day-detail-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');

      showCreateFormInModal(note);
    }

    function deleteEventFromList(button) {
      const note = getNoteById(button.dataset.noteId);
      const parts = String(button.dataset.dateKey || '').split('-').map(Number);
      if (!note || parts.length !== 3 || parts.some(part => !Number.isInteger(part))) {
        showToast('No se pudo eliminar', 'No se encontró el evento seleccionado.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }
      selectedDate = createLocalDate(parts[0], parts[1] - 1, parts[2]);
      noteIdPendingDelete = note.id;
      confirmDeleteAction('all');
    }

    function editAnniversaryFromList(button) {
      const note = getNoteById(button.dataset.noteId);
      const parts = button.dataset.dateKey.split('-').map(Number);
      if (!note || parts.length !== 3 || parts.some(part => !Number.isInteger(part))) {
        showToast('No se pudo abrir', 'No se encontró el aniversario para editar.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      selectedDate = new Date(parts[0], parts[1] - 1, parts[2]);

      // Configurar el modal directamente sin mostrar la lista primero
      const d = selectedDate.getDate();
      const m = selectedDate.getMonth() + 1;
      const yStr = String(selectedDate.getFullYear()).slice(-2);
      document.getElementById('modal-date-format').textContent = `${d}/${m}/${yStr}`;

      const key = formatDateKey(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const existingNotes = dayDataMap[key];
      currentModalNotes = existingNotes && Array.isArray(existingNotes) ? JSON.parse(JSON.stringify(existingNotes)) : [];

      const modal = document.getElementById('day-detail-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');

      showCreateFormInModal(note);
    }

    function showBirthdayDetails(target) {
      const noteId = typeof target === 'string' ? target : (target && target.dataset && target.dataset.noteId);
      const note = getNoteById(noteId);
      const eventTypes = note && Array.isArray(note.eventTypes) ? note.eventTypes : [];
      const isAnniversary = !!note && (eventTypes.includes('anniversary') || !!note.anniversaryDate);
      if (!note || (!note.isBirthday && !isAnniversary) || note.birthdayOwnerId) {
        showToast('No se pudo abrir', 'No se encontró el registro del evento.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const dateKey = (target && target.dataset && target.dataset.dateKey) || note.anniversaryDate || note.birthDate;
      const [year, month, day] = (dateKey || '').split('-').map(Number);
      const eventDateValue = isAnniversary
        ? (note.anniversaryDate || `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`)
        : (note.birthDate || `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
      const counters = calculateBirthdayCounters(eventDateValue);
      const milestones = getNextBirthdayMilestones(eventDateValue);
      const eventDate = new Date(`${eventDateValue}T00:00:00`);
      if (!counters || !milestones || Number.isNaN(eventDate.getTime())) {
        showToast('Fecha no válida', 'No se pudieron calcular los contadores de este evento.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const selectedUnits = ['days', 'weeks', 'months'];
      const eventLabel = isAnniversary ? 'aniversario' : 'cumple';
      const fallbackColors = { day: '#F59E0B', week: '#38BDF8', month: '#10B981' };
      const counterColor = key => getValidBirthdayColor(note.bdayColors && note.bdayColors[key], fallbackColors[key]);
      const formatMilestoneDate = date => date.toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      const daysHTML = selectedUnits.includes('days')
        ? `<div class="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/80">
            <div class="flex items-center gap-2.5">
              <span class="w-9 h-9 rounded-lg flex items-center justify-center" style="background:${counterColor('day')}22;color:${counterColor('day')}"><i class="fa-solid fa-calendar-day"></i></span>
              <span class="text-xs font-semibold text-slate-300">Días transcurridos</span>
            </div>
            <strong class="text-lg font-black tabular-nums" style="color:${counterColor('day')}">${counters.days.toLocaleString('es-ES')}</strong>
          </div>`
        : '';
      const weeksHTML = selectedUnits.includes('weeks')
        ? `<div class="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/80">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <span class="w-9 h-9 rounded-lg flex items-center justify-center" style="background:${counterColor('week')}22;color:${counterColor('week')}"><i class="fa-solid fa-calendar-week"></i></span>
                <span class="text-xs font-semibold text-slate-300">Semanas cumplidas</span>
              </div>
              <strong class="text-lg font-black tabular-nums" style="color:${counterColor('week')}">${counters.weeks.toLocaleString('es-ES')}</strong>
            </div>
            <div class="mt-3 pt-2.5 border-t border-slate-700/70 flex items-start gap-2">
              <i class="fa-solid fa-flag-checkered mt-0.5 text-[10px]" style="color:${counterColor('week')}"></i>
              <p class="text-[11px] leading-relaxed text-slate-400">Próximo ${eventLabel} semanal: <strong class="text-slate-200">${milestones.nextWeekNumber.toLocaleString('es-ES')} semanas</strong><br><span class="text-slate-300">${formatMilestoneDate(milestones.nextWeekDate)}</span> · ${milestones.daysUntilWeek === 0 ? '¡Es hoy!' : `en ${milestones.daysUntilWeek} ${milestones.daysUntilWeek === 1 ? 'día' : 'días'}`}</p>
            </div>
          </div>`
        : '';
      const monthsHTML = selectedUnits.includes('months')
        ? `<div class="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/80">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <span class="w-9 h-9 rounded-lg flex items-center justify-center" style="background:${counterColor('month')}22;color:${counterColor('month')}"><i class="fa-solid fa-calendar"></i></span>
                <span class="text-xs font-semibold text-slate-300">Meses cumplidos</span>
              </div>
              <strong class="text-lg font-black tabular-nums" style="color:${counterColor('month')}">${counters.months.toLocaleString('es-ES')}</strong>
            </div>
            <div class="mt-3 pt-2.5 border-t border-slate-700/70 flex items-start gap-2">
              <i class="fa-solid fa-flag-checkered mt-0.5 text-[10px]" style="color:${counterColor('month')}"></i>
              <p class="text-[11px] leading-relaxed text-slate-400">Próximo ${eventLabel} mensual: <strong class="text-slate-200">${milestones.nextMonthNumber.toLocaleString('es-ES')} meses</strong><br><span class="text-slate-300">${formatMilestoneDate(milestones.nextMonthDate)}</span> · ${milestones.daysUntilMonth === 0 ? '¡Es hoy!' : `en ${milestones.daysUntilMonth} ${milestones.daysUntilMonth === 1 ? 'día' : 'días'}`}</p>
            </div>
          </div>`
        : '';

      document.getElementById('birthday-detail-title').textContent = note.title || note.text || (isAnniversary ? 'Aniversario' : 'Cumpleaños');
      document.getElementById('birthday-detail-birthdate').textContent = `${isAnniversary ? 'Fecha de aniversario' : 'Fecha de nacimiento'}: ${eventDate.toLocaleDateString('es-ES', {day:'numeric', month:'long', year:'numeric'})}`;
      const birthTimeElement = document.getElementById('birthday-detail-birthtime');
      birthTimeElement.textContent = !isAnniversary && note.birthTime ? `Hora de nacimiento: ${formatTime(note.birthTime)}` : '';
      birthTimeElement.classList.toggle('hidden', isAnniversary || !note.birthTime);
      document.getElementById('birthday-detail-icon').className = `fa-solid ${isAnniversary ? 'fa-calendar-day' : 'fa-cake-candles'}`;
      document.getElementById('birthday-detail-counters').innerHTML = `${daysHTML}${weeksHTML}${monthsHTML}`;
      document.getElementById('birthday-detail-modal').classList.remove('hidden');
      document.getElementById('birthday-detail-modal').classList.add('flex');
    }

    function closeBirthdayDetails() {
      const modal = document.getElementById('birthday-detail-modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function openDirectBirthdayModal() {
      selectedDate = new Date();
      openDayDetailModal();
      showCreateBirthdayFormInModal();
    }

    function openSettingsModal() {
      if (typeof window.refreshV117SettingsUI === 'function') window.refreshV117SettingsUI();
      if (typeof applyTabVisibility === 'function') applyTabVisibility();
      if (typeof updatePlanStatusUI === 'function') updatePlanStatusUI();
      document.getElementById('time-format-setting').value = timeFormat;
      const themeSel = document.getElementById('app-theme-setting');
      if (themeSel) themeSel.value = appTheme;
      const weekStartSel = document.getElementById('week-start-setting');
      if (weekStartSel) weekStartSel.value = String(weekStart);
      syncHolidayUIControls();
      applyTabVisibility();
      updateStorageStatus();
      if (typeof syncUndoSafetyBackupButton === 'function') syncUndoSafetyBackupButton();
      if (typeof window.updateNativeAlarmsStatusUI === 'function') window.updateNativeAlarmsStatusUI();
      if (typeof window.renderBgThemePicker === 'function') window.renderBgThemePicker();
      document.getElementById('settings-modal').classList.remove('hidden');
      document.getElementById('settings-modal').classList.add('flex');
      const settingsBody = document.querySelector('#settings-modal .overflow-y-auto');
      if (settingsBody) settingsBody.scrollTop = 0;
    }

    function closeSettingsModal() {
      document.getElementById('settings-modal').classList.add('hidden');
      document.getElementById('settings-modal').classList.remove('flex');
    }

    function openPrivacyPolicyModal() {
      const m = document.getElementById('privacy-medical-modal');
      if (!m) return;
      m.classList.remove('hidden');
      m.classList.add('flex');
    }

    function closePrivacyPolicyModal() {
      const m = document.getElementById('privacy-medical-modal');
      if (!m) return;
      m.classList.add('hidden');
      m.classList.remove('flex');
    }

    function buildFullOmniTaskBackup() {
      let tabVis = undefined;
      let btCloudCfg = undefined;
      try {
        const rawVis = localStorage.getItem('cal_tab_visibility');
        if (rawVis) tabVis = JSON.parse(rawVis);
      } catch (e) {}
      try {
        const rawBtSync = localStorage.getItem('cal_baby_cloud_sync_v1');
        if (rawBtSync) btCloudCfg = JSON.parse(rawBtSync);
      } catch (e) {}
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
          vehicles: (() => { try { return JSON.parse(localStorage.getItem('cal_vehicles_v1') || '[]'); } catch (e) { return []; } })(),
          bills: (() => { try { return JSON.parse(localStorage.getItem('cal_bills_v1') || '[]'); } catch (e) { return []; } })(),
          pets: (() => { try { return JSON.parse(localStorage.getItem('cal_pets_v1') || '[]'); } catch (e) { return []; } })(),
          navPosition: (() => { try { return localStorage.getItem('omnitask_nav_position_v1') || 'bottom'; } catch (e) { return 'bottom'; } })(),
          navFeedback: (() => { try { return localStorage.getItem('omnitask_nav_feedback_v1') || 'both'; } catch (e) { return 'both'; } })(),
          shiftsCloudSync: (() => { try { const raw = localStorage.getItem('cal_shifts_cloud_sync_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })(),
          weeklySummaryEnabled: (() => { try { return localStorage.getItem('omnitask_weekly_summary_v1') !== '0'; } catch (e) { return true; } })(),
          weeklyHoursGoal: (() => { try { const v = localStorage.getItem('cal_weekly_hours_goal_v1'); return v !== null ? Number(v) : undefined; } catch (e) { return undefined; } })(),
          healthPatients: (() => { try { const raw = localStorage.getItem('mimedicina_patients_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })(),
          sharedRooms: (() => { try { const raw = localStorage.getItem('omnitask_shared_rooms_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })(),
          shiftProfiles: (() => { try { const raw = localStorage.getItem('cal_shift_profiles_v1'); return raw ? JSON.parse(raw) : undefined; } catch (e) { return undefined; } })()
        }
      };
    }

    function restoreOmniTaskSettings(settingsObj) {
      if (!settingsObj || typeof settingsObj !== 'object') return;
      try {
        if (settingsObj.theme === 'light' || settingsObj.theme === 'dark') {
          if (typeof setAppTheme === 'function') setAppTheme(settingsObj.theme);
        }
        // Acepta el formato nuevo ('12h'/'24h', 'sunday'/'monday') y el que escribían respaldos antiguos ('ampm'/'24', '0'/'1')
        const tf = String(settingsObj.timeFormat || '');
        if (tf === '12h' || tf === 'ampm' || tf === '24h' || tf === '24') {
          timeFormat = (tf === '12h' || tf === 'ampm') ? 'ampm' : '24';
          try { localStorage.setItem('cal_time_format', timeFormat); } catch (e) {}
        }
        const ws = String(settingsObj.weekStart || '');
        if (ws === 'sunday' || ws === 'monday' || ws === '0' || ws === '1') {
          weekStart = (ws === 'sunday' || ws === '0') ? 0 : 1;
          try { localStorage.setItem('cal_week_start', String(weekStart)); } catch (e) {}
        }
        if (typeof settingsObj.holidayCountryMode === 'string' && (settingsObj.holidayCountryMode === 'AUTO' || HOLIDAY_COUNTRIES[settingsObj.holidayCountryMode])) {
          holidayCountryMode = settingsObj.holidayCountryMode;
          try { localStorage.setItem(HOLIDAY_COUNTRY_STORAGE_KEY, holidayCountryMode); } catch (e) {}
        }
        if (typeof settingsObj.holidaysEnabled === 'boolean') {
          holidaysEnabled = settingsObj.holidaysEnabled;
          try { localStorage.setItem(HOLIDAY_ENABLED_STORAGE_KEY, String(holidaysEnabled)); } catch (e) {}
        }
        if (typeof renderWeekdayHeader === 'function') renderWeekdayHeader();
        if (typeof syncHolidayUIControls === 'function') syncHolidayUIControls();
        if (settingsObj.tabVisibility && typeof settingsObj.tabVisibility === 'object') {
          localStorage.setItem('cal_tab_visibility', JSON.stringify(settingsObj.tabVisibility));
          if (typeof applyTabVisibility === 'function') applyTabVisibility();
        }
        const safeSetBackupKey = (k, val) => {
          try {
            localStorage.setItem(k, JSON.stringify(val));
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
          safeSetBackupKey('cal_bills_v1', settingsObj.bills);
          if (typeof renderBillsView === 'function') renderBillsView();
        }
        if (Array.isArray(settingsObj.pets)) {
          safeSetBackupKey('cal_pets_v1', settingsObj.pets);
          if (typeof renderPetsView === 'function') renderPetsView();
        }
        if (Array.isArray(settingsObj.vehicles)) {
          safeSetBackupKey('cal_vehicles_v1', settingsObj.vehicles);
          if (typeof renderVehiclesView === 'function') renderVehiclesView();
        }
        if (settingsObj.navPosition === 'top' || settingsObj.navPosition === 'bottom') {
          try { localStorage.setItem('omnitask_nav_position_v1', settingsObj.navPosition); } catch (e) {}
          if (typeof applyNavPosition === 'function') applyNavPosition(settingsObj.navPosition);
        }
        if (typeof settingsObj.weeklySummaryEnabled === 'boolean') {
          try { localStorage.setItem('omnitask_weekly_summary_v1', settingsObj.weeklySummaryEnabled ? '1' : '0'); } catch (e) {}
        }
        if (typeof settingsObj.weeklyHoursGoal === 'number' && !Number.isNaN(settingsObj.weeklyHoursGoal)) {
          try { localStorage.setItem('cal_weekly_hours_goal_v1', String(settingsObj.weeklyHoursGoal)); } catch (e) {}
        }
        if (settingsObj.healthPatients && typeof settingsObj.healthPatients === 'object') {
          safeSetBackupKey('mimedicina_patients_v1', settingsObj.healthPatients);
          if (typeof window.renderHealthPatientsBar === 'function') window.renderHealthPatientsBar();
        }
        if (Array.isArray(settingsObj.sharedRooms)) {
          safeSetBackupKey('omnitask_shared_rooms_v1', settingsObj.sharedRooms);
        }
        if (settingsObj.shiftProfiles && typeof settingsObj.shiftProfiles === 'object') {
          safeSetBackupKey('cal_shift_profiles_v1', settingsObj.shiftProfiles);
          if (typeof window.renderShiftProfilesBar === 'function') window.renderShiftProfilesBar();
        }
        if (typeof settingsObj.navFeedback === 'string') {
          try { localStorage.setItem('omnitask_nav_feedback_v1', settingsObj.navFeedback); } catch (e) {}
        }
        if (settingsObj.shiftsCloudSync && typeof settingsObj.shiftsCloudSync === 'object' && settingsObj.shiftsCloudSync.roomCode) {
          safeSetBackupKey('cal_shifts_cloud_sync_v1', settingsObj.shiftsCloudSync);
        }
      } catch (e) {}
    }

    async function exportDataJSON(options = {}) {
      const isAutoBackup = options && options.auto === true;
      const backup = buildFullOmniTaskBackup();
      const jsonStr = JSON.stringify(backup, null, 2);
      if (isAutoBackup) {
        try {
          await OmniTaskIDB.set(SAFETY_UNDO_BACKUP_KEY, jsonStr);
          try { localStorage.removeItem(SAFETY_UNDO_BACKUP_KEY); } catch (e) {}
          if (typeof syncUndoSafetyBackupButton === 'function') syncUndoSafetyBackupButton();
        } catch (e) {}
        return;
      }
      try { localStorage.setItem(LAST_BACKUP_KEY, String(Date.now())); } catch (error) { /* sin acceso */ }
      updateStorageStatus();
      const dateStr = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const fileName = `backup_omnitask_${dateStr}.json`;
      if (typeof window.deliverOmniTaskFile === 'function') {
        const res = await window.deliverOmniTaskFile({
          content: jsonStr,
          fileName,
          mimeType: 'application/json;charset=utf-8',
          title: 'Respaldo Completo OmniTask',
          preferShare: false
        });
        if (res && res.aborted) return;
      }
      showToast('Exportación Exitosa', 'Respaldo completo descargado (calendario, turnos, salud, bebé y ajustes).', 'fa-file-export', 'text-teal-400');
    }

    function getMedicationEndDateKey(startDate, duration) {
      const m = String(startDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const days = Number(duration);
      if (!m || !Number.isFinite(days) || days <= 0) return '-';
      const end = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days - 1);
      return formatDateKey(end.getFullYear(), end.getMonth(), end.getDate());
    }

    function formatMedicationDoseForPdf(med) {
      if (!med) return '-';
      if (med.dose && !med.doseVal) return String(med.dose);
      const base = `${med.doseVal || ''} ${med.doseUnit || ''}`.trim();
      if (!base) return '-';
      let eq = '';
      try {
        const txt = (med.doseVal && med.doseUnit) ? formatMedicationDose(med) : '';
        if (txt && txt !== base) eq = txt;
      } catch (e) { eq = ''; }
      return eq ? `${base} = ${eq}` : base;
    }

    function toPdfWinAnsiBytes(str) {
      const clean = String(str || '')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/\u2022/g, '*')
        .replace(/\u2026/g, '...')
        .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
      const bytes = [];
      for (let i = 0; i < clean.length; i++) {
        const code = clean.charCodeAt(i);
        if (code >= 32 && code <= 255) {
          bytes.push(code);
        } else {
          bytes.push(32);
        }
      }
      return bytes;
    }

    function createVectorPdfBuilder(docTitle, docSubtitle, accentRGB = [0.078, 0.325, 0.533]) {
      const pageW = 595;
      const pageH = 842;
      const marginX = 36;
      const contentW = pageW - marginX * 2;
      const topY = pageH - 42;
      const bottomY = 48;
      const pages = [[]];
      let y = topY;

      const pushCmd = (cmd) => pages[pages.length - 1].push(cmd);

      const rectFill = (x, ry, w, h, r, g, b) => {
        pushCmd(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x.toFixed(1)} ${ry.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
      };
      const rectStroke = (x, ry, w, h, r, g, b, lw = 0.8) => {
        pushCmd(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${lw.toFixed(2)} w ${x.toFixed(1)} ${ry.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`);
      };
      const rectFillStroke = (x, ry, w, h, fr, fg, fb, sr, sg, sb, lw = 0.8) => {
        pushCmd(`${fr.toFixed(3)} ${fg.toFixed(3)} ${fb.toFixed(3)} rg ${sr.toFixed(3)} ${sg.toFixed(3)} ${sb.toFixed(3)} RG ${lw.toFixed(2)} w ${x.toFixed(1)} ${ry.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re B`);
      };
      const drawLine = (x1, y1, x2, y2, r, g, b, lw = 0.8, dashed = false) => {
        const dashCmd = dashed ? '[2 2] 0 d ' : '[] 0 d ';
        pushCmd(`q ${dashCmd}${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${lw.toFixed(2)} w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S Q`);
      };
      const drawCircle = (cx, cy, rad, fr, fg, fb, sr = 1, sg = 1, sb = 1, lw = 1.2) => {
        const k = 0.5522847498 * rad;
        pushCmd(`${fr.toFixed(3)} ${fg.toFixed(3)} ${fb.toFixed(3)} rg ${sr.toFixed(3)} ${sg.toFixed(3)} ${sb.toFixed(3)} RG ${lw.toFixed(2)} w`);
        pushCmd(`${(cx + rad).toFixed(2)} ${cy.toFixed(2)} m`);
        pushCmd(`${(cx + rad).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + rad).toFixed(2)} ${cx.toFixed(2)} ${(cy + rad).toFixed(2)} c`);
        pushCmd(`${(cx - k).toFixed(2)} ${(cy + rad).toFixed(2)} ${(cx - rad).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - rad).toFixed(2)} ${cy.toFixed(2)} c`);
        pushCmd(`${(cx - rad).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - rad).toFixed(2)} ${cx.toFixed(2)} ${(cy - rad).toFixed(2)} c`);
        pushCmd(`${(cx + k).toFixed(2)} ${(cy - rad).toFixed(2)} ${(cx + rad).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + rad).toFixed(2)} ${cy.toFixed(2)} c B`);
      };
      const addText = (x, ty, font, size, r, g, b, text) => {
        const bytes = toPdfWinAnsiBytes(text);
        let hex = '';
        for (const byte of bytes) hex += byte.toString(16).padStart(2, '0');
        pushCmd(`BT /${font} ${size.toFixed(1)} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${x.toFixed(1)} ${ty.toFixed(1)} Tm <${hex}> Tj ET`);
      };

      const drawPageTopBanner = (isFirstPage) => {
        if (isFirstPage) {
          // Banner clínico principal con acento dorado y azul marino
          rectFill(marginX, topY - 48, contentW, 56, 0.059, 0.090, 0.165);
          rectFill(marginX, topY - 48, 5, 56, accentRGB[0], accentRGB[1], accentRGB[2]);
          rectFill(marginX, topY - 48, contentW, 2.5, 0.898, 0.651, 0.196);
          addText(marginX + 16, topY - 12, 'F2', 14.5, 0.980, 0.988, 0.996, docTitle);
          addText(marginX + 16, topY - 27, 'F1', 8.5, 0.796, 0.835, 0.882, docSubtitle);
          addText(marginX + 16, topY - 40, 'F2', 7.5, 0.961, 0.776, 0.365, 'OMNITASK  |  ORGANIZACION PERSONAL Y FAMILIAR');
          y = topY - 64;
        } else {
          rectFill(marginX, topY - 16, contentW, 22, 0.094, 0.141, 0.227);
          rectFill(marginX, topY - 16, 4, 22, accentRGB[0], accentRGB[1], accentRGB[2]);
          addText(marginX + 12, topY - 8, 'F2', 8.5, 0.945, 0.961, 0.976, docTitle);
          addText(pageW - marginX - 145, topY - 8, 'F1', 7.5, 0.710, 0.769, 0.839, docSubtitle.slice(0, 32));
          y = topY - 30;
        }
      };

      const ensureSpace = (neededH) => {
        if (y - neededH < bottomY) {
          pages.push([]);
          drawPageTopBanner(false);
        }
      };

      drawPageTopBanner(true);

      const addSectionHeader = (title, badgeText = '', rgb = [0.059, 0.463, 0.431]) => {
        ensureSpace(34);
        y -= 4;
        rectFill(marginX, y - 16, contentW, 21, 0.945, 0.961, 0.976);
        rectFill(marginX, y - 16, 4, 21, rgb[0], rgb[1], rgb[2]);
        addText(marginX + 11, y - 9, 'F2', 10, 0.059, 0.090, 0.165, title);
        if (badgeText) {
          const bLen = Math.max(44, String(badgeText).length * 4.4 + 12);
          rectFill(pageW - marginX - bLen - 6, y - 13.5, bLen, 15, rgb[0], rgb[1], rgb[2]);
          addText(pageW - marginX - bLen, y - 9, 'F2', 7.5, 1, 1, 1, badgeText);
        }
        y -= 24;
      };

      const addKpiRow = (cards) => {
        if (!cards || !cards.length) return;
        ensureSpace(46);
        const gap = 8;
        const n = cards.length;
        const cardW = (contentW - gap * (n - 1)) / n;
        const cardH = 38;
        cards.forEach((c, idx) => {
          const cx = marginX + idx * (cardW + gap);
          const cy = y - cardH;
          const col = c.color || [0.078, 0.455, 0.690];
          rectFillStroke(cx, cy, cardW, cardH, 0.976, 0.984, 0.992, 0.820, 0.859, 0.902, 0.7);
          rectFill(cx, cy + cardH - 3, cardW, 3, col[0], col[1], col[2]);
          addText(cx + 8, cy + cardH - 13, 'F2', 7.2, 0.392, 0.455, 0.545, String(c.label || '').toUpperCase().slice(0, 26));
          addText(cx + 8, cy + 14, 'F2', 11.5, col[0], col[1], col[2], String(c.value || '0').slice(0, 22));
          if (c.sub) {
            addText(cx + 8, cy + 4.5, 'F1', 6.8, 0.455, 0.518, 0.604, String(c.sub).slice(0, 28));
          }
        });
        y -= (cardH + 10);
      };

      const addProgressBar = (label, current, total, rgb = [0.063, 0.627, 0.431]) => {
        ensureSpace(26);
        const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
        addText(marginX + 2, y - 6, 'F2', 8.2, 0.118, 0.161, 0.231, label);
        addText(pageW - marginX - 95, y - 6, 'F2', 8.2, rgb[0], rgb[1], rgb[2], `${current} / ${total} (${pct}%)`);
        const barY = y - 16;
        rectFillStroke(marginX, barY, contentW, 7, 0.910, 0.929, 0.953, 0.800, 0.835, 0.882, 0.5);
        if (pct > 0) {
          rectFill(marginX, barY, Math.max(4, (contentW * pct) / 100), 7, rgb[0], rgb[1], rgb[2]);
        }
        y -= 23;
      };

      const addTable = (headers, rows, colWidths, accent = [0.078, 0.325, 0.533]) => {
        ensureSpace(32);
        const rowH = 15.5;
        const drawHeader = () => {
          rectFill(marginX, y - rowH, contentW, rowH, accent[0], accent[1], accent[2]);
          let hx = marginX + 6;
          headers.forEach((h, idx) => {
            addText(hx, y - 10.8, 'F2', 7.8, 1, 1, 1, String(h || ''));
            hx += colWidths[idx];
          });
          y -= rowH;
        };
        drawHeader();
        if (!rows || !rows.length) {
          rectFillStroke(marginX, y - rowH, contentW, rowH, 0.984, 0.988, 0.996, 0.855, 0.886, 0.922, 0.5);
          addText(marginX + 8, y - 10.5, 'F1', 8, 0.455, 0.518, 0.604, 'Sin registros en este apartado.');
          y -= (rowH + 8);
          return;
        }
        rows.forEach((r, rIdx) => {
          if (y - rowH < bottomY) {
            pages.push([]);
            drawPageTopBanner(false);
            drawHeader();
          }
          const bg = rIdx % 2 === 0 ? [1, 1, 1] : [0.961, 0.973, 0.988];
          rectFillStroke(marginX, y - rowH, contentW, rowH, bg[0], bg[1], bg[2], 0.863, 0.894, 0.929, 0.45);
          let cx = marginX + 6;
          r.forEach((cell, cIdx) => {
            const w = colWidths[cIdx] || 80;
            const maxCh = Math.max(6, Math.floor((w - 8) / 4.2));
            const isObj = cell && typeof cell === 'object';
            const txt = String(isObj ? (cell.text || '') : (cell ?? '')).replace(/\s+/g, ' ').trim();
            const clipped = txt.length > maxCh ? txt.slice(0, maxCh - 2) + '..' : txt;
            const fnt = isObj && cell.bold ? 'F2' : 'F1';
            const col = (isObj && cell.color) ? cell.color : [0.118, 0.161, 0.231];
            addText(cx, y - 10.6, fnt, 7.8, col[0], col[1], col[2], clipped);
            cx += w;
          });
          y -= rowH;
        });
        y -= 8;
      };

      const addLineChart = (title, unit, points, strokeRGB = [0.024, 0.580, 0.635], fillRGB = [0.878, 0.949, 0.996], boxX = null, boxY = null, boxW = null, boxH = null) => {
        const standalone = boxX === null;
        const x0 = standalone ? marginX : boxX;
        const w0 = standalone ? contentW : boxW;
        const h0 = standalone ? 115 : boxH;
        if (standalone) ensureSpace(h0 + 10);
        const yTop = standalone ? y : boxY;
        const yBot = yTop - h0;

        rectFillStroke(x0, yBot, w0, h0, 0.988, 0.992, 0.998, 0.812, 0.855, 0.906, 0.7);
        rectFill(x0, yTop - 16, w0, 16, 0.937, 0.957, 0.980);
        addText(x0 + 8, yTop - 11.2, 'F2', 8, 0.059, 0.090, 0.165, title);

        const validPts = (points || []).filter(p => Number.isFinite(p.val));
        if (!validPts.length) {
          addText(x0 + 12, yBot + h0 / 2 - 4, 'F1', 8, 0.455, 0.518, 0.604, 'Sin mediciones registradas para graficar.');
          if (standalone) y -= (h0 + 8);
          return;
        }

        const padL = 34;
        const padR = 14;
        const padT = 26;
        const padB = 20;
        const plotX = x0 + padL;
        const plotY = yBot + padB;
        const plotW = Math.max(40, w0 - padL - padR);
        const plotH = Math.max(30, h0 - padT - padB);

        const vals = validPts.map(p => p.val);
        let minV = Math.min(...vals);
        let maxV = Math.max(...vals);
        if (minV === maxV) {
          minV = Math.max(0, minV - 1);
          maxV = maxV + 1;
        } else {
          const sp = (maxV - minV) * 0.15;
          minV = Math.max(0, minV - sp);
          maxV = maxV + sp;
        }

        // Ejes y grillas horizontales
        for (let g = 0; g <= 3; g++) {
          const ratio = g / 3;
          const gy = plotY + ratio * plotH;
          const gv = (minV + ratio * (maxV - minV)).toFixed(1);
          drawLine(plotX, gy, plotX + plotW, gy, 0.820, 0.859, 0.902, 0.5, g > 0);
          addText(x0 + 4, gy - 2.5, 'F1', 6.5, 0.392, 0.455, 0.545, gv);
        }

        const coords = validPts.map((p, i) => {
          const px = validPts.length === 1 ? plotX + plotW / 2 : plotX + (i / (validPts.length - 1)) * plotW;
          const py = plotY + ((p.val - minV) / (maxV - minV || 1)) * plotH;
          return { x: px, y: py, val: p.val, label: p.label || '' };
        });

        // Área sombreada bajo la curva
        if (coords.length > 1) {
          let areaCmd = `${fillRGB[0].toFixed(3)} ${fillRGB[1].toFixed(3)} ${fillRGB[2].toFixed(3)} rg ${coords[0].x.toFixed(1)} ${plotY.toFixed(1)} m `;
          coords.forEach(pt => { areaCmd += `${pt.x.toFixed(1)} ${pt.y.toFixed(1)} l `; });
          areaCmd += `${coords[coords.length - 1].x.toFixed(1)} ${plotY.toFixed(1)} l h f`;
          pushCmd(areaCmd);

          // Línea de tendencia
          let lineCmd = `${strokeRGB[0].toFixed(3)} ${strokeRGB[1].toFixed(3)} ${strokeRGB[2].toFixed(3)} RG 1.8 w ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)} m `;
          for (let i = 1; i < coords.length; i++) {
            lineCmd += `${coords[i].x.toFixed(1)} ${coords[i].y.toFixed(1)} l `;
          }
          lineCmd += 'S';
          pushCmd(lineCmd);
        }

        // Puntos, valores y etiquetas eje X
        const stepLbl = Math.max(1, Math.ceil(coords.length / 8));
        coords.forEach((pt, idx) => {
          drawCircle(pt.x, pt.y, 2.8, strokeRGB[0], strokeRGB[1], strokeRGB[2], 1, 1, 1, 1);
          if (coords.length <= 10 || idx === 0 || idx === coords.length - 1 || idx % stepLbl === 0) {
            addText(pt.x - 10, pt.y + 5.5, 'F2', 6.8, 0.059, 0.090, 0.165, `${pt.val}${unit}`);
          }
          if (idx % stepLbl === 0 || idx === coords.length - 1) {
            const shortL = String(pt.label).slice(0, 7);
            addText(pt.x - 10, yBot + 5.5, 'F1', 6.3, 0.333, 0.388, 0.471, shortL);
          }
        });

        if (standalone) y -= (h0 + 8);
      };

      const addBarChart = (title, unit, bars, barRGB = [0.231, 0.510, 0.965], boxX = null, boxY = null, boxW = null, boxH = null) => {
        const standalone = boxX === null;
        const x0 = standalone ? marginX : boxX;
        const w0 = standalone ? contentW : boxW;
        const h0 = standalone ? 105 : boxH;
        if (standalone) ensureSpace(h0 + 10);
        const yTop = standalone ? y : boxY;
        const yBot = yTop - h0;

        rectFillStroke(x0, yBot, w0, h0, 0.988, 0.992, 0.998, 0.812, 0.855, 0.906, 0.7);
        rectFill(x0, yTop - 16, w0, 16, 0.937, 0.957, 0.980);
        addText(x0 + 8, yTop - 11.2, 'F2', 8, 0.059, 0.090, 0.165, title);

        const items = (bars || []).slice(-10);
        if (!items.length || items.every(b => !(b.val > 0))) {
          addText(x0 + 12, yBot + h0 / 2 - 4, 'F1', 8, 0.455, 0.518, 0.604, 'Sin datos recientes para graficar.');
          if (standalone) y -= (h0 + 8);
          return;
        }

        const padL = 28;
        const padR = 10;
        const padT = 26;
        const padB = 18;
        const plotX = x0 + padL;
        const plotY = yBot + padB;
        const plotW = Math.max(40, w0 - padL - padR);
        const plotH = Math.max(30, h0 - padT - padB);
        const maxV = Math.max(...items.map(b => Number(b.val) || 0), 1);

        for (let g = 0; g <= 2; g++) {
          const ratio = g / 2;
          const gy = plotY + ratio * plotH;
          const gv = Math.round(ratio * maxV);
          drawLine(plotX, gy, plotX + plotW, gy, 0.835, 0.867, 0.910, 0.45, g > 0);
          addText(x0 + 4, gy - 2.5, 'F1', 6.3, 0.392, 0.455, 0.545, String(gv));
        }

        const slotW = plotW / items.length;
        const barW = Math.min(22, Math.max(6, slotW * 0.58));

        items.forEach((b, idx) => {
          const v = Number(b.val) || 0;
          const bh = Math.max(v > 0 ? 3 : 0, (v / maxV) * plotH);
          const bx = plotX + idx * slotW + (slotW - barW) / 2;
          const col = b.color || barRGB;
          if (bh > 0) {
            rectFill(bx, plotY, barW, bh, col[0], col[1], col[2]);
            addText(bx - 1, plotY + bh + 3, 'F2', 6.3, 0.118, 0.161, 0.231, `${v}${unit}`);
          }
          addText(bx - 2, yBot + 5.5, 'F1', 6, 0.333, 0.388, 0.471, String(b.label || '').slice(0, 6));
        });

        if (standalone) y -= (h0 + 8);
      };

      const addSideBySideCharts = (leftCfg, rightCfg) => {
        const h0 = 108;
        ensureSpace(h0 + 10);
        const gap = 10;
        const halfW = (contentW - gap) / 2;
        if (leftCfg.type === 'line') {
          addLineChart(leftCfg.title, leftCfg.unit, leftCfg.data, leftCfg.stroke, leftCfg.fill, marginX, y, halfW, h0);
        } else {
          addBarChart(leftCfg.title, leftCfg.unit, leftCfg.data, leftCfg.color, marginX, y, halfW, h0);
        }
        if (rightCfg.type === 'line') {
          addLineChart(rightCfg.title, rightCfg.unit, rightCfg.data, rightCfg.stroke, rightCfg.fill, marginX + halfW + gap, y, halfW, h0);
        } else {
          addBarChart(rightCfg.title, rightCfg.unit, rightCfg.data, rightCfg.color, marginX + halfW + gap, y, halfW, h0);
        }
        y -= (h0 + 10);
      };

      const addMedicalDisclaimerBox = () => {
        ensureSpace(34);
        rectFillStroke(marginX, y - 28, contentW, 28, 0.996, 0.969, 0.898, 0.961, 0.620, 0.043, 0.6);
        addText(marginX + 8, y - 11, 'F2', 7.5, 0.573, 0.251, 0.055, 'NOTA INFORMATIVA:');
        addText(marginX + 8, y - 21.5, 'F1', 7.2, 0.471, 0.208, 0.059, 'Resumen generado desde OmniTask con los registros diarios de crecimiento, vacunas, alimentacion y cuidados del bebe.');
        y -= 34;
      };

      const buildBlob = () => {
        const totalPages = pages.length;
        for (let i = 0; i < totalPages; i++) {
          const footerLeft = 'OmniTask  |  Resumen Personal y Familiar';
          const footerRight = `Pagina ${i + 1} de ${totalPages}`;
          const bytesL = toPdfWinAnsiBytes(footerLeft);
          const bytesR = toPdfWinAnsiBytes(footerRight);
          let hexL = '', hexR = '';
          for (const b of bytesL) hexL += b.toString(16).padStart(2, '0');
          for (const b of bytesR) hexR += b.toString(16).padStart(2, '0');
          pages[i].push(`0.820 0.859 0.902 RG 0.6 w ${marginX} 34 m ${(pageW - marginX).toFixed(1)} 34 l S`);
          pages[i].push(`BT /F1 7.8 Tf 0.392 0.455 0.545 rg 1 0 0 1 ${marginX} 22 Tm <${hexL}> Tj ET`);
          pages[i].push(`BT /F2 7.8 Tf 0.118 0.161 0.231 rg 1 0 0 1 ${(pageW - marginX - 68).toFixed(1)} 22 Tm <${hexR}> Tj ET`);
        }

        const objects = [];
        const addObj = (body) => {
          objects.push(body);
          return objects.length;
        };

        const font1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
        const font2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
        const pagesId = addObj('');
        const pageIds = [];

        for (const cmds of pages) {
          const stream = cmds.join('\n');
          const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
          const pageId = addObj(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 ${font1Id} 0 R /F2 ${font2Id} 0 R >> >> /Contents ${contentId} 0 R >>`);
          pageIds.push(pageId);
        }
        objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
        const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

        let pdf = '%PDF-1.4\n';
        const offsets = [0];
        for (let i = 0; i < objects.length; i++) {
          offsets.push(pdf.length);
          pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
        }
        const xrefPos = pdf.length;
        pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
        for (let i = 1; i < offsets.length; i++) {
          pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
        }
        pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

        const outBytes = new Uint8Array(pdf.length);
        for (let i = 0; i < pdf.length; i++) outBytes[i] = pdf.charCodeAt(i) & 0xFF;
        return new Blob([outBytes], { type: 'application/pdf' });
      };

      return {
        addSectionHeader,
        addKpiRow,
        addProgressBar,
        addTable,
        addLineChart,
        addBarChart,
        addSideBySideCharts,
        addMedicalDisclaimerBox,
        buildBlob
      };
    }

    function appendBabyClinicalSectionsToPdf(pdf, baby, indexLabel = '') {
      if (!baby) return;
      const prof = baby.profile || {};
      const health = baby.health || {};
      const feeding = baby.feeding || {};
      const diapers = baby.diapers || {};
      const sleep = baby.sleep || {};
      const growth = Array.isArray(baby.growth) ? baby.growth.slice() : [];
      const vaccines = Array.isArray(health.vaccines) ? health.vaccines : [];
      const medControls = Array.isArray(health.medicalControls) ? health.medicalControls.slice() : [];
      const babyMeds = Array.isArray(health.medications) ? health.medications : [];
      const milestones = (baby.development && Array.isArray(baby.development.milestones)) ? baby.development.milestones : [];

      const bName = (prof.name && prof.name.trim()) ? prof.name.trim() : (prof.placeholderLabel || `Bebe ${indexLabel || 1}`);
      let ageStr = 'Sin fecha de nacimiento';
      if (prof.birthDate && /^\d{4}-\d{2}-\d{2}$/.test(prof.birthDate)) {
        const [by, bm, bd] = prof.birthDate.split('-').map(Number);
        const bDate = new Date(by, bm - 1, bd);
        const now = new Date();
        const diffDays = Math.max(0, Math.floor((now - bDate) / 86400000));
        const months = Math.floor(diffDays / 30.4375);
        const remDays = Math.round(diffDays - months * 30.4375);
        ageStr = months > 0 ? `${months} mes(es) y ${remDays} dia(s) (${diffDays} dias)` : `${diffDays} dias`;
      }

      const lastG = growth.length > 0 ? growth[growth.length - 1] : null;
      const latestWeight = (lastG && lastG.weight) ? `${lastG.weight} kg` : (health.weightKg ? `${health.weightKg} kg` : 'Sin reg.');
      const latestHeight = (lastG && lastG.height) ? `${lastG.height} cm` : (health.heightCm ? `${health.heightCm} cm` : 'Sin reg.');
      const latestHead = (lastG && lastG.head) ? `${lastG.head} cm` : (health.headCm ? `${health.headCm} cm` : 'Sin reg.');

      pdf.addSectionHeader(
        `RESUMEN DEL BEBE: ${bName.toUpperCase()}`,
        prof.birthDate ? `NAC: ${prof.birthDate}` : 'PERFIL DEL BEBE',
        [0.012, 0.412, 0.631]
      );

      pdf.addKpiRow([
        { label: 'Edad Actual', value: ageStr.split(' (')[0], sub: prof.birthDate ? `F. Nac: ${prof.birthDate}` : 'Completar en perfil', color: [0.012, 0.412, 0.631] },
        { label: 'Ultimo Peso', value: latestWeight, sub: lastG && lastG.date ? `Medido: ${lastG.date}` : 'Sin mediciones', color: [0.020, 0.588, 0.412] },
        { label: 'Ultima Talla', value: latestHeight, sub: `Perim. Cefalico: ${latestHead}`, color: [0.490, 0.231, 0.929] },
        { label: 'Grupo y Alergias', value: prof.bloodType || 'S/I', sub: prof.allergies ? `Alergia: ${prof.allergies}` : 'Sin alergias reg.', color: [0.882, 0.114, 0.282] }
      ]);

      // 1. Curvas de Crecimiento (Peso, Talla y Perímetro Cefálico)
      const weightPts = growth.map((g, i) => ({ label: g.label || g.date || `M${i + 1}`, val: parseFloat(g.weight) })).filter(p => Number.isFinite(p.val));
      const heightPts = growth.map((g, i) => ({ label: g.label || g.date || `M${i + 1}`, val: parseFloat(g.height) })).filter(p => Number.isFinite(p.val));
      const headPts = growth.map((g, i) => ({ label: g.label || g.date || `M${i + 1}`, val: parseFloat(g.head) })).filter(p => Number.isFinite(p.val));

      pdf.addSectionHeader('CURVAS DE CRECIMIENTO (PESO, TALLA Y PERIMETRO)', `${growth.length} MEDICIONES`, [0.020, 0.588, 0.412]);
      pdf.addSideBySideCharts(
        { type: 'line', title: 'Evolucion de Peso (kg)', unit: 'kg', data: weightPts, stroke: [0.012, 0.518, 0.780], fill: [0.878, 0.949, 0.996] },
        { type: 'line', title: 'Evolucion de Talla / Estatura (cm)', unit: 'cm', data: heightPts, stroke: [0.020, 0.588, 0.412], fill: [0.820, 0.980, 0.900] }
      );
      if (headPts.length > 0) {
        pdf.addLineChart('Evolucion de Perimetro Cefalico (cm)', 'cm', headPts, [0.576, 0.200, 0.918], [0.953, 0.910, 1.000]);
      }

      if (growth.length > 0) {
        const growthRows = growth.slice().reverse().map((g, idx, arr) => {
          const prev = arr[idx + 1];
          const wDiff = (prev && Number.isFinite(parseFloat(g.weight)) && Number.isFinite(parseFloat(prev.weight)))
            ? `${(parseFloat(g.weight) - parseFloat(prev.weight)) >= 0 ? '+' : ''}${(parseFloat(g.weight) - parseFloat(prev.weight)).toFixed(2)} kg`
            : 'Base';
          return [
            g.date || '-',
            { text: g.label || 'Control', bold: true },
            g.weight ? `${g.weight} kg` : '-',
            g.height ? `${g.height} cm` : '-',
            g.head ? `${g.head} cm` : '-',
            { text: wDiff, bold: true, color: wDiff.startsWith('+') ? [0.020, 0.588, 0.412] : [0.278, 0.333, 0.412] }
          ];
        });
        pdf.addTable(
          ['Fecha', 'Control / Edad', 'Peso (kg)', 'Talla (cm)', 'P. Cefalico', 'Variacion Peso'],
          growthRows,
          [75, 115, 80, 80, 85, 88],
          [0.012, 0.412, 0.631]
        );
      }

      // 2. Esquema de Vacunación PNI MINSAL
      const doneVax = vaccines.filter(v => v && v.done).length;
      pdf.addSectionHeader('VACUNAS REGISTRADAS', `${doneVax}/${vaccines.length} APLICADAS`, [0.059, 0.463, 0.431]);
      pdf.addProgressBar('Progreso del Calendario de Vacunacion', doneVax, vaccines.length, [0.059, 0.463, 0.431]);

      const vaxRows = vaccines.map(v => [
        { text: v.age || '-', bold: true },
        v.name || 'Vacuna',
        v.done
          ? { text: 'APLICADA', bold: true, color: [0.020, 0.588, 0.412] }
          : { text: 'Pendiente', color: [0.706, 0.325, 0.035] },
        v.date || '-',
        [v.location, v.notes].filter(Boolean).join(' | ') || '-'
      ]);
      pdf.addTable(
        ['Edad', 'Vacuna', 'Estado', 'Fecha', 'Lugar / Notas'],
        vaxRows,
        [62, 175, 65, 68, 153],
        [0.059, 0.463, 0.431]
      );

      // 3. Gráficos de Alimentación, Sueño y Pañales (últimos 7 días con registros)
      const feedEntries = Array.isArray(feeding.entries) ? feeding.entries : [];
      const sleepEntries = Array.isArray(sleep.entries) ? sleep.entries : [];
      const diaperEntries = Array.isArray(diapers.entries) ? diapers.entries : [];

      const getEntryDay = (it) => (it && typeof it.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(it.date)) ? it.date : '';
      const allCareDates = [...new Set([
        ...feedEntries.map(getEntryDay),
        ...sleepEntries.map(getEntryDay),
        ...diaperEntries.map(getEntryDay)
      ].filter(Boolean))].sort().slice(-7);

      const milkByDay = allCareDates.map(d => {
        const ml = feedEntries.filter(f => getEntryDay(f) === d && f.kind === 'milk').reduce((s, f) => s + (Number(f.amountMl) || 0), 0);
        return { label: d.slice(5), val: ml };
      });
      const sleepByDay = allCareDates.map(d => {
        const mins = sleepEntries.filter(s => getEntryDay(s) === d).reduce((acc, s) => acc + (typeof window.getBabySleepEntryMinutes === 'function' ? window.getBabySleepEntryMinutes(s) : (Number(s.durationMin) || 0)), 0);
        return { label: d.slice(5), val: Math.round((mins / 60) * 10) / 10 };
      });

      const totalMilkMl = feedEntries.filter(f => f && f.kind === 'milk').reduce((s, f) => s + (Number(f.amountMl) || 0), 0);
      const totalWaterMl = feedEntries.filter(f => f && f.kind === 'water').reduce((s, f) => s + (Number(f.amountMl) || 0), 0);
      const totalSolid = feedEntries.filter(f => f && f.kind === 'solid').length;
      const wetCount = diaperEntries.filter(d => d && d.type === 'Mojado').length;
      const dirtyCount = diaperEntries.filter(d => d && d.type === 'Sucio').length;
      const bothCount = diaperEntries.filter(d => d && d.type === 'Ambos').length;

      pdf.addSectionHeader('CUIDADOS DIARIOS: ALIMENTACION, SUENO Y PANALES', 'RESUMEN DIARIO', [0.851, 0.467, 0.024]);
      pdf.addKpiRow([
        { label: 'Tomas de Leche', value: `${totalMilkMl} ml`, sub: `${feedEntries.filter(f => f && f.kind === 'milk').length} tomas reg.`, color: [0.012, 0.518, 0.780] },
        { label: 'Comida y Agua', value: `${totalSolid} comidas`, sub: `Agua: ${totalWaterMl} ml`, color: [0.851, 0.467, 0.024] },
        { label: 'Cambios de Panal', value: `${diaperEntries.length} cambios`, sub: `Moj:${wetCount} Suc:${dirtyCount} Amb:${bothCount}`, color: [0.059, 0.463, 0.431] },
        { label: 'Sesiones de Sueno', value: `${sleepEntries.length} reg.`, sub: `Hitos logrados: ${milestones.filter(m => m && m.done).length}/${milestones.length}`, color: [0.310, 0.275, 0.898] }
      ]);

      if (allCareDates.length > 0) {
        pdf.addSideBySideCharts(
          { type: 'bar', title: 'Ingesta Diaria de Leche (ml - Ult. dias)', unit: '', data: milkByDay, color: [0.012, 0.518, 0.780] },
          { type: 'bar', title: 'Horas de Sueno por Dia (h - Ult. dias)', unit: 'h', data: sleepByDay, color: [0.388, 0.400, 0.945] }
        );
      }

      // 4. Controles Pediátricos y Medicamentos del Bebé
      pdf.addSectionHeader('CONTROLES Y MEDICAMENTOS DEL BEBE', `${medControls.length} CONTROLES`, [0.388, 0.400, 0.945]);
      const ctrlRows = medControls
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
        .map(c => [
          c.date || '-',
          c.time || '-',
          { text: ((c.type === 'otro' && c.customType) ? c.customType : ((window.BT_CONTROL_SPECIALTIES && window.BT_CONTROL_SPECIALTIES[c.type] && window.BT_CONTROL_SPECIALTIES[c.type].name) || c.customType || 'Control pediátrico')), bold: true },
          c.doctor || c.location || '-',
          c.attended ? { text: 'Realizado', bold: true, color: [0.020, 0.588, 0.412] } : { text: 'Programado', color: [0.012, 0.412, 0.631] },
          c.notes || '-'
        ]);
      pdf.addTable(
        ['Fecha', 'Hora', 'Especialidad / Motivo', 'Profesional / Centro', 'Estado', 'Indicaciones / Observaciones'],
        ctrlRows,
        [62, 42, 115, 105, 62, 137],
        [0.388, 0.400, 0.945]
      );

      if (babyMeds.length > 0) {
        const bMedRows = babyMeds.map(m => [
          { text: m.name || 'Medicamento', bold: true },
          formatMedicationDoseForPdf(m),
          m.frequency ? `Cada ${m.frequency} h` : '-',
          m.duration ? `${m.duration} días` : '-',
          m.startDate || '-',
          getMedicationEndDateKey(m.startDate, m.duration),
          m.notes || '-'
        ]);
        pdf.addTable(
          ['Medicamento', 'Dosis', 'Frecuencia', 'Duración', 'Inicio', 'Fin', 'Notas / Motivo'],
          bMedRows,
          [88, 112, 56, 48, 58, 58, 103],
          [0.012, 0.412, 0.631]
        );
      }

      pdf.addMedicalDisclaimerBox();
    }

    function exportBabyMedicalPDF() {
      if (typeof canUseFeature === 'function' && !canUseFeature('pdf')) { openPremiumPaywall('pdf'); return; }
      try {
        const now = new Date();
        const dateStr = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
        const exportedLabel = now.toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });
        const { store, baby } = getActiveBabyObjectSafe();
        const targetBaby = baby || (store && Array.isArray(store.babies) && store.babies[0]) || null;
        if (!targetBaby) {
          showToast('Sin datos del bebé', 'Registra primero los datos en el apartado Bebé.', 'fa-circle-exclamation', 'text-amber-400');
          return;
        }
        const bName = (targetBaby.profile && targetBaby.profile.name && targetBaby.profile.name.trim())
          ? targetBaby.profile.name.trim()
          : 'Bebe';

        const pdf = createVectorPdfBuilder(
          `RESUMEN DE CUIDADOS Y CRECIMIENTO - ${bName.toUpperCase()}`,
          `Exportado el ${exportedLabel}  |  Crecimiento, Vacunas, Alimentacion y Sueno`,
          [0.012, 0.412, 0.631]
        );

        appendBabyClinicalSectionsToPdf(pdf, targetBaby, 1);

        const blob = pdf.buildBlob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const cleanSlug = bName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'bebe';
        a.download = `resumen_${cleanSlug}_${dateStr}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('PDF del Bebé Listo', 'Resumen con gráficos descargado correctamente.', 'fa-file-pdf', 'text-rose-400');
      } catch (error) {
        console.error('Error al exportar Ficha PDF del bebé:', error);
        showToast('Error al exportar', 'No se pudo generar el PDF del bebé.', 'fa-circle-exclamation', 'text-red-400');
      }
    }

    function openPdfExportModal() {
      if (typeof canUseFeature === 'function' && !canUseFeature('pdf')) {
        if (typeof closeSettingsModal === 'function') closeSettingsModal();
        openPremiumPaywall('pdf');
        return;
      }
      const m = document.getElementById('pdf-export-modal');
      if (!m) {
        exportDataPDF();
        return;
      }
      m.classList.remove('hidden');
      m.classList.add('flex');
    }

    function closePdfExportModal() {
      const m = document.getElementById('pdf-export-modal');
      if (!m) return;
      m.classList.add('hidden');
      m.classList.remove('flex');
    }

    function toggleAllPdfOptions(checked) {
      ['pdf-opt-events', 'pdf-opt-turns', 'pdf-opt-health', 'pdf-opt-baby'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.checked = !!checked;
      });
    }

    function syncPdfAllCheckbox() {
      const ids = ['pdf-opt-events', 'pdf-opt-turns', 'pdf-opt-health', 'pdf-opt-baby'];
      const allChecked = ids.every(id => {
        const el = document.getElementById(id);
        return el ? el.checked : false;
      });
      const allEl = document.getElementById('pdf-opt-all');
      if (allEl) allEl.checked = allChecked;
    }

    function executePdfExportFromModal() {
      const incTurns = document.getElementById('pdf-opt-turns') ? document.getElementById('pdf-opt-turns').checked : true;
      const incEvents = document.getElementById('pdf-opt-events') ? document.getElementById('pdf-opt-events').checked : true;
      const incHealth = document.getElementById('pdf-opt-health') ? document.getElementById('pdf-opt-health').checked : true;
      const incBaby = document.getElementById('pdf-opt-baby') ? document.getElementById('pdf-opt-baby').checked : true;
      if (!incTurns && !incEvents && !incHealth && !incBaby) {
        showToast('Selecciona un apartado', 'Marca al menos una opción para generar el PDF.', 'fa-circle-exclamation', 'text-amber-400');
        return;
      }
      closePdfExportModal();
      if (incBaby && !incTurns && !incEvents && !incHealth) {
        exportBabyMedicalPDF();
        return;
      }
      exportDataPDF({ turns: incTurns, events: incEvents, health: incHealth, baby: incBaby });
    }

    function exportDataPDF(opts = null) {
      if (typeof canUseFeature === 'function' && !canUseFeature('pdf')) { openPremiumPaywall('pdf'); return; }
      try {
        const now = new Date();
        const dateStr = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
        const exportedLabel = now.toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });

        const shiftRows = [];
        const eventRows = [];
        const dateRows = [];
        const shiftCountByType = {};
        let totalShiftMins = 0;

        const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const fmtLong = (d) => formatHealthControlDate(d, { day: 'numeric', month: 'long', year: 'numeric' });
        const parseISO = (iso) => {
          const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
          return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null;
        };
        const buildOccurrence = (iso, isBday) => {
          const o = parseISO(iso);
          if (!o) return null;
          const occ = (year) => new Date(year, o.m, Math.min(o.d, new Date(year, o.m + 1, 0).getDate()));
          let nextYear = todayMid.getFullYear();
          if (occ(nextYear) < todayMid) nextYear++;
          const nextDate = occ(nextYear);
          const completed = nextYear - o.y - (nextDate.getTime() === todayMid.getTime() ? 0 : 1);
          const turning = nextYear - o.y;
          const nextISO = formatDateKey(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate());
          const isToday = nextDate.getTime() === todayMid.getTime();
          const daysLeft = Math.round((nextDate - todayMid) / 86400000);
          const nextTxt = fmtLong(nextISO);
          const ageTxt = completed < 0
            ? '-'
            : (isBday ? `${completed} ${completed === 1 ? 'año' : 'años'}` : `${completed} ${completed === 1 ? 'aniversario' : 'aniversarios'}`);
          return { nextDate, nextTxt, ageTxt };
        };
        const seenDates = new Set();
        const noteStats = {};

        Object.keys(dayDataMap || {}).sort().forEach(dateKey => {
          const items = Array.isArray(dayDataMap[dateKey]) ? dayDataMap[dateKey] : [];
          items.forEach(item => {
            if (!item) return;
            const titleTxt = item.title || item.text || '';
            if (item.isShift) {
              const tName = String(titleTxt || 'Turno').trim();
              shiftCountByType[tName] = (shiftCountByType[tName] || 0) + 1;
              const mins = (Number(item.hours) || 0) * 60 + (Number(item.mins) || 0);
              totalShiftMins += mins;
              const scheduleStr = item.shiftStatus
                ? item.shiftType || item.shiftStatus
                : ((item.shiftStart || item.shiftEnd) ? `${item.shiftStart || '--:--'} a ${item.shiftEnd || '--:--'}` : (item.shiftType || 'Regular'));
              const durStr = mins > 0 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : '-';
              shiftRows.push([
                dateKey,
                { text: tName, bold: true },
                scheduleStr,
                durStr,
                item.description || '-'
              ]);
            } else {
              const types = Array.isArray(item.eventTypes) ? item.eventTypes : [];
              const isBday = !!item.isBirthday || types.includes('birthday');
              const isAnniv = !!item.isAnniversary || types.includes('anniversary');
              let handled = false;
              if (isBday && item.birthDate) {
                handled = true;
                const key = `b|${String(titleTxt).trim().toLowerCase()}|${item.birthDate}`;
                if (!seenDates.has(key)) {
                  seenDates.add(key);
                  const occ = buildOccurrence(item.birthDate, true);
                  if (occ) dateRows.push({ sort: occ.nextDate.getTime(), row: [
                    { text: 'Cumpleaños', bold: true, color: [0.851, 0.467, 0.024] },
                    { text: titleTxt || 'Sin título', bold: true },
                    fmtLong(item.birthDate),
                    occ.ageTxt,
                    occ.nextTxt
                  ] });
                }
              }
              if (isAnniv && item.anniversaryDate) {
                handled = true;
                const key = `a|${String(titleTxt).trim().toLowerCase()}|${item.anniversaryDate}`;
                if (!seenDates.has(key)) {
                  seenDates.add(key);
                  const occ = buildOccurrence(item.anniversaryDate, false);
                  if (occ) dateRows.push({ sort: occ.nextDate.getTime(), row: [
                    { text: 'Aniversario', bold: true, color: [0.059, 0.463, 0.431] },
                    { text: titleTxt || 'Sin título', bold: true },
                    fmtLong(item.anniversaryDate),
                    occ.ageTxt,
                    occ.nextTxt
                  ] });
                }
              }
              if (!handled && !isBday && !isAnniv) {
                if (dateKey <= dateStr) {
                  const nKey = String(titleTxt || 'Sin título').trim().toLowerCase();
                  if (!noteStats[nKey]) {
                    noteStats[nKey] = { title: String(titleTxt || 'Sin título').trim(), kind: item.isEvent ? 'Evento' : 'Nota', count: 0, first: dateKey, last: dateKey };
                  }
                  const st = noteStats[nKey];
                  st.count++;
                  if (dateKey < st.first) st.first = dateKey;
                  if (dateKey > st.last) st.last = dateKey;
                }
              }
            }
          });
        });
        Object.values(noteStats)
          .sort((x, y) => y.count - x.count || x.title.localeCompare(y.title))
          .forEach(st => eventRows.push([
            { text: st.title, bold: true },
            { text: st.kind, color: [0.059, 0.463, 0.431] },
            { text: String(st.count), bold: true },
            st.first,
            st.last
          ]));
        dateRows.sort((x, y) => x.sort - y.sort);
        const dateTableRows = dateRows.map(r => r.row);

        const ctrlList = (Array.isArray(healthControls) ? [...healthControls] : [])
          .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
        const ctrlRows = ctrlList.map(c => [
          c.date || '-',
          c.time || '-',
          { text: c.person || 'Sin nombre', bold: true },
          formatHealthControlTypes(c) || c.name || 'Control',
          c.location || '-',
          c.notes || '-'
        ]);

        const medList = Array.isArray(medications) ? medications : [];
        const medRows = medList.map(m => [
          { text: m.person || 'Sin paciente', bold: true },
          m.name || 'Medicamento',
          formatMedicationDoseForPdf(m),
          m.frequency ? `Cada ${m.frequency} h` : '-',
          m.duration ? `${m.duration} días` : '-',
          m.startDate || '-',
          getMedicationEndDateKey(m.startDate, m.duration),
          m.notes || '-'
        ]);

        const incTurns = !opts || opts.turns !== false;
        const incEvents = !opts || opts.events !== false;
        const incHealth = !opts || opts.health !== false;
        const incBaby = !opts || opts.baby !== false;

        const selectedLabels = [];
        if (incTurns) selectedLabels.push('Turnos');
        if (incEvents) selectedLabels.push('Eventos y Notas');
        if (incHealth) selectedLabels.push('Salud');
        if (incBaby) selectedLabels.push('Bebé');
        const singleSection = selectedLabels.length === 1;
        const fileTag = singleSection
          ? '_' + selectedLabels[0].toLowerCase().replace(/ y /g, '_').replace(/[éÉ]/g, 'e').replace(/\s+/g, '_')
          : '';

        const pdf = createVectorPdfBuilder(
          singleSection ? `OMNITASK - ${selectedLabels[0].toUpperCase()}` : 'OMNITASK - RESUMEN GENERAL',
          `Exportado el ${exportedLabel}  |  ${selectedLabels.join(', ')}`,
          [0.059, 0.463, 0.431]
        );

        const totalShiftHours = Math.floor(totalShiftMins / 60);
        const kpiCards = [];
        if (incTurns) kpiCards.push({ label: 'Turnos Laborales', value: `${shiftRows.length} turnos`, sub: `${totalShiftHours} horas acumuladas`, color: [0.490, 0.231, 0.929] });
        if (incEvents) kpiCards.push({ label: 'Eventos y Notas', value: `${dateTableRows.length + eventRows.length} registros`, sub: `${dateTableRows.length} fechas especiales`, color: [0.851, 0.467, 0.024] });
        if (incHealth) {
          kpiCards.push({ label: 'Controles de Salud', value: `${ctrlRows.length} citas`, sub: `${ctrlList.length} registrados`, color: [0.231, 0.510, 0.965] });
          kpiCards.push({ label: 'Tratamientos Activos', value: `${medRows.length} med.`, sub: 'Modulo MiMedicina', color: [0.059, 0.463, 0.431] });
        }
        if (kpiCards.length > 0) {
          pdf.addSectionHeader(singleSection ? 'RESUMEN' : 'RESUMEN GENERAL', singleSection ? selectedLabels[0].toUpperCase() : 'VISTA GENERAL', [0.059, 0.463, 0.431]);
          pdf.addKpiRow(kpiCards);
        }

        if (incTurns) {
          const shiftBars = Object.entries(shiftCountByType).map(([k, v]) => ({ label: k.slice(0, 6), val: v }));
          if (shiftBars.length > 0) {
            pdf.addBarChart('Distribucion de Turnos Laborales por Tipo', '', shiftBars, [0.490, 0.231, 0.929]);
          }
          pdf.addSectionHeader('TURNOS LABORALES REGISTRADOS', `${shiftRows.length} REGISTROS`, [0.490, 0.231, 0.929]);
          pdf.addTable(
            ['Fecha', 'Turno', 'Horario / Modalidad', 'Duracion', 'Observaciones'],
            shiftRows.slice(-80),
            [68, 120, 120, 65, 150],
            [0.490, 0.231, 0.929]
          );
        }

        if (incHealth) {
          pdf.addSectionHeader('SALUD Y MIMEDICINA: CONTROLES Y TRATAMIENTOS', `${ctrlRows.length + medRows.length} REGISTROS`, [0.114, 0.306, 0.847]);
          pdf.addTable(
            ['Fecha', 'Hora', 'Paciente', 'Tipo de control', 'Lugar', 'Notas'],
            ctrlRows.slice(0, 50),
            [60, 38, 100, 90, 100, 135],
            [0.114, 0.306, 0.847]
          );
          if (medRows.length > 0) {
            pdf.addTable(
              ['Paciente', 'Medicamento', 'Dosis', 'Frecuencia', 'Duración', 'Inicio', 'Fin', 'Indicaciones'],
              medRows,
              [68, 80, 96, 50, 44, 54, 54, 77],
              [0.059, 0.463, 0.431]
            );
          }
        }

        if (incEvents) {
          pdf.addSectionHeader('CUMPLEAÑOS Y ANIVERSARIOS', `${dateTableRows.length} REGISTROS`, [0.851, 0.467, 0.024]);
          pdf.addTable(
            ['Tipo', 'Persona', 'Fecha inicial', 'Edad / Aniv.', 'Próxima fecha'],
            dateTableRows,
            [62, 100, 118, 78, 165],
            [0.851, 0.467, 0.024]
          );
          if (eventRows.length > 0) {
            pdf.addSectionHeader('RESUMEN HISTORICO DE NOTAS Y EVENTOS', `${eventRows.length} TITULOS`, [0.059, 0.463, 0.431]);
            pdf.addTable(
              ['Título', 'Tipo', 'Veces', 'Primer registro', 'Último registro'],
              eventRows,
              [190, 60, 50, 111, 112],
              [0.059, 0.463, 0.431]
            );
          }
        }

        if (incBaby) {
          const btStoreData = getBabyTrackerDataSafe();
          if (btStoreData && Array.isArray(btStoreData.babies) && btStoreData.babies.length > 0) {
            btStoreData.babies.forEach((babyObj, idx) => {
              appendBabyClinicalSectionsToPdf(pdf, babyObj, idx + 1);
            });
          }
        }

        const blob = pdf.buildBlob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reporte_omnitask${fileTag}_${dateStr}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('PDF Exportado', 'Reporte visual con gráficos descargado.', 'fa-file-pdf', 'text-rose-400');
      } catch (error) {
        console.error('Error al exportar PDF:', error);
        showToast('Error al exportar', 'No se pudo generar el archivo PDF.', 'fa-circle-exclamation', 'text-red-400');
      }
    }

    const DELETED_SHIFT_IDS_KEY = 'cal_deleted_shift_ids_v1';
    function getPrunedDeletedShiftIds() {
      const cutoff = Date.now() - (90 * 86400000);
      let map = {};
      try {
        const raw = JSON.parse(localStorage.getItem(DELETED_SHIFT_IDS_KEY) || '{}');
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          Object.keys(raw).forEach(k => {
            if (Number(raw[k]) >= cutoff) map[k] = Number(raw[k]);
          });
        }
      } catch (e) {}
      return map;
    }
    function recordDeletedShiftIds(ids) {
      if (!Array.isArray(ids) || ids.length === 0) return;
      const map = getPrunedDeletedShiftIds();
      const now = Date.now();
      ids.forEach(id => { if (id) map[String(id)] = now; });
      try { localStorage.setItem(DELETED_SHIFT_IDS_KEY, JSON.stringify(map)); } catch (e) {}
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
        } catch (_) {}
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
            try { origSet.call(this, key, IDB_SENTINEL); } catch (_) {}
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
          } catch (_) {}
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
          } catch (_) {}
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

    async function shareBackupFileToDriveApp() {
      if (!requirePremiumFeature('drive')) return false;
      try {
        const now = new Date();
        const dateKey = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
        const backup = buildFullOmniTaskBackup();
        const jsonText = JSON.stringify(backup, null, 2);
        const jsonFileName = `backup_omnitask_${dateKey}.json`;

        try { localStorage.setItem(LAST_BACKUP_KEY, String(Date.now())); } catch (e) {}
        updateStorageStatus();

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


    async function deliverIcsFileToUser(icsContent, fileName, successMessage) {
      // 1. En la App Android: insertar eventos y alarmas (VALARM) directamente en el Calendario del teléfono (Google Calendar)
      // y redirigir inmediatamente a la app de Calendario sin abrir el menú Compartir (WhatsApp/Bluetooth)
      if (window.OmniTaskNative && typeof window.OmniTaskNative.syncIcsToCalendar === 'function') {
        const ok = window.OmniTaskNative.syncIcsToCalendar(icsContent, fileName);
        if (ok) {
          closeSettingsModal();
          showToast('Guardando en tu Calendario', 'Eventos y alarmas enviados a Google Calendar.', 'fa-calendar-check', 'text-emerald-400');
          return;
        }
      }

      // 2. Respaldo en navegador web (PC/móvil sin puente nativo): descargar .ics sin navigator.share y abrir Google Calendar
      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.dataset.skipNativeIntercept = '1';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      showToast('Exportado para Google Calendar', successMessage, 'fa-calendar-plus', 'text-emerald-400');
      window.open('https://calendar.google.com/calendar/r/settings/export', '_blank', 'noopener');
    }

    const GCAL_EXPORT_PREFS_KEY = 'cal_gcal_export_prefs_v1';

    function getGoogleCalExportPrefs() {
      const defaults = {
        incTurns: true,
        incEvents: true,
        incControls: true,
        incMeds: true,
        valarmShifts: '-PT60M',
        valarmControls: '-P1D,-PT60M',
        valarmMeds: '-PT10M,-PT0M',
        valarmAllDay: '-PT4H,PT9H'
      };
      try {
        const raw = localStorage.getItem(GCAL_EXPORT_PREFS_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return Object.assign({}, defaults, parsed && typeof parsed === 'object' ? parsed : {});
      } catch (e) {
        return defaults;
      }
    }

    function saveGoogleCalExportPrefsFromUI() {
      const prefs = {
        incTurns: document.getElementById('gcal-opt-turns') ? !!document.getElementById('gcal-opt-turns').checked : true,
        incEvents: document.getElementById('gcal-opt-events') ? !!document.getElementById('gcal-opt-events').checked : true,
        incControls: document.getElementById('gcal-opt-controls') ? !!document.getElementById('gcal-opt-controls').checked : true,
        incMeds: document.getElementById('gcal-opt-meds') ? !!document.getElementById('gcal-opt-meds').checked : true,
        valarmShifts: document.getElementById('gcal-valarm-shifts')?.value || '-PT60M',
        valarmControls: document.getElementById('gcal-valarm-controls')?.value || '-P1D,-PT60M',
        valarmMeds: document.getElementById('gcal-valarm-meds')?.value || '-PT10M,-PT0M',
        valarmAllDay: document.getElementById('gcal-valarm-allday')?.value || '-PT4H,PT9H'
      };
      try { localStorage.setItem(GCAL_EXPORT_PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
      return prefs;
    }

    function openGoogleCalExportModal() {
      if (!requirePremiumFeature('gcal')) return;
      const modal = document.getElementById('google-cal-export-modal');
      if (!modal) {
        exportAllToGoogleCalendarICS();
        return;
      }
      const prefs = getGoogleCalExportPrefs();
      const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = val !== false; };
      const setSel = (id, val) => { const el = document.getElementById(id); if (el && val) el.value = val; };
      setChk('gcal-opt-turns', prefs.incTurns);
      setChk('gcal-opt-events', prefs.incEvents);
      setChk('gcal-opt-controls', prefs.incControls);
      setChk('gcal-opt-meds', prefs.incMeds);
      setSel('gcal-valarm-shifts', prefs.valarmShifts);
      setSel('gcal-valarm-controls', prefs.valarmControls);
      setSel('gcal-valarm-meds', prefs.valarmMeds);
      setSel('gcal-valarm-allday', prefs.valarmAllDay);
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeGoogleCalExportModal() {
      const modal = document.getElementById('google-cal-export-modal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function executeGoogleCalExportFromModal() {
      const prefs = saveGoogleCalExportPrefsFromUI();
      if (!prefs.incTurns && !prefs.incEvents && !prefs.incControls && !prefs.incMeds) {
        showToast('Selecciona un apartado', 'Marca al menos una categoría para exportar a Google Calendar.', 'fa-circle-exclamation', 'text-amber-400');
        return;
      }
      closeGoogleCalExportModal();
      exportAllToGoogleCalendarICS(prefs);
    }

    function buildVAlarmLines(triggerSpec, descriptionText) {
      if (!triggerSpec || triggerSpec === 'none') return [];
      const triggers = String(triggerSpec).split(',').map(t => t.trim()).filter(Boolean);
      const out = [];
      const cleanDesc = escapeIcsText(descriptionText || 'Recordatorio OmniTask');
      triggers.forEach(trig => {
        out.push(
          'BEGIN:VALARM',
          'ACTION:DISPLAY',
          `DESCRIPTION:${cleanDesc}`,
          `TRIGGER:${trig}`,
          'END:VALARM'
        );
      });
      return out;
    }

    function getNextCalendarDateCompact(y, m, d) {
      const next = new Date(Number(y), Number(m) - 1, Number(d) + 1);
      return `${next.getFullYear()}${String(next.getMonth() + 1).padStart(2, '0')}${String(next.getDate()).padStart(2, '0')}`;
    }

    function exportAllToGoogleCalendarICS(customOpts = null) {
      if (!requirePremiumFeature('gcal')) return;
      try {
        const prefs = Object.assign({}, getGoogleCalExportPrefs(), customOpts && typeof customOpts === 'object' ? customOpts : {});
        const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        const lines = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//OmniTask//Google Calendar Full Export//ES',
          'CALSCALE:GREGORIAN',
          'METHOD:PUBLISH',
          'X-WR-CALNAME:OmniTask'
        ];
        let count = 0;

        Object.entries(dayDataMap || {}).forEach(([dateKey, items]) => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Array.isArray(items)) return;
          const [y, m, d] = dateKey.split('-');
          items.forEach((item, idx) => {
            if (!item || item.isHiddenCounter || String(item.id || '').startsWith('bday_cnt_')) return;
            if (item.isShift && !prefs.incTurns) return;
            if (!item.isShift && !prefs.incEvents) return;

            const rawTitle = item.title || item.text || (item.isShift ? 'Turno' : 'Evento');
            const summaryPrefix = item.isShift
              ? (item.shiftStatus === 'dayOff' ? '🏖️ ' : '🩺 Turno: ')
              : (item.isBirthday ? '🎂 ' : '');
            const summary = `${summaryPrefix}${rawTitle}`.replace(/[\r\n]+/g, ' ').trim();

            let dtStart = `${y}${m}${d}`;
            let dtEnd = getNextCalendarDateCompact(y, m, d);
            let isAllDay = true;
            let category = item.isShift ? 'TURNOS' : (item.isBirthday ? 'CUMPLEANOS' : 'EVENTOS');

            if (item.isShift && item.shiftStatus !== 'dayOff' && item.shiftStart) {
              const [sh, sm] = String(item.shiftStart).split(':');
              if (sh !== undefined && sm !== undefined && /^\d{1,2}$/.test(sh) && /^\d{2}$/.test(sm)) {
                isAllDay = false;
                const shPad = sh.padStart(2, '0');
                const smPad = sm.padStart(2, '0');
                dtStart = `${y}${m}${d}T${shPad}${smPad}00`;
                const [ehRaw, emRaw] = String(item.shiftEnd || item.shiftStart).split(':');
                const eh = (ehRaw && /^\d{1,2}$/.test(ehRaw)) ? ehRaw : shPad;
                const em = (emRaw && /^\d{2}$/.test(emRaw)) ? emRaw : smPad;
                const startTotal = (parseInt(shPad, 10) || 0) * 60 + (parseInt(smPad, 10) || 0);
                const endTotal = (parseInt(eh, 10) || 0) * 60 + (parseInt(em, 10) || 0);
                let endY = y, endM = m, endD = d;
                if (endTotal <= startTotal) {
                  const nextDayStr = getNextCalendarDateCompact(y, m, d);
                  endY = nextDayStr.slice(0, 4);
                  endM = nextDayStr.slice(4, 6);
                  endD = nextDayStr.slice(6, 8);
                }
                dtEnd = `${endY}${endM}${endD}T${eh.padStart(2, '0')}${em.padStart(2, '0')}00`;
              }
            } else if (!item.isShift && (item.noteTime || item.birthTime)) {
              const timeVal = item.noteTime || item.birthTime;
              const [nh, nm] = String(timeVal).split(':');
              if (nh !== undefined && nm !== undefined && /^\d{1,2}$/.test(nh) && /^\d{2}$/.test(nm)) {
                isAllDay = false;
                const startObj = new Date(Number(y), Number(m) - 1, Number(d), parseInt(nh, 10), parseInt(nm, 10));
                const endObj = new Date(startObj.getTime() + 30 * 60000);
                dtStart = `${y}${m}${d}T${String(startObj.getHours()).padStart(2, '0')}${String(startObj.getMinutes()).padStart(2, '0')}00`;
                dtEnd = `${formatDateKey(endObj.getFullYear(), endObj.getMonth(), endObj.getDate()).replace(/-/g, '')}T${String(endObj.getHours()).padStart(2, '0')}${String(endObj.getMinutes()).padStart(2, '0')}00`;
              }
            }

            const descParts = [];
            if (item.description) descParts.push(String(item.description));
            if (item.isShift && (item.hours || item.mins)) {
              descParts.push(`Duración: ${item.hours || 0}h ${item.mins ? item.mins + 'm' : ''}`.trim());
            }

            lines.push('BEGIN:VEVENT');
            lines.push(`UID:${encodeURIComponent(item.id || `${dateKey}-${idx}`)}@omnitask`);
            lines.push(`DTSTAMP:${dtStamp}`);
            lines.push(isAllDay ? `DTSTART;VALUE=DATE:${dtStart}` : `DTSTART:${dtStart}`);
            lines.push(isAllDay ? `DTEND;VALUE=DATE:${dtEnd}` : `DTEND:${dtEnd}`);
            lines.push(`SUMMARY:${escapeIcsText(summary)}`);
            if (descParts.length > 0) {
              lines.push(`DESCRIPTION:${escapeIcsText(descParts.join(' | '))}`);
            }
            lines.push(`CATEGORIES:${category}`);
            const alarmLines = buildVAlarmLines(isAllDay ? prefs.valarmAllDay : prefs.valarmShifts, summary);
            lines.push(...alarmLines);
            lines.push('END:VEVENT');
            count++;
          });
        });

        const allControlsForICS = [...(Array.isArray(healthControls) ? healthControls : [])];
        const babyMedsForICS = [];
        const babyVaccinesForICS = [];
        const btForICS = typeof getBabyTrackerDataSafe === 'function' ? getBabyTrackerDataSafe() : null;
        if (btForICS && Array.isArray(btForICS.babies)) {
          btForICS.babies.forEach((baby, bIdx) => {
            const bName = (baby.profile && baby.profile.name) ? baby.profile.name.trim() : `Bebé ${bIdx + 1}`;
            if (baby.health && Array.isArray(baby.health.medicalControls)) {
              baby.health.medicalControls.forEach(bc => {
                if (bc && bc.date) {
                  const specLabel = (bc.type === 'otro' && bc.customType)
                    ? bc.customType
                    : ((window.BT_CONTROL_SPECIALTIES && window.BT_CONTROL_SPECIALTIES[bc.type] && window.BT_CONTROL_SPECIALTIES[bc.type].name) || bc.customType || bc.type || 'Control pediátrico');
                  allControlsForICS.push({
                    id: bc.id,
                    date: bc.date,
                    time: bc.time || '10:00',
                    customType: `${bName}: ${specLabel}`,
                    doctor: bc.doctor || '',
                    location: bc.clinic || bc.location || '',
                    notes: bc.notes || ''
                  });
                }
              });
            }
            if (baby.health && Array.isArray(baby.health.medications)) {
              baby.health.medications.forEach(bm => {
                if (bm) babyMedsForICS.push({ ...bm, name: `${bName}: ${bm.name}` });
              });
            }
            const vaxList = (baby.health && Array.isArray(baby.health.vaccines))
              ? baby.health.vaccines
              : (Array.isArray(baby.vaccines) ? baby.vaccines : []);
            vaxList.forEach(vx => {
              if (vx && vx.date && /^\d{4}-\d{2}-\d{2}$/.test(vx.date)) {
                babyVaccinesForICS.push({
                  id: vx.id || vx.name,
                  date: vx.date,
                  name: `${bName}: Vacuna ${vx.name}${vx.age ? ' (' + vx.age + ')' : ''}`.trim(),
                  location: vx.location || '',
                  notes: vx.notes || '',
                  done: !!vx.done
                });
              }
            });
          });
        }

        if (prefs.incControls) {
          allControlsForICS.forEach((ctrl, idx) => {
            if (!ctrl || !ctrl.date || !/^\d{4}-\d{2}-\d{2}$/.test(ctrl.date)) return;
            const [y, m, d] = ctrl.date.split('-').map(Number);
            const [hh, mm] = String(ctrl.time || '09:00').split(':').map(Number);
            const startDt = new Date(y, m - 1, d, Number.isFinite(hh) ? hh : 9, Number.isFinite(mm) ? mm : 0);
            const endDt = new Date(startDt.getTime() + 30 * 60000);
            const dtStartStr = `${formatDateKey(startDt.getFullYear(), startDt.getMonth(), startDt.getDate()).replace(/-/g, '')}T${String(startDt.getHours()).padStart(2, '0')}${String(startDt.getMinutes()).padStart(2, '0')}00`;
            const dtEndStr = `${formatDateKey(endDt.getFullYear(), endDt.getMonth(), endDt.getDate()).replace(/-/g, '')}T${String(endDt.getHours()).padStart(2, '0')}${String(endDt.getMinutes()).padStart(2, '0')}00`;
            const label = String(ctrl.customType || (Array.isArray(ctrl.type) ? ctrl.type.join(', ') : ctrl.type) || 'Control');
            const descParts = [];
            if (ctrl.doctor) descParts.push(`Profesional: ${ctrl.doctor}`);
            if (ctrl.specialty) descParts.push(`Especialidad: ${ctrl.specialty}`);
            if (ctrl.notes) descParts.push(`Notas: ${ctrl.notes}`);
            lines.push('BEGIN:VEVENT');
            lines.push(`UID:ctrl-${encodeURIComponent(ctrl.id || idx)}-${ctrl.date}@omnitask`);
            lines.push(`DTSTAMP:${dtStamp}`);
            lines.push(`DTSTART:${dtStartStr}`);
            lines.push(`DTEND:${dtEndStr}`);
            lines.push(`SUMMARY:${escapeIcsText(`🩺 Control Salud - ${label}`)}`);
            if (ctrl.location) lines.push(`LOCATION:${escapeIcsText(ctrl.location)}`);
            if (descParts.length > 0) lines.push(`DESCRIPTION:${escapeIcsText(descParts.join(' | '))}`);
            lines.push('CATEGORIES:SALUD,CONTROLES');
            lines.push(...buildVAlarmLines(prefs.valarmControls, `Control Salud: ${label}`));
            lines.push('END:VEVENT');
            count++;
          });

          babyVaccinesForICS.forEach((vx, idx) => {
            const [y, m, d] = vx.date.split('-');
            const dtStart = `${y}${m}${d}`;
            const dtEnd = getNextCalendarDateCompact(y, m, d);
            lines.push('BEGIN:VEVENT');
            lines.push(`UID:vax-${encodeURIComponent(vx.id || idx)}-${vx.date}@omnitask`);
            lines.push(`DTSTAMP:${dtStamp}`);
            lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
            lines.push(`DTEND;VALUE=DATE:${dtEnd}`);
            lines.push(`SUMMARY:${escapeIcsText(`💉 ${vx.name}${vx.done ? ' (Aplicada)' : ''}`)}`);
            if (vx.location) lines.push(`LOCATION:${escapeIcsText(vx.location)}`);
            if (vx.notes) lines.push(`DESCRIPTION:${escapeIcsText(vx.notes)}`);
            lines.push('CATEGORIES:BEBE,VACUNAS');
            lines.push(...buildVAlarmLines(prefs.valarmAllDay, vx.name));
            lines.push('END:VEVENT');
            count++;
          });
        }

        if (prefs.incMeds) {
          const allMedsForICS = [...(Array.isArray(medications) ? medications : []), ...babyMedsForICS];
          allMedsForICS.forEach((med, mIdx) => {
            const duration = Number(med.duration);
            const startParts = String(med.startDate || '').split('-').map(Number);
            if (!Number.isInteger(duration) || duration < 1 || duration > 365 ||
                startParts.length !== 3 || startParts.some(p => !Number.isInteger(p) || p < 1)) {
              return;
            }
            const start = new Date(startParts[0], startParts[1] - 1, startParts[2]);
            const doseDetails = med.dose
              ? String(med.dose)
              : (med.calculatedDoseStr
                  ? `${med.doseVal} ${med.doseUnit} (${med.calculatedDoseStr})`
                  : `${med.doseVal || ''} ${med.doseUnit || ''}`.trim());

            for (let dayOffset = 0; dayOffset < duration; dayOffset++) {
              const date = new Date(start);
              date.setDate(start.getDate() + dayOffset);
              const dateKey = formatDateKey(date.getFullYear(), date.getMonth(), date.getDate());
              const times = getMedicationDoseTimesForDate(med.startDate, med.time || '08:00', med.duration, med.frequency, dateKey);
              times.forEach(timeStr => {
                const [year, month, day] = dateKey.split('-');
                const [hour, minute] = timeStr.split(':');
                const dtStartStr = `${year}${month}${day}T${hour}${minute}00`;
                const endDate = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute) + 15);
                const dtEndStr = `${formatDateKey(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).replace(/-/g, '')}T${String(endDate.getHours()).padStart(2, '0')}${String(endDate.getMinutes()).padStart(2, '0')}00`;
                lines.push(
                  'BEGIN:VEVENT',
                  `UID:med-${encodeURIComponent(med.id || mIdx)}-${dateKey}-${hour}${minute}@omnitask`,
                  `DTSTAMP:${dtStamp}`,
                  `DTSTART:${dtStartStr}`,
                  `DTEND:${dtEndStr}`,
                  `SUMMARY:${escapeIcsText(`💊 ${med.name}`)}`,
                  `DESCRIPTION:${escapeIcsText(`Dosis: ${doseDetails}${med.notes ? ' | Nota: ' + med.notes : ''}`)}`,
                  'CATEGORIES:SALUD,MEDICAMENTOS',
                  ...buildVAlarmLines(prefs.valarmMeds, `Tomar ${med.name} (${doseDetails})`),
                  'END:VEVENT'
                );
                count++;
              });
            }
          });
        }

        lines.push('END:VCALENDAR');
        if (count === 0) {
          showToast('Sin eventos', 'No hay registros en las categorías seleccionadas para exportar.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        const icsContent = lines.map(foldIcsLine).join('\r\n') + '\r\n';
        const todayKey = formatDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
        const fileName = `omnitask_google_calendar_${todayKey}.ics`;
        deliverIcsFileToUser(icsContent, fileName, `${count} registro(s) exportados con recordatorios ajustados para Google Calendar.`);
      } catch (e) {
        console.error('Error exportando Google Calendar:', e);
        showToast('Error al exportar', 'No se pudo generar el archivo .ics.', 'fa-circle-exclamation', 'text-red-400');
      }
    }

    function parseICSDateAndTime(rawVal) {
      if (!rawVal) return null;
      const clean = String(rawVal).trim();
      const m = clean.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(?:\d{2})?(Z)?)?/i);
      if (!m) return null;
      const yr = Number(m[1]);
      const mo = Number(m[2]);
      const dy = Number(m[3]);
      if (!m[4] || !m[5]) {
        return {
          dateKey: `${m[1]}-${m[2]}-${m[3]}`,
          time: '',
          isAllDay: true
        };
      }
      const hh = Number(m[4]);
      const mm = Number(m[5]);
      if (m[6] && m[6].toUpperCase() === 'Z') {
        const utcDate = new Date(Date.UTC(yr, mo - 1, dy, hh, mm, 0));
        return {
          dateKey: formatDateKey(utcDate.getFullYear(), utcDate.getMonth(), utcDate.getDate()),
          time: `${String(utcDate.getHours()).padStart(2, '0')}:${String(utcDate.getMinutes()).padStart(2, '0')}`,
          isAllDay: false
        };
      }
      return {
        dateKey: `${m[1]}-${m[2]}-${m[3]}`,
        time: `${m[4]}:${m[5]}`,
        isAllDay: false
      };
    }

    function unescapeIcsValue(val) {
      return String(val || '')
        .replace(/\\n/gi, '\n')
        .replace(/\\,/g, ',')
        .replace(/\\;/g, ';')
        .replace(/\\\\/g, '\\')
        .trim();
    }

    function parseICSFileContent(text) {
      const unfolded = String(text || '').replace(/^\uFEFF/, '').replace(/\r?\n[ \t]/g, '');
      const rawLines = unfolded.split(/\r?\n/);
      const events = [];
      let current = null;
      let inAlarm = false;
      for (const line of rawLines) {
        if (line === 'BEGIN:VEVENT') { current = {}; inAlarm = false; continue; }
        if (line === 'BEGIN:VALARM') { inAlarm = true; continue; }
        if (line === 'END:VALARM') { inAlarm = false; continue; }
        if (line === 'END:VEVENT') { if (current) events.push(current); current = null; inAlarm = false; continue; }
        if (!current || inAlarm) continue;
        const idx = line.indexOf(':');
        if (idx === -1) continue;
        const prop = line.slice(0, idx).split(';')[0].toUpperCase();
        const val = unescapeIcsValue(line.slice(idx + 1));
        if (prop === 'DTSTART') current.dtStart = parseICSDateAndTime(val);
        else if (prop === 'DTEND') current.dtEnd = parseICSDateAndTime(val);
        else if (prop === 'SUMMARY') current.summary = val.replace(/[\r\n]+/g, ' ').trim();
        else if (prop === 'DESCRIPTION') current.description = val;
        else if (prop === 'LOCATION') current.location = val;
        else if (prop === 'CATEGORIES') current.categories = val.toUpperCase();
      }
      return events.filter(ev => ev.dtStart && ev.dtStart.dateKey);
    }

    function triggerImportCalendarICS() {
      const inp = document.getElementById('import-ics-file-input');
      if (inp) { inp.value = ''; inp.click(); }
    }

    function triggerImportShifts() {
      const inp = document.getElementById('import-shifts-file-input');
      if (inp) { inp.value = ''; inp.click(); }
    }

    function expandAllDayDateKeys(startKey, endKey) {
      const keys = [startKey];
      if (!endKey || endKey <= startKey) return keys;
      const [sy, sm, sd] = startKey.split('-').map(Number);
      const [ey, em, ed] = endKey.split('-').map(Number);
      const startDt = new Date(sy, sm - 1, sd);
      const endDt = new Date(ey, em - 1, ed);
      const spanDays = Math.min(60, Math.round((endDt - startDt) / 86400000));
      for (let i = 1; i < spanDays; i++) {
        const d = new Date(sy, sm - 1, sd + i);
        keys.push(formatDateKey(d.getFullYear(), d.getMonth(), d.getDate()));
      }
      return keys;
    }

    function handleImportICSFile(event, asShift = false) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = parseICSFileContent(reader.result);
          let imported = 0;
          let importedControls = 0;

          parsed.forEach(ev => {
            const rawSummary = ev.summary || (asShift ? 'Turno importado' : 'Evento importado');
            const cats = String(ev.categories || '');

            const isHealthControl = !asShift && (cats.includes('CONTROLES') || /^🩺\s*Control Salud\s*[-:]/i.test(rawSummary));
            if (isHealthControl) {
              const cleanCtrlLabel = rawSummary.replace(/^🩺\s*Control Salud\s*[-:]\s*/i, '').trim() || 'Control médico';
              const ctrlDate = ev.dtStart.dateKey;
              const ctrlTime = ev.dtStart.time || '09:00';
              const existsCtrl = healthControls.some(c => c && c.date === ctrlDate && (c.time || '09:00') === ctrlTime && String(c.customType || '').toLowerCase() === cleanCtrlLabel.toLowerCase());
              if (!existsCtrl) {
                healthControls.push({
                  id: generateId('ctrl'),
                  name: 'Control de salud',
                  person: 'Familiar',
                  date: ctrlDate,
                  time: ctrlTime,
                  type: ['appointment'],
                  customType: cleanCtrlLabel,
                  location: ev.location || '',
                  notes: ev.description || cleanCtrlLabel
                });
                importedControls++;
                imported++;
              }
              return;
            }

            const isDetectedShift = asShift || cats.includes('TURNOS') || /^🩺\s*Turno:\s*/i.test(rawSummary) || /^🏖️\s*/i.test(rawSummary);
            const isDetectedBirthday = !isDetectedShift && (cats.includes('CUMPLEANOS') || /^🎂\s*/i.test(rawSummary));
            const cleanTitle = rawSummary.replace(/^(?:🩺\s*Turno:\s*|🏖️\s*|🎂\s*|💉\s*|💊\s*)/i, '').trim() || rawSummary;

            const targetKeys = (!isDetectedShift && ev.dtStart.isAllDay && ev.dtEnd && ev.dtEnd.isAllDay)
              ? expandAllDayDateKeys(ev.dtStart.dateKey, ev.dtEnd.dateKey)
              : [ev.dtStart.dateKey];

            targetKeys.forEach(key => {
              if (!dayDataMap[key]) dayDataMap[key] = [];
              const exists = dayDataMap[key].some(x => x && (x.title === cleanTitle || x.text === cleanTitle) && (x.noteTime || x.shiftStart || '') === (ev.dtStart.time || ''));
              if (exists) return;

              const descParts = [];
              if (ev.description) descParts.push(ev.description);
              if (ev.location) descParts.push(`Lugar: ${ev.location}`);

              const noteObj = {
                id: generateId(isDetectedShift ? 'shift' : 'note'),
                title: cleanTitle,
                text: cleanTitle,
                description: descParts.join(' | '),
                noteTime: !isDetectedShift && ev.dtStart.time ? ev.dtStart.time : '',
                color: isDetectedShift ? '#8B5CF6' : (isDetectedBirthday ? '#F59E0B' : '#14B8A6')
              };
              if (isDetectedBirthday) {
                noteObj.isBirthday = true;
                noteObj.isEvent = true;
                noteObj.eventTypes = ['birthday'];
                noteObj.abbrev = 'CUMPL';
              } else if (isDetectedShift) {
                const dur = computeShiftDurationFromHHMM(ev.dtStart.time || '', ev.dtEnd?.time || '');
                noteObj.isShift = true;
                noteObj.shiftType = cleanTitle;
                noteObj.shiftStart = ev.dtStart.time || '';
                noteObj.shiftEnd = ev.dtEnd?.time || '';
                noteObj.hours = dur.hours;
                noteObj.mins = dur.mins;
                noteObj.abbrev = generateSmartAbbrev(cleanTitle, 'TURN');
                if ((/d[ií]a libre|descanso|feriado/i.test(cleanTitle) || /^🏖️/.test(rawSummary)) && !ev.dtStart.time) {
                  noteObj.shiftStatus = 'dayOff';
                  noteObj.color = '#34D399';
                }
              }
              dayDataMap[key].push(noteObj);
              imported++;
            });
          });

          if (importedControls > 0) persistHealthControls();
          syncBirthdayCalendarEvents();
          saveToLocalStorage();
          renderAll();
          showToast('Importación completada', `Se importaron ${imported} ${asShift ? 'turno(s)' : 'registro(s)'} desde Google Calendar (.ics).`, 'fa-file-import', 'text-indigo-400');
        } catch (err) {
          console.error('Error importando .ics:', err);
          showToast('Error al importar', 'El archivo .ics no tiene un formato válido.', 'fa-circle-exclamation', 'text-red-400');
        } finally {
          if (event && event.target) event.target.value = '';
        }
      };
      reader.readAsText(file, 'utf-8');
    }

    function computeShiftDurationFromHHMM(startVal, endVal) {
      if (!startVal || !endVal) return { hours: 0, mins: 0 };
      const sParts = String(startVal).split(':').map(Number);
      const eParts = String(endVal).split(':').map(Number);
      if (sParts.length < 2 || eParts.length < 2 || sParts.some(isNaN) || eParts.some(isNaN)) {
        return { hours: 0, mins: 0 };
      }
      const startMins = sParts[0] * 60 + sParts[1];
      let endMins = eParts[0] * 60 + eParts[1];
      if (endMins < startMins) endMins += 24 * 60;
      const diffMins = endMins === startMins ? 24 * 60 : (endMins - startMins);
      return { hours: Math.floor(diffMins / 60), mins: diffMins % 60 };
    }

    function handleImportShiftsFile(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      const lowerName = file.name.toLowerCase();
      if (lowerName.endsWith('.ics')) {
        handleImportICSFile(event, true);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const lines = String(reader.result || '').replace(/^\uFEFF/, '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
          let imported = 0;
          let skippedDuplicates = 0;
          lines.forEach((line, idx) => {
            const cols = line.split(/[;,\t]/).map(c => c.trim().replace(/^"|"$/g, ''));
            if (idx === 0 && /fecha|date/i.test(cols[0])) return;
            let dateKey = cols[0] || '';
            if (/^\d{2}[\/-]\d{2}[\/-]\d{4}$/.test(dateKey)) {
              const [dd, mm, yy] = dateKey.split(/[\/-]/);
              dateKey = `${yy}-${mm}-${dd}`;
            }
            if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
            const title = (cols[1] || 'Turno').trim();
            const start = /^\d{1,2}:\d{2}$/.test(cols[2] || '') ? cols[2].padStart(5, '0') : '';
            const end = /^\d{1,2}:\d{2}$/.test(cols[3] || '') ? cols[3].padStart(5, '0') : '';
            if (!dayDataMap[dateKey]) dayDataMap[dateKey] = [];

            const isDup = dayDataMap[dateKey].some(ex =>
              ex && ex.isShift && String(ex.shiftType || ex.title || '').toLowerCase() === title.toLowerCase() &&
              (ex.shiftStart || '') === start && (ex.shiftEnd || '') === end
            );
            if (isDup) {
              skippedDuplicates++;
              return;
            }

            const dur = computeShiftDurationFromHHMM(start, end);
            const isDayOff = !start && /libre|descanso|feriado|vacaciones/i.test(title);
            dayDataMap[dateKey].push({
              id: generateId('shift'),
              title,
              text: title,
              abbrev: generateSmartAbbrev(title, 'TURN'),
              isShift: true,
        shiftProfileId: (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1'),
              shiftType: title,
              shiftStatus: isDayOff ? 'dayOff' : undefined,
              shiftStart: start,
              shiftEnd: end,
              hours: dur.hours,
              mins: dur.mins,
              color: isDayOff ? '#34D399' : '#8B5CF6'
            });
            imported++;
          });
          saveToLocalStorage();
          renderAll();
          const dupMsg = skippedDuplicates > 0 ? ` (${skippedDuplicates} duplicados omitidos)` : '';
          showToast('Turnos importados', `Se agregaron ${imported} turno(s) desde CSV${dupMsg}.`, 'fa-user-doctor', 'text-purple-300');
        } catch (err) {
          console.error('Error importando CSV de turnos:', err);
          showToast('Error al importar', 'Usa columnas: YYYY-MM-DD,Nombre,Inicio,Fin.', 'fa-circle-exclamation', 'text-red-400');
        } finally {
          if (event && event.target) event.target.value = '';
        }
      };
      reader.readAsText(file, 'utf-8');
    }

    function isValidCalendarMap(value) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
      return Object.entries(value).every(([key, notes]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(key) && Array.isArray(notes)
      );
    }

    function sanitizeImportedCalendar(map) {
      Object.keys(map).forEach(key => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) {
          delete map[key];
          return;
        }
        map[key] = map[key].filter(note => note && typeof note === 'object' && !Array.isArray(note));
        map[key].forEach(note => {
          if (note.color !== undefined && !isSafeColor(note.color)) delete note.color;
          if (note.bdayColors && typeof note.bdayColors === 'object') {
            Object.keys(note.bdayColors).forEach(colorKey => {
              if (!isSafeColor(note.bdayColors[colorKey])) delete note.bdayColors[colorKey];
            });
          } else if (note.bdayColors !== undefined) {
            delete note.bdayColors;
          }
          if (typeof note.id !== 'string' || !note.id || note.id.length > 120) note.id = generateId('note');
        });
      });
      return map;
    }

    // =========================================================================
    // FUNCIONES DE COMPARTIR Y COMBINAR DATOS (SIN BORRAR EXISTENTES)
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

    function openShareModal() {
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
          localStorage.setItem('baby_tracker_multi_v1', JSON.stringify(bt));
        } catch (e) { console.error('Error guardando baby tracker fusionado', e); }

        if (typeof window.setBabyTrackerState === 'function') {
          window.setBabyTrackerState(bt);
        } else if (typeof window.renderBabyTrackerView === 'function') {
          window.renderBabyTrackerView();
        }
      }

      if (importedData.settings && typeof restoreOmniTaskSettings === 'function') {
        restoreOmniTaskSettings(importedData.settings);
      }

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
        <div class="flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800 pb-1">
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

    function openImportChoiceModal(importedData) {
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
        hasUndo = !!localStorage.getItem(SAFETY_UNDO_BACKUP_KEY);
      } catch (e) {}
      if (!hasUndo && typeof OmniTaskIDB !== 'undefined') {
        OmniTaskIDB.get(SAFETY_UNDO_BACKUP_KEY).then(val => {
          if (val && btn) {
            btn.classList.remove('hidden');
            btn.classList.add('flex');
          }
        }).catch(() => {});
      }
      btn.classList.toggle('hidden', !hasUndo);
      btn.classList.toggle('flex', hasUndo);
    }

    async function restoreLastAutoSafetyBackup() {
      try {
        let raw = null;
        try { raw = localStorage.getItem(SAFETY_UNDO_BACKUP_KEY); } catch (e) {}
        if (!raw && typeof OmniTaskIDB !== 'undefined') {
          raw = await OmniTaskIDB.get(SAFETY_UNDO_BACKUP_KEY);
        }
        if (!raw) {
          showToast('Sin copia previa', 'No hay un reemplazo reciente para deshacer.', 'fa-circle-info', 'text-amber-400');
          return;
        }
        const parsed = JSON.parse(raw);
        try { localStorage.removeItem(SAFETY_UNDO_BACKUP_KEY); } catch (e) {}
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

        const isLegacy = isValidCalendarMap(data);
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
        saveToLocalStorage();
        persistMedicationData();
        persistHealthControls();
        renderAll();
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
    function isSQLite3Buffer(buffer) {
      if (!buffer || buffer.byteLength < 100) return false;
      const magic = 'SQLite format 3\0';
      const u8 = new Uint8Array(buffer, 0, 16);
      for (let i = 0; i < 16; i++) {
        if (u8[i] !== magic.charCodeAt(i)) return false;
      }
      return true;
    }

    function parseSQLite3Tables(arrayBuffer) {
      const u8 = new Uint8Array(arrayBuffer);
      const dv = new DataView(arrayBuffer);
      if (!isSQLite3Buffer(arrayBuffer)) {
        throw new Error('El archivo no tiene formato SQLite 3 válido.');
      }
      let pageSize = dv.getUint16(16, false);
      if (pageSize === 1) pageSize = 65536;
      const reservedSpace = u8[20] || 0;
      const usableSize = pageSize - reservedSpace;
      const encodingCode = dv.getUint32(56, false); // 1=UTF-8, 2=UTF-16LE, 3=UTF-16BE
      const totalPages = Math.floor(u8.length / pageSize);

      function decodeText(bytes) {
        try {
          if (encodingCode === 2) return new TextDecoder('utf-16le').decode(bytes);
          if (encodingCode === 3) return new TextDecoder('utf-16be').decode(bytes);
          return new TextDecoder('utf-8').decode(bytes);
        } catch (e) {
          return String.fromCharCode.apply(null, bytes);
        }
      }

      function readVarint(buf, offset) {
        let val = 0;
        for (let i = 0; i < 8; i++) {
          const b = buf[offset + i];
          val = val * 128 + (b & 0x7f);
          if ((b & 0x80) === 0) return { value: val, length: i + 1 };
        }
        val = val * 256 + buf[offset + 8];
        return { value: val, length: 9 };
      }

      function readSignedInt(buf, offset, size) {
        if (size === 0) return 0;
        let val = (buf[offset] & 0x80) ? -1 : 0;
        for (let i = 0; i < size; i++) {
          val = val * 256 + buf[offset + i];
        }
        return val;
      }

      function assemblePayload(startOffset, totalSize) {
        const maxLocal = usableSize - 35;
        if (totalSize <= maxLocal) {
          return u8.subarray(startOffset, startOffset + totalSize);
        }
        const minLocal = Math.floor(((usableSize - 12) * 32) / 255) - 23;
        const surplus = minLocal + ((totalSize - minLocal) % (usableSize - 4));
        const localLen = surplus <= maxLocal ? surplus : minLocal;
        const out = new Uint8Array(totalSize);
        let written = Math.min(localLen, totalSize);
        out.set(u8.subarray(startOffset, startOffset + written), 0);
        let nextOverflow = dv.getUint32(startOffset + localLen, false);
        let guard = 0;
        while (written < totalSize && nextOverflow >= 1 && nextOverflow <= totalPages && guard < 1000) {
          guard++;
          const pOff = (nextOverflow - 1) * pageSize;
          const nextPtr = dv.getUint32(pOff, false);
          const chunkLen = Math.min(usableSize - 4, totalSize - written);
          out.set(u8.subarray(pOff + 4, pOff + 4 + chunkLen), written);
          written += chunkLen;
          nextOverflow = nextPtr;
        }
        return out;
      }

      function parseRecord(payload) {
        if (!payload || payload.length === 0) return [];
        const hInfo = readVarint(payload, 0);
        const headerSize = hInfo.value;
        let pos = hInfo.length;
        const serialTypes = [];
        while (pos < headerSize && pos < payload.length) {
          const st = readVarint(payload, pos);
          serialTypes.push(st.value);
          pos += st.length;
        }
        let dataPos = headerSize;
        const cols = [];
        for (let i = 0; i < serialTypes.length; i++) {
          const st = serialTypes[i];
          if (st === 0) cols.push(null);
          else if (st === 1) { cols.push(readSignedInt(payload, dataPos, 1)); dataPos += 1; }
          else if (st === 2) { cols.push(readSignedInt(payload, dataPos, 2)); dataPos += 2; }
          else if (st === 3) { cols.push(readSignedInt(payload, dataPos, 3)); dataPos += 3; }
          else if (st === 4) { cols.push(readSignedInt(payload, dataPos, 4)); dataPos += 4; }
          else if (st === 5) { cols.push(readSignedInt(payload, dataPos, 6)); dataPos += 6; }
          else if (st === 6) { cols.push(readSignedInt(payload, dataPos, 8)); dataPos += 8; }
          else if (st === 7) {
            const tmp = new DataView(payload.buffer, payload.byteOffset + dataPos, 8);
            cols.push(tmp.getFloat64(0, false));
            dataPos += 8;
          }
          else if (st === 8) cols.push(0);
          else if (st === 9) cols.push(1);
          else if (st >= 12) {
            const len = Math.floor((st - 12) / 2);
            const slice = payload.subarray(dataPos, dataPos + len);
            cols.push((st % 2 === 1) ? decodeText(slice) : slice);
            dataPos += len;
          } else {
            cols.push(null);
          }
        }
        return cols;
      }

      function readTableBTree(pageNum, visited = new Set()) {
        if (!pageNum || pageNum < 1 || pageNum > totalPages || visited.has(pageNum)) return [];
        visited.add(pageNum);
        const pageOff = (pageNum - 1) * pageSize;
        const hdrOff = pageNum === 1 ? pageOff + 100 : pageOff;
        const pageType = u8[hdrOff];
        const cellCount = dv.getUint16(hdrOff + 3, false);
        const rows = [];

        if (pageType === 0x05) {
          const rightMost = dv.getUint32(hdrOff + 8, false);
          const ptrBase = hdrOff + 12;
          for (let i = 0; i < cellCount; i++) {
            const cellOff = pageOff + dv.getUint16(ptrBase + i * 2, false);
            const childPage = dv.getUint32(cellOff, false);
            rows.push(...readTableBTree(childPage, visited));
          }
          rows.push(...readTableBTree(rightMost, visited));
        } else if (pageType === 0x0d) {
          const ptrBase = hdrOff + 8;
          for (let i = 0; i < cellCount; i++) {
            const cellOff = pageOff + dv.getUint16(ptrBase + i * 2, false);
            const pLen = readVarint(u8, cellOff);
            const rId = readVarint(u8, cellOff + pLen.length);
            const payloadStart = cellOff + pLen.length + rId.length;
            const payload = assemblePayload(payloadStart, pLen.value);
            const values = parseRecord(payload);
            rows.push({ rowid: rId.value, values });
          }
        }
        return rows;
      }

      function extractColumnNames(createSql) {
        if (!createSql) return [];
        const start = createSql.indexOf('(');
        const end = createSql.lastIndexOf(')');
        if (start === -1 || end <= start) return [];
        const body = createSql.slice(start + 1, end);
        const parts = [];
        let cur = '';
        let depth = 0;
        let inQuote = false;
        let quoteChar = '';
        for (let i = 0; i < body.length; i++) {
          const ch = body[i];
          if (inQuote) {
            cur += ch;
            if (ch === quoteChar) inQuote = false;
          } else if (ch === '"' || ch === "'" || ch === '`' || ch === '[') {
            inQuote = true;
            quoteChar = ch === '[' ? ']' : ch;
            cur += ch;
          } else if (ch === '(') {
            depth++;
            cur += ch;
          } else if (ch === ')') {
            depth = Math.max(0, depth - 1);
            cur += ch;
          } else if (ch === ',' && depth === 0) {
            parts.push(cur.trim());
            cur = '';
          } else {
            cur += ch;
          }
        }
        if (cur.trim()) parts.push(cur.trim());
        const cols = [];
        let pkIdx = -1;
        parts.forEach(def => {
          if (/^(PRIMARY|UNIQUE|FOREIGN|CHECK|CONSTRAINT)\b/i.test(def)) return;
          const m = def.match(/^(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([^\s(]+))/);
          if (m) {
            if (/\bINTEGER\s+PRIMARY\s+KEY\b/i.test(def)) pkIdx = cols.length;
            cols.push(m[1] || m[2] || m[3] || m[4]);
          }
        });
        return { cols, pkIdx };
      }

      const schemaRows = readTableBTree(1);
      const tables = {};
      schemaRows.forEach(r => {
        const [type, name, tblName, rootpage, sql] = r.values;
        if (type !== 'table' || !name || /^sqlite_|^android_metadata$|^room_master_table$/i.test(name)) return;
        const { cols: colNames, pkIdx } = extractColumnNames(sql);
        const rawRows = readTableBTree(Number(rootpage));
        tables[name] = rawRows.map(rr => {
          const obj = { _rowid: rr.rowid };
          rr.values.forEach((v, idx) => {
            const col = colNames[idx] || `col_${idx}`;
            obj[col] = (v === null && idx === pkIdx) ? rr.rowid : v;
          });
          return obj;
        });
      });
      return tables;
    }

    function normalizeShifterColor(rawColor) {
      if (typeof rawColor === 'string') {
        const c = rawColor.trim();
        if (/^#[0-9a-f]{6}$/i.test(c)) return c.toUpperCase();
        if (/^#[0-9a-f]{8}$/i.test(c)) return ('#' + c.slice(3)).toUpperCase();
        if (/^#[0-9a-f]{3}$/i.test(c)) return ('#' + c[1]+c[1]+c[2]+c[2]+c[3]+c[3]).toUpperCase();
        if (/^-?\d+$/.test(c)) rawColor = Number(c);
        else return '#8B5CF6';
      }
      if (typeof rawColor === 'number' && Number.isFinite(rawColor)) {
        const rgb = (rawColor >>> 0) & 0xFFFFFF;
        return '#' + rgb.toString(16).padStart(6, '0').toUpperCase();
      }
      return '#8B5CF6';
    }

    function decodeShifterHtmlText(raw) {
      if (raw === null || raw === undefined) return '';
      let txt = String(raw)
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>\s*<p[^>]*>/gi, '\n')
        .replace(/<[^>]+>/g, '');
      txt = txt
        .replace(/&#(\d+);/g, (_, dec) => {
          try { return String.fromCodePoint(Number(dec)); } catch (e) { return _; }
        })
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
          try { return String.fromCodePoint(parseInt(hex, 16)); } catch (e) { return _; }
        })
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"');
      return txt.split('\n').map(l => l.trim()).filter(Boolean).join('\n').trim();
    }

    function parseShifterDateValue(rawDate, row = null, zeroIndexedMonth = false) {
      if (row && (row.year !== undefined || row.anio !== undefined) && (row.month !== undefined || row.mes !== undefined) && (row.day !== undefined || row.dia !== undefined)) {
        const y = Number(row.year ?? row.anio);
        let m = Number(row.month ?? row.mes);
        const d = Number(row.day ?? row.dia);
        if (Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d)) {
          if (zeroIndexedMonth || m === 0) m += 1;
          if (y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
            return formatDateKey(y, m - 1, d);
          }
        }
      }
      if (rawDate === null || rawDate === undefined) return null;
      if (typeof rawDate === 'number' && Number.isFinite(rawDate)) {
        if (rawDate > 100000000000) {
          const dt = new Date(rawDate);
          if (!isNaN(dt.getTime())) return formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
        } else if (rawDate > 100000000) {
          const dt = new Date(rawDate * 1000);
          if (!isNaN(dt.getTime())) return formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
        } else if (/^\d{8}$/.test(String(rawDate))) {
          const s = String(rawDate);
          const y = Number(s.slice(0, 4));
          let m = Number(s.slice(4, 6));
          const d = Number(s.slice(6, 8));
          if (zeroIndexedMonth) m += 1;
          if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
            return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          }
        }
      }
      const str = String(rawDate).trim();
      const iso = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
      const dmy = str.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
      if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
      if (/^\d{8}$/.test(str)) return parseShifterDateValue(Number(str), null, zeroIndexedMonth);
      if (/^\d{10,13}$/.test(str)) return parseShifterDateValue(Number(str), null, zeroIndexedMonth);
      return null;
    }

    function parseShifterTimeValue(rawTime) {
      if (rawTime === null || rawTime === undefined || rawTime === '') return '';
      if (typeof rawTime === 'number' && Number.isFinite(rawTime)) {
        if (rawTime >= 0 && rawTime < 1440) {
          return `${String(Math.floor(rawTime / 60)).padStart(2, '0')}:${String(Math.floor(rawTime % 60)).padStart(2, '0')}`;
        }
        if (rawTime > 100000000) {
          const dt = new Date(rawTime > 100000000000 ? rawTime : rawTime * 1000);
          if (!isNaN(dt.getTime())) {
            return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
          }
        }
      }
      const m = String(rawTime).trim().match(/(\d{1,2}):(\d{2})/);
      return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
    }

    function pickRowField(row, candidates) {
      if (!row || typeof row !== 'object') return undefined;
      const keys = Object.keys(row);
      for (const cand of candidates) {
        const found = keys.find(k => k.toLowerCase() === cand.toLowerCase());
        if (found !== undefined && row[found] !== null && row[found] !== undefined && row[found] !== '') {
          return row[found];
        }
      }
      return undefined;
    }

    function convertShifterTablesToOmniTask(tables) {
      const calendar = {};
      const shiftCatalog = new Map();
      const tableEntries = Object.entries(tables || {});

      // 1. Identificar catálogo de tipos de turno (incluye tablaTurnos de Shifter)
      tableEntries.forEach(([tName, rows]) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        const sample = rows[0];
        const hasDateCol = pickRowField(sample, ['date', 'fecha', 'day_date', 'timestamp', 'start_date', 'year', 'anio']) !== undefined;
        const looksLikeShiftCatalog = /shift|turno|type|jornada|tablaturnos/i.test(tName) && !/day|dias|calendar|event|note|log|assign/i.test(tName);
        if (!looksLikeShiftCatalog && hasDateCol) return;

        rows.forEach(r => {
          const id = pickRowField(r, ['id', '_id', 'shift_id', 'turno_id', 'code', '_rowid']);
          const title = pickRowField(r, ['texto', 'name', 'nombre', 'title', 'titulo', 'label', 'shift_name']);
          if (id === undefined || !title) return;
          const abbrev = pickRowField(r, ['abreviatura', 'abbrev', 'short_name', 'short', 'alias', 'icon_text', 'codigo']);
          const color = normalizeShifterColor(pickRowField(r, ['color', 'bg_color', 'background_color', 'tint']));
          const start = parseShifterTimeValue(pickRowField(r, ['horaInicio1', 'start_time', 'start', 'hora_inicio', 'inicio', 'from_time', 'entry_time']));
          const end = parseShifterTimeValue(pickRowField(r, ['horaFinal1', 'end_time', 'end', 'hora_fin', 'fin', 'to_time', 'exit_time']));
          const isSplit = Number(pickRowField(r, ['turnoPartido']) || 0) === 1;
          const start2 = isSplit ? parseShifterTimeValue(pickRowField(r, ['horaInicio2'])) : '';
          const end2 = isSplit ? parseShifterTimeValue(pickRowField(r, ['horaFinal2'])) : '';
          const isDayOff = /libre|descanso|free|off|vacacion|feriado/i.test(String(title));
          shiftCatalog.set(String(id), {
            title: String(title).trim(),
            abbrev: abbrev ? String(abbrev).trim().slice(0, 6).toUpperCase() : generateSmartAbbrev(String(title), 'TURN'),
            color: isDayOff && color === '#8B5CF6' ? '#34D399' : color,
            start,
            end,
            start2,
            end2,
            isDayOff
          });
        });
      });

      // 2. Extraer días, turnos asignados y notas (incluye tablas dias y festivos de Shifter)
      tableEntries.forEach(([tName, rows]) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        if (/user|account|profile|auth|device|config|setting|tablaturnos|nombrecalendario|patrones|contenidopatron/i.test(tName)) return;

        const isShifterNativeDayTable = /^(dias|festivos)$/i.test(tName);

        rows.forEach(r => {
          const rawDate = pickRowField(r, ['date', 'fecha', 'day_date', 'calendar_date', 'start_date', 'timestamp', 'day', 'dia']) ?? (isShifterNativeDayTable ? r._rowid : undefined);
          const dateKey = parseShifterDateValue(rawDate, r, isShifterNativeDayTable);
          if (!dateKey) return;

          const shiftRefs = [];
          const ref1 = pickRowField(r, ['turno1', 'shift_id', 'id_shift', 'turno_id', 'id_turno', 'type_id', 'shift_type_id']);
          if (ref1 !== undefined && Number(ref1) > 0) shiftRefs.push(ref1);
          const ref2 = pickRowField(r, ['turno2']);
          if (ref2 !== undefined && Number(ref2) > 0) shiftRefs.push(ref2);

          const rawTitle = pickRowField(r, ['title', 'titulo', 'shift_name', 'name', 'nombre', 'event_title', 'fiesta']);
          const rawNoteRaw = pickRowField(r, ['note', 'nota', 'notes', 'notas', 'description', 'descripcion', 'comment', 'comentario', 'text', 'texto']);
          const rawNote = rawNoteRaw !== undefined ? decodeShifterHtmlText(rawNoteRaw) : '';
          const isNoteTable = /note|nota|memo|event|evento|reminder|festivos/i.test(tName) && shiftRefs.length === 0;

          if (shiftRefs.length === 0 && !rawTitle && !rawNote) return;

          if (!calendar[dateKey]) calendar[dateKey] = [];

          if (shiftRefs.length > 0) {
            shiftRefs.forEach((sRef, idx) => {
              const catalogShift = shiftCatalog.get(String(sRef));
              if (!catalogShift) return;
              const start = catalogShift.start || '';
              const end = catalogShift.end || '';
              const dur1 = computeShiftDurationFromHHMM(start, end);
              const dur2 = (catalogShift.start2 && catalogShift.end2) ? computeShiftDurationFromHHMM(catalogShift.start2, catalogShift.end2) : { hours: 0, mins: 0 };
              const totalMins = (dur1.hours * 60 + dur1.mins) + (dur2.hours * 60 + dur2.mins);
              const shiftObj = {
                id: generateId('shift'),
                title: catalogShift.title,
                text: catalogShift.title,
                description: (idx === 0 && rawNote) ? rawNote : '',
                abbrev: catalogShift.abbrev,
                color: catalogShift.color,
                isShift: true,
        shiftProfileId: (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1'),
                shiftType: catalogShift.title,
                shiftStart: start,
                shiftEnd: end,
                hours: Math.floor(totalMins / 60),
                mins: totalMins % 60
              };
              if (catalogShift.start2 && catalogShift.end2) {
                shiftObj.shiftStart2 = catalogShift.start2;
                shiftObj.shiftEnd2 = catalogShift.end2;
              }
              if (catalogShift.isDayOff) shiftObj.shiftStatus = 'dayOff';
              calendar[dateKey].push(shiftObj);
            });
          } else if (!isNoteTable && (rawTitle || pickRowField(r, ['start_time', 'start', 'hora_inicio']))) {
            const title = String(rawTitle || 'Turno').trim();
            const start = parseShifterTimeValue(pickRowField(r, ['start_time', 'start', 'hora_inicio', 'inicio']));
            const end = parseShifterTimeValue(pickRowField(r, ['end_time', 'end', 'hora_fin', 'fin']));
            const dur = computeShiftDurationFromHHMM(start, end);
            const rawColor = pickRowField(r, ['color', 'bg_color']);
            const color = rawColor !== undefined ? normalizeShifterColor(rawColor) : '#8B5CF6';
            const isDayOff = !start && /libre|descanso|free|off/i.test(title);
            const shiftObj = {
              id: generateId('shift'),
              title,
              text: title,
              description: rawNote,
              abbrev: generateSmartAbbrev(title, 'TURN'),
              color,
              isShift: true,
        shiftProfileId: (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1'),
              shiftType: title,
              shiftStart: start,
              shiftEnd: end,
              hours: dur.hours,
              mins: dur.mins
            };
            if (isDayOff) shiftObj.shiftStatus = 'dayOff';
            calendar[dateKey].push(shiftObj);
          } else if (rawTitle || rawNote) {
            const fullText = String(rawTitle || rawNote).trim();
            const firstLine = fullText.split('\n')[0].trim();
            const noteTime = parseShifterTimeValue(pickRowField(r, ['time', 'hora', 'note_time']));
            const rawColor = pickRowField(r, ['color']);
            calendar[dateKey].push({
              id: generateId('note'),
              title: firstLine || fullText,
              text: firstLine || fullText,
              description: rawTitle && rawNote ? rawNote : (fullText.includes('\n') ? fullText : ''),
              noteTime,
              abbrev: generateSmartAbbrev(firstLine || fullText, 'NOTA'),
              color: rawColor !== undefined ? normalizeShifterColor(rawColor) : '#14B8A6',
              isShift: false
            });
          }
        });
      });

      return {
        app: 'OmniTask',
        type: 'shared_data',
        version: 3,
        calendar
      };
    }

    function importShifterBuffer(buffer) {
      if (isSQLite3Buffer(buffer)) {
        const tables = parseSQLite3Tables(buffer);
        const converted = convertShifterTablesToOmniTask(tables);
        const totalDays = Object.keys(converted.calendar).length;
        if (totalDays === 0) {
          throw new Error('No se encontraron turnos ni notas compatibles dentro del archivo .shifter.');
        }
        validateAndOpenImportModal(converted);
        return;
      }

      const rawText = new TextDecoder('utf-8').decode(buffer).replace(/^\uFEFF/, '').trim();
      const parsed = JSON.parse(rawText);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.calendar) {
        validateAndOpenImportModal(parsed);
        return;
      }
      if (Array.isArray(parsed)) {
        const converted = convertShifterTablesToOmniTask({ shifts: parsed });
        if (Object.keys(converted.calendar).length === 0) {
          throw new Error('El archivo .shifter no contiene fechas válidas.');
        }
        validateAndOpenImportModal(converted);
        return;
      }
      if (parsed && typeof parsed === 'object') {
        const converted = convertShifterTablesToOmniTask(parsed);
        if (Object.keys(converted.calendar).length === 0) {
          throw new Error('El archivo .shifter no contiene turnos ni eventos reconocibles.');
        }
        validateAndOpenImportModal(converted);
        return;
      }
      throw new Error('Formato de archivo .shifter no reconocido.');
    }

    function importShifterFile(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          importShifterBuffer(e.target.result);
        } catch (err) {
          console.error('Error al importar .shifter:', err);
          showToast('Error al leer .shifter', err.message || 'El archivo .shifter no pudo ser procesado.', 'fa-triangle-exclamation', 'text-red-400');
        } finally {
          event.target.value = '';
        }
      };
      reader.onerror = () => {
        showToast('Error de Lectura', 'No se pudo leer el archivo .shifter seleccionado.', 'fa-triangle-exclamation', 'text-red-400');
        event.target.value = '';
      };
      reader.readAsArrayBuffer(file);
    }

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
            const roomsDel = JSON.parse(localStorage.getItem('omnitask_shared_rooms_v1') || '[]');
            if (Array.isArray(roomsDel) && typeof window.otGetFirebaseAuthToken === 'function') {
              window.otGetFirebaseAuthToken().then(tok => {
                roomsDel.forEach(rm => {
                  if (rm && rm.role === 'creator' && rm.roomCode) {
                    const url = `https://omnitask-12556-default-rtdb.firebaseio.com/omnitask_hub/${encodeURIComponent(rm.roomCode)}.json` + (tok ? `?auth=${encodeURIComponent(tok)}` : '');
                    fetch(url, { method: 'DELETE' }).catch(() => {});
                  }
                });
              }).catch(() => {});
            }
          } catch (_) {}
          ['cal_bills_v1', 'cal_bill_profiles_v1', 'cal_pets_v1', 'cal_pets_deleted_v1', 'cal_vehicles_v1', 'omnitask_weekly_summary_v1', 'cal_weekly_hours_goal_v1', 'cal_deleted_shift_ids_v1', 'mimedicina_patients_v1', 'mimedicina_logs_v2', 'mimedicina_meds_logs_v2', 'cal_medlog_ts_v1', 'cal_safety_undo_backup_v1', 'omnitask_shared_rooms_v1', 'cal_baby_cloud_sync_v1', 'cal_shifts_cloud_sync_v1', 'cal_shift_profiles_v1', 'omnitask_hub_deleted_v1', 'omnitask_device_id_v1', 'omnitask_user_alias_v1', 'omnitask_fb_auth_cache_v1', 'omnitask_widget_theme_v1'].forEach(k => localStorage.removeItem(k));
          if (typeof OmniTaskIDB !== 'undefined') {
            try { OmniTaskIDB.del(SAFETY_UNDO_BACKUP_KEY); OmniTaskIDB.del('mimedicina_logs_v2'); OmniTaskIDB.del('mimedicina_meds_logs_v2'); } catch (_) {}
          }
          if (window.OmniTaskNative) {
            try { if (typeof window.OmniTaskNative.updateWidgetData === 'function') window.OmniTaskNative.updateWidgetData('{}'); } catch (_) {}
            try { if (typeof window.OmniTaskNative.updateBabyWidgetData === 'function') window.OmniTaskNative.updateBabyWidgetData('{}'); } catch (_) {}
          }
          if (typeof window.refreshAllLivePillsUI === 'function') window.refreshAllLivePillsUI(false);
        } catch (_) {}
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

    function injectInlineManifest() {
      if (!/^https?:$/.test(location.protocol) || document.querySelector('link[rel="manifest"]')) return;
      try {
        const manifest = {
          name: 'OmniTask: Turnos, Salud y Bebé',
          short_name: 'OmniTask',
          start_url: location.href.split('#')[0],
          scope: location.href.split('#')[0].replace(/[^/]*$/, ''),
          display: 'standalone',
          background_color: '#0f172a',
          theme_color: '#0f172a',
          icons: [{ src: './omnitask-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }]
        };
        const link = document.createElement('link');
        link.rel = 'manifest';
        link.href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
        document.head.appendChild(link);
      } catch (error) {
        console.warn('No se pudo crear el manifest incrustado:', error);
      }
    }

    function initPWAAndServiceWorker() {
      injectInlineManifest();
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        const installBtn = document.getElementById('pwa-install-btn');
        if (installBtn) installBtn.classList.remove('hidden');
      });

      const isNativeCap = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
      if (!isNativeCap && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
            .then((registration) => {
              console.info('Service Worker activo:', registration.scope);
            })
            .catch(error => console.warn('Service worker opcional no registrado:', error.message || error));
        });
      }
    }

    function installPWA() {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then((choiceResult) => {
          if (choiceResult.outcome === 'accepted') {
            const installBtn = document.getElementById('pwa-install-btn');
            if (installBtn) installBtn.classList.add('hidden');
          }
          deferredPrompt = null;
        });
      }
    }


    // ===== GENERADOR DE CICLOS ROTATIVOS DE TURNOS =====
    let currentShiftCycleSteps = ['L', 'N', 'O', 'O'];
    const SHIFT_CYCLE_STEP_META = {
      M: { label: 'Mañana', abbrev: 'MAÑ', shiftType: 'Mañana', start: '08:00', end: '16:00', hours: 8, mins: 0, color: '#38BDF8', isDayOff: false },
      D: { label: 'Diurno', abbrev: 'DIUR', shiftType: 'Diurno', start: '08:00', end: '17:00', hours: 9, mins: 0, color: '#0EA5E9', isDayOff: false },
      T: { label: 'Tarde', abbrev: 'TAR', shiftType: 'Tarde', start: '16:00', end: '00:00', hours: 8, mins: 0, color: '#F59E0B', isDayOff: false },
      L: { label: 'Largo', abbrev: 'LARG', shiftType: 'Largo (Día)', start: '08:00', end: '20:00', hours: 12, mins: 0, color: '#6366F1', isDayOff: false },
      N: { label: 'Noche', abbrev: 'NOCH', shiftType: 'Noche', start: '20:00', end: '08:00', hours: 12, mins: 0, color: '#8B5CF6', isDayOff: false },
      G: { label: 'Turno 24h', abbrev: '24H', shiftType: 'Guardia 24h', start: '08:00', end: '08:00', hours: 24, mins: 0, color: '#EC4899', isDayOff: false },
      O: { label: 'Día libre', abbrev: 'LIBRE', shiftType: 'Día libre', start: '', end: '', hours: 0, mins: 0, color: '#34D399', isDayOff: true }
    };

    function renderShiftCycleStepsPreview() {
      const box = document.getElementById('shift-cycle-steps-preview');
      if (!box) return;
      if (!currentShiftCycleSteps.length) {
        box.innerHTML = '<span class="text-[10px] text-slate-500 italic">Secuencia vacía. Toca los botones de arriba para armar tu ciclo.</span>';
        return;
      }
      box.innerHTML = currentShiftCycleSteps.map((code, idx) => {
        const meta = SHIFT_CYCLE_STEP_META[code] || SHIFT_CYCLE_STEP_META.M;
        return `<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold bg-slate-950 border border-slate-700 text-slate-100">
          <span class="w-2 h-2 rounded-full" style="background-color:${meta.color}"></span>
          <span>${idx + 1}. ${escapeHtml(meta.label)}</span>
          <button type="button" onclick="removeShiftCycleStep(${idx})" class="ml-0.5 text-slate-400 hover:text-rose-400" aria-label="Quitar paso ${idx + 1}">✕</button>
        </span>`;
      }).join('');
    }

    function openShiftCycleModal() {
      if (!requirePremium('turns')) return;
      const modal = document.getElementById('shift-cycle-modal');
      if (!modal) return;
      const startInp = document.getElementById('shift-cycle-start-date');
      if (startInp && !startInp.value) {
        const now = selectedDate || new Date();
        startInp.value = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
      }
      renderShiftCycleStepsPreview();
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeShiftCycleModal() {
      const modal = document.getElementById('shift-cycle-modal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function setShiftCyclePreset(seq) {
      if (Array.isArray(seq) && seq.length) {
        currentShiftCycleSteps = [...seq];
        renderShiftCycleStepsPreview();
      }
    }

    function addShiftCycleStep(code) {
      if (SHIFT_CYCLE_STEP_META[code] && currentShiftCycleSteps.length < 28) {
        currentShiftCycleSteps.push(code);
        renderShiftCycleStepsPreview();
      }
    }

    function removeShiftCycleStep(index) {
      currentShiftCycleSteps.splice(index, 1);
      renderShiftCycleStepsPreview();
    }

    function clearShiftCycleSteps() {
      currentShiftCycleSteps = [];
      renderShiftCycleStepsPreview();
    }

    function applyShiftCyclePattern(event) {
      if (event) event.preventDefault();
      if (!currentShiftCycleSteps.length) {
        showToast('Secuencia vacía', 'Agrega al menos un día al ciclo antes de generar.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }
      const startVal = document.getElementById('shift-cycle-start-date')?.value || '';
      const totalDays = Math.max(1, Math.min(365, parseInt(document.getElementById('shift-cycle-days-count')?.value, 10) || 30));
      const overwrite = !!document.getElementById('shift-cycle-overwrite')?.checked;
      const parts = startVal.split('-').map(Number);
      if (parts.length !== 3 || parts.some(p => !Number.isInteger(p))) {
        showToast('Fecha requerida', 'Selecciona una fecha de inicio válida.', 'fa-triangle-exclamation', 'text-amber-400');
        return;
      }

      const groupId = generateId('cycle_group');
      let createdCount = 0;
      for (let i = 0; i < totalDays; i++) {
        const d = new Date(parts[0], parts[1] - 1, parts[2] + i, 0, 0, 0, 0);
        const dateKey = formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
        const code = currentShiftCycleSteps[i % currentShiftCycleSteps.length];
        const meta = SHIFT_CYCLE_STEP_META[code] || SHIFT_CYCLE_STEP_META.M;

        if (!Array.isArray(dayDataMap[dateKey])) dayDataMap[dateKey] = [];
        if (overwrite) {
          const _actSpOv = typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1';
          dayDataMap[dateKey] = dayDataMap[dateKey].filter(n => !n || !n.isShift || ((n.shiftProfileId || 'sp_1') !== _actSpOv));
        }

        const shiftNote = {
          id: generateId('shift'),
          repeatGroupId: groupId,
          title: meta.label,
          text: meta.label,
          description: `Ciclo rotativo (${currentShiftCycleSteps.join('-')})`,
          noteTime: '',
          abbrev: meta.abbrev,
          color: meta.color,
          isShift: true,
        shiftProfileId: (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1'),
          isBirthday: false,
          isEvent: false,
          isFavorite: false,
          eventTypes: [],
          repeat: 'none',
          shiftType: meta.shiftType,
          shiftStart: meta.start,
          shiftEnd: meta.end,
          hours: meta.hours,
          mins: meta.mins
        };
        if (meta.isDayOff) {
          shiftNote.shiftStatus = 'dayOff';
        }
        dayDataMap[dateKey].push(shiftNote);
        createdCount++;
      }

      saveToLocalStorage();
      renderAll();
      closeShiftCycleModal();
      showToast('Ciclo generado', `Se programaron ${createdCount} días en tu calendario de turnos.`, 'fa-user-doctor', 'text-purple-300');
    }


    function escapeHtml(str) {
      if (str == null || str === false) return '';
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }
