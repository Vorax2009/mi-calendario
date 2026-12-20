export const MODAL_ID = 'generic-confirm-modal';
export const html = `
  <div id="generic-confirm-modal" style="z-index: 160;" class="fixed inset-0 bg-slate-950/85 hidden items-center justify-center p-4 z-[160] transition-opacity">
    <div class="bg-[#1e293b] text-slate-100 rounded-xl max-w-xs w-full p-4 shadow-2xl flex flex-col font-sans border border-slate-700/70 space-y-3">
      <div class="flex items-center gap-2 text-amber-400 font-bold text-sm">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <span id="generic-confirm-title">Confirmar acción</span>
      </div>
      <p id="generic-confirm-message" class="text-xs text-slate-300 leading-relaxed"></p>
      <div class="flex gap-2 pt-2">
        <button type="button" data-action="closeGenericConfirm" data-arg="false" class="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 rounded-lg font-bold text-xs">
          Cancelar
        </button>
        <button type="button" id="generic-confirm-btn" data-action="closeGenericConfirm" data-arg="true" class="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold text-xs shadow">
          Confirmar
        </button>
      </div>
    </div>
  </div>
`;
