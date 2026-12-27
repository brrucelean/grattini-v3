import { applySmoke, readMagazine, smokePreview } from "../utils/fortune.js";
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
    modalDesc: "Cura due stati. Un’unghia Nera torna Sana e guadagna una protezione.",
    none: "Nessuna unghia da curare.",
    canUse: n => !!HEAL_ONE_STEP[n.state] || n.state==="unghiaNera",
    apply: n => ({...n, ...(n.state==="unghiaNera"?{cremaHP:(n.cremaHP||0)+1}:{}), state: n.state==="unghiaNera"?"sana":NAIL_ORDER[Math.min(NAIL_ORDER.indexOf(n.state) + 2, NAIL_ORDER.indexOf("sana"))], scratchCount: 0}),
    result: (i, before, after) => before.state==="unghiaNera"?"Da Nera a Sana · +1 protezione.":"Da "+stateLabel(before.state)+" a "+stateLabel(after.state)+".",
    log: i => [`Disinfettante sull'unghia ${i+1}.`, C.green],
  },
  sieroRicrescita: {
    modalDesc: "Un'unghia Morta torna Sana.",
    none: "Non hai unghie morte.",
    canUse: n => n.state === "morta",
    apply: n => ({...n, state: "sana", scratchCount: 0, implant:null, implantUses:0, cremaHP:0, smalto:0}),
    result: i => "È ricresciuta: di nuovo Sana.",
    log: i => [`Siero sull'unghia ${i+1}: è di nuovo Sana.`, C.magenta],
  },
  benda: {
    modalDesc: ITEM_DEFS.benda.desc,
    none:"Non hai unghie vive.",
    canUse:n=>n.state!=="morta",
    apply:n=>({...n,state:HEAL_ONE_STEP[n.state]||(n.state==="unghiaNera"?"sanguinante":n.state),scratchCount:0,cremaHP:(n.cremaHP||0)+4}),
    result:(i,before,after)=>stateLabel(after.state)+" · protezione +4.",
    log:i=>["Benda al gel sul dito "+(i+1)+" · 4 danni assorbibili.",C.green],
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
    result: (i,before,after) => stateLabel(after.state)+" · ignora i prossimi 3 danni.",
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
    const {weed, fifth, ticks, bonus, count} = smokePreview(player, itemType);
    setSmokeChoiceModal(null);
    setShowSmokeEffect(true);
    setTimeout(() => setShowSmokeEffect(false), 2500);
    updatePlayer(p => {
      const next = applySmoke(p, itemType);
      if (!weed) return next;
      // Anche la quinta dose cura l'unghia, ma non dà il bonus Fortuna.
      const nails = p.nails.map((n, i) =>
        i === p.activeNail && n.state !== "morta" ? {...n, state: healNail(n.state, "sana"), scratchCount: 0} : n
      );
      return {...next, nails};
    });
    const effect = fifth ? "Quinta fumata. −5 Fortuna per tutta la partita."
      : `Fumata ${count}. +${bonus} Fortuna per 4 tappe.`;
    addLog(`${effect} Tra ${ticks} biglietti arriva ${weed ? "il Pollice Verde" : "l'unghia Nera"}.`, fifth ? C.red : C.green);
  }, [player, updatePlayer, addLog]);

  const handleSaveSmoke = useCallback((itemType) => {
    setSmokeChoiceModal(null);
    updatePlayer(p => p.items.length >= MAX_ITEMS ? p : ({...p, items: [...p.items, itemType]}));
    addLog(itemType === "sigarettaErba" ? "Canna: nello zaino." : "Sigaretta: nello zaino.", C.dim);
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
        const eligible=c=>c.owned && !c.isContrabbando && !c.bluffCard && !c.isWinner &&
          (c.mechanic==="jolly" || c.mechanic==="match" && c.id!=="fintoMilionario");
        const originals=player.scratchCards.filter(eligible);
        if(!originals.length){
          addLog("Nessuna combinazione da correggere. Timbro conservato.",C.dim);
        }else{
          const prints=new Map(originals.map(c=>[c,{...c,...generateCard(c.id,0,0,true),paid:c.paid,owned:true}]));
          updatePlayer(p=>({...p,scratchCards:p.scratchCards.map(c=>prints.get(c)??c)}));
          used=true;
          addLog("Timbro · ristampati "+prints.size+" biglietti a simboli.",C.gold);
          setStampOverlay({ text:"VINCENTE", color:C.gold });
          setTimeout(() => setStampOverlay(null), 2500);
        }
        break;
      }
      case "manoProtesica": {
        if(!player.nails.some(n=>n.state==="morta"||n.scratchCount||healNail(n.state,"sana")!==n.state)){
          addLog("La mano è già in forma. Protesi conservata.",C.dim);
          break;
        }
        updatePlayer(p=>{
          const nails=healAliveNails(p.nails);
          const i=nails.findIndex(n=>n.state==="morta");
          if(i>=0)nails[i]={...nails[i],state:"sana",implant:null,implantUses:0,scratchCount:0,smalto:0,cremaHP:0};
          return {...p,nails};
        });
        used = true;
        addLog(player.nails.some(n=>n.state==="morta")?"Mano Protesica · un dito recuperato, mano curata.":"Mano Protesica · mano curata.",C.green);
        break;
      }
      case "tesseraVIP": {
        if(player.hasVIP){addLog("Hai già la tessera VIP.",C.dim);break;}
        updatePlayer(p => ({...p, hasVIP: true}));
        used = true;
        addLog("Tessera VIP: dal tabaccaio trovi biglietti e oggetti nuovi.", C.gold);
        break;
      }
      // Sprint 5: Giornaletto porno — fortune boost + tracking per Poliziotto
      case "giornalettoPorno": {
        updatePlayer(readMagazine);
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
