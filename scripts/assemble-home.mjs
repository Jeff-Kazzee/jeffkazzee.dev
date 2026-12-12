// Only replace the homepage for the combined Cloudflare build. Keep Astro's
// robots, feeds, redirects, Markdown twins and dynamic Writing handler.
import { access, copyFile, cp } from 'node:fs/promises';

const app = new URL('../app/.svelte-kit/cloudflare/', import.meta.url);
const site = new URL('../dist/', import.meta.url);

await access(new URL('blog/index.html', site));
for (const assets of ['home/', '_app/immutable/assets/']) {
  await cp(new URL(assets, app), new URL(assets, site), { recursive: true });
}
await copyFile(new URL('index.html', app), new URL('index.html', site));
