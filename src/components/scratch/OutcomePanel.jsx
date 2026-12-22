import { KBtn } from "../kit/Kit.jsx";
import "./table.css";

// ─── ESITO — un tagliando solo per grattini e minigiochi ─────────

export function NoWinPanel({ reason, onOk, okLabel = "Avanti" }) {
  return (
    <div role="status" className="k-paper st-result is-lost">
      <div>
        <div className="amount">Non hai vinto</div>
        <div className="why" style={{ marginTop: 6 }}>{reason}</div>
      </div>
      <KBtn onClick={onOk}>{okLabel}</KBtn>
    </div>
  );
}

export function WinPanel({ amountLabel, detail, onOk, okLabel, aside = null, cancelled = false }) {
  return (
    <div role="status" className={`k-paper st-result ${cancelled ? "is-lost" : "is-won"}`}>
      <div>
        <span className="k-stamp" style={{ "--tone": cancelled ? "#161d38" : "#12634e" }}>{cancelled ? "Annullato" : "Hai vinto"}</span>
        <div className="amount" style={{ marginTop: 8 }}>{amountLabel}</div>
        {detail && <div className="why" style={{ marginTop: 6 }}>{detail}</div>}
      </div>
      <div style={{ display: "grid", gap: 12, justifyItems: "center" }}>
        <KBtn onClick={onOk}>{okLabel}</KBtn>
        {aside && <span style={{ fontSize: 16 }}>{aside}</span>}
      </div>
    </div>
  );
}
