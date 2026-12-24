# jeffkazzee.dev in SvelteKit

SvelteKit prerenders the Crow & Moon homepage, The Wiki and field notes. Astro serves Work, the original blog and guides, the Context Engine demo, coaching and the feeds. The combined site uses ordinary document links throughout. The contact links read the public address from the same source as the rest of the site.

## Local development

Use Node 22 and the pnpm version in this directory's package.json. For quick edits in this directory, run `pnpm install --frozen-lockfile`, then `pnpm dev`. The standalone app serves the homepage, the Wiki filters and field notes. Use the combined build to follow links through to the existing site.

## Combined Cloudflare build

From the repository root, run the following commands.

```sh
npm ci
cd app
pnpm install --frozen-lockfile
pnpm build:cloudflare
cd ..
app/node_modules/.bin/wrangler dev --local --config wrangler.jsonc --env preview
```

The build first runs the existing Astro checks, then overlays the Svelte pages, styles and illustrations and writes the Wiki sitemap entries and Markdown twins. The combined build sets `CLOUDFLARE_WIKI=1` to include return links in the Astro pages. The root Worker handles routing and the fresh Writing feed. Run the combined build again after changes to either app. A regular root `npm run build` restores the Astro-only output used by Vercel.

The root Wrangler configuration's `preview` environment targets the public jeffkazzee-dev-app-preview Worker, with indexing disabled. Use that configuration for a full preview. Deploying the standalone app would omit the other routes. An approved preview deployment uses `app/node_modules/.bin/wrangler deploy --config wrangler.jsonc --env preview`. It does not route the production domain.

The illustration files in `static/home/` are responsive AVIF exports of the selected OpenPencil art layers. The Latin subsets of Public Sans are self-hosted under the included SIL Open Font License.

## Editing The Wiki

The homepage leads to `/wiki/`. The first view prioritizes guides and notes. The three filtered views have stable URLs and need no JavaScript. The complete archive and its live Substack feed remain at `/blog/`.

- Edit the short introductions and reading order in `../src/data/wiki.ts`. Astro and SvelteKit both read this file. Keep it outside `app/` so the standalone Astro build works without a SvelteKit install. Each guide points at a published DeepSeek Harness guide. Keep the two selected essays in the Writing section tied to the original titles and URLs.
- Each field note has a stable slug, a dated observation or example, a relevant guide and one next note. The note template builds incoming links from those relationships. To revise a note, change its text and date in place. The old revision stays in Git.
- Update a full guide or essay at its existing Markdown source in `../src/content/`. Keep the slug, original publication date, attribution and canonical URL. Use `updatedDate` for a substantive change. A copy edit does not justify changing a guide’s `verifiedDate`. Verify version-specific claims before revising them.
- Check the index, note, original article, Markdown version and the return link. Run `pnpm build:cloudflare` and the Worker tests in the root workflow. Every item referenced in the Wiki data is included in the combined build, so keep unapproved alternatives in the private review record.

## Editing the prompt library

Edit `../src/data/prompts.md` to change both the library and its download. Keep each prompt's number stable so links like `/prompts/#prompt-03` still work. Each entry has a numbered heading, one outcome paragraph, a fenced text block and an editorial note. The suggested sequences come from the running order table. Assign new numbers to a topic in `src/routes/prompts/+page.server.ts`.

The page renders all prompts without JavaScript. The optional `static/prompt-library.js` adds filtering, copying and opening a prompt from its link. Run the combined build to check the sitemap, navigation, page and Markdown download together.
