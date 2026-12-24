// Draws the 1200 by 630 share image from the same art as the page.
// Needs Playwright somewhere on the machine. Not part of the build. From the project root:
//   PLAYWRIGHT=/path/to/playwright/index.js CHROME=/path/to/chrome node src/features/boris-cherny-claude-code/make-share.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { DEFS } from './art/crow.mjs';
import { crowSymbols, heroWide } from './art/hero.mjs';
import { meta } from './content.mjs';
const { default: pw } = await import(process.env.PLAYWRIGHT || 'playwright');
const sharp = createRequire(import.meta.url)('sharp');
const root = new URL('../../../', import.meta.url), out = new URL(`public/blog/${meta.slug}/share.png`, root);
const font = (n) => readFileSync(new URL(`./fonts/${n}.woff2`, import.meta.url)).toString('base64');
const face = (n, w, s = 'normal') => `@font-face{font-family:'Public Sans';font-weight:${w};font-style:${s};src:url(data:font/woff2;base64,${font(n)})}`;
// Same split as the page: the claim, then the doubt in the crow's paint.
const [, claim, doubt] = meta.title.match(/^(.*\.) (.*)$/) ?? ['', meta.title, ''];
const html = `<style>${face('regular', 400)}${face('black', 900)}${face('italic', 900, 'italic')}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#08131d;color:#f6f6ea;font-family:'Public Sans';padding:20px}
main{position:relative;width:1160px;height:590px;background:#102134;border:4px solid #f6f6ea;overflow:hidden}
h1{position:absolute;left:40px;top:40px;font-size:108px;line-height:.88;font-weight:900;font-style:italic;letter-spacing:-.055em;width:440px}
h1 span{display:block;color:#ff4d31}
p{position:absolute;left:44px;bottom:36px;font-size:30px;font-style:italic;font-weight:900;letter-spacing:-.045em}
.hero-art{position:absolute;right:-6px;bottom:-6px;width:704px;overflow:visible}</style>
<svg width="0" height="0" style="position:absolute"><defs>${DEFS}${crowSymbols()}</defs></svg><main><h1>${claim} <span>${doubt}</span></h1>${heroWide()}<p>jeffkazzee.dev</p></main>`;
const b = await pw.chromium.launch({ executablePath: process.env.CHROME }), page = await b.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html); await page.evaluate(() => document.fonts.ready);
const shot = await page.screenshot(); await b.close();
const png = await sharp(shot).png({ palette: true, colours: 64, effort: 10 }).toBuffer();
mkdirSync(new URL('./', out), { recursive: true }); writeFileSync(out, png);
console.log('share.png', png.length);
