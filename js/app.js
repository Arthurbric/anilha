import { EXERCISES, CARDIO } from './programs.js';
import { SETS, WARM, RAMP, REST, FEEL, fmt, roundTo, nextSet, workingWeight, options, topKg, volume, estimateMinutes } from './coach.js';
import * as db from './store.js';
import * as cloud from './sync.js';
import { esc, line, spark, setBars, columns, feelBars, legend, table, bindCharts } from './charts.js';
import { figure, muscles, animate } from './figures.js';
import { exerciseMap, monthMap, setsByMuscle, SCALE } from './bodymap.js';
import { mascot, face, moodAt } from './mascot.js';
import { stats, insights, reportText } from './report.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'); const tabs = $('#tabs'); const restEl = $('#rest'); const sheet = $('#sheet');
const dm = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const dmIso = (s) => `${s.slice(8)}/${s.slice(5, 7)}`;
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;
const SETNAME = ['Aquecendo', 'Quase lá', 'Pra valer', 'Pra valer', 'Última, pra valer'];
const FEELS = Object.keys(FEEL);

const ui = { fills: [], justDone: null, cal: null, day: null, form: null, exSel: null, fbMsg: null };

/* ---------- peças ---------- */

const icon = {
  hoje: '<path d="M3 12h2m14 0h2M7 7v10m10-10v10M7 12h10M5 9v6m14-6v6"/>',
  progresso: '<path d="M4 19V5m0 14h16M8 15l4-5 3 3 5-7"/>',
  historico: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  ajustes: '<path d="M4 7h10m4 0h2M4 17h2m4 0h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icon[n]}</svg>`;

const stepper = (name, value, step, unit, label) => `
  <div class="stepper"><label for="f-${name}">${label}</label>
    <div class="stepbox"><button type="button" data-act="step" data-f="${name}" data-d="${-step}" aria-label="Diminuir ${label}">−</button>
    <input id="f-${name}" inputmode="decimal" autocomplete="off" value="${fmt(value)}" data-f="${name}">
    <button type="button" data-act="step" data-f="${name}" data-d="${step}" aria-label="Aumentar ${label}">+</button></div>
    <small>${esc(unit)}</small></div>`;

/** A barra com as 5 anilhas: cada série feita vira uma anilha na cor da sensação. */
function barbell(sets, planned, current, tappable) {
  const all = Array.from({ length: SETS }, (_, i) => sets[i]?.kg ?? planned[i]);
  const max = Math.max(...all.filter(Number.isFinite), 1);
  return `<div class="bar" role="group" aria-label="Séries">${all.map((kg, i) => {
    const s = sets[i]; const h = 46 + 54 * ((kg || 0) / max);
    const tag = s && tappable ? 'button' : 'div';
    return `<${tag} class="slot ${s ? 'done' : i === current ? 'now' : ''} ${s && i === sets.length - 1 ? 'last' : ''}" ${s && tappable ? `data-act="edit-set" data-i="${i}" aria-label="Série ${i + 1}: ${fmt(s.kg)} kg, ${s.reps} repetições, ${FEEL[s.feel].short}. Editar"` : ''}>
      <span class="well"><span class="plate ${s ? s.feel : 'ghost'}" style="height:${h}%"></span></span>
      <b>${Number.isFinite(kg) ? fmt(kg) : '–'}</b><small>${s ? FEEL[s.feel].short : i === current ? 'agora' : '&nbsp;'}</small></${tag}>`;
  }).join('')}</div>`;
}

const feelButtons = (act, sel) => `<div class="feels">${FEELS.map((k) => `
  <button type="button" class="feel ${sel === k ? 'on' : ''}" data-act="${act}" data-feel="${k}" ${sel ? `aria-pressed="${sel === k}"` : ''}><i class="sw ${k}"></i><span><b>${FEEL[k].label}</b><small>${FEEL[k].hint}</small></span></button>`).join('')}</div>`;

const thumb = (id) => `<button class="thumb" data-act="how" data-id="${esc(id)}" aria-label="Ver como fazer ${esc(EXERCISES[id]?.name)}">${figure(id, { crop: true })}</button>`;
const frames = (id) => `<div class="frames"><figure>${figure(id, { t: 0, crop: true, path: true })}<figcaption>1. Início</figcaption></figure><figure>${figure(id, { t: 1, crop: true })}<figcaption>2. Contração</figcaption></figure></div>`;
const howList = (ex) => `<ol class="how">${ex.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ol><p><b>Evite:</b> ${esc(ex.avoid)}</p>
    <a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(`${ex.name} ${ex.gear} execução correta`)}">Ver vídeos no YouTube</a>`;
function howSheet(id) {
  const ex = EXERCISES[id]; const m = muscles(id);
  openSheet(`<h2>${esc(ex.name)}</h2><div class="stage">${figure(id, { live: true, path: true })}</div>
    <ul class="legend"><li><i class="dotm hot"></i>Trabalha: ${m.hot.join(' e ')}</li>${m.warm.length ? `<li><i class="dotm warm"></i>Ajuda: ${m.warm.join(' e ')}</li>` : ''}</ul>
    <p class="mut">Siga o ritmo do boneco: 1 segundo na força, 2 na volta. A linha pontilhada mostra o caminho.</p>${howList(ex)}<div class="stage map">${exerciseMap(id)}</div><button class="btn" data-act="close">Fechar</button>`);
}

/** Mapa do corpo e barras com as séries principais de cada músculo. */
function muscleCard(title, list) {
  const rows = setsByMuscle(list, WARM); if (!rows.length) return '';
  const max = rows[0].sets;
  return `<section class="card"><h2>${title}</h2><div class="stage map">${monthMap(rows)}</div>
    <p class="scale mut">Menos séries ${SCALE.map((c) => `<i style="background:${c}"></i>`).join('')} mais séries</p>
    <ul class="mbars">${rows.map((r) => `<li><span>${esc(r.name)}</span><span class="track"><i style="width:${(r.sets / max) * 100}%"></i></span><b>${fmt(r.sets)}</b></li>`).join('')}</ul>
    <p class="mut">Só as séries principais. Músculo que ajuda conta meia série.</p></section>`;
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3200);
}

function openSheet(html) { sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; animate(document); }
function ask(title, body, yes, fn, danger = true) {
  ui.confirm = fn;
  openSheet(`<h2>${title}</h2><p>${body}</p><div class="row"><button class="btn ghost" data-act="close">Voltar</button><button class="btn ${danger ? 'danger' : ''}" data-act="confirm">${yes}</button></div>`);
}

/* ---------- treino em andamento ---------- */

const D = () => db.draft();
const saveD = (d) => { if (!db.saveDraft(d)) toast('Não consegui gravar neste aparelho. Libere espaço ou saia do modo privado.'); };
const dayOf = (d) => db.program(d.programId).days.find((x) => x.id === d.dayId);
const cardioStep = (d) => d.ex.length + 1;
const exDone = (e) => e.closed || e.sets.length >= SETS;

function newEntry(slot, exId) {
  const p = db.planFor(exId);
  return { slot, exId, w0: p.kg, first: p.first, sets: [], choice: null, note: p.last?.note || '', closed: false };
}

function startSession(day) {
  const prog = db.program(); const { week } = db.progress(prog); const w = prog.weeks[week - 1];
  saveD({
    id: `s-${db.uid()}`, programId: prog.id, dayId: day.id, week, reps: w.reps, startedAt: Date.now(), lastAt: Date.now(), step: 0,
    ex: day.slots.map((ids, i) => newEntry(i, ids[0])),
    cardio: { type: CARDIO[0], target: w.cardio + (day.cardioExtra || 0), min: w.cardio + (day.cardioExtra || 0), acc: 0, run: null, done: false },
    rest: null, note: '',
  });
  ui.form = null; go('treino');
}

function currentForm(d, e) {
  if (ui.form?.key !== `${e.exId}-${e.sets.length}`) {
    const s = nextSet(EXERCISES[e.exId], e.w0, e.sets, d.reps, e.first);
    ui.form = { key: `${e.exId}-${e.sets.length}`, kg: s.kg, reps: d.reps, why: s.why };
  }
  return ui.form;
}

