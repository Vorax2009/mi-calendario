(function () {
      const FIRST_OPEN_KEY = 'omnitask_review_first_open_v1';
      const OPEN_COUNT_KEY = 'omnitask_review_opens_v1';
      const LAST_PROMPT_KEY = 'omnitask_review_last_prompt_v1';

      window.testInAppReviewNow = function () {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.requestInAppReview === 'function') {
          try { window.OmniTaskNative.requestInAppReview(); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('10-holiday-bridge.js', _err); }
          if (typeof showToast === 'function') showToast('Solicitud enviada a Play Store', 'Solo aparece si la app fue instalada desde Prueba interna/cerrada con una cuenta sin reseña previa.', 'fa-star', 'text-amber-400');
          return;
        }
        if (typeof showToast === 'function') showToast('Solo en app Android', 'Instala el .aab desde Google Play (Prueba interna/cerrada) para ver la ventana nativa de estrellitas.', 'fa-circle-info', 'text-amber-400');
      };

      window.openOmniTaskPlayReview = function () {
        try {
          if (window.OmniTaskNative && typeof window.OmniTaskNative.openPlayStoreReview === 'function') {
            window.OmniTaskNative.openPlayStoreReview();
            return;
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('10-holiday-bridge.js', _err); }
        window.open('https://play.google.com/store/apps/details?id=cl.vorax2009.micalendario', '_blank', 'noopener');
      };

      window.maybeRequestInAppReview = function () {
        try {
          const now = Date.now();
          let first = parseInt(window.OmniStore.get(FIRST_OPEN_KEY) || '', 10);
          if (!Number.isFinite(first)) {
            first = now;
            window.OmniStore.set(FIRST_OPEN_KEY, String(now));
          }
          const opens = (parseInt(window.OmniStore.get(OPEN_COUNT_KEY) || '0', 10) || 0) + 1;
          window.OmniStore.set(OPEN_COUNT_KEY, String(opens));
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('10-holiday-bridge.js', _err); }
      };

      window.triggerInAppReviewAfterWin = function () {
        try {
          if (!(window.OmniTaskNative && typeof window.OmniTaskNative.requestInAppReview === 'function')) return;
          const now = Date.now();
          const first = parseInt(window.OmniStore.get(FIRST_OPEN_KEY) || '', 10) || now;
          const opens = parseInt(window.OmniStore.get(OPEN_COUNT_KEY) || '0', 10) || 0;
          const daysUsed = (now - first) / 86400000;
          const lastPrompt = parseInt(window.OmniStore.get(LAST_PROMPT_KEY) || '0', 10) || 0;
          const daysSinceLast = lastPrompt ? (now - lastPrompt) / 86400000 : 999;

          if (daysUsed >= 1 && opens >= 3 && daysSinceLast >= 30) {
            window.OmniStore.set(LAST_PROMPT_KEY, String(now));
            setTimeout(() => {
              try { window.OmniTaskNative.requestInAppReview(); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('10-holiday-bridge.js', _err); }
            }, 1200);
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('10-holiday-bridge.js', _err); }
      };

      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => { window.maybeRequestInAppReview(); }, 2500);
      });
    })();
