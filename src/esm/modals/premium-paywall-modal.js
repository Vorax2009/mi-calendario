export const MODAL_ID = 'premiumPaywallModal';
export const html = `
  <div id="premiumPaywallModal" class="fixed inset-0 z-[160] bg-slate-950/75 hidden items-center justify-center p-4" data-backdrop-close="closePremiumPaywall">
    <section role="dialog" aria-modal="true" aria-labelledby="premiumPaywallFeature" class="w-full max-w-sm rounded-2xl border border-amber-500/50 bg-[#1e293b] p-4 text-slate-100 shadow-2xl space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center text-base shrink-0">⭐</span>
          <div class="min-w-0">
            <h3 id="premiumPaywallFeature" class="font-extrabold text-sm text-amber-300 leading-tight">Desbloquea OmniTask</h3>
            <p id="premiumPaywallSubtitle" class="text-[11px] text-emerald-300 font-semibold mt-0.5">Tus datos siguen intactos y seguros.</p>
          </div>
        </div>
        <span id="paywall-test-badge" class="hidden px-2 py-0.5 rounded-full text-[11px] font-black bg-indigo-500/25 text-indigo-200 border border-indigo-400/50 shrink-0">🧪 PRUEBA</span>
      </div>

      <p id="premiumPaywallDesc" class="text-xs text-slate-300 leading-relaxed">
        Desbloquea <strong>Turnos</strong>, <strong>Salud</strong>, <strong>Bebé</strong> y <strong>Vehículos ilimitados</strong> sin restricciones.
      </p>

      <div id="paywall-video-progress-box" class="p-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 space-y-1.5">
        <div class="flex items-center justify-between text-[11px] font-bold">
          <span class="text-cyan-300">🎬 Tiempo acumulado por videos</span>
          <span id="paywall-video-hours-text" class="text-slate-200">0h / 12h</span>
        </div>
        <div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
          <div id="paywall-video-progress-bar" class="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all" style="width: 0%;"></div>
        </div>
        <p id="paywall-trial-info" class="text-[11px] text-slate-400">Cada video corto suma +2 horas de acceso completo (máximo 12h).</p>
      </div>

      <div class="space-y-2 pt-0.5">
        <button type="button" id="paywallBuyBtn" data-action="startPremiumPurchase" class="w-full min-h-12 py-2.5 px-3 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 rounded-xl shadow-lg active:scale-95 transition-all flex flex-col items-center justify-center leading-tight">
          <span class="text-xs font-black">⭐ OmniTask Premium — $4.990</span>
          <span class="text-[11px] font-bold text-slate-900/80">Precio de lanzamiento · Pago único · Para siempre</span>
        </button>

        <button type="button" id="paywallWatchVideoBtn" data-action="startRewardedVideoUnlock" class="w-full min-h-11 py-2 px-3 bg-cyan-600/25 hover:bg-cyan-600/35 text-cyan-200 border border-cyan-500/50 rounded-xl text-xs font-extrabold active:scale-95 transition-all flex items-center justify-center gap-2">
          <span>🎬 Ver 1 video (+2 horas gratis)</span>
        </button>

        <button type="button" id="premiumPaywallCloseBtn" data-action="closePremiumPaywall" class="w-full min-h-9 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold active:scale-95">
          Ahora no
        </button>
      </div>

      <button type="button" data-action="restorePremiumPurchases" class="w-full py-1 text-[11px] font-semibold text-sky-300 hover:text-sky-200 underline text-center">
        Ya compré Premium · Restaurar compra
      </button>
    </section>
  </div>
`;
