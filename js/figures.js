// Bonecos vetoriais animados: um esqueleto de perfil, com duas poses por exercício.
// Ângulos em graus: 0 = para baixo, 90 = para a frente (direita), 180 = para cima.
// O cotovelo só dobra para a frente do braço e o joelho só para trás (há teste para isso).

const L = { torso: 64, sh: 57, ua: 36, fa: 33, th: 50, sk: 46 };
const FLOOR = 224;
const C = {
  body: '#cfd6db', far: '#87929b', line: '#a9b3ba', edge: '#6f7b85', shade: '#a3aeb6', farShade: '#717d86', fiber: '#ffe3d3', sole: '#9aa6ae', shortsHi: '#8fb0d0', shorts: '#51708f', shortsFar: '#37506a', shoe: '#f4f6f7', shoeFar: '#a7b0b7',
  hot: '#ff7a3d', warm: '#ffb58f', pad: '#5d6972', padHi: '#7c8993', frame: '#525d66', metal: '#dde2e6', steel: '#8d979f', dark: '#333b42', cable: '#eef0f1',
};

/* ---------- geometria ---------- */

const R = Math.PI / 180;
const n1 = (v) => Math.round(v * 10) / 10;
const dir = (a) => [Math.sin(a * R), Math.cos(a * R)];
const add = (p, d, k = 1) => [p[0] + d[0] * k, p[1] + d[1] * k];
const mix = (a, b, t) => (typeof a === 'number' ? a + (b - a) * t
  : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t))
  : a && typeof a === 'object' ? Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)])) : a);
const ang = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]) / R;
const pt = (p) => `${n1(p[0])} ${n1(p[1])}`;

/** Dois ossos até um alvo. sign = 1 para braço (dobra para a frente), -1 para perna. */
function reach(root, target, a, b, sign) {
  const D = Math.min(Math.max(Math.hypot(target[0] - root[0], target[1] - root[1]), Math.abs(a - b) + 1), a + b - 0.05);
  const al = Math.acos((a * a + D * D - b * b) / (2 * a * D)) / R;
  const first = ang(root, target) - sign * al;
  const mid = add(root, dir(first), a);
  const end = add(root, dir(ang(root, target)), D);
  return [first, ang(mid, end)];
}

/* ---------- formas ---------- */

const circle = (p, r, fill, extra = '') => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${n1(r)}" fill="${fill}" ${extra}/>`;
const seg = (p, q, w, color, cap = 'round') => `<path d="M${pt(p)}L${pt(q)}" stroke="${color}" stroke-width="${w}" stroke-linecap="${cap}" fill="none"/>`;
const poly = (pts, w, color) => `<path d="M${pts.map(pt).join('L')}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;

/** Membro: cápsula mais grossa em uma ponta. */
function limb(p, q, r0, r1, fill) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; const u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
  const c = Math.max(-1, Math.min(1, (r0 - r1) / d)); const s = Math.sqrt(1 - c * c); const v = [-u[1], u[0]];
  const at = (o, r, k) => [o[0] + (u[0] * c + v[0] * s * k) * r, o[1] + (u[1] * c + v[1] * s * k) * r];
  return `<path d="M${pt(at(p, r0, 1))}L${pt(at(q, r1, 1))}A${r1} ${r1} 0 0 0 ${pt(at(q, r1, -1))}L${pt(at(p, r0, -1))}A${r0} ${r0} 0 1 0 ${pt(at(p, r0, 1))}Z" fill="${fill}"/>`;
}

export function smooth(pts, fill) {
  const n = pts.length; let d = `M${pt(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    d += `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`;
  }
  return `<path d="${d}Z" fill="${fill}"/>`;
}

/** Músculo ao longo de um osso. side = 1 na frente, -1 atrás. */
function belly(p, q, side, from, to, w, fill) {
  const a = ang(p, q); const u = dir(a); const f = [Math.cos(a * R) * side, -Math.sin(a * R) * side]; const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const at = (k, o) => add(add(p, u, len * k), f, o);
  const m = (from + to) / 2;
  return `<path d="M${pt(at(from, 1.5))}C${pt(at(from + 0.06, w * 1.12))} ${pt(at(m + 0.12, w * 1.3))} ${pt(at(to, 2))}C${pt(at(m + 0.12, -1.5))} ${pt(at(m - 0.12, -1.5))} ${pt(at(from, 1.5))}Z" fill="${fill}"/>`;
}

/* ---------- equipamentos ---------- */

