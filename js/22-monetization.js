// Módulo independiente: Monetización, Paywall, Play Billing, Videos y Onboarding
    // ----- Plan Premium: Modelo C Híbrido (7 días + Videos 12h/48h + Pago Único $3.990) -----
    function isMonetizationEnforced() {
      if (PREMIUM_ENFORCED) return true;
      try { return localStorage.getItem(MONETIZATION_TEST_MODE_KEY) === '1'; } catch (_) { return false; }
    }

    function isLifetimePremium() {
      try { return localStorage.getItem(PREMIUM_STORAGE_KEY) === '1'; } catch (_) { return false; }
    }

    function getTrialStartMs() {
      const now = Date.now();
      let localTs = 0;
      try { localTs = parseInt(localStorage.getItem(TRIAL_START_STORAGE_KEY) || '0', 10) || 0; } catch (_) {}
      try {
        if (!PREMIUM_ENFORCED && localStorage.getItem(MONETIZATION_TEST_MODE_KEY) === '1' && localStorage.getItem('omnitask_trial_sim_override_v1') === '1' && localTs > 1700000000000) {
          return localTs;
        }
      } catch (_) {}
      let nativeTs = 0;
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.getOrInitTrialStart === 'function') {
          nativeTs = Number(window.OmniTaskNative.getOrInitTrialStart()) || 0;
        }
      } catch (_) {}
      const candidates = [localTs, nativeTs].filter(t => t > 1700000000000 && t <= now + 86400000);
      const best = candidates.length ? Math.min(...candidates) : now;
      try { localStorage.setItem(TRIAL_START_STORAGE_KEY, String(best)); } catch (_) {}
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.syncTrialStart === 'function') {
          window.OmniTaskNative.syncTrialStart(best);
        }
      } catch (_) {}
      return best;
    }

    function getTrialRemainingMs() {
      const start = getTrialStartMs();
      return Math.max(0, (start + TRIAL_MS) - Date.now());
    }

    function getVideoUnlockUntilMs() {
      let localTs = 0;
      try { localTs = parseInt(localStorage.getItem(VIDEO_UNLOCK_STORAGE_KEY) || '0', 10) || 0; } catch (_) {}
      let nativeTs = 0;
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.getVideoUnlockUntil === 'function') {
          nativeTs = Number(window.OmniTaskNative.getVideoUnlockUntil()) || 0;
        }
      } catch (_) {}
      const best = Math.max(localTs, nativeTs);
      if (best > localTs) {
        try { localStorage.setItem(VIDEO_UNLOCK_STORAGE_KEY, String(best)); } catch (_) {}
      }
      return best;
    }

    function saveVideoUnlockUntilMs(ts) {
      const val = Math.max(0, Math.floor(Number(ts) || 0));
      try { localStorage.setItem(VIDEO_UNLOCK_STORAGE_KEY, String(val)); } catch (_) {}
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.saveVideoUnlockUntil === 'function') {
          window.OmniTaskNative.saveVideoUnlockUntil(val);
        }
      } catch (_) {}
    }

    function getVideoUnlockRemainingMs() {
      return Math.max(0, getVideoUnlockUntilMs() - Date.now());
    }

    function isPremium() {
      if (!isMonetizationEnforced()) return true;
      if (isLifetimePremium()) return true;
      if (getTrialRemainingMs() > 0) return true;
      if (getVideoUnlockRemainingMs() > 0) return true;
      return false;
    }

    function hasPaidOrTrialProAccess() {
      if (!isMonetizationEnforced()) return true;
      if (isLifetimePremium()) return true;
      if (getTrialRemainingMs() > 0) return true;
      return false;
    }

    function hasFullAccess() {
      return isPremium();
    }

    function canUseView(view) {
      return !PREMIUM_VIEWS.includes(view) || hasFullAccess();
    }

    function canUseFeature(feature) {
      if (PAID_ONLY_FEATURES.includes(feature)) return hasPaidOrTrialProAccess();
      return !PREMIUM_FEATURES[feature] || hasFullAccess();
    }

    function requirePremiumFeature(feature) {
      if (canUseFeature(feature)) return true;
      openPremiumPaywall(feature);
      return false;
    }

    function formatRemainingHours(ms) {
      if (ms <= 0) return '0h';
      const totalMins = Math.ceil(ms / 60000);
      const h = Math.floor(totalMins / 60);
      const m = totalMins % 60;
      if (h <= 0) return `${m}m`;
      return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }

    function setPremium(value) {
      try { localStorage.setItem(PREMIUM_STORAGE_KEY, value ? '1' : '0'); } catch (error) {
        console.warn('No se pudo guardar el plan.', error);
      }
      applyPlanLocks();
      if (!canUseView(activeView)) switchView('month');
      try { if (typeof syncHolidayUIControls === 'function') syncHolidayUIControls(); renderAll(); } catch (error) {}
    }

    // Candado anti-reinicio de los 7 días: sincroniza fecha original con hash SHA-256 anónimo en Firebase
    async function syncAntiReinstallTrialLock() {
      try {
        const localStart = getTrialStartMs();
        let deviceHash = '';
        if (window.OmniTaskNative && typeof window.OmniTaskNative.getDeviceTrialHash === 'function') {
          deviceHash = String(window.OmniTaskNative.getDeviceTrialHash() || '').trim();
        }
        if (!deviceHash || deviceHash.length < 16) return;
        const rawTrialUrl = `${OMNITASK_TRIAL_FIREBASE_URL}/trial_devices/${encodeURIComponent(deviceHash)}.json`;
        const url = typeof window.otFirebaseAuthedUrl === 'function' ? await window.otFirebaseAuthedUrl(rawTrialUrl) : rawTrialUrl;
        const resp = await fetch(url, { method: 'GET' });
        if (!resp.ok) return;
        const remote = await resp.json();
        const remoteTs = remote && typeof remote.firstSeenMs === 'number' ? remote.firstSeenMs : 0;
        if (remoteTs > 1700000000000 && remoteTs < localStart) {
          try { localStorage.setItem(TRIAL_START_STORAGE_KEY, String(remoteTs)); } catch (_) {}
          try {
            if (window.OmniTaskNative && typeof window.OmniTaskNative.syncTrialStart === 'function') {
              window.OmniTaskNative.syncTrialStart(remoteTs);
            }
          } catch (_) {}
          applyPlanLocks();
        } else if (!remoteTs) {
          await fetch(url, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ firstSeenMs: localStart, v: OMNITASK_APP_VERSION })
          });
        }
      } catch (_) {
        // Sin conexión o Firebase no disponible: mantiene el valor local y SharedPreferences
      }
    }

    function updatePlanStatusUI() {
      const enforced = isMonetizationEnforced();
      const lifetime = isLifetimePremium();
      const trialMs = getTrialRemainingMs();
      const videoMs = getVideoUnlockRemainingMs();
      const videoHoursExact = videoMs / 3600000;
      const pct = Math.min(100, Math.round((videoHoursExact / VIDEO_MAX_CAP_HOURS) * 100));

      // 1. Píldora superior discreta
      const pill = document.getElementById('plan-status-pill');
      const pillText = document.getElementById('plan-status-pill-text');
      if (pill && pillText) {
        if (!enforced || lifetime) {
          pill.classList.add('hidden');
          pill.classList.remove('flex');
        } else {
          pill.classList.remove('hidden');
          pill.classList.add('flex');
          if (videoMs > 0) {
            pillText.textContent = `🎬 ${formatRemainingHours(videoMs)}/${VIDEO_MAX_CAP_HOURS}h · +2h`;
            pill.className = 'flex bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 px-2 py-1 rounded-md font-extrabold text-[10px] transition-all items-center gap-1 active:scale-95';
          } else if (trialMs > 0) {
            const hrsLeft = Math.max(1, Math.ceil(trialMs / 3600000));
            pillText.textContent = `🎁 ${hrsLeft}h gratis`;
            pill.className = 'flex bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 px-2 py-1 rounded-md font-extrabold text-[10px] transition-all items-center gap-1 active:scale-95';
          } else {
            pillText.textContent = '🔒 Plan Gratis';
            pill.className = 'flex bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 px-2 py-1 rounded-md font-extrabold text-[10px] transition-all items-center gap-1 active:scale-95';
          }
        }
      }

      // 1B. Aviso amigable Día 6 (últimas 36h de la prueba gratis)
      const day6Banner = document.getElementById('trial-day6-banner');
      if (day6Banner) {
        let dismissed = false;
        try { dismissed = localStorage.getItem('omnitask_day6_banner_dismissed') === '1'; } catch (_) {}
        const showDay6 = enforced && !lifetime && trialMs > 0 && trialMs <= (12 * 3600000) && !dismissed;
        day6Banner.classList.toggle('hidden', !showDay6);
        day6Banner.classList.toggle('flex', showDay6);
      }

      // 1C. Barra visible de horas por video (0 - 12h) al desbloquear con video
      const vidBanner = document.getElementById('video-unlock-banner');
      if (vidBanner) {
        const showVidBanner = enforced && !lifetime && videoMs > 0;
        vidBanner.classList.toggle('hidden', !showVidBanner);
        vidBanner.classList.toggle('flex', showVidBanner);
        if (showVidBanner) {
          const vbLbl = document.getElementById('video-banner-hours-label');
          const vbProg = document.getElementById('video-banner-progress');
          const vbBtn = document.getElementById('video-banner-add-btn');
          const atCap = videoMs >= (VIDEO_MAX_CAP_HOURS * 3600000 - 600000);
          if (vbLbl) vbLbl.textContent = `${formatRemainingHours(videoMs)} / ${VIDEO_MAX_CAP_HOURS}h`;
          if (vbProg) vbProg.style.width = `${pct}%`;
          if (vbBtn) {
            vbBtn.disabled = atCap;
            vbBtn.textContent = atCap ? '✅ Tope 12h' : '+2h Video';
            vbBtn.className = atCap
              ? 'px-2.5 py-1 rounded-lg bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 font-black text-[10px] shrink-0'
              : 'px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-[10px] shrink-0 active:scale-95';
          }
        }
      }

      // 2. Tarjeta "Mi Plan" en Ajustes
      const badge = document.getElementById('settings-plan-badge');
      const desc = document.getElementById('settings-plan-desc');
      const barWrap = document.getElementById('settings-video-bar-wrap');
      const barLbl = document.getElementById('settings-video-hours-label');
      const barFill = document.getElementById('settings-video-progress');
      const buyBtn = document.getElementById('settings-buy-premium-btn');
      const vidBtn = document.getElementById('settings-watch-video-btn');
      if (badge && desc) {
        if (!enforced) {
          badge.textContent = '🎁 Acceso Libre';
          badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
          desc.textContent = 'Todas las funciones están desbloqueadas sin necesidad de ver videos.';
          if (barWrap) barWrap.classList.add('hidden');
          if (buyBtn) buyBtn.classList.add('hidden');
          if (vidBtn) vidBtn.classList.add('hidden');
        } else if (lifetime) {
          badge.textContent = '⭐ Premium Vitalicio';
          badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40';
          desc.textContent = 'Tienes OmniTask Premium de por vida, sin anuncios y con todos los módulos activos.';
          if (barWrap) barWrap.classList.add('hidden');
          if (buyBtn) buyBtn.classList.add('hidden');
          if (vidBtn) vidBtn.classList.add('hidden');
        } else {
          if (buyBtn) buyBtn.classList.remove('hidden');
          if (vidBtn) {
            vidBtn.classList.remove('hidden');
            const atCap = videoMs >= (VIDEO_MAX_CAP_HOURS * 3600000 - 600000);
            vidBtn.disabled = atCap;
            vidBtn.textContent = atCap
              ? '✅ Tope máximo alcanzado (12h acumuladas)'
              : '🎬 Ver 1 video (+2h gratis · máx. 12h)';
          }
          if (barWrap) barWrap.classList.remove('hidden');
          if (barLbl) barLbl.textContent = `${formatRemainingHours(videoMs)} / ${VIDEO_MAX_CAP_HOURS}h`;
          if (barFill) barFill.style.width = `${pct}%`;

          if (videoMs > 0) {
            badge.textContent = `⏱️ ${formatRemainingHours(videoMs)} activos`;
            badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40';
            desc.textContent = 'Acceso completo desbloqueado por videos. Puedes acumular hasta 12 horas o pasar a Premium vitalicio.';
          } else if (trialMs > 0) {
            const hrsLeft = Math.max(1, Math.ceil(trialMs / 3600000));
            badge.textContent = `🎁 Prueba: ${hrsLeft}h`;
            badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
            desc.textContent = `Te quedan ${hrsLeft} hora(s) de prueba gratis con todo desbloqueado. Luego puedes seguir viendo videos (+2h) o pagar ${PREMIUM_PRICE_LABEL} una sola vez.`;
          } else {
            badge.textContent = '🔒 Plan Gratis';
            badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/40';
            desc.textContent = `Tu prueba de 24 horas finalizó. Calendario y Eventos y Notas siguen gratis siempre; desbloquea todo con 1 video (+2h) o pago único de ${PREMIUM_PRICE_LABEL}.`;
          }
        }
      }

      // 3. Panel de prueba secreto (si está visible)
      const testToggle = document.getElementById('monetization-test-toggle');
      if (testToggle) testToggle.checked = isMonetizationEnforced();
      const dbg = document.getElementById('monetization-test-debug');
      if (dbg) {
        const dLeft = (trialMs / 86400000).toFixed(1);
        dbg.textContent = `Modo: ${enforced ? 'ACTIVO' : 'OFF'} | Premium: ${lifetime ? 'SÍ' : 'NO'} | Prueba: ${dLeft}d | Video: ${formatRemainingHours(videoMs)}`;
      }
    }

    function applyPlanLocks() {
      const locked = !hasFullAccess();
      PREMIUM_VIEWS.forEach(view => {
        const btn = document.getElementById(`tab-${view}-btn`);
        if (!btn) return;
        const old = btn.querySelector('.plan-lock-badge');
        if (old) old.remove();
        if (locked) {
          const badge = document.createElement('span');
          badge.className = 'plan-lock-badge absolute top-1 right-1 text-[9px] leading-none text-amber-300';
          badge.setAttribute('aria-hidden', 'true');
          badge.textContent = '🔒';
          btn.appendChild(badge);
          btn.setAttribute('aria-label', `${PREMIUM_VIEW_NAMES[view]} (Desbloquear)`);
        } else {
          btn.removeAttribute('aria-label');
        }
      });
      document.querySelectorAll('[data-premium-feature]').forEach(el => {
        const feature = el.getAttribute('data-premium-feature');
        const old = el.querySelector('.plan-feature-lock');
        if (old) old.remove();
        if (!canUseFeature(feature)) {
          const lock = document.createElement('span');
          lock.className = 'plan-feature-lock ml-1 text-[10px] leading-none text-amber-300';
          lock.setAttribute('aria-hidden', 'true');
          lock.textContent = '🔒';
          el.appendChild(lock);
        }
      });
      if (typeof tabVisibility === 'object' && tabVisibility) {
        Object.keys(tabVisibility).forEach(key => {
          const vis = isTabVisible(key);
          const button = document.getElementById(`tab-${key}-btn`);
          if (button) button.style.display = vis ? '' : 'none';
          const toggle = document.getElementById(`tab-visible-${key}`);
          if (toggle) toggle.checked = vis;
          const dayButton = document.getElementById(`day-add-${key}-btn`);
          if (dayButton) dayButton.style.display = vis ? '' : 'none';
        });
      }
      updatePlanStatusUI();
    }

    function clearPaywallTeaserBlur() {
      if (_paywallTeaserView) {
        const el = document.getElementById(`view-${_paywallTeaserView}`);
        if (el) el.classList.remove('omnitask-paywall-blur');
        _paywallTeaserView = null;
      }
    }

    function requirePremium(view) {
      if (canUseView(view)) return true;
      openPremiumPaywall(view);
      return false;
    }

    function openViewOrPaywall(view) {
      if (canUseView(view)) {
        switchView(view, true);
        return;
      }
      // Mostrar vista previa difuminada detrás de la tarjeta de desbloqueo
      _paywallPendingView = view;
      const _careBarOv = document.getElementById('care-subtabs-bar');
      if (_careBarOv) _careBarOv.classList.add('hidden');
      const _mfBarOv = document.getElementById('mf-subtabs-bar');
      if (_mfBarOv) _mfBarOv.classList.add('hidden');
      ['view-month', 'view-year', 'view-summary', 'view-turns', 'view-meds', 'view-baby', 'view-vehicles', 'view-bills', 'view-pets', 'view-fitness'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.classList.add('hidden');
          el.classList.remove('omnitask-paywall-blur');
        }
      });
      const teaserEl = document.getElementById(`view-${view}`);
      if (teaserEl) {
        teaserEl.classList.remove('hidden');
        teaserEl.classList.add('omnitask-paywall-blur');
        _paywallTeaserView = view;
      }
      openPremiumPaywall(view);
    }

    // Al entrar a otra pestaña principal, sus sub-menús vuelven al primero de la fila
    function resetViewSubTabs(view) {
      try {
        if (view === 'summary') {
          notesEventsActiveSubTab = 'events';
          birthdayFilterTab = 'upcoming';
          if (document.getElementById('bday-tab-upcoming')) setBirthdayFilterTab('upcoming');
        } else if (view === 'turns') {
          const now = new Date();
          turnsStatsDate = createLocalDate(now.getFullYear(), now.getMonth(), 1);
          setTurnsSubTab('upcoming');
          setTurnsStatsMode('month');
          ['view-turns', 'turns-upcoming-panel', 'turns-list-container', 'turns-stats-panel'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.scrollTop = 0; el.scrollLeft = 0; }
          });
        } else if (view === 'meds') {
          const now = new Date();
          healthControlStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
          medStatsDate = new Date(now.getFullYear(), now.getMonth(), 1);
          activeHealthControlSubTab = 'hoy';
          activeMedicationSubTab = 'today';
          if (typeof setHealthControlStatsMode === 'function') setHealthControlStatsMode('month');
          if (typeof setMedicationStatsMode === 'function') setMedicationStatsMode('month');
          switchMedRegistration('control');
          ['view-meds', 'medSubViewHoy', 'medSubViewStats', 'medSubViewMeds', 'allMedsList', 'medicationViewToday', 'medicationViewStats'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.scrollTop = 0; el.scrollLeft = 0; }
          });
        } else if (view === 'baby') {
          if (typeof window.resetBtAllToFirst === 'function') window.resetBtAllToFirst();
        }
      } catch (error) {
        console.error('No se pudieron reiniciar los sub-menús de', view, error);
      }
    }

    function openPremiumPaywall(view) {
      try { if (window.OmniTaskNative && typeof window.OmniTaskNative.logAnalyticsEvent === 'function') window.OmniTaskNative.logAnalyticsEvent('paywall_opened', String(view || 'pro')); } catch (_) {}
      const modal = document.getElementById('premiumPaywallModal');
      if (!modal) return;
      const name = PREMIUM_VIEW_NAMES[view] || PREMIUM_FEATURES[view] || 'OmniTask Premium';
      const title = document.getElementById('premiumPaywallFeature');
      const desc = document.getElementById('premiumPaywallDesc');
      const testBadge = document.getElementById('paywall-test-badge');
      const vidHoursText = document.getElementById('paywall-video-hours-text');
      const vidBar = document.getElementById('paywall-video-progress-bar');
      const vidBtn = document.getElementById('paywallWatchVideoBtn');
      const trialInfo = document.getElementById('paywall-trial-info');

      if (title) {
        title.textContent = view === 'plan'
          ? 'Tu Plan OmniTask'
          : `Desbloquea ${name}`;
      }
      const isPaidOnly = PAID_ONLY_FEATURES.includes(view);
      const vidBox = document.getElementById('paywall-video-progress-box');
      if (vidBox) vidBox.classList.toggle('hidden', isPaidOnly);
      if (vidBtn) vidBtn.classList.toggle('hidden', isPaidOnly);
      if (desc) {
        if (view === 'pdf') {
          desc.innerHTML = `Los <strong>Reportes PDF con gráficos</strong> son exclusivos del <strong>Pago Único (${PREMIUM_PRICE_LABEL})</strong> (también disponibles en tu prueba de 24 horas). Incluye perfiles ilimitados, Sync en la Nube y cero anuncios para siempre.`;
        } else if (view === 'cloud_sync') {
          desc.innerHTML = `Con <strong>1 video (+2h)</strong> puedes usar la <strong>Sincronización en la Nube</strong> con <strong>1 sala compartida</strong> (creada o como invitado). Con <strong>Pago Único (${PREMIUM_PRICE_LABEL})</strong> tienes salas ilimitadas y cero anuncios para siempre.`;
        } else if (view === 'multi_sync') {
          desc.innerHTML = `Con videos puedes tener <strong>1 sala compartida activa</strong> (creada o como invitado). Para crear o unirte a <strong>salas ilimitadas</strong> (además de Reportes PDF y cero anuncios) desbloquea el <strong>Pago Único (${PREMIUM_PRICE_LABEL})</strong>.`;
        } else if (view === 'multi_vehicle' || view === 'multi_pet' || view === 'multi_baby' || view === 'multi_patient' || view === 'multi_turns') {
          const itemLbl = view === 'multi_vehicle' ? 'vehículos' : (view === 'multi_pet' ? 'mascotas' : (view === 'multi_patient' ? 'pacientes' : (view === 'multi_turns' ? 'perfiles de turnos' : 'bebés')));
          desc.innerHTML = `Con videos puedes gestionar <strong>1 perfil</strong>. Para agregar <strong>${itemLbl} ilimitados</strong> (además de Reportes PDF, Sync en la Nube y cero anuncios) desbloquea el <strong>Pago Único (${PREMIUM_PRICE_LABEL})</strong>.`;
        } else if (view === 'tabs') {
          desc.innerHTML = `Ocultar o mostrar pestañas es parte de <strong>OmniTask Premium</strong>. Desbloquéalo temporalmente con 1 video (+2h) o para siempre con el pago único (${PREMIUM_PRICE_LABEL}).`;
        } else {
          desc.innerHTML = `Con <strong>1 video (+2h)</strong> accedes a Turnos, Finanzas, Salud y hasta <strong>1 vehículo, 1 mascota y 1 bebé</strong>. Con <strong>Pago Único (${PREMIUM_PRICE_LABEL})</strong> tienes perfiles ilimitados, <strong>Reportes PDF</strong>, <strong>Sync en la Nube</strong> y cero videos para siempre.`;
        }
      }
      if (testBadge) {
        const isTest = !PREMIUM_ENFORCED && isMonetizationEnforced();
        testBadge.classList.toggle('hidden', !isTest);
      }
      const videoMs = getVideoUnlockRemainingMs();
      const trialMs = getTrialRemainingMs();
      const pct = Math.min(100, Math.round(((videoMs / 3600000) / VIDEO_MAX_CAP_HOURS) * 100));
      if (vidHoursText) vidHoursText.textContent = `${formatRemainingHours(videoMs)} / ${VIDEO_MAX_CAP_HOURS}h`;
      if (vidBar) vidBar.style.width = `${pct}%`;
      if (trialInfo) {
        if (trialMs > 0) {
          const hLeft = Math.max(1, Math.ceil(trialMs / 3600000));
          trialInfo.textContent = `Aún tienes ${hLeft} hora(s) de prueba gratis. También puedes sumar +2h por video (máx. 12h).`;
        } else {
          trialInfo.textContent = 'Cada video corto suma +2 horas de acceso completo (acumulable hasta 12h).';
        }
      }
      if (vidBtn) {
        const atCap = videoMs >= (VIDEO_MAX_CAP_HOURS * 3600000 - 600000);
        vidBtn.disabled = atCap;
        vidBtn.innerHTML = atCap
          ? '<span>✅ Tope máximo alcanzado (12h)</span>'
          : '<span>🎬 Ver 1 video (+2 horas gratis)</span>';
      }

      modal.classList.remove('hidden');
      modal.classList.add('flex');
      const closeBtn = document.getElementById('premiumPaywallCloseBtn');
      if (closeBtn) closeBtn.focus();
    }

    function closePremiumPaywall(keepCurrentView) {
      const modal = document.getElementById('premiumPaywallModal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
      const hadTeaser = !!_paywallTeaserView;
      clearPaywallTeaserBlur();
      if (!keepCurrentView && hadTeaser && !hasFullAccess()) {
        switchView(activeView && canUseView(activeView) ? activeView : 'month');
      }
    }

    function grantRewardedVideoHours(hours) {
      const addMs = (Number(hours) || VIDEO_REWARD_HOURS) * 3600000;
      const now = Date.now();
      const current = Math.max(now, getVideoUnlockUntilMs());
      const cap = now + (VIDEO_MAX_CAP_HOURS * 3600000);
      const nextUntil = Math.min(cap, current + addMs);
      saveVideoUnlockUntilMs(nextUntil);
      applyPlanLocks();
      const targetView = _paywallPendingView;
      _paywallPendingView = null;
      closePremiumPaywall(true);
      if (targetView && PREMIUM_VIEWS.includes(targetView)) {
        switchView(targetView, true);
      }
      showToast('¡+2 horas desbloqueadas!', `Tienes ${formatRemainingHours(nextUntil - now)} de acceso completo acumulados (máx. 12h).`, 'fa-circle-check', 'text-emerald-400');
    }

    window.onOmniTaskRewardedAdResult = function(result) {
      if (!result || typeof result !== 'object') return;
      if (result.ok) {
        grantRewardedVideoHours(result.rewardHours || VIDEO_REWARD_HOURS);
      } else if (result.cancelled) {
        showToast('Video incompleto', 'Debes ver el video completo para recibir las +2 horas gratis.', 'fa-circle-info', 'text-slate-300');
      } else {
        showToast('Video no disponible', result.error || 'No se pudo cargar el anuncio. Revisa tu conexión.', 'fa-triangle-exclamation', 'text-amber-400');
      }
    };

    async function startRewardedVideoUnlock() {
      const remaining = getVideoUnlockRemainingMs();
      if (remaining >= (VIDEO_MAX_CAP_HOURS * 3600000 - 600000)) {
        showToast('Tope de 12h alcanzado', 'Ya tienes el máximo de 12 horas acumuladas.', 'fa-circle-info', 'text-cyan-300');
        return;
      }
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.showRewardedAd === 'function') {
          showToast('Cargando video...', 'Preparando anuncio recompensado (+2h).', 'fa-circle-info', 'text-cyan-300');
          window.OmniTaskNative.showRewardedAd();
          return;
        }
        // En navegador web/PWA en modo prueba: simulación rápida de 2 segundos
        if (isMonetizationEnforced()) {
          showToast('🧪 Video de prueba (Web)', 'Simulando anuncio premiado de 2 segundos...', 'fa-circle-info', 'text-indigo-300');
          setTimeout(() => {
            window.onOmniTaskRewardedAdResult({ ok: true, rewardHours: VIDEO_REWARD_HOURS, source: 'web_sim' });
          }, 2000);
          return;
        }
      } catch (err) {
        showToast('Error al cargar video', String((err && err.message) || err || ''), 'fa-triangle-exclamation', 'text-amber-400');
      }
    }

    window.getOmniTaskPriceLabel = () => PREMIUM_PRICE_LABEL;
    window.getOmniTaskPriceLabel = () => PREMIUM_PRICE_LABEL;
    window.onOmniTaskBillingPrice = function(priceStr) {
      const p = String(priceStr || '').trim();
      if (!p) return;
      PREMIUM_PRICE_LABEL = p;
      try { localStorage.setItem('omnitask_play_price_v1', p); } catch (_) {}
      try {
        document.querySelectorAll('#settings-buy-premium-btn, #paywall-buy-btn, #trial-day6-banner').forEach(el => {
          if (el.innerHTML && el.innerHTML.includes('$4.990')) {
            el.innerHTML = el.innerHTML.replace(/\$4\.990/g, p);
          }
        });
        if (typeof updatePlanStatusUI === 'function') updatePlanStatusUI();
      } catch (_) {}
    };

    window.onOmniTaskBillingResult = function(result) {
      if (!result || typeof result !== 'object') return;
      if (result.ok && result.isPremium) {
        setPremium(true);
        const targetView = _paywallPendingView;
        _paywallPendingView = null;
        closePremiumPaywall(true);
        if (targetView && PREMIUM_VIEWS.includes(targetView)) {
          switchView(targetView, true);
        }
        showToast('¡OmniTask Premium Activado!', 'Tienes acceso de por vida a Turnos, Salud, Bebé y Vehículos ilimitados sin anuncios.', 'fa-circle-check', 'text-emerald-400');
      } else if (result.ok && result.isPremium === false) {
        if (PREMIUM_ENFORCED && isLifetimePremium()) {
          setPremium(false);
        }
      } else if (result.cancelled) {
        showToast('Compra cancelada', 'No se realizó ningún cobro.', 'fa-circle-info', 'text-slate-300');
      } else {
        showToast('Google Play Billing', result.error || 'No se pudo completar la compra. Verifica que el producto exista en Play Console y tu cuenta sea tester de licencia.', 'fa-triangle-exclamation', 'text-amber-400');
      }
    };

    async function syncGooglePlayEntitlementOnBoot() {
      if (PREMIUM_ENFORCED) {
        try { localStorage.removeItem(MONETIZATION_TEST_MODE_KEY); localStorage.removeItem('omnitask_trial_sim_override_v1'); } catch (_) {}
      }
      syncAntiReinstallTrialLock();
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.checkPremiumStatus === 'function') {
          window.OmniTaskNative.checkPremiumStatus(PLAY_BILLING_PRODUCT_ID);
          return;
        }
        const capPurchases = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Purchases;
        if (capPurchases && typeof capPurchases.getCustomerInfo === 'function') {
          const info = await capPurchases.getCustomerInfo();
          const entitlements = (info && info.customerInfo && info.customerInfo.entitlements && info.customerInfo.entitlements.active) || {};
          if (Object.keys(entitlements).length > 0) setPremium(true);
        }
      } catch (err) {
        console.warn('No se pudo consultar el estado de Google Play Billing:', err);
      }
    }

    async function startPremiumPurchase() {
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.purchasePremium === 'function') {
          showToast('Conectando con Google Play...', `Cargando producto ${PLAY_BILLING_PRODUCT_ID} (${PREMIUM_PRICE_LABEL}).`, 'fa-circle-info', 'text-amber-300');
          window.OmniTaskNative.purchasePremium(PLAY_BILLING_PRODUCT_ID);
          return;
        }
        showToast('Disponible en Android (Play Store)', `En el APK Android se abrirá Google Play Billing (${PREMIUM_PRICE_LABEL} pago único). En navegador usa el panel de prueba en Ajustes.`, 'fa-circle-info', 'text-amber-400');
      } catch (err) {
        const msg = String((err && err.message) || err || '');
        if (/cancel/i.test(msg)) {
          window.onOmniTaskBillingResult({ ok: false, cancelled: true });
        } else {
          window.onOmniTaskBillingResult({ ok: false, error: msg });
        }
      }
    }

    async function restorePremiumPurchases() {
      try {
        if (window.OmniTaskNative && typeof window.OmniTaskNative.restorePurchases === 'function') {
          showToast('Verificando compras...', 'Consultando Google Play...', 'fa-arrows-rotate', 'text-sky-300');
          window.OmniTaskNative.restorePurchases(PLAY_BILLING_PRODUCT_ID);
          return;
        }
        showToast('Restaurar compra', 'La restauración automática funciona en la app instalada desde Google Play.', 'fa-circle-info', 'text-slate-300');
      } catch (err) {
        showToast('Error al restaurar', String((err && err.message) || err || ''), 'fa-triangle-exclamation', 'text-amber-400');
      }
    }

    // ----- Panel secreto de prueba de monetización (5 toques en la versión) -----
    function handleVersionSecretTap() { /* Desactivado en producción */ }

    function setMonetizationTestMode(enabled) {
      try { localStorage.setItem(MONETIZATION_TEST_MODE_KEY, enabled ? '1' : '0'); } catch (_) {}
      applyPlanLocks();
      if (!enabled) {
        try { localStorage.removeItem('omnitask_trial_sim_override_v1'); } catch (_) {}
        clearPaywallTeaserBlur();
      } else if (!canUseView(activeView)) {
        switchView('month');
      }
      showToast(
        enabled ? '🧪 Modo Prueba ACTIVADO' : 'Modo Prueba desactivado',
        enabled ? 'Ahora ves la experiencia real del Modelo C Híbrido solo en este teléfono.' : 'App de vuelta en acceso libre.',
        'fa-circle-info',
        enabled ? 'text-indigo-300' : 'text-slate-300'
      );
    }

    function simMonetizationState(action) {
      if (!isMonetizationEnforced()) {
        try { localStorage.setItem(MONETIZATION_TEST_MODE_KEY, '1'); } catch (_) {}
      }
      if (action === 'trial7') {
        const now = Date.now();
        try { localStorage.setItem('omnitask_trial_sim_override_v1', '1'); } catch (_) {}
        try { localStorage.setItem(TRIAL_START_STORAGE_KEY, String(now)); } catch (_) {}
        try { localStorage.setItem(PREMIUM_STORAGE_KEY, '0'); } catch (_) {}
        saveVideoUnlockUntilMs(0);
        showToast('🧪 Simulación: Prueba 7 días', 'Reloj reiniciado a 7 días gratis.', 'fa-circle-check', 'text-emerald-400');
      } else if (action === 'expired') {
        const expiredStart = Date.now() - (TRIAL_MS + 3600000);
        try { localStorage.setItem('omnitask_trial_sim_override_v1', '1'); } catch (_) {}
        try { localStorage.setItem(TRIAL_START_STORAGE_KEY, String(expiredStart)); } catch (_) {}
        try { localStorage.setItem(PREMIUM_STORAGE_KEY, '0'); } catch (_) {}
        saveVideoUnlockUntilMs(0);
        showToast('🧪 Simulación: Prueba vencida', 'Turnos, Salud, Bebé y +1 vehículo bloqueados.', 'fa-lock', 'text-rose-300');
      } else if (action === 'add12h') {
        grantRewardedVideoHours(VIDEO_REWARD_HOURS);
        return;
      } else if (action === 'clearVideo') {
        saveVideoUnlockUntilMs(0);
        showToast('🧪 Horas de video limpiadas', 'Horas acumuladas en 0h.', 'fa-circle-info', 'text-slate-300');
      } else if (action === 'premiumOn') {
        if (typeof tabVisibility === 'object' && tabVisibility) {
          Object.keys(tabVisibility).forEach(k => { tabVisibility[k] = true; });
          try { localStorage.setItem(TAB_VISIBILITY_KEY, JSON.stringify(tabVisibility)); } catch (_) {}
        }
        setPremium(true);
        showToast('🧪 Simulación: Premium ON', 'Acceso vitalicio sin anuncios activo.', 'fa-star', 'text-amber-300');
        return;
      } else if (action === 'day6') {
        const day6Start = Date.now() - (TRIAL_MS - 20 * 3600000);
        try { localStorage.setItem('omnitask_trial_sim_override_v1', '1'); } catch (_) {}
        try { localStorage.setItem(TRIAL_START_STORAGE_KEY, String(day6Start)); } catch (_) {}
        try { localStorage.setItem(PREMIUM_STORAGE_KEY, '0'); } catch (_) {}
        try { localStorage.removeItem('omnitask_day6_banner_dismissed'); } catch (_) {}
        saveVideoUnlockUntilMs(0);
        showToast('🧪 Simulación: Día 6', 'Verás el aviso amigable de último día gratis.', 'fa-circle-info', 'text-amber-300');
      } else if (action === 'premiumOff') {
        setPremium(false);
        showToast('🧪 Simulación: Premium OFF', 'Volviste al estado normal de prueba/videos.', 'fa-circle-info', 'text-slate-300');
        return;
      }
      applyPlanLocks();
      if (!canUseView(activeView)) switchView('month');
    }

    function dismissDay6Banner() {
      try { localStorage.setItem('omnitask_day6_banner_dismissed', '1'); } catch (_) {}
      const el = document.getElementById('trial-day6-banner');
      if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
    }

    let _welcomeStep = 1;
    function setWelcomeStepUI(step) {
      _welcomeStep = Math.max(1, Math.min(4, Number(step) || 1));
      for (let i = 1; i <= 4; i++) {
        const el = document.getElementById(`welcome-step-${i}`);
        if (el) el.classList.toggle('hidden', i !== _welcomeStep);
        const dot = document.getElementById(`welcome-dot-${i}`);
        if (dot) dot.className = i === _welcomeStep ? 'w-5 h-1.5 rounded-full bg-teal-400 transition-all' : 'w-2 h-1.5 rounded-full bg-slate-600 transition-all';
      }
      const ctr = document.getElementById('welcome-step-counter');
      if (ctr) ctr.textContent = `Paso ${_welcomeStep} de 4 · Guía rápida`;
      const prevBtn = document.getElementById('welcome-prev-btn');
      if (prevBtn) prevBtn.classList.toggle('hidden', _welcomeStep <= 1);
      const nextBtn = document.getElementById('welcome-next-btn');
      if (nextBtn) nextBtn.textContent = _welcomeStep >= 4 ? (window.t ? window.t('welcome_start') : 'Empezar a usar OmniTask') : (window.t ? window.t('welcome_next') : 'Siguiente');
    }
    window.stepWelcomeOnboarding = function (delta) {
      if (_welcomeStep + delta > 4) { closeWelcomeOnboarding(); return; }
      setWelcomeStepUI(_welcomeStep + delta);
    };

    function openWelcomeOnboarding(force) {
      if (!force) {
        try { if (localStorage.getItem('omnitask_welcome_seen_v1') === '1') return; } catch (_) {}
      }
      const modal = document.getElementById('welcome-onboarding-modal');
      if (!modal) return;
      setWelcomeStepUI(1);
      const noteEl = document.getElementById('welcome-onboarding-trial-note');
      if (noteEl) {
        noteEl.textContent = isMonetizationEnforced()
          ? '🎁 Acaban de comenzar tus 24 horas de prueba gratis con todos los módulos desbloqueados y sin anuncios.'
          : '🎁 Tienes todos los módulos activos para probar la app a tu ritmo. Tus datos se guardan directo en tu teléfono.';
      }
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeWelcomeOnboarding() {
      try { localStorage.setItem('omnitask_welcome_seen_v1', '1'); } catch (_) {}
      const modal = document.getElementById('welcome-onboarding-modal');
      if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
    }

    setTimeout(() => {
      try { openWelcomeOnboarding(false); } catch (_) {}
    }, 550);

    setInterval(() => {
      if (isMonetizationEnforced()) {
        applyPlanLocks();
      }
    }, 60000);

