/* Chart.js theme helpers — derive colors from the active theme. */

export function chartTheme(dark) {
  return dark
    ? {
        grid: 'rgba(148, 169, 207, 0.08)',
        tick: '#5e7094',
        legend: '#9db0d3',
        line: 'rgba(148,169,207,0.2)',
        tooltipBg: 'rgba(10, 17, 34, 0.94)',
        tooltipBorder: 'rgba(96,136,220,0.3)',
        title: '#e7eefb'
      }
    : {
        grid: 'rgba(15, 23, 42, 0.07)',
        tick: '#94a3b8',
        legend: '#45566f',
        line: 'rgba(15,23,42,0.12)',
        tooltipBg: 'rgba(255, 255, 255, 0.97)',
        tooltipBorder: 'rgba(15,23,42,0.14)',
        title: '#0f1c33'
      };
}

export const FONT = "'JetBrains Mono', monospace";

export function baseOptions(t, extra = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 500 },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: extra.legend !== false,
        position: 'top',
        align: 'end',
        labels: { color: t.legend, font: { family: FONT, size: 10 }, boxWidth: 10, boxHeight: 10, usePointStyle: true, pointStyle: 'line' }
      },
      tooltip: {
        backgroundColor: t.tooltipBg,
        borderColor: t.tooltipBorder,
        borderWidth: 1,
        titleColor: t.title,
        bodyColor: t.legend,
        titleFont: { family: FONT, size: 11 },
        bodyFont: { family: FONT, size: 11 },
        padding: 10,
        displayColors: true
      }
    },
    scales: extra.scales === false ? undefined : scalesFor(t, extra),
    ...extra.override
  };
}

function scalesFor(t, extra = {}) {
  const base = {
    x: {
      grid: { display: false },
      ticks: { color: t.tick, font: { family: FONT, size: 9 }, maxTicksLimit: extra.maxX ?? 8, maxRotation: 0 }
    },
    y: {
      grid: { color: t.grid },
      border: { display: false, dash: [4, 4] },
      ticks: { color: t.tick, font: { family: FONT, size: 9 }, maxTicksLimit: extra.maxY ?? 6 }
    }
  };
  if (extra.y2) {
    base.y1 = {
      position: 'right',
      grid: { drawOnChartArea: false },
      border: { display: false },
      ticks: { color: t.tick, font: { family: FONT, size: 9 }, maxTicksLimit: 5 }
    };
  }
  return base;
}
