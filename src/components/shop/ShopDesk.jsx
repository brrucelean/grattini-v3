import { counterQuote, sprintLimit } from "../../utils/carmelo.js";
import {seriesOffer} from "../../utils/cut.js";
import {CounterVault} from "./CounterVault.jsx";
import {availableCash} from "../../utils/counter.js";
import {printStock} from "../../utils/shop.js";
import { bossBudget } from "./stock.js";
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

function Series({ids}){
  const count=ids.length;
  const label=["Taglio","Strappo","Strappo +15","Strappo +15 pronto"][count];
  return <Tooltip title={"Serie diverse · "+count+"/3"} text="Finisci biglietti diversi da almeno €5, anche perdenti. Con uno sposti la prima mossa del boss, con due puoi anche annullarne una. Con tre fai anche 15 danni.">
    <span className="sd-series" tabIndex={0} aria-label={"Serie diverse "+count+" su 3. "+(count===3?"":"Prossimo bonus ")+label}>
      {[0,1,2].map(n=><i key={n} data-stamped={n<count}/>)}{count}/3 {count===3?"·":"→"} {label}
    </span>
  </Tooltip>;
}

function Budget({ biome, money, price }) {
  const { target, balance, gap } = bossBudget(biome, money, price);
  return (
    <div className="sd-budget" role="status" data-short={gap>0} data-risk={money>=target && gap>0}>
      <strong>Boss €{target}</strong>
      {price>0 && <span>Dopo l’acquisto €{fmtMoney(balance)}</span>}
      <span>{gap>0 ? "Mancano €"+fmtMoney(gap) : gap===0 ? "Soglia raggiunta" : "Margine €"+fmtMoney(-gap)}</span>
    </div>
  );
}

