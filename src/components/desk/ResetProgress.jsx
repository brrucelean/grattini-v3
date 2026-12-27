import {PrintSettings} from "../cast/PrintSettings.jsx";
import { useState } from "react";
import { KBtn, KWindow } from "../kit/Kit.jsx";

// ─── IMPOSTAZIONI → AZZERA PROGRESSI ─────────────────────────────
// Scegli cosa azzerare e conferma due
// volte: non si torna indietro. Tocca solo la metaprogressione salvata.

const PARTS = [
  { key: "trophies", label: "Trofei", note: "tutti i trofei sbloccati" },
  { key: "relics", label: "Reliquie", note: "quelle scoperte e quelle attive" },
  { key: "recipes", label: "Quaderno", note: "le ricette e gli abbinamenti scoperti" },
  { key: "tickets", label: "Banco di prova", note: "biglietti sbloccati" },
  { key: "cedola", label: "Cedola", note: "bonus di partenza" },
  { key: "nextVice", label: "Vizio ereditato", note: "per la prossima partita" },
  { key: "tokens", label: "Pedine", note: "la collezione dei gettoni" },
  { key: "stats", label: "Statistiche", note: "partite, vittorie, soldi e biglietti" },
];

export function ResetProgress({ counts = {}, onReset, onClose }) {
  const [manage,goManage]=useState(false);
  const [sel, setSel] = useState({});
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(null);
  const chosen = PARTS.filter(p => sel[p.key]);
  const toggle = (k) => { setSel(s => ({ ...s, [k]: !s[k] })); setConfirm(false); setDone(null); };

  if(!manage)return <PrintSettings onClose={onClose} onResetPage={()=>goManage(true)}/>;
  return (
    <KWindow label="Impostazioni" title="Azzera i progressi" width={960} z={99001} onClose={onClose}
      footer={<>
        <KBtn kind="plain" onClick={onClose}>Chiudi</KBtn>
        {!confirm
          ? <KBtn disabled={!chosen.length} onClick={() => setConfirm(true)}>Azzera</KBtn>
          : <KBtn kind="red" onClick={() => {
              onReset(Object.fromEntries(chosen.map(p => [p.key, true])));
              setDone(chosen.length===PARTS.length?"Tutti i progressi azzerati.":"Selezione azzerata.");
              setSel({}); setConfirm(false);
            }}>{chosen.length===PARTS.length?"Conferma azzeramento":"Cancella selezione"}</KBtn>}
      </>}>
      <div className="k-spread" style={{marginBottom:15,fontSize:19}}>
        <span>{confirm?"I progressi selezionati verranno cancellati definitivamente.":"Scegli cosa azzerare su questo dispositivo."}</span>
        <KBtn size="small" kind="dark" onClick={()=>{
          setSel(chosen.length===PARTS.length?{}:Object.fromEntries(PARTS.map(p=>[p.key,true])));
          setConfirm(false);setDone(null);
        }}>{chosen.length===PARTS.length?"Deseleziona tutto":"Seleziona tutto"}</KBtn>
      </div>
      <div className="k-choices is-many">
        {PARTS.map(p => {
          const on = !!sel[p.key];
          return (
            <button key={p.key} type="button" className="k-choice" role="checkbox" aria-checked={on} onClick={() => toggle(p.key)}>
              <span className="n" style={on ? { background: "#803d9a", color: "#fff9db" } : undefined}>{on ? "✕" : ""}</span>
              <span className="t">{p.label}<small style={{ color: "#5a5340" }}>{p.note}</small></span>
              <span className="c">{counts[p.key] ?? ""}</span>
            </button>
          );
        })}
      </div>
      {done && <p role="status" style={{ margin: "18px 0 0", fontSize: 18, color: "#becfff" }}>{done}</p>}
    </KWindow>
  );
}
