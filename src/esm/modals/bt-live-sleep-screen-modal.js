export const MODAL_ID = 'btLiveSleepScreenModal';
export const html = `
  <div id="btLiveSleepScreenModal" class="fixed inset-0 bg-slate-950/95 hidden items-center justify-center p-4 z-[95]">
    <div class="bg-gradient-to-b from-[#172036] via-[#0f172a] to-[#090d16] text-slate-100 rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-indigo-500/50 space-y-4 text-center relative overflow-hidden">
      <!-- Cabecera de estado en vivo -->
      <div class="flex items-center justify-between gap-2">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-[11px] font-black uppercase tracking-wider">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
          <span>Cronómetro de Sueño en Vivo</span>
        </div>
        <button type="button" id="btLiveSleepCloseTopBtn" class="text-slate-400 hover:text-white p-1.5 rounded-lg bg-slate-800/70 border border-slate-700/70 text-xs" title="Minimizar pantalla">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- Icono animado y datos del bebé -->
      <div class="pt-1 space-y-1.5">
        <div id="btLiveSleepIconCircle" class="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-3xl shadow-inner">
          🌙
        </div>
        <h3 id="btLiveSleepBabyLabel" class="text-base font-black text-slate-100 tracking-tight">Bebé durmiendo</h3>
        <div class="flex items-center justify-center gap-2">
          <span id="btLiveSleepTypeBadge" class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/40">
            ☀️ Siesta en curso
          </span>
        </div>
      </div>

      <!-- Reloj digital principal en vivo -->
      <div class="py-4 px-3 rounded-2xl bg-slate-950/90 border border-indigo-500/40 shadow-inner space-y-1">
        <span class="text-[11px] uppercase tracking-widest text-slate-400 font-bold block">Tiempo Transcurrido</span>
        <div id="btLiveSleepClockDisplay" class="text-4xl sm:text-5xl font-black font-mono tracking-widest text-slate-100 py-1">
          00:00:00
        </div>
        <p id="btLiveSleepHoursPreview" class="text-xs font-bold text-indigo-300">
          0h 0m acumulados
        </p>
      </div>

      <!-- Detalles de hora de inicio -->
      <div class="grid grid-cols-2 gap-2 text-xs">
        <div class="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <span class="text-[11px] text-slate-400 font-semibold block">🕒 Hora de inicio</span>
          <strong id="btLiveSleepStartTime" class="text-xs font-black text-sky-300 block mt-0.5">--:--</strong>
        </div>
        <div class="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <span class="text-[11px] text-slate-400 font-semibold block">📅 Fecha de inicio</span>
          <strong id="btLiveSleepStartDate" class="text-xs font-black text-emerald-300 capitalize block mt-0.5">Hoy</strong>
        </div>
      </div>

      <!-- Nota opcional antes de detener -->
      <div class="text-left">
        <label for="btLiveSleepNoteInput" class="block text-[11px] font-bold text-slate-300 mb-1">📝 Nota opcional al despertar:</label>
        <input type="text" id="btLiveSleepNoteInput" placeholder="Ej. Despertó tranquilo, durmió de corrido..." class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400">
      </div>

      <!-- Botón principal para detener el cronómetro y guardar -->
      <div class="space-y-2 pt-1">
        <button type="button" id="btLiveSleepStopSaveBtn" class="w-full py-3.5 px-4 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-2xl text-sm font-black shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all">
          <span>⏹️ Despertó · Detener y Guardar</span>
        </button>

        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="btLiveSleepMinimizeBtn" class="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold active:scale-95">
            Seguir en la app
          </button>
          <button type="button" id="btLiveSleepCancelTimerBtn" class="py-2 px-3 bg-slate-900 hover:bg-rose-950/50 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold active:scale-95">
            Cancelar cronómetro
          </button>
        </div>
      </div>
    </div>
  </div>
`;
