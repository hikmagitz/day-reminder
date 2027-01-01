import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import { ICONS } from './icons.js';
import { pad, timeToMin } from './logic.js';
import { fmtDate, fmtTime, t } from './i18n.js';
import { S, isDone, toast, today, toggleDone } from './store.js';

export const Icon = ({ name, size = 20 }) => html`<svg class="icon" width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: ICONS[name] }}></svg>`;

export const Button = ({ icon, kind = '', children, ...rest }) => html`<button type="button" class="btn ${kind}" ...${rest}>${icon && html`<${Icon} name=${icon} size=${18} />`}${children}</button>`;
export const IconButton = ({ icon, label, ...rest }) => html`<button type="button" class="icon-btn" aria-label=${label} title=${label} ...${rest}><${Icon} name=${icon} /></button>`;

export function Page({ title, action, children }) {
  return html`<section class="page"><header class="page-head"><h1>${title}</h1>${action}</header>${children}</section>`;
}
export const Empty = ({ children, action }) => html`<div class="empty"><p>${children}</p>${action}</div>`;

// Une fenêtre native : le clavier, la touche Échap et le retour du focus sont gérés par le navigateur.
export function Modal({ title, onClose, children }) {
  const ref = useRef();
  useEffect(() => { ref.current.showModal(); }, []);
  return html`<dialog ref=${ref} class="modal" aria-label=${title} onClose=${onClose} onMouseDown=${(e) => { if (e.target === ref.current) ref.current.close(); }}>
    <div class="modal-in"><header><h2>${title}</h2><${IconButton} icon="x" label=${t('close')} onClick=${() => ref.current.close()} /></header>${children}</div>
  </dialog>`;
}

export const Field = ({ label, hint, children }) => html`<label class="field"><span>${label}</span>${children}${hint && html`<small>${hint}</small>`}</label>`;

export function Segmented({ label, value, options, onChange }) {
  return html`<div class="segmented" role="group" aria-label=${label}>${options.map(([v, text]) => html`<button type="button" key=${v} aria-pressed=${String(v === value)} onClick=${() => onChange(v)}>${text}</button>`)}</div>`;
}

// Formulaire commun : champs, enregistrer, et suppression en deux temps.
export function Form({ onSave, onDelete, children }) {
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const guard = (fn) => async () => {
    if (busy) return;
    setBusy(true);
    try { await fn(); } catch (e) { console.error(e); toast(t('errGeneric'), true); }
    setBusy(false);
  };
  const save = guard(onSave);
  return html`<form onSubmit=${(e) => { e.preventDefault(); save(); }}>
    <div class="fields">${children}</div>
    <footer>${onDelete && html`<${Button} kind="danger" icon="trash-2" disabled=${busy} onClick=${sure ? guard(onDelete) : () => setSure(true)}>${t(sure ? 'confirmDelete' : 'delete')}<//>`}
      <button class="btn primary" disabled=${busy}>${t('save')}</button></footer>
  </form>`;
}

export const projectOf = (task) => S.projects.find((p) => p.id === task.project_id);
export const Dot = ({ color }) => html`<i class="dot" style=${color ? `--c:var(--c${color})` : ''}></i>`;

function timeRange({ at_time, duration_min }) {
  const start = fmtTime(at_time);
  if (!duration_min) return start;
  const end = (timeToMin(at_time) + duration_min) % 1440;
  return `\u2066${start}–${pad(Math.floor(end / 60))}:${pad(end % 60)}\u2069`;
}

export function TaskRow({ task, day, onEdit }) {
  const done = Boolean(isDone(task.id, day));
  const project = projectOf(task);
  const future = day > today();
  return html`<li class="task ${done ? 'done' : ''}">
    <button type="button" class="check" role="checkbox" aria-checked=${String(done)} aria-label=${t('markDone', { title: task.title })} aria-disabled=${String(future)}
      onClick=${() => (future ? toast(t('futureTask')) : toggleDone(task, day))}><${Icon} name="check" size=${16} /></button>
    <button type="button" class="task-main" onClick=${() => onEdit(task)}>
      <span class="task-title" dir="auto">${task.title}</span>
      <span class="task-meta">${task.at_time && html`<span><${Icon} name="clock" size=${13} /><bdi>${timeRange(task)}</bdi></span>`}
        ${project && html`<span dir="auto"><${Dot} color=${project.color} />${project.name}</span>`}
        ${task.repeat !== 'none' && html`<span title=${t('repeat_' + task.repeat)}><${Icon} name="repeat" size=${13} /></span>`}</span>
    </button>
    <span class="task-pts">+${task.points}</span>
  </li>`;
}

export const Stepper = ({ label, onPrev, onNext, nextDisabled }) => html`<div class="stepper">
  <${IconButton} icon="chevron-left" label=${t('prev')} onClick=${onPrev} /><strong>${label}</strong><${IconButton} icon="chevron-right" label=${t('next')} onClick=${onNext} disabled=${nextDisabled} /></div>`;

export const Tile = ({ label, value, sub }) => html`<div class="tile"><span>${label}</span><strong>${value}</strong>${sub && html`<small>${sub}</small>`}</div>`;
export const dayLabel = (day) => (day === today() ? t('today') : fmtDate(day, 'long'));
