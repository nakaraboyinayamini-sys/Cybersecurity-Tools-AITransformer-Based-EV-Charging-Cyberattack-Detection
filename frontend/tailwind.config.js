/** NEXUS GUARD v2.0 — Tailwind config (used by build.js, not the CDN). */

module.exports = {
  darkMode: "class",
  content: ["./templates/index.html", "./src/**/*.{ts,tsx,js}"],
  theme: {
    extend: {
      colors: {
        nexus: {
          cyan: "#0b6bcb",
          blue: "#1d4ed8",
          indigo: "#4f46e5",
          emerald: "#047857",
          amber: "#b45309",
          red: "#b91c1c",
        },
      },
      fontFamily: {
        display: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};