const pad = (p, q, w = 11) => seg(p, q, w, C.pad) + seg(add(p, [0, -w * 0.22]), add(q, [0, -w * 0.22]), w * 0.28, C.padHi);
const post = (...pts) => poly(pts, 6, C.frame);
const cable = (...pts) => poly(pts, 1.8, C.cable);
const pulley = (p) => circle(p, 6.5, C.steel) + circle(p, 2.4, C.dark);
const plateEnd = (p, r = 15) => circle(p, r, C.steel) + circle(p, r - 3, C.dark) + circle(p, r - 5.5, C.steel) + circle(p, 3, C.metal);
const bellEnd = (p) => circle(p, 9.5, C.steel) + circle(p, 6.5, C.metal) + circle(p, 2.5, C.dark);
const roller = (p) => circle(p, 8, C.pad) + circle(p, 3, C.padHi);
/** Halter visto de lado, com o cabo na direção a. */
function bell(p, a) {
  const u = dir(a); const e = (k) => add(p, u, k);
  return seg(e(-13), e(13), 4, C.metal) + seg(e(-14), e(-10), 15, C.steel, 'butt') + seg(e(10), e(14), 15, C.steel, 'butt') + seg(e(-17), e(-14), 11, C.metal, 'butt') + seg(e(14), e(17), 11, C.metal, 'butt');
}
/** Torre com as placas; a parte de cima sobe junto com o movimento. */
function tower(x, t, travel = 38) {
  const up = t * travel; let s = `<rect x="${x}" y="16" width="38" height="${FLOOR - 16}" rx="4" fill="${C.dark}"/>`;
  s += seg([x + 19, 24], [x + 19, 150 - up], 1.8, C.cable);
  for (let i = 0; i < 9; i++) { const y = 150 + i * 8 - (i < 4 ? up : 0); s += `<rect x="${x + 6}" y="${n1(y)}" width="26" height="6.5" rx="1.5" fill="${i < 4 ? C.metal : C.steel}"/>`; }
  return s + `<path d="M${x + 2} 18V${FLOOR}M${x + 36} 18V${FLOOR}" stroke="${C.frame}" stroke-width="4"/><path d="M${x - 5} ${FLOOR}H${x + 43}" stroke="${C.frame}" stroke-width="6" stroke-linecap="round"/>`;
}
const beam = (x1, x2, y) => seg([x1, y], [x2, y], 6, C.frame);
const seat = (x1, x2, y) => post([(x1 + x2) / 2, y], [(x1 + x2) / 2, FLOOR]) + post([x1 + 4, FLOOR], [x2 - 4, FLOOR]) + pad([x1, y], [x2, y]);
/** Encosto paralelo às costas. */
function back(j, from = 0.05, to = 0.95) {
  const p = (k) => add(add(j.hip, j.up, L.torso * k), j.fr, -20);
  return pad(p(from), p(to), 10);
}

/* ---------- boneco ---------- */

function solve(p) {
  const up = [Math.sin(p.torso * R), -Math.cos(p.torso * R)]; const fr = [Math.cos(p.torso * R), Math.sin(p.torso * R)];
  const sh = add(p.hip, up, L.sh); const sh2 = add(sh, [4, -1]); const hip2 = add(p.hip, [4, -1]);
  const arm = (a, root) => {
    if (a.rel) a = { to: add(add(root, up, a.rel[0]), fr, a.rel[1]) };
    const [x, y] = Array.isArray(a) ? a : reach(root, a.to, L.ua, L.fa, 1);
    const e = add(root, dir(x), L.ua); return { a: [x, y], e, h: add(e, dir(y), L.fa) };
  };
  const leg = (a, root) => {
    const [x, y] = Array.isArray(a) ? a : reach(root, a.to, L.th, L.sk, -1);
    const k = add(root, dir(x), L.th); return { a: [x, y], k, f: add(k, dir(y), L.sk) };
  };
  const A = arm(p.arm, sh); const A2 = arm(p.arm2 || p.arm, sh2); const G = leg(p.leg, p.hip); const G2 = leg(p.leg2 || p.leg, hip2);
  return { hip: p.hip, up, fr, sh, sh2, hip2, A, A2, G, G2, e: A.e, h: A.h, h2: A2.h, k: G.k, f: G.f, f2: G2.f };
}

/* Perfis dos membros: [posição no osso, largura na frente, largura atrás]. */
const SHAPE = {
  upper: [[-0.12, 5.5, 5.5], [0.08, 8.6, 8.4], [0.32, 8.8, 9], [0.6, 8.2, 8.4], [0.86, 6.3, 6.6], [1.08, 4.6, 5]],
  fore: [[-0.12, 4.6, 5], [0.08, 6.6, 6.4], [0.3, 7.6, 6.4], [0.62, 5.6, 5], [0.92, 4, 4], [1.04, 3.2, 3.2]],
  thigh: [[-0.12, 8, 9], [0.08, 13, 13.5], [0.34, 14.6, 12.4], [0.66, 12, 10], [0.9, 9.2, 8.2], [1.1, 6, 5.5]],
  shin: [[-0.1, 6, 5.5], [0.06, 8.2, 8], [0.26, 6.8, 11.4], [0.46, 6, 10.4], [0.72, 5, 6.2], [0.94, 4.6, 5], [1.06, 3.6, 3.8]],
};
const LIGHT = [-0.45, -0.89];

/** Membro com contorno anatômico e sombra do lado oposto à luz. swell engrossa o meio de cada lado. */
function bone(p, q, shape, fill, shade, swell = [0, 0], grow = 0) {
  const a = ang(p, q); const u = dir(a); const f = [Math.cos(a * R), -Math.sin(a * R)]; const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const mid = (k) => Math.max(0, 1 - Math.abs(k - 0.45) * 2.6);
  const at = (k, o) => add(add(p, u, len * k), f, o);
  const F = shape.map(([k, x]) => [k, x + grow + swell[0] * mid(k)]); const B = shape.map(([k, , y]) => [k, y + grow + swell[1] * mid(k)]);
  let s = smooth([...F.map(([k, w]) => at(k, w)), ...B.slice().reverse().map(([k, w]) => at(k, -w))], fill);
  if (shade) {
    const lit = f[0] * LIGHT[0] + f[1] * LIGHT[1];
    for (const [side, W, dark] of [[1, F, -lit], [-1, B, lit]]) {
      if (dark < 0.08) continue;
      const In = W.slice(1, -1);
      s += smooth([...In.map(([k, w]) => at(k, side * w * 0.98)), ...In.slice().reverse().map(([k, w]) => at(k, side * w * (0.98 - 0.62 * dark)))], shade);
    }
  }
  return s;
}

