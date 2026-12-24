// Memória do aplicativo. Tudo fica no aparelho; o Firebase, se conectado, é uma cópia.
// Cada registro: { id, kind: 'session'|'weight'|'settings', updatedAt, deleted?, data }
import { EXERCISES, PROGRAMS } from './programs.js';
import { recommend, topKg } from './coach.js';

const KEY = 'anilha.v1';
const listeners = new Set();
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.records) return { records: s.records, draft: s.draft || null };
  } catch { /* memória vazia ou ilegível: começa do zero */ }
  return { records: {}, draft: null };
}

/** Grava no aparelho. Devolve false se o navegador recusar (memória cheia ou modo privado). */
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export const onChange = (fn) => { listeners.add(fn); };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const isoDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function put(kind, id, data) {
  state.records[id] = { id, kind, updatedAt: Date.now(), data };
  const ok = persist();
  listeners.forEach((fn) => fn());
  return ok;
}

export function remove(id) {
  const r = state.records[id];
  if (!r) return;
  state.records[id] = { id, kind: r.kind, updatedAt: Date.now(), deleted: true, data: null };
  persist();
  listeners.forEach((fn) => fn());
}

export const records = () => state.records;

/** Junta registros de fora (nuvem ou backup). Vale sempre o mais recente. */
export function merge(list) {
  let changed = 0;
  for (const r of list) {
    if (!r || typeof r.id !== 'string' || !['session', 'weight', 'settings'].includes(r.kind)) continue;
    if (!r.deleted && !validData(r.kind, r.data)) continue;
    const mine = state.records[r.id];
    if (mine && mine.updatedAt >= r.updatedAt) continue;
    state.records[r.id] = {
      id: r.id, kind: r.kind, updatedAt: Number(r.updatedAt) || 0,
      ...(r.deleted ? { deleted: true, data: null } : { data: r.data }),
    };
    changed++;
  }
  if (changed) persist();
  return changed;
}

function validData(kind, d) {
  if (!d || typeof d !== 'object') return false;
  if (kind === 'session') return Array.isArray(d.exercises) && d.exercises.every((e) => Array.isArray(e.sets) && e.sets.length) && !!d.startedAt;
  if (kind === 'weight') return Number.isFinite(d.kg) && typeof d.date === 'string';
  return true;
}

const all = (kind) => Object.values(state.records).filter((r) => r.kind === kind && !r.deleted);

export const sessions = () => all('session').map((r) => ({ id: r.id, ...r.data })).sort((a, b) => a.startedAt - b.startedAt);
export const weights = () => all('weight').map((r) => ({ id: r.id, ...r.data })).sort((a, b) => a.date.localeCompare(b.date));

export const settings = () => state.records.settings?.data || {};
export const saveSettings = (patch) => put('settings', 'settings', { ...settings(), ...patch });
export const saveWeight = (kg, date = isoDay()) => put('weight', `w-${date}`, { kg, date });

export const draft = () => state.draft;
export function saveDraft(d) { state.draft = d; return persist(); }

export function program(id = settings().programId) {
  return PROGRAMS.find((p) => p.id === id) || PROGRAMS[0];
}
export function newerProgram() {
  const i = PROGRAMS.indexOf(program());
  return i < PROGRAMS.length - 1 ? PROGRAMS[PROGRAMS.length - 1] : null;
}

/** Em que ponto do mês a pessoa está, contando treinos A e B terminados. */
export function progress(prog = program()) {
  const list = sessions().filter((s) => s.programId === prog.id);
  const main = list.filter((s) => prog.days.find((d) => d.id === s.dayId)?.main);
  const total = prog.weeksTotal * prog.perWeek;
  const week = Math.min(prog.weeksTotal, Math.floor(main.length / prog.perWeek) + 1);
  const mains = prog.days.filter((d) => d.main);
  const lastMain = main[main.length - 1];
  const next = lastMain ? mains[(mains.findIndex((d) => d.id === lastMain.dayId) + 1) % mains.length] : mains[0];
  const days = list.length ? Math.floor((Date.now() - list[0].startedAt) / 864e5) : 0;
  return { list, main, total, week, next, days, done: main.length >= total || (days >= 28 && main.length > 0) };
}

/** Todas as vezes que um exercício foi feito, da mais antiga para a mais nova. */
export function history(exId) {
  return sessions().flatMap((s) => s.exercises.filter((e) => e.exId === exId).map((e) => ({ ...e, session: s })));
}

/** Carga combinada para hoje, vinda do último treino ou do palpite inicial. */
export function planFor(exId) {
  const h = history(exId);
  const last = h[h.length - 1];
  if (!last) return { kg: EXERCISES[exId].start, first: true };
  return { kg: last.next?.kg ?? topKg(last.sets), first: false, last, next: last.next };
}

export function recommendFor(entry, reps) {
  const h = history(entry.exId);
  const last = h[h.length - 1];
  const prev = last && { kg: topKg(last.sets), held: last.rec === 'hold' };
  return recommend(EXERCISES[entry.exId], entry.sets, reps, entry.w0, prev);
}

export function exportData() {
  return JSON.stringify({ app: 'anilha', version: 1, exportedAt: new Date().toISOString(), records: state.records }, null, 1);
}
export function importData(text) {
  const d = JSON.parse(text);
  if (d.app !== 'anilha' || !d.records) throw new Error('Este arquivo não é um backup do Anilha.');
  return merge(Object.values(d.records));
}
export function wipe() {
  state = { records: {}, draft: null };
  persist();
}
