// Esperimento controllato, non dati di utenti. node scripts/simula-attuale.mjs 1000 421 abituale
// Ricavato da simula-ricchezza.mjs. Nessun cambiamento nelle versioni storiche.
// A parità di seme, le stesse mappe e i piani sono riproducibili. Le tecniche dipendono dalle mosse giocate.
// Le decisioni vedono soltanto seme e tecnica della carta, mai il fronte.
import {solvePower,solveTiles,solveWheel} from "./banco-arcade.mjs";
import {bossEffect,brokerOffer} from "../src/utils/bossRules.js";
import {createTokenState} from "../src/utils/tokens.js";
import {pathToFileURL} from 'node:url';
import {dealDuelHand, generateCombatCard} from '../src/utils/combat.js';
import {previewTactic} from '../src/utils/duelTactics.js';
import {cutPlan,resetSeries,TEAR_DAMAGE} from '../src/utils/cut.js';
import {extraPolicies,chooseAfterBoss,collect} from './scelte-v11.mjs';
import {shopStock} from '../src/components/shop/stock.js';
import {viceAttack,viceCounter,viceFortune} from "../src/utils/vices.js";
import {resetFever} from "../src/utils/mania.js";
import {BIOMES,BOSS_MIN_MONEY,BIOME_MODIFIERS} from "../src/data/biomes.js";
import {CARD_TYPES} from "../src/data/cards.js";
import {ENEMY_STATS} from "../src/data/combat.js";
import {buttonPrize} from "../src/utils/grattatore.js";
import {GRATTATORE_DEFS} from "../src/data/items.js";
import {generateMap} from "../src/utils/map.js";
import {generateCard,generateIntroCards,setteEMezzoPrize} from "../src/utils/card.js";
import {resolvePlayerCell,defenseAgainst} from "../src/utils/duelEffects.js";
import {cardPrice,itemPrice} from "../src/utils/shop.js";
import {ticketSettlement} from "../src/utils/ticketPlay.js";
import {bancoPayout} from "../src/utils/banco13.js";
import {bite,dragonTeeth} from "../src/utils/nightGames.js";
import {attackTerms} from "../src/components/broker/ledger.js";
import {roll} from "../src/utils/random.js";
import {combatFloor,gainStamps} from "../src/utils/gold.js";
import {FIXED_WEAR} from "../src/utils/wear.js";
import {roundMoney} from "../src/utils/money.js";
function seeded(x){
  return ()=>{
    x=(x+0x6d2b79f5)|0;
    let r=Math.imul(x^x>>>15,1|x);
    r^=r+Math.imul(r^r>>>7,61|r);
    return ((r^r>>>14)>>>0)/4294967296;
  };
}
const fights={ladro:"Ladro",miniboss:"Mini Boss",poliziotto:"Poliziotto",spacciatore:"Spacciatore"};
const cards=Object.fromEntries(CARD_TYPES.map(c=>[c.id,c]));
const button={id:"bottone",usesLeft:1,...GRATTATORE_DEFS.bottone};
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
  // Incasso della coppia, prima riserva nelle mani senza coppia.
  if(card.arcade){
    if(card.id==="ruota")return solveWheel(card.arcade);
    if(card.id==="mahjong")return solveTiles(card.arcade,4);
    if(card.id==="jackpotMix")return solvePower(card.arcade,"ritiro");
  }
  if(card.mechanic==="collect"){
    let sum=0;
    for(const c of card.cells){if(c.isStop)return 0;sum+=c.value;if(sum>=55)break}
    return sum;
  }
  if(card.mechanic==="setteemezzo"){
    let sum=0;
    for(const c of card.cells){sum+=c.value;if(sum>7.5)return 0;if(sum>card.bancoTotal)return setteEMezzoPrize(sum,card.bancoTotal,card.baseAward)}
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
// precedenti.
const profiles={esordiente:110,abituale:65,esperto:37};
function thresholds(scale,speed){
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
// Flussi indipendenti. Una grattata o un acquisto aggiuntivo non cambia le mappe successive.
function stream(seed,...coords){
  let x=seed;
  for (const n of coords) x=Math.imul(x ^ n,16777619);
  Math.random=seeded(x);
}
export const strategies={
  caso:{blind:true},
  rigida:{tactics:false,series:false},
  lettura:{tactics:true,series:false},
  serie:{tactics:true,series:true},
  scoperto:{tactics:true,series:true,useOffer:true},
  prudente:{tactics:true,series:true,stop:true},
  rammendo:{tactics:true,series:true,patch:true},
  colpo:{tactics:true,series:true,bet:true},
};
function choose(hand,context,tactics){
  const {move,previous,hp,shield,loot,danger,last}=context;
  // La regola fissa tenta la vecchia combo, altrimenti attacca.
  const preferred=last?"rilancio":previous?"affondo":"carica";
  const score=({mark,category})=>{
    if(!tactics)return mark===preferred?2:Number(category===ATK);
    const t=previewTactic({mark,category},context);
    const bonus=bossEffect(context.name,[...context.seen,{category}],context.turn,hp,context.max);
    if(bonus.cancelExtra && !danger)return 39;
    if(bonus.breakShield && !danger)return 38;
    if(bonus.shield && !danger && hp>22)return 4;
    if(category===DEF && danger && hp>20)return 45+Number(mark==="carica"&&!last);
    if(category===ATK)return 19+(t.bonus||0)-(t.pierce?0:Math.min(shield,19));
    if(t.direct)return t.direct+(t.cancel?18:0)+(hp<=t.direct?30:0);
    if(t.cancel && move.category===DEF && !last)return 16;
    if(category===PAY && !last && loot<10 && hp>38 && hand.some(c=>c.mark==="rilancio"))return 20;
    return category===PAY?8:1;
  };
  return hand.reduce((best,c,i)=>score(c)>score(hand[best])?i:best,0);
}
function duel(p,name,elite,bonus=0){
  const stats=ENEMY_STATS[name],max=Math.round(stats.hp*(elite?1.4:1))+bonus;
  const boss=name===BIOMES[p.biome].boss;
  const accuracy=boss?p.timing.boss:p.timing.ordinary;
  let hp=max,loot=0,played=[],table=[],spent=[];
  let turn=0;
  while(turn<40 && hp>0 && health(p)){
    turn++;
    p.turns++;
    if(boss)p.bossTurns++;
    let shield=0,damage=0,attacks=0;
    const strike=(n,pierce=false)=>{
      const absorbed=pierce?0:Math.min(n,shield);
      hp-=n-absorbed;shield-=absorbed;
    };
    stream(p.seed,1,p.biome,p.pass,p.row,turn);
    table=dealDuelHand(table,spent,boss);
    spent=[];
    const hand=table.filter(Boolean);
    played=[];
    stream(p.seed,2,p.biome,p.pass,p.row,turn);
    let plan=generateCombatCard(false,name).cells;
    const fury=Math.max(0,turn-2);
    if(boss && p.strategy.series && p.bossCut && plan[0].category===ATK && plan[1].category!==ATK){
      plan=cutPlan(plan);p.bossCut=false;p.cuts++;
    }
    for(let i=0;i<plan.length && hp>0 && health(p);i++){
      stream(p.seed,3,p.biome,p.pass,p.row,turn,i);
      const e=plan[i],a=attackTerms(e,fury,elite);
      const danger=e.category===ATK && !a.stealsMoney;
      let block=false,parry=0;
      if(i<3){
        const tear=boss && p.strategy.series && p.bossTear && danger;
        const move=tear?null:e;
        const ctx={name,max,turn,seen:played,previous:played.at(-1),move,loot,shield,last:i===2,fury,hp,danger:danger&&!tear};
        const index=p.strategy.blind?0:choose(hand,ctx,p.strategy.tactics);
        const [cell]=hand.splice(index,1);
        played.push(cell);
        spent.push(table.indexOf(cell));
        const effect=bossEffect(name,played,turn,hp,max);
        const t=previewTactic(cell,ctx);
        if(t.active)p.active++;
        p.plays++;
        loot-=t.cost||0;
        const r=resolvePlayerCell(cell,{loot,damaged:p.nails.some(n=>n>0&&n<4)});
        rub(p);
        if(r.self)hurt(p,r.self);
        if(r.heals)heal(p,r.heals,false);
        loot=Math.max(0,loot+(r.loot||0)+(t.cash||0));
        shield+=r.enemyShield||0;
        shield+=effect.shield;
        if(effect.breakShield)shield=0;
        if(effect.cancelExtra)plan=plan.slice(0,3);
        if(effect.direct)strike(effect.direct,true);
        loot+=effect.cash;
        if(tear){
          if(p.bossTear>1)strike(TEAR_DAMAGE,true);
          p.bossTear=0;p.tears++;
        }
        if(t.direct)strike(t.direct,true);
        const defense=defenseAgainst(r,move);
        block=defense==="guard";
        if(defense==="timed")parry=quality(accuracy);
        if(r.dmg && hp>0){
          const q=quality(accuracy);
          const n=viceAttack(p,Math.round(r.dmg*[.5,1,1.4][q]))+(t.bonus||0);
          attacks++;damage+=n;strike(n,t.pierce);
          if(attacks===3)strike(Math.round(damage*.25));
        }
        if(tear || t.cancel)continue;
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
    p.stalled=!!health(p);
    p.atBoss=boss;
    return false;
  }
  if(!Number.isFinite(loot+hp))throw Error("Effetto di combattimento non simulato");
  const dead=p.nails.indexOf(0);
  if(dead>=0)p.nails[dead]=4;
  const type=boss?"boss":name==="Mini Boss"?"miniboss":Object.keys(fights).find(k=>fights[k]===name);
  p.goldStamps=gainStamps(p,{type,elite});
  p.money+=Math.max(combatFloor(type,p.biome),loot)*(elite?2:1);
  p.battles++;
  if(boss)Object.assign(p,resetSeries(p));
  return true;
}
function applyPatches(p){
  while(p.strategy.patch&&p.items.length){
    const target=p.nails.findIndex(n=>n>0&&n<4);
    if(target<0)break;
    p.nails[target]++;p.wear[target]=0;p.items.shift();p.patches++;
  }
}
function shop(p,row,fortune){
  const gate=BOSS_MIN_MONEY[BIOMES[p.biome].boss];
  const stock=shopStock(p,p.biome,row,1).cards.map(c=>c.card.id);
  for(let i=0;i<2;i++){
    const rich=p.money>=gate;
    if(rich && p.strategy.stop)return;
    const ids=rich && p.strategy.bet && i===1?["maledetto","tredici","ruota"]:["tredici","ruota"];
    if(p.strategy.series && rich && (p.cutSeries?.length||0)<3){
      ids.push("miliardario","puzzle");
      ids.sort((a,b)=>Number(p.cutSeries?.includes(a)||0)-Number(p.cutSeries?.includes(b)||0));
    }
    const cost=id=>cardPrice(p,p.biome,cards[id])+itemPrice(p,p.biome,button.cost);
    const id=ids.find(k=>stock.includes(k) && cost(k)<=p.money-(rich?gate:0));
    if(!id)return;
    const paid=cardPrice(p,p.biome,cards[id]);
    p.money=roundMoney(p.money-cost(id));
    stream(p.seed,4,p.biome,p.pass,p.row,i,CARD_TYPES.indexOf(cards[id]));
    p.fortune=fortune;
    const card=generateCard(id,fortune+viceFortune(p));
    p.equippedGrattatore=button;
    const payout=id==="tredici"?bancoPayout(card.table13,13,rich && p.strategy.bet?card.table13.credit:0):opening(card);
    const raw=buttonPrize(payout,button.value);
    const {total,nextWins}=ticketSettlement(raw,id,{player:p,currentBiome:p.biome,returnScreen:"shop",paid});
    const active=p.nails.findIndex(Boolean);
    collect(p,{...card,paid},total,nextWins);
    if(card.malus?.type==="nailDamage" && !total){
      const amount=row<=3?1:card.malus.amount;
      p.nails[active]=Math.max(0,p.nails[active]-amount);
      if(!p.nails[active])p.wear[active]=0;
    }
    applyPatches(p);
    p.tickets++;
    if(rich)p.afterGate++;
    if(!health(p))return;
  }
}
function shouldFight(n){
  if(!fights[n.type])return false;
  if(n.angry)return true;
  if(n.type==="spacciatore")return false;
  if(n.type==="poliziotto")return !roll(.45);
  return true;
}
function simulate(seed,strategy,profile){
  stream(seed,0);
  const intro=generateIntroCards().sort((a,b)=>b.tier-a.tier);
  const p={seed,strategy,timing:timings[profile],money:Math.max(...intro.map((c,i)=>i?Math.round(opening(c)):buttonPrize(opening(c),button.value))),
    goldStamps:0,goldRedeemed:0,nails:[4,4,4,4,4],wear:[0,0,0,0,0],consecutiveWins:0,balances:[],battles:0,
    items:[],patches:0,tokens:createTokenState(),tickets:0,afterGate:0,cuts:0,tears:0,turns:0,bossTurns:0,active:0,plays:0,nodes:0,retries:0,rounds:[0,0,0,0],
    policy:{prefer:extraPolicies.terzo.prefer,mania:"sigilli"},vices:[],maxMania:0,stampGains:0,refunds:0};
  for(let i=0;i<12;i++)rub(p);
  for(const [biome,{boss}] of BIOMES.entries()){
    p.biome=biome;
    stream(seed,5,biome);
    const {rows,connections}=generateMap(biome);
    const gate=BOSS_MIN_MONEY[boss],mod=BIOME_MODIFIERS[biome];
    let passed=false;
    for(let pass=0;pass<3&&!passed;pass++){
      p.pass=pass;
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
        p.row=n.row;p.nodes++;
        if(n.type==="tabaccaio"){
          const currentRow=n.row+1;
          const fortune=!pass && currentRow<mod.startFortuneTurns?mod.startFortune:0;
          shop(p,currentRow,fortune);
          if(!health(p))return {...p,out:"ko"};
        }
        if(n.type==="locanda" && p.money>=22 && health(p)<16){
          p.money=roundMoney(p.money-22);heal(p,2,true);p.wear.fill(0);
          Object.assign(p,resetFever(p));
        }
        stream(seed,6,biome,pass,p.row);
        if(shouldFight(n) && !duel(p,fights[n.type],!!n.elite))return {...p,out:p.stalled?"stallo":"ko"};
        applyPatches(p);
        prev=n;
      }
      const bonus=p.strategy.useOffer?brokerOffer(boss,p.money):0;
      if(p.money<gate && !bonus){
        if(!biome&&!pass)p.brokerGap=roundMoney(gate-p.money);
        p.retries++;p.rounds[biome]++;continue;
      }
      p.row=10;p.nodes++;
      if(!duel(p,boss,false,bonus))return {...p,out:p.stalled?"stallo":"ko"};
      passed=true;p.balances.push(p.money);
      applyPatches(p);
      stream(seed,7,biome);
      if(biome<BIOMES.length-1)chooseAfterBoss(p);
    }
    if(!passed)return {...p,out:"limite"};
  }
  return {...p,out:"fine"};
}
export function run(seed,key="serie",profile="abituale"){
  if(!Number.isSafeInteger(seed)||!Object.hasOwn(strategies,key)||!Object.hasOwn(profiles,profile))throw Error("Parametri non validi");
  const random=Math.random;
  try{
    const p=simulate(seed,strategies[key],profile);
    if(!Number.isFinite(p.money)||p.money<0)throw Error("Saldo non valido");
    return p;
  }finally{Math.random=random}
}
const median=(runs,key)=>runs.length?Math.round(runs.map(r=>r[key]).sort((a,b)=>a-b)[Math.floor((runs.length-1)*.5)]):null;
export function compare(n=500,seed=421,profile="abituale"){
  if(!Number.isSafeInteger(n)||n<1)throw Error("Numero di partite non valido");
  return Object.keys(strategies).map(key=>{
    const runs=Array.from({length:n},(_,i)=>run(seed+i*7919,key,profile));
    const wins=runs.filter(r=>r.out==="fine");
    const count=f=>runs.filter(f).length;
    return {strategia:key,vinte:wins.length,ko:count(r=>r.out==="ko"),limite:count(r=>r.out==="limite"),stallo:count(r=>r.out==="stallo"),
      quartieri:BIOMES.map((_,i)=>count(r=>r.balances.length>i)).join("/"),ripetute:count(r=>r.retries>0),
      respinti:BIOMES.map((_,i)=>count(r=>r.rounds[i]>0)).join("/"),
      scarto30:count(r=>r.brokerGap<=30),almeno10k:wins.filter(r=>r.money>=10000).length,
      euro:median(wins,"money"),tappe:median(wins,"nodes"),turni:median(wins,"turns"),turniBoss:median(wins,"bossTurns"),
      biglietti:median(wins,"tickets"),oltreSoglia:median(wins,"afterGate"),strappi:median(wins,"tears"),cerotti:median(wins,"patches")};
  });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const n=Number(process.argv[2]||500),seed=Number(process.argv[3]||421),profile=process.argv[4]||"abituale";
  console.log(n,"simulazioni per strategia · seme",seed,"· tempismo",profile);
  console.log("Stessi semi per mappa e tappa. Dal saldo in poi, mediane delle sole vittorie. Turni in duello, tempo reale non misurato.");
  console.log("Quartieri e respinti contano le partite che hanno superato o mancato almeno una volta ciascuna soglia. Scarto30 conta i primi rifiuti del Broker per ≤ €30. Tappe escluse le partenze e i rifiuti. Biglietti esclusi i tre iniziali.");
  console.log("Caso sceglie la prima carta disponibile. Rigida tenta Carica/Affondo/Rilancio. Lettura adatta la tecnica al piano. Serie usa anche Taglio, Strappo e varia i grattini oltre soglia.");
  console.log("Prudente si ferma alla soglia. Rammendo usa i cerotti ottenuti con Ottone + Bottone dopo ogni duello o biglietto. Colpo rischia il credito al Banco 13 e cerca il Maledetto oltre soglia. Acquisti con riserva e Bottone, al massimo due per visita.");
  console.log("Intro stimata con 12 grattate, cinque dita normali, locanda media, Vizi e scelta di un sigillo con almeno otto stati vivi. Tempismo logistico ipotetico.");
  console.log("Limiti tecnici di tre giri per zona e 40 turni per duello. Esclusi altri eventi, equipaggiamento da duello, pedine diverse da Ottone, reliquie, debiti e impianti. Non sono probabilità reali.");
  console.table(compare(n,seed,profile));
}
