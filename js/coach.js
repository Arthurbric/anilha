// O "treinador": decide o peso da próxima série e do próximo treino.
// Funções puras, sem tela nem armazenamento, para poderem ser testadas.

export const SETS = 5;
export const WARM = 2; // séries 1 e 2 preparam; 3, 4 e 5 valem
export const RAMP = [0.6, 0.8, 1, 1, 1];
export const REST = [45, 60, 75, 75, 75];

export const FEEL = {
  leve: { label: 'Leve demais', hint: 'Dá para subir', short: 'leve', score: 1 },
  bom: { label: 'Bom', hint: 'Ainda faria mais 2 ou 3', short: 'bom', score: 0.5 },
  otimo: { label: 'Muito bom', hint: 'Peso suficiente', short: 'ideal', score: 0 },
  pesado: { label: 'Pesado demais', hint: 'Melhor baixar', short: 'pesado', score: -1 },
};

export const fmt = (n, d = 2) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: d });
export const roundTo = (kg, step) => Math.max(step, Math.round((Math.round(kg / step) * step) * 100) / 100);
export const bump = (kg, step) => Math.max(step, roundTo(kg * 0.05, step));

const up = (ex, kg) => roundTo(kg + bump(kg, ex.step), ex.step);
const down = (ex, kg) => roundTo(kg - bump(kg, ex.step), ex.step);
const isShort = (s, reps) => s.reps < reps - 2;
const felt = (s, reps) => (isShort(s, reps) ? 'pesado' : s.feel);

/** Carga de trabalho estimada depois das séries já feitas. */
export function workingWeight(ex, w0, sets, reps, calibrating = false) {
  let w = w0;
  sets.forEach((s, i) => {
    const f = felt(s, reps);
    if (i >= WARM) {
      w = f === 'leve' ? up(ex, s.kg) : f === 'pesado' ? down(ex, s.kg) : s.kg;
    } else if (f === 'pesado') {
      w = down(ex, s.kg);
    } else if (f === 'otimo') {
      // Já foi suficiente no aquecimento: a carga planejada estava alta.
      w = s.kg >= w ? s.kg : Math.min(w, up(ex, s.kg));
    } else if (s.kg >= w) {
      w = f === 'leve' ? up(ex, s.kg) : s.kg;
    } else if (f === 'leve' && calibrating && i === 1) {
      w = up(ex, w);
    }
  });
  return w;
}

/** Peso sugerido para a próxima série e uma frase explicando. */
export function nextSet(ex, w0, sets, reps, calibrating = false) {
  const i = sets.length;
  const w = workingWeight(ex, w0, sets, reps, calibrating);
  const last = sets[i - 1];
  let kg = roundTo(w * (RAMP[i] ?? 1), ex.step);
  if (last) {
    const f = felt(last, reps);
    if (f === 'pesado') kg = Math.min(kg, down(ex, last.kg));
    else if (f === 'leve') kg = Math.max(kg, Math.min(up(ex, last.kg), w));
    else kg = Math.max(kg, Math.min(last.kg, w)); // nunca volta atrás sem motivo
  }
  let why;
  if (!last) {
    why = calibrating
      ? 'Primeira vez neste exercício: é só um palpite leve. Ajuste à vontade.'
      : 'Comece leve para aquecer o músculo.';
  } else if (isShort(last, reps)) why = 'Faltaram repetições, então baixei um pouco.';
  else if (last.feel === 'pesado') why = kg < last.kg ? 'Ficou pesado, então baixei um pouco.' : 'Já é o menor peso. Faça menos repetições se precisar.';
  else if (kg > last.kg) why = i < WARM ? 'Ainda aquecendo. Suba um pouco.' : i === WARM ? 'Aquecido. Agora é a carga de treino.' : 'Ficou leve, então pode subir.';
  else why = last.feel === 'otimo' ? 'Peso certo. Repita.' : 'Bom peso. Mantenha e capriche na descida.';
  return { kg, why };
}

/**
 * Sugestão para o próximo treino.
 * prev = { kg, held } do treino anterior neste exercício, para não ficar parado para sempre.
 */
export function recommend(ex, sets, reps, w0, prev = null) {
  const make = (action, kg, why) => ({ action, kg, why });
  const work = sets.slice(WARM);
  if (!work.length) {
    const w = sets.length ? workingWeight(ex, w0, sets, reps) : w0;
    return make('hold', w, 'Faltaram as séries principais. Vamos tentar de novo com este peso.');
  }
  const last = work[work.length - 1];
  const same = work.filter((s) => s.kg === last.kg);
  const score = same.reduce((t, s) => t + FEEL[felt(s, reps)].score, 0) / same.length;

  if (score >= 0.99 && same.length >= 3) {
    return make('up', up(ex, up(ex, last.kg)), `As ${same.length} séries com ${fmt(last.kg)} kg ficaram leves. Pode subir dois degraus.`);
  }
  if (score >= 0.25) return make('up', up(ex, last.kg), `Você ainda tinha sobra com ${fmt(last.kg)} kg. Suba um degrau.`);
  if (score > -0.6) {
    if (score >= 0 && prev?.held && prev.kg === last.kg) {
      return make('up', up(ex, last.kg), `Segundo treino seguido firme com ${fmt(last.kg)} kg. Hora de tentar um degrau acima.`);
    }
    return make('hold', last.kg, score < 0
      ? `Com ${fmt(last.kg)} kg o final apertou. Repita até ficar confortável.`
      : `${fmt(last.kg)} kg está no ponto. Repita e capriche na forma.`);
  }
  const lower = down(ex, last.kg);
  if (lower >= last.kg) return make('hold', last.kg, 'Já é o menor peso. Faça menos repetições e vá aumentando.');
  return make('down', lower, `${fmt(last.kg)} kg passou do ponto. Desça um degrau e faça bem feito.`);
}

/** As três escolhas que aparecem para a próxima vez. */
export function options(ex, base) {
  return { up: up(ex, base), hold: base, down: down(ex, base) };
}

export const topKg = (sets) => {
  const w = sets.slice(WARM);
  return Math.max(...(w.length ? w : sets).map((s) => s.kg));
};

export function volume(sessionExercises, catalog) {
  return sessionExercises.reduce((t, e) =>
    t + e.sets.reduce((v, s) => v + s.kg * s.reps, 0) * (catalog[e.exId]?.mult || 1), 0);
}

export function estimateMinutes(day, week) {
  const perEx = (SETS * 40 + REST.reduce((a, b) => a + b, 0)) / 60 + 1;
  return Math.round(5 + day.slots.length * perEx + week.cardio + (day.cardioExtra || 0));
}
