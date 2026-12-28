import {useEffect, useRef, useState} from "react";
import carmelo from "../../assets/img/spr-vecchio.webp";
import {MkButton} from "./mapKit.jsx";
import {KWindow} from "../kit/Kit.jsx";
import {endStory, PLAY_URL, printStory} from "./storyReceipt.js";
import "./shareStory.css";

const fileName="Grattini-scontrino.png";

export function ShareStory(props){
  // La condivisione richiede un gesto utente. Prepariamo il PNG prima del tap.
  const snapshot=JSON.stringify(endStory(props));
  const [image,setImage]=useState(null);
  const [open,show]=useState(false);
  const [copied,confirm]=useState(false);
  const closeRef=useRef(null);
  const inputRef=useRef(null);
  useEffect(()=>{
    let cancelled=false, url;
    const portrait=new Image();
    portrait.src=carmelo;
    async function prepare(){
      try{
        await Promise.all([document.fonts?.load("48px Tiny5","Grattini €"),portrait.decode?.().catch(()=>null)]);
        if(cancelled)return;
        const blob=await printStory(JSON.parse(snapshot),portrait.naturalWidth?portrait:null);
        if(cancelled)return;
        url=URL.createObjectURL(blob);
        setImage({snapshot,url,blob});
      }catch{if(!cancelled)setImage({snapshot})}
    }
    prepare();
    return ()=>{cancelled=true;if(url)URL.revokeObjectURL(url)};
  },[snapshot]);
  useEffect(()=>{
    if(!open)return;
    const trigger=document.activeElement;
    closeRef.current?.focus({preventScroll:true});
    return ()=>trigger?.focus({preventScroll:true});
  },[open]);
  const ready=image?.snapshot===snapshot;
  async function share(){
    if(image?.blob && navigator.share && navigator.canShare && window.matchMedia("(pointer: coarse)").matches){
      try{
        const files=[new File([image.blob],fileName,{type:"image/png"})];
        if(navigator.canShare({files})){
          await navigator.share({files,title:"Grattini",text:"Il mio scontrino di Grattini. Quanto resisti tu? "+PLAY_URL});
          return;
        }
      }catch(e){if(e.name==="AbortError")return}
    }
    confirm(false);show(true);
  }
  async function copy(){
    try{await navigator.clipboard.writeText(PLAY_URL);confirm(true)}
    catch{inputRef.current?.focus();inputRef.current?.select()}
  }
  return <>
    <MkButton size="big" kind="secondary" disabled={!ready} onClick={share}>Condividi</MkButton>
    {open && <KWindow bare label="Condividi lo scontrino" onClose={()=>show(false)}>
      <div className="story-share">
        {image.url && <img src={image.url} alt="Anteprima dello scontrino di fine partita"/>}
        <section>
          <button type="button" ref={closeRef} onClick={()=>show(false)} className="k-btn is-small is-dark">Chiudi</button>
          <h2>Il tuo scontrino</h2>
          {image.url ? <a href={image.url} download={fileName} className="k-btn">Scarica PNG</a> : <p>Immagine non disponibile.</p>}
          <p>Invita un amico a giocare</p>
          <input ref={inputRef} aria-label="Link al gioco" readOnly value={PLAY_URL} onFocus={e=>e.target.select()}/>
          <MkButton kind="secondary" aria-live="polite" onClick={copy}>{copied?"Link copiato":"Copia link"}</MkButton>
        </section>
      </div>
    </KWindow>}
  </>;
}
