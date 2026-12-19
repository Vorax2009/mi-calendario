// Splash de arranque + utilidades globales compartidas (extraídas de 01-app-core.js)
(function () {
  window._hideOmniTaskSplash = function () {
    var s = document.getElementById('ot-boot-splash');
    if (!s || s.dataset.hiding) return;
    s.dataset.hiding = '1';
    s.style.opacity = '0';
    s.style.pointerEvents = 'none';
    setTimeout(function () {
      if (s && s.parentNode) s.parentNode.removeChild(s);
    }, 200);
  };
  setTimeout(window._hideOmniTaskSplash, 4000);
})();

function escapeHtml(str) {
  if (str == null || str === false) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
window.escapeHtml = escapeHtml;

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
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateAndroidSafePads);
      } else {
        updateAndroidSafePads();
      }
      window.addEventListener('resize', updateAndroidSafePads);
    })();
