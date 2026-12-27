import { useState } from "react";
import { canDiscard } from "../../utils/tokens.js";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import { TokenCard } from "./TokenCard.jsx";

// ─── CUSTODIA PIENA — scelta obbligatoria ────────────────────────
// Butti una pedina a scelta e la nuova la usi subito (equip) o la tieni di
// riserva (keep). Altrimenti la lasci lì (refuse).
export function TokenPouchModal({ tokens, newId, canEquip = true, onResolve }) {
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
        Scegli quale buttare per farle posto.{!canEquip && " Potrai metterla in uso quando torni sulla mappa."}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 16 }}>
        {tokens.pouch.map(id => {
          const selected = discardId === id, allowed = canDiscard(tokens, id);
          return (
            <button key={id} type="button" disabled={!allowed} onClick={() => setDiscardId(selected ? null : id)} aria-pressed={selected}
              style={{ padding: 0, border: 0, background: "none", font: "inherit", cursor: allowed ? "pointer" : "default", outline: selected ? "4px solid #e83927" : "none", opacity: allowed ? 1 : 0.5 }}>
              <TokenCard id={id} compact badge={selected ? "Da buttare" : id === tokens.equipped ? "In uso" : null} />
            </button>
          );
        })}
      </div>
    </KWindow>
  );
}
