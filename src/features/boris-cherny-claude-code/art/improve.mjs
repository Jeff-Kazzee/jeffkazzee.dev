// Section 10. The photo shrinks, the page gets measured, the try stays or goes.
// Example numbers, and the picture says so.
import { C, P, f, path } from './ink.mjs';
import { sign, text } from './parts.mjs';

// Page size in KB, whether the try was kept, whether a guest could still book.
export const TRIES = [
	[620, 1, 1], [480, 1, 1], [535, 0, 1], [352, 1, 1], [398, 0, 1], [186, 0, 0], [296, 1, 1], [262, 1, 1], [232, 1, 1]
];
const LIMIT = 240, T = `fill="${C.chalk}"`, B = 'font-weight="900" letter-spacing="-.03em"', SOFT = '#ff8068';
function plot({ x0, dx, top, bottom, r, sw }) {
	const X = (i) => x0 + i * dx, Y = (v) => bottom - ((v - 120) / 510) * (bottom - top);
	let best = TRIES[0][0], d = `M${P(X(0), Y(best))}`, dots = '', drops = '';
	TRIES.forEach(([v, keep], i) => {
		if (i && keep) { d += `H${f(X(i))}V${f(Y(v))}`; best = v; }
		if (!keep) drops += `<path d="M${P(X(i), Y(best))}V${f(Y(v))}" stroke="${SOFT}" stroke-width="${sw * 0.6}" stroke-dasharray="3 5"/>`;
		dots += keep ? `<circle cx="${f(X(i))}" cy="${f(Y(v))}" r="${r}" fill="${C.chalk}" stroke="${C.blue}" stroke-width="3"/>` : undone(X(i), Y(v), r + 1);
	});
	return { X, Y, svg: `<path d="${d}" fill="none" stroke="${C.chalk}" stroke-width="${sw}"/>${drops}${dots}` };
}
const undone = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${C.blue}" stroke="${SOFT}" stroke-width="3"/><path d="M${P(x - r * 0.42, y - r * 0.42)}l${P(r * 0.84, r * 0.84)}m0-${f(r * 0.84)}l${P(-r * 0.84, r * 0.84)}" stroke="${SOFT}" stroke-width="3"/>`;
// Yes or no, one ticket per try.
const tickets = (X, y, w, h, size) => TRIES.map(([, , ok], i) => {
	const x = X(i) - w / 2;
	return path(`M${P(x, y + 1)}L${P(x + w, y - 1)}L${P(x + w, y + h)}L${P(x, y + h - 1)}Z`, ok ? `fill="none" stroke="${C.steel}" stroke-width="2.4"` : `fill="${C.orange}" stroke="${C.orange}" stroke-width="3"`) + text(X(i), y + h / 2 + size * 0.35, size, ok ? 'Yes' : 'No', `text-anchor="middle" font-weight="900" letter-spacing="-.02em" fill="${ok ? C.chalk : C.ink}"`);
}).join('');

