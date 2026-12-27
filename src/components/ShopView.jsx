import {availableCash,breakSeal,sealEnvelope,pawnRelic,recoverRelic} from "../utils/counter.js";
import { AudioEngine } from "../audio.js";
import { C } from "../data/theme.js";
import { fmtMoney } from "../utils/money.js";
import { useState } from "react";
import { ticketGuide } from "../data/cards.js";
import { TABACCAIO_LINES } from "../data/art.js";
import { pick } from "../utils/random.js";
import { ShopDesk } from "./shop/ShopDesk.jsx";
import { shopStock } from "./shop/stock.js";
import { useSlot } from "./shop/useSlot.js";

function describeTicket(entry) {
  const { card } = entry;
  const { how, risk } = ticketGuide(card);
  const tooltip = `${how}\nPremio massimo €${card.maxPrize}.${risk ? `\n${risk}` : ""}`;
  return { ...entry, tooltip };
}

export function ShopView({ purchase, player, updatePlayer, addLog, onBuyCard, onBuyItem, onBuyGrattatore, onLeave, onScratch, onScratchCard, onSlotResult, currentRow=0, currentBiome=0, shopVisit=0 }) {
  const [punchline] = useState(() => pick(TABACCAIO_LINES));
  const slot = useSlot(availableCash(player), onSlotResult);
  function operate(type,id){
    const action={
      seal:p=>sealEnvelope(p,currentBiome), open:breakSeal,
      pawn:p=>pawnRelic(p,currentBiome,id), redeem:recoverRelic,
    }[type];
    const next=action(player);
    if(next===player)return "";
    const message={
      seal:"Busta sigillata. Puoi spendere €"+fmtMoney(availableCash(next))+" al banco.",
      open:"Sigillo rotto. Il saldo è di nuovo disponibile.",
      pawn:next.pledge?.relic.name+" in pegno. Ricevi €"+next.pledge?.advance+".",
      redeem:player.pledge?.relic.name+" è di nuovo attiva. Paghi €"+player.pledge?.due+".",
    }[type];
    updatePlayer(action);
    addLog(message,C.gold);
    AudioEngine.paperNote(type==="open"?0:3);
    return message;
  }
  const stock = shopStock(player, currentBiome, currentRow, shopVisit, import.meta.env.VITE_SHOWCASE);

  return (
    <ShopDesk
      {...stock}
      player={player} onCounter={operate}
      currentBiome={currentBiome}
      punchline={punchline}
      cards={stock.cards.map(describeTicket)}
      vipCards={stock.vipCards.map(describeTicket)}
      slot={slot}
      broker={{ offer: !player.brokerLoan && player.money < 30, debt: player.brokerLoan || 0, onAccept: () => onBuyItem("__brokerLoan__") }}
      purchase={purchase} onBuyCard={onBuyCard} onBuyItem={onBuyItem} onBuyGrattatore={onBuyGrattatore}
      onScratch={onScratch} onScratchCard={onScratchCard} onLeave={onLeave}
    />
  );
}
