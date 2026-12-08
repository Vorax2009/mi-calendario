(function () {
      const FIRST_OPEN_KEY = 'omnitask_review_first_open_v1';
      const OPEN_COUNT_KEY = 'omnitask_review_opens_v1';
      const LAST_PROMPT_KEY = 'omnitask_review_last_prompt_v1';

      window.testInAppReviewNow = function () {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.requestInAppReview === 'function') {
          try { window.OmniTaskNative.requestInAppReview(); } catch (_) {}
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
        } catch (_) {}
        window.open('https://play.google.com/store/apps/details?id=cl.vorax2009.micalendario', '_blank', 'noopener');
      };

      window.maybeRequestInAppReview = function () {
        try {
          const now = Date.now();
          let first = parseInt(localStorage.getItem(FIRST_OPEN_KEY) || '', 10);
          if (!Number.isFinite(first)) {
            first = now;
            localStorage.setItem(FIRST_OPEN_KEY, String(now));
          }
          const opens = (parseInt(localStorage.getItem(OPEN_COUNT_KEY) || '0', 10) || 0) + 1;
          localStorage.setItem(OPEN_COUNT_KEY, String(opens));
        } catch (_) {}
      };

      window.triggerInAppReviewAfterWin = function () {
        try {
          if (!(window.OmniTaskNative && typeof window.OmniTaskNative.requestInAppReview === 'function')) return;
          const now = Date.now();
          const first = parseInt(localStorage.getItem(FIRST_OPEN_KEY) || '', 10) || now;
          const opens = parseInt(localStorage.getItem(OPEN_COUNT_KEY) || '0', 10) || 0;
          const daysUsed = (now - first) / 86400000;
          const lastPrompt = parseInt(localStorage.getItem(LAST_PROMPT_KEY) || '0', 10) || 0;
          const daysSinceLast = lastPrompt ? (now - lastPrompt) / 86400000 : 999;

          if (daysUsed >= 1 && opens >= 3 && daysSinceLast >= 30) {
            localStorage.setItem(LAST_PROMPT_KEY, String(now));
            setTimeout(() => {
              try { window.OmniTaskNative.requestInAppReview(); } catch (_) {}
            }, 1200);
          }
        } catch (_) {}
      };

      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => { window.maybeRequestInAppReview(); }, 2500);
      });
    })();
