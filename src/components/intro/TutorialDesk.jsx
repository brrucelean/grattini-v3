import {useEffect} from "react";
import {BIOMES,BOSS_MIN_MONEY} from "../../data/biomes.js";
import {NAIL_INFO} from "../../data/nails.js";
import {recipes} from "../../utils/crafting.js";
import {ticketPairs} from "../../utils/ticketSynergies.js";
import {CUT_MIN} from "../../utils/cut.js";
import {Asset} from "../Asset.jsx";
import {NailIcon} from "../shell/NailArt.jsx";
import {Pedina} from "../map/Pedina.jsx";
import {TokenCard} from "../tokens/TokenCard.jsx";
import {Counter} from "../cast/Quinte.jsx";
import {KBtn,Typed,useTyped} from "../kit/Kit.jsx";
import "./tutorial.css";

function NailsArt(){
  return <>
    <span className="k-label">Quanto resta del premio</span>
    <div className="tu-nails">
      {["sana","graffiata","sanguinante","marcia","morta"].map(state=>
        <div key={state}><div className="pic"><NailIcon nail={{state}} size={65}/></div>
          {state==="sanguinante"?"Sanguina":NAIL_INFO[state].label}
          <b>{state==="morta"?"Stop":NAIL_INFO[state].mult*100+"%"}</b>
        </div>)}
    </div>
    <div className="tu-caption"><NailIcon nail={{state:"kawaii"}} size={57}/><span><b>Kawaii · premio ×2</b>Le perline lo distinguono dallo smalto.</span></div>
  </>;
}

function CombatArt(){
  return <>
    <span className="k-label">Carte in mano</span>
    <div className="tu-hands">{[9,6,3].map(n=><div key={n}>
      <div>{Array.from({length:n},(_,i)=><i key={i} style={{"--i":i-(n-1)/2}}/>)}</div>
      <b>{n}</b>{n===9?"Inizio":n===6?"Secondo turno":"Terzo turno"}
    </div>)}</div>
    <span className="k-label">Parata · ferma la barra al centro</span>
    <div className="tu-zone duel-track"><i/></div>
    <div className="tu-zones"><span>Rosso · mancata</span><span>Oro · parziale</span><span>Blu · perfetta</span></div>
  </>;
}

function MapArt(){
  return <>
    <span className="k-label">Un percorso possibile</span>
    <div className="tu-path">{[["tabaccaio","Compri"],["ladro","Combatti"],["locanda","Riposi"],["evento","Rischi"],["boss","Boss"]].map(([id,label])=>
      <div key={id}><div className="pic"><Asset id={"spr-"+id} size={66} pixel={false}/></div>{label}</div>)}
    </div>
    <span className="k-label">Saldo minimo per entrare</span>
    <div className="tu-doors">{BIOMES.map(b=><div key={b.id}><b>€{BOSS_MIN_MONEY[b.boss]}</b>{b.boss}</div>)}</div>
  </>;
}

function TokenArt(){
  return <>
    <span className="k-label">Esempio · la Fiche Blu</span>
    <TokenCard id="ficheBlu"/>
    <div className="tu-tokens">{["ottone","monetaVicolo","madreperla","vhs","specchietto","santino"].map((id,i)=>
      <span key={id} className="k-sway" style={{"--i":i}}><Pedina id={id} size={54}/></span>)}</div>
  </>;
}

function BagArt(){
  return <>
    <span className="k-label">Zaino · Quaderno</span>
    <div className="tu-paper"><b>I miei esperimenti</b><div><Asset id="item-bottone" size={78} pixel={false}/> + <i>?</i> = <i>?</i></div>
    <small>{recipes.length} ricette　/　{ticketPairs.length} abbinamenti</small></div>
    <div className="tu-caption"><Asset id="hud-zaino" size={62} pixel={false}/><span><b>Prova al buio</b>Una coppia sbagliata non consuma nulla.</span></div>
  </>;
}

