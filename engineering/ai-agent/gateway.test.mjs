import test from 'node:test';
import assert from 'node:assert/strict';
import { createGateway, chooseFreeModel, isSensitiveText } from './gateway.mjs';
const request = (text, extra = {}) => ({ role: 'reviewer', text, modelIds: ['example/demo:free'], ...extra });
const day = () => new Date('2026-01-01T00:00:00Z');

test('selection excludes paid labels and respects eligible preference', () => {
  assert.equal(chooseFreeModel(['vendor/paid', 'vendor/demo:free'], 'vendor/paid'), 'vendor/demo:free');
});
test('rejects unauthorized role and unsupported command', async () => {
  const run = createGateway();
  assert.equal((await run(request('hello', { role: 'guest' }))).code, 'FORBIDDEN');
  assert.equal((await run(request('/delete record'))).code, 'UNSUPPORTED_TOOL');
});
test('routes break-even and margin to deterministic tools', async () => {
  const run = createGateway();
  assert.equal((await run(request('/bep 1200 50 30'))).result.units, 60);
  assert.equal((await run(request('/margin 1000 650'))).result.marginPct, 35);
  assert.equal((await run(request('/bep 1200 20 30'))).code, 'INVALID_TOOL_INPUT');
});
test('sensitive text never reaches injected provider', async () => {
  let calls = 0;
  const run = createGateway({ provider: async () => { calls++; return 'mock'; } });
  assert.equal(isSensitiveText('password example'), true);
  assert.equal((await run(request('password example'))).code, 'SENSITIVE_INPUT');
  assert.equal(calls, 0);
});
test('rejects unavailable provider and paid-only catalog', async () => {
  assert.equal((await createGateway()(request('hello'))).code, 'PROVIDER_UNAVAILABLE');
  const run = createGateway({ provider: async () => 'mock' });
  assert.equal((await run(request('hello', { modelIds: ['example/paid'] }))).code, 'NO_ELIGIBLE_MODEL');
});
test('quota is enforced and resets on next UTC day', async () => {
  let calls = 0;
  const run = createGateway({ dailyLimit: 1, provider: async () => { calls++; return 'synthetic response'; } });
  assert.equal((await run(request('hello'), day)).ok, true);
  assert.equal((await run(request('hello'), day)).code, 'QUOTA_EXHAUSTED');
  assert.equal((await run(request('hello'), () => new Date('2026-01-02T00:00:00Z'))).ok, true);
  assert.equal(calls, 2);
});
test('provider failure and empty response fail closed', async () => {
  const broken = createGateway({ provider: async () => { throw Error('test'); } });
  assert.equal((await broken(request('hello'))).code, 'PROVIDER_FAILURE');
  const empty = createGateway({ provider: async () => '' });
  assert.equal((await empty(request('hello'))).code, 'INVALID_PROVIDER_RESPONSE');
});
