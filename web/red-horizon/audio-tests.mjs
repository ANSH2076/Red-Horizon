import test from 'node:test';
import assert from 'node:assert/strict';
import { MissionAudio } from './audio.js';

// A scheduled, connected audio graph double: no speaker hardware exists in Node.
class Param {
  constructor(value = 0) { this.value = value; this.events = []; }
  record(value, time) { assert.ok(Number.isFinite(value) && Number.isFinite(time)); this.events.push({ value, time }); }
  setValueAtTime(value, time) { this.record(value, time); }
  setTargetAtTime(value, time) { this.record(value, time); }
  linearRampToValueAtTime(value, time) { this.record(value, time); }
  exponentialRampToValueAtTime(value, time) { this.record(value, time); }
  cancelScheduledValues(time) { this.events = this.events.filter(event => event.time < time); }
  at(time) { return this.events.filter(event => event.time <= time).at(-1)?.value ?? this.value; }
}
class Node {
  constructor(context, type) { this.context = context; this.type = type; this.outputs = []; context.nodes.push(this); }
  connect(node) { this.outputs.push(node); return node; }
  disconnect() { this.outputs = []; }
  level(time, path = new Set()) {
    if (path.has(this)) return 0;
    const next = new Set(path).add(this);
    if (this.type === 'destination') return 1;
    return (this.gain?.at(time) ?? 1) * this.outputs.reduce((sum, node) => sum + node.level(time, next), 0);
  }
}
class Source extends Node {
  constructor(context, type) { super(context, type); this.frequency = new Param(440); this.playbackRate = new Param(1); this.startAt = Infinity; this.stopAt = Infinity; }
  start(time = 0) { assert.equal(this.startAt, Infinity, 'A source cannot be started twice'); this.startAt = time; }
  stop(time = 0) { this.stopAt = time; }
  get live() { return this.startAt !== Infinity && this.stopAt > this.context.currentTime; }
}
class FakeAudioContext {
  constructor() { this.currentTime = 0; this.sampleRate = 8000; this.state = 'running'; this.nodes = []; this.destination = new Node(this, 'destination'); }
  createGain() { const node = new Node(this, 'gain'); node.gain = new Param(1); return node; }
  createBiquadFilter() { const node = new Node(this, 'filter'); node.frequency = new Param(350); node.Q = new Param(1); return node; }
  createOscillator() { return new Source(this, 'oscillator'); }
  createBufferSource() { return new Source(this, 'buffer'); }
  createBuffer(channels, length) { const data = new Float32Array(length); return { getChannelData: () => data }; }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
  advance(seconds) {
    this.currentTime += seconds;
    for (const node of this.nodes) if (node instanceof Source && node.stopAt <= this.currentTime && node.onended) { const end = node.onended; node.onended = null; end(); }
  }
  get sources() { return this.nodes.filter(node => node instanceof Source); }
  get output() {
    if (this.state !== 'running') return 0;
    return this.sources.filter(source => source.startAt <= this.currentTime && source.live)
      .reduce((sum, source) => sum + source.level(this.currentTime), 0);
  }
}
function fixture() {
  const window = new EventTarget(), document = new EventTarget(); document.hidden = false;
  const contexts = [];
  class AudioContext extends FakeAudioContext { constructor() { super(); contexts.push(this); } }
  const audio = new MissionAudio({ AudioContext, window, document });
  const state = { phase: 'descent', time: 1, phaseTime: 1, paused: false, story: null, opening: { enginePulse: .3, tension: .2, cueSerial: 0 } };
  return { audio, state, window, document, contexts, start() { audio.start(); audio.update(state, false); return contexts[0]; } };
}

test('audio waits for a user start and repeated starts reuse one bounded graph', () => {
  const f = fixture(); f.audio.update(f.state, true);
  assert.equal(f.contexts.length, 0);
  const context = f.start(), count = context.sources.length;
  for (let i = 0; i < 50; i++) f.audio.start();
  assert.equal(f.contexts.length, 1);
  assert.equal(context.sources.length, count);
  assert.ok(count <= 3);
  f.audio.dispose();
});

test('missing or denied AudioContext leaves the whole interface usable', () => {
  for (const AudioContext of [null, class { constructor() { throw new Error('Audio denied'); } }]) {
    const audio = new MissionAudio({ AudioContext, window: null, document: null });
    assert.doesNotThrow(() => { audio.start(); audio.setMuted(true); audio.update({ phase: 'complete' }, true); audio.chime(); audio.cue('radio'); audio.dispose(); });
  }
});

