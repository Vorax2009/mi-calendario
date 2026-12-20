export const MODAL_ID = 'babyControlModal';
export const html = `
  <div id="babyControlModal" class="fixed inset-0 z-[80] bg-slate-950/80 hidden items-center justify-center p-4" data-backdrop-close="closeBabyControlModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-indigo-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <h3 class="font-bold text-sm flex items-center gap-2 text-indigo-300">
          <i class="fa-solid fa-calendar-check text-indigo-400"></i>
          <span id="babyControlModalTitle">Agendar Control Médico</span>
        </h3>
        <button type="button" data-action="closeBabyControlModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="babyControlModalForm" data-submit="saveBabyControlFromModal" data-pass="event" class="space-y-3">
        <input type="hidden" id="babyControlModalEditId" value="">
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Bebé</label>
          <input type="text" id="babyControlModalBabyName" readonly class="w-full bg-slate-900/80 text-sky-300 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none cursor-default" aria-label="Nombre del bebé">
        </div>

        <div>
          <label for="babyControlModalSpecialty" class="block text-[11px] font-semibold text-slate-300 mb-1">Tipo de Control Médico / Especialidad</label>
          <select id="babyControlModalSpecialty" data-change="handleBabyControlModalSpecialtyChange" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-indigo-400">
            <option value="cita_medica">🩺 Cita médica (Pediatría / Control Sano)</option>
            <option value="examenes">🔬 Exámenes (Laboratorio / Sangre / Imágenes)</option>
            <option value="nutricionista">🥗 Nutricionista</option>
            <option value="dentista">🦷 Dentista / Odontopediatría</option>
            <option value="traumatologo">🦴 Traumatólogo</option>
            <option value="otro">📋 Otro especialista médico...</option>
          </select>
        </div>

        <div id="babyControlModalCustomContainer" class="hidden">
          <label for="babyControlModalCustomText" class="block text-[11px] font-semibold text-indigo-300 mb-1">
            <i class="fa-solid fa-pen-to-square mr-1"></i> Especificar Especialidad:
          </label>
          <input type="text" id="babyControlModalCustomText" placeholder="Ej. Kinesiología, Oftalmología, Broncopulmonar..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400">
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyControlModalDate" class="block text-[11px] font-semibold text-slate-300 mb-1">Fecha del control</label>
            <input type="date" id="babyControlModalDate" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400 font-mono font-bold">
          </div>
          <div>
            <label for="babyControlModalTime" class="block text-[11px] font-semibold text-slate-300 mb-1">Hora</label>
            <input type="time" id="babyControlModalTime" required value="10:00" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400 font-mono font-bold">
          </div>
        </div>

        <div>
          <label for="babyControlModalDoctor" class="block text-[11px] font-semibold text-slate-300 mb-1">Profesional / Centro Médico <span class="text-slate-500 font-normal">(Opcional)</span></label>
          <input type="text" id="babyControlModalDoctor" placeholder="Ej. Dra. Carmen Silva - Clínica o Cesfam" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400">
        </div>

        <div>
          <label for="babyControlModalNotes" class="block text-[11px] font-semibold text-slate-300 mb-1">Notas / Indicaciones previas <span class="text-slate-500 font-normal">(Opcional)</span></label>
          <textarea id="babyControlModalNotes" rows="2" placeholder="Ej. Llevar exámenes de sangre y carnet de control..." class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-400 resize-none"></textarea>
        </div>

          <div class="bg-slate-900/90 p-2.5 rounded-lg border border-amber-500/30 space-y-2">
            <label class="flex items-center justify-between gap-2 cursor-pointer select-none">
              <span class="text-[11px] font-bold text-amber-300 flex items-center gap-1.5"><span>🔔</span> Activar alarma</span>
              <input type="checkbox" id="babyControlModalAlarmEnabled" data-toggle-target="babyControlModalAlarmTimeWrap" class="w-4 h-4 accent-amber-500 rounded cursor-pointer">
            </label>
            <div id="babyControlModalAlarmTimeWrap" class="hidden flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
              <label for="babyControlModalAlarmTime" class="text-[11px] font-semibold text-slate-300">Hora de la alarma:</label>
              <input type="time" id="babyControlModalAlarmTime" value="08:00" class="bg-slate-950 text-amber-200 border border-slate-700 rounded-md px-2 py-1 text-xs font-mono font-bold focus:outline-none focus:border-amber-400">
            </div>
          </div>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" data-action="closeBabyControlModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-calendar-check"></i>
            <span>Agendar Control</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
