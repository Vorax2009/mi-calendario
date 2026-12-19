/**
 * Plantilla bajo demanda para #privacy-medical-modal (Paso 4 - piloto ESM).
 */
export const MODAL_ID = 'privacy-medical-modal';
export const html = `
  <div id="privacy-medical-modal" style="z-index: 200;" class="fixed inset-0 bg-slate-950/85 hidden items-center justify-center p-4" data-backdrop-close="closePrivacyPolicyModal">
    <div role="dialog" aria-modal="true" aria-labelledby="privacy-modal-title" class="bg-[#1e293b] text-slate-100 rounded-2xl max-w-md w-full max-h-[92vh] max-h-[92dvh] overflow-hidden shadow-2xl flex flex-col font-sans border border-slate-700">
      <div class="flex items-center justify-between border-b border-slate-700/70 px-4 pt-4 pb-2.5 shrink-0">
        <h3 id="privacy-modal-title" class="font-bold text-sm text-slate-100 flex items-center gap-2">
          <i class="fa-solid fa-shield-halved text-teal-400"></i>
          <span>Política de Privacidad y Aviso Médico</span>
        </h3>
        <button type="button" data-action="closePrivacyPolicyModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3.5 space-y-3 text-xs text-slate-300 leading-relaxed">
        <div class="p-3 rounded-xl bg-amber-950/30 border border-amber-500/40 space-y-1">
          <div class="font-bold text-amber-300 flex items-center gap-1.5">
            <i class="fa-solid fa-user-doctor"></i>
            <span>Descargo de Responsabilidad Médica</span>
          </div>
          <p class="text-[11px] text-amber-100/90">
            OmniTask (incluyendo los módulos <strong>Salud / MiMedicina</strong> y <strong>Bebé</strong>) es una herramienta de registro y organización personal. <strong>No es un dispositivo médico</strong> y no ofrece consejo médico, diagnóstico, tratamiento, cura ni prevención de ninguna enfermedad o condición de salud. Los cálculos de dosis, recordatorios de vacunas (esquema PNI) y curvas de crecimiento son referenciales y basados en los datos ingresados por el usuario. Consulta siempre al pediatra o profesional de la salud antes de tomar decisiones médicas o administrar medicamentos.
          </p>
        </div>

        <div class="p-3 rounded-xl bg-slate-900/70 border border-slate-700/70 space-y-1.5">
          <div class="font-bold text-sky-300 flex items-center gap-1.5">
            <i class="fa-solid fa-database"></i>
            <span>1. Almacenamiento Local y Privacidad</span>
          </div>
          <p class="text-[11px]">
            Todos tus eventos, notas, turnos laborales, registros de medicamentos y controles del bebé se almacenan de forma predeterminada <strong>exclusivamente en tu dispositivo</strong> mediante almacenamiento local (<code class="text-teal-300">localStorage</code>). La aplicación no recopila datos analíticos ocultos, no utiliza rastreadores publicitarios ni vende información personal a terceros.
          </p>
        </div>

        <div class="p-3 rounded-xl bg-slate-900/70 border border-slate-700/70 space-y-1.5">
          <div class="font-bold text-sky-300 flex items-center gap-1.5">
            <i class="fa-solid fa-cloud"></i>
            <span>2. Sincronización Familiar Opcional</span>
          </div>
          <p class="text-[11px]">
            Si activas voluntariamente la <strong>Sincronización en vivo del Bebé</strong> o compartes respaldos JSON, los datos seleccionados del módulo Bebé se sincronizan a través de Firebase Realtime Database mediante tu código de sala. Al usar <strong>Exportar a Google Calendar</strong>, la app utiliza los permisos <code class="text-teal-300">READ_CALENDAR</code> y <code class="text-teal-300">WRITE_CALENDAR</code> únicamente para guardar tus turnos, eventos, controles y alarmas de medicamentos en el calendario de tu teléfono.
          </p>
        </div>

        <div class="p-3 rounded-xl bg-slate-900/70 border border-slate-700/70 space-y-1.5">
          <div class="font-bold text-sky-300 flex items-center gap-1.5">
            <i class="fa-solid fa-trash-can"></i>
            <span>3. Control y Eliminación de Datos</span>
          </div>
          <p class="text-[11px]">
            Tienes control total sobre tu información: puedes exportar una copia en formato JSON o eliminar permanentemente todos los registros almacenados en el dispositivo desde <strong>Ajustes y Respaldos &rarr; Borrar Todos los Datos</strong>. También puedes consultar la versión web pública en <a href="https://vorax2009.github.io/mi-calendario/privacy.html" target="_blank" rel="noopener" class="text-teal-300 underline font-semibold">privacy.html</a>.
          </p>
        </div>
      </div>
      <div class="p-3 border-t border-slate-700/70 bg-slate-900/40 shrink-0">
        <button type="button" data-action="closePrivacyPolicyModal" class="w-full min-h-11 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg font-bold text-xs tracking-wider transition-all">
          ENTENDIDO
        </button>
      </div>
    </div>
  </div>
`;
