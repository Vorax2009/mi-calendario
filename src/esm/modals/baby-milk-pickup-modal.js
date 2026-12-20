export const MODAL_ID = 'babyMilkPickupModal';
export const html = `
  <div id="babyMilkPickupModal" class="fixed inset-0 z-[80] bg-slate-950/80 hidden items-center justify-center p-4" data-backdrop-close="closeBabyMilkPickupModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-amber-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <h3 class="font-bold text-sm flex items-center gap-2 text-amber-300">
          <i class="fa-solid fa-box-open text-amber-400"></i>
          <span id="babyMilkPickupModalTitle">Registrar Retiro de Leche</span>
        </h3>
        <button type="button" data-action="closeBabyMilkPickupModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="babyMilkPickupModalForm" data-submit="saveBabyMilkPickupFromModal" data-pass="event" class="space-y-3">
        <input type="hidden" id="babyMilkPickupModalEditId" value="">
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Bebé</label>
          <input type="text" id="babyMilkPickupModalBabyName" readonly class="w-full bg-slate-900/80 text-sky-300 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none cursor-default" aria-label="Nombre del bebé">
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyMilkPickupModalDate" class="block text-[11px] font-semibold text-slate-300 mb-1">📅 Fecha de retiro</label>
            <input type="date" id="babyMilkPickupModalDate" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400 font-mono font-bold">
          </div>
          <div>
            <label for="babyMilkPickupModalNextDate" class="block text-[11px] font-semibold text-slate-300 mb-1">⏭️ Próximo retiro <span class="text-slate-500 font-normal">(Opc.)</span></label>
            <input type="date" id="babyMilkPickupModalNextDate" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400 font-mono font-bold">
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyMilkPickupModalCans" class="block text-[11px] font-semibold text-slate-300 mb-1">🥫 N° de tarros / cajas</label>
            <input type="number" id="babyMilkPickupModalCans" min="1" max="50" value="2" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400 font-bold">
          </div>
          <div>
            <label for="babyMilkPickupModalGrams" class="block text-[11px] font-semibold text-slate-300 mb-1">⚖️ Gramos por tarro</label>
            <input type="number" id="babyMilkPickupModalGrams" min="50" max="5000" step="10" value="800" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400 font-bold">
          </div>
        </div>

        <div>
          <label for="babyMilkPickupModalBrand" class="block text-[11px] font-semibold text-slate-300 mb-1">🍼 Nombre / Tipo de Leche</label>
          <input type="text" id="babyMilkPickupModalBrand" required placeholder="Ej. Purita Mamá / Fórmula Etapa 1 / NAN..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400">
        </div>

        <div>
          <label for="babyMilkPickupModalPlace" class="block text-[11px] font-semibold text-slate-300 mb-1">🏥 Lugar / Consultorio / Farmacia <span class="text-slate-500 font-normal">(Opcional)</span></label>
          <input type="text" id="babyMilkPickupModalPlace" placeholder="Ej. CESFAM, Consultorio, Farmacia..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400">
        </div>

        <div>
          <label for="babyMilkPickupModalNotes" class="block text-[11px] font-semibold text-slate-300 mb-1">📝 Observaciones <span class="text-slate-500 font-normal">(Opcional)</span></label>
          <input type="text" id="babyMilkPickupModalNotes" placeholder="Ej. Retirado al día, llevar carnet en próximo control..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400">
        </div>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" data-action="closeBabyMilkPickupModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-box-open"></i>
            <span>Guardar Retiro</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