/** Fibras claras por cima do músculo destacado. */
function fibers(p, q, side, from, to, w, n = 2) {
  const a = ang(p, q); const u = dir(a); const f = [Math.cos(a * R) * side, -Math.sin(a * R) * side]; const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const at = (k, o) => add(add(p, u, len * k), f, o); let s = '';
  for (let i = 1; i <= n; i++) { const o = (w * i) / (n + 0.6); s += `<path d="M${pt(at(from + 0.08, 2 + o * 0.2))}Q${pt(at((from + to) / 2 + 0.05, o * 1.35))} ${pt(at(to - 0.08, 2))}" stroke="${C.fiber}" stroke-width="1" stroke-linecap="round" fill="none" opacity=".55"/>`; }
  return s;
}
const muscle = (p, q, side, from, to, w, c) => belly(p, q, side, from, to, w, c) + fibers(p, q, side, from, to, w * 0.8);

function foot(f, a, far) {
  const d = dir(a); const n = [-d[1], d[0]]; const at = (x, y) => add(add(f, d, x), n, y);
  return smooth([at(-5, -4), at(3, -4.5), at(9, 0), at(17, 3.5), at(18.5, 7.5), at(-7, 7.5), at(-7.5, 1)], far ? C.shoeFar : C.shoe)
    + seg(at(-6.5, 8), at(18, 8), 2.6, far ? C.edge : C.sole) + (far ? '' : `<path d="M${pt(at(4, -1))}L${pt(at(8, 3))}M${pt(at(7, 0))}L${pt(at(11, 4))}" stroke="${C.sole}" stroke-width="1.4"/>`);
}

/** Mão fechada: palma e quatro dedos. */
function fist(h, a) {
  const u = dir(a); const f = [Math.cos(a * R), -Math.sin(a * R)]; const at = (x, y) => add(add(h, u, x), f, y);
  return smooth([at(-5, -3.6), at(-5, 3.6), at(0, 5.4), at(5, 4.6), at(6.4, 0), at(5, -4.6), at(0, -5.2)], C.body)
    + [-2, 1, 4].map((k) => `<path d="M${pt(at(k, 1.2))}L${pt(at(k, 5))}" stroke="${C.edge}" stroke-width="1"/>`).join('');
}

/** Perna do calção: arredondada no quadril e reta na barra, com friso. */
function hem(root, a, fill) {
  const u = dir(a); const f = [Math.cos(a * R), -Math.sin(a * R)]; const at = (x, y) => pt(add(add(root, u, x), f, y));
  return `<path d="M${at(0, 13.6)}Q${at(14, 15.6)} ${at(30, 14.8)}L${at(28, -14)}Q${at(12, -14.6)} ${at(0, -14)}A14 14 0 0 1 ${at(0, 13.6)}Z" fill="${fill}"/>` + `<path d="M${at(26, 14.9)}L${at(24.4, -14.2)}" stroke="${fill === C.shorts ? C.shortsHi : C.shorts}" stroke-width="2"/>`;
}

