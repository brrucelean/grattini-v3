import { useLayoutEffect, useRef, useState } from "react";
import { canSwapToken, canDiscard, pouchCapacity, liraChance } from "../../utils/tokens.js";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import { TokenBench } from "./TokenBench.jsx";

// Una sola valigetta sopra l'intero tavolo, sia dalla pedina sia dalla custodia.
export function TokenPanel({ tokens, chosen, onSelect, onEquip, onDiscard, onClose, powers, onDado, dadoPicking }) {
  const [confirm, setConfirm] = useState(false);
  const panel = useRef(null);
  const swappable = canSwapToken(tokens);
  const selected = tokens.pouch.includes(chosen) ? chosen : tokens.equipped;
  const active = selected === tokens.equipped;
  const count = tokens.pouch.length;
  useLayoutEffect(() => {
    const trigger = document.activeElement;
    const dialog = panel.current.closest('[role="dialog"]');
    dialog.querySelector("header button").focus({preventScroll:true});
    function tab(e) {
      if(e.key!=="Tab") return;
      const buttons = dialog.querySelectorAll('button:enabled,[tabindex="0"]');
      const first=buttons[0],last=buttons[buttons.length-1];
      if(!dialog.contains(e.target) || e.target===(e.shiftKey?first:last)){
        e.preventDefault();
        (e.shiftKey?last:first).focus();
      }
    }
    document.addEventListener("keydown",tab);
    return () => {document.removeEventListener("keydown",tab);trigger?.focus({preventScroll:true})};
  },[]);
  return <KWindow title="Portapedine" width={1080} onClose={onClose}
    headRight={<><span className="k-label">{count}/{Math.max(count,pouchCapacity(tokens))}</span>
      <KBtn size="small" kind="plain" onClick={onClose}>Chiudi ×</KBtn></>}>
    <div className="pouch-desk" ref={panel}>
      <TokenBench ids={tokens.pouch} selected={selected} onSelect={id=>{onSelect(id);setConfirm(false)}} label={id=>id===tokens.equipped?"In uso":"Riserva"}>
        {selected==="pellicola" && <div>Rullino · {tokens.counters.portraits?.length||0}/3 · {tokens.counters.portraits?.join(" · ") || "Nessun ritratto"}</div>}
        {selected==="lira99" && <div>Prossimo tabaccaio · {Math.round(liraChance(tokens)*100)}% di accettazione</div>}
        {selected==="debito" && <div>{tokens.counters.debitoPaid?"Anticipo già riscosso":"Anticipo disponibile · €30"}</div>}
        {!swappable && <div>{tokens.snapshot ? "Potrai cambiarla quando torni sulla mappa." : "Questa pedina non si stacca ancora."}</div>}
        {confirm ? <div>
          <p>Se la butti è persa.</p>
          <div className="k-row">
            <KBtn kind="plain" size="small" onClick={()=>setConfirm(false)}>Tienila</KBtn>
            <KBtn kind="red" size="small" onClick={()=>{onDiscard(selected);setConfirm(false);onClose()}}>Butta davvero</KBtn>
          </div>
        </div> : <>
          {active && powers?.telefono && <div className="k-spread">Chiamate rimaste · {powers.telefono.left}
            <KBtn size="small" disabled={!swappable || powers.telefono.left<=0} onClick={powers.telefono.onUse}>Chiama, €1</KBtn></div>}
          {active && powers?.dado && <div className="k-spread">Lanci rimasti · {powers.dado.left}{powers.dado.left>0 && !powers.dado.targets.length && ". Nessuna strada da qui."}
            <KBtn size="small" disabled={!swappable || powers.dado.left<=0 || !powers.dado.targets.length} onClick={onDado}>{dadoPicking?"Annulla":"Lancia"}</KBtn></div>}
          {count>1 && <div className="pouch-actions">
            <KBtn size="small" kind="plain" disabled={!canDiscard(tokens,selected)} onClick={()=>setConfirm(true)}>Butta</KBtn>
            {active ? <KBtn onClick={onClose}>Torna alla mappa</KBtn> :
              <KBtn disabled={!swappable} onClick={()=>{onEquip(selected);onClose()}}>Usa questa</KBtn>}
          </div>}
        </>}
      </TokenBench>
    </div>
  </KWindow>;
}
