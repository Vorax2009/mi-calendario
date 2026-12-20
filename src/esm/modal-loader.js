/**
 * Cargador reutilizable de modales bajo demanda (ES Module - Paso 3).
 * Garantiza montaje único, deduplicación de llamadas concurrentes y manejo seguro de errores.
 */
export function createModalLoader(getDoc = () => (typeof document !== 'undefined' ? document : null), onError = null, getLoaders = null) {
  const inFlight = new Map();

  return async function ensureModal(modalId, loader, onMount) {
    if (!modalId || typeof modalId !== 'string') return null;
    const doc = typeof getDoc === 'function' ? getDoc() : getDoc;
    if (!doc) return null;

    const existing = doc.getElementById(modalId);
    if (existing) return existing;

    if (inFlight.has(modalId)) {
      return inFlight.get(modalId);
    }

    const promise = (async () => {
      try {
        const loaders = typeof getLoaders === 'function' ? getLoaders() : getLoaders;
        const resolvedLoader = typeof loader === 'function'
          ? loader
          : (loaders && typeof loaders[modalId] === 'function' ? loaders[modalId] : null);
        if (typeof resolvedLoader !== 'function') return null;
        const html = await resolvedLoader();
        if (!html || typeof html !== 'string') return null;

        let el = doc.getElementById(modalId);
        if (!el && doc.body && typeof doc.body.insertAdjacentHTML === 'function') {
          doc.body.insertAdjacentHTML('beforeend', html);
          el = doc.getElementById(modalId);
        }
        if (el && typeof onMount === 'function') {
          await onMount(el);
        }
        return el || null;
      } catch (err) {
        if (typeof onError === 'function') {
          onError('otEnsureModal:' + modalId, err);
        }
        return null;
      } finally {
        inFlight.delete(modalId);
      }
    })();

    inFlight.set(modalId, promise);
    return promise;
  };
}
