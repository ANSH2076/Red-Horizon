// Original procedural sound design. Exterior sounds represent suit/cabin vibration,
// equipment and local radios, not airborne explosions or audible solar particles.
// Lifecycle reference: https://www.w3.org/TR/webaudio/ (retrieved 2026-11-15).
const bounded = (value, fallback = 0) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
export const MISSION_VOLUME = .85;
const NOTES = {
  tap: [[523.25, 0, .04]],
  certificate: [[523.25, 0, .14], [659.25, .1, .14], [783.99, .2, .14], [1046.5, .3, .18]],
  cables: [[440, 0, .09]],
  signal: [[659.25, 0, .065], [880, .105, .075]],
  filter: [[174.61, 0, .11], [261.63, .08, .13]],
  success: [[392, 0, .2], [523.25, .15, .3]],
  setback: [[246.94, 0, .16], [220, .19, .22]],
  landing: [[196, 0, .25], [293.66, .18, .35]],
  storm: [[130.81, 0, .3], [146.83, .35, .3]],
  arrival: [[261.63, 0, .48], [329.63, .34, .5], [392, .68, .55], [523.25, 1.04, .8]]
};

export class MissionAudio {
  constructor({ AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext,
    window = globalThis.window, document = globalThis.document } = {}) {
    this.AudioContext = AudioContext; this.window = window; this.document = document;
    this.ctx = null; this.muted = false; this.disposed = false;
    this.state = null; this.thrust = false; this.phase = null; this.lastTime = 0;
    this.beds = []; this.voices = new Set(); this.seen = new Set();
    this.taskSnapshot = null; this.panelSnapshot = null; this.scanSnapshot = null;
    this.busyUntil = 0; this.arrivalPlayed = false; this.blurred = false;
    this.listeners = [
      [window, 'blur', () => { this.blurred = true; this._apply(); }],
      [window, 'focus', () => { this.blurred = false; }],
      [document, 'visibilitychange', () => { if (document.hidden) this._apply(); }],
      [window, 'pagehide', () => this.dispose()]
    ];
    for (const [target, type, listener] of this.listeners) target?.addEventListener(type, listener);
  }

  // Call only from a user gesture. update() never creates an AudioContext.
  start() {
    if (this.disposed || !this.AudioContext) return false;
    try {
      if (!this.ctx) {
        this.ctx = new this.AudioContext();
        this.master = this.ctx.createGain(); this.master.gain.value = 0;
        this.master.connect(this.ctx.destination);
        const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
        const samples = buffer.getChannelData(0);
        let seed = 7021;
        for (let i = 0; i < samples.length; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          samples[i] = (seed / 4294967296 - .5) * .8;
        }
        for (const frequency of [240, 900, 62]) {
          const source = frequency === 62 ? this.ctx.createOscillator() : this.ctx.createBufferSource();
          const gain = this.ctx.createGain(); gain.gain.value = 0;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass'; filter.frequency.value = frequency === 62 ? 180 : frequency; filter.Q.value = .5;
          this.beds.push({ source, filter, gain });
          if (frequency === 62) { source.type = 'sine'; source.frequency.value = frequency; }
          else { source.buffer = buffer; source.loop = true; }
          source.connect(filter); filter.connect(gain); gain.connect(this.master); source.start();
        }
      }
      this.active = null; this._apply();
      return true;
    } catch {
      // Sound is optional even when a browser refuses a device or graph allocation.
      this._release(); return false;
    }
  }

  setMuted(muted) { this.muted = Boolean(muted); this._apply(); }

  update(state, thrust = false) {
    if (this.disposed || !state) return;
    const changed = this.phase !== state.phase;
    const restarted = state.phase === 'descent' && (changed || (Number.isFinite(state.time) && state.time < this.lastTime));
    if (restarted) { this.seen.clear(); this.arrivalPlayed = false; }
    if (changed || restarted) this._stopCues();
    this.state = state; this.thrust = Boolean(thrust); this.phase = state.phase;
    this.lastTime = Number.isFinite(state.time) ? state.time : this.lastTime;
    this._apply();
    this._taskCues(changed || restarted);

    const opening = state.opening;
    if (state.phase === 'descent' && opening?.cue && Number.isFinite(opening.cueSerial)) {
      const name = opening.cue.id === 'booster-fault' ? 'setback'
        : opening.cue.id === 'booster-restored' ? 'success' : 'radio';
      this.cue(name, 'opening:' + opening.cueSerial, { speaker: opening.cue.speaker });
    }
    if (changed && state.phase === 'surface') this.cue('landing', 'touchdown');
    if (state.phase === 'complete' && !this.arrivalPlayed && !this._quiet() && this.ctx?.state === 'running' && (state.endingTime || 0) >= .25) {
      this.arrivalPlayed = this.cue('arrival', 'earth-arrival');
    }
  }

