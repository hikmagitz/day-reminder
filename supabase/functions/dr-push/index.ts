// @ts-nocheck
// FICHIER GÉNÉRÉ par tools/build-push.mjs : ne pas modifier ici.
// Fonction Supabase "dr-push" : envoie les rappels de Day Reminder.
//   GET  : donne la clé publique dont le navigateur a besoin pour s'abonner.
//   POST : appelé chaque minute par le minuteur de la base (02-notifications.sql).
import { createClient } from 'npm:@supabase/supabase-js@2';

const env = (name: string) => Deno.env.get(name) ?? '';
const serviceKey = () => {
  try { return JSON.parse(env('SUPABASE_SECRET_KEYS')).default ?? env('SUPABASE_SERVICE_ROLE_KEY'); } catch { return env('SUPABASE_SERVICE_ROLE_KEY'); }
};
const db = createClient(env('SUPABASE_URL'), serviceKey(), { auth: { persistSession: false } });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// On n'écrit qu'aux services de notification des navigateurs, jamais à une adresse quelconque.
const PUSH_HOSTS = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];
function isPushService(endpoint: string) {
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && !u.port && PUSH_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith('.' + h));
  } catch { return false; }
}

async function config() {
  const { data, error } = await db.from('dr_push_config').select('*').single();
  if (error) throw error;
  if (data.vapid_private) return data;
  const keys = await newVapidKeys();
  // Le filtre "is null" garantit une seule paire de clés si deux appels arrivent ensemble.
  await db.from('dr_push_config').update(keys).eq('id', true).is('vapid_private', null);
  const again = await db.from('dr_push_config').select('*').single();
  if (again.error) throw again.error;
  return again.data;
}

// deno-lint-ignore no-explicit-any
async function rows(table: string, users: string[], filter = (q: any) => q) {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await filter(db.from(table).select('*').in('user_id', users)).order(table === 'dr_profiles' ? 'user_id' : 'id').range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

async function sendDue(cfg: any) {
  const { data: subs, error } = await db.from('dr_push_subscriptions').select('*');
  if (error) throw error;
  const users = [...new Set(subs.map((s: any) => s.user_id as string))];
  if (!users.length) return { sent: 0 };
  const now = new Date();
  const since = addDays(now.toISOString().slice(0, 10), -2);
  const [profiles, tasks, completions, birthdays, words] = await Promise.all([
    rows('dr_profiles', users), rows('dr_tasks', users),
    rows('dr_completions', users, (q) => q.gte('day', since)),
    rows('dr_birthdays', users), rows('dr_words', users),
  ]);
  let sent = 0;
  for (const profile of profiles) {
    const mine = (r: any) => r.user_id === profile.user_id;
    const byDate = (a: any, b: any) => a.created_at.localeCompare(b.created_at);
    let due: any[] = [];
    try {
      due = dueReminders({
        profile, tasks: tasks.filter(mine), completions: completions.filter(mine),
        birthdays: birthdays.filter(mine), words: words.filter(mine).sort(byDate),
      }, now);
    } catch (e) { console.error('reminders', e); }
    for (const r of due) {
      const { data: fresh, error: logError } = await db.from('dr_push_log')
        .upsert({ user_id: profile.user_id, key: r.key }, { onConflict: 'user_id,key', ignoreDuplicates: true }).select();
      if (logError) { console.error('log', logError.message); continue; }
      if (!fresh.length) continue;
      for (const sub of subs.filter(mine)) {
        if (!isPushService(sub.endpoint)) continue;
        try {
          const res = await sendPush(sub, JSON.stringify({ title: r.title, body: r.body, tag: r.key, url: r.url }), cfg);
          if (res.ok) sent++;
          else if (res.status === 404 || res.status === 410) await db.from('dr_push_subscriptions').delete().eq('id', sub.id);
          else console.error('push', res.status);
        } catch (e) { console.error('push', e); }
      }
    }
  }
  return { sent };
}


// Web Push (RFC 8291 + VAPID RFC 8292) avec la cryptographie du navigateur, sans dépendance.
const enc = new TextEncoder();
const concat = (...a) => { const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of a) { out.set(x, o); o += x.length; } return out; };
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function newVapidKeys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return {
    vapid_public: b64(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))),
    vapid_private: await crypto.subtle.exportKey('jwk', pair.privateKey),
  };
}

async function hkdf(salt, ikm, info, length) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

async function encryptPayload(sub, text) {
  const theirKey = unb64(sub.p256dh);
  const mine = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const myKey = new Uint8Array(await crypto.subtle.exportKey('raw', mine.publicKey));
  const theirs = await crypto.subtle.importKey('raw', theirKey, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirs }, mine.privateKey, 256));
  const ikm = await hkdf(unb64(sub.auth), shared, concat(enc.encode('WebPush: info\0'), theirKey, myKey), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(enc.encode(text), new Uint8Array([2]))));
  return concat(salt, new Uint8Array([0, 0, 16, 0, myKey.length]), myKey, sealed);
}

