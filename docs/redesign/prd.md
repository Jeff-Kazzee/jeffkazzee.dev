# PRD: jeffkazzee.dev redesign

Status: draft for Jeff's review. Source of decisions: [decisions.md](decisions.md) (the interview of 2026-12-08). Where the two disagree, decisions.md wins. The work is tracked under #40 and #50, task by task in [backlog.md](backlog.md).

## Problem

jeffkazzee.dev reads as an AI-tools developer portfolio. Jeff now co-runs a client web studio, High Signal Society, wants paid design work, sells 1:1s on the side, and wants to publish often and explore design in public. The current site's message ("I build tools for working with AI"), its information architecture, and its Astro and Vercel stack don't serve that. Jeff has a finished design toolkit and wants a site of strong minimalism that leaves visitors with a sense of awe.

## Goals

1. A potential client lands, feels the scale of the first screen, understands in one line what Jeff does, and clicks through to High Signal Society.
2. Jeff's real design work is visible as long-form case studies, starting with the first client who approves one.
3. 1:1s can be booked and paid for without email back-and-forth.
4. Jeff publishes often: agents draft into the Garden, and Jeff approves by merging a PR.
5. Nothing that works today is lost: every old URL resolves or redirects, and agents can still answer questions about Jeff from the machine surface.

## Non-goals

- Taking client enquiries for HSS (highsignalsociety.com owns them, Q17).
- A login, admin panel or CMS.
- A generative or WebGL awe layer (deferred).
- Video hosting. Videos, if any, are embeds.

## Users

| User | Arrives from | Wants | Success |
|---|---|---|---|
| Potential HSS client | LinkedIn, referral, an HSS post | Proof that the studio designs well | Clicks "Start a project" to highsignalsociety.com |
| 1:1 buyer | Social, a note, Substack | Book time with Jeff | Books and pays at `/work-with-me` |
| Design employer or collaborator | Resume link, social | See design work and reach Jeff | Sends the contact form |
| Reader | Feed, social, search | Notes, essays, wiki pages | Subscribes (RSS or Substack), comes back |
| Agent | `llms.txt`, MCP, A2A | Correct answers about Jeff | Answers without scraping HTML |

## Scope

### Pages

| Route | Purpose | Decision |
|---|---|---|
| `/` | Awe layer, one lowercase line, one action to HSS. Below the fold: selected work, latest from the Garden, 1:1s teaser | Q8 |
| `/studio/` | Jeff's side of HSS: how he designs, case studies, hand-off to highsignalsociety.com | Q17 |
| `/studio/<case>/` | Long-form case study (problem, before and after, 3 to 5 decisions, outcome, margin facts) | Q12 |
| `/work/`, `/work/<project>/` | Projects, ported from `/projects/*` | Q11 |
| `/garden/` | Everything by date, filters for notes, essays, wiki | Q16 |
| `/notes/<slug>/`, `/blog/<slug>/`, `/wiki/<slug>/` | The three Garden types | Q16 |
| `/work-with-me/` | 1:1s: offer, price, booking with payment | Q19 |
| `/about/` | Who Jeff is, contact form for non-client messages | Q10 |
| `/404` | Retracted title in Redaction 35, link home | toolkit |
| Machine surface | `llms.txt`, `llms-full.txt`, `.md` twins, `/api/content.json`, MCP, A2A, `/.well-known/*`, `/for-agents/`, `Link` headers | parity |
| Feeds | RSS for the whole Garden and one per type, sitemap | parity |

Nav: Studio, Work, Garden, About. Header right: theme toggle (night or day). Footer: email, RSS, handles, `/work-with-me`, webring.

### Visual design

- Awe layer: one curated JWST or NASA public-domain photograph per page, full-bleed, cropped tight, with a scrim so text passes 4.5:1. Credits in the footer or a caption.
- Type, icons, favicons, logos and both palettes come from the toolkit (`tokens.json`, fonts, assets). Self-host every font, and add no family beyond the toolkit's.
- Minimalism rules from the toolkit carry over: no shadows, gradients, glass or glow; square corners; one red thing per view; left alignment; a 640px text column with a 232px margin column on wide screens.
- Proof marks appear as small details: status labels and corrections only.
- Toolkit rules the awe-first choice overrides, and only on the awe layer:
  - A scrim is allowed: a flat translucent fill, or a single-direction gradient, between the photo and the text, used only to make text over a photo legible.
  - The header sits on the photo. The toolkit forbids the wordmark on a photo, so the header on an awe page uses the monogram on a solid ground chip, or the name set in Redaction, never the wordmark SVG.
  - In the day theme the awe photo stays dark, and the page below it switches to day.
- Themes: `<meta name="color-scheme">`, a tiny inline script before render, `localStorage`, and `light-dark()` colors. It works on prerendered pages with no server cookie. The default is open: Jeff picked night, and the guidance recommends following the system setting.
- Motion: one slow scale drift on the awe photo as you scroll (a few percent, never loops), using CSS scroll-driven animation, shipped as progressive enhancement with no JavaScript fallback. Nothing moves under `prefers-reduced-motion`.
- The awe image is the LCP element: `fetchpriority="high"` on that one image only, never `loading="lazy"` on it, and `loading="lazy"` on images below the fold.
- Build each piece with the Modern Web Guidance skill before any HTML, CSS or client JavaScript, and a frontend design skill for page composition and visual review.

### Backend

