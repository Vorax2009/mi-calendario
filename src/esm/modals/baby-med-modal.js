export const MODAL_ID = 'babyMedModal';
export const html = `
  <div id="babyMedModal" class="fixed inset-0 z-[80] bg-slate-950/80 hidden items-center justify-center p-4" data-backdrop-close="closeBabyMedModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-blue-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <h3 class="font-bold text-sm flex items-center gap-2 text-blue-300">
          <i class="fa-solid fa-pills text-blue-400"></i>
          <span id="babyMedModalTitle">Registrar Medicamento</span>
        </h3>
        <button type="button" data-action="closeBabyMedModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="babyMedModalForm" data-submit="saveBabyMedFromModal" data-pass="event" class="space-y-3">
        <input type="hidden" id="babyMedModalEditId" value="">
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Bebé</label>
          <input type="text" id="babyMedModalBabyName" readonly class="w-full bg-slate-900/80 text-sky-300 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none cursor-default" aria-label="Nombre del bebé">
        </div>

        <div>
          <label for="babyMedModalName" class="block text-[11px] font-semibold text-slate-300 mb-1">Nombre del Medicamento</label>
          <input type="text" id="babyMedModalName" required list="commonMedsList" autocomplete="off" placeholder="Ej. Paracetamol, Ibuprofeno, Vitamina D3..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-400">
        </div>

        <!-- Dosis y Unidad + Frasco / Presentación -->
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyMedModalDose" class="block text-[11px] font-semibold text-slate-300 mb-1">Dosis indicada</label>
            <div class="flex space-x-1">
              <input type="number" step="any" id="babyMedModalDose" data-input="calculateBabyDoseHelper" required placeholder="Ej. 70" class="w-2/3 bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-400">
              <select id="babyMedModalDoseUnit" data-change="calculateBabyDoseHelper" class="w-1/3 bg-slate-950 border border-slate-700 rounded-lg px-1 py-2 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-blue-400" aria-label="Unidad de dosis">
                <option value="mg">mg</option>
                <option value="ml">ml</option>
                <option value="gotas">gotas</option>
                <option value="g">g</option>
                <option value="mcg">mcg</option>
                <option value="UI">UI</option>
              </select>
            </div>
          </div>

          <div>
            <label for="babyMedModalFormType" class="block text-[11px] font-semibold text-slate-300 mb-1">Frasco / Presentación</label>
            <input type="text" id="babyMedModalFormType" data-input="calculateBabyDoseHelper" placeholder="Ej. 100mg/1ml o 500mg/comp" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-400">
          </div>
        </div>

        <!-- Calculadora dinámica visual para Bebé -->
        <div id="babyDoseCalcResult" class="hidden p-2 rounded-lg bg-blue-950/60 border border-blue-800/60 text-[11px] text-blue-300 space-y-0.5">
          <div class="flex items-center gap-1 font-bold text-blue-400">
            <i class="fa-solid fa-calculator"></i>
            <span>Cálculo automático:</span>
          </div>
          <p id="babyDoseCalcText" class="font-semibold text-xs">--</p>
        </div>

        <!-- Horario Inicial & Frecuencia -->
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyMedModalTime" class="block text-[11px] font-semibold text-slate-300 mb-1">1ª Hora de toma</label>
            <input type="time" id="babyMedModalTime" required value="08:00" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-center text-slate-100 focus:outline-none focus:border-blue-400 font-mono font-bold">
          </div>
          <div>
            <label for="babyMedModalFrequency" class="block text-[11px] font-semibold text-slate-300 mb-1">Frecuencia</label>
            <select id="babyMedModalFrequency" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-blue-400">
              <option value="3">Cada 3 horas</option>
              <option value="4">Cada 4 horas</option>
              <option value="6">Cada 6 horas</option>
              <option value="8" selected>Cada 8 horas</option>
              <option value="9">Cada 9 horas</option>
              <option value="12">Cada 12 horas</option>
              <option value="24">Cada 24h (Diario)</option>
              <option value="48">Cada 48h (Cada 2 días)</option>
              <option value="168">Cada 7 días (Semanal)</option>
            </select>
          </div>
        </div>

        <!-- Fecha Inicio & Duración -->
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyMedModalStartDate" class="block text-[11px] font-semibold text-slate-300 mb-1">Fecha de inicio</label>
            <input type="date" id="babyMedModalStartDate" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-400 font-mono font-bold">
          </div>
          <div>
            <label for="babyMedModalDuration" class="block text-[11px] font-semibold text-slate-300 mb-1">Duración (días)</label>
            <input type="number" id="babyMedModalDuration" min="1" max="365" value="7" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-400 font-bold">
          </div>
        </div>

        <div>
          <label for="babyMedModalNotes" class="block text-[11px] font-semibold text-slate-300 mb-1">Motivo / Indicaciones <span class="text-slate-500 font-normal">(Opcional)</span></label>
          <input type="text" id="babyMedModalNotes" placeholder="Ej. Para fiebre > 38°C, dar junto con la leche..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-400">
        </div>

          <div class="bg-slate-900/90 p-2.5 rounded-lg border border-amber-500/30">
            <label class="flex items-center justify-between gap-2 cursor-pointer select-none">
              <div>
                <span class="text-[11px] font-bold text-amber-300 flex items-center gap-1.5"><span>🔔</span> Activar alarma en cada toma</span>
                <span class="block text-[11px] text-slate-400">Sonará a la hora exacta de cada toma programada.</span>
              </div>
              <input type="checkbox" id="babyMedModalAlarmEnabled" class="w-4 h-4 accent-amber-500 rounded cursor-pointer shrink-0">
            </label>
          </div>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" data-action="closeBabyMedModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-pills"></i>
            <span>Guardar Tratamiento</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
