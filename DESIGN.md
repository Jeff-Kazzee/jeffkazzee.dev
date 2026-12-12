# Design

The design direction for the redesign under way in `app/`. It is awe first, with strong minimalism. The decisions are in [docs/redesign/decisions.md](docs/redesign/decisions.md), and the work is tracked in [docs/redesign/backlog.md](docs/redesign/backlog.md).

The type, icons, favicons, logos and both palettes come from Jeff's design toolkit. Until the toolkit is imported (backlog A3), this file gives roles and rules but no token values. A3 brings in `tokens.json` and `tokens.css`, and after that they are the normative values. The live Astro site keeps its own system until cutover. That system is recorded at the end of this file, under "Current site (Astro), until cutover".

## Overview

Awe, then quiet. Each page opens on one curated public-domain photograph from JWST or NASA, full-bleed and cropped tight, with very few words over it, and the photographs rotate across pages. The photo carries the scale. Below it, the page is spare: one text column, a margin column for facts, left alignment and square corners. Proof marks from the toolkit appear only as a small detail, in status labels and corrections. The site should feel spacious and exact, never busy and never cute.

## Colors

- Two palettes from the toolkit tokens, night and day. Night is the default, and day sits behind a toggle. Whether the default should follow the system setting instead is an open question.
- One red thing per view.
- The awe photograph stays dark in the day theme, and the page below it switches to day.
- Status is always written in words, and color only backs it up.
- Text passes 4.5:1 in both themes. Text over a photograph sits on a scrim.
- Colors are written with `light-dark()` so one rule serves both themes.

## Typography

- The families come from the toolkit: Redaction, Redaction 35, Public Sans, Monaspace Neon and Monaspace Radon. All are self-hosted woff2 under the SIL Open Font License. Don't add another family.
- The toolkit defines six hierarchy levels. They are generated from the tokens as CSS classes (backlog F1), and pages use those classes rather than one-off sizes.
- Set uses: the home page's line is lowercase and set in Redaction. The 404's retracted title is set in Redaction 35. On awe pages, the name in the header can be set in Redaction in place of the wordmark.
- Sentence case everywhere except the home line, which is lowercase.

## Layout

- A 640px text column and a 232px margin column on wide screens. They fold into one column under 960px.
- The margin column holds facts: a case study's role, stack, dates and link, and a project's status.
- Text is left-aligned. Page margins come from the toolkit's spacing tokens.
- The awe layer is the one full-bleed element on a page.

## Elevation & Depth

Flat. No shadows, gradients, glassmorphism or glow. The one exception is the scrim on the awe layer. It is a flat translucent fill, or a gradient in a single direction, between the photograph and the text, and it is used only to make text over the photo legible.

## Shapes

Square corners throughout. Icons are drawn on a 24px grid.

## Components

- **Header and nav.** The wordmark, with the monogram under 640px. The nav is Studio, Work, Garden and About, followed by the theme toggle, with one rule line under the header. The mobile menu uses the native popover. On awe pages the header sits on the photograph. The toolkit forbids the wordmark on a photo, so there the header uses the monogram on a solid ground chip, or the name set in Redaction.
- **Awe layer.** One photograph with AVIF and WebP responsive sources, a scrim and a credit in a caption or the footer. It is the page's LCP element, so it gets `fetchpriority="high"` and is never lazy-loaded. Images below the fold load lazily.
- **Icons.** The toolkit's 36 icons are generated from `icons.json` into one `Icon.svelte`. They are drawn in `currentColor`, are `aria-hidden` unless labelled, and come in 16, 20 and 24 px.
- **Favicons.** Each page type has its own: the caret on home, the pilcrow on essays, the pencil on drafts, jk on About and caret-404 on the 404. A secret favicon appears on 1 in 40 loads. Default links in the head cover visitors without JavaScript.
- **Status labels.** A proof mark always carries a word, so the meaning never rests on the mark or its color.
- **Case study.** A long-form story: the problem in the client's terms, before and after screenshots at full width, three to five decisions with their reasoning, then the outcome. Facts go in the margin column.
- **Garden index.** Notes, essays and wiki pages listed by date. The filters are plain links, with no client-side state.
- **Contact form.** For messages that aren't client work. Client enquiries link to High Signal Society.
- **404.** The retracted title in Redaction 35 ("this page was pulled"), one line and a link home.
- Components are hand-built in Svelte 5 on the toolkit tokens, using native `<dialog>` and popover. There is no component library and no Storybook until there are more than about ten components.

## Motion

Only one thing moves: a slow scale drift on the awe photograph as you scroll. It is a few percent, never loops and animates only `transform`. It uses CSS scroll-driven animation as progressive enhancement, with no JavaScript fallback. Nothing moves under `prefers-reduced-motion` or in the toolkit's Still edition. Whether the Moving and Still edition toggle survives is an open question.

## Speed

The home page's first visit has a budget, enforced at build (backlog A4):

- code under 60 KB gzipped;
- preloaded fonts under 60 KB;
- the smallest AVIF awe image under 140 KB;
- 240 KB in total.

LCP is under 2.5 s on a throttled phone profile. Every page that has no server logic is prerendered.

## Do's and Don'ts

