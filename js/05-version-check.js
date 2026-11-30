// Verificador automático de nuevas actualizaciones en Play Store (vía version.json en GitHub Pages)
    (function () {
      const OMNITASK_APP_VERSION = '1.1.103';
      const VERSION_CHECK_URL = 'https://vorax2009.github.io/mi-calendario/version.json';
      const PLAY_STORE_WEB_URL = 'https://play.google.com/store/apps/details?id=cl.vorax2009.micalendario';
      const PLAY_STORE_MARKET_URL = 'market://details?id=cl.vorax2009.micalendario';

      function compareSemver(a, b) {
        const pa = String(a || '0').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
        const pb = String(b || '0').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
        for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
          const da = pa[i] || 0;
          const db = pb[i] || 0;
          if (da > db) return 1;
          if (da < db) return -1;
        }
        return 0;
      }

      function showOmniTaskUpdateModal(remoteVersion, notes, playUrl) {
        if (document.getElementById('omnitask-update-modal')) return;
        const wrap = document.createElement('div');
        wrap.id = 'omnitask-update-modal';
        wrap.style.cssText = 'position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,0.82);backdrop-filter:blur(4px);';
        wrap.innerHTML = `
          <div style="width:100%;max-width:360px;background:#0f172a;border:1px solid rgba(56,189,248,0.35);border-radius:18px;padding:20px;color:#f8fafc;box-shadow:0 20px 50px rgba(0,0,0,0.6);font-family:Inter,system-ui,sans-serif;">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
              <img src="./omnitask-icon-192.png" alt="OmniTask" style="width:44px;height:44px;border-radius:10px;object-fit:cover;">
              <div>
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#38bdf8;">Actualización disponible</div>
                <div style="font-size:17px;font-weight:800;color:#ffffff;">OmniTask v${String(remoteVersion).replace(/[<>&"]/g, '')}</div>
              </div>
            </div>
            <p style="font-size:13px;line-height:1.45;color:#cbd5e1;margin:0 0 16px 0;">${String(notes || 'Hay una nueva versión disponible con mejoras y correcciones.').replace(/[<>&"]/g, '')}</p>
            <div style="display:flex;gap:10px;">
              <button id="omnitask-upd-later" type="button" style="flex:1;padding:10px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#cbd5e1;font-size:13px;font-weight:600;cursor:pointer;">Más tarde</button>
              <button id="omnitask-upd-go" type="button" style="flex:1.4;padding:10px 12px;border-radius:10px;border:none;background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#ffffff;font-size:13px;font-weight:700;cursor:pointer;">Actualizar ahora</button>
            </div>
          </div>
        `;
        document.body.appendChild(wrap);
        document.getElementById('omnitask-upd-later').onclick = () => {
          try { localStorage.setItem('omnitask_update_dismissed', String(remoteVersion)); } catch (e) {}
          wrap.remove();
        };
        document.getElementById('omnitask-upd-go').onclick = () => {
          const isAndroid = /Android/i.test(navigator.userAgent || '');
          const target = playUrl || PLAY_STORE_WEB_URL;
          if (isAndroid) {
            window.location.href = PLAY_STORE_MARKET_URL;
            setTimeout(() => { window.open(target, '_blank'); }, 700);
          } else {
            window.open(target, '_blank');
          }
          wrap.remove();
        };
      }

      async function checkOmniTaskUpdate() {
        try {
          if (!navigator.onLine) return;
          const res = await fetch(VERSION_CHECK_URL + '?t=' + Date.now(), { cache: 'no-store' });
          if (!res.ok) return;
          const data = await res.json();
          if (!data || !data.version) return;
          if (compareSemver(data.version, OMNITASK_APP_VERSION) <= 0) return;
          const dismissed = localStorage.getItem('omnitask_update_dismissed');
          if (dismissed === String(data.version)) return;
          showOmniTaskUpdateModal(data.version, data.notes, data.playStoreUrl);
        } catch (e) {}
      }

      window.addEventListener('DOMContentLoaded', () => {
        setTimeout(checkOmniTaskUpdate, 2500);
      });
    })();
