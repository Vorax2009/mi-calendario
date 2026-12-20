export const MODAL_ID = 'day-detail-modal';
export const html = `
  <div id="day-detail-modal" class="fixed inset-0 bg-slate-950/80 hidden items-center justify-center p-3 z-50 transition-opacity overflow-y-auto">
    <div class="bg-[#1e293b] text-slate-100 rounded-xl max-w-md w-full p-4 shadow-2xl flex flex-col font-sans border border-slate-700/70 max-h-[92vh] my-auto">
      
      <!-- Modal Header -->
      <div class="text-slate-100 px-1 pb-3 mb-2 font-bold text-lg md:text-xl tracking-wide flex justify-between items-center border-b border-slate-700/60">
        <span class="flex items-center gap-2">
          <i class="fa-solid fa-tags text-teal-400"></i>
          <span id="modal-title-text">Notas Asignadas</span>
        </span>
        <span id="modal-date-format" class="text-teal-400 font-semibold text-base bg-slate-800 px-2.5 py-1 rounded-md border border-slate-700">7/12/26</span>
      </div>

      <!-- VISTA 1: LISTA DE ETIQUETAS -->
      <div id="modal-view-list" class="flex-1 flex flex-col overflow-hidden">
        <div class="flex-1 overflow-y-auto space-y-2 my-2 pr-1 max-h-64" id="modal-notes-list">
          <!-- Dynamic Content -->
        </div>

        <div id="day-add-actions" class="grid grid-cols-3 gap-2 mt-2">
          <button type="button" id="day-add-birthdays-btn" data-action="showCreateFormInModal" class="py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-lg font-bold text-[11px] tracking-wide transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5" title="Crear nueva nota o evento en este día">
            <i class="fa-solid fa-plus text-[11px]"></i>
            <span>Nota/Evento</span>
          </button>
          <button type="button" id="day-add-turns-btn" data-premium-feature="turns" data-action="showCreateShiftFormInModal" class="py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-bold text-[11px] tracking-wide transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5">
            <span>🕒</span>
            <span>Turno</span>
          </button>
          <button type="button" id="day-add-meds-btn" data-premium-feature="meds" data-action="openHealthRegistrationChooserFromDay" class="py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-[11px] tracking-wide transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5" title="Registrar medicamento o control de salud">
            <span>❤️‍🩹</span>
            <span>Salud</span>
          </button>
        </div>
        <button id="paste-note-button" type="button" data-action="pasteNoteToCurrentDay" class="hidden w-full min-h-11 mt-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs tracking-wide transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 touch-manipulation">
          <i class="fa-solid fa-paste"></i>
          <span>Pegar nota</span>
        </button>
      </div>

      <div id="modal-view-note-preview" class="hidden flex-1 flex-col overflow-y-auto">
        <div id="note-preview-content" class="space-y-3 my-2"></div>
        <button type="button" data-action="showListInModal" class="w-full mt-2 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-bold text-xs tracking-wide transition-all">
          Volver a Notas Asignadas
        </button>
      </div>

      <!-- VISTA 2: FORMULARIO DE CREACIÓN/EDICIÓN -->
      <div id="modal-view-form" class="hidden flex-1 flex-col overflow-y-auto pr-1">
        <input type="hidden" id="editing-note-id" value="">
        <input type="hidden" id="is-event-form" value="false">
        <div class="bg-slate-800/90 p-3 rounded-lg border border-slate-700/60 my-2 space-y-3">
          
          <!-- SELECTOR DE TIPO: BOTONES DE ICONO COMPACTOS (ARRIBA DEL TÍTULO) -->
          <div id="event-type-options" class="hidden flex-col gap-1 pb-1.5 border-b border-slate-700/60">
            <span class="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">Tipo de evento:</span>
            <div class="grid grid-cols-3 gap-1.5">
              <button type="button" id="event-type-btn-note" data-action="selectFormEventType" data-arg="note" class="py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 transition-all active:scale-95 bg-teal-500/20 border-teal-400 text-teal-300 font-bold shadow-sm ring-1 ring-teal-400/50">
                <i class="fa-solid fa-note-sticky text-xs"></i>
                <span class="text-[11px] tracking-wide">Nota</span>
              </button>
              <button type="button" id="event-type-btn-birthday" data-action="selectFormEventType" data-arg="birthday" class="py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 transition-all active:scale-95 bg-slate-900 border-slate-700/80 text-slate-400 font-medium hover:bg-slate-800 hover:text-slate-200">
                <i class="fa-solid fa-cake-candles text-xs"></i>
                <span class="text-[11px] tracking-wide">Cumpleaños</span>
              </button>
              <button type="button" id="event-type-btn-anniversary" data-action="selectFormEventType" data-arg="anniversary" class="py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 transition-all active:scale-95 bg-slate-900 border-slate-700/80 text-slate-400 font-medium hover:bg-slate-800 hover:text-slate-200">
                <i class="fa-solid fa-champagne-glasses text-xs"></i>
                <span class="text-[11px] tracking-wide">Aniversario</span>
              </button>
            </div>
            <!-- Inputs ocultos para mantener 100% compatibilidad -->
            <input type="radio" name="event-type" id="is-note-checkbox" value="note" class="hidden">
            <input type="radio" name="event-type" id="is-birthday-checkbox" value="birthday" class="hidden">
            <input type="radio" name="event-type" id="is-anniversary-checkbox" value="anniversary" class="hidden">
          </div>

          <div id="note-title-container">
            <label id="new-note-title-label" for="new-note-title" class="text-[11px] text-slate-300 font-semibold mb-1 block">Título de la nota:</label>
            <div class="relative">
              <input type="text" id="new-note-title" data-input="handleTitleInput" data-pass="value" data-focus="handleTitleSuggestions" autocomplete="off" class="w-full bg-slate-900 text-slate-100 border border-slate-700 rounded-lg px-2.5 py-2 text-xs placeholder-slate-500 focus:outline-none focus:border-teal-400 transition-colors" placeholder="Ej. Reunión, Hospital...">
              <!-- Advertencia de cumpleaños duplicado -->
              <p id="bday-duplicate-error" class="hidden text-[11px] text-red-400 font-bold mt-1 flex items-center gap-1">
                <i class="fa-solid fa-circle-xmark"></i> Ya existe un cumpleaños registrado con este nombre. Elige otro nombre.
              </p>
              <!-- Contenedor de Sugerencias de Títulos Anteriores -->
              <div id="title-suggestions-container" class="hidden absolute top-full left-0 right-0 z-50 mt-1 max-h-28 overflow-y-auto bg-slate-900 border border-slate-700 rounded-lg shadow-xl p-1 touch-auto">
                <!-- Sugerencias dinámicas -->
              </div>
            </div>
          </div>

          <div id="note-description-container">
            <label class="text-[11px] text-slate-300 font-semibold mb-1 block">Descripción:</label>
            <textarea id="new-note-textarea" class="w-full bg-slate-900 text-slate-100 border border-slate-700 rounded-lg p-2.5 text-xs placeholder-slate-500 focus:outline-none focus:border-teal-400 resize-none h-14 transition-colors" placeholder="Detalles o notas adicionales..." aria-label="Detalles o notas adicionales"></textarea>
          </div>
          <div id="note-time-container">
            <label for="new-note-time-hour" class="text-[11px] text-slate-300 font-semibold mb-1 block">Hora de la nota (opcional):</label>
            <div class="flex gap-2">
              <select id="new-note-time-hour" aria-label="Hora" data-change="updateNoteTimePreview" class="flex-1 bg-slate-900 text-slate-100 border border-slate-700 rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-teal-400"></select>
              <span class="self-center text-slate-300 font-bold">:</span>
              <select id="new-note-time-minute" aria-label="Minutos" data-change="updateNoteTimePreview" class="flex-1 bg-slate-900 text-slate-100 border border-slate-700 rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-teal-400"></select>
              <select id="new-note-time-period" aria-label="AM o PM" data-change="updateNoteTimePreview" class="hidden flex-1 bg-slate-900 text-slate-100 border border-slate-700 rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-teal-400">
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </select>
            </div>
            <input type="hidden" id="new-note-time" value="">
            <p id="new-note-time-preview" class="hidden text-[11px] text-teal-300 mt-1"></p>
          </div>


          
          <div>
            <div id="note-abbrev-fields">
              <span id="new-note-abbrev-label" class="text-[11px] text-slate-300 font-semibold block mb-1">Abreviatura (Auto si está vacía):</span>
              <input type="text" id="new-note-abbrev" maxlength="6" class="bg-slate-900 text-slate-100 border border-slate-700 rounded-md px-2 py-1 text-xs focus:outline-none focus:border-teal-400 w-full uppercase disabled:opacity-50 disabled:cursor-not-allowed" placeholder="Ej. REU" aria-label="Abreviatura">
            </div>
            <input type="hidden" id="new-note-hours" value="0">
            <input type="hidden" id="new-note-mins" value="0">
          </div>

          <!-- Campos Turnos -->
          <div id="shift-details-container" class="hidden bg-slate-900/90 p-2 rounded-lg border border-slate-700/60 flex-col gap-1.5">
            <input type="checkbox" id="is-shift-checkbox" class="hidden">
            <input type="hidden" id="new-shift-status" value="regular">
            <div class="grid grid-cols-2 gap-1.5 items-end">
              <div id="shift-profile-select-wrap" class="hidden min-w-0">
                <label for="new-shift-profile-id" class="text-[11px] text-purple-300 font-bold block mb-0.5 truncate">👤 Perfil:</label>
                <select id="new-shift-profile-id" class="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-100 focus:outline-none focus:border-purple-400"></select>
              </div>
              <div class="min-w-0">
                <label for="new-shift-date" id="shift-date-label" class="text-[11px] text-slate-300 font-semibold block mb-0.5 flex items-center truncate">
                  <span class="mr-1">🕒</span><span>Fecha:</span>
                </label>
                <input type="text" id="new-shift-date" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="DD/MM/AAAA" data-input="formatBirthdayDateInput" data-pass="el" data-blur="normalizeBirthdayDateInput;updateShiftDateBadge" class="w-full bg-slate-950 text-slate-100 border border-slate-700 rounded px-2 py-1 text-[11px] focus:outline-none focus:border-purple-400 font-mono tracking-wider placeholder:text-slate-500 placeholder:font-sans placeholder:tracking-normal">
              </div>
            </div>
            <div id="special-permission-kind-container" class="hidden">
              <label for="special-permission-kind" class="text-[11px] text-slate-300 font-semibold block mb-1">Tipo de permiso especial:</label>
              <select id="special-permission-kind" data-change="handlePermissionKindChange" class="w-full bg-slate-950 text-slate-100 border border-slate-700 rounded px-2 py-1.5 text-[11px] focus:outline-none focus:border-purple-400 font-bold">
                <option value="">Selecciona el tipo de permiso</option>
                <option value="vacation">Permiso vacacional</option>
                <option value="administrative">Permiso administrativo</option>
              </select>
            </div>
            <div id="shift-status-duration-container" class="hidden">
              <label for="shift-status-duration" id="shift-status-duration-label" class="text-[11px] text-slate-300 font-semibold block mb-1"></label>
              <select id="shift-status-duration" class="w-full bg-slate-950 text-slate-100 border border-slate-700 rounded px-2 py-1.5 text-[11px] focus:outline-none focus:border-purple-400 font-bold">
                <option value="1">1 día</option>
                <option value="2">2 días</option>
                <option value="3">3 días</option>
                <option value="4">4 días</option>
                <option value="5">5 días</option>
                <option value="6">6 días</option>
                <option value="7">7 días</option>
                <option value="8">8 días</option>
                <option value="9">9 días</option>
                <option value="10">10 días</option>
                <option value="11">11 días</option>
                <option value="12">12 días</option>
                <option value="13">13 días</option>
                <option value="14">14 días</option>
                <option value="15">15 días</option>
                <option value="16">16 días</option>
                <option value="17">17 días</option>
                <option value="18">18 días</option>
                <option value="19">19 días</option>
                <option value="20">20 días</option>
                <option value="21">21 días</option>
                <option value="22">22 días</option>
                <option value="23">23 días</option>
                <option value="24">24 días</option>
                <option value="25">25 días</option>
                <option value="26">26 días</option>
                <option value="27">27 días</option>
                <option value="28">28 días</option>
                <option value="29">29 días</option>
                <option value="30">30 días</option>
              </select>
            </div>
            <div>
              <span class="text-[11px] text-slate-300 font-semibold block mb-0.5">Tipo de turno:</span>
              <div class="grid grid-cols-4 gap-1">
                <button type="button" data-shift-status="regular" data-action="selectShiftStatus" data-arg="regular" class="shift-status-option py-1.5 px-0.5 bg-purple-700 text-white rounded-lg font-bold text-[11px] leading-tight transition-all">
                  <span class="block text-xs">🕒</span><span>Turno</span>
                </button>
                <button type="button" data-shift-status="dayOff" data-action="selectShiftStatus" data-arg="dayOff" class="shift-status-option py-1.5 px-0.5 bg-slate-800 text-slate-300 rounded-lg font-bold text-[11px] leading-tight transition-all">
                  <i class="fa-solid fa-umbrella-beach block text-xs"></i><span>Libre</span>
                </button>
                <button type="button" data-shift-status="medicalLeave" data-action="selectShiftStatus" data-arg="medicalLeave" class="shift-status-option py-1.5 px-0.5 bg-slate-800 text-slate-300 rounded-lg font-bold text-[11px] leading-tight transition-all">
                  <i class="fa-solid fa-house-medical block text-xs"></i><span>Licencia</span>
                </button>
                <button type="button" data-shift-status="specialPermission" data-action="selectShiftStatus" data-arg="specialPermission" class="shift-status-option py-1.5 px-0.5 bg-slate-800 text-slate-300 rounded-lg font-bold text-[11px] leading-tight transition-all">
                  <i class="fa-solid fa-clipboard-check block text-xs"></i><span>Permiso</span>
                </button>
              </div>
            </div>
            
            <button type="button" data-action="openShiftCycleFromDay" class="w-full py-1 px-2 bg-indigo-950/70 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-500/40 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm">
              <i class="fa-solid fa-arrows-rotate"></i> Generar ciclo rotativo
            </button>

            <div id="shift-work-details" class="flex flex-col gap-1.5">
              <div class="grid grid-cols-3 gap-1.5 items-end">
                <div class="min-w-0">
                  <span class="text-[11px] text-slate-300 font-semibold block mb-0.5">Jornada:</span>
                  <select id="new-shift-type" data-change="handleShiftTypeChange" class="w-full bg-slate-950 text-slate-100 border border-slate-700 rounded px-1 py-1 text-[11px] focus:outline-none focus:border-purple-400 font-bold" aria-label="Jornada">
                    <option value="Mañana">Mañana</option>
                    <option value="Diurno">Diurno</option>
                    <option value="Tarde">Tarde</option>
                    <option value="Noche">Noche</option>
                    <option value="Largo">Largo</option>
                    <option value="Personalizado">Personalizado</option>
                  </select>
                </div>
                <div class="min-w-0">
                  <span class="text-[11px] text-slate-300 font-semibold block mb-0.5">Entrada:</span>
                  <input type="time" id="new-shift-start" data-change="calculateShiftDuration" class="w-full bg-slate-950 text-slate-100 border border-slate-700 rounded px-1 py-1 text-[11px] text-center focus:outline-none focus:border-purple-400 font-mono" aria-label="Hora de entrada">
                </div>
                <div class="min-w-0">
                  <span class="text-[11px] text-slate-300 font-semibold block mb-0.5">Salida:</span>
                  <input type="time" id="new-shift-end" data-change="calculateShiftDuration" class="w-full bg-slate-950 text-slate-100 border border-slate-700 rounded px-1 py-1 text-[11px] text-center focus:outline-none focus:border-purple-400 font-mono" aria-label="Hora de salida">
                </div>
              </div>
              <input type="text" id="new-shift-custom-name" placeholder="Nombre del turno (ej. Diurno, 12h, Guardias...)" class="hidden w-full bg-slate-950 text-slate-100 border border-purple-500/40 rounded px-2 py-1 text-[11px] focus:outline-none focus:border-purple-400 font-semibold" aria-label="Nombre de jornada personalizada">
              <label class="flex items-center gap-2 text-[11px] font-semibold text-amber-300 cursor-pointer select-none">
                <input type="checkbox" id="new-shift-is-extra" class="accent-amber-500">
                <span>⚡ Hora extra / festivo</span>
              </label>
            </div>
          </div>

          <!-- Campos Cumpleaños -->
          <div id="birthday-date-container" class="hidden bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/60 flex-col gap-2">
            <div class="flex items-center gap-2">
              <label for="new-note-birthdate" class="text-[11px] text-slate-300 font-semibold whitespace-nowrap flex items-center gap-1.5"><i class="fa-solid fa-cake-candles text-amber-400 text-xs"></i><span>Fecha de nacimiento:</span></label>
              <input type="text" id="new-note-birthdate" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="DD/MM/AAAA" aria-label="Fecha de nacimiento (día, mes y año)" data-input="formatBirthdayDateInput" data-pass="el" data-blur="normalizeBirthdayDateInput" data-pass="el" class="bg-slate-950 text-slate-100 border border-slate-700 rounded-md px-2 py-1 text-[11px] focus:outline-none focus:border-teal-400 w-full font-mono">
            </div>
            <div class="flex items-center gap-2">
              <label for="new-note-birthtime" class="text-[11px] text-slate-300 font-semibold whitespace-nowrap">Hora de nacimiento:</label>
              <input type="time" id="new-note-birthtime" aria-label="Hora de nacimiento" class="bg-slate-950 text-slate-100 border border-slate-700 rounded-md px-2 py-1 text-[11px] focus:outline-none focus:border-teal-400 w-full font-mono">
            </div>


          </div>

          <div id="anniversary-date-container" class="hidden bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/60 flex-col gap-2">
            <div class="flex items-center gap-2">
              <label for="new-note-anniversary-date" class="text-[11px] text-slate-300 font-semibold whitespace-nowrap flex items-center gap-1.5">
                <i class="fa-solid fa-champagne-glasses text-rose-400 text-xs"></i>
                <span>Fecha de aniversario:</span>
              </label>
              <input type="text" id="new-note-anniversary-date" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="DD/MM/AAAA" aria-label="Fecha de aniversario (día, mes y año)" data-input="formatBirthdayDateInput" data-pass="el" data-blur="normalizeBirthdayDateInput" data-pass="el" class="bg-slate-950 text-slate-100 border border-slate-700 rounded-md px-2 py-1 text-[11px] focus:outline-none focus:border-rose-400 w-full font-mono">
            </div>
          </div>

          <!-- Color & Repetition Selector -->
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div id="general-color-wrapper" class="flex items-center gap-1.5">
              <span class="text-[11px] text-slate-300 font-semibold">Color:</span>
              <div class="flex items-center gap-1">
                <button type="button" data-action="selectFormColor" data-arg="#EC4899" class="color-btn w-5 h-5 rounded-full bg-pink-500 border-2 border-transparent hover:border-white transition-all focus:outline-none" data-color="#EC4899" title="Cumpleaños"></button>
                <button type="button" data-action="selectFormColor" data-arg="#F59E0B" class="color-btn w-5 h-5 rounded-full bg-amber-500 border-2 border-transparent hover:border-white transition-all focus:outline-none" data-color="#F59E0B" title="Alerta/Día"></button>
                <button type="button" data-action="selectFormColor" data-arg="#38BDF8" class="color-btn w-5 h-5 rounded-full bg-sky-400 border-2 border-transparent hover:border-white transition-all focus:outline-none" data-color="#38BDF8" title="Mañana/Semana"></button>
                <button type="button" data-action="selectFormColor" data-arg="#10B981" class="color-btn w-5 h-5 rounded-full bg-emerald-500 border-2 border-transparent hover:border-white transition-all focus:outline-none" data-color="#10B981" title="Éxito/Mes"></button>
                <button type="button" data-action="selectFormColor" data-arg="#14B8A6" class="color-btn w-5 h-5 rounded-full bg-teal-500 border-2 border-white ring-2 ring-teal-400 transition-all focus:outline-none" data-color="#14B8A6" title="General"></button>
                <button type="button" data-action="selectFormColor" data-arg="#8B5CF6" class="color-btn w-5 h-5 rounded-full bg-purple-500 border-2 border-transparent hover:border-white transition-all focus:outline-none" data-color="#8B5CF6" title="Noche"></button>
                <button type="button" data-action="selectFormColor" data-arg="#EF4444" class="color-btn w-5 h-5 rounded-full bg-red-500 border-2 border-transparent hover:border-white transition-all focus:outline-none" data-color="#EF4444" title="Urgente"></button>
                <label for="custom-note-color" class="text-[11px] text-slate-300 font-semibold ml-1">Otro:</label>
                <input type="color" id="custom-note-color" value="#14B8A6" data-change="selectFormColor" data-pass="value" class="w-6 h-6 rounded cursor-pointer bg-transparent border-0 p-0" title="Elegir otro color">
              </div>
            </div>

          </div>

          <div id="note-repeat-wrapper" class="flex items-center justify-between gap-2 bg-slate-900/90 p-2 rounded-lg border border-slate-700/60">
            <label for="new-note-repeat" class="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5"><span>🔁</span> Repetir:</label>
            <select id="new-note-repeat" class="bg-slate-950 text-slate-100 border border-slate-700 rounded-md px-2 py-1 text-[11px] font-semibold focus:outline-none focus:border-teal-400">
              <option value="none">Sin repetición</option>
              <option value="yearly">Anual (cada año)</option>
              <option value="monthly">Mensual</option>
              <option value="weekly">Semanal</option>
            </select>
          </div>

          <div class="bg-slate-900/90 p-2.5 rounded-lg border border-amber-500/30 space-y-2">
            <label class="flex items-center justify-between gap-2 cursor-pointer select-none">
              <span class="text-[11px] font-bold text-amber-300 flex items-center gap-1.5"><span>🔔</span> Activar alarma</span>
              <input type="checkbox" id="new-note-alarm-enabled" data-toggle-target="new-note-alarm-time-wrap" class="w-4 h-4 accent-amber-500 rounded cursor-pointer">
            </label>
            <div id="new-note-alarm-time-wrap" class="hidden flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
              <label for="new-note-alarm-time" class="text-[11px] font-semibold text-slate-300">Hora de la alarma:</label>
              <input type="time" id="new-note-alarm-time" value="09:00" class="bg-slate-950 text-amber-200 border border-slate-700 rounded-md px-2 py-1 text-xs font-mono font-bold focus:outline-none focus:border-amber-400">
            </div>
          </div>

          <button type="button" data-action="addNoteToCurrentDay" class="w-full mt-1 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-md font-bold text-xs tracking-wide transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-plus"></i> <span id="form-submit-label">Guardar e Incluir Nota</span>
          </button>
        </div>

        <div class="flex items-center justify-between gap-2 pt-1">
          <button type="button" data-action="showListInModal" class="flex-1 py-2 text-slate-400 hover:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1 transition-colors">
            <i class="fa-solid fa-arrow-left"></i> Volver a la lista de notas
          </button>
          <button type="button" data-action="closeDayDetailModal" class="flex-1 py-2 text-slate-400 hover:text-red-400 text-xs font-semibold flex items-center justify-center gap-1 transition-colors border-l border-slate-700/60">
            <i class="fa-solid fa-xmark"></i> Cerrar
          </button>
        </div>
      </div>

      <!-- Bottom Action Buttons (solo visibles en el modo lista) -->
      <div id="modal-bottom-actions" class="grid grid-cols-2 gap-3 px-1 pt-3 border-t border-slate-700/60 mt-2">
        <button type="button" data-action="closeDayDetailModal" class="w-full py-2 bg-slate-800 text-slate-300 border border-slate-600 hover:bg-slate-700 rounded-lg font-bold text-xs tracking-wider transition-all active:scale-95">
          CERRAR
        </button>
        <button type="button" data-action="saveDayDetails" class="w-full py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg font-bold text-xs tracking-wider transition-all shadow-md active:scale-95">
          GUARDAR CAMBIOS
        </button>
      </div>

    </div>
  </div>
`;