function body(p, j, hot, warm, t) {
  const col = (m) => (hot.includes(m) ? C.hot : warm.includes(m) ? C.warm : null);
  const on = (m, fn) => (col(m) ? fn(col(m)) : '');
  const g = 0.8 + 0.35 * t; // o músculo "incha" na contração
  const T = (u, v) => add(add(j.hip, j.up, L.torso * u), j.fr, v);
  const stroke = (pts, w = 1.2, c = C.shade) => `<path d="M${pt(pts[0])}Q${pt(pts[1])} ${pt(pts[2])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;

  const legOf = (G, root, far, a) => {
    const [sk, sd] = far ? [C.far, C.farShade] : [C.body, C.shade];
    return (far ? '' : bone(root, G.k, SHAPE.thigh, C.edge, null, [0, 0], 1.3) + bone(G.k, G.f, SHAPE.shin, C.edge, null, [0, 0], 1.3))
      + bone(G.k, G.f, SHAPE.shin, sk, sd) + foot(G.f, a ?? 90, far) + bone(root, G.k, SHAPE.thigh, sk, sd) + circle(G.k, 7.6, sk)
      + hem(root, G.a[0], far ? C.shortsFar : C.shorts)
      + (far ? '' : on('quads', (c) => muscle(root, G.k, 1, 0.2, 0.95, 11.5 * g, c)) + on('hams', (c) => muscle(root, G.k, -1, 0.18, 0.95, 10.5 * g, c)));
  };
  const armOf = (A, root, far) => {
    const [sk, sd] = far ? [C.far, C.farShade] : [C.body, C.shade];
    const flex = Math.max(0, Math.min(1, (A.a[1] - A.a[0]) / 140)); const sw = [3 * flex, 2 * (1 - flex)];
    return (far ? '' : bone(root, A.e, SHAPE.upper, C.edge, null, sw, 1.2) + bone(A.e, A.h, SHAPE.fore, C.edge, null, [0, 0], 1.2))
      + bone(A.e, A.h, SHAPE.fore, sk, sd) + bone(root, A.e, SHAPE.upper, sk, sd, sw) + circle(A.e, 5.4, sk)
      + (far ? circle(A.h, 5.2, C.far) : on('forearm', (c) => muscle(A.e, A.h, 1, 0.05, 0.72, 6 * g, c)) + on('triceps', (c) => muscle(root, A.e, -1, 0.1, 0.94, 9.4 * g, c)) + on('biceps', (c) => muscle(root, A.e, 1, 0.12, 0.96, 9.4 * g, c))
        + (col('delts') ? limb(add(root, j.up, 1), add(root, dir(A.a[0]), 11), 9.2, 5, col('delts')) : `<path d="M${pt(add(add(root, dir(A.a[0]), 9), [Math.cos(A.a[0] * R), -Math.sin(A.a[0] * R)], 6.5))}Q${pt(add(root, dir(A.a[0]), 15))} ${pt(add(add(root, dir(A.a[0]), 9), [Math.cos(A.a[0] * R), -Math.sin(A.a[0] * R)], -6.5))}" stroke="${C.shade}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`));
  };

  const torso = smooth([T(1.03, 3), T(0.92, 11), T(0.74, 16.5), T(0.6, 14.5), T(0.42, 12.6), T(0.16, 12.6), T(-0.08, 10), T(-0.12, -8), T(0.08, -14), T(0.36, -9.2), T(0.64, -14), T(0.88, -12.8), T(1.03, -5)], C.body)
    + smooth([T(0.94, -9.5), T(0.8, -8), T(0.62, -7.5), T(0.36, -3.5), T(0.1, -6), T(0.08, -13.6), T(0.36, -9), T(0.64, -13.7), T(0.88, -12.4)], C.shade)
    + on('lats', (c) => smooth([T(0.88, -12.8), T(0.82, -1), T(0.52, 0), T(0.28, -8), T(0.5, -12), T(0.68, -14.6 * (0.95 + 0.06 * g))], c) + stroke([T(0.78, -4), T(0.6, -5), T(0.36, -8.5)], 1, C.fiber) + stroke([T(0.82, -8), T(0.62, -10), T(0.42, -10.5)], 1, C.fiber))
    + (col('chest') ? smooth([T(0.93, 10), T(0.74, 16.8 + 2 * g), T(0.55, 14.4), T(0.57, 3), T(0.84, 2)], col('chest')) + stroke([T(0.86, 4), T(0.76, 10), T(0.68, 16)], 1, C.fiber) : stroke([T(0.62, 14.6), T(0.57, 9), T(0.62, 4)], 1.4))
    + (col('abs') ? smooth([T(0.54, 13.8), T(0.36, 12.8 + g), T(0.12, 12.8), T(0.13, 4), T(0.36, 3.5), T(0.53, 5)], col('abs')) + [0.24, 0.36, 0.47].map((u) => stroke([T(u, 5), T(u - 0.01, 9), T(u + 0.01, 13)], 1.1, C.fiber)).join('') : [0.28, 0.42].map((u) => stroke([T(u, 6.5), T(u - 0.01, 9), T(u + 0.01, 12)], 1.1)).join(''));

  const hp = p.head ?? p.torso * 0.6; const hu = [Math.sin(hp * R), -Math.cos(hp * R)]; const hf = [Math.cos(hp * R), Math.sin(hp * R)];
  const neck = T(0.97, 0); const hc = add(add(neck, hu, 23), hf, 3); const H = (u, v) => add(add(hc, hu, u), hf, v);
  const head = smooth([add(neck, hf, 6.5), add(add(neck, hu, 9), hf, 5.5), add(add(neck, hu, 16), hf, 6), add(add(neck, hu, 16), hf, -8), add(add(neck, hu, 6), hf, -7), add(neck, hf, -9)], C.body)
    + smooth([add(neck, hf, -8.5), add(add(neck, hu, 7), hf, -6.8), add(add(neck, hu, 14), hf, -7.6), add(add(neck, hu, 14), hf, -3), add(add(neck, hu, 6), hf, -3), add(neck, hf, -4)], C.shade)
    + smooth([add(add(neck, hu, 10), hf, 6), add(add(neck, hu, 15), hf, 7), add(add(neck, hu, 16), hf, -2), add(add(neck, hu, 12), hf, 1)], C.shade)
    + smooth([H(13.5, 1), H(11, 8), H(5, 11.2), H(1, 11), H(-2.5, 14), H(-4.5, 11.6), H(-8, 11.4), H(-11, 10), H(-13, 6.5), H(-11.5, 1), H(-7, -4), H(-5, -10.5), H(3, -12.8), H(10, -8)], C.body)
    + smooth([H(-11.8, 4), H(-7.5, 1), H(-5, -4), H(-5.2, -10), H(-8, -3.5), H(-12, 1.5)], C.shade)
    + `<path d="M${pt(H(4, -12.4))}Q${pt(H(7, 0))} ${pt(H(7, 10.4))}" stroke="${C.shorts}" stroke-width="5" fill="none"/><path d="M${pt(H(5.6, -12))}Q${pt(H(8.6, 0))} ${pt(H(8.6, 9.6))}" stroke="${C.shortsHi}" stroke-width="1" fill="none"/>`
    + limb(H(0.5, -2.6), H(-3.4, -1.6), 2.6, 1.5, C.shade) + seg(H(1.4, 6.6), H(1.2, 9), 1.5, C.dark) + seg(H(-7.4, 8.2), H(-7.2, 10.8), 1.1, C.edge);

  return {
    far: legOf(j.G2, j.hip2, true, p.foot2 ?? p.foot) + armOf(j.A2, j.sh2, true),
    mid: head + torso + smooth([T(0.13, 13.2), T(-0.1, 11), T(-0.14, -8), T(0.02, -14.8), T(0.14, -13)], C.shorts) + legOf(j.G, j.hip, false, p.foot)
      + on('glutes', (c) => smooth([T(0.13, -14), T(0.08, -3), T(-0.12, -4), T(-0.2, -10), T(-0.03, -16)], c)),
    arm: armOf(j.A, j.sh, false), hand: fist(j.h, j.A.a[1]),
  };
}

/* ---------- exercícios ---------- */

const stand = (x, lean = 0) => ({ hip: [x, 121], torso: lean, leg: [-4, -7], leg2: [9, 2] });
const sit = (x, y, lean) => ({ hip: [x, y], torso: lean, leg: { to: [x + 52, 214] }, leg2: { to: [x + 58, 214] } });
const both = (base, a, b) => [{ ...base, ...a }, { ...base, ...b }];
// Cada cena: poses [início, contraído], músculos, e o que desenhar atrás, no meio (entre os braços) e na frente.
const rope = (h, a, b) => seg(h, add(h, dir(a), 13), 4, C.metal) + seg(h, add(h, dir(b), 13), 4, C.steel);