test('thrust raises cabin vibration within a modest, finite output envelope', () => {
  const f = fixture(), context = f.start(), idle = context.output;
  assert.ok(idle > 0, 'A running approach has a quiet cabin bed');
  f.audio.update(f.state, true);
  assert.ok(context.output > idle);
  assert.ok(context.output < .3, 'No full-scale engine blast');
  f.audio.update({ ...f.state, opening: { enginePulse: NaN, tension: Infinity } }, true);
  assert.ok(Number.isFinite(context.output) && context.output < .3);
  f.audio.dispose();
});

test('mute, pause and story reading cancel queued notes and never replay them on resume', () => {
  for (const quiet of ['mute', 'pause', 'story']) {
    const f = fixture(), context = f.start();
    assert.equal(f.audio.cue('arrival', 'queued'), true);
    if (quiet === 'mute') f.audio.setMuted(true);
    else f.audio.update({ ...f.state, paused: quiet === 'pause', story: quiet === 'story' ? { id: 'read' } : null }, false);
    assert.equal(context.output, 0, quiet);
    assert.equal(f.audio.cue('success', 'blocked'), false);
    assert.ok(context.sources.filter(source => source.live).length <= 3, 'Future motif notes must stop as well');
    context.advance(3);
    f.audio.setMuted(false); f.audio.update(f.state, false);
    assert.ok(context.sources.filter(source => source.live).length <= 3, 'Only ambience resumes');
    f.audio.dispose();
  }
});

test('tab blur and visibility silence audio without waiting for the render loop', () => {
  const f = fixture(), context = f.start();
  f.window.dispatchEvent(new Event('blur'));
  assert.equal(context.output, 0);
  f.audio.update(f.state, true); assert.equal(context.output, 0);
  f.window.dispatchEvent(new Event('focus')); f.audio.update(f.state, false);
  assert.ok(context.output > 0);
  f.document.hidden = true; f.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(context.output, 0);
  f.audio.dispose();
});

test('radio serials are sparse, deduplicated and skipped while a story is read', () => {
  const f = fixture(), context = f.start();
  f.state.opening.cue = { id: 'dust-wall', speaker: 'Mira' }; f.state.opening.cueSerial = 1;
  f.audio.update(f.state, false);
  const first = context.sources.length;
  for (let i = 0; i < 200; i++) f.audio.update(f.state, false);
  assert.equal(context.sources.length, first, 'A held message must not retrigger every frame');
  context.advance(2);
  f.state.story = { id: 'read' }; f.state.opening.cueSerial = 2;
  f.audio.update(f.state, false); f.state.story = null; f.audio.update(f.state, false);
  assert.equal(context.sources.length, first, 'An old message must not be queued behind reading');
  f.state.opening.cueSerial = 3; f.audio.update(f.state, false);
  assert.ok(context.sources.length > first);
  f.audio.dispose();
});

test('feedback does not pile up, and a new chapter cancels the old chapter motif', () => {
  const f = fixture(), context = f.start();
  assert.equal(f.audio.cue('success', 'repair'), true);
  const count = context.sources.length;
  assert.equal(f.audio.cue('setback', 'wrong'), false);
  assert.equal(f.audio.cue('success', 'repair'), false);
  assert.equal(context.sources.length, count);
  f.audio.update({ ...f.state, phase: 'garden' }, false);
  assert.ok(context.sources.filter(source => source.live).length <= 3);
  context.advance(2);
  assert.equal(f.audio.cue('setback', 'next-decision'), true);
  f.audio.dispose();
});

test('Earth arrival earns one complete motif; replay can earn it again', () => {
  const f = fixture(), context = f.start();
  f.state.phase = 'complete'; f.state.endingTime = .5; f.audio.update(f.state, false);
  const count = context.sources.length;
  assert.ok(count > 3, 'Earth arrival deserves its own motif');
  for (let i = 0; i < 100; i++) f.audio.update(f.state, false);
  assert.equal(context.sources.length, count);
  context.advance(3);
  f.state.phase = 'descent'; f.state.time = 0; f.audio.update(f.state, false);
  f.state.phase = 'complete'; f.state.endingTime = .5; f.audio.update(f.state, false);
  assert.ok(context.sources.length > count);
  f.audio.dispose();
});