/** Pesos previstos das séries que faltam, para as anilhas vazias. */
function plannedSets(d, e, form) {
  const ex = EXERCISES[e.exId]; const out = e.sets.map((s) => s.kg); const n = e.sets.length;
  const w = workingWeight(ex, e.w0, e.sets, d.reps, e.first);
  for (let i = n; i < SETS; i++) {
    if (i === n && form) out[i] = form.kg;
    else out[i] = i > WARM && i > n ? out[i - 1] : Math.max(out[i - 1] || 0, roundTo(w * RAMP[i], ex.step));
  }
  return out;
}

function logSet(feel) {
  const d = D(); const e = d.ex[d.step - 1]; const f = ui.form;
  if (!(f.kg > 0) || !(f.reps > 0)) { toast('Confira o peso e as repetições.'); return; }
  e.sets.push({ kg: f.kg, reps: Math.round(f.reps), feel });
  d.lastAt = Date.now();
  const n = e.sets.length;
  d.rest = n < SETS ? { end: Date.now() + REST[n - 1] * 1000, total: REST[n - 1], label: `Série ${n + 1} de ${SETS}` } : null;
  saveD(d); navigator.vibrate?.(30); unlockAudio(); render();
}

/** Quanto de cada etapa já foi feito. Séries pesam mais que o aquecimento. */
function sessionProgress(d) {
  const parts = [{ w: 2, f: d.warm ? 1 : 0 }, ...d.ex.map((e) => ({ w: 5, f: e.closed && e.sets.length ? 1 : e.sets.length / SETS })), { w: 5, f: d.cardio.done ? 1 : 0 }];
  const pct = Math.round((parts.reduce((t, p) => t + p.f * p.w, 0) / parts.reduce((t, p) => t + p.w, 0)) * 100);
  return { parts, pct, steps: parts.filter((p) => p.f >= 1).length };
}

function progressBar(d) {
  const { parts, pct, steps } = sessionProgress(d); const old = ui.fills.id === d.id ? ui.fills : { pct, parts: parts.map((p) => p.f) };
  const word = pct >= 100 ? 'Tudo feito!' : pct >= 70 ? 'Falta pouco!' : pct >= 40 ? 'Já passou de boa parte' : pct > 0 ? 'Bom começo' : 'Vamos começar';
  // Desenha com o valor antigo; paintProgress anima até o novo.
  return `<div class="prog" role="progressbar" aria-label="Progresso do treino" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-valuetext="${pct}%, ${steps} de ${parts.length} etapas">
    <div class="ptxt"><b>${pct}%</b><span>${word}</span><span>${steps} de ${parts.length} etapas</span></div>
    <div class="ptrack">${parts.map((p, i) => `<span class="${p.f >= 1 ? 'full' : ''}" style="flex:${p.w}"><i style="transform:scaleX(${old.parts[i] ?? 0})" data-to="${p.f}"></i></span>`).join('')}<div class="pface" style="left:${old.pct}%" data-to="${pct}">${face(moodAt(pct))}</div></div></div>`;
}

function paintProgress(d) {
  const box = $('.prog'); if (!box) return;
  const { parts, pct } = sessionProgress(d); const grew = ui.fills.id === d.id && pct > ui.fills.pct;
  ui.fills = { id: d.id, pct, parts: parts.map((p) => p.f) };
  box.offsetWidth; // força o navegador a registrar o ponto de partida da animação
  box.querySelectorAll('i').forEach((i) => { i.style.transform = `scaleX(${i.dataset.to})`; });
  const f = $('.pface', box); f.style.left = `${pct}%`; if (grew) f.classList.add('hop');
}

function viewSession() {
  const d = D(); if (!d) { go('hoje'); return ''; }
  const day = dayOf(d); const cs = cardioStep(d);
  const chip = (i, label, done) => `<button data-act="goto" data-i="${i}" class="${d.step === i ? 'on' : ''} ${done ? 'ok' : ''}" ${d.step === i ? 'aria-current="step"' : ''}>${done ? '<span class="vh">feito: </span>' : ''}${label}</button>`;
  const head = `<header class="shead"><button class="txt" data-act="leave">Sair</button><div><b>Treino ${esc(d.dayId)}</b><span id="elapsed"></span></div><button class="txt" data-act="goto" data-i="${cs + 1}">Terminar</button></header>${progressBar(d)}
  <div class="steps" role="group" aria-label="Etapas do treino">${chip(0, 'Aquecer', d.warm)}${d.ex.map((e, i) => chip(i + 1, esc(EXERCISES[e.exId].name), exDone(e))).join('')}${chip(cs, 'Cardio', d.cardio.done)}${chip(cs + 1, 'Fim', false)}</div>`;
  let body;
  if (d.step === 0) body = viewWarm(d, day);
  else if (d.step < cs) body = viewExercise(d, d.ex[d.step - 1]);
  else if (d.step === cs) body = viewCardio(d);
  else body = viewFinish(d, day);
  return head + body;
}

function viewWarm(d, day) {
  const w = db.program(d.programId).weeks[d.week - 1];
  return `<section class="floor side"><div><h1>Aquecer</h1><p>5 minutos para soltar o corpo antes do peso.</p></div>${figure('Esteira inclinada', { live: true, crop: true })}</section>
  <section class="card"><ol class="how"><li>3 minutos de esteira ou bicicleta, bem leve.</li><li>10 círculos grandes com cada braço.</li><li>10 agachamentos sem peso, no seu ritmo.</li></ol></section>
  <section class="card"><h2>Semana ${d.week}: ${esc(w.name)}</h2><p>${plural(w.reps, 'repetição', 'repetições')} por série. ${esc(w.tip)}</p></section>
  <button class="btn big" data-act="warm-ok">Aquecido, vamos lá</button>`;
}

function viewExercise(d, e) {
  const ex = EXERCISES[e.exId]; const done = exDone(e); const p = db.planFor(e.exId);
  const f = done ? null : currentForm(d, e); const n = e.sets.length;
  const swap = dayOf(d).slots[e.slot].length > 1 && !n;
  const last = p.last ? `<p class="lastline"><b>Último treino (${dm(p.last.session.startedAt)}):</b> ${p.last.sets.map((s) => fmt(s.kg)).join(' · ')} kg.${p.next ? ` Combinado para hoje: <b>${fmt(p.next.kg)} kg</b>.` : ''}</p>` : '';
  // Na primeira vez o boneco aparece grande; depois fica ao lado do nome para o registro caber na tela.
  const big = e.first && !n;
  return `<section class="floor ex"><div class="${big ? 'bigfig' : 'side'}"><div><p class="kicker">${esc(ex.muscle)} · ${esc(ex.gear)}</p><h1>${esc(ex.name)}</h1></div>
    <button class="figbtn" data-act="how" data-id="${e.exId}" aria-label="Ver como fazer ${esc(ex.name)}">${figure(e.exId, { live: true, crop: !big })}<small>${big ? 'Toque para ver como fazer' : 'Ver maior'}</small></button></div>
    ${barbell(e.sets, plannedSets(d, e, f), done ? -1 : n, true)}</section>
  ${last}
  ${done ? viewNext(d, e, ex) : `<section class="card set"><div class="sethead"><h2>Série ${n + 1} de ${SETS}</h2><span>${SETNAME[n]}</span></div>
    <p class="why">${esc(f.why)}</p>
    <div class="two">${stepper('kg', f.kg, ex.step, ex.unit, 'Peso (kg)')}${stepper('reps', f.reps, 1, `meta: ${d.reps}`, 'Repetições')}</div>
    <h3>Fez a série? Toque em como foi</h3>${feelButtons('log')}</section>`}
  <details class="card"><summary>Como fazer</summary>${frames(e.exId)}${howList(ex)}</details>
  <label class="field">Nota para lembrar<input data-note maxlength="140" value="${esc(e.note)}" placeholder="Ex.: banco no furo 4"></label>
  <div class="row">${swap ? '<button class="btn ghost" data-act="swap">Trocar exercício</button>' : ''}${!done && n ? '<button class="btn ghost" data-act="close-ex">Parar neste exercício</button>' : ''}${!done && !n ? '<button class="btn ghost" data-act="next-step">Pular por enquanto</button>' : ''}</div>`;
}

