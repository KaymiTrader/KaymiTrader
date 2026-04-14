window.TradeModule = (() => {
  const selectedGive = new Set();
  const selectedReceive = new Set();
  const selectedDowngrade = new Set();

  const sumByIds = (skins, ids) => skins.filter((s) => ids.has(s.id)).reduce((acc, s) => acc + Number(s.currentPrice || 0), 0);

  const buildSelectList = (container, skins, selectedSet, onChange) => {
    container.innerHTML = '';
    skins.forEach((skin) => {
      const row = document.createElement('label');
      row.className = 'select-item';
      const left = document.createElement('span');
      left.textContent = `${skin.name} (${Number(skin.currentPrice).toFixed(2)} ₽)`;
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = selectedSet.has(skin.id);
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) selectedSet.add(skin.id);
        else selectedSet.delete(skin.id);
        onChange();
      });
      row.append(left, checkbox);
      container.appendChild(row);
    });
  };

  const renderTradeBuilder = (state) => {
    const giveList = document.getElementById('giveList');
    const receiveList = document.getElementById('receiveList');
    const givePool = Object.values(state.inventories).flat();
    const receivePool = Object.values(state.inventories).flat();

    buildSelectList(giveList, givePool, selectedGive, () => renderTradeBuilder(state));
    buildSelectList(receiveList, receivePool, selectedReceive, () => renderTradeBuilder(state));

    const giveTotal = sumByIds(givePool, selectedGive);
    const receiveTotal = sumByIds(receivePool, selectedReceive);
    const profit = receiveTotal - giveTotal;
    const percent = giveTotal ? (profit / giveTotal) * 100 : 0;

    document.getElementById('giveTotal').textContent = `${giveTotal.toFixed(2)} ₽`;
    document.getElementById('receiveTotal').textContent = `${receiveTotal.toFixed(2)} ₽`;
    const profitEl = document.getElementById('tradeProfit');
    const percentEl = document.getElementById('tradePercent');
    profitEl.textContent = `${profit.toFixed(2)} ₽`;
    percentEl.textContent = `${percent.toFixed(2)}%`;
    profitEl.className = profit >= 0 ? 'profit-positive' : 'profit-negative';
    percentEl.className = percent >= 0 ? 'profit-positive' : 'profit-negative';
  };

  const completeTrade = (state) => {
    const all = Object.values(state.inventories).flat();
    const giveItems = all.filter((s) => selectedGive.has(s.id));
    const receiveItems = all.filter((s) => selectedReceive.has(s.id)).map((skin) => ({
      ...skin,
      id: DB.uid('skin'),
      buyPrice: Number(skin.currentPrice)
    }));
    if (!giveItems.length || !receiveItems.length) {
      alert('Выберите скины в GIVE и RECEIVE.');
      return state;
    }

    const giveIds = new Set(giveItems.map((s) => s.id));
    Object.keys(state.inventories).forEach((key) => {
      state.inventories[key] = state.inventories[key].filter((s) => !giveIds.has(s.id));
    });
    state.inventories.TRADE.push(...receiveItems);

    const giveTotal = giveItems.reduce((a, s) => a + Number(s.currentPrice), 0);
    const receiveTotal = receiveItems.reduce((a, s) => a + Number(s.currentPrice), 0);
    const profit = receiveTotal - giveTotal;
    const trade = {
      tradeId: DB.uid('trade'),
      date: new Date().toISOString(),
      items: {
        give: giveItems,
        receive: receiveItems
      },
      profit
    };
    state.tradeHistory.unshift(trade);

    const dayKey = new Date().toISOString().slice(0, 10);
    const weekKey = `${new Date().getUTCFullYear()}-W${Math.ceil((new Date().getUTCDate()) / 7)}`;
    const monthKey = new Date().toISOString().slice(0, 7);

    const pushMetric = (bucket, key, value, roi = 0) => {
      const found = bucket.find((x) => x.key === key);
      if (found) {
        found.profit += value;
        found.roi = roi;
      } else {
        bucket.push({ key, profit: value, roi });
      }
    };

    const invested = DB.allSkins(state).reduce((a, s) => a + Number(s.buyPrice), 0);
    const value = DB.allSkins(state).reduce((a, s) => a + Number(s.currentPrice), 0);
    const roi = invested ? ((value - invested) / invested) * 100 : 0;
    pushMetric(state.chartStats.daily, dayKey, profit, roi);
    pushMetric(state.chartStats.weekly, weekKey, profit, roi);
    pushMetric(state.chartStats.monthly, monthKey, profit, roi);

    selectedGive.clear();
    selectedReceive.clear();
    return state;
  };

  const renderHistory = (state) => {
    const box = document.getElementById('historyList');
    box.innerHTML = '';
    state.tradeHistory.forEach((trade) => {
      const item = document.createElement('div');
      item.className = 'history-item';
      const header = document.createElement('div');
      const date = new Date(trade.date).toLocaleString('ru-RU');
      header.innerHTML = `<strong>${trade.tradeId}</strong> — ${date} — Профит: ${trade.profit.toFixed(2)} ₽`;
      const btn = document.createElement('button');
      btn.textContent = 'Детали';
      btn.addEventListener('click', () => item.classList.toggle('open'));

      const details = document.createElement('div');
      details.className = 'history-details';
      details.innerHTML = `<p>GIVE: ${trade.items.give.map((x) => x.name).join(', ') || '-'}</p>
      <p>RECEIVE: ${trade.items.receive.map((x) => x.name).join(', ') || '-'}</p>`;

      item.append(header, btn, details);
      box.appendChild(item);
    });
  };

  const renderDowngrade = (state) => {
    const expensive = document.getElementById('downgradeExpensive');
    const cheaper = document.getElementById('downgradeCheaper');
    const all = DB.allSkins(state);

    expensive.innerHTML = all
      .sort((a, b) => b.currentPrice - a.currentPrice)
      .map((s) => `<option value="${s.id}">${s.name} (${Number(s.currentPrice).toFixed(2)} ₽)</option>`)
      .join('');

    buildSelectList(cheaper, all, selectedDowngrade, () => renderDowngradeResult(state));
    renderDowngradeResult(state);
  };

  const renderDowngradeResult = (state) => {
    const all = DB.allSkins(state);
    const expensiveId = document.getElementById('downgradeExpensive').value;
    const expensive = all.find((s) => s.id === expensiveId);
    const sumCheap = sumByIds(all, selectedDowngrade);
    const diff = sumCheap - Number(expensive?.currentPrice || 0);
    document.getElementById('downgradeResult').textContent = `${sumCheap.toFixed(2)} ₽`;
    const p = document.getElementById('downgradeProfit');
    p.textContent = `${diff.toFixed(2)} ₽`;
    p.className = diff >= 0 ? 'profit-positive' : 'profit-negative';
  };

  return {
    renderTradeBuilder,
    completeTrade,
    renderHistory,
    renderDowngrade,
    renderDowngradeResult
  };
})();
