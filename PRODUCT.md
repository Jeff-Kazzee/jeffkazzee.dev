# Product

The direction of the redesign that is under way in `app/`. The decisions behind it are in [docs/redesign/decisions.md](docs/redesign/decisions.md), and the plan is in [docs/redesign/prd.md](docs/redesign/prd.md). Until cutover, production is still the Astro site at the root. Fixes to that site keep its current look, recorded at the end of [DESIGN.md](DESIGN.md).

## Register

brand

## Users

In order of priority:

1. **Potential clients for High Signal Society (HSS).** HSS is the client web studio Jeff co-runs, at highsignalsociety.com. These visitors arrive from LinkedIn, a referral or an HSS post. They want proof that the studio designs well, and the site succeeds when they click through to HSS to start a project.
2. **People booking a 1:1.** They come from social, a note or Substack, and they book and pay for time with Jeff at `/work-with-me`.
3. **Design employers and collaborators.** They come from a resume link or social, look at the design work, and reach Jeff through the contact form.
4. **Readers.** They come from a feed, social or search for the notes, essays and wiki pages, and they subscribe or come back.
5. **Agents.** They read `llms.txt`, the Markdown twins, MCP or A2A, and they should answer questions about Jeff correctly without scraping HTML.

Most visitors skim first and read second, on a laptop or a phone.

## Product Purpose

jeffkazzee.dev is Jeff's personal front door. It has three jobs, in this order:

1. Send potential clients to High Signal Society. The first screen's one action is "Start a project with High Signal Society", which links to highsignalsociety.com. HSS owns the offer and the enquiry. This site tells Jeff's side (his design work, how he works, the case studies) and hands off.
2. Sell Jeff's own 1:1s at `/work-with-me`. They are a side stream, kept separate from HSS client work.
3. Grow an audience through the Garden: notes, essays and wiki pages that agents draft and Jeff approves by merging.

The evidence is the work itself:

- **Design work.** Long-form case studies on Studio that tell the problem, the decisions and the outcome. A case study is published only after its client approves it.
- **Projects.** Vivary, Context Engine, LLM Arcade and the rest, on Work. Each project's status separates development from a shipped release. The project verifier checks links and repository contents, but a passing link check does not establish release readiness.
- **Writing.** The Garden, published often.

The machine surface stays intact: `llms.txt`, `llms-full.txt`, Markdown twins, `/api/content.json`, MCP, A2A, the `/.well-known/*` files and `/for-agents/`. Every old URL resolves or redirects.

Success: a potential client feels the scale of the first screen, understands in one line what Jeff does, and clicks through to HSS. A buyer books a 1:1 without email back-and-forth. A reader subscribes. An agent answers a question about Jeff correctly and hands a reader the right page.

## Brand Personality

Awe, then quiet. Each page opens on one curated public-domain space photograph from JWST or NASA, with very few words over it. The photo carries the scale, and the type stays calm and spare. The voice is first person and plainspoken: one lowercase line on the home page, sentence case everywhere else, no marketing words, no emoji, and mistakes kept visible and corrected in the open. Proof marks from the toolkit survive only as a small detail, in status labels and corrections.

## Anti-references

- Corporate-agency coldness. The site is a person. The agency is High Signal Society, and highsignalsociety.com takes the client enquiries this site sends it.
- A second intake for client work. Client enquiries go to HSS, and the contact form here is for everything else.
- Generic SaaS landing pages: gradient heroes, icon-card grids, hero metrics.
- The old terminal and brutalist hacker identity: no `$` prompts, no glitch effects, no neon on black, no hard offset shadows, no marquee.
- The toolkit's full proof-marks identity as the main look: court-record type everywhere, red pencil on every page, marks that draw themselves.

## Design Principles

1. **Awe first, then get out of the way.** One photograph and very few words open a page. Everything after it is quiet.
2. **One action per first screen.** The home page offers one thing to do. Work and writing start below the fold.
3. **The reasoning is the exhibit.** Case studies show decisions and why, not a gallery.
4. **The marks are a detail.** Proof marks label status and corrections, and they never decorate.
5. **Fast and still.** Pages are prerendered. One slow drift on the awe photo is the only motion.
6. **Publish often, approve by merge.** Agents draft. Jeff reads the preview and merges, and the merge publishes.

## Accessibility & Inclusion

WCAG 2.2 AA. Keep the good bones from the current site: a skip link, visible focus states, full keyboard use, semantic landmarks, and full `prefers-reduced-motion` support. Text over a photograph sits on a scrim and passes 4.5:1. Status is always written in words, with color only backing it up. Every page renders with JavaScript off, and the Garden's filters are plain links.
