export const MODAL_ID = 'babyCloudSyncModal';
export const html = `
  <div id="babyCloudSyncModal" class="fixed inset-0 z-[88] bg-slate-950/85 hidden items-center justify-center p-4" data-backdrop-close="closeBabyCloudSyncModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-emerald-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3.5">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <div class="flex items-center gap-2">
          <span class="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center justify-center text-sm">
            <i class="fa-solid fa-cloud"></i>
          </span>
          <div>
            <h3 class="font-extrabold text-sm text-emerald-300">Sincronización Familiar del Bebé</h3>
            <p class="text-[11px] text-slate-400">Varios celulares viendo y editando el mismo registro en vivo</p>
          </div>
        </div>
        <button type="button" data-action="closeBabyCloudSyncModal" aria-label="Cerrar" class="p-1.5 text-slate-400 hover:text-white rounded-lg">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- Banner de privacidad y estado actual -->
      <div class="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
            <span id="babyCloudSyncModalStatusDot" class="w-2.5 h-2.5 rounded-full bg-slate-500"></span>
            <span id="babyCloudSyncModalStatusText">Desconectado (Solo en este celular)</span>
          </span>
          <button type="button" id="babyCloudSyncNowBtn" data-action="triggerBabyCloudSyncNow" class="hidden px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold shadow active:scale-95">
            <i class="fa-solid fa-arrows-rotate mr-1"></i>Sincronizar ahora
          </button>
        </div>
        <p id="babyCloudSyncLastTime" class="text-[11px] text-slate-400">
          🔒 Solo se sincroniza el apartado <strong>Bebé</strong> (comidas, pañales, sueño en vivo, vacunas, controles, medicinas e inventario). Tus turnos y notas personales permanecen privados en tu celular.
        </p>
      </div>

      <!-- OPCIÓN RÁPIDA: VINCULAR CON CÓDIGO DE INVITACIÓN (PARA EL 2° CELULAR) -->
      <div class="p-3 rounded-xl bg-sky-950/30 border border-sky-500/40 space-y-2">
        <label for="babyCloudSyncInviteInput" class="block text-[11px] font-extrabold text-sky-300">
          📲 ¿Te enviaron un Código de Invitación Familiar?
        </label>
        <p class="text-[11px] text-slate-300">Pega aquí el código que copiaste del primer celular para conectarte automáticamente a la misma sala:</p>
        <div class="flex gap-1.5">
          <input type="text" id="babyCloudSyncInviteInput" placeholder="Pega aquí el código BSYNC-..." class="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-sky-400">
          <button type="button" data-action="applyBabyCloudSyncInviteCode" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold shadow active:scale-95 shrink-0">
            Vincular
          </button>
        </div>
      </div>

      <!-- CONFIGURACIÓN DE SALA COMPARTIDA (FIREBASE REALTIME DB) -->
      <form id="babyCloudSyncForm" data-submit="saveBabyCloudSyncConfig" data-pass="event" class="space-y-3 border-t border-slate-800 pt-3">
        <div class="hidden">
          <label for="babyCloudSyncDbUrl" class="block text-[11px] font-semibold text-slate-300 mb-1">
            🌐 URL de Base en la Nube (Firebase Realtime Database)
          </label>
          <input type="url" id="babyCloudSyncDbUrl" value="https://omnitask-12556-default-rtdb.firebaseio.com" placeholder="https://omnitask-12556-default-rtdb.firebaseio.com" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-400">
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyCloudSyncRoomCode" class="block text-[11px] font-semibold text-slate-300 mb-1">
              🔑 Código de Sala Familiar
            </label>
            <div class="flex gap-1.5"><input type="text" id="babyCloudSyncRoomCode" required placeholder="Ej. OT-8F3K-92QX-4M7P" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono font-bold focus:outline-none focus:border-emerald-400"><button type="button" id="babyCloudSyncGenBtn" data-action="generateStrongOmniTaskRoomCode" class="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40 rounded-lg text-[11px] font-bold whitespace-nowrap">Generar</button></div>
          </div>
          <div>
            <label for="babyCloudSyncDeviceName" class="block text-[11px] font-semibold text-slate-300 mb-1">
              👤 Nombre en este celular
            </label>
            <input type="text" id="babyCloudSyncDeviceName" placeholder="Ej. Papá, Mamá, Abuela..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-emerald-400">
          </div>
        </div>

        <!-- Caja con código de invitación generado cuando ya está conectado -->
        <div id="babyCloudSyncInviteShareBox" class="hidden p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/40 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">🔗 Código para invitar otro celular</span>
            <button type="button" data-action="copyBabyCloudSyncInviteCode" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold shadow active:scale-95 flex items-center gap-1">
              <i class="fa-solid fa-copy"></i> Copiar código
            </button>
          </div>
          <input type="text" id="babyCloudSyncGeneratedCode" readonly class="w-full bg-slate-950 text-emerald-200 border border-emerald-700/50 rounded-lg px-2.5 py-1.5 text-[11px] font-mono select-all focus:outline-none" aria-label="Código de invitación">
          <p class="text-[11px] text-slate-400">Envía este código por WhatsApp a la otra persona; solo debe pegarlo arriba en su app y tocar <strong>Vincular</strong>.</p>
        </div>

        <!-- Mantenimiento de memoria (Poda de deletedIds) y Protección de Foco -->
        <div class="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <span class="block text-[11px] font-extrabold text-slate-200">🧹 Optimización y Protección de Foco Activa</span>
            <span id="babyCloudSyncDeletedCount" class="block text-[11px] text-slate-400">Historial de bajas (deletedIds): 0 registros (poda automática a 90 días)</span>
          </div>
          <button type="button" data-action="compactBabyCloudDeletedIdsNow" class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 rounded-lg text-[11px] font-bold shrink-0 active:scale-95">
            Compactar ahora
          </button>
        </div>

        <!-- Guía rápida desplegable para crear la base gratuita en 1 minuto -->
        <details class="hidden bg-slate-900/70 rounded-xl border border-slate-800 p-2.5 text-[11px] text-slate-300">
          <summary class="font-bold text-amber-300 cursor-pointer">💡 ¿Cómo obtener la URL gratuita en 1 minuto? (Solo se hace en 1 celular)</summary>
          <ol class="list-decimal list-inside space-y-1 mt-2 text-[11px] text-slate-300 leading-relaxed">
            <li>Entra a <strong>console.firebase.google.com</strong> con tu cuenta Google y crea un proyecto gratis.</li>
            <li>En el menú izquierdo entra a <strong>Compilación &gt; Realtime Database</strong> y pulsa <strong>Crear base de datos</strong>.</li>
            <li>Copia la URL que aparece arriba (termina en <code>.firebaseio.com</code> o <code>.firebasedatabase.app</code>), pégala aquí e inventa un <strong>Código de Sala Familiar</strong>.</li>
            <li>Una vez conectado, pulsa <strong>Copiar código</strong> y mándaselo por WhatsApp a los demás celulares.</li>
          </ol>
        </details>

        <!-- Reglas de Seguridad de Firebase listas para copiar -->
        <details class="hidden bg-slate-900/70 rounded-xl border border-emerald-500/30 p-2.5 text-[11px] text-slate-300">
          <summary class="font-bold text-emerald-300 cursor-pointer">🛡️ Reglas de Seguridad Firebase (Protege tu sala y evita el bloqueo de 30 días)</summary>
          <div class="space-y-2 mt-2 text-[11px] text-slate-300 leading-relaxed">
            <p>En Firebase Console, entra a <strong>Realtime Database &gt; Reglas (Rules)</strong>, pega estas reglas y pulsa <strong>Publicar</strong>. Así nadie podrá listar la base completa y solo quienes tengan tu Código de Sala podrán leer o escribir:</p>
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold text-emerald-300">JSON de Reglas Blindadas:</span>
              <button type="button" data-action="copyBabyCloudFirebaseRules" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold shadow active:scale-95 flex items-center gap-1">
                <i class="fa-solid fa-copy"></i> Copiar Reglas JSON
              </button>
            </div>
            <textarea id="babyCloudSyncRulesText" rows="7" readonly class="w-full bg-slate-950 text-emerald-200 border border-slate-700 rounded-lg p-2 text-[11px] font-mono select-all focus:outline-none" aria-label="Reglas JSON de Firebase">{
  "rules": {
    ".read": false,
    ".write": false,
    "calendario_bebe_sync": {
      "$roomCode": {
        ".read": "$roomCode.length >= 3 && $roomCode.length <= 64",
        ".write": "$roomCode.length >= 3 && $roomCode.length <= 64 && newData.hasChildren(['app', 'roomCode', 'updatedAt', 'babyTracker']) && newData.child('app').val() === 'Calendario_BabySync' && newData.child('roomCode').val() === $roomCode"
      }
    }
  }
}</textarea>
          </div>
        </details>

        <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
          <button type="button" id="babyCloudSyncDisconnectBtn" data-action="disconnectBabyCloudSync" class="hidden py-2.5 px-3 bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-700/50 rounded-xl text-xs font-bold transition-all active:scale-95">
            Desconectar
          </button>
          <button type="button" id="babyCloudSyncDeleteCloudBtn" data-action="deleteBabyCloudRoomFromFirebase" class="hidden py-2.5 px-3 bg-red-950/80 hover:bg-red-900/80 text-red-300 border border-red-700/60 rounded-xl text-xs font-bold transition-all active:scale-95" title="Borra la sala en Firebase sin borrar tus datos del teléfono">
            Borrar nube
          </button>
          <button type="button" data-action="closeBabyCloudSyncModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cerrar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-cloud"></i>
            <span>Guardar y Conectar</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
