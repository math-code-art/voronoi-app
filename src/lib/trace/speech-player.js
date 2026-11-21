/** Sentence-sized utterances, one owner, stale-event guards, and no automatic start. */
export function speechChunks(text, limit = 260) {
  const sentences = text.match(/.+?(?:[.!?](?=\s|$)|$)/g) || [];
  const chunks = [];
  let chunk = '';
  for (const sentence of sentences) {
    for (const word of sentence.trim().split(/\s+/)) {
      if (chunk.length + word.length + 1 > limit && chunk) { chunks.push(chunk); chunk = ''; }
      chunk += `${chunk ? ' ' : ''}${word}`;
    }
    if (chunk) { chunks.push(chunk); chunk = ''; }
  }
  return chunks;
}

/** Explicit section boundaries survive sentence chunking; never send SSML to a voice. */
export function speechQueue(plan) {
  const segments = typeof plan === 'string' ? [{ text: plan, pauseAfterMs: 0 }] : plan?.segments || [];
  return segments.flatMap(segment => {
    const chunks = speechChunks(segment.text);
    return chunks.map((text, i) => ({
      text,
      pauseAfterMs: i === chunks.length - 1
        ? Math.min(600, Math.max(0, Number(segment.pauseAfterMs) || 0))
        : /[.!?]$/.test(text) ? 140 : 60,
    }));
  });
}
export function createSpeechPlayer({ engine = globalThis.speechSynthesis, Utterance = globalThis.SpeechSynthesisUtterance, onState = () => {}, timeout = 10000, now = () => performance.now() } = {}) {
  const supported = !!(engine && Utterance && engine.speak && engine.cancel);
  let state = supported ? 'idle' : 'unavailable', epoch = 0, active = null, queue = [], index = 0;
  let timer = null, gapTimer = null, gap = null, rate = 1, restart = false, disposed = false, voice = null, activeStarted = false;
  let voices = [];
  const refreshVoices = () => { try { voices = engine?.getVoices?.() || []; } catch { voices = []; } };
  refreshVoices();
  engine?.addEventListener?.('voiceschanged', refreshVoices);
  function emit(next, message = '') { if (disposed) return; state = next; onState({ state, message }); }
  function detach() {
    clearTimeout(timer); timer = null;
    if (active) active.onstart = active.onend = active.onerror = null;
    active = null; activeStarted = false;
  }
  function cancel() {
    epoch++; detach();
    clearTimeout(gapTimer); gapTimer = null; gap = null;
    if (supported) {
      engine.cancel();
      // Some engines retain the paused flag after cancel, including across step changes.
      if (engine.paused) engine.resume?.();
    }
  }
  function stop(message = '') {
    cancel(); queue = []; index = 0; restart = false;
    emit(supported ? 'idle' : 'unavailable', supported ? message : 'Read Aloud is unavailable in this browser. The complete explanation and math remain available below.');
  }
  function fail() { cancel(); emit('error', 'Speech could not play. Try Replay, or read the explanation below.'); }
  function watchStart(utterance, mine) {
    clearTimeout(timer);
    timer = setTimeout(() => { if (mine === epoch && active === utterance && !activeStarted && state !== 'paused') fail(); }, timeout);
  }
  function armGap() {
    const current = gap, mine = epoch;
    current.due = now() + current.remaining;
    gapTimer = setTimeout(() => {
      if (mine !== epoch || gap !== current || state === 'paused' || disposed) return;
      gapTimer = null; gap = null; speak();
    }, current.remaining);
  }
  function advance(pauseAfterMs) {
    index++;
    if (!queue[index]) { emit('ended', 'Reading finished.'); return; }
    gap = { remaining: pauseAfterMs, due: 0 };
    // If an engine ends while paused, this is still a completed sentence, not a restart.
    if (state !== 'paused') armGap();
  }
  function speak() {
    if (disposed || !queue[index]) { emit('ended', 'Reading finished.'); return; }
    const mine = epoch;
    try {
      active = new Utterance(queue[index].text); active.rate = rate; active.lang = voice?.lang || 'en';
      if (voice) active.voice = voice;
      const utterance = active;
      utterance.onstart = () => {
        if (mine !== epoch || active !== utterance || disposed) return;
        activeStarted = true; clearTimeout(timer);
        if (state !== 'paused') emit('playing', 'Reading this step.');
      };
      utterance.onend = () => {
        if (mine !== epoch || active !== utterance || disposed) return;
        const delay = queue[index].pauseAfterMs;
        detach(); advance(delay);
      };
      utterance.onerror = () => { if (mine === epoch && active === utterance && !disposed) fail(); };
      watchStart(utterance, mine);
      engine.speak(utterance);
    } catch { fail(); }
  }
  function play(plan, speed = rate) {
    if (!supported || disposed) return;
    cancel(); rate = [0.85, 1, 1.15].includes(speed) ? speed : 1;
    queue = speechQueue(plan); index = 0; restart = false;
    refreshVoices();
    // Honor the device's English default, then prefer a local English voice. No name assumptions.
    // Pin the selection for this playback so a late voiceschanged does not switch mid-explanation.
    voice = voices.find(v => /^en\b/i.test(v.lang) && v.default)
      || voices.find(v => /^en\b/i.test(v.lang) && v.localService)
      || voices.find(v => /^en\b/i.test(v.lang)) || null;
    emit('starting', 'Starting speech…'); speak();
  }
  function pause() {
    if (!['starting', 'playing'].includes(state)) return;
    if (gap) {
      gap.remaining = Math.max(0, gap.due - now());
      clearTimeout(gapTimer); gapTimer = null;
      emit('paused', 'Reading paused.'); return;
    }
    clearTimeout(timer);
    try { engine.pause?.(); } catch {}
    restart = !engine.paused;
    if (restart) cancel();
    emit('paused', restart ? 'Paused. Resume repeats the current sentence on this browser.' : 'Reading paused.');
  }
  function resume() {
    if (state !== 'paused') return;
    if (gap) { emit('playing', 'Reading this step.'); armGap(); return; }
    emit('starting', 'Resuming speech…');
    if (restart) { restart = false; speak(); return; }
    try {
      engine.resume();
      if (activeStarted) emit('playing', 'Reading this step.');
      else watchStart(active, epoch);
    } catch { cancel(); speak(); }
  }
  return { play, pause, resume, stop, get state() { return state; }, get supported() { return supported; }, dispose() { stop(); disposed = true; engine?.removeEventListener?.('voiceschanged', refreshVoices); } };
}
