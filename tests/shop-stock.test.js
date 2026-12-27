import test from "node:test";
import assert from "node:assert/strict";
import { shopStock, bossBudget } from "../src/components/shop/stock.js";
import { displayStock } from "../src/components/shop/shelves.js";
import { printStock, purchaseTicket } from "../src/utils/shop.js";
import { GRATTATORE_DEFS } from "../src/data/items.js";

const player = {money:2000,hasVIP:true,scratchCards:[]};
const stock = (p, biome=0, visit=1) => displayStock(shopStock(p,biome,7,visit));
const findTicket = (s,id) => s.tickets.find(t=>t.card.id===id);
const findTool = (s,id) => s.tools.find(t=>t.id===id);

test("Banco stabile dopo acquisti, grattata o cambio di saldo. Altra visita, altra estrazione",()=>{
  const opening = stock(player);
  const { card, price } = findTicket(opening,"maledetto");
  const once = purchaseTicket(player,card,price);
  const twice = purchaseTicket(once,card,price);
  assert.equal(once.money,1910);
  assert.equal(printStock(once,card.id),1);
  assert.equal(printStock(twice,card.id),0);
  assert.equal(purchaseTicket(twice,card,price),twice);
  for(const p of [once,twice,{...twice,money:1,scratchCards:[]}])assert.deepEqual(stock(p),opening);
  const variation=new Set(Array.from({length:10},(_,i)=>stock(player,0,i).tools.map(g=>g.id).join()));
  assert.ok(variation.size>1);
});

test("Ogni offerta ha un prezzo. Gettone Autolavaggio solo tra i grattatori VIP, anche con lo zaino pieno",()=>{
  for(let biome=0;biome<4;biome++)for(let visit=0;visit<50;visit++){
    const s = stock({...player,items:Array(8).fill("cerotto")},biome,visit);
    const tool=findTool(s,"gettoneLavaggio");
    assert.equal(tool.def,GRATTATORE_DEFS.gettoneLavaggio);
    assert.equal(tool.def.effect,"healAll");
    assert.equal(tool.rarity,"VIP");
    assert.equal(tool.price,biome ? 20 : 18);
    assert.equal(findTool(stock({...player,hasVIP:false},biome,visit),"gettoneLavaggio"),undefined);
    assert.equal(s.goods.some(item=>item.id==="gettoneLavaggio"||item.id==="sigarettaErba"),false);
    assert.equal(new Set(s.tickets.map(t=>t.card.id)).size,s.tickets.length);
    for(const entry of [...s.tickets,...s.goods,...s.tools])assert.ok(Number.isFinite(entry.price));
  }
});

test("Retino solo sui biglietti, tetto 35%, Monopolio, Invisibile e scontrino al centesimo",()=>{
  const tokens={equipped:"retino",counters:{}};
  const p={...player,tokens};
  const retino=stock(p);
  assert.equal(findTicket(retino,"fortunaFlash").price,.40);
  assert.equal(findTool(retino,"gettoneLavaggio").price,18);
  const cap=stock({...p,shopDiscountMeta:.25,highCardCostMeta:2});
  const ticket=findTicket(cap,"maledetto");
  assert.equal(ticket.price,130);
  assert.equal(findTool(cap,"gettoneLavaggio").price,13);
  const noDiscount=stock({...p,shopDiscountMeta:.25,tokens:{...tokens,equipped:"invisibile"}});
  assert.equal(findTool(noDiscount,"gettoneLavaggio").price,20);
  assert.equal(findTicket(noDiscount,"fortunaFlash").price,.50);
  const {card,price}=findTicket(stock(player),"fortunaFlash");
  const before={...p,money:200.44};
  assert.equal(purchaseTicket(before,card,price).money,bossBudget(0,before.money,price).balance);
});

test("Soglia corretta per tutti i boss e avviso già a un centesimo sotto",()=>{
  for(const [biome,target] of [200,300,500,700].entries()){
    assert.equal(bossBudget(biome, target + 10).gap,-10);
    assert.equal(bossBudget(biome, target + .45,.45).gap,0);
    assert.equal(bossBudget(biome, target + .44,.45).gap,.01);
    assert.equal(bossBudget(biome, 0).target,target);
  }
});
