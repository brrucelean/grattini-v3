import { memo, useEffect, useId, useRef, useState } from "react";
import { BIOMES } from "../../data/biomes.js";
import { goldReadout, goldHelp } from "../../utils/gold.js";
import { fmtMoney } from "../../utils/money.js";
import { Tooltip } from "../Tooltip.jsx";
import { Asset } from "../Asset.jsx";
import { getStatusChips } from "./statusChips.js";
import { VolumeControl } from "./VolumeControl.jsx";
import "./shell.css";
import "./runBar.css";

function Effects({ chips, onInventory }) {
  const box = useRef(null), trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const dismiss = e => { if (!box.current?.contains(e.target)) setOpen(false); };
    const escape = e => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("focusin", dismiss, true);
    window.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("focusin", dismiss, true);
      window.removeEventListener("keydown", escape, true);
    };
  }, [open]);
  const danger = chips.some(ch => ch.danger);
  return <div className="rb-effects" ref={box}>
    <button className="rb-key" ref={trigger} aria-expanded={open} aria-controls={open ? id : undefined}
      aria-label={`Effetti e reliquie, ${chips.length}`} data-alert={danger} onClick={() => setOpen(v => !v)}>
      Effetti <strong>{chips.length}</strong><i aria-hidden="true"/>
    </button>
    {open && <section className="rb-drawer" data-tilt="" id={id} aria-label="Effetti e reliquie">
      <header>Effetti e reliquie<button aria-label="Chiudi effetti" onClick={() => {setOpen(false);trigger.current.focus();}}>×</button></header>
      <div className="rb-roll" tabIndex={0}>
        <div className="rb-oracle" aria-hidden="true"/>
        {!chips.length && <p>Nessun effetto attivo. Le reliquie trovate in partita compariranno qui.</p>}
        {[false, true].map(relic => {
          const group = chips.filter(ch => !!ch.relic === relic);
          return group.length > 0 && <section key={String(relic)}>
            <h4>{relic ? "Reliquie" : "In corso"} · {group.length}</h4>
            {group.map(ch => {
              const action = ch.openInventory && onInventory;
              const Row = action ? "button" : "div";
              return <Row className="rb-item" key={ch.key} data-alert={ch.danger}
                onClick={action ? () => {setOpen(false);onInventory();} : undefined}>
                <Asset id={ch.iconId} emoji={ch.emoji} size={34} />
                <span><b>{ch.name}</b>{ch.label && <em>{ch.label}</em>}
                  <span>{ch.tip}</span>{action && <u>Apri lo zaino</u>}</span>
              </Row>;
            })}
          </section>;
        })}
      </div>
    </section>}
  </div>;
}

function Clover({ petals }) {
  return <svg className="rb-clover" viewBox="-16 -16 32 32" width="30" height="30" aria-hidden="true">
    <path d="M0 0Q-1 8 6 14" stroke="#7597b9" strokeWidth="2" fill="none"/>
    {[0,1,2,3].map(i => <g key={i} transform={`rotate(${i * 90 + 45})`}>
      <path d="M0 -1Q-11 -10 -5 -14Q-2 -16 0 -12Q3 -16 6 -13Q10 -9 0 -1Z"
        fill={i < petals ? "#83bbf4" : "#1a2957"} stroke={i < petals ? "#a1d0ff" : "#658ab0"} strokeWidth="1.3"/>
      <path d="M0 -3V-10" stroke="#020c2b" opacity=".58"/>
    </g>)}
    <circle r="2" fill="#ffe397"/>
  </svg>;
}

