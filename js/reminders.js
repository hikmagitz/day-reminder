import { activeMessages, addDays, dayNum, localNow, nextBirthday, tasksOn, timeToMin } from './logic.js';

const TEXT = {
  fr: {
    at: (time) => `À ${time}`, today: "Aujourd'hui", tasks: (n) => `Au programme : ${n}`,
    birthday: (n) => `Anniversaire : ${n}`, bdToday: "C'est aujourd'hui !", recapM: 'Ton bilan du mois est prêt', recapY: "Ton bilan de l'année est prêt",
    open: "Ouvre l'app pour voir tes progrès.",
  },
  en: {
    at: (time) => `At ${time}`, today: 'Today', tasks: (n) => `On your list: ${n}`,
    birthday: (n) => `Birthday: ${n}`, bdToday: "It's today!", recapM: 'Your monthly recap is ready', recapY: 'Your yearly recap is ready',
    open: 'Open the app to see your progress.',
  },
  ar: {
    at: (time) => `على الساعة ${time}`, today: 'اليوم', tasks: (n) => `مهام اليوم: ${n}`,
    birthday: (n) => `عيد ميلاد: ${n}`, bdToday: 'إنه اليوم!', recapM: 'ملخص الشهر جاهز', recapY: 'ملخص السنة جاهز',
    open: 'افتح التطبيق لترى تقدّمك.',
  },
};

const GRACE_MIN = 10; // un rappel reste envoyable 10 minutes si le minuteur a pris du retard
const DEFAULT_MORNING = '08:00';

// Rappels à envoyer maintenant. `key` identifie chaque rappel pour ne l'envoyer qu'une fois.
export function dueReminders({ profile, tasks, completions, birthdays, words }, now = new Date()) {
  const { day: today, min } = localNow(now, profile.timezone);
  const text = TEXT[profile.lang] || TEXT.fr;
  const clock = dayNum(today) * 1440 + min;
  const isDue = (day, minute) => {
    const late = clock - (dayNum(day) * 1440 + minute);
    return late >= 0 && late < GRACE_MIN;
  };
  const done = new Set(completions.map((c) => c.task_id + c.day));
  const out = [];

  for (const day of [today, addDays(today, 1)]) {
    for (const t of tasksOn(tasks, day)) {
      if (!t.at_time || t.remind_min == null || done.has(t.id + day)) continue;
      if (!isDue(day, timeToMin(t.at_time) - t.remind_min)) continue;
      const time = t.at_time.slice(0, 5);
      out.push({ key: `task:${t.id}:${day}:${time}:${t.remind_min}`, title: t.title, body: text.at(time), url: '#/' });
    }
  }

  const morning = timeToMin(profile.morning_time || DEFAULT_MORNING);
  if (!isDue(today, morning)) return out;

  if (profile.morning_time) {
    const todo = tasksOn(tasks, today).filter((t) => !done.has(t.id + today));
    const lines = activeMessages(words, today, min).slice(0, 2).map((m) => (m.author ? `${m.author} : ${m.body}` : m.body));
    if (todo.length) lines.push(todo.slice(0, 4).map((t) => t.title).join(', ') + (todo.length > 4 ? '…' : ''));
    if (lines.length) out.push({ key: `morning:${today}`, title: todo.length ? text.tasks(todo.length) : text.today, body: lines.join('\n'), url: '#/' });
  }
  for (const b of birthdays) {
    const next = nextBirthday(b, today);
    if (next.inDays !== 0 && next.inDays !== b.remind_days) continue;
    const body = next.inDays === 0 ? text.bdToday
      : new Intl.RelativeTimeFormat(profile.lang === 'ar' ? 'ar-u-nu-latn' : profile.lang, { numeric: 'auto' }).format(next.inDays, 'day');
    out.push({ key: `birthday:${b.id}:${today}`, title: text.birthday(b.name), body, url: '#/birthdays' });
  }
  if (today.endsWith('-01')) {
    const yearly = today.endsWith('-01-01');
    const day = addDays(today, -1);
    out.push({ key: `recap:${today}`, title: yearly ? text.recapY : text.recapM, body: text.open, url: `#/reports/${yearly ? 'year' : 'month'}/${day}` });
  }
  return out;
}
