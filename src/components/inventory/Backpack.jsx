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

export function Backpack({ player, maxItems=8, onUseItem, onToggleTool, onClose }) {
  const items=player.items.map((id,index)=>({...ITEM_DEFS[id],id,index,key:"i"+index+"-"+id}));
  const entries=[...toolEntries(player),...items].sort((a,b)=>a.index-b.index);
  return <KWindow label={"Oggetti "+items.length+"/"+maxItems+" · Grattatori "+player.grattatori.length}
    title="Zaino" width={1110} z={99995} onClose={onClose}
    headRight={<><VipCard has={!!player.hasVIP}/><KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn></>}>
    <LooseTray kind="satchel" entries={entries} stamp="FONDO ZAINO" empty="Lo zaino è vuoto. Fai un salto dal tabaccaio.">
      {a=><PieceInfo entry={a} action={a.tool ? a.active?"Posa":"Impugna" : "Usa"}
        onAction={()=>a.tool ? onToggleTool(a.index,a.active) : onUseItem(a.index,a.id)}/>}
    </LooseTray>
  </KWindow>;
}
