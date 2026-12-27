import {fmtMoney} from "../../utils/money.js";
import {useState} from "react";
import {pouchCapacity,canBarterWith,barterNeed,barterValue,barterChange,canSwapToken} from "../../utils/tokens.js";
import {TOKENS,TOKEN_RARITY,PEDINARO} from "../../data/tokens.js";
import {KBtn,Typed,useTyped} from "../kit/Kit.jsx";
import {CastPortrait} from "../cast/CastPortrait.jsx";
import {TokenBench} from "./TokenBench.jsx";
import {Pedina} from "../map/Pedina.jsx";
import "./pedinaro.css";

function Offer({id,mode,visit,tokens,money,tickets,onBuy,onBarterToken,onBarterTickets,onGift,onEquip}){
  const [offset,setOffset]=useState(0);
  const piece=TOKENS[id], rarity=TOKEN_RARITY[piece.rarity];
  const owned=tokens.pouch.includes(id), active=tokens.equipped===id;
  const givers=tokens.pouch.filter(g=>g!==tokens.equipped&&canBarterWith(g,id));
  const give=givers[offset%Math.max(1,givers.length)], need=PEDINARO.barterTickets;
  return <section className="pd-offer">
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
  const [choice,select]=useState(null);
  const collection=!visit.sale&&!visit.barter;

  const {shown,skip}=useTyped(line);
  const offers=collection?tokens.pouch.map(id=>({id,mode:"collection"})):
    [visit.sale&&{id:visit.sale.id,mode:"sale"},visit.barter&&{id:visit.barter.id,mode:"barter"}].filter(Boolean);
  const current=offers.find(o=>o.id===choice)||offers.find(o=>o.id===tokens.equipped)||offers[0];
  const label=id=>collection?(tokens.equipped===id?"In uso":"Riserva"):
    visit.done[id]||tokens.pouch.includes(id)?"Presa":visit.gift?"Regalo":
    id===visit.sale?.id?"€"+TOKEN_RARITY[TOKENS[id].rarity].price:"Baratto";
  return <section className="pd-desk" aria-label="Il Pedinaro">
    <div className="pd-host">
      <CastPortrait id="pedinaro" size="100%"/>
      <div onClick={skip}><h2>Il Pedinaro</h2><Typed shown={shown} text={line}/></div>
    </div>
    <main>
      <header>
        <span>Custodia　{tokens.pouch.length}/{Math.max(tokens.pouch.length,pouchCapacity(tokens))}</span>
        <KBtn size="small" kind="dark" onClick={onLeave}>Esci</KBtn>
      </header>
      {current&&<TokenBench ids={offers.map(o=>o.id)} selected={current.id} onSelect={select} label={label}>
        <Offer key={current.id} {...current} visit={visit} tokens={tokens} {...deal}/>
      </TokenBench>}
      <small>{collection?"Scegli una pedina dalla valigetta. Trascina il pezzo ingrandito per ruotarlo.":visit.gift?"Scegli la tua pedina in regalo.":current?.mode==="barter"?"Cedi i due biglietti meno cari o la pedina indicata.":"Seleziona una pedina per esaminarla."}</small>
    </main>
  </section>;
}
