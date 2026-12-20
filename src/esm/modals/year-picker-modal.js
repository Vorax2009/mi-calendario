export const MODAL_ID = 'year-picker-modal';
export const html = `
      <div id="year-picker-modal" class="fixed inset-0 bg-slate-950/80 hidden items-center justify-center p-3 z-[70]" data-backdrop-close="closeYearPicker" data-escape="closeYearPicker">
        <form data-submit="applyYearSelection" data-pass="event" class="bg-[#1e293b] text-slate-100 rounded-xl max-w-xs w-full p-4 shadow-2xl border border-slate-700/70 space-y-4">
          <div class="flex items-center justify-between border-b border-slate-700/60 pb-2">
            <h3 class="font-extrabold text-sm text-slate-200 flex items-center gap-2">
              <i class="fa-solid fa-calendar-days text-teal-400"></i> Elegir año
            </h3>
            <button type="button" data-action="closeYearPicker" aria-label="Cerrar selector de año" class="text-slate-400 hover:text-white p-1">
              <i class="fa-solid fa-xmark text-sm"></i>
            </button>
          </div>
          <label for="year-picker-input" class="text-xs text-slate-300 font-semibold block">Selecciona el año que deseas consultar:</label>
          <select id="year-picker-input" required class="w-full bg-slate-900 text-slate-100 border border-slate-700 rounded-lg px-3 py-2 text-sm font-bold focus:outline-none focus:border-teal-400"></select>
          <div class="flex gap-2">
            <button type="button" data-action="closeYearPicker" class="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold">Cancelar</button>
            <button type="submit" class="flex-1 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold">Ver año</button>
          </div>
        </form>
      </div>
`;
