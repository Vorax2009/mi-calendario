// Modal extraído de index.html para carga bajo demanda (ESM)
export const html = `  <div id="google-cal-export-modal" style="z-index: 120;" class="fixed inset-0 bg-slate-950/80 hidden items-center justify-center p-3 z-[80] transition-opacity" data-backdrop-close="closeGoogleCalExportModal">
    <div class="bg-[#1e293b] text-slate-100 rounded-2xl max-w-sm w-full p-4 shadow-2xl flex flex-col font-sans border border-emerald-500/40 space-y-3 max-h-[92vh] max-h-[92dvh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-700/60 pb-2">
        <h3 class="font-bold text-sm text-emerald-300 flex items-center gap-2">
          <i class="fa-solid fa-calendar-plus text-emerald-400"></i>
          <span>Exportar a Google Calendar (.ics)</span>
        </h3>
        <button type="button" data-action="closeGoogleCalExportModal" aria-label="Cerrar" class="text-slate-400 hover:text-white p-1">
          <i class="fa-solid fa-xmark text-sm"></i>
        </button>
      </div>

      <div class="space-y-1.5">
        <span class="text-[11px] font-black uppercase tracking-wider text-emerald-300 block">1. ¿Qué deseas incluir en el archivo .ics?</span>
        <div class="bg-slate-900/90 border border-slate-800 rounded-xl divide-y divide-slate-800 text-xs shadow-inner">
          <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
            <span class="flex items-center gap-2 text-slate-200"><span class="text-xs leading-none">🕒</span>Turnos laborales</span>
            <input type="checkbox" id="gcal-opt-turns" checked class="w-4 h-4 rounded text-purple-600 bg-slate-800 border-slate-700">
          </label>
          <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
            <span class="flex items-center gap-2 text-slate-200"><i class="fa-solid fa-cake-candles text-amber-400 text-xs"></i>Eventos, Notas y Cumpleaños</span>
            <input type="checkbox" id="gcal-opt-events" checked class="w-4 h-4 rounded text-amber-500 bg-slate-800 border-slate-700">
          </label>
          <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
            <span class="flex items-center gap-2 text-slate-200"><i class="fa-solid fa-stethoscope text-indigo-400 text-xs"></i>Controles Médicos y Vacunas</span>
            <input type="checkbox" id="gcal-opt-controls" checked class="w-4 h-4 rounded text-indigo-500 bg-slate-800 border-slate-700">
          </label>
          <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
            <span class="flex items-center gap-2 text-slate-200"><i class="fa-solid fa-pills text-blue-400 text-xs"></i>Tomas de Medicamentos</span>
            <input type="checkbox" id="gcal-opt-meds" checked class="w-4 h-4 rounded text-blue-500 bg-slate-800 border-slate-700">
          </label>
        </div>
      </div>

      <div class="space-y-2">
        <span class="text-[11px] font-black uppercase tracking-wider text-emerald-300 block">2. Anticipación de avisos en Google Calendar (VALARM)</span>
        <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 space-y-2 text-[11px]">
          <div class="flex flex-col gap-1">
            <label for="gcal-valarm-shifts" class="text-slate-300 font-semibold flex items-center gap-1.5">
              <i class="fa-solid fa-clock text-purple-400 text-[11px]"></i> Turnos y notas con hora:
            </label>
            <select id="gcal-valarm-shifts" data-change="saveGoogleCalExportPrefsFromUI" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
              <option value="-PT60M,-PT15M">1 hora antes + 15 min antes (Doble aviso)</option>
              <option value="-PT60M" selected>1 hora antes</option>
              <option value="-PT120M">2 horas antes</option>
              <option value="-PT30M">30 minutos antes</option>
              <option value="-PT15M">15 minutos antes</option>
              <option value="none">Sin recordatorio</option>
            </select>
          </div>

          <div class="flex flex-col gap-1">
            <label for="gcal-valarm-controls" class="text-slate-300 font-semibold flex items-center gap-1.5">
              <i class="fa-solid fa-user-doctor text-indigo-400 text-[11px]"></i> Controles médicos (Adulto y Bebé):
            </label>
            <select id="gcal-valarm-controls" data-change="saveGoogleCalExportPrefsFromUI" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
              <option value="-P1D,-PT60M" selected>1 día antes + 1 hora antes (Doble aviso)</option>
              <option value="-PT120M">2 horas antes</option>
              <option value="-PT60M">1 hora antes</option>
              <option value="-PT30M">30 minutos antes</option>
              <option value="none">Sin recordatorio</option>
            </select>
          </div>

          <div class="flex flex-col gap-1">
            <label for="gcal-valarm-meds" class="text-slate-300 font-semibold flex items-center gap-1.5">
              <i class="fa-solid fa-pills text-blue-400 text-[11px]"></i> Tomas de medicamentos:
            </label>
            <select id="gcal-valarm-meds" data-change="saveGoogleCalExportPrefsFromUI" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
              <option value="-PT10M,-PT0M" selected>10 min antes + A la hora exacta (Doble aviso)</option>
              <option value="-PT0M">A la hora exacta (0 min)</option>
              <option value="-PT5M">5 minutos antes</option>
              <option value="-PT15M">15 minutos antes</option>
              <option value="none">Sin recordatorio</option>
            </select>
          </div>

          <div class="flex flex-col gap-1">
            <label for="gcal-valarm-allday" class="text-slate-300 font-semibold flex items-center gap-1.5">
              <i class="fa-solid fa-cake-candles text-amber-400 text-[11px]"></i> Cumpleaños, vacunas y día completo:
            </label>
            <select id="gcal-valarm-allday" data-change="saveGoogleCalExportPrefsFromUI" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
              <option value="-PT4H,PT9H" selected>Día anterior (20:00) + Mismo día (09:00)</option>
              <option value="PT9H">Mismo día a las 09:00 AM</option>
              <option value="PT8H">Mismo día a las 08:00 AM</option>
              <option value="-PT4H">Día anterior a las 20:00</option>
              <option value="none">Sin recordatorio</option>
            </select>
          </div>
        </div>
      </div>

      <div class="pt-1 space-y-2">
        <button type="button" data-action="executeGoogleCalExportFromModal" class="w-full py-2.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-95">
          <i class="fa-solid fa-calendar-check"></i>
          <span>Guardar en Google Calendar y abrir Calendario</span>
        </button>
        <button type="button" data-action="window.open" data-args="[&quot;https://calendar.google.com/calendar/r/settings/export&quot;, &quot;_blank&quot;, &quot;noopener&quot;]" class="w-full py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-all active:scale-95">
          <i class="fa-solid fa-arrow-up-right-from-square text-[11px]"></i>
          <span>Abrir importador web de Google Calendar</span>
        </button>
      </div>
    </div>
  </div>
`;