test('a retained landing radio record never chirps again in later chapters or blocks Earth music', () => {
  const f = fixture(), context = f.start();
  f.state.opening.cue = { id: 'touchdown', speaker: 'Mira' }; f.state.opening.cueSerial = 12;
  f.audio.update(f.state, false); context.advance(2);
  const count = context.sources.length;
  f.state.phase = 'leak'; f.audio.update(f.state, false);
  assert.equal(context.sources.length, count, 'Opening records belong to the approach');
  f.state.phase = 'complete'; f.state.endingTime = .5; f.audio.update(f.state, false);
  assert.ok(context.sources.filter(source => source.live).length >= 7, 'All four Earth music notes should be scheduled');
  f.audio.dispose();
});

test('equipment modes have audible consequences and reduced motion keeps a calm bed', () => {
  const f = fixture(), context = f.start();
  const leak = { ...f.state, phase: 'leak', opening: null, leak: { mode: 'off', leakSealed: true } };
  f.audio.update(leak, false); const off = context.output;
  f.audio.update({ ...leak, leak: { mode: 'oxygen', leakSealed: true } }, false);
  assert.ok(context.output > off, 'Running OGA changes the equipment bed');
  f.audio.update({ ...leak, phase: 'radiation', chapter: { stage: 'shelter' }, reducedMotion: true }, false);
  assert.ok(context.output > 0 && context.output < .15);
  f.audio.dispose();
});

test('manual Stage 5 owns its oxygen audio without a duplicate legacy machine bed', () => {
  const f=fixture(),context=f.start();
  const state={...f.state,phase:'leak',opening:null,leak:{task:'oxygen',mode:'off',leakSealed:true}};
  f.audio.update(state,false);const idle=context.output;
  f.audio.update({...state,leak:{...state.leak,mode:'oxygen'}},false);
  assert.equal(context.output,idle);
  f.audio.dispose();
});

test('the actual ice chapter activeTask changes machine sound without requiring model changes', () => {
  const f = fixture(), context = f.start();
  const state = { ...f.state, phase: 'ice', chapter: { activeTask: null } };
  f.audio.update(state, false); const off = context.output;
  state.chapter.activeTask = 'oxygen'; f.audio.update(state, false);
  assert.ok(context.output > off, 'The running ice OGA must be audible');
  f.audio.dispose();
});

test('long sessions cap simultaneous voices and disposal releases sources and listeners', async () => {
  const f = fixture(), context = f.start();
  for (let i = 0; i < 300; i++) {
    f.audio.cue(i % 2 ? 'radio' : 'success', 'event-' + i);
    assert.ok(context.sources.filter(source => source.live).length <= 7);
    context.advance(1.5);
  }
  await f.audio.dispose();
  assert.equal(context.state, 'closed');
  assert.equal(context.sources.filter(source => source.live).length, 0);
  assert.ok(context.nodes.every(node => node.type === 'destination' || node.outputs.length === 0));
  f.window.dispatchEvent(new Event('focus')); f.document.dispatchEvent(new Event('visibilitychange'));
  f.audio.start(); assert.equal(f.contexts.length, 1, 'Disposed sound cannot silently reopen hardware');
});

test('each station sounds only a new task action, with completion replacing an unfinished action cue', () => {
  const signatures = [];
  for (const kind of ['cables', 'signal', 'filter']) {
    const f = fixture(), context = f.start(); f.state.phase = 'interior';
    const challenge = f.state.stationChallenge = { kind, progress: 0, completed: false, feedback: 'Ready', mistakes: 0 };
    f.audio.update(f.state); const baseline = context.sources.length;
    assert.equal(baseline, 3, 'Opening a station is quiet');
    challenge.progress = 1; f.audio.update(f.state);
    assert.ok(context.sources.length > baseline, 'A correct action needs feedback');
    signatures.push(context.sources.slice(baseline).map(source => source.frequency.value).join(','));
    const actionCount = context.sources.length;
    challenge.feedback = 'A new hint';
    for (let i = 0; i < 100; i++) f.audio.update(f.state);
    assert.equal(context.sources.length, actionCount, 'Reading or redrawing feedback is quiet');
    challenge.progress = 2; challenge.completed = true; f.audio.update(f.state);
    assert.equal(context.sources.filter(source => source.live).length, 5, 'Completion replaces a short action cue with one two-note reward');
    context.advance(2); const completeCount = context.sources.length;
    f.audio.update(f.state); assert.equal(context.sources.length, completeCount);
    f.audio.dispose();
  }
  assert.equal(new Set(signatures).size, 3, 'Connections, radio tuning and filter latches have distinct short sounds');
});

