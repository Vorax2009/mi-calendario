export const MODAL_ID = 'babyDiaperPurchaseModal';
export const html = `
  <div id="babyDiaperPurchaseModal" class="fixed inset-0 z-[80] bg-slate-950/80 hidden items-center justify-center p-4" data-backdrop-close="closeBabyDiaperPurchaseModal">
    <section class="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-teal-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-center justify-between border-b border-slate-700/70 pb-3">
        <h3 class="font-bold text-sm flex items-center gap-2 text-teal-300">
          <i class="fa-solid fa-box-open text-teal-400"></i>
          <span id="babyDiaperPurchaseModalTitle">Agregar Pañales al Stock</span>
        </h3>
        <button type="button" data-action="closeBabyDiaperPurchaseModal" aria-label="Cerrar" class="p-1 text-slate-400 hover:text-white">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <form id="babyDiaperPurchaseModalForm" data-submit="saveBabyDiaperPurchaseFromModal" data-pass="event" class="space-y-3">
        <input type="hidden" id="babyDiaperPurchaseModalEditId" value="">
        <div>
          <label class="block text-[11px] font-semibold text-slate-300 mb-1">Bebé</label>
          <input type="text" id="babyDiaperPurchaseModalBabyName" readonly class="w-full bg-slate-900/80 text-sky-300 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold focus:outline-none cursor-default" aria-label="Nombre del bebé">
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyDiaperPurchaseModalDate" class="block text-[11px] font-semibold text-slate-300 mb-1">📅 Fecha de ingreso</label>
            <input type="date" id="babyDiaperPurchaseModalDate" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-400 font-mono font-bold">
          </div>
          <div>
            <label for="babyDiaperPurchaseModalSize" class="block text-[11px] font-semibold text-slate-300 mb-1">📏 Talla de pañal</label>
            <select id="babyDiaperPurchaseModalSize" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 font-bold focus:outline-none focus:border-teal-400">
              <option value="RN">RN (Recién Nacido)</option>
              <option value="P">P / S (Pequeño)</option>
              <option value="M" selected>M (Mediano)</option>
              <option value="G">G / L (Grande)</option>
              <option value="XG">XG / XL (Extra Grande)</option>
              <option value="XXG">XXG (Junior)</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label for="babyDiaperPurchaseModalPacks" class="block text-[11px] font-semibold text-slate-300 mb-1">📦 N° de paquetes</label>
            <input type="number" id="babyDiaperPurchaseModalPacks" min="1" max="50" value="1" required data-input="updateDiaperPurchaseTotalPreview" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-400 font-bold">
          </div>
          <div>
            <label for="babyDiaperPurchaseModalUnitsPerPack" class="block text-[11px] font-semibold text-slate-300 mb-1">🚼 Pañales por paquete</label>
            <input type="number" id="babyDiaperPurchaseModalUnitsPerPack" min="1" max="500" value="40" required data-input="updateDiaperPurchaseTotalPreview" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-400 font-bold">
          </div>
        </div>

        <div class="p-2.5 rounded-xl bg-teal-950/40 border border-teal-500/30 text-[11px] text-teal-200 flex items-center justify-between">
          <span><i class="fa-solid fa-calculator mr-1 text-teal-400"></i> Total de pañales a sumar al stock:</span>
          <strong id="babyDiaperPurchaseTotalPreviewText" class="text-slate-100 font-black text-xs">+40 unidades</strong>
        </div>

        <div>
          <label for="babyDiaperPurchaseModalBrand" class="block text-[11px] font-semibold text-slate-300 mb-1">🏷️ Marca / Modelo <span class="text-slate-500 font-normal">(Opcional)</span></label>
          <input type="text" id="babyDiaperPurchaseModalBrand" list="babyDiaperBrandList" autocomplete="off" placeholder="Ej. Huggies Natural Care, Pampers, Babysec..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-400">
          <datalist id="babyDiaperBrandList"></datalist>
          <div id="babyDiaperBrandChips" class="hidden flex flex-wrap gap-1.5 mt-2"></div>
        </div>

        <div>
          <label for="babyDiaperPurchaseModalNotes" class="block text-[11px] font-semibold text-slate-300 mb-1">📝 Notas <span class="text-slate-500 font-normal">(Opcional)</span></label>
          <input type="text" id="babyDiaperPurchaseModalNotes" placeholder="Ej. Oferta supermercado, regalo baby shower..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-400">
        </div>

        <div class="flex gap-2 pt-2 border-t border-slate-800">
          <button type="button" data-action="closeBabyDiaperPurchaseModal" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all active:scale-95">
            Cancelar
          </button>
          <button type="submit" class="flex-1 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-md flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-box-open"></i>
            <span>Guardar en Stock</span>
          </button>
        </div>
      </form>
    </section>
  </div>
`;
