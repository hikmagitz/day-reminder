import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import { addDays, dayNum, weekday, ymd } from './logic.js';
import { fmtDate, fmtNum, t } from './i18n.js';

// Maximum d'axe lisible : 1, 2, 4, 6, 8, 10, 20…
function niceMax(max) {
  if (max <= 4) return Math.max(max, 1) === 3 ? 4 : Math.max(max, 1);
  const unit = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map((k) => k * unit).find((k) => k >= max);
}

const Numbers = ({ head, rows }) => html`<details class="numbers"><summary>${t('table')}</summary><table>
  <thead><tr>${head.map((h) => html`<th scope="col">${h}</th>`)}</tr></thead>
  <tbody>${rows.map(([a, b]) => html`<tr><th scope="row" dir="auto">${a}</th><td>${b}</td></tr>`)}</tbody></table></details>`;

// rows: [{ label, tick, value }]
export function Columns({ title, rows, unit }) {
  const [active, setActive] = useState(null);
  const top = niceMax(Math.max(...rows.map((r) => r.value)));
  const ticks = [...new Set(top >= 2 ? [top, top / 2, 0] : [top, 0])];
  const peak = rows.reduce((best, r, i) => (r.value > (rows[best]?.value || 0) ? i : best), -1);
  const shown = active ?? peak;
  return html`<figure class="chart"><figcaption>${title}</figcaption>
    <p class="chart-read" aria-live="polite">${rows[shown] ? html`<strong>${fmtNum(rows[shown].value)}</strong> ${rows[shown].label}` : ' '}</p>
    <div class="cols"><div class="cols-axis">${ticks.map((v) => html`<span style="inset-block-end:${(v / top) * 100}%">${fmtNum(v)}</span>`)}</div>
      <div class="cols-plot" onMouseLeave=${() => setActive(null)}>${ticks.map((v) => html`<i class="grid-line" style="inset-block-end:${(v / top) * 100}%"></i>`)}
        ${rows.map((r, i) => html`<div class="col ${shown === i ? 'on' : ''}" key=${r.label} onMouseEnter=${() => setActive(i)} onClick=${() => setActive(i)}><i style="height:${(r.value / top) * 100}%"></i></div>`)}</div>
      <div class="cols-ticks" aria-hidden="true">${rows.map((r) => html`<span>${r.tick}</span>`)}</div></div>
    <${Numbers} head=${[unit, title]} rows=${rows.map((r) => [r.label, fmtNum(r.value)])} /></figure>`;
}

// rows: [{ label, value, text, color }]
export function Bars({ title, rows }) {
  const top = Math.max(...rows.map((r) => r.value));
  return html`<figure class="chart"><figcaption>${title}</figcaption>
    <ul class="bars">${rows.map((r) => html`<li key=${r.label}><span class="bar-name" dir="auto">${r.label}</span>
      <span class="bar-track"><i style="width:${(r.value / top) * 100}%;--c:var(--c${r.color || 1})"></i></span><span class="bar-val">${r.text}</span></li>`)}</ul></figure>`;
}

const LEVELS = [0, 1, 2, 3, 4];
// Une case par jour de l'année, les semaines en colonnes.
export function YearGrid({ year, counts, color, today, selected, onSelect, label }) {
  const ref = useRef();
  const first = ymd(year, 1, 1), last = ymd(year, 12, 31);
  const lead = (weekday(first) + 6) % 7;
  const days = Array.from({ length: dayNum(last) - dayNum(first) + 1 }, (_, i) => addDays(first, i));
  const months = Array.from({ length: 12 }, (_, i) => ({ day: ymd(year, i + 1, 1), col: Math.floor((lead + dayNum(ymd(year, i + 1, 1)) - dayNum(first)) / 7) + 1 }));
  useEffect(() => {
    // Sur un petit écran, on montre d'abord la période en cours.
    const box = ref.current, now = box.querySelector('.now');
    if (!now) return;
    const delta = now.getBoundingClientRect().left + 30 - (box.getBoundingClientRect().left + box.clientWidth);
    const rtl = getComputedStyle(box).direction === 'rtl';
    if (rtl) box.scrollLeft = Math.min(0, now.getBoundingClientRect().left - 30 - box.getBoundingClientRect().left);
    else if (delta > 0) box.scrollLeft = delta;
  }, [year]);
  return html`<div class="yg-wrap" ref=${ref} tabindex="0" role="img" aria-label=${label} style="--c:var(--c${color})">
    <div class="yg-months">${months.map((m) => html`<span style="grid-column:${m.col} / span 4">${fmtDate(m.day, 'monthShort')}</span>`)}</div>
    <div class="yg" onClick=${(e) => e.target.dataset.day && onSelect(e.target.dataset.day)}>
      ${days.map((day, i) => html`<i key=${day} data-day=${day} title=${`${fmtDate(day, 'long')} : ${counts.get(day) || 0}`} style=${i ? '' : `grid-row:${lead + 1}`}
        class="l${Math.min(counts.get(day) || 0, 4)} ${day === today ? 'now' : ''} ${day === selected ? 'sel' : ''} ${day > today ? 'future' : ''}"></i>`)}</div></div>
    <div class="yg-legend" style="--c:var(--c${color})"><span>${t('less')}</span>${LEVELS.map((l) => html`<i class="l${l}"></i>`)}<span>${t('moreLegend')}</span></div>`;
}
