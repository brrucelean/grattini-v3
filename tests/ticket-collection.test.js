import {test,afterEach,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {recordTickets,readTicketCollection} from '../src/utils/ticketCollection.js';
import {getStored,STORAGE_KEYS,setPractice,setStored,removeStored} from '../src/utils/storage.js';

let saved;
beforeEach(t=>{
  saved=new Map();
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>saved.get(k)??null,
    setItem:(k,v)=>saved.set(k,String(v)),
    removeItem:k=>saved.delete(k),
  }});
  t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage});
});
afterEach(()=>setPractice(false));

test('Profilo pubblico vuoto con i dati beta ancora presenti',()=>{
  for(const [name,key] of Object.entries(STORAGE_KEYS)){
    if(['film','portraits'].includes(name))continue;
    saved.set(key.replace('grattini_public_', 'grattini_'),'["ruota"]');
    assert.equal(getStored(key,null),null,name);
  }
  assert.deepEqual(readTicketCollection(),[]);
});

test('Gli omaggi di Carmelo contano solo quando vengono aperti',()=>{
  const covers=['ruota','boccaDrago','labirinto'].map(id=>({id,owned:false}));
  recordTickets(covers);
  assert.deepEqual(readTicketCollection(),[]);
  recordTickets(covers,covers[2]);
  assert.deepEqual(readTicketCollection(),['labirinto']);
});

test('Biglietti ottenuti, duplicati e falsi',()=>{
  const owned=id=>({id,owned:true});
  recordTickets([owned('ruota'),owned('ruota'),owned('inesistente'),{...owned('puzzle'),bluffCard:true}],{...owned('boccaDrago'),isContrabbando:true});
  recordTickets([owned('miliardario')]);
  assert.deepEqual(readTicketCollection(),['ruota','miliardario']);
});

test('Il Banco legge gli sblocchi senza modificare il profilo',()=>{
  recordTickets([],{id:'ruota'});
  setStored(STORAGE_KEYS.alltime,{totalRuns:2});
  const original=new Map(saved);
  setPractice(true);
  assert.equal(getStored(STORAGE_KEYS.alltime,null),null);
  assert.deepEqual(readTicketCollection(),['ruota']);
  recordTickets([],{id:'labirinto'});
  removeStored(STORAGE_KEYS.tickets);
  setStored(STORAGE_KEYS.alltime,{totalRuns:3});
  assert.deepEqual(saved,original);
});

test('Dati corrotti o ritirati non sbloccano biglietti',()=>{
  for(const raw of ['{','null','true','{}','[null,"ritirato"]']){
    saved.set(STORAGE_KEYS.tickets,raw);
    assert.deepEqual(readTicketCollection(),[]);
  }
  setStored(STORAGE_KEYS.tickets,['ruota','ruota',false]);
  assert.deepEqual(readTicketCollection(),['ruota']);
});
