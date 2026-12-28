import { notices } from "./notices.mjs";
// Tutto il gioco in un solo file HTML, da aprire con un doppio clic.
//   node scripts/single-file.mjs [file di uscita]
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const god = process.argv.includes("--god");
const out = process.argv[2] || "dist-single/Grattini.html";
const trial = process.argv.includes("--cat") ? "scratch/CatTrial" :
  process.argv.includes("--broker") ? "broker/Trial" : null;
const { output } = [].concat(await build({
  resolve: trial ? {
    alias: { "./scratchlite.jsx": resolve("src/components/"+trial+".jsx") },
  } : undefined,
  define: { "import.meta.env.VITE_GOD": JSON.stringify(god), "import.meta.env.VITE_SHOWCASE": JSON.stringify(god || process.argv.includes("--scenario")), "import.meta.env.VITE_TICKET_LAB": JSON.stringify(process.argv.includes("--banco")) },
  configFile: false, logLevel: "warn", base: "./", plugins: [react(), notices()],
  build: { write: false, assetsInlineLimit: () => true, cssCodeSplit: false, modulePreload: false,
    chunkSizeWarningLimit: 1e6, rollupOptions: { output: { inlineDynamicImports: true } } },
}))[0];

const html = output.find(f => f.fileName.endsWith(".html")).source;
const js = output.filter(f => f.type === "chunk").map(f => f.code).join("\n").replace(/<\/script/gi, "<\\/script");
const css = output.filter(f => f.fileName.endsWith(".css")).map(f => f.source).join("\n");
const rest = output.filter(f => f.type === "asset" && !/\.(html|css)$/.test(f.fileName)).map(f => f.fileName);
if (rest.length) throw new Error("Rimasti fuori dal file unico: " + rest.join(", "));

const page = (god ? html.replaceAll("Grattini · Beta 3","Grattini · God Mode") : html)
  .replace(/<script type="module"[^>]*><\/script>/g, "").replace(/<link rel="stylesheet"[^>]*>/g, "")
  .replace("</head>", () => `<style>${css}</style></head>`)
  .replace("</body>", () => `<script type="module">${js}</script></body>`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, page);
console.log(out, (page.length / 1048576).toFixed(1) + " MB");