const PAGES=[
  {tab:"Le dita",title:"Proteggi le unghie",Art:NailsArt,
    voice:"Le monetine le ritrovi. Le dita, un po’ meno.",
    rules:["Parti con cinque unghie. Se le perdi tutte, la partita finisce.",
      "Scegli un dito prima di grattare. Il contatore indica quanti gesti restano prima che peggiori.",
      "Usa il Bottone per evitare l’usura di un biglietto. Se vinci, aggiunge il 20%, almeno €1.",
      "Lo smalto protegge per tre grattate. Sul ferro non si applica."]},
  {tab:"Duello",title:"Tre carte per turno",Art:CombatArt,
    voice:"Se quello alza il pugno, io terrei pronta una Parata.",
    rules:["Guarda la prossima mossa del rivale. Trascina le carte per riordinarle.",
      "Gioca tre carte. Il turno avanza da solo. Ne peschi altre nove solo a mano vuota.",
      "Contro un attacco gioca Parata. Ferma il cursore nel blu per bloccare il colpo e contrattaccare.",
      "Contro i boss leggi le mosse sulle carte. Un Attacco subito dopo Carica fa +12 danni. La finitura è estetica."]},
  {tab:"Mappa",title:"Arriva dal boss",Art:MapArt,
    voice:"I soldi li vogliono vedere. Per fortuna basta quello.",
    rules:["Scegli una tappa collegata alla tua. Se vedi «Grattane uno», puoi giocare fino a tre biglietti.",
      "Raggiungi la cifra richiesta per sfidare il boss. I soldi restano tuoi.",
      "Se ti manca qualcosa riparti da inizio zona con soldi e biglietti.",
      "Completa un biglietto pagato almeno €"+CUT_MIN+" per ottenere Taglio. Anche se perdi, puoi spostare in fondo la prima mossa del boss."]},
  {tab:"Pedine",title:"Scegli cosa rischiare",Art:TokenArt,
    voice:"Con la Fiche Blu spendo meno al banco. Poi faccio a botte per due spicci.",
    rules:["Tocca la pedina sulla mappa o il suo nome nella barra in basso.",
      "Seleziona un pezzo nella valigetta. Trascinalo per ruotarlo e leggi vantaggi e rischi.",
      "Premi Usa questa prima della tappa. Puoi avere una sola pedina attiva.",
      "Il portapedine ha tre posti. Durante la partita può salire a cinque e poi a dieci."]},
  {tab:"Zaino",title:"Unisci due oggetti",Art:BagArt,
    voice:"Io scrivo tutto. Tranne il secondo pezzo, se no che gusto c’è?",
    rules:["Sulla mappa apri lo zaino. Trascina un pezzo su un altro e premi Prova.",
      "Se funziona, consumi i due pezzi. Il risultato finisce nello zaino e il Quaderno ricorda la ricetta.",
      "Negli Abbinamenti un grattatore lavora insieme a una pedina o reliquia. I due pezzi restano separati.",
      "Apri Effetti per vedere le coppie disponibili. Nel Quaderno ritrovi anche quelle scoperte in passato."]},
];

export function TutorialDesk({page,onPage,onDone}){
  const ch=PAGES[page]||PAGES[0];
  const {shown,skip}=useTyped(ch.voice);
  const last=page===PAGES.length-1;
  useEffect(()=>{
    const onKey=e=>{
      if(e.key==="Escape"){e.preventDefault();onDone()}
      if(e.key==="ArrowRight"){e.preventDefault();last?onDone():onPage(page+1)}
      if(e.key==="ArrowLeft"&&page>0){e.preventDefault();onPage(page-1)}
    };
    window.addEventListener("keydown",onKey);
    return ()=>window.removeEventListener("keydown",onKey);
  },[page,last,onPage,onDone]);
  const {Art}=ch;
  return <div className="k-felt tu">
    <div className="k-column" style={{"--w":"1120px"}}>
      <Counter id="vecchio" label="Nonno Carmelo" onSkip={skip}>
        <div><h2>Nonno Carmelo</h2><p className="k-line"><Typed shown={shown} text={ch.voice}/></p></div>
      </Counter>
      <article key={page} className="tu-book" aria-label={ch.title}>
        <section className="tu-art" aria-label="Esempio"><Art/></section>
        <section className="tu-rules" aria-label="Regole" aria-live="polite">
          <small>Appunti di Carmelo　 /　 0{page+1} di 0{PAGES.length}</small>
          <h2>{ch.title}</h2>
          <ol>{ch.rules.map((rule,i)=><li key={i}><b>{i+1}</b>{rule}</li>)}</ol>
        </section>
      </article>
      <footer className="k-spread">
        <KBtn kind="dark" onClick={onDone}>Chiudi · Esc</KBtn>
        <nav aria-label="Pagine" className="tu-tabs">
          {PAGES.map((p,i)=><button key={p.tab} type="button" onClick={()=>onPage(i)} aria-current={i===page?"step":undefined}>{p.tab}</button>)}
        </nav>
        <KBtn onClick={last?onDone:()=>onPage(page+1)}>{last?"Al banco":"Avanti →"}</KBtn>
      </footer>
    </div>
  </div>;
}
