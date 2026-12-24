// Section 11. What the prompt in the example might give you: one booking, five stops, three decisions.
import { C, P, f, nib, rng, route, angle, polar } from './ink.mjs';
import { text } from './parts.mjs';

const STOPS = [
	{ does: 'Guest taps Book', icon: 'tap' },
	{ does: 'Site gets the request', icon: 'server', pick: 'Book as a guest', other: 'require sign-in', w: 284, up: 172 },
	{ does: 'Is table 6 free?', icon: 'table', pick: 'Pick a table', other: 'let staff assign one', w: 324, up: 172 },
	{ does: 'Take it off the list', icon: 'list' },
	{ does: 'Save the booking', icon: 'book', pick: 'Confirm now', other: 'wait for staff approval', w: 346, up: 156 }
];
// Each object stands on 0,0 and is about 90 wide.
const line = `stroke="${C.ink}" stroke-width="3.6" stroke-linejoin="round"`;
const ICON = {
	tap: `<g ${line}><path d="M-36-98H36V0H-36Z" fill="${C.ink}"/><path d="M-29-88H29V-10H-29Z" fill="#fff"/><path d="M-29-88H29V-74H-29Z" fill="${C.steel}"/></g><path d="M-29-66H29V-37H-29Z" fill="${C.orange}"/><path d="M-20-26H6M-20-17H-2" stroke="${C.slate}" stroke-width="4"/>` + text(-1.5, -43.5, 22, 'Book', 'text-anchor="middle" font-weight="900" letter-spacing="-.05em"') +
		`<path d="M23-38Q23-46 29.500-46Q36-46 36-38V-22L49-18Q57-15 55-7L51 10H29L15-8Q12-14 18-16L23-13Z" fill="${C.paper}" ${line}/>`,
	server: `<g ${line}><path d="M-32-78H28V0H-32Z" fill="${C.steel}"/><path d="M-32-78L-20-88H40L28-78ZM28-78L40-88V-10L28 0Z" fill="${C.slate}"/></g><path d="M0-76H26V-2H0Z" fill="url(#d)"/><path d="M-22-64H18V-56H-22ZM-22-46H18V-38H-22Z"/><circle cx="-14" cy="-16" r="6"/><circle cx="6" cy="-16" r="6" fill="${C.orange}" stroke="${C.ink}" stroke-width="2.4"/>`,
	table: `<g ${line}><path d="M-58-70H-51V-34H-30V-27H-34V0H-41V-27H-51V0H-58ZM58-70H51V-34H30V-27H34V0H41V-27H51V0H58Z" fill="${C.steel}"/><path d="M-5-40H5V-6H20V0H-20V-6H-5Z" fill="${C.steel}"/><path d="M-34-50H34L29-22L20-30L10-22L0-30L-10-22L-20-30L-29-22Z" fill="#fff"/><path d="M-38-54H38V-46H-38Z" fill="${C.chalk}"/><path d="M-15-92H15V-54H-15Z" fill="${C.orange}"/></g>` + text(-1, -62, 31, '6', 'text-anchor="middle" font-weight="900" font-style="italic"'),
	list: `<g ${line}><path d="M-36-88H36V0H-36Z" fill="${C.steel}"/><path d="M-28-78H28V-8H-28Z" fill="#fff"/><path d="M-15-96H15V-80H-15Z" fill="${C.chalk}"/></g><path d="M-19-64H19M-19-47H19M-19-30H19M-19-17H6" stroke="${C.ink}" stroke-width="5"/><path d="M-34-43L-20-50L32-54L30-46L36-43L-22-39Z" fill="${C.orange}"/>`,
	book: `<g ${line}><path d="M-52-60H52V-4H-52Z" fill="${C.slate}"/><path d="M0-58Q-22-72-46-64V-10Q-22-18 0-4Q22-18 46-10V-64Q22-72 0-58Z" fill="#fff"/><path d="M0-58V-4" fill="none"/></g><path d="M3-54Q22-67 43-60V-48Q22-56 3-44Z" fill="url(#d)"/><path d="M-37-52Q-22-56-9-49M-37-40Q-22-44-9-37M-37-28Q-22-32-9-25" fill="none" stroke="${C.ink}" stroke-width="4"/><path d="M12-32L21-22L38-46" fill="none" stroke="${C.orange}" stroke-width="8"/>`
};
// The route is one loaded brush stroke, with a few dry streaks on the straights.
function stroke(pts, w, r) {
	const d = 'M' + pts.map((q) => P(...q)).join('L'), n = pts.length; let dry = '';
	for (let i = 0; i < 26; i++) {
		const a = Math.floor(n * (0.04 + r() * 0.9)), b = Math.min(n - 2, a + 5 + Math.floor(r() * 9)), g = angle(pts[a], pts[a + 1]), o = (r() - 0.5) * w * 0.62;
		if (Math.abs(g - angle(pts[b], pts[b + 1])) < 1) dry += nib(polar(pts[a], g + 90, o), polar(pts[b], g + 90, o), 0.9);
	}
	return `<path d="${d}" fill="none" stroke="${C.orange}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/><path d="${dry}" fill="${C.paper}"/>`;
}
const head = `font-weight="900" font-style="italic" letter-spacing="-.045em"`, bold = 'font-weight="900" letter-spacing="-.03em"';
// A decision: what was picked, and what the other option was. split puts the other option on its own line.
function choice(x, y, w, s, size, small, { post = 0, split = false } = {}) {
	const rest = split ? ['Other option:', s.other] : [`Other option: ${s.other}`], h = size * 1.62 + rest.length * small * 1.22 + small * 0.35;
	return `<g transform="translate(${f(x)} ${f(y)})">` + (post ? `<path d="M${P(w * 0.13, h)}V${post}h7V${f(h)}ZM${P(w * 0.87 - 7, h)}V${post}h7V${f(h)}Z" fill="${C.steel}" stroke="${C.ink}" stroke-width="3"/>` : '') +
		`<path d="M0 2L${P(w * 0.5, -1)}L${P(w, 1)}L${P(w - 2, h)}L${P(w * 0.4, h - 2)}L${P(2, h + 1)}Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>` +
		text(w / 2, size * 1.22, size, s.pick, `text-anchor="middle" ${bold}`) + rest.map((t, i) => text(w / 2, size * 1.62 + small * (0.86 + i * 1.22), small, t, 'text-anchor="middle"')).join('') + '</g>';
}

