import { memo } from "react";
import { fmtMoney } from "../../utils/money.js";
import "../kit/kit.css";
import "./shell.css";
import "./receipt.css";

export const ReceiptPaper = memo(function ReceiptPaper({ log, balance, zone, step, onClose }) {
  const full = !!onClose;
  const entries = log.slice().reverse();
  return <div data-tilt="" className={full?"slip-full k-pop":"slip-side"}>
    <section className="slip-card" aria-label="Scontrino della partita">
      <header><h2>Scontrino</h2>{full && <button autoFocus onClick={onClose}>Chiudi ×</button>}</header>
      {full && <>
        <div className="slip-print" aria-hidden="true"/>
        <div className="slip-meta"><span>Zona {zone}　·　Tappa {step}</span><strong>Saldo　€{balance>=10000 ? balance.toLocaleString("it-IT",{maximumFractionDigits:2}) : fmtMoney(balance)}</strong></div>
      </>}
      <ol tabIndex={0} aria-label="Registro dal più recente">
        {entries.length ? entries.map((e,i)=><li key={e.id}>
          {full && <small>{String(entries.length-i).padStart(2,"0")}</small>}
          <span aria-live={i===0?"polite":undefined}>{e.text}</span></li>) : <li>Ancora niente. Gratta qualcosa.</li>}
      </ol>
      {full && <footer><span>GRATTINI</span><i/>✦</footer>}
    </section>
  </div>;
});

export const LogColumn = memo(function LogColumn({ log }) {
  return <aside aria-label="Registro della partita" className="sh-log"><ReceiptPaper log={log} /></aside>;
});
