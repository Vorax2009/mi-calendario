// Capa de persistencia asíncrona en IndexedDB (espejo automático para historiales pesados)
(function () {
  const DB_NAME = 'omnitask_idb_v1';
  const STORE_NAME = 'kv';
  const HEAVY_KEYS = [
    'cal_day_data_v1',
    'cal_baby_tracker_v1',
    'cal_fitness_v1',
    'cal_meds_v1',
    'cal_vehicles_v1',
    'cal_bills_v1',
    'cal_pets_v1'
  ];

  let _dbPromise = null;

  function openDB() {
    if (_dbPromise) return _dbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    _dbPromise = new Promise(function (resolve) {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function (e) {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = function (e) { resolve(e.target.result); };
        req.onerror = function (e) {
          if (typeof window.reportAppError === 'function') window.reportAppError('idb:open', e.target && e.target.error);
          resolve(null);
        };
      } catch (err) {
        if (typeof window.reportAppError === 'function') window.reportAppError('idb:open', err);
        resolve(null);
      }
    });
    return _dbPromise;
  }

  function idbGet(key) {
    return openDB().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(key);
          req.onsuccess = function () { resolve(req.result !== undefined ? req.result : null); };
          req.onerror = function () { resolve(null); };
        } catch (err) {
          if (typeof window.reportAppError === 'function') window.reportAppError('idb:get', err);
          resolve(null);
        }
      });
    });
  }

  function idbSet(key, value) {
    return openDB().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(value, key);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function (e) {
            if (typeof window.reportAppError === 'function') window.reportAppError('idb:set', e.target && e.target.error);
            resolve(false);
          };
        } catch (err) {
          if (typeof window.reportAppError === 'function') window.reportAppError('idb:set', err);
          resolve(false);
        }
      });
    });
  }

  function mirrorHeavyKeysToIDB() {
    if (typeof localStorage === 'undefined') return;
    HEAVY_KEYS.forEach(function (k) {
      try {
        const val = window.OmniStore.get(k);
        if (val !== null) idbSet(k, val);
      } catch (err) {
        if (typeof window.reportAppError === 'function') window.reportAppError('idb:mirror', err);
      }
    });
  }

  function restoreMissingKeys() {
    if (typeof localStorage === 'undefined') return Promise.resolve(0);
    return Promise.all(HEAVY_KEYS.map(function (k) {
      if (window.OmniStore.get(k) !== null) return false;
      return idbGet(k).then(function (val) {
        if (val !== null) {
          try { window.OmniStore.set(k, val); return true; } catch (_err) { if (typeof window.reportAppError === 'function') window.reportAppError('idb:restore', _err); }
        }
        return false;
      });
    })).then(function (res) {
      return res.filter(Boolean).length;
    });
  }

  function getStats() {
    let lsBytes = 0;
    if (typeof localStorage !== 'undefined') {
      HEAVY_KEYS.forEach(function (k) {
        const v = window.OmniStore.get(k);
        if (v) lsBytes += v.length * 2;
      });
    }
    return { heavyKeys: HEAVY_KEYS.length, approxBytes: lsBytes };
  }

  window.OmniIDB = {
    HEAVY_KEYS: HEAVY_KEYS.slice(),
    get: idbGet,
    set: idbSet,
    mirrorNow: mirrorHeavyKeysToIDB,
    restoreMissingKeys: restoreMissingKeys,
    getStats: getStats
  };

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('load', function () {
      const schedule = window.requestIdleCallback || function (cb) { return setTimeout(cb, 1500); };
      restoreMissingKeys().then(function () { schedule(mirrorHeavyKeysToIDB); });
    });
  }
})();
