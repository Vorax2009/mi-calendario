/**
 * HTML diferido para #fitness-profile-modal (extraído de index.html en v379).
 */
export const html = `  <div id="fitness-profile-modal" data-backdrop-close="closeFitnessProfileModal" class="hidden fixed inset-0 z-[88] bg-slate-950/85 items-end sm:items-center justify-center p-3">
    <div role="dialog" aria-modal="true" class="w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#1e293b] border border-slate-700 rounded-2xl p-4 space-y-3 shadow-2xl">
      <div class="flex items-center justify-between">
        <h3 id="fit-prof-modal-title" class="text-sm font-black text-white">Nuevo perfil Fitness</h3>
        <button type="button" data-action="closeFitnessProfileModal" class="p-1.5 text-slate-400 hover:text-white text-sm">✕</button>
      </div>
      <form data-submit="saveFitnessProfile" data-pass="event" class="space-y-2.5">
        <input type="hidden" id="fit-prof-edit-id" value="">
        <input type="hidden" id="fit-prof-avatar" value="emoji">
        <div>
          <label class="text-[11px] font-bold text-slate-400 block mb-1">Nombre</label>
          <input id="fit-prof-name" type="text" placeholder="Ej. Mi perfil" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white" required>
        </div>
        <div>
          <label class="text-[11px] font-bold text-slate-400 block mb-1">Avatar</label>
          <div id="fit-profile-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-0.5"></div>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label class="text-[11px] font-bold text-slate-400 block mb-1">Estatura (cm)</label>
            <input id="fit-prof-height" type="number" value="170" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white">
          </div>
          <div>
            <label class="text-[11px] font-bold text-slate-400 block mb-1">Peso inicial</label>
            <input id="fit-prof-weight" type="number" step="0.1" value="72" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white">
          </div>
          <div>
            <label class="text-[11px] font-bold text-slate-400 block mb-1">Meta (kg)</label>
            <input id="fit-prof-goal-weight" type="number" step="0.1" value="70" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white">
          </div>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label class="text-[11px] font-bold text-slate-400 block mb-1">Objetivo</label>
            <select id="fit-prof-goal" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-xs text-white">
              <option value="bajar">Bajar grasa</option>
              <option value="mantener">Mantener</option>
              <option value="ganar">Ganar músculo</option>
              <option value="energia">Energía</option>
            </select>
          </div>
          <div>
            <label class="text-[11px] font-bold text-slate-400 block mb-1">Días/semana</label>
            <input id="fit-prof-weekly-target" type="number" min="1" max="7" value="4" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white">
          </div>
          <div>
            <label class="text-[11px] font-bold text-slate-400 block mb-1">Agua (ml)</label>
            <input id="fit-prof-water-target" type="number" step="250" value="2000" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white">
          </div>
        </div>
        <div>
          <label class="text-[11px] font-bold text-slate-400 block mb-1">⏰ Recordatorio diario (opcional)</label>
          <input id="fit-prof-reminder" type="time" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white">
        </div>
        <label class="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
          <input id="fit-prof-private-weight" type="checkbox" class="w-4 h-4 accent-teal-500" checked>
          <span>🔒 Mantener peso, medidas y fotos solo en mi teléfono</span>
        </label>
        <label class="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
          <input id="fit-prof-share-streak" type="checkbox" class="w-4 h-4 accent-emerald-500">
          <span>🤝 Compartir racha semanal en sala familiar</span>
        </label>
        <div class="flex gap-2 pt-1">
          <button type="button" data-action="closeFitnessProfileModal" class="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">Cancelar</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl ot-subtab-emerald text-white text-xs font-black shadow">Guardar</button>
        </div>
      </form>
    </div>
  </div>`;
