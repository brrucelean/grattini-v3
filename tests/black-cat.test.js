import test from "node:test";
import assert from "node:assert/strict";
import { startCat, chaseCat, catGifts, openGift } from "../src/utils/blackCat.js";
import { generateCard, matchWinSymbol } from "../src/utils/card.js";

function play(sequence) {
  let cells=Array.from("AAAABCD*X",(symbol,i)=>({symbol,isJolly:i===7,isItem:i===8,scratched:false}));
  let cat=startCat(cells);
  for(const move of sequence){
    assert.equal(cat.phase,"hunt");
    const i=move==="hit"?cat.target:move==="item"?8:move==="joker"?7:cat.decoy;
    cells[i].scratched=true;
    cat=chaseCat(cat,cells,i);
    if(cat.phase==="hunt"){
      assert.notEqual(cat.target,cat.previous);
      assert.notEqual(cat.target,cat.decoy);
      for(const index of [cat.target,cat.decoy]){
        const c=cells[index];
        assert.ok(!c.isJolly && !c.isItem && !c.scratched);
      }
    }
  }
  return {cells,cat};
}

test("Due prese entro la terza mossa danno un solo aiuto",()=>{
  for (const moves of [["hit","hit"],["hit","miss","hit"],["item","hit","hit"]]){
    const {cat,cells}=play(moves);
    assert.equal(cat.phase,"choose");
    const bonus=openGift(cells,cat,"joker");
    assert.deepEqual(bonus.cat.opened,[7]);
    assert.equal(cells[7].scratched,false);
    assert.equal(openGift(bonus.cells,bonus.cat,"pair"),null);
    assert.equal(chaseCat(bonus.cat,bonus.cells,0),bonus.cat);
  }
});

test("Due errori chiudono solo la caccia",()=>{
  const {cat,cells}=play(["item","miss"]);
  assert.equal(cat.phase,"gone");
  assert.equal(openGift(cells,cat,"joker"),null);
  assert.equal(matchWinSymbol(cells.map(c=>({...c,scratched:true})),4),"A");
});

test("Le due zampate aprono solo simboli coperti, mai oggetti o jolly",()=>{
  for (const moves of [["hit","hit"],["joker","hit","hit"]]){
    const {cat,cells}=play(moves);
    if (moves[0]==="joker") assert.equal(openGift(cells,cat,"joker"),null);
    const bonus=openGift(cells,cat,"pair");
    assert.equal(new Set(bonus.cat.opened).size,2);
    assert.ok(bonus.cat.opened.every(i=>catGifts(cells).pair.includes(i)));
    assert.equal(bonus.cells[8].scratched,false);
    assert.deepEqual(bonus.cells.map(c=>c.symbol),cells.map(c=>c.symbol));
  }
});

test("Il regalo può completare il poker senza alterare la combinazione stampata",()=>{
  const {cat,cells}=play(["hit","hit"]);
  const three=cells.map((c,i)=>({...c,scratched:i<3}));
  assert.equal(matchWinSymbol(three,4),null);
  assert.equal(matchWinSymbol(openGift(three,cat,"joker").cells,4),"A");
  for(let n=0;n<200;n++){
    const ticket=generateCard("portaFortuna");
    const board=ticket.cells.map(c=>({...c}));
    let cursor=startCat(board);
    for(let i=0;i<2;i++){
      board[cursor.target].scratched=true;
      cursor=chaseCat(cursor,board,cursor.target);
    }
    const result=openGift(board,cursor,n%2?"joker":"pair");
    assert.ok(result);
    const complete=arr=>matchWinSymbol(arr.map(c=>({...c,scratched:true})),4);
    assert.equal(complete(ticket.cells),complete(result.cells));
  }
});
