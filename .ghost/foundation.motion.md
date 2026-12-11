---
for: Adding or changing a transition, animation, hover treatment or moving scene on jeffkazzee.dev.
materials:
  - locator: src/components/AgentDemo.astro
    note: The one moving scene and its still fallback
source: DESIGN.md on dev (Motion, including Jeff's 2026-11-26 agent demo line), PRODUCT.md (Design Principle 5). Confirmed by Jeff 2026-12-09.
---

## Usage

Fast and still. Motion is rare and slow, and it has to earn its place.

## Rules

- One ease: `cubic-bezier(0.22, 1, 0.36, 1)`.
- Allowed motion: hover color changes, and the `.reveal` fade-up on the
  project cards and the agent note, gated so readers without JavaScript see
  everything.
- Nothing moves in the hero.
- The one moving scene is the agent demo at the top of Projects
  (`src/components/AgentDemo.astro`). It loops only while it is on screen.
  Readers with reduced motion or no JavaScript see its finished state, still.
- Full `prefers-reduced-motion` support.
- Known gap: DESIGN.md names no durations. Reuse the durations already in the
  site's CSS and do not invent new ones.

## Never

- Never a second looping scene or decorative motion (pulse, float, glow,
  marquee). Instead: a still state or a hover color change.
- Never motion in the hero. Instead: let the image stand still.
