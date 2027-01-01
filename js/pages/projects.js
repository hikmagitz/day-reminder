import { html, useState } from '../../vendor/preact-htm.js';
import { Button, Dot, Empty, IconButton, Page, Stepper, dayLabel } from '../ui.js';
import { ProjectForm, TaskForm } from '../forms.js';
import { YearGrid } from '../charts.js';
import { S, attempt, today, update } from '../store.js';
import { fmtDate, t } from '../i18n.js';

function ProjectCard({ project, year, onEdit, onAddTask }) {
  const [day, setDay] = useState(null);
  const tasks = new Map(S.tasks.filter((x) => x.project_id === project.id).map((x) => [x.id, x]));
  const done = S.completions.filter((c) => tasks.has(c.task_id) && c.day.startsWith(String(year)));
  const counts = new Map();
  for (const c of done) counts.set(c.day, (counts.get(c.day) || 0) + 1);
  const titles = done.filter((c) => c.day === day).map((c) => tasks.get(c.task_id).title);
  return html`<section class="card project"><header class="card-head"><h2 dir="auto"><${Dot} color=${project.color} />${project.name}</h2>
      <span class="head-actions"><${IconButton} icon="plus" label=${t('addTask')} onClick=${onAddTask} /><${IconButton} icon="pencil" label=${t('edit')} onClick=${onEdit} /></span></header>
    <${YearGrid} year=${year} counts=${counts} color=${project.color} today=${today()} selected=${day} onSelect=${setDay} label=${t('gridSummary', { name: project.name, year, n: done.length, d: counts.size })} />
    <p class="project-foot"><span>${t('tasksDone')} <strong>${done.length}</strong></span><span>${t('activeDays')} <strong>${counts.size}</strong></span>
      <span class="picked-day" aria-live="polite" dir="auto">${day && day.startsWith(String(year)) ? `${dayLabel(day)} : ${titles.join(', ') || t('nothingDay')}` : t('tapDay')}</span></p></section>`;
}

export function Projects() {
  const thisYear = Number(today().slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const [dialog, setDialog] = useState(null);
  const active = S.projects.filter((p) => !p.archived), old = S.projects.filter((p) => p.archived);
  const addButton = html`<${Button} icon="plus" kind="primary" onClick=${() => setDialog({ kind: 'project' })}>${t('addProject')}<//>`;
  const archive = (project, archived) => attempt(() => update('projects', project.id, { archived }), t('saved'));
  return html`<${Page} title=${t('projects')} action=${active.length > 0 && addButton}>
    ${active.length ? html`<${Stepper} label=${fmtDate(`${year}-01-01`, 'year')} onPrev=${() => setYear(year - 1)} onNext=${() => setYear(year + 1)} nextDisabled=${year >= thisYear} />
      ${active.map((p) => html`<${ProjectCard} key=${p.id} project=${p} year=${year} onEdit=${() => setDialog({ kind: 'project', project: p })} onAddTask=${() => setDialog({ kind: 'task', projectId: p.id })} />`)}`
    : html`<${Empty} action=${addButton}>${t('noProjects')}<//>`}
    ${old.length > 0 && html`<section class="card"><header class="card-head"><h2>${t('archived')}</h2></header><ul class="lines">${old.map((p) => html`<li class="line" key=${p.id}><${Dot} color=${p.color} /><span dir="auto">${p.name}</span><${Button} onClick=${() => archive(p, false)}>${t('unarchive')}<//></li>`)}</ul></section>`}
    ${dialog?.kind === 'project' && html`<${ProjectForm} project=${dialog.project} onClose=${() => setDialog(null)} onArchive=${archive} />`}
    ${dialog?.kind === 'task' && html`<${TaskForm} projectId=${dialog.projectId} onClose=${() => setDialog(null)} />`}
  <//>`;
}
