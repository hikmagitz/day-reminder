import { html, useRef, useState } from '../vendor/preact-htm.js';
import { addDays, daysInMonth, period } from './logic.js';
import { Button, Dot, Field, Form, Modal, Segmented } from './ui.js';
import { S, add, addPhoto, deletePhoto, remove, removeCard, removeDeck, removeTask, toast, today, update } from './store.js';
import { isOwnPack, isSyrian, joinPhrase, ownPackName, splitPhrase } from './packs.js';
import { VoiceBox } from './voice.js';
import { fmtDate, getLang, t } from './i18n.js';

// État d'un formulaire : f = valeurs, on('champ') = gestionnaire de saisie.
function useForm(initial) {
  const [f, setF] = useState(initial);
  const set = (patch) => setF((old) => ({ ...old, ...patch }));
  return [f, set, (key) => (e) => set({ [key]: e.target.value })];
}
const pick = (row, keys) => Object.fromEntries(keys.map((k) => [k, row[k] ?? '']));

// Enregistre (ajout ou modification), ferme, et confirme.
const saver = (table, item, onClose, toRow) => async () => {
  const row = toRow();
  if (!row) return;
  if (item) await update(table, item.id, row); else await add(table, row);
  onClose();
  toast(t('saved'));
};
const deleter = (fn, onClose) => async () => { await fn(); onClose(); toast(t('deleted')); };

const REMINDERS = [0, 10, 30, 60, 1440];
export function TaskForm({ task, day, projectId, onClose }) {
  const [f, set, on] = useForm(task
    ? { ...pick(task, ['title', 'notes', 'project_id', 'start_day', 'end_day', 'duration_min', 'repeat', 'remind_min']), at_time: task.at_time?.slice(0, 5) || '', weekdays: task.weekdays, points: task.points }
    : { title: '', notes: '', project_id: projectId || '', start_day: day || today(), end_day: '', at_time: '', duration_min: '', repeat: 'none', weekdays: [], remind_min: '10', points: 1 });
  const toRow = () => {
    if (f.repeat === 'weekly' && !f.weekdays.length) return toast(t('pickDay'), true);
    return {
      title: f.title.trim(), notes: f.notes, project_id: f.project_id || null, start_day: f.start_day, end_day: f.repeat === 'none' ? null : f.end_day || null,
      at_time: f.at_time || null, duration_min: Number(f.duration_min) || null, repeat: f.repeat, weekdays: f.repeat === 'weekly' ? f.weekdays : [],
      remind_min: f.at_time && f.remind_min !== '' ? Number(f.remind_min) : null, points: f.points,
    };
  };
  const projects = S.projects.filter((p) => !p.archived || p.id === f.project_id);
  return html`<${Modal} title=${t(task ? 'editTask' : 'addTask')} onClose=${onClose}>
    <${Form} onSave=${saver('tasks', task, onClose, toRow)} onDelete=${task && deleter(() => removeTask(task), onClose)}>
      <${Field} label=${t('title')}><input required maxlength="200" pattern=".*\\S.*" dir="auto" autofocus value=${f.title} onInput=${on('title')} /><//>
      <${Field} label=${t('project')}><select value=${f.project_id} onChange=${on('project_id')}><option value="">${t('noProject')}</option>${projects.map((p) => html`<option value=${p.id}>${p.name}</option>`)}</select><//>
      <${Field} label=${t('repeat')}><select value=${f.repeat} onChange=${on('repeat')}>${['none', 'daily', 'weekly', 'monthly'].map((r) => html`<option value=${r}>${t('repeat_' + r)}</option>`)}</select><//>
      ${f.repeat === 'weekly' && html`<${WeekdayChips} value=${f.weekdays} onChange=${(weekdays) => set({ weekdays })} />`}
      <div class="row2"><${Field} label=${t(f.repeat === 'none' ? 'date' : 'from')}><input type="date" required value=${f.start_day} onInput=${on('start_day')} /><//>
        ${f.repeat !== 'none' && html`<${Field} label=${t('until')}><input type="date" min=${f.start_day} value=${f.end_day} onInput=${on('end_day')} /><//>`}</div>
      <div class="row2"><${Field} label=${t('time')}><input type="time" value=${f.at_time} onInput=${on('at_time')} /><//>
        <${Field} label=${t('duration')}><input type="number" inputmode="numeric" min="1" max="1440" value=${f.duration_min} onInput=${on('duration_min')} /><//></div>
      <${Field} label=${t('reminder')} hint=${!f.at_time && t('remindNeedsTime')}><select disabled=${!f.at_time} value=${f.at_time ? String(f.remind_min) : ''} onChange=${on('remind_min')}><option value="">${t('remind_none')}</option>${REMINDERS.map((m) => html`<option value=${String(m)}>${t('remind_' + m)}</option>`)}</select><//>
      <div class="field"><span>${t('effort')}</span><${Segmented} label=${t('effort')} value=${f.points} onChange=${(points) => set({ points })} options=${[1, 2, 3].map((n) => [n, `${t('effort_' + n)} +${n}`])} /></div>
      <${Field} label=${t('notes')}><textarea rows="2" maxlength="2000" dir="auto" value=${f.notes} onInput=${on('notes')}></textarea><//>
    <//><//>`;
}

