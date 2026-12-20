// Bootstrap nativo, Firebase Auth y OmniStore extraídos de js/01-app-core.js
// setupAndroidEdgeToEdgeSafePadding() movido a js/00-boot-splash.js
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
    // Modo comercial activo en Producción (7 días gratis + videos recompensados + Play Billing).
    const PREMIUM_ENFORCED = true; // Compra Premium ($4.990), PDF, multi-perfiles y temas Pro activos
    const REWARDED_VIDEOS_PAUSED = true; // Pausa temporal solo de videos AdMob (29 días) -> volver a false el 2027-01-07
    const PLAY_BILLING_PRODUCT_ID = 'omnitask_premium_lifetime';
    let PREMIUM_PRICE_LABEL = (() => { try { return localStorage.getItem('omnitask_play_price_v1') || '$4.990'; } catch (_) { return '$4.990'; } })();
    const TRIAL_DAYS = 1;
    const TRIAL_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;
    const VIDEO_REWARD_HOURS = 2;
    const VIDEO_MAX_CAP_HOURS = 12;
    const FREE_VEHICLE_LIMIT = 1;
    const PREMIUM_VIEWS = ['vehicles', 'bills', 'turns', 'meds', 'baby', 'pets', 'fitness'];
    const PREMIUM_VIEW_NAMES = { vehicles: 'Mantenimiento y Finanzas', bills: 'Mantenimiento y Finanzas', turns: 'Turnos', meds: 'Salud y Familia', baby: 'Bebé', pets: 'Mascotas', fitness: 'Fitness', tabs: 'Pestañas visibles', plan: 'OmniTask Premium' };
    const PAID_ONLY_FEATURES = ['pdf', 'multi_sync', 'multi_vehicle', 'multi_pet', 'multi_baby', 'multi_patient', 'multi_turns'];
    const PREMIUM_FEATURES = {
      tabs: 'Personalizar pestañas visibles',
      turns: 'Turnos',
      meds: 'Salud',
      pdf: 'Reportes en PDF',
      cloud_sync: 'Sincronización en la Nube (1 sala)',
      multi_sync: 'Salas compartidas ilimitadas',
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

    const _otClickHandlers = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
    window.otSetClick = function (el, handler) {
      if (!el) return;
      if (_otClickHandlers && _otClickHandlers.has(el)) {
        el.removeEventListener('click', _otClickHandlers.get(el));
        _otClickHandlers.delete(el);
      }
      if (typeof handler === 'function') {
        el.addEventListener('click', handler);
        if (_otClickHandlers) _otClickHandlers.set(el, handler);
      }
    };

    
  window.otSafeParseJSON = function (raw, fallback) {
    if (raw === null || raw === undefined || raw === '') return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (e) {
      if (typeof window.reportAppError === 'function') window.reportAppError('otSafeParseJSON', e);
      return fallback;
    }
  };

  window.otFetchWithTimeout = function (url, options = {}, timeoutMs = 10000) {
      if (typeof AbortController === 'undefined' || (options && options.signal)) {
        return fetch(url, options);
      }
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      const opts = Object.assign({}, options, { signal: ctrl.signal });
      return fetch(url, opts).finally(() => clearTimeout(timer));
    };

    window.otGetFirebaseAuthToken = async function () {
      const apiKey = (typeof OMNITASK_FIREBASE_WEB_API_KEY === 'string' ? OMNITASK_FIREBASE_WEB_API_KEY.trim() : '');
      if (!apiKey) return '';
      try {
        const cached = JSON.parse(localStorage.getItem(FB_AUTH_CACHE_KEY) || 'null');
        if (cached && cached.idToken && Number(cached.expiresAt || 0) > (Date.now() + 60000)) {
          return cached.idToken;
        }
        if (cached && cached.refreshToken) {
          const rRes = await window.otFetchWithTimeout(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(apiKey)}`, {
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
        const sRes = await window.otFetchWithTimeout(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`, {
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

    // Capa centralizada y segura para localStorage
    window.OmniStore = {
      get: function (key, fallback) {
        try { const v = localStorage.getItem(key); return v === null ? (fallback !== undefined ? fallback : null) : v; }
        catch (err) { if (typeof window.reportAppError === 'function') window.reportAppError('OmniStore.get', err); return fallback !== undefined ? fallback : null; }
      },
      set: function (key, val) {
        try { localStorage.setItem(key, String(val)); return true; }
        catch (err) { if (typeof window.reportAppError === 'function') window.reportAppError('OmniStore.set', err); return false; }
      },
      getJSON: function (key, fallback) {
        try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
        catch (err) { if (typeof window.reportAppError === 'function') window.reportAppError('OmniStore.getJSON', err); return fallback; }
      },
      setJSON: function (key, obj) {
        try { localStorage.setItem(key, JSON.stringify(obj)); return true; }
        catch (err) { if (typeof window.reportAppError === 'function') window.reportAppError('OmniStore.setJSON', err); return false; }
      },
      remove: function (key) {
        try { localStorage.removeItem(key); return true; }
        catch (err) { if (typeof window.reportAppError === 'function') window.reportAppError('OmniStore.remove', err); return false; }
      }
    };

    window.otGetFirebaseAuthUid = function () {
      try {
        const cached = JSON.parse(localStorage.getItem(FB_AUTH_CACHE_KEY) || 'null');
        return (cached && typeof cached.uid === 'string') ? cached.uid : '';
      } catch (err) {
        if (typeof window.reportAppError === 'function') window.reportAppError('otGetFirebaseAuthUid', err);
        return '';
      }
    };

    window.otFirebaseAuthedUrl = async function (rawUrl) {
      const tok = await window.otGetFirebaseAuthToken();
      if (!tok) return rawUrl;
      return rawUrl + (rawUrl.includes('?') ? '&' : '?') + 'auth=' + encodeURIComponent(tok);
    };
