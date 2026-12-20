export const MODAL_ID = 'babyDiaperModal';
export const html = `
  <div id="babyDiaperModal" class="fixed inset-0 z-[80] bg-slate-950/80 hidden items-center justify-center p-4" data-backdrop-close="closeBabyDiaperModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-teal-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <h3 class="font-bold text-sm flex items-center gap-2 text-teal-300">
          <i class="fa-solid fa-baby text-teal-400"></i>
          <span id="babyDiaperModalTitle">Registrar Cambio de Pañal</span>
        </h3>
        <button type="button" data-action="closeBabyDiaperModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="babyDiaperModalForm" data-submit="saveBabyDiaperFromModal" data-pass="event" class="space-y-3">
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Bebé</label>
          <input type="text" id="babyDiaperModalBabyName" readonly class="w-full bg-slate-900/80 text-sky-300 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none cursor-default" aria-label="Nombre del bebé">
        </div>

        <div>
          <label for="babyDiaperModalStock" class="block text-[11px] font-semibold text-slate-300 mb-1">🚼 ¿Qué pañal usó? (se descuenta de ese stock)</label>
          <select id="babyDiaperModalStock" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-teal-400"></select>
        </div>

        <div>
          <label for="babyDiaperModalType" class="block text-[11px] font-semibold text-slate-300 mb-1">Estado del Pañal</label>
          <select id="babyDiaperModalType" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-teal-400">
            <option value="Mojado">💧 Mojado (Pipí)</option>
            <option value="Sucio">💩 Sucio (Popó)</option>
            <option value="Ambos">✨ Ambos (Mojado y Sucio)</option>
          </select>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyDiaperModalDate" class="block text-[11px] font-semibold text-slate-300 mb-1">Fecha</label>
            <input type="date" id="babyDiaperModalDate" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-400 font-mono font-bold">
          </div>
          <div>
            <label for="babyDiaperModalTime" class="block text-[11px] font-semibold text-slate-300 mb-1">Hora</label>
            <input type="time" id="babyDiaperModalTime" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-400 font-mono font-bold">
          </div>
        </div>

        <div>
          <label for="babyDiaperModalNote" class="block text-[11px] font-semibold text-slate-300 mb-1">Observaciones <span class="text-slate-500 font-normal">(Opcional)</span></label>
          <input type="text" id="babyDiaperModalNote" placeholder="Ej. Crema aplicada, sin irritación, cambio normal..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-400">
        </div>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" data-action="closeBabyDiaperModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-baby"></i>
            <span>Guardar Pañal</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
