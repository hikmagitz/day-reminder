import { html, useState } from '../../vendor/preact-htm.js';
import { byCategory, period, shiftPeriod } from '../logic.js';
import { Button, Empty, Page, Stepper, Tile } from '../ui.js';
import { BudgetForm, TxForm } from '../forms.js';
import { Bars } from '../charts.js';
import { categoryBars } from './reports.js';
import { S, saveProfile, today } from '../store.js';
import { fmtDate, fmtMoney, t } from '../i18n.js';

export function Money() {
  const [p, setP] = useState(period('month', today()));
  const [dialog, setDialog] = useState(null);
  const list = S.transactions.filter((x) => x.day >= p.start && x.day <= p.end).sort((a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at));
  const sum = (kind) => list.filter((x) => x.kind === kind).reduce((s, x) => s + Number(x.amount), 0);
  const spent = sum('expense'), earned = sum('income');
  const money = (n) => fmtMoney(Math.round(n * 100) / 100, S.profile.currency);
  const budget = S.profile.monthly_budget == null ? null : Number(S.profile.monthly_budget);
  const current = today() >= p.start && today() <= p.end;
  const addButton = html`<${Button} icon="plus" kind="primary" onClick=${() => setDialog({ kind: 'tx' })}>${t('addTx')}<//>`;
  return html`<${Page} title=${t('money')} action=${addButton}>
    <${Stepper} label=${fmtDate(p.start, 'monthYear')} onPrev=${() => setP(shiftPeriod(p, -1))} onNext=${() => setP(shiftPeriod(p, 1))} />
    <div class="tiles three"><${Tile} label=${t('spent')} value=${money(spent)} /><${Tile} label=${t('earned')} value=${money(earned)} /><${Tile} label=${t('balance')} value=${money(earned - spent)} /></div>
    <section class="card budget"><header class="card-head"><h2>${t('budget')}</h2><${Button} onClick=${() => setDialog({ kind: 'budget' })}>${budget == null ? t('setBudget') : t('edit')}<//></header>
      ${budget != null && html`<div class="meter ${spent > budget ? 'over' : ''}" role="img" aria-label=${`${money(spent)} / ${money(budget)}`}><i style="width:${budget ? Math.min(100, (spent / budget) * 100) : 100}%"></i></div>
        <p><span>${money(spent)} / ${money(budget)}</span><strong>${spent > budget ? t('budgetOver', { n: money(spent - budget) }) : t('budgetLeft', { n: money(budget - spent) })}</strong></p>`}</section>
    ${spent > 0 && html`<section class="card"><${Bars} title=${t('byCategory')} rows=${categoryBars(byCategory(list))} /></section>`}
    ${list.length ? html`<section class="card"><ul class="lines">${list.map((x) => html`<li key=${x.id}><button type="button" onClick=${() => setDialog({ kind: 'tx', tx: x })}><span class="tx"><span dir="auto">${x.note || t('cat_' + x.category)}</span><small>${fmtDate(x.day, 'short')}${x.note ? ` · ${t('cat_' + x.category)}` : ''}</small></span><strong class=${x.kind}>${fmtMoney(x.kind === 'income' ? Number(x.amount) : -Number(x.amount), S.profile.currency, { signDisplay: 'always' })}</strong></button></li>`)}</ul></section>`
    : html`<${Empty}>${t('noTx')}<//>`}
    ${dialog?.kind === 'tx' && html`<${TxForm} tx=${dialog.tx} day=${current ? today() : p.start} onClose=${() => setDialog(null)} />`}
    ${dialog?.kind === 'budget' && html`<${BudgetForm} save=${(monthly_budget) => saveProfile({ monthly_budget })} onClose=${() => setDialog(null)} />`}
  <//>`;
}
