// ===== MÓDULO 36: TEMAS ILUSTRADOS Y AVATARES OFFLINE =====
    let appTheme = readStoredValue('cal_app_theme', 'dark') === 'light' ? 'light' : 'dark';
    function applyAppTheme() {
      const isLight = appTheme === 'light';
      document.documentElement.classList.toggle('theme-light', isLight);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', isLight ? '#f8fafc' : '#0c0d10');
      const iconEl = document.getElementById('theme-toggle-icon');
      if (iconEl) iconEl.className = isLight ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
      const labelEl = document.getElementById('theme-toggle-label');
      if (labelEl) labelEl.textContent = isLight ? 'Noche' : 'Día';
      const selectEl = document.getElementById('app-theme-setting');
      if (selectEl) selectEl.value = appTheme;
    }
    function setAppTheme(mode) {
      appTheme = mode === 'light' ? 'light' : 'dark';
      try { window.OmniStore.set('cal_app_theme', appTheme); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      applyAppTheme();
      if (typeof renderShiftStatistics === 'function') {
        try { renderShiftStatistics(); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      }
      if (typeof window.renderBabyTrackerView === 'function' && activeView === 'baby') {
        try { window.renderBabyTrackerView(); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      }
    }
    function toggleAppTheme() {
      setAppTheme(appTheme === 'light' ? 'dark' : 'light');
    }
    applyAppTheme();
    // === TEMAS ILUSTRADOS (v1.1.145) ===
    const STORAGE_KEY_BG_THEME = 'cal_bg_theme_v1';
    function isChristmasSeason() { const d = new Date(); return d.getMonth() === 11 && d.getDate() <= 27; }
    function isNewYearSeason() {
      const d = new Date();
      const m = d.getMonth();
      const day = d.getDate();
      return (m === 11 && day >= 28) || (m === 0 && day <= 2);
    }
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.classList.toggle('ot-december', isChristmasSeason());
      document.documentElement.classList.toggle('ot-newyear', isNewYearSeason());
    }
    const OMNITASK_BG_THEMES = [
      { id: 'default', name: 'Clásico', mode: null, free: true, img: '' },
      { id: 'cerezos', name: 'Cerezos', mode: 'light', free: true, img: './themes/cerezos.webp' },
      { id: 'noche', name: 'Noche', mode: 'dark', free: true, img: './themes/noche.webp' },
      { id: 'aurora', name: 'Aurora', mode: 'dark', free: true, img: './themes/aurora.webp' },
      { id: 'navidad', name: 'Navidad', mode: 'dark', free: true, img: './themes/navidad.webp' },
      { id: 'navidad_aldea', name: 'Aldea Navideña', mode: 'dark', free: true, img: './themes/navidad_aldea.webp' },
      { id: 'navidad_nieve', name: 'Mañana Nevada', mode: 'light', free: true, img: './themes/navidad_nieve.webp' },
      { id: 'navidad_regalos', name: 'Dulce Navidad', mode: 'light', free: true, img: './themes/navidad_regalos.webp' },
      { id: 'anonuevo_fuegos', name: 'Fuegos Artificiales', mode: 'dark', free: true, img: './themes/anonuevo_fuegos.webp' },
      { id: 'anonuevo_gala', name: 'Noche de Gala', mode: 'dark', free: true, img: './themes/anonuevo_gala.webp' },
      { id: 'anonuevo_amanecer', name: 'Amanecer Dorado', mode: 'light', free: true, img: './themes/anonuevo_amanecer.webp' },
      { id: 'anonuevo_confeti', name: 'Confeti Festivo', mode: 'light', free: true, img: './themes/anonuevo_confeti.webp' },
      { id: 'osito', name: 'Osito Pastel', mode: 'light', free: false, img: './themes/osito.webp' },
      { id: 'montanas', name: 'Montañas', mode: 'dark', free: false, img: './themes/montanas.webp' },
      { id: 'gatito', name: 'Gatito', mode: 'light', free: false, img: './themes/gatito.webp' },
      { id: 'bosque', name: 'Bosque', mode: 'dark', free: false, img: './themes/bosque.webp' },
      { id: 'oceano', name: 'Océano Coral', mode: 'light', free: false, img: './themes/oceano.webp' },
      { id: 'cafe', name: 'Café Tarde', mode: 'light', free: false, img: './themes/cafe.webp' },
      { id: 'lavanda', name: 'Lavanda', mode: 'light', free: false, img: './themes/lavanda.webp' },
      { id: 'galaxia', name: 'Galaxia Neón', mode: 'dark', free: false, img: './themes/galaxia.webp' },
      { id: 'atardecer', name: 'Atardecer Austral', mode: 'dark', free: false, img: './themes/atardecer.webp' },
      { id: 'ciberpunk', name: 'Ciberpunk Bokeh', mode: 'dark', free: false, img: './themes/ciberpunk.webp' },
      { id: 'lluvia', name: 'Lluvia Nocturna', mode: 'dark', free: false, img: './themes/lluvia.webp' },
      { id: 'luna', name: 'Luna Minimalista', mode: 'dark', free: false, img: './themes/luna.webp' },
      { id: 'perrito', name: 'Perrito Pastel', mode: 'light', free: false, img: './themes/perrito.webp' },
      { id: 'botanico', name: 'Jardín Botánico', mode: 'light', free: false, img: './themes/botanico.webp' },
      { id: 'marmol', name: 'Mármol Dorado', mode: 'light', free: false, img: './themes/marmol.webp' },
      { id: 'arena', name: 'Arena Terracota', mode: 'light', free: false, img: './themes/arena.webp' },
      { id: 'matcha', name: 'Matcha Zen', mode: 'light', free: false, img: './themes/matcha.webp' }
    ];
    let activeBgTheme = readStoredValue(STORAGE_KEY_BG_THEME, 'default') || 'default';
    function applyBgTheme(skipModeSync = false) {
      const themeObj = OMNITASK_BG_THEMES.find(t => t.id === activeBgTheme) || OMNITASK_BG_THEMES[0];
      const imgEl = document.getElementById('ot-bg-theme-img');
      if (themeObj.id === 'default' || !themeObj.img) {
        document.documentElement.removeAttribute('data-bg-theme');
        if (imgEl) imgEl.removeAttribute('src');
      } else {
        document.documentElement.setAttribute('data-bg-theme', themeObj.id);
        if (imgEl) imgEl.setAttribute('src', themeObj.img);
        if (!skipModeSync && themeObj.mode && appTheme !== themeObj.mode) {
          setAppTheme(themeObj.mode);
        }
      }
      const badge = document.getElementById('ot-bg-theme-active-badge');
      if (badge) badge.textContent = themeObj.name;
      renderBgThemePicker();
    }
    function selectBgTheme(themeId) {
      const themeObj = OMNITASK_BG_THEMES.find(t => t.id === themeId);
      if (!themeObj) return;
      if (!themeObj.free && typeof PREMIUM_ENFORCED !== 'undefined' && PREMIUM_ENFORCED) {
        const hasPro = typeof hasPaidOrTrialProAccess === 'function' && hasPaidOrTrialProAccess();
        if (!hasPro) {
          if (typeof openPremiumPaywall === 'function') openPremiumPaywall('themes');
          return;
        }
      }
      activeBgTheme = themeObj.id;
      try { window.OmniStore.set(STORAGE_KEY_BG_THEME, activeBgTheme); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      applyBgTheme(false);
    }
    function renderBgThemePicker() {
      const grid = document.getElementById('ot-bg-theme-grid');
      if (!grid) return;
      const hasPro = (typeof PREMIUM_ENFORCED === 'undefined' || !PREMIUM_ENFORCED) || (typeof hasPaidOrTrialProAccess === 'function' && hasPaidOrTrialProAccess());
      const isDec = (typeof isChristmasSeason === 'function') ? isChristmasSeason() : (new Date().getMonth() === 11 && new Date().getDate() <= 27);
      const isNY = (typeof isNewYearSeason === 'function') ? isNewYearSeason() : false;
      const visibleThemes = OMNITASK_BG_THEMES.filter(t => {
        if (t.id.startsWith('navidad')) return isDec || t.id === activeBgTheme;
        if (t.id.startsWith('anonuevo')) return isNY || t.id === activeBgTheme;
        return true;
      });
      grid.innerHTML = visibleThemes.map(t => {
        const isSel = t.id === activeBgTheme;
        const locked = !t.free && !hasPro;
        const previewHtml = t.img
          ? `<img src="${t.img}" alt="${typeof escapeHtml === 'function' ? escapeHtml(t.name) : t.name}" class="w-full h-14 object-cover object-bottom" loading="lazy" decoding="async" />`
          : `<div class="w-full h-14 bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center text-base">🌙</div>`;
        return `
          <button type="button" data-action="selectBgTheme" data-arg="${escapeHtml(t.id)}"
            class="relative rounded-xl overflow-hidden border text-left transition ${isSel ? 'ot-theme-selected border-cyan-400' : 'border-slate-700 hover:border-slate-500'}">
            ${previewHtml}
            <div class="px-1.5 py-1 bg-slate-950/85 text-[11px] font-semibold text-slate-100 truncate flex items-center justify-between gap-1">
              <span class="truncate">${typeof escapeHtml === 'function' ? escapeHtml(t.name) : t.name}</span>
              ${locked ? '<span class="text-amber-300 shrink-0">🔒</span>' : (t.free ? '' : '<span class="text-emerald-300 shrink-0">★</span>')}
            </div>
          </button>
        `;
      }).join('');
    }
    window.applyBgTheme = applyBgTheme;
    window.selectBgTheme = selectBgTheme;
    const STORAGE_KEY_BG_OPACITY = 'cal_bg_opacity_v1';
    let activeBgOpacity = Math.min(85, Math.max(10, Number(readStoredValue(STORAGE_KEY_BG_OPACITY, '72')) || 72));
    function applyBgOpacity() {
      const a = activeBgOpacity / 100;
      const cellA = Math.max(0.05, +(a * 0.40).toFixed(2));
      const headA = Math.min(0.90, +(a + 0.16).toFixed(2));
      document.documentElement.style.setProperty('--ot-bg-card-alpha', String(a));
      document.documentElement.style.setProperty('--ot-cal-cell-alpha', String(cellA));
      document.documentElement.style.setProperty('--ot-header-alpha', String(headA));
      const lbl = document.getElementById('ot-bg-opacity-label');
      if (lbl) lbl.textContent = activeBgOpacity + '%';
      const sld = document.getElementById('ot-bg-opacity-slider');
      if (sld && Number(sld.value) !== activeBgOpacity) sld.value = String(activeBgOpacity);
    }
    function setBgThemeOpacity(val) {
      activeBgOpacity = Math.min(85, Math.max(10, Number(val) || 72));
      try { window.OmniStore.set(STORAGE_KEY_BG_OPACITY, String(activeBgOpacity)); } catch (e) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('01-app-core.js', e); }
      applyBgOpacity();
    }
    window.toggleSettingsBgThemesBox = function () {
      const box = document.getElementById('ot-bg-theme-collapse-body');
      const chev = document.getElementById('ot-bg-theme-chevron');
      if (!box) return;
      const isHidden = box.classList.toggle('hidden');
      if (chev) chev.textContent = isHidden ? '▸' : '▾';
    };
    window.setBgThemeOpacity = setBgThemeOpacity;
    window.renderBgThemePicker = renderBgThemePicker;
    applyBgOpacity();
    applyBgTheme(true);

    // === AVATARES OFFLINE (v1.1.145) ===
    window.OMNITASK_AVATARS = [
      // Bebés (7)
      { id: 'bebe_nina', cat: 'baby', name: 'Bebé Niña', img: './avatars/bebe_nina.webp' },
      { id: 'bebe_nino', cat: 'baby', name: 'Bebé Niño', img: './avatars/bebe_nino.webp' },
      { id: 'bebe', cat: 'baby', name: 'Bebé', img: './avatars/bebe.webp' },
      { id: 'bebe_durmiendo', cat: 'baby', name: 'Durmiendo', img: './avatars/bebe_durmiendo.webp' },
      { id: 'bebe_gorrito', cat: 'baby', name: 'Gorrito', img: './avatars/bebe_gorrito.webp' },
      { id: 'bebe_rizos', cat: 'baby', name: 'Rizos', img: './avatars/bebe_rizos.webp' },
      { id: 'bebe_lazo', cat: 'baby', name: 'Moñito', img: './avatars/bebe_lazo.webp' },
      { id: 'bebe_sonriente', cat: 'baby', name: 'Bebé Sonriente', img: './avatars/bebe_sonriente.webp' },
      { id: 'bebe_chupete', cat: 'baby', name: 'Con Chupete', img: './avatars/bebe_chupete.webp' },
      { id: 'bebe_coronita', cat: 'baby', name: 'Coronita', img: './avatars/bebe_coronita.webp' },
      { id: 'bebe_osito', cat: 'baby', name: 'Traje Osito', img: './avatars/bebe_osito.webp' },
      { id: 'bebe_conejito', cat: 'baby', name: 'Traje Conejito', img: './avatars/bebe_conejito.webp' },
      { id: 'bebe_luna', cat: 'baby', name: 'Pijama Noche', img: './avatars/bebe_luna.webp' },
      { id: 'bebe_biberon', cat: 'baby', name: 'Mamadera', img: './avatars/bebe_biberon.webp' },
      { id: 'bebe_lentes', cat: 'baby', name: 'Lentes Sol', img: './avatars/bebe_lentes.webp' },
      { id: 'bebe_gorro_lana', cat: 'baby', name: 'Gorro Lana', img: './avatars/bebe_gorro_lana.webp' },
      { id: 'bebe_flor', cat: 'baby', name: 'Florcita', img: './avatars/bebe_flor.webp' },
      // Personas simples sin oficio (14) - Salud, Finanzas, Vehículos
      { id: 'papa_adulto', cat: 'simple', name: 'Papá', img: './avatars/papa_adulto.webp' },
      { id: 'mama_adulta', cat: 'simple', name: 'Mamá', img: './avatars/mama_adulta.webp' },
      { id: 'papa_joven', cat: 'simple', name: 'Hombre Joven', img: './avatars/papa_joven.webp' },
      { id: 'mama_joven', cat: 'simple', name: 'Mujer Joven', img: './avatars/mama_joven.webp' },
      { id: 'joven_m_2', cat: 'simple', name: 'Chico Lentes', img: './avatars/joven_m_2.webp' },
      { id: 'joven_f_2', cat: 'simple', name: 'Chica Joven', img: './avatars/joven_f_2.webp' },
      { id: 'chico', cat: 'simple', name: 'Chico', img: './avatars/chico.webp' },
      { id: 'chica', cat: 'simple', name: 'Chica', img: './avatars/chica.webp' },
      { id: 'hombre_barba', cat: 'simple', name: 'Hombre Adulto', img: './avatars/hombre_barba.webp' },
      { id: 'mujer_lentes', cat: 'simple', name: 'Mujer Adulta', img: './avatars/mujer_lentes.webp' },
      { id: 'abuelo', cat: 'simple', name: 'Abuelo', img: './avatars/abuelo.webp' },
      { id: 'abuela', cat: 'simple', name: 'Abuela', img: './avatars/abuela.webp' },
      { id: 'nino', cat: 'simple', name: 'Niño', img: './avatars/nino.webp' },
      { id: 'nina', cat: 'simple', name: 'Niña', img: './avatars/nina.webp' },
      { id: 'chico_gorra', cat: 'simple', name: 'Chico Gorra', img: './avatars/chico_gorra.webp' },
      { id: 'chica_coleta', cat: 'simple', name: 'Chica Coleta', img: './avatars/chica_coleta.webp' },
      { id: 'joven_gamer', cat: 'simple', name: 'Gamer', img: './avatars/joven_gamer.webp' },
      { id: 'chica_lentes_2', cat: 'simple', name: 'Chica Lentes', img: './avatars/chica_lentes_2.webp' },
      { id: 'hombre_deporte', cat: 'simple', name: 'Deportista (H)', img: './avatars/hombre_deporte.webp' },
      { id: 'mujer_deporte', cat: 'simple', name: 'Deportista (M)', img: './avatars/mujer_deporte.webp' },
      { id: 'tio_barba', cat: 'simple', name: 'Tío', img: './avatars/tio_barba.webp' },
      { id: 'tia_rizos', cat: 'simple', name: 'Tía', img: './avatars/tia_rizos.webp' },
      { id: 'adolescente_m', cat: 'simple', name: 'Adolescente (H)', img: './avatars/adolescente_m.webp' },
      { id: 'adolescente_f', cat: 'simple', name: 'Adolescente (M)', img: './avatars/adolescente_f.webp' },
      // Oficios / Profesiones M y F (33) - Turnos (sin TENS, solo Paramédico/a)
      { id: 'medico', cat: 'turns', name: 'Médico', img: './avatars/medico.webp' },
      { id: 'medica', cat: 'turns', name: 'Médica', img: './avatars/medica.webp' },
      { id: 'enfermero', cat: 'turns', name: 'Enfermero', img: './avatars/enfermero.webp' },
      { id: 'enfermera', cat: 'turns', name: 'Enfermera', img: './avatars/enfermera.webp' },
      { id: 'tens', cat: 'turns', name: 'Paramédico', img: './avatars/tens.webp' },
      { id: 'paramedica', cat: 'turns', name: 'Paramédica', img: './avatars/paramedica.webp' },
      { id: 'matron', cat: 'turns', name: 'Matrón', img: './avatars/matron.webp' },
      { id: 'matrona', cat: 'turns', name: 'Matrona', img: './avatars/matrona.webp' },
      { id: 'policia', cat: 'turns', name: 'Carabinero / Policía', img: './avatars/policia.webp' },
      { id: 'policia_f', cat: 'turns', name: 'Carabinera / Policía', img: './avatars/policia_f.webp' },
      { id: 'guardia_m', cat: 'turns', name: 'Guardia (H)', img: './avatars/guardia_m.webp' },
      { id: 'guardia', cat: 'turns', name: 'Guardia (M)', img: './avatars/guardia.webp' },
      { id: 'bombero', cat: 'turns', name: 'Bombero', img: './avatars/bombero.webp' },
      { id: 'bombera', cat: 'turns', name: 'Bombera', img: './avatars/bombera.webp' },
      { id: 'minero', cat: 'turns', name: 'Minero', img: './avatars/minero.webp' },
      { id: 'minera', cat: 'turns', name: 'Minera', img: './avatars/minera.webp' },
      { id: 'constructor', cat: 'turns', name: 'Constructor', img: './avatars/constructor.webp' },
      { id: 'constructora', cat: 'turns', name: 'Constructora', img: './avatars/constructora.webp' },
      { id: 'tecnico', cat: 'turns', name: 'Técnico', img: './avatars/tecnico.webp' },
      { id: 'tecnica', cat: 'turns', name: 'Técnica', img: './avatars/tecnica.webp' },
      { id: 'mecanico', cat: 'turns', name: 'Mecánico', img: './avatars/mecanico.webp' },
      { id: 'mecanica', cat: 'turns', name: 'Mecánica', img: './avatars/mecanica.webp' },
      { id: 'chofer', cat: 'turns', name: 'Chofer (H)', img: './avatars/chofer.webp' },
      { id: 'chofer_f', cat: 'turns', name: 'Chofer (M)', img: './avatars/chofer_f.webp' },
      { id: 'profesor_m', cat: 'turns', name: 'Profesor', img: './avatars/profesor_m.webp' },
      { id: 'profesor', cat: 'turns', name: 'Profesora', img: './avatars/profesor.webp' },
      { id: 'chef', cat: 'turns', name: 'Chef (H)', img: './avatars/chef.webp' },
      { id: 'chef_f', cat: 'turns', name: 'Chef (M)', img: './avatars/chef_f.webp' },
      { id: 'vendedor', cat: 'turns', name: 'Vendedor', img: './avatars/vendedor.webp' },
      { id: 'vendedora', cat: 'turns', name: 'Vendedora', img: './avatars/vendedora.webp' },
      { id: 'oficina', cat: 'turns', name: 'Ejecutivo', img: './avatars/oficina.webp' },
      { id: 'oficina_f', cat: 'turns', name: 'Ejecutiva', img: './avatars/oficina_f.webp' },
      { id: 'astronauta', cat: 'turns', name: 'Astronauta', img: './avatars/astronauta.webp' },
      { id: 'piloto', cat: 'turns', name: 'Piloto', img: './avatars/piloto.webp' },
      { id: 'azafata', cat: 'turns', name: 'Tripulante', img: './avatars/azafata.webp' },
      { id: 'electricista', cat: 'turns', name: 'Electricista', img: './avatars/electricista.webp' },
      { id: 'repartidor', cat: 'turns', name: 'Repartidor', img: './avatars/repartidor.webp' },
      { id: 'veterinario', cat: 'turns', name: 'Veterinario', img: './avatars/veterinario.webp' },
      { id: 'veterinaria', cat: 'turns', name: 'Veterinaria', img: './avatars/veterinaria.webp' },
      { id: 'dentista', cat: 'turns', name: 'Dentista', img: './avatars/dentista.webp' },
      { id: 'contador', cat: 'turns', name: 'Contador', img: './avatars/contador.webp' },
      { id: 'barista', cat: 'turns', name: 'Barista', img: './avatars/barista.webp' },
      { id: 'entrenador', cat: 'turns', name: 'Entrenador', img: './avatars/entrenador.webp' },
      // Mascotas (11)
      { id: 'pug', cat: 'pets', name: 'Pug', img: './avatars/pug.webp' },
      { id: 'husky', cat: 'pets', name: 'Husky', img: './avatars/husky.webp' },
      { id: 'cachorro', cat: 'pets', name: 'Cachorro', img: './avatars/cachorro.webp' },
      { id: 'gatito', cat: 'pets', name: 'Gatito', img: './avatars/gatito.webp' },
      { id: 'gato_gris', cat: 'pets', name: 'Gato Siamés', img: './avatars/gato_gris.webp' },
      { id: 'gato_negro', cat: 'pets', name: 'Gato Tuxedo', img: './avatars/gato_negro.webp' },
      { id: 'conejito', cat: 'pets', name: 'Conejito', img: './avatars/conejito.webp' },
      { id: 'loro', cat: 'pets', name: 'Lorito', img: './avatars/loro.webp' },
      { id: 'hamster', cat: 'pets', name: 'Hámster', img: './avatars/hamster.webp' },
      { id: 'tortuga', cat: 'pets', name: 'Tortuga', img: './avatars/tortuga.webp' },
      { id: 'pez', cat: 'pets', name: 'Pez Dorado', img: './avatars/pez.webp' },
      { id: 'golden', cat: 'pets', name: 'Golden', img: './avatars/golden.webp' },
      { id: 'chihuahua', cat: 'pets', name: 'Chihuahua', img: './avatars/chihuahua.webp' },
      { id: 'bulldog', cat: 'pets', name: 'Bulldog', img: './avatars/bulldog.webp' },
      { id: 'pastor_aleman', cat: 'pets', name: 'Pastor Alemán', img: './avatars/pastor_aleman.webp' },
      { id: 'gato_naranja', cat: 'pets', name: 'Gato Naranja', img: './avatars/gato_naranja.webp' },
      { id: 'gato_persa', cat: 'pets', name: 'Gato Persa', img: './avatars/gato_persa.webp' },
      { id: 'huron', cat: 'pets', name: 'Hurón', img: './avatars/huron.webp' },
      { id: 'erizo', cat: 'pets', name: 'Erizo', img: './avatars/erizo.webp' },
      { id: 'canario', cat: 'pets', name: 'Canario', img: './avatars/canario.webp' },
      { id: 'conejo_lop', cat: 'pets', name: 'Conejo Lop', img: './avatars/conejo_lop.webp' },
      // Extras (9)
      { id: 'zorro', cat: 'extra', name: 'Zorro', img: './avatars/zorro.webp' },
      { id: 'osito', cat: 'extra', name: 'Osito', img: './avatars/osito.webp' },
      { id: 'panda', cat: 'extra', name: 'Panda', img: './avatars/panda.webp' },
      { id: 'buho', cat: 'extra', name: 'Búho', img: './avatars/buho.webp' },
      { id: 'leon', cat: 'extra', name: 'León', img: './avatars/leon.webp' },
      { id: 'koala', cat: 'extra', name: 'Koala', img: './avatars/koala.webp' },
      { id: 'estrella', cat: 'extra', name: 'Estrella', img: './avatars/estrella.webp' },
      { id: 'robot', cat: 'extra', name: 'Robot', img: './avatars/robot.webp' },
      { id: 'corona', cat: 'extra', name: 'Corona', img: './avatars/corona.webp' },
      { id: 'unicornio', cat: 'extra', name: 'Unicornio', img: './avatars/unicornio.webp' },
      { id: 'dragon', cat: 'extra', name: 'Dragón', img: './avatars/dragon.webp' },
      { id: 'alien', cat: 'extra', name: 'Alien', img: './avatars/alien.webp' },
      { id: 'pinguino', cat: 'extra', name: 'Pingüino', img: './avatars/pinguino.webp' },
      { id: 'mapache', cat: 'extra', name: 'Mapache', img: './avatars/mapache.webp' },
      { id: 'nutria', cat: 'extra', name: 'Nutria', img: './avatars/nutria.webp' },
      { id: 'capibara', cat: 'extra', name: 'Capibara', img: './avatars/capibara.webp' },
      { id: 'cohete', cat: 'extra', name: 'Cohete', img: './avatars/cohete.webp' },
      { id: 'trofeo', cat: 'extra', name: 'Trofeo', img: './avatars/trofeo.webp' },
      { id: 'corazon', cat: 'extra', name: 'Corazón', img: './avatars/corazon.webp' },
      // Navidad (15)
      { id: 'navidad_santa', cat: 'navidad', name: 'Papá Noel', img: './avatars/navidad_santa.webp' },
      { id: 'navidad_mama_noel', cat: 'navidad', name: 'Mamá Noel', img: './avatars/navidad_mama_noel.webp' },
      { id: 'navidad_reno', cat: 'navidad', name: 'Reno Navideño', img: './avatars/navidad_reno.webp' },
      { id: 'navidad_muneco_nieve', cat: 'navidad', name: 'Muñeco de Nieve', img: './avatars/navidad_muneco_nieve.webp' },
      { id: 'navidad_elfo', cat: 'navidad', name: 'Duende Navideño', img: './avatars/navidad_elfo.webp' },
      { id: 'navidad_bebe', cat: 'navidad', name: 'Bebé Navidad', img: './avatars/navidad_bebe.webp' },
      { id: 'navidad_bebe_nina', cat: 'navidad', name: 'Bebé Niña Navidad', img: './avatars/navidad_bebe_nina.webp' },
      { id: 'navidad_perrito', cat: 'navidad', name: 'Perrito Navidad', img: './avatars/navidad_perrito.webp' },
      { id: 'navidad_gatito', cat: 'navidad', name: 'Gatito Navidad', img: './avatars/navidad_gatito.webp' },
      { id: 'navidad_oso_polar', cat: 'navidad', name: 'Osito Polar', img: './avatars/navidad_oso_polar.webp' },
      { id: 'navidad_pinguino', cat: 'navidad', name: 'Pingüino Navidad', img: './avatars/navidad_pinguino.webp' },
      { id: 'navidad_zorrito', cat: 'navidad', name: 'Zorrito Navidad', img: './avatars/navidad_zorrito.webp' },
      { id: 'navidad_chico', cat: 'navidad', name: 'Chico Navidad', img: './avatars/navidad_chico.webp' },
      { id: 'navidad_chica', cat: 'navidad', name: 'Chica Navidad', img: './avatars/navidad_chica.webp' },
      { id: 'navidad_cascanueces', cat: 'navidad', name: 'Cascanueces', img: './avatars/navidad_cascanueces.webp' },
      { id: 'navidad_angel', cat: 'navidad', name: 'Ángel Navidad', img: './avatars/navidad_angel.webp' },
      { id: 'anonuevo_chico', cat: 'anonuevo', name: 'Chico Año Nuevo', img: './avatars/anonuevo_chico.webp' },
      { id: 'anonuevo_chica', cat: 'anonuevo', name: 'Chica Año Nuevo', img: './avatars/anonuevo_chica.webp' },
      { id: 'anonuevo_bebe', cat: 'anonuevo', name: 'Bebé Año Nuevo', img: './avatars/anonuevo_bebe.webp' },
      { id: 'anonuevo_bebe_nina', cat: 'anonuevo', name: 'Bebé Niña Año Nuevo', img: './avatars/anonuevo_bebe_nina.webp' },
      { id: 'anonuevo_nino', cat: 'anonuevo', name: 'Niño Año Nuevo', img: './avatars/anonuevo_nino.webp' },
      { id: 'anonuevo_nina', cat: 'anonuevo', name: 'Niña Año Nuevo', img: './avatars/anonuevo_nina.webp' },
      { id: 'anonuevo_perrito', cat: 'anonuevo', name: 'Perrito Año Nuevo', img: './avatars/anonuevo_perrito.webp' },
      { id: 'anonuevo_gatito', cat: 'anonuevo', name: 'Gatito Año Nuevo', img: './avatars/anonuevo_gatito.webp' },
      { id: 'anonuevo_osito', cat: 'anonuevo', name: 'Osito Año Nuevo', img: './avatars/anonuevo_osito.webp' },
      { id: 'anonuevo_reloj', cat: 'anonuevo', name: 'Reloj Medianoche', img: './avatars/anonuevo_reloj.webp' },
      { id: 'anonuevo_estrella', cat: 'anonuevo', name: 'Estrella Año Nuevo', img: './avatars/anonuevo_estrella.webp' },
      { id: 'anonuevo_brindis', cat: 'anonuevo', name: 'Caballero Año Nuevo', img: './avatars/anonuevo_brindis.webp' },
      { id: 'sala_casa', cat: 'sala', name: 'Casa Familiar', img: './avatars/sala_casa.webp' },
      { id: 'sala_familia', cat: 'sala', name: 'Familia', img: './avatars/sala_familia.webp' },
      { id: 'sala_abuelos_casa', cat: 'sala', name: 'Casa de Abuelos', img: './avatars/sala_abuelos_casa.webp' },
      { id: 'sala_hogar', cat: 'sala', name: 'Hogar', img: './avatars/sala_hogar.webp' },
      { id: 'sala_depto', cat: 'sala', name: 'Departamento', img: './avatars/sala_depto.webp' },
      { id: 'sala_llaves', cat: 'sala', name: 'Llaves del Hogar', img: './avatars/sala_llaves.webp' },
      { id: 'sala_abuelos', cat: 'sala', name: 'Abuelos', img: './avatars/sala_abuelos.webp' },
      { id: 'sala_cuna', cat: 'sala', name: 'Pieza del Bebé', img: './avatars/sala_cuna.webp' }
    ];
