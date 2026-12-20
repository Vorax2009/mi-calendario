export const MODAL_ID = 'babyFormulaCanModal';
export const html = `
  <div id="babyFormulaCanModal" class="fixed inset-0 z-[80] bg-slate-950/80 hidden items-center justify-center p-4" data-backdrop-close="closeBabyFormulaCanModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-sky-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <h3 class="font-bold text-sm flex items-center gap-2 text-sky-300">
          <i class="fa-solid fa-jar text-sky-400"></i>
          <span id="babyFormulaCanModalTitle">Abrir / Configurar Tarro de Leche</span>
        </h3>
        <button type="button" data-action="closeBabyFormulaCanModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="babyFormulaCanModalForm" data-submit="saveBabyFormulaCanFromModal" data-pass="event" class="space-y-3">
        <input type="hidden" id="babyFormulaCanModalEditId" value="">
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Bebé</label>
          <input type="text" id="babyFormulaCanModalBabyName" readonly class="w-full bg-slate-900/80 text-sky-300 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none cursor-default" aria-label="Nombre del bebé">
        </div>

        <div>
          <label for="babyFormulaCanModalBrand" class="block text-[11px] font-semibold text-slate-300 mb-1">🥫 Nombre / Marca del Tarro</label>
          <input type="text" id="babyFormulaCanModalBrand" required placeholder="Ej. NAN 1, Similac, Nidal, Purita..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400">
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyFormulaCanModalWeight" class="block text-[11px] font-semibold text-slate-300 mb-1">⚖️ Peso del tarro (g)</label>
            <select id="babyFormulaCanModalWeight" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-sky-400">
              <option value="400">400 g (Tarro chico)</option>
              <option value="800" selected>800 g (Tarro estándar)</option>
              <option value="900">900 g (Tarro grande)</option>
              <option value="1000">1000 g (1 Kilo)</option>
              <option value="1200">1200 g (Formato ahorro)</option>
            </select>
          </div>
          <div>
            <label for="babyFormulaCanModalDuration" class="block text-[11px] font-semibold text-slate-300 mb-1">⏳ Duración estimada (días)</label>
            <input type="number" id="babyFormulaCanModalDuration" min="1" max="90" value="15" required data-input="updateFormulaCanEndDatePreview" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400 font-bold">
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyFormulaCanModalOpenDate" class="block text-[11px] font-semibold text-slate-300 mb-1">📅 Fecha en que se abrió</label>
            <input type="date" id="babyFormulaCanModalOpenDate" required data-change="updateFormulaCanEndDatePreview" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400 font-mono font-bold">
          </div>
          <div>
            <label for="babyFormulaCanModalEndDate" class="block text-[11px] font-semibold text-slate-300 mb-1">🏁 Fecha en que se acaba</label>
            <input type="date" id="babyFormulaCanModalEndDate" required data-change="updateFormulaCanDurationFromEndDate" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-emerald-300 focus:outline-none focus:border-sky-400 font-mono font-bold">
          </div>
        </div>

        <div id="babyFormulaCanPreviewBanner" class="p-2.5 rounded-xl bg-sky-950/40 border border-sky-500/30 text-[11px] text-sky-200 flex items-center justify-between">
          <span><i class="fa-solid fa-clock mr-1 text-sky-400"></i> Cálculo del contador:</span>
          <strong id="babyFormulaCanPreviewText" class="text-slate-100 font-bold">15 días de duración</strong>
        </div>

        <div>
          <label for="babyFormulaCanModalNotes" class="block text-[11px] font-semibold text-slate-300 mb-1">📝 Notas <span class="text-slate-500 font-normal">(Opcional)</span></label>
          <input type="text" id="babyFormulaCanModalNotes" placeholder="Ej. 5 medidas por mamadera, 4 tomas al día..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400">
        </div>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" data-action="closeBabyFormulaCanModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-jar"></i>
            <span>Iniciar Contador</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
