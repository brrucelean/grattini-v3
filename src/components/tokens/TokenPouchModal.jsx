import {fmtMoney} from "../../utils/money.js";
import { useState } from "react";
import { canDiscard } from "../../utils/tokens.js";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import {TOKENS} from "../../data/tokens.js";
import {Pedina} from "../map/Pedina.jsx";
import {Tooltip} from "../Tooltip.jsx";
import { TokenCard } from "./TokenCard.jsx";

// ─── CUSTODIA PIENA — scelta obbligatoria ────────────────────────
// Butti una pedina a scelta e la nuova la usi subito (equip) o la tieni di
// riserva (keep). Altrimenti la lasci lì (refuse).
export function TokenPouchModal({ tokens, newId, pay, canEquip = true, onResolve }) {
  const [discardId, setDiscardId] = useState(null);
  const pick = !!discardId && canDiscard(tokens, discardId);

  return (
    <KWindow title={`Hai già ${tokens.pouch.length} pedine`} width={1000} z={99996} footer={<>
      <KBtn kind="dark" onClick={() => onResolve({ choice: "refuse" })}>Lascia la nuova</KBtn>
      <KBtn kind="plain" disabled={!pick} onClick={() => onResolve({ choice: "keep", discardId })}>Tienila di riserva</KBtn>
      <KBtn disabled={!pick || !canEquip} onClick={() => onResolve({ choice: "equip", discardId })}>Usala subito</KBtn>
    </>}>
      <TokenCard id={newId} badge="Nuova" />
      <p style={{ margin: "22px 0 16px", fontSize: 19 }}>
        {pay?.tickets ? "Cedi i "+pay.tickets+" biglietti meno cari solo se confermi. " : pay?.money ? "Paghi €"+fmtMoney(pay.money)+" solo se confermi. " : ""}
        Scegli quale buttare per farle posto.{!canEquip && " Potrai metterla in uso quando torni sulla mappa."}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,minmax(0,1fr))", gap: 9 }}>
        {tokens.pouch.map(id => {
          const selected = discardId === id, allowed = canDiscard(tokens, id);
          const t=TOKENS[id];
          return (
            <Tooltip key={id} title={t.name} text={[t.pro,t.contro,t.quando].filter(Boolean).join("\n")}>
            <button type="button" disabled={!allowed} onClick={() => setDiscardId(selected ? null : id)} aria-pressed={selected}
              style={{display:"grid",justifyItems:"center",alignContent:"center",gap:3,width:"100%",height:93,padding:4,border:0, background:selected?"#941e1c":"#142654", font:"16px/1 Tiny5",color:"#ecf2ff",boxShadow:selected?"inset 0 0 0 3px #ffbbdc":"inset 0 0 0 2px #5266ac", opacity:allowed?1:.6}}>
              <Pedina id={id} size={38}/>{t.name}
              <small>{selected?"Da buttare":id===tokens.equipped?"In uso":!allowed?"Fissa":""}</small>
            </button></Tooltip>
          );
        })}
      </div>
    </KWindow>
  );
}
