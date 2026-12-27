import {printStock} from "../../utils/shop.js";
import { Counter } from "../cast/Quinte.jsx";
import {LooseTray} from "../inventory/LooseTray.jsx";
import {useSlide} from "./useSlide.js";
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
  const {turn,gesture}=useSlide(index,pages,setPage);
  return (
    <section className={className} aria-label={title}>
      <div className="sd-ruling">
        <h3>{title}</h3>
        {pages > 1 && <div className="sd-pages">
          <button type="button" aria-label={title + ", pagina precedente"} data-audio="card" onClick={()=>turn(-1)}>◀</button>
          <span className="sd-swipe">Trascina per sfogliare</span><span aria-live="polite">{index + 1} / {pages}</span>
          <button type="button" aria-label={title + ", pagina successiva"} data-audio="card" onClick={()=>turn(1)}>▶</button>
        </div>}
      </div>
      <div {...gesture} className="sd-row" style={{"--size":shown.length || 1}}>{shown.map(render)}</div>
    </section>
  );
}

function Ticket({ card, price, rarity, can, i, onBuy, tooltip, left }) {
  return (
    <Tooltip title={card.name} text={tooltip+" · "+(left?left===1?"Ultima copia":"Due copie disponibili":"Esaurito in questa ricevitoria")}>
      <button type="button" className="sd-ticket" data-wear-card={card.id} style={{ "--i": i }} onClick={onBuy} disabled={!can||!left} data-audio="card" data-series={i}
        aria-label={left?`Compra ${card.name}, €${fmtMoney(price)}, vinci fino a €${card.maxPrize}, copie ${left}`:card.name+" esaurito"}>
        <TicketThumb card={{ ...card, cost: price }} width="100%" />
        <span className="sd-price">€{fmtMoney(price)}{rarity === "VIP" && <span className="sd-tag">VIP</span>}<small>{!left?"Esaurito":can ? left===1?"Ultimo":"Compra" : "Non bastano"}</small></span>
      </button>
    </Tooltip>
  );
}

function Basket({tools,goods,player,buyTool,buyItem}) {
  const entries=[...tools,...goods].map(({id,def,price,rarity},i)=>({
    id,key:id,name:def.name,emoji:def.emoji,desc:def.desc,price,rarity,
    uses:def.maxUses,tool:i<tools.length,audition:i<tools.length
  }));
  return <section className="sd-basket" aria-label="Cesto di grattatori e oggetti">
    <LooseTray archive kind="market" depth={166} entries={entries} stamp="SOTTOBANCO" help="Scegli un pezzo" empty="Cesto vuoto">
      {a=>{
        const full=!a.tool&&player.items.length>=MAX_ITEMS;
        const poor=player.money<a.price;
        const price="€"+fmtMoney(a.price);
        return <div className="sd-tagpaper" key={a.id}>
          <div className="sd-sample"><Asset id={"item-"+a.id} size={66} emoji={a.emoji}/></div>
          <div><small>{a.tool?"GRATTATORE":"OGGETTO"}{a.rarity==="VIP"?" · VIP":""}{a.tool?(a.uses>=99?" · ∞":" · "+a.uses+(a.uses===1?" USO":" USI")):""}</small>
            <h3>{a.name}</h3></div>
          <p>{a.desc}</p>
          <KBtn size="small" disabled={full||poor} onClick={()=>a.tool?buyTool(a.id):buyItem(a.id)}
            aria-label={"Compra "+a.name+" a "+price}>{full?"Zaino pieno":poor?"Non bastano":"Compra"} · {price}</KBtn>
        </div>
      }}
    </LooseTray>
  </section>;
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
  const { tickets, tools, goods } = displayStock({
    cards, vipCards, grattatori, consumabili, vipItems,
  });
  return (
    <>
      <div className="k-felt sd-root" inert={service ? "" : undefined}>
        <div className="sd-counter">
          <Counter id="tabaccaio" label="Il Tabaccaio">
            <div><h2>Il Tabaccaio</h2><p>{punchline}</p></div>
            <KBtn kind="dark" onClick={onLeave}>Esci</KBtn>
          </Counter>

          <Shelf title="Biglietti" stock={tickets} size={4} className="sd-tickets"
            render={(c,i)=><Ticket key={c.card.id} {...c} i={i} left={printStock(player,c.card.id)} can={player.money>=c.price} onBuy={()=>onBuyCard(c.card.id)} />} />

          <Basket tools={tools} goods={goods} player={player} buyTool={onBuyGrattatore} buyItem={onBuyItem}/>

          <footer className="sd-foot k-paper">
            <SlotMachine {...slot} open={()=>setService("slot")}/>
            {(broker.offer || broker.debt > 0) && <button type="button" className="sd-service" aria-haspopup="dialog" onClick={()=>setService("broker")}>
              <Asset id="spr-boss" size={38} />Il Broker
              {broker.debt > 0 && <span className="sd-debt">−{broker.debt} €</span>}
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
