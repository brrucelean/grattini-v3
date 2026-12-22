import { useState, useRef, useCallback } from "react";
import { C, MAX_ITEMS } from "../data/theme.js";
import { NAIL_ORDER, NAIL_INFO } from "../data/nails.js";
import { ITEM_DEFS, GRATTATORE_DEFS, makeGrattatore } from "../data/items.js";
import { healNail, healAliveNails } from "../utils/nail.js";
import { generateCard } from "../utils/card.js";

const stateLabel = (state) => NAIL_INFO[state]?.label || state;
const HEAL_ONE_STEP = { marcia: "sanguinante", sanguinante: "graffiata", graffiata: "sana" };

// ─── OGGETTI DA APPLICARE A UN'UNGHIA ────────────────────────
// Stessa logica dallo zaino e dal grattino. Prima un Cerotto o un Siero trovati
// in un grattino e applicati subito finivano in equipItemOnNail, che conosceva
// solo la Crema: l'oggetto spariva senza curare nulla (e si portava via la
// copia uguale nello zaino, se c'era).
const NAIL_ITEMS = {
  cerotto: {
    modalDesc: "L'unghia sale di 1 stato, fino a Sana.",
    none: "Nessuna unghia da curare.",
    canUse: n => !!HEAL_ONE_STEP[n.state],
    apply: n => ({...n, state: HEAL_ONE_STEP[n.state], scratchCount: 0}),
    result: (i, before, after) => `Da ${stateLabel(before.state)} a ${stateLabel(after.state)}.`,
    log: i => [`Cerotto sull'unghia ${i+1}.`, C.green],
  },
  disinfettante: {
    modalDesc: "L'unghia sale di 2 stati, fino a Sana.",
    none: "Nessuna unghia da curare.",
    canUse: n => !!HEAL_ONE_STEP[n.state],
    apply: n => ({...n, state: NAIL_ORDER[Math.min(NAIL_ORDER.indexOf(n.state) + 2, NAIL_ORDER.indexOf("sana"))], scratchCount: 0}),
    result: (i, before, after) => `Da ${stateLabel(before.state)} a ${stateLabel(after.state)}.`,
    log: i => [`Disinfettante sull'unghia ${i+1}.`, C.green],
  },
  sieroRicrescita: {
    modalDesc: "Un'unghia Morta torna Sana.",
    none: "Non hai unghie morte.",
    canUse: n => n.state === "morta",
    apply: n => ({...n, state: "sana", scratchCount: 0}),
    result: i => "È ricresciuta: di nuovo Sana.",
    log: i => [`Siero sull'unghia ${i+1}: è di nuovo Sana.`, C.magenta],
  },
  cremaRinforzante: {
    modalDesc: "L'unghia ignora i prossimi 3 danni.",
    none: "Non hai unghie vive.",
    canUse: n => n.state !== "morta",
    apply: n => ({...n, cremaHP: (n.cremaHP || 0) + 3}),
    result: i => "Ignora i prossimi 3 danni.",
    log: i => [`Crema sull'unghia ${i+1}: ignora 3 danni.`, C.green],
  },
  smalto: {
    modalDesc: "L'unghia diventa Kawaii, premi doppi, e ignora i prossimi 3 danni.",
    none: "Le unghie vive hanno già lo smalto.",
    canUse: n => n.state !== "morta" && !(n.smalto > 0),
    // Piede e Pollice Verde valgono più di Kawaii: prendono lo smalto e basta
    apply: n => ({...n, smalto: 3, state: healNail(n.state, "kawaii"), scratchCount: 0}),
    result: i => "È Kawaii e ignora i prossimi 3 danni.",
    log: i => [`Smalto sull'unghia ${i+1}: ignora 3 danni.`, C.pink],
  },
};

// Toglie UNA copia dell'oggetto dallo zaino (per id: l'indice può essere cambiato)
const withoutOneItem = (items, itemId) => {
  const idx = items.indexOf(itemId);
  if (idx < 0) return items;
  const next = [...items];
  next.splice(idx, 1);
  return next;
};

