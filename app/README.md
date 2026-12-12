# jeffkazzee.dev homepage

The Crow & Moon homepage is prerendered in SvelteKit. The links to Work, The Wiki, the Context Engine demo and coaching use ordinary page loads. Astro still generates those routes, plus the feeds, Markdown and machine-readable documents. The contact links read the public address from the same source as the rest of the site.

## Local development

Use Node 22 and the pnpm version in this directory's package.json. For quick edits in this directory, run `pnpm install --frozen-lockfile`, then `pnpm dev`. The standalone app serves the homepage only.

## Combined Cloudflare build

From the repository root, run the following commands.

```sh
npm ci
cd app
pnpm install --frozen-lockfile
cd ..
npm run build:cloudflare
app/node_modules/.bin/wrangler dev --local --config wrangler.jsonc --env preview
```

The build first runs the existing Astro checks, then copies the Svelte homepage, its stylesheet assets and the illustrations into the generated site. The root Worker handles routing and the fresh Writing feed. Run the combined build again after changes to either app. A regular root `npm run build` restores the Astro-only output used by Vercel.

The root Wrangler configuration's `preview` environment targets the public jeffkazzee-dev-app-preview Worker, with indexing disabled. Use that configuration for a full preview. Deploying the standalone app would omit the other routes. An approved preview deployment uses `app/node_modules/.bin/wrangler deploy --config wrangler.jsonc --env preview`. It does not route the production domain.

The illustration files in `static/home/` are responsive AVIF exports of the selected OpenPencil art layers. The Latin subsets of Public Sans are self-hosted under the included SIL Open Font License.
