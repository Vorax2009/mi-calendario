// Modal extraído de index.html para carga bajo demanda (ESM)
export const html = `  <div id="shiftsCloudSyncModal" class="fixed inset-0 z-[88] bg-slate-950/85 hidden items-center justify-center p-4" data-backdrop-close="closeShiftsCloudSyncModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-purple-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3.5">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <div class="flex items-center gap-2">
          <span class="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center text-sm">
            <i class="fa-solid fa-cloud"></i>
          </span>
          <div>
            <h3 class="font-extrabold text-sm text-purple-300">Sincronización de Turnos</h3>
            <p class="text-[11px] text-slate-400">Comparte solo tus turnos en vivo con otro celular</p>
          </div>
        </div>
        <button type="button" data-action="closeShiftsCloudSyncModal" aria-label="Cerrar" class="p-1.5 text-slate-400 hover:text-white rounded-lg">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div class="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
            <span id="shiftsCloudSyncModalStatusDot" class="w-2.5 h-2.5 rounded-full bg-slate-500"></span>
            <span id="shiftsCloudSyncModalStatusText">Desconectado (Solo en este celular)</span>
          </span>
          <button type="button" id="shiftsCloudSyncNowBtn" data-action="triggerShiftsCloudSyncNow" class="hidden px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[11px] font-bold shadow active:scale-95">
            <i class="fa-solid fa-arrows-rotate mr-1"></i>Sincronizar ahora
          </button>
        </div>
        <p id="shiftsCloudSyncLastTime" class="text-[11px] text-slate-400">
          🔒 Solo se sincronizan tus <strong>Turnos</strong> (altas, ediciones y eliminaciones). Tus notas personales, salud y bebé no se mezclan aquí.
        </p>
      </div>

      <div class="p-3 rounded-xl bg-sky-950/30 border border-sky-500/40 space-y-2">
        <label for="shiftsCloudSyncInviteInput" class="block text-[11px] font-extrabold text-sky-300">
          📲 ¿Te enviaron un Código de Invitación de Turnos?
        </label>
        <div class="flex gap-1.5">
          <input type="text" id="shiftsCloudSyncInviteInput" placeholder="Pega aquí el código TSYNC-..." class="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-sky-400">
          <button type="button" data-action="applyShiftsCloudSyncInviteCode" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold shadow active:scale-95 shrink-0">
            Vincular
          </button>
        </div>
      </div>

      <form id="shiftsCloudSyncForm" data-submit="saveShiftsCloudSyncConfig" data-pass="event" class="space-y-3 border-t border-slate-800 pt-3">
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="shiftsCloudSyncRoomCode" class="block text-[11px] font-semibold text-slate-300 mb-1">
              🔑 Código de Sala de Turnos
            </label>
            <div class="flex gap-1.5">
              <input type="text" id="shiftsCloudSyncRoomCode" required placeholder="Ej. TR-8F3K-92QX-4M7P" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono font-bold focus:outline-none focus:border-purple-400">
              <button type="button" id="shiftsCloudSyncGenBtn" data-action="generateStrongShiftsRoomCode" class="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/40 rounded-lg text-[11px] font-bold whitespace-nowrap">Generar</button>
            </div>
          </div>
          <div>
            <label for="shiftsCloudSyncDeviceName" class="block text-[11px] font-semibold text-slate-300 mb-1">
              👤 Nombre en este celular
            </label>
            <input type="text" id="shiftsCloudSyncDeviceName" placeholder="Ej. Mi celular, Pareja..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-purple-400">
          </div>
        </div>

        <div id="shiftsCloudSyncInviteShareBox" class="hidden p-2.5 rounded-xl bg-purple-950/30 border border-purple-500/40 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-extrabold uppercase tracking-wider text-purple-300">🔗 Código para invitar otro celular</span>
            <button type="button" data-action="copyShiftsCloudSyncInviteCode" class="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[11px] font-bold shadow active:scale-95 flex items-center gap-1">
              <i class="fa-solid fa-copy"></i> Copiar código
            </button>
          </div>
          <input type="text" id="shiftsCloudSyncGeneratedCode" readonly class="w-full bg-slate-950 text-purple-200 border border-purple-700/50 rounded-lg px-2.5 py-1.5 text-[11px] font-mono select-all focus:outline-none" aria-label="Código de invitación de turnos">
        </div>

        <div class="flex gap-2 pt-1">
          <button type="button" id="shiftsCloudSyncDisconnectBtn" data-action="disconnectShiftsCloudSync" class="hidden py-2.5 px-3 bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-700/50 rounded-xl text-xs font-bold transition-all active:scale-95">
            Desconectar
          </button>
          <button type="button" id="shiftsCloudSyncDeleteCloudBtn" data-action="deleteShiftsCloudRoomFromFirebase" class="hidden py-2.5 px-3 bg-red-950/80 hover:bg-red-900/80 text-red-300 border border-red-700/60 rounded-xl text-xs font-bold transition-all active:scale-95" title="Borra la sala de Turnos en Firebase sin borrar tus datos del teléfono">
            Borrar nube
          </button>
          <button type="button" data-action="closeShiftsCloudSyncModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cerrar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-lg transition-all active:scale-95 flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-cloud-arrow-up"></i> Guardar y Conectar
          </button>
        </div>
      </form>
    </section>
  </div>
`;
