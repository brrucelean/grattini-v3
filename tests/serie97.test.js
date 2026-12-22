import test from "node:test";
import assert from "node:assert/strict";
import { CARD_TYPES } from "../src/data/cards.js";
import { SERIES, ticketLayout } from "../src/data/ticketLayout.js";
import { paintFoil } from "../src/components/scratch/foil.js";

test("Ogni grattino ha numero univoco e titolo conforme al catalogo", () => {
  assert.deepEqual(Object.keys(SERIES).sort(), CARD_TYPES.map(c => c.id).sort());
  const serials = new Set();
  for (const card of CARD_TYPES) {
    const [num, , , title] = SERIES[card.id];
    assert.equal(title.replaceAll("|", " "), card.name.toUpperCase());
    assert.ok(!serials.has(num));
    serials.add(num);
  }
});

test("Il titolo è separato dalla griglia e dalla matrice staccabile", () => {
  for (const {id} of CARD_TYPES) {
    const {header, play} = ticketLayout(id);
    assert.ok(100 - header.bottom <= play.top, id);
    assert.ok(play.bottom >= 10, id);
    for (const rect of [header, play]) {
      assert.ok(rect.top + rect.bottom < 100 && rect.left + rect.right < 100, id);
    }
  }
});

test("La patina parte completamente opaca nelle due dimensioni di gioco", () => {
  for (const [width, height] of [[90,70],[120,60]]) {
    const rects = [];
    const ctx = { save(){}, restore(){}, fillRect(...rect){ rects.push(rect); } };
    paintFoil({width, height, getContext:()=>ctx});
    assert.deepEqual(rects[0], [0,0,width,height]);
    assert.equal(ctx.globalCompositeOperation, "source-over");
  }
});