export function ProjectForm({ project, onClose, onArchive }) {
  const [f, set, on] = useForm(project ? { name: project.name, color: project.color } : { name: '', color: (S.projects.length % 8) + 1 });
  return html`<${Modal} title=${t(project ? 'editProject' : 'addProject')} onClose=${onClose}>
    <${Form} onSave=${saver('projects', project, onClose, () => ({ name: f.name.trim(), color: f.color }))}>
      <${Field} label=${t('name')}><input required maxlength="80" pattern=".*\\S.*" dir="auto" autofocus value=${f.name} onInput=${on('name')} /><//>
      <${Swatches} value=${f.color} onChange=${(color) => set({ color })} />
      ${project && html`<${Button} onClick=${async () => { if (await onArchive(project, true)) onClose(); }}>${t('archive')}<//>`}
    <//><//>`;
}

export const CATEGORIES = {
  expense: ['food', 'home', 'transport', 'health', 'study', 'fun', 'clothes', 'gifts', 'bills', 'other'],
  income: ['salary', 'help', 'gifts', 'other'],
};
export function TxForm({ tx, day, onClose }) {
  const [f, set, on] = useForm(tx ? { ...pick(tx, ['kind', 'category', 'note', 'day']), amount: String(tx.amount) } : { kind: 'expense', amount: '', category: 'food', note: '', day: day || today() });
  const toRow = () => ({ kind: f.kind, amount: Math.round(Number(f.amount) * 100) / 100, category: f.category, note: f.note.trim(), day: f.day });
  return html`<${Modal} title=${t(tx ? 'editTx' : 'addTx')} onClose=${onClose}>
    <${Form} onSave=${saver('transactions', tx, onClose, toRow)} onDelete=${tx && deleter(() => remove('transactions', tx.id), onClose)}>
      <${Segmented} label=${t('category')} value=${f.kind} onChange=${(kind) => set({ kind, category: CATEGORIES[kind][0] })} options=${[['expense', t('expense')], ['income', t('income')]]} />
      <div class="row2"><${Field} label=${`${t('amount')} (${S.profile.currency})`}><input type="number" inputmode="decimal" required min="0.01" max="9999999999" step="0.01" autofocus value=${f.amount} onInput=${on('amount')} /><//>
        <${Field} label=${t('date')}><input type="date" required value=${f.day} onInput=${on('day')} /><//></div>
      <${Field} label=${t('category')}><select value=${f.category} onChange=${on('category')}>${CATEGORIES[f.kind].map((c) => html`<option value=${c}>${t('cat_' + c)}</option>`)}</select><//>
      <${Field} label=${t('notes')}><input maxlength="300" dir="auto" value=${f.note} onInput=${on('note')} /><//>
    <//><//>`;
}

// Jours de la semaine, du lundi au dimanche.
function WeekdayChips({ value, onChange }) {
  const monday = period('week', today()).start;
  const toggle = (d) => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d]);
  return html`<div class="field"><span>${t('days')}</span><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map((d, i) => html`<button type="button" aria-pressed=${String(value.includes(d))} onClick=${() => toggle(d)}>${fmtDate(addDays(monday, i), 'weekday')}</button>`)}</div></div>`;
}

const MOMENTS = { all: ['', ''], morning: ['06:00', '12:00'], noon: ['12:00', '18:00'], evening: ['18:00', ''] };
const hhmm = (time) => time?.slice(0, 5) || '';
export const momentOf = (m) => Object.keys(MOMENTS).find((k) => MOMENTS[k][0] === hhmm(m.from_time) && MOMENTS[k][1] === hhmm(m.to_time)) || 'custom';

