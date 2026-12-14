import test from 'node:test';
import assert from 'node:assert/strict';
import {createAudioController} from '../public/game/audio.mjs';

function mockEnvironment({safari = false, unsupported = false, stored = null, rejectResume = false} = {}) {
  class Events {
    events = new Map();
    addEventListener(name, callback) { this.events.set(name, callback); }
    removeEventListener(name) { this.events.delete(name); }
    emit(name) { this.events.get(name)?.(); }
  }
  class Param {
    value = 0;
    values = [];
    setValueAtTime(value, at) { this.value = value; this.values.push([value, at]); }
    linearRampToValueAtTime(value, at) { this.value = value; this.values.push([value, at]); }
    exponentialRampToValueAtTime(value, at) { this.value = value; this.values.push([value, at]); }
    cancelScheduledValues() {}
  }
  class Node {
    connections = new Set();
    connect(node) { this.connections.add(node); return node; }
    disconnect() { this.connections.clear(); }
  }
  const instances = [], intervals = new Map(), storedValues = new Map();
  if (stored !== null) storedValues.set('civilization-garden-audio-v1', stored);
  let timerId = 0;
  class Context extends Events {
    state = 'suspended';
    currentTime = 0;
    destination = new Node();
    oscillators = [];
    gains = [];
    resumes = 0;
    suspends = 0;
    constructor() { super(); instances.push(this); }
    createGain() { const node = new Node(); node.gain = new Param(); this.gains.push(node); return node; }
    createDelay() { const node = new Node(); node.delayTime = new Param(); return node; }
    createBiquadFilter() { const node = new Node(); node.frequency = new Param(); node.Q = new Param(); return node; }
    createDynamicsCompressor() { const node = new Node(); for (const key of ['threshold', 'knee', 'ratio', 'attack', 'release']) node[key] = new Param(); return node; }
    createOscillator() {
      const node = new Node();
      node.frequency = new Param(); node.detune = new Param();
      node.start = at => { node.startedAt = at; };
      node.stop = at => { node.stoppedAt = at ?? this.currentTime; if (at === undefined) { node.ended = true; node.onended?.(); } };
      this.oscillators.push(node);
      return node;
    }
    resume() {
      this.resumes++;
      if (rejectResume) return Promise.reject(new Error('Autoplay blocked'));
      this.state = 'running'; this.emit('statechange'); return Promise.resolve();
    }
    suspend() { this.suspends++; this.state = 'suspended'; this.emit('statechange'); return Promise.resolve(); }
    close() { this.state = 'closed'; this.emit('statechange'); return Promise.resolve(); }
    advance(seconds) {
      this.currentTime += seconds;
      for (const voice of this.oscillators) if (!voice.ended && voice.stoppedAt <= this.currentTime) { voice.ended = true; voice.onended?.(); }
      for (const callback of [...intervals.values()]) callback();
    }
  }
  const environment = new Events();
  environment.document = new Events();
  environment.document.hidden = false;
  environment.localStorage = {getItem: key => storedValues.get(key) ?? null, setItem: (key, value) => storedValues.set(key, value)};
  environment.setInterval = callback => { intervals.set(++timerId, callback); return timerId; };
  environment.clearInterval = id => intervals.delete(id);
  if (!unsupported) environment[safari ? 'webkitAudioContext' : 'AudioContext'] = Context;
  return {environment, instances, intervals, storedValues};
}

test('audio waits for a gesture and repeated unlocks keep one context and scheduler', async () => {
  const mock = mockEnvironment(), sound = createAudioController(mock.environment);
  sound.setEra(3);
  sound.setPreferences({volume: 0.4});
  assert.equal(mock.instances.length, 0);
  assert.equal(sound.playEffect('correct'), false);
  assert.deepEqual(await Promise.all([sound.unlock(), sound.unlock(), sound.unlock()]), [true, true, true]);
  assert.equal(mock.instances.length, 1);
  assert.equal(mock.intervals.size, 1);
  assert.ok(mock.instances[0].oscillators.length > 0, 'BGM schedules audible source nodes');
  for (let i = 0; i < 20; i++) { sound.setEra(i % 8); await sound.unlock(); }
  assert.equal(mock.intervals.size, 1, 'era changes do not accumulate music timers');
  await sound.dispose();
  assert.equal(mock.intervals.size, 0);
});

