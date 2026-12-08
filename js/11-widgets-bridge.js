(function () {
      const VIEW_ORDER = ['month', 'year', 'summary', 'turns', 'vehicles', 'bills', 'meds', 'baby', 'pets', 'fitness'];
      let lastAnimatedView = 'month';

      window.playOmniTaskViewMotion = function (targetEl, dir) {
        if (!targetEl) return;
        targetEl.classList.remove('ot-anim-slide-right', 'ot-anim-slide-left', 'ot-anim-fade-up');
        const cls = dir > 0 ? 'ot-anim-slide-right' : (dir < 0 ? 'ot-anim-slide-left' : 'ot-anim-fade-up');
        targetEl.classList.add(cls);
        clearTimeout(targetEl._otAnimTimer);
        targetEl._otAnimTimer = setTimeout(() => {
          targetEl.classList.remove('ot-anim-slide-right', 'ot-anim-slide-left', 'ot-anim-fade-up');
        }, 180);
      };

      // Wrap switchView to apply directional slide automatically
      if (typeof window.switchView === 'function' && !window._otSwitchViewWrapped) {
        window._otSwitchViewWrapped = true;
        const origSwitch = window.switchView;
        window.switchView = function (view, resetSubTabs) {
          const prevIdx = VIEW_ORDER.indexOf(lastAnimatedView);
          const nextIdx = VIEW_ORDER.indexOf(view);
          const dir = (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) ? (nextIdx > prevIdx ? 1 : -1) : 0;
          const res = origSwitch.apply(this, arguments);
          const actual = typeof activeView !== 'undefined' ? activeView : view;
          const el = document.getElementById('view-' + actual);
          if (el && actual !== lastAnimatedView) window.playOmniTaskViewMotion(el, dir);
          lastAnimatedView = actual;
          return res;
        };
      }

      // Wrap sub-tab switches for snappy slide feedback
      if (typeof window.setNotesEventsSubTab === 'function' && !window._otSubEvWrapped) {
        window._otSubEvWrapped = true;
        const origEv = window.setNotesEventsSubTab;
        window.setNotesEventsSubTab = function (sub) {
          const res = origEv.apply(this, arguments);
          const panel = document.getElementById(sub === 'notes' ? 'notes-stats-panel' : 'events-list-panel');
          window.playOmniTaskViewMotion(panel, sub === 'notes' ? 1 : -1);
          return res;
        };
      }

      // Add subtle green pulse when toggling paid/done on Bills or Pets
      document.addEventListener('click', (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('button[onclick*="toggleBillPaid"], button[onclick*="togglePetEventDone"], button[onclick*="openVehicleCompleteModal"]') : null;
        if (!btn) return;
        const card = btn.closest('div.rounded-xl');
        if (card) {
          card.classList.remove('ot-confirm-pulse');
          void card.offsetWidth;
          card.classList.add('ot-confirm-pulse');
        }
      }, true);

      // 1. Deslizamiento direccional al cambiar de mes en el calendario
      if (typeof window.changeMonth === 'function' && !window._otChangeMonthWrapped) {
        window._otChangeMonthWrapped = true;
        const origChangeMonth = window.changeMonth;
        window.changeMonth = function (delta) {
          const res = origChangeMonth.apply(this, arguments);
          const grid = document.getElementById('calendar-grid');
          if (grid && delta) window.playOmniTaskViewMotion(grid, delta > 0 ? 1 : -1);
          return res;
        };
      }

      // 2. Barra indicadora deslizante (#ot-nav-slider) en el menú principal
      const TAB_COLORS = {
        'tab-calendar-btn': '#818cf8',
        'tab-summary-btn': '#fbbf24',
        'tab-vehicles-btn': '#22d3ee',
        'tab-meds-btn': '#60a5fa'
      };
      window.updateOmniTaskNavSlider = function () {
        const hdr = document.getElementById('top-tab-header');
        const list = hdr ? hdr.querySelector('[role="tablist"]') : null;
        if (!list) return;
        let slider = document.getElementById('ot-nav-slider');
        if (!slider) {
          slider = document.createElement('div');
          slider.id = 'ot-nav-slider';
          list.appendChild(slider);
          hdr.classList.add('ot-slider-ready');
        }
        const activeBtn = list.querySelector('[role="tab"][aria-selected="true"]');
        if (!activeBtn || activeBtn.offsetWidth === 0) return;
        slider.style.width = activeBtn.offsetWidth + 'px';
        slider.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
        slider.style.backgroundColor = TAB_COLORS[activeBtn.id] || '#14b8a6';
      };

      // Enganchar actualización del deslizador tras switchView, applyTabVisibility y resize
      const origSwForSlider = window.switchView;
      if (typeof origSwForSlider === 'function' && !window._otSliderWrapped) {
        window._otSliderWrapped = true;
        window.switchView = function () {
          const r = origSwForSlider.apply(this, arguments);
          requestAnimationFrame(() => window.updateOmniTaskNavSlider());
          return r;
        };
      }
      window.addEventListener('resize', () => requestAnimationFrame(() => window.updateOmniTaskNavSlider()));
      window.addEventListener('DOMContentLoaded', () => setTimeout(() => window.updateOmniTaskNavSlider(), 120));

      // 3. Efecto ripple táctil sutil en pestañas y botones con clase active:scale-95
      document.addEventListener('pointerdown', (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('#top-tab-header [role="tab"], #mf-subtabs-bar button, #care-subtabs-bar button') : null;
        if (!btn) return;
        const rect = btn.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const rip = document.createElement('span');
        rip.className = 'ot-ripple-el';
        rip.style.width = rip.style.height = size + 'px';
        rip.style.left = (e.clientX - rect.left - size / 2) + 'px';
        rip.style.top = (e.clientY - rect.top - size / 2) + 'px';
        if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative';
        btn.style.overflow = 'hidden';
        btn.appendChild(rip);
        setTimeout(() => rip.remove(), 380);
      }, { passive: true });

      // 4. Arrastrar hacia abajo para cerrar modales (Bottom Sheet drag-to-dismiss)
      let dragModalBox = null;
      let dragStartY = 0;
      let dragDeltaY = 0;
      document.addEventListener('touchstart', (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        const modal = e.target && e.target.closest ? e.target.closest('div.fixed[id*="modal"]:not(.hidden), #premiumPaywallModal:not(.hidden), #shiftsCloudSyncModal:not(.hidden)') : null;
        if (!modal) return;
        const box = modal.querySelector(':scope > div, :scope > section');
        if (!box || box.scrollTop > 2) return;
        // No interferir con inputs, selects, textareas ni con contenedores internos con scroll activo
        if (e.target.closest('input, textarea, select')) return;
        let cur = e.target;
        while (cur && cur !== box && cur !== document.body) {
          if (cur.scrollTop > 2) return;
          cur = cur.parentElement;
        }
        dragModalBox = box;
        dragStartY = e.touches[0].clientY;
        dragDeltaY = 0;
      }, { passive: true });

      document.addEventListener('touchmove', (e) => {
        if (!dragModalBox || !e.touches || e.touches.length !== 1) return;
        const dy = e.touches[0].clientY - dragStartY;
        if (dy > 8 && dragModalBox.scrollTop <= 2) {
          dragDeltaY = Math.min(dy, 180);
          dragModalBox.style.transition = 'none';
          dragModalBox.style.transform = `translate3d(0, ${dragDeltaY}px, 0)`;
        }
      }, { passive: true });

      document.addEventListener('touchend', () => {
        if (!dragModalBox) return;
        const box = dragModalBox;
        const dy = dragDeltaY;
        dragModalBox = null;
        dragDeltaY = 0;
        if (dy > 75 && typeof window.handleOmniTaskBackButton === 'function') {
          box.style.transition = 'transform 0.16s ease-in, opacity 0.16s ease-in';
          box.style.transform = 'translate3d(0, 120px, 0)';
          box.style.opacity = '0';
          setTimeout(() => {
            window.handleOmniTaskBackButton();
            box.style.transition = '';
            box.style.transform = '';
            box.style.opacity = '';
          }, 150);
        } else {
          box.style.transition = 'transform 0.18s cubic-bezier(0.22, 1, 0.36, 1)';
          box.style.transform = '';
          setTimeout(() => { box.style.transition = ''; }, 190);
        }
      }, { passive: true });
    })();
