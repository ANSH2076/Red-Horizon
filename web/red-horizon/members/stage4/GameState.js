const RESOURCE_KEYS = ['power', 'oxygen', 'water', 'food', 'fuel', 'crewHealth',
  'scienceScore', 'battery', 'spareParts'];
const answer = (ok, message) => ({ ok, message });

/** Sole owner of shared resources/flags and the Stage 4 rules. No Phaser dependency. */
export class GameState {
  #config;
  #resources;
  #flags;
  #phase = 'briefing';
  #drone;
  #found = new Set();
  #repaired = new Set();
  #result = null;

  constructor(config, incoming = {}) {
    this.#config = structuredClone(config);
    this.#resources = { ...config.initialResources };
    for (const [key, value] of Object.entries(incoming.resources ?? {})) {
      if (!RESOURCE_KEYS.includes(key)) throw new Error(`Unknown resource: ${key}`);
      this.#resources[key] = value;
    }
    for (const key of RESOURCE_KEYS) {
      if (!Number.isFinite(this.#resources[key]) || this.#resources[key] < 0) {
        throw new Error(`Invalid resource: ${key}`);
      }
    }
    this.#resources.battery = Math.min(this.#resources.battery, config.drone.batteryCapacity);
    this.#flags = structuredClone({ ...config.initialFlags, ...incoming.flags });
    this.#drone = { ...config.drone.start };
  }

  get(key) {
    if (!RESOURCE_KEYS.includes(key)) throw new Error(`Unknown resource: ${key}`);
    return this.#resources[key];
  }

  getFlag(key) { return this.#flags[key]; }

  /** Detached campaign handoff; external callers cannot mutate the state through it. */
  snapshot() {
    return structuredClone({ resources: this.#resources, flags: this.#flags });
  }

  view() {
    return structuredClone({
      phase: this.#phase,
      drone: this.#drone,
      clues: this.#config.damage.filter(site => this.#found.has(site.id))
        .map(site => ({ ...site, repaired: this.#repaired.has(site.id) })),
      foundCount: this.#found.size,
      repairedCount: this.#repaired.size,
      result: this.#result,
      canRetry: this.#phase === 'result' && !this.#flags.stage04Accepted &&
        !this.#result.success && this.canAfford(this.#config.costs.retry),
    });
  }

  canAfford(cost) {
    this.#validateEffect(cost, true);
    return Object.entries(cost).every(([key, amount]) => this.#resources[key] >= amount);
  }

  #validateEffect(effect, cost = false) {
    for (const [key, value] of Object.entries(effect)) {
      if (!RESOURCE_KEYS.includes(key) || !Number.isFinite(value) || (cost && value < 0)) {
        throw new Error(`Invalid resource effect: ${key}`);
      }
    }
  }

  #apply(effect) {
    this.#validateEffect(effect);
    if (Object.entries(effect).some(([key, value]) => this.#resources[key] + value < 0)) {
      return false;
    }
    for (const [key, value] of Object.entries(effect)) this.#resources[key] += value;
    return true;
  }

  #pay(cost) {
    if (!this.canAfford(cost)) return false;
    return this.#apply(Object.fromEntries(Object.entries(cost).map(([key, value]) => [key, -value])));
  }

  beginInspection() {
    if (this.#phase !== 'briefing') return answer(false, 'Your inspection has already started.');
    this.#flags.stage04TutorialSeen = true;
    this.#flags.dustStormWarning = true;
    this.#flags.stage04Accepted = false;
    this.#flags.stage04Complete = false;
    this.#flags.stage04DiagnosisMade = false;
    this.#flags.stage04InspectionComplete = false;
    this.#flags.stage04BatteryDepleted = false;
    this.#phase = 'inspection';
    if (this.get('battery') <= 0) return this.endInspection(true);
    return answer(true, 'Fly near a wall, then scan. Every scan uses battery.');
  }

  fly(dx, dy, seconds) {
    if (![dx, dy, seconds].every(Number.isFinite) || seconds < 0 || Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      throw new Error('Invalid drone input');
    }
    if (this.#phase !== 'inspection') return answer(false, 'The drone is parked.');
    const drone = this.#config.drone;
    const moving = dx !== 0 || dy !== 0;
    const rate = drone.idleDrainPerSecond + (moving ? drone.movingDrainPerSecond : 0);
    const elapsed = rate > 0 ? Math.min(seconds, this.get('battery') / rate) : seconds;
    const length = Math.max(1, Math.hypot(dx, dy));
    const bounds = this.#config.world.bounds;
    this.#drone.x = Math.max(bounds.left, Math.min(bounds.right, this.#drone.x + dx / length * drone.speed * elapsed));
    this.#drone.y = Math.max(bounds.top, Math.min(bounds.bottom, this.#drone.y + dy / length * drone.speed * elapsed));
    this.#apply({ battery: -Math.min(this.get('battery'), rate * elapsed) });
    if (this.get('battery') <= Number.EPSILON) {
      this.#apply({ battery: -this.get('battery') });
      return this.endInspection(true);
    }
    return answer(true, '');
  }

  scan() {
    if (this.#phase !== 'inspection') return answer(false, 'You can scan during the flight.');
    if (!this.#pay(this.#config.costs.scan)) return answer(false, 'Not enough battery to scan. End the inspection to use your clues.');
    let count = 0;
    for (const site of this.#config.damage) {
      if (!this.#found.has(site.id) && Math.hypot(site.x - this.#drone.x, site.y - this.#drone.y) <= this.#config.drone.scanRadius) {
        this.#found.add(site.id);
        this.#apply(this.#config.effects.clueFound);
        count++;
      }
    }
    if (this.get('battery') === 0) this.endInspection(true);
    return answer(true, count ? `Found ${count} new clue${count === 1 ? '' : 's'}! Check your clue board.` : 'No new damage in range. Try another part of the wall.');
  }

  endInspection(depleted = false) {
    if (this.#phase !== 'inspection') return answer(false, 'The inspection is already over.');
    this.#phase = 'repair';
    this.#flags.stage04InspectionComplete = true;
    this.#flags.stage04BatteryDepleted = depleted;
    return answer(true, depleted
      ? 'Battery empty. The drone is back safely. Use the clues you found to plan repairs.'
      : 'Drone parked. Use your clues to plan repairs, or keep this outcome.');
  }

  diagnose() {
    if (this.#phase !== 'repair' || this.#found.size === 0) return answer(false, 'Collect a clue with the scanner before making a repair plan.');
    this.#flags.stage04DiagnosisMade = true;
    return answer(true, 'Your clues show gaps in the greenhouse shell. Seal cracks, replace broken panels, and replace lost water. Choose what to fix first.');
  }

  repair(id) {
    const site = this.#config.damage.find(item => item.id === id);
    if (this.#phase !== 'repair' || !this.#flags.stage04DiagnosisMade || !site ||
        !this.#found.has(id) || this.#repaired.has(id)) return answer(false, 'Use a scanned clue to plan this repair first.');
    if (!this.#pay(site.cost)) return answer(false, 'Not enough supplies for that repair. Choose another, or keep this outcome.');
    this.#repaired.add(id);
    return answer(true, `${site.label} repaired. Your remaining supplies are shown above.`);
  }

  finish() {
    if (this.#phase !== 'repair') return answer(false, 'Finish your inspection first.');
    const remaining = this.#config.damage.length - this.#repaired.size;
    this.#flags.greenhouseDamaged = remaining > 0;
    this.#flags.stage04Complete = true;
    this.#result = { success: remaining === 0, remaining, missed: this.#config.damage.length - this.#found.size };
    this.#phase = 'result';
    return answer(true, remaining ? 'Some damage remains. Your plants will grow more slowly later. You can try again or keep this outcome.' : 'All damage repaired! The greenhouse is sealed and your plants are protected.');
  }

  retry() {
    if (!this.view().canRetry) return answer(false, 'Another flight needs more supplies. You can still keep this outcome.');
    this.#pay(this.#config.costs.retry);
    this.#apply({ battery: this.#config.drone.batteryCapacity - this.get('battery') });
    this.#flags.stage04Retries++;
    this.#flags.stage04Complete = false;
    this.#flags.stage04InspectionComplete = false;
    this.#flags.stage04DiagnosisMade = false;
    this.#flags.stage04BatteryDepleted = false;
    this.#result = null;
    this.#drone = { ...this.#config.drone.start };
    this.#phase = 'inspection';
    return answer(true, 'New charge ready. Your repairs, clues and earlier spending are kept. Look for the remaining damage.');
  }

  accept() {
    if (this.#phase !== 'result') return answer(false, 'Finish repairs first.');
    this.#flags.stage04Accepted = true;
    return answer(true, 'Outcome kept for this session. Your choices will matter to the next crew.');
  }
}
