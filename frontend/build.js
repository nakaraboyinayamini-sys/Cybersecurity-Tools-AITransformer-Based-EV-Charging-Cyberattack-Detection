/**
 * NEXUS GUARD v2.0 — Build Script
 * 1. Copies design tokens to static/css/tokens.css
 * 2. Compiles Tailwind CSS (src/input.css -> static/css/custom.css)
 * 3. Bundles TypeScript React source to static/js/app.js
 *
 * Usage: node build.js [--production]
 */

const esbuild = require("esbuild");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const isProduction = process.argv.includes("--production");
const root = __dirname;

function buildCss() {
  fs.copyFileSync(
    path.join(root, "src", "theme", "tokens.css"),
    path.join(root, "static", "css", "tokens.css")
  );

  const cli = path.join(root, "node_modules", "tailwindcss", "lib", "cli.js");
  execFileSync(
    process.execPath,
    [
      cli,
      "-c",
      path.join(root, "tailwind.config.js"),
      "-i",
      path.join(root, "src", "input.css"),
      "-o",
      path.join(root, "static", "css", "custom.css"),
      ...(isProduction ? ["--minify"] : []),
    ],
    { stdio: "inherit" }
  );
}

function buildJs() {
  return esbuild.build({
    entryPoints: [path.join(root, "src", "main.tsx")],
    outfile: path.join(root, "static", "js", "app.js"),
    bundle: true,
    minify: isProduction,
    sourcemap: !isProduction,
    target: ["es2020"],
    format: "esm",
    logLevel: "info",
    define: {
      "process.env.NODE_ENV": JSON.stringify(
        isProduction ? "production" : "development"
      ),
    },
  });
}

buildCss();
buildJs()
  .then(() => console.log("Build complete: static/css/* + static/js/app.js"))
  .catch((err) => {
    console.error("Build failed:", err);
    process.exit(1);
  });
