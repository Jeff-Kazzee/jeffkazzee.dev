// Shared pieces for the diagrams: signboards, arrows, the wagon.
import { C, f, P, path } from './ink.mjs';

// A painted board on posts. lines is one or two strings.
export function sign(x, y, w, lines, { size = 24, rot = 0, fill = C.paper, color = C.ink, posts = 0, n = '', pad = 12 } = {}) {
	const list = [].concat(lines), h = list.length * size * 1.12 + pad * 1.5;
	const post = posts ? `<g stroke="${C.ink}" stroke-width="3" fill="${C.steel}"><path d="M${P(w * 0.2, h)}v${posts}h8v-${posts}ZM${P(w * 0.8 - 8, h)}v${posts}h8v-${posts}Z"/></g>` : '';
	const nw = n ? size * (n === 1 ? 1.2 : 1.5) : 0;
	return `<g transform="translate(${f(x)} ${f(y)})${rot ? `rotate(${rot})` : ''}">${post}` +
		path(`M0 1L${P(w * 0.5, -1, w, 1, w + 1, h * 0.5, w - 1, h)}L${P(w * 0.4, h + 1, 0, h - 1)}Z`.replace(/L([^LZ]+)/g, (_, m) => 'L' + m), `fill="${fill}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"`) +
		(n ? `<text x="${f(pad)}" y="${f(pad * 0.75 + size * 0.9)}" font-size="${f(size * 1.1)}" font-weight="900" font-style="italic" fill="${C.red}">${n}</text>` : '') +
		`<g font-size="${size}" font-weight="900" letter-spacing="-.03em" fill="${color}">` +
		list.map((t, i) => `<text x="${f(n ? pad + nw * 0.62 : w / 2)}" y="${f(pad * 0.75 + size * (0.86 + i * 1.12))}"${n ? '' : ' text-anchor="middle"'}>${t}</text>`).join('') + '</g></g>';
}
// The change, seen from above: an orange crate on a flat wagon.
export const wagon = (attrs = '') => `<g ${attrs}><g stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"><path d="M-31-16H31V16H-31Z" fill="${C.steel}"/><path d="M-19-19H19V19H-19Z" fill="${C.orange}"/><path d="M-19-19 19 19M19-19-19 19" fill="none" stroke-width="2.4"/><path d="M31-5h7v10h-7ZM-31-5h-7v10h7Z" fill="${C.chalk}" stroke-width="2.4"/></g></g>`;
// An inked arrowhead sitting on a track or line.
export const arrow = (x, y, deg, s = 1, fill = C.chalk) => path('M-9-11L13 0L-9 11L-4 0Z', `transform="translate(${f(x)} ${f(y)})rotate(${f(deg)})scale(${s})" fill="${fill}" stroke="${C.ink}" stroke-width="2.4" stroke-linejoin="round"`);

// A cloud built from arcs, dotted along the bottom.
export function cloud(x, y, k = 1) {
	const d = 'M40 150A52 52 0 0 1 46 48A66 66 0 0 1 150 14A84 84 0 0 1 300 10A70 70 0 0 1 410 40A58 58 0 0 1 424 150Q420 168 396 166H70Q48 168 40 150Z';
	return `<g transform="translate(${f(x)} ${f(y)})scale(${k})">` + path(d, `fill="${C.chalk}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"`) +
		path('M40 150A52 52 0 0 1 8 112Q40 148 96 140Q150 158 214 142Q280 158 340 140Q400 150 454 112A58 58 0 0 1 424 150Q420 168 396 166H70Q48 168 40 150Z', 'fill="url(#d)"') +
		`<path d="M150 14Q128 22 118 44M300 10Q282 6 262 16M410 40Q392 38 376 48" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/></g>`;
}
const mark = (x, y, ok) => ok
	? `<path d="M${P(x, y)}l5 6 10-13" fill="none" stroke="${C.chalk}" stroke-width="3.6" stroke-linecap="square"/>`
	: `<path d="M${P(x + 1, y - 7)}l12 12m0-12l-12 12" fill="none" stroke="${C.orange}" stroke-width="3.8" stroke-linecap="square"/>`;