- Do open a page with one photograph and very few words.
- Do keep one action on the home page's first screen.
- Do write status in words, and use color only to back it up.
- Do credit every photograph with its source and its actual licence or credit line.
- Do write in first person, in sentence case, and keep mistakes visible.
- Don't put the wordmark on a photograph.
- Don't lazy-load the awe image, and don't give `fetchpriority="high"` to any other image.
- Don't add motion beyond the drift, and don't add a font family beyond the toolkit's.
- Don't use gradient text, glow, glassmorphism, stock photos, decorative illustration, side-stripe borders, hard offset shadows, `$` prompts, glitch effects, marquee, emoji, marketing words or em dashes in copy.

## Current site (Astro), until cutover

The Astro site at the root serves `dev` and `prod` until the cutover in epic G. Fixes to it keep this system, which has been in place since 2026-10-25. The section is removed with the Astro code (backlog L4). The rules above are for the new site; this site keeps its own, below.

Mountains in deep space, read calmly. The home page opens on the Cosmic Cliffs of the Carina Nebula, photographed by the James Webb Space Telescope: a ridge of gold and rust gas under a field of stars. The rest of the site is the dark sky around it. The image carries the drama, and the type stays quiet.

### Theme and palette

The site is dark only, with a deep-space background, star-white text and one amber accent taken from the nebula. The color strategy is restrained: amber is the only loud color on any screen, and the hero image carries the rest.

| Token | Value | Role |
|---|---|---|
| `--bg` | `#0b0e1a` | page background (space-black) |
| `--bg-raised` | `#11152a` | code blocks |
| `--surface` | `#161b2e` | panels, cards, screenshot frames (ridge-night) |
| `--ink` | `#f4f1ea` | headings and body (star-white) |
| `--ink-soft` | `#c9c7c0` | secondary text |
| `--ink-faint` | `#8a8fa3` | captions, metadata, dates (5.9:1 on `--bg`) |
| `--line` | `rgb(123 156 194 / 0.22)` | hairline borders |
| `--accent` | `#e8a04c` | nebula-amber: links, primary buttons, active-work status, live dot |
| `--accent-bright` | `#f2c879` | dust-gold: hover, links over the hero |
| `--glacier` | `#7b9cc2` | shipped status (6.7:1 on `--bg`) |
| `--neutral` | `#b8bccb` | demo and deprecated status |
| `--rust` | `#b5532a` | large text and borders only. About 3.3:1, so never small text |

Status words are always printed. Color is never the only signal.

### Type

- Headings and body: **IBM Plex Sans**. Headings are 600 in sentence case. Body is 400 at 1.0625rem, with line height 1.65 and a 66ch measure.
- Site name only: **Big Shoulders** 800, uppercase, 1.4rem.
- Metadata only (status, stack, hostnames, code): **JetBrains Mono** at 0.8rem. Never used for buttons, nav or section labels.
- Fonts are self-hosted and subset to Latin, with fallback faces scaled to the same width so nothing jumps when fonts load. Only the body font is preloaded.
- Sizes: page h1 `clamp(2rem, 3.6vw, 2.75rem)`, home h1 `clamp(2.1rem, 4vw, 3.1rem)`, h2 `clamp(1.5rem, 2.4vw, 1.875rem)`, card and post titles 1.1 to 1.2rem.
- No uppercase headings and no status lines above the headline.

### Hero and home

- The hero is one `<Picture>` of `src/assets/cosmic-cliffs.jpg`, AVIF with a WebP fallback. A phone downloads 33 KB.
- Its height is `clamp(30rem, 72vh, 42rem)`, and the header sits over the image.
- The copy is left-aligned in a 34rem column on a dark left-side scrim, so it never runs across the bright ridge. On phones the scrim darkens the lower half instead.
- It holds a headline, a lede and two buttons, with a small image credit at the bottom right.
- The home sections, in order:
  1. Vivary: screenshot and text side by side.
  2. Projects: four cards in a 2 by 2 grid, each linking to its live site, picked by slug in `src/pages/index.astro`. A card needs a screenshot and a `verified` stamp or the build fails. Then three rows link to project pages.
  3. Writing: the three newest posts, as rows.
  4. For agents: the agent note, kept word for word.
  5. Get in touch.

### Components, motion and speed

- Cards have no box. Each is a 16:10 screenshot frame, a 600-weight title, a short description, then a mono status and hostname. Hover brightens the screenshot and turns the title gold.
- Buttons are 44px tall with a 4px radius, and the label is sentence case in Plex 600. The primary button is amber with space-black text, and the secondary is a hairline outline.
- Rows are separated by hairlines and hold a title, a faint description and a mono status. Radius is 4px everywhere, with no shadows.
- Motion is rare and uses `cubic-bezier(0.22, 1, 0.36, 1)`. It covers hover color changes, plus a `.reveal` fade-up on the project cards and agent note, gated so readers without JavaScript see everything. Nothing moves in the hero.
- The agent demo (`src/components/AgentDemo.astro`) loops only while it is on screen. Readers with reduced motion or no JavaScript see its finished state, still.
- Speed is part of the design, and the README covers it under Speed. In short: prerender on hover, inlined CSS, self-hosted subset fonts with width-matched fallbacks, an AVIF hero, the first image eager and the rest lazy, native view transitions, a network-first service worker with offline support, and a 240 KB first-visit budget enforced at build.
- `scripts/generate-og.mjs` builds `public/og-default.png` from the hero image.

### Bans

Gradient text, glow, glassmorphism, stock photos, decorative illustration, side-stripe borders, hard offset shadows, `$` prompts, glitch effects, marquee, em dashes in copy.