- SvelteKit with `@sveltejs/adapter-cloudflare` on Cloudflare Workers, in `app/`. Prerender every page that has no server logic.
- D1: a `contact_messages` table. R2: media too large for the repo (full-width case-study screenshots, if needed).
- Contact form: a server route with Turnstile that stores the message in D1 and notifies Jeff. Email goes through the Workers send-email binding behind a flag. The binding needs Email Routing on a Cloudflare zone and a verified destination address, so email turns on once jeffkazzee.dev's zone moves to Cloudflare, or sooner on another zone Jeff already has there (backlog P9b).
- Content negotiation and agent endpoints: a SvelteKit `handle` hook replaces the current middleware and Worker policy. It serves the Markdown twin when `Accept` asks for `text/markdown` without `text/html`, and it routes the MCP and A2A endpoints.
- Writing: the current `/blog` index merges fresh Substack links at request time. The Garden keeps that as a server route with a short cache, or drops it, depending on the open Substack question.
- Content: Markdown with frontmatter in `app/content/` (notes, blog, wiki, work, studio). Git history is the correction log.
- Preview: every PR gets a Cloudflare preview URL.

### Content pipeline

- Agents draft on a task branch and open a PR with one content file. Its `status: draft` frontmatter is removed only by Jeff's merge.
- The PR body carries the preview URL, the sources used, and a voice checklist from the toolkit's content rules: first person, sentence case, no marketing words, no emoji, mistakes kept visible.
- Merging to the production branch publishes. Nothing posts to social automatically; any social post is a separate approval.

## Requirements

### Functional

- F1 Every URL in the current sitemap and every legacy redirect resolves on the new site with 200, or a 301 to its new home.
- F2 The machine surface answers the same requests as today: `llms.txt`, `llms-full.txt`, every page's `.md` twin, `/api/content.json`, the MCP and A2A endpoints, the `/.well-known/*` files, and the `Link` and `Vary: Accept` headers.
- F3 A contact message reaches Jeff; a request without a Turnstile token is rejected.
- F4 A 1:1 can be booked and paid for end to end in test mode, then once in live mode by Jeff.
- F5 "Start a project" links to a working page on highsignalsociety.com.
- F6 The Garden lists notes, essays and wiki pages by date, filterable without JavaScript (links, not client state).
- F7 Each page sets its favicon from the toolkit set (caret on home, pilcrow on essays, pencil on drafts, jk on About, caret-404 on 404).
- F8 Theme choice persists across visits with no flash of the wrong theme, and the site still renders correctly with JavaScript off (it follows the system setting).
- F9 Every awe photograph has its source URL and its actual licence or credit line recorded. Some JWST images are credited releases rather than plain public domain, so each one is checked.

### Quality

- Q1 Home page code under 60 KB gzipped (the current budget). LCP under 2.5 s on a mid-range phone over 4G; the awe photo is AVIF or WebP with responsive sizes.
- Q2 WCAG 2.2 AA. Text over photos passes 4.5:1. Visible focus. Skip link. Full keyboard use.
- Q3 Works with JavaScript off: every page renders on the server or is prerendered.
- Q4 A CSP with no inline-script exceptions beyond hashes. Sentry, or its replacement, only if Jeff keeps error reporting.
- Q5 A new verify skill and acceptance table for the new site, read from the production branch, run by a session that did not build the change.

## Milestones

The epics in [backlog.md](backlog.md), in order of need. Epic A is under way: the SvelteKit scaffold is on `dev` (#52, landed in #55).

| Epic | Outcome | Done when |
|---|---|---|
| A | Stack | The new app builds and deploys to a preview Worker from `dev` |
| B | Layout, themes and the awe layer | One page shows the full system on a phone and a laptop |
| C | Pages | Every page type exists with real ported content |
| D | Parity | The machine surface, feeds and redirects match the old site, checked by script |
| E | Content pipeline | One agent-drafted note goes from PR to published by Jeff's merge |
| F | Studio case study and 1:1 booking | The first case study is approved by its client and Jeff; a test booking completes and pays |
| G | Launch | The parity checklist passes, the site switches over, and the old build is kept for 30 days |

## Dependencies and approvals

- Jeff: the Cloudflare account and the jeffkazzee.dev zone. The DNS move is an approval in epic G.
- HSS: highsignalsociety.com's enquiry path must work before launch. That work happens in the HSS site's own repo.
- Client: written approval to publish the first case study.
- Jeff: scheduler choice and Stripe in live mode for 1:1s (money and accounts).
- Jeff: which webring to join.

## Privacy boundary

This repository is public. The PRD, the decisions and the backlog leave out client names, consent status and private notes. A client's name appears only after that client approves the case study.

## Open questions

- Unconfirmed readings: Q14 (no subdomain, and the site moves to Cloudflare in one cutover) and Q17 (HSS owns the enquiry, so the main action links off the site).
- Cutover order: move hosting to Cloudflare first on the Astro Worker (#43), or once with the new app.
- Design exploration: where does exploring design more deeply live (a lab section, a design-notes type in the Garden, experiments on Work)?
- Reach: which format, channel and cadence? Jeff wants to publish more often, so set a target.
- Launch gate: can the site launch without a published design case study?
- Default theme: night (Jeff's pick) or the system setting?
- Substack: does it stay the essay home with the blog mirroring it, or does the blog become canonical?
- Does the toolkit's Moving and Still edition toggle survive, given motion is one drift only?
- "etc" in the site map: /now, /uses, guestbook, blogroll?
- Keep Sentry, or drop error reporting?
- How does a contact message reach Jeff before email works (P9b)?
