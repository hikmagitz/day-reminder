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
