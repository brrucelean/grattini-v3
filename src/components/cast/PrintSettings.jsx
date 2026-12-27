import {useState} from "react";
import {CastPortrait} from "./CastPortrait.jsx";
import {prints,currentPrint,changePrint} from "./print.js";
import {KBtn,KWindow} from "../kit/Kit.jsx";
import {stocks,currentStock,changeStock} from "./film.js";
import {Asset} from "../Asset.jsx";

const people={
 vecchio:"Carmelo",ladro:"Ladro",tabaccaio:"Tabaccaio",anziana:"Anziana",mendicante:"Mendicante",bambino:"Collezionista",
 spacciatore:"Spacciatore",poliziotto:"Poliziotto",locanda:"Locandiera",sacerdote:"Sacerdote",evento:"Sconosciuto",streamer:"Streamer",
 chirurgo:"Chirurga",macellaio:"Macellaio",guantaio:"Guantaia",pedinaro:"Pedinaro",maestroTe:"Maestro del tè",stregone:"Stregone",
 miniboss:"Campionessa",boss:"Broker",romanaccio:"Romanaccio",napoletano:"Napoletano",drago:"Drago d’oro"
};
export function PrintSettings({onClose,onResetPage}){
  const [stock,develop]=useState(currentStock);
  const [who,show]=useState("vecchio");
  const [selected,select]=useState(currentPrint);
  const [gallery,open]=useState(!onResetPage);
  return <KWindow label="Impostazioni" title={gallery?"Il cast":people[who]} width={940} z={99001} onClose={onClose}
    headRight={<nav className="print-names" aria-label="Anteprima personaggio">
      <button type="button" onClick={()=>open(!gallery)}>{gallery?"Ritratti":"Tutto il cast"}</button>
    </nav>}
    footer={<>{onResetPage&&<button type="button" className="print-reset" onClick={onResetPage}>Gestisci progressi</button>}
      <KBtn onClick={onClose}>Chiudi</KBtn></>}>
    {gallery?<div className="cast-index">
      {Object.entries(people).map(([id,name])=>
        <button type="button" key={id} onClick={()=>{show(id);open(false)}}>
          <Asset id={"spr-"+id} size="100%" pixel={false}/><span>{name}</span>
        </button>)}
      <small>Scegli un volto per confrontare gli stili.</small>
    </div>:<div className="print-choices">{Object.entries(prints).map(([id,name])=>
      <button type="button" key={id} aria-pressed={selected===id} onClick={()=>{select(id);changePrint(id)}}>
        <CastPortrait id={who} mode={id} size={250}/><span>{name}{selected===id?" ✓":""}</span>
      </button>)}</div>}
    <nav className="print-names film-select" aria-label="Pellicola">
      <span>Pellicola</span>
      {Object.entries(stocks).map(([id,name])=><button type="button" key={id}
        aria-pressed={stock===id} onClick={()=>{changeStock(id);develop(id)}}>{name}</button>)}
      <small>{stock==="off"?"Senza grana e aloni":stock==="fine"?"Grana fine · luci calde":"Grana marcata · aloni intensi"}</small>
    </nav>
  </KWindow>;
}
