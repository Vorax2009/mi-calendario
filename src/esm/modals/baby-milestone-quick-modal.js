export const MODAL_ID = 'babyMilestoneQuickModal';
export const html = `
  <div id="babyMilestoneQuickModal" class="fixed inset-0 z-[82] bg-slate-950/80 hidden items-center justify-center p-4" data-backdrop-close="closeBabyMilestoneQuickModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-amber-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <h3 class="font-bold text-sm flex items-center gap-2 text-amber-300">
          <i class="fa-solid fa-star text-amber-400"></i>
          <span id="babyMilestoneQuickModalTitle">Registrar Hito del Desarrollo</span>
        </h3>
        <button type="button" data-action="closeBabyMilestoneQuickModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="babyMilestoneQuickModalForm" data-submit="saveBabyMilestoneFromQuickModal" data-pass="event" class="space-y-3">
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Bebé</label>
          <input type="text" id="babyMilestoneQuickBabyName" readonly class="w-full bg-slate-900/80 text-sky-300 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none cursor-default" aria-label="Nombre del bebé">
        </div>

        <div>
          <label for="babyMilestoneQuickSelect" class="block text-[11px] font-semibold text-slate-300 mb-1">Hito del Desarrollo</label>
          <select id="babyMilestoneQuickSelect" data-change="handleBabyMilestoneQuickSelectChange" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-amber-400">
          </select>
        </div>

        <div id="babyMilestoneQuickNewContainer" class="hidden space-y-2.5 p-2.5 rounded-xl bg-slate-900/90 border border-amber-500/40">
          <div>
            <label for="babyMilestoneQuickTitle" class="block text-[11px] font-semibold text-amber-300 mb-1">Título del nuevo hito</label>
            <input type="text" id="babyMilestoneQuickTitle" placeholder="Ej. Primer diente, Dice mamá, Gatea, Sonríe..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-400">
          </div>
          <div>
            <label for="babyMilestoneQuickCategory" class="block text-[11px] font-semibold text-slate-300 mb-1">Categoría</label>
            <select id="babyMilestoneQuickCategory" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-100 font-bold focus:outline-none focus:border-amber-400">
              <option value="Motricidad Gruesa">Motricidad Gruesa</option>
              <option value="Motricidad Fina">Motricidad Fina</option>
              <option value="Lenguaje">Lenguaje</option>
              <option value="Cognitivo">Cognitivo</option>
              <option value="Socioemocional">Socioemocional</option>
              <option value="Crecimiento Físico">Crecimiento Físico</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyMilestoneQuickDate" class="block text-[11px] font-semibold text-slate-300 mb-1">📅 Fecha del logro</label>
            <input type="date" id="babyMilestoneQuickDate" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400 font-mono font-bold">
          </div>
          <div>
            <label for="babyMilestoneQuickStatus" class="block text-[11px] font-semibold text-slate-300 mb-1">Estado</label>
            <select id="babyMilestoneQuickStatus" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-emerald-300 font-bold focus:outline-none focus:border-amber-400">
              <option value="done" selected>✅ Logrado</option>
              <option value="pending">⏳ Pendiente (Por lograr)</option>
            </select>
          </div>
        </div>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" data-action="closeBabyMilestoneQuickModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-star"></i>
            <span>Guardar Hito</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
