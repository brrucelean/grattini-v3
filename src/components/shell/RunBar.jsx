import { memo } from "react";
import { fmtMoney } from "../../utils/money.js";
import { Tooltip } from "../Tooltip.jsx";
import { Asset } from "../Asset.jsx";
import { KBtn } from "../kit/Kit.jsx";
import { NailPipRow } from "../NailMeter.jsx";
import { getStatusChips } from "./statusChips.js";
import { VolumeControl } from "./VolumeControl.jsx";
import "./shell.css";

// ─── RUN BAR — soldi, biglietti, unghie vive, stati attivi, zaino ─
function RunBarImpl({ player, onPurse, onSlip, onOpenInventory, inventoryOpen = false, moneyBling = 0, hideInventoryButton = false }) {
  const alive = player.nails.filter(n => n.state !== "morta").length;
  const owned = player.scratchCards.filter(c => c.owned).length;
  const bag = (player.items?.length || 0) + (player.grattatori?.length || 0);
  const chips = getStatusChips(player);
  const lifeCol = alive <= 1 ? "#ff7a5f" : alive <= 2 ? "#ffa94d" : "#fff1ca";

  return (
    <div role="region" aria-label="Risorse della partita" className="sh-bar">
      <Tooltip text="Apri il portamonete. Per entrare dal boss devi avere abbastanza soldi.">
        <button type="button" onClick={onPurse} style={{fontFamily:"inherit",border:0}} key={moneyBling} className={`sh-pill is-money${moneyBling > 0 ? " is-hit" : ""}`} aria-label={`Soldi: ${fmtMoney(player.money)} euro`}>
          <Asset id="hud-soldi" emoji="💰" size={24} />€{fmtMoney(player.money)}
        </button>
      </Tooltip>
      <Tooltip text="Biglietti in tasca. Si comprano dal tabaccaio.">
        <span className="sh-pill" aria-label={`Biglietti: ${owned}`}><Asset id="hud-grattino" emoji="🎫" size={22} />{owned}</span>
      </Tooltip>
      <Tooltip text={`Unghie vive: ${alive} su ${player.nails.length}. Se muoiono tutte, hai perso.`}>
        <span className="sh-pill" style={{ "--tone": lifeCol, background: alive <= 1 ? "#6b1a12" : undefined }} aria-label={`Unghie vive: ${alive} su ${player.nails.length}`}>
          <NailPipRow nails={player.nails} size="md" gap={4} />{alive}/{player.nails.length}
        </span>
      </Tooltip>

      <div aria-label="Stati attivi" style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0, overflow: "hidden", flex: 1 }}>
        {chips.map(ch => (
          <Tooltip key={ch.key} text={ch.tip} color={ch.color}>
            <span onClick={ch.openInventory ? onOpenInventory : undefined} className={`sh-chip${ch.danger ? " is-danger" : ""}`}
              style={{ "--tone": ch.color, cursor: ch.openInventory ? "pointer" : "default" }}>
              <Asset id={ch.iconId} emoji={ch.emoji} size={20} />{ch.label && <span>{ch.label}</span>}
            </span>
          </Tooltip>
        ))}
      </div>

      {onSlip&&<KBtn kind="plain" size="small" onClick={onSlip}>Scontrino</KBtn>}
      <VolumeControl />
      {onOpenInventory && !hideInventoryButton && (
        <KBtn kind={inventoryOpen ? "red" : ""} size="small" data-audio="none" onClick={onOpenInventory} style={{ marginTop: -5 }}
          aria-label={`Zaino, ${bag} oggetti${inventoryOpen ? ", aperto" : ""}`}>
          <Asset id="hud-zaino" emoji="🎒" size={22} />Zaino {bag}
        </KBtn>
      )}
    </div>
  );
}

export const RunBar = memo(RunBarImpl);