test('a new mistake has one gentle descending cue while rapid station changes remain bounded', () => {
  const f = fixture(), context = f.start(); f.state.phase = 'circuit';
  const challenge = f.state.stationChallenge = { kind: 'cables', progress: 0, completed: false, feedback: '', mistakes: 0 };
  f.audio.update(f.state); challenge.mistakes = 1; f.audio.update(f.state);
  const notes = context.sources.slice(3);
  assert.equal(notes.length, 2); assert.ok(notes[0].frequency.value > notes[1].frequency.value);
  for (let i = 0; i < 100; i++) { challenge.progress++; challenge.feedback = 'step ' + i; f.audio.update(f.state); }
  assert.equal(context.sources.length, 5, 'Fast repeated input cannot pile up action cues');
  assert.ok(context.sources.filter(source => source.live).length <= 7);
  f.audio.dispose();
});

test('an error that resets task progress still sounds once instead of disappearing as a silent reset', () => {
  const f = fixture(), context = f.start(); f.state.phase = 'circuit';
  const challenge = f.state.stationChallenge = { kind: 'signal', progress: 2, completed: false, mistakes: 0 };
  f.audio.update(f.state); challenge.progress = 0; challenge.mistakes = 1; f.audio.update(f.state);
  const notes = context.sources.slice(3);
  assert.equal(notes.length, 2); assert.ok(notes[0].frequency.value > notes[1].frequency.value);
  f.audio.dispose();
});

test('station actions during pause, stories, notebook reading, mute or locked audio are never replayed', () => {
  for (const block of ['paused', 'story', 'notebook', 'muted', 'locked']) {
    const f = fixture(), context = f.start(); f.state.phase = 'interior';
    const challenge = f.state.stationChallenge = { kind: 'filter', progress: 0, completed: false, mistakes: 0 };
    f.audio.update(f.state);
    if (block === 'paused') f.state.paused = true;
    if (block === 'story') f.state.story = { id: 'read' };
    if (block === 'notebook') f.document.getElementById = id => id === 'mission-files' ? { open: true } : null;
    if (block === 'muted') f.audio.setMuted(true);
    if (block === 'locked') context.state = 'suspended';
    challenge.progress = 1; f.audio.update(f.state);
    assert.equal(context.sources.length, 3, block + ' must not schedule a delayed sound');
    f.state.paused = false; f.state.story = null; f.document.getElementById = () => null;
    f.audio.setMuted(false); context.state = 'running'; f.audio.update(f.state);
    assert.equal(context.sources.length, 3, block + ' actions stay consumed');
    challenge.progress = 2; f.audio.update(f.state); assert.ok(context.sources.length > 3);
    f.audio.dispose();
  }
});

test('station restore and reset establish a new silent baseline instead of replaying past successes', () => {
  const f = fixture(); f.state.phase = 'circuit';
  f.state.stationChallenge = { kind: 'signal', progress: 1, completed: true, mistakes: 0 };
  f.audio.update(f.state); const context = f.start();
  assert.equal(context.sources.length, 3, 'Enabling sound after progress does not replay it');
  f.state.stationChallenge = { kind: 'signal', progress: 0, completed: false, mistakes: 0 }; f.audio.update(f.state);
  assert.equal(context.sources.length, 3);
  f.state.stationChallenge.progress = 1; f.audio.update(f.state); assert.ok(context.sources.length > 3);
  f.audio.dispose();
});

test('Earth music waits for a running audio context instead of consuming its once-only reward while unlocking', () => {
  const f = fixture(), context = f.start(); context.state = 'suspended';
  f.state.phase = 'complete'; f.state.endingTime = .5; f.audio.update(f.state);
  assert.equal(context.sources.length, 3);
  context.state = 'running'; f.audio.update(f.state);
  assert.equal(context.sources.filter(source => source.live).length, 7);
  const count = context.sources.length; f.audio.update(f.state); assert.equal(context.sources.length, count);
  f.audio.dispose();
});

