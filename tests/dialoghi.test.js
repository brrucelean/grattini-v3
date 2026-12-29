import test from "node:test";
import assert from "node:assert/strict";
import {useEventHandlers} from "../src/hooks/useEventHandlers.js";
import {letterFor} from "../src/utils/letters.js";
import {finishFortuneNode} from "../src/utils/fortune.js";
import {MAX_ITEMS} from "../src/data/theme.js";

function play(action,overrides={},node={type:"evento",_sealedLetter:true}){
  const player={money:90,items:[],nails:[{state:"sana"},{state:"sana"}],activeNail:0,
    tokens:{snapshot:{}},...overrides};
  const r={player,log:[],toasts:[],modals:[],achievements:[],screen:"event",sacrifice:{current:false}};
  useEventHandlers({player,currentNode:node,sacrifice:r.sacrifice,
    updatePlayer:fn=>r.player=fn(r.player),addLog:text=>r.log.push(text),
    showToast:m=>r.toasts.push(m.text), setScreen:name=>r.screen=name,
    showItemFound:(emoji,name,desc)=>r.modals.push({name,desc}),
    setItemFoundModal:m=>r.modals.push(m),unlockAchievement:key=>r.achievements.push(key)
  }).handleEventChoice(action);
  return r;
}

test("Busta rossa · archivio e conferma per ogni scelta, con un solo avanzamento",()=>{
  for(let visit=0;visit<3;visit++){
    const p={vecchioVisits:visit,nails:[{state:"sana"},{state:"graffiata"}]};
    for(const choice of letterFor(p).choices){
      const r=play(choice.action,p);
      assert.equal(r.screen,"map");
      if(choice.action==="leave"){
        assert.equal(r.player.vecchioVisits,visit);
        assert.equal(r.modals.length,0);
      }else{
        assert.equal(r.modals.length,1);
        assert.equal(r.player.vecchioVisits,visit+1);
        assert.equal(r.modals[0].portrait,"evento");
        assert.ok(r.log[0].includes(r.modals[0].desc.replace("\n"," ")));
        assert.deepEqual(r.achievements,visit===2?[choice.action]:[]);
        assert.equal(play(choice.action,r.player).modals.length,0);
      }
    }
  }
});
test("Prima lettera · rimangono tre tappe piene, la lettura del retro non cura",()=>{
  let p=play("vecchio_ascolta").player;
  for(const turns of [3,2,1,0]){
    p=finishFortuneNode(p);
    assert.equal(p.fortuneTurns,turns);
    assert.equal(p.fortune,turns?1:0);
  }
  const r=play("vecchio_lore",{vecchioVisits:1,nails:[{state:"marcia"}]});
  assert.match(r.modals[0].desc,/ultima cosa/);
  assert.equal(r.player.nails[0].state,"marcia");
});
test("Seconda lettera · cura un dito, conserva il cerotto o converte il regalo a zaino pieno",()=>{
  const read=p=>play("vecchio_dono",{vecchioVisits:1,...p});
  const r=read({nails:["kawaii","morta","marcia","graffiata"].map(state=>({state}))});
  assert.deepEqual(r.player.nails.map(n=>n.state),["kawaii","morta","sana","graffiata"]);
  assert.match(r.modals[0].desc,/DX 3/);
  assert.deepEqual(read({}).player.items,["cerotto"]);
  const full=read({items:Array(MAX_ITEMS).fill("benda")});
  assert.equal(full.player.items.length,MAX_ITEMS);
  assert.equal(full.player.fortune,1);
  assert.match(full.modals[0].desc,/Fortuna/);
});
test("Ultima lettera · niente morte forzata e nessun impianto sul dito sacrificato",()=>{
  const last={vecchioVisits:2,nails:[{state:"sana"},{state:"morta"}]};
  assert.equal(letterFor(last).choices.find(ch=>ch.action==="vecchio_ombra").condition,false);
  assert.equal(play("vecchio_ombra",last).player.money,90);
  const light=play("vecchio_luce",last);
  assert.equal(light.player.fortune,3);
  assert.equal(light.player.fortuneTurns,5);
  assert.equal(light.player.nails[1].state,"morta");
  const dark=play("vecchio_ombra",{vecchioVisits:2,nails:[{state:"sana",implant:"ferro"},{state:"sana"},{state:"piede"}]});
  assert.equal(dark.player.money,290);
  assert.equal(dark.player.activeNail,1);
  assert.equal(dark.player.nails[0].implant,null);
  assert.equal(dark.player.nails[1].state,"kawaii");
  assert.equal(dark.player.nails[2].kawaiiToe,true);
  assert.equal(dark.sacrifice.current,true);
});
test("I danni dichiarati distinguono smalto, crema e unghia",()=>{
  const r=play("acceptEventNail",{nails:[{state:"sana",smalto:2},{state:"sana"}]});
  assert.equal(r.player.nails[0].state,"sana");
  assert.match(r.modals[0].desc,/Smalto 2 → 1/);
  const b=play("manganellata",{nails:[{state:"sana",cremaHP:1},{state:"sana"}]},{type:"poliziotto"});
  assert.match(b.toasts[0],/Crema 1 → 0.*Sana → Graffiata/);
  assert.equal(b.player.nails[0].state,"graffiata");
});
test("Tè · nessuna cura inventata se ci sono meno ferite del previsto",()=>{
  const tea=p=>play("teDrago",p,{type:"maestroTe"});
  assert.match(tea({}).modals[0].desc,/Nessuna/);
  const r=tea({nails:[{state:"sanguinante"},{state:"kawaii"}]});
  assert.match(r.modals[0].desc,/Un’unghia torna Sana/);
  assert.equal(r.player.fortune,2);
  assert.equal(r.player.nails[1].state,"kawaii");
});
test("Pagamento e favore hanno un avviso immediato e una riga nello scontrino",()=>{
  for(const r of [play("pagaMulta",{},{type:"poliziotto"}),play("favor_streamer",{npcFavors:{verbale:20}},{type:"streamer"})]){
    assert.equal(r.toasts.length,1);
    assert.deepEqual(r.toasts,r.log);
    assert.equal(r.screen,"map");
  }
});
