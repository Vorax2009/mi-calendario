/**
 * HTML diferido para #pet-profile-modal (extraído de index.html en v378).
 */
export const html = `      <div id="pet-profile-modal" class="hidden fixed inset-0 z-[85] bg-slate-950/80 flex items-start pt-6 sm:items-center sm:pt-3 justify-center p-3 overflow-y-auto">
        <div class="bg-[#1e2733] border border-slate-700 rounded-2xl w-full max-w-md p-4 space-y-3 shadow-2xl">
          <div class="flex items-center justify-between">
            <h3 id="pet-profile-modal-title" class="text-sm font-black text-slate-100">🐾 Nueva Mascota</h3>
            <button type="button" data-action="closePetProfileModal" class="text-slate-400 hover:text-white px-2 py-1 text-sm" aria-label="Cerrar">✕</button>
          </div>
          <input type="hidden" id="pet-edit-id" value="">
          <div class="space-y-2.5">
            <div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="pet-input-name">Nombre</label>
                <input id="pet-input-name" type="text" placeholder="Ej. Luna, Milo" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
              </div>
              <div class="hidden">
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="pet-input-emoji">Tipo</label>
                <select id="pet-input-emoji" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-100">
                  <option value="🐶">🐶 Perro</option>
                  <option value="🐱">🐱 Gato</option>
                  <option value="🐰">🐰 Conejo</option>
                  <option value="🐦">🐦 Ave</option>
                  <option value="🐾">🐾 Otra</option>
                </select>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="pet-input-breed">Raza / Edad</label>
                <input id="pet-input-breed" type="text" placeholder="Ej. Mestiza · 3 años" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="pet-input-weight">Peso (kg)</label>
                <input id="pet-input-weight" type="text" placeholder="Ej. 12,4 kg" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
              </div>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Avatar ilustrado (incluye mascotas)</label>
              <input type="hidden" id="pet-input-avatar-id" value="emoji">
              <div id="pet-profile-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-0.5"></div>
            </div>
            <button type="button" data-action="savePetProfileForm"  class="w-full py-2.5 rounded-xl ot-btn-orange text-white text-xs font-black shadow active:scale-95">Guardar Mascota</button>
            <button type="button" id="pet-add-another-btn" data-action="openPetProfileModal" class="hidden w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 text-xs font-bold active:scale-95">+ Agregar otra mascota</button>
          </div>
        </div>
      </div>`;