test('panel repair sounds follow stable tile changes and ignore redraws, damage labels and notebook updates', () => {
  const f = fixture(), context = f.start(); f.state.phase = 'solar';
  f.state.chapter = { view: { tiles: [{ x: 1, y: 2, progress: 0, damaged: true, repaired: false }, { x: 2, y: 2, progress: 0 }] } };
  f.audio.update(f.state); assert.equal(context.sources.length, 3);
  f.state.chapter.view.tiles[0].repaired = true; f.audio.update(f.state);
  const repairedCount = context.sources.length; assert.ok(repairedCount > 3);
  context.advance(2);
  f.state.chapter.view.tiles.reverse(); f.audio.update(f.state);
  assert.equal(context.sources.length, repairedCount, 'Reordering the same tile records is quiet');
  f.state.chapter.view.tiles.find(tile => tile.x === 2).damaged = true; f.audio.update(f.state);
  assert.equal(context.sources.length, repairedCount, 'A data label is not a physical explosion');
  f.document.getElementById = () => ({ open: true });
  f.state.chapter.view.tiles.find(tile => tile.x === 2).repaired = true; f.audio.update(f.state);
  f.document.getElementById = () => null; f.audio.update(f.state);
  assert.equal(context.sources.length, repairedCount, 'Notebook reading never queues repairs');
  f.audio.dispose();
});

test('the renamed crew keep distinct local-radio chirps even when only their first name is supplied', () => {
  const pitches = [];
  for (const speaker of ['Jack', 'Emma', 'Chloe', 'Noah']) {
    const f = fixture(), context = f.start();
    assert.equal(f.audio.cue('radio', speaker, { speaker }), true);
    pitches.push(context.sources[3].frequency.value); f.audio.dispose();
  }
  assert.equal(new Set(pitches).size, 4);
});

test('actual drone landmark scans chirp once while movement, idle time and blocked scans stay quiet', () => {
  const f = fixture(), context = f.start(); f.state.phase = 'explore';
  f.state.chapter = { route: 'short', drone: { x: 0, y: 0 }, landmarks: [{ id: 'a', scanned: false }, { id: 'b', scanned: false }] };
  f.audio.update(f.state);
  for (let i = 0; i < 100; i++) { f.state.chapter.drone.x++; f.state.phaseTime++; f.audio.update(f.state); }
  assert.equal(context.sources.length, 3, 'Flying and waiting are not scans');
  f.state.chapter.landmarks[0].scanned = true; f.audio.update(f.state);
  const count = context.sources.length; assert.equal(count, 5, 'One real scan gives one existing two-note chirp');
  context.advance(2); f.audio.update(f.state); assert.equal(context.sources.length, count);
  f.state.paused = true; f.state.chapter.landmarks[1].scanned = true; f.audio.update(f.state);
  f.state.paused = false; f.audio.update(f.state); assert.equal(context.sources.length, count, 'Blocked scans do not queue');
  f.audio.dispose();
});

test('greenhouse scan-count feedback uses a separate baseline and never replays restored findings', () => {
  const f = fixture(), context = f.start(); f.state.phase = 'greenhouse';
  f.state.chapter = { view: { foundCount: 1, drone: { x: 10, y: 10 } } }; f.audio.update(f.state);
  assert.equal(context.sources.length, 3, 'Restored findings are quiet');
  f.state.chapter.view.foundCount = 2; f.audio.update(f.state); assert.equal(context.sources.length, 5);
  context.advance(2); f.state.phase = 'explore';
  f.state.chapter = { route: 'long', landmarks: [{ scanned: true }, { scanned: true }] }; f.audio.update(f.state);
  assert.equal(context.sources.length, 5, 'A new survey establishes its own silent count');
  f.audio.dispose();
});

test('seal progress reuses the soft latch signature and its completion still earns one reward', () => {
  const f = fixture(), context = f.start(); f.state.phase = 'leak';
  const task = f.state.stationChallenge = { kind: 'seal', progress: 0, completed: false, mistakes: 0 };
  f.audio.update(f.state); task.progress = 1; f.audio.update(f.state);
  assert.equal(context.sources.length, 5); const latch = context.sources.slice(3).map(source => source.frequency.value);
  assert.ok(latch[0] < latch[1], 'Seating a seal gives a soft rising latch cue');
  const count = context.sources.length; for (let i = 0; i < 100; i++) f.audio.update(f.state);
  assert.equal(context.sources.length, count);
  task.completed = true; f.audio.update(f.state); assert.equal(context.sources.filter(source => source.live).length, 5);
  assert.notDeepEqual(context.sources.slice(-2).map(source => source.frequency.value), latch, 'Completion stays distinct from progress');
  f.audio.dispose();
});
