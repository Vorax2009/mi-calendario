/**
 * HTML diferido para #turns-profile-modal (extraído de index.html en v379).
 */
export const html = `  <div id="turns-profile-modal" class="ot-v117-modal-bg hidden" data-backdrop-close="closeShiftProfileModal">
    <div role="dialog" aria-modal="true" aria-label="Perfil de turnos" class="ot-v117-card p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <span id="turns-profile-modal-title" class="text-sm font-black text-purple-300">🕒 Perfil de Turnos</span>
        <button type="button" data-action="closeShiftProfileModal" class="text-slate-400 hover:text-white px-2 py-0.5 text-sm font-bold" aria-label="Cerrar">✕</button>
      </div>
      <input type="hidden" id="turns-profile-edit-id" value="">
      <div class="space-y-2.5">
        <div>
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1" for="turns-profile-name">Nombre</label>
            <input id="turns-profile-name" type="text" placeholder="Ej. Mis Turnos, Pareja, Trabajo 2" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
          </div>
          <div class="hidden" aria-hidden="true">
            <label class="block text-[11px] font-bold text-slate-400 mb-1" for="turns-profile-emoji">Ícono</label>
            <select id="turns-profile-emoji" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-100">
              <option value="🕒">🕒 Reloj</option>
              <option value="🧑">🧑 Adulto</option>
              <option value="👩">👩 Mujer</option>
              <option value="👨">👨 Hombre</option>
              <option value="👷">👷 Trabajo</option>
              <option value="🩺">🩺 Salud</option>
              <option value="💼">💼 Oficina</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-400 mb-1" for="turns-profile-owner">👤 ¿De quién es este perfil? (opcional)</label>
          <input id="turns-profile-owner" type="text" list="ot-owners-datalist" placeholder="Ej. Yo, Papá, Mamá, Camila" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-400 mb-1">Avatar ilustrado</label>
          <input type="hidden" id="turns-profile-avatar-id" value="emoji">
          <div id="turns-profile-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-0.5"></div>
        </div>
        <button type="button" data-action="saveShiftProfileForm"  class="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black shadow active:scale-95">Guardar Perfil</button>
        <button type="button" id="turns-profile-add-another-btn" data-action="openMasterProfileModal" data-arg="false" class="hidden w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/40 text-xs font-bold active:scale-95">+ Agregar otra persona</button>
      </div>
    </div>
  </div>`;
