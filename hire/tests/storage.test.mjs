import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, createOrder } from '../demo/model.mjs';
import { loadDemoState, saveDemoState } from '../demo/storage.mjs';

test('denied storage access loads an explicitly nonpersistent demo', () => {
  const denied = () => { throw new Error('SecurityError'); };
  assert.deepEqual(loadDemoState(denied), { state: createInitialState(), persisted: false });
  assert.equal(saveDemoState(createInitialState(), denied), false);
});
test('quota failure returns false without changing state', () => {
  const state = createInitialState();
  const storage = () => ({ setItem() { throw new Error('QuotaExceededError'); } });
  assert.equal(saveDemoState(state, storage), false);
  assert.deepEqual(state, createInitialState());
});
test('persisted order and inventory survive a save/load round trip', () => {
  let value = null;
  const storage = () => ({ getItem: () => value, setItem: (_, data) => { value = data; } });
  const { state } = createOrder(createInitialState(), { customer: 'Fictional customer', lines: [{ productId: 'sku-a01', qty: 1 }] });
  assert.equal(saveDemoState(state, storage), true);
  assert.deepEqual(loadDemoState(storage), { state, persisted: true });
});
test('corrupt stored JSON resets safely', () => {
  const storage = () => ({ getItem: () => '{invalid' });
  assert.deepEqual(loadDemoState(storage).state, createInitialState());
});
