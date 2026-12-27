import { ReelMark } from "../ReelMark.jsx";
export { ReelMark };
import { useEffect, useRef } from "react";
import { BROKER_LOAN } from "../../utils/shop.js";
import { fmtMoney } from "../../utils/money.js";
import { Asset } from "../Asset.jsx";

import { KBtn, KWindow } from "../kit/Kit.jsx";

export function SlotMachine({ reels, cost, open }) {
  return <button type="button" className="sd-slot" data-audio="coin" aria-haspopup="dialog" aria-label="Apri la slot" onClick={open}>
    <span className="sd-reels" aria-hidden="true">{reels.map((symbol,i)=>
      <span className="sd-reel" key={i}><ReelMark symbol={symbol}/></span>)}</span>
    <span className="sd-result"><b>Slot</b>€{cost} a giro</span>
    <span className="sd-open">Apri ▶</span>
  </button>;
}

export function ShopService({ broker, money, close }) {
  const due = broker.debt || BROKER_LOAN.due;
  const trigger = useRef(document.activeElement);
  const closeRef = useRef(null);
  useEffect(()=>{
    const modal = closeRef.current.closest('[role="dialog"]');
    closeRef.current.focus({preventScroll:true});
    const trap = e => {
      if(e.key !== "Tab") return;
      const all = modal.querySelectorAll("button:enabled");
      const first=all[0], last=all[all.length-1];
      if (e.shiftKey && document.activeElement===first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement===last) { e.preventDefault(); first.focus(); }
    };
    modal.addEventListener("keydown",trap);
    return ()=>{modal.removeEventListener("keydown",trap); trigger.current?.focus({preventScroll:true});};
  },[]);
  return <KWindow width={520} title="Il Broker" label={"Saldo €" + fmtMoney(money)} onClose={close}
    headRight={<button ref={closeRef} type="button" className="k-btn is-small is-plain" onClick={close}>Chiudi</button>}>
      <section className="sd-loan">
        <div className="k-paper"><Asset id="spr-boss" size={88}/>
          <p>{broker.debt ? "«Ci vediamo dal prossimo boss. Porta i soldi.»" : "«Cinquanta adesso. Quando affronti il prossimo boss mi ridai ottanta.»"}</p>
        </div>
        <div className="sd-terms">
          <span>{broker.debt ? "Hai ricevuto" : "Ricevi subito"}<strong>{BROKER_LOAN.advance} €</strong></span>
          <span>Al prossimo boss<strong>{due} €</strong></span>
        </div>
        <p>Paghi quando entri nel duello. Se il boss ti manda via, il debito resta.</p>
        {broker.offer && <KBtn onClick={()=>{broker.onAccept(); close();}}>Prendi {BROKER_LOAN.advance} € in prestito</KBtn>}
      </section>
  </KWindow>;
}