function nextChoice(d, e) {
  const ex = EXERCISES[e.exId]; const rec = db.recommendFor(e, d.reps);
  const base = e.sets[e.sets.length - 1].kg;
  const opt = options(ex, rec.action === 'hold' ? rec.kg : base); opt[rec.action] = rec.kg;
  return { ex, rec, opt, sel: e.choice || { action: rec.action, kg: rec.kg } };
}

function viewNext(d, e, ex) {
  if (!e.sets.length) return `<section class="card"><p>Você pulou este exercício.</p><button class="btn" data-act="reopen">Fazer agora</button></section>`;
  const { rec, opt, sel } = nextChoice(d, e);
  const names = { up: 'Subir', hold: 'Manter', down: 'Descer' };
  const custom = !Object.entries(opt).some(([a, kg]) => a === sel.action && kg === sel.kg);
  const { steps, parts } = sessionProgress(d); const pesado = e.sets.filter((s) => s.feel === 'pesado').length >= 2;
  return `<section class="card praise">${mascot(pesado ? 'foco' : 'feliz', pesado ? 'forca' : 'joinha')}<div><h2>${pesado ? 'Que garra!' : steps % 2 ? 'Mandou bem!' : 'Isso aí!'}</h2><p>${esc(ex.name)}: ${plural(e.sets.length, 'série', 'séries')}, ${fmt(e.sets.reduce((t, s) => t + s.kg * s.reps, 0) * (ex.mult || 1), 0)} kg movidos.</p><p class="mut">${steps} de ${parts.length} etapas feitas</p></div></section>
  <section class="card next"><h2>E na próxima vez?</h2><p class="why">${esc(rec.why)}</p>
    <div class="opts" role="group" aria-label="Peso para a próxima vez">${['down', 'hold', 'up'].map((a) => `<button data-act="choose" data-a="${a}" data-kg="${opt[a]}" class="${sel.action === a && sel.kg === opt[a] ? 'on' : ''}" aria-pressed="${sel.action === a && sel.kg === opt[a]}"><small>${names[a]}</small><b>${fmt(opt[a])}<i> kg</i></b><em>${rec.action === a ? 'sugestão' : '&nbsp;'}</em></button>`).join('')}</div>
    <details ${custom ? 'open' : ''}><summary>Escolher outro peso</summary>${stepper('next', sel.kg, ex.step, ex.unit, 'Próxima vez (kg)')}</details>
    <button class="btn big" data-act="next-step">${d.step < d.ex.length ? `Próximo: ${esc(EXERCISES[d.ex[d.step].exId].name)}` : 'Ir para o cardio'}</button></section>`;
}

const cardioSec = (c) => c.acc + (c.run ? (Date.now() - c.run) / 1000 : 0);

function viewCardio(d) {
  const c = d.cardio;
  return `<section class="floor"><h1>Cardio</h1><p>Meta de hoje: ${c.target} minutos, num ritmo em que você ainda consegue conversar.</p>
    <div class="cardiofig">${figure(c.type, { live: true, t: 0.1 })}</div>
    <div class="timer" id="cardio-time">${clock(cardioSec(c))}</div>
    <button class="btn light" data-act="cardio-run">${c.run ? 'Pausar' : c.acc ? 'Continuar' : 'Iniciar cronômetro'}</button></section>
  <section class="card"><h2>Onde?</h2><div class="chips">${CARDIO.map((t) => `<button data-act="cardio-type" data-t="${t}" class="${c.type === t ? 'on' : ''}" aria-pressed="${c.type === t}">${t}</button>`).join('')}</div>
    ${stepper('cardio', c.min, 1, 'o cronômetro preenche ao pausar', 'Minutos feitos')}</section>
  <button class="btn big" data-act="cardio-ok">Salvar cardio</button>
  <button class="btn ghost" data-act="cardio-skip">Hoje não vou fazer</button>`;
}

function viewFinish(d, day) {
  const made = d.ex.filter((e) => e.sets.length); const open = d.ex.filter((e) => !exDone(e));
  const sets = made.reduce((n, e) => n + e.sets.length, 0);
  const { pct } = sessionProgress(d);
  return `<section class="floor side"><div><h1>${pct >= 100 ? 'Tudo feito!' : 'Terminar treino'}</h1><p>${plural(sets, 'série feita', 'séries feitas')}${d.cardio.done ? ` e ${d.cardio.min} min de cardio` : ''}.</p></div>${mascot(moodAt(Math.min(pct, 99)), 'forca')}</section>
  ${open.length ? `<section class="card"><h2>Ainda em aberto</h2><ul class="plain">${open.map((e) => `<li><button class="txt" data-act="goto" data-i="${d.ex.indexOf(e) + 1}">${esc(EXERCISES[e.exId].name)}</button> <span class="mut">${e.sets.length} de ${SETS} séries</span></li>`).join('')}</ul></section>` : ''}
  <section class="card"><label class="field">Como foi o treino?<textarea data-snote rows="3" maxlength="500" placeholder="Ex.: dormi mal, mas rendeu">${esc(d.note)}</textarea></label>
  <p class="mut">Antes de ir, alongue braços, peito e pernas por 2 ou 3 minutos.</p></section>
  ${sets || d.cardio.done ? '<button class="btn big" data-act="finish">Terminar e salvar</button>' : '<p class="mut">Faça pelo menos uma série ou o cardio para salvar.</p>'}
  <button class="btn ghost" data-act="discard">Descartar este treino</button>`;
}

function finish() {
  const d = D();
  const exercises = d.ex.filter((e) => e.sets.length).map((e) => {
    const { rec, sel } = nextChoice(d, e);
    return { exId: e.exId, slot: e.slot, w0: e.w0, sets: e.sets, rec: rec.action, next: { kg: sel.kg, action: sel.action, by: e.choice ? 'eu' : 'app' }, note: e.note.trim() };
  });
  const ok = db.put('session', d.id, {
    programId: d.programId, dayId: d.dayId, week: d.week, reps: d.reps, startedAt: d.startedAt,
    finishedAt: Math.min(Date.now(), d.lastAt + 10 * 6e4), exercises,
    cardio: d.cardio.done ? { type: d.cardio.type, min: d.cardio.min } : null, note: d.note.trim(),
  });
  if (!ok) { toast('Não consegui gravar. O treino continua aberto: libere espaço e tente de novo.'); return; }
  db.saveDraft(null); ui.day = null; ui.fills = []; ui.justDone = d.id; cheer(); go(`resumo/${d.id}`); confetti();
}

/* ---------- telas ---------- */

function viewWelcome() {
  return `<section class="floor hello"><div class="side"><div><h1>Anilha</h1><p>Oi! Eu guardo cada peso que você faz e sugiro o próximo.</p></div>${mascot('feliz', 'oi')}</div>${barbell(FEELS.concat('leve').map((feel, i) => ({ kg: [6, 8, 10, 11, 12][i], reps: 12, feel: ['leve', 'bom', 'bom', 'otimo', 'pesado'][i] })), [], -1, false)}</section>
  <form class="card" data-form="welcome"><h2>Para começar</h2>
    <label class="field">Como quer ser chamado? (opcional)<input name="name" maxlength="40" autocomplete="given-name"></label>
    <div class="two"><label class="field">Altura (cm)<input name="height" inputmode="decimal" required placeholder="cm"></label>
    <label class="field">Peso (kg)<input name="kg" inputmode="decimal" required placeholder="kg"></label></div>
    <p class="mut">Fica só neste aparelho, a não ser que você conecte o Firebase.</p>
    <button class="btn big">Começar</button></form>
  <button class="btn ghost" data-act="import">Já tenho um backup</button><button class="btn ghost" data-act="nav" data-to="firebase">Já uso com Firebase</button>`;
}