export function WordForm({ word, onClose }) {
  const [f, set, on] = useForm(word
    ? { ...pick(word, ['author', 'body', 'end_day']), repeat: word.repeat || 'daily', weekdays: word.weekdays || [], start_day: word.start_day || today(), from_time: hhmm(word.from_time), to_time: hhmm(word.to_time), moment: momentOf(word) }
    : { author: '', body: '', repeat: 'daily', weekdays: [], start_day: today(), end_day: '', from_time: '', to_time: '', moment: 'all' });
  const chooseMoment = (e) => { const [from_time, to_time] = MOMENTS[e.target.value] || ['08:00', '10:00']; set({ moment: e.target.value, from_time, to_time }); };
  const toRow = () => {
    if (f.repeat === 'weekly' && !f.weekdays.length) return toast(t('pickDay'), true);
    return {
      author: f.author.trim(), body: f.body.trim(), repeat: f.repeat, weekdays: f.repeat === 'weekly' ? f.weekdays : [], start_day: f.start_day,
      end_day: f.repeat === 'none' ? null : f.end_day || null, from_time: f.from_time || null, to_time: f.to_time || null,
    };
  };
  return html`<${Modal} title=${t(word ? 'editWord' : 'addWord')} onClose=${onClose}>
    ${S.outdated ? html`<p>${t('outdated')}</p>` : html`<${Form} onSave=${saver('words', word, onClose, toRow)} onDelete=${word && deleter(() => remove('words', word.id), onClose)}>
      <${Field} label=${t('wordBody')}><textarea class="hand" rows="3" required maxlength="600" dir="auto" autofocus value=${f.body} onInput=${on('body')}></textarea><//>
      <${Field} label=${t('repeat')}><select value=${f.repeat} onChange=${on('repeat')}>${['daily', 'weekly', 'monthly', 'none'].map((r) => html`<option value=${r}>${t('repeat_' + r)}</option>`)}</select><//>
      ${f.repeat === 'weekly' && html`<${WeekdayChips} value=${f.weekdays} onChange=${(weekdays) => set({ weekdays })} />`}
      <div class="row2"><${Field} label=${t(f.repeat === 'none' ? 'date' : 'from')}><input type="date" required value=${f.start_day} onInput=${on('start_day')} /><//>
        ${f.repeat !== 'none' && html`<${Field} label=${t('until')}><input type="date" min=${f.start_day} value=${f.end_day} onInput=${on('end_day')} /><//>`}</div>
      <${Field} label=${t('moment')}><select value=${f.moment} onChange=${chooseMoment}>${[...Object.keys(MOMENTS), 'custom'].map((k) => html`<option value=${k}>${t('moment_' + k)}</option>`)}</select><//>
      ${f.moment === 'custom' && html`<div class="row2"><${Field} label=${t('fromTime')}><input type="time" required value=${f.from_time} onInput=${on('from_time')} /><//><${Field} label=${t('toTime')}><input type="time" required value=${f.to_time} onInput=${on('to_time')} /><//></div>`}
      <${Field} label=${t('author')}><input maxlength="80" dir="auto" value=${f.author} onInput=${on('author')} /><//>
    <//>`}<//>`;
}

const Swatches = ({ value, onChange }) => html`<div class="field"><span>${t('color')}</span><div class="swatches">${[1, 2, 3, 4, 5, 6, 7, 8].map((c) => html`<button type="button" aria-label=${`${t('color')} ${c}`} aria-pressed=${String(value === c)} onClick=${() => onChange(c)}><${Dot} color=${c} /></button>`)}</div></div>`;

export function DeckForm({ deck, fixedName, onClose }) {
  const [f, set, on] = useForm(deck ? { name: deck.name, color: deck.color } : { name: '', color: (S.decks.length % 8) + 1 });
  return html`<${Modal} title=${t(deck ? 'editDeck' : 'addDeck')} onClose=${onClose}>
    <${Form} onSave=${saver('decks', deck, onClose, () => ({ name: f.name.trim(), color: f.color }))} onDelete=${deck && deleter(() => removeDeck(deck), onClose)}>
      ${!fixedName && html`<${Field} label=${t('name')}><input required maxlength="80" pattern=".*\\S.*" dir="auto" autofocus value=${f.name} onInput=${on('name')} /><//>`}
      <${Swatches} value=${f.color} onChange=${(color) => set({ color })} />
      ${deck && html`<p class="quiet">${t('deckDelete')}</p>`}
    <//><//>`;
}