function Shelf({ title, stock, size, className, render, budget }) {
  const [page, setPage] = useState(0);
  const { pages, index, shown } = shelfPage(stock, size, page);
  const {turn,gesture}=useSlide(index,pages,setPage);
  return (
    <section className={className} aria-label={title}>
      <div className="sd-ruling">
        <h3>{title}</h3>
        {budget}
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

function Ticket({ card, price, rarity, can, i, onBuy, tooltip, left, cut, sprint, credit }) {
  return (
    <Tooltip title={card.name} text={tooltip+(credit ? " · Buono −€"+fmtMoney(credit) : "")+(sprint ? " · Cinquino +€5 alla prima vincita, +€8 se vinci entro "+sprint+(card.id==="setteEMezzo"?" carte":" caselle") : "")+(cut?" · "+cut.name+" · "+cut.hint:"")+" · "+(left?left===1?"Ultima copia":"Due copie disponibili":"Esaurito in questa ricevitoria")}>
      <button type="button" className="sd-ticket" data-cut={left>0?cut?.name:undefined} data-offer={price} data-wear-card={card.id} style={{ "--i": i }} onClick={onBuy} disabled={!can||!left} data-audio="card" data-series={i}
        aria-label={left?`Compra ${card.name}, €${fmtMoney(price)}${credit?", buono da €"+fmtMoney(credit):""}, vinci fino a €${card.maxPrize}, copie ${left}`:card.name+" esaurito"}>
        <TicketThumb card={{ ...card, cost: price+credit }} width="100%" />
        <span className="sd-price">{credit>0 ? <span className="sd-coupon">{price ? "€"+fmtMoney(price)+" + " : ""}Buono €{fmtMoney(credit)}</span> : "€"+fmtMoney(price)}{rarity === "VIP" && <span className="sd-tag">VIP</span>}<small>{!left?"Esaurito":can ? sprint?" +5 / +8":left===1?"Ultimo":"Compra" : "Non bastano"}</small></span>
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
    <LooseTray archive kind="market" entries={entries} stamp="SOTTOBANCO" help="Scegli un pezzo" empty="Cesto vuoto">
      {a=>{
        const full=!a.tool&&player.items.length>=MAX_ITEMS;
        const poor=player.money<a.price;
        const price="€"+fmtMoney(a.price);
        return <div className="sd-tagpaper" key={a.id}>
          <div className="sd-sample"><Asset id={"item-"+a.id} size={66} emoji={a.emoji}/></div>
          <div><small>{a.tool?"GRATTATORE":"OGGETTO"}{a.rarity==="VIP"?" · VIP":""}{a.tool?(a.uses>=99?" · ∞":" · "+a.uses+(a.uses===1?" USO":" USI")):""}</small>
            <h3>{a.name}</h3></div>
          <p>{a.desc}</p>
          <KBtn size="small" data-offer={a.price} disabled={full||poor} onClick={()=>a.tool?buyTool(a.id,a.price):buyItem(a.id,a.price)}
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
  purchase, player, currentBiome, punchline, onCounter, cards, vipCards, grattatori, consumabili, vipItems,
  slot, broker, onBuyCard, onBuyItem, onBuyGrattatore, onScratch, onScratchCard, onLeave,
}) {
  const [service, setService] = useState(null);
  const [reason, setReason]=useState("");
  const vault=(msg="")=>{setReason(msg);setService("vault")};
  const guard=(price,buy)=>{
    if(player.sealedFor&&price>availableCash(player)){
      vault("Il sigillo blocca la spesa di €"+fmtMoney(price)+". Per procedere apri la busta e ripeti l’acquisto.");
    } else buy();
  };
  const [preview, setPreview] = useState(0);
  const inspect = e => {
    const offer = e.target.closest("button[data-offer]:enabled");
    setPreview(offer ? Number(offer.dataset.offer) : 0);
  };
  const reset = () => setPreview(0);
  const { tickets, tools, goods } = displayStock({
    cards, vipCards, grattatori, consumabili, vipItems,
  });
  return (
    <>
      <div className="k-felt sd-root" inert={service ? "" : undefined}>
        <div className="sd-counter" onPointerOver={inspect} onPointerLeave={reset}
          onFocus={inspect} onBlur={reset} onClickCapture={reset} onWheelCapture={reset}>
          <Counter id="tabaccaio" label="Il Tabaccaio">
            <div><h2>Il Tabaccaio</h2><p role="status">{purchase?<span className="sd-bought" key={purchase.name+player.money}>✓ {purchase.name} · {purchase.subtitle}</span>:currentBiome===0 && player.cinquino ?
              (player.carmeloCredit?"Buono €"+fmtMoney(player.carmeloCredit)+" · ":"")+"Cinquino · prima vincita sui biglietti segnati +€5, in poche mosse +€8."
              :currentBiome===0 && player.carmeloCredit ? "Buono di Carmelo · restano €"+fmtMoney(player.carmeloCredit)+" sui grattini." :punchline}</p></div>
            <button type="button" className="cv-show" aria-haspopup="dialog" data-closed={!!player.sealedFor} onClick={()=>vault()}><i/>{player.sealedFor?"Sigillo · €"+player.sealedFor:player.pledge?"Riscatta · €"+player.pledge.due:"Busta e pegni"}</button>
            <KBtn kind="dark" onClick={onLeave}>Esci</KBtn>
          </Counter>

          <Shelf budget={<><Budget biome={currentBiome} money={player.money} price={preview}/>{preview===0&&<Series ids={player.cutSeries||[]}/>}</>}
            title="Biglietti" stock={tickets} size={4} className="sd-tickets"
            render={(c,i)=>{
              const {cash,credit,light}=counterQuote(player,c.card.id,c.price,currentBiome);
              return <Ticket cut={seriesOffer(player,{id:c.card.id,paid:cash})} key={c.card.id} {...c} price={cash} credit={credit}
                sprint={sprintLimit(player,{id:c.card.id,light},currentBiome)} i={i} left={printStock(player,c.card.id)} can={player.money>=cash}
                onBuy={()=>guard(cash,()=>onBuyCard(c.card.id))} />;
            }} />

          <Basket tools={tools} goods={goods} player={player} buyTool={(id,price)=>guard(price,()=>onBuyGrattatore(id))} buyItem={(id,price)=>guard(price,()=>onBuyItem(id))}/>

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
      {service==="vault" && <CounterVault player={player} zone={currentBiome} reason={reason} onAction={onCounter} close={()=>setService(null)}/>}
      {service==="slot" && <SlotCabinet slot={slot} money={availableCash(player)} sealed={player.sealedFor} close={()=>setService(null)}/>}
      {service==="broker" && <ShopService broker={broker} money={player.money} close={()=>setService(null)} />}
    </>
  );
}