test('BGM, effects and volume are independently controlled and stored safely', async () => {
  const mock = mockEnvironment(), sound = createAudioController(mock.environment);
  await sound.unlock();
  sound.setPreferences({bgm: false});
  assert.equal(mock.intervals.size, 0);
  assert.equal(sound.playEffect('correct'), true);
  const context = mock.instances[0];
  sound.setPreferences({sfx: false});
  assert.equal(sound.playEffect('build'), false);
  assert.equal(context.state, 'suspended');
  assert.ok(context.oscillators.every(voice => voice.ended), 'muting cancels already scheduled voices');
  sound.setPreferences({bgm: true, volume: 50});
  assert.equal(sound.getPreferences().volume, 1);
  assert.equal(mock.intervals.size, 1);
  sound.setPreferences({volume: -0.5});
  assert.equal(context.state, 'suspended');
  assert.equal(mock.intervals.size, 0);
  sound.setPreferences({volume: NaN});
  assert.equal(sound.getPreferences().volume, 0);
  const restored = createAudioController(mock.environment);
  assert.deepEqual(restored.getPreferences(), {bgm: true, sfx: false, volume: 0});
  const detachedCopy = restored.getPreferences(); detachedCopy.bgm = false;
  assert.equal(restored.getPreferences().bgm, true);
  await sound.dispose(); await restored.dispose();
});

test('hidden pages silence immediately, return with one timer, and do not catch up missed notes', async () => {
  const mock = mockEnvironment(), sound = createAudioController(mock.environment);
  await sound.unlock();
  const context = mock.instances[0];
  mock.environment.document.hidden = true;
  mock.environment.document.emit('visibilitychange');
  assert.equal(mock.intervals.size, 0);
  assert.equal(context.state, 'suspended');
  assert.equal(sound.playEffect('treasure'), false);
  assert.ok(context.oscillators.every(voice => voice.ended));
  mock.environment.document.hidden = false;
  mock.environment.document.emit('visibilitychange');
  await Promise.resolve();
  assert.equal(mock.intervals.size, 1);
  const before = context.oscillators.length;
  context.advance(3600);
  assert.ok(context.oscillators.length - before < 15, 'one delayed callback never emits an hour of music');
  await sound.stop();
  mock.environment.document.emit('visibilitychange');
  assert.equal(mock.intervals.size, 0, 'manual stop persists when returning to a page');
  await sound.unlock();
  assert.equal(mock.intervals.size, 1);
  await sound.dispose();
});

test('all action cues are finite, rate limited and work independently of BGM', async () => {
  const mock = mockEnvironment(), sound = createAudioController(mock.environment);
  sound.setPreferences({bgm: false});
  await sound.unlock();
  const context = mock.instances[0];
  for (const name of ['click', 'correct', 'wrong', 'build', 'summon', 'rare', 'advance', 'treasure']) {
    const before = context.oscillators.length;
    assert.equal(sound.playEffect(name, {rarity: 'legendary'}), true, name);
    const notes = context.oscillators.slice(before);
    assert.ok(notes.length > 0, `${name} has actual source nodes`);
    assert.ok(notes.every(node => Number.isFinite(node.startedAt) && node.stoppedAt > node.startedAt && node.stoppedAt - node.startedAt < 3), `${name} has bounded notes`);
    assert.equal(sound.playEffect(name), false, `${name} cannot stack on a rapid repeat`);
    context.advance(3);
  }
  assert.equal(sound.playEffect('unknown'), false);
  assert.equal(mock.intervals.size, 0);
  await sound.dispose();
});

test('Safari fallback, unsupported browsers, blocked resume and invalid storage never reject', async () => {
  const safari = mockEnvironment({safari: true, stored: '{broken'});
  const sound = createAudioController(safari.environment);
  assert.deepEqual(sound.getPreferences(), {bgm: true, sfx: true, volume: 0.35});
  assert.equal(await sound.unlock(), true);
  await sound.dispose();
  const unsupported = createAudioController(mockEnvironment({unsupported: true}).environment);
  assert.equal(await unsupported.unlock(), false);
  assert.equal(unsupported.playEffect('correct'), false);
  assert.equal(unsupported.getStatus().supported, false);
  unsupported.setPreferences({bgm: true});
  await unsupported.dispose();
  const blockedMock = mockEnvironment({rejectResume: true});
  const blocked = createAudioController(blockedMock.environment);
  assert.equal(await blocked.unlock(), false);
  assert.equal(blocked.playEffect('correct'), false);
  assert.equal(blockedMock.intervals.size, 0);
  await blocked.dispose();
});

test('turning audio on after a saved mute works in that settings gesture', async () => {
  const mock = mockEnvironment({stored: JSON.stringify({bgm: false, sfx: false, volume: 0.35})});
  const sound = createAudioController(mock.environment);
  assert.equal(await sound.unlock(), false);
  assert.equal(mock.instances.length, 0);
  sound.setPreferences({bgm: true});
  await Promise.resolve();
  assert.equal(mock.instances.length, 1);
  assert.equal(mock.intervals.size, 1);
  await sound.dispose();
});
