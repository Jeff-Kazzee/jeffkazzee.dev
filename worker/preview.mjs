import worker from './index.mjs';

// The preview has its own hostname and must stay out of search results.
export default {
  async fetch(request, env, ctx) {
    const response = await worker.fetch(request, env, ctx);
    const copy = new Response(response.body, response);
    copy.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return copy;
  },
};
