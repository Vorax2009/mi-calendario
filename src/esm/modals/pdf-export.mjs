/**
 * Plantilla bajo demanda para #pdf-export-modal (Paso 4 - piloto ESM).
 */
export const MODAL_ID = 'pdf-export-modal';
export const html = `
  <div id="pdf-export-modal" style="z-index: 120;" class="fixed inset-0 bg-slate-950/80 hidden items-center justify-center p-3 z-[80] transition-opacity" data-backdrop-close="closePdfExportModal">
    <div class="bg-[#1e293b] text-slate-100 rounded-2xl max-w-sm w-full p-4 shadow-2xl flex flex-col font-sans border border-slate-700/70 space-y-3.5">
      <div class="flex items-center justify-between border-b border-slate-700/60 pb-2">
        <h3 class="font-bold text-sm text-slate-100 flex items-center gap-2">
          <i class="fa-solid fa-file-pdf text-rose-400"></i>
          <span>Elegir qué exportar en PDF</span>
        </h3>
        <button type="button" data-action="closePdfExportModal" aria-label="Cerrar" class="text-slate-400 hover:text-white p-1">
          <i class="fa-solid fa-xmark text-sm"></i>
        </button>
      </div>

      <p class="text-xs text-slate-300">Marca los apartados que deseas incluir en el documento PDF (si seleccionas todos, se descargan todos en un mismo PDF):</p>

      <div class="bg-slate-900/90 border border-slate-800 rounded-xl divide-y divide-slate-800 text-xs shadow-inner">
        <label class="flex items-center justify-between gap-3 px-3 py-2.5 cursor-pointer bg-slate-800/40">
          <span class="font-extrabold text-teal-300 flex items-center gap-2"><i class="fa-solid fa-check text-teal-400 text-xs"></i>Seleccionar todos</span>
          <input type="checkbox" id="pdf-opt-all" checked data-change="toggleAllPdfOptions" data-pass="checked" class="w-4 h-4 rounded text-teal-500 focus:ring-teal-400 bg-slate-800 border-slate-700">
        </label>
        <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
          <span class="flex items-center gap-2 text-slate-200"><i class="fa-solid fa-cake-candles text-amber-400 text-xs"></i>Eventos y Notas</span>
          <input type="checkbox" id="pdf-opt-events" checked data-change="syncPdfAllCheckbox" class="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 bg-slate-800 border-slate-700">
        </label>
        <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
          <span class="flex items-center gap-2 text-slate-200"><span class="text-xs leading-none">🕒</span>Turnos</span>
          <input type="checkbox" id="pdf-opt-turns" checked data-change="syncPdfAllCheckbox" class="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 bg-slate-800 border-slate-700">
        </label>
        <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
          <span class="flex items-center gap-2 text-slate-200"><span class="text-xs leading-none">🩺</span>Familia y Salud (Salud, Bebé y Mascotas)</span>
          <input type="checkbox" id="pdf-opt-health" checked data-change="syncPdfAllCheckbox" class="w-4 h-4 rounded text-blue-500 focus:ring-blue-400 bg-slate-800 border-slate-700">
        </label>
        <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
          <span class="flex items-center gap-2 text-slate-200"><i class="fa-solid fa-baby text-sky-400 text-xs"></i>Bebé (con gráficos)</span>
          <input type="checkbox" id="pdf-opt-baby" checked data-change="syncPdfAllCheckbox" class="w-4 h-4 rounded text-sky-500 focus:ring-sky-400 bg-slate-800 border-slate-700">
        </label>
      </div>

      <div class="pt-1">
        <button type="button" data-action="executePdfExportFromModal" class="w-full py-2.5 px-3 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-95">
          <i class="fa-solid fa-download"></i>
          <span>Descargar PDF seleccionado</span>
        </button>
      </div>
    </div>
  </div>
`;
