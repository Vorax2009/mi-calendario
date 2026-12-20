/**
 * Fábrica de almacenamiento seguro OmniStore (ES Module).
 * Equivalente modular de window.OmniStore en js/01a-core-bootstrap.js.
 */

export function createOmniStore(backingStorage, onError) {
  const report = (scope, err) => {
    if (typeof onError === 'function') onError(scope, err);
  };
  return {
    get(key, fallback) {
      try {
        const v = backingStorage.getItem(key);
        return v === null ? (fallback !== undefined ? fallback : null) : v;
      } catch (err) {
        report('OmniStore.get', err);
        return fallback !== undefined ? fallback : null;
      }
    },
    set(key, val) {
      try {
        backingStorage.setItem(key, String(val));
        return true;
      } catch (err) {
        report('OmniStore.set', err);
        return false;
      }
    },
    getJSON(key, fallback) {
      try {
        const raw = backingStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (err) {
        report('OmniStore.getJSON', err);
        return fallback;
      }
    },
    setJSON(key, obj) {
      try {
        backingStorage.setItem(key, JSON.stringify(obj));
        return true;
      } catch (err) {
        report('OmniStore.setJSON', err);
        return false;
      }
    },
    remove(key) {
      try {
        backingStorage.removeItem(key);
        return true;
      } catch (err) {
        report('OmniStore.remove', err);
        return false;
      }
    }
  };
}
