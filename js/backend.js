// Deux sources de données avec les mêmes fonctions : Supabase, ou des exemples locaux (?demo).
import { SUPABASE_KEY, SUPABASE_URL } from './config.js';
import { demoData } from './demo.js';

export const TABLES = ['projects', 'tasks', 'completions', 'birthdays', 'words', 'photos', 'transactions', 'decks', 'cards'];
// Tables ajoutées par 03-flashcards-messages.sql : l'app marche encore si ce script n'est pas lancé.
const ADDED = ['decks', 'cards'];
const BUCKETS = { photo: 'dr-photos', audio: 'dr-audio' };
const PAGE = 1000; // Supabase renvoie au plus 1000 lignes par requête
const URL_LIFE = 24 * 3600;

const unwrap = ({ data, error }) => { if (error) throw error; return data; };

function supabaseBackend() {
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    // Clé de session propre à cette app : les autres apps du même site gardent la leur.
    auth: { storageKey: 'dr-auth', flowType: 'pkce' },
  });
  const from = (table) => sb.from('dr_' + table);
  const home = () => location.origin + location.pathname;

  async function all(table) {
    const rows = [];
    for (let i = 0; ; i += PAGE) {
      const page = unwrap(await from(table).select('*').order('created_at').order('id').range(i, i + PAGE - 1));
      rows.push(...page);
      if (page.length < PAGE) return rows;
    }
  }

  return {
    demo: false,
    onAuth: (fn) => sb.auth.onAuthStateChange((event, session) => setTimeout(() => fn(event, session), 0)),
    signIn: async (email, password) => unwrap(await sb.auth.signInWithPassword({ email, password })),
    signUp: async (email, password, name) => unwrap(await sb.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: home() } })),
    google: async () => unwrap(await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: home() } })),
    googleEnabled: async () => {
      const res = await fetch(SUPABASE_URL + '/auth/v1/settings', { headers: { apikey: SUPABASE_KEY } });
      return Boolean((await res.json()).external?.google);
    },
    resetPassword: async (email) => unwrap(await sb.auth.resetPasswordForEmail(email, { redirectTo: home() })),
    setPassword: async (password) => unwrap(await sb.auth.updateUser({ password })),
    // 'local' : les autres apps où la personne est connectée ne sont pas déconnectées.
    signOut: async () => { const { error } = await sb.auth.signOut({ scope: 'local' }); if (error) throw error; },

    async load() {
      let outdated = false;
      const list = (table) => all(table).catch((e) => {
        if (!ADDED.includes(table) || e.code !== 'PGRST205') throw e;
        outdated = true;
        return [];
      });
      const [profile, ...lists] = await Promise.all([from('profiles').select('*').maybeSingle().then(unwrap), ...TABLES.map(list)]);
      return { profile, outdated, ...Object.fromEntries(TABLES.map((name, i) => [name, lists[i]])) };
    },
    insert: async (table, row) => unwrap(await from(table).insert(row).select().single()),
    insertMany: async (table, rows) => unwrap(await from(table).insert(rows).select()),
    update: async (table, id, patch) => unwrap(await from(table).update(patch).eq('id', id).select().single()),
    remove: async (table, id) => unwrap(await from(table).delete().eq('id', id)),
    saveProfile: async (row) => unwrap(await from('profiles').upsert(row).select().single()),

    // kind : 'photo' ou 'audio'
    async upload(kind, blob, userId) {
      const path = `${userId}/${crypto.randomUUID()}.${blob.type.split('/')[1].replace('jpeg', 'jpg')}`;
      unwrap(await sb.storage.from(BUCKETS[kind]).upload(path, blob, { contentType: blob.type }));
      return path;
    },
    removeFiles: async (kind, paths) => unwrap(await sb.storage.from(BUCKETS[kind]).remove(paths)),
    async fileUrls(kind, paths) {
      if (!paths.length) return {};
      const list = unwrap(await sb.storage.from(BUCKETS[kind]).createSignedUrls(paths, URL_LIFE));
      return Object.fromEntries(list.filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl]));
    },

    async pushKey() {
      const res = await fetch(SUPABASE_URL + '/functions/v1/dr-push');
      if (!res.ok) throw new Error('push ' + res.status);
      return (await res.json()).key;
    },
    savePush: async (row) => unwrap(await from('push_subscriptions').upsert(row, { onConflict: 'user_id,endpoint' })),
    removePush: async (endpoint) => unwrap(await from('push_subscriptions').delete().eq('endpoint', endpoint)),
  };
}

function demoBackend() {
  const KEY = 'dr-demo-3';
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch { /* stockage indisponible : on garde tout en mémoire */ }
  data ||= demoData();
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* idem */ } };
  const now = () => new Date().toISOString();
  return {
    demo: true,
    onAuth: (fn) => { setTimeout(() => fn('INITIAL_SESSION', { user: { id: 'demo', email: 'demo' } }), 0); },
    signOut: async () => {},
    load: async () => structuredClone(data),
    async insert(table, row) { const saved = { id: crypto.randomUUID(), created_at: now(), ...(table === 'cards' && { audio_path: null }), ...row }; data[table].push(saved); keep(); return { ...saved }; },
    async insertMany(table, rows) { return Promise.all(rows.map((r) => this.insert(table, r))); },
    async update(table, id, patch) { const row = data[table].find((r) => r.id === id); Object.assign(row, patch); keep(); return { ...row }; },
    async remove(table, id) { data[table] = data[table].filter((r) => r.id !== id); if (table === 'decks') data.cards = data.cards.filter((c) => c.deck_id !== id); keep(); },
    async saveProfile(row) { data.profile = { ...data.profile, ...row }; keep(); return { ...data.profile }; },
    upload: (kind, blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); }),
    removeFiles: async () => {},
    fileUrls: async (kind, paths) => Object.fromEntries(paths.map((p) => [p, p])),
    pushKey: async () => { throw new Error('demo'); },
    savePush: async () => {},
    removePush: async () => {},
  };
}

export const isDemo = new URLSearchParams(location.search).has('demo') || window.DR_DEMO === true;
export const backend = isDemo ? demoBackend() : supabaseBackend();
