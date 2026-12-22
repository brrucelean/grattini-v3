import test from "node:test";
import assert from "node:assert/strict";
import { CARD_TYPES } from "../src/data/cards.js";
import { SERIES, ticketLayout } from "../src/data/ticketLayout.js";
import { foilSize, paintFoil } from "../src/components/scratch/foil.js";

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

test("La patina ha la forma della casella e la stessa area", () => {
  // Caselle vere a 1280×720: Sette e Mezzo, Puzzle, Gratta & Combina, Ruota…
  for (const [w, h, area] of [[114,213,6300],[198,62,6300],[198,132,6300],[76,110,7200],[139,58,7200]]) {
    const foil = foilSize(w, h, area);
    const stretch = (h / foil.height) / (w / foil.width);
    assert.ok(Math.abs(stretch - 1) < 0.05, `${w}x${h}: deformata ${stretch}`);
    assert.ok(Math.abs(foil.width * foil.height / area - 1) < 0.05, `${w}x${h}: area`);
    assert.ok(foil.height >= 34, `${w}x${h}: la stella non ci sta`);
  }
  assert.equal(foilSize(0, 0, 6300), null);
});

test("La patina parte completamente opaca a ogni misura", () => {
  for (const [width, height] of [[90,70],[120,60],[58,108],[142,44]]) {
    const rects = [];
    const ctx = { save(){}, restore(){}, fillRect(...rect){ rects.push(rect); } };
    paintFoil({width, height, getContext:()=>ctx});
    assert.deepEqual(rects[0], [0,0,width,height]);
    assert.equal(ctx.globalCompositeOperation, "source-over");
  }
});
