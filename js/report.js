// Números do mês e o texto que a pessoa cola no assistente de IA para pedir o próximo treino.
import { EXERCISES } from './programs.js';
import { FEEL, fmt, topKg, volume } from './coach.js';

const day = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

export function stats(list) {
  const byEx = new Map();
  for (const s of list) for (const e of s.exercises) {
    if (!byEx.has(e.exId)) byEx.set(e.exId, []);
    byEx.get(e.exId).push({ date: s.startedAt, kg: topKg(e.sets), entry: e });
  }
  const exercises = [...byEx].map(([id, points]) => {
    const first = points[0].kg; const last = points[points.length - 1].kg;
    return { id, name: EXERCISES[id]?.name || id, points, first, last, gain: last - first, pct: first ? ((last - first) / first) * 100 : 0 };
  });
  return {
    exercises,
    sets: list.reduce((t, s) => t + s.exercises.reduce((n, e) => n + e.sets.length, 0), 0),
    volume: list.reduce((t, s) => t + volume(s.exercises, EXERCISES), 0),
    cardio: list.reduce((t, s) => t + (s.cardio?.min || 0), 0),
    minutes: list.reduce((t, s) => t + (s.finishedAt - s.startedAt) / 6e4, 0),
  };
}

export function insights(st) {
  const out = [];
  const multi = st.exercises.filter((e) => e.points.length > 1);
  const best = [...multi].sort((a, b) => b.pct - a.pct)[0];
  if (best?.gain > 0) out.push(`Maior evolução: ${best.name}, de ${fmt(best.first)} para ${fmt(best.last)} kg.`);
  const stuck = multi.filter((e) => e.points.length >= 3 && e.points.slice(-3).every((p) => p.kg === e.last));
  if (stuck.length) out.push(`Parado há 3 treinos: ${stuck.map((e) => e.name).join(', ')}. Vale tentar uma repetição a mais antes de subir o peso.`);
  const easy = multi.filter((e) => { const w = e.points[e.points.length - 1].entry.sets.slice(2); return w.length && w.every((s) => s.feel === 'leve'); });
  if (easy.length) out.push(`Ainda leve no último treino: ${easy.map((e) => e.name).join(', ')}. Pode subir sem medo.`);
  return out;
}

export function reportText({ list, prog, profile, weights, main, total }) {
  const st = stats(list);
  const l = [];
  l.push('Terminei um ciclo de treino no meu aplicativo Anilha. Analise os dados e crie o próximo programa para mim,');
  l.push('no mesmo formato do arquivo js/programs.js, adicionando um novo objeto no fim de PROGRAMS.', '');
  l.push(`Programa: ${prog.name} (${prog.goal})`);
  l.push(`Treinos principais: ${main.length} de ${total}. Treinos no total: ${list.length}. Cardio: ${st.cardio} min.`);
  if (st.minutes) l.push(`Duração média: ${Math.round(st.minutes / list.length)} min.`);
  if (profile.height) l.push(`Altura: ${fmt(profile.height)} cm.`);
  if (weights.length) l.push(`Peso corporal: ${weights.map((w) => `${w.date.slice(8)}/${w.date.slice(5, 7)} ${fmt(w.kg)} kg`).join('; ')}.`);
  l.push('', 'Cargas (kg x repetições, sensação). As séries 1 e 2 são aquecimento.');
  for (const e of st.exercises) {
    l.push('', `${e.name}: ${fmt(e.first)} para ${fmt(e.last)} kg`);
    for (const p of e.points) {
      const sets = p.entry.sets.map((s) => `${fmt(s.kg)}x${s.reps} ${FEEL[s.feel].short}`).join(', ');
      l.push(`  ${day(p.date)}: ${sets}${p.entry.next ? ` | próxima: ${fmt(p.entry.next.kg)} kg` : ''}${p.entry.note ? ` | nota: ${p.entry.note}` : ''}`);
    }
  }
  const notes = list.filter((s) => s.note);
  if (notes.length) { l.push('', 'Observações:'); notes.forEach((s) => l.push(`  ${day(s.startedAt)}: ${s.note}`)); }
  l.push('', 'O que quero no próximo mês: ');
  return l.join('\n');
}
