---
for: Setting or styling any text on jeffkazzee.dev.
materials:
  - locator: src/styles/global.css
    note: Font faces, fallbacks and type sizes
source: DESIGN.md (Typography). Confirmed by Jeff 2026-12-09.
---

## Usage

Calm and readable on a laptop first. The type was revised on 2026-10-26 after
the first version read as too large and too loud, so when in doubt go smaller
and quieter.

## Rules

- Headings and body use IBM Plex Sans. Headings are 600 and sentence case.
  Body is 400 at 1.0625rem, line height 1.65, measure 66ch.
- Big Shoulders 800, uppercase, 1.4rem, sets the site name and nothing else.
- JetBrains Mono at 0.8rem sets metadata only: status, stack, hostnames and
  code.
- Sizes: page h1 `clamp(2rem, 3.6vw, 2.75rem)`, home h1
  `clamp(2.1rem, 4vw, 3.1rem)`, h2 `clamp(1.5rem, 2.4vw, 1.875rem)`, card and
  post titles 1.1 to 1.2rem.
- Fonts are self-hosted with a Latin subset and fallback faces scaled to the
  same width, so nothing jumps when fonts load. Only the body font is preloaded.

## Never

- Never mono for buttons, navigation, section labels or body copy. Instead:
  Plex Sans.
- Never uppercase headings or a status line above the headline. Instead: a
  sentence-case Plex 600 headline first.
- Never Big Shoulders beyond the site name. Instead: Plex Sans 600.
