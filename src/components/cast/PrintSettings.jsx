import {useState} from "react";
import {CastPortrait} from "./CastPortrait.jsx";
import {prints,currentPrint,changePrint} from "./print.js";
import {KBtn,KWindow} from "../kit/Kit.jsx";

const people={vecchio:"Nonno Carmelo",ladro:"Ladro di dita",tabaccaio:"Tabaccaio",drago:"Drago d’Oro"};
export function PrintSettings({onClose,onResetPage}){
  const [who,show]=useState("vecchio");
  const [selected,select]=useState(currentPrint);
  return <KWindow label="Impostazioni" title="Ritratti" width={886} z={99001} onClose={onClose}
    headRight={<nav className="print-names" aria-label="Anteprima personaggio">
      {Object.entries(people).map(([id,name])=><button type="button" key={id} aria-pressed={who===id} onClick={()=>show(id)}>{name}</button>)}
    </nav>}
    footer={<><button type="button" className="print-reset" onClick={onResetPage}>Gestisci progressi</button>
      <KBtn onClick={onClose}>Chiudi</KBtn></>}>
    <div className="print-choices">{Object.entries(prints).map(([id,name])=>
      <button type="button" key={id} aria-pressed={selected===id} onClick={()=>{select(id);changePrint(id)}}>
        <CastPortrait id={who} mode={id} size={250}/><span>{name}{selected===id?" ✓":""}</span>
      </button>)}</div>
  </KWindow>;
}
