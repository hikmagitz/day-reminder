import { html, useState } from '../../vendor/preact-htm.js';
import { activeMessages, addDays, period } from '../logic.js';
import { Button, Empty, Page } from '../ui.js';
import { PhotoEdit, PhotoForm, WordForm, momentOf } from '../forms.js';
import { S, clock, today } from '../store.js';
import { fmtDate, fmtTime, t } from '../i18n.js';

// Résumé lisible, par exemple « lun., mer. · Le soir (18 h à minuit) ».
function schedule(m) {
  const monday = period('week', today()).start;
  const repeat = m.repeat || 'daily';
  const when = repeat === 'weekly' ? [1, 2, 3, 4, 5, 6, 0].flatMap((d, i) => (m.weekdays.includes(d) ? [fmtDate(addDays(monday, i), 'weekday')] : [])).join(' ')
    : repeat === 'none' ? fmtDate(m.start_day, 'long') : t('repeat_' + repeat);
  const moment = momentOf(m);
  return `${when} · ${moment === 'custom' ? `\u2066${fmtTime(m.from_time || '00:00')}–${fmtTime(m.to_time || '24:00')}\u2069` : t('moment_' + moment)}`;
}

export function Memories() {
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  const { day, min } = clock();
  const shown = new Set(activeMessages(S.words, day, min).map((m) => m.id));
  const photos = [...S.photos].sort((a, b) => b.day.localeCompare(a.day));
  return html`<${Page} title=${t('memories')}>
    <header class="sub-head"><h2>${t('words')}</h2><${Button} icon="plus" kind="primary" onClick=${() => setDialog({ kind: 'word' })}>${t('addWord')}<//></header>
    ${S.words.length ? html`<ul class="words">${[...S.words].reverse().map((w) => html`<li key=${w.id}><button type="button" onClick=${() => setDialog({ kind: 'word', word: w })}><span class="hand" dir="auto">${w.body}</span>
      <small>${[w.author, schedule(w)].filter(Boolean).join(' · ')}</small>${shown.has(w.id) && html`<small class="shown-now">${t('shownNow')}</small>`}</button></li>`)}</ul>` : html`<${Empty}>${t('noMessages')}<//>`}
    <header class="sub-head"><h2>${t('photos')}</h2><${Button} icon="camera" kind="primary" onClick=${() => setDialog({ kind: 'photo' })}>${t('addPhoto')}<//></header>
    ${photos.length ? html`<ul class="gallery">${photos.map((p) => html`<li key=${p.id}><button type="button" onClick=${() => setDialog({ kind: 'photoEdit', photo: p })}><img loading="lazy" src=${S.urls[p.path]} alt=${p.caption || t(p.kind)} /><span dir="auto">${p.caption || t(p.kind)}</span><small dir="auto">${[p.author, fmtDate(p.day, 'short')].filter(Boolean).join(' · ')}</small></button></li>`)}</ul>` : html`<${Empty}>${t('noPhotoYet')}<//>`}
    ${dialog?.kind === 'photo' && html`<${PhotoForm} onClose=${close} />`}
    ${dialog?.kind === 'photoEdit' && html`<${PhotoEdit} photo=${dialog.photo} onClose=${close} />`}
    ${dialog?.kind === 'word' && html`<${WordForm} word=${dialog.word} onClose=${close} />`}
  <//>`;
}
