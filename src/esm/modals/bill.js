/**
 * HTML diferido para #bill-modal (extraído de index.html en v376).
 */
export const html = `      <div id="bill-modal" class="hidden fixed inset-0 z-[85] bg-slate-950/80 flex items-start pt-6 sm:items-center sm:pt-3 justify-center p-3 overflow-y-auto">
        <div class="bg-[#1e2733] border border-slate-700 rounded-2xl w-full max-w-md p-4 space-y-3 shadow-2xl">
          <div class="flex items-center justify-between">
            <h3 id="bill-modal-title" class="text-sm font-black text-slate-100">💸 Nueva Cuenta</h3>
            <button type="button" data-action="closeBillModal" class="text-slate-400 hover:text-white px-2 py-1 text-sm" aria-label="Cerrar">✕</button>
          </div>
          <input type="hidden" id="bill-edit-id" value="">
          <div class="space-y-2.5">
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1" for="bill-input-name">Nombre de la cuenta</label>
              <input id="bill-input-name" type="text" placeholder="Ej. Luz, Agua, Internet, Dividendo" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="bill-input-amount">Monto ($ CLP)</label>
                <div class="flex gap-1.5">
                  <input id="bill-input-amount" type="number" min="0" step="any" placeholder="29990" class="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
                  <select id="bill-input-currency" class="bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-xs font-bold text-emerald-300 focus:outline-none"><option value="CLP">CLP</option><option value="USD">USD</option><option value="EUR">EUR</option></select>
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="bill-input-due">Fecha vencimiento</label>
                <input id="bill-input-due" type="date" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="bill-input-cat">Categoría</label>
                <select id="bill-input-cat" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
                  <option value="⚡ Servicios">⚡ Servicios</option>
                  <option value="🏠 Hogar">🏠 Hogar</option>
                  <option value="📱 Telecom">📱 Telecom</option>
                  <option value="💳 Tarjetas">💳 Tarjetas</option>
                  <option value="📺 Suscripciones">📺 Suscripciones</option>
                  <option value="🐾 Mascotas">🐾 Mascotas</option>
                  <option value="🧾 Otros">🧾 Otros</option>
                </select>
              </div>
              <div class="flex items-end pb-2">
                <label class="flex items-center gap-2 text-xs text-slate-200 font-semibold cursor-pointer">
                  <input id="bill-input-recurring" type="checkbox" checked class="accent-emerald-500">
                  Recurrente mensual
                </label>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="bill-input-inst-cur">Cuota actual (opcional)</label>
                <input id="bill-input-inst-cur" type="number" min="1" placeholder="Ej. 1" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="bill-input-inst-tot">Total cuotas (deja de clonar al llegar)</label>
                <input id="bill-input-inst-tot" type="number" min="1" placeholder="Ej. 12" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100">
              </div>
            </div>
            <label class="flex items-center gap-2 text-[11px] text-amber-200 font-semibold cursor-pointer bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
              <input id="bill-input-variable" type="checkbox" class="accent-amber-500">
              <span>~ Monto variable (resaltar como «por confirmar» al clonar al mes siguiente)</span>
            </label>
            <label class="flex items-center gap-2 text-[11px] text-slate-300 font-semibold cursor-pointer bg-slate-900/70 border border-slate-700/60 rounded-xl px-3 py-2">
              <input id="bill-input-shared" type="checkbox" checked class="accent-emerald-500">
              <span>☁️ Compartir cuando Finanzas esté en una sala (desmarca para cuenta personal)</span>
            </label>
            <button type="button" data-action="saveBillForm" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow active:scale-95">Guardar Cuenta</button>
          </div>
        </div>
      </div>`;
