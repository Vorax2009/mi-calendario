// Envío de formularios a prueba de visores: algunos visores (iframe sandbox sin "allow-forms")
    // bloquean el envío nativo y los botones "Guardar" no hacen nada. Aquí se valida y se dispara
    // el evento submit manualmente, así los formularios funcionan igual en cualquier entorno.
    (function () {
      function fireSubmit(form) {
        if (!form) return;
        if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;
        form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
      document.addEventListener('click', function (e) {
        const btn = e.target && e.target.closest ? e.target.closest('button, input[type="submit"]') : null;
        if (!btn || !btn.form) return;
        const type = (btn.getAttribute('type') || 'submit').toLowerCase();
        if (type !== 'submit') return;
        e.preventDefault();
        fireSubmit(btn.form);
      }, true);
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        const t = e.target;
        if (!t || t.tagName !== 'INPUT' || !t.form) return;
        const ty = (t.type || '').toLowerCase();
        if (['button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'image'].indexOf(ty) !== -1) return;
        e.preventDefault();
        fireSubmit(t.form);
      }, true);
    })();