export function useItemHandlers({ player, updatePlayer, addLog }) {
  const [itemFoundModal, setItemFoundModal] = useState(null);
  const [nailEquipModal, setNailEquipModal] = useState(null);
  const nailEquipCallbackRef = useRef(null);
  const [nailEquipResult, setNailEquipResult] = useState(null);
  const [smokeChoiceModal, setSmokeChoiceModal] = useState(null);
  const [showSmokeEffect, setShowSmokeEffect] = useState(false);
  const [showInventoryPanel, setShowInventoryPanel] = useState(false);
  const [stampOverlay, setStampOverlay] = useState(null);

  const showItemFound = (emoji, name, desc, subtitle) => {
    setItemFoundModal({ emoji, name, desc, subtitle });
  };

  // Apre la scelta dell'unghia. fromZaino: l'oggetto va tolto dallo zaino quando
  // lo si applica; altrimenti (trovato in un grattino) si può anche conservarlo.
  const openNailPicker = (itemId, fromZaino) => {
    const def = NAIL_ITEMS[itemId];
    const item = ITEM_DEFS[itemId];
    nailEquipCallbackRef.current = {
      nailFilter: def.canUse,
      resultText: (i, n) => def.result(i, n, def.apply(n)),
      onNailSelect: (nailIdx) => {
        updatePlayer(p => {
          const nails = [...p.nails];
          nails[nailIdx] = def.apply(nails[nailIdx]);
          return {...p, nails, items: fromZaino ? withoutOneItem(p.items, itemId) : p.items};
        });
        addLog(...def.log(nailIdx));
      },
    };
    setNailEquipModal({ itemId, emoji: item.emoji, name: item.name, desc: def.modalDesc, fromZaino });
  };

  // Oggetto trovato dentro un grattino
  const handleCardItemFound = (itemId) => {
    const grDef = GRATTATORE_DEFS[itemId];
    const itemDef = ITEM_DEFS[itemId];
    if (grDef) {
      // Grattatori → inventario grattatori
      updatePlayer(p => ({...p, grattatori: [...(p.grattatori||[]), makeGrattatore(itemId)]}));
      setItemFoundModal({ emoji: grDef.emoji, name: grDef.name, desc: grDef.desc, subtitle: "Dentro al biglietto" });
    } else if (NAIL_ITEMS[itemId]) {
      // Oggetti per-unghia → scelta dell'unghia (o zaino)
      openNailPicker(itemId, false);
    } else if (itemDef) {
      // Oggetti globali (cappello, sigarette, etc.) → zaino
      updatePlayer(p => p.items.length >= MAX_ITEMS ? p : ({...p, items: [...p.items, itemId]}));
      setItemFoundModal({ emoji: itemDef.emoji, name: itemDef.name, desc: itemDef.desc, subtitle: "Dentro al biglietto" });
    }
  };

  const handleSmoke = useCallback((itemType) => {
    const isCanna = itemType === "sigarettaErba";
    const fortBonus = isCanna ? 2 : 1;
    const fortTurns = 4; // Beta 5 rebalance: sigaretta 3->4 turni
    // Sprint 2: ticks risk/reward — sigaretta rapida e rischiosa, erba lenta ma benefica
    const tickCount = isCanna ? 4 : 3; // Beta 5 rebalance: sigaretta 2->3 grattate prima del malus
    setSmokeChoiceModal(null);
    setShowSmokeEffect(true);
    setTimeout(() => setShowSmokeEffect(false), 2500);
    updatePlayer(p => {
      const newSmokes = (p.smokesTotal || 0) + 1;
      const getTumore = !p.tumore && newSmokes >= 5;
      // La canna cura l'unghia attiva (senza declassarla)
      const nails = isCanna ? p.nails.map((n, i) =>
        i === p.activeNail && n.state !== "morta" ? {...n, state: healNail(n.state, "sana"), scratchCount: 0} : n
      ) : p.nails;
      return {
        ...p, nails,
        fortune: getTumore ? (p.fortune - 5) : (p.fortune + fortBonus),
        fortuneTurns: getTumore ? 9999 : Math.max(p.fortuneTurns, fortTurns),
        smokesTotal: newSmokes,
        tumore: getTumore || p.tumore,
        // Accumula ticks — se ne fumi un'altra dello stesso tipo, si somma
        sigarettaTicks: isCanna ? (p.sigarettaTicks || 0) : (p.sigarettaTicks || 0) + tickCount,
        erbaTicks:      isCanna ? (p.erbaTicks || 0) + tickCount : (p.erbaTicks || 0),
      };
    });
    addLog(isCanna
      ? `Fumi: +${fortBonus} Fortuna per ${fortTurns} tappe. Tra ${tickCount} biglietti: Pollice Verde.`
      : `Fumi: +${fortBonus} Fortuna per ${fortTurns} tappe. Tra ${tickCount} biglietti: unghia Nera.`,
      C.green);
  }, [updatePlayer, addLog]);

  const handleSaveSmoke = useCallback((itemType) => {
    setSmokeChoiceModal(null);
    updatePlayer(p => p.items.length >= MAX_ITEMS ? p : ({...p, items: [...p.items, itemType]}));
    addLog(itemType === "sigarettaErba" ? "Sigaretta con erba: nello zaino." : "Sigaretta: nello zaino.", C.dim);
  }, [updatePlayer, addLog]);

  const handleUseItem = (itemIdx) => {
    const itemId = player.items[itemIdx];
    const item = ITEM_DEFS[itemId];
    if (!item) return;
    let used = false;

    if (NAIL_ITEMS[itemId]) {
      if (player.nails.some(NAIL_ITEMS[itemId].canUse)) openNailPicker(itemId, true);
      else addLog(NAIL_ITEMS[itemId].none, C.dim);
      return;
    }

    switch (itemId) {
      case "sigaretta":
      case "sigarettaErba": {
        setSmokeChoiceModal({ itemType: itemId });
        used = true;
        break;
      }
      case "cappelloSbirro": {
        const nowWorn = !player.cappelloSbirroWorn;
        updatePlayer(p => ({...p, cappelloSbirroWorn: nowWorn}));
        addLog(
          nowWorn
            ? "Cappello Sbirro in testa: ti salva una volta, ma attira guai."
            : "Cappello Sbirro tolto.",
          nowWorn ? C.gold : C.dim
        );
        break;
      }
      case "clipVirale": {
        if (player.clipViraleActive) {
          addLog("La Clip Virale è già attiva.", C.dim);
        } else {
          updatePlayer(p => ({...p, clipViraleActive: true}));
          used = true;
          addLog("Clip Virale: la prossima vincita vale il doppio.", C.gold);
          setStampOverlay({ text:"● REC", color:C.red });
          setTimeout(() => setStampOverlay(null), 1500);
        }
        break;
      }
      case "timbroVincente": {
        if (player.scratchCards.length === 0) {
          addLog("Non hai biglietti da timbrare.", C.dim);
        } else {
          // Rigenerate come vincenti: cambiare solo isWinner/prize lasciava le
          // celle perdenti, e la vista paga solo le combinazioni che si vedono.
          updatePlayer(p => ({
            ...p,
            scratchCards: p.scratchCards.map(c => {
              const won = generateCard(c.id, 0, 0, true);
              const prize = Math.max(won.prize || 10, c.maxPrize || 50);
              return {
                ...won, name: c.name, owned: c.owned, prize,
                ...(won.doppioStake !== undefined && { doppioStake: prize }),
              };
            }),
          }));
          used = true;
          addLog("Timbro: tutti i biglietti in tasca ora vincono.", C.gold);
          setStampOverlay({ text:"VINCENTE", color:C.gold });
          setTimeout(() => setStampOverlay(null), 2500);
        }
        break;
      }
      case "manoProtesica": {
        // Tutte le vive almeno Sane (Kawaii/Piede/Pollice Verde restano)
        updatePlayer(p => ({...p, nails: healAliveNails(p.nails)}));
        used = true;
        addLog("Mano Protesica: tutte le unghie vive sono Sane.", C.green);
        break;
      }
      case "tesseraVIP": {
        updatePlayer(p => ({...p, hasVIP: true}));
        used = true;
        addLog("Tessera VIP: dal tabaccaio trovi biglietti e oggetti nuovi.", C.gold);
        break;
      }
      // Sprint 5: Giornaletto porno — fortune boost + tracking per Poliziotto
      case "giornalettoPorno": {
        updatePlayer(p => ({
          ...p,
          fortune: (p.fortune || 0) + 3,
          fortuneTurns: Math.max(p.fortuneTurns || 0, 6),
          giornalettoRead: true, // flag persiste fino a prossimo Poliziotto
          giornalettoTicks: 6,
        }));
        used = true;
        const quotes = [
          "Sfogli il giornaletto: +3 Fortuna per 6 tappe.",
          "Pagina centrale pieghevole: +3 Fortuna per 6 tappe.",
          "Le lettere dei lettori sono roba forte: +3 Fortuna per 6 tappe.",
          "Ti nascondi dietro un'edicola: +3 Fortuna per 6 tappe.",
        ];
        addLog(quotes[Math.floor(Math.random() * quotes.length)], C.magenta);
        setStampOverlay({ text:"AMMAZZA", color: C.magenta });
        setTimeout(() => setStampOverlay(null), 1800);
        break;
      }
      default:
        addLog(`${item.name}: ora non serve.`, C.dim);
    }

    if (used) {
      updatePlayer(p => ({...p, items: withoutOneItem(p.items, itemId)}));
    }
  };

  return {
    itemFoundModal, setItemFoundModal,
    nailEquipModal, setNailEquipModal,
    nailEquipCallbackRef,
    nailEquipResult, setNailEquipResult,
    smokeChoiceModal, setSmokeChoiceModal,
    showSmokeEffect,
    showInventoryPanel, setShowInventoryPanel,
    stampOverlay,
    showItemFound,
    handleCardItemFound,
    handleSmoke,
    handleSaveSmoke,
    handleUseItem,
  };
}
