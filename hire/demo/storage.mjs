import { createInitialState, hydrateState, STORAGE_KEY } from './model.mjs';

/** Storage is optional for the fictional browser demo. Never treat it as secure. */
export function loadDemoState(getStorage = () => globalThis.localStorage) {
  try {
    return { state: hydrateState(getStorage().getItem(STORAGE_KEY)), persisted: true };
  } catch {
    return { state: createInitialState(), persisted: false };
  }
}

export function saveDemoState(state, getStorage = () => globalThis.localStorage) {
  try {
    getStorage().setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
