import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCommitMessage } from '../src/utils/format.js';

test('formatCommitMessage removes markdown fences and surrounding whitespace', () => {
  assert.equal(formatCommitMessage('```text\nfeat(cli): add review\n```'), 'feat(cli): add review');
});

test('formatCommitMessage preserves a body and rejects empty or overlong subjects', () => {
  assert.equal(formatCommitMessage('fix: handle timeout\n\nExplain the retry behavior.'), 'fix: handle timeout\n\nExplain the retry behavior.');
  assert.throws(() => formatCommitMessage('   '), /empty/);
  assert.throws(() => formatCommitMessage(`feat: ${'x'.repeat(120)}`), /120 characters/);
});

test('formatCommitMessage rejects fallback text', () => {
  assert.throws(() => formatCommitMessage('Fallback: Could not generate a commit message.'), /error instead/);
});
