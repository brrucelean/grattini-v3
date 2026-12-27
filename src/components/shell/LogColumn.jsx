import { memo, useState } from "react";
import { fmtMoney } from "../../utils/money.js";
import { receiptKind,receiptLabels } from "../../utils/receipt.js";
import "../kit/kit.css";
import "./shell.css";
import "./receipt.css";

const marks={
  win:"M3 8h14v10H3z M6 8V5h8v3 M10 10v6 M7 13h6",
  spend:"M2 5h16v11H2z M7 10.5h6",
  attack:"M4 16 16 4m-9 7 6-9h5v5l-9 6m-5-4 7 7M2 15l3 3",
  defend:"M10 2 3 5v5q1 5 7 8 6-3 7-8V5z M7 10l2 2 4-5",
  bonus:"M10 2 12 7 18 8 13.5 12 15 18 10 15 5 18 6.5 12 2 8 8 7Z",
  lose:"M4 4l12 12M4 16 16 4",
  offer:"M3 6h14v9H3z M6 9h8 M6 12h3",
  note:"M4 5h12M4 10h12M4 15h8"
};
const views=[["Tutto"],["Soldi","win","spend"],["Duelli","attack","defend"],["Bonus","bonus"]];
export const ReceiptPaper = memo(function ReceiptPaper({ log, balance, zone, step, onClose, emptyText = 'Nessun movimento.' }) {
  const full=!!onClose;
  const [view,setView]=useState(0);
  const entries=log.slice().reverse().map(e=>({...e,type:receiptKind(e)})).filter(e=>!view||views[view].includes(e.type));
  return <div className={full?"slip-full k-pop":"slip-side"}>
    <section className="slip-card" aria-label="Scontrino della partita">
      <header><h2>Scontrino</h2>{full && <button autoFocus onClick={onClose}>Chiudi ×</button>}</header>
      {full && <>
        <div className="slip-meta"><span>Zona {zone}　·　Tappa {step}</span><strong>Saldo　€{balance>=10000 ? balance.toLocaleString("it-IT",{maximumFractionDigits:2}) : fmtMoney(balance)}</strong></div>
        <nav aria-label="Filtra lo scontrino">{views.map(([name],i)=><button key={name} onClick={()=>setView(i)} aria-pressed={i===view}>{name}</button>)}</nav>
      </>}
      <ol key={view} tabIndex={0} aria-label="Registro dal più recente">
        {entries.length ? entries.map((e,i)=><li data-type={e.type} key={e.id}>
          <small title={receiptLabels[e.type]}><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={marks[e.type]}/></svg>
            {full&&receiptLabels[e.type]}</small>
          <span aria-live={i===0?"polite":undefined}>{e.text}</span></li>) : <li>{view?"Nessuna voce in questa categoria.":emptyText}</li>}
      </ol>
      {full && <footer><span>GRATTINI</span><i/>N° {String(log.length).padStart(3,"0")}</footer>}
    </section>
  </div>;
});

export const LogColumn = memo(function LogColumn({ log }) {
  return <aside aria-label="Registro della partita" className="sh-log"><ReceiptPaper log={log} /></aside>;
});
