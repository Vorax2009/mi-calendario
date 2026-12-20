/**
 * HTML diferido para #vehicle-form-modal (extraído de index.html en v376).
 */
export const html = `  <div id="vehicle-form-modal" class="fixed inset-0 z-[90] bg-slate-950/85 hidden items-center justify-center p-4" data-backdrop-close="closeVehicleModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-sky-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-2.5">
        <h3 id="vehicle-modal-title" class="font-extrabold text-sm text-sky-300 flex items-center gap-2"><span>🚗</span> Nuevo Vehículo</h3>
        <button type="button" data-action="closeVehicleModal" aria-label="Cerrar" class="p-1.5 text-slate-400 hover:text-white rounded-lg"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <form id="vehicleForm" data-submit="saveVehicleForm" data-pass="event" class="space-y-2.5">
        <input type="hidden" id="veh-edit-id">
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label for="veh-brand" class="block text-[11px] font-semibold text-slate-300 mb-1">Marca</label>
            <input type="text" id="veh-brand" required list="veh-brands-list" placeholder="Ej. Toyota" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-sky-400">
            <datalist id="veh-brands-list">
              <option value="Toyota"><option value="Hyundai"><option value="Suzuki"><option value="Chevrolet">
              <option value="Kia"><option value="Nissan"><option value="Mazda"><option value="Ford">
              <option value="Peugeot"><option value="Mitsubishi"><option value="Chery"><option value="MG">
              <option value="Subaru"><option value="Volkswagen"><option value="Honda"><option value="Jeep">
              <option value="Renault"><option value="Citroën"><option value="Changan"><option value="JAC">
              <option value="Maxus"><option value="Great Wall"><option value="Yamaha">
            </datalist>
          </div>
          <div>
            <label for="veh-model" class="block text-[11px] font-semibold text-slate-300 mb-1">Modelo</label>
            <input type="text" id="veh-model" required placeholder="Ej. Yaris" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-sky-400">
          </div>
          <div>
            <label for="veh-year" class="block text-[11px] font-semibold text-slate-300 mb-1">Año</label>
            <input type="number" id="veh-year" min="1960" max="2035" placeholder="2022" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-sky-400">
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="veh-type" class="block text-[11px] font-semibold text-slate-300 mb-1">Tipo</label>
            <select id="veh-type" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-sky-400">
              <option value="🚗">🚗 Auto</option>
              <option value="🚙">🚙 SUV</option>
              <option value="🛻">🛻 Camioneta</option>
              <option value="🏍️">🏍️ Moto</option>
              <option value="🚐">🚐 Furgón</option>
            </select>
          </div>
          <div>
            <label for="veh-plate" class="block text-[11px] font-semibold text-slate-300 mb-1">Patente (mes PRT)</label>
            <input type="text" id="veh-plate" data-input="autoCalcVehiclePrtFromPlate" placeholder="Ej. ABCD-18" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-mono uppercase font-bold focus:outline-none focus:border-sky-400">
          </div>
        </div>
        <div id="veh-prt-hint" class="hidden text-[11px] text-sky-300 bg-sky-950/50 border border-sky-500/30 rounded-lg px-2.5 py-1.5"></div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="veh-prt-date" class="block text-[11px] font-semibold text-slate-300 mb-1">Revisión Técnica</label>
            <input type="date" id="veh-prt-date" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400">
          </div>
          <div>
            <label for="veh-permiso-date" class="block text-[11px] font-semibold text-slate-300 mb-1">Permiso Circulación</label>
            <input type="date" id="veh-permiso-date" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400">
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="veh-soap-date" class="block text-[11px] font-semibold text-slate-300 mb-1">Vencimiento SOAP</label>
            <input type="date" id="veh-soap-date" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400">
          </div>
          <div>
            <label for="veh-oil-date" class="block text-[11px] font-semibold text-slate-300 mb-1">Cambio Aceite (opcional)</label>
            <input type="date" id="veh-oil-date" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400">
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="veh-km" class="block text-[11px] font-semibold text-slate-300 mb-1">Kilometraje actual <span class="text-slate-500 font-normal">(opc.)</span></label>
            <input type="number" id="veh-km" min="0" step="1" placeholder="Ej. 85000" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-sky-400">
          </div>
          <div>
            <label for="veh-oil-km" class="block text-[11px] font-semibold text-slate-300 mb-1">Próx. aceite (km) <span class="text-slate-500 font-normal">(opc.)</span></label>
            <input type="number" id="veh-oil-km" min="0" step="1" placeholder="Ej. 95000" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-sky-400">
          </div>
        </div>
          <div class="bg-slate-900/90 p-2.5 rounded-lg border border-amber-500/30 space-y-2">
            <label class="flex items-center justify-between gap-2 cursor-pointer select-none">
              <span class="text-[11px] font-bold text-amber-300 flex items-center gap-1.5"><span>🔔</span> Activar alarma</span>
              <input type="checkbox" id="veh-alarm-enabled" data-toggle-target="veh-alarm-time-wrap" class="w-4 h-4 accent-amber-500 rounded cursor-pointer">
            </label>
            <div id="veh-alarm-time-wrap" class="hidden space-y-1.5 pt-1 border-t border-slate-800">
              <div class="flex items-center justify-between gap-2">
                <label for="veh-alarm-time" class="text-[11px] font-semibold text-slate-300">Hora de la alarma:</label>
                <input type="time" id="veh-alarm-time" value="09:00" class="bg-slate-950 text-amber-200 border border-slate-700 rounded-md px-2 py-1 text-xs font-mono font-bold focus:outline-none focus:border-amber-400">
              </div>
              <p class="text-[11px] text-slate-400 leading-tight">Suena a esta hora el día de cada vencimiento (Revisión Técnica, Permiso, SOAP y Aceite) y 3 días antes.</p>
            </div>
          </div>
        <input type="hidden" id="veh-owner" value="">
        <input type="hidden" id="veh-avatar-id" value="emoji">
        <div class="flex gap-2 pt-2">
          <button type="button" data-action="closeVehicleModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold">Cancelar</button>
          <button type="submit" class="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold shadow-lg">Guardar Vehículo</button>
        </div>
      </form>
    </section>
  </div>`;
