window.ChartModule = (() => {
  let profitChart;
  let roiChart;

  const prepare = (state, range) => {
    const rows = [...(state.chartStats[range] || [])].sort((a, b) => a.key.localeCompare(b.key));
    return {
      labels: rows.map((r) => r.key),
      profits: rows.map((r) => Number(r.profit.toFixed(2))),
      rois: rows.map((r) => Number(r.roi.toFixed(2)))
    };
  };

  const render = (state, range = 'daily') => {
    const { labels, profits, rois } = prepare(state, range);
    const profitCtx = document.getElementById('profitChart');
    const roiCtx = document.getElementById('roiChart');

    if (profitChart) profitChart.destroy();
    if (roiChart) roiChart.destroy();

    profitChart = new Chart(profitCtx, {
      type: 'line',
      data: {
        labels,
        datasets: [{ label: 'Профит ₽', data: profits, borderColor: '#22c55e', tension: 0.25 }]
      },
      options: { responsive: true, plugins: { legend: { labels: { color: '#e2e8f0' } } }, scales: { x: { ticks: { color: '#e2e8f0' } }, y: { ticks: { color: '#e2e8f0' } } } }
    });

    roiChart = new Chart(roiCtx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{ label: 'ROI %', data: rois, backgroundColor: '#3b82f6' }]
      },
      options: { responsive: true, plugins: { legend: { labels: { color: '#e2e8f0' } } }, scales: { x: { ticks: { color: '#e2e8f0' } }, y: { ticks: { color: '#e2e8f0' } } } }
    });
  };

  return { render };
})();
