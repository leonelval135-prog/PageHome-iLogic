/* Sonorix Web · plans.js — planes (get_my_plan) y control de funciones, igual que PlanManager */
(function () {
  const SX = window.SX;
  const FREE = { id: 'freemium', name: 'Freemium', price_mxn: 0, max_playlists: 10, max_downloads: 100, max_profiles: 1, has_ads: true };
  let plan = null; try { plan = JSON.parse(localStorage.getItem('sx:plan') || 'null'); } catch (e) {}
  SX.plans = {
    get current() { return plan || FREE; },
    can(feature) { if (SX.config.plansUnlocked) return true; const p = SX.plans.current; return !!p[feature]; },
    async refresh() { if (!SX.sb.loggedIn) { plan = null; return FREE; } try { plan = await SX.sb.rpc('get_my_plan'); localStorage.setItem('sx:plan', JSON.stringify(plan)); SX.bus.emit('plan', plan); } catch (e) {} return SX.plans.current; },
    async catalog() { try { return await SX.sb.from('plans').select('*').order('sort_order').run(); } catch (e) { return []; } },
    async redeemTrial() { return SX.sb.rpc('redeem_free_trial'); },
    /** Si la función no está incluida, abre la pantalla de planes. */
    gate(feature, fn) { if (SX.plans.can(feature)) return fn(); SX.toast(SX.tr('Función de un plan superior', 'Higher plan feature', 'Recurso de plano superior'), { action: { label: SX.tr('Ver planes', 'See plans', 'Ver planos'), fn: () => SX.nav('/plans') } }); },
  };
  SX.bus.on('auth', (s) => { if (!s) { plan = null; localStorage.removeItem('sx:plan'); } else SX.plans.refresh(); });
})();
