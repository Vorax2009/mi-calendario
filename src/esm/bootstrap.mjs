/**
 * Puente de arranque ES Modules (Paso 1 de unificación).
 * Enlaza los exports de src/esm/index.mjs en window.* antes de los scripts clásicos
 * para convivir sin cortes y habilitar el empaquetado con Vite.
 */
import { attachLegacyGlobals } from './index.mjs';

if (typeof window !== 'undefined') {
  attachLegacyGlobals(window);
  window.__otEsmBootstrapped = true;
}
