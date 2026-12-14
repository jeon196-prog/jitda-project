/**
 * 문명정원의 작은 음악 상자.
 * Original pentatonic phrases, synthesized in the browser; no downloaded music.
 * Call unlock() directly from a click / key event before the first sound.
 * Preferences are local to this device, never part of a student's game record.
 */

const STORAGE_KEY = 'civilization-garden-audio-v1';
const DEFAULTS = Object.freeze({bgm: true, sfx: true, volume: 0.35});
const ERA_COLORS = [
  {root: 62, bpm: 66, brightness: 1450},
  {root: 62, bpm: 69, brightness: 1650},
  {root: 60, bpm: 68, brightness: 1750},
  {root: 65, bpm: 70, brightness: 1550},
  {root: 65, bpm: 67, brightness: 1450},
  {root: 62, bpm: 70, brightness: 1800},
  {root: 62, bpm: 72, brightness: 1950},
  {root: 60, bpm: 74, brightness: 2100},
];
// Eight original, spacious phrases. Nulls leave room for reading and thinking.
const MELODY = [
  [7, null, 9, 7, 4, null, 2, null],
  [4, null, 7, 4, 2, null, 0, null],
  [0, null, 2, 4, 7, null, 9, null],
  [7, null, 4, null, 2, null, 0, null],
  [12, null, 9, 7, 4, null, 7, null],
  [9, null, 7, 4, 2, null, 4, null],
  [7, null, 9, 12, 9, null, 7, 4],
  [2, null, 4, null, 0, null, null, null],
];
const BASS = [0, 0, 9, 7, 0, 9, 7, 0];
const EFFECT_NAMES = new Set(['click', 'correct', 'wrong', 'build', 'summon', 'rare', 'advance', 'treasure']);
const frequency = midi => 440 * 2 ** ((midi - 69) / 12);

function cleanPreferences(value, previous = DEFAULTS) {
  const next = {...previous};
  if (!value || typeof value !== 'object') return next;
  if (typeof value.bgm === 'boolean') next.bgm = value.bgm;
  if (typeof value.sfx === 'boolean') next.sfx = value.sfx;
  if (typeof value.volume === 'number' && Number.isFinite(value.volume)) next.volume = Math.min(1, Math.max(0, value.volume));
  return next;
}

