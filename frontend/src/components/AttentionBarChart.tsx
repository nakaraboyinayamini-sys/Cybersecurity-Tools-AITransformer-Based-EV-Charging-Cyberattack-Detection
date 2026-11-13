/**
 * NEXUS GUARD v2.0 — Transformer Self-Attention Bar Chart (Chart.js)
 */

import { useEffect, useRef } from "react";
import { Chart, registerables } from "chart.js";
Chart.register(...registerables);

import { useTheme } from "./ui/ThemeProvider";
import { cssVar, withAlpha, prefersReducedMotion } from "../theme/chartTheme";

interface AttentionBarChartProps {
  weights: Record<string, number>;
}

export function AttentionBarChart({ weights }: AttentionBarChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    if (!canvasRef.current) return;

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    const accent = cssVar("--ac-blue");
    const grid = cssVar("--border");
    const tick = cssVar("--text-3");

    const labels = Object.keys(weights);
    const values = Object.values(weights);

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    chartInstanceRef.current = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Self-Attention Weight (%)",
            data: values,
            backgroundColor: withAlpha(accent, 0.85),
            borderRadius: 4,
            hoverBackgroundColor: accent,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: prefersReducedMotion() ? false : { duration: 400, easing: "easeOutQuart" },
        scales: {
          x: {
            ticks: { color: tick, font: { family: "JetBrains Mono", size: 11 }, maxRotation: 45, minRotation: 45 },
            grid: { display: false },
          },
          y: {
            ticks: { color: tick, font: { family: "JetBrains Mono", size: 11 } },
            grid: { color: withAlpha(grid, 1) },
          },
        },
        plugins: {
          legend: { display: false },
        },
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [weights, theme]);

  return <canvas ref={canvasRef} role="img" aria-label="Transformer self-attention weights per input feature" />;
}
