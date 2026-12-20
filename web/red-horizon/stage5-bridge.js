import { createLeakState, updateLeak, interactLeak } from './stage5.js';

// The shared engine owns movement and pause. Ansh's stage owns its resources.
export function advanceLeakChapter(game, dt, input = {}) {
  const state = game.state;
  if (state.phase !== 'leak') return;
  if (!state.leak) {
    state.leak = createLeakState();
    state.leakCheckpoint = state.leak.checkpoint;
    game.saveCheckpoint('leak:arrival');
  }
  state.leak.paused = state.paused;
  if (state.paused) return;
  if (input.interact) interactLeak(state.leak, state.player);
  updateLeak(state.leak, dt, { use: Boolean(input.use) }, state.player);
  state.player.carrying = state.leak.patchCarried ? 'patch' : null;
  state.prompt = state.leak.prompt;
  state.message = state.leak.message;
  state.messageTime = state.leak.messageTime;
  state.air = state.leak.oxygen;
  state.battery = state.leak.battery;
  if (state.leak.checkpoint !== state.leakCheckpoint) {
    state.leakCheckpoint = state.leak.checkpoint;
    game.saveCheckpoint('leak:' + state.leak.checkpoint);
  }
  if (state.leak.phase === 'complete') game.finishLeak();
}
