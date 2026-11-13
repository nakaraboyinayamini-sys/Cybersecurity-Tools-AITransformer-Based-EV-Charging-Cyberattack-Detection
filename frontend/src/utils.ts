/**
 * NEXUS GUARD v2.0 — Utility Functions
 */

export function fmtTime(ts: string | null | undefined): string {
  if (!ts) return "-";
  try {
    return ts.replace("T", " ").slice(0, 19);
  } catch {
    return "-";
  }
}

export function formatConfidence(val: number): string {
  return `${val.toFixed(2)}%`;
}
