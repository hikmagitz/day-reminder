import { useEffect, useState } from '../vendor/preact-htm.js';
import { backend, isDemo } from './backend.js';
import { addDays, localNow } from './logic.js';
import { LANGS, setLang, t } from './i18n.js';

export const S = {
  phase: 'boot', // boot, signedOut, recovery, loading, setup, error, ready
  user: null, profile: null, urls: {}, toast: null,
  projects: [], tasks: [], completions: [], birthdays: [], words: [], photos: [], transactions: [], decks: [], cards: [], outdated: false,
};
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn({}));
export function useStore() {
  const [, force] = useState({});
  useEffect(() => { listeners.add(force); return () => listeners.delete(force); }, []);
  return S;
}

export const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
export const clock = () => localNow(new Date(), S.profile?.timezone);
export const today = () => clock().day;

let toastTimer;
export function toast(text, bad = false) {
  clearTimeout(toastTimer);
  S.toast = { text, bad };
  toastTimer = setTimeout(() => { S.toast = null; emit(); }, 3500);
  emit();
}
// Exécute une action et prévient la personne si elle échoue. Renvoie true si tout va bien.
export async function attempt(fn, okText) {
  try { await fn(); if (okText) toast(okText); return true; } catch (e) { console.error(e); toast(t('errGeneric'), true); return false; }
}

const LOCAL_LANG = 'dr-lang';
const remembered = () => { try { return localStorage.getItem(LOCAL_LANG); } catch { return null; } };
export function chooseLang(lang) {
  setLang(lang);
  try { localStorage.setItem(LOCAL_LANG, lang); } catch { /* sans stockage, la langue vient du profil */ }
  emit();
}
const applyTheme = (theme) => { document.documentElement.dataset.theme = theme === 'auto' ? '' : theme; };

export async function loadAll() {
  S.phase = 'loading'; emit();
  const userId = S.user.id;
  try {
    const data = await backend.load();
    if (S.user?.id !== userId || S.phase !== 'loading') return;
    if (!data.profile) {
      const meta = S.user.user_metadata || {};
      data.profile = await backend.saveProfile({
        user_id: userId, name: (meta.name || meta.full_name || '').split(' ')[0].slice(0, 80),
        lang: document.documentElement.lang, timezone: deviceZone(),
      });
    } else if (data.profile.timezone !== deviceZone()) {
      data.profile = await backend.saveProfile({ ...data.profile, timezone: deviceZone() });
    }
    Object.assign(S, data);
    chooseLang(data.profile.lang);
    applyTheme(data.profile.theme);
    S.phase = 'ready';
    await refreshUrls();
  } catch (e) {
    console.error(e);
    S.phase = e.code === 'PGRST205' || e.code === '42P01' ? 'setup' : 'error';
  }
  emit();
}

async function refreshUrls() {
  const missing = (paths) => paths.filter((p) => p && !S.urls[p]);
  const fill = async (kind, paths) => { try { Object.assign(S.urls, await backend.fileUrls(kind, missing(paths))); } catch (e) { console.error(e); } };
  await Promise.all([fill('photo', S.photos.map((p) => p.path)), fill('audio', S.cards.map((c) => c.audio_path))]);
}

function onAuth(event, session) {
  if (event === 'PASSWORD_RECOVERY') { S.user = session.user; S.phase = 'recovery'; return emit(); }
  if (!session) {
    Object.assign(S, { user: null, profile: null, urls: {}, projects: [], tasks: [], completions: [], birthdays: [], words: [], photos: [], transactions: [], decks: [], cards: [], outdated: false, phase: 'signedOut' });
    return emit();
  }
  if (S.phase === 'recovery') return;
  if (S.user?.id === session.user.id && S.phase !== 'boot') return; // simple renouvellement de session
  S.user = session.user;
  loadAll();
}

export function boot() {
  const nav = navigator.language.slice(0, 2);
  setLang(remembered() || (LANGS[nav] ? nav : 'fr'));
  backend.onAuth(onAuth);
  // L'app peut rester ouverte d'un jour à l'autre, ou changer sur un autre appareil.
  let seen = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || S.phase !== 'ready' || isDemo) return;
    if (Date.now() - seen < 60000) return;
    seen = Date.now();
    quietReload();
  });
  setInterval(emit, 60000);
}
async function quietReload() {
  const userId = S.user.id;
  try {
    const data = await backend.load();
    if (S.user?.id !== userId || !data.profile) return;
    Object.assign(S, data);
    S.urls = {}; // les adresses signées expirent
    await refreshUrls();
    emit();
  } catch (e) { console.error(e); } // hors ligne : on garde ce qui est affiché
}

