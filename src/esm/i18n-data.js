/**
 * Cargador diferido (lazy) de diccionarios i18n EN/PT (ES Module).
 * Español no descarga ni parsea en.js ni pt.js (~177 KB ahorrados en el arranque).
 */
export const PHRASES = {
  en: {},
  pt: {}
};

export const PLACEHOLDERS = {
  en: {},
  pt: {}
};

const _loaded = { en: false, pt: false };
const _inflight = {};

export async function loadLanguagePack(lang) {
  if (lang !== 'en' && lang !== 'pt') {
    return { phrases: {}, placeholders: {} };
  }
  if (_loaded[lang]) {
    return { phrases: PHRASES[lang], placeholders: PLACEHOLDERS[lang] };
  }
  if (!_inflight[lang]) {
    _inflight[lang] = (lang === 'en' ? import('./i18n/en.js') : import('./i18n/pt.js'))
      .then((m) => {
        const phrases = lang === 'en' ? m.PHRASES_EN : m.PHRASES_PT;
        const placeholders = lang === 'en' ? m.PLACEHOLDERS_EN : m.PLACEHOLDERS_PT;
        Object.assign(PHRASES[lang], phrases);
        Object.assign(PLACEHOLDERS[lang], placeholders);
        if (PHRASES._lowerCache && PHRASES._lowerCache[lang]) {
          delete PHRASES._lowerCache[lang];
        }
        _loaded[lang] = true;
        return { phrases: PHRASES[lang], placeholders: PLACEHOLDERS[lang] };
      })
      .finally(() => {
        delete _inflight[lang];
      });
  }
  return _inflight[lang];
}
