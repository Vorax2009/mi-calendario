export const MODAL_ID = 'babyFeedingModal';
export const html = `
  <div id="babyFeedingModal" class="fixed inset-0 z-[80] bg-slate-950/80 hidden items-center justify-center p-4" data-backdrop-close="closeBabyFeedingModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-amber-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <h3 class="font-bold text-sm flex items-center gap-2 text-amber-300">
          <i class="fa-solid fa-bottle-droplet text-amber-400"></i>
          <span id="babyFeedingModalTitle">Registrar Alimentación</span>
        </h3>
        <button type="button" data-action="closeBabyFeedingModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="babyFeedingModalForm" data-submit="saveBabyFeedingFromModal" data-pass="event" class="space-y-3">
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Bebé</label>
          <input type="text" id="babyFeedingModalBabyName" readonly class="w-full bg-slate-900/80 text-sky-300 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none cursor-default" aria-label="Nombre del bebé">
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyFeedingModalKind" class="block text-[11px] font-semibold text-slate-300 mb-1">Tipo de alimento</label>
            <select id="babyFeedingModalKind" data-change="handleBabyFeedingModalKindChange" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-amber-400">
              <option value="milk">🍼 Leche / Biberón</option>
              <option value="solid">🍎 Comida Sólida / Papilla</option>
              <option value="water">💧 Agua</option>
            </select>
          </div>
          <div id="babyFeedingModalAmountContainer">
            <label for="babyFeedingModalAmount" class="block text-[11px] font-semibold text-slate-300 mb-1">Cantidad (ml)</label>
            <input type="number" id="babyFeedingModalAmount" placeholder="Ej. 150" min="0" max="1000" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400 font-bold">
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyFeedingModalDate" class="block text-[11px] font-semibold text-slate-300 mb-1">Fecha</label>
            <input type="date" id="babyFeedingModalDate" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400 font-mono font-bold">
          </div>
          <div>
            <label for="babyFeedingModalTime" class="block text-[11px] font-semibold text-slate-300 mb-1">Hora</label>
            <input type="time" id="babyFeedingModalTime" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400 font-mono font-bold">
          </div>
        </div>

        <div>
          <label for="babyFeedingModalLabel" class="block text-[11px] font-semibold text-slate-300 mb-1">Descripción / Detalle</label>
          <input type="text" id="babyFeedingModalLabel" required placeholder="Ej. Fórmula, Leche materna, Papilla de pera..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400">
        </div>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" data-action="closeBabyFeedingModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-bottle-droplet"></i>
            <span>Guardar Alimentación</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
