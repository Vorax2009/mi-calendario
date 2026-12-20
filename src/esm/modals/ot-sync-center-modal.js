export const MODAL_ID = 'ot-sync-center-modal';
export const html = `
  <div id="ot-sync-center-modal" class="ot-v117-modal-bg hidden" data-backdrop-close="closeOmniTaskSyncCenter">
    <div role="dialog" aria-modal="true" aria-label="Centro de Sincronización" class="ot-v117-card overflow-hidden">
      <div class="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-700/70 shrink-0">
        <div id="ot-sc-header-title" class="text-sm font-black text-emerald-300 flex items-center gap-2 min-w-0">☁️ Mis Salas</div>
        <button type="button" data-action="closeOmniTaskSyncCenter" class="text-slate-400 hover:text-white px-2 py-0.5 text-sm font-bold" aria-label="Cerrar">✕</button>
      </div>
      <div class="px-4 pt-2.5 pb-1 border-b border-slate-800/80 grid grid-cols-2 gap-1.5 shrink-0">
        <button id="ot-sc-tab-rooms" type="button" data-action="switchSyncCenterTab" data-arg="rooms" class="py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white shadow cursor-pointer">☁️ Mis Salas</button>
        <button id="ot-sc-tab-activity" type="button" data-action="switchSyncCenterTab" data-arg="activity" class="relative py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700 cursor-pointer">
          <span>📋 Actividad</span>
          <span id="ot-sc-tab-act-badge" class="hidden ml-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-black">0</span>
        </button>
      </div>
      <div id="ot-sc-body" class="p-4 space-y-3 overflow-y-auto" style="max-height: 70dvh;"></div>
      <div id="ot-sc-activity-body" class="hidden p-4 space-y-3 overflow-y-auto" style="max-height: 70dvh;"></div>
    </div>
  </div>
`;