export async function add(table, row) { const saved = await backend.insert(table, row); S[table] = [...S[table], saved]; emit(); return saved; }
export async function update(table, id, patch) { const saved = await backend.update(table, id, patch); S[table] = S[table].map((r) => (r.id === id ? saved : r)); emit(); }
export async function remove(table, id) { await backend.remove(table, id); S[table] = S[table].filter((r) => r.id !== id); emit(); }
export async function saveProfile(patch) {
  S.profile = await backend.saveProfile({ ...S.profile, ...patch });
  chooseLang(S.profile.lang);
  applyTheme(S.profile.theme);
  emit();
}

export const isDone = (taskId, day) => S.completions.find((c) => c.task_id === taskId && c.day === day);
const busy = new Set();
export async function toggleDone(task, day) {
  const key = task.id + day;
  if (busy.has(key)) return;
  busy.add(key);
  const before = S.completions;
  const existing = isDone(task.id, day);
  // La case change tout de suite, et revient en arrière si l'enregistrement échoue.
  S.completions = existing ? before.filter((c) => c !== existing) : [...before, { id: 'tmp-' + key, task_id: task.id, day, points: task.points }];
  emit();
  const ok = await attempt(async () => {
    if (existing) return backend.remove('completions', existing.id);
    const saved = await backend.insert('completions', { task_id: task.id, day, points: task.points });
    S.completions = S.completions.map((c) => (c.id === 'tmp-' + key ? saved : c));
  });
  if (!ok) S.completions = existing ? [...S.completions, existing] : S.completions.filter((c) => c.id !== 'tmp-' + key);
  busy.delete(key);
  emit();
}

export async function addPack(pack) {
  const deck = await add('decks', { name: pack.name, color: pack.color });
  const now = Date.now();
  try {
    const saved = await backend.insertMany('cards', pack.cards.map((c, i) => ({
      deck_id: deck.id, front: c.front, back: c.back, due_day: addDays(today(), c.wait), level: 0, created_at: new Date(now + i).toISOString(), // garde l'ordre du paquet
    })));
    S.cards = [...S.cards, ...saved];
    emit();
  } catch (e) { await remove('decks', deck.id).catch(() => {}); throw e; }
}
export async function removeDeck(deck) {
  const cards = S.cards.filter((c) => c.deck_id === deck.id);
  await remove('decks', deck.id); // la base supprime aussi ses cartes
  S.cards = S.cards.filter((c) => c.deck_id !== deck.id);
  emit();
  await dropFiles('audio', cards.map((c) => c.audio_path));
}

// Un fichier resté en trop ne gêne personne : on note l'erreur sans interrompre.
async function dropFiles(kind, paths) {
  const list = paths.filter(Boolean);
  if (list.length) await backend.removeFiles(kind, list).catch((e) => console.error(e));
}
export async function removeCard(card) {
  await remove('cards', card.id);
  await dropFiles('audio', [card.audio_path]);
}
export async function saveAudio(card, blob) {
  const path = await backend.upload('audio', blob, S.user.id);
  try { await update('cards', card.id, { audio_path: path }); } catch (e) { await dropFiles('audio', [path]); throw e; }
  await dropFiles('audio', [card.audio_path]);
  await refreshUrls();
  emit();
}
export async function clearAudio(card) {
  await update('cards', card.id, { audio_path: null });
  await dropFiles('audio', [card.audio_path]);
}

// Supprimer une tâche garde les jours déjà cochés : ils comptent dans les points et les bilans.
export async function removeTask(task) {
  if (S.completions.some((c) => c.task_id === task.id)) await update('tasks', task.id, { archived_on: today() });
  else await remove('tasks', task.id);
}

export async function addPhoto(blob, row) {
  const path = await backend.upload('photo', blob, S.user.id);
  try { await add('photos', { ...row, path }); } catch (e) { backend.removeFiles('photo', [path]).catch(() => {}); throw e; }
  await refreshUrls();
  emit();
}
export async function deletePhoto(photo) {
  await remove('photos', photo.id);
  await dropFiles('photo', [photo.path]);
}
export { emit, isDemo as isDemoMode };
