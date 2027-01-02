// Simulates an in-memory singleton owned by server/src (e.g. GameManager).
// Keyed on globalThis so both Express's module copy and Vite's SSR-bundle copy
// share the same state object across HMR and across module instances.
const SYMBOL = Symbol.for('spike.sharedStore');
const store = (globalThis[SYMBOL] ??= {
  instanceToken: `mod_${Math.random().toString(36).slice(2, 10)}`,
  state: { movesBroadcast: 0 },
});

export const instanceToken = store.instanceToken;
export const state = store.state;

export function bumpMoves() {
  state.movesBroadcast += 1;
  return state.movesBroadcast;
}
