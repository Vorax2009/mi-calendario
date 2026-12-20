export const MODAL_ID = 'import-choice-modal';
export const html = `
  <div id="import-choice-modal" style="z-index: 120;" class="fixed inset-0 bg-slate-950/85 hidden items-center justify-center p-3 z-[80] transition-opacity" data-backdrop-close="closeImportChoiceModal">
    <div class="bg-[#1e293b] text-slate-100 rounded-2xl max-w-sm w-full p-4 shadow-2xl flex flex-col font-sans border border-slate-700/70 space-y-3.5">
      <div class="flex items-center justify-between border-b border-slate-700/60 pb-2">
        <h3 class="font-bold text-sm text-slate-100 flex items-center gap-2">
          <i class="fa-solid fa-file-import text-teal-400"></i>
          <span>Cargar datos en tu App</span>
        </h3>
        <button type="button" data-action="closeImportChoiceModal" aria-label="Cerrar" class="text-slate-400 hover:text-white p-1">
          <i class="fa-solid fa-xmark text-sm"></i>
        </button>
      </div>

      <p class="text-xs text-slate-300">Revisa el contenido detectado en el archivo y elige cómo deseas cargarlo:</p>
      <div id="import-choice-summary" class="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-200 space-y-1"></div>

      <div class="space-y-2.5">
        <!-- OPCIÓN RECOMENDADA: COMBINAR SIN BORRAR -->
        <button type="button" data-action="confirmImportChoice" data-arg="merge" class="w-full p-3 rounded-xl bg-gradient-to-br from-teal-500/20 to-sky-500/20 hover:from-teal-500/30 hover:to-sky-500/30 border border-teal-500/50 text-left flex flex-col gap-1 transition-all active:scale-95 shadow">
          <span class="flex items-center gap-2 text-xs font-black text-teal-300">
            <i class="fa-solid fa-object-ungroup text-base"></i>
            <span>Combinar con mis datos (Recomendado)</span>
          </span>
          <span class="text-[11px] text-slate-300 font-normal leading-tight">
            <strong>NO borra nada</strong> de lo que ya tienes creado en tu app. Agrega los turnos, eventos, notas, datos del bebé y salud compartidos.
          </span>
        </button>

        <!-- OPCIÓN SECUNDARIA: REEMPLAZAR TODO -->
        <button type="button" data-action="confirmImportChoice" data-arg="replace" class="w-full p-3 rounded-xl bg-slate-900/80 hover:bg-slate-900 border border-slate-700 text-left flex flex-col gap-1 transition-all active:scale-95">
          <span class="flex items-center gap-2 text-xs font-bold text-amber-300">
            <i class="fa-solid fa-arrows-rotate text-sm"></i>
            <span>Reemplazar todo (Copia completa)</span>
          </span>
          <span class="text-[11px] text-slate-400 font-normal leading-tight">
            Sustituye todos tus datos actuales por los del archivo. Antes se descargará una copia de seguridad automática.
          </span>
        </button>
      </div>
    </div>
  </div>
`;
