import { pouchCapacity } from "../../utils/tokens.js";
import { useState } from "react";
import { canSwapToken, canDiscard } from "../../utils/tokens.js";
import { KBtn } from "../kit/Kit.jsx";
import { TokenBench } from "./TokenBench.jsx";

// ─── PANNELLO PEDINA — si apre cliccando la pedina sulla mappa ────
// Scheda della pedina in uso e custodia. Il cambio è consentito solo sulla
// mappa prima di scegliere la tappa (canSwapToken).
// powers: poteri attivi della pedina (Telefono, Dado), da scratchlite.
export function TokenPanel({ tokens, onEquip, onDiscard, onClose, powers = null, onDado, dadoPicking = false }) {
  const [confirm, setConfirm] = useState(null);
  const swappable = canSwapToken(tokens);
  const [chosen,select]=useState(null);
  const selected=tokens.pouch.includes(chosen)?chosen:tokens.equipped;
  const active=selected===tokens.equipped;
  const discardBtn = (id) => (
    <KBtn size="small" kind="plain" disabled={!canDiscard(tokens, id)} onClick={() => setConfirm(confirm === id ? null : id)}>{confirm === id ? "Tienila" : "Butta"}</KBtn>
  );
  const confirmRow = (id) => confirm === id && (
    <div className="k-row" style={{ justifyContent: "flex-end", color: "#ffb39e" }}>
      Se la butti è persa.
      <KBtn size="small" kind="red" onClick={() => { onDiscard(id); setConfirm(null); }}>Butta davvero</KBtn>
    </div>
  );

  return (
    <div role="dialog" aria-label="Pedina in uso" className="k-window k-pop" style={{ position: "absolute", left: 16, bottom: 16, zIndex: 20, "--w": "760px", width: "min(760px, calc(100% - 32px))", maxHeight: "calc(100% - 32px)", fontFamily: "'Tiny5', monospace" }}>
      <header>
        <h2 className="k-title" style={{ fontSize: 28, flex: 1 }}>Portapedine</h2>
        <span style={{ fontSize: 18 }}>{tokens.pouch.length}/{Math.max(tokens.pouch.length,pouchCapacity(tokens))}</span>
        <KBtn size="small" kind="plain" onClick={onClose} aria-label="Chiudi">✕</KBtn>
      </header>
      <div className="k-body" style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 17, lineHeight: 1.25 }}>
        <TokenBench ids={tokens.pouch} selected={selected} onSelect={id=>{select(id);setConfirm(null)}} label={id=>id===tokens.equipped?"In uso":"Riserva"}>
        {tokens.pouch.length>1&&<div className="k-row">{discardBtn(selected)}
          {!active&&<KBtn size="small" disabled={!swappable} onClick={()=>onEquip(selected)}>Usa questa</KBtn>}</div>}
        {confirmRow(selected)}
        </TokenBench>
        {active&&powers?.telefono && (
          <div className="k-spread"><span>Chiamate rimaste · {powers.telefono.left}</span>
            <KBtn size="small" disabled={!swappable || powers.telefono.left <= 0} onClick={powers.telefono.onUse}>Chiama, €1</KBtn></div>
        )}
        {active&&powers?.dado && (
          <div className="k-spread"><span>Lanci rimasti · {powers.dado.left}{powers.dado.left > 0 && !powers.dado.targets.length ? ". Da qui non ci sono strade." : ""}</span>
            <KBtn size="small" disabled={!swappable || powers.dado.left <= 0 || !powers.dado.targets.length} onClick={onDado}>{dadoPicking ? "Annulla" : "Lancia"}</KBtn></div>
        )}
        {!swappable && <div style={{ color: "#ffb39e" }}>{tokens.snapshot ? "Potrai cambiarla quando torni sulla mappa." : "Questa pedina non si stacca ancora."}</div>}
      </div>
    </div>
  );
}
