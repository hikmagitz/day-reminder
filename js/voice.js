import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import { Button, Icon } from './ui.js';
import { S, attempt, clearAudio, saveAudio, toast } from './store.js';
import { t } from './i18n.js';

const MAX_SECONDS = 30;
// MP4 d'abord : c'est le format lu par tous les téléphones, iPhone compris.
const FORMATS = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];

let player;
export function play(card) {
  player?.pause();
  player = new Audio(S.urls[card.audio_path]);
  player.play().catch((e) => { if (e.name !== 'AbortError') { console.error(e); toast(t('playError'), true); } });
}
export const PlayButton = ({ card, label }) => (card.audio_path && S.urls[card.audio_path] ? (label
  ? html`<${Button} icon="volume-2" onClick=${() => play(card)}>${t('listen')}<//>`
  : html`<button type="button" class="icon-btn" aria-label=${`${t('listen')} : ${card.front}`} onClick=${() => play(card)}><${Icon} name="volume-2" /></button>`) : null);

export function VoiceBox({ card }) {
  const [state, setState] = useState('idle'); // idle, recording, saving
  const [seconds, setSeconds] = useState(0);
  const [sure, setSure] = useState(false);
  const rec = useRef(null);

  // Fermer la fenêtre pendant un enregistrement coupe le micro et n'enregistre rien.
  const release = () => { clearInterval(rec.current?.timer); rec.current?.stream.getTracks().forEach((x) => x.stop()); };
  useEffect(() => () => { if (rec.current) { rec.current.dropped = true; release(); } }, []);

  const start = async () => {
    if (!('audio_path' in card)) return toast(t('audioOutdated'), true);
    const type = window.MediaRecorder && FORMATS.find((f) => MediaRecorder.isTypeSupported(f));
    if (!type || !navigator.mediaDevices) return toast(t('micUnsupported'), true);
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { console.error(e); return toast(t('micBlocked'), true); }
    player?.pause();
    const recorder = new MediaRecorder(stream, { mimeType: type });
    const session = { stream, recorder, dropped: false };
    const chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = async () => {
      release();
      if (session.dropped) return;
      setState('saving');
      await attempt(() => saveAudio(card, new Blob(chunks, { type: type.split(';')[0] })), t('saved'));
      setState('idle');
    };
    const begun = Date.now();
    session.timer = setInterval(() => {
      const s = Math.floor((Date.now() - begun) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) stop();
    }, 250);
    rec.current = session;
    setSeconds(0); setSure(false); setState('recording');
    recorder.start();
  };
  const stop = () => { if (rec.current.recorder.state === 'recording') rec.current.recorder.stop(); };
  const erase = async () => { setState('saving'); await attempt(() => clearAudio(card), t('deleted')); setState('idle'); setSure(false); };

  return html`<div class="field voice"><span>${t('voice')}</span><div class="btn-row">
    ${state === 'recording' ? html`<${Button} key="stop" kind="recording" icon="square" onClick=${stop}>${t('stopRec', { n: seconds, max: MAX_SECONDS })}<//>`
    : html`<${PlayButton} card=${card} label /><${Button} key="rec" icon="mic" disabled=${state === 'saving'} onClick=${start}>${t(card.audio_path ? 'reRecord' : 'record')}<//>
      ${card.audio_path && html`<${Button} key="del" kind="danger" icon="trash-2" disabled=${state === 'saving'} onClick=${sure ? erase : () => setSure(true)}>${t(sure ? 'confirmDelete' : 'deleteVoice')}<//>`}`}</div></div>`;
}
