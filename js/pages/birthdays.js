import { html, useState } from '../../vendor/preact-htm.js';
import { nextBirthday } from '../logic.js';
import { Button, Empty, Icon, Page } from '../ui.js';
import { BirthdayForm } from '../forms.js';
import { S, today } from '../store.js';
import { fmtDate, fmtInDays, t } from '../i18n.js';

export function Birthdays() {
  const [dialog, setDialog] = useState(null);
  const list = S.birthdays.map((b) => ({ ...b, next: nextBirthday(b, today()) })).sort((a, b) => a.next.inDays - b.next.inDays);
  const addButton = html`<${Button} icon="plus" kind="primary" onClick=${() => setDialog({})}>${t('addBirthday')}<//>`;
  return html`<${Page} title=${t('birthdays')} action=${list.length > 0 && addButton}>
    ${list.length ? html`<section class="card"><ul class="lines">${list.map((b) => html`<li key=${b.id}><button type="button" onClick=${() => setDialog({ item: b })}><${Icon} name="cake" />
        <span class="tx"><span dir="auto">${b.name}</span><small>${[fmtDate(b.next.date, 'long'), b.next.age > 0 && t('turns', { n: b.next.age }), b.note].filter(Boolean).join(' · ')}</small></span><strong>${fmtInDays(b.next.inDays)}</strong></button></li>`)}</ul></section>`
    : html`<${Empty} action=${addButton}>${t('noBirthdays')}<//>`}
    ${dialog && html`<${BirthdayForm} item=${dialog.item} onClose=${() => setDialog(null)} />`}
  <//>`;
}
