/**
 * HTML diferido para #health-patient-modal (extraído de index.html en v377).
 */
export const html = `  <div id="health-patient-modal" class="ot-v117-modal-bg hidden" data-backdrop-close="closePatientProfileModal">
    <div role="dialog" aria-modal="true" aria-label="Perfil de paciente" class="ot-v117-card p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <span id="health-patient-modal-title" class="text-sm font-black text-sky-300">🧑 Nuevo Paciente</span>
        <button type="button" data-action="closePatientProfileModal" class="text-slate-400 hover:text-white px-2 py-0.5 text-sm font-bold" aria-label="Cerrar">✕</button>
      </div>
      <input type="hidden" id="health-patient-edit-id" value="">
      <div class="space-y-2.5">
        <div>
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1" for="health-patient-name">Nombre del paciente</label>
            <input id="health-patient-name" type="text" placeholder="Ej. Yo, Mamá, Papá" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
          </div>
          <div class="hidden">
            <label class="block text-[11px] font-bold text-slate-400 mb-1" for="health-patient-emoji">Ícono</label>
            <select id="health-patient-emoji" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-100">
              <option value="🧑">🧑 Adulto</option>
              <option value="👩">👩 Mujer</option>
              <option value="👨">👨 Hombre</option>
              <option value="👵">👵 Abuela</option>
              <option value="👴">👴 Abuelo</option>
              <option value="👧">👧 Niña</option>
              <option value="👦">👦 Niño</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-400 mb-1" for="health-patient-blood">Grupo sanguíneo (opcional)</label>
          <input id="health-patient-blood" type="text" placeholder="Ej. O+, A-" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-400 mb-1">Avatar ilustrado</label>
          <input type="hidden" id="health-patient-avatar-id" value="emoji">
          <div id="health-patient-avatar-grid" class="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-0.5"></div>
        </div>
        <label class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 cursor-pointer">
          <div class="min-w-0">
            <div class="text-xs font-bold text-slate-100">📅 Mostrar en el calendario</div>
            <div class="text-[11px] text-slate-400">Ver sus medicamentos y controles en la agenda principal</div>
          </div>
          <input id="health-patient-show-cal" type="checkbox" checked class="w-4 h-4 accent-sky-500 shrink-0">
        </label>
                <div class="p-2.5 rounded-xl bg-slate-900/70 border border-rose-500/30 space-y-2">
          <label class="flex items-center justify-between gap-2 cursor-pointer">
            <div>
              <div class="text-xs font-bold text-rose-200">🌸 Activar calendario menstrual</div>
              <div class="text-[11px] text-slate-400">Opcional: seguimiento de ciclo, síntomas y ventana fértil</div>
            </div>
            <input id="hp-cycle-enabled" type="checkbox" data-toggle-target="hp-cycle-opts" class="w-4 h-4 accent-rose-500 shrink-0">
          </label>
          <div id="hp-cycle-opts" class="hidden space-y-2 pt-1 border-t border-slate-800">
            <div class="grid grid-cols-3 gap-2">
              <div class="col-span-1">
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="hp-cycle-goal">Objetivo</label>
                <select id="hp-cycle-goal" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-100">
                  <option value="track">Seguir ciclo</option>
                  <option value="fertile">Ventana fértil</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="hp-cycle-len">Ciclo (días)</label>
                <input id="hp-cycle-len" type="number" min="21" max="40" value="28" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-100">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1" for="hp-period-len">Periodo (días)</label>
                <input id="hp-period-len" type="number" min="2" max="10" value="5" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-100">
              </div>
            </div>
            <label class="flex items-center gap-2 text-[11px] font-semibold text-slate-200 cursor-pointer">
              <input id="hp-cycle-private" type="checkbox" checked class="w-4 h-4 accent-emerald-500 shrink-0">
              <span>🔒 Privado (solo en este celular, no compartir en Salas)</span>
            </label>
          </div>
        </div>
        <button type="button" data-action="savePatientProfileForm"  class="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black shadow active:scale-95">Guardar Paciente</button>
        <button type="button" id="health-patient-add-another-btn" data-action="openMasterProfileModal" data-arg="false" class="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/40 text-xs font-bold active:scale-95">+ Agregar otro paciente</button>
      </div>
    </div>
  </div>`;