function weighCard() {
  const w = db.weights(); const last = w[w.length - 1];
  if (last && (Date.now() - new Date(`${last.date}T12:00`)) / 864e5 < 6.5) return '';
  return `<form class="card weigh" data-form="weigh"><label class="field">Pesagem da semana (kg)<input name="kg" inputmode="decimal" required placeholder="${last ? fmt(last.kg) : 'kg'}"></label><button class="btn">Guardar</button></form>`;
}

function viewHome() {
  const prog = db.program(); const pr = db.progress(prog); const week = prog.weeks[pr.week - 1]; const d = D();
  const day = prog.days.find((x) => x.id === (ui.day || pr.next.id)); const name = db.settings().name;
  const newer = db.newerProgram();
  const arrows = { up: 'sobe', hold: 'mantém', down: 'desce' };
  return `<section class="floor home"><p class="kicker">${name ? `Oi, ${esc(name)}. ` : ''}Semana ${pr.week} de ${prog.weeksTotal}: ${esc(week.name)}</p>
    <div class="side"><div><h1>Treino ${esc(day.id)}</h1><p class="lead">${esc(day.name)}</p></div>${figure(day.slots[0][0], { live: true, crop: true })}</div>
    <p>Cerca de ${estimateMinutes(day, week)} min · ${plural(day.slots.length, 'exercício', 'exercícios')} · ${SETS} séries de ${week.reps}</p>
    ${d ? `<button class="btn light big" data-act="resume">Continuar treino ${esc(d.dayId)} de ${dm(d.startedAt)}</button>` : `<button class="btn light big" data-act="start" data-day="${day.id}">Começar</button>`}
    <div class="month" role="img" aria-label="${pr.main.length} de ${pr.total} treinos do mês">${Array.from({ length: pr.total }, (_, i) => `<i class="${i < pr.main.length ? 'in' : ''}"></i>`).join('')}</div>
    <p class="mut">${Math.min(pr.main.length, pr.total)} de ${pr.total} treinos do mês na barra</p></section>
  ${newer ? `<section class="card"><h2>Treino novo: ${esc(newer.name)}</h2><p>${esc(newer.goal)}</p><button class="btn" data-act="use-program" data-id="${newer.id}">Usar este treino</button></section>`
    : pr.done ? `<section class="card praise">${mascot('joinha', 'joinha')}<div><h2>Seu mês fechou</h2><p>Veja o que evoluiu e copie o relatório para pedir o próximo treino. Até lá, pode repetir a semana 4.</p><button class="btn" data-act="nav" data-to="progresso">Ver fechamento</button></div></section>` : ''}
  <div class="seg3" role="group" aria-label="Escolher treino">${prog.days.map((x) => `<button data-act="pick-day" data-day="${x.id}" class="${x.id === day.id ? 'on' : ''}" aria-pressed="${x.id === day.id}">${x.main ? `Treino ${x.id}` : 'Bônus'}${x.id === pr.next.id ? '<small>próximo</small>' : `<small>${x.main ? '&nbsp;' : 'se sobrar gás'}</small>`}</button>`).join('')}</div>
  <section class="card"><ul class="exlist">${day.slots.map(([id]) => {
    const ex = EXERCISES[id]; const p = db.planFor(id);
    return `<li>${thumb(id)}<div class="grow"><b>${esc(ex.name)}</b><small>${esc(ex.muscle)}</small></div><div class="kg"><b>${fmt(p.kg)} kg</b><small>${p.first ? '1ª vez' : arrows[p.next?.action] || ''}</small></div></li>`;
  }).join('')}<li><span class="thumb">${figure('Bicicleta', { crop: true, t: 0.15 })}</span><div class="grow"><b>Cardio</b><small>Leve, no fim</small></div><div class="kg"><b>${week.cardio + (day.cardioExtra || 0)} min</b></div></li></ul></section>
  ${weighCard()}
  ${lastCard()}`;
}

const longDay = (t) => { const s = new Date(t).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return s[0].toUpperCase() + s.slice(1); };
const vol = (s) => volume(s.exercises, EXERCISES);
const mins = (s) => Math.max(1, Math.round((s.finishedAt - s.startedAt) / 6e4));

/** Linha de um treino salvo, que abre o painel do dia. */
const dayRow = (s) => `<button class="dayrow" data-act="nav" data-to="resumo/${esc(s.id)}"><span class="date"><b>${new Date(s.startedAt).getDate()}</b><small>${new Date(s.startedAt).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</small></span>
  <span class="grow"><b>Treino ${esc(s.dayId)}</b><small>${fmt(vol(s), 0)} kg · ${plural(s.exercises.reduce((n, e) => n + e.sets.length, 0), 'série', 'séries')} · ${mins(s)} min</small></span><span class="go" aria-hidden="true">›</span></button>`;

function lastCard() {
  const list = db.sessions(); if (!list.length) return '';
  return `<section class="card"><h2>Último treino</h2>${dayRow(list[list.length - 1])}</section>`;
}

/** Painel de um treino: abre ao terminar e depois pelo histórico. */
function viewSummary(id) {
  const all = db.sessions(); const s = all.find((x) => x.id === id); if (!s) { go('historico'); return ''; }
  const fresh = ui.justDone === id; const pr = db.progress(); const i = all.indexOf(s);
  const prs = s.exercises.filter((e) => {
    const before = db.history(e.exId).filter((h) => h.session.startedAt < s.startedAt);
    return before.length && topKg(e.sets) > Math.max(...before.map((h) => topKg(h.sets)));
  });
  const name = (e) => esc(EXERCISES[e.exId]?.name || e.exId); const mult = (e) => EXERCISES[e.exId]?.mult || 1;
  const sets = s.exercises.reduce((n, e) => n + e.sets.length, 0); const total = vol(s);
  const same = all.slice(0, i).filter((x) => x.dayId === s.dayId && x.programId === s.programId && vol(x) > 0).pop();
  const diff = same && total ? Math.round(((total - vol(same)) / vol(same)) * 100) : null;
  const amounts = s.exercises.map((e) => ({ e, kg: e.sets.reduce((v, x) => v + x.kg * x.reps, 0) * mult(e), reps: e.sets.reduce((v, x) => v + x.reps, 0) }));
  const top = Math.max(...amounts.map((x) => x.kg), 1);
  const trend = all.slice(Math.max(0, i - 6), i + 1).filter((x) => vol(x) > 0);
  const hero = fresh
    ? `<section class="floor party">${mascot('joinha', 'joinha', 'Mascote sorrindo e fazendo joinha')}<h1>${pr.done ? 'Você fechou o mês!' : prs.length ? 'Recorde! Mandou muito!' : 'Treino concluído!'}</h1><p>${db.settings().name ? `Parabéns, ${esc(db.settings().name)}. ` : ''}Está tudo salvo.${pr.done ? '' : ` ${pr.main.length} de ${pr.total} treinos do mês feitos.`}</p>`
    : `<button class="txt back" data-act="nav" data-to="historico">Voltar para o histórico</button><section class="floor"><p class="kicker">${longDay(s.startedAt)}</p><h1>Treino ${esc(s.dayId)}</h1>`;
  return `${hero}
    <dl class="tiles four"><div><dt>Peso movido</dt><dd>${fmt(total, 0)} kg</dd></div><div><dt>Séries</dt><dd>${sets}</dd></div><div><dt>Duração</dt><dd>${mins(s)} min</dd></div><div><dt>Cardio</dt><dd>${s.cardio?.min || 0} min</dd></div></dl>
    ${diff === null || (fresh && diff < 0) ? '' : `<p>${diff > 0 ? `${diff}% a mais` : diff < 0 ? `${-diff}% a menos` : 'O mesmo peso'} que o Treino ${esc(s.dayId)} anterior, de ${dm(same.startedAt)}.</p>`}</section>
  ${prs.length ? `<section class="card"><h2>${prs.length === 1 ? 'Recorde novo' : 'Recordes novos'}</h2><ul class="plain">${prs.map((e) => `<li><b>${name(e)}</b>: ${fmt(topKg(e.sets))} kg</li>`).join('')}</ul></section>` : ''}
  ${s.exercises.length ? `<section class="card"><h2>Peso em cada série</h2><p class="mut">Em kg. A cor mostra como você sentiu.</p>${legend()}
    <ul class="setcharts">${s.exercises.map((e) => `<li><div><b>${name(e)}</b><small>${e.sets.map((x) => fmt(x.reps)).join(' · ')} repetições</small>${e.note ? `<small>Nota: ${esc(e.note)}</small>` : ''}</div>${setBars(e.sets)}</li>`).join('')}</ul></section>
  <section class="card"><h2>Quantidade por exercício</h2><p class="mut">Peso vezes repetições, somando todas as séries.</p>
    <ul class="mbars wide">${amounts.map((x) => `<li><span>${name(x.e)}<small>${x.reps} repetições</small></span><span class="track"><i style="width:${(x.kg / top) * 100}%"></i></span><b>${fmt(x.kg, 0)}<small> kg</small></b></li>`).join('')}</ul></section>` : ''}
  ${trend.length > 1 ? `<section class="card"><h2>Este treino e os anteriores</h2><p class="mut">Peso movido em cada dia, em kg. Toque em uma coluna para ver o valor.</p>${columns(trend.map((x) => ({ label: dm(x.startedAt), y: vol(x), on: x.id === id, tip: `${dm(x.startedAt)}, Treino ${x.dayId}: ${fmt(vol(x), 0)} kg` })))}</section>` : ''}
  ${muscleCard('O que você treinou', [s])}
  ${s.cardio || s.note ? `<section class="card">${s.cardio ? `<h2>Cardio</h2><p>${esc(s.cardio.type)}, ${fmt(s.cardio.min)} minutos.</p>` : ''}${s.note ? `<h2>Sua observação</h2><p>${esc(s.note)}</p>` : ''}</section>` : ''}
  ${s.exercises.length ? `<section class="card"><h2>Combinado para a próxima</h2><ul class="exlist">${s.exercises.map((e) => `<li><div><b>${name(e)}</b><small>neste dia: ${fmt(topKg(e.sets))} kg</small></div><div class="kg"><b>${fmt(e.next?.kg ?? topKg(e.sets))} kg</b><small>${e.next?.by === 'eu' ? 'escolha sua' : 'sugestão'}</small></div></li>`).join('')}</ul></section>` : ''}
  ${fresh ? `<button class="btn big" data-act="nav" data-to="${pr.done ? 'progresso' : 'hoje'}">${pr.done ? 'Ver fechamento do mês' : 'Pronto'}</button>` : `<button class="btn ghost danger" data-act="del-session" data-id="${esc(s.id)}">Apagar este treino</button>`}`;
}

