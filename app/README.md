# app

The next jeffkazzee.dev: SvelteKit (Svelte 5) on Cloudflare Workers with static assets. Tracked in #50.

The Astro site at the repository root still serves `dev` and `prod`. This app has its own `wrangler.jsonc`, which names a separate preview Worker, so nothing here touches the live site.

```sh
pnpm install
pnpm dev      # local dev server
pnpm check    # Worker types, svelte-kit sync, svelte-check
pnpm build    # production build into .svelte-kit/cloudflare
pnpm preview  # serve the build with local Wrangler
pnpm lint     # Prettier check
```

Pages are prerendered by default (`src/routes/+layout.ts`). Use Node 22 and the pnpm version in `package.json`.