const S = {
  'rosca-direta': { over: true, p: both(stand(158), { arm: [4, 14] }, { arm: [14, 148] }), hot: ['biceps'], warm: ['forearm'],
    front: (j) => plateEnd(j.h) },
  'rosca-polia': { p: both(stand(110), { arm: [6, 24] }, { arm: [12, 142] }), hot: ['biceps'], warm: ['forearm'],
    behind: (j, t) => tower(232, t) + pulley([216, 210]) + cable(j.h, [216, 204]), front: (j) => circle(j.h, 5, C.metal) },
  'rosca-martelo': { p: both(stand(158), { arm: [2, 8] }, { arm: [10, 140] }), hot: ['biceps', 'forearm'],
    mid: (j) => bell(j.h2, j.A2.a[1] + 90), front: (j) => bell(j.h, j.A.a[1] + 90) },
  'martelo-corda': { p: both(stand(110), { arm: [6, 24] }, { arm: [12, 138] }), hot: ['biceps', 'forearm'],
    behind: (j, t) => tower(232, t) + pulley([216, 210]) + cable(j.h, [216, 204]), front: (j) => rope(j.h, j.A.a[1] + 90, j.A.a[1] + 70) },
  'rosca-alternada': { over: true, p: both(sit(140, 170, -22), { arm: [0, 8], arm2: [8, 138] }, { arm: [10, 140], arm2: [0, 8] }), hot: ['biceps'],
    behind: (j) => seat(122, 160, 184) + post([128, 184], [100, FLOOR]) + back(j), mid: (j) => bellEnd(j.h2), front: (j) => bellEnd(j.h) },
  'rosca-scott': { p: both(sit(120, 168, 10), { arm: [50, 60] }, { arm: [50, 162] }), hot: ['biceps'],
    behind: () => seat(98, 140, 182) + post([176, 172], [176, FLOOR], [205, FLOOR]),
    front: (j) => pad([146, 134], [178, 162], 12) + seg([163, 133], j.h, 4, C.steel) + circle([163, 133], 4, C.steel) + circle(j.h, 5.5, C.metal) },
  'triceps-corda': { p: both(stand(130, 11), { arm: [4, 122] }, { arm: [2, 8] }), hot: ['triceps'],
    behind: (j, t) => tower(236, t) + beam(196, 240, 22) + pulley([194, 30]) + cable([194, 30], j.h), front: (j, t) => rope(j.h, j.A.a[1] + 40 * t, j.A.a[1] - 40 * t) },
  'triceps-maquina': { p: both(sit(140, 166, 4), { arm: { to: [161, 137] } }, { arm: { to: [153, 174] } }), hot: ['triceps'], warm: ['chest'],
    behind: (j) => post([92, FLOOR], [92, 120]) + seat(120, 164, 180) + back(j), front: (j) => seg([92, 200], j.h, 5, C.steel) + circle([92, 200], 5, C.metal) + circle(j.h, 6, C.metal) },
  'triceps-barra': { p: both(stand(130, 8), { arm: [2, 126] }, { arm: [2, 4] }), hot: ['triceps'],
    behind: (j, t) => tower(236, t) + beam(192, 240, 22) + pulley([190, 30]) + cable([190, 30], j.h), front: (j) => circle(j.h, 5.5, C.metal) },
  'triceps-frances': { p: both(sit(150, 170, 0), { arm: [158, 288] }, { arm: [166, 176] }), hot: ['triceps'],
    behind: (j) => seat(130, 172, 184) + back(j, 0.05, 0.6), front: (j) => bell(add(j.h, [0, 9]), 0) },
  'frances-polia': { p: both({ hip: [165, 132], torso: 26, leg: { to: [203, 216] }, leg2: { to: [118, 216] } }, { arm: [148, 280] }, { arm: [142, 146] }), hot: ['triceps'],
    behind: (j, t) => tower(24, t) + beam(60, 78, 78) + pulley([80, 86]) + cable([80, 86], j.h), front: (j) => rope(j.h, j.A.a[1] + 25, j.A.a[1] - 25) },
  'leg-press': { p: both({ hip: [112, 184], torso: -52, head: -30, foot: 225, arm: { to: [122, 196] } }, { leg: { to: [152, 144] } }, { leg: { to: [177, 119] } }), hot: ['quads', 'glutes'], warm: ['hams'],
    behind: (j) => post([150, 214], [282, 82]) + post([136, FLOOR], [250, FLOOR]) + post([262, 102], [262, FLOOR]) + post([60, 175], [60, FLOOR], [136, FLOOR]) + back(j, -0.1, 1) + pad([106, 203], [128, 203]),
    front: (j) => { const c = add(j.f, [8, -8]); return seg(add(c, [-22, -22]), add(c, [22, 22]), 7, C.metal) + seg(add(c, [2, -2]), add(c, [22, -22]), 6, C.frame) + plateEnd(add(c, [24, -8]), 21); } },
  extensora: { p: both({ hip: [118, 160], torso: -12, arm: { to: [118, 170] } }, { leg: [90, 4] }, { leg: [90, 80] }), hot: ['quads'], feet: 'free',
    behind: (j) => seat(98, 158, 176) + back(j), front: (j) => { const r = limbPad(j.G, 1); return seg(j.k, r, 5, C.steel) + circle(j.k, 5, C.metal) + roller(r); } },
  flexora: { p: both({ hip: [118, 150], torso: -12, arm: { to: [130, 160] } }, { leg: [90, 76] }, { leg: [90, -14] }), hot: ['hams'], feet: 'free',
    behind: (j) => seat(98, 150, 166) + back(j), front: (j) => { const r = limbPad(j.G, -1); return seg(j.k, r, 5, C.steel) + circle(j.k, 5, C.metal) + roller(r) + roller(add(j.k, [-14, -19])); } },
  'mesa-flexora': { p: both({ hip: [168, 138], torso: 90, head: 70, arm: { to: [236, 170] } }, { leg: [-90, -94] }, { leg: [-90, -192] }), hot: ['hams'], feet: 'free',
    behind: () => post([140, 156], [140, FLOOR]) + post([222, 156], [222, FLOOR]) + post([124, FLOOR], [240, FLOOR]) + post([222, 172], [240, 172]) + pad([126, 157], [238, 157], 12),
    front: (j) => { const r = limbPad(j.G, -1); return seg(j.k, r, 5, C.steel) + circle(j.k, 5, C.metal) + roller(r); } },
  puxada: { p: both(sit(120, 166, -8), { arm: { to: [138, 44] } }, { arm: { to: [140, 99] } }), hot: ['lats'], warm: ['biceps'],
    behind: (j, t) => tower(238, t) + beam(142, 242, 14) + pulley([140, 20]) + cable([140, 20], j.h) + seat(100, 142, 180) + post([176, 150], [196, 150], [196, FLOOR]), front: (j) => circle(j.h, 5.5, C.metal) + roller([166, 145]) },
  remada: { p: both({ hip: [92, 164], leg: { to: [180, 182] }, foot: 165 }, { torso: 8, arm: { to: [161, 128] } }, { torso: -6, arm: { to: [116, 142] } }), hot: ['lats'], warm: ['biceps'],
    behind: (j, t) => tower(242, t) + pulley([228, 140]) + cable(j.h, [228, 140]) + post([80, 178], [80, FLOOR]) + post([140, 178], [140, FLOOR]) + post([140, 214], [240, 214]) + pad([66, 178], [146, 178]) + seg([186, 200], [200, 164], 7, C.metal), front: (j) => circle(j.h, 5.5, C.metal) },
  'remada-halter': { p: both({ hip: [122, 122], torso: 78, head: 62, leg: { to: [108, 216] }, leg2: [36, -88], arm2: { to: [204, 164] }, foot: 90, foot2: -90 }, { arm: [0, 2] }, { arm: [-76, 2] }), hot: ['lats'], warm: ['biceps'],
    behind: () => post([140, 176], [128, FLOOR]) + post([214, 176], [226, FLOOR]) + pad([112, 177], [240, 177], 12), front: (j) => bell(j.h, 90) },
  'supino-maquina': { p: both(sit(120, 166, -8), { arm: { to: [140, 122] } }, { arm: { to: [178, 106] } }), hot: ['chest'], warm: ['triceps'],
    behind: (j) => post([78, FLOOR], [78, 34], [150, 34]) + seat(100, 142, 180) + back(j), front: (j) => seg([150, 34], j.h, 5, C.steel) + circle([150, 34], 5, C.metal) + circle(j.h, 6, C.metal) },
  'supino-halter': { over: true, p: both({ hip: [184, 148], torso: -90, head: -90, leg: { to: [228, 216] } }, { arm: { to: [134, 114] } }, { arm: { to: [131, 82] } }), hot: ['chest'], warm: ['triceps'],
    behind: () => post([92, 166], [92, FLOOR]) + post([170, 166], [170, FLOOR]) + pad([76, 168], [190, 168], 12), mid: (j) => bellEnd(j.h2), front: (j) => bellEnd(j.h) },
  desenvolvimento: { p: both(sit(140, 170, -4), { arm: { to: [156, 96] } }, { arm: { to: [146, 48] } }), hot: ['delts'], warm: ['triceps'],
    behind: (j) => post([90, FLOOR], [90, 60]) + seat(120, 162, 184) + back(j), front: (j) => seg([90, 80], j.h, 5, C.steel) + circle([90, 80], 5, C.metal) + circle(j.h, 6, C.metal) },
  'desenvolvimento-halter': { over: true, p: both(sit(140, 170, -4), { arm: { to: [156, 96] } }, { arm: { to: [143, 48] } }), hot: ['delts'], warm: ['triceps'],
    behind: (j) => seat(120, 162, 184) + back(j), mid: (j) => bellEnd(j.h2), front: (j) => bellEnd(j.h) },
  'abdominal-maquina': { p: both({ hip: [128, 166], leg: { to: [180, 214] }, leg2: { to: [186, 214] }, arm: { rel: [10, 20] } }, { torso: -10 }, { torso: 36 }), hot: ['abs'],
    behind: (j) => post([90, FLOOR], [90, 176], [110, 176]) + seat(108, 150, 180) + seg([112, 170], add(add(j.hip, j.up, 60), j.fr, -20), 5, C.steel) + circle([112, 170], 5, C.metal) + back(j, 0.55, 0.98), front: (j) => seg(add(j.h, j.up, -8), add(j.h, j.up, 9), 5, C.metal) },
  'abdominal-polia': { p: both({ hip: [104, 166], leg: [12, -90], foot: -90, arm: { rel: [12, 20] } }, { torso: 14 }, { torso: 74, head: 80 }), hot: ['abs'],
    behind: (j, t) => tower(246, t) + beam(210, 250, 22) + pulley([208, 30]) + cable([208, 30], j.h) + pad([54, 226], [128, 226], 6), front: (j) => rope(j.h, 20, -20) },
};

