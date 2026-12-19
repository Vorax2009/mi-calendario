/**
 * Punto de entrada ES Modules para la migración gradual de OmniTask (Fases 1, 2 y 3).
 * Exporta helpers puros y diccionarios i18n, y los enlaza en window.* para
 * convivencia sin cortes con los scripts clásicos actuales durante la transición a Vite.
 */
import {
  isValidSyncId,
  mergeByIdWithTimestamp,
  genOneTimeInviteCode
} from './sync-hub-helpers.mjs';
import { createOmniStore } from './storage.mjs';
import { calculateMoonSign, initBtGrowthChart } from './baby-helpers.mjs';
import { PHRASES, PLACEHOLDERS } from './i18n-data.mjs';
import { createModalLoader } from './modal-loader.mjs';

export {
  isValidSyncId,
  mergeByIdWithTimestamp,
  genOneTimeInviteCode,
  createOmniStore,
  calculateMoonSign,
  initBtGrowthChart,
  PHRASES,
  PLACEHOLDERS,
  createModalLoader
};

export function attachLegacyGlobals(target = globalThis) {
  if (!target) return;
  target._otSyncHubHelpers = {
    ...(target._otSyncHubHelpers || {}),
    isValidSyncId,
    mergeByIdWithTimestamp,
    genOneTimeInviteCode
  };
  target._otBtHelpers = {
    ...(target._otBtHelpers || {}),
    calculateMoonSign,
    initBtGrowthChart
  };
  if (!target.OMNITASK_I18N_DATA) {
    target.OMNITASK_I18N_DATA = { PHRASES, PLACEHOLDERS };
  }
  if (!target.OmniStore && target.localStorage) {
    target.OmniStore = createOmniStore(
      target.localStorage,
      (scope, err) => {
        if (typeof target.reportAppError === 'function') target.reportAppError(scope, err);
      }
    );
  }
  if (!target.otEnsureModal) {
    target.otEnsureModal = createModalLoader(
      () => target.document,
      (scope, err) => {
        if (typeof target.reportAppError === 'function') target.reportAppError(scope, err);
      }
    );
  }
  if (!target.otModalLoaders) {
    target.otModalLoaders = {
      'pdf-export-modal': () => import('./modals/pdf-export.mjs').then((m) => m.html),
      'shift-cycle-modal': () => import('./modals/shift-cycle.mjs').then((m) => m.html),
      'privacy-medical-modal': () => import('./modals/privacy-medical.mjs').then((m) => m.html)
    };
  }
}
