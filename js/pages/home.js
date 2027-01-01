import { html, useState } from '../../vendor/preact-htm.js';
import { STREAK_LENGTH, activeMessages, addDays, isDue, nextBirthday, pickForDay, score, tasksOn } from '../logic.js';
import { Button, Empty, Icon, IconButton, TaskRow } from '../ui.js';
import { BirthdayForm, PhotoForm, TaskForm, WordForm } from '../forms.js';
import { isSyrian } from '../packs.js';
import { S, clock, isDone, today } from '../store.js';
import { fmtDate, fmtInDays, fmtNum, t } from '../i18n.js';

// La page de cahier : les messages prévus à cette heure, avec un dessin scotché à côté.
function Notebook({ open }) {
  const { day, min } = clock();
  const messages = activeMessages(S.words, day, min);
  const photo = pickForDay(S.photos.filter((p) => S.urls[p.path]), day);
  return html`<div class="notebook">
    <div class="note">${messages.map((m) => html`<button type="button" class="note-msg" key=${m.id} onClick=${() => open('word', m)}><span class="note-body" dir="auto">${m.body}</span>${m.author && html`<span class="note-by" dir="auto">${m.author}</span>`}</button>`)}
      <div class="note-actions"><${Button} icon="plus" onClick=${() => open('word')}>${t('addWord')}<//><${Button} icon="camera" onClick=${() => open('photo')}>${t('addPhoto')}<//></div></div>
    ${photo ? html`<a class="taped" href="#/memories"><img src=${S.urls[photo.path]} alt=${photo.caption || t(photo.kind)} /><span dir="auto">${photo.caption || photo.author}</span></a>`
    : html`<button type="button" class="taped blank" onClick=${() => open('photo')}><${Icon} name="camera" size=${28} /><span>${t('noPhotoYet')}</span></button>`}
  </div>`;
}

// Dix gommettes : une par jour d'affilée, la dixième rapporte 5 points.
function Stickers() {
  const s = score(S.completions, today());
  const full = s.streak > 0 && s.streak % STREAK_LENGTH === 0;
  const filled = full ? STREAK_LENGTH : s.streak % STREAK_LENGTH;
  return html`<section class="card score"><dl><div><dt>${t('points')}</dt><dd class="big">${fmtNum(s.total)}</dd></div><div><dt>${t('streak')}</dt><dd>${s.streak}</dd></div><div><dt>${t('best')}</dt><dd>${s.best}</dd></div></dl>
    <div class="stickers" role="img" aria-label=${`${filled} / ${STREAK_LENGTH}`}>${Array.from({ length: STREAK_LENGTH }, (_, i) => html`<i class=${i < filled ? 'on' : ''}>${i === STREAK_LENGTH - 1 ? '+5' : ''}</i>`)}</div>
    <p>${full ? t('streakWon') : t('streakLeft', { n: STREAK_LENGTH - filled })}</p></section>`;
}

export function Home() {
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  const day = today();
  const list = tasksOn(S.tasks, day);
  const left = list.filter((x) => !isDone(x.id, day)).length;
  const soon = S.birthdays.map((b) => ({ ...b, next: nextBirthday(b, day) })).filter((b) => b.next.inDays <= 30).sort((a, b) => a.next.inDays - b.next.inDays);
  const syrianDecks = new Set(S.decks.filter(isSyrian).map((d) => d.id));
  const due = { syrian: 0, cards: 0 };
  for (const c of S.cards) if (isDue(c, day)) due[syrianDecks.has(c.deck_id) ? 'syrian' : 'cards']++;
  const lastMonth = addDays(day.slice(0, 8) + '01', -1);
  const recap = Number(day.slice(8)) <= 7 && S.completions.some((c) => c.day.startsWith(lastMonth.slice(0, 7)));
  return html`<section class="page home">
    <header class="page-head"><div><p class="date">${fmtDate(day)}</p><h1 dir="auto">${S.profile.name ? t('hello', { name: S.profile.name }) : t('today')}</h1></div></header>
    <${Notebook} open=${(kind, item) => setDialog({ kind, item })} />
    ${recap && html`<a class="recap" href="#/reports/month/${lastMonth}"><span>${t('recapReady', { month: fmtDate(lastMonth, 'month') })}</span><strong>${t('seeRecap')}</strong></a>`}
    <div class="home-cols">
      <section class="card"><header class="card-head"><h2>${t('todayTasks')}</h2><${IconButton} icon="plus" label=${t('addTask')} onClick=${() => setDialog({ kind: 'task' })} /></header>
        ${list.length ? html`<ul class="tasks">${list.map((x) => html`<${TaskRow} key=${x.id} task=${x} day=${day} onEdit=${(task) => setDialog({ kind: 'task', task })} />`)}</ul>${!left && html`<p class="all-done">${t('allDone')}</p>`}`
    : html`<${Empty} action=${html`<${Button} icon="plus" kind="primary" onClick=${() => setDialog({ kind: 'task' })}>${t('addTask')}<//>`}>${t('noTasksToday')}<//>`}</section>
      <div class="stack"><${Stickers} />
        ${[['syrian', 'languages'], ['cards', 'layers']].map(([key, icon]) => due[key] > 0 && html`<a class="card due-cards" key=${key} href="#/${key}"><${Icon} name=${icon} /><span>${t(key)}</span><strong>${t('dueCount', { n: due[key] })}</strong></a>`)}
        ${soon.length > 0 && html`<section class="card"><header class="card-head"><h2>${t('upcoming')}</h2></header><ul class="lines">${soon.slice(0, 4).map((b) => html`<li key=${b.id}><button type="button" onClick=${() => setDialog({ kind: 'birthday', item: b })}><${Icon} name="cake" /><span dir="auto">${b.name}</span><small>${fmtInDays(b.next.inDays)}</small></button></li>`)}</ul></section>`}</div>
    </div>
    ${dialog?.kind === 'task' && html`<${TaskForm} task=${dialog.task} onClose=${close} />`}
    ${dialog?.kind === 'word' && html`<${WordForm} word=${dialog.item} onClose=${close} />`}
    ${dialog?.kind === 'photo' && html`<${PhotoForm} onClose=${close} />`}
    ${dialog?.kind === 'birthday' && html`<${BirthdayForm} item=${dialog.item} onClose=${close} />`}
  </section>`;
}
