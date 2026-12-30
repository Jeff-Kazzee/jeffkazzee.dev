import assert from 'node:assert/strict';
import test from 'node:test';
import { projectRequest } from './lib/project-request.mjs';

async function probe(first, second, retries) {
  const attempts = [];
  const waits = [];
  const result = await projectRequest('https://example.org/', {
    request: async (url, { signal }) => {
      assert.equal(url, 'https://example.org/');
      attempts.push(signal);
      if (attempts.length > 1) return second;
      if (first instanceof Error) throw first;
      return first;
    },
    wait: async (ms) => waits.push(ms),
  });
  assert.deepEqual(waits, retries ? [2000] : []);
  assert.equal(attempts.length, retries + 1);
  if (retries) assert.notEqual(attempts[0], attempts[1]);
  assert.equal(result, retries ? second : first);
}

test('a temporary project request failure gets one fresh attempt', async () => {
  for (const failure of [new TypeError('fetch failed'), new DOMException('timeout', 'TimeoutError'),
    new Response(null, { status: 408 }), new Response(null, { status: 503 })]) {
    await probe(failure, new Response('ok'), 1);
  }
});

test('persistent failures still reach the verifier', async () => {
  await probe(new Response(null, { status: 502 }), new Response(null, { status: 503 }), 1);
});

test('successful, missing and rate-limited project responses are final', async () => {
  for (const status of [200, 403, 404, 429]) await probe(new Response(null, { status }), null, 0);
  await probe(new Response(null, { status: 503, headers: { 'retry-after': '60' } }), null, 0);
});
