// Banco numerico, non un bot della UI. Uso: node scripts/simula-ricchezza.mjs [partite=3000] [seme=9713] [v7|v8|v9|v10|v11|v12] [storico|esordiente|abituale|esperto|tutti] [storico|audit] [riserva|busta|incasso|rischio] [base|vizi|cauto|sempre|parata|ripicca|terzo|doppia|oro|firma|tutte]
// Esempio: node scripts/simula-ricchezza.mjs 3000 9713 v12 abituale audit riserva terzo
// Senza argomenti v11, abituale, audit, riserva, vizi. Le edizioni precedenti conservano il profilo storico.
// La generazione di mappe, biglietti, mani, piani avversari e prezzi è quella del gioco.
// Nessuna lettura del contenuto delle carte per scegliere la categoria o decidere la puntata.
import {availableCash,sealEnvelope,breakSeal,enterBoss} from "../src/utils/counter.js";
import {policies as legacyPolicies,extraPolicies,chooseAfterBoss,collect} from "./scelte-v11.mjs";
import {viceAttack,viceCounter,viceFortune} from "../src/utils/vices.js";
import {resetFever} from "../src/utils/mania.js";
import {BIOMES,BOSS_MIN_MONEY,BIOME_MODIFIERS} from "../src/data/biomes.js";
import {CARD_TYPES} from "../src/data/cards.js";
import {ENEMY_STATS,EFFECT_DAMAGE} from "../src/data/combat.js";
import {buttonPrize} from "../src/utils/grattatore.js";
import {GRATTATORE_DEFS} from "../src/data/items.js";
import {generateMap} from "../src/utils/map.js";
import {historicBalance} from "./stampa-storica.mjs";
import {generateCard,generateIntroCards,setteEMezzoPrize} from "../src/utils/card.js";
import {generateCombatCell,generateEnemyCombatCell} from "../src/utils/combat.js";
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
import {roundMoney} from "../src/utils/money.js";

