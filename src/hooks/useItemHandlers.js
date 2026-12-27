import { applySmoke, readMagazine, smokePreview } from "../utils/fortune.js";
import { useState, useRef, useCallback, useEffect } from "react";
import { C, MAX_ITEMS } from "../data/theme.js";
import { NAIL_ORDER, NAIL_INFO } from "../data/nails.js";
import { ITEM_DEFS, GRATTATORE_DEFS, makeGrattatore } from "../data/items.js";
import { healNail, healAliveNails } from "../utils/nail.js";
import { canStamp, stampTicket } from "../utils/winningStamp.js";

const stateLabel = (state) => NAIL_INFO[state]?.label || state;
const HEAL_ONE_STEP = { marcia: "sanguinante", sanguinante: "graffiata", graffiata: "sana" };

// ─── OGGETTI DA APPLICARE A UN'UNGHIA ────────────────────────
// Stessa logica dallo zaino e dal grattino. Prima un Cerotto o un Siero trovati
// in un grattino e applicati subito finivano in equipItemOnNail, che conosceva
// solo la Crema: l'oggetto spariva senza curare nulla (e si portava via la
// copia uguale nello zaino, se c'era).
export const NAIL_ITEMS = {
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
    modalDesc: "Tre grattate protette. Scegli un’unghia naturale.",
    none: "Serve un’unghia naturale viva senza smalto.",
    canUse: n => n.state !== "morta" && !n.implant && !(n.smalto > 0),
    apply: n => ({...n, smalto:3}),
    result: (i,before,after) => stateLabel(after.state)+" · 3 grattate protette.",
    log: i => [`Smalto sul dito ${i+1} · 3 grattate protette.`, C.pink],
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

// Same rules in the bag, the map shortcuts and the action handler.
export function itemAction(player,id) {
  const nail=NAIL_ITEMS[id];
  if(nail)return player.nails.some(nail.canUse)?{label:"Scegli il dito"}:{reason:nail.none};
  switch(id){
    case "cappelloSbirro":return player.cappelloSbirroWorn
      ?{active:true,label:"Togli",note:"Indossato · 1 utilizzo"}
      :{label:"Indossa",note:"Nello zaino"};
    case "timbroVincente":{
      const cards=player.scratchCards.filter(canStamp);
      if(!cards.length)return {reason:player.scratchCards.some(c=>c.stamped)
        ?"Nessun altro biglietto da timbrare."
        :"Serve un biglietto a simboli in tasca. Prova con Il Poveraccio."};
      return {label:"Timbra "+cards.length+(cards.length===1?" biglietto":" biglietti"),
        note:[...new Set(cards.map(c=>c.name))].join(" · ")};
    }
    case "clipVirale":return player.clipViraleActive?{reason:"Clip già attiva. La prossima vincita vale il doppio."}:{label:"Attiva ×2"};
    case "manoProtesica":return player.nails.some(n=>n.state==="morta"||n.scratchCount||healNail(n.state,"sana")!==n.state)
      ?{label:"Cura la mano"}:{reason:"Mano già in forma. Nessun dito da curare."};
    case "tesseraVIP":return player.hasVIP?{reason:"Sei già socio VIP."}:{label:"Attiva VIP"};
    case "giornalettoPorno":return {label:"Sfoglia"};
    case "erba":return {label:"Apri il quaderno"};
    case "sigaretta":case "sigarettaErba":return {label:"Usa"};
    default:return {reason:"Oggetto non disponibile."};
  }
}

export function useItemHandlers({ player, updatePlayer, addLog, showToast }) {
  const [itemFoundModal, setItemFoundModal] = useState(null);
  const [nailEquipModal, setNailEquipModal] = useState(null);
  const nailEquipCallbackRef = useRef(null);
  const [nailEquipResult, setNailEquipResult] = useState(null);
  const [smokeChoiceModal, setSmokeChoiceModal] = useState(null);
  const [showSmokeEffect, setShowSmokeEffect] = useState(null);
  useEffect(()=>{
    if(!showSmokeEffect)return;
    const timer=setTimeout(()=>setShowSmokeEffect(null),showSmokeEffect.overlap?6800:2400);
    return ()=>clearTimeout(timer);
  },[showSmokeEffect]);
  const [showInventoryPanel, setShowInventoryPanel] = useState(false);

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
          if(!nails[nailIdx] || !def.canUse(nails[nailIdx]))return p;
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
    const view=smokePreview(player,itemType);
    const {weed, fifth, ticks, bonus, count} = view;
    setSmokeChoiceModal(null);
    setShowSmokeEffect(view);
    updatePlayer(p => {
      const source=smokeChoiceModal?.fromBag?{...p,items:withoutOneItem(p.items,itemType)}:p;
      const next = applySmoke(source, itemType);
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
  }, [player, updatePlayer, addLog, smokeChoiceModal]);

  const handleSaveSmoke = useCallback((itemType) => {
    setSmokeChoiceModal(null);
    updatePlayer(p => p.items.length >= MAX_ITEMS ? p : ({...p, items: [...p.items, itemType]}));
    addLog(itemType === "sigarettaErba" ? "Canna: nello zaino." : "Sigaretta: nello zaino.", C.dim);
  }, [updatePlayer, addLog]);

  const handleUseItem = (itemIdx) => {
    const itemId = player.items[itemIdx];
    const item = ITEM_DEFS[itemId];
    if (!item) return;
    const {reason}=itemAction(player,itemId);
    const feedback=text=>showToast({title:item.name,text,assetId:"item-"+itemId});
    if(reason){
      addLog(reason,C.dim);
      feedback(reason);
      return false;
    }
    let used = false;

    if (NAIL_ITEMS[itemId]) {
      openNailPicker(itemId, true);
      return;
    }

    switch (itemId) {
      case "sigaretta":
      case "sigarettaErba": {
        setSmokeChoiceModal({ itemType: itemId, fromBag:true });
        break;
      }
      case "cappelloSbirro": {
        const nowWorn = !player.cappelloSbirroWorn;
        updatePlayer(p => ({...p, cappelloSbirroWorn: nowWorn}));
        if(!showInventoryPanel)feedback(nowWorn?"Indossato · Ti copre per un incontro.":"Tolto · È di nuovo nello zaino.");
        addLog(
          nowWorn
            ? "Cappello Sbirro in testa: ti salva una volta, ma attira guai."
            : "Cappello Sbirro tolto.",
          nowWorn ? C.gold : C.dim
        );
        break;
      }
      case "clipVirale": {
        updatePlayer(p => ({...p, clipViraleActive: true}));
        used = true;
        addLog("Clip Virale · La prossima vincita vale il doppio.", C.gold);
        feedback("Attiva · Prossima vincita ×2.");
        break;
      }
      case "timbroVincente": {
        const cards=player.scratchCards.filter(canStamp);
        const prints=new Map(cards.map(c=>[c,stampTicket(c)]));
        updatePlayer(p=>({...p,scratchCards:p.scratchCards.map(c=>prints.get(c)??c),
          items:withoutOneItem(p.items,itemId)}));
        const msg=cards.length===1?"Timbrato · "+cards[0].name:"Timbrati "+cards.length+" biglietti. Cercali nella tasca.";
        addLog(msg,C.gold);
        feedback(msg);
        return;
      }
      case "manoProtesica": {
        updatePlayer(p=>{
          const nails=healAliveNails(p.nails);
          const i=nails.findIndex(n=>n.state==="morta");
          if(i>=0)nails[i]={...nails[i],state:"sana",implant:null,implantUses:0,scratchCount:0,smalto:0,cremaHP:0};
          return {...p,nails};
        });
        used = true;
        feedback(player.nails.some(n=>n.state==="morta")?"Un dito recuperato e mano curata.":"Mano curata.");
        addLog(player.nails.some(n=>n.state==="morta")?"Mano Protesica · un dito recuperato, mano curata.":"Mano Protesica · mano curata.",C.green);
        break;
      }
      case "tesseraVIP": {
        feedback("Tessera attiva · Reparto VIP sbloccato dal tabaccaio.");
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
        feedback("+3 Fortuna per 6 tappe. Occhio alla multa.");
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
    showItemFound,
    handleCardItemFound,
    handleSmoke,
    handleSaveSmoke,
    handleUseItem,
  };
}
