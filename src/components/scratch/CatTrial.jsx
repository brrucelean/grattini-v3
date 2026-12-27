import {useEffect, useState} from "react";
import {useIsMobile} from "../../hooks/useIsMobile.js";
import {useNailHandlers} from "../../hooks/useNailHandlers.js";
import {generateCard} from "../../utils/card.js";
import {AudioEngine} from "../../audio.js";
import {KEYFRAMES,EFFECTS_CSS} from "../../styles/animations.js";
import {ScratchCardView} from "../ScratchCardView.jsx";
import {RuleRail, RightRail, TableTopBar} from "./ScratchTable.jsx";
import {KBtn} from "../kit/Kit.jsx";

// Banco di prova senza salvataggi. Biglietti, usura ed esiti sono quelli della run.
function Ticket({again}) {
  const [card]=useState(()=>generateCard("portaFortuna"));
  const [player,updatePlayer]=useState(()=>({
    nails:Array.from({length:5},()=>({state:"sana",scratchCount:0})),activeNail:0,grattatori:[],
  }));
  const [log,setLog]=useState([{id:0,text:"Partita di prova. Ogni biglietto riparte con cinque unghie sane."}]);
  const [huntHost,setHuntHost]=useState(null);
  const [gameHost,setGameHost]=useState(null);
  const [done,setDone]=useState(false);
  const {handleCellScratch}=useNailHandlers({player,updatePlayer,scratchingCard:card,triggerNpcComment:()=>{}});
  return <>
    <TableTopBar title="Porta Sfortuna · Prova" nails={player.nails} activeNail={player.activeNail} money={done?.prize || 0}>
      <KBtn kind="dark" size="small" onClick={again}>Nuovo biglietto</KBtn>
    </TableTopBar>
    <div className="st-table">
      <RuleRail card={card} player={player} setHuntHost={setHuntHost}/>
      <div className="st-center">
        {done ? <section className="k-sheet" style={{margin:"auto",padding:"32px 48px",textAlign:"center"}}>
          <h1>{done.win?"Hai ritirato "+done.prize+" €":"Biglietto chiuso"}</h1>
          <KBtn onClick={again}>Gioca ancora</KBtn>
        </section> : <ScratchCardView card={card} huntHost={huntHost} gameHost={gameHost}
          nailState={player.nails[player.activeNail].state} onCellScratch={handleCellScratch}
          onItemFound={()=>setLog(old=>[...old,{id:old.length,text:"Oggetto trovato. Nella partita completa va nello zaino."}])}
          onDone={setDone}/>}
      </div>
      <RightRail player={player} log={log} setGameHost={setGameHost}/>
    </div>
  </>;
}

export default function CatTrial(){
  const {vw,vh,scale}=useIsMobile();
  const [serial,reset]=useState(0);
  useEffect(()=>{
    document.title="Grattini · Porta Sfortuna";
    return AudioEngine.bindUI();
  },[]);
  return <div style={{position:"fixed",inset:0,display:"grid",placeItems:"center",background:"#080b10",overflow:"hidden"}}>
    <style>{KEYFRAMES+EFFECTS_CSS+" *{box-sizing:border-box}"}</style>
    <div style={{width:vw,height:vh,scale:String(scale),position:"absolute",display:"flex",flexDirection:"column",overflow:"hidden"}}>
      <Ticket key={serial} again={()=>reset(n=>n+1)}/>
    </div>
  </div>;
}