// The rented computer: monitor, tower, luggage tag.
export function machine(x, y, k = 1) {
	const rows = [[1, 74], [1, 92], [0, 58], [1, 84]];
	return `<g transform="translate(${f(x)} ${f(y)})scale(${k})" stroke-linejoin="round"><g stroke="${C.ink}" stroke-width="4">` +
		path('M168 24H236V178H168Z', `fill="${C.steel}"`) + path('M168 24L182 12H250L236 24ZM236 24L250 12V166L236 178Z', `fill="${C.slate}"`) +
		path('M52 142H108L116 166H44Z', `fill="${C.steel}"`) + path('M28 166H132V178H28Z', `fill="${C.chalk}"`) +
		path('M0 0H160V142H0Z', `fill="${C.chalk}"`) + path('M14 14H146V122H14Z', `fill="${C.night}"`) + '</g>' +
		path('M168 24H236V178H168Z', 'fill="url(#d)"') +
		rows.map(([ok, w], i) => mark(26, 36 + i * 25, ok) + `<path d="M50 ${36 + i * 25}h${w}" stroke="${ok ? C.steel : C.orange}" stroke-width="5"/>`).join('') +
		`<g fill="${C.ink}"><path d="M180 40H224V48H180ZM180 58H224V66H180ZM180 76H224V84H180Z"/><circle cx="190" cy="158" r="6"/></g><circle cx="210" cy="158" r="6" fill="${C.orange}" stroke="${C.ink}" stroke-width="2.4"/><path d="M122 132h14" stroke="${C.ink}" stroke-width="4"/></g>`;
}
// A closed laptop from above and in front, asleep.
export const laptop = (x, y, k = 1) => `<g transform="translate(${f(x)} ${f(y)})scale(${k})" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round">` +
	path('M44 0H236L280 52H0Z', `fill="${C.steel}"`) + path('M44 0H236L280 52H0Z', 'fill="url(#d)" stroke="none"') + path('M0 52H280V60Q280 68 270 68H10Q0 68 0 60Z', `fill="${C.chalk}"`) + path('M116 52H164V57H116Z', `fill="${C.ink}" stroke="none"`) +
	path('M60 8H222L226 13H56Z', `fill="${C.chalk}" stroke="none"`) + '</g>';
export const phone = (x, y, k = 1) => `<g transform="translate(${f(x)} ${f(y)})scale(${k})" stroke-linejoin="round"><path d="M0 0H92V168H0Z" fill="${C.ink}" stroke="${C.chalk}" stroke-width="4"/><path d="M9 16H83V146H9Z" fill="${C.chalk}"/><path d="M34 7H58M40 157H52" stroke="${C.chalk}" stroke-width="3"/>` +
	`<path d="M20 34H60M20 46H72" stroke="${C.ink}" stroke-width="5"/><path d="M20 62H72V96H20Z" fill="url(#d)"/><path d="M20 108H72V132H20Z" fill="${C.orange}"/><path d="M37 119l6 7 13-15" fill="none" stroke="${C.ink}" stroke-width="4.5"/></g>`;
// What stays on the desk: a framed photo, a key, and a page that stops halfway, pencil still on it.
export const frame = (x, y, k = 1) => `<g transform="translate(${f(x)} ${f(y)})scale(${k})" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"><path d="M0 0H84V96H0Z" fill="${C.orange}"/><path d="M12 12H72V84H12Z" fill="${C.chalk}"/><path d="M12 84L32 48L46 66L56 52L72 84Z" fill="${C.ink}" stroke="none"/><circle cx="56" cy="30" r="7" fill="none" stroke-width="3"/></g>`;
export const key = (x, y, k = 1) => `<g transform="translate(${f(x)} ${f(y)})scale(${k})" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round" fill="${C.chalk}"><path d="M40 8H112V22H104V32H94V22H86V28H76V22H40Z"/><circle cx="22" cy="15" r="20"/><circle cx="17" cy="15" r="7" fill="${C.blue}"/></g>`;
export const note = (x, y, k = 1) => `<g transform="translate(${f(x)} ${f(y)})scale(${k})rotate(-4)" stroke="${C.ink}" stroke-linejoin="round"><path d="M0 0H86V96H0Z" fill="${C.paper}" stroke-width="4"/><path d="M13 20H60" stroke-width="7"/><path d="M13 37H72M13 50H72M13 63H38" fill="none" stroke-width="3.6"/><g transform="translate(43 66)rotate(-38)" stroke-width="3.4"><path d="M0 0L15-7V7Z" fill="${C.chalk}"/><path d="M15-7H64V7H15Z" fill="${C.orange}"/><path d="M64-7H73V7H64Z" fill="${C.steel}"/><path d="M0 0L6-2.8V2.8Z" fill="${C.ink}" stroke="none"/></g></g>`;
export const text = (x, y, size, t, a = '') => `<text x="${f(x)}" y="${f(y)}" font-size="${size}"${a && ' ' + a}>${t}</text>`;
