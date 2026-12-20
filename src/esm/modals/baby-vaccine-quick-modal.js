export const MODAL_ID = 'babyVaccineQuickModal';
export const html = `
  <div id="babyVaccineQuickModal" class="fixed inset-0 z-[82] bg-slate-950/80 hidden items-center justify-center p-4" data-backdrop-close="closeBabyVaccineQuickModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-emerald-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <h3 class="font-bold text-sm flex items-center gap-2 text-emerald-300">
          <i class="fa-solid fa-syringe text-emerald-400"></i>
          <span id="babyVaccineQuickModalTitle">Registrar Vacuna con Fecha</span>
        </h3>
        <button type="button" data-action="closeBabyVaccineQuickModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="babyVaccineQuickModalForm" data-submit="saveBabyVaccineFromQuickModal" data-pass="event" class="space-y-3">
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Bebé</label>
          <input type="text" id="babyVaccineQuickBabyName" readonly class="w-full bg-slate-900/80 text-sky-300 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none cursor-default" aria-label="Nombre del bebé">
        </div>

        <div>
          <label for="babyVaccineQuickSelect" class="block text-[11px] font-semibold text-slate-300 mb-1">Seleccionar Vacuna</label>
          <select id="babyVaccineQuickSelect" data-change="handleBabyVaccineQuickSelectChange" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-emerald-400">
          </select>
        </div>

        <div id="babyVaccineQuickCustomContainer" class="hidden space-y-2 p-2.5 rounded-xl bg-slate-900/90 border border-emerald-500/40">
          <div>
            <label for="babyVaccineQuickCustomName" class="block text-[11px] font-semibold text-emerald-300 mb-1">Nombre de la nueva vacuna</label>
            <input type="text" id="babyVaccineQuickCustomName" placeholder="Ej. Influenza, Meningococo B, COVID..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
          </div>
          <div>
            <label for="babyVaccineQuickCustomAge" class="block text-[11px] font-semibold text-slate-300 mb-1">Edad o Dosis correspondiente</label>
            <input type="text" id="babyVaccineQuickCustomAge" placeholder="Ej. 6 meses, Campaña anual, 1ª Dosis..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
          </div>
        </div>

        <div>
          <label for="babyVaccineQuickDate" class="block text-[11px] font-semibold text-slate-300 mb-1">📅 Fecha de Aplicación</label>
          <input type="date" id="babyVaccineQuickDate" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-400 font-mono font-bold">
        </div>

        <div>
          <label for="babyVaccineQuickLocation" class="block text-[11px] font-semibold text-slate-300 mb-1">🏥 Lugar / Centro de Salud <span class="text-slate-500 font-normal">(Opcional)</span></label>
          <input type="text" id="babyVaccineQuickLocation" placeholder="Ej. CESFAM, Vacunatorio Clínica..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
        </div>

        <div>
          <label for="babyVaccineQuickNotes" class="block text-[11px] font-semibold text-slate-300 mb-1">📝 Lote / Observaciones <span class="text-slate-500 font-normal">(Opcional)</span></label>
          <input type="text" id="babyVaccineQuickNotes" placeholder="Ej. Lote #A45, brazo izquierdo, sin reacción..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-400">
        </div>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" id="babyVaccineQuickUnmarkBtn" data-action="unmarkBabyVaccineFromQuickModal" class="hidden py-2.5 px-3 bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-700/50 rounded-xl text-xs font-bold transition-all active:scale-95">
            Marcar Pendiente
          </button>
          <button type="button" data-action="closeBabyVaccineQuickModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-syringe"></i>
            <span>Guardar Vacuna</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
