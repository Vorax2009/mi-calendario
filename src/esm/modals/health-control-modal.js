export const MODAL_ID = 'healthControlModal';
export const html = `
  <div id="healthControlModal" class="fixed inset-0 z-[70] bg-slate-950/80 hidden items-center justify-center p-4">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#1e293b] p-4 text-slate-100 shadow-2xl">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3 mb-3">
        <h3 id="healthControlModalTitle" class="font-bold text-sm flex items-center gap-2"><i class="fa-solid fa-calendar-check text-indigo-300"></i><span>Nuevo control de salud</span></h3>
        <button type="button" data-action="closeHealthControlForm" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form data-submit="saveHealthControl" data-pass="event" class="space-y-3">
        <div id="healthControlPatientSelectWrap" class="hidden">
          <label for="healthControlPatientSelect" class="block text-[11px] font-semibold text-indigo-300 mb-1">👤 Perfil de Salud</label>
          <select id="healthControlPatientSelect" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400"></select>
        </div>
        <div>
          <label for="healthControlPerson" class="block text-[11px] font-semibold text-slate-300 mb-1">Nombre de la persona</label>
          <input id="healthControlPerson" type="text" required maxlength="100" placeholder="Persona que tendrá el control" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400">
        </div>
        <div>
          <label for="healthControlLocation" class="block text-[11px] font-semibold text-slate-300 mb-1">Lugar del control</label>
          <input id="healthControlLocation" type="text" maxlength="150" placeholder="Ej. Centro médico, clínica o dirección" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400">
        </div>
        <fieldset>
          <legend class="block text-[11px] font-bold text-slate-300 mb-1.5">Tipo de control</legend>
          <div class="grid grid-cols-3 gap-2">
            <label class="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 p-2 text-xs text-slate-200 cursor-pointer hover:border-indigo-500/50 transition-all select-none">
              <input type="checkbox" name="healthControlType" value="appointment" class="accent-indigo-500 w-4 h-4 rounded">
              <span class="font-bold text-[11px]">Cita médica</span>
            </label>
            <label class="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 p-2 text-xs text-slate-200 cursor-pointer hover:border-indigo-500/50 transition-all select-none">
              <input type="checkbox" name="healthControlType" value="exam" class="accent-indigo-500 w-4 h-4 rounded">
              <span class="font-bold text-[11px]">Examen</span>
            </label>
            <label class="flex items-center justify-center gap-1.5 rounded-lg border border-indigo-500/60 bg-slate-900 p-2 text-xs text-slate-200 cursor-pointer hover:border-indigo-400 transition-all select-none">
              <input type="checkbox" name="healthControlType" value="other" id="healthControlTypeOtherCheckbox" data-change="handleHealthControlTypeOtherChange" data-action="handleHealthControlTypeOtherChange" class="accent-indigo-500 w-4 h-4 rounded">
              <span class="font-bold text-[11px] text-indigo-300">Otros</span>
            </label>
          </div>
          <!-- Campo dinámico para especificar si se selecciona Otros -->
          <div id="healthControlOtherTypeContainer" class="hidden mt-2 p-2.5 rounded-lg bg-indigo-950/30 border border-indigo-500/40">
            <label for="healthControlOtherTypeText" class="block text-[11px] font-bold text-indigo-300 mb-1">
              <i class="fa-solid fa-pen-to-square mr-1"></i> Especificar tipo de control:
            </label>
            <input id="healthControlOtherTypeText" type="text" maxlength="100" placeholder="Ej. Dental, Kinesiología, Terapia, Nutrición..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400">
          </div>
        </fieldset>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="healthControlDate" class="block text-[11px] font-semibold text-slate-300 mb-1">Fecha</label>
            <input id="healthControlDate" type="date" required class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400">
          </div>
          <div>
            <label for="healthControlTime" class="block text-[11px] font-semibold text-slate-300 mb-1">Hora</label>
            <input id="healthControlTime" type="time" required class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400">
          </div>
        </div>
        <div>
          <label for="healthControlNotes" class="block text-[11px] font-semibold text-slate-300 mb-1">Notas</label>
          <textarea id="healthControlNotes" rows="3" maxlength="500" placeholder="Detalles adicionales..." class="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-400 resize-none"></textarea>
        </div>
          <div class="bg-slate-900/90 p-2.5 rounded-lg border border-amber-500/30 space-y-2">
            <label class="flex items-center justify-between gap-2 cursor-pointer select-none">
              <span class="text-[11px] font-bold text-amber-300 flex items-center gap-1.5"><span>🔔</span> Activar alarma</span>
              <input type="checkbox" id="healthControlAlarmEnabled" data-toggle-target="healthControlAlarmTimeWrap" class="w-4 h-4 accent-amber-500 rounded cursor-pointer">
            </label>
            <div id="healthControlAlarmTimeWrap" class="hidden flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
              <label for="healthControlAlarmTime" class="text-[11px] font-semibold text-slate-300">Hora de la alarma:</label>
              <input type="time" id="healthControlAlarmTime" value="08:00" class="bg-slate-950 text-amber-200 border border-slate-700 rounded-md px-2 py-1 text-xs font-mono font-bold focus:outline-none focus:border-amber-400">
            </div>
          </div>
        <div class="flex gap-2 pt-1">
          <button type="button" data-action="closeHealthControlForm" class="flex-1 py-2 rounded-lg border border-slate-700 text-slate-300 font-bold text-xs">Cancelar</button>
          <button type="submit" class="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs">Guardar control</button>
        </div>
      </form>
    </section>
  </div>
`;