export function CardForm({ card, deck, onClose }) {
  const [f, set, on] = useForm(card ? pick(card, ['front', 'back']) : { front: '', back: '' });
  const first = useRef();
  const row = () => ({ front: f.front.trim(), back: f.back.trim() });
  // En ajout, la fenêtre reste ouverte pour écrire plusieurs cartes à la suite.
  const addNext = async () => {
    await add('cards', { ...row(), deck_id: deck.id, due_day: today() });
    set({ front: '', back: '' });
    toast(t('cardAdded'));
    first.current.focus();
  };
  return html`<${Modal} title=${t(card ? 'editCard' : 'addCard')} onClose=${onClose}>
    <${Form} onSave=${card ? saver('cards', card, onClose, row) : addNext} onDelete=${card && deleter(() => removeCard(card), onClose)}>
      <${Field} label=${t('front')}><textarea ref=${first} rows="2" required maxlength="1000" dir="auto" autofocus value=${f.front} onInput=${on('front')}></textarea><//>
      <${Field} label=${t('back2')}><textarea rows="2" required maxlength="1000" dir="auto" value=${f.back} onInput=${on('back')}></textarea><//>
      ${card && html`<${VoiceBox} card=${live(card)} />`}
    <//><//>`;
}

// La carte telle qu'elle est maintenant : sa voix a pu changer depuis l'ouverture de la fenêtre.
const live = (card) => S.cards.find((c) => c.id === card.id) || card;

// Une phrase syrienne : sens, arabe, prononciation, réponse. Sans paquet choisi, elle va dans « mes phrases ».
export function PhraseForm({ card, deck, onClose }) {
  const decks = S.decks.filter(isSyrian);
  const own = decks.find(isOwnPack);
  const blank = { front: '', arabic: '', latin: '', reply: '' };
  const [f, set, on] = useForm(card ? { front: card.front, ...splitPhrase(card.back) } : { ...blank, deck_id: (deck || own)?.id || '' });
  const first = useRef();
  const row = () => ({ front: f.front.trim(), back: joinPhrase({ arabic: f.arabic.trim(), latin: f.latin.trim(), reply: f.reply.trim() }) });
  const addNext = async () => {
    const deck_id = f.deck_id || (await add('decks', { name: ownPackName(getLang()), color: 5 })).id;
    set({ deck_id });
    await add('cards', { ...row(), deck_id, due_day: today() });
    set(blank);
    toast(t('phraseAdded'));
    first.current.focus();
  };
  return html`<${Modal} title=${t(card ? 'editPhrase' : 'addPhrase')} onClose=${onClose}>
    <${Form} onSave=${card ? saver('cards', card, onClose, row) : addNext} onDelete=${card && deleter(() => removeCard(card), onClose)}>
      <${Field} label=${t('meaning')}><input ref=${first} required maxlength="300" pattern=".*\\S.*" dir="auto" autofocus value=${f.front} onInput=${on('front')} /><//>
      <${Field} label=${t('inArabic')}><input required maxlength="300" pattern=".*\\S.*" dir="rtl" lang="ar" value=${f.arabic} onInput=${on('arabic')} /><//>
      <${Field} label=${t('latin')}><input maxlength="300" dir="ltr" autocapitalize="none" value=${f.latin} onInput=${on('latin')} /><//>
      <${Field} label=${t('reply')}><textarea rows="2" maxlength="300" dir="auto" value=${f.reply} onInput=${on('reply')}></textarea><//>
      ${!card && html`<${Field} label=${t('deck')}><select value=${f.deck_id} onChange=${on('deck_id')}>${!own && html`<option value="">${ownPackName(getLang())}</option>`}${decks.map((d) => html`<option value=${d.id}>${d.name}</option>`)}</select><//>`}
      ${card ? html`<${VoiceBox} card=${live(card)} />` : html`<p class="quiet">${t('voiceAfter')}</p>`}
    <//><//>`;
}

const MAX_SIDE = 1600;
// Réduit la photo avant l'envoi : plus rapide, et les données de position GPS disparaissent.
async function shrink(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('image'))), 'image/jpeg', 0.85));
}

export function PhotoForm({ onClose }) {
  const [f, set, on] = useForm({ kind: 'drawing', author: S.photos[S.photos.length - 1]?.author || '', caption: '', day: today() });
  const [image, setImage] = useState(null);
  const choose = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const blob = await shrink(file);
      if (image) URL.revokeObjectURL(image.url);
      setImage({ blob, url: URL.createObjectURL(blob) });
    } catch (err) { console.error(err); e.target.value = ''; setImage(null); toast(t('photoError'), true); }
  };
  const save = async () => {
    if (!image) return;
    await addPhoto(image.blob, { kind: f.kind, author: f.author.trim(), caption: f.caption.trim(), day: f.day });
    onClose();
    toast(t('saved'));
  };
  return html`<${Modal} title=${t('addPhoto')} onClose=${onClose}><${Form} onSave=${save}>
    <${Segmented} label=${t('photo')} value=${f.kind} onChange=${(kind) => set({ kind })} options=${[['drawing', t('drawing')], ['gift', t('gift')]]} />
    <${Field} label=${t('photo')}><input type="file" accept="image/*" required onChange=${choose} /><//>
    ${image && html`<img class="preview" src=${image.url} alt="" />`}
    <${Field} label=${t('caption')}><input maxlength="300" dir="auto" value=${f.caption} onInput=${on('caption')} /><//>
    <div class="row2"><${Field} label=${t('author')}><input maxlength="80" dir="auto" value=${f.author} onInput=${on('author')} /><//>
      <${Field} label=${t('date')}><input type="date" required value=${f.day} onInput=${on('day')} /><//></div>
  <//><//>`;
}

