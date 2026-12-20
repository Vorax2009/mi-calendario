/**
 * HTML diferido para #veh-owner-profile-modal (extraído de index.html en v378).
 */
export const html = `  <div id="veh-owner-profile-modal" class="ot-v117-modal-bg hidden" data-backdrop-close="closeVehOwnerProfileModal">
    <section role="dialog" aria-modal="true" class="ot-v117-card p-4 space-y-3 border border-cyan-500/50">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-2">
        <h3 id="veh-owner-modal-title" class="font-extrabold text-sm text-cyan-300">👤 Perfil de Vehículos</h3>
        <button type="button" data-action="closeVehOwnerProfileModal" class="p-1.5 text-slate-400 hover:text-white rounded-lg"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form data-submit="saveVehOwnerProfile" data-pass="event" class="space-y-3">
        <input type="hidden" id="veh-owner-edit-id" value="">
        <div>
          <label for="veh-owner-name-input" class="block text-[11px] font-semibold text-slate-300 mb-1">Nombre</label>
          <input id="veh-owner-name-input" type="text" required placeholder="Ej. Yo, Papá, Mamá, Camila" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100">
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Avatar</label>
          <div id="veh-profile-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-0.5"></div>
        </div>
        <div class="flex gap-2 pt-1">
          <button type="button" data-action="closeVehOwnerProfileModal" class="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">Cancelar</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl ot-subtab-cyan text-white text-xs font-black shadow">Guardar Perfil</button>
        </div>
      </form>
    </section>
  </div>`;
