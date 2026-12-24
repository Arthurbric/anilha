import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextSet, recommend, workingWeight, roundTo, estimateMinutes, volume } from '../js/coach.js';
import { EXERCISES, PROGRAMS } from '../js/programs.js';

const ex = EXERCISES['rosca-martelo']; // degrau de 1 kg
const s = (kg, feel, reps = 12) => ({ kg, feel, reps });

test('rampa: primeira série leve, terceira com a carga cheia', () => {
  assert.equal(nextSet(ex, 10, [], 12).kg, 6);
  assert.equal(nextSet(ex, 10, [s(6, 'leve')], 12).kg, 8);
  assert.equal(nextSet(ex, 10, [s(6, 'leve'), s(8, 'bom')], 12).kg, 10);
});

test('série de trabalho leve sobe, pesada desce, boa mantém', () => {
  const w = [s(6, 'leve'), s(8, 'leve')];
  assert.equal(nextSet(ex, 10, [...w, s(10, 'leve')], 12).kg, 11);
  assert.equal(nextSet(ex, 10, [...w, s(10, 'bom')], 12).kg, 10);
  assert.equal(nextSet(ex, 10, [...w, s(10, 'otimo')], 12).kg, 10);
  assert.equal(nextSet(ex, 10, [...w, s(10, 'pesado')], 12).kg, 9);
});

test('faltar repetições conta como pesado', () => {
  assert.equal(nextSet(ex, 10, [s(6, 'leve'), s(8, 'leve'), s(10, 'bom', 7)], 12).kg, 9);
});

test('aquecimento pesado derruba a carga planejada', () => {
  assert.equal(nextSet(ex, 10, [s(6, 'pesado')], 12).kg, 4);
  assert.equal(workingWeight(ex, 10, [s(6, 'pesado')], 12), 5);
});

test('se a pessoa usa mais peso do que o sugerido, a sugestão acompanha', () => {
  assert.equal(nextSet(ex, 6, [s(10, 'leve')], 12).kg, 11);
});

test('próximo treino: sobe, mantém, desce', () => {
  const w = [s(6, 'leve'), s(8, 'leve')];
  assert.deepEqual([recommend(ex, [...w, s(10, 'bom'), s(10, 'bom'), s(10, 'otimo')], 12, 10)].map((r) => [r.action, r.kg])[0], ['up', 11]);
  assert.equal(recommend(ex, [...w, s(10, 'leve'), s(10, 'leve'), s(10, 'leve')], 12, 10).kg, 12);
  assert.equal(recommend(ex, [...w, s(10, 'otimo'), s(10, 'otimo'), s(10, 'otimo')], 12, 10).action, 'hold');
  assert.equal(recommend(ex, [...w, s(10, 'otimo'), s(10, 'otimo'), s(10, 'pesado')], 12, 10).action, 'hold');
  assert.deepEqual((({ action, kg }) => [action, kg])(recommend(ex, [...w, s(10, 'pesado'), s(10, 'pesado'), s(10, 'pesado')], 12, 10)), ['down', 9]);
});

test('segundo treino firme no mesmo peso libera a subida', () => {
  const sets = [s(6, 'leve'), s(8, 'leve'), s(10, 'otimo'), s(10, 'otimo'), s(10, 'otimo')];
  assert.equal(recommend(ex, sets, 12, 10, { kg: 10, held: true }).action, 'up');
  assert.equal(recommend(ex, sets, 12, 10, { kg: 9, held: true }).action, 'hold');
});

test('exercício interrompido no aquecimento não muda a carga', () => {
  assert.equal(recommend(ex, [s(6, 'leve')], 12, 10).kg, 10);
});

test('nunca sugere zero nem peso fora do degrau', () => {
  for (const e of Object.values(EXERCISES)) {
    for (const feel of ['leve', 'bom', 'otimo', 'pesado']) {
      const sets = [];
      for (let i = 0; i < 5; i++) {
        const { kg } = nextSet(e, e.start, sets, 12, true);
        assert.ok(kg >= e.step, `${e.name} ${feel} ${kg}`);
        assert.equal(kg, roundTo(kg, e.step));
        sets.push(s(kg, feel));
      }
      assert.ok(recommend(e, sets, 12, e.start).kg >= e.step);
    }
  }
});

test('programa: exercícios existem e o treino principal cabe em 60 a 75 min', () => {
  for (const p of PROGRAMS) for (const d of p.days) {
    d.slots.flat().forEach((id) => assert.ok(EXERCISES[id], id));
    if (d.main) for (const w of p.weeks) {
      const m = estimateMinutes(d, w);
      assert.ok(m >= 55 && m <= 75, `${d.id} ${w.name}: ${m} min`);
    }
  }
});

test('volume conta os dois halteres', () => {
  assert.equal(volume([{ exId: 'rosca-martelo', sets: [s(10, 'bom', 10)] }], EXERCISES), 200);
});
