export const MODAL_ID = 'medModal';
export const html = `
  <div id="medModal" style="z-index: 80;" class="fixed inset-0 z-[80] bg-slate-950/80 flex items-center justify-center p-3 hidden transition-opacity">
    <div class="bg-[#1e293b] text-slate-100 w-full max-w-md rounded-xl border border-slate-700/70 p-4 space-y-3 shadow-2xl max-h-[92vh] overflow-y-auto">
      
      <div class="flex items-center justify-between border-b border-slate-700/60 pb-2">
        <h3 id="medModalTitle" class="font-bold text-sm text-slate-100 flex items-center gap-2">
          <i class="fa-solid fa-pills text-blue-400"></i>
          <span>Registrar Medicamento</span>
        </h3>
        <button data-action="closeMedModal" class="text-slate-400 hover:text-white p-1" aria-label="Cerrar">
          <i class="fa-solid fa-xmark text-sm"></i>
        </button>
      </div>

      <form id="medForm" data-submit="handleMedFormSubmit" data-pass="event" class="space-y-3">
        <input type="hidden" id="medId">
        <div id="medPatientSelectWrap" class="hidden">
          <label for="medPatientSelect" class="block text-[11px] font-semibold text-sky-300 mb-1">👤 Perfil de Salud</label>
          <select id="medPatientSelect" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-blue-400"></select>
        </div>

        <!-- Paciente -->
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Paciente (opcional)</label>
          <input type="text" id="medPerson" autocomplete="off" maxlength="60" placeholder="Ej. Juan Pérez" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-blue-400" aria-label="Paciente">
        </div>

        <!-- Nombre -->
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Nombre del Medicamento</label>
          <input type="text" id="medName" required list="commonMedsList" autocomplete="off" placeholder="Ej. Omeprazol, Paracetamol" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-blue-400" aria-label="Nombre del medicamento">
          <datalist id="commonMedsList">
            <option value="Paracetamol Gotas">
            <option value="Ibuprofeno Jarabe">
            <option value="Vitamina D3 (ACD)">
            <option value="Sulfato Ferroso (Hierro)">
            <option value="Simeticona (Flapex / Espaven)">
            <option value="Probióticos (BioGaia / Perenteryl)">
            <option value="Amoxicilina Suspensión">
            <option value="Desloratadina Jarabe">
            <option value="Clorfenamina">
            <option value="Suero Fisiológico Nasal">
            <option value="Paracetamol">
            <option value="Ibuprofeno">
            <option value="Omeprazol">
            <option value="Amoxicilina">
            <option value="Losartán">
            <option value="Enalapril">
            <option value="Metformina">
            <option value="Atorvastatina">
            <option value="Sertralina">
            <option value="Clonazepam">
            <option value="Alprazolam">
            <option value="Loratadina">
            <option value="Cetirizina">
            <option value="Salbutamol">
            <option value="Prednisona">
            <option value="Ketorolaco">
            <option value="Naproxeno">
            <option value="Azitromicina">
            <option value="Ciprofloxacino">
            <option value="Tramadol">
            <option value="Buscapina (Escopolamina)">
            <option value="Ácido Acetilsalicílico (Aspirina)">
            <option value="Levotiroxina">
            <option value="Amlodipino">
            <option value="Furosemida">
          </datalist>
        </div>

        <!-- Dosis y Unidad -->
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-[11px] font-semibold text-slate-300 mb-1">Dosis indicada</label>
            <div class="flex space-x-1">
              <input type="number" step="any" id="medDoseVal" data-input="calculateDoseHelper" required placeholder="Ej. 70" class="w-2/3 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-blue-400" aria-label="Dosis indicada">
              <select id="medDoseUnit" data-change="calculateDoseHelper" class="w-1/3 bg-slate-900 border border-slate-700 rounded-lg px-1 py-1.5 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-blue-400" aria-label="Unidad de dosis">
                <option value="mg">mg</option>
                <option value="ml">ml</option>
                <option value="g">g</option>
                <option value="mcg">mcg</option>
                <option value="UI">UI</option>
                <option value="gotas">gotas</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-[11px] font-semibold text-slate-300 mb-1">Frasco / Presentación</label>
            <input type="text" id="medFormType" data-input="calculateDoseHelper" placeholder="Ej. 100mg/1ml o 500mg/comprimido" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-blue-400" aria-label="Frasco o presentación">
          </div>
        </div>

        <!-- Calculadora dinámica visual -->
        <div id="doseCalcResult" class="hidden p-2 rounded-lg bg-blue-950/60 border border-blue-800/60 text-[11px] text-blue-300 space-y-0.5">
          <div class="flex items-center gap-1 font-bold text-blue-400">
            <i class="fa-solid fa-calculator"></i>
            <span>Cálculo automático:</span>
          </div>
          <p id="doseCalcText" class="font-semibold text-xs">--</p>
        </div>

        <!-- Horario Inicial & Frecuencia -->
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-[11px] font-semibold text-slate-300 mb-1">1ª Hora Toma</label>
            <input type="time" id="medTime" required class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-center font-mono text-slate-100 focus:outline-none focus:border-blue-400" aria-label="Hora de la primera toma">
          </div>

          <div>
            <label class="block text-[11px] font-semibold text-slate-300 mb-1">Frecuencia</label>
            <select id="medFrequency" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-blue-400" aria-label="Frecuencia">
              <option value="3">Cada 3 horas</option>
              <option value="4">Cada 4 horas</option>
              <option value="6">Cada 6 horas</option>
              <option value="8">Cada 8 horas</option>
              <option value="9">Cada 9 horas</option>
              <option value="12">Cada 12 horas</option>
              <option value="24" selected>Cada 24h (Diario)</option>
              <option value="48">Cada 48h (Cada 2 días)</option>
              <option value="168">Cada 7 días (Semanal)</option>
            </select>
          </div>
        </div>

        <!-- Fecha Inicio & Duración -->
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-[11px] font-semibold text-slate-300 mb-1">Fecha de Inicio</label>
            <input type="date" id="medStartDate" required class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-blue-400" aria-label="Fecha de inicio">
          </div>

          <div>
            <label class="block text-[11px] font-semibold text-slate-300 mb-1">Duración (Días)</label>
            <input type="number" id="medDuration" value="7" min="1" max="365" required class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-blue-400" aria-label="Duración en días">
          </div>
        </div>

        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Dosis restantes en envase (opcional — alerta al quedar ≤ 3)</label>
          <input type="number" id="medStockRemaining" min="0" max="999" placeholder="Ej. 20 (se descuenta al marcar cada toma)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-blue-400" aria-label="Dosis restantes">
        </div>

        <!-- Notas / Indicaciones -->
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Notas / Indicaciones Médicas</label>
          <textarea id="medNotes" rows="2" placeholder="Ej. Tomar en ayunas..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-slate-100 focus:outline-none focus:border-blue-400 resize-none" aria-label="Notas e indicaciones médicas"></textarea>
        </div>

          <div class="bg-slate-900/90 p-2.5 rounded-lg border border-amber-500/30">
            <label class="flex items-center justify-between gap-2 cursor-pointer select-none">
              <div>
                <span class="text-[11px] font-bold text-amber-300 flex items-center gap-1.5"><span>🔔</span> Activar alarma en cada toma</span>
                <span class="block text-[11px] text-slate-400">Sonará a la hora exacta de cada toma programada.</span>
              </div>
              <input type="checkbox" id="medAlarmEnabled" class="w-4 h-4 accent-amber-500 rounded cursor-pointer shrink-0">
            </label>
          </div>

        <!-- Botones -->
        <div class="flex space-x-2 pt-2">
          <button type="button" data-action="closeMedModal" class="flex-1 py-2 rounded-lg border border-slate-700 text-slate-300 font-bold text-xs">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md">
            Guardar
          </button>
        </div>
      </form>

    </div>
  </div>
`;
