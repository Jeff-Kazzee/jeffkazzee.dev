# Standalone posts

A standalone post has its own page, layout and opening drawing. It is not a space-hero route. The list is `standalone` in `scripts/browser.mjs`. It names each path, so setting a flag on a page can't remove that page from SPACE-HERO. Add a path only when Jeff has approved that page's design.

STANDALONE visits each path at 1440 by 1000, 390 by 844 and 320 by 640, and at 390 by 844 with text at 200%. Each run needs all of the following.

- Layout: exactly one nonempty H1, inside the viewport and clear of the navigation. No horizontal overflow. No space hero on the page.
- Drawings: an opening drawing. Every visible drawing is at least 100px tall, stays inside the viewport, and has a title and a description. Any other graphic is hidden from screen readers. The share image loads at 1200 by 630.
- Accessibility: page language, no skipped heading levels, a name on every link, button and field, a working skip link, the main navigation and a link back to Writing.
- No browser errors.

`standalone-metrics.json` records every value, and `screens/` has one picture per run. The checks don't measure contrast or prove that a drawing is easy to read. Look at the pictures.

A1 to A12 still cover these posts like any other page, including console errors, links and the CSP.
