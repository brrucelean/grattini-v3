import { useEffect, useRef } from "react";
import { fmtMoney } from "../../utils/money.js";
import { Asset } from "../Asset.jsx";
import { KBtn, KWindow } from "../kit/Kit.jsx";

// Timbri a 16 punti. I rulli mantengono i simboli e le estrazioni di ShopView.
const marks = {
  "7️⃣": <path fill="#d33520" d="M2 2H14V6H13V8H11V10H10V14H5V11H6V9H8V7H10V5H5V7H2Z"/>,
  "🍋": <><path fill="#538140" d="M8 4V1H12V2H14V4Z"/><path fill="#e69a10" d="M1 10H3V7H5V5H8V4H13V6H15V8H13V11H11V13H8V14H3V13H1Z"/><path fill="#ffda38" d="M3 9H5V6H8V5H13V8H12V10H9V12H3Z"/><path fill="#fffbd7" d="M5 8H7V7H9V8H7V10H5Z"/></>,
  "🍒": <><path fill="#277049" d="M4 10V6H6V4H8V2H14V5H11V9H9V5H8V6H6V10Z"/><path fill="#a71b32" d="M1 10H2V9H6V10H7V14H6V15H2V14H1ZM9 9H10V8H14V9H15V13H14V14H10V13H9Z"/><path fill="#ff4832" d="M1 10H6V13H1ZM9 9H14V12H9Z"/><path fill="#fff" d="M2 10H4V11H2ZM10 9H12V10H10Z"/></>,
  "💎": <><path fill="#215cab" d="M1 6L4 2H12L15 6L8 15Z"/><path fill="#41cdd2" d="M1 6L4 2H12L15 6H11L8 14L5 6Z"/><path fill="#dcffff" d="M5 6L8 2L11 6Z"/></>,
  "🔔": <><path fill="#ba6317" d="M2 11H3V9H4V5H5V4H7V2H9V4H11V5H12V9H13V11H14V13H2ZM7 13H9V15H7Z"/><path fill="#ffc638" d="M3 11H5V5H10V9H11V11Z"/><path fill="#fffaca" d="M6 6H8V8H6Z"/></>,
  "⭐": <path fill="#ffd137" stroke="#ba6317" strokeLinejoin="miter" d="M8 1L10 6H15L11 9L13 14L8 11L3 14L5 9L1 6H6Z"/>,
};

function SlotMachine({ reels, spinning, result, cost, prizes, canPay, onSpin }) {
  const win = !spinning && result && result.type !== "lose";
  return (
    <section className={"sd-slot" + (spinning ? " is-spinning" : "")}>
      <div className="sd-reels" aria-hidden="true">
        {reels.map((symbol,i)=><div key={i} className={"sd-reel" + (win && reels.filter(s=>s===symbol).length>1 ? " is-win" : "")}>
          <svg viewBox="0 0 16 16" shapeRendering="crispEdges">{marks[symbol] || marks["7️⃣"]}</svg>
        </div>)}
      </div>
      <p className="sd-say" aria-live="polite">{spinning ? "Gira, gira, gira…" : result?.text || "Vinci con due o tre simboli uguali."}</p>
      <div className="sd-pays"><span>Coppia €{prizes.small}</span><span>Tris €{prizes.jackpot}</span><span>777 €{prizes.superjackpot}</span></div>
      <KBtn onClick={onSpin} disabled={spinning || !canPay}>{canPay ? `Tira la leva · €${cost}` : `Ti servono €${cost}`}</KBtn>
    </section>
  );
}

export function ShopService({ service, slot, broker, money, close }) {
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
  const isSlot = service==="slot";
  return <KWindow width={520} title={isSlot ? "Slot" : "Il Broker"} label={"Saldo €" + fmtMoney(money)} onClose={close}
    headRight={<button ref={closeRef} type="button" className="k-btn is-small is-plain" onClick={close}>Chiudi</button>}>
    {isSlot ? <SlotMachine {...slot}/> :
      <section className="sd-loan">
        <div className="k-paper"><Asset id="spr-boss" size={88}/>
          <p>{broker.debt ? `Devi ancora €${broker.debt} al Broker.` : "«Ti do €50 adesso. Quando arrivi dal prossimo boss, me ne ridai 80.»"}</p>
        </div>
        <p>Se al prossimo boss non hai €{broker.debt || 80}, perdi tutti i soldi e un’unghia.</p>
        {broker.offer && <KBtn onClick={()=>{broker.onAccept(); close();}}>Prendi €50 in prestito</KBtn>}
      </section>}
  </KWindow>;
}
