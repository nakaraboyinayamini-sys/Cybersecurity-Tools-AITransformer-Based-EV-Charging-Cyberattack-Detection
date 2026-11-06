/* Chart.js theme helpers — derive colors from the active theme. */

export function chartTheme(dark) {
  return dark
    ? {
        grid: 'rgba(148, 184, 237, 0.085)',
        tick: '#6d7f9f',
        legend: '#a8b8d8',
        line: 'rgba(148,184,237,0.16)',
        tooltipBg: 'rgba(17, 26, 44, 0.96)',
        tooltipBorder: 'rgba(148,184,237,0.28)',
        title: '#dfe7f6'
      }
    : {
        grid: 'rgba(14, 30, 51, 0.075)',
        tick: '#66788f',
        legend: '#3b4c64',
        line: 'rgba(14,30,51,0.14)',
        tooltipBg: 'rgba(255, 255, 255, 0.98)',
        tooltipBorder: 'rgba(14,30,51,0.15)',
        title: '#0e1e33'
      };
}

export const FONT = "'IBM Plex Mono', monospace";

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
