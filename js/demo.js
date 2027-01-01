// Exemples affichés avec ?demo. Rien ici n'est envoyé à la base.
import { addDays, localNow, parts } from './logic.js';

const drawing = (inner, bg) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="800" height="600"><rect width="400" height="300" fill="${bg}"/><g fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`);
const HOUSE = drawing('<path stroke="#f2a600" d="M330 62a26 26 0 1 1-52-3 26 26 0 1 1 52 3M304 14v-8M262 40l-9-7M346 38l9-8M352 74l12 3M256 80l-11 6M304 104v10"/><path stroke="#ec4647" d="M78 150 152 82l76 66z"/><path stroke="#257de0" d="M92 152v92l122-2v-92M140 242v-46l32-1v46M108 172h22v20h-21zM184 170h20v21h-21z"/><path stroke="#008a17" d="M14 250c40-8 90-4 140-6s170-4 234 2M262 246v-54M290 246v-40M350 244v-60"/><path stroke="#ee7fac" d="M262 192c-22-8-12-30 0-22 12-8 22 14 0 22M290 206c-20-6-12-28 0-20 12-8 20 14 0 20M350 184c-22-8-12-30 0-22 12-8 22 14 0 22"/>', '#fffdf7');
const FAMILY = drawing('<path stroke="#6a4ce2" d="M112 92a24 24 0 1 1-48 0 24 24 0 1 1 48 0M88 118v76l-22 46M88 194l20 46M88 142l-34 22M88 142l50 16"/><path stroke="#f47230" d="M214 80a28 28 0 1 1-56 0 28 28 0 1 1 56 0M186 110v84l-24 48M186 194l24 48M186 140l-48 18M186 140l52 18"/><path stroke="#00b894" d="M306 104a22 22 0 1 1-44 0 22 22 0 1 1 44 0M284 128l-28 62h56zM272 190v50M298 190v50M284 148l-46 10M284 148l38 20"/><path stroke="#ec4647" d="M350 60c-14-22-38-2 0 26 38-28 14-48 0-26M34 50c-10-16-28-2 0 20 28-22 10-36 0-20"/><path stroke="#191919" d="M80 88v2M96 88v2M80 100q8 8 16 0M176 76v2M196 76v2M176 90q10 10 20 0M276 100v2M292 100v2M276 110q8 7 16 0"/>', '#f3f8ff');

export function demoData() {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { day: today } = localNow(new Date(), timezone);
  const nav = navigator.language.slice(0, 2);
  let n = 0;
  const row = (o) => ({ id: 'demo-' + ++n, created_at: new Date(Date.now() - 1e9 + n * 1000).toISOString(), ...o });
  const start = addDays(today, -330);

  const projects = [row({ name: 'Sport', color: 2, archived: false }), row({ name: 'Anglais', color: 1, archived: false }), row({ name: 'Mémoire', color: 7, archived: false })];
  const task = (o) => row({ project_id: null, notes: '', start_day: start, end_day: null, at_time: null, duration_min: null, repeat: 'daily', weekdays: [], remind_min: null, points: 1, archived_on: null, ...o });
  const tasks = [
    task({ title: 'Courir 20 minutes', project_id: projects[0].id, at_time: '07:30', duration_min: 20, remind_min: 10, repeat: 'weekly', weekdays: [1, 3, 5, 6], points: 2 }),
    task({ title: 'Dix mots d’anglais', project_id: projects[1].id, at_time: '12:30', duration_min: 15 }),
    task({ title: 'Écrire une page', project_id: projects[2].id, at_time: '18:00', duration_min: 60, remind_min: 30, points: 3, repeat: 'weekly', weekdays: [1, 2, 3, 4, 5, 6] }),
    task({ title: 'Appeler la famille', repeat: 'weekly', weekdays: [0, 5], at_time: '20:00' }),
    task({ title: 'Ranger le bureau', start_day: today, repeat: 'none' }),
  ];
  const completions = [];
  // Suite pseudo-aléatoire fixe, pour avoir toujours les mêmes exemples.
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 330; i >= 1; i--) {
    const day = addDays(today, -i);
    const wd = new Date(day + 'T00:00:00Z').getUTCDay();
    const mood = i < 9 ? 1 : 0.35 + 0.45 * Math.abs(Math.sin(i / 23));
    for (const t of tasks.slice(0, 3)) {
      const on = t.repeat === 'daily' || t.weekdays.includes(wd);
      if (i === 9 || !on || rand() > mood) continue;
      completions.push(row({ task_id: t.id, day, points: t.points }));
    }
  }
  const decks = [row({ name: 'Anglais', color: 1 })];
  const cards = [['le matin', 'the morning'], ['apprendre', 'to learn'], ['une habitude', 'a habit'], ['demain', 'tomorrow']].map(([front, back], i) => row({ deck_id: decks[0].id, front, back, audio_path: null, level: i ? 0 : 2, due_day: i ? today : addDays(today, 3) }));
  const soon = addDays(today, 6), later = addDays(today, 24);
  const birthday = (name, date, year, note) => row({ name, month: parts(date)[1], day: parts(date)[2], year, remind_days: 7, note });
  const tx = (kind, amount, category, note, ago) => row({ kind, amount, category, note, day: addDays(today, -ago) });
  return {
    profile: { user_id: 'demo', name: '', lang: ['fr', 'en', 'ar'].includes(nav) ? nav : 'fr', theme: 'auto', currency: 'EUR', timezone, morning_time: '08:00', monthly_budget: 600 },
    projects, tasks, completions,
    birthdays: [birthday('Exemple : Maman', soon, null, 'Fleurs'), birthday('Exemple : Ami', later, parts(later)[0] - 25, '')],
    words: [row({ author: '', body: 'Exemple : boire un verre d’eau et ranger le bureau.', repeat: 'daily', weekdays: [], start_day: start, end_day: null, from_time: null, to_time: null }),
      row({ author: '', body: 'Exemple : préparer le sac pour demain.', repeat: 'weekly', weekdays: [0, 1, 2, 3, 4], start_day: start, end_day: null, from_time: '18:00', to_time: null })],
    decks, cards,
    photos: [row({ path: FAMILY, kind: 'drawing', author: 'Exemple', caption: 'Nous trois', day: addDays(today, -12) }), row({ path: HOUSE, kind: 'drawing', author: 'Exemple', caption: 'Ta future maison', day: addDays(today, -3) })],
    transactions: [tx('income', 900, 'salary', '', 0), tx('expense', 42.3, 'food', 'Marché', 0), tx('expense', 19, 'transport', '', 0), tx('expense', 12.5, 'fun', 'Cinéma', 0),
      ...[35, 42, 50, 64, 80, 95, 130].map((ago, i) => tx('expense', 30 + i * 11, ['food', 'home', 'study', 'food', 'clothes', 'food', 'gifts'][i], '', ago))],
  };
}
