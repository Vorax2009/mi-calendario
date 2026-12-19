const CACHE_NAME = 'omnitask-pwa-v2026-12-19-v352';
const OFFLINE_URL = './index.html';
const APP_SHELL = [
  './',
  './index.html',
  './privacy.html',
  './manifest.webmanifest',
  './icon.svg',
  './omnitask-icon-192.png?v=5',
  './omnitask-icon-512.png?v=5',
  './themes/cerezos.webp',
  './css/omnitask.css',
  './js/00-boot-splash.js',
  './src/esm/bootstrap.mjs',
  './src/esm/index.mjs',
  './src/esm/sync-hub-helpers.mjs',
  './src/esm/storage.mjs',
  './src/esm/baby-helpers.mjs',
  './src/esm/i18n-data.mjs',
  './src/esm/modal-loader.mjs',
  './src/esm/modals/pdf-export.mjs',
  './src/esm/modals/shift-cycle.mjs',
  './src/esm/modals/privacy-medical.mjs',
  './js/01a-core-bootstrap.js',
  './js/01-app-core.js',
  './js/01b-calendar-views.js',
  './js/01c-day-modal-and-pwa.js',
  './js/02b-baby-cuidados.js',
  './js/02c-baby-salud.js',
  './js/02d-baby-inventario.js',
  './js/02-baby-tracker.js',
  './js/03-baby-sync.js',
  './js/04-form-safety.js',
  './js/05-version-check.js',
  './js/06-shifts-sync.js',
  './js/07-vehicles.js',
  './js/08-native-alarms.js',
  './js/09-bills-pets.js',
  './js/10-holiday-bridge.js',
  './js/11-widgets-bridge.js',
  './js/12-profiles-health.js',
  './js/13-sync-hub-core.js',
  './js/14-sync-hub-ui.js',
  './js/15-turns-profiles.js',
  './js/16-bills-profiles.js',
  './js/17-native-motion.js',
  './js/18-health-cycle.js',
  './js/19-fitness.js',
  './js/20-widget-suite-sync.js',
  './js/21-i18n.js',
  './js/22-monetization.js',
  './js/23-pdf-export.js',
  './js/24-ics-calendar.js',
  './js/25-shifter-import.js',
  './js/26-health-meds.js',
  './js/27-baby-cloud-sync.js',
  './js/28-storage-idb.js',
  './js/29-holidays.js',
  './js/30-shift-cycles.js',
  './js/32-analytics.js',
  './js/33-baby-quick-modals.js',
  './js/34-backup-share.js',
  './js/35-turns-birthdays-views.js',
  './js/36-themes-avatars.js',
  './js/37-paint-mode.js',
  './js/38-master-profile.js'
];