  chime() { return this.cue('success'); }

  celebrate() { this._stopCues(); return this.cue('certificate', 'completion-certificate'); }

  // Stable keys prevent a held message/action from repeating. Busy cues are dropped,
  // never queued behind a story, pause or another action. One motif, at most 4 notes.
  cue(name, key = null, { speaker = '' } = {}) {
    if (!this.ctx || this.disposed) return false;
    if (key !== null) {
      const id = this.phase + ':' + key;
      if (this.seen.has(id)) return false;
      this.seen.add(id);
      if (this.seen.size > 64) this.seen.delete(this.seen.values().next().value);
    }
    if (this._quiet() || this.ctx.state !== 'running' || this.ctx.currentTime < this.busyUntil) return false;
    const pitch = /Engineer|Jack/.test(speaker) ? 659.25 : /Botanist|Chloe/.test(speaker) ? 783.99
      : /Scientist|Science|Noah/.test(speaker) ? 698.46 : /Earth/.test(speaker) ? 523.25 : 587.33;
    const notes = name === 'radio' ? [[pitch, 0, .065], [pitch * .75, .105, .075]] : NOTES[name];
    if (!notes) return false;
    this._stopCues();
    const now = this.ctx.currentTime, peak = name === 'radio' ? .025 : name === 'arrival' ? .06 : .04;
    for (const [frequency, offset, duration] of notes) {
      const source = this.ctx.createOscillator(), gain = this.ctx.createGain();
      const voice = { source, gain }, start = now + offset, end = start + duration;
      this.voices.add(voice);
      source.type = 'sine'; source.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(peak, start + .025);
      gain.gain.setTargetAtTime(0, start + duration * .45, duration * .18);
      source.connect(gain); gain.connect(this.master);
      source.onended = () => { source.disconnect(); gain.disconnect(); this.voices.delete(voice); };
      source.start(start); source.stop(end);
      this.busyUntil = Math.max(this.busyUntil, end + .25);
    }
    return true;
  }

  _taskCues(reset) {
    const s = this.state, challenge = s.stationChallenge;
    let sound = '', completed = false;
    const previous = reset ? null : this.taskSnapshot;
    this.taskSnapshot = challenge && ['cables', 'signal', 'filter', 'seal'].includes(challenge.kind)
      ? { id: challenge.id ?? challenge.kind, kind: challenge.kind,
        progress: Number.isFinite(challenge.progress) ? challenge.progress : 0,
        mistakes: Number.isFinite(challenge.mistakes) ? challenge.mistakes : 0, completed: Boolean(challenge.completed) } : null;
    const current = this.taskSnapshot;
    if (previous && current && previous.id === current.id && previous.kind === current.kind
      && current.mistakes >= previous.mistakes && !(previous.completed && !current.completed)) {
      if (current.completed && !previous.completed) { sound = 'success'; completed = true; }
      else if (current.mistakes > previous.mistakes) sound = 'setback';
      else if (current.progress > previous.progress) sound = current.kind === 'seal' ? 'filter' : current.kind;
    }

    const oldScan = reset ? null : this.scanSnapshot;
    const count = s.phase === 'explore' && Array.isArray(s.chapter?.landmarks)
      ? s.chapter.landmarks.filter(point => point.scanned).length
      : s.phase === 'greenhouse' ? s.chapter?.view?.foundCount : null;
    this.scanSnapshot = Number.isFinite(count) ? { id: s.phase + ':' + (s.chapter?.route || ''), count } : null;
    if (!sound && oldScan && this.scanSnapshot && oldScan.id === this.scanSnapshot.id && count > oldScan.count) sound = 'signal';

    const oldPanels = reset ? null : this.panelSnapshot;
    this.panelSnapshot = s.phase === 'solar' && Array.isArray(s.chapter?.view?.tiles)
      ? new Map(s.chapter.view.tiles.map((tile, index) => [tile.id ?? (Number.isFinite(tile.x) && Number.isFinite(tile.y) ? tile.x + ':' + tile.y : index),
        { repaired: Boolean(tile.repaired), clean: tile.progress >= 1 }])) : null;
    if (!sound && oldPanels && this.panelSnapshot) {
      for (const [id, panel] of this.panelSnapshot) {
        const old = oldPanels.get(id);
        if (old && ((!old.repaired && panel.repaired) || (!old.clean && panel.clean))) {
          sound = panel.repaired && !old.repaired ? 'cables' : 'success'; break;
        }
      }
    }
    // Snapshots advance even while quiet or locked, so old actions never queue up.
    if (sound && !this._quiet() && this.ctx?.state === 'running') {
      if (completed) this._stopCues();
      this.cue(sound);
    }
  }