/** Dependency injection keeps lifecycle checks possible without a browser. */
export function createAudioController(environment = globalThis) {
  const doc = environment.document;
  let preferences = {...DEFAULTS};
  try { preferences = cleanPreferences(JSON.parse(environment.localStorage?.getItem(STORAGE_KEY) || 'null')); } catch {}
  let context = null, master = null, musicBus = null, effectsBus = null, musicInput = null;
  let unlocked = false, manuallyPaused = false, disposed = false, era = 0;
  let scheduler = null, nextTime = 0, step = 0, resumePending = null;
  const voices = new Set(), lastEffects = new Map();
  const timers = environment.setInterval ? environment : globalThis;
  const hidden = () => !!doc?.hidden;
  const wanted = () => !disposed && unlocked && !manuallyPaused && !hidden() && preferences.volume > 0 && (preferences.bgm || preferences.sfx);
  const supported = () => typeof (environment.AudioContext || environment.webkitAudioContext) === 'function';

  function ramp(param, value, duration = 0.06) {
    if (!param || !context) return;
    const now = context.currentTime;
    try {
      param.cancelScheduledValues(now);
      param.setValueAtTime(param.value, now);
      param.linearRampToValueAtTime(value, now + duration);
    } catch { param.value = value; }
  }

  function updateVolumes() {
    if (!context) return;
    ramp(master.gain, preferences.volume);
    ramp(musicBus.gain, preferences.bgm ? 0.46 : 0);
    ramp(effectsBus.gain, preferences.sfx ? 0.72 : 0);
  }

  function ensureContext() {
    if (context && context.state !== 'closed') return context;
    if (!supported() || disposed) return null;
    try {
      const Context = environment.AudioContext || environment.webkitAudioContext;
      // Safari accepts the ordinary constructor even where options are limited.
      try { context = new Context({latencyHint: 'interactive'}); } catch { context = new Context(); }
      master = context.createGain();
      musicBus = context.createGain();
      effectsBus = context.createGain();
      musicInput = context.createGain();
      master.gain.value = 0;
      musicBus.gain.value = 0;
      effectsBus.gain.value = 0;
      musicInput.connect(musicBus);
      musicBus.connect(master);
      effectsBus.connect(master);
      // A little space, with no feedback loop or long tail after muting.
      if (context.createDelay) {
        const delay = context.createDelay(0.5), wet = context.createGain();
        delay.delayTime.value = 0.23;
        wet.gain.value = 0.12;
        musicInput.connect(delay);
        delay.connect(wet);
        wet.connect(musicBus);
      }
      if (context.createDynamicsCompressor) {
        const limiter = context.createDynamicsCompressor();
        limiter.threshold.value = -16;
        limiter.knee.value = 18;
        limiter.ratio.value = 4;
        limiter.attack.value = 0.006;
        limiter.release.value = 0.2;
        master.connect(limiter);
        limiter.connect(context.destination);
      } else master.connect(context.destination);
      context.addEventListener?.('statechange', onContextState);
      updateVolumes();
      return context;
    } catch {
      try { Promise.resolve(context?.close()).catch(() => {}); } catch {}
      context = null;
      return null;
    }
  }

  function finishVoice(voice) {
    voices.delete(voice);
    for (const node of voice.nodes) { try { node.disconnect(); } catch {} }
  }

  function stopVoices(bus = null) {
    for (const voice of [...voices]) {
      if (bus && voice.bus !== bus) continue;
      try { voice.source.stop(); } catch {}
      finishVoice(voice);
    }
  }

  function tone(midi, time, duration, amplitude, kind = 'pluck', bus = 'music') {
    if (!context || context.state === 'closed' || voices.size >= 96) return;
    const source = context.createOscillator(), envelope = context.createGain();
    const nodes = [source, envelope];
    const hz = frequency(midi), at = Math.max(context.currentTime, time);
    source.type = kind === 'pluck' ? 'triangle' : 'sine';
    source.frequency.setValueAtTime(hz, at);
    if (kind === 'wood') source.frequency.exponentialRampToValueAtTime(hz * 0.68, at + duration);
    if (kind === 'flute') source.detune.setValueAtTime(-3, at);
    const attack = kind === 'flute' ? 0.09 : kind === 'pad' ? 0.18 : 0.009;
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.linearRampToValueAtTime(amplitude, at + Math.min(attack, duration * 0.3));
    if (kind === 'flute' || kind === 'pad') {
      envelope.gain.setValueAtTime(amplitude * 0.8, at + duration * 0.55);
    }
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    if (kind === 'pluck' && context.createBiquadFilter) {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = bus === 'music' ? ERA_COLORS[era].brightness : 2700;
      filter.Q.value = 0.35;
      source.connect(filter);
      filter.connect(envelope);
      nodes.push(filter);
    } else source.connect(envelope);
    envelope.connect(bus === 'music' ? musicInput : effectsBus);
    const voice = {source, nodes, bus};
    voices.add(voice);
    source.onended = () => finishVoice(voice);
    source.start(at);
    source.stop(at + duration + 0.025);
  }

  function pluck(midi, time, duration = 0.95, amplitude = 0.2, bus = 'music') {
    tone(midi, time, duration, amplitude, 'pluck', bus);
    tone(midi + 12, time + 0.003, duration * 0.55, amplitude * 0.12, 'bell', bus);
  }

  function musicStep(index, time) {
    const color = ERA_COLORS[era], bar = Math.floor(index / 8) % 8, beat = index % 8;
    // Each era has its own key / tempo / tone color; the second pass answers softly.
    const secondPass = Math.floor(index / 64) % 2;
    const phrase = MELODY[(bar + (era >= 3 ? 2 : 0)) % 8];
    const note = phrase[beat];
    if (note !== null) {
      if (secondPass && (bar === 1 || bar === 5)) {
        if (beat % 2 === 0) tone(color.root + note, time, 0.78, 0.14, 'flute');
      } else pluck(color.root + note, time, 1.0, 0.22);
    }
    if (beat === 0) {
      pluck(color.root - 12 + BASS[bar], time, 1.8, 0.18);
      if (bar % 2 === 0) {
        tone(color.root - 12, time + 0.02, 2.6, 0.055, 'pad');
        tone(color.root - 5, time + 0.06, 2.4, 0.035, 'pad');
      }
    }
    if ((beat === 0 || beat === 4) && bar !== 7) {
      tone(era >= 5 ? 47 : 44, time + 0.014, 0.14, 0.065, 'wood');
    }
    if (era >= 2 && bar % 2 === 1 && beat === 6) {
      tone(color.root + 12, time, 0.9, 0.05, 'bell');
    }
  }

  function tick() {
    if (!context || context.state !== 'running' || !wanted() || !preferences.bgm) {
      stopMusic();
      return;
    }
    const now = context.currentTime;
    // A throttled tab resumes from now, without playing a backlog of missed notes.
    if (nextTime < now - 0.65) nextTime = now + 0.08;
    let scheduled = 0;
    while (nextTime < now + 0.18 && scheduled < 4) {
      musicStep(step, nextTime);
      nextTime += 30 / ERA_COLORS[era].bpm;
      step = (step + 1) % 128;
      scheduled++;
    }
  }

  function startMusic() {
    if (scheduler !== null || !wanted() || !preferences.bgm || context?.state !== 'running') return;
    nextTime = context.currentTime + 0.09;
    scheduler = timers.setInterval(tick, 100);
    tick();
  }

  function stopMusic() {
    if (scheduler !== null) timers.clearInterval(scheduler);
    scheduler = null;
    stopVoices('music');
  }

  function pauseContext() {
    stopMusic();
    stopVoices('effects');
    if (context && context.state !== 'closed') {
      try { return Promise.resolve(context.suspend()).then(() => true, () => false); } catch {}
    }
    return Promise.resolve(false);
  }

  function resumeContext() {
    if (!wanted() || !context) return Promise.resolve(false);
    if (context.state === 'running') { startMusic(); return Promise.resolve(true); }
    if (resumePending) return resumePending;
    try {
      // Called before any await so Safari retains the initiating user gesture.
      resumePending = Promise.resolve(context.resume()).then(() => {
        resumePending = null;
        if (!wanted()) { void pauseContext(); return false; }
        startMusic();
        return context?.state === 'running';
      }, () => { resumePending = null; return false; });
      return resumePending;
    } catch { resumePending = null; return Promise.resolve(false); }
  }

  function onContextState() {
    if (context?.state === 'running' && wanted()) startMusic();
    else stopMusic();
  }

  function onVisibility() {
    if (hidden()) void pauseContext();
    else if (wanted()) void resumeContext();
  }

  function onPageHide() { void pauseContext(); }
  function onPageShow() { if (wanted()) void resumeContext(); }
  doc?.addEventListener?.('visibilitychange', onVisibility);
  environment.addEventListener?.('pagehide', onPageHide);
  environment.addEventListener?.('pageshow', onPageShow);

  /** Resolve false on unsupported or blocked audio; never rejects. */
  function unlock() {
    if (disposed || hidden()) return Promise.resolve(false);
    unlocked = true;
    manuallyPaused = false;
    if (!preferences.volume || (!preferences.bgm && !preferences.sfx)) return Promise.resolve(false);
    if (!ensureContext()) return Promise.resolve(false);
    return resumeContext();
  }

  function getPreferences() { return {...preferences}; }

  function setPreferences(partial) {
    preferences = cleanPreferences(partial, preferences);
    try { environment.localStorage?.setItem(STORAGE_KEY, JSON.stringify(preferences)); } catch {}
    updateVolumes();
    if (!preferences.bgm) stopMusic();
    if (!preferences.sfx) stopVoices('effects');
    if (!wanted()) void pauseContext();
    else if (ensureContext()) void resumeContext();
    return getPreferences();
  }

  function setEra(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return era;
    const next = Math.min(7, Math.max(0, Math.floor(numeric)));
    if (next !== era) {
      era = next;
      step = 0;
      stopMusic();
      startMusic();
    }
    return era;
  }

  /** extra may be {rarity: 'legendary'} for a brighter rare-character reveal. */
  function playEffect(name, extra = {}) {
    if (!wanted() || !preferences.sfx || !context || (context.state !== 'running' && !resumePending) || !EFFECT_NAMES.has(name)) return false;
    // Effects may be scheduled while resume() is resolving from the same gesture.
    const now = context.currentTime, previous = lastEffects.get(name);
    if (previous !== undefined && now - previous < (name === 'click' ? 0.06 : 0.13)) return false;
    lastEffects.set(name, now);
    const start = now + 0.018, root = ERA_COLORS[era].root;
    const note = (offset, at, duration = 0.42, amp = 0.23, kind = 'bell') => tone(root + offset, start + at, duration, amp, kind, 'effects');
    switch (name) {
      case 'click': note(3, 0, 0.07, 0.09, 'wood'); break;
      case 'correct':
        [12, 16, 19].forEach((pitch, i) => note(pitch, i * 0.11, 0.45, 0.2));
        break;
      case 'wrong':
        note(4, 0, 0.23, 0.12, 'flute');
        note(2, 0.17, 0.3, 0.1, 'flute');
        break;
      case 'build':
        note(-12, 0, 0.10, 0.24, 'wood');
        note(-5, 0.10, 0.1, 0.18, 'wood');
        note(7, 0.20, 0.38, 0.2, 'pluck');
        note(12, 0.29, 0.5, 0.15);
        break;
      case 'summon':
        [0, 4, 7, 12, 16, 19].forEach((pitch, i) => note(pitch, i * 0.11, 0.35 + i * 0.03, 0.14 + i * 0.008, 'pluck'));
        break;
      case 'rare': {
        const legendary = extra === 'legendary' || extra?.rarity === 'legendary';
        const pitches = legendary ? [7, 12, 16, 19, 24, 28, 31] : [7, 12, 16, 19, 24];
        pitches.forEach((pitch, i) => note(pitch, i * 0.10, 0.72, 0.18));
        [0, 7, 12].forEach(pitch => note(pitch, 0.4, 1.0, 0.085, 'pad'));
        break;
      }
      case 'advance':
        [0, 4, 7, 12, 16, 19, 24].forEach((pitch, i) => note(pitch, i * 0.15, 0.75, 0.18, 'pluck'));
        [0, 7, 12].forEach(pitch => note(pitch, 0.9, 1.2, 0.09, 'pad'));
        break;
      case 'treasure':
        [12, 19, 24, 16, 24].forEach((pitch, i) => note(pitch, i * 0.12, 0.8, 0.17));
        note(0, 0.35, 1.1, 0.085, 'pad');
        break;
    }
    return true;
  }

  /** Pause until the next explicit unlock(); ordinary hidden tabs resume on return. */
  function suspend() { manuallyPaused = true; return pauseContext(); }
  function stop() { manuallyPaused = true; step = 0; return pauseContext(); }
  function getStatus() { return {supported: supported(), unlocked, running: context?.state === 'running' && wanted(), era}; }
  function dispose() {
    disposed = true;
    stopMusic();
    stopVoices();
    doc?.removeEventListener?.('visibilitychange', onVisibility);
    environment.removeEventListener?.('pagehide', onPageHide);
    environment.removeEventListener?.('pageshow', onPageShow);
    context?.removeEventListener?.('statechange', onContextState);
    try { return Promise.resolve(context?.close()).then(() => true, () => false); } catch { return Promise.resolve(false); }
  }
  return {unlock, setEra, playEffect, setPreferences, getPreferences, stop, suspend, getStatus, dispose};
}

const sound = createAudioController();
export const {unlock, setEra, playEffect, setPreferences, getPreferences, stop, suspend, getStatus} = sound;
export default sound;
