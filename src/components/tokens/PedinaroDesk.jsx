import {fmtMoney} from "../../utils/money.js";
import {useState} from "react";
import {pouchCapacity,canBarterWith,barterNeed,barterValue,barterChange,canSwapToken} from "../../utils/tokens.js";
import {TOKENS,TOKEN_RARITY,PEDINARO} from "../../data/tokens.js";
import {KBtn,Typed,useTyped} from "../kit/Kit.jsx";
import {CastPortrait} from "../cast/CastPortrait.jsx";
import {rosette} from "../event/securityPrint.js";
import {Pedina} from "../map/Pedina.jsx";
import "./pedinaro.css";

function Offer({id,mode,i,visit,tokens,money,tickets,onBuy,onBarterToken,onBarterTickets,onGift,onEquip}){
  const [offset,setOffset]=useState(0);
  const piece=TOKENS[id], rarity=TOKEN_RARITY[piece.rarity];
  const owned=tokens.pouch.includes(id), active=tokens.equipped===id;
  const givers=tokens.pouch.filter(g=>g!==tokens.equipped&&canBarterWith(g,id));
  const give=givers[offset%Math.max(1,givers.length)], need=PEDINARO.barterTickets;
  const label=mode==="collection"?"Collezione":owned||visit.done[id]?"Presa":visit.gift?"In regalo":mode==="sale"?"Vendita":"Baratto";
  return <section className="pd-offer k-deal" style={{"--i":i}}>
    <article className="security k-tilt" data-tilt="" style={{"--deg":4,"--rosette":rosette}}>
      <header><span>{label}</span><span>{rarity.label}</span></header>
      <div className="seal"><div className="relief"><Pedina id={id} size={86}/></div></div>
      <h3>{piece.name}</h3>
      <dl>
        {piece.pro&&<div><dt>Vantaggio</dt><dd>{piece.pro}</dd></div>}
        {piece.contro&&<div className="pd-cost"><dt>Rischio</dt><dd>{piece.contro}</dd></div>}
        {piece.quando&&<div><dt>Quando</dt><dd>{piece.quando}</dd></div>}
      </dl>
    </article>
    <footer>
      {mode==="collection"?<KBtn disabled={active||!canSwapToken(tokens)} onClick={()=>onEquip(id)}>{active?"In uso":canSwapToken(tokens)?"Usa sulla mappa":"Bloccata"}</KBtn>
      :owned||visit.done[id]?<strong>{owned?"Nella custodia":"Già presa"}</strong>
      :visit.gift?<KBtn onClick={()=>onGift(id)}>Prendila gratis</KBtn>
      :mode==="sale"?<KBtn disabled={money<rarity.price} onClick={()=>onBuy(id)}>{money>=rarity.price?"Compra €"+rarity.price:"Ti mancano €"+fmtMoney(rarity.price-money)}</KBtn>
      :<>
        <KBtn kind="plain" size="small" disabled={tickets<need} onClick={()=>onBarterTickets(id)}>
          {tickets<need?"Biglietti "+tickets+"/"+need:"Dai "+need+" biglietti"}
        </KBtn>
        {give?<div className="pd-swap">
          {givers.length>1&&<button aria-label="Riserva precedente" onClick={()=>setOffset((offset+givers.length-1)%givers.length)}>◀</button>}
          <KBtn size="small" onClick={()=>onBarterToken(give,id)}><Pedina id={give} size={23}/>Dai {TOKENS[give].name} {barterChange(give) ? "+ €"+barterChange(give)+" di resto" : "(€"+barterValue(give)+")"}</KBtn>
          {givers.length>1&&<button aria-label="Riserva successiva" onClick={()=>setOffset((offset+1)%givers.length)}>▶</button>}
        </div>:<small>Oppure una pedina di riserva da almeno €{barterNeed(id)}.</small>}
      </>}
    </footer>
  </section>;
}

export function PedinaroDesk({visit,line,tokens,onLeave,...deal}){
  const [page,setPage]=useState(0);
  const collection=!visit.sale&&!visit.barter;
  const pages=Math.ceil(tokens.pouch.length/2);
  const {shown,skip}=useTyped(line);
  const offers=collection?tokens.pouch.slice(page*2,page*2+2).map(id=>({id,mode:"collection"})):
    [visit.sale&&{id:visit.sale.id,mode:"sale"},visit.barter&&{id:visit.barter.id,mode:"barter"}].filter(Boolean);
  return <section className="pd-desk" aria-label="Il Pedinaro">
    <div className="pd-host">
      <CastPortrait id="pedinaro" size="100%"/>
      <div onClick={skip}><h2>Il Pedinaro</h2><Typed shown={shown} text={line}/></div>
    </div>
    <main>
      <header>
        <span>Custodia　{tokens.pouch.length}/{pouchCapacity(tokens)}</span>
        {collection&&pages>1&&<div className="pd-pages">
          <button aria-label="Pedine precedenti" onClick={()=>setPage((page+pages-1)%pages)}>◀</button>
          {page+1}/{pages}
          <button aria-label="Pedine successive" onClick={()=>setPage((page+1)%pages)}>▶</button>
        </div>}
        <KBtn size="small" kind="dark" onClick={onLeave}>Esci</KBtn>
      </header>
      <div className="pd-pair">
        {offers.map((offer,i)=><Offer key={offer.id} {...offer} i={i} visit={visit} tokens={tokens} {...deal}/>)}
      </div>
      <small>{collection?"Sono già tutte tue. Scegli quale usare.":visit.gift?"Scegli una delle due in regalo.":"Nel baratto cedi i due biglietti meno cari o la pedina indicata."}</small>
    </main>
  </section>;
}
