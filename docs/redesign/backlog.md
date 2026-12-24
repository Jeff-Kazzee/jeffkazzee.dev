# Backlog: jeffkazzee.dev redesign

From the [PRD](prd.md) and the [decisions](decisions.md). The work sits under #40. Each epic below is a GitHub issue under #40, and each task a sub-issue of its epic. Epic A is #50, with #51, #52 and #42 under it. The rest were filed on 2026-12-11 as #58 to #109: A3 to A5 are #58 to #60, then epics B to G are #61, #70, #83, #93, #97 and #103, each followed by its tasks in the order below.

Each task is one sitting with one outcome. `Jeff` in the Owner column means a decision, an account or money, so an agent can't do it. Blocked by lists task IDs. A task is ready when everything it is blocked by is closed.

## A. Move the stack to SvelteKit on Cloudflare Workers (#50)

The new app lives in `app/` while the Astro site at the root keeps serving `dev` and `prod`. At cutover (epic G) the Worker switches to the new app and the Astro code is removed. Done when every task below is closed and the new app builds and deploys to a preview Worker from `dev`.

| ID | Task | Owner | Blocked by | Done when |
|---|---|---|---|---|
| A1 | Record the redesign decisions in `docs/redesign/` and update `PRODUCT.md` and `DESIGN.md` (#51) | agent | | The docs are on `dev`, and `PRODUCT.md` carries the HSS context |
| A2 | Scaffold SvelteKit with the Cloudflare adapter in `app/` (#52) | agent | | `pnpm --dir app check` and `pnpm --dir app build` pass. On `dev` since #55 |
| A3 | Import the toolkit: `tokens.json` and `tokens.css`, the self-hosted woff2 fonts, the 36 icons and `icons.json`, the 7 favicons, the wordmark and monogram SVGs, and the toolkit README as `docs/redesign/toolkit.md` | agent | | The preview shows one lowercase line in Redaction on the night ground, served from the new app |
| A4 | Port the budget check to the new app: code under 60 KB gzipped, preloaded fonts under 60 KB, the smallest AVIF awe image under 140 KB, 240 KB in total. Until F6 lands, report the image as missing rather than failing. The code budget is done: since #55, `pnpm --dir app budget` checks it in CI. The font, image and total checks remain | agent | A2, A3 | `pnpm --dir app budget` checks all four limits and passes |
| A5 | Port the Worker policy (`worker/index.mjs`, `worker/http-policy.mjs`, `worker/writing.mjs`) into SvelteKit hooks: legacy redirects, security and `Link` headers, `Vary: Accept`, Markdown twins, the MCP and A2A endpoints, the API 404 behaviour, and the Writing page's Substack merge unless X2b drops it | agent | A2, X0 | The existing `scripts/worker-*.test.mjs` cases pass against the new app's preview |
| #42 | Run CI in Cloudflare Workers Builds | Jeff, then agent | | See #42 |

## B. Layout, themes and the awe layer

Done when every task below is closed and one page shows the full system on a phone and a laptop.

| ID | Task | Owner | Blocked by | Done when |
|---|---|---|---|---|
| F1 | Base layout: a 640px text column and a 232px margin column on wide screens, folding under 960px; page margins, left alignment, square corners; the toolkit's six hierarchy levels as CSS from the tokens | agent | A3 | A sample page follows the toolkit's hierarchy rules on a phone and a laptop |
| F2 | Header and nav (Studio, Work, Garden, About) with the wordmark, the monogram under 640px, and the theme toggle; mobile menu on the native popover. On awe pages: the monogram on a solid ground chip, or the name in Redaction | agent | F1 | A keyboard and a screen reader can open, use and close the menu |
| F3 | Night and day themes (`<meta name="color-scheme">`, inline script, `localStorage`, `light-dark()`); the awe photo stays dark in day. Confirm the default with Jeff before merging | agent | F1 | Reloading in day stays day with no flash, with JavaScript off the site follows the system setting, and both themes pass contrast |
| F4 | `Icon.svelte`, generated from `icons.json` at build time, drawn with `currentColor` | agent | A3 | All 36 icons render at 16, 20 and 24 px |
| F5 | Favicon per page type, plus the secret favicon on 1 in 40 loads | agent | F4 | Each page type shows its favicon |
| F6 | Awe layer component: AVIF and WebP responsive sources, a scrim, `fetchpriority="high"` on that image only, credits | agent | F1, A4 | Home LCP under 2.5 s on a throttled phone profile; text over the photo passes 4.5:1 |
| F7 | Slow scale drift on the awe photo, CSS scroll-driven, off under reduced motion | agent | F6 | No motion with reduced motion set, and only transform animates |
| F8 | Choose and credit the awe photographs, starting from `src/assets/space/` | agent, Jeff approves | F6 | Every image in the list has its source URL and its actual licence or required credit line, checked one by one, and Jeff has approved the set |

## C. Pages

Done when every task below is closed.

| ID | Task | Owner | Blocked by | Done when |
|---|---|---|---|---|
| P1 | Content collections in `app/content/`: notes, blog, wiki, work, studio, with types and validation at build | agent | A2 | A bad frontmatter field fails the build |
| P2 | Home: the awe layer, one lowercase line, "Start a project with High Signal Society"; below the fold, selected work, the latest from the Garden, a 1:1s teaser | agent drafts, Jeff approves | F6, P1 | One action above the fold, and Jeff has approved the line and the action |
| P3 | Work index and project pages, ported from `src/content/projects/` with images, status labels and margin facts | agent | P1, F1 | Every project renders at its new URL |
| P4 | Garden index with link filters (no client state) and its three templates; wiki pages can carry backlinks | agent | P1 | The filters work with JavaScript off |
| P5 | Port the blog posts and the deepseek-harness guides into the Garden | agent | P4 | Each old post renders at its new URL |
| P6 | Studio page: how Jeff designs, the case studies, the hand-off to highsignalsociety.com | agent drafts, Jeff approves | P1 | Jeff has approved the copy |
| P7 | Case-study template (problem, before and after, decisions, outcome, margin facts) | agent | P1, F1 | The template renders with sample data |
| P8 | About page and contact form UI | agent drafts, Jeff approves | F1 | Jeff has approved the copy |
| P9 | Contact backend: server route, Turnstile, D1 `contact_messages`, a notification to Jeff (how he is told before email works is an open question in the PRD); email through the send-email binding behind a flag | agent | P8, #42 | A test message lands in D1, and a request without a token is rejected |
| P9b | Turn on contact email: Email Routing on a Cloudflare zone, Jeff's address verified, flag on | Jeff, then agent | P9, D1 | A test message reaches Jeff's inbox |
| P10 | `/work-with-me`: the offer, the price, a booking embed with payment at booking; linked from Home, Studio and the footer, not the nav | agent drafts, Jeff approves | F1, B1 | Jeff has approved the copy and the booking widget loads. The end-to-end test is B1 |
| P11 | 404: the retracted title in Redaction 35, one line, a link home, the caret-404 favicon | agent | F1 | `/nope` returns a 404 with that page and favicon |

## D. Parity with the current site

Done when every task below is closed and the parity checks pass against the preview.

| ID | Task | Owner | Blocked by | Done when |
|---|---|---|---|---|
| X0 | Inventory the current runtime (`worker/`, `src/lib/mcp-server.mjs`, `src/lib/a2a-server.mjs`, headers, redirects) and name what replaces each behaviour | agent | | `docs/redesign/runtime-inventory.md` lists every behaviour with its new home |
| X1 | URL map: every sitemap URL and legacy redirect, mapped to its new home | agent | P3, P5 | `docs/redesign/url-map.md` is on `dev` |
| X2 | Redirects from the URL map, with a test that requests every old URL | agent | X1, A5 | The test passes against the preview |
| X2b | Substack writing links: keep the fresh-link merge as a server route with a short cache, or drop it (needs Jeff's Substack decision) | agent, Jeff decides | X0 | The Garden shows Substack posts, or the decision to drop them is recorded |
| X3 | Port `llms.txt`, `llms-full.txt`, Markdown twins, `/api/content.json` and `/for-agents/` | agent | P1, X0 | A comparison script shows the same response shapes |
| X4 | Port MCP, A2A, the `/.well-known/*` files, and the `Link` and `Vary` headers | agent | X3, A5 | The existing agent-surface verify passes against the preview |
| X5 | RSS feeds (the whole Garden, and one per type) and the sitemap | agent | P4 | The feeds validate |
| X6 | CSP and security headers, with a hash for the theme script; decide on Sentry | agent, Jeff decides Sentry | A2 | No CSP violations on any page |
| X7 | Rewrite the verify skill and `acceptance.md` for the new site, read from `prod`, still run by a session that didn't build the change | agent | P2 | A different session runs it on a PR head |

## E. Content pipeline

Done when every task below is closed.

| ID | Task | Owner | Blocked by | Done when |
|---|---|---|---|---|
| C1 | Draft PR template: preview URL, sources, voice checklist from the toolkit's content rules | agent | #42, P4 | The template is in `.github/` |
| C2 | Drafting skill for agents: where files go, the frontmatter, the voice rules, one content file per PR | agent | C1 | The skill is in `.claude/skills/` |
| C3 | First three agent-drafted notes | agents draft, Jeff merges | C2 | At least one note is merged and live on the preview |

## F. Studio case study and 1:1 booking

Done when every task below is closed.

| ID | Task | Owner | Blocked by | Done when |
|---|---|---|---|---|
| S1 | Ask the first studio client for permission to publish a case study. Permission and any limits are recorded privately | Jeff | | Permission is granted or declined |
| S2 | Gather before and after screenshots and the decision story, within any limits the client set. Only if S1 granted permission; if it was declined, skip S2 and S3 or ask another client | agent with Jeff | S1 (granted) | The material is in the repo or in R2 |
| S3 | Write and lay out the first case study | agent drafts, the client and Jeff approve | S2, P7 | The client and Jeff have approved it, and it's merged |
| S4 | Confirm highsignalsociety.com's enquiry path works; the work happens in the HSS site's own repo | Jeff, HSS | | The enquiry path on highsignalsociety.com works end to end |
| B1 | Choose booking and payment for 1:1s (recommended: Cal.com with Stripe) and test end to end | Jeff | | A test booking completes and is paid |

## G. Launch

The cutover, behind a parity gate. The new app replaces the Astro site only after every parity check passes, and the old build stays deployable as a rollback for 30 days. This epic also settles #40's open decision on DNS. Done when every task below is closed.

| ID | Task | Owner | Blocked by | Done when |
|---|---|---|---|---|
| D1 | DNS inventory and zone move plan: every record, including MX, the DNS-AID SVCB records under `_agents`, and verification TXT records | agent reads, Jeff approves | | `docs/redesign/dns-inventory.md` lists every record and its target after the move, and Jeff has approved the plan |
| G1 | Decide the launch gate: launch without a published case study, or wait for S3 | Jeff | | The decision is recorded in this file |
| L1 | Parity checklist on the preview: redirects, agent surface, feeds, budget, WCAG 2.2 AA, booking, contact form, each with evidence | agent, verified by another session | X2, X3, X4, X5, X6, X7, P9, P10 | Every row passes |
| L2 | Join a webring and add the footer widget | agent, Jeff picks the ring | F1 | The ring links work |
| L3 | Switch the Worker to the new app and move DNS per D1 | Jeff | L1, D1, G1, S4 (and S3 if G1 says so) | jeffkazzee.dev serves the new site, and the old URLs pass X2 against production |
| L4 | Rollback window, then remove the Astro code | Jeff | L3 | The window has passed, the source is removed, and the decision is dated here |

## Order of work

A2 is done, so A3 can start now, along with X0. After A3 come the rest of A4, the layout track (F) and the pages (P), and parity (X) runs alongside them once P1 and the ports exist. The tracks that need Jeff (S1, S4, B1, D1, G1, Jeff's Substack decision for X2b, and #42) can start any time. The smallest slice worth showing is A3, F1, F3 and F6: the home page's first screen at a preview URL.
