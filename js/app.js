import { html, render, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import { boot, isDemoMode, loadAll, useStore } from './store.js';
import { checkLocal, initNotify } from './notify.js';
import { t } from './i18n.js';
import { Button, Icon, IconButton } from './ui.js';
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

const readRoute = () => {
  const [page, ...args] = location.hash.replace(/^#\/?/, '').split('/');
  return { page: PAGES[page] ? page : 'home', args };
};

const Links = ({ page, onPick }) => Object.keys(PAGES).map((key) => html`<a key=${key} href="#/${key === 'home' ? '' : key}" aria-current=${key === page ? 'page' : undefined} onClick=${onPick}><${Icon} name=${PAGES[key][1]} size=${22} /><span>${t(key)}</span></a>`);

// Grand écran : menu toujours visible. Téléphone : même menu dans un tiroir, ouvert depuis la barre du haut.
function Nav({ page }) {
  const drawer = useRef();
  const close = () => drawer.current.close();
  useEffect(close, [page]);
  return html`<nav class="nav" aria-label=${t('app')}><p class="brand">${t('app')}</p><${Links} page=${page} /></nav>
    <div class="topbar"><${IconButton} icon="menu" label=${t('menu')} onClick=${() => drawer.current.showModal()} /><p class="brand">${t('app')}</p></div>
    <dialog ref=${drawer} class="drawer" aria-label=${t('menu')} onClick=${(e) => { if (e.target === drawer.current) close(); }}>
      <nav aria-label=${t('menu')}><header><p class="brand">${t('app')}</p><${IconButton} icon="x" label=${t('close')} onClick=${close} /></header><${Links} page=${page} onPick=${close} /></nav>
    </dialog>`;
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
