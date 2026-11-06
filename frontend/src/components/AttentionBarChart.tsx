/**
 * NEXUS GUARD v2.0 — Transformer Self-Attention Bar Chart (Chart.js)
 */

import React, { useEffect, useRef } from "react";
import Chart from "chart.js";

interface AttentionBarChartProps {
  weights: Record<string, number>;
}

export function AttentionBarChart({ weights }: AttentionBarChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !window.Chart) return;

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    const labels = Object.keys(weights);
    const values = Object.values(weights);

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const gradPurple = ctx.createLinearGradient(0, 0, 0, 240);
    gradPurple.addColorStop(0, "#b06bff");
    gradPurple.addColorStop(1, "#6366f1");

    chartInstanceRef.current = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Self-Attention Weight (%)",
            data: values,
            backgroundColor: gradPurple,
            borderRadius: 4,
            hoverBackgroundColor: "#00e5ff",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 700, easing: "easeOutQuart" },
        scales: {
          x: {
            ticks: { color: "#94a8c8", font: { family: "JetBrains Mono", size: 9 }, maxRotation: 45, minRotation: 45 },
            grid: { display: false },
          },
          y: {
            ticks: { color: "#94a8c8", font: { family: "JetBrains Mono", size: 10 } },
            grid: { color: "rgba(148,168,200,0.05)" },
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
  }, [weights]);

  return <canvas ref={canvasRef} />;
}
