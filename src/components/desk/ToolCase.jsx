import {useState} from "react";
import {GRATTATORE_DEFS,ITEM_DEFS} from "../../data/items.js";
import {Asset} from "../Asset.jsx";
import {KBtn} from "../kit/Kit.jsx";
import {VolumeControl} from "../shell/VolumeControl.jsx";
import {LooseTray} from "../inventory/LooseTray.jsx";
import {ArchiveWindow} from "./ArchiveWindow.jsx";

const serial=i=>String(i+1).padStart(2,"0");
// Catalogo dimostrativo. A differenza delle reliquie questi oggetti
// non hanno un registro di ritrovamento e non vengono dati al giocatore.
const catalogues=[GRATTATORE_DEFS,ITEM_DEFS].map((defs,index)=>
  Object.entries(defs).map(([id,def],i)=>({...def,id,key:id,catalogue:true,audition:index===0,serial:serial(i)})));

export function ToolCase({onClose}) {
  const [drawer,open]=useState(0);
  const entries=catalogues[drawer];
  return <ArchiveWindow label="Campionario" title="La cassetta del tabaccaio" onClose={onClose}
    headRight={<><VolumeControl/><KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn></>}>
    <div className="archive-tabs">
      {["Grattatori","Oggetti"].map((name,i)=><KBtn key={name} size="small" data-audio="card" data-series={i}
        aria-pressed={i===drawer} kind={i===drawer?"":"dark"} onClick={()=>open(i)}>{name} · {catalogues[i].length}</KBtn>)}
    </div>
    <LooseTray key={drawer} archive kind={drawer?"apothecary":"tin"} entries={entries}
      stamp={drawer?"USO ESTERNO":"FERRAMENTA"}
      help={drawer?"Passa sui pezzi per esaminarli. Trascinali per spostarli.":"Sfiora i pezzi per sentirli o usa le frecce. Trascina per sollevarli."}>
      {a=><div className="loose-note k-sheet">
        <small>CATALOGO · N° {a.serial}/{entries.length}</small>
        <div className="inspect97"><Asset key={a.id} id={"item-"+a.id} size={111} emoji={a.emoji}/></div>
        <h3>{a.name}</h3><hr className="k-dash"/><p>{a.desc}</p>
        <small>{a.cost?"LISTINO €"+a.cost:"FUORI LISTINO"}</small>
      </div>}
    </LooseTray>
  </ArchiveWindow>;
}