function viewProgress() {
  const prog = db.program(); const pr = db.progress(prog); const { list } = pr; const w = db.weights();
  const wIn = list.length ? w.filter((x) => new Date(`${x.date}T23:59`).getTime() >= list[0].startedAt - 7 * 864e5) : w;
  const weightCard = `<section class="card"><h2>Peso corporal</h2>${wIn.length ? `${line(wIn.map((x) => ({ label: dmIso(x.date), y: x.kg })), { title: 'Peso corporal', pad: 1 })}${table(['Data', 'kg'], wIn.map((x) => [dmIso(x.date), fmt(x.kg)]))}` : '<p class="mut">Nenhuma pesagem ainda.</p>'}
    <form class="weigh" data-form="weigh"><label class="field">Peso de hoje (kg)<input name="kg" inputmode="decimal" required></label><button class="btn">Guardar</button></form></section>`;
  if (!list.length) return `<h1 class="page">Progresso</h1><section class="card"><h2>Seu painel aparece aqui</h2><p>Depois do primeiro treino você já vê a evolução de cada exercício. Com 4 semanas, o fechamento do mês fica pronto.</p><button class="btn" data-act="nav" data-to="hoje">Ver o treino de hoje</button></section>${weightCard}`;
  const st = stats(list); const tips = insights(st);
  const dW = wIn.length > 1 ? wIn[wIn.length - 1].kg - wIn[0].kg : null;
  const sel = st.exercises.find((e) => e.id === ui.exSel) || st.exercises[0];
  const weeks = {};
  list.forEach((s) => s.exercises.forEach((e) => e.sets.forEach((x) => { const c = (weeks[s.week] ||= { leve: 0, bom: 0, otimo: 0, pesado: 0 }); c[x.feel]++; })));
  const wk = Object.entries(weeks);
  return `<h1 class="page">Progresso</h1><p class="sub">${esc(prog.name)}</p>
  <section class="floor"><h2>${pr.done ? 'Fechamento do mês' : `Faltam ${pr.total - pr.main.length} treinos para fechar o mês`}</h2>
    <dl class="tiles four"><div><dt>Treinos</dt><dd>${pr.main.length}<small> de ${pr.total}</small></dd></div><div><dt>Peso movido</dt><dd>${st.volume >= 10000 ? `${fmt(st.volume / 1000, 1)} t` : `${fmt(st.volume, 0)} kg`}</dd></div><div><dt>Cardio</dt><dd>${fmt(st.cardio)} min</dd></div><div><dt>Peso corporal</dt><dd>${dW === null ? '–' : `${dW > 0 ? '+' : ''}${fmt(dW, 1)} kg`}</dd></div></dl>
    <button class="btn light" data-act="report">${pr.done ? 'Copiar relatório para o próximo treino' : 'Copiar relatório parcial'}</button>
    <p class="mut">Cole a mensagem na conversa com seu assistente de IA e diga o que quer para o próximo mês.</p></section>
  ${tips.length ? `<section class="card"><h2>O que os números dizem</h2><ul class="tips">${tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
  ${sel ? `<section class="card"><h2>Carga por exercício</h2><p class="mut">Maior peso nas séries principais. Toque para abrir o gráfico.</p>
    <ul class="exrows">${st.exercises.map((e) => `<li><button data-act="ex-sel" data-id="${e.id}" class="${e.id === sel.id ? 'on' : ''}" aria-expanded="${e.id === sel.id}"><span><b>${esc(e.name)}</b><small>${e.points.length > 1 ? `${fmt(e.first)} → ${fmt(e.last)} kg` : `${fmt(e.last)} kg, 1 treino`}</small></span>${spark(e.points.map((p) => p.kg))}<em>${e.points.length > 1 ? `${e.gain > 0 ? '+' : ''}${fmt(e.gain)}` : ''}</em></button>
      ${e.id === sel.id ? `<div class="open">${line(e.points.map((p) => ({ label: dm(p.date), y: p.kg })), { title: e.name })}${table(['Data', 'kg', 'Séries'], e.points.map((p) => [dm(p.date), fmt(p.kg), p.entry.sets.map((s) => `${fmt(s.kg)}×${s.reps}`).join(', ')]))}</div>` : ''}</li>`).join('')}</ul></section>
  ${muscleCard('Músculos mais treinados', list)}
  <section class="card"><h2>Como as séries foram sentidas</h2>${legend()}${feelBars(wk.map(([k, counts]) => ({ label: `Sem. ${k}`, counts })))}${table(['Semana', ...FEELS.map((f) => FEEL[f].label)], wk.map(([k, c]) => [k, ...FEELS.map((f) => c[f])]))}</section>` : ''}
  ${weightCard}`;
}

/** Calendário do mês: dia treinado vira uma anilha que abre o painel. */
function calendar(list) {
  const base = ui.cal ? new Date(ui.cal[0], ui.cal[1], 1) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const y = base.getFullYear(); const m = base.getMonth(); const n = new Date(y, m + 1, 0).getDate(); const today = db.isoDay();
  const by = {}; list.forEach((s) => { (by[db.isoDay(new Date(s.startedAt))] ||= []).push(s); });
  const cells = Array.from({ length: n }, (_, k) => {
    const iso = db.isoDay(new Date(y, m, k + 1)); const s = by[iso]?.[0];
    return s ? `<button class="on ${iso === today ? 'today' : ''}" data-act="nav" data-to="resumo/${esc(s.id)}" aria-label="Dia ${k + 1}, Treino ${esc(s.dayId)}. Abrir painel"><b>${k + 1}</b><small>${esc(s.dayId)}</small></button>` : `<span class="${iso === today ? 'today' : ''}">${k + 1}</span>`;
  });
  const count = list.filter((s) => { const d = new Date(s.startedAt); return d.getFullYear() === y && d.getMonth() === m; }).length;
  const now = new Date(); const last = y === now.getFullYear() && m === now.getMonth(); const title = base.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return `<section class="card"><div class="calhead"><button data-act="cal" data-d="-1" aria-label="Mês anterior">‹</button><h2>${title[0].toUpperCase() + title.slice(1)}</h2><button data-act="cal" data-d="1" aria-label="Próximo mês" ${last ? 'disabled' : ''}>›</button></div>
    <div class="cal">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => `<em aria-hidden="true">${x}</em>`).join('')}${'<i></i>'.repeat(base.getDay())}${cells.join('')}</div>
    <p class="mut">${count ? `${plural(count, 'treino', 'treinos')} neste mês. Toque em um dia para ver o painel.` : 'Nenhum treino neste mês.'}</p></section>`;
}

function viewHistory() {
  const list = db.sessions().reverse();
  return `<h1 class="page">Histórico</h1>${list.length ? `${calendar(list)}<section class="card"><h2>Todos os treinos</h2><div class="days">${list.map(dayRow).join('')}</div></section>` : `<section class="card empty">${mascot('inicio', 'oi')}<p>Cada treino que você terminar fica guardado aqui, com um painel do dia.</p></section>`}`;
}

function cloudLine() {
  const s = cloud.status;
  if (s.error) return s.error;
  return { off: 'Desligado. Seus dados estão só neste aparelho.', loading: 'Conectando…', login: 'Conectado ao projeto. Falta entrar na sua conta.', error: 'Não conectou.',
    on: `Ligado como ${s.email}. ${s.lastSync ? `Última cópia às ${new Date(s.lastSync).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.` : 'Copiando…'}` }[s.state];
}

function viewSettings() {
  const s = db.settings();
  return `<h1 class="page">Ajustes</h1>
  <form class="card" data-form="profile"><h2>Você</h2><label class="field">Nome<input name="name" maxlength="40" value="${esc(s.name)}"></label><label class="field">Altura (cm)<input name="height" inputmode="decimal" value="${s.height ? fmt(s.height) : ''}"></label>
    <label class="check"><input type="checkbox" name="sound" ${s.sound === false ? '' : 'checked'}> Tocar som quando o descanso acabar</label><button class="btn">Salvar</button></form>
  <section class="card"><h2>Cópia na nuvem</h2><p id="cloud-line">${esc(cloudLine())}</p><button class="btn" data-act="nav" data-to="firebase">${cloud.config() ? 'Ver conexão' : 'Conectar Firebase'}</button></section>
  <section class="card"><h2>Backup em arquivo</h2><p>Baixe de vez em quando se não usar a nuvem. Se o navegador limpar os dados, o arquivo traz tudo de volta.</p><div class="row"><button class="btn" data-act="export">Baixar backup</button><button class="btn ghost" data-act="import">Restaurar</button></div></section>
  <section class="card"><h2>Colocar na tela inicial</h2><p><b>iPhone:</b> no Safari, toque em Compartilhar e em Adicionar à Tela de Início.<br><b>Android:</b> no Chrome, abra o menu e toque em Instalar aplicativo.</p><p class="mut">No iPhone, faça isso antes do primeiro treino: o aplicativo instalado tem a memória separada da do Safari.</p></section>
  <section class="card"><h2>Cuide-se</h2><p>Pare e procure ajuda se sentir dor no peito, tontura ou falta de ar fora do normal. Se está voltando depois de muito tempo parado, uma consulta médica antes de aumentar a intensidade é uma boa ideia.</p></section>
  <button class="btn ghost danger" data-act="wipe">Apagar tudo deste aparelho</button>`;
}

function viewFirebase() {
  const s = cloud.status; const has = cloud.config();
  const A = (href, t) => `<a href="${href}" target="_blank" rel="noopener">${t}</a>`;
  const back = '<button class="txt back" data-act="nav" data-to="ajustes">Voltar para Ajustes</button>';
  const err = s.error || ui.fbMsg ? `<p class="err" role="alert">${esc(ui.fbMsg || s.error)}</p>` : '';
  if (has && s.state === 'on') return `${back}<h1 class="page">Firebase</h1><section class="card"><h2>Tudo ligado</h2>${err}<p>${esc(cloudLine())}</p><p>Cada treino salvo é copiado sozinho. Em outro aparelho, conecte o mesmo projeto e entre com a mesma conta.</p><div class="row"><button class="btn" data-act="sync">Copiar agora</button><button class="btn ghost" data-act="logout">Sair da conta</button></div></section>${cloud.configFromFile() ? '' : '<button class="btn ghost danger" data-act="disconnect">Desconectar este projeto</button>'}`;
  if (has) return `${back}<h1 class="page">Firebase</h1>${s.state === 'loading' ? '<section class="card"><p>Conectando…</p></section>' : `<form class="card" data-form="login"><h2>Entre na sua conta</h2>${err}<p>Primeira vez? Escolha um e-mail e uma senha e toque em Criar conta.</p>
    <label class="field">E-mail<input name="email" type="email" autocomplete="username" required></label><label class="field">Senha<input name="password" type="password" autocomplete="current-password" minlength="6" required></label>
    <div class="row"><button class="btn" value="in">Entrar</button><button class="btn ghost" value="new">Criar conta</button></div><button type="button" class="txt" data-act="reset-pass">Esqueci a senha</button></form>`}${cloud.configFromFile() ? '' : '<button class="btn ghost danger" data-act="disconnect">Desconectar este projeto</button>'}`;
  return `${back}<h1 class="page">Conectar Firebase</h1><p class="sub">Opcional e gratuito para uso pessoal. Leva uns 10 minutos, melhor no computador.</p>
  <ol class="guide">
    <li class="card"><h2>Criar o projeto</h2><p>Abra o ${A('https://console.firebase.google.com/', 'console do Firebase')} e crie um projeto chamado <b>anilha</b>. Pode desligar o Google Analytics.</p></li>
    <li class="card"><h2>Ligar o login</h2><p>No menu, abra <b>Authentication</b> e toque em começar. Em métodos de login, ative <b>E-mail/senha</b> e salve.</p></li>
    <li class="card"><h2>Criar o banco e as regras</h2><p>Abra <b>Firestore Database</b> e crie o banco em <b>modo de produção</b>, na região mais perto de você (São Paulo é southamerica-east1). Depois, na aba <b>Regras</b>, troque tudo por este texto e publique:</p><pre id="rules">${esc(RULES)}</pre><button class="btn ghost" data-act="copy-rules">Copiar regras</button></li>
    <li class="card"><h2>Pegar a configuração</h2><p>Nas <b>configurações do projeto</b> (engrenagem), em <b>Seus aplicativos</b>, escolha o ícone Web <b>&lt;/&gt;</b>, registre com o nome anilha e copie o bloco <b>firebaseConfig</b>.</p></li>
    <li class="card"><h2>Colar e conectar</h2><form data-form="fbconfig">${err}<label class="field">Bloco firebaseConfig<textarea name="cfg" rows="7" required spellcheck="false" autocapitalize="off" placeholder="const firebaseConfig = {&#10;  apiKey: &quot;...&quot;,&#10;  projectId: &quot;...&quot;,&#10;  appId: &quot;...&quot;&#10;};"></textarea></label><button class="btn big">Conectar</button></form></li>
  </ol>`;
}

const RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/records/{id} {
      allow read, write: if request.auth != null
                         && request.auth.uid == uid;
    }
  }
}`;

