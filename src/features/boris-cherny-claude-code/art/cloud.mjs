// Section 2. The laptop sleeps on the desk, the work happens on a rented machine, a phone gets the result.
import { C, star, spline, P, angle } from './ink.mjs';
import { cloud, machine, laptop, phone, frame, key, note, sign, arrow, text } from './parts.mjs';

const T = `fill="${C.chalk}" font-weight="900" letter-spacing="-.03em"`;
const way = (pts, col, dash = '') => { const s = spline(pts, 14), n = s.length - 1; return `<path d="M${s.map((q) => P(...q)).join('L')}" fill="none" stroke="${C.blue}" stroke-width="14"/><path d="M${s.map((q) => P(...q)).join('L')}" fill="none" stroke="${col}" stroke-width="5"${dash}/>` + arrow(...s[n], angle(s[n - 3], s[n]), 1.5, col); };
const moon = (x, y, r) => `<path d="M${P(x, y - r)}A${r} ${r} 0 1 0 ${P(x + r, y)}A${r * 0.8} ${r * 0.8} 0 0 1 ${P(x, y - r)}Z" fill="${C.chalk}"/>`;
const list = (x, y, size, head, items) => text(x, y, size * 1.1, head, 'font-weight="900" letter-spacing="-.03em"') + items.map((t, i) => text(x, y + size * 1.36 * (i + 1), size, t)).join('');
const SAFE = ['Your photos', 'Your passwords', 'Your unfinished work'], CUT = ['Bookings on your laptop', 'The device on your desk', 'Your private network'];

export function cloudWide() {
	return `<svg class="wide" viewBox="0 0 1080 640" role="img" aria-labelledby="cloud-t cloud-d" fill="${C.ink}">` +
		moon(86, 78, 36) + star(200, 60, 0.8, C.chalk) + star(420, 90, 0.6, C.chalk) + star(1040, 60, 0.9, C.chalk) + star(478, 270, 0.6, C.orange) +
		way([[176, 336], [206, 248], [330, 172], [512, 182]], C.chalk, ' stroke-dasharray="10 8"') + way([[890, 300], [930, 340], [942, 386]], C.orange) +
		`<g ${T}>${text(296, 254, 31, 'German site')}${text(296, 283, 22, 'before dinner', 'font-weight="400" letter-spacing="-.01em"')}</g>` +
		cloud(540, 158, 1.02) + machine(640, 40, 1) +
		`<g transform="rotate(6 906 100)"><path d="M888 76Q900 62 916 78" fill="none" stroke="${C.ink}" stroke-width="5"/><path d="M888 76Q900 62 916 78" fill="none" stroke="${C.chalk}" stroke-width="2.4"/>${sign(904, 74, 112, 'Rented', { size: 25, fill: C.orange })}</g>` +
		`<g font-weight="900" letter-spacing="-.03em">${text(770, 254, 27, 'Its own copy of the site', 'text-anchor="middle"')}${text(770, 283, 22, 'If it breaks, throw the copy away', 'text-anchor="middle" font-weight="400" letter-spacing="-.01em"')}</g>` +
		phone(902, 412, 1.12) + `<g ${T} text-anchor="end">${text(880, 486, 31, 'Changes')}${text(880, 519, 31, 'to review')}${text(880, 549, 22, 'at breakfast', 'font-weight="400" letter-spacing="-.01em"')}</g>` +
		// the desk
		`<g stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"><path d="M0 420H640L618 444H0Z" fill="${C.steel}"/><path d="M-4 444H618V644H-4Z" fill="${C.paper}"/></g><path d="M0 420H640L618 444H0Z" fill="url(#d)"/>` +
		laptop(40, 356, 1) + `<g fill="${C.chalk}" font-weight="900" font-style="italic">${text(262, 344, 26, 'z')}${text(282, 322, 34, 'z')}</g>` + note(352, 336, 0.98) + frame(456, 328, 1) + key(550, 398, 0.66) +
		list(32, 492, 22, 'Keep separate', SAFE) + `<path d="M322 470V606" stroke="${C.ink}" stroke-width="2.5"/>` + list(352, 492, 22, 'Out of reach here', CUT) + '</svg>';
}
export function cloudTall() {
	const Y = 604;
	return `<svg class="tall" viewBox="0 0 390 864" role="img" aria-labelledby="cloud-t cloud-d" fill="${C.ink}">` +
		star(26, 34, 0.6, C.chalk) + star(366, 300, 0.6, C.chalk) + star(214, 322, 0.5, C.orange) +
		way([[92, 484], [68, 404], [90, 324], [118, 272]], C.chalk, ' stroke-dasharray="9 7"') + way([[306, 266], [328, 304], [324, 340]], C.orange) +
		cloud(4, 116, 0.83) + machine(74, 18, 0.82) +
		`<g transform="rotate(5 280 60)"><path d="M272 44Q284 34 294 46" fill="none" stroke="${C.chalk}" stroke-width="2.4"/>${sign(284, 42, 90, 'Rented', { size: 20, fill: C.orange, pad: 9 })}</g>` +
		`<g font-weight="900" letter-spacing="-.03em" text-anchor="middle">${text(197, 198, 21, 'Its own copy of the site')}${text(197, 222, 18.4, 'If it breaks, throw the copy away', 'font-weight="400" letter-spacing="-.015em"')}</g>` +
		`<g ${T}>${text(106, 382, 22, 'German site')}${text(106, 405, 18.4, 'before dinner', 'font-weight="400" letter-spacing="-.01em"')}</g>` +
		phone(284, 358, 0.88) + `<g ${T} text-anchor="end">${text(268, 446, 22, 'Changes')}${text(268, 470, 22, 'to review')}${text(268, 493, 18.4, 'at breakfast', 'font-weight="400" letter-spacing="-.01em"')}</g>` +
		`<g stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"><path d="M0 ${Y - 14}H390V${Y + 2}H0Z" fill="${C.steel}"/><path d="M-4 ${Y + 2}H394V868H-4Z" fill="${C.paper}"/></g><path d="M0 ${Y - 14}H390V${Y + 2}H0Z" fill="url(#d)"/>` +
		laptop(10, Y - 62, 0.72) + `<g fill="${C.chalk}" font-weight="900" font-style="italic">${text(140, 534, 20, 'z')}${text(156, 517, 26, 'z')}</g>` + note(224, Y - 78, 0.7) + frame(294, Y - 80, 0.68) + key(330, Y - 28, 0.44) +
		list(20, 640, 18.4, 'Keep separate', SAFE) + `<path d="M20 734H370" stroke="${C.ink}" stroke-width="2"/>` + list(20, 766, 18.4, 'Out of reach here', CUT) + '</svg>';
}
