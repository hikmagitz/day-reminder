import { html, useState } from '../../vendor/preact-htm.js';
import { Button, Field, Page } from '../ui.js';
import { backend } from '../backend.js';
import { S, attempt, saveProfile } from '../store.js';
import { disableNotify, dropSubscription, enableNotify, notif } from '../notify.js';
import { LANGS, locale, t } from '../i18n.js';

const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'CAD', 'MAD', 'DZD', 'TND', 'MDL', 'RON', 'TRY', 'SAR', 'AED', 'QAR', 'EGP'];
const TEXT = { push: 'notifPush', local: 'notifLocal', blocked: 'notifBlocked', unsupported: 'notifUnsupported' };

export function Settings() {
  const p = S.profile;
  const [name, setName] = useState(p.name);
  const [busy, setBusy] = useState(false);
  const save = (key) => (e) => attempt(() => saveProfile({ [key]: e.target.value || null }), t('saved'));
  const saveName = () => name.trim() !== p.name && attempt(() => saveProfile({ name: name.trim() }), t('saved'));
  const run = (fn) => async () => { setBusy(true); await attempt(fn); setBusy(false); };
  const signOut = run(async () => { await dropSubscription().catch((e) => console.error(e)); await backend.signOut(); });
  const currencyName = new Intl.DisplayNames(locale(), { type: 'currency' });
  return html`<${Page} title=${t('settings')}>
    <section class="card fields"><${Field} label=${t('firstName')}><input maxlength="80" dir="auto" value=${name} onInput=${(e) => setName(e.target.value)} onBlur=${saveName} /><//>
      <${Field} label=${t('language')}><select value=${p.lang} onChange=${save('lang')}>${Object.entries(LANGS).map(([k, v]) => html`<option value=${k}>${v}</option>`)}</select><//>
      <${Field} label=${t('theme')}><select value=${p.theme} onChange=${save('theme')}>${['auto', 'light', 'dark'].map((k) => html`<option value=${k}>${t('theme_' + k)}</option>`)}</select><//>
      <${Field} label=${t('currency')}><select value=${p.currency} onChange=${save('currency')}>${CURRENCIES.map((c) => html`<option value=${c}>${c} – ${currencyName.of(c)}</option>`)}</select><//></section>
    <section class="card fields"><h2>${t('notifications')}</h2>${TEXT[notif.state] && html`<p>${t(TEXT[notif.state])}</p>`}
      <div class="btn-row">${notif.state === 'off' && html`<${Button} kind="primary" icon="bell" disabled=${busy} onClick=${run(enableNotify)}>${t('notifOn')}<//>`}
        ${notif.state === 'local' && !backend.demo && html`<${Button} kind="primary" icon="bell" disabled=${busy} onClick=${run(enableNotify)}>${t('notifRetry')}<//>`}
        ${['push', 'local'].includes(notif.state) && html`<${Button} disabled=${busy} onClick=${run(disableNotify)}>${t('notifOff')}<//>`}</div>
      <${Field} label=${t('morning')} hint=${t('morningHint')}><input type="time" value=${p.morning_time?.slice(0, 5) || ''} onChange=${save('morning_time')} /><//></section>
    ${!backend.demo && html`<section class="card fields"><h2>${t('account')}</h2><p dir="ltr" class="mail">${S.user.email}</p><div class="btn-row"><${Button} icon="log-out" disabled=${busy} onClick=${signOut}>${t('signOut')}<//></div></section>`}
  <//>`;
}
