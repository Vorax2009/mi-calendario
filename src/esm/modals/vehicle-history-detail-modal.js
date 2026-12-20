export const MODAL_ID = 'vehicle-history-detail-modal';
export const html = `
  <div id="vehicle-history-detail-modal" class="fixed inset-0 z-[95] bg-slate-950/85 hidden items-center justify-center p-4" data-backdrop-close="closeVehicleHistoryDetailModal">
    <section class="w-full max-w-sm rounded-2xl border border-sky-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-2.5">
        <h3 id="veh-hdet-title" class="font-extrabold text-sm text-sky-300 flex items-center gap-2"><span>✅</span> Detalle del trámite</h3>
        <button type="button" data-action="closeVehicleHistoryDetailModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white rounded-lg"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div id="veh-hdet-body" class="space-y-2 text-xs"></div>
      <div class="flex gap-2 pt-2 border-t border-slate-700/60">
        <button type="button" id="veh-hdet-undo-btn" class="flex-1 py-2.5 bg-rose-950/70 hover:bg-rose-900/80 text-rose-300 border border-rose-500/40 rounded-xl text-xs font-bold active:scale-95 transition-all">↩ Deshacer</button>
        <button type="button" data-action="closeVehicleHistoryDetailModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold active:scale-95 transition-all">Cerrar</button>
      </div>
    </section>
  </div>
`;
