(function () {
      const scrollActiveInputIntoView = (el) => {
        if (!el || !el.matches || !el.matches('input, textarea, select')) return;
        const dlg = el.closest('.ot-v117-modal-bg, [role="dialog"], [id$="Modal"], [id$="-modal"]');
        if (dlg) {
          dlg.style.overflowY = 'auto';
          if (window.visualViewport && dlg.classList.contains('ot-v117-modal-bg')) {
            const kbH = Math.max(0, window.innerHeight - window.visualViewport.height);
            dlg.style.paddingBottom = kbH > 60 ? (kbH + 16) + 'px' : '';
          }
        }
        try { el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' }); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('17-native-motion.js', _err); }
      };
      document.addEventListener('focusin', function (e) {
        const t = e.target;
        if (!t || !t.matches('input, textarea, select')) return;
        setTimeout(() => scrollActiveInputIntoView(t), 260);
        setTimeout(() => scrollActiveInputIntoView(t), 520);
      });
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', () => {
          const act = document.activeElement;
          if (act && act.matches && act.matches('input, textarea, select')) {
            setTimeout(() => scrollActiveInputIntoView(act), 60);
          }
        });
      }
      document.addEventListener('focusout', function (e) {
        const dlg = e.target && e.target.closest && e.target.closest('.ot-v117-modal-bg');
        if (dlg) setTimeout(() => {
          if (!dlg.contains(document.activeElement)) dlg.style.paddingBottom = '';
        }, 180);
      });
    })();
