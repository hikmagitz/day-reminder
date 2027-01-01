import { html, useState } from '../../vendor/preact-htm.js';
import { gradeCard, isDue } from '../logic.js';
import { Button, Dot, Empty, Icon, IconButton, Page } from '../ui.js';
import { CardForm, DeckForm, PhraseForm } from '../forms.js';
import { PlayButton } from '../voice.js';
import { S, addPack, attempt, today, update } from '../store.js';
import { isSyrian, readyPacks, splitPhrase } from '../packs.js';
import { fmtDate, getLang, t } from '../i18n.js';

function shuffled(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Une carte à la fois. « À revoir » la remet à la fin de la pile.
function Study({ deck, practice, onClose }) {
  const [queue, setQueue] = useState(() => shuffled(S.cards.filter((c) => c.deck_id === deck.id && (practice || isDue(c, today())))));
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const card = queue[0];
  const grade = async (known) => {
    if (busy) return;
    setBusy(true);
    // Une carte ratée puis sue dans la même séance repart du niveau 0.
    const next = gradeCard(card, known, today());
    const ok = practice || await attempt(() => update('cards', card.id, next));
    setBusy(false);
    if (!ok) return;
    setQueue(known ? queue.slice(1) : [...queue.slice(1), { ...card, ...next }]);
    setOpen(false);
  };
  return html`<${Page} title=${deck.name} action=${html`<${Button} icon="x" onClick=${onClose}>${t('close')}<//>`}>
    ${practice && html`<p class="quiet">${t('practiceNote')}</p>`}
    ${card ? html`<p class="quiet" aria-live="polite">${t('left', { n: queue.length })}</p>
      <article class="flash" style="--c:var(--c${deck.color})"><p dir="auto">${card.front}</p>${open && html`<p class="answer" dir="auto">${card.back}</p>`}${open && html`<${PlayButton} card=${card} label />`}</article>
      <div class="flash-actions">${open ? html`<${Button} key="again" disabled=${busy} onClick=${() => grade(false)}>${t('again')}<//><${Button} key="known" kind="primary" icon="check" disabled=${busy} onClick=${() => grade(true)}>${t('known')}<//>`
    : html`<${Button} key="show" kind="primary" onClick=${() => setOpen(true)}>${t('showAnswer')}<//>`}</div>`
    : html`<${Empty} action=${html`<${Button} kind="primary" onClick=${onClose}>${t('back')}<//>`}>${t('studyDone')}<//>`}
  <//>`;
}

// Une phrase syrienne lisible d'un coup d'œil : sens, arabe, prononciation, réponse habituelle.
function Phrase({ card }) {
  const { arabic, latin, reply } = splitPhrase(card.back);
  return html`<span class="tx phrase"><span dir="auto">${card.front}</span><strong dir="auto">${arabic}</strong>${latin && html`<em dir="auto">${latin}</em>`}${reply && html`<small dir="auto">↩ ${reply}</small>`}</span>`;
}

// Liste de paquets, avec leurs cartes et la révision. Sert aux pages Flashcards et Syrien.
function Decks({ title, decks, syrian, action, children }) {
  const Editor = syrian ? PhraseForm : CardForm;
  const addLabel = t(syrian ? 'addPhrase' : 'addCard');
  const [dialog, setDialog] = useState(null);
  const [study, setStudy] = useState(null);
  const close = () => setDialog(null);
  if (S.outdated) return html`<${Page} title=${title}><${Empty}>${t('outdated')}<//><//>`;
  if (study) return html`<${Study} ...${study} onClose=${() => setStudy(null)} />`;
  return html`<${Page} title=${title} action=${action}>
    ${decks.map((deck) => {
    const cards = S.cards.filter((c) => c.deck_id === deck.id);
    const due = cards.filter((c) => isDue(c, today())).length;
    return html`<section class="card" key=${deck.id}><header class="card-head"><h2 dir="auto"><${Dot} color=${deck.color} />${deck.name}</h2>
          <span class="head-actions"><${IconButton} icon="plus" label=${addLabel} onClick=${() => setDialog({ kind: 'card', deck })} /><${IconButton} icon="pencil" label=${t('edit')} onClick=${() => setDialog({ kind: 'deck', deck })} /></span></header>
        ${cards.length ? html`<p class="project-foot"><span>${t('cardCount', { n: cards.length })}</span><strong>${t('dueCount', { n: due })}</strong></p>
          <div class="btn-row deck-actions">${due > 0 && html`<${Button} kind="primary" onClick=${() => setStudy({ deck })}>${t('study')}<//>`}<${Button} onClick=${() => setStudy({ deck, practice: true })}>${t('practice')}<//></div>
          <details class=${syrian ? 'phrases' : 'numbers'}><summary>${t(syrian ? 'showPhrases' : 'showCards')}${syrian && html`<${Icon} name="chevron-down" />`}</summary><ul class="lines">${cards.map((c) => html`<li class="card-line" key=${c.id}><${PlayButton} card=${c} /><button type="button" onClick=${() => setDialog({ kind: 'card', deck, card: c })}>${syrian ? html`<${Phrase} card=${c} />` : html`<span class="tx"><span dir="auto">${c.front}</span><small dir="auto">${c.back}</small><small>${t('nextReview', { d: isDue(c, today()) ? t('today') : fmtDate(c.due_day, 'short') })}</small></span>`}<${Icon} name="pencil" size=${18} /></button></li>`)}</ul></details>`
    : html`<${Empty} action=${html`<${Button} icon="plus" onClick=${() => setDialog({ kind: 'card', deck })}>${addLabel}<//>`}>${t('noCards')}<//>`}</section>`;
  })}
    ${children}
    ${dialog?.kind === 'deck' && html`<${DeckForm} deck=${dialog.deck} fixedName=${syrian} onClose=${close} />`}
    ${dialog?.kind === 'card' && html`<${Editor} card=${dialog.card} deck=${dialog.deck} onClose=${close} />`}
  <//>`;
}

