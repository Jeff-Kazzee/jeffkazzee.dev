// The opening picture. The crow crosses jobs off a list and leaves two standing.
import { C, rng, P, path, star, swipe } from './ink.mjs';
import { paintingCrow, brush, can } from './crow.mjs';

export const JOBS = ['Juggling terminal tabs', 'Keeping the laptop open', 'Clicking yes', 'Writing every step', 'Most code review'];
export const KEPT = ['Picking the work', 'Checking it got done'];

export function crowSymbols() {
	const c = paintingCrow(), r = rng(3);
	// The brush sits across the bill, bristles down and forward.
	return `<g id="brush">${brush(r)}</g><g id="crow-far" fill="${C.ink}">${c.far}</g><g id="crow" fill="${C.ink}">${c.body}${c.wing}` +
		c.head(`<g transform="translate(-104 28)rotate(30)"><use href="#brush"/></g>`) + '</g>' +
		`<g id="can" fill="${C.ink}">${can()}</g>`;
}

// A sheet of paper with a turned corner. The text is real text in the page's own font.
function sheet({ x, y, w, h, rot, size, lead, pad, gap, keepSize, keepLead, widths, r, last = 1 }) {
	const curl = Math.min(56, w * 0.13);
	const fold = `M0 ${h - curl}L${P(curl * 0.98, h - curl * 1.06)}L${P(curl, h + 2)}Z`;
	let out = `<g transform="translate(${x} ${y})rotate(${rot})">` +
		path(`M0 3L${P(w * 0.4, 0)}L${P(w * 0.72, 4)}L${P(w, -2)}L${P(w + 3, h * 0.5)}L${P(w - 1, h - 2)}L${P(curl, h + 2)}L${P(0, h - curl)}L${P(-3, h * 0.45)}Z`, `fill="${C.paper}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"`) +
		path(fold, `fill="${C.steel}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"`) + path(fold, 'fill="url(#d)"');
	out += `<g font-weight="900" fill="${C.ink}" letter-spacing="-.035em">`;
	JOBS.forEach((t, i) => (out += `<text x="${pad}" y="${pad + size * 0.9 + i * lead}" font-size="${size}">${t}</text>`));
	const y2 = pad + size * 0.9 + JOBS.length * lead + gap;
	KEPT.forEach((t, i) => (out += `<text x="${pad}" y="${y2 + i * keepLead}" font-size="${keepSize}">${t}</text>`));
	out += '</g>';
	JOBS.forEach((t, i) => {
		const yy = pad + size * 0.63 + i * lead, end = widths[i] * size + pad + size * 0.35;
		const a = [pad - size * 0.35, yy + (i % 2 ? 3 : -2)], b = [i === 4 ? end * last : end, yy + (i % 2 ? -4 : 2)];
		out += swipe(a, b, size * 0.29, r, { dry: i === 4 ? 0.12 : 0.26 });
	});
	return out + '</g>';
}
const W = [10.05, 11.15, 5.9, 8.4, 7.75]; // measured line widths in em

export function heroWide() {
	const r = rng(11);
	return `<svg class="hero-art wide" viewBox="0 0 800 600" role="img" aria-labelledby="hero-t hero-d" fill="${C.ink}">` +
		`<circle cx="612" cy="250" r="206" fill="${C.chalk}"/><path d="M700 64a206 206 0 0 1-190 366C670 440 800 230 700 64Z" fill="url(#d)"/>` +
		star(30, 26, 0.7, C.chalk) + star(776, 40, 1, C.chalk) + star(784, 470, 0.7, C.chalk) + star(470, 28, 0.6, C.orange) +
		sheet({ x: 10, y: 56, w: 452, h: 520, rot: -2.4, size: 33, lead: 54, pad: 40, gap: 36, keepSize: 40, keepLead: 54, widths: W, r }) +
		`<use href="#crow-far" transform="translate(288 56)scale(.83)"/><use href="#can" x="622" y="456"/><use href="#crow" transform="translate(288 56)scale(.83)"/></svg>`;
}
// Phones: the crow stands lower and closer, with one wing, so the words stay readable.
export function heroTall() {
	const r = rng(12);
	return `<svg class="hero-art tall" viewBox="0 0 390 366" role="img" aria-labelledby="hero-t hero-d" fill="${C.ink}">` +
		`<circle cx="318" cy="140" r="104" fill="${C.chalk}"/><path d="M364 46a104 104 0 0 1-100 184C340 240 420 130 364 46Z" fill="url(#d)"/>` + star(20, 12, 0.5, C.chalk) + star(376, 270, 0.6, C.chalk) +
		sheet({ x: 5, y: 22, w: 296, h: 334, rot: -2, size: 22, lead: 36, pad: 22, gap: 22, keepSize: 25.4, keepLead: 38, widths: W, r }) +
		`<use href="#can" transform="translate(342 280)scale(.5)"/><use href="#crow" transform="translate(174 72)scale(.42)"/></svg>`;
}
