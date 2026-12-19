// Módulo v1.4.1: Analítica unificada, privacidad garantizada y salud técnica
(function () {
  let _lastScreen = '';
  let _lastScreenTs = 0;
  const _errorThrottle = Object.create(null);

  function sanitizeName(raw, maxLen) {
    const s = String(raw || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
    return (s || 'unknown').slice(0, maxLen || 40);
  }

  function sanitizeParams(params) {
    const out = {};
    if (!params || typeof params !== 'object') return out;
    const keys = Object.keys(params).slice(0, 10);
    for (let i = 0; i < keys.length; i++) {
      const k = sanitizeName(keys[i], 40);
      const v = params[keys[i]];
      if (v === null || v === undefined) continue;
      if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
      else if (typeof v === 'boolean') out[k] = v ? 1 : 0;
      else out[k] = String(v).slice(0, 100);
    }
    return out;
  }

  window.otTrackScreen = function (screenName) {
    const clean = sanitizeName(screenName, 40);
    const now = Date.now();
    if (clean === _lastScreen && (now - _lastScreenTs) < 1500) return;
    _lastScreen = clean;
    _lastScreenTs = now;
    try {
      if (window.OmniTaskNative) {
        if (typeof window.OmniTaskNative.logAnalyticsScreen === 'function') {
          window.OmniTaskNative.logAnalyticsScreen(clean);
        }
        if (typeof window.OmniTaskNative.logAnalyticsEvent === 'function') {
          window.OmniTaskNative.logAnalyticsEvent('omnitask_tab_view', clean);
        }
      }
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'screen_view', { screen_name: clean });
      }
    } catch (_err) {
      if (typeof window.reportAppError === 'function') window.reportAppError('32-analytics.js:screen', _err);
    }
  };

  window.otTrackEvent = function (eventName, params) {
    const name = sanitizeName(eventName, 40);
    const safe = sanitizeParams(params);
    try {
      if (window.OmniTaskNative) {
        if (typeof window.OmniTaskNative.logAnalyticsParams === 'function') {
          window.OmniTaskNative.logAnalyticsParams(name, JSON.stringify(safe));
        } else if (typeof window.OmniTaskNative.logAnalyticsEvent === 'function') {
          const firstKey = Object.keys(safe)[0];
          window.OmniTaskNative.logAnalyticsEvent(name, firstKey ? String(safe[firstKey]) : '1');
        }
      }
      if (typeof window.gtag === 'function') {
        window.gtag('event', name, safe);
      }
    } catch (_err) {
      if (typeof window.reportAppError === 'function') window.reportAppError('32-analytics.js:event', _err);
    }
  };

  window.otTrackError = function (context, errName) {
    const src = sanitizeName(context || 'app', 32);
    const now = Date.now();
    if (_errorThrottle[src] && (now - _errorThrottle[src]) < 60000) return;
    _errorThrottle[src] = now;
    window.otTrackEvent('app_error_caught', {
      source: src,
      err_type: sanitizeName(errName || 'error', 32)
    });
  };

  function sendSessionStart() {
    let syncActive = 0;
    try {
      const rooms = window.OmniStore.get('omnitask_sync_hub_rooms_v1');
      if (rooms && rooms !== '[]' && rooms.length > 4) syncActive = 1;
    } catch (_err) {
      if (typeof window.reportAppError === 'function') window.reportAppError('32-analytics.js:syncCheck', _err);
    }
    let isPro = 0;
    try {
      if (typeof window.isOmniTaskPro === 'function' && window.isOmniTaskPro()) isPro = 1;
      else if (window.OmniStore.get('omnitask_pro_unlocked_v1') === '1') isPro = 1;
    } catch (_err) {
      if (typeof window.reportAppError === 'function') window.reportAppError('32-analytics.js:proCheck', _err);
    }
    window.otTrackEvent('app_session_start', {
      platform: window.OmniTaskNative ? 'android_app' : 'pwa_web',
      app_version: '1.4.1',
      sync_active: syncActive,
      is_pro: isPro
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(sendSessionStart, 1200); });
  } else {
    setTimeout(sendSessionStart, 1200);
  }
})();
