/* Sonorix Web · i18n.js — tr(es,en,pt) como en la app + cadenas de los strings.xml de Android en 16+ idiomas */
(function () {
  const SX = window.SX;
  SX.languages = [['auto', 'Automático'], ['es', 'Español'], ['en', 'English'], ['pt', 'Português'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['ru', 'Русский'], ['tr', 'Türkçe'], ['pl', 'Polski'], ['id', 'Bahasa Indonesia'], ['vi', 'Tiếng Việt'], ['th', 'ไทย'], ['hi', 'हिन्दी'], ['he', 'עברית'], ['ja', '日本語'], ['ko', '한국어'], ['zh', '中文 (简体)'], ['zh-TW', '中文 (繁體)'], ['zh-HK', '中文 (香港)']];
  const lang = () => { let l = SX.settings.get('lang'); if (!l || l === 'auto') l = (navigator.language || 'es').replace('_', '-'); const ok = SX.languages.map((x) => x[0]); if (ok.includes(l)) return l; const b = l.split('-')[0]; return ok.includes(b) ? b : 'en'; };
  SX.lang = lang;
  /** tr(es, en, pt): el texto en el idioma activo (cualquier otro idioma cae a inglés). */
  SX.tr = (es, en, pt) => { const l = lang().split('-')[0]; if (l === 'es') return es; if (l === 'pt') return pt || en || es; return en || es; };
  /** t(key, ...args): cadena de la app Android por clave, con sus traducciones. */
  SX.t = (key, ...args) => {
    const A = window.SX_ANDROID_STRINGS || {}, l = lang();
    let s = (A[l] && A[l][key]) || (A[l.split('-')[0]] && A[l.split('-')[0]][key]) || (A.es && A.es[key]) || (A.en && A.en[key]) || key;
    return s.replace(/\{(\d+)\}/g, (_, i) => (args[i] != null ? args[i] : ''));
  };
  SX.applyLang = () => { const l = lang(); document.documentElement.lang = l; document.documentElement.dir = l === 'he' ? 'rtl' : 'ltr'; };
})();
