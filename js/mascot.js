// O mascote: uma anilha com rosto. O humor acompanha o andamento do treino.
const INK = '#2a1a12'; const RIM = '#d2521a'; const FACE = '#ff7a3d'; const LIGHT = '#ff9a63'; const GLOVE = '#f7f8f9'; const LINE = '#8794a0';

const eye = (x) => `<ellipse cx="${x}" cy="91" rx="7" ry="9" fill="${INK}"/><circle cx="${x + 2.4}" cy="87.4" r="2.6" fill="#fff"/>`;
const arc = (x, up) => `<path d="M${x - 8} ${up ? 94 : 89}q8 ${up ? -11 : 9} 16 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
const grin = '<path d="M78 105Q100 110 122 105Q120 130 100 130Q80 130 78 105Z" fill="#6b1f10"/><path d="M80 106.5Q100 111 120 106.5L119 112Q100 116 81 112Z" fill="#fff"/><path d="M88 125Q100 115 112 125Q106 130 100 130Q94 130 88 125Z" fill="#ff8f8f"/>';
const smile = (w, d) => `<path d="M${100 - w} 108q${w} ${d} ${w * 2} 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;

const MOODS = {
  inicio: { eyes: eye(82) + eye(118), mouth: smile(13, 11) },
  foco: { eyes: eye(82) + eye(118), mouth: smile(17, 15), extra: `<path d="M73 78q8-5 16-1M127 78q-8-5-16-1" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M146 66q7 10 0 14q-7-4 0-14Z" fill="#8cc8ff"/>` },
  feliz: { eyes: arc(82, true) + arc(118, true), mouth: grin },
  joinha: { eyes: eye(82) + arc(118, true), mouth: grin },
};

const disc = (m) => `<circle cx="100" cy="100" r="56" fill="${RIM}"/><circle cx="100" cy="97" r="54" fill="${FACE}"/><circle cx="100" cy="97" r="46" fill="none" stroke="${LIGHT}" stroke-width="2.5"/>
  <path d="M55 66Q100 48 145 66L151 80Q100 60 49 80Z" fill="#51708f"/><path d="M52 73Q100 54 148 73" fill="none" stroke="#8fb0d0" stroke-width="2"/>
  <ellipse cx="68" cy="106" rx="8" ry="5" fill="#ff5a3a" opacity=".5"/><ellipse cx="132" cy="106" rx="8" ry="5" fill="#ff5a3a" opacity=".5"/>
  <g class="m-eyes">${m.eyes}</g>${m.mouth}${m.extra || ''}`;

const leg = (x, s) => `<path d="M${x} 146V178" stroke="${RIM}" stroke-width="10" stroke-linecap="round"/><path d="M${x - 9 * s} 176q${10 * s}-4 ${22 * s} 5q${3 * s} 7 ${-2 * s} 8h${-20 * s}q${-5 * s}-6 0-13Z" fill="${GLOVE}"/><path d="M${x - 10 * s} 190h${24 * s}" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>`;
const thumb = `<g class="m-thumb"><path d="M150 112Q172 116 174 92" fill="none" stroke="${RIM}" stroke-width="10" stroke-linecap="round"/>
  <path d="M166 74V56q0-7 6.5-7t6.5 7V72h6q7 0 7 6v14q0 8-8 8h-17q-9 0-9-9v-9q0-8 8-8Z" fill="${GLOVE}" stroke="${LINE}" stroke-width="2"/><path d="M178 79h12M178 86h12M178 93h11" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/></g>`;
const fist = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="${GLOVE}" stroke="${LINE}" stroke-width="2"/>`;
const hip = `<path d="M50 110Q26 118 42 136" fill="none" stroke="${RIM}" stroke-width="10" stroke-linecap="round"/>${fist(46, 137)}`;
const wave = `<g class="m-wave"><path d="M150 112Q174 104 172 76" fill="none" stroke="${RIM}" stroke-width="10" stroke-linecap="round"/><path d="M160 66q-3-14 3-15t5 10q0-15 5-15t5 15q2-11 7-10t2 14q8-4 9 1t-9 14q-6 8-16 6t-11-20Z" fill="${GLOVE}" stroke="${LINE}" stroke-width="2"/></g>`;
const flex = `<path d="M150 112Q176 122 178 98" fill="none" stroke="${RIM}" stroke-width="13" stroke-linecap="round"/>${fist(177, 90)}`;

/** Corpo inteiro. pose: 'joinha', 'oi' ou 'forca'. */
export function mascot(mood, pose = 'joinha', label = '') {
  const m = MOODS[mood];
  return `<svg class="mascot ${pose}" viewBox="16 34 188 164" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><ellipse class="m-shadow" cx="100" cy="192" rx="46" ry="5" fill="#000" opacity=".3"/><g class="m-all">${leg(84, -1)}${leg(116, 1)}${hip}${disc(m)}${{ joinha: thumb, oi: wave, forca: flex }[pose]}</g></svg>`;
}

/** Só o rosto, para a barra de progresso. */
export const face = (mood) => `<svg viewBox="42 41 116 117" aria-hidden="true">${disc(MOODS[mood])}</svg>`;
export const moodAt = (pct) => (pct >= 100 ? 'joinha' : pct >= 70 ? 'feliz' : pct >= 20 ? 'foco' : 'inicio');