// Temas extra y avatares se cachean bajo demanda (lazy) al usarlos para no saturar la instalación inicial
const LAZY_MEDIA_ASSETS = [
  './themes/noche.webp',
  './themes/aurora.webp',
  './themes/osito.webp',
  './themes/montanas.webp',
  './themes/gatito.webp',
  './themes/bosque.webp',
  './themes/oceano.webp',
  './themes/cafe.webp',
  './themes/lavanda.webp',
  './themes/galaxia.webp',
  './themes/atardecer.webp',
  './themes/ciberpunk.webp',
  './themes/navidad.webp',
  './themes/navidad_aldea.webp',
  './themes/navidad_nieve.webp',
  './themes/navidad_regalos.webp',
  './avatars/navidad_santa.webp',
  './avatars/navidad_mama_noel.webp',
  './avatars/navidad_reno.webp',
  './avatars/navidad_muneco_nieve.webp',
  './avatars/navidad_elfo.webp',
  './avatars/navidad_bebe.webp',
  './avatars/navidad_bebe_nina.webp',
  './avatars/navidad_perrito.webp',
  './avatars/navidad_gatito.webp',
  './avatars/navidad_oso_polar.webp',
  './avatars/navidad_pinguino.webp',
  './avatars/navidad_zorrito.webp',
  './avatars/navidad_chico.webp',
  './avatars/navidad_chica.webp',
  './avatars/navidad_cascanueces.webp',
  './avatars/navidad_angel.webp',
  './themes/anonuevo_fuegos.webp',
  './themes/anonuevo_gala.webp',
  './themes/anonuevo_amanecer.webp',
  './themes/anonuevo_confeti.webp',
  './avatars/anonuevo_chico.webp',
  './avatars/anonuevo_chica.webp',
  './avatars/anonuevo_bebe.webp',
  './avatars/anonuevo_bebe_nina.webp',
  './avatars/anonuevo_nino.webp',
  './avatars/anonuevo_nina.webp',
  './avatars/anonuevo_perrito.webp',
  './avatars/anonuevo_gatito.webp',
  './avatars/anonuevo_osito.webp',
  './avatars/anonuevo_reloj.webp',
  './avatars/anonuevo_estrella.webp',
  './avatars/anonuevo_brindis.webp',
  './themes/lluvia.webp',
  './themes/luna.webp',
  './themes/perrito.webp',
  './themes/botanico.webp',
  './themes/marmol.webp',
  './themes/arena.webp',
  './themes/matcha.webp',
  './avatars/bebe_nina.webp',
  './avatars/bebe_nino.webp',
  './avatars/bebe.webp',
  './avatars/chico.webp',
  './avatars/chica.webp',
  './avatars/abuela.webp',
  './avatars/abuelo.webp',
  './avatars/nina.webp',
  './avatars/nino.webp',
  './avatars/zorro.webp',
  './avatars/osito.webp',
  './avatars/gatito.webp',
  './avatars/cachorro.webp',
  './avatars/panda.webp',
  './avatars/buho.webp',
  './avatars/conejito.webp',
  './avatars/leon.webp',
  './avatars/koala.webp',
  './avatars/astronauta.webp',
  './avatars/estrella.webp',
  './avatars/robot.webp',
  './avatars/corona.webp',
  './avatars/bebe_sonriente.webp',
  './avatars/bebe_chupete.webp',
  './avatars/bebe_coronita.webp',
  './avatars/bebe_osito.webp',
  './avatars/bebe_conejito.webp',
  './avatars/bebe_luna.webp',
  './avatars/bebe_biberon.webp',
  './avatars/bebe_lentes.webp',
  './avatars/bebe_gorro_lana.webp',
  './avatars/bebe_flor.webp',
  './avatars/chico_gorra.webp',
  './avatars/chica_coleta.webp',
  './avatars/joven_gamer.webp',
  './avatars/chica_lentes_2.webp',
  './avatars/hombre_deporte.webp',
  './avatars/mujer_deporte.webp',
  './avatars/tio_barba.webp',
  './avatars/tia_rizos.webp',
  './avatars/adolescente_m.webp',
  './avatars/adolescente_f.webp',
  './avatars/piloto.webp',
  './avatars/azafata.webp',
  './avatars/electricista.webp',
  './avatars/repartidor.webp',
  './avatars/veterinario.webp',
  './avatars/veterinaria.webp',
  './avatars/dentista.webp',
  './avatars/contador.webp',
  './avatars/barista.webp',
  './avatars/entrenador.webp',
  './avatars/golden.webp',
  './avatars/chihuahua.webp',
  './avatars/bulldog.webp',
  './avatars/pastor_aleman.webp',
  './avatars/gato_naranja.webp',
  './avatars/gato_persa.webp',
  './avatars/huron.webp',
  './avatars/erizo.webp',
  './avatars/canario.webp',
  './avatars/conejo_lop.webp',
  './avatars/unicornio.webp',
  './avatars/dragon.webp',
  './avatars/alien.webp',
  './avatars/pinguino.webp',
  './avatars/mapache.webp',
  './avatars/nutria.webp',
  './avatars/capibara.webp',
  './avatars/cohete.webp',
  './avatars/trofeo.webp',
  './avatars/corazon.webp',
  './avatars/pug.webp',
  './avatars/husky.webp',
  './avatars/gato_gris.webp',
  './avatars/gato_negro.webp',
  './avatars/loro.webp',
  './avatars/hamster.webp',
  './avatars/tortuga.webp',
  './avatars/pez.webp',
  './avatars/medico.webp',
  './avatars/enfermera.webp',
  './avatars/tens.webp',
  './avatars/matrona.webp',
  './avatars/policia.webp',
  './avatars/bombero.webp',
  './avatars/minero.webp',
  './avatars/constructor.webp',
  './avatars/profesor.webp',
  './avatars/chef.webp',
  './avatars/mecanico.webp',
  './avatars/oficina.webp',
  './avatars/chofer.webp',
  './avatars/guardia.webp',
  './avatars/tecnico.webp',
  './avatars/vendedora.webp',
  './avatars/bebe_durmiendo.webp',
  './avatars/bebe_gorrito.webp',
  './avatars/bebe_rizos.webp',
  './avatars/bebe_lazo.webp',
  './avatars/mama_joven.webp',
  './avatars/papa_joven.webp',
  './avatars/mujer_lentes.webp',
  './avatars/hombre_barba.webp',
  './avatars/medica.webp',
  './avatars/enfermero.webp',
  './avatars/paramedica.webp',
  './avatars/matron.webp',
  './avatars/policia_f.webp',
  './avatars/guardia_m.webp',
  './avatars/bombera.webp',
  './avatars/chofer_f.webp',
  './avatars/minera.webp',
  './avatars/constructora.webp',
  './avatars/tecnica.webp',
  './avatars/mecanica.webp',
  './avatars/profesor_m.webp',
  './avatars/chef_f.webp',
  './avatars/vendedor.webp',
  './avatars/oficina_f.webp',
  './avatars/papa_adulto.webp',
  './avatars/mama_adulta.webp',
  './avatars/joven_m_2.webp',
  './avatars/joven_f_2.webp'
];

// Servicios externos que nunca se guardan en caché (Firebase de sincronización y feriados)
const NETWORK_ONLY_HOSTS = ['firebaseio.com', 'firebasedatabase.app', 'googleapis.com', 'gstatic.com', 'nager.at'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('omnitask-pwa-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (NETWORK_ONLY_HOSTS.some((host) => url.hostname.endsWith(host))) return;
  if (url.pathname.endsWith('/version.json')) return;

  // Páginas y accesos directos (?tab=...): red primero y, sin internet, copia guardada ignorando parámetros de búsqueda
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((cached) => cached || caches.match(OFFLINE_URL)))
    );
    return;
  }

  // Archivos propios (íconos con ?v=2, manifest...): caché primero ignorando query string y actualización en segundo plano
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return res;
          })
          .catch(() => cached || Response.error());
        return cached || networkFetch;
      })
    );
  }
});
