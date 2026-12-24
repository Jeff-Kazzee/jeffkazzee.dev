// Section 4. The loop is a railway. The crow holds the switch: fail goes round, pass goes to you.
import { C, P, route, track, star } from './ink.mjs';
import { pullingCrow } from './crow.mjs';
import { sign, wagon, arrow } from './parts.mjs';

const lever = `<path d="M-100 24L-122 286" stroke="${C.ink}" stroke-width="17"/><path d="M-100 24L-122 286" stroke="${C.steel}" stroke-width="9"/><path d="M-96-22L-101 36" stroke="${C.ink}" stroke-width="24"/><path d="M-96-19L-101 33" stroke="${C.orange}" stroke-width="16"/>`;
export function pullSymbol() {
	const c = pullingCrow();
	// The bird comes in two layers, so whatever it holds can sit inside its bill.
	return `<g id="stand" fill="${C.ink}">${c.body}${c.wing}<g transform="${c.at}">${c.low}</g></g><g id="stand-top" fill="${C.ink}" transform="${c.at}">${c.top}</g>` +
		`<g id="point"><use href="#stand"/><g transform="${c.at}" fill="${C.ink}"><use href="#brush" transform="translate(-104 28)rotate(28)"/></g><use href="#stand-top"/></g>` +
		`<g id="pull" fill="${C.ink}"><use href="#stand"/><g transform="${c.at}">${lever}</g><use href="#stand-top"/><path d="M52 498L64 436H124L136 498Z" fill="${C.steel}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/><path d="M96 438H122L134 496H102Z" fill="url(#d)"/><path d="M34 498H156V510H34Z" fill="${C.chalk}" stroke="${C.ink}" stroke-width="3"/></g>`;
}
const d = (pts) => 'M' + pts.map((q) => P(...q)).join('L');

export function verifyWide() {
	const T = 172, B = 472, R = 150, cy = 322, L = 200, Q = 530;
	const loop = route([L, T], [['l', Q, T], ['a', Q, cy, R, -90, 90], ['l', L, B], ['a', L, cy, R, 90, 270]]);
	const out = route([Q, T], [['l', 1100, T]]);
	const whole = route([L - 20, T], [['l', Q, T], ['l', 1010, T]]);
	return `<svg class="wide" viewBox="0 0 1080 620" role="img" aria-labelledby="verify-t verify-d" fill="${C.ink}">` +
		star(40, 40, 0.8, C.chalk) + star(700, 40, 0.6, C.chalk) + star(1040, 290, 0.8, C.chalk) +
		`<path d="M0 590H1080" stroke="${C.steel}" stroke-width="3"/><path d="M0 591H1080V622H0Z" fill="${C.night}"/>` +
		`<path d="M716 578L560 196" stroke="${C.steel}" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>` +
		track(out, { bed: C.blue }) + track(loop) +
		`<path class="run-loop" d="${d(loop)}" fill="none" stroke="none"/><path class="run-out" d="${d(whole)}" fill="none" stroke="none"/>` +
		arrow(300, B, 180) + arrow(L - R, cy, -90) + arrow(Q + R, cy, 90) + arrow(760, T, 0, 1.2, C.orange) + arrow(880, T, 0, 1.2, C.orange) +
		// the gate the wagon has to get through
		`<g stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"><path d="M466 128H482V216H466Z" fill="${C.orange}"/><path d="M458 120H490V132H458ZM458 212H490V224H458Z" fill="${C.chalk}"/></g>` +
		sign(76, 74, 226, 'Make a change', { n: 1, posts: 40, rot: -1 }) + sign(346, 70, 212, 'Run the check', { n: 2, posts: 44, rot: 1 }) + sign(196, 512, 244, 'Read what broke', { n: 3, rot: -1 }) +
		sign(852, 34, 212, 'Show the result', { fill: C.orange, posts: 84, rot: 1 }) +
		`<g fill="${C.chalk}" font-weight="900" font-style="italic" letter-spacing="-.045em"><text x="150" y="312" font-size="58">Fail?</text><text x="150" y="366" font-size="44">Try again.</text><text x="590" y="141" font-size="38">Check passed?</text></g>` +
		`<use href="#pull" transform="translate(668 184)scale(.8)"/>` + wagon(`class="wagon" transform="translate(392 ${T})"`) + '</svg>';
}
export function verifyTall() {
	const T = 98, R = 78, cy = 176, B = 254, L = 100, Q = 270, X = Q + R;
	const loop = route([L, T], [['l', Q, T], ['a', Q, cy, R, -90, 90], ['l', L, B], ['a', L, cy, R, 90, 270]]);
	const out = route([X, cy], [['l', X, 648]]);
	const whole = route([L, T], [['l', Q, T], ['a', Q, cy, R, -90, 0], ['l', X, 624]]);
	const o = { gauge: 13, tie: 14, gap: 13 };
	return `<svg class="tall" viewBox="0 0 390 714" role="img" aria-labelledby="verify-t verify-d" fill="${C.ink}">` +
		star(22, 396, 0.6, C.chalk) + star(292, 420, 0.5, C.orange) +
		`<path d="M0 644H390" stroke="${C.steel}" stroke-width="2.5"/><path d="M0 645H390V716H0Z" fill="${C.night}"/>` +
		track(out, { ...o, bed: C.blue }) + track(loop, o) +
		`<path class="run-loop" d="${d(loop)}" fill="none" stroke="none"/><path class="run-out" d="${d(whole)}" fill="none" stroke="none"/>` +
		arrow(180, B, 180, 0.9) + arrow(L - R, cy, -90, 0.9) + arrow(X, 400, 90, 1.1, C.orange) + arrow(X, 500, 90, 1.1, C.orange) +
		`<g stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"><path d="M250 66H262V130H250Z" fill="${C.orange}"/><path d="M244 60H268V70H244ZM244 126H268V136H244Z" fill="${C.chalk}"/></g>` +
		sign(8, 20, 172, 'Make a change', { n: 1, size: 18.6, rot: -1, pad: 10 }) + sign(194, 16, 170, 'Run the check', { n: 2, size: 18.6, rot: 1, pad: 10 }) + sign(42, 282, 190, 'Read what broke', { n: 3, size: 18.6, rot: -1, pad: 10 }) +
		`<g fill="${C.chalk}" font-weight="900" font-style="italic" letter-spacing="-.045em"><text x="66" y="173" font-size="32">Fail?</text><text x="66" y="205" font-size="27">Try again.</text><text x="318" y="362" font-size="27" text-anchor="end">Check passed?</text></g>` +
		`<use href="#pull" transform="translate(338 374)scale(-.54 .54)"/>` + sign(172, 658, 206, 'Show the result', { size: 21, fill: C.orange, pad: 10 }) +
		wagon(`class="wagon" transform="translate(206 ${T})scale(.82)" data-s=".82"`) + '</svg>';
}
