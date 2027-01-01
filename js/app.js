import { html, render, useEffect, useState } from '../vendor/preact-htm.js';
import { boot, isDemoMode, loadAll, useStore } from './store.js';
import { checkLocal, initNotify } from './notify.js';
import { t } from './i18n.js';
import { Button, Icon } from './ui.js';
import { Auth, LangPicker } from './auth.js';
import { Home } from './pages/home.js';
import { Planning } from './pages/planning.js';
import { Projects } from './pages/projects.js';
import { Reports } from './pages/reports.js';
import { Money } from './pages/money.js';
import { Memories } from './pages/memories.js';
import { Cards, Syrian } from './pages/cards.js';
import { Birthdays } from './pages/birthdays.js';
import { Settings } from './pages/settings.js';

const PAGES = {
  home: [Home, 'house'], planning: [Planning, 'calendar-days'], projects: [Projects, 'layout-grid'], money: [Money, 'wallet'],
  syrian: [Syrian, 'languages'], cards: [Cards, 'layers'], reports: [Reports, 'chart-column'], memories: [Memories, 'message-square'], birthdays: [Birthdays, 'cake'], settings: [Settings, 'settings'],
};
const IN_BAR = ['home', 'planning', 'projects', 'money']; // le reste est sous « Plus » sur téléphone

const readRoute = () => {
  const [page, ...args] = location.hash.replace(/^#\/?/, '').split('/');
  return { page: PAGES[page] ? page : 'home', args };
};

function Nav({ page }) {
  const [more, setMore] = useState(false);
  useEffect(() => setMore(false), [page]);
  const link = (key) => html`<a key=${key} href="#/${key === 'home' ? '' : key}" class=${IN_BAR.includes(key) ? '' : 'extra'} aria-current=${key === page ? 'page' : undefined} onClick=${() => setMore(false)}><${Icon} name=${PAGES[key][1]} size=${22} /><span>${t(key)}</span></a>`;
  return html`<nav class="nav ${more ? 'open' : ''}" aria-label=${t('app')}><p class="brand">${t('app')}</p>${Object.keys(PAGES).map(link)}
    <button type="button" class="more" aria-expanded=${String(more)} data-here=${!IN_BAR.includes(page)} onClick=${() => setMore(!more)}><${Icon} name="ellipsis" size=${22} /><span>${t('more')}</span></button></nav>`;
}

function App() {
  const s = useStore();
  const [route, setRoute] = useState(readRoute());
  useEffect(() => {
    const change = () => { setRoute(readRoute()); window.scrollTo(0, 0); };
    addEventListener('hashchange', change);
    boot();
    return () => removeEventListener('hashchange', change);
  }, []);
  useEffect(() => { if (s.phase === 'ready') initNotify(); }, [s.phase, s.user?.id]);

  const toastBox = html`<div class="toast-box" role="status" aria-live="polite">${s.toast && html`<p class=${s.toast.bad ? 'bad' : ''}>${s.toast.text}</p>`}</div>`;
  if (s.phase === 'boot' || s.phase === 'loading') return html`<main class="center"><p>${t('loading')}</p></main>`;
  if (s.phase === 'signedOut' || s.phase === 'recovery') return html`<${Auth} key=${s.phase} />`;
  if (s.phase !== 'ready') return html`<main class="center"><${LangPicker} /><h1>${t(s.phase === 'setup' ? 'setupTitle' : 'loadError')}</h1>${s.phase === 'setup' && html`<p>${t('setupBody')}</p>`}<${Button} kind="primary" onClick=${loadAll}>${t('retry')}<//></main>`;
  const Current = PAGES[route.page][0];
  return html`<div class="shell"><${Nav} page=${route.page} /><main>${isDemoMode && html`<p class="demo">${t('demoBanner')}</p>`}<${Current} key=${route.page} args=${route.args} /></main>${toastBox}</div>`;
}

render(html`<${App} />`, document.getElementById('app'));
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch((e) => console.warn(e));
setInterval(checkLocal, 20000);
