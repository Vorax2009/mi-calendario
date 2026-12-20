export const MODAL_ID = 'birthday-detail-modal';
export const html = `
  <div id="birthday-detail-modal" class="fixed inset-0 bg-slate-950/80 hidden items-center justify-center p-3 z-[60]" data-backdrop-close="closeBirthdayDetails">
    <section class="bg-gradient-to-br from-[#1e293b] to-[#172033] text-slate-100 rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-600/70">
  <header class="flex items-center justify-between gap-3 border-b border-slate-700/70 pb-4 mb-4">
    <div class="min-w-0">
      <div class="flex items-center gap-2">
        <span class="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center">
          <i id="birthday-detail-icon" class="fa-solid fa-cake-candles"></i>
        </span>
        <div class="min-w-0">
          <h2 id="birthday-detail-title" class="font-extrabold text-base text-amber-300 truncate">Detalle del cumpleaños</h2>
          <p id="birthday-detail-birthdate" class="text-xs text-slate-400 mt-0.5"></p>
          <p id="birthday-detail-birthtime" class="hidden text-xs text-slate-400 mt-0.5"></p>
        </div>
      </div>
    </div>
    <button type="button" data-action="closeBirthdayDetails" aria-label="Cerrar detalle" class="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg">
      <i class="fa-solid fa-xmark"></i>
    </button>
  </header>
  <h3 class="text-[11px] font-black uppercase tracking-wider text-slate-300 mb-2.5">Tiempo transcurrido</h3>
  <div id="birthday-detail-counters" class="space-y-2.5"></div>
  <button type="button" data-action="closeBirthdayDetails" class="w-full mt-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-colors">
    Cerrar
  </button>
    </section>
  </div>
`;
