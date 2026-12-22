import { memo } from "react";
import "../kit/kit.css";
import "./shell.css";

// ─── LO SCONTRINO — diario della partita ─────────────────────────
// L'ultima cosa successa sta sul talloncino giallo; sotto tutto il resto,
// dal più recente al più vecchio. Il registro tiene l'intera partita (useLog).
export const ReceiptPaper = memo(function ReceiptPaper({ log }) {
  const latest = log[log.length - 1];
  const history = log.slice(0, -1).reverse();
  return (
    <div aria-label="Scontrino della partita" className="sh-receipt">
      <div>
        <h2>Scontrino</h2>
        <div key={latest?.id} className="sh-last k-pop" aria-live="polite">{latest ? latest.text : "Ancora niente. Gratta qualcosa."}</div>
        <ol>{history.map(e => <li key={e.id} style={{ "--tone": e.color || "#161d38" }}>{e.text}</li>)}</ol>
      </div>
    </div>
  );
});

export const LogColumn = memo(function LogColumn({ log }) {
  return <aside aria-label="Registro della partita" className="sh-log"><ReceiptPaper log={log} /></aside>;
});
