import {getStored,setStored,STORAGE_KEYS} from "../../utils/storage.js";

// La trama è monocromatica. Una sola tessera, indipendente dal caso della run.
function grainTile(){
  const tile=document.createElement("canvas");
  tile.width=tile.height=192;
  const ctx=tile.getContext("2d"), px=ctx.createImageData(192,192);
  let seed=493;
  const roll=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<px.data.length;i+=4){
    const value=(roll()+roll()+roll())*85;
    px.data[i]=px.data[i+1]=px.data[i+2]=value;
    px.data[i+3]=255;
  }
  ctx.putImageData(px,0,0);
  return 'url('+tile.toDataURL()+')';
}

export const stocks={off:"Pulita",fine:"35 mm",rough:"16 mm"};
const saved=getStored(STORAGE_KEYS.film,"fine");
let stock=Object.hasOwn(stocks,saved)?saved:"fine";
export const currentStock=()=>stock;
export function installFilm(){
  document.documentElement.style.setProperty("--grain",grainTile());
  document.documentElement.dataset.film=stock;
}
export function changeStock(value){
  stock=value;
  document.documentElement.dataset.film=stock;
  setStored(STORAGE_KEYS.film,value);
  window.dispatchEvent(new Event("film-change"));
}

// Diffusione dell'emulsione rossa solo attorno alle alte luci. La maschera
// si calcola a bassa risoluzione una volta, mai nel ciclo delle palpebre.
const developed=new Map();
export function expose(img){
  if(stock==="off")return img;
  const key=img.src+"#"+stock;
  if(developed.has(key))return developed.get(key);
  const c=document.createElement("canvas"), mask=document.createElement("canvas");
  mask.width=mask.height=144;
  const m=mask.getContext("2d",{willReadFrequently:true});
  m.drawImage(img,0,0,144,144);
  const pixels=m.getImageData(0,0,144,144), d=pixels.data;
  for(let i=0;i<d.length;i+=4){
    const light=d[i]*.32+d[i+1]*.53+d[i+2]*.15;
    d[i+3]*=Math.min(1,Math.max(0,(light-147)/76));
    d[i]=255; d[i+1]=67; d[i+2]=17;
  }
  m.putImageData(pixels,0,0);
  c.width=img.naturalWidth;c.height=img.naturalHeight;
  const ctx=c.getContext("2d");
  ctx.drawImage(img,0,0);
  ctx.globalCompositeOperation="screen";
  for(const [radius,strength] of [[.008,.26],[.029,.19]]){
    ctx.filter="blur("+c.width*radius+"px)";
    ctx.globalAlpha=strength*(stock==="rough"?1.5:1);
    ctx.drawImage(mask,0,0,c.width,c.height);
  }
  ctx.globalCompositeOperation="destination-in";
  ctx.filter="none";ctx.globalAlpha=1;
  ctx.drawImage(img,0,0);
  if(developed.size>=12)developed.delete(developed.keys().next().value);
  developed.set(key,c);
  return c;
}
