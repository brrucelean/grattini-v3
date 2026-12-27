import { KBtn, KWindow } from "../kit/Kit.jsx";
import { fmtMoney } from "../../utils/money.js";
import { coinPile } from "../../utils/loose.js";
import { LooseTray, PieceInfo, cashEntry } from "./LooseTray.jsx";

export function Purse({player,onClose}) {
  const entries=coinPile(player.money).map(cashEntry);
  return <KWindow label="Portamonete" title={"€"+fmtMoney(player.money)} width={1080} z={99990} onClose={onClose}
    headRight={<KBtn size="small" kind="plain" onClick={onClose}>Chiudi</KBtn>}>
    <LooseTray kind="purse" entries={entries} stamp="SPICCIOLI" empty="Sei al verde. Niente spiccioli.">
      {piece=><PieceInfo entry={piece}/>}
    </LooseTray>
  </KWindow>;
}
