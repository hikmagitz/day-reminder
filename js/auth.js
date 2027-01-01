import { html, useEffect, useState } from '../vendor/preact-htm.js';
import { backend } from './backend.js';
import { Field } from './ui.js';
import { S, chooseLang, loadAll } from './store.js';
import { LANGS, getLang, t } from './i18n.js';

const ERRORS = {
  invalid_credentials: 'errCredentials', email_not_confirmed: 'errUnconfirmed', weak_password: 'errWeak', user_already_exists: 'errExists', email_exists: 'errExists',
  over_email_send_rate_limit: 'errRate', over_request_rate_limit: 'errRate',
};

const GoogleMark = () => html`<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9a11 11 0 0 1-4.8 7.3l7.7 6C44.4 38 47 32 47 24.6z"/><path fill="#FBBC05" d="M10.5 28.6a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.400-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>`;

export function LangPicker() {
  return html`<div class="langs" role="group" aria-label=${t('language')}>${Object.entries(LANGS).map(([k, v]) => html`<button type="button" lang=${k} aria-pressed=${String(k === getLang())} onClick=${() => chooseLang(k)}>${v}</button>`)}</div>`;
}

export function Auth() {
  const [mode, setMode] = useState(S.phase === 'recovery' ? 'newPassword' : 'signIn'); // signIn, signUp, forgot, newPassword
  const [f, setF] = useState({ email: '', password: '', name: '' });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [google, setGoogle] = useState(null);
  useEffect(() => { backend.googleEnabled().then(setGoogle, () => setGoogle(null)); }, []);
  // Un gestionnaire de mots de passe remplit les deux champs d'un coup : on part toujours de la dernière valeur.
  const on = (key) => (e) => { const { value } = e.target; setF((old) => ({ ...old, [key]: value })); };
  const go = (next) => { setMode(next); setMsg(null); };
  const run = async (fn) => {
    setBusy(true); setMsg(null);
    try { await fn(); } catch (e) { console.error(e); setMsg({ bad: true, key: ERRORS[e.code] || 'errGeneric' }); }
    setBusy(false);
  };
  const submit = (e) => {
    e.preventDefault();
    const email = f.email.trim();
    run(async () => {
      if (mode === 'signIn') await backend.signIn(email, f.password);
      if (mode === 'signUp') { const { user, session } = await backend.signUp(email, f.password, f.name.trim());
        // Supabase ne signale une adresse déjà inscrite que par cette liste vide.
        if (!session && user?.identities?.length === 0) { setMode('signIn'); setMsg({ bad: true, key: 'errExists' }); } else if (!session) { setMode('signIn'); setMsg({ key: 'confirmSent' }); } }
      if (mode === 'forgot') { await backend.resetPassword(email); setMsg({ key: 'resetSent' }); }
      if (mode === 'newPassword') { await backend.setPassword(f.password); loadAll(); }
    });
  };
  const label = { signIn: 'signIn', signUp: 'signUp', forgot: 'sendReset', newPassword: 'save' }[mode];
  const isNew = mode === 'signUp' || mode === 'newPassword';
  return html`<main class="auth"><div class="auth-in"><${LangPicker} />
    <h1>${mode === 'newPassword' ? t('newPassword') : t('app')}</h1><p class="hand tagline">${t('tagline')}</p>
    ${msg && html`<p class="msg ${msg.bad ? 'bad' : ''}" role=${msg.bad ? 'alert' : 'status'}>${t(msg.key)}</p>`}
    <form onSubmit=${submit} class="fields">
      ${mode === 'signUp' && html`<${Field} label=${t('firstName')}><input required maxlength="80" autocomplete="given-name" dir="auto" value=${f.name} onInput=${on('name')} /><//>`}
      ${mode !== 'newPassword' && html`<${Field} label=${t('email')}><input type="email" required autocomplete="email" dir="ltr" value=${f.email} onInput=${on('email')} /><//>`}
      ${mode !== 'forgot' && html`<${Field} label=${t('password')} hint=${isNew && t('passwordHint')}><input type=${show ? 'text' : 'password'} autocapitalize="none" spellcheck=${false} required minlength=${isNew ? 8 : 1} autocomplete=${isNew ? 'new-password' : 'current-password'} dir="ltr" value=${f.password} onInput=${on('password')} /><//>
        <label class="show-pass"><input type="checkbox" checked=${show} onChange=${(e) => setShow(e.target.checked)} />${t('showPassword')}</label>`}
      <button class="btn primary wide" disabled=${busy}>${t(label)}</button></form>
    ${(mode === 'signIn' || mode === 'signUp') && html`<p class="or"><span>${t('or')}</span></p><button type="button" class="btn wide" disabled=${busy || google === false} onClick=${() => run(backend.google)}><${GoogleMark} />${t('google')}</button>${google === false && html`<p class="quiet">${t('googleOff')}</p>`}`}
    <p class="auth-links">${mode === 'signIn' && html`<span>${t('noAccount')} <button type="button" class="link" onClick=${() => go('signUp')}>${t('signUp')}</button></span><button type="button" class="link" onClick=${() => go('forgot')}>${t('forgot')}</button>`}
      ${mode === 'signUp' && html`<span>${t('hasAccount')} <button type="button" class="link" onClick=${() => go('signIn')}>${t('signIn')}</button></span>`}
      ${mode === 'forgot' && html`<button type="button" class="link" onClick=${() => go('signIn')}>${t('back')}</button>`}</p>
  </div></main>`;
}
