export const MODAL_ID = 'babySleepQuickModal';
export const html = `
  <div id="babySleepQuickModal" class="fixed inset-0 z-[82] bg-slate-950/80 hidden items-center justify-center p-4" data-backdrop-close="closeBabySleepQuickModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-indigo-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <h3 class="font-bold text-sm flex items-center gap-2 text-indigo-300">
          <i class="fa-solid fa-moon text-indigo-400"></i>
          <span id="babySleepQuickModalTitle">Registrar Sueño del Bebé</span>
        </h3>
        <button type="button" data-action="closeBabySleepQuickModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="babySleepQuickModalForm" data-submit="saveBabySleepFromQuickModal" data-pass="event" class="space-y-3">
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Bebé</label>
          <input type="text" id="babySleepQuickBabyName" readonly class="w-full bg-slate-900/80 text-sky-300 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none cursor-default" aria-label="Nombre del bebé">
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babySleepQuickType" class="block text-[11px] font-semibold text-slate-300 mb-1">Tipo de sueño</label>
            <select id="babySleepQuickType" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-indigo-400">
              <option value="Siesta">☀️ Siesta</option>
              <option value="Nocturno">🌙 Sueño Nocturno</option>
            </select>
          </div>
          <div>
            <span class="block text-[11px] font-semibold text-slate-300 mb-1">⏱️ Tiempo dormido</span>
            <div class="grid grid-cols-2 gap-1.5">
              <div class="relative">
                <input type="number" step="1" min="0" max="24" id="babySleepQuickHours" required value="1" placeholder="0" aria-label="Horas dormidas" class="w-full bg-slate-950 border border-slate-700 rounded-lg pl-2 pr-6 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-indigo-400">
                <span class="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">h</span>
              </div>
              <div class="relative">
                <input type="number" step="1" min="0" max="59" id="babySleepQuickMinutes" required value="30" placeholder="0" aria-label="Minutos dormidos" class="w-full bg-slate-950 border border-slate-700 rounded-lg pl-2 pr-7 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-indigo-400">
                <span class="absolute right-1.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">min</span>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babySleepQuickDate" class="block text-[11px] font-semibold text-slate-300 mb-1">📅 Fecha</label>
            <input type="date" id="babySleepQuickDate" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-mono font-bold focus:outline-none focus:border-indigo-400">
          </div>
          <div>
            <label for="babySleepQuickStart" class="block text-[11px] font-semibold text-slate-300 mb-1">🕒 Hora de inicio</label>
            <input type="time" id="babySleepQuickStart" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-mono font-bold focus:outline-none focus:border-indigo-400">
          </div>
        </div>

        <div>
          <label for="babySleepQuickNote" class="block text-[11px] font-semibold text-slate-300 mb-1">Observaciones (opcional)</label>
          <input type="text" id="babySleepQuickNote" placeholder="Ej. Durmió tranquilo, despertó con hambre..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400">
        </div>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" data-action="closeBabySleepQuickModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-moon"></i>
            <span>Guardar Sueño</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
