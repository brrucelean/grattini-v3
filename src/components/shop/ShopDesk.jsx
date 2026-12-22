import { useState } from "react";
import { fmtMoney } from "../../utils/money.js";
import { MAX_ITEMS } from "../../data/theme.js";
import { TicketThumb } from "../TicketThumb.jsx";
import { Asset } from "../Asset.jsx";
import { Tooltip } from "../Tooltip.jsx";
import { KBtn } from "../kit/Kit.jsx";
import { ShopService, SlotMachine } from "./ShopService.jsx";
import { displayStock, shelfPage } from "./shelves.js";
import { SlotCabinet } from "./SlotCabinet.jsx";
import "./shop.css";

// Le pagine appartengono ai singoli ripiani. Una spesa può cambiare
// l'assortimento: in quel caso mostra l'ultima pagina ancora disponibile.
function Shelf({ title, stock, size, className, render }) {
  const [page, setPage] = useState(0);
  const { pages, index, shown } = shelfPage(stock, size, page);
  const turn = step => setPage((index + step + pages) % pages);
  return (
    <section className={className} aria-label={title}>
      <div className="sd-ruling">
        <h3>{title}</h3>
        {pages > 1 && <div className="sd-pages">
          <button type="button" aria-label={title + ", pagina precedente"} data-audio="card" onClick={()=>turn(-1)}>◀</button>
          <span aria-live="polite">{index + 1} / {pages}</span>
          <button type="button" aria-label={title + ", pagina successiva"} data-audio="card" onClick={()=>turn(1)}>▶</button>
        </div>}
      </div>
      <div className="sd-row" style={{"--size":shown.length || 1}}>{shown.map(render)}</div>
    </section>
  );
}

function Ticket({ card, price, rarity, can, i, onBuy, tooltip }) {
  return (
    <Tooltip text={tooltip}>
      <button type="button" className="sd-ticket" style={{ "--i": i }} onClick={onBuy} disabled={!can} data-audio="card" data-series={i}
        aria-label={`Compra ${card.name}, €${fmtMoney(price)}, vinci fino a €${card.maxPrize}`}>
        <TicketThumb card={{ ...card, cost: price }} width="100%" />
        <span className="sd-price">€{fmtMoney(price)}{rarity === "VIP" && <span className="sd-tag">VIP</span>}<small>{can ? "Compra" : "Non bastano"}</small></span>
      </button>
    </Tooltip>
  );
}

function Goods({ entry, player, onBuy, tool = false }) {
  const { id, def, price, rarity } = entry;
  const full = !tool && player.items.length >= MAX_ITEMS;
  const uses = tool && (def.maxUses === 99 ? "∞" : def.maxUses + (def.maxUses === 1 ? " uso" : " usi"));
  const label = full ? "Zaino pieno" : "€" + fmtMoney(price);
  return (
    <Tooltip text={`${def.name}\n${def.desc || ""}${full ? "\nZaino pieno. Libera un posto per comprarlo." : ""}`}>
      <button type="button" className="sd-goods" data-tilt="" data-audio="item" data-tool={tool ? id : undefined}
        disabled={full || player.money < price} onClick={() => onBuy(id)}
        aria-label={`Compra ${def.name}, ${label}${uses ? ", " + uses : ""}`}>
        <span className="sd-sprite"><Asset id={"item-" + id} emoji={def.emoji} size={52} /></span>
        <span className="sd-name">{id === "portaChiavi" ? "Porta-Chiavi" : def.name}</span>
        <span className="sd-cost">{label}{uses && <small>{uses}</small>}</span>
        {rarity === "VIP" && <span className="sd-vip">VIP</span>}
      </button>
    </Tooltip>
  );
}

function Pocket({ pocket, onScratch, onScratchCard }) {
  const offset = Math.max(0, pocket.length - 3);
  return (
    <div className="sd-pocket">
      {pocket.length === 0 ? <span className="sd-empty">
        <svg width="32" height="23" viewBox="0 0 32 23" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M1 2H31V8H28V15H31V21H1V15H4V8H1Z"/><path d="M21 2V21" strokeDasharray="3 2"/><path d="M8 9H17M8 13H14"/>
        </svg>Tasca vuota
      </span> : <>
        {offset > 0 && <button className="sd-more" type="button" aria-label="Vedi tutti i biglietti" onClick={onScratch}>+{offset}</button>}
        {pocket.slice(offset).map((card,i) => (
          <Tooltip key={offset + i} text={`Gratta ${card.name}`}>
            <button type="button" className="sd-mini k-pop" data-audio="card" aria-label={`Gratta ${card.name}`}
              onClick={() => onScratchCard ? onScratchCard(offset + i) : onScratch()}>
              <TicketThumb card={card} width={54} />
            </button>
          </Tooltip>
        ))}
        <KBtn onClick={onScratch} size="small">Gratta ({pocket.length})</KBtn>
      </>}
    </div>
  );
}

export function ShopDesk({
  player, punchline, cards, vipCards, grattatori, consumabili, vipItems,
  slot, broker, onBuyCard, onBuyItem, onBuyGrattatore, onScratch, onScratchCard, onLeave,
}) {
  const [service, setService] = useState(null);
  const { tickets, tools, goods, toolSize, goodsSize } = displayStock({
    cards, vipCards, grattatori, consumabili, vipItems,
  });
  return (
    <>
      <div className="k-felt sd-root" inert={service ? "" : undefined}>
        <div className="sd-counter">
          <header className="k-paper sd-head">
            <div className="sd-face"><Asset id="spr-tabaccaio-v3" size={150} style={{ position:"absolute", maxWidth:"none", width:150, height:225, left:-36, top:-4 }} /></div>
            <div><h2>Il Tabaccaio</h2><p>{punchline}</p></div>
            <KBtn kind="dark" onClick={onLeave}>Esci</KBtn>
          </header>

          <Shelf title="Biglietti" stock={tickets} size={4} className="sd-tickets"
            render={(c,i)=><Ticket key={c.card.id} {...c} i={i} can={player.money>=c.price} onBuy={()=>onBuyCard(c.card.id)} />} />

          <div className="sd-rack" style={{gridTemplateColumns:`minmax(0,${toolSize}fr) minmax(0,${goodsSize}fr)`}}>
            <Shelf title="Grattatori" stock={tools} size={toolSize} className="sd-items"
              render={e=><Goods key={e.id} entry={e} player={player} tool onBuy={onBuyGrattatore} />} />
            <Shelf title="Oggetti" stock={goods} size={goodsSize} className="sd-items"
              render={e=><Goods key={e.id} entry={e} player={player} onBuy={onBuyItem} />} />
          </div>

          <footer className="sd-foot k-paper">
            <SlotMachine {...slot} open={()=>setService("slot")}/>
            {(broker.offer || broker.debt > 0) && <button type="button" className="sd-service" aria-haspopup="dialog" onClick={()=>setService("broker")}>
              <Asset id="spr-boss" size={38} />Il Broker
              {broker.debt > 0 && <span className="sd-debt">−€{broker.debt}</span>}
            </button>}
            <Pocket pocket={player.scratchCards} onScratch={onScratch} onScratchCard={onScratchCard} />
          </footer>
        </div>
      </div>
      {service==="slot" && <SlotCabinet slot={slot} money={player.money} close={()=>setService(null)}/>}
      {service==="broker" && <ShopService broker={broker} money={player.money} close={()=>setService(null)} />}
    </>
  );
}
