// Banco numerico, non un bot della UI. Uso: node scripts/simula-ricchezza.mjs [partite=3000] [seme=9713] [v7|v8|v9]
// La generazione di mappe, biglietti, mani, piani avversari e prezzi è quella del gioco.
// Nessuna lettura del contenuto delle carte per scegliere la categoria o decidere la puntata.
import {BIOMES,BOSS_MIN_MONEY,BIOME_MODIFIERS} from "../src/data/biomes.js";
import {CARD_TYPES} from "../src/data/cards.js";
import {ENEMY_STATS,EFFECT_DAMAGE} from "../src/data/combat.js";
import {GRATTATORE_DEFS} from "../src/data/items.js";
import {generateMap} from "../src/utils/map.js";
import {generateCard,generateIntroCards,setteEMezzoPrize} from "../src/utils/card.js";
import {generateCombatCard,generateCombatHand} from "../src/utils/combat.js";
import {resolvePlayerCell,defenseAgainst} from "../src/utils/duelEffects.js";
import {cardPrice,itemPrice} from "../src/utils/shop.js";
import {ticketSettlement} from "../src/utils/ticketPlay.js";
import {bancoPayout} from "../src/utils/banco13.js";
import {bite,dragonTeeth} from "../src/utils/nightGames.js";
import {attackTerms} from "../src/components/broker/ledger.js";
import {SYMBOLS,spinResult,spinCost} from "../src/components/shop/slotMath.js";
import {roll,pick} from "../src/utils/random.js";
import {combatFloor,gainStamps,goldFactor,redeemGold} from "../src/utils/gold.js";
import {FIXED_WEAR} from "../src/utils/wear.js";

