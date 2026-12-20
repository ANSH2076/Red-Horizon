const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const same = (a, b) => a.x === b.x && a.y === b.y;

/** DOM/Phaser-independent rules; authoritative shared state always lives in GameState. */
export class Spacewalk {
  constructor(state, config) {
    this.state = state;
    this.config = config;
    this.accumulator = 0;
    if (!state.get('stage06')) {
      const tiles = [];
      const grid = config.grid;
      for (let y = 0; y < grid.rows; y++) for (let x = 0; x < grid.columns; x++) {
        if (distance({ x, y }, grid.hatch) <= grid.tetherTiles && !same({ x, y }, grid.hatch)) {
          tiles.push({ x, y, progress: 0 });
        }
      }
      state.set('stage06', {
        phase: 'investigate', position: { ...grid.hatch }, tiles,
        attempts: 0, moveClock: 0, target: null, leftHatch: false, outcome: null,
        connectors: config.hardware.connectors.map(site => ({...site, repaired:false, matched:[false,false,false]})),
        repair: null,
      });
    }
    // Old JSON snapshots acquire the separate simulated faults without losing dust work.
    const saved = state.get('stage06');
    if (!saved.connectors) {
      saved.connectors = config.hardware.connectors.map(site => ({...site, repaired:false, matched:[false,false,false]}));
      saved.repair = null; state.set('stage06', saved);
    }
    if(saved.repair && saved.repair.kind!=='plug'){
      saved.repair=this.#plugBoard(saved.repair.id);state.set('stage06',saved);
    }
  }

  collectClue(clue) {
    if (this.view().phase !== 'investigate') return false;
    if (!['dust', 'output'].includes(clue)) return false;
    this.state.setFlag(clue === 'dust' ? 'panelDustClue' : 'panelOutputClue', true);
    return true;
  }

  diagnose() {
    if (!this.state.flag('panelDustClue') || !this.state.flag('panelOutputClue')) return false;
    if (!this.state.flag('solarDustDiagnosed')) {
      this.state.setFlag('solarDustDiagnosed', true);
      this.state.applyEffects(this.config.effects.diagnosisReward);
    }
    return true;
  }

  start() {
    if (this.view().phase !== 'investigate' || !this.state.flag('solarDustDiagnosed') || !this.state.flag('solarEvaAllClear')) return false;
    if (!this.state.spend(this.config.effects.departureCost)) return false;
    this.#begin();
    return true;
  }

  confirmAllClear() {
    if (this.view().phase !== 'investigate' || !this.state.flag('solarDustDiagnosed')) return false;
    this.state.setFlag('solarEvaAllClear', true); return true;
  }

