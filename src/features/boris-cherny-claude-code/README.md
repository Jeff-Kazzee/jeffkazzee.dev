# The Boris Cherny article

A long post at `/blog/boris-cherny-claude-code/` with its own layout, drawings and checklist.

- `content.mjs` holds the words and sources. The page and its Markdown version both read it. Change a fact there.
- `src/content/blog/boris-cherny-claude-code.md` lists the post on the Writing page, in the feed and in the content index. Its title, description and date have to match `content.mjs`.
- `Feature.astro` is the page shell. `components/` has one file per part.
- `art/` draws every picture as SVG at build time. Each diagram has a wide drawing and a phone drawing.
- `guide.js` marks your place in the contents, saves the checklist and runs the wagon. The page works without it.
- `make-share.mjs` redraws the share image after the title or the opening drawing changes. It needs Playwright.

`node --test scripts/boris-guide.test.mjs` checks the built page. CI runs it.
