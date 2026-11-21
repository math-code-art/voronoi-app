import { narration } from './narration.js';
import { createSpeechPlayer } from './speech-player.js';

export function readAloud(root) {
  const find = name => root.querySelector(`[data-speech-${name}]`);
  let model = null, fingerprint = '', detailed = false, rate = 1, disposing = false, played = false;
  try { const saved = Number(localStorage.getItem('vorolens-speech-rate')); if ([0.85, 1, 1.15].includes(saved)) rate = saved; } catch {}
  const player = createSpeechPlayer({ onState: ({ state, message }) => {
    if (disposing) return;
    const focused = document.activeElement;
    const active = ['starting', 'playing', 'paused'].includes(state);
    root.dataset.speechState = state;
    find('pause').hidden = !active;
    find('pause').textContent = state === 'paused' ? 'Resume' : 'Pause';
    find('stop').hidden = !active;
    find('replay').hidden = !played || state === 'unavailable';
    if (['pause', 'stop', 'replay'].some(name => focused === find(name) && focused.hidden)) find('play').focus({preventScroll:true});
    if (find('status').textContent !== message) find('status').textContent = message;
  } });
  find('speed').value = String(rate);
  function play(math) {
    if (!model) return;
    detailed = math; played = true;
    const revealNote = root.querySelector('#trace-reveal-note');
    const current = revealNote && !revealNote.hidden ? {...model, overlayDescription: revealNote.textContent} : model;
    player.play(narration(current, detailed), rate);
  }
  find('play').onclick = () => play(false);
  find('detail').onclick = () => play(true);
  find('pause').onclick = () => player.state === 'paused' ? player.resume() : player.pause();
  find('stop').onclick = () => player.stop('Reading stopped.');
  find('replay').onclick = () => play(detailed);
  find('speed').onchange = event => {
    rate = Number(event.target.value);
    try { localStorage.setItem('vorolens-speech-rate', String(rate)); } catch {}
    player.stop('Speed changed. Press Listen or Replay to start.');
  };
  if (!player.supported) {
    find('play').disabled = true; find('detail').disabled = true;
    find('status').textContent = 'Read Aloud is unavailable in this browser. The complete explanation and math remain available below.';
  }
  const stop = () => { played = false; player.stop(); };
  const hidden = () => { if (document.hidden) stop(); };
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', hidden);
  return {
    stop,
    update(value) {
      const next = JSON.stringify(value);
      if (next !== fingerprint) { played = false; player.stop(); }
      fingerprint = next; model = value;
      find('detail').hidden = !value.math || !(value.math.how.length || value.math.equations.length || value.math.why.length);
    },
    dispose() { disposing = true; player.dispose(); window.removeEventListener('pagehide', stop); document.removeEventListener('visibilitychange', hidden); },
  };
}
