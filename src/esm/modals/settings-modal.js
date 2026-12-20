export const MODAL_ID = 'settings-modal';
export const html = `
  <div id="settings-modal" class="fixed inset-0 bg-slate-950/80 hidden items-center justify-center p-3 sm:p-4 z-50 transition-opacity" data-backdrop-close="closeSettingsModal">
    <div role="dialog" aria-modal="true" aria-labelledby="settings-modal-title" class="bg-[#1e293b] text-slate-100 rounded-2xl max-w-md w-full max-h-[92vh] max-h-[92dvh] overflow-hidden shadow-2xl flex flex-col font-sans border border-slate-700">
      <div class="flex items-center justify-between border-b border-slate-700 px-4 py-3 shrink-0 bg-slate-900/80">
        <div class="flex items-center gap-2 min-w-0">
          <button type="button" id="settings-back-btn" data-action="backToSettingsHome" class="hidden px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700 text-xs font-bold shrink-0 active:scale-95">← Volver</button>
          <h3 id="settings-modal-title" class="font-extrabold text-sm text-slate-100 flex items-center gap-2 truncate">
            <span id="settings-title-icon" class="w-7 h-7 rounded-lg bg-slate-800 border border-teal-500/40 text-teal-300 flex items-center justify-center shrink-0"><i class="fa-solid fa-gear text-xs"></i></span>
            <span id="settings-title-text" class="truncate">Ajustes y Respaldos</span>
          </h3>
        </div>
        <button type="button" data-action="closeSettingsModal" aria-label="Cerrar" class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div id="settings-scroll-body" class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-3.5 pb-5 space-y-3 text-xs">

        <!-- VISTA PRINCIPAL DE AJUSTES -->
        <div id="settings-home-view" class="space-y-3">

          <!-- 0. MI PLAN / OMNITASK PREMIUM -->
          <div id="settings-plan-card" class="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950/40 via-slate-900/90 to-slate-900 border border-amber-500/40 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <span>⭐</span> Mi Plan OmniTask
              </span>
              <span id="settings-plan-badge" class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">Acceso completo</span>
            </div>
            <p id="settings-plan-desc" class="text-[11px] text-slate-300 leading-relaxed">
              Todos los módulos activos.
            </p>
            <div id="settings-video-bar-wrap" class="hidden space-y-1">
              <div class="flex items-center justify-between text-[11px] font-bold text-cyan-300">
                <span>🎬 Horas por video acumuladas</span>
                <span id="settings-video-hours-label">0h / 12h</span>
              </div>
              <div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                <div id="settings-video-progress" class="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all" style="width: 0%;"></div>
              </div>
            </div>
            <div id="settings-plan-actions" class="grid grid-cols-1 gap-1.5 pt-0.5">
              <button type="button" id="settings-buy-premium-btn" data-action="startPremiumPurchase" class="w-full min-h-10 py-2 px-3 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 shadow active:scale-95">
                <span>⭐ Desbloquear para siempre — $4.990</span>
              </button>
              <button type="button" id="settings-watch-video-btn" data-action="startRewardedVideoUnlock" class="w-full min-h-9 py-1.5 px-3 bg-cyan-600/25 hover:bg-cyan-600/35 text-cyan-200 border border-cyan-500/40 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1.5 active:scale-95">
                <span>🎬 Ver 1 video (+2h gratis · máx. 12h)</span>
              </button>
              <div class="flex flex-col items-center gap-2 pt-1">
                <button type="button" data-action="openOmniTaskPlayReview" class="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-95">
                  <span>⭐ Calificar OmniTask en Google Play</span>
                </button>
                <button type="button" data-action="restorePremiumPurchases" class="py-1 text-[11px] font-semibold text-sky-300 hover:text-sky-200 underline text-center">
                  Ya compré Premium · Restaurar compra
                </button>
              </div>
            </div>
          </div>

          <!-- MENÚ PRINCIPAL DE CATEGORÍAS -->
          <div class="rounded-2xl bg-slate-900/80 border border-slate-700 divide-y divide-slate-800 overflow-hidden">
            <button type="button" data-action="toggleSettingsSection" data-arg="appearance" class="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-800 transition-colors active:scale-[0.99]">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-8 h-8 rounded-xl bg-slate-800 border border-cyan-500/40 text-cyan-300 flex items-center justify-center shrink-0"><span>🎨</span></span>
                <div class="min-w-0">
                  <div class="text-xs font-extrabold text-slate-100">Apariencia y Navegación</div>
                  <div class="text-[11px] text-slate-400 truncate">Temas, barra y vibración</div>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span id="ot-bg-theme-active-badge" class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 border border-slate-700">Clásico</span>
                <span class="text-sm font-bold text-slate-400">›</span>
              </div>
            </button>

            <button type="button" data-action="toggleSettingsSection" data-arg="prefs" class="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-800 transition-colors active:scale-[0.99]">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-8 h-8 rounded-xl bg-slate-800 border border-teal-500/40 text-teal-300 flex items-center justify-center shrink-0"><i class="fa-solid fa-gear text-xs"></i></span>
                <div class="min-w-0">
                  <div class="text-xs font-extrabold text-slate-100">Preferencias del Calendario</div>
                  <div class="text-[11px] text-slate-400 truncate">Idioma, hora, feriados y módulos visibles</div>
                </div>
              </div>
              <span class="text-sm font-bold text-slate-400 shrink-0">›</span>
            </button>

            <button type="button" data-action="toggleSettingsSection" data-arg="backups" class="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-800 transition-colors active:scale-[0.99]">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-8 h-8 rounded-xl bg-slate-800 border border-sky-500/40 text-sky-300 flex items-center justify-center shrink-0"><i class="fa-solid fa-cloud-arrow-up text-xs"></i></span>
                <div class="min-w-0">
                  <div class="text-xs font-extrabold text-slate-100">Respaldos, Compartir y Sincronización</div>
                  <div class="text-[11px] text-slate-400 truncate">PDF, JSON / Drive, Google Calendar e importar</div>
                </div>
              </div>
              <span class="text-sm font-bold text-slate-400 shrink-0">›</span>
            </button>

            <button type="button" data-action="openPrivacyPolicyModal" class="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-800 transition-colors active:scale-[0.99]">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-8 h-8 rounded-xl bg-slate-800 border border-emerald-500/40 text-emerald-300 flex items-center justify-center shrink-0"><i class="fa-solid fa-shield-halved text-xs"></i></span>
                <div class="min-w-0">
                  <div class="text-xs font-extrabold text-slate-100">Privacidad y Aviso Médico</div>
                  <div class="text-[11px] text-slate-400 truncate">Uso informativo y política de datos</div>
                </div>
              </div>
              <span class="text-sm font-bold text-slate-400 shrink-0">›</span>
            </button>
          </div>

          <!-- ZONA DE PELIGRO -->
          <div class="pt-1 space-y-2">
            <button data-action="confirmResetAllData" class="w-full min-h-10 py-2 bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/40 rounded-xl font-bold flex items-center justify-center gap-2 transition-all">
              <i class="fa-solid fa-triangle-exclamation"></i> Borrar Todos los Datos
            </button>
            <div class="w-full py-1 text-[11px] font-semibold text-slate-500 text-center select-none">OmniTask v1.4.4 · Nobatek</div>
          </div>
        </div>

        <!-- SUBPANTALLAS DE CADA CATEGORÍA -->
        <div id="settings-subview-wrap" class="hidden space-y-3">

          <!-- SUBVISTA 1: APARIENCIA Y NAVEGACIÓN -->
          <div id="settings-sec-appearance" class="hidden space-y-3">
            <div class="space-y-2">
              <button type="button" data-action="toggleSettingsBgThemesBox" class="w-full p-3 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 flex items-center justify-between gap-2 text-left cursor-pointer">
                <div class="min-w-0">
                  <div class="text-xs font-bold text-slate-100">🎨 Temas a tu gusto</div>
                  <div class="text-[11px] text-slate-400">Toca para elegir fondo ilustrado y transparencia</div>
                </div>
                <span id="ot-bg-theme-chevron" class="text-xs text-slate-400 transition-transform shrink-0">▸</span>
              </button>
              <div id="ot-bg-theme-collapse-body" class="hidden space-y-2.5 p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div id="ot-bg-theme-grid" class="grid grid-cols-3 sm:grid-cols-4 gap-2"></div>
                <div class="pt-1.5 border-t border-slate-800 space-y-1">
                  <div class="flex items-center justify-between text-[11px]">
                    <span class="font-semibold text-slate-300">Transparencia de tarjetas y calendario</span>
                    <span id="ot-bg-opacity-label" class="font-mono text-cyan-300">42%</span>
                  </div>
                  <input id="ot-bg-opacity-slider" type="range" min="10" max="85" value="42" data-input="setBgThemeOpacity" data-pass="value" class="w-full accent-cyan-400 cursor-pointer" />
                </div>
              </div>
            </div>

            <div class="p-3 rounded-xl bg-slate-900/80 border border-slate-700 space-y-2.5">
              <div>
                <label for="nav-position-setting" class="text-[11px] font-bold text-slate-400 block mb-1">Posición de la barra de menús</label>
                <select id="nav-position-setting" data-change="setNavBarPosition" data-pass="value" class="w-full min-h-10 bg-slate-800 text-slate-100 border border-slate-700 rounded-xl px-2.5 text-xs font-semibold focus:outline-none focus:border-teal-400">
                  <option value="top">⬆️ Arriba (clásico)</option>
                  <option value="bottom">⬇️ Abajo (estilo app móvil)</option>
                </select>
              </div>
              <div>
                <label for="nav-feedback-setting" class="text-[11px] font-bold text-slate-400 block mb-1">Vibración / sonido al navegar</label>
                <select id="nav-feedback-setting" data-change="setNavFeedbackMode" data-pass="value" class="w-full min-h-10 bg-slate-800 text-slate-100 border border-slate-700 rounded-xl px-2.5 text-xs font-semibold focus:outline-none focus:border-teal-400">
                  <option value="vibrate">📳 Vibración suave</option>
                  <option value="sound">🔊 Sonido sutil</option>
                  <option value="both">📳+🔊 Vibración y sonido</option>
                  <option value="off">🔇 Desactivado</option>
                </select>
              </div>
            </div>
          </div>

          <!-- SUBVISTA 2: PREFERENCIAS DEL CALENDARIO -->
          <div id="settings-sec-prefs" class="hidden space-y-3">
            <div class="p-3 rounded-xl bg-slate-900/80 border border-slate-700 space-y-3">
              <div>
                <label id="ot-lang-label" for="ot-lang-setting" class="text-[11px] font-bold text-slate-400 block mb-1">🌐 Idioma de la app</label>
                <select id="ot-lang-setting" data-change="setOmniTaskLang" data-pass="value" class="w-full min-h-10 bg-slate-800 text-slate-100 border border-slate-700 rounded-xl px-2.5 text-xs font-semibold focus:outline-none focus:border-teal-400">
                  <option value="auto">🌐 Automático (según dispositivo)</option>
                  <option value="es">🇨🇱 Español</option>
                  <option value="en">🇺🇸 English</option>
                  <option value="pt">🇧🇷 Português</option>
                </select>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label for="time-format-setting" class="text-[11px] font-bold text-slate-400 block mb-1">Formato de hora</label>
                  <select id="time-format-setting" data-change="setTimeFormat" data-pass="value" class="w-full min-h-10 bg-slate-800 text-slate-100 border border-slate-700 rounded-xl px-2.5 text-xs font-semibold focus:outline-none focus:border-teal-400">
                    <option value="24">24 horas</option>
                    <option value="ampm">AM / PM</option>
                  </select>
                </div>
                <div>
                  <label for="week-start-setting" class="text-[11px] font-bold text-slate-400 block mb-1">Inicio de semana</label>
                  <select id="week-start-setting" data-change="setWeekStart" data-pass="value" class="w-full min-h-10 bg-slate-800 text-slate-100 border border-slate-700 rounded-xl px-2.5 text-xs font-semibold focus:outline-none focus:border-teal-400">
                    <option value="1">Lunes</option>
                    <option value="0">Domingo</option>
                  </select>
                </div>
              </div>
            </div>

            <!-- Menús visibles (Premium) -->
            <div>
              <span data-premium-feature="tabs" class="text-[11px] font-bold text-slate-400 flex items-center gap-1 mb-1.5">Pestañas y submenús visibles</span>
              <div class="bg-slate-900/80 border border-slate-700 rounded-xl divide-y divide-slate-800">
                <div class="p-2.5 space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 text-left text-xs font-bold text-slate-100">
                      <span>💼 Mantenciones y Finanzas</span>
                    </div>
                    <label class="flex items-center gap-1.5 cursor-pointer shrink-0">
                      <span id="tab-vis-mode-vehicles" class="text-[11px] font-bold text-teal-300">Todas</span>
                      <input type="checkbox" id="tab-visible-vehicles" data-change="setTabVisibility" data-arg="vehicles" data-pass="arg-checked" class="peer sr-only" checked>
                      <span class="relative w-9 h-5 shrink-0 rounded-full bg-slate-600 transition-colors peer-checked:bg-teal-500 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4"></span>
                    </label>
                  </div>
                  <div id="tab-vis-subs-vehicles" class="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-slate-800">
                    <label class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer">
                      <input type="checkbox" id="subtab-vis-turns" data-change="setSubTabVisibility" data-args="[&quot;vehicles&quot;,&quot;turns&quot;]" data-pass="args-checked" class="w-3.5 h-3.5 accent-purple-500" checked>
                      <span>Turnos</span>
                    </label>
                    <label class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer">
                      <input type="checkbox" id="subtab-vis-bills" data-change="setSubTabVisibility" data-args="[&quot;vehicles&quot;,&quot;bills&quot;]" data-pass="args-checked" class="w-3.5 h-3.5 accent-emerald-500" checked>
                      <span>Finanzas</span>
                    </label>
                    <label class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer">
                      <input type="checkbox" id="subtab-vis-vehicles" data-change="setSubTabVisibility" data-args="[&quot;vehicles&quot;,&quot;vehicles&quot;]" data-pass="args-checked" class="w-3.5 h-3.5 accent-cyan-500" checked>
                      <span>Vehículos</span>
                    </label>
                  </div>
                </div>

                <div class="p-2.5 space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 text-left text-xs font-bold text-slate-100">
                      <span>🩺 Familia y Salud</span>
                    </div>
                    <label class="flex items-center gap-1.5 cursor-pointer shrink-0">
                      <span id="tab-vis-mode-meds" class="text-[11px] font-bold text-teal-300">Todas</span>
                      <input type="checkbox" id="tab-visible-meds" data-change="setTabVisibility" data-arg="meds" data-pass="arg-checked" class="peer sr-only" checked>
                      <span class="relative w-9 h-5 shrink-0 rounded-full bg-slate-600 transition-colors peer-checked:bg-teal-500 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4"></span>
                    </label>
                  </div>
                  <div id="tab-vis-subs-meds" class="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-slate-800">
                    <label class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer">
                      <input type="checkbox" id="subtab-vis-meds" data-change="setSubTabVisibility" data-args="[&quot;meds&quot;,&quot;meds&quot;]" data-pass="args-checked" class="w-3.5 h-3.5 accent-blue-500" checked>
                      <span>Salud</span>
                    </label>
                    <label class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer">
                      <input type="checkbox" id="subtab-vis-baby" data-change="setSubTabVisibility" data-args="[&quot;meds&quot;,&quot;baby&quot;]" data-pass="args-checked" class="w-3.5 h-3.5 accent-sky-500" checked>
                      <span>Bebé</span>
                    </label>
                    <label class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer">
                      <input type="checkbox" id="subtab-vis-pets" data-change="setSubTabVisibility" data-args="[&quot;meds&quot;,&quot;pets&quot;]" data-pass="args-checked" class="w-3.5 h-3.5 accent-amber-500" checked>
                      <span>Mascotas</span>
                    </label>
                    <label class="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer">
                      <input type="checkbox" id="subtab-vis-fitness" data-change="setSubTabVisibility" data-args="[&quot;meds&quot;,&quot;fitness&quot;]" data-pass="args-checked" class="w-3.5 h-3.5 accent-teal-500" checked>
                      <span>Fitness</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <!-- Feriados -->
            <div class="p-3 rounded-xl bg-rose-950/25 border border-rose-500/30 space-y-2">
              <div class="flex items-center justify-between">
                <label for="holiday-country-setting" class="font-bold text-rose-200 flex items-center gap-1.5">
                  <i class="fa-solid fa-flag-checkered text-rose-400"></i>
                  <span>Feriados por país</span>
                </label>
                <label class="flex items-center gap-1.5 cursor-pointer">
                  <span class="text-[11px] text-slate-300">Mostrar</span>
                  <input type="checkbox" id="holiday-enabled-setting" data-change="setHolidaysEnabled" data-pass="checked" class="peer sr-only" checked>
                  <span class="relative w-8 h-4 shrink-0 rounded-full bg-slate-600 transition-colors peer-checked:bg-rose-500 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-3 after:h-3 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4"></span>
                </label>
              </div>
              <select id="holiday-country-setting" data-change="setHolidayCountryMode" data-pass="value" class="w-full min-h-10 bg-slate-900 text-slate-100 border border-slate-700 rounded-xl px-2.5 text-xs font-semibold focus:outline-none focus:border-rose-400">
                <option value="AUTO">🌐 Automático (según país donde se ejecuta)</option>
                <option value="CL">🇨🇱 Chile</option>
                <option value="AR">🇦🇷 Argentina</option>
                <option value="PE">🇵🇪 Perú</option>
                <option value="CO">🇨🇴 Colombia</option>
                <option value="MX">🇲🇽 México</option>
                <option value="ES">🇪🇸 España</option>
                <option value="UY">🇺🇾 Uruguay</option>
                <option value="PY">🇵🇾 Paraguay</option>
                <option value="BO">🇧🇴 Bolivia</option>
                <option value="EC">🇪🇨 Ecuador</option>
                <option value="VE">🇻🇪 Venezuela</option>
                <option value="BR">🇧🇷 Brasil</option>
                <option value="PA">🇵🇦 Panamá</option>
                <option value="CR">🇨🇷 Costa Rica</option>
                <option value="DO">🇩🇴 República Dominicana</option>
                <option value="GT">🇬🇹 Guatemala</option>
                <option value="SV">🇸🇻 El Salvador</option>
                <option value="HN">🇭🇳 Honduras</option>
                <option value="NI">🇳🇮 Nicaragua</option>
                <option value="CU">🇨🇺 Cuba</option>
                <option value="PR">🇵🇷 Puerto Rico</option>
                <option value="US">🇺🇸 Estados Unidos</option>
                <option value="CA">🇨🇦 Canadá</option>
                <option value="PT">🇵🇹 Portugal</option>
                <option value="IT">🇮🇹 Italia</option>
                <option value="FR">🇫🇷 Francia</option>
                <option value="DE">🇩🇪 Alemania</option>
                <option value="GB">🇬🇧 Reino Unido</option>
              </select>
              <div class="flex items-center justify-between text-[11px] text-slate-400">
                <span id="holiday-detected-status" class="truncate">País activo: Detectando...</span>
                <button type="button" data-action="openHolidaysFromSettings" class="text-rose-300 hover:text-rose-200 font-bold underline shrink-0 ml-2">Ver feriados</button>
              </div>
            </div>
          </div>

          <!-- SUBVISTA 3: RESPALDOS, EXPORTACIÓN E IMPORTACIÓN -->
          <div id="settings-sec-backups" class="hidden space-y-3">
            <div id="storage-status" class="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1"></div>

            <div>
              <span class="text-[11px] font-bold text-slate-400 block mb-1.5">Exportar y Compartir</span>
              <div class="grid grid-cols-2 gap-2">
                <button type="button" data-action="openShareModal" class="min-h-10 py-2 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95" title="Compartir turnos, eventos, notas, bebé o salud con otra persona">
                  <i class="fa-solid fa-share-nodes"></i> Compartir
                </button>
                <button type="button" data-premium-feature="pdf" data-action="openPdfExportModal" class="min-h-10 py-2 bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all" title="Elegir qué exportar en PDF">
                  <i class="fa-solid fa-file-pdf"></i> PDF
                </button>
                <button type="button" data-action="exportJsonOrDrive" class="min-h-10 py-2 bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all" title="Guardar respaldo .json en tu teléfono o en Google Drive">
                  <i class="fa-brands fa-google-drive"></i>
                  <span>JSON / Drive</span>
                </button>
                <button type="button" data-action="openGoogleCalExportModal" class="min-h-10 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all" title="Configurar avisos y exportar a Google Calendar (.ics)">
                  <i class="fa-solid fa-calendar-plus"></i> Google Cal
                </button>
              </div>
            </div>

            <div>
              <span class="text-[11px] font-bold text-slate-400 block mb-1.5">Importar</span>
              <div>
                <label class="w-full min-h-10 py-2 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 rounded-xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95" title="Importar respaldo .json, .txt o turnos .shifter desde tu dispositivo o Google Drive">
                  <i class="fa-solid fa-upload"></i> Importar (.json / .shifter)
                  <input type="file" id="import-unified-file-input" accept=".json,.txt,.shifter,.Shifter,.db,.sqlite,application/json,text/plain,application/octet-stream" data-change="importDataJSON" data-pass="event" class="hidden">
                </label>
                <p class="mt-1.5 text-[11px] text-slate-400 leading-tight">Trae respaldos .json desde tu dispositivo o Google Drive, o importa turnos desde un archivo .shifter.</p>
              </div>
              <input type="file" id="import-ics-file-input" accept=".ics,text/calendar,application/octet-stream" class="hidden" data-change="handleImportICSFile" data-pass="event-false">
              <input type="file" id="import-shifts-file-input" accept=".ics,.csv,text/calendar,text/csv,text/plain,application/octet-stream" class="hidden" data-change="handleImportShiftsFile" data-pass="event">
              <button type="button" id="undo-last-restore-btn" data-action="restoreLastAutoSafetyBackup" class="hidden mt-2 w-full py-1.5 px-2.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 rounded-xl font-bold text-[11px] items-center justify-center gap-1.5 transition-all">
                <i class="fa-solid fa-rotate-left"></i>
                <span>Deshacer último reemplazo de datos</span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  </div>
`;
