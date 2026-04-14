window.DB = (() => {
  const KEY = 'cs2_trade_assistant_v4';
  const defaultState = {
    inventories: {
      MAIN: [],
      TRADE: [],
      INVESTMENT: []
    },
    tradeHistory: [],
    chartStats: {
      daily: [],
      weekly: [],
      monthly: []
    }
  };

  const clone = (v) => JSON.parse(JSON.stringify(v));

  const load = () => {
    const raw = localStorage.getItem(KEY);
    if (!raw) return clone(defaultState);
    try {
      const parsed = JSON.parse(raw);
      return {
        ...clone(defaultState),
        ...parsed,
        inventories: {
          ...clone(defaultState).inventories,
          ...(parsed.inventories || {})
        },
        chartStats: {
          ...clone(defaultState).chartStats,
          ...(parsed.chartStats || {})
        }
      };
    } catch {
      return clone(defaultState);
    }
  };

  const save = (state) => localStorage.setItem(KEY, JSON.stringify(state));

  const uid = (prefix = 'id') => `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;

  const allSkins = (state) => Object.values(state.inventories).flat();

  return { KEY, load, save, uid, allSkins, defaultState: () => clone(defaultState) };
})();