export function PhotoEdit({ photo, onClose }) {
  const [f, , on] = useForm(pick(photo, ['author', 'caption', 'day']));
  return html`<${Modal} title=${t(photo.kind)} onClose=${onClose}>
    <img class="preview" src=${S.urls[photo.path]} alt=${photo.caption} />
    <${Form} onSave=${saver('photos', photo, onClose, () => ({ author: f.author.trim(), caption: f.caption.trim(), day: f.day }))} onDelete=${deleter(() => deletePhoto(photo), onClose)}>
      <${Field} label=${t('caption')}><input maxlength="300" dir="auto" value=${f.caption} onInput=${on('caption')} /><//>
      <div class="row2"><${Field} label=${t('author')}><input maxlength="80" dir="auto" value=${f.author} onInput=${on('author')} /><//>
        <${Field} label=${t('date')}><input type="date" required value=${f.day} onInput=${on('day')} /><//></div>
    <//><//>`;
}

export function BirthdayForm({ item, onClose }) {
  const [f, , on] = useForm(item ? pick(item, ['name', 'day', 'month', 'year', 'remind_days', 'note']) : { name: '', day: 1, month: 1, year: '', remind_days: 7, note: '' });
  const max = daysInMonth(2024, Number(f.month)); // année bissextile : le 29 février est permis
  const toRow = () => ({ name: f.name.trim(), day: Math.min(Number(f.day), max), month: Number(f.month), year: Number(f.year) || null, remind_days: Number(f.remind_days), note: f.note.trim() });
  return html`<${Modal} title=${t(item ? 'editBirthday' : 'addBirthday')} onClose=${onClose}>
    <${Form} onSave=${saver('birthdays', item, onClose, toRow)} onDelete=${item && deleter(() => remove('birthdays', item.id), onClose)}>
      <${Field} label=${t('name')}><input required maxlength="80" pattern=".*\\S.*" dir="auto" autofocus value=${f.name} onInput=${on('name')} /><//>
      <div class="row2"><${Field} label=${t('day')}><select value=${String(Math.min(f.day, max))} onChange=${on('day')}>${Array.from({ length: max }, (_, i) => html`<option value=${String(i + 1)}>${i + 1}</option>`)}</select><//>
        <${Field} label=${t('month')}><select value=${String(f.month)} onChange=${on('month')}>${Array.from({ length: 12 }, (_, i) => html`<option value=${String(i + 1)}>${fmtDate(`2024-${String(i + 1).padStart(2, '0')}-01`, 'month')}</option>`)}</select><//></div>
      <div class="row2"><${Field} label=${t('birthYear')}><input type="number" inputmode="numeric" min="1900" max=${today().slice(0, 4)} value=${f.year} onInput=${on('year')} /><//>
        <${Field} label=${t('remindBefore')}><select value=${String(f.remind_days)} onChange=${on('remind_days')}>${[0, 1, 3, 7, 14, 30].map((n) => html`<option value=${String(n)}>${n === 0 ? t('remindDay0') : n === 1 ? t('dayBefore') : t('nDays', { n })}</option>`)}</select><//></div>
      <${Field} label=${t('noteGift')}><input maxlength="500" dir="auto" value=${f.note} onInput=${on('note')} /><//>
    <//><//>`;
}

export function BudgetForm({ onClose, save }) {
  const [f, , on] = useForm({ budget: S.profile.monthly_budget ?? '' });
  const submit = async () => { await save(f.budget === '' ? null : Number(f.budget)); onClose(); toast(t('saved')); };
  return html`<${Modal} title=${t('budget')} onClose=${onClose}><${Form} onSave=${submit}>
    <${Field} label=${`${t('amount')} (${S.profile.currency})`} hint=${t('budgetHint')}><input type="number" inputmode="decimal" min="0" max="9999999999" step="0.01" autofocus value=${f.budget} onInput=${on('budget')} /><//><//><//>`;
}
