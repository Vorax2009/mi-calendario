/**
 * HTML diferido para #vehicle-complete-modal (extraído de index.html en v378).
 */
export const html = `  <div id="vehicle-complete-modal" class="fixed inset-0 z-[95] bg-slate-950/85 hidden items-center justify-center p-4" data-backdrop-close="closeVehicleCompleteModal">
    <section class="w-full max-w-sm rounded-2xl border border-emerald-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-2.5">
        <h3 class="font-extrabold text-sm text-emerald-300 flex items-center gap-2"><span>✅</span> Marcar como realizado</h3>
        <button type="button" data-action="closeVehicleCompleteModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white rounded-lg"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <p id="veh-comp-desc" class="text-xs text-slate-300 leading-relaxed"></p>
      <form id="vehicleCompleteForm" data-submit="confirmVehicleCompleteModal" data-pass="event" class="space-y-2.5">
        <input type="hidden" id="veh-comp-id">
        <input type="hidden" id="veh-comp-field">
        <div>
          <label for="veh-comp-date" class="block text-[11px] font-semibold text-slate-300 mb-1">Fecha de realización</label>
          <input type="date" id="veh-comp-date" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-400">
        </div>
        <div>
          <label for="veh-comp-city" class="block text-[11px] font-semibold text-slate-300 mb-1">Ciudad <span class="text-slate-500 font-normal">(opcional)</span></label>
          <input type="text" id="veh-comp-city" placeholder="Ej. Puerto Montt, Osorno, Santiago..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
        </div>
        <div>
          <label for="veh-comp-cost" class="block text-[11px] font-semibold text-slate-300 mb-1">Costo ($) <span class="text-slate-500 font-normal">(opcional)</span></label>
          <input type="number" id="veh-comp-cost" min="0" step="100" placeholder="Ej. 25000" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-400">
        </div>
        <div class="flex gap-2 pt-2">
          <button type="button" data-action="closeVehicleCompleteModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold">Cancelar</button>
          <button type="submit" class="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg">Sí, realizado</button>
        </div>
      </form>
    </section>
  </div>`;
