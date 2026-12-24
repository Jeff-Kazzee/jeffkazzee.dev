# Space heroes

Run the existing full Linux verification on the exact PR head, with its answer key from fetched the fetched production ref. Existing A1 to A12 remain mandatory and unchanged. All inner HTML templates intentionally change their hero presentation. Other article bodies, homepage source, header, navigation, fonts, global palette and security configuration are preserved.

## Additive proof

- SPACE-HERO visits every sitemap and navigation page except home and the [standalone posts](./standalone-posts.md), plus the noindex offline and inquiry pages and the 404 page, at 1440 by 1000 and 390 by 844.
- Each route must have exactly one hero and one nonempty H1. Its local image must decode successfully, have AVIF and WebP sources, and carry the linked source, CC BY 4.0 license and crop notice. The heading clears the navigation, fits horizontally and stays at or below 56px. The document must not overflow horizontally. Browser errors fail the check. The hub and Advisor use their approved desktop/mobile object positions. Advisor copy is at most 25rem on the right at desktop and moves left on mobile. Context Engine’s Try the demo and Work with me’s Reserve a session must exist in the hero. Real pointer movement verifies their normal and hovered computed foreground/background colors, dark text and at least 4.5:1 contrast. Each state is saved with the page metrics.
- SPACE-VARIETY requires five distinct catalog images. Independent fixed-route expectations bind the hub to MIRI Pillars, Advisor to Arp 142, Browser Verification to Rho Ophiuchi, Team Worktree to Stephan’s Quintet and Plugin Lab to NIRCam Pillars.
- space-hero-metrics.json records every page and viewport. The evidence screens directory contains the four explicit 2026-11-02-dsh-{hub,advisor}-{desktop,mobile}-preview.png screenshots. Review those images for composition and readability. Metrics alone do not prove the visual design matches the approved prototype.
- scripts/space-heroes.test.mjs checks stable route selection, the twelve explicit heading migrations, populated local sources, approved public copy boundaries and SHA256 preservation of unrelated content and configuration. It supplements, never replaces, runtime proof.

A missing runtime result or screenshot is unverified, not passed. A11 changes must be explained by the approved presentation or two copy revisions, not dismissed globally. Do not change acceptance.md to accommodate a failure.
