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

export function Backpack({ player, maxItems=8, toolLocked=false, onUseItem, onToggleTool, onClose }) {
  const items=player.items.map((id,index)=>({...ITEM_DEFS[id],id,index,key:"i"+index+"-"+id}));
  const entries=[...toolEntries(player),...items].sort((a,b)=>a.index-b.index);
  const usePiece=a=>{
    if(a.tool){
      if(!toolLocked)onToggleTool(a.index,a.active);
    }else onUseItem(a.index,a.id);
  };
  return <KWindow label={"Oggetti "+items.length+"/"+maxItems+" · Grattatori "+player.grattatori.length}
    title="Zaino" width={1110} z={99995} onClose={onClose}
    headRight={<><VipCard has={!!player.hasVIP}/><KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn></>}>
    <LooseTray kind="satchel" entries={entries} onDoublePick={usePiece} help="Trascina per frugare. Doppio clic per usare, impugnare o posare." stamp="FONDO ZAINO" empty="Lo zaino è vuoto. Fai un salto dal tabaccaio.">
      {a=><PieceInfo entry={a} action={a.tool ? toolLocked?"Scelta bloccata":a.active?"Posa":"Impugna" : "Usa"} disabled={a.tool&&toolLocked}
        onAction={()=>usePiece(a)}/>}
    </LooseTray>
  </KWindow>;
}