  _quiet() {
    const s = this.state;
    return this.disposed || this.muted || this.blurred || Boolean(this.document?.hidden)
      || !s || s.phase === 'title' || Boolean(s.paused || s.story || s.notebookOpen)
      || Boolean(this.document?.getElementById?.('mission-files')?.open);
  }

  _set(param, value, immediate = false) {
    const now = this.ctx.currentTime;
    // Cancel obsolete targets so frame-rate updates cannot accumulate automation.
    param.cancelScheduledValues(now);
    if (immediate) param.setValueAtTime(value, now);
    else param.setTargetAtTime(value, now, .09);
  }

  _apply() {
    if (!this.ctx || !this.master) return;
    const quiet = this._quiet(), live = !quiet;
    if (quiet) { this._set(this.master.gain, 0, true); this._stopCues(); }
    else this._set(this.master.gain, MISSION_VOLUME);
    if (this.active !== live) {
      this.active = live;
      const operation = live ? this.ctx.resume() : this.ctx.suspend();
      operation?.catch(() => {});
    }
    if (quiet) return;

    const s = this.state, phase = s.phase, reduced = Boolean(s.reducedMotion);
    const outdoors = ['surface', 'solar', 'explore'].includes(phase);
    const flight = phase === 'descent' || phase === 'takeoff';
    const oxygen = (phase === 'leak' && s.leak?.task === undefined && s.leak?.mode === 'oxygen')
      || (phase === 'ice' && s.chapter?.activeTask === 'oxygen')
      || (phase === 'interior' && s.power === 'air' && s.tasks?.airFixed);
    const working = oxygen || Boolean(s.chapter?.activeTask && s.chapter.activeTask !== 'solar');
    const storm = phase === 'radiation' || phase === 'storm';
    const pulse = reduced ? 0 : bounded(s.opening?.enginePulse);
    // Slow room tension is a fictional score under ventilation, never a dose alarm.
    const tension = storm && !reduced ? .002 * (1 + Math.sin((s.phaseTime || 0) * .75)) : 0;
    const levels = flight
      ? [.018 + (this.thrust || phase === 'takeoff' ? .1 : 0) + pulse * .022, .007, .012]
      : phase === 'complete' ? [0, 0, .009]
        : outdoors ? [.008, .007, .005]
          : [.003, oxygen ? .026 : .013, (working ? .025 : storm ? .018 : .012) + tension];
    this.beds.forEach((bed, index) => this._set(bed.gain.gain, levels[index]));
    this._set(this.beds[0].filter.frequency, flight ? 220 + (this.thrust ? 160 : 0) : 240);
    this._set(this.beds[2].source.frequency, oxygen ? 92 : storm ? 65.41 : working ? 78 : 62);
  }

  _stopCues() {
    for (const { source, gain } of this.voices) {
      source.onended = null;
      try { source.stop(this.ctx.currentTime); } catch { /* A browser may already have ended this note. */ }
      source.disconnect(); gain.disconnect();
    }
    this.voices.clear(); this.busyUntil = 0;
  }

  _release() {
    this._stopCues();
    for (const { source, gain, filter } of this.beds) {
      try { source.stop(); } catch { /* A partial graph may not have started. */ }
      source.disconnect(); gain.disconnect(); filter.disconnect();
    }
    this.beds = []; this.master?.disconnect(); this.master = null;
    const context = this.ctx; this.ctx = null;
    try { return context?.close()?.catch(() => {}); } catch { return undefined; }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const [target, type, listener] of this.listeners) target?.removeEventListener(type, listener);
    this.listeners = []; this.seen.clear(); this.state = null; this.taskSnapshot = null; this.panelSnapshot = null; this.scanSnapshot = null;
    return this._release();
  }
}
