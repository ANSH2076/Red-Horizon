export const FLAG_DEFAULTS = Object.freeze({
  tetherDamaged: false,
  panelDustClue: false,
  panelOutputClue: false,
  solarDustDiagnosed: false,
  solarEvaAllClear: false,
  solarConnectorsRepaired: false,
  stage06TutorialSeen: false,
  stage06ScienceSeen: false,
  stage06Complete: false,
  stage06PoorCleaning: false,
  powerShortagePending: false,
  stage06EmergencyReturn: false,
});

/** Sole owner of shared resources, flags, result data and solar generation. */
export class GameState {
  #data;
  constructor(config, overrides = {}) {
    this.config = config;
    this.#data = {
      ...config.initialResources,
      suitOxygen: 0,
      solarEfficiency: 0,
      flags: { ...FLAG_DEFAULTS },
      stage06: null,
    };
    for (const [key, value] of Object.entries(overrides)) {
      if (key === 'flags') {
        for (const [flag, enabled] of Object.entries(value)) this.setFlag(flag, enabled);
      } else this.set(key, value);
    }
  }

  get(key) {
    if (!(key in this.#data)) throw new Error(`Unknown state key: ${key}`);
    return structuredClone(this.#data[key]);
  }

  set(key, value) {
    if (key === 'stage06') { this.#data.stage06 = structuredClone(value); return; }
    if (!(key in this.#data) || typeof this.#data[key] !== 'number' || !Number.isFinite(value)) {
      throw new TypeError(`Expected a known finite resource: ${key}`);
    }
    const maximum = key === 'solarEfficiency' ? 100
      : key === 'suitOxygen' ? this.config.suit.capacity : this.config.resourceMaximum;
    this.#data[key] = Math.max(0, Math.min(maximum, value));
  }

  flag(key) {
    if (!(key in FLAG_DEFAULTS)) throw new Error(`Unknown flag: ${key}`);
    return this.#data.flags[key];
  }

  setFlag(key, value) {
    if (!(key in FLAG_DEFAULTS) || typeof value !== 'boolean') throw new TypeError(`Invalid flag: ${key}`);
    this.#data.flags[key] = value;
  }

  #validateEffect(key, value) {
    if (!(key in this.config.initialResources) || !Number.isFinite(value)) {
      throw new TypeError(`Invalid resource effect: ${key}`);
    }
  }

  combinedCost(...costs) {
    const total = {};
    for (const cost of costs) for (const [key, value] of Object.entries(cost)) {
      this.#validateEffect(key, value);
      if (value < 0) throw new TypeError('Costs must be non-negative');
      total[key] = (total[key] ?? 0) + value;
    }
    return total;
  }

  canSpend(...costs) {
    return Object.entries(this.combinedCost(...costs)).every(([key, cost]) => this.#data[key] >= cost);
  }

  spend(...costs) {
    const total = this.combinedCost(...costs);
    if (!this.canSpend(total)) return false;
    this.applyCosts(total);
    return true;
  }

  applyCosts(cost) {
    const validated = this.combinedCost(cost);
    for (const [key, value] of Object.entries(validated)) this.set(key, this.get(key) - value);
  }

  applyEffects(effects) {
    for (const [key, delta] of Object.entries(effects)) this.#validateEffect(key, delta);
    for (const [key, delta] of Object.entries(effects)) this.set(key, this.get(key) + delta);
  }

  drainSuit(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) throw new TypeError('Expected positive time');
    this.set('suitOxygen', this.get('suitOxygen') - seconds * this.config.suit.drainPerSecond);
  }

  getPowerGeneration() {
    return this.config.power.generationAtFull * this.get('solarEfficiency') / 100;
  }

  generatePower(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) throw new TypeError('Expected positive time');
    this.set('power', this.get('power') + this.getPowerGeneration() * seconds);
  }

  snapshot() { return { ...structuredClone(this.#data), solarGenerationPerSecond: this.getPowerGeneration() }; }
}
