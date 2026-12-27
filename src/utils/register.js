// La regia legge il conto già chiuso. Non estrae premi né usa il generatore del gioco.
export function receiptTier(amount,paid,cancelled=false){
  if(cancelled || amount<=0)return {level:0,title:"Annullato"};
  if(amount<=paid)return {level:0,title:amount===paid?"Rimborso":"Recupero"};
  if(amount>=10000)return {level:5,title:"Fuori scala"};
  if(amount>=1000)return {level:4,title:"Jackpot"};
  if(amount>=Math.max(20,paid*4))return {level:3,title:"Colpo grosso"};
  if(amount>=Math.max(5,paid*2))return {level:2,title:"Bel colpo"};
  return {level:1,title:"Hai vinto"};
}

export function printKind(beat){
  if(beat.to<beat.from)return "loss";
  switch(beat.label){
    case "Oro":return "gold";
    case "Patto":case "GrattaMania":case "Controfirma":return "seal";
    case "Serie":return "serial";
    case "Maneki Neko":return "cat";
    default:return "normal";
  }
}