export function Cards() {
  const [adding, setAdding] = useState(false);
  const decks = S.decks.filter((d) => !isSyrian(d));
  const addButton = html`<${Button} icon="plus" kind="primary" onClick=${() => setAdding(true)}>${t('addDeck')}<//>`;
  return html`<${Decks} title=${t('cards')} decks=${decks} action=${decks.length > 0 && addButton}>
    ${!decks.length && html`<${Empty} action=${addButton}>${t('noDecks')}<//>`}
    ${adding && html`<${DeckForm} onClose=${() => setAdding(false)} />`}
  <//>`;
}

export function Syrian() {
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const decks = S.decks.filter(isSyrian);
  const packs = readyPacks(getLang()).filter((p) => !decks.some((d) => p.names.includes(d.name)));
  const take = async (pack) => { setBusy(true); await attempt(() => addPack(pack), t('saved')); setBusy(false); };
  return html`<${Decks} title=${t('syrianTitle')} decks=${decks} syrian action=${html`<${Button} icon="plus" kind="primary" onClick=${() => setAdding(true)}>${t('addPhrase')}<//>`}>
    ${packs.map((p) => html`<section class="card" key=${p.id}><details class="phrases pack"><summary><${Dot} color=${p.color} /><span class="tx"><strong dir="auto">${p.name}</strong><small>${t('phraseCount', { n: p.cards.length })}</small></span><${Icon} name="chevron-down" /></summary>
      <ul class="lines">${p.cards.map((c) => html`<li class="line" key=${c.front}><${Phrase} card=${c} /></li>`)}</ul>
      <div class="btn-row deck-actions"><${Button} icon="plus" disabled=${busy} onClick=${() => take(p)}>${t('addReady')}<//></div></details></section>`)}
    <p class="quiet">${t('readyHint')}</p>
    ${adding && html`<${PhraseForm} onClose=${() => setAdding(false)} />`}
  <//>`;
}
