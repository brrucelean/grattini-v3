import {useEffect,useRef,useState} from "react";
import {KBtn,KScreen} from "./kit/Kit.jsx";
import {SteadyHand} from "./scratch/SteadyHand.jsx";

export function DoppioONullaView({prize,winChance=.5,onDecline,onResult,onHit,paused=false}){
  const [won]=useState(()=>Math.random()<winChance);
  const [started,start]=useState(false);
  const [done,finish]=useState(false);
  const result=useRef(onResult);
  result.current=onResult;
  useEffect(()=>{
    if(!done)return;
    const timer=setTimeout(()=>result.current(won),1400);
    return ()=>clearTimeout(timer);
  },[done,won]);
  const odds=Math.round(winChance*100);
  return <KScreen width={850} rays>
    <div style={{textAlign:"center"}}>
      <span className="k-stamp">Doppio o nulla</span>
      <h2 className="k-title" style={{marginTop:10}}>Hai vinto €{prize}. Rischi?</h2>
    </div>
    <section className="k-paper k-drop" style={{padding:"15px 26px 22px",display:"grid",gap:12,fontSize:21}}>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:25}}>
        <span style={{color:"#12634e"}}>{odds}% · Vinci €{prize*2}</span>
        <span style={{color:"#b32917"}}>{100-odds}% · Perdi €{prize}</span>
      </div>
      <div style={{height:"min(32vh,260px)"}}>
        <SteadyHand won={won} paused={paused} closed={done} onStart={()=>start(true)} onFinish={()=>finish(true)} onHit={onHit}/>
      </div>
      <div>Ogni contatto col rosso danneggia l’unghia. Partendo da VIA accetti la sfida.</div>
    </section>
    <div style={{minHeight:62,textAlign:"center"}}>
      {!started && <KBtn size="big" onClick={onDecline}>Tieni i €{prize}</KBtn>}
    </div>
  </KScreen>;
}
