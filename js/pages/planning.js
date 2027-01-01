import { html, useState } from '../../vendor/preact-htm.js';
import { daysOf, period, shiftPeriod, tasksOn } from '../logic.js';
import { Button, Page, Stepper, TaskRow } from '../ui.js';
import { TaskForm } from '../forms.js';
import { S, isDone, today } from '../store.js';
import { fmtDate, t } from '../i18n.js';

// Sur grand écran : sept colonnes. Sur téléphone : la bande de la semaine et le jour choisi.
export function Planning() {
  const [day, setDay] = useState(today());
  const [dialog, setDialog] = useState(null);
  const week = period('week', day);
  const move = (n) => { const next = shiftPeriod(week, n); setDay(today() >= next.start && today() <= next.end ? today() : next.start); };
  return html`<${Page} title=${t('planning')} action=${html`<${Button} icon="plus" kind="primary" onClick=${() => setDialog({})}>${t('addTask')}<//>`}>
    <${Stepper} label=${`${fmtDate(week.start, 'short')} – ${fmtDate(week.end, 'short')}`} onPrev=${() => move(-1)} onNext=${() => move(1)} />
    <div class="week">${daysOf(week).map((d) => {
    const list = tasksOn(S.tasks, d);
    return html`<section key=${d} class="day ${d === day ? 'picked' : ''} ${d === today() ? 'is-today' : ''}">
        <button type="button" class="day-head" aria-pressed=${String(d === day)} onClick=${() => setDay(d)}><span>${fmtDate(d, 'weekday')}</span><strong>${Number(d.slice(8))}</strong>
          <i class="day-dots" aria-hidden="true">${list.slice(0, 4).map((x) => html`<b class=${isDone(x.id, d) ? 'on' : ''}></b>`)}</i></button>
        <div class="day-body">${list.length ? html`<ul class="tasks">${list.map((x) => html`<${TaskRow} key=${x.id} task=${x} day=${d} onEdit=${(task) => setDialog({ task })} />`)}</ul>` : html`<p class="quiet">${t('free')}</p>`}</div></section>`;
  })}</div>
    ${dialog && html`<${TaskForm} task=${dialog.task} day=${day} onClose=${() => setDialog(null)} />`}
  <//>`;
}
