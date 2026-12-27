// Gráficos em SVG, sem biblioteca. Cada um traz os pontos em data-pts para o toque.
import { fmt, FEEL } from './coach.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function ticks(min, max) {
  const span = max - min || 1;
  const raw = span / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const lo = Math.floor(min / step) * step;
  const out = [];
  for (let v = lo; ; v += step) { out.push(Math.round(v * 1000) / 1000); if (v >= max) break; }
  return out;
}

/** pts: [{ label, y }] com o eixo de tempo já em ordem. */
export function line(pts, { unit = 'kg', title, height = 180, pad = 0 } = {}) {
  if (pts.length < 2) return `<p class="mut">${fmt(pts[0].y)} ${unit} em ${esc(pts[0].label)}. O gráfico aparece no próximo registro.</p>`;
  const W = 340; const H = height; const L = 36; const R = 40; const T = 16; const B = 24;
  const ys = pts.map((p) => p.y);
  if (Math.min(...ys) === Math.max(...ys)) pad = Math.max(pad, ys[0] * 0.2);
  const tk = ticks(Math.max(0, Math.min(...ys) - pad), Math.max(...ys) + pad);
  const lo = tk[0]; const hi = tk[tk.length - 1];
  const x = (i) => L + (i * (W - L - R)) / (pts.length - 1);
  const y = (v) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
  const data = pts.map((p, i) => ({ x: x(i), y: y(p.y), t: `${p.label}: ${fmt(p.y)} ${unit}` }));
  const last = data[data.length - 1];
  const path = data.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  const every = pts.length <= 5 ? 1 : pts.length - 1;
  return `<div class="chart" data-pts="${esc(JSON.stringify(data))}" data-w="${W}">
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}: de ${fmt(ys[0])} para ${fmt(ys[ys.length - 1])} ${unit}">
    ${tk.map((v) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join('')}
    <path class="area" d="${path}L${last.x} ${H - B}L${data[0].x} ${H - B}Z"/><path class="line" d="${path}"/>
    <line class="cross" x1="0" x2="0" y1="${T}" y2="${H - B}"/>
    ${data.map((p) => `<circle class="dot" cx="${p.x}" cy="${p.y}" r="4"/>`).join('')}
    <text class="endlabel" x="${last.x + 8}" y="${last.y + 5}">${fmt(ys[ys.length - 1])}</text>
    ${pts.map((p, i) => (i % every ? '' : `<text class="tick" x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(p.label)}</text>`)).join('')}
  </svg><div class="tip" hidden></div></div>`;
}

export function spark(ys) {
  const W = 72; const H = 26; const lo = Math.min(...ys); const hi = Math.max(...ys);
  const x = (i) => (ys.length === 1 ? W - 5 : 4 + (i * (W - 9)) / (ys.length - 1));
  const y = (v) => (hi === lo ? H / 2 : 4 + (1 - (v - lo) / (hi - lo)) * (H - 8));
  const d = ys.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="line" d="${d}"/><circle class="dot" cx="${x(ys.length - 1)}" cy="${y(ys[ys.length - 1])}" r="4"/></svg>`;
}

/** rows: [{ label, counts: { leve, bom, otimo, pesado } }] em barras de 100%. */
export function feelBars(rows) {
  return `<div class="feelbars">${rows.map((r) => {
    const total = Object.values(r.counts).reduce((a, b) => a + b, 0);
    const parts = Object.keys(FEEL).filter((k) => r.counts[k]);
    return `<div class="feelrow"><span>${esc(r.label)}</span>
      <div class="stack" role="img" aria-label="${esc(r.label)}: ${parts.map((k) => `${r.counts[k]} ${FEEL[k].short}`).join(', ')}">
      ${parts.map((k) => `<button class="seg ${k}" style="flex:${r.counts[k]}" data-act="tip" data-tip="${esc(r.label)}: ${r.counts[k]} de ${total} séries, ${FEEL[k].label.toLowerCase()}">${r.counts[k] / total >= 0.12 ? r.counts[k] : ''}</button>`).join('')}
      </div></div>`;
  }).join('')}</div>`;
}

/** Colunas com o peso de cada série, na cor da sensação. */
export function setBars(sets) {
  const max = Math.max(...sets.map((s) => s.kg), 1);
  return `<div class="setbars">${sets.map((s, i) => `<button data-act="tip" data-tip="Série ${i + 1}: ${fmt(s.kg)} kg, ${fmt(s.reps)} repetições, ${FEEL[s.feel]?.label.toLowerCase()}" aria-label="Série ${i + 1}: ${fmt(s.kg)} kg, ${fmt(s.reps)} repetições, ${FEEL[s.feel]?.label.toLowerCase()}"><b>${fmt(s.kg)}</b><i class="sw ${esc(s.feel)}" style="height:${Math.max(6, (s.kg / max) * 56)}px"></i></button>`).join('')}</div>`;
}

/** Colunas simples; a coluna on é o destaque e a única com valor escrito. */
export function columns(rows) {
  const max = Math.max(...rows.map((r) => r.y), 1);
  return `<div class="cols">${rows.map((r) => `<button class="${r.on ? 'on' : ''}" data-act="tip" data-tip="${esc(r.tip)}" aria-label="${esc(r.tip)}"><b>${r.on ? fmt(r.y, 0) : ''}</b><i style="height:${Math.max(3, (r.y / max) * 110)}px"></i><small>${esc(r.label)}</small></button>`).join('')}</div>`;
}

export const legend = () => `<ul class="legend">${Object.entries(FEEL).map(([k, f]) => `<li><i class="sw ${k}"></i>${f.label}</li>`).join('')}</ul>`;

export function table(head, rows) {
  return `<details class="tbl"><summary>Ver em tabela</summary><div class="scroll"><table><thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}

/** Toque ou mouse: encontra o ponto mais próximo e mostra o valor. */
export function bindCharts(root) {
  root.querySelectorAll('.chart').forEach((el) => {
    const pts = JSON.parse(el.dataset.pts); const W = Number(el.dataset.w);
    const tip = el.querySelector('.tip'); const cross = el.querySelector('.cross'); const dots = el.querySelectorAll('.dot');
    const show = (e) => {
      const box = el.querySelector('svg').getBoundingClientRect(); const k = box.width / W;
      const px = (e.clientX - box.left) / k;
      let i = 0; pts.forEach((p, j) => { if (Math.abs(p.x - px) < Math.abs(pts[i].x - px)) i = j; });
      cross.setAttribute('x1', pts[i].x); cross.setAttribute('x2', pts[i].x); cross.classList.add('on');
      dots.forEach((d, j) => d.setAttribute('r', j === i ? 6 : 4));
      tip.textContent = pts[i].t; tip.hidden = false;
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.min(Math.max(pts[i].x * k, half), box.width - half)}px`;
      tip.style.top = `${pts[i].y * k - 12}px`;
    };
    const hide = () => { tip.hidden = true; cross.classList.remove('on'); dots.forEach((d) => d.setAttribute('r', 4)); };
    el.addEventListener('pointermove', show); el.addEventListener('pointerdown', show);
    el.addEventListener('pointerleave', hide);
  });
}
