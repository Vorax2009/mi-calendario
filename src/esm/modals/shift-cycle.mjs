/**
 * Plantilla bajo demanda para #shift-cycle-modal (Paso 4 - piloto ESM).
 */
export const MODAL_ID = 'shift-cycle-modal';
export const html = `
  <div id="shift-cycle-modal" class="fixed inset-0 bg-slate-950/85 hidden items-center justify-center p-4 z-[70] transition-opacity" data-backdrop-close="closeShiftCycleModal">
    <div role="dialog" aria-modal="true" aria-labelledby="shift-cycle-modal-title" class="bg-[#1e293b] text-slate-100 rounded-2xl max-w-md w-full max-h-[92vh] max-h-[92dvh] overflow-hidden shadow-2xl flex flex-col font-sans border border-purple-500/40">
      <div class="flex items-center justify-between border-b border-slate-700/70 px-4 pt-4 pb-2.5 shrink-0">
        <h3 id="shift-cycle-modal-title" class="font-bold text-sm text-purple-300 flex items-center gap-2">
          <i class="fa-solid fa-arrows-rotate"></i>
          <span>Generador de Ciclo Rotativo</span>
        </h3>
        <button type="button" data-action="closeShiftCycleModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <form id="shift-cycle-form" data-submit="applyShiftCyclePattern" data-pass="event" class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3.5 space-y-3 text-xs">
        <p class="text-[11px] text-slate-300 leading-relaxed">
          Programa automáticamente tu pauta rotativa de trabajo en un rango de fechas sin tener que ingresar día por día.
        </p>

        <!-- Plantillas rápidas -->
        <div class="space-y-1.5">
          <span class="text-[11px] font-black uppercase tracking-wider text-purple-300 block">1. Elige una pauta rápida o arma tu secuencia</span>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" data-action="setShiftCyclePreset" data-args="[[&quot;L&quot;,&quot;N&quot;,&quot;O&quot;,&quot;O&quot;]]" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-purple-950/60 border border-slate-700 hover:border-purple-500/50 text-left transition-all">
              <span class="font-extrabold text-purple-300 block text-[11px]">Cuarto Turno</span>
              <span class="text-[11px] text-slate-400">Largo · Noche · 2 Libres</span>
            </button>
            <button type="button" data-action="setShiftCyclePreset" data-args="[[&quot;M&quot;,&quot;M&quot;,&quot;M&quot;,&quot;M&quot;,&quot;O&quot;,&quot;O&quot;,&quot;O&quot;,&quot;O&quot;]]" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-purple-950/60 border border-slate-700 hover:border-purple-500/50 text-left transition-all">
              <span class="font-extrabold text-sky-300 block text-[11px]">Turno 4x4 Día</span>
              <span class="text-[11px] text-slate-400">4 Mañana · 4 Libres</span>
            </button>
            <button type="button" data-action="setShiftCyclePreset" data-args="[[&quot;L&quot;,&quot;L&quot;,&quot;N&quot;,&quot;N&quot;,&quot;O&quot;,&quot;O&quot;,&quot;O&quot;,&quot;O&quot;]]" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-purple-950/60 border border-slate-700 hover:border-purple-500/50 text-left transition-all">
              <span class="font-extrabold text-amber-300 block text-[11px]">4x4 Mixto (2D+2N+4L)</span>
              <span class="text-[11px] text-slate-400">2 Largo · 2 Noche · 4 Libres</span>
            </button>
            <button type="button" data-action="setShiftCyclePreset" data-args="[[&quot;M&quot;,&quot;M&quot;,&quot;T&quot;,&quot;T&quot;,&quot;N&quot;,&quot;N&quot;,&quot;O&quot;,&quot;O&quot;]]" class="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-purple-950/60 border border-slate-700 hover:border-purple-500/50 text-left transition-all">
              <span class="font-extrabold text-teal-300 block text-[11px]">Rotativo 6x2</span>
              <span class="text-[11px] text-slate-400">2 Mañana · 2 Tarde · 2 Noche · 2 L</span>
            </button>
          </div>
        </div>

        <!-- Constructor de secuencia paso a paso -->
        <div class="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold text-slate-300">Agregar día a la secuencia:</span>
            <button type="button" data-action="clearShiftCycleSteps" class="text-[11px] font-bold text-rose-400 hover:underline">Limpiar secuencia</button>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-action="addShiftCycleStep" data-arg="M" class="px-2.5 py-1 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/40 font-bold text-[11px]">+ Mañana</button>
            <button type="button" data-action="addShiftCycleStep" data-arg="D" class="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold text-[11px]">+ Diurno</button>
            <button type="button" data-action="addShiftCycleStep" data-arg="T" class="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold text-[11px]">+ Tarde</button>
            <button type="button" data-action="addShiftCycleStep" data-arg="L" class="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-bold text-[11px]">+ Largo (12h)</button>
            <button type="button" data-action="addShiftCycleStep" data-arg="N" class="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold text-[11px]">+ Noche</button>
            <button type="button" data-action="addShiftCycleStep" data-arg="G" class="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold text-[11px]">+ 24h</button>
            <button type="button" data-action="addShiftCycleStep" data-arg="O" class="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold text-[11px]">+ Libre</button>
          </div>
          <div id="shift-cycle-steps-preview" class="flex flex-wrap gap-1 pt-1 min-h-8 items-center"></div>
        </div>

        <!-- Rango de fechas -->
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="shift-cycle-start-date" class="block text-[11px] font-semibold text-slate-300 mb-1">Fecha de inicio</label>
            <input type="date" id="shift-cycle-start-date" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-400">
          </div>
          <div>
            <label for="shift-cycle-days-count" class="block text-[11px] font-semibold text-slate-300 mb-1">Duración a rellenar</label>
            <select id="shift-cycle-days-count" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-400">
              <option value="14">2 semanas (14 días)</option>
              <option value="30" selected>1 mes (30 días)</option>
              <option value="60">2 meses (60 días)</option>
              <option value="90">3 meses (90 días)</option>
              <option value="180">6 meses (180 días)</option>
            </select>
          </div>
        </div>

        <label class="flex items-center gap-2 cursor-pointer text-slate-300 pt-0.5">
          <input type="checkbox" id="shift-cycle-overwrite" checked class="w-4 h-4 accent-purple-500 rounded">
          <span class="text-[11px]">Reemplazar turnos previos en esas fechas (conserva tus notas y cumpleaños)</span>
        </label>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" data-action="closeShiftCycleModal" class="flex-1 min-h-10 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold text-xs">
            Cancelar
          </button>
          <button type="submit" class="flex-1 min-h-10 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-black text-xs shadow-lg">
            Generar Turnos
          </button>
        </div>
      </form>
    </div>
  </div>
`;
