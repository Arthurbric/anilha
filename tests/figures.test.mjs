import { test } from 'node:test';
import assert from 'node:assert/strict';
import { figure, hasFigure, jointsAt, muscles } from '../js/figures.js';
import { EXERCISES, CARDIO } from '../js/programs.js';

const norm = (a) => ((a % 360) + 540) % 360 - 180;

test('todo exercício e todo cardio têm boneco, e o músculo está marcado', () => {
  for (const id of Object.keys(EXERCISES)) { assert.ok(hasFigure(id), id); assert.ok(muscles(id).hot.every(Boolean) && muscles(id).hot.length, id); }
  for (const id of CARDIO) assert.ok(hasFigure(id), id);
});

test('cotovelos e joelhos nunca dobram para o lado errado', () => {
  for (const id of [...Object.keys(EXERCISES), ...CARDIO]) for (let t = 0; t <= 1; t += 0.05) {
    const j = jointsAt(id, t);
    for (const A of [j.A, j.A2]) { const f = norm(A.a[1] - A.a[0]); assert.ok(f > -3 && f < 162, `${id} t=${t.toFixed(2)} cotovelo ${f}`); }
    for (const G of [j.G, j.G2]) { const f = norm(G.a[0] - G.a[1]); assert.ok(f > -3 && f < 150, `${id} t=${t.toFixed(2)} joelho ${f}`); }
  }
});

test('os desenhos não têm números inválidos', () => {
  for (const id of [...Object.keys(EXERCISES), ...CARDIO]) for (const t of [0, 0.3, 0.7, 1]) assert.doesNotMatch(figure(id, { t, crop: true }), /NaN|undefined|Infinity/, id);
});
