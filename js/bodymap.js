// Mapa do corpo de frente e de costas. Cada músculo recebe uma cor pelo quanto trabalhou.
import { smooth, muscleName, worked } from './figures.js';

const BASE = '#5f6b75'; const REST = '#8a969f'; const EDGE = '#1d2023';
// Um tom só, do mais fraco ao mais forte.
export const SCALE = ['#ffd9c4', '#ffb58f', '#ff9560', '#ff7a3d'];

// Metade direita do corpo; a esquerda é o espelho. x = distância do centro.
const OUT = {
  torso: [[0, 36], [6.5, 38], [9, 45], [19, 49.5], [29, 53], [31, 62], [28.5, 74], [25, 86], [21.5, 100], [23, 114], [26, 128], [18, 138], [0, 138]],
  leg: [[2, 128], [25.5, 126], [28, 144], [25.5, 166], [20, 186], [21, 200], [19, 218], [14.8, 238], [8.4, 238], [6.8, 220], [5, 202], [7, 186], [4, 164], [1.6, 144]],
  foot: [[8, 236], [14.6, 236], [18.5, 246], [17, 251], [8, 251], [6.5, 246]],
  arm: [[27, 52], [35, 55], [40, 64], [41, 80], [42.5, 95], [47.5, 110], [49.5, 126], [48.5, 140], [43.5, 140], [40, 124], [36, 107], [32.5, 94], [29.5, 78], [27, 64]],
  hand: [[43.5, 138], [48.6, 138], [51, 147], [49, 157], [45, 158], [42.5, 150]],
};
const SHAPES = {
  front: {
    rest: [[[1, 47], [9, 48], [16, 50.5], [8, 54], [1.5, 55]], [[13, 86], [23, 80], [20.5, 98], [21, 116], [13, 118]], [[15.5, 192], [20, 196], [19, 212], [14.5, 224], [13, 206]], [[7.5, 192], [11.5, 196], [11, 214], [9, 222], [6.6, 206]]],
    chest: [[[1.5, 57], [12, 54.5], [23, 57], [27.5, 66], [22, 77], [11, 80], [2, 76]]],
    delts: [[[24, 52.5], [33, 54], [39.5, 62], [39.5, 73], [34, 69], [28, 62]]],
    biceps: [[[31.5, 72], [38, 74], [40.5, 85], [39.5, 97], [35, 95], [32, 84]]],
    forearm: [[[36.5, 101], [42, 97], [47, 111], [48, 126], [46.5, 136], [42, 124], [39, 113]]],
    abs: [[[1.2, 82], [10, 83], [10.5, 91], [1.2, 92]], [[1.2, 94], [10.5, 93], [10.8, 102], [1.2, 103]], [[1.2, 105], [10.8, 104], [10, 114], [1.2, 115]], [[1.2, 117], [9.6, 116], [6, 128], [1.2, 131]]],
    quads: [[[14.5, 134], [22, 130], [26, 146], [23.5, 166], [18.5, 181], [15.5, 168], [13, 150]], [[5, 140], [11, 137], [13, 158], [14, 176], [11, 184], [7.5, 172], [4.6, 156]]],
  },
  back: {
    rest: [[[0.8, 40], [6, 44], [17, 50], [9, 62], [4.5, 78], [0.8, 90]], [[1, 100], [8.5, 108], [8, 119], [1, 121]], [[14.5, 190], [20, 197], [19.5, 210], [15, 221], [13.6, 206]], [[7.6, 190], [12.4, 192], [12, 210], [9.4, 219], [6.4, 206]]],
    delts: [[[23, 52], [33, 54], [39.5, 62], [39.5, 72], [33, 68], [25, 60]]],
    lats: [[[7, 67], [14, 60], [24, 64], [28.5, 73], [24, 90], [15, 106], [9.5, 104], [3, 92]]],
    triceps: [[[31, 70], [36, 72], [37.5, 84], [36.5, 95], [33.5, 91], [31, 80]], [[37.4, 73], [40.4, 78], [41.4, 90], [39.8, 97], [38.4, 86]]],
    forearm: [[[36.5, 101], [42, 97], [47, 111], [48, 126], [46.5, 136], [42, 124], [39, 113]]],
    glutes: [[[1.2, 123], [12, 119], [23.5, 124], [25.5, 136], [16, 145], [2.5, 143]]],
    hams: [[[15.5, 148], [25, 145], [24.5, 164], [19.5, 182], [16, 172]], [[4.6, 149], [13.5, 148], [14.6, 168], [12, 184], [8, 176], [5, 164]]],
  },
};

const both = (pts, cx, fill) => [1, -1].map((s) => smooth(pts.map(([x, y]) => [cx + x * s, y]), fill)).join('');

function side(kind, cx, paint) {
  let s = both(OUT.leg, cx, BASE) + both(OUT.foot, cx, BASE) + both(OUT.arm, cx, BASE) + both(OUT.hand, cx, BASE)
    + smooth([...OUT.torso.map(([x, y]) => [cx + x, y]), ...OUT.torso.slice(1, -1).reverse().map(([x, y]) => [cx - x, y])], BASE)
    + `<path d="M${cx - 13} 19a13 14 0 0 1 26 0c0 9-6 18-13 18s-13-9-13-18Z" fill="${BASE}"/><path d="M${cx - 12.6} 15h25.2" stroke="#51708f" stroke-width="4.5"/>`;
  for (const [m, list] of Object.entries(SHAPES[kind])) for (const p of list) s += both(p, cx, m === 'rest' ? '#75818b' : paint(m) || REST);
  return s + `<path d="M${cx} ${kind === 'front' ? 56 : 42}V${kind === 'front' ? 128 : 120}" stroke="${EDGE}" stroke-width="1" opacity=".5"/><text x="${cx}" y="268" text-anchor="middle" fill="#aab2b8" font-size="12">${kind === 'front' ? 'Frente' : 'Costas'}</text>`;
}

/** paint(músculo) devolve a cor, ou nada para músculo em repouso. */
export const bodyMap = (paint, label) => `<svg class="bodymap" viewBox="0 0 240 274" role="img" aria-label="${label}">${side('front', 62, paint)}${side('back', 178, paint)}</svg>`;

export function exerciseMap(id) {
  const w = worked(id); const names = w.hot.map(muscleName).join(' e ');
  return bodyMap((m) => (w.hot.includes(m) ? SCALE[3] : w.warm.includes(m) ? SCALE[1] : null), `Músculos: ${names}`);
}

/** Séries principais por músculo. Quem só ajuda conta meia série. */
export function setsByMuscle(sessions, warmSets) {
  const out = {};
  for (const s of sessions) for (const e of s.exercises) {
    const n = Math.max(0, e.sets.length - warmSets); const w = worked(e.exId);
    w.hot.forEach((m) => { out[m] = (out[m] || 0) + n; }); w.warm.forEach((m) => { out[m] = (out[m] || 0) + n / 2; });
  }
  return Object.entries(out).filter(([, n]) => n > 0).map(([m, n]) => ({ id: m, name: muscleName(m), sets: n })).sort((a, b) => b.sets - a.sets);
}

export function monthMap(rows) {
  const max = Math.max(...rows.map((r) => r.sets)); const by = Object.fromEntries(rows.map((r) => [r.id, r.sets]));
  return bodyMap((m) => (by[m] ? SCALE[Math.min(3, Math.ceil((by[m] / max) * 4) - 1)] : null), `Mais treinados: ${rows.slice(0, 3).map((r) => r.name).join(', ')}`);
}
