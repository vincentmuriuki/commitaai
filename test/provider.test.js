import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveProvider, validateProviderSettings } from '../src/utils/provider.js';

test('provider selection supports explicit, configured, and inferred compatible endpoints', () => {
  assert.equal(resolveProvider({}), 'openai');
  assert.equal(resolveProvider({ provider: 'openai' }, { baseURL: 'http://localhost:11434/v1' }), 'openai-compatible');
  assert.equal(resolveProvider({ provider: 'openai-compatible' }), 'openai-compatible');
});

test('compatible providers require a valid HTTP or HTTPS endpoint', () => {
  assert.doesNotThrow(() => validateProviderSettings('openai-compatible', 'http://localhost:11434/v1'));
  assert.throws(() => validateProviderSettings('openai-compatible'), /requires baseURL/);
  assert.throws(() => validateProviderSettings('openai-compatible', 'file:///tmp/model'), /HTTP or HTTPS/);
  assert.throws(() => validateProviderSettings('other', 'https://example.com'), /Unsupported provider/);
  assert.throws(() => validateProviderSettings('openai', 'https://example.com'), /only be used/);
});
