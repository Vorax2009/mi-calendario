/**
 * HTML diferido para #bills-profile-modal (extraído de index.html en v379).
 */
export const html = `  <div id="bills-profile-modal" class="ot-v117-modal-bg hidden" data-backdrop-close="closeBillProfileModal">
    <div role="dialog" aria-modal="true" aria-label="Perfil de finanzas" class="ot-v117-card p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <span id="bills-profile-modal-title" class="text-sm font-black text-emerald-300">💸 Perfil de Finanzas</span>
        <button type="button" data-action="closeBillProfileModal" class="text-slate-400 hover:text-white px-2 py-0.5 text-sm font-bold" aria-label="Cerrar">✕</button>
      </div>
      <input type="hidden" id="bills-profile-edit-id" value="">
      <div class="space-y-2.5">
        <div>
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1" for="bills-profile-name">Nombre</label>
            <input id="bills-profile-name" type="text" placeholder="Ej. Casa, Mis Cuentas, Negocio" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
          </div>
          <div class="hidden" aria-hidden="true">
            <label class="block text-[11px] font-bold text-slate-400 mb-1" for="bills-profile-emoji">Ícono</label>
            <select id="bills-profile-emoji" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-100">
              <option value="💸">💸 Finanzas</option>
              <option value="🏠">🏠 Casa</option>
              <option value="👤">👤 Personal</option>
              <option value="💼">💼 Trabajo</option>
              <option value="💳">💳 Tarjetas</option>
              <option value="🧾">🧾 Cuentas</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-400 mb-1" for="bills-profile-owner">👤 ¿De quién son estas finanzas? (opcional)</label>
          <input id="bills-profile-owner" type="text" list="ot-owners-datalist" placeholder="Ej. Yo, Casa, Papá, Mamá" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-400 mb-1">Avatar ilustrado</label>
          <input type="hidden" id="bills-profile-avatar-id" value="emoji">
          <div id="bills-profile-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-0.5"></div>
        </div>
        <button type="button" data-action="saveBillProfileForm"  class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow active:scale-95">Guardar Perfil</button>
        <button type="button" id="bills-profile-add-another-btn" data-action="openMasterProfileModal" data-arg="false" class="hidden w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40 text-xs font-bold active:scale-95">+ Agregar otro perfil</button>
      </div>
    </div>
  </div>`;
