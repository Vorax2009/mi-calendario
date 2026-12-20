export const MODAL_ID = 'delete-confirm-modal';
export const html = `
  <div id="delete-confirm-modal" style="z-index: 160;" class="fixed inset-0 bg-slate-950/85 hidden items-center justify-center p-4 z-[160] transition-opacity">
    <div class="bg-[#1e293b] text-slate-100 rounded-xl max-w-xs w-full p-4 shadow-2xl flex flex-col font-sans border border-slate-700/70 space-y-3">
      <div class="flex items-center gap-2 text-amber-400 font-bold text-sm">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <span>Eliminar Elemento Repetido</span>
      </div>
      <p class="text-xs text-slate-300 leading-relaxed">
        Este registro forma parte de una serie repetida. ¿Cómo deseas proceder?
      </p>
      <div class="flex flex-col gap-2 pt-2">
        <button type="button" data-action="confirmDeleteAction" data-arg="all" class="w-full py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold text-xs tracking-wide transition-all shadow">
          Eliminar todas las repetidas
        </button>
        <button type="button" data-action="confirmDeleteAction" data-arg="single" class="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-lg font-bold text-xs tracking-wide transition-all">
          Eliminar solo este día
        </button>
        <button type="button" data-action="closeDeleteConfirmModal" class="w-full py-1.5 text-slate-400 hover:text-slate-200 text-xs font-semibold">
          Cancelar
        </button>
      </div>
    </div>
  </div>
`;
