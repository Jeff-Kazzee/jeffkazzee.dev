import { setTimeout as delay } from 'node:timers/promises';

// Retry a dropped connection or temporary server failure once. Leave explicit
// rate limits and Retry-After responses for the next verification run.
export async function projectRequest(url, { request = fetch, wait = delay } = {}) {
  const get = () => request(url, { signal: AbortSignal.timeout(20_000) });
  let response;
  try {
    response = await get();
  } catch (error) {
    if (error.name !== 'TimeoutError' && !(error instanceof TypeError)) throw error;
  }
  if (response) {
    const temporary = response.status === 408 || response.status >= 500;
    if (!temporary || response.headers.has('retry-after')) return response;
    await response.body?.cancel();
  }
  await wait(2000);
  return get();
}
