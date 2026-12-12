# Redesign decisions

The 19 decisions from the redesign interview of 2026-12-08, with the trade-offs Jeff weighed. Cite a decision by its number (Q1 to Q19). The [PRD](prd.md) and the [backlog](backlog.md) build on this file. Where they disagree, this file wins.

The interview was private. This record leaves out client names, consent status and private notes until the people involved approve them.

## Status

- **Locked:** Q1, Q3, Q4, Q6, Q8, Q9, Q11, Q12, Q16, Q19, and the routine choices Q2, Q7, Q10, Q13, Q15, Q18.
- **Unconfirmed:** Q14 and Q17 are readings of Jeff's written answers. They count as locked only after Jeff confirms them.
- **Superseded:** Q5. The interview planned a separate private repository. On 2026-12-09 Jeff moved the redesign into this repository instead, so the new site is built in `app/` (#50). The SvelteKit scaffold landed on `dev` in #55.

## The direction

The site is Jeff's personal front door, rebuilt as SvelteKit on Cloudflare Workers. The direction is strong minimalism with a sense of awe. Each page opens on one curated public-domain space photograph, with very few words over it. Type, icons, favicons and logos come from Jeff's design toolkit, and proof marks shrink to a small detail.

The site has three jobs, in order:

1. Send potential clients to High Signal Society, at highsignalsociety.com.
2. Sell Jeff's own paid 1:1s.
3. Grow an audience through a Garden of notes, essays and wiki pages that agents draft and Jeff approves by merging.

The Astro site keeps serving production until a written parity checklist passes. Then the site switches in one cutover, and the old build stays ready as a rollback for 30 days (Q14).

## Terms

- **HSS**: High Signal Society, the client web studio Jeff co-runs, at highsignalsociety.com. Avoid: "the agency" (unnamed), "my company".
- **Toolkit**: what Jeff's design package supplies: Redaction, Redaction 35, Public Sans, Monaspace Neon and Monaspace Radon type, 36 icons, 7 favicons, the wordmark and monogram logos, and `tokens.json` and `tokens.css` with night and day palettes. Avoid: "the design system", "the theme".
- **Proof-marks system**: the toolkit's full original identity (court-record type, red pencil, graphite strikes, marks that draw themselves). Only its marks survive, as a small detail. Avoid: "the template".
- **Awe layer**: one curated public-domain photograph (JWST or NASA) that opens a page full-bleed, with very few words over it. Avoid: "hero image", "background", "generative field".
- **Garden**: the growing part of the site: wiki pages tended over time, blog essays, and frequent notes from the content pipeline. Avoid: "CMS", "feed".
- **Content pipeline**: agents draft notes, scripts and posts, and Jeff approves and publishes each one. Avoid: "auto-posting", "AI content farm".
- **1:1s**: Jeff's paid one-on-one sessions (AI coaching and advice), a side stream separate from HSS client work. Avoid: "consulting packages", "HSS services".

## Why

Jeff asked for a redesign plan that puts his design studio and his actual design work forward, and a chance to explore design more deeply. He wants strong minimalism with a sense of awe and wonder for visitors, and he wants to publish more often, with AI help, to reach an audience. He set aside the toolkit's own Laravel Rust build plan in favour of Svelte on Cloudflare, with a backend of another kind.

## Locked decisions

### Q1. The first visitor is a potential client for HSS

**Decision: clients for HSS.** The home page's main action points prospects to High Signal Society (see Q8 and Q17).

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| **A. Clients for HSS** | good | good | mixed | good |
| B. Design employers | good | good | mixed | good |
| C. Audience growth | mixed | good | mixed | good |

- B lost because employers can reach the work through Work and the contact form (Q10), and the first goal is the first paying HSS client.
- C lost because audience growth is the Garden's long game, and it shouldn't take the first screen from the goal that pays.
- A's risk is mixed because only one case study exists, and the client has to approve it before it's published.

### Q3. Awe first, with the toolkit

**Decision: awe first.** Scale leads, with very few words. The toolkit supplies type, icons, favicons, logos and tokens. Proof marks become a small detail.

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| A. Proof marks, stripped to awe | good | good | good | good |
| **B. Awe first, the design package as a toolkit** | mixed | mixed | mixed | mixed |
| C. Start over | mixed | mixed | poor | mixed |

- A was recommended and rated higher on every axis, but Jeff chose B. The ratings measured fit with the finished toolkit, not taste. B's mixed ratings carry real costs: an image layer adds page weight, and image-plus-text contrast needs care. Q6, Q13 and the PRD's performance and contrast requirements answer those costs.
- C lost because it throws away a finished, licensed toolkit.

### Q4. Backend: SvelteKit on Cloudflare Workers

**Decision: SvelteKit on Cloudflare Workers** (`@sveltejs/adapter-cloudflare`). Pages are prerendered wherever possible. Server routes handle the contact form and feeds. D1 stores contact messages, R2 holds media, and email goes through Cloudflare's send-email binding.

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| **A. SvelteKit on Workers + D1 + R2** | good | good | good | good |
| B. Static Svelte + separate Hono Worker | good | mixed | good | good |
| C. SvelteKit on Cloudflare + Supabase | good | mixed | mixed | mixed |

- B lost because it means two deployables for one small site.
- C lost because it adds a second vendor and a monthly bill for a database the site barely needs.
- A's lock-in: D1 and the Workers runtime are Cloudflare-specific, but all content stays as Markdown in git.

### Q6. The awe layer is curated public-domain imagery

**Decision: curated public-domain imagery.** One JWST or NASA photograph opens a page, rotated across pages, cropped tighter than today, with far less text.

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| A. A generative field Jeff designs | good | mixed | mixed | mixed |
| **B. Curated public-domain imagery** | good | good | good | good |
| C. Jeff's own made imagery | good | good | mixed | mixed |

- A was recommended as original craft, but it carries a performance risk: it has to hold 60 fps on a mid-range phone, stay under the budget, and fall back to a still frame.
- C lost for now because the work it needs doesn't exist yet. It stays open as a later layer for case studies (see Deferred).
- B is best or tied on every axis, and it carries over from the current site, which already ships JWST imagery (`src/assets/space/`, `src/lib/space-images.ts`).

### Q8. The first screen: one line and one action

**Decision:** one lowercase line saying what Jeff does, and one action: "Start a project with High Signal Society". Work and writing start below the fold.

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| **A. One line + one action** | good | good | good | good |
| B. Name only | mixed | good | mixed | good |
| C. One line + three paths | mixed | good | good | good |

- B lost because it gives a prospect nowhere to go.
- C lost because three paths split attention on the screen that's meant to feel spacious.
- Per Q17, the action links out to highsignalsociety.com.

### Q9. Content is Markdown in git, and a merge publishes it

**Decision:** an agent opens a PR with a draft, and Cloudflare builds a preview URL for it. Jeff reads the preview and merges, and the merge publishes. There's no admin page and no login.

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| **A. Markdown in git, merge = publish** | mixed | good | good | good |
| B. D1 drafts + /admin behind Access | good | mixed | mixed | good |
| C. Headless CMS | good | mixed | mixed | mixed |

- B lost because it adds an auth surface and a second copy of the content.
- C lost because it adds a vendor and moves the correction log out of git.
- A's weakest axis is UX: approving from a phone means GitHub mobile plus a preview link. If publishing often makes that the bottleneck, B can be layered on top of the same Markdown later.

### Q11. The site map

**Decision:** option A plus a wiki, a blog and a webring ("and etc"). The pages are Home, Studio, Work, Garden (notes, blog, wiki), `/work-with-me`, About and the contact form. The machine surface carries over intact and stays off the nav. Every old URL redirects or resolves.

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| **A. Home, Studio, Work, Notes, About (+ wiki, blog, webring)** | good | good | good | good |
| B. Studio folded into Home | mixed | good | good | good |
| C. Minimal launch, drop projects and machine surface | mixed | mixed | poor | good |

- B lost because Studio needs its own URL to send prospects to.
- C lost because it breaks inbound links and the agent surface, and that's hard to undo.
- What "etc" covers is an open thread.

### Q12. The case-study template is a long-form story

**Decision:** the problem in the client's terms, before and after screenshots at full width, three to five decisions with the reasoning behind each, and the outcome. Facts sit in a margin column: role, stack, dates, link.

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| **A. Long-form story** | good | good | good | good |
| B. Gallery first | mixed | good | good | good |
| C. One card | poor | good | good | good |

- B lost because prospects buy reasoning, and a gallery hides it.
- C lost because a card can't show design thinking.

### Q14. Cutover: a parity gate, then one switch

**Unconfirmed: a reading of Jeff's written answer. It counts as locked only after Jeff confirms it.**

**Decision:** no studio subdomain, because HSS has its own domain. jeffkazzee.dev moves from Vercel to Cloudflare in one cutover, after a written parity checklist passes on the workers.dev preview: every old URL redirects or resolves, the machine surface answers, RSS works, and the budget passes. The Astro build stays deployable on Vercel as a rollback for 30 days. This reading was given during the interview and not reopened.

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| **A. Parity gate, then one cutover** | good | good | good | good |
| B. Launch the studio first at studio.jeffkazzee.dev | mixed | mixed | mixed | good |
| C. Early cutover with a partial site | mixed | mixed | poor | good |

- B was rejected by Jeff directly, because HSS has its own domain.
- C lost because a partial site at the real domain breaks links and the agent surface.
- Since the interview, the Astro site has also been rebuilt as a Cloudflare Worker (#43). That Worker is on `dev` and has not been cut over. Whether hosting moves to Cloudflare first on Astro, or once with the new app, is not decided.

### Q16. One Garden in the nav

**Decision:** `/garden/` lists everything by date, with filters for notes, essays and wiki. URLs stay distinct (`/notes/x`, `/blog/x`, `/wiki/x`). The nav is Studio, Work, Garden, About.

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| **A. One Garden in the nav** | good | good | good | good |
| B. Notes, Blog and Wiki as three nav items | mixed | good | good | good |
| C. Wiki as the spine, no separate blog | mixed | mixed | mixed | good |

- B lost because six nav words crowd a minimal header.
- C lost because it complicates RSS, Substack cross-posts and redirects. Backlinks between wiki pages can still be added inside A.

### Q17. highsignalsociety.com is the agency

**Unconfirmed: a reading of Jeff's written answer. It counts as locked only after Jeff confirms it.** It makes the home page's only action an outbound link, so highsignalsociety.com's enquiry path has to work before launch.

**Decision:** jeffkazzee.dev is Jeff's personal front door, and highsignalsociety.com owns the offer and the client enquiry. The Studio page tells Jeff's side (his design work, the case study, how he works) and hands off. "Start a project" links to HSS.

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| **A. jeffkazzee.dev is the front door, HSS closes** | good | good | mixed | good |
| B. Both take enquiries | good | mixed | good | good |
| C. Studio is a link only | mixed | good | mixed | good |

- B was recommended as a safeguard in case the HSS enquiry path isn't ready. It lost because two client intake points contradict the decision that HSS is the agency.
- C lost because the Studio page is where Jeff's own design work earns the hand-off.
- A's risk is mixed because the hand-off target has to work: a working enquiry path on highsignalsociety.com is a launch prerequisite.

### Q19. 1:1s live at /work-with-me

**Decision:** keep `/work-with-me` as its own page, linked from Home below the fold, from Studio, and from the footer. Booking runs through one scheduler with payment at booking (Cal.com plus Stripe), tested end to end before launch. The nav stays at four items.

| Option | UX | Correct | Risk | Cost |
|---|---|---|---|---|
| **A. Its own page, off the nav** | good | good | good | mixed |
| B. A fifth nav item | mixed | good | good | mixed |
| C. Folded into Studio | mixed | mixed | mixed | mixed |

- B lost because it crowds the nav.
- C lost because it blurs the line between 1:1s and HSS client work.
- A's cost is the per-booking fee from the scheduler and Stripe.

## Routine choices

- **Q2. Content style:** "AI helps make it" means the content pipeline. Agents draft scripts, notes and posts, and Jeff approves each one (approval mechanics in Q9). Video, fast reviews and frequent notes were not picked as specific formats. Publishing more often is a goal; the format, channel and cadence are open threads.
- **Q5. Repository (superseded):** the interview chose a new private repository. Jeff moved the redesign into this repository on 2026-12-09, and the new app lives in `app/` (#50).
- **Q7. Themes:** night by default, with a day theme from the toolkit tokens behind a toggle.
- **Q10. Contact:** a personal contact form for non-client messages (design employers, collaborators, readers), saved to D1 and emailed to Jeff through Cloudflare's send-email binding, with Turnstile against spam. Client enquiries link to HSS. This question was reopened once by Q17 and answered again.
- **Q13. Motion:** only a slow scale drift on the awe photo as you scroll, a few percent and never looping. View Transitions, proof marks drawing themselves and type reveals were not picked. Everything stops under `prefers-reduced-motion` and in the toolkit's Still edition.
- **Q15. Components:** hand-built Svelte 5 components on the toolkit tokens, with native `<dialog>` and popover for the menu. No Bits UI and no Storybook until there are more than about ten components.
- **Q18. Webring:** join an existing ring now, and start Jeff's own ring of builders and designers later, with members in a JSON file in the repo.

## Verified facts

Checked during the interview on 2026-12-08, and again on 2026-12-11 where marked.

- The toolkit holds a design system, not page mockups: a README (identity, color, type, hierarchy, layout, icons, proof marks, motion, logo, favicons), a build plan (Laravel Rust and Svelte, superseded by Q4), `tokens.css` and `tokens.json`, 11 woff2 fonts (all SIL OFL according to its README), 36 icons on a 24px grid, 7 favicons, and wordmark and monogram SVGs. The page templates it specifies are home, project, essay and 404. It has no studio, case-study, Garden or contact template.
- Laravel Rust is real: a beta launched on 2026-12-01 (Laravel News). Jeff dropped it in favour of Svelte on Cloudflare.
- The current site is Astro on Vercel, with production branch `prod`. It ships a machine surface: `llms.txt`, `llms-full.txt`, Markdown twins (`[...path].md.ts`), `/api/content.json`, MCP and A2A servers (`src/lib/mcp-server.mjs`, `src/lib/a2a-server.mjs`), `/.well-known/*` and `/for-agents/`. It also ships `Link` and `Vary: Accept` headers, a Substack-backed `/blog` index (`api/writing.js`), `middleware.ts`, Sentry, RSS, a sitemap policy, and redirects in `vercel.json`. Its pages: `/projects/*` (9 projects), `/blog/*` (5 posts), the `/deepseek-harness/*` guides, `/context-engine`, `/work-with-me`, `/contact-thanks`, `/offline` and `/404`. On `dev`, the same runtime is also rebuilt as a Cloudflare Worker in `worker/` (#43; checked 2026-12-11).
- The verify skill's `acceptance.md` says it reads from `origin/main`, while production is `prod`. Its checks (A5 palette parity, A11 byte parity) assume the Astro site and must be rewritten for the new site (backlog X7).
- The current `/work-with-me` sells sessions through a Stripe link. Booking and payment have not been tested end to end.
- jeffkazzee.dev's DNS is on Porkbun nameservers, not Cloudflare (`docs/dns-aid.md`). The zone carries DNS-AID SVCB records (`_index`, `_mcp` and `_a2a` under `_agents`) that have to survive any move.
- Cloudflare's `send_email` binding needs Email Routing enabled and a verified destination address, and the sender has to be on an Email Routing domain. Sends to verified destinations are free on any plan (Cloudflare docs, checked 2026-12-08). Without a zone on Cloudflare, contact email can't go out before cutover. Enabling Email Routing on jeffkazzee.dev rewrites its MX records.
- Scroll-driven animations have been Baseline (newly available) since 2026-10-27. The drift is decorative, so it ships as progressive enhancement with no fallback.
- The recommended theme pattern sets the theme through `<meta name="color-scheme">`, an inline script that runs before render, and `localStorage`. That works on prerendered pages; a server-read cookie doesn't. The same guidance says the default should follow the system preference.
- The old runtime does content negotiation (`Accept: text/markdown` returns the Markdown twin) and routes the MCP and A2A endpoints. The `/blog` index merges in fresh Substack links at request time.

## Risks

- **Awe-first contrast and weight.** Text over photographs needs a scrim or careful crops to keep 4.5:1, and full-bleed images threaten the 60 KB code budget and LCP. Use AVIF or WebP, responsive sizes, and a priority hint only on the first image.
- **The HSS hand-off depends on another site.** If highsignalsociety.com's enquiry path isn't working at launch, the main action dead-ends.
- **Case-study consent.** The first case study can't be published until the client approves it as a story.
- **The machine surface can be lost in the port.** MCP, A2A, `llms.txt` and the Markdown twins are easy to forget. The parity checklist has to list each one.
- **Pipeline voice drift.** Agent drafts published often can drift from Jeff's voice. Every merge is a human approval, and the toolkit's content rules (first person, no marketing words, no emoji) apply to drafts.
- **Cloudflare lock-in** is accepted (D1, Workers). The content stays portable as Markdown.
- **Booking was never tested.** Cal.com and Stripe have to run end to end before launch.

## Deferred

- **Jeff's own made imagery as a layer** (Q6 C): reopen when the design exploration produces work worth showing, starting with case studies.
- **A D1 drafts table with an /admin approval page** (Q9 B): reopen if merging from a phone becomes the publishing bottleneck.
- **The toolkit's own Laravel Rust build plan:** superseded. Reopen only if Jeff wants a Rust backend again.

## Open threads

- **Q14 and Q17:** Jeff to confirm both readings.
- **Cutover order:** move hosting to Cloudflare first on the Astro Worker (#43), or once with the new app.
- **Q11 "etc":** what else goes in besides the wiki, blog and webring (a /now page, /uses, a guestbook, a blogroll)?
- **Q18:** which existing webring to join.
- **Substack:** does it stay the newsletter and canonical home for essays, with the blog cross-posting from it as today, or does the blog become canonical?
- **Exploring design more deeply:** where it lives was never settled. It could be a design lab section, a design-notes type in the Garden, or experiments on Work.
- **Reach:** the format (video, notes, reviews), the channel and the cadence were never asked.
- **Launch gate:** can the site launch with no published design case study, or does launch wait for it?
- **Default theme:** Jeff picked night by default. The theme guidance recommends following the system setting by default.
- **Q13 vs the toolkit:** the toolkit specifies Moving and Still editions with marks drawing on. Jeff picked only the scale drift. Does the Moving and Still toggle still exist, or does reduced motion alone govern?
