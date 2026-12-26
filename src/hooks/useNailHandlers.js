import { useRef, useMemo, useCallback } from "react";
import { C } from "../data/theme.js";
import { FIXED_WEAR, ticketWear } from "../utils/wear.js";
import { degradeNailObj, scratchNail } from "../utils/nail.js";
import { hasRelic } from "../utils/hasRelic.js";
import { spendGrattatoreUse, grattatoreAtLastUse, grattatoreGoneText, COMBAT_ONLY_EFFECTS } from "../utils/grattatore.js";
import { fortuneModifier } from "../utils/tokens.js";

export function useNailHandlers({ player, updatePlayer, triggerNpcComment, scratchingCard, addLog, showToast }) {
  // Reliquie: lista effetti attivi per passare ai componenti figli
  const playerRelicEffects = useMemo(() => (player?.relics || []).map(r => r.effect), [player?.relics]);
  // Fortuna effettiva: base + gettone (Mezzo Corno, Moneta Incollata, Prisma,
  // Aura, penitenza del Santino). Il Cornetto Rosso tiene il minimo a 1.
  const effectiveFortune = useMemo(() => {
    const base = (player?.fortune || 0) + (player?.tokens ? fortuneModifier(player.tokens) : 0);
    return hasRelic(player, "minFortune1") ? Math.max(base, 1) : base;
  }, [player?.fortune, player?.relics, player?.tokens]);

  const getActiveNailState = () => {
    if (!player) return "sana";
    return player.nails[player.activeNail].state;
  };

  // Called for EACH individual cell scratch
  const freeScratch = useRef(null);
  const handleCellScratch = useCallback((isProtected) => {
    if (isProtected) return;
    if (scratchingCard && freeScratch.current!==scratchingCard && playerRelicEffects.includes("goldTooth")) {
      freeScratch.current=scratchingCard;
      addLog("Dente d’oro · usura risparmiata.", C.gold);
      return;
    }

    updatePlayer(p => {
      const nails = [...p.nails];
      const active = p.activeNail;

      if (p.grattaMania) {
        // GrattaMania: each cell scratch damages 1 RANDOM alive nail (not all)
        const aliveIdxs = nails.map((n,i) => n.state !== "morta" ? i : -1).filter(i => i >= 0);
        if (aliveIdxs.length === 0) return p;
        const targetIdx = aliveIdxs[Math.floor(Math.random() * aliveIdxs.length)];
        const newNails = [...nails];
        newNails[targetIdx] = scratchNail(nails[targetIdx], FIXED_WEAR);
        let newActive = active;
        if (newNails[active].state === "morta") {
          const next = newNails.findIndex((n, i) => i !== active && n.state !== "morta");
          if (next >= 0) newActive = next;
        }
        return {...p, nails: newNails, activeNail: newActive};
      }

      const threshold = ticketWear(scratchingCard?.tier, p.fastNailDegradeMeta);
      const nail = scratchNail(nails[active], threshold, true);
      nails[active] = nail;
      let newActive = active;
      if (nail.state === "morta") {
        const next = nails.findIndex((n, i) => i !== active && n.state !== "morta");
        if (next >= 0) newActive = next;
        setTimeout(() => triggerNpcComment("nail_morta"), 200);
      } else if (nail.scratchCount === 0 && nail.state !== "sana" && nail.state !== "kawaii") {
        // appena degradata
        const cat = nail.state === "sanguinante" ? "nail_sanguinante" : "nail_graffiata";
        setTimeout(() => triggerNpcComment(cat), 200);
      }
      return {...p, nails, activeNail: newActive};
    });
  }, [updatePlayer, triggerNpcComment, scratchingCard, playerRelicEffects, addLog]);

  // Danno diretto all'unghia attiva (trappole boccaDrago, bust Tredici)
  const handleNailDamage = useCallback(() => {
    updatePlayer(p => {
      const nails = [...p.nails];
      const active = p.activeNail;
      let nail = {...nails[active]};
      nail = degradeNailObj(nail);
      nail.scratchCount = 0;
      nails[active] = nail;
      let newActive = active;
      if (nail.state === "morta") {
        const next = nails.findIndex((n,i) => i !== active && n.state !== "morta");
        if (next >= 0) newActive = next;
      }
      return {...p, nails, activeNail: newActive};
    });
    addLog("L'unghia in uso scende di 1 stato.", C.red);
    triggerNpcComment("nail_sanguinante");
  }, [updatePlayer, addLog, triggerNpcComment]);

  // Avviso quando un grattatore finisce (consumato, rotto, effetto esaurito):
  // riga nello scontrino + avviso che sparisce da solo (niente OK da premere:
  // proprietario, 2026-09-19). Non copre né interrompe gli altri popup.
  const notifyGrattatoreGone = useCallback((g, usesLeft = 0) => {
    const emoji = g.emoji || "🔧";
    const text = grattatoreGoneText(g, usesLeft);
    addLog(`${emoji} ${text}`, C.orange);
    showToast?.({ emoji, text, title: usesLeft > 0 ? "Effetto finito" : "Grattatore finito" });
  }, [addLog, showToast]);

  // Consuma 1 uso del grattatore equipaggiato (grattini, fine fight per Fascia
  // da Polso e Guanto da BOSS, e CombatView quando l'effetto di un grattatore
  // da combattimento scatta). notifyUses: avvisa anche se restano usi (a fine
  // fight l'effetto della Fascia finisce anche quando non era l'ultimo uso).
  const consumeGrattatore = useCallback(({ notifyUses = false } = {}) => {
    const eq = player?.equippedGrattatore;
    const g = eq && player.grattatori?.[eq.inventoryIdx];
    if (g && g.usesLeft <= 1) notifyGrattatoreGone(g);
    else if (g && notifyUses) notifyGrattatoreGone(g, g.usesLeft - 1);
    updatePlayer(spendGrattatoreUse);
  }, [player, updatePlayer, notifyGrattatoreGone]);

  const handleCombatCellScratch = useCallback(() => {
    // ── GRATTATORE EQUIPAGGIATO: gratti con l'attrezzo, non con l'unghia ──
    // L'unghia non si logora, il grattatore "normale" (Bullone/Moneta/Unghia
    // Finta/...) perde 1 uso per carta come sui grattini. Quelli da combattimento
    // e il Guanto da BOSS no: il loro uso si spende quando l'effetto scatta
    // (onGrattatoreConsumed) o a fine boss-fight, altrimenti un Coltello da 1 uso
    // sparirebbe sulla prima carta, prima ancora di colpire.
    const eq = player?.equippedGrattatore;
    if (eq && !COMBAT_ONLY_EFFECTS.has(eq.effect)) {
      const spent = grattatoreAtLastUse(player);
      if (spent) notifyGrattatoreGone(spent);
    }
    updatePlayer(p => {
      if (p.equippedGrattatore) {
        return COMBAT_ONLY_EFFECTS.has(p.equippedGrattatore.effect) ? p : spendGrattatoreUse(p);
      }

      // ── Nessun grattatore: danno normale all'unghia attiva ──
      const nails = [...p.nails];
      const active = p.activeNail;
      const nail = scratchNail(nails[active], FIXED_WEAR);
      nails[active] = nail;
      let newActive = active;
      if (nail.state === "morta") {
        const next = nails.findIndex((n, i) => i !== active && n.state !== "morta");
        if (next >= 0) newActive = next;
      }
      // Il game over in combattimento lo decide un effect in scratchlite
      return {...p, nails, activeNail: newActive};
    });
  }, [player, updatePlayer, notifyGrattatoreGone]);

  return {
    playerRelicEffects,
    effectiveFortune,
    getActiveNailState,
    handleCellScratch,
    handleNailDamage,
    handleCombatCellScratch,
    consumeGrattatore,
    notifyGrattatoreGone,
  };
}
