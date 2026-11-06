/**
 * NEXUS GUARD v2.0 — Real-time Traffic Line Chart (Chart.js)
 */

import React, { useEffect, useRef } from "react";
import Chart from "chart.js";
import "chartjs-adapter-date-fns";
import { TelemetryRecord } from "../types";

interface TrafficLineChartProps {
  series: TelemetryRecord[];
}

export function TrafficLineChart({ series }: TrafficLineChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !window.Chart) return;

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    const labels = series.map((s, idx) => `T-${series.length - idx}`);
    const rpsData = series.map((s) => s.request_frequency);
    const latencyData = series.map((s) => s.response_time);

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const gradCyan = ctx.createLinearGradient(0, 0, 0, 260);
    gradCyan.addColorStop(0, "rgba(0,229,255,0.35)");
    gradCyan.addColorStop(1, "rgba(0,229,255,0.0)");
    const gradRed = ctx.createLinearGradient(0, 0, 0, 260);
    gradRed.addColorStop(0, "rgba(255,59,92,0.3)");
    gradRed.addColorStop(1, "rgba(255,59,92,0.0)");

    chartInstanceRef.current = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Requests / sec (RPS)",
            data: rpsData,
            borderColor: "#00e5ff",
            backgroundColor: gradCyan,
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
            borderColor: "#ff3b5c",
            backgroundColor: gradRed,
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
        animation: { duration: 600, easing: "easeOutQuart" },
        scales: {
          x: {
            grid: { color: "rgba(148,168,200,0.05)" },
            ticks: { color: "#5d7096", font: { family: "JetBrains Mono", size: 10 }, maxTicksLimit: 8 },
          },
          y: {
            position: "left",
            grid: { color: "rgba(148,168,200,0.05)" },
            ticks: { color: "#00e5ff", font: { family: "JetBrains Mono", size: 10 } },
            title: { display: true, text: "RPS", color: "#00e5ff", font: { size: 10 } },
          },
          y1: {
            position: "right",
            grid: { drawOnChartArea: false },
            ticks: { color: "#ff3b5c", font: { family: "JetBrains Mono", size: 10 } },
            title: { display: true, text: "Latency (ms)", color: "#ff3b5c", font: { size: 10 } },
          },
        },
        plugins: {
          legend: {
            labels: { color: "#94a8c8", font: { family: "JetBrains Mono", size: 11 }, usePointStyle: true },
          },
        },
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [series]);

  return <canvas ref={canvasRef} />;
}