  #begin() {
    const run = this.state.get('stage06');
    Object.assign(run, { phase: 'active', position: { ...this.config.grid.hatch },
      target: null, repair:null, leftHatch: false, outcome: null, moveClock: 0, attempts: run.attempts + 1 });
    this.accumulator = 0;
    this.state.set('suitOxygen', this.config.suit.capacity);
    this.state.setFlag('stage06Complete', false);
    this.state.set('stage06', run);
  }

  retry() {
    if (this.view().phase !== 'result') return false;
    if (!this.state.spend(this.config.effects.retryCost, this.config.effects.departureCost)) return false;
    this.#begin();
    return true;
  }

  canRetry() { return this.state.canSpend(this.config.effects.retryCost, this.config.effects.departureCost); }

  tetherLength() {
    return this.state.flag('tetherDamaged') ? this.config.grid.damagedTetherTiles : this.config.grid.tetherTiles;
  }

  #reachable(point) {
    return point.x >= 0 && point.x < this.config.grid.columns && point.y >= 0
      && point.y < this.config.grid.rows && distance(point, this.config.grid.hatch) <= this.tetherLength();
  }

  moveTarget(x, y) {
    const run = this.state.get('stage06');
    if (run.phase !== 'active' || !Number.isInteger(x) || !Number.isInteger(y) || !this.#reachable({ x, y })) return false;
    run.target = same(run.position, { x, y }) ? null : { x, y };
    this.state.set('stage06', run);
    return true;
  }

  clearTarget() {
    const run = this.state.get('stage06');
    if (run.phase !== 'active') return;
    run.target = null;
    this.state.set('stage06', run);
  }

  returnHome() {
    const run = this.state.get('stage06');
    if (!['active', 'returning'].includes(run.phase)) return false;
    run.repair = null;
    if (same(run.position, this.config.grid.hatch)) this.#finish(run, false);
    else { run.phase = 'returning'; run.target = { ...this.config.grid.hatch }; }
    this.state.set('stage06', run);
    return true;
  }

  interact(point) {
    const run = this.state.get('stage06');
    if (run.phase !== 'active') return false;
    const board = run.repair;
    if (!board) {
      const site = run.connectors.find(item => same(item, run.position) && !item.repaired);
      if (!site || this.#mustReturn(run)) return false;
      if (point && (Math.abs(point.x-(143+site.x*102))>48 || Math.abs(point.y-(175+site.y*69))>34)) return false;
      run.target = null;
      run.repair = this.#plugBoard(site.id);
    } else {
      if(!board.held){
        if(point&&Math.hypot(point.x-board.plug.x,point.y-board.plug.y)>50){board.message='Grab the loose plug first.';this.state.set('stage06',run);return false;}
        board.held=true;board.message='Guide the plug into the open socket.';
      }else if(point&&Number.isFinite(point.x)&&Number.isFinite(point.y)){
        board.target={x:Math.max(180,Math.min(780,point.x)),y:Math.max(210,Math.min(410,point.y))};
      }
    }
    this.state.set('stage06',run); return true;
  }

  #plugBoard(id){return {kind:'plug',id,plug:{x:320,y:340},socket:{x:650,y:260},held:false,target:null,message:'Grab the loose plug. The circuit is isolated.'};}

  #output(run) {
    const cleaned=run.tiles.filter(tile=>tile.progress>=1).length;
    const cleaningEfficiency=cleaned*100/run.tiles.length;
    const repairedCount=run.connectors.filter(site=>site.repaired).length;
    return {cleaned,cleaningEfficiency,repairedCount,
      efficiency:Math.max(0,cleaningEfficiency-(run.connectors.length-repairedCount)*this.config.hardware.unrepairedLossPercent)};
  }

  #mustReturn(run) {
    return this.state.get('suitOxygen') <= Math.max(this.config.suit.lowOxygen,
      distance(run.position, this.config.grid.hatch) * this.config.timing.moveSeconds
        * this.config.suit.drainPerSecond + this.config.suit.returnReserve);
  }

  #nextStep(run) {
    const target = run.target;
    if (!target || same(run.position, target)) return { dx: 0, dy: 0 };
    const queue = [{ point: run.position, first: null }];
    const seen = new Set([`${run.position.x},${run.position.y}`]);
    for (let index = 0; index < queue.length; index++) {
      const { point, first } = queue[index];
      for (const [dx, dy] of [[1, 0], [0, -1], [0, 1], [-1, 0]]) {
        const next = { x: point.x + dx, y: point.y + dy };
        const id = `${next.x},${next.y}`;
        if (!this.#reachable(next) || seen.has(id)) continue;
        if (same(next, this.config.grid.hatch) && !same(target, this.config.grid.hatch)) continue;
        const direction = first ?? { dx, dy };
        if (same(next, target)) return direction;
        seen.add(id); queue.push({ point: next, first: direction });
      }
    }
    return { dx: 0, dy: 0 };
  }

  #finish(run, rescued) {
    const {efficiency,repairedCount} = this.#output(run);
    const poor = efficiency < this.config.power.shortageBelowPercent || repairedCount < run.connectors.length;
    this.state.set('solarEfficiency', efficiency);
    this.state.setFlag('stage06PoorCleaning', poor);
    this.state.setFlag('powerShortagePending', poor);
    this.state.setFlag('stage06Complete', true);
    if (rescued) {
      this.state.setFlag('stage06EmergencyReturn', true);
      this.state.applyCosts(this.config.effects.emergencyCost);
    }
    Object.assign(run, { phase: 'result', outcome: rescued ? 'rescue' : poor ? 'partial' : 'success',
      position: { ...this.config.grid.hatch }, target: null });
  }

  advance(seconds, input = {}) {
    if (!Number.isFinite(seconds) || seconds < 0) throw new TypeError('Expected finite positive time');
    const run = this.state.get('stage06');
    if (!['active', 'returning'].includes(run.phase)) return;
    if (run.repair) {
      // An isolated physical plug moves continuously. Suit air waits here.
      const board=run.repair,dx=Math.sign(input.dx||0),dy=Math.sign(input.dy||0),travel=260*Math.min(seconds,.05);
      if(board.held){
        if(dx||dy){const length=Math.hypot(dx,dy);board.target=null;board.plug.x+=dx/length*travel;board.plug.y+=dy/length*travel;}
        else if(board.target){const length=Math.hypot(board.target.x-board.plug.x,board.target.y-board.plug.y),move=Math.min(length,travel);if(length){board.plug.x+=(board.target.x-board.plug.x)/length*move;board.plug.y+=(board.target.y-board.plug.y)/length*move;}if(length<=travel)board.target=null;}
        board.plug.x=Math.max(180,Math.min(780,board.plug.x));board.plug.y=Math.max(210,Math.min(410,board.plug.y));
        if(Math.hypot(board.plug.x-board.socket.x,board.plug.y-board.socket.y)<=32){
          const site=run.connectors.find(item=>item.id===board.id);site.repaired=true;site.matched=[true,true,true];run.repair=null;
          this.state.setFlag('solarConnectorsRepaired',run.connectors.every(item=>item.repaired));
        }
      }
      this.state.set('stage06',run);return;
    }
    const step = this.config.timing.simulationStepSeconds;
    this.accumulator += seconds;
    while (this.accumulator + Number.EPSILON >= step && ['active', 'returning'].includes(run.phase)) {
      this.accumulator -= step;
      this.state.drainSuit(step);
      if (this.state.get('suitOxygen') <= 0) { this.#finish(run, true); break; }
      run.moveClock = Math.min(run.moveClock + step, this.config.timing.moveSeconds);
      let dx = Math.sign(input.dx || 0), dy = dx ? 0 : Math.sign(input.dy || 0);
      if (run.phase === 'returning' || (!dx && !dy && run.target)) {
        ({ dx, dy } = this.#nextStep(run));
      } else if (dx || dy) run.target = null;
      if ((dx || dy) && run.moveClock + Number.EPSILON >= this.config.timing.moveSeconds) {
        run.moveClock = 0;
        const next = { x: run.position.x + dx, y: run.position.y + dy };
        if (this.#reachable(next)) {
          run.position = next;
          const tile = run.tiles.find(item=>same(item,next));
          if(tile && run.phase==='active')tile.progress=1;
          if (!same(next, this.config.grid.hatch)) run.leftHatch = true;
          if (run.target && same(next, run.target)) run.target = null;
          if (run.leftHatch && same(next, this.config.grid.hatch)) { this.#finish(run, false); break; }
        }
      }
    }
    this.state.set('stage06', run);
  }

  view() {
    const run = this.state.get('stage06');
    return { ...run, ...this.#output(run),
      tetherUsed: distance(run.position, this.config.grid.hatch), tetherLength: this.tetherLength(),
      returnOxygen: distance(run.position, this.config.grid.hatch) * this.config.timing.moveSeconds
        * this.config.suit.drainPerSecond + this.config.suit.returnReserve,
      mustReturn: this.#mustReturn(run) };
  }
}