function limbPad(G, side) {
  const a = G.a[1]; const f = [Math.cos(a * R) * side, -Math.sin(a * R) * side];
  return add(add(G.k, dir(a), L.sk - 9), f, 13);
}

/* ---------- cardio: movimento contínuo ---------- */

const TAU = Math.PI * 2;
const sw = (p) => Math.sin(p * TAU);
const walk = (p) => { const q = ((p % 1) + 1) % 1; return q < 0.5 ? [30 - 120 * q, 0] : [-30 + 120 * (q - 0.5), 17 * Math.sin((q - 0.5) * TAU)]; };
const CARDIO = {
  'Esteira inclinada': (p) => {
    const x = 146; const deck = (dx) => 210 - dx * 0.13; const f = (q) => { const [dx, up] = walk(q); return { to: [x + dx, deck(dx) - 8 - up] }; };
    return { pose: { hip: [x, 114], torso: 6, leg: f(p), leg2: f(p + 0.5), foot: 97, arm: [-24 * sw(p + 0.25), 62 - 24 * sw(p + 0.25)], arm2: [24 * sw(p + 0.25), 62 + 24 * sw(p + 0.25)] },
      behind: () => seg([76, 223], [232, 203], 13, C.pad) + seg([76, 219], [232, 199], 2.5, C.padHi) + [0, 1, 2, 3, 4].map((i) => { const k = (i + 1 - ((p * 2) % 1)) / 5; return seg([76 + 156 * k, 223 - 20 * k], [82 + 156 * k, 222.2 - 20 * k], 3, C.dark); }).join('') + post([226, 204], [240, 104], [214, 104]) + pad([232, 88], [240, 108], 8) };
  },
  Bicicleta: (p) => {
    const c = [168, 184]; const f = (q) => [c[0] + 17 * Math.sin(q * TAU), c[1] - 17 * Math.cos(q * TAU)]; const a = f(p); const b = f(p + 0.5);
    return { pose: { hip: [120, 118], torso: 20, leg: { to: add(a, [-4, -8]) }, leg2: { to: add(b, [-8, -7]) }, foot: 92, arm: { to: [196, 98] } },
      behind: () => post([120, 134], [138, 200], [228, 200]) + post([92, FLOOR], [250, FLOOR]) + post([140, 200], [140, FLOOR]) + post([222, 200], [204, 100]) + circle([226, 192], 26, C.steel) + circle([226, 192], 20, C.dark) + seg(add([226, 192], dir(p * 720), 18), add([226, 192], dir(p * 720 + 180), 18), 3, C.steel) + pad([106, 133], [134, 133], 9) + seg(c, b, 4, C.steel),
      front: () => circle(c, 9, C.steel) + seg(c, a, 5, C.metal) + seg(add(a, [-7, 2]), add(a, [9, 2]), 4, C.dark) + seg([204, 100], [192, 99], 6, C.metal) };
  },
  'Elíptico': (p) => {
    const f = (q) => [150 + 27 * Math.sin(q * TAU), 200 - 11 * Math.cos(q * TAU)]; const a = f(p); const b = f(p + 0.5); const ha = [196 - 16 * sw(p), 100]; const hb = [196 + 16 * sw(p), 100];
    return { pose: { hip: [146, 112], torso: 5, leg: { to: a }, leg2: { to: b }, foot: 92, arm: { to: ha }, arm2: { to: hb } },
      behind: () => post([84, FLOOR], [262, FLOOR]) + post([226, FLOOR], [222, 84]) + pad([216, 74], [226, 92], 8) + circle([246, 196], 25, C.steel) + circle([246, 196], 19, C.dark) + seg(add(b, [-12, 10]), [236, 196 + 8 * sw(p)], 5, C.frame) + poly([hb, [222, 150], add([222, 150], [b[0] - 150, 44], 0.5)], 4, C.steel) + seg(add(b, [-12, 10]), add(b, [16, 10]), 5, C.steel),
      front: () => seg(add(a, [-12, 10]), [236, 196 - 8 * sw(p)], 5, C.steel) + seg(add(a, [-12, 10]), add(a, [16, 10]), 5, C.metal) + poly([add(ha, [0, -8]), ha, [222, 150]], 5, C.metal) };
  },
  Remo: (p) => {
    const t = (1 - Math.cos(p * TAU)) / 2; const x = 158 - 48 * t;
    return { pose: { hip: [x, 182], torso: mix(24, -20, t), leg: { to: [200, 190] }, foot: 150, arm: { to: mix([x + 74, 142], [x + 12, 150], t * t) } },
      behind: (j) => seg([60, 206], [226, 206], 7, C.steel) + post([70, 206], [70, FLOOR]) + post([222, 206], [222, FLOOR]) + circle([246, 182], 30, C.steel) + circle([246, 182], 24, C.dark) + seg(add([246, 182], dir(p * 720), 20), add([246, 182], dir(p * 720 + 180), 20), 3, C.steel) + cable(j.h, [236, 160]) + seg([204, 206], [216, 178], 7, C.metal) + pad([x - 16, 197], [x + 14, 197], 8), front: (j) => circle(j.h, 5.5, C.metal) };
  },
  Escada: (p) => {
    // A escada desce meio ciclo por passo; o pé apoiado desce junto.
    const foot2 = (q) => { const u = ((q % 1) + 1) % 1; return u < 0.5 ? [16 - 64 * u, -14 + 56 * u] : [-16 + 64 * (u - 0.5), 14 - 56 * (u - 0.5) - 20 * Math.sin((u - 0.5) * TAU)]; };
    const at = (q) => { const [dx, dy] = foot2(q); return { to: [148 + dx, 188 + dy] }; }; const o = (p * 2) % 1;
    let s = 'M'; const pts = []; for (let i = -2; i < 6; i++) { const x = 124 + (i - o) * 32; const y = 210 - (i - o) * 28; pts.push([x, y], [x + 32, y]); }
    s += pts.map(pt).join('L');
    return { pose: { hip: [150, 106], torso: 12, leg: at(p), leg2: at(p + 0.5), foot: 90, arm: { to: [206, 92] } },
      behind: () => `<svg x="84" y="60" width="160" height="164" viewBox="84 60 160 164"><path d="${s}L300 300L0 300Z" fill="${C.pad}"/><path d="${s}" fill="none" stroke="${C.padHi}" stroke-width="3"/></svg>` + post([84, FLOOR], [244, FLOOR]) + post([240, FLOOR], [240, 60]) + pad([232, 46], [242, 66], 8) + poly([[240, 78], [206, 92], [120, 160]], 5, C.steel) };
  },
};

