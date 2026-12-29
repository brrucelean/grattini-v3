import { useEffect, useRef, useMemo, useCallback } from "react";
import { C } from "../data/theme.js";
import { FIXED_WEAR, ticketWear } from "../utils/wear.js";
import { degradeNailObj, duelDamage, scratchNail, hitReceipt } from "../utils/nail.js";
import { effectiveFortuneOf } from "../utils/fortune.js";
import { spendGrattatoreUse, grattatoreGoneText } from "../utils/grattatore.js";

export function useNailHandlers({ player, updatePlayer, triggerNpcComment, scratchingCard, addLog, showToast }) {
  // Reliquie: lista effetti attivi per passare ai componenti figli
  const playerRelicEffects = useMemo(() => (player?.relics || []).map(r => r.effect), [player?.relics]);
  // Fortuna effettiva: base + gettone (Mezzo Corno, Moneta Incollata, Prisma,
  // Aura, penitenza del Santino). Il Cornetto Rosso tiene il minimo a 1.
  const effectiveFortune = effectiveFortuneOf(player);

  const getActiveNailState = () => {
    if (!player) return "sana";
    return player.nails[player.activeNail].state;
  };

  // Called for EACH individual cell scratch
  const freeScratch = useRef(null);
  const handleCellScratch = useCallback((isProtected) => {
    if(import.meta.env.VITE_GOD)return;
    if (isProtected) return;
    if (scratchingCard && freeScratch.current!==scratchingCard && playerRelicEffects.includes("goldTooth")) {
      freeScratch.current=scratchingCard;
      addLog("Dente d’oro · usura risparmiata.", C.gold);
      return;
    }

    updatePlayer(p => {
      const nails = [...p.nails];
      const active = p.activeNail;

      const threshold = ticketWear(scratchingCard?.tier, p.fastNailDegradeMeta, scratchingCard?.light);
      const initial=nails[active].state;
      const nail = scratchNail(nails[active], threshold);
      nails[active] = nail;
      let newActive = active;
      if (nail.state === "morta") {
        const next = nails.findIndex((n, i) => i !== active && n.state !== "morta");
        if (next >= 0) newActive = next;
        setTimeout(() => triggerNpcComment("nail_morta"), 200);
      } else if (initial!==nail.state && nail.scratchCount === 0 && nail.state !== "sana" && nail.state !== "kawaii") {
        // appena degradata
        const cat = nail.state === "sanguinante" ? "nail_sanguinante" : "nail_graffiata";
        setTimeout(() => triggerNpcComment(cat), 200);
      }
      return {...p, nails, activeNail: newActive};
    });
  }, [updatePlayer, triggerNpcComment, scratchingCard, playerRelicEffects, addLog]);

  // Mostra l'esito dopo il commit. Non annunciare sangue se la crema,
  // lo smalto o un impianto hanno fermato il colpo.
  const beforeHit=useRef(null);
  const markHit=useCallback(()=>{
    if(!import.meta.env.VITE_GOD)beforeHit.current ??= player.nails;
  },[player?.nails]);
  useEffect(()=>{
    const before=beforeHit.current;
    if(!before||!player)return;
    beforeHit.current=null;
    const lines=hitReceipt(before,player.nails);
    for(const {text,hurt} of lines)addLog(text,hurt?C.red:C.cyan);
    if(!lines.length)addLog("Colpo assorbito · unghia intatta.",C.cyan);
    if(lines.some(l=>l.hurt))triggerNpcComment("nail_sanguinante");
  },[player?.nails,addLog,triggerNpcComment]);

  // Danno diretto all'unghia attiva
  const handleNailDamage = useCallback(() => {
    if(import.meta.env.VITE_GOD)return;
    markHit();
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
  }, [updatePlayer, markHit]);

  // Avviso quando un grattatore finisce (consumato, rotto, effetto esaurito):
  // riga nello scontrino + avviso che sparisce da solo (niente OK da premere:
  // proprietario, 2026-09-19). Non copre né interrompe gli altri popup.
  const notifyGrattatoreGone = useCallback((g, usesLeft = 0) => {
    const emoji = g.emoji || "🔧";
    const text = grattatoreGoneText(g, usesLeft);
    addLog(`${emoji} ${text}`, C.orange);
    showToast?.({ emoji, assetId:g.id ? "item-"+g.id : undefined, text, title: usesLeft > 0 ? "Effetto finito" : "Grattatore finito" });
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

  const handleCombatCellScratch = useCallback((protectedCard=false) => {
    if(import.meta.env.VITE_GOD)return;
    // Solo CombatView conosce la carta rivelata e il tipo di avversario.
    // Un attrezzo da biglietto resta nello zaino e lascia grattare il dito.
    if(protectedCard)return;
    updatePlayer(p => {
      const nails = [...p.nails];
      const active = p.activeNail;
      const nail = scratchNail(nails[active], FIXED_WEAR, duelDamage);
      nails[active] = nail;
      let newActive = active;
      if (nail.state === "morta") {
        const next = nails.findIndex((n, i) => i !== active && n.state !== "morta");
        if (next >= 0) newActive = next;
      }
      // Il game over in combattimento lo decide un effect in scratchlite
      return {...p, nails, activeNail: newActive};
    });
  }, [updatePlayer]);

  return {
    playerRelicEffects,
    effectiveFortune,
    getActiveNailState,
    handleCellScratch,
    handleNailDamage, markHit,
    handleCombatCellScratch,
    consumeGrattatore,
    notifyGrattatoreGone,
  };
}