export function improveWide() {
	const a = plot({ x0: 440, dx: 72, top: 96, bottom: 366, r: 9, sw: 4 }), ty = a.Y(LIMIT), x5 = a.X(5), Q = 452;
	return `<svg class="wide" viewBox="0 0 1080 572" role="img" aria-labelledby="improve-t improve-d" fill="${C.ink}">` +
		// the three moves
		`<path d="M44 116C0 184 0 320 42 384" fill="none" stroke="${C.steel}" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>` + path('M58 96L46 124L36 110Z', `fill="${C.steel}"`) +
		`<path d="M140 104V178M140 232V306" stroke="${C.steel}" stroke-width="5"/>` + path('M130 172H150L140 188ZM130 300H150L140 316Z', `fill="${C.steel}"`) +
		sign(56, 62, 236, 'Shrink the photo', { n: 1, rot: -1 }) + sign(56, 190, 262, 'Estimate page size', { n: 2, rot: 1 }) + sign(56, 318, 190, ['Keep it', 'or undo it'], { n: 3, rot: -1 }) +
		`<g ${T}><circle cx="70" cy="444" r="9"/>${text(90, 451, 21, 'Kept')}${undone(164, 444, 10)}${text(184, 451, 21, 'Undone')}</g>` + sign(56, 486, 262, 'Example sizes in KB', { size: 22, fill: C.orange, rot: -1 }) +
		// size
		`<path d="M400 ${f(ty)}H1050" stroke="${C.orange}" stroke-width="4" stroke-dasharray="14 7"/><path d="M${f(x5)} ${f(a.Y(186) + 14)}V${Q - 6}" stroke="${SOFT}" stroke-width="3" stroke-dasharray="3 6"/>` + a.svg +
		`<g ${T}>${text(400, 56, 29, 'Estimated page size on a phone', B)}${text(a.X(0) - 16, a.Y(620) + 8, 22, 620, B + ' text-anchor="end"')}${text(a.X(8), a.Y(232) + 36, 22, 232, B + ' text-anchor="middle"')}${text(404, ty - 12, 22, 'Limit: 240 KB', B)}` +
		`${text(x5 + 22, 108, 22, 'Try 5 met the limit by', B)}${text(x5 + 22, 135, 22, 'dropping the booking', B)}${text(x5 + 22, 162, 22, `form. <tspan fill="${SOFT}">Undone.</tspan>`, B)}</g><path d="M${f(x5)} ${f(a.Y(186) - 14)}V100H${f(x5 + 14)}" fill="none" stroke="${SOFT}" stroke-width="3"/>` +
		// can they book
		`<path d="M400 388H${f(x5 - 14)}M${f(x5 + 14)} 388H1050" stroke="${C.slate}" stroke-width="2"/><g ${T}>${text(400, 428, 29, 'Can guests still book a table?', B)}</g>` + tickets(a.X, Q, 56, 38, 21) +
		`<g ${T} text-anchor="middle">${TRIES.map((_, i) => text(a.X(i), 526, 20, i ? i : 'Start')).join('')}</g></svg>`;
}
export function improveTall() {
	const a = plot({ x0: 34, dx: 40.2, top: 256, bottom: 500, r: 7.5, sw: 3.6 }), ty = a.Y(LIMIT), x5 = a.X(5), Q = 556;
	return `<svg class="tall" viewBox="0 0 390 706" role="img" aria-labelledby="improve-t improve-d" fill="${C.ink}">` +
		`<path d="M218 35H344Q366 35 366 59V130Q366 154 342 154H246" fill="none" stroke="${C.steel}" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"/>` + path('M206 35L224 25V45Z', `fill="${C.steel}"`) +
		sign(14, 14, 184, 'Shrink the photo', { n: 1, size: 18.6, rot: -1, pad: 10 }) + sign(40, 72, 206, 'Estimate page size', { n: 2, size: 18.6, rot: 1, pad: 10 }) + sign(22, 131, 206, 'Keep it or undo it', { n: 3, size: 18.6, rot: -1, pad: 10 }) +
		`<path d="M12 ${f(ty)}H378" stroke="${C.orange}" stroke-width="3.6" stroke-dasharray="11 6"/><path d="M${f(x5)} ${f(a.Y(186) + 12)}V503" stroke="${SOFT}" stroke-width="2.6" stroke-dasharray="3 5"/>` + a.svg +
		`<g ${T}>${text(14, 224, 23, 'Estimated page size on a phone', B)}${text(14, a.Y(620) + 31, 18.5, 620, B)}${text(a.X(8), a.Y(232) + 30, 18.5, 232, B + ' text-anchor="middle"')}${text(14, ty - 10, 18.5, 'Limit: 240 KB', B)}` +
		`${text(379, 262, 18.4, 'Try 5 met the limit by', B + ' text-anchor="end"')}${text(379, 284, 18.4, 'dropping the booking', B + ' text-anchor="end"')}${text(379, 306, 18.4, `form. <tspan fill="${SOFT}">Undone.</tspan>`, B + ' text-anchor="end"')}</g><path d="M${f(x5)} ${f(a.Y(186) - 12)}V318" stroke="${SOFT}" stroke-width="2.6"/>` +
		`<path d="M12 512H378" stroke="${C.slate}" stroke-width="2"/><g ${T}>${text(14, 542, 23, 'Can guests still book a table?', B)}</g>` + tickets(a.X, Q, 36.5, 32, 18.4) +
		`<g ${T} text-anchor="middle">${TRIES.map((_, i) => text(a.X(i) + (i ? 0 : 2), 612, 18.4, i ? i : 'Start')).join('')}</g>` + sign(14, 640, 188, 'Example sizes in KB', { size: 18.4, fill: C.orange, rot: -1, pad: 9 }) +
		`<g ${T}><circle cx="226" cy="660" r="7.5"/>${text(240, 666, 18.4, 'Kept')}${undone(300, 660, 8)}${text(315, 666, 18.4, 'Undone')}</g></svg>`;
}
