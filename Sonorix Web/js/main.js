/* Sonorix Web · main.js — arranque */
(function () {
  const SX = window.SX, S = SX.settings;
  SX.config.defaultCountry = S.get('country') || SX.config.defaultCountry;
  SX.applyAppearance(); SX.applyLang();
  SX.registerScreens && SX.registerScreens();
  const start = () => {
    if (SX.sb.loggedIn) { SX.afterAuth(); }
    else if (localStorage.getItem('sx:guest')) SX.afterAuth(false, true);
    else SX.showAuth();
  };
  const go = () => { if (!S.get('onboarded')) SX.showOnboarding(start); else start(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.addEventListener('unhandledrejection', (e) => console.warn('[promesa]', e.reason));
})();
