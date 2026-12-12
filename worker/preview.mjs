import worker from './index.mjs';
import { SITE } from '../src/data/agent-surface.mjs';

// The preview has its own hostname and must stay out of search results.
export default {
  async fetch(request, env, ctx) {
    const { origin, pathname } = new URL(request.url);
    const workPage = /^\/projects(?:\/|$)/.test(pathname) && !pathname.endsWith('.md');
    // A cached copy of the original HTML can still point at an unreleased image.
    if (workPage && request.headers.has('if-none-match')) {
      request = new Request(request);
      request.headers.delete('if-none-match');
    }
    const response = await worker.fetch(request, env, ctx);
    const copy = new Response(response.body, response);
    copy.headers.set('X-Robots-Tag', 'noindex, nofollow');
    if (!workPage || copy.status !== 200 || !copy.headers.get('content-type')?.startsWith('text/html')) return copy;

    // The hashed card image ships with this preview before it exists on the canonical site.
    copy.headers.delete('etag');
    copy.headers.delete('content-length');
    if (!copy.body) return copy;
    const image = {
      element(tag) {
        const url = tag.getAttribute('content');
        if (url?.startsWith(SITE + '/_app/')) tag.setAttribute('content', origin + url.slice(SITE.length));
      },
    };
    return new HTMLRewriter()
      .on('meta[property="og:image"]', image)
      .on('meta[name="twitter:image"]', image)
      .transform(copy);
  },
};
