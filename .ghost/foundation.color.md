---
for: Choosing or applying color on jeffkazzee.dev.
materials:
  - locator: src/styles/global.css
    note: The color tokens named below
source: DESIGN.md (Visual Theme, Color Palette), PRODUCT.md (Design Principle 4, Accessibility). Confirmed by Jeff 2026-12-09.
---

## Usage

Dark only: a deep-space background, star-white text and one amber accent taken
from the nebula. The color strategy is restrained. Amber is the only loud color
on any screen, and the hero image carries the rest. Status words carry meaning;
color backs them up.

## Rules

- Use the tokens in `src/styles/global.css` by role:
  - `--bg` `#0b0e1a`: page background.
  - `--bg-raised` `#11152a`: code blocks.
  - `--surface` `#161b2e`: panels, cards, screenshot frames.
  - `--ink` `#f4f1ea`: headings and body.
  - `--ink-soft` `#c9c7c0`: secondary text.
  - `--ink-faint` `#8a8fa3`: captions, metadata, dates.
  - `--line` `rgb(123 156 194 / 0.22)`: hairline borders.
  - `--accent` `#e8a04c`: links, primary buttons, active-work status, the live dot.
  - `--accent-bright` `#f2c879`: hover, and links over the hero.
  - `--glacier` `#7b9cc2`: shipped status.
  - `--neutral` `#b8bccb`: demo and deprecated status.
  - `--rust` `#b5532a`: large text and borders only.
- Amber is the only loud color on a screen.
- Every status is printed as a word. Color is never the only signal.
- `--rust` is about 3.3:1 on `--bg`, so it never sets small text.
- Body text holds 7:1 contrast on the background. The accent sets text only
  where it passes 4.5:1.

## Never

- Never a second accent to make a section pop. Instead: let the hero or a
  screenshot carry color and keep the chrome on the ink and surface tokens.
- Never a light theme or a light section. Instead: `--bg` and `--surface`.
- Never a one-off hex value. Instead: a token from the list above.