async function vapidHeader(endpoint, cfg) {
  const part = (o) => b64(enc.encode(JSON.stringify(o)));
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://fcleluicsvlphoiommfw.supabase.co' };
  const unsigned = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part(claims);
  const key = await crypto.subtle.importKey('jwk', cfg.vapid_private, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(unsigned)));
  return `vapid t=${unsigned}.${b64(sig)}, k=${cfg.vapid_public}`;
}

async function sendPush(sub, text, cfg) {
  return fetch(sub.endpoint, {
    method: 'POST',
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
    headers: { Authorization: await vapidHeader(sub.endpoint, cfg), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '3600', Urgency: 'high' },
    // Les services limitent un message à 4 Ko.
    body: await encryptPayload(sub, text),
  });
}

// Règles de l'app, sans écran ni réseau : dates, répétitions, points, bilans.
// Un jour est toujours une chaîne 'AAAA-MM-JJ' dans le fuseau de la personne.

const DAY_MS = 86400000;
const pad = (n) => String(n).padStart(2, '0');
const dayNum = (day) => Math.round(Date.parse(day + 'T00:00:00Z') / DAY_MS);
const numDay = (n) => new Date(n * DAY_MS).toISOString().slice(0, 10);
const addDays = (day, n) => numDay(dayNum(day) + n);
const weekday = (day) => new Date(day + 'T00:00:00Z').getUTCDay(); // 0 = dimanche
const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const parts = (day) => day.split('-').map(Number);

// Jour et minute actuels dans un fuseau donné.
function localNow(now = new Date(), timeZone) {
  const p = {};
  const opts = { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' };
  for (const { type, value } of new Intl.DateTimeFormat('en-US', opts).formatToParts(now)) p[type] = value;
  return { day: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}

const timeToMin = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

function occurs(task, day) {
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
const tasksOn = (tasks, day) => tasks.filter((t) => occurs(t, day)).sort(byTime);

const STREAK_LENGTH = 10;
const STREAK_BONUS = 5;

// +5 points à chaque tranche de 10 jours d'affilée avec au moins une tâche faite.
function score(completions, today) {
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

function period(kind, day) {
  const [y, m] = parts(day);
  if (kind === 'week') {
    const start = addDays(day, -((weekday(day) + 6) % 7)); // lundi
    return { kind, start, end: addDays(start, 6) };
  }
  if (kind === 'month') return { kind, start: ymd(y, m, 1), end: ymd(y, m, daysInMonth(y, m)) };
  return { kind, start: ymd(y, 1, 1), end: ymd(y, 12, 31) };
}
const shiftPeriod = (p, n) => period(p.kind, n < 0 ? addDays(p.start, -1) : addDays(p.end, 1));

function daysOf(p) {
  const out = [];
  for (let n = dayNum(p.start); n <= dayNum(p.end); n++) out.push(numDay(n));
  return out;
}

function report({ tasks, completions, transactions }, p, today) {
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

function byCategory(transactions) {
  const map = new Map();
  for (const x of transactions) if (x.kind === 'expense') map.set(x.category, (map.get(x.category) || 0) + Number(x.amount));
  return [...map].map(([id, value]) => ({ id, value })).sort((a, b) => b.value - a.value);
}

function nextBirthday(b, today) {
  const [y] = parts(today);
  const on = (year) => ymd(year, b.month, Math.min(b.day, daysInMonth(year, b.month)));
  const date = on(y) >= today ? on(y) : on(y + 1);
  return { date, inDays: dayNum(date) - dayNum(today), age: b.year ? parts(date)[0] - b.year : null };
}

const DAY_MIN = 1440;
// Messages à afficher un jour donné, à une minute donnée. Une plage peut passer minuit (22:00 à 06:00).
function activeMessages(messages, day, min) {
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
const CARD_DELAYS = [0, 1, 3, 7, 14, 30, 60];
const isDue = (card, today) => card.due_day <= today;
function gradeCard(card, known, today) {
  const level = known ? Math.min(card.level + 1, CARD_DELAYS.length - 1) : 0;
  return { level, due_day: addDays(today, CARD_DELAYS[level]) };
}

// Un élément différent chaque jour, le même toute la journée.
const pickForDay = (list, day) => (list.length ? list[dayNum(day) % list.length] : null);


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
function dueReminders({ profile, tasks, completions, birthdays, words }, now = new Date()) {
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  try {
    const cfg = await config();
    if (req.method === 'GET') return json({ key: cfg.vapid_public });
    if (req.method !== 'POST' || req.headers.get('x-dr-secret') !== cfg.cron_secret) return json({ error: 'forbidden' }, 403);
    return json(await sendDue(cfg));
  } catch (e) {
    console.error(e);
    return json({ error: 'unavailable' }, 500);
  }
});
