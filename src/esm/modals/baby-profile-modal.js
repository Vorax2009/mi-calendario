export const MODAL_ID = 'baby-profile-modal';
export const html = `
  <div id="baby-profile-modal" class="ot-v117-modal-bg hidden" data-backdrop-close="closeBabyProfileModal">
    <div role="dialog" aria-modal="true" aria-label="Editar perfil del bebé" class="ot-v117-card p-4 space-y-3 overflow-y-auto">
      <div class="flex items-center justify-between gap-2">
        <span class="text-sm font-black text-sky-300">👶 Perfil del Bebé</span>
        <button type="button" data-action="closeBabyProfileModal" class="text-slate-400 hover:text-white px-2 py-0.5 text-sm font-bold" aria-label="Cerrar">✕</button>
      </div>
      <div id="baby-profile-modal-body"></div>
    </div>
  </div>
`;
