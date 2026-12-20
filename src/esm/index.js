/**
 * Punto de entrada ES Modules para la migración gradual de OmniTask (Fases 1, 2 y 3).
 * Exporta helpers puros y diccionarios i18n, y los enlaza en window.* para
 * convivencia sin cortes con los scripts clásicos actuales durante la transición a Vite.
 */
import {
  isValidSyncId,
  mergeByIdWithTimestamp,
  genOneTimeInviteCode
} from './sync-hub-helpers.js';
import { createOmniStore } from './storage.js';
import { calculateMoonSign, initBtGrowthChart } from './baby-helpers.js';
import { PHRASES, PLACEHOLDERS, loadLanguagePack } from './i18n-data.js';
import { createModalLoader } from './modal-loader.js';

export {
  isValidSyncId,
  mergeByIdWithTimestamp,
  genOneTimeInviteCode,
  createOmniStore,
  calculateMoonSign,
  initBtGrowthChart,
  PHRASES,
  PLACEHOLDERS,
  loadLanguagePack,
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
  if (!target.otLoadLanguagePack) {
    target.otLoadLanguagePack = loadLanguagePack;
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
      },
      () => target.otModalLoaders
    );
  }
  if (!target.otModalLoaders) {
    target.otModalLoaders = {
      'pdf-export-modal': () => import('./modals/pdf-export.js').then((m) => m.html),
      'shift-cycle-modal': () => import('./modals/shift-cycle.js').then((m) => m.html),
      'privacy-medical-modal': () => import('./modals/privacy-medical.js').then((m) => m.html),
      'google-cal-export-modal': () => import('./modals/google-cal-export.js').then((m) => m.html),
      'holidays-modal': () => import('./modals/holidays.js').then((m) => m.html),
      'shiftsCloudSyncModal': () => import('./modals/shifts-cloud-sync.js').then((m) => m.html),
      'share-modal': () => import('./modals/share.js').then((m) => m.html),
      'vehicle-form-modal': () => import('./modals/vehicle-form.js').then((m) => m.html),
      'bill-modal': () => import('./modals/bill.js').then((m) => m.html),
      'pet-event-modal': () => import('./modals/pet-event.js').then((m) => m.html),
      'health-patient-modal': () => import('./modals/health-patient.js').then((m) => m.html),
      'welcome-onboarding-modal': () => import('./modals/welcome-onboarding.js').then((m) => m.html),
      'veh-owner-profile-modal': () => import('./modals/veh-owner-profile.js').then((m) => m.html),
      'vehicle-complete-modal': () => import('./modals/vehicle-complete.js').then((m) => m.html),
      'pet-profile-modal': () => import('./modals/pet-profile.js').then((m) => m.html),
      'turns-profile-modal': () => import('./modals/turns-profile.js').then((m) => m.html),
      'bills-profile-modal': () => import('./modals/bills-profile.js').then((m) => m.html),
      'fitness-profile-modal': () => import('./modals/fitness-profile.js').then((m) => m.html),
      'year-picker-modal': () => import('./modals/year-picker-modal.js').then((m) => m.html),
      'birthday-detail-modal': () => import('./modals/birthday-detail-modal.js').then((m) => m.html),
      'day-detail-modal': () => import('./modals/day-detail-modal.js').then((m) => m.html),
      'babyControlModal': () => import('./modals/baby-control-modal.js').then((m) => m.html),
      'babyMedModal': () => import('./modals/baby-med-modal.js').then((m) => m.html),
      'babyFeedingModal': () => import('./modals/baby-feeding-modal.js').then((m) => m.html),
      'babyMilkPickupModal': () => import('./modals/baby-milk-pickup-modal.js').then((m) => m.html),
      'babyFormulaCanModal': () => import('./modals/baby-formula-can-modal.js').then((m) => m.html),
      'babyDiaperPurchaseModal': () => import('./modals/baby-diaper-purchase-modal.js').then((m) => m.html),
      'babyDiaperModal': () => import('./modals/baby-diaper-modal.js').then((m) => m.html),
      'babyVaccineQuickModal': () => import('./modals/baby-vaccine-quick-modal.js').then((m) => m.html),
      'babyGrowthQuickModal': () => import('./modals/baby-growth-quick-modal.js').then((m) => m.html),
      'babyMilestoneQuickModal': () => import('./modals/baby-milestone-quick-modal.js').then((m) => m.html),
      'babySleepQuickModal': () => import('./modals/baby-sleep-quick-modal.js').then((m) => m.html),
      'healthControlModal': () => import('./modals/health-control-modal.js').then((m) => m.html),
      'medModal': () => import('./modals/med-modal.js').then((m) => m.html),
      'delete-confirm-modal': () => import('./modals/delete-confirm-modal.js').then((m) => m.html),
      'import-choice-modal': () => import('./modals/import-choice-modal.js').then((m) => m.html),
      'settings-modal': () => import('./modals/settings-modal.js').then((m) => m.html),
      'babyCloudSyncModal': () => import('./modals/baby-cloud-sync-modal.js').then((m) => m.html),
      'premiumPaywallModal': () => import('./modals/premium-paywall-modal.js').then((m) => m.html),
      'btLiveSleepScreenModal': () => import('./modals/bt-live-sleep-screen-modal.js').then((m) => m.html),
      'generic-confirm-modal': () => import('./modals/generic-confirm-modal.js').then((m) => m.html),
      'vehicle-history-detail-modal': () => import('./modals/vehicle-history-detail-modal.js').then((m) => m.html),
      'ot-weekly-summary-modal': () => import('./modals/ot-weekly-summary-modal.js').then((m) => m.html),
      'baby-profile-modal': () => import('./modals/baby-profile-modal.js').then((m) => m.html),
      'ot-sync-center-modal': () => import('./modals/ot-sync-center-modal.js').then((m) => m.html)
    };
  }
}