function RunBarImpl({ player, onCast, onDemoEvent, onRefill, onDemoLetter, onDemoLast, onDemoNails, onDemoPact, onDemoBoss, onDemoShop, onDemoCell, onDemoFight, onTickets, onPurse, onSlip, onOpenInventory, inventoryOpen = false, moneyBling = 0, hideInventoryButton = false }) {
  const owned = player.scratchCards.filter(c => c.owned).length;
  const bag = (player.items?.length || 0) + (player.grattatori?.length || 0);
  const {ready,factor,reserve,title:gold,count:stamps}=goldReadout(player);
  const chips = getStatusChips(player);
  const luck = chips.find(ch => ch.key === "fortuna"), fever = chips.find(ch => ch.key === "grattamania");
  const extra = chips.filter(ch => ch !== luck && ch !== fever);
  const money = player.godMode ? player.money.toLocaleString("it-IT",{maximumFractionDigits:2}) : fmtMoney(player.money);
  const goldTip = goldHelp({ready,factor,reserve,count:stamps});
  return (
    <div role="region" aria-label="Risorse della partita" data-tilt="" className="sh-bar rb" data-demo={!!onDemoShop}>
      <div className="rb-wallet">
        <Tooltip text="Apri il portamonete. Per entrare dal boss devi avere abbastanza soldi.">
          <button type="button" onClick={onPurse} key={moneyBling}
            className={`sh-pill rb-key is-money${moneyBling > 0 && !player.godMode ? " is-hit" : ""}`} aria-label={`Soldi: ${money} euro`}>
            <Asset id="hud-soldi" emoji="💰" size={24} /><b>€{money}</b>
          </button>
        </Tooltip>
        <Tooltip text="Apri la tasca e sfoglia i tuoi biglietti.">
          <button type="button" aria-haspopup="dialog" className="sh-pill rb-key is-pocket" onClick={onTickets} aria-label={`Biglietti: ${owned}`}>
            <Asset id="hud-grattino" emoji="🎫" size={25} /><span>Tasca</span><strong>{owned}</strong>
          </button>
        </Tooltip>
      </div>
      <div className="rb-bank">
        <Tooltip title={gold} text={goldTip}>
          <span tabIndex={0} className="rb-meter gold-coupon" data-ready={ready} aria-label={gold}>
            <span className="rb-readout"><small>Oro</small><b>{ready?"×"+factor:stamps+"/3"}</b></span>
            <span className="rb-stamps">{[1,2,3].map(n => <i key={n} data-hit={n <= stamps}>★</i>)}{reserve>0&&<sup>+{reserve}</sup>}</span>
          </span>
        </Tooltip>
        <Tooltip text={luck.tip} color={luck.color}>
          <span tabIndex={0} className="rb-meter rb-luck" aria-label={`Fortuna ${luck.label}. Petali ${player.petals || 0}/4`} data-alert={luck.danger}>
            <span className="rb-readout"><small>Fortuna</small><b>{luck.label}</b></span>
            <Clover petals={player.petals || 0}/>
          </span>
        </Tooltip>
        <Tooltip text={fever.tip} color={fever.color}>
          <span tabIndex={0} className="rb-meter rb-fever" aria-label={`${(player.prizeSeal||player.grattaMania) ? "GrattaMania" : "Febbre"} ${fever.label}`} data-alert={!!(player.prizeSeal||player.grattaMania)}>
            <span className="rb-readout"><small>{(player.prizeSeal||player.grattaMania) ? "Mania" : "Febbre"}</small><b>{fever.label}</b></span>
            {(player.prizeSeal||player.grattaMania) ? <Asset id={fever.iconId} size={26} emoji="⚡"/> :
              <span className="rb-heat">{Array.from({ length: 6 }, (_,i) => <i key={i} data-hit={i < player.fever}/>)}</span>}
          </span>
        </Tooltip>
      </div>
      {onDemoShop && <div className="demo-links" data-god={!!onRefill}>
        {!onRefill&&<><button onClick={onDemoShop}>Tabaccaio</button><button onClick={onDemoCell}>Cella</button></>}
        {onDemoBoss && <select aria-label="Prove di gioco" value="" onChange={e=>{
          if(e.target.value==="fill")onRefill();
          else if(e.target.value==="cast")onCast();
          else if(e.target.value==="pedinaro")onDemoEvent("pedinaro");
          else if(e.target.value==="vizi")onDemoEvent("vizi");
          else if(e.target.value==="inn")onDemoEvent("locanda");
          else if(e.target.value==="stall")onDemoEvent("mendicante");
          else if(e.target.value==="album")onDemoEvent("bambino");
          else if(e.target.value==="thief")onDemoEvent("ladro");
          else if(e.target.value==="shop")onDemoShop();
          else if(e.target.value==="cell")onDemoCell();
          else if(e.target.value==="fight")onDemoFight();
          else if(e.target.value==="reset")window.location.reload();
          else if(e.target.value==="last"||e.target.value==="miss")onDemoLast(e.target.value==="last");
          else if(e.target.value==="lettera")onDemoLetter();
          else if(e.target.value==="patto")onDemoPact();
          else if(e.target.value==="dita")onDemoNails();
          else if(e.target.value)onDemoBoss(Number(e.target.value));
        }}>
          <option value="" disabled>{onRefill?"GOD MODE":"Prove"}</option>
          {onRefill&&<><option disabled>Invulnerabile · Danni ×3 · Oro ×8</option>
            <option value="cast">Cast e pellicola</option><option value="fill">Rifornisci tutto</option><option value="shop">Tabaccaio</option><option value="inn">Locanda</option><option value="vizi" disabled={player.maniaOffer!=null}>Vizi</option><option value="stall">Mendicante</option><option value="pedinaro">Pedinaro</option>
            <option value="album">Bambino · Raccoglitore</option><option value="thief">Dialogo · Ladro</option><option value="fight">Duello · Ladro</option><option value="cell">Cella</option></>}
          {onDemoLast&&<><option value="last" disabled={(player.prizeSeal||player.grattaMania)}>Ultima grattata · Vincita</option>
          <option value="miss" disabled={(player.prizeSeal||player.grattaMania)}>Ultima grattata · Perdita</option></>}
          {onDemoLetter&&<option value="lettera">La busta rossa</option>}
          {onDemoNails&&<option value="dita" disabled={(player.prizeSeal||player.grattaMania)}>Unghie speciali</option>}
          <option value="patto" disabled={(player.prizeSeal||player.grattaMania)}>GrattaMania · due sigilli</option>
          {BIOMES.map((zone,i)=><option key={zone.id} value={i}>{zone.boss}</option>)}
          {onRefill&&<option value="reset">Ricomincia da zero</option>}
        </select>}
        {!onRefill&&<button onClick={onDemoFight}>Lotta</button>}
      </div>}
      <div className="rb-controls">
        <Effects chips={extra} onInventory={hideInventoryButton ? null : onOpenInventory}/>
        {onSlip && <button className="rb-key rb-slip" onClick={onSlip} aria-label="Scontrino" title="Scontrino">
          <svg width="16" height="20" viewBox="0 0 16 20" fill="none" aria-hidden="true">
            <path fill="#f3deb1" d="M1 1L4 3L6 1L8 3L10 1L12 3L15 1V19L12 17L10 19L8 17L6 19L4 17L1 19Z"/>
            <path stroke="#633728" strokeWidth="1.4" d="M4 6H12M4 9H12M4 13H9"/>
          </svg><span>Scontrino</span>
        </button>}
        <VolumeControl compact />
        {onOpenInventory && !hideInventoryButton && (
          <button type="button" className="rb-key rb-bag" data-audio="none" onClick={onOpenInventory} aria-expanded={inventoryOpen}
            aria-label={`Zaino, ${bag} oggetti${inventoryOpen ? ", aperto" : ""}`}>
            {player.cappelloSbirroWorn?<span className="worn-hat" role="img" aria-label="Cappello indossato"><Asset id="item-cappelloSbirro" size={30}/></span>:<Asset id="hud-zaino" emoji="🎒" size={25} />}Zaino <strong>{bag}</strong>
          </button>
        )}
      </div>
    </div>
  );
}

export const RunBar = memo(RunBarImpl);
