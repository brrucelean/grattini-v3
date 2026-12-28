import {fmtMoney} from "../../utils/money.js";

export const PLAY_URL = "https://brrucelean.github.io/grattini-v3/";
const euro = n => "€" + fmtMoney(n || 0);

// Solo campi già visibili nel riepilogo. Nessun identificativo del giocatore.
export function endStory({stats, title, district, peak, cause, balance}) {
  const won = Array.isArray(stats);
  const rows = won ? Object.fromEntries(stats) : null;
  const amount = euro(won ? balance : peak);
  return {
    result: won ? title : "FINE CORSA",
    amount, label: won ? "Cassa finale" : "Picco in partita",
    detail: won ? "Unghie rimaste" : "Quartiere",
    value: won ? rows["UNGHIE VIVE"] : district,
    line: won ? "Ho battuto tutti i boss." : cause,
    rows:[
      ["Biglietti grattati", won ? rows["BIGLIETTI GRATTATI"] : stats.cardsScratched],
      ["Duelli vinti", won ? rows["DUELLI VINTI"] : stats.combatsWon],
      ["Combo", won ? rows.COMBO : stats.combosFired],
      ["Miglior premio", won ? String(rows["MIGLIOR PREMIO"] ?? "€0").replace(".",",") : euro(stats.bestPrize)],
    ].map(([label, value]) => [label,String(value ?? 0)])
  };
}

// Rendering locale. La stampa usa il ritratto già incluso nel gioco e il suo font.
// Nessun numero casuale, per non alterare la sequenza della partita.
export function printStory(story, portrait) {
  const canvas=document.createElement("canvas");
  canvas.width=1080;
  canvas.height=1920;
  const c=canvas.getContext("2d");
  const ink="#121735", violet="#713494", white="#f5f2ff";
  function gradient(g,...colors){
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function write(text,x,y,size,color=ink,align="center",max=900) {
    c.font=size+"px Tiny5,monospace";
    c.textAlign=align;
    c.textBaseline="middle";
    c.fillStyle=color;
    c.fillText(text,x,y,max);
  }
  function spark(x,y,r,color) {
    rect(x-r/4,y-r,r/2,2*r,color);
    rect(x-r,y-r/4,2*r,r/2,color);
    rect(x-r/2,y-r/2,r,r,color);
  }
  const foil=gradient(c.createLinearGradient(120,0,960,0),"#99bfff","#ebdfff","#dcaeff","#a7d6ff","#fff2fd","#ffaacb","#aaa8ff");
  rect(0,0,1080,1920,gradient(c.createRadialGradient(650,690,20,530,800,1150),"#543274","#192560","#080c26","#040618"));
  // Filigrana a onde, come la carta valori.
  c.strokeStyle="#b194ff31";c.lineWidth=1.5;
  for(let i=-16;i<94;i++){
    c.beginPath();c.moveTo(0,i*27);
    c.bezierCurveTo(340,i*15+90,770,i*40-350,1080,i*24+120);
    c.stroke();
  }
  write("GRATTINI",540,219,157,"#552880");
  write("GRATTINI",540,208,157,foil);
  spark(128,205,27,white);spark(952,205,27,white);

  // Carta termica strappata su entrambe le estremità.
  c.save();
  c.beginPath();
  for(let x=100;x<980;x+=20){c.lineTo(x,340);c.lineTo(x+10,330)}
  for(let x=980;x>100;x-=20){c.lineTo(x,1580);c.lineTo(x-10,1590)}
  c.closePath();
  c.shadowColor="#020416";c.shadowBlur=36;c.shadowOffsetY=24;
  c.fillStyle=gradient(c.createLinearGradient(100,0,980,0),"#d3d8f6","#f7f6ff","#fff5fa","#e0e4ff");c.fill();
  c.shadowColor="transparent";c.clip();
  for(let y=330;y<1590;y+=5)rect(100,y,880,1,"#30347d11");
  write("RICEVITORIA",149,402,39,ink,"left");
  write("SCONTRINO FINALE",931,402,39,ink,"right");
  rect(144,451,792,375,ink);
  c.save();
  c.beginPath();c.rect(150,457,780,363);c.clip();
  rect(150,457,780,363,gradient(c.createRadialGradient(374,680,3,374,680,535),"#da71b5","#492679","#15193f","#0b1232"));
  for(let i=0;i<24;i++){
    c.beginPath();c.moveTo(341,659);
    c.arc(341,659,760,i*Math.PI/12,(i+.5)*Math.PI/12);
    c.fillStyle="#97a4ff16";c.fill();
  }
  if(portrait)c.drawImage(portrait,135,472,366,366);
  spark(479,527,14,white);spark(205,605,8,white);spark(881,761,14,foil);
  write(story.label.toUpperCase(),696,555,39,"#d1d9ff","center",395);
  write(story.amount,696,652,101,white,"center",405);
  c.restore();

  c.save();c.translate(540,839);c.rotate(-.048);
  rect(-314,-49,628,98,ink);
  rect(-306,-41,612,82,foil);
  write(story.result,0,0,66,ink,"center",575);c.restore();
  write(story.line,540,958,51,violet,"center",785);
  const dash=y=>{for(let x=146;x<929;x+=23)rect(x,y,13,3,"#44427199")};
  dash(1013);
  [...story.rows,[story.detail,story.value]].forEach(([key,value],i)=>{
    const y=1070+i*76;
    write(key,150,y,48,ink,"left",445);
    write(value,930,y,51,i===4?violet:ink,"right",i===4?469:316);
  });
  dash(1430);
  for(let x=264,i=0;x<811;i++){
    const w=[3,9,4,12,6,3,3,9,9,5,4][i%11];
    rect(x,1473,w,62,ink);x+=w+5;
  }
  c.restore();
  write("Soldi finti. Quanto resisti tu?",540,1679,49,white);
  write(PLAY_URL.slice(8,-1),540,1763,50,foil);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("PNG non disponibile")),"image/png"));
}
