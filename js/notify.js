import { backend } from './backend.js';
import { dueReminders } from './reminders.js';
import { S, emit } from './store.js';

// unsupported, blocked, off, local (app ouverte), push (toujours)
export const notif = { state: 'off' };
const supported = () => 'Notification' in window && 'serviceWorker' in navigator;
const OFF = 'dr-notif-off';
const flag = (v) => { try { if (v === undefined) return localStorage.getItem(OFF) === '1'; localStorage.setItem(OFF, v ? '1' : '0'); } catch { /* mémoire seulement */ } return false; };
const set = (state) => { notif.state = state; emit(); };
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function subscribe() {
  const reg = await navigator.serviceWorker.ready;
  const key = unb64(await backend.pushKey());
  let sub = await reg.pushManager.getSubscription();
  const same = sub && new Uint8Array(sub.options.applicationServerKey).join() === key.join();
  if (sub && !same) { await sub.unsubscribe(); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const { endpoint, keys } = sub.toJSON();
  await backend.savePush({ user_id: S.user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth });
}

async function connect() {
  try { await subscribe(); set('push'); } catch (e) { console.warn('Notifications app fermée indisponibles', e); set('local'); }
}
export async function initNotify() {
  if (!supported()) return set('unsupported');
  if (Notification.permission === 'denied') return set('blocked');
  if (Notification.permission !== 'granted' || flag()) return set('off');
  return connect();
}
export async function enableNotify() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return set(permission === 'denied' ? 'blocked' : 'off');
  flag(false);
  return connect();
}
export async function disableNotify() {
  flag(true);
  await dropSubscription();
  set('off');
}
// À la déconnexion aussi : l'appareil ne doit plus recevoir les rappels de ce compte.
export async function dropSubscription() {
  if (!supported()) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager?.getSubscription();
  if (!sub) return;
  await backend.removePush(sub.endpoint);
  await sub.unsubscribe();
}

// Sans envoi par le serveur, l'app ouverte vérifie elle-même les rappels.
const SENT = 'dr-sent';
let sent = new Set();
try { sent = new Set(JSON.parse(localStorage.getItem(SENT)) || []); } catch { /* mémoire seulement */ }
export async function checkLocal() {
  if (notif.state !== 'local' || S.phase !== 'ready') return;
  for (const r of dueReminders(S)) {
    const key = S.user.id + r.key;
    if (sent.has(key)) continue;
    sent = new Set([...sent, key].slice(-200));
    try { localStorage.setItem(SENT, JSON.stringify([...sent])); } catch { /* idem */ }
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(r.title, { body: r.body, tag: r.key, icon: 'icons/icon-192.png', data: { url: r.url } });
  }
}
