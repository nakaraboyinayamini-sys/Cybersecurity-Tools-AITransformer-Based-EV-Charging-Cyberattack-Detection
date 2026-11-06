/**
 * NEXUS GUARD v2.0 — Threat Distribution Doughnut Chart (Chart.js)
 */

import React, { useEffect, useRef } from "react";
import Chart from "chart.js";
import { AttackClass } from "../types";

interface ThreatDistributionChartProps {
  distribution: Record<AttackClass, number>;
}

export function ThreatDistributionChart({ distribution }: ThreatDistributionChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !window.Chart) return;

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    const labels = Object.keys(distribution);
    const values = Object.values(distribution);

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    chartInstanceRef.current = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          {
            data: values.length > 0 ? values : [1],
            backgroundColor: ["#10e6a1", "#ff3b5c", "#ffb020", "#ff7a45", "#b06bff"],
            borderWidth: 2,
            borderColor: "#04060f",
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { animateRotate: true, duration: 900 },
        plugins: {
          legend: { display: false },
        },
        cutout: "70%",
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [distribution]);

  return <canvas ref={canvasRef} />;
}