export function explainWide() {
	const r = rng(4), A = 298, M = 382, B = 562, spot = [[146, A], [478, A], [846, A], [226, B], [552, B]];
	const way = route([84, A], [['l', 975, A], ['a', 975, (A + M) / 2, (M - A) / 2, -90, 90], ['l', 150, M], ['a', 150, (M + B) / 2, (B - M) / 2, 270, 90], ['l', 752, B]]);
	return `<svg class="wide" viewBox="0 0 1080 738" role="img" aria-labelledby="explain-t explain-d" fill="${C.ink}">` +
		`<path d="M0 706H1080" stroke="${C.steel}" stroke-width="3"/><path d="M0 707H1080V740H0Z" fill="${C.night}"/>` +
		`<g stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"><path d="M150 634H168L150 706H130ZM640 634H658L680 706H660Z" fill="${C.steel}"/><path d="M22 24L1058 20L1060 646L20 650Z" fill="${C.steel}"/><path d="M38 40L1042 36L1044 630L36 634Z" fill="${C.paper}"/></g>` +
		text(66, 84, 35, 'One booking, from tap to saved record', head) + text(68, 113, 22, 'Table 6, Friday at 7') + stroke(way, 13, r) +
		spot.map(([x, y], i) => { const s = STOPS[i]; return (s.pick ? choice(x - s.w / 2, y - s.up, s.w, s, 23.5, 19.5, { post: s.up - 4 }) : '') + `<g transform="translate(${x} ${y + 3})">${ICON[s.icon]}</g>` + text(x, y + 38, 23, s.does, `text-anchor="middle" ${bold}`); }).join('') +
		`<use href="#point" transform="translate(712 339)scale(.72)"/></svg>`;
}
export function explainTall() {
	const r = rng(6), X = 70, ys = [208, 296, 474, 652, 740];
	const way = route([X, 150], [['l', X, 962]]).map(([x, y]) => [x + Math.sin(y / 90) * 1.4, y]);
	return `<svg class="tall" viewBox="0 0 390 1100" role="img" aria-labelledby="explain-t explain-d" fill="${C.ink}">` +
		`<path d="M0 1072H390" stroke="${C.steel}" stroke-width="2.5"/><path d="M0 1073H390V1102H0Z" fill="${C.night}"/>` +
		`<g stroke="${C.ink}" stroke-width="3.4" stroke-linejoin="round"><path d="M330 974H344L360 1072H344Z" fill="${C.steel}"/><path d="M8 10L382 8L383 994L7 996Z" fill="${C.steel}"/><path d="M18 20L372 18L373 984L17 986Z" fill="${C.paper}"/></g>` +
		text(30, 54, 26, 'One booking, from tap', head) + text(30, 82, 26, 'to saved record', head) + text(31, 110, 18.6, 'Table 6, Friday at 7') + stroke(way, 10, r) +
		ys.map((y, i) => { const s = STOPS[i]; return `<g transform="translate(${X} ${y})scale(.76)">${ICON[s.icon]}</g>` + text(128, y - 16, 20.5, s.does, bold) + (s.pick ? choice(125, y + 2, 236, s, 20, 18.4, { split: true }) : ''); }).join('') +
		`<use href="#point" transform="translate(41 808)scale(.52)"/></svg>`;
}
