// Local HTTP test entry only. wrangler.jsonc always selects worker/index.mjs.
import { SUBSTACK_FEED_URL } from '../../src/lib/substack-feed.mjs';
import { createWorker } from '../../worker/index.mjs';

const rss = '<rss><channel><item><title>Worker feed fixture</title><link>https://jeffkazzee.substack.com/p/worker-feed-fixture</link><pubDate>Mon, 09 Nov 2026 12:00:00 GMT</pubDate></item></channel></rss>';
const fixtures = new Map();

export default {
  fetch(request, env, ctx) {
    const mode = env.WRITING_FIXTURE;
    if (!['live', 'cold', 'timeout'].includes(mode)) throw new Error('A Writing fixture must be selected');
    if (!fixtures.has(mode)) fixtures.set(mode, createWorker({ fetchImpl: async (url, { signal }) => {
      if (url !== SUBSTACK_FEED_URL) throw new Error('Unexpected outbound request');
      if (mode === 'live') return new Response(rss);
      if (mode === 'cold') return new Response('feed fixture unavailable', { status: 503 });
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
    } }));
    return fixtures.get(mode).fetch(request, env, ctx);
  },
};
