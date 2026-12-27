import {itemAction} from "../../hooks/useItemHandlers.js";
import {useState} from "react";
import {recipes} from "../../utils/crafting.js";
import {PairBook} from "./PairBook.jsx";
import { ITEM_DEFS } from "../../data/items.js";
import { Tooltip } from "../Tooltip.jsx";
import { KBtn, KWindow } from "../kit/Kit.jsx";
import { LooseTray, PieceInfo, toolEntries } from "./LooseTray.jsx";
import "./backpack.css";

function VipCard({ has }) {
  return (
    <Tooltip text={has ? "Tessera VIP\nDal tabaccaio trovi biglietti e oggetti rari." : "Qui va la Tessera VIP.\nTe la dà il Mendicante se gli lasci €5."}>
      {has
        ? <span className="bp-vip k-tilt k-foil k-shine" data-tilt="" role="img" aria-label="Tessera VIP">VIP<small>SOCIO ORO</small></span>
        : <span className="bp-vip is-empty" role="img" aria-label="Nessuna Tessera VIP">VIP assente</span>}
    </Tooltip>
  );
}

export function Backpack({ player, onPrepare, toolAllowed=()=>true, maxItems=8, toolLocked=false, onUseItem, onToggleTool, onClose }) {
  const [book,toggle]=useState(false);
  const [suggested,suggest]=useState(null);
  const count=recipes.filter(r=>player.knownRecipes?.includes(r.id)).length;
  const blocked=a=>a.tool ? (toolLocked||(!a.active&&!toolAllowed(a))) : !!a.reason;
  const items=player.items.map((id,index)=>({...ITEM_DEFS[id],...itemAction(player,id),id,index,key:"i"+index+"-"+id}));
  const entries=[...toolEntries(player),...items].sort((a,b)=>a.index-b.index);
  const usePiece=a=>{
    if(blocked(a))return;
    if(a.ingredient){suggest(null);toggle(true);return;}
    if(a.tool){
      if(!blocked(a))onToggleTool(a.index,a.active);
    }else onUseItem(a.index,a.id);
  };
  return <KWindow label={"Oggetti "+items.length+"/"+maxItems+" · Grattatori "+player.grattatori.length}
    title="Zaino" width={1110} z={99995} onClose={onClose}
    headRight={<><KBtn size="small" onClick={()=>{suggest(null);toggle(!book)}}>{book?"Fruga nello zaino":"Quaderno · "+count+"/"+recipes.length}</KBtn><VipCard has={!!player.hasVIP}/><KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn></>}>
    {book?<PairBook onBack={()=>{suggest(null);toggle(false)}} suggested={suggested} player={player} onPrepare={onPrepare}/>:<LooseTray kind="satchel" entries={entries}
      matchPair={onPrepare?(a,b)=>({parts:[a.id,b.id]}):null}
      onPair={r=>{suggest(r.parts);toggle(true)}} onDoublePick={usePiece} help={onPrepare?"Sovrapponi due pezzi per fare una prova. Doppio clic per usare.":"Trascina per frugare. Doppio clic per usare, impugnare o posare."} stamp="FONDO ZAINO" empty="Lo zaino è vuoto. Fai un salto dal tabaccaio.">
      {a=><PieceInfo entry={a} action={a.tool ? toolLocked?"Scelta bloccata":a.active?"Posa":blocked(a)?"Non in questo duello":"Impugna" : a.reason?"Non disponibile":a.label} disabled={blocked(a)}
        onAction={()=>usePiece(a)}/>}
    </LooseTray>}
  </KWindow>;
}
