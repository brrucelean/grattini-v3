import { C } from "../../data/theme.js";
import { GRATTATORE_DEFS } from "../../data/items.js";

// ─── STATI ATTIVI DELLA RUN ──────────────────────────────────────
// Stessi stati e stessi testi dell'HUD legacy, ma come dati: la shell desktop
// (RunBar) li disegna a modo suo e l'HUD mobile resta invariato finché non
// migra anche lui. Ordine = priorità di lettura (pericolo prima).
// Ogni voce: key, tip, color, iconId, emoji, label, danger, active, openInventory.
export function getStatusChips(player) {
  const out = [];
  if (player.brokerLoan) out.push({
    key: "brokerLoan", tip: `Il Broker riscuote ${player.brokerLoan} € quando entri nel prossimo duello con un boss.`,
    color: C.orange, iconId: "spr-boss", label: `Debito ${player.brokerLoan} €`, danger: true,
  });
  if (player.grattaMania) out.push({
    key: "grattamania", tip: "GrattaMania: premi doppi, ma ogni casella consuma un'unghia a caso.",
    color: C.red, iconId: "hud-grattamania", emoji: "⚡", label: "MANIA", danger: true,
  });
  if (player.tumore) out.push({
    key: "tumore", tip: "Troppe sigarette: −5 Fortuna per tutta la partita.",
    color: C.red, iconId: "hud-tumore", emoji: "💀", label: "−5F", danger: true,
  });
  if (player.clipViraleActive) out.push({
    key: "clip", tip: "Clip Virale: la prossima vincita vale il doppio.",
    color: C.gold, iconId: "hud-clip", emoji: "🎬", label: "×2", active: true,
  });
  if (player.fortune > 0) out.push({
    key: "fortuna", tip: `Fortuna +${player.fortune}: ${player.fortuneTurns === 1 ? "ancora 1 tappa" : `ancora ${player.fortuneTurns} tappe`}. I biglietti nuovi vincono più spesso.`,
    color: C.green, iconId: "hud-fortuna", emoji: "🍀", label: `+${player.fortune} ×${player.fortuneTurns}`, active: true,
  });
  if (player.items.includes("cappelloSbirro")) out.push({
    key: "cappello",
    tip: player.cappelloSbirroWorn ? "Cappello in testa. Lo togli dallo zaino." : "Cappello nello zaino: così non serve. Indossalo dallo zaino.",
    color: player.cappelloSbirroWorn ? C.gold : C.dim, iconId: "hud-cappello", emoji: "🎩",
    label: player.cappelloSbirroWorn ? "SU" : "GIÙ", active: player.cappelloSbirroWorn, openInventory: true,
  });
  if (player.equippedGrattatore) {
    const g = player.equippedGrattatore;
    out.push({
      key: "grattatore",
      tip: `${g.name}, in mano: ${GRATTATORE_DEFS[g.id]?.desc || ""}`,
      color: C.cyan, iconId: `item-${g.id}`, emoji: g.emoji, label: String(g.usesLeft),
    });
  }
  if (player.skills?.includes("ambidestri")) out.push({
    key: "ambidestri", tip: "Doppia Mano: hai 5 unghie in più.",
    color: C.magenta, iconId: null, emoji: "🙌", label: "", active: true,
  });
  (player.relics || []).forEach((r, i) => out.push({
    key: `relic-${i}`, tip: `${r.name}: ${r.desc}`,
    color: C.magenta, iconId: `item-${r.id}`, emoji: r.emoji, label: "", active: true,
  }));
  return out;
}
