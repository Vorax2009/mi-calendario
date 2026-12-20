/**
 * HTML diferido para #pet-event-modal (extraído de index.html en v377).
 */
export const html = `      <div id="pet-event-modal" class="hidden fixed inset-0 z-[86] bg-slate-950/80 flex items-end sm:items-center justify-center p-3">
        <div class="bg-[#1e2733] border border-slate-700 rounded-2xl w-full max-w-md p-4 space-y-3 shadow-2xl">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-black text-slate-100">💉 Nuevo Registro Veterinario</h3>
            <button type="button" data-action="closePetEventModal" class="text-slate-400 hover:text-white px-2 py-1 text-sm" aria-label="Cerrar">✕</button>
          </div>
          <div class="space-y-2.5">
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1" for="pet-ev-type">Categoría</label>
              <select id="pet-ev-type" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
                <option value="💉 Vacuna">💉 Vacuna</option>
                <option value="🛡️ Antiparasitario">🛡️ Antiparasitario</option>
                <option value="🩺 Control Vet">🩺 Control Vet</option>
                <option value="🥣 Compra de alimento">🥣 Compra de alimento</option>
                <option value="🛁 Peluquería">🛁 Peluquería</option>
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1" for="pet-ev-title">Descripción</label>
              <input id="pet-ev-title" type="text" placeholder="Ej. Refuerzo Antirrábica, Bravecto" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="pet-ev-date">Fecha</label>
                <input id="pet-ev-date" type="date" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="pet-ev-cost">Costo ($ CLP)</label>
                <input id="pet-ev-cost" type="number" min="0" placeholder="18000" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
              </div>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1" for="pet-ev-recur">Repetición automática</label>
              <select id="pet-ev-recur" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
                <option value="0">Única vez</option>
                <option value="3">Cada 3 meses (antiparasitario)</option>
                <option value="6">Cada 6 meses</option>
                <option value="12">Anual (vacuna)</option>
              </select>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-900/70 border border-slate-700/70 space-y-2">
              <label class="flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                <input id="pet-ev-add-finance" type="checkbox" data-toggle-target="pet-ev-finance-profile-box" class="w-4 h-4 accent-emerald-500 rounded">
                <span>💸 Incorporar este gasto a Finanzas</span>
              </label>
              <div id="pet-ev-finance-profile-box" class="hidden">
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="pet-ev-finance-profile">¿A qué perfil de Finanzas?</label>
                <select id="pet-ev-finance-profile" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-100"></select>
              </div>
            </div>
            <button type="button" data-action="savePetEventForm" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black shadow active:scale-95">Guardar Registro</button>
          </div>
        </div>
      </div>`;
