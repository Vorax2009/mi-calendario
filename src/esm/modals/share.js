/**
 * HTML diferido para #share-modal (extraído de index.html en v376).
 */
export const html = `  <div id="share-modal" style="z-index: 120;" class="fixed inset-0 bg-slate-950/80 hidden items-center justify-center p-3 z-[80] transition-opacity" data-backdrop-close="closeShareModal">
    <div class="bg-[#1e293b] text-slate-100 rounded-2xl max-w-sm w-full p-4 shadow-2xl flex flex-col font-sans border border-slate-700/70 space-y-3.5">
      <div class="flex items-center justify-between border-b border-slate-700/60 pb-2">
        <h3 class="font-bold text-sm text-slate-100 flex items-center gap-2">
          <i class="fa-solid fa-share-nodes text-sky-400"></i>
          <span>Compartir con otra persona</span>
        </h3>
        <button type="button" data-action="closeShareModal" aria-label="Cerrar" class="text-slate-400 hover:text-white p-1">
          <i class="fa-solid fa-xmark text-sm"></i>
        </button>
      </div>

      <p class="text-xs text-slate-300">Selecciona qué apartados deseas compartir. Al cargarlo en la otra app <strong>se combinará automáticamente sin borrar</strong> lo que esa persona ya tenga:</p>

      <div class="bg-slate-900/90 border border-slate-800 rounded-xl divide-y divide-slate-800 text-xs shadow-inner">
        <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
          <span class="flex items-center gap-2 text-slate-200"><span class="text-xs leading-none">🕒</span>Turnos</span>
          <input type="checkbox" id="share-opt-turns" checked data-change="updateShareModalPreviewCounts" class="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 bg-slate-800 border-slate-700">
        </label>
        <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
          <span class="flex items-center gap-2 text-slate-200"><i class="fa-solid fa-cake-candles text-amber-400 text-xs"></i>Eventos (Cumpleaños y fechas)</span>
          <input type="checkbox" id="share-opt-events" checked data-change="updateShareModalPreviewCounts" class="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 bg-slate-800 border-slate-700">
        </label>
        <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
          <span class="flex items-center gap-2 text-slate-200"><i class="fa-solid fa-note-sticky text-teal-400 text-xs"></i>Notas y recordatorios</span>
          <input type="checkbox" id="share-opt-notes" checked data-change="updateShareModalPreviewCounts" class="w-4 h-4 rounded text-teal-500 focus:ring-teal-400 bg-slate-800 border-slate-700">
        </label>
        <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
          <span class="flex items-center gap-2 text-slate-200"><span class="text-xs leading-none">❤️‍🩹</span>Salud (Citas y medicamentos)</span>
          <input type="checkbox" id="share-opt-health" checked data-change="updateShareModalPreviewCounts" class="w-4 h-4 rounded text-blue-500 focus:ring-blue-400 bg-slate-800 border-slate-700">
        </label>
        <label class="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer">
          <span class="flex items-center gap-2 text-slate-200"><i class="fa-solid fa-baby text-sky-400 text-xs"></i>Bebé (Controles, tomas y registros)</span>
          <input type="checkbox" id="share-opt-baby" checked data-change="updateShareModalPreviewCounts" class="w-4 h-4 rounded text-sky-500 focus:ring-sky-400 bg-slate-800 border-slate-700">
        </label>
      </div>

      <div id="share-summary-preview" class="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 flex items-center justify-between">
        <span>Registros seleccionados:</span>
        <strong id="share-summary-count" class="text-sky-300 font-extrabold">Calculando...</strong>
      </div>

      <div class="space-y-2 pt-1">
        <button type="button" data-action="executeShareData" data-arg="direct" class="w-full py-2.5 px-3 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-95">
          <i class="fa-solid fa-share-nodes"></i>
          <span>Compartir directo (WhatsApp, Drive, Correo...)</span>
        </button>
        <button type="button" data-action="executeShareData" data-arg="file" class="w-full py-2 px-3 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95">
          <i class="fa-solid fa-download"></i>
          <span>Descargar archivo para compartir (.json)</span>
        </button>
      </div>
    </div>
  </div>`;
