export const MODAL_ID = 'babyGrowthQuickModal';
export const html = `
  <div id="babyGrowthQuickModal" class="fixed inset-0 z-[82] bg-slate-950/80 hidden items-center justify-center p-4" data-backdrop-close="closeBabyGrowthQuickModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-sky-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <h3 class="font-bold text-sm flex items-center gap-2 text-sky-300">
          <i class="fa-solid fa-chart-line text-sky-400"></i>
          <span id="babyGrowthQuickModalTitle">Curva de Crecimiento</span>
        </h3>
        <button type="button" data-action="closeBabyGrowthQuickModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="babyGrowthQuickModalForm" data-submit="saveBabyGrowthFromQuickModal" data-pass="event" class="space-y-3">
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Bebé</label>
          <input type="text" id="babyGrowthQuickBabyName" readonly class="w-full bg-slate-900/80 text-sky-300 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none cursor-default" aria-label="Nombre del bebé">
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyGrowthQuickDate" class="block text-[11px] font-semibold text-slate-300 mb-1">Fecha de medición</label>
            <input type="date" id="babyGrowthQuickDate" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400 font-mono font-bold">
          </div>
          <div>
            <label for="babyGrowthQuickLabel" class="block text-[11px] font-semibold text-slate-300 mb-1">Etapa / Mes</label>
            <input type="text" id="babyGrowthQuickLabel" required placeholder="Ej. 2 meses, 6m, Control..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400 font-bold">
          </div>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <div>
            <label for="babyGrowthQuickWeight" class="block text-[11px] font-semibold text-slate-300 mb-1">⚖️ Peso (kg)</label>
            <input type="number" step="0.05" min="0.5" max="40" id="babyGrowthQuickWeight" required placeholder="Ej. 6.4" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400 font-bold">
          </div>
          <div>
            <label for="babyGrowthQuickHeight" class="block text-[11px] font-semibold text-slate-300 mb-1">📏 Altura (cm)</label>
            <input type="number" step="0.1" min="20" max="150" id="babyGrowthQuickHeight" required placeholder="Ej. 62.5" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400 font-bold">
          </div>
          <div>
            <label for="babyGrowthQuickHead" class="block text-[11px] font-semibold text-slate-300 mb-1">🧠 Perímetro (cm)</label>
            <input type="number" step="0.1" min="20" max="70" id="babyGrowthQuickHead" required placeholder="Ej. 41.0" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400 font-bold">
          </div>
        </div>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" data-action="closeBabyGrowthQuickModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-chart-line"></i>
            <span>Guardar en Curva</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
