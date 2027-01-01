import { html, useState } from '../../vendor/preact-htm.js';
import { Button, Empty, Page } from '../ui.js';
import { PhotoEdit, PhotoForm, WordForm } from '../forms.js';
import { S } from '../store.js';
import { fmtDate, t } from '../i18n.js';

export function Memories() {
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  const photos = [...S.photos].sort((a, b) => b.day.localeCompare(a.day));
  return html`<${Page} title=${t('memories')}>
    <header class="sub-head"><h2>${t('photos')}</h2><${Button} icon="camera" kind="primary" onClick=${() => setDialog({ kind: 'photo' })}>${t('addPhoto')}<//></header>
    ${photos.length ? html`<ul class="gallery">${photos.map((p) => html`<li key=${p.id}><button type="button" onClick=${() => setDialog({ kind: 'photoEdit', photo: p })}><img loading="lazy" src=${S.urls[p.path]} alt=${p.caption || t(p.kind)} /><span dir="auto">${p.caption || t(p.kind)}</span><small dir="auto">${[p.author, fmtDate(p.day, 'short')].filter(Boolean).join(' · ')}</small></button></li>`)}</ul>` : html`<${Empty}>${t('noPhotoYet')}<//>`}
    <header class="sub-head"><h2>${t('words')}</h2><${Button} icon="heart" kind="primary" onClick=${() => setDialog({ kind: 'word' })}>${t('addWord')}<//></header>
    ${S.words.length ? html`<ul class="words">${[...S.words].reverse().map((w) => html`<li key=${w.id}><button type="button" onClick=${() => setDialog({ kind: 'word', word: w })}><span class="hand" dir="auto">${w.body}</span><small dir="auto">${w.author}</small></button></li>`)}</ul>` : html`<${Empty}>${t('noWordYet')}<//>`}
    ${dialog?.kind === 'photo' && html`<${PhotoForm} onClose=${close} />`}
    ${dialog?.kind === 'photoEdit' && html`<${PhotoEdit} photo=${dialog.photo} onClose=${close} />`}
    ${dialog?.kind === 'word' && html`<${WordForm} word=${dialog.word} onClose=${close} />`}
  <//>`;
}
