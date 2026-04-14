(() => {
  let state = DB.load();
  let activeInventory = 'MAIN';

  const money = (n) => `${Number(n).toFixed(2)} ₽`;

  const saveAndRefresh = () => {
    DB.save(state);
    renderAll();
  };

  const getLiquidityClass = (l) => {
    if (l >= 80) return 'liq-high';
    if (l >= 60) return 'liq-mid';
    return 'liq-low';
  };

  const filteredSkins = () => {
    const q = document.getElementById('searchInput').value.trim().toLowerCase();
    const pFilter = document.getElementById('profitFilter').value;
    const lFilter = document.getElementById('liquidityFilter').value;
    const sort = document.getElementById('sortFilter').value;

    let items = [...state.inventories[activeInventory]];
    items = items.filter((s) => s.name.toLowerCase().includes(q));

    items = items.filter((s) => {
      const profit = Number(s.currentPrice) - Number(s.buyPrice);
      if (pFilter === 'PROFIT') return profit >= 0;
      if (pFilter === 'LOSS') return profit < 0;
      return true;
    });

    items = items.filter((s) => {
      const l = Number(s.liquidity);
      if (lFilter === 'HIGH') return l >= 80;
      if (lFilter === 'MID') return l >= 60 && l < 80;
      if (lFilter === 'LOW') return l < 60;
      return true;
    });

    const sorters = {
      NAME_ASC: (a, b) => a.name.localeCompare(b.name),
      PROFIT_DESC: (a, b) => (b.currentPrice - b.buyPrice) - (a.currentPrice - a.buyPrice),
      PROFIT_ASC: (a, b) => (a.currentPrice - a.buyPrice) - (b.currentPrice - b.buyPrice),
      LIQUIDITY_DESC: (a, b) => b.liquidity - a.liquidity
    };
    items.sort(sorters[sort]);
    return items;
  };

  const renderInventory = () => {
    const box = document.getElementById('inventoryList');
    box.innerHTML = '';
    filteredSkins().forEach((skin) => {
      const profit = Number(skin.currentPrice) - Number(skin.buyPrice);
      const card = document.createElement('article');
      card.className = 'skin-card';
      card.innerHTML = `
        <img src="${skin.image}" alt="${skin.name}" />
        <div class="skin-content">
          <h4>${skin.name}</h4>
          <p>Покупка: ${money(skin.buyPrice)}</p>
          <p>Текущая: ${money(skin.currentPrice)}</p>
          <p>Профит: <strong class="${profit >= 0 ? 'profit-positive' : 'profit-negative'}">${money(profit)}</strong></p>
          <p>Ликвидность: <span class="liquidity ${getLiquidityClass(Number(skin.liquidity))}">${skin.liquidity}%</span></p>
          <p>Float: ${skin.float} | Wear: ${skin.wear}</p>
          <label>Переместить в:
            <select data-move="${skin.id}">
              <option value="MAIN" ${skin.inventory === 'MAIN' ? 'selected' : ''}>MAIN</option>
              <option value="TRADE" ${skin.inventory === 'TRADE' ? 'selected' : ''}>TRADE</option>
              <option value="INVESTMENT" ${skin.inventory === 'INVESTMENT' ? 'selected' : ''}>INVESTMENT</option>
            </select>
          </label>
          <div class="skin-actions">
            <button data-edit="${skin.id}">Редактировать</button>
            <button data-delete="${skin.id}">Удалить</button>
          </div>
        </div>
      `;
      box.appendChild(card);
    });

    box.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.inventories[activeInventory] = state.inventories[activeInventory].filter((x) => x.id !== btn.dataset.delete);
        saveAndRefresh();
      });
    });

    box.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skin = state.inventories[activeInventory].find((x) => x.id === btn.dataset.edit);
        if (!skin) return;
        document.getElementById('skinId').value = skin.id;
        document.getElementById('skinName').value = skin.name;
        document.getElementById('skinImage').value = skin.image;
        document.getElementById('skinBuy').value = skin.buyPrice;
        document.getElementById('skinCurrent').value = skin.currentPrice;
        document.getElementById('skinLiquidity').value = skin.liquidity;
        document.getElementById('skinFloat').value = skin.float;
        document.getElementById('skinWear').value = skin.wear;
        document.getElementById('inventoryType').value = skin.inventory;
      });
    });

    box.querySelectorAll('[data-move]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const id = sel.dataset.move;
        const target = sel.value;
        const idx = state.inventories[activeInventory].findIndex((x) => x.id === id);
        if (idx < 0) return;
        const [item] = state.inventories[activeInventory].splice(idx, 1);
        item.inventory = target;
        state.inventories[target].push(item);
        saveAndRefresh();
      });
    });
  };

  const renderDashboard = () => {
    const all = DB.allSkins(state);
    const invested = all.reduce((a, s) => a + Number(s.buyPrice || 0), 0);
    const value = all.reduce((a, s) => a + Number(s.currentPrice || 0), 0);
    const profit = value - invested;
    const roi = invested ? (profit / invested) * 100 : 0;
    document.getElementById('totalInvested').textContent = money(invested);
    document.getElementById('totalValue').textContent = money(value);
    document.getElementById('totalProfit').textContent = money(profit);
    document.getElementById('totalProfit').className = profit >= 0 ? 'profit-positive' : 'profit-negative';
    document.getElementById('roiValue').textContent = `${roi.toFixed(2)}%`;
    document.getElementById('roiValue').className = roi >= 0 ? 'profit-positive' : 'profit-negative';
  };

  const renderAll = () => {
    renderDashboard();
    renderInventory();
    TradeModule.renderTradeBuilder(state);
    TradeModule.renderHistory(state);
    TradeModule.renderDowngrade(state);
    ChartModule.render(state, document.getElementById('chartRange').value);
  };

  const bindMenu = () => {
    document.querySelectorAll('.menu-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.menu-btn').forEach((x) => x.classList.remove('active'));
        document.querySelectorAll('.menu-section').forEach((x) => x.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.menu).classList.add('active');
      });
    });
  };

  const bindInventoryTabs = () => {
    document.querySelectorAll('.inventory-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeInventory = btn.dataset.inventory;
        document.querySelectorAll('.inventory-tab').forEach((x) => x.classList.remove('active'));
        btn.classList.add('active');
        renderInventory();
      });
    });
  };

  const bindForm = () => {
    document.getElementById('skinForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('skinId').value || DB.uid('skin');
      const inventory = document.getElementById('inventoryType').value;
      const skin = {
        id,
        name: document.getElementById('skinName').value.trim(),
        image: document.getElementById('skinImage').value.trim(),
        buyPrice: Number(document.getElementById('skinBuy').value),
        currentPrice: Number(document.getElementById('skinCurrent').value),
        liquidity: Number(document.getElementById('skinLiquidity').value),
        float: Number(document.getElementById('skinFloat').value),
        wear: document.getElementById('skinWear').value.trim(),
        inventory
      };

      let updated = false;
      Object.keys(state.inventories).forEach((key) => {
        const idx = state.inventories[key].findIndex((x) => x.id === id);
        if (idx >= 0) {
          state.inventories[key].splice(idx, 1);
          updated = true;
        }
      });
      state.inventories[inventory].push(skin);
      e.target.reset();
      document.getElementById('skinId').value = '';
      if (!updated) activeInventory = inventory;
      document.querySelectorAll('.inventory-tab').forEach((x) => x.classList.toggle('active', x.dataset.inventory === activeInventory));
      saveAndRefresh();
    });
  };

  const bindTools = () => {
    ['searchInput', 'profitFilter', 'liquidityFilter', 'sortFilter'].forEach((id) => {
      document.getElementById(id).addEventListener('input', renderInventory);
      document.getElementById(id).addEventListener('change', renderInventory);
    });

    document.getElementById('completeTradeBtn').addEventListener('click', () => {
      state = TradeModule.completeTrade(state);
      saveAndRefresh();
    });

    document.getElementById('chartRange').addEventListener('change', (e) => {
      ChartModule.render(state, e.target.value);
    });

    document.getElementById('downgradeExpensive').addEventListener('change', () => {
      TradeModule.renderDowngradeResult(state);
    });

    document.getElementById('exportBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'cs2_trade_assistant_export.json';
      a.click();
      URL.revokeObjectURL(a.href);
    });

    document.getElementById('importInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const txt = await file.text();
        const incoming = JSON.parse(txt);
        state = {
          ...DB.defaultState(),
          ...incoming,
          inventories: { ...DB.defaultState().inventories, ...(incoming.inventories || {}) },
          chartStats: { ...DB.defaultState().chartStats, ...(incoming.chartStats || {}) }
        };
        saveAndRefresh();
      } catch {
        alert('Ошибка импорта JSON');
      }
    });
  };

  bindMenu();
  bindInventoryTabs();
  bindForm();
  bindTools();
  renderAll();
})();
