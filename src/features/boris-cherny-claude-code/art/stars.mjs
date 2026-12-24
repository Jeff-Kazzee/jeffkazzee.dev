// How the twelve fit together. The lines are the "Works with" links from content.mjs.
// The orange one is the only link Boris makes himself.
import { C, P, f, star, angle, polar } from './ink.mjs';
import { text } from './parts.mjs';
import { ideas } from '../content.mjs';

const T = `fill="${C.chalk}" font-weight="900" letter-spacing="-.03em"`;
const PINK = 'fill="#ff8068"';
// Lines stop short of the words.
const HALO = `stroke="${C.blue}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"`;
const NAME = Object.fromEntries(ideas.map((i) => [i.n, i.short]));
const LINKS = [...new Set(ideas.flatMap((i) => i.related.map((r) => [i.n, r].sort((a, b) => a - b).join())))].map((k) => k.split(',').map(Number));

/** pos: number to [x, y, label dx, label dy, anchor]. k scales the stars, size is the label size.
 * @param {Record<string, any[]>} pos @param {{ k: number, size: number }} o */
function chart(pos, { k, size }) {
	const R = (n) => (n === 4 ? 2 : 1) * k * 17, big = f(size * 1.25);
	let lines = '', bright = '';
	for (const [a, b] of LINKS) {
		const [p, q] = [pos[a], pos[b]], g = angle(p, q), boris = a === 4 && b === 10;
		const s = polar(p, g, R(a) + 8 * k), e = polar(q, g + 180, R(b) + 8 * k), d = `d="M${P(...s)}L${P(...e)}"`;
		if (boris) bright = `<path ${d} stroke="${C.orange}" stroke-width="${f(8 * k)}"/>`;
		else lines += `<path ${d}/>`;
	}
	const dots = Object.entries(pos).map(([n, [x, y]]) => {
		const r = R(+n);
		return star(x, y, (r / 17) * 2.5, C.chalk) + `<circle cx="${x}" cy="${y}" r="${f(r)}" fill="${n === '4' ? C.orange : C.chalk}" stroke="${C.blue}" stroke-width="${f(2.4 * k)}"/>` + text(x - r * 0.05, y + r * 0.42, f(r * 1.2), n, 'text-anchor="middle" font-weight="900" font-style="italic" letter-spacing="-.06em"');
	}).join('');
	const labels = Object.entries(pos).map(([n, [x, y, dx, dy, a = 'start']]) => text(x + dx, y + dy, n === '4' ? big : size, NAME[n], a === 'start' ? '' : `text-anchor="${a}"`)).join('');
	return `<g stroke="${C.slate}" stroke-width="${f(3 * k)}" stroke-dasharray="${f(k)} ${f(8 * k)}" stroke-linecap="round">${lines}</g>${bright}<g ${T} ${HALO}>${labels}</g>${dots}`;
}
const grid = (cx, cy, rs, a) => rs.map((r) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('') + [...Array(a).keys()].map((i) => `<path d="M${P(...polar([cx, cy], (i * 180) / a, rs.at(-1)))}L${P(...polar([cx, cy], (i * 180) / a + 180, rs.at(-1)))}"/>`).join('');
const dust = (w, h, n) => { let s = 9, d = ''; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) d += `M${P(r() * w, r() * h)}h.1`; return `<path d="${d}" stroke="${C.chalk}" stroke-width="3" stroke-linecap="round" opacity=".5"/>`; };
const sky = (w, h, c, rs, n) => `<g fill="none" stroke="${C.slate}" stroke-width="1.3" opacity=".38">${grid(...c, rs, 6)}</g>${dust(w, h, n)}`;

export function starsWide() {
	const pos = {
		11: [150, 128, 0, -40, 'middle'], 12: [560, 92, 36, 8], 2: [262, 236, 0, -40, 'middle'], 3: [416, 204, 0, -40, 'middle'], 1: [372, 354, 36, 10],
		4: [566, 312, 68, -44], 6: [908, 304, 0, -40, 'middle'], 7: [972, 456, 0, 54, 'middle'], 8: [856, 590, 36, 12], 10: [716, 500, 36, -8], 5: [540, 486, 0, 54, 'middle'], 9: [344, 534, -36, 8, 'end']
	};
	return `<svg class="wide" viewBox="0 0 1080 640" role="img" aria-labelledby="system-t system-d" fill="${C.ink}">` + sky(1080, 640, [566, 312], [120, 250, 400, 560], 70) + chart(pos, { k: 1.08, size: 23 }) +
		`<g ${T} ${HALO}>${text(635, 293, 21, 'Where I’d start', PINK)}${text(676, 390, 21, 'Boris links', PINK)}${text(676, 416, 21, '10 to 4 himself', PINK)}</g></svg>`;
}
export function starsTall() {
	const pos = {
		8: [40, 96, 0, -34], 7: [214, 78, 30, 7], 6: [354, 196, -30, 16, 'end'], 10: [172, 228, 30, 9], 5: [88, 296, -34, -34], 9: [40, 428, 18, -20],
		4: [184, 440, 168, -42, 'end'], 1: [86, 536, 29, -3], 2: [84, 652, 31, 14], 3: [196, 586, 4, 44, 'middle'], 12: [354, 582, 30, 44, 'end'], 11: [44, 760, 30, 14]
	};
	return `<svg class="tall" viewBox="0 0 390 806" role="img" aria-labelledby="system-t system-d" fill="${C.ink}">` + sky(390, 806, [184, 440], [90, 190, 310, 430], 42) + chart(pos, { k: 0.9, size: 18.5 }) +
		`<g ${T} ${HALO}>${text(352, 421, 18.5, 'Where I’d start', PINK + ' text-anchor="end"')}${['Boris links', '10 to 4', 'himself'].map((t, i) => text(194 + i * 3, 294 + i * 21, 18.5, t, PINK)).join('')}</g></svg>`;
}
