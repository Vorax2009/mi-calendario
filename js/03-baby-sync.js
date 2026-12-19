(function () {
      const MODALS = {
        'year-picker-modal': { label: 'Seleccionar año', close: () => window.closeYearPicker && window.closeYearPicker() },
        'birthday-detail-modal': { label: 'Detalle de cumpleaños', close: () => window.closeBirthdayDetails && window.closeBirthdayDetails() },
        'shiftsCloudSyncModal': { label: 'Sincronización de turnos', close: () => window.closeShiftsCloudSyncModal && window.closeShiftsCloudSyncModal() },
        'vehicle-form-modal': { label: 'Vehículo', close: () => window.closeVehicleModal && window.closeVehicleModal() },
        'vehicle-complete-modal': { label: 'Marcar trámite realizado', close: () => window.closeVehicleCompleteModal && window.closeVehicleCompleteModal() },
        'vehicle-history-detail-modal': { label: 'Detalle de trámite', close: () => window.closeVehicleHistoryDetailModal && window.closeVehicleHistoryDetailModal() },
        'day-detail-modal': { label: 'Detalle del día', close: () => window.closeDayDetailModal && window.closeDayDetailModal() },
        'healthRegistrationChooser': { label: 'Registrar en salud', close: () => window.closeHealthRegistrationChooser && window.closeHealthRegistrationChooser() },
        'healthControlModal': { label: 'Control de salud', close: () => window.closeHealthControlForm && window.closeHealthControlForm() },
        'medModal': { label: 'Medicamento', close: () => window.closeMedModal && window.closeMedModal() },
        'delete-confirm-modal': { label: 'Confirmar eliminación', close: () => window.closeDeleteConfirmModal && window.closeDeleteConfirmModal() },
        'settings-modal': { label: 'Ajustes y respaldos', close: () => window.closeSettingsModal && window.closeSettingsModal() },
        'privacy-medical-modal': { label: 'Política de privacidad y aviso médico', close: () => window.closePrivacyPolicyModal && window.closePrivacyPolicyModal() },
        'holidays-modal': { label: 'Feriados del calendario', close: () => window.closeHolidaysModal && window.closeHolidaysModal() },
        'share-modal': { label: 'Compartir datos', close: () => window.closeShareModal && window.closeShareModal() },
        'pdf-export-modal': { label: 'Descargar PDF', close: () => window.closePdfExportModal && window.closePdfExportModal() },
        'google-cal-export-modal': { label: 'Exportar a Google Calendar', close: () => window.closeGoogleCalExportModal && window.closeGoogleCalExportModal() },
        'import-choice-modal': { label: 'Importar respaldo', close: () => window.closeImportChoiceModal && window.closeImportChoiceModal() },
        'babyRegistrationChooser': { label: 'Registrar en bebé', close: () => window.closeBabyRegistrationChooser && window.closeBabyRegistrationChooser() },
        'babyOthersChooser': { label: 'Otros registros del bebé', close: () => window.closeBabyOthersChooser && window.closeBabyOthersChooser() },
        'babyControlModal': { label: 'Control médico del bebé', close: () => window.closeBabyControlModal && window.closeBabyControlModal() },
        'babyMedModal': { label: 'Medicamento del bebé', close: () => window.closeBabyMedModal && window.closeBabyMedModal() },
        'babyFeedingModal': { label: 'Alimentación del bebé', close: () => window.closeBabyFeedingModal && window.closeBabyFeedingModal() },
        'babyDiaperModal': { label: 'Cambio de pañal del bebé', close: () => window.closeBabyDiaperModal && window.closeBabyDiaperModal() },
        'babyVaccineQuickModal': { label: 'Vacuna del bebé', close: () => window.closeBabyVaccineQuickModal && window.closeBabyVaccineQuickModal() },
        'babyGrowthQuickModal': { label: 'Medición de crecimiento', close: () => window.closeBabyGrowthQuickModal && window.closeBabyGrowthQuickModal() },
        'babyMilestoneQuickModal': { label: 'Hito del desarrollo', close: () => window.closeBabyMilestoneQuickModal && window.closeBabyMilestoneQuickModal() },
        'babySleepQuickModal': { label: 'Sueño del bebé', close: () => window.closeBabySleepQuickModal && window.closeBabySleepQuickModal() },
        'babyMilkPickupModal': { label: 'Retiro de leche', close: () => window.closeBabyMilkPickupModal && window.closeBabyMilkPickupModal() },
        'babyFormulaCanModal': { label: 'Contador de tarro de leche', close: () => window.closeBabyFormulaCanModal && window.closeBabyFormulaCanModal() },
        'babyDiaperPurchaseModal': { label: 'Stock de pañales', close: () => window.closeBabyDiaperPurchaseModal && window.closeBabyDiaperPurchaseModal() },
        'babyCloudSyncModal': { label: 'Sincronización familiar del bebé', close: () => window.closeBabyCloudSyncModal && window.closeBabyCloudSyncModal() },
        'btLiveSleepScreenModal': { label: 'Cronómetro de sueño en vivo', close: () => window.closeBtLiveSleepScreen && window.closeBtLiveSleepScreen() },
        'shift-cycle-modal': { label: 'Generador de ciclo rotativo', close: () => window.closeShiftCycleModal && window.closeShiftCycleModal() },
        'premiumPaywallModal': { label: 'Función Premium', close: () => window.closePremiumPaywall && window.closePremiumPaywall() },
        'welcome-onboarding-modal': { label: 'Bienvenida', close: () => window.closeWelcomeOnboarding && window.closeWelcomeOnboarding() },
        'generic-confirm-modal': { label: 'Confirmar acción', close: () => window.closeGenericConfirm && window.closeGenericConfirm(false) }
      };
      const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
      const openers = new Map();

      function isVisible(el) {
        return !!el && !el.classList.contains('hidden') && getComputedStyle(el).display !== 'none';
      }
      function focusables(modal) {
        return Array.from(modal.querySelectorAll(FOCUSABLE)).filter(el => el.offsetParent !== null || el === document.activeElement);
      }
      function topModal() {
        let top = null, topZ = -Infinity;
        Object.keys(MODALS).forEach(id => {
          const el = document.getElementById(id);
          if (!isVisible(el)) return;
          const z = parseInt(getComputedStyle(el).zIndex, 10) || 0;
          if (z >= topZ) { top = el; topZ = z; }
        });
        return top;
      }

      function setupModal(id) {
        const modal = document.getElementById(id);
        if (!modal) return;
        modal.setAttribute('role', id === 'delete-confirm-modal' || id === 'generic-confirm-modal' ? 'alertdialog' : 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-label', MODALS[id].label);
        if (!modal.hasAttribute('tabindex')) modal.setAttribute('tabindex', '-1');
        let wasVisible = isVisible(modal);
        new MutationObserver(() => {
          const nowVisible = isVisible(modal);
          if (nowVisible && !wasVisible) {
            openers.set(id, document.activeElement);
            requestAnimationFrame(() => {
              const items = focusables(modal);
              (items[0] || modal).focus({ preventScroll: true });
            });
          } else if (!nowVisible && wasVisible) {
            const opener = openers.get(id);
            openers.delete(id);
            if (opener && document.contains(opener) && typeof opener.focus === 'function') {
              requestAnimationFrame(() => opener.focus({ preventScroll: true }));
            }
          }
          wasVisible = nowVisible;
        }).observe(modal, { attributes: true, attributeFilter: ['class', 'style'] });
      }

      document.addEventListener('keydown', function (event) {
        const modal = topModal();
        if (!modal) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          MODALS[modal.id].close(modal);
          return;
        }
        if (event.key !== 'Tab') return;
        const items = focusables(modal);
        if (!items.length) { event.preventDefault(); modal.focus(); return; }
        const first = items[0], last = items[items.length - 1];
        const active = document.activeElement;
        if (!modal.contains(active)) { event.preventDefault(); first.focus(); }
        else if (event.shiftKey && (active === first || active === modal)) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
      });

      // Etiquetas accesibles para botones que solo tienen un ícono.
      const ICON_LABELS = {
        'fa-xmark': 'Cerrar', 'fa-pen': 'Editar', 'fa-pen-to-square': 'Editar', 'fa-trash-can': 'Eliminar',
        'fa-plus': 'Agregar', 'fa-chevron-left': 'Anterior', 'fa-chevron-right': 'Siguiente', 'fa-arrow-left': 'Volver',
        'fa-gear': 'Ajustes', 'fa-bell': 'Notificaciones', 'fa-bell-slash': 'Notificaciones', 'fa-copy': 'Copiar',
        'fa-download': 'Descargar', 'fa-upload': 'Subir', 'fa-calendar-plus': 'Agregar al calendario', 'fa-paste': 'Pegar'
      };
      function labelIconButtons(root) {
        (root || document).querySelectorAll('i[class*="fa-"]').forEach(icon => icon.setAttribute('aria-hidden', 'true'));
        (root || document).querySelectorAll('button, [role="button"]').forEach(btn => {
          if (btn.hasAttribute('aria-label') || btn.hasAttribute('aria-labelledby')) return;
          if (btn.textContent.trim()) return;
          const title = btn.getAttribute('title');
          if (title) { btn.setAttribute('aria-label', title); return; }
          const icon = btn.querySelector('i[class*="fa-"]');
          if (!icon) return;
          const key = Array.from(icon.classList).find(c => ICON_LABELS[c]);
          if (key) btn.setAttribute('aria-label', ICON_LABELS[key]);
        });
      }
      let labelScheduled = false;
      function scheduleLabeling() {
        if (labelScheduled) return;
        labelScheduled = true;
        requestAnimationFrame(() => { labelScheduled = false; labelIconButtons(); });
      }

      // Soporte nativo y web para botón/gesto "Atrás" en Android APK (cierra cualquier modal abierto antes de volver al calendario)
      window.handleOmniTaskBackButton = function () {
        try {
          const overlayChecks = [
            ['premiumPaywallModal', 'closePremiumPaywallModal'],
            ['premium-paywall-modal', 'closePremiumPaywallModal'],
            ['btLiveSleepScreenModal', 'closeBtLiveSleepScreen'],
            ['ot-weekly-summary-modal', 'closeWeeklySummaryModal'],
            ['ot-sync-center-modal', 'closeOmniTaskSyncCenter'],
            ['fitness-profile-modal', 'closeFitnessProfileModal'],
            ['bills-profile-modal', 'closeBillProfileModal'],
            ['turns-profile-modal', 'closeShiftProfileModal'],
            ['baby-profile-modal', 'closeBabyProfileModal'],
            ['health-patient-modal', 'closePatientProfileModal'],
            ['vehicle-history-detail-modal', 'closeVehicleHistoryModal'],
            ['vehicle-complete-modal', 'closeVehicleCompleteModal'],
            ['veh-owner-profile-modal', 'closeVehOwnerProfileModal'],
            ['vehicle-form-modal', 'closeVehicleModal'],
            ['pet-event-modal', 'closePetEventModal'],
            ['pet-profile-modal', 'closePetProfileModal'],
            ['bill-modal', 'closeBillModal'],
            ['welcome-onboarding-modal', 'closeWelcomeOnboarding']
          ];
          for (const [mid, closeFn] of overlayChecks) {
            const mel = document.getElementById(mid);
            if (mel && !mel.classList.contains('hidden')) {
              if (closeFn && typeof window[closeFn] === 'function') {
                window[closeFn]();
              } else {
                mel.classList.add('hidden');
                mel.classList.remove('flex');
              }
              return true;
            }
          }
          const modal = topModal();
          if (modal && MODALS[modal.id]) {
            MODALS[modal.id].close(modal);
            return true;
          }
          if (typeof activeView !== 'undefined' && activeView !== 'month') {
            if (typeof switchView === 'function') switchView('month');
            return true;
          }
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('03-baby-sync.js', e); }
        return false;
      };

      function setupAndroidBackButton() {
        try {
          if (window.history && typeof window.history.pushState === 'function') {
            window.history.pushState({ appRoot: true }, '');
            window.addEventListener('popstate', function () {
              const bpFinModal = document.getElementById('bills-profile-modal');
              if (bpFinModal && !bpFinModal.classList.contains('hidden')) {
                if (typeof window.closeBillProfileModal === 'function') window.closeBillProfileModal();
                try { window.history.pushState({ appRoot: true }, ''); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('03-baby-sync.js', e); }
                return;
              }
              const spModal = document.getElementById('turns-profile-modal');
              if (spModal && !spModal.classList.contains('hidden')) {
                if (typeof window.closeShiftProfileModal === 'function') window.closeShiftProfileModal();
                try { window.history.pushState({ appRoot: true }, ''); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('03-baby-sync.js', e); }
                return;
              }
              const scModal = document.getElementById('ot-sync-center-modal');
              if (scModal && !scModal.classList.contains('hidden')) {
                if (typeof window.closeOmniTaskSyncCenter === 'function') window.closeOmniTaskSyncCenter();
                try { window.history.pushState({ appRoot: true }, ''); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('03-baby-sync.js', e); }
                return;
              }
              const bpModal = document.getElementById('baby-profile-modal');
              if (bpModal && !bpModal.classList.contains('hidden')) {
                if (typeof window.closeBabyProfileModal === 'function') window.closeBabyProfileModal();
                try { window.history.pushState({ appRoot: true }, ''); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('03-baby-sync.js', e); }
                return;
              }
              const patModal = document.getElementById('health-patient-modal');
              if (patModal && !patModal.classList.contains('hidden')) {
                if (typeof window.closePatientProfileModal === 'function') window.closePatientProfileModal();
                try { window.history.pushState({ appRoot: true }, ''); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('03-baby-sync.js', e); }
                return;
              }
              const wsModal = document.getElementById('ot-weekly-summary-modal');
              if (wsModal && !wsModal.classList.contains('hidden')) {
                if (typeof window.closeWeeklySummaryModal === 'function') window.closeWeeklySummaryModal();
                try { window.history.pushState({ appRoot: true }, ''); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('03-baby-sync.js', e); }
                return;
              }
              if (window.handleOmniTaskBackButton()) {
                try { window.history.pushState({ appRoot: true }, ''); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('03-baby-sync.js', e); }
              }
            });
          }
        } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('03-baby-sync.js', e); }
      }

      function init() {
        Object.keys(MODALS).forEach(setupModal);
        labelIconButtons();
        setupAndroidBackButton();
        new MutationObserver(scheduleLabeling).observe(document.body, { childList: true, subtree: true });
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
      else init();
    })();
