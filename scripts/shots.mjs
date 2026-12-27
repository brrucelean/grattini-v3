// Fotografa ogni schermata del gioco a 1280×720 (serve `npm run dev` attivo).
//   node scripts/shots.mjs <cartella> [filtro] [larghezza] [altezza]
// Usa window.__grattini, il gancio presente solo in sviluppo.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [out = "shots", filter = "", w = "1280", h = "720"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const RICH = `g.updatePlayer(p => ({...p, money: 237.5,
  items: ["cerotto","sigaretta","cremaRinforzante"],
  grattatori: [{id:"moneta_oro",name:"Moneta d'Oro",emoji:"🪙",effect:"x",usesLeft:3}],
  nails: p.nails.map((n,i)=>({...n,state:["sana","graffiata","sanguinante","marcia","kawaii"][i]})),
  scratchCards: ["fortunaFlash","setteEMezzo","ruota","miliardario"].map(id=>({...g.generateCard(id),owned:true}))}))`;
const node = (type, extra = "") => `g.setCurrentNode({id:"x",type:"${type}",row:2,col:0${extra}})`;
const ev = t => [RICH, node(t), `g.setScreen("event")`];
const card = id => [RICH, `g.setReturnScreen("shop"); g.setScratchingCard({...g.generateCard("${id}"),owned:true}); g.setScreen("scratch")`];

const SCENES = {
  title: null,
  tutorial0: [`g.setScreen("tutorialNails");g.setTutorialPage(0)`], tutorial1: [`g.setScreen("tutorialNails");g.setTutorialPage(1)`],
  tutorial2: [`g.setScreen("tutorialNails");g.setTutorialPage(2)`], tutorial3: [`g.setScreen("tutorialNails");g.setTutorialPage(3)`],
  intro: [`g.setScreen("introScratch")`],
  map: [`g.setScreen("map")`], mapRich: [RICH, `g.setScreen("map")`],
  mapB1: [`g.setCurrentBiome(1);g.setMap(g.generateMap(1));g.setScreen("map")`],
  threshold: [RICH, node("ladro"), `g.setScreen("preScratch")`],
  thresholdBoss: [RICH, node("boss", `,bossName:"Il Broker"`), `g.setScreen("preScratch")`],
  shop: [RICH, node("tabaccaio"), `g.setScreen("shop")`],
  locanda: [RICH, node("locanda"), `g.setScreen("locanda")`],
  ...Object.fromEntries(["spacciatore","chirurgo","anziana","mendicante","poliziotto","sacerdote","evento","bambino","streamer","macellaio","stregone","maestroTe","guantaio","zaino","vecchio"].map(t => ["ev_" + t, ev(t)])),
  pedinaro: [RICH, `g.openPedinaroVisit(); g.setScreen("pedinaro")`],
  selectCard: [RICH, `g.setScreen("selectCard")`],
  combat: [RICH, `g.setCombatEnemy({name:"Ladro"}); g.setScreen("combat")`],
  combatBoss: [RICH, `g.setCombatEnemy({name:"Il Broker",isBoss:true}); g.setScreen("combat")`],
  scratch: card("fortunaFlash"), scratchMili: card("miliardario"), scratch7: card("setteEMezzo"), scratchRuota: card("ruota"),
  ...Object.fromEntries(["labirinto","grattaCombina","mappaTesor0"].map(id => ["mg_" + id, [RICH, `g.updatePlayer(p=>({...p,scratchCards:[{...g.generateCard("${id}"),owned:true}]})); g.setReturnScreen("shop")`, `g.handleSelectCard(0)`]])),
  doppio: [RICH, `g.setDoppioONulla({prize:40}); g.setScreen("doppioONulla")`],
  cella: [RICH, `g.setScreen("cella")`],
  gameOver: [RICH, `g.setScreen("gameOver")`],
  victory: [RICH, `g.setScreen("victory")`],
  cedole: [RICH, `g.setPendingCedoleOffer(g.CEDOLE.slice(0,3)); g.setScreen("cedole")`],
  backpack: [RICH, `g.setScreen("map")`, `g.setShowInventoryPanel(true)`],
  itemFound: [RICH, `g.setScreen("map")`, `g.setItemFoundModal({emoji:"🩹",name:"Cerotto",desc:"Cura un'unghia di 1 livello.\\nUsalo dallo zaino.",subtitle:"Trovato nello zaino"})`],
  trophies: ["", `g.setScreen("title");g.setShowTrophies(true)`], relics: ["", `g.setScreen("title");g.setShowReliquie(true)`],
  pedine: ["", `g.setScreen("title");g.setShowPedine(true)`], stats: ["", `g.setScreen("title");g.setShowAllTimeStats(true)`],
  settings: ["", `g.setScreen("title");g.setShowResetProgress(true)`],
};

const browser = await chromium.launch();
const names = Object.keys(SCENES).filter(n => !filter || filter.split(",").some(f => n.startsWith(f)));
let bad = 0;
const run = async name => {
  const page = await browser.newPage({ viewport: { width: +w, height: +h } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(process.env.URL || "http://localhost:5173/grattini-v3/");
  await page.waitForFunction(() => window.__grattini, null, { timeout: 8000 });
  await page.addStyleTag({ content: "[data-dev]{display:none!important}" });
  await page.waitForTimeout(300);
  if (SCENES[name]) for (const step of ["g.startGame()", ...SCENES[name]]) {
    await page.evaluate(s => { const g = window.__grattini; (0, eval)(`(g)=>{${s}}`)(g); }, step);
    await page.waitForTimeout(180);
  }
  await page.waitForTimeout(name.startsWith("ev_") || name.startsWith("tutorial") ? 5200 : 1700);
  // Testi sotto i 14 px reali e testi tagliati: la lista è il controllo di leggibilità
  const small = await page.evaluate(() => {
    const seen = {};
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const el = w.currentNode.parentElement, t = w.currentNode.textContent.trim();
      if (!t || !el || el.closest("svg") || ["STYLE", "SCRIPT"].includes(el.tagName)) continue;
      const r = el.getBoundingClientRect(), px = parseFloat(getComputedStyle(el).fontSize);
      if (r.width && px < 14) (seen[px] ??= []).push(t.slice(0, 24));
    }
    return seen;
  });
  await page.screenshot({ path: `${out}/${name}.png` });
  const tiny = Object.entries(small).map(([k, v]) => `${k}px×${v.length} (${v.slice(0, 3).join(" | ")})`).join("; ");
  if (errors.length) bad++;
  console.log(name.padEnd(16), errors.length ? "ERRORE " + errors[0].slice(0, 200) : "ok", tiny ? "· piccoli: " + tiny : "");
  await page.close();
};
const queue = [...names];
await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) await run(queue.shift()); }));
await browser.close();
process.exitCode = bad ? 1 : 0;