/* ---------- navegação ---------- */

const route = () => location.hash.replace(/^#\/?/, '') || 'hoje';
function go(r) { if (route() === r) render(true); else location.hash = `#/${r}`; }

function render(top = false) {
  const [name, arg] = route().split('/');
  const fresh = !db.settings().height;
  const inSession = name === 'treino';
  if (fresh && name !== 'firebase') app.innerHTML = viewWelcome();
  else {
    const views = { hoje: viewHome, treino: viewSession, progresso: viewProgress, historico: viewHistory, ajustes: viewSettings, firebase: viewFirebase, resumo: () => viewSummary(arg) };
    app.innerHTML = (views[name] || viewHome)();
  }
  tabs.hidden = fresh || inSession;
  tabs.innerHTML = [['hoje', 'Hoje'], ['progresso', 'Progresso'], ['historico', 'Histórico'], ['ajustes', 'Ajustes']]
    .map(([k, t]) => `<a href="#/${k}" ${k === name ? 'aria-current="page"' : ''}>${svg(k)}<span>${t}</span></a>`).join('');
  document.body.classList.toggle('in-session', inSession && !fresh);
  bindCharts(app); animate(document); tick(); if (inSession && D()) paintProgress(D());
  if (inSession) $('.steps .on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  if (top) scrollTo(0, 0);
  keepAwake(inSession);
}

/* ---------- descanso, som e tela acesa ---------- */

let audio; let lock;
function unlockAudio() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* sem áudio */ } }
function beep() {
  if (db.settings().sound === false || !audio) return;
  [0, 0.18, 0.36].forEach((t, i) => {
    const o = audio.createOscillator(); const g = audio.createGain(); const at = audio.currentTime + t;
    o.frequency.value = i === 2 ? 1046 : 784; g.gain.setValueAtTime(0.25, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
    o.connect(g).connect(audio.destination); o.start(at); o.stop(at + 0.16);
  });
}
async function keepAwake(on) {
  try {
    if (on && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); }
    if (!on && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
}

function tick() {
  const d = D(); const on = route() === 'treino' && d?.rest;
  if (d && $('#elapsed')) $('#elapsed').textContent = `${Math.max(0, Math.floor((Date.now() - d.startedAt) / 6e4))} min`;
  if (d && $('#cardio-time')) $('#cardio-time').textContent = clock(cardioSec(d.cardio));
  if (!on) { restEl.hidden = true; return; }
  const left = (d.rest.end - Date.now()) / 1000;
  if (left <= 0) {
    const late = left < -5; d.rest = null; saveD(d); restEl.hidden = true;
    if (!late) { beep(); navigator.vibrate?.([120, 60, 120]); toast('Descanso acabou. Bora para a próxima série.'); }
    return;
  }
  if (restEl.hidden || !restEl.firstChild) restEl.innerHTML = '<div class="fill"></div><div class="rtxt"><small>Descanse</small><b></b></div><button data-act="rest" data-s="-15">−15 s</button><button data-act="rest" data-s="15">+15 s</button><button data-act="rest-skip">Pular</button>';
  restEl.hidden = false; $('b', restEl).textContent = clock(Math.ceil(left));
  $('.fill', restEl).style.transform = `scaleX(${Math.min(1, left / d.rest.total)})`;
}
setInterval(tick, 250);

function cheer() {
  navigator.vibrate?.([60, 40, 60, 40, 140]);
  if (db.settings().sound === false || !audio) return;
  [523, 659, 784, 1046].forEach((hz, i) => {
    const o = audio.createOscillator(); const g = audio.createGain(); const at = audio.currentTime + i * 0.12; const len = i === 3 ? 0.45 : 0.14;
    o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(0.22, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
    o.connect(g).connect(audio.destination); o.start(at); o.stop(at + len);
  });
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'drop'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = Array.from({ length: 22 }, (_, i) => `<i class="${FEELS[i % 4]}" style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.09}s;--r:${((i * 71) % 360) - 180}deg;height:${34 + (i % 4) * 12}px"></i>`).join('');
  document.body.append(box); setTimeout(() => box.remove(), 3200);
}

/* ---------- ações ---------- */

function setField(name, value) {
  const d = D(); const v = Math.max(0, Math.round(value * 100) / 100);
  if (name === 'kg' || name === 'reps') ui.form[name] = v;
  else if (name === 'cardio') { d.cardio.min = Math.round(v); saveD(d); }
  else if (name === 'next') {
    const e = d.ex[d.step - 1]; const base = e.sets[e.sets.length - 1].kg;
    if (v > 0) { e.choice = { kg: v, action: v > base ? 'up' : v < base ? 'down' : 'hold' }; saveD(d); render(); }
    return;
  } else if (name === 'ekg' || name === 'ereps') ui.edit[name === 'ekg' ? 'kg' : 'reps'] = v;
  const el = document.getElementById(`f-${name}`); if (el) el.value = fmt(v);
  if (name === 'kg') { const b = $('.slot.now b'); if (b) b.textContent = fmt(v); }
}

function editSheet() {
  const { i, kg, reps, feel, last, step } = ui.edit;
  openSheet(`<h2>Série ${i + 1}</h2><div class="two">${stepper('ekg', kg, step, '', 'Peso (kg)')}${stepper('ereps', reps, 1, '', 'Repetições')}</div>${feelButtons('edit-feel', feel)}
    <div class="row">${last ? '<button class="btn ghost danger" data-act="edit-del">Apagar série</button>' : '<button class="btn ghost" data-act="close">Cancelar</button>'}<button class="btn" data-act="edit-save">Salvar</button></div>`);
}

async function copy(text, ok) {
  try { await navigator.clipboard.writeText(text); toast(ok); } catch {
    openSheet(`<h2>Copie o texto</h2><textarea rows="12" readonly>${esc(text)}</textarea><button class="btn" data-act="close">Fechar</button>`); $('textarea', sheet).select();
  }
}

const acts = {
  nav: (b) => go(b.dataset.to),
  close: () => sheet.close(),
  how: (b) => howSheet(b.dataset.id),
  cal: (b) => { const n = new Date(); const [y, m] = ui.cal || [n.getFullYear(), n.getMonth()]; const d = new Date(y, m + Number(b.dataset.d), 1); ui.cal = [d.getFullYear(), d.getMonth()]; render(); },
  confirm: () => { sheet.close(); ui.confirm?.(); ui.confirm = null; },
  tip: (b) => toast(b.dataset.tip),
  'pick-day': (b) => { ui.day = b.dataset.day; render(); },
  start: (b) => { unlockAudio(); startSession(db.program().days.find((x) => x.id === b.dataset.day)); },
  resume: () => go('treino'),
  leave: () => { go('hoje'); toast('O treino fica guardado. É só continuar.'); },
  goto: (b) => { const d = D(); d.step = Number(b.dataset.i); saveD(d); render(true); },
  'warm-ok': () => { const d = D(); d.warm = true; d.step = 1; d.lastAt = Date.now(); saveD(d); render(true); },
  step: (b) => { const el = document.getElementById(`f-${b.dataset.f}`); setField(b.dataset.f, (num(el.value) || 0) + Number(b.dataset.d)); },
  log: (b) => logSet(b.dataset.feel),
  'next-step': () => { const d = D(); d.step += 1; d.rest = null; saveD(d); render(true); },
  'close-ex': () => { const d = D(); d.ex[d.step - 1].closed = true; d.rest = null; saveD(d); render(); },
  reopen: () => { const d = D(); d.ex[d.step - 1].closed = false; saveD(d); render(); },
  choose: (b) => { const d = D(); d.ex[d.step - 1].choice = { action: b.dataset.a, kg: Number(b.dataset.kg) }; saveD(d); render(); },
  swap: () => {
    const d = D(); const e = d.ex[d.step - 1]; const ids = dayOf(d).slots[e.slot]; const id = ids[(ids.indexOf(e.exId) + 1) % ids.length];
    d.ex[d.step - 1] = newEntry(e.slot, id); saveD(d); render(); toast(`Trocado por ${EXERCISES[id].name}.`);
  },
  'edit-set': (b) => { const e = D().ex[D().step - 1]; const i = Number(b.dataset.i); ui.edit = { ...e.sets[i], i, last: i === e.sets.length - 1, step: EXERCISES[e.exId].step }; editSheet(); },
  'edit-feel': (b) => { ui.edit.feel = b.dataset.feel; editSheet(); },
  'edit-save': () => {
    const { i, kg, reps, feel } = ui.edit; if (!(kg > 0) || !(reps > 0)) { toast('Confira o peso e as repetições.'); return; }
    const d = D(); d.ex[d.step - 1].sets[i] = { kg, reps: Math.round(reps), feel }; d.ex[d.step - 1].choice = null; ui.form = null; saveD(d); sheet.close(); render();
  },
  'edit-del': () => { const d = D(); const e = d.ex[d.step - 1]; e.sets.pop(); e.closed = false; e.choice = null; d.rest = null; ui.form = null; saveD(d); sheet.close(); render(); },
  rest: (b) => { const d = D(); if (!d.rest) return; d.rest.end += Number(b.dataset.s) * 1000; d.rest.total = Math.max(d.rest.total, (d.rest.end - Date.now()) / 1000); if (d.rest.end <= Date.now()) d.rest = null; saveD(d); tick(); },
  'rest-skip': () => { const d = D(); d.rest = null; saveD(d); tick(); },
  'cardio-run': () => {
    const d = D(); const c = d.cardio;
    if (c.run) { c.acc = cardioSec(c); c.run = null; c.min = Math.max(1, Math.round(c.acc / 60)); } else c.run = Date.now();
    d.lastAt = Date.now(); saveD(d); render();
  },
  'cardio-type': (b) => { const d = D(); d.cardio.type = b.dataset.t; saveD(d); render(); },
  'cardio-ok': () => {
    const d = D(); const c = d.cardio;
    if (c.run) { c.acc = cardioSec(c); c.run = null; c.min = Math.max(1, Math.round(c.acc / 60)); }
    if (!c.min) { toast('Coloque quantos minutos você fez.'); return; }
    c.done = true; d.lastAt = Date.now(); d.step += 1; saveD(d); render(true);
  },
  'cardio-skip': () => { const d = D(); d.cardio.done = false; d.cardio.run = null; d.step += 1; saveD(d); render(true); },
  finish,
  discard: () => ask('Descartar este treino?', 'As séries de hoje não serão guardadas.', 'Descartar', () => { db.saveDraft(null); go('hoje'); }),
  'ex-sel': (b) => { ui.exSel = b.dataset.id; const y = scrollY; render(); scrollTo(0, y); },
  report: () => { const pr = db.progress(); copy(reportText({ ...pr, prog: db.program(), profile: db.settings(), weights: db.weights() }), 'Relatório copiado. Agora é só colar na conversa.'); },
  'use-program': (b) => { db.saveSettings({ programId: b.dataset.id }); ui.day = null; render(true); },
  'del-session': (b) => ask('Apagar este treino?', 'Ele sai do histórico, dos gráficos e das sugestões.', 'Apagar', () => { db.remove(b.dataset.id); go('historico'); }),
  export: () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([db.exportData()], { type: 'application/json' }));
    a.download = `anilha-backup-${db.isoDay()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  import: () => {
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'application/json,.json';
    f.onchange = async () => { try { const n = db.importData(await f.files[0].text()); toast(n ? `${plural(n, 'registro recuperado', 'registros recuperados')}.` : 'Você já tinha tudo deste backup.'); cloud.syncSoon(); render(true); } catch { toast('Não consegui ler. Escolha um arquivo de backup do Anilha.'); } };
    f.click();
  },
  wipe: () => ask('Apagar tudo?', 'Treinos, pesos e ajustes saem deste aparelho. Baixe um backup antes se quiser guardar.', 'Apagar tudo', async () => { await cloud.disconnect(); db.wipe(); location.hash = ''; location.reload(); }),
  'copy-rules': () => copy(RULES, 'Regras copiadas.'),
  sync: async () => { await cloud.sync(); toast(cloud.status.error || 'Cópia feita.'); },
  logout: () => cloud.logout(),
  disconnect: () => ask('Desconectar o projeto?', 'Os treinos continuam neste aparelho e no Firebase. Só a ligação entre eles sai.', 'Desconectar', async () => { await cloud.disconnect(); location.reload(); }),
  'reset-pass': async () => {
    const email = $('[name=email]').value.trim(); if (!email) { toast('Escreva seu e-mail primeiro.'); return; }
    try { await cloud.resetPassword(email); toast('Se houver conta com esse e-mail, o link chega em instantes.'); } catch (e) { toast(e.message); }
  },
};

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (b) acts[b.dataset.act]?.(b);
  else if (ev.target === sheet) sheet.close();
});
document.addEventListener('change', (ev) => {
  const f = ev.target.dataset?.f; if (!f) return;
  const v = num(ev.target.value); if (Number.isNaN(v)) { toast('Use só números, como 12,5.'); render(); return; }
  setField(f, v);
});
document.addEventListener('focusin', (ev) => { if (ev.target.matches?.('input[data-f]')) ev.target.select(); });
document.addEventListener('input', (ev) => {
  const t = ev.target;
  // Grava enquanto digita: o toque em "como foi" pode vir antes do evento change.
  if (t.dataset.f === 'kg' || t.dataset.f === 'reps') { const v = num(t.value); if (v > 0) ui.form[t.dataset.f] = v; }
  if ('note' in t.dataset) { const d = D(); d.ex[d.step - 1].note = t.value; saveD(d); }
  if ('snote' in t.dataset) { const d = D(); d.note = t.value; saveD(d); }
});
document.addEventListener('submit', async (ev) => {
  const form = ev.target.dataset.form; if (!form) return; ev.preventDefault();
  const v = Object.fromEntries(new FormData(ev.target));
  const okKg = (k) => k >= 30 && k <= 350; const okH = (h) => h >= 100 && h <= 230;
  if (form === 'welcome') {
    let h = num(v.height); if (h < 3) h *= 100; const kg = num(v.kg);
    if (!okH(h)) { toast('Confira a altura, em centímetros.'); return; } if (!okKg(kg)) { toast('Confira o peso, em quilos.'); return; }
    db.saveWeight(kg); db.saveSettings({ name: v.name.trim(), height: Math.round(h) }); navigator.storage?.persist?.(); render(true);
  } else if (form === 'weigh') {
    const kg = num(v.kg); if (!okKg(kg)) { toast('Confira o peso, em quilos.'); return; } db.saveWeight(kg); toast('Peso guardado.'); render();
  } else if (form === 'profile') {
    let h = num(v.height); if (h < 3) h *= 100; if (!okH(h)) { toast('Confira a altura, em centímetros.'); return; }
    db.saveSettings({ name: v.name.trim(), height: Math.round(h), sound: !!v.sound }); toast('Salvo.'); render();
  } else if (form === 'fbconfig') {
    try { ui.fbMsg = null; cloud.saveConfig(cloud.parseConfig(v.cfg)); cloud.start(); } catch (e) { ui.fbMsg = null; toast(e.message); }
  } else if (form === 'login') {
    const btn = ev.submitter; btn.disabled = true;
    try { ui.fbMsg = null; await cloud.login(v.email.trim(), v.password, btn.value === 'new'); toast('Conectado. Copiando seus treinos.'); } catch (e) { toast(e.message); btn.disabled = false; }
  }
});

addEventListener('hashchange', () => { ui.fbMsg = null; if (route() !== `resumo/${ui.justDone}`) ui.justDone = null; render(true); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { keepAwake(route() === 'treino'); cloud.syncSoon(); } });
addEventListener('online', () => cloud.syncSoon());
db.onChange(() => cloud.syncSoon());
cloud.onStatus(() => {
  const r = route();
  if (r === 'firebase') render(); else if (r === 'ajustes') { const l = $('#cloud-line'); if (l) l.textContent = cloudLine(); }
  else if (cloud.status.pulled && r !== 'treino') { cloud.status.pulled = 0; render(); }
});
render(true);
cloud.start();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
