// Règles de l'app, sans écran ni réseau : dates, répétitions, points, bilans.
// Un jour est toujours une chaîne 'AAAA-MM-JJ' dans le fuseau de la personne.

const DAY_MS = 86400000;
export const pad = (n) => String(n).padStart(2, '0');
export const dayNum = (day) => Math.round(Date.parse(day + 'T00:00:00Z') / DAY_MS);
export const numDay = (n) => new Date(n * DAY_MS).toISOString().slice(0, 10);
export const addDays = (day, n) => numDay(dayNum(day) + n);
export const weekday = (day) => new Date(day + 'T00:00:00Z').getUTCDay(); // 0 = dimanche
export const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const parts = (day) => day.split('-').map(Number);

// Jour et minute actuels dans un fuseau donné.
export function localNow(now = new Date(), timeZone) {
  const p = {};
  const opts = { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' };
  for (const { type, value } of new Intl.DateTimeFormat('en-US', opts).formatToParts(now)) p[type] = value;
  return { day: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}

export const timeToMin = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

export function occurs(task, day) {
  if (day < task.start_day) return false;
  if (task.end_day && day > task.end_day) return false;
  if (task.archived_on && day >= task.archived_on) return false;
  if (task.repeat === 'daily') return true;
  if (task.repeat === 'weekly') return (task.weekdays || []).includes(weekday(day));
  if (task.repeat === 'monthly') {
    const [y, m, d] = parts(day);
    return d === Math.min(parts(task.start_day)[2], daysInMonth(y, m));
  }
  return day === task.start_day;
}

const byTime = (a, b) => (a.at_time || '99').localeCompare(b.at_time || '99') || a.created_at?.localeCompare(b.created_at) || 0;
export const tasksOn = (tasks, day) => tasks.filter((t) => occurs(t, day)).sort(byTime);

export const STREAK_LENGTH = 10;
export const STREAK_BONUS = 5;

// +5 points à chaque tranche de 10 jours d'affilée avec au moins une tâche faite.
export function score(completions, today) {
  const nums = [...new Set(completions.map((c) => c.day))].map(dayNum).sort((a, b) => a - b);
  const base = completions.reduce((sum, c) => sum + c.points, 0);
  const bonusDays = [];
  let run = 0, best = 0;
  nums.forEach((n, i) => {
    run = i && n === nums[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    if (run % STREAK_LENGTH === 0) bonusDays.push(numDay(n));
  });
  const last = nums[nums.length - 1];
  const streak = nums.length && dayNum(today) - last <= 1 ? run : 0;
  const bonus = bonusDays.length * STREAK_BONUS;
  return { base, bonus, total: base + bonus, streak, best, bonusDays, doneToday: last === dayNum(today) };
}

export function period(kind, day) {
  const [y, m] = parts(day);
  if (kind === 'week') {
    const start = addDays(day, -((weekday(day) + 6) % 7)); // lundi
    return { kind, start, end: addDays(start, 6) };
  }
  if (kind === 'month') return { kind, start: ymd(y, m, 1), end: ymd(y, m, daysInMonth(y, m)) };
  return { kind, start: ymd(y, 1, 1), end: ymd(y, 12, 31) };
}
export const shiftPeriod = (p, n) => period(p.kind, n < 0 ? addDays(p.start, -1) : addDays(p.end, 1));

export function daysOf(p) {
  const out = [];
  for (let n = dayNum(p.start); n <= dayNum(p.end); n++) out.push(numDay(n));
  return out;
}

export function report({ tasks, completions, transactions }, p, today) {
  const inside = (row) => row.day >= p.start && row.day <= p.end;
  const done = completions.filter(inside);
  const doneKeys = new Set(done.map((c) => c.task_id + c.day));
  const taskById = new Map(tasks.map((t) => [t.id, t]));

  // Prévu = ce qui était au planning jusqu'à aujourd'hui, plus tout ce qui a été fait.
  let missed = 0;
  for (const day of daysOf(p)) {
    if (day > today) break;
    for (const t of tasks) if (occurs(t, day) && !doneKeys.has(t.id + day)) missed++;
  }
  const planned = done.length + missed;

  const bucketOf = p.kind === 'year' ? (day) => day.slice(0, 7) : (day) => day;
  const keys = p.kind === 'year'
    ? Array.from({ length: 12 }, (_, i) => `${p.start.slice(0, 4)}-${pad(i + 1)}`)
    : daysOf(p);
  const counts = new Map(keys.map((k) => [k, 0]));
  const byProject = new Map();
  for (const c of done) {
    counts.set(bucketOf(c.day), counts.get(bucketOf(c.day)) + 1);
    const pid = taskById.get(c.task_id)?.project_id || null;
    byProject.set(pid, (byProject.get(pid) || 0) + 1);
  }

  const full = score(completions, today);
  const money = transactions.filter(inside);
  const sum = (kind) => money.filter((x) => x.kind === kind).reduce((s, x) => s + Number(x.amount), 0);
  return {
    done: done.length,
    planned,
    rate: planned ? done.length / planned : null,
    points: done.reduce((s, c) => s + c.points, 0)
      + full.bonusDays.filter((d) => d >= p.start && d <= p.end).length * STREAK_BONUS,
    activeDays: new Set(done.map((c) => c.day)).size,
    bestStreak: score(done, today).best,
    series: keys.map((key) => ({ key, value: counts.get(key) })),
    byProject: [...byProject].map(([id, value]) => ({ id, value })).sort((a, b) => b.value - a.value),
    spent: sum('expense'),
    earned: sum('income'),
    byCategory: byCategory(money),
  };
}

export function byCategory(transactions) {
  const map = new Map();
  for (const x of transactions) if (x.kind === 'expense') map.set(x.category, (map.get(x.category) || 0) + Number(x.amount));
  return [...map].map(([id, value]) => ({ id, value })).sort((a, b) => b.value - a.value);
}

export function nextBirthday(b, today) {
  const [y] = parts(today);
  const on = (year) => ymd(year, b.month, Math.min(b.day, daysInMonth(year, b.month)));
  const date = on(y) >= today ? on(y) : on(y + 1);
  return { date, inDays: dayNum(date) - dayNum(today), age: b.year ? parts(date)[0] - b.year : null };
}

const DAY_MIN = 1440;
// Messages à afficher un jour donné, à une minute donnée. Une plage peut passer minuit (22:00 à 06:00).
export function activeMessages(messages, day, min) {
  return messages.filter((raw) => {
    const m = { repeat: 'daily', ...raw }; // messages enregistrés avant l'ajout des récurrences
    const from = m.from_time ? timeToMin(m.from_time) : 0;
    const to = m.to_time ? timeToMin(m.to_time) : DAY_MIN;
    if (from === to) return occurs(m, day);
    if (from < to) return occurs(m, day) && min >= from && min < to;
    return (occurs(m, day) && min >= from) || (occurs(m, addDays(day, -1)) && min < to);
  });
}

// Flashcards : plus une carte est sue, plus elle revient tard (en jours, selon le niveau).
export const CARD_DELAYS = [0, 1, 3, 7, 14, 30, 60];
export const isDue = (card, today) => card.due_day <= today;
export function gradeCard(card, known, today) {
  const level = known ? Math.min(card.level + 1, CARD_DELAYS.length - 1) : 0;
  return { level, due_day: addDays(today, CARD_DELAYS[level]) };
}

// Un élément différent chaque jour, le même toute la journée.
export const pickForDay = (list, day) => (list.length ? list[dayNum(day) % list.length] : null);
