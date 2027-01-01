import { html } from '../../vendor/preact-htm.js';
import { period, report, shiftPeriod } from '../logic.js';
import { Empty, Page, Segmented, Stepper, Tile } from '../ui.js';
import { Bars, Columns } from '../charts.js';
import { S, today } from '../store.js';
import { fmtDate, fmtMoney, fmtNum, fmtSigned, t } from '../i18n.js';

const percent = (n) => (n == null ? '–' : fmtNum(n, { style: 'percent', maximumFractionDigits: 0 }));

export function categoryBars(list) {
  return list.map((c) => ({ label: t('cat_' + c.id), value: c.value, text: fmtMoney(c.value, S.profile.currency) }));
}

export function Reports({ args }) {
  const kind = ['week', 'month', 'year'].includes(args[0]) ? args[0] : 'month';
  const day = /^\d{4}-\d\d-\d\d$/.test(args[1] || '') ? args[1] : today();
  const p = period(kind, day);
  const go = (k, d) => { location.hash = `#/reports/${k}/${d}`; };
  const r = report(S, p, today()), before = report(S, shiftPeriod(p, -1), today());
  // Une période en cours n'est pas comparée à une période entière : l'écart serait trompeur.
  const change = (a, b) => p.end < today() && t('vsPrev', { n: fmtSigned(a - b) });
  const money = (n) => fmtMoney(n, S.profile.currency);
  const title = kind === 'week' ? `${fmtDate(p.start, 'short')} – ${fmtDate(p.end, 'short')}` : fmtDate(p.start, kind === 'month' ? 'monthYear' : 'year');
  const row = ({ key, value }) => {
    if (kind === 'year') return { label: fmtDate(key + '-01', 'month'), tick: fmtDate(key + '-01', 'letterMonth'), value };
    const n = Number(key.slice(8));
    return { label: fmtDate(key, 'long'), tick: kind === 'week' ? fmtDate(key, 'weekday') : n === 1 || n % 5 === 0 ? String(n) : '', value };
  };
  // En changeant de vue, on reste sur la période affichée, sans aller dans le futur.
  const anchor = today() >= p.start && today() <= p.end ? today() : p.end;
  return html`<${Page} title=${t('reports')}>
    <div class="filters"><${Segmented} label=${t('reports')} value=${kind} onChange=${(k) => go(k, anchor)} options=${[['week', t('week')], ['month', t('month')], ['year', t('year')]]} />
      <${Stepper} label=${title} onPrev=${() => go(kind, shiftPeriod(p, -1).start)} onNext=${() => go(kind, shiftPeriod(p, 1).start)} nextDisabled=${p.end >= today()} /></div>
    <div class="tiles"><${Tile} label=${t('tasksDone')} value=${fmtNum(r.done)} sub=${change(r.done, before.done)} /><${Tile} label=${t('completion')} value=${percent(r.rate)} sub=${t('planned', { n: fmtNum(r.planned) })} />
      <${Tile} label=${t('points')} value=${fmtNum(r.points)} sub=${change(r.points, before.points)} /><${Tile} label=${t('bestStreak')} value=${fmtNum(r.bestStreak)} sub=${`${t('activeDays')} : ${r.activeDays}`} />
      <${Tile} label=${t('spent')} value=${money(r.spent)} /><${Tile} label=${t('earned')} value=${money(r.earned)} /></div>
    ${r.done ? html`<section class="card"><${Columns} key=${kind + p.start} title=${t(kind === 'year' ? 'donePerMonth' : 'donePerDay')} unit=${t(kind === 'year' ? 'month' : 'day')} rows=${r.series.map(row)} /></section>
      <section class="card"><${Bars} title=${t('byProject')} rows=${r.byProject.map((x) => { const pr = S.projects.find((q) => q.id === x.id); return { label: pr?.name || t('noProject'), color: pr?.color, value: x.value, text: fmtNum(x.value) }; })} /></section>`
    : html`<${Empty}>${t('noReport')}<//>`}
    ${r.byCategory.length > 0 && html`<section class="card"><${Bars} title=${t('byCategory')} rows=${categoryBars(r.byCategory)} /></section>`}
  <//>`;
}
