import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const cliPath = fileURLToPath(new URL('../cli/index.js', import.meta.url));

test('generate reports a missing Git repository before asking for credentials', () => {
  const cwd = mkdtempSync(path.join(os.tmpdir(), 'commitaai-test-'));
  try {
    const result = spawnSync(process.execPath, [cliPath, 'generate'], { cwd, encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Not a Git repository/);
    assert.doesNotMatch(`${result.stdout}\n${result.stderr}`, /API key/);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('generate commits a compatible-provider response as a literal Git message', async (t) => {
  const expectedMessage = 'fix: preserve $(echo injected) and "quoted" text';
  let requestCount = 0;
  const server = createServer((request, response) => {
    requestCount += 1;
    request.resume();
    request.on('end', () => {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify({
        id: 'chatcmpl-test',
        object: 'chat.completion',
        created: 1,
        model: 'mock',
        choices: [{ index: 0, message: { role: 'assistant', content: expectedMessage }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
      }));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await fetch(`http://127.0.0.1:${port}/health`);
  } catch {
    await new Promise((resolve) => server.close(resolve));
    t.skip('Local loopback networking is unavailable in this environment.');
    return;
  }
  requestCount = 0;
  const cwd = mkdtempSync(path.join(process.cwd(), 'commitaai-git-test-'));
  const run = (program, args) => spawnSync(program, args, { cwd, encoding: 'utf8' });
  const runAsync = (program, args) => new Promise((resolve) => {
    const child = spawn(program, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk; });
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
  try {
    const initialized = run('git', ['init', '-q']);
    assert.equal(initialized.status, 0, initialized.stderr || initialized.stdout);
    assert.equal(run('git', ['config', 'user.name', 'commitaai test']).status, 0);
    assert.equal(run('git', ['config', 'user.email', 'commitaai@example.invalid']).status, 0);
    writeFileSync(path.join(cwd, 'change.txt'), 'staged test change\n');
    assert.equal(run('git', ['add', 'change.txt']).status, 0);

    const result = await runAsync(process.execPath, [
      cliPath,
      'generate',
      '--provider', 'openai-compatible',
      '--base-url', `http://127.0.0.1:${port}/v1`,
      '--model', 'mock',
      '--yes',
    ]);
    assert.equal(result.status, 0, `${result.stderr || result.stdout}\nMock requests received: ${requestCount}`);
    const commit = run('git', ['log', '-1', '--format=%s']);
    assert.equal(commit.status, 0);
    assert.equal(commit.stdout.trim(), expectedMessage);
  } finally {
    server.close();
    rmSync(cwd, { recursive: true, force: true });
  }
});
