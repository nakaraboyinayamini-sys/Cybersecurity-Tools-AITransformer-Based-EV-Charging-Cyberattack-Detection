/**
 * NEXUS GUARD v2.0 — Threat Distribution Doughnut Chart (Chart.js)
 */

import { useEffect, useRef } from "react";
import { Chart, registerables } from "chart.js";
Chart.register(...registerables);
import { AttackClass } from "../types";
import { useTheme } from "./ui/ThemeProvider";
import { cssVar, prefersReducedMotion } from "../theme/chartTheme";

interface ThreatDistributionChartProps {
  distribution: Record<AttackClass, number>;
}

const colorToken: Record<string, string> = {
  NORMAL: "--atk-normal-fg",
  "DoS ATTACK": "--atk-dos-fg",
  "DATA TAMPERING": "--atk-tamper-fg",
  "UNAUTHORIZED ACCESS": "--atk-unauth-fg",
  "MALWARE ACTIVITY": "--atk-malware-fg",
};

export function ThreatDistributionChart({ distribution }: ThreatDistributionChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    if (!canvasRef.current) return;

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
            backgroundColor: labels.map((l) => cssVar(colorToken[l] || "--ac-blue")),
            borderWidth: 2,
            borderColor: cssVar("--bg-1"),
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: prefersReducedMotion() ? false : { animateRotate: true, duration: 500 },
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
  }, [distribution, theme]);

  return <canvas ref={canvasRef} role="img" aria-label="Distribution of classified attack events" />;
}
