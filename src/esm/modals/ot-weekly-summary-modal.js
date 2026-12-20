export const MODAL_ID = 'ot-weekly-summary-modal';
export const html = `
  <div id="ot-weekly-summary-modal" class="ot-v117-modal-bg hidden" data-backdrop-close="closeWeeklySummaryModal">
    <div role="dialog" aria-modal="true" aria-label="Resumen semanal" class="ot-v117-card p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <span class="text-sm font-black text-indigo-300 flex items-center gap-2">
          <i class="fa-solid fa-calendar-week"></i> Tu semana en OmniTask
        </span>
        <button type="button" data-action="closeWeeklySummaryModal" class="text-slate-400 hover:text-white px-2 py-0.5 text-sm font-bold" aria-label="Cerrar">✕</button>
      </div>
      <div id="ot-weekly-summary-body" class="space-y-2 overflow-y-auto" style="max-height: 58dvh; padding-right: 2px;"></div>
      <div class="pt-1">
        <button type="button" data-action="closeWeeklySummaryModal" class="ot-weekly-primary-btn">Entendido</button>
      </div>
    </div>
  </div>
`;
