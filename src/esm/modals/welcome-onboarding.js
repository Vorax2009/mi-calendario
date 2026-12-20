/**
 * HTML diferido para #welcome-onboarding-modal (extraído de index.html en v377).
 */
export const html = `  <div id="welcome-onboarding-modal" style="z-index:170;background-color:rgba(2,6,23,0.90);" class="fixed inset-0 hidden items-center justify-center p-4" data-backdrop-close="closeWelcomeOnboarding">
    <section role="dialog" aria-modal="true" aria-labelledby="welcome-onboarding-title" class="w-full max-w-sm rounded-2xl border border-teal-500/50 bg-[#1e293b] p-5 text-slate-100 shadow-2xl space-y-3.5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <img src="./omnitask-icon-192.png" alt="OmniTask" data-hide-on-error class="w-9 h-9 rounded-xl object-contain shrink-0">
          <div class="min-w-0">
            <h3 id="welcome-onboarding-title" class="font-extrabold text-sm text-teal-300 leading-tight truncate">¡Bienvenido a OmniTask!</h3>
            <p id="welcome-step-counter" class="text-[11px] text-slate-400 font-bold">Paso 1 de 4 · Guía rápida</p>
          </div>
        </div>
        <button id="welcome-skip-btn" type="button" data-action="closeWelcomeOnboarding" class="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-400 hover:text-white">Saltar</button>
      </div>

      <div id="welcome-step-1" class="p-3.5 rounded-xl bg-slate-900/85 border border-slate-700/80 space-y-2.5 text-xs text-slate-200">
        <div class="text-2xl">📅</div>
        <h4 class="text-sm font-black text-white">1. Tu Calendario Central</h4>
        <p class="text-xs text-slate-300 leading-relaxed">Toca cualquier día del mes para agregar <strong>notas con alarma, turnos laborales o medicinas</strong> al instante. Incluye feriados por país y cumpleaños.</p>
      </div>

      <div id="welcome-step-2" class="hidden p-3.5 rounded-xl bg-slate-900/85 border border-slate-700/80 space-y-2 text-xs text-slate-200">
        <div class="text-2xl">🧩</div>
        <h4 class="text-sm font-black text-white">2. A tu medida (oculta lo que no uses)</h4>
        <p class="text-xs text-slate-300 leading-relaxed">Tienes <strong>Turnos, Finanzas, Vehículos, Salud + Ciclo privado, Bebé, Mascotas y 💪 Fitness</strong>. En <em>Ajustes &gt; Pestañas visibles</em> puedes ocultar los submenús que no necesites.</p>
      </div>

      <div id="welcome-step-3" class="hidden p-3.5 rounded-xl bg-slate-900/85 border border-slate-700/80 space-y-2 text-xs text-slate-200">
        <div class="text-2xl">🤝</div>
        <h4 class="text-sm font-black text-white">3. Salas compartidas en familia</h4>
        <p class="text-xs text-slate-300 leading-relaxed">Toca <strong>Sincronizar</strong> arriba para crear o unirte a una sala con código y compartir turnos, bebé, mascotas o finanzas en tiempo real (peso y ciclo siguen privados por defecto).</p>
      </div>

      <div id="welcome-step-4" class="hidden p-3.5 rounded-xl bg-slate-900/85 border border-slate-700/80 space-y-2 text-xs text-slate-200">
        <div class="text-2xl">📱</div>
        <h4 class="text-sm font-black text-white">4. 12 Widgets en tu pantalla</h4>
        <p class="text-xs text-slate-300 leading-relaxed">Mantén presionado el fondo de tu celular &rarr; <strong>Widgets</strong> &rarr; elige <em>OmniTask Hoy, Bebé, Turnos, Fitness, Medicinas, Finanzas o Mascotas</em>. ¡Puedes achicarlos o agrandarlos!</p>
      </div>

      <p id="welcome-onboarding-trial-note" class="text-[11px] text-emerald-300 font-semibold leading-snug">
        🎁 Tus datos se guardan directo en tu teléfono. Puedes volver a ver esta guía cuando quieras en Ajustes.
      </p>

      <div class="flex items-center justify-center gap-1.5 py-0.5">
        <span id="welcome-dot-1" class="w-5 h-1.5 rounded-full bg-teal-400 transition-all"></span>
        <span id="welcome-dot-2" class="w-2 h-1.5 rounded-full bg-slate-600 transition-all"></span>
        <span id="welcome-dot-3" class="w-2 h-1.5 rounded-full bg-slate-600 transition-all"></span>
        <span id="welcome-dot-4" class="w-2 h-1.5 rounded-full bg-slate-600 transition-all"></span>
      </div>

      <div class="flex items-center gap-2">
        <button id="welcome-prev-btn" type="button" data-action="stepWelcomeOnboarding" data-arg="-1" class="hidden px-3.5 min-h-11 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 active:scale-95">Atrás</button>
        <button id="welcome-next-btn" type="button" data-action="stepWelcomeOnboarding" data-arg="1" style="background:linear-gradient(90deg,#14b8a6,#10b981);color:#020617;" class="flex-1 min-h-11 py-2.5 px-4 rounded-xl font-black text-xs shadow-lg active:scale-95 transition-all">
          Siguiente
        </button>
      </div>
    </section>
  </div>`;
