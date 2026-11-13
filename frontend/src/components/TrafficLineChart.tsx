/**
 * NEXUS GUARD v2.0 — Real-time Traffic Line Chart (Chart.js)
 */

import { useEffect, useRef } from "react";
import { Chart, registerables } from "chart.js";
Chart.register(...registerables);
import { TelemetryRecord } from "../types";
import { useTheme } from "./ui/ThemeProvider";
import { cssVar, withAlpha, prefersReducedMotion } from "../theme/chartTheme";

interface TrafficLineChartProps {
  series: TelemetryRecord[];
}

export function TrafficLineChart({ series }: TrafficLineChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    if (!canvasRef.current) return;

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    const accent = cssVar("--ac-blue");
    const danger = cssVar("--crit-fg");
    const grid = withAlpha(cssVar("--border"), 1);
    const tick = cssVar("--text-3");
    const legend = cssVar("--text-2");

    const labels = series.map((_, idx) => `T-${series.length - idx}`);
    const rpsData = series.map((s) => s.request_frequency);
    const latencyData = series.map((s) => s.response_time);

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const gradRps = ctx.createLinearGradient(0, 0, 0, 260);
    gradRps.addColorStop(0, withAlpha(accent, 0.18));
    gradRps.addColorStop(1, withAlpha(accent, 0));
    const gradLatency = ctx.createLinearGradient(0, 0, 0, 260);
    gradLatency.addColorStop(0, withAlpha(danger, 0.14));
    gradLatency.addColorStop(1, withAlpha(danger, 0));

    chartInstanceRef.current = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Requests / sec (RPS)",
            data: rpsData,
            borderColor: accent,
            backgroundColor: gradRps,
            borderWidth: 2,
            tension: 0.35,
            fill: true,
            pointRadius: 0,
            pointHoverRadius: 5,
            yAxisID: "y",
          },
          {
            label: "Latency (ms)",
            data: latencyData,
            borderColor: danger,
            backgroundColor: gradLatency,
            borderWidth: 2,
            tension: 0.35,
            fill: true,
            pointRadius: 0,
            pointHoverRadius: 5,
            yAxisID: "y1",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: prefersReducedMotion() ? false : { duration: 400, easing: "easeOutQuart" },
        scales: {
          x: {
            grid: { color: grid },
            ticks: { color: tick, font: { family: "JetBrains Mono", size: 11 }, maxTicksLimit: 8 },
          },
          y: {
            position: "left",
            grid: { color: grid },
            ticks: { color: accent, font: { family: "JetBrains Mono", size: 11 } },
            title: { display: true, text: "RPS", color: accent, font: { size: 11 } },
          },
          y1: {
            position: "right",
            grid: { drawOnChartArea: false },
            ticks: { color: danger, font: { family: "JetBrains Mono", size: 11 } },
            title: { display: true, text: "Latency (ms)", color: danger, font: { size: 11 } },
          },
        },
        plugins: {
          legend: {
            labels: { color: legend, font: { family: "JetBrains Mono", size: 11 }, usePointStyle: true },
          },
        },
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [series, theme]);

  return <canvas ref={canvasRef} role="img" aria-label="Network traffic and latency over the last 60 telemetry samples" />;
}
