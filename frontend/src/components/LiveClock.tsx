/**
 * NEXUS GUARD v2.0 — Live Clock
 * Real-world time displayed in the header, updated every second.
 */

import { useEffect, useState } from "react";

export function LiveClock() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  };

  return (
    <div className="flex items-center gap-2">
      <div className="w-2 h-2 rounded-full bg-[var(--ok-fg)] pulse-dot live" aria-hidden="true"></div>
      <span className="font-mono text-xs font-semibold text-[var(--text-3)] tracking-wider">
        {now.toLocaleString(undefined, options)}
      </span>
    </div>
  );
}