const version=process.argv[4]||"v11",modern=version!=="v7";
const policies=version==="v12"?{...legacyPolicies,...extraPolicies}:legacyPolicies;
const current=version==="v11"||version==="v12",hasButtonBonus=current||version==="v10";
if(!current&&!["v7","v8","v9","v10"].includes(version))throw Error("Usa v7, v8, v9, v10, v11 o v12");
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
const withButton=amount=>hasButtonBonus ? buttonPrize(amount,button.value) : Math.round(amount*(1+button.value));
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
// Profili illustrativi, non dati osservati. La barra percorre 1,45 larghezze
// al secondo (boss 1,75). Per centrare il verde l'errore dev'essere entro il
// 6% di una larghezza, per raggiungere almeno il giallo entro il 24%.
// Modelliamo l'errore temporale centrato con una logistica di scala s (ms):
// P(|errore| <= t) = tanh(t/(2s)). Il 5% delle prove è un errore distratto.
// Le soglie sono precalcolate per usare un solo sorteggio come nelle serie
// precedenti. Il profilo storico resta indipendente dalla velocità del boss.
const profiles={storico:null,esordiente:110,abituale:65,esperto:37};
const timing=process.argv[5]||(current?"abituale":"storico");
const mode=process.argv[6]||(!current&&timing==="storico"?"storico":"audit");
if(timing!=="tutti" && !Object.hasOwn(profiles,timing))throw Error("Profilo di tempismo non valido");
if(!["storico","audit"].includes(mode))throw Error("Modello non valido");
const audit=mode==="audit";
const requested=process.argv[7]||(current?"riserva":null), scenario=process.argv[8]||"vizi";
if(requested&&!["riserva","busta","incasso","rischio"].includes(requested))throw Error("Strategia non valida");
if(!current && (process.argv[8]||requested==="busta"))throw Error("Busta e scelte richiedono v11");
if(current&&!audit)throw Error("v11 richiede il modello audit");
if(scenario!=="tutte"&&!Object.hasOwn(policies,scenario))throw Error("Scelta non valida");
function thresholds(scale,speed){
  if(scale===null)return [.45,.9];
  return [.06,.24].map(width=>.95*Math.tanh(width*1000/(2*speed*scale)));
}
function quality([green,yellow]){
  const r=Math.random();
  return r<green?2:r<yellow?1:0;
}
const timings=Object.fromEntries(Object.entries(profiles).map(([name,scale])=>[name,{
  ordinary:thresholds(scale,1.45),boss:thresholds(scale,1.75)
}]));
const ATK="COMBATTIMENTO",DEF="DIFESA",PAY="DENARO";
function duel(p,name,elite){
  const stats=ENEMY_STATS[name],max=Math.round(stats.hp*(elite?1.4:1));
  const boss=name===BIOMES[p.biome].boss;
  const accuracy=boss?p.timing.boss:p.timing.ordinary;
  let hp=max,loot=0;
  for(let turn=1;turn<=40 && hp>0 && health(p);turn++){
    let shield=0,damage=0,attacks=0;
    const strike=n=>{hp-=Math.max(0,n-shield);shield=Math.max(0,shield-n)};
    // Le versioni storiche v7–v12 pescavano senza i vincoli tattici di Beta 2.
    const hand=Array.from({length:9},generateCombatCell);
    const plan=Array.from({length:name==="Il Napoletano"?4:3},()=>generateEnemyCombatCell(name));
    const fury=Math.max(0,turn-2);
    for(let i=0;i<plan.length && hp>0 && health(p);i++){
      const e=plan[i],a=attackTerms(e,fury,elite);
      let block=false,parry=0;
      if(i<3){
        const defend=e.category===ATK && !a.stealsMoney && hp>22 && (a.baseSteps>1 || health(p)<9 || p.policy?.parry);
        const takeMoney=i===0 && !fury && e.category!==ATK && health(p)>7;
        const order=defend?[DEF,ATK,PAY]:takeMoney?[PAY,ATK,DEF]:[ATK,PAY,DEF];
        const cat=order.find(k=>hand.some(c=>c.category===k));
        const [c]=hand.splice(hand.findIndex(c=>c.category===cat),1);
        const damaged=p.nails.some(n=>n>0 && n<4);
        rub(p);
        if(cat===ATK){
          const q=quality(accuracy),n=viceAttack(p,Math.round(EFFECT_DAMAGE[c.effect]*[.5,1,1.4][q]));
          if(c.effect==="berserk")hurt(p);
          if(c.effect==="stealMoney")loot+=c.value;
          attacks++;damage+=n;strike(n);
          if(attacks===3)strike(Math.round(damage*.25))
        }else if(cat===DEF){
          if(version==="v9" || hasButtonBonus){
            const action=resolvePlayerCell(c,{damaged,loot});
            const defense=defenseAgainst(action,e);
            if(action.heals)heal(p,action.heals,false);
            loot+=action.loot||0;
            block=defense==="guard";
            if(defense==="timed")parry=quality(accuracy);
          }else if(c.effect==="fortress"){block=true;loot=Math.max(0,loot-c.cost)}
          else if(c.effect==="adrenaline"){
            // v7/v8 pagavano 12 € a unghie sane senza neanche tentare la parata.
            if(p.nails.some(n=>n>0 && n<4))heal(p,1,false);else loot+=12;
          }else if(e.category===ATK)parry=quality(accuracy);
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
        if(parry===2)strike(viceCounter(p));
        else if(a.stealsMoney)loot=Math.max(0,loot-Math.round(a.stealVal*(parry ? .5 : 1)));
        else hurt(p,parry?1:a.baseSteps);
      }
    }
  }
  if(hp>0||!health(p)){
    // Il limite tecnico di 40 turni del banco non è una sconfitta in gioco.
    p.stalled=!!health(p);
    p.atBoss=boss;
    return false;
  }
  if(!Number.isFinite(loot+hp))throw Error("Effetto di combattimento non simulato");
  const dead=p.nails.indexOf(0);
  if(dead>=0)p.nails[dead]=4;
  const type=boss?"boss":name==="Mini Boss"?"miniboss":Object.keys(fights).find(k=>fights[k]===name);
  const min=combatFloor(type,p.biome);
  if(modern)p.goldStamps=gainStamps(p,{type,elite});
  const pay=(modern?Math.max(min,loot):loot)*(elite?2:1);
  p.money+=pay;p.battles++;if(!pay)p.empty++;
  return true;
}
function shop(p,row,strategy,fortune){
  const biome=p.biome;
  const canBank=row>=5 || biome===2;
  const gate=BOSS_MIN_MONEY[BIOMES[biome].boss];
  // La strategia intermedia usa soltanto informazioni pubbliche.
  const budget=strategy==="riserva"||strategy==="busta";
  const curseThreshold=budget
    ? gate+cardPrice(p,biome,cards.maledetto)+itemPrice(p,biome,button.cost)
    : 250;
  for(let i=0;i<2;i++){
    const id=strategy!=="incasso" && row>=6 && p.money>=curseThreshold && i===1?"maledetto":
      canBank && p.money>=55?"tredici":"ruota";
    const paid=cardPrice(p,biome,cards[id]);
    const cost=paid+itemPrice(p,biome,button.cost);
    if(p.money<cost || (id==="ruota"&&p.money<25))return;
    // La busta limita solo gli acquisti. La locanda e le perdite non sono bloccate.
    if(strategy==="busta"){
      // Riapri se una spesa esterna ha già eroso la riserva, altrimenti sigilla.
      Object.assign(p,p.money<gate?breakSeal(p):sealEnvelope(p,biome));
      if(availableCash(p)<cost){
        p.envelopeStopped=true;
        return;
      }
    }
    p.money=audit?roundMoney(p.money-cost):p.money-cost;
    // Il Bottone è esaurito dopo ciascun biglietto. Acquisto a mani nude,
    // poi lo si impugna per grattare. Le due letture di Scaramanzia differiscono.
    const card=generateCard(id,fortune+viceFortune(p),0,false,historicBalance);
    if(current){p.fortune=fortune;p.equippedGrattatore=button;}
    let payout=card.prize;
    if(id==="tredici"){
      const t=card.table13;
      const bet=strategy==="rischio" || (budget && p.money>=gate);
      payout=bancoPayout(t,13,bet?t.credit:0);
    }
    const raw=withButton(payout);
    if(modern){
      const {total,nextWins}=ticketSettlement(raw,id,{player:p,currentBiome:biome,returnScreen:"shop",paid});
      if(current){
        collect(p,{...card,paid},total,nextWins);
        if(!health(p))return;
        continue;
      }
      p.money=audit?roundMoney(p.money+total):p.money+total;
      // Rifiutare GrattaMania dopo il premio azzera la serie, non il bonus
      // già riscosso. Non si può rifiutare e continuare a salire fino a +50%.
      p.consecutiveWins=audit && nextWins>=3 ? 0 : nextWins||0;
      Object.assign(p,redeemGold(p,total));
    }else{
      // Regole storiche v7 senza modificatori opzionali. Ogni premio alimentava la serie.
      const wind=BIOME_MODIFIERS[biome].prizeBoost||0;
      p.consecutiveWins=raw?p.consecutiveWins+1:0;
      p.money+=Math.round(Math.round(raw*(1+wind))*(1+Math.floor(p.consecutiveWins/3)*.1));
    }
  }
}
function shouldFight(n){
  if(!fights[n.type])return false;
  if(!audit || n.angry)return true;
  // Il bot non denuncia lo Spacciatore, quindi se è tranquillo può
  // solo comprare o andarsene. Al Poliziotto rifiuta sempre la multa.
  if(n.type==="spacciatore")return false;
  if(n.type==="poliziotto")return !roll(.45);
  return true;
}
function simulate(strategy,profile,policy){
  // Intro stimata, il Bottone protegge il biglietto di livello più alto.
  const cards=generateIntroCards(3,0,historicBalance).sort((a,b)=>b.tier-a.tier);
  const p={timing:timings[profile],money:Math.max(...cards.map((c,i)=>i ? Math.round(opening(c)) : withButton(opening(c)))),
    goldStamps:0,goldRedeemed:0,nails:[4,4,4,4,4],wear:[0,0,0,0,0],consecutiveWins:0,balances:[],battles:0,empty:0,refused:[]};
  if(current)Object.assign(p,{policy,vices:[],maxMania:0,stampGains:0,refunds:0});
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
          shop(p,currentRow,strategy,fortune);
          if(!health(p))return {...p,out:"ko",maniaKo:true};
        }
        if(n.type==="locanda" && p.money>=22 && health(p)<16){
          p.money-=22;heal(p,2,true);p.wear.fill(0);
          if(current)Object.assign(p,resetFever(p));
        }
        if(shouldFight(n) && !duel(p,fights[n.type],!!n.elite))return {...p,out:p.stalled?"stallo":"ko"};
        prev=n;
      }
      if(p.money<gate){p.refused[biome]=true;continue}
      if(strategy==="busta")Object.assign(p,enterBoss(p));
      if(!duel(p,boss,false))return {...p,out:p.stalled?"stallo":"ko"};
      passed=true;p.balances.push(p.money);
      if(current&&biome<BIOMES.length-1)chooseAfterBoss(p);
    }
    if(!passed)return {...p,out:"limite"};
  }
  return {...p,out:"fine"};
}
const results=SYMBOLS.flatMap(a=>SYMBOLS.flatMap(b=>SYMBOLS.map(c=>spinResult([a,b,c]))));
const rtp=results.reduce((a,r)=>a+r.prize,0)/(spinCost*results.length);
console.log("Slot · ritorno medio", (100*rtp).toFixed(2)+"%", "sulle",results.length,"combinazioni equiprobabili.");
console.log(version+(modern?" · Timbri "+stamps.join("/"):""),"· modello",mode);
console.log(samples,"partite per strategia e profilo · seme",seed);
console.log("Modello di confronto. Non misura probabilità reali di vittoria. Percorsi legali, massimo 3 giri per zona.");
console.log("Intro stimata, 12 grattate a usura fissa dopo la protezione del Bottone. Cinque dita ordinarie, usa la prima viva.");
console.log("Camera Media da €22 quando serve. Fino a due biglietti per visita, ciascuno con Bottone. Ruota se Banco 13 non disponibile.");
console.log("Il KO è la fine delle unghie. I limiti di 3 giri o 40 turni di duello appartengono solo al modello.");
if(audit)console.log("Spacciatore tranquillo saltato. Multa del Poliziotto rifiutata, duello nel 55% dei casi. Se nervosi si combatte sempre.");
else console.log("Approssimazioni storiche: ogni Poliziotto e Spacciatore avvia un duello. La serie continua oltre la terza vincita.");
if(audit && modern && !current)console.log("GrattaMania rifiutata con azzeramento della serie. Arrotondamenti del negozio al centesimo.");
if(hasButtonBonus)console.log("Bottone con almeno €1 di bonus sulle vincite. Nessun uso delle combinazioni di oggetti e degli attrezzi da duello.");
if(!modern)console.log("v7 ricostruita con le vecchie regole dei premi sullo stesso modello di percorso e condotta.");
if(current){
  console.log("Vizi offerti dopo i primi tre boss, nessuna eredità. Se manca un Vizio prioritario si rifiuta. Fortuna del quartiere stimata.");
  console.log("Compra a mani nude, gratta con Bottone. GrattaMania, petali, timbri e serie seguono la logica di gioco.");
  if(requested==="busta")console.log("Busta attiva al banco se la soglia è raggiunta. Riaperta se il saldo non la copre. Controllo sul costo combinato di biglietto e Bottone.");
}
console.log("Esclusi altri eventi, impianti, abilità extra, debiti, reliquie, pedine, pegni, slot, raddoppio e salvataggi.");
console.log("Ogni confronto riusa gli stessi semi iniziali. Gli esiti modificano le estrazioni successive e le mappe successive.");
console.log("Profili teorici. Errore logistico centrato con 5% di distrazioni, tranne il riferimento storico a quote fisse.");
const rates=([a,b])=>[a,b-a,1-b].map(p=>percent(p,1)).join("/");
for(const profile of timing==="tutti"?Object.keys(profiles):[timing]){
  const profileScale=profiles[profile];
  console.log("\nProfilo",profile,profileScale===null?"(fisso)":"(scala "+profileScale+" ms)");
  console.log("Verde/giallo/rosso · standard",rates(timings[profile].ordinary),"· boss",rates(timings[profile].boss));
  const choices=current?(scenario==="tutte"?Object.keys(policies):[scenario]):[null];
  for(const key of choices)for(const strategy of requested?[requested]:["incasso","rischio"])report(profile,strategy,key);
}
function report(profile,strategy,key){
  const runs=Array.from({length:samples},(_,i)=>{
    Math.random=seeded(seed+i*7919);
    try{return simulate(strategy,profile,policies[key])}finally{Math.random=originalRandom}
  });
  if(runs.some(r=>!Number.isFinite(r.money)||r.money<0))throw Error("Errore di saldo");
  const ends=runs.filter(r=>r.out==="fine"),ko=runs.filter(r=>r.out==="ko");
  const limits=runs.filter(r=>r.out==="limite").length;
  const stalled=runs.filter(r=>r.out==="stallo").length;
  console.log("\n",{
    incasso:"Incasso · Banco 13 senza puntata",
    rischio:"Rischio · Tutto sul 13, Maledetto da €250 di saldo",
    busta:"Busta · Riserva e nessun acquisto al banco che intacchi una soglia raggiunta",
    riserva:"Riserva · Tutto sul 13 o acquisto del Maledetto solo se resta la soglia del boss dopo la spesa",
  }[strategy]);
  if(current){
    console.log("Scelta",key,"·",policies[key].label);
    const count=f=>runs.filter(f).length;
    console.log("Run con timbri da Carta straccia",count(p=>p.stampGains),"con rimborso",count(p=>p.refunds),"con acquisti bloccati",count(p=>p.envelopeStopped));
    if(version==="v12")console.log("Con controfirma",count(p=>p.signs),"massimo ×8 raggiunto",count(p=>p.maxMania>=8));
    console.log("Patti risolti · run arrivate almeno a ×2",count(p=>p.maxMania>=2),"×3",count(p=>p.maxMania>=3),"×4",count(p=>p.maxMania>=4),"KO diretti da Mania",count(p=>p.maniaKo));
  }
  console.log("Quartiere | superato / partite | respinti ≥1 volta / partite | saldo dopo il boss (P10 / P50 / P90)");
  for(const [i,b] of BIOMES.entries()){
    const data=sorted(runs.flatMap(r=>r.balances.slice(i,i+1)));
    console.log(b.name,percent(data.length),percent(runs.filter(r=>r.refused[i]).length),...[.1,.5,.9].map(q=>at(data,q)));
  }
  console.log("Vinte",ends.length+"/"+samples,"KO",percent(ko.length),"limite di giri",percent(limits),"stallo",percent(stalled),
    "duelli vinti a €0",percent(runs.reduce((a,r)=>a+r.empty,0),runs.reduce((a,r)=>a+r.battles,0)));
  console.log("Conteggi · vittorie",ends.length,"KO prima del boss",ko.filter(r=>!r.atBoss).length,"KO al boss",ko.filter(r=>r.atBoss).length,"limite giri",limits,"limite turni",stalled);
  if(modern)console.log("Almeno 3 riscossioni",percent(runs.filter(r=>r.goldRedeemed>=3).length));
  for(const t of [1000,2500,5000,10000,20000]){
    const rich=ends.filter(r=>r.money>=t).length;
    console.log("Finale ≥ €"+t,rich+"/"+samples,percent(rich),"su tutte,",percent(rich,ends.length),"sulle vinte");
  }
}