const version=process.argv[4]||"v9",modern=version!=="v7";
if(!["v7","v8","v9"].includes(version))throw Error("Usa v7, v8 o v9");
const stamps=[0,1,2].map(goldRedeemed=>goldFactor({goldRedeemed,goldStamps:3}));
const originalRandom=Math.random;
const samples=Number(process.argv[2]||3000), seed=Number(process.argv[3]||9713);
if(!Number.isSafeInteger(samples)||samples<1||!Number.isSafeInteger(seed)) throw Error("Partite o seme non validi");
function seeded(x){
  return ()=>{
    x=(x+0x6d2b79f5)|0;
    let r=Math.imul(x^x>>>15,1|x);
    r^=r+Math.imul(r^r>>>7,61|r);
    return ((r^r>>>14)>>>0)/4294967296;
  };
}
const percent=(x,n=samples)=>n?(100*x/n).toFixed(1)+"%":"—";
const at=(sorted,p)=>sorted.length?Math.round(sorted[Math.floor((sorted.length-1)*p)]):"—";
const sorted=a=>a.sort((x,y)=>x-y);
const fights={ladro:"Ladro",miniboss:"Mini Boss",poliziotto:"Poliziotto",spacciatore:"Spacciatore"};
const cards=Object.fromEntries(CARD_TYPES.map(c=>[c.id,c]));
const button=GRATTATORE_DEFS.bottone;
const health=p=>p.nails.reduce((s,n)=>s+n,0);
function hurt(p,n=1){
  for(let i=0;n>0 && i<5;i++){
    const d=Math.min(n,p.nails[i]);
    p.nails[i]-=d;n-=d;
    if(!p.nails[i])p.wear[i]=0;
  }
}
function heal(p,count,revive){
  for(let i=0;i<5 && count;i++)if(p.nails[i] && p.nails[i]<4){
    p.nails[i]=4;p.wear[i]=0;count--;
  }
  if(revive)for(let i=0;i<5 && count;i++)if(!p.nails[i]){p.nails[i]=4;count--}
}
// Semplificazione delle cinque unghie normali, mano attiva sul primo dito vivo.
function rub(p){
  const i=p.nails.findIndex(Boolean);
  if(i>=0 && ++p.wear[i]>=FIXED_WEAR){p.wear[i]=0;hurt(p)}
}
function opening(card){
  if(card.mechanic==="collect"){
    let sum=0;
    for(const c of card.cells){if(c.isStop)return 0;sum+=c.value;if(sum>=55)break}
    return sum;
  }
  if(card.mechanic==="setteemezzo"){
    let sum=0;
    for(const c of card.cells){sum+=c.value;if(sum>7.5)return 0;if(sum>card.bancoTotal)return setteEMezzoPrize(sum)}
    return 0;
  }
  if(card.mechanic==="trap"){
    let s={gold:0,heat:0};
    for(const t of dragonTeeth(card).filter(t=>!t.smoke)){
      s=bite(s,t);if(s.heat>=2||s.loot>=40||(s.heat&&s.loot))break;
    }
    return s.loot;
  }
  return card.prize;
}
// Risoluzione sintetica del duello. Si vede la categoria della mano e l'ordine nemico.
// Tempismo fissato per confrontare politiche economiche a parità di abilità.
function quality(){const r=Math.random();return r<.45?2:r<.9?1:0}
const ATK="COMBATTIMENTO",DEF="DIFESA",PAY="DENARO";
function duel(p,name,elite){
  const stats=ENEMY_STATS[name],max=Math.round(stats.hp*(elite?1.4:1));
  let hp=max,loot=0;
  for(let turn=1;turn<=40 && hp>0 && health(p);turn++){
    let shield=0,damage=0,attacks=0;
    const strike=n=>{hp-=Math.max(0,n-shield);shield=Math.max(0,shield-n)};
    const hand=generateCombatHand(9),plan=generateCombatCard(false,name).cells;
    const fury=Math.max(0,turn-2);
    for(let i=0;i<plan.length && hp>0 && health(p);i++){
      const e=plan[i],a=attackTerms(e,fury,elite);
      let block=false,parry=0;
      if(i<3){
        const defend=e.category===ATK && !a.stealsMoney && hp>22 && (a.baseSteps>1 || health(p)<9);
        const takeMoney=i===0 && !fury && e.category!==ATK && health(p)>7;
        const order=defend?[DEF,ATK,PAY]:takeMoney?[PAY,ATK,DEF]:[ATK,PAY,DEF];
        const cat=order.find(k=>hand.some(c=>c.category===k));
        const [c]=hand.splice(hand.findIndex(c=>c.category===cat),1);
        const damaged=p.nails.some(n=>n>0 && n<4);
        rub(p);
        if(cat===ATK){
          const q=quality(),n=Math.round(EFFECT_DAMAGE[c.effect]*[.5,1,1.4][q]);
          if(c.effect==="berserk")hurt(p);
          if(c.effect==="stealMoney")loot+=c.value;
          attacks++;damage+=n;strike(n);
          if(attacks===3)strike(Math.round(damage*.25))
        }else if(cat===DEF){
          if(version==="v9"){
            const action=resolvePlayerCell(c,{damaged,loot});
            const defense=defenseAgainst(action,e);
            if(action.heals)heal(p,action.heals,false);
            loot+=action.loot||0;
            block=defense==="guard";
            if(defense==="timed")parry=quality();
          }else if(c.effect==="fortress"){block=true;loot=Math.max(0,loot-c.cost)}
          else if(c.effect==="adrenaline"){
            // v7/v8 pagavano 12 € a unghie sane senza neanche tentare la parata.
            if(p.nails.some(n=>n>0 && n<4))heal(p,1,false);else loot+=12;
          }else if(e.category===ATK)parry=quality();
        }else{
          const money=c.effect==="gamble"?(roll(.5)?c.value:-c.cost)
            :c.effect==="freeCard"?pick([0,0,8,12,20]):c.value;
          loot=Math.max(0,loot+money);
          if(c.effect==="allIn")shield+=c.cost;
        }
      }
      if(hp<=0||!health(p))break;
      if(e.category===DEF)shield+=Math.round(stats.shieldPerDef*(elite?1.3:1));
      else if(e.category===PAY){if(!fury)hp=Math.min(max,hp+Math.round((e.value||20)*.35))}
      else if(!block){
        if(parry===2)strike(14);
        else if(a.stealsMoney)loot=Math.max(0,loot-Math.round(a.stealVal*(parry ? .5 : 1)));
        else hurt(p,parry?1:a.baseSteps);
      }
    }
  }
  if(hp>0||!health(p))return false;
  if(!Number.isFinite(loot+hp))throw Error("Effetto di combattimento non simulato");
  const dead=p.nails.indexOf(0);
  if(dead>=0)p.nails[dead]=4;
  const boss=name===BIOMES[p.biome].boss;
  const type=boss?"boss":name==="Mini Boss"?"miniboss":Object.keys(fights).find(k=>fights[k]===name);
  const min=combatFloor(type,p.biome);
  if(modern)p.goldStamps=gainStamps(p,{type,elite});
  const pay=(modern?Math.max(min,loot):loot)*(elite?2:1);
  p.money+=pay;p.battles++;if(!pay)p.empty++;
  return true;
}
function shop(p,row,risky,fortune){
  const biome=p.biome;
  const canBank=row>=5 || biome===2;
  for(let i=0;i<2;i++){
    const id=risky && row>=6 && p.money>=250 && i===1?"maledetto":
      canBank && p.money>=55?"tredici":"ruota";
    const paid=cardPrice(p,biome,cards[id]);
    const cost=paid+itemPrice(p,biome,button.cost);
    if(p.money<cost || (id==="ruota"&&p.money<25))return;
    p.money-=cost;
    const card=generateCard(id,fortune);
    let payout=card.prize;
    if(id==="tredici"){
      const t=card.table13;
      payout=bancoPayout(t,13,risky?t.credit:0);
    }
    const raw=Math.round(payout*(1+button.value));
    if(modern){
      const {total,nextWins}=ticketSettlement(raw,id,{player:p,currentBiome:biome,returnScreen:"shop",paid});
      p.money+=total;
      p.consecutiveWins=nextWins||0;
      Object.assign(p,redeemGold(p,total));
    }else{
      // Regole storiche v7 senza modificatori opzionali. Ogni premio alimentava la serie.
      const wind=BIOME_MODIFIERS[biome].prizeBoost||0;
      p.consecutiveWins=raw?p.consecutiveWins+1:0;
      p.money+=Math.round(Math.round(raw*(1+wind))*(1+Math.floor(p.consecutiveWins/3)*.1));
    }
  }
}
function simulate(risky){
  // Intro stimata, il Bottone protegge il biglietto di livello più alto.
  const cards=generateIntroCards().sort((a,b)=>b.tier-a.tier);
  const p={money:Math.max(...cards.map((c,i)=>Math.round(opening(c)*(i?1:1+button.value)))),
    goldStamps:0,goldRedeemed:0,nails:[4,4,4,4,4],wear:[0,0,0,0,0],consecutiveWins:0,balances:[],battles:0,empty:0,refused:[]};
  for(let i=0;i<12;i++)rub(p);
  for(const [biome,{boss}] of BIOMES.entries()){
    p.biome=biome;
    const {rows,connections}=generateMap(biome);
    const gate=BOSS_MIN_MONEY[boss],mod=BIOME_MODIFIERS[biome];
    let passed=false;
    for(let pass=0;pass<3&&!passed;pass++){
      let prev=rows[0][0];
      for(const row of rows.slice(1,-1)){
        const rank=n=>{
          if(n.type==="locanda"&&health(p)<12&&p.money>=22)return 10;
          if(n.type==="tabaccaio"&&p.money>=25)return 9;
          if(n.type==="locanda"&&health(p)<16&&p.money>=22)return 7;
          if(fights[n.type])return (n.elite?6:5)+(n.type==="miniboss" ? .5 : 0);
          return 0;
        };
        const options=row.filter(n=>connections[prev.id].includes(n.id)&&!n.secret);
        if(!options.length)throw Error("Nessuna tappa consentita");
        const n=options.sort((a,b)=>rank(b)-rank(a))[0];
        // Il gioco conta la casella iniziale e avanza prima di aprire il negozio.
        if(n.type==="tabaccaio"){
          const currentRow=n.row+1;
          const fortune=!pass && currentRow<mod.startFortuneTurns?mod.startFortune:0;
          shop(p,currentRow,risky,fortune);
        }
        if(n.type==="locanda" && p.money>=22 && health(p)<16){
          p.money-=22;heal(p,2,true);p.wear.fill(0);
        }
        if(fights[n.type] && !duel(p,fights[n.type],!!n.elite))return {...p,out:"ko"};
        prev=n;
      }
      if(p.money<gate){p.refused[biome]=true;continue}
      if(!duel(p,boss,false))return {...p,out:"ko"};
      passed=true;p.balances.push(p.money);
    }
    if(!passed)return {...p,out:"limite"};
  }
  return {...p,out:"fine"};
}
const results=SYMBOLS.flatMap(a=>SYMBOLS.flatMap(b=>SYMBOLS.map(c=>spinResult([a,b,c]))));
const rtp=results.reduce((a,r)=>a+r.prize,0)/(spinCost*results.length);
console.log("Slot · ritorno medio", (100*rtp).toFixed(2)+"%", "sulle",results.length,"combinazioni equiprobabili.");
console.log(version+(modern?" · Timbri "+stamps.join("/"):""));
console.log(samples,"partite per strategia · seme",seed);
console.log("Modello di confronto, non probabilità reali di vittoria. Percorsi legali, massimo 3 giri per zona.");
console.log("Intro stimata, 12 grattate dopo la protezione del Bottone. Le simulazioni non eseguono l’interfaccia.");
console.log("Duelli sintetici con mani e avversari generati dal gioco, 5 dita normali, tempismo 45% perfetto / 45% buono.");
console.log("Cure da €22 quando servono. Due acquisti al massimo per visita con Bottone, Ruota se Banco 13 non disponibile.");
console.log("I KO rappresentano i duelli persi nel modello, il limite di giri non è una morte. Nessun limite di 3 giri nel gioco.");
console.log("I risultati v7 ricostruiscono le regole dei premi precedenti sullo stesso modello di percorso e condotta.");
console.log("Esclusi altri eventi, impianti, abilità extra, debiti, reliquie, pedine, GrattaMania, slot, raddoppio e salvataggi.");
for(const risky of [false,true]){
  const runs=Array.from({length:samples},(_,i)=>{
    Math.random=seeded(seed+i*7919);
    try{return simulate(risky)}finally{Math.random=originalRandom}
  });
  if(runs.some(r=>!Number.isFinite(r.money)||r.money<0))throw Error("Errore di saldo");
  const ends=runs.filter(r=>r.out==="fine"),ko=runs.filter(r=>r.out==="ko");
  console.log("\n",risky?"Rischio · Banco 13 tutto sul 13, Maledetto con riserva":"Incasso · Banco 13 senza puntata");
  console.log("Quartiere | superato / partite | respinti ≥1 volta / partite | saldo dopo il boss (P10 / P50 / P90)");
  for(const [i,b] of BIOMES.entries()){
    const data=sorted(runs.flatMap(r=>r.balances.slice(i,i+1)));
    console.log(b.name,percent(data.length),percent(runs.filter(r=>r.refused[i]).length),...[.1,.5,.9].map(q=>at(data,q)));
  }
  console.log("Vinte",ends.length+"/"+samples,"KO",percent(ko.length),"limite di giri",percent(samples-ends.length-ko.length),
    "duelli vinti a €0",percent(runs.reduce((a,r)=>a+r.empty,0),runs.reduce((a,r)=>a+r.battles,0)));
  if(modern)console.log("Almeno 3 riscossioni",percent(runs.filter(r=>r.goldRedeemed>=3).length));
  for(const t of [1000,2500,5000,10000,20000]){
    const rich=ends.filter(r=>r.money>=t).length;
    console.log("Finale ≥ €"+t,rich+"/"+samples,percent(rich),"su tutte,",percent(rich,ends.length),"sulle vinte");
  }
}