/* ---------- saída ---------- */

const NAMES = { biceps: 'bíceps', triceps: 'tríceps', forearm: 'antebraço', lats: 'costas', chest: 'peito', abs: 'abdômen', delts: 'ombros', quads: 'frente da coxa', hams: 'atrás da coxa', glutes: 'glúteos' };

/** Quadro do movimento em t (0 = início, 1 = contraído; no cardio, fase do ciclo). */
function frame(id, t) {
  const s = S[id]; const c = s ? null : CARDIO[id](t);
  const pose = s ? mix(s.p[0], s.p[1], t) : c.pose; const j = solve(pose); const g = s || c;
  if (g.feet === 'free') pose.foot = j.G.a[1] + 80;
  const b = body(pose, j, g.hot || [], g.warm || [], t);
  const xs = [j.f[0], j.f2[0], j.hip[0]]; const l = Math.min(...xs); const r = Math.max(...xs);
  const ground = `<ellipse cx="${n1((l + r) / 2 + 4)}" cy="${FLOOR + 4}" rx="${n1((r - l) / 2 + 26)}" ry="4" fill="#000" opacity=".28"/>`;
  // Barra e halter de frente ficam por fora da mão; cabo e corda ficam dentro dela.
  const front = g.front?.(j, t) || '';
  return seg([40, FLOOR + 5], [290, FLOOR + 5], 2, '#59626a') + ground + (g.behind?.(j, t) || '') + b.far + (g.mid?.(j, t) || '') + b.mid + b.arm + (g.over ? b.hand + front : front + b.hand);
}

