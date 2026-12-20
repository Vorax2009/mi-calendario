// Modal extraído de index.html para carga bajo demanda (ESM)
export const html = `  <div id="holidays-modal" style="z-index: 120;" class="fixed inset-0 bg-slate-950/85 hidden items-center justify-center p-3 z-[75] transition-opacity" data-backdrop-close="closeHolidaysModal">
    <div class="bg-[#1e293b] text-slate-100 rounded-2xl max-w-md w-full p-4 shadow-2xl flex flex-col font-sans border border-rose-500/40 space-y-3 max-h-[90vh]">
      <div class="flex items-center justify-between border-b border-slate-700/60 pb-2.5">
        <h3 class="font-extrabold text-sm text-slate-100 flex items-center gap-2">
          <i class="fa-solid fa-flag-checkered text-rose-400"></i>
          <span>Feriados del Calendario</span>
        </h3>
        <button type="button" data-action="closeHolidaysModal" aria-label="Cerrar" class="text-slate-400 hover:text-white p-1">
          <i class="fa-solid fa-xmark text-sm"></i>
        </button>
      </div>

      <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2.5 text-xs">
        <div class="flex items-center justify-between gap-2">
          <label for="holidays-modal-country-select" class="font-bold text-slate-200">País de ejecución:</label>
          <label class="flex items-center gap-1.5 cursor-pointer">
            <span class="text-[11px] text-slate-300 font-semibold">Mostrar en calendario</span>
            <input type="checkbox" id="holidays-modal-enabled-toggle" data-change="setHolidaysEnabled" data-pass="checked" class="peer sr-only" checked>
            <span class="relative w-9 h-5 shrink-0 rounded-full bg-slate-600 transition-colors peer-checked:bg-rose-500 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4"></span>
          </label>
        </div>

        <select id="holidays-modal-country-select" data-change="setHolidayCountryMode" data-pass="value" class="w-full bg-slate-950 text-slate-100 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-bold focus:outline-none focus:border-rose-400">
          <option value="AUTO">🌐 Automático (según país donde se ejecuta la app)</option>
          <option value="CL">🇨🇱 Chile</option>
          <option value="AR">🇦🇷 Argentina</option>
          <option value="PE">🇵🇪 Perú</option>
          <option value="CO">🇨🇴 Colombia</option>
          <option value="MX">🇲🇽 México</option>
          <option value="ES">🇪🇸 España</option>
          <option value="UY">🇺🇾 Uruguay</option>
          <option value="PY">🇵🇾 Paraguay</option>
          <option value="BO">🇧🇴 Bolivia</option>
          <option value="EC">🇪🇨 Ecuador</option>
          <option value="VE">🇻🇪 Venezuela</option>
          <option value="BR">🇧🇷 Brasil</option>
          <option value="PA">🇵🇦 Panamá</option>
          <option value="CR">🇨🇷 Costa Rica</option>
          <option value="DO">🇩🇴 República Dominicana</option>
          <option value="GT">🇬🇹 Guatemala</option>
          <option value="SV">🇸🇻 El Salvador</option>
          <option value="HN">🇭🇳 Honduras</option>
          <option value="NI">🇳🇮 Nicaragua</option>
          <option value="CU">🇨🇺 Cuba</option>
          <option value="PR">🇵🇷 Puerto Rico</option>
          <option value="US">🇺🇸 Estados Unidos</option>
          <option value="CA">🇨🇦 Canadá</option>
          <option value="PT">🇵🇹 Portugal</option>
          <option value="IT">🇮🇹 Italia</option>
          <option value="FR">🇫🇷 Francia</option>
          <option value="DE">🇩🇪 Alemania</option>
          <option value="GB">🇬🇧 Reino Unido</option>
        </select>

        <div class="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
          <span id="holidays-modal-detected-label" class="text-rose-300 font-semibold truncate">Detectado: Chile (🇨🇱)</span>
          <button type="button" data-action="refreshCountryHolidaysOnline" class="px-2.5 py-1 rounded-lg bg-rose-600/25 hover:bg-rose-600/40 text-rose-200 border border-rose-500/40 font-bold flex items-center gap-1 transition-all active:scale-95 shrink-0">
            <i class="fa-solid fa-arrows-rotate text-[11px]"></i>
            <span>Sincronizar</span>
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between bg-slate-900/70 px-3 py-1.5 rounded-xl border border-slate-800">
        <button type="button" data-action="changeHolidaysModalYear" data-arg="-1" class="p-1 text-slate-300 hover:text-white" aria-label="Año anterior"><i class="fa-solid fa-chevron-left text-xs"></i></button>
        <span id="holidays-modal-year-title" class="text-xs font-black uppercase tracking-wider text-rose-300">FERIADOS 2026</span>
        <button type="button" data-action="changeHolidaysModalYear" data-arg="1" class="p-1 text-slate-300 hover:text-white" aria-label="Año siguiente"><i class="fa-solid fa-chevron-right text-xs"></i></button>
      </div>

      <div id="holidays-modal-list" class="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-[180px] max-h-[46vh]">
      </div>

      <div class="pt-1 border-t border-slate-800 flex justify-end">
        <button type="button" data-action="closeHolidaysModal" class="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold text-xs transition-all">
          Cerrar
        </button>
      </div>
    </div>
  </div>
`;