export const hasFigure = (id) => id in S || id in CARDIO;
export const muscles = (id) => ({ hot: (S[id]?.hot || []).map((m) => NAMES[m]), warm: (S[id]?.warm || []).map((m) => NAMES[m]) });
/** Chaves dos músculos, para o mapa do corpo e o painel. */
export const worked = (id) => ({ hot: S[id]?.hot || [], warm: S[id]?.warm || [] });
export const muscleName = (m) => NAMES[m];
export const jointsAt = (id, t) => { const s = S[id]; return solve(s ? mix(s.p[0], s.p[1], t) : CARDIO[id](t).pose); };

const LEGS = ['leg-press', 'extensora', 'flexora', 'mesa-flexora'];
/** Linha tracejada com seta: por onde a mão, o pé ou o ombro passa na hora da força. */
function trail(id) {
  if (!S[id]) return '';
  const pts = Array.from({ length: 13 }, (_, i) => { const j = jointsAt(id, i / 12); return LEGS.includes(id) ? j.f : id.startsWith('abdominal') ? add(j.sh, j.up, 34) : j.h; });
  const [a, z] = [pts[pts.length - 3], pts[pts.length - 1]]; const d = ang(a, z); const tip = add(z, dir(d), 13); const w = (k) => add(tip, dir(d + k), 9);
  return `<path d="M${pts.map(pt).join('L')}L${pt(tip)}" fill="none" stroke="${C.fiber}" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"/><path d="M${pt(w(150))}L${pt(tip)}L${pt(w(-150))}" fill="none" stroke="${C.fiber}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** crop = quadrado em volta do corpo, para miniaturas e espaços estreitos. */
export function figure(id, { t = 1, live = false, crop = false, path = false, label = '' } = {}) {
  if (!hasFigure(id)) return '';
  let box = '20 0 280 236';
  if (crop) {
    const xs = [0, 1].flatMap((k) => { const j = jointsAt(id, id in S ? k : k / 2); return [j.hip[0], j.sh[0], j.h[0], j.f[0]]; });
    const x = Math.min(Math.max((Math.min(...xs) + Math.max(...xs)) / 2 - 100, 20), 100);
    box = `${n1(x)} 17 200 214`;
  }
  return `<svg class="fig" viewBox="${box}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} >${path ? trail(id) : ''}<g ${live ? `data-live="${id}"` : ''}>${frame(id, t)}</g></svg>`;
}

/** Ritmo do exercício: 1 s para contrair, 2,2 s para voltar. */
const ease = (k) => k * k * (3 - 2 * k);
function tempo(ms) {
  const s = (ms / 1000) % 4;
  return s < 0.4 ? 0 : s < 1.4 ? ease(s - 0.4) : s < 1.8 ? 1 : 1 - ease((s - 1.8) / 2.2);
}

let raf = 0; let last = 0;
const calm = matchMedia_('(prefers-reduced-motion: reduce)');
function matchMedia_(q) { return typeof matchMedia === 'function' ? matchMedia(q) : { matches: false }; }

/** Anima os bonecos marcados com data-live que estão na tela. */
export function animate(root) {
  cancelAnimationFrame(raf);
  const els = [...root.querySelectorAll('[data-live]')];
  if (!els.length || calm.matches) return;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 32) return;
    last = now;
    for (const el of els) {
      const r = el.ownerSVGElement.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
      const id = el.dataset.live; el.innerHTML = frame(id, id in S ? tempo(now) : (now / 1500) % 1);
    }
  };
  raf = requestAnimationFrame(loop);
}
