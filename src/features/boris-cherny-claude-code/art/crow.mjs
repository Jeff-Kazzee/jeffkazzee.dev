// The crow. Same bird in every drawing: head and bill are shared, the pose changes.
// Coordinates are roughly 640 wide by 560 tall, facing left.
import { C, f, rng, P, polar, lerp, mix, angle, spline, poly, nib, feather, cuts, tuft, path } from './ink.mjs';

const line = (w = 3) => `stroke="${C.chalk}" stroke-width="${w}" stroke-linejoin="round"`;

// Feathers fanned from a line of roots, back to front, each with its own edge, dots and cuts.
function fan(roots, a0, a1, lens, w, rand, o = {}) {
	const n = lens.length, order = [...Array(n).keys()], ease = o.ease ?? 1;
	if (o.reverse) order.reverse();
	return order.map((i) => {
		const t = n === 1 ? 0 : i / (n - 1), root = mix(roots[0], roots[1], t);
		const fe = feather(root, lerp(a0, a1, t ** ease), lens[i], Array.isArray(w) ? lerp(w[0], w[1], t) : w, o.curl ?? 0, o.tip ?? 0.2);
		return path(fe.d) + (o.tone ? path(fe.vane(o.tone[0], o.tone[1]), `fill="url(#${o.dot ?? 'dl'})" stroke="none"`) : '') +
			path(cuts(fe, rand, { barbs: o.barbs ?? 7, from: o.from ?? 0.35, to: o.to ?? 0.86, side: o.side ?? 1, quill: o.quill ?? 1.2, long: o.long ?? 1 }), `fill="${o.light ?? C.chalk}" stroke="none"`);
	}).join('');
}

// Rows of short overlapping plumes that follow a flow line. Used for the breast, mantle and neck.
export function plumes(rows, rand, { len = 22, w = 2, step = 13, spread = 14, fill = C.chalk } = {}) {
	let d = '';
	for (const [pts, off, scale = 1] of rows) {
		const s = spline(pts, 10); let run = 0;
		for (let i = 1; i < s.length; i++) {
			run += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
			if (run < step * (0.7 + rand() * 0.6)) continue;
			run = 0;
			const a = angle(s[i - 1], s[i]) + off + (rand() - 0.5) * spread;
			const p = polar(s[i], a + 90, (rand() - 0.5) * 8);
			d += nib(p, polar(p, a, len * scale * (0.6 + rand() * 0.8)), w * scale * (0.6 + rand() * 0.7), 1.5);
		}
	}
	return path(d, `fill="${fill}"`);
}

export function head(seed = 7, { open = 0, look = [-3, 2] } = {}) {
	const r = rng(seed);
	const crest = tuft(spline([[-50, -18], [-40, -40], [-14, -56], [18, -54], [44, -36], [64, -8]], 14), r, { every: 13, size: 8, lean: 1.1 });
	const upper = `M-34-24C-60-30-96-20-124 0C-136 9-142 20-143 33C-134 25-122 20-106 18C-84 15-60 14-30 16Z`;
	const lower = `M-30 ${14 + open}C-62 ${18 + open}-92 ${22 + open * 2}-120 ${30 + open * 2.4}C-92 ${38 + open * 2}-62 ${38 + open}-28 ${32 + open}Z`;
	const bristles = nib([-26, -14], [-66, -14], 5, -5) + nib([-24, -6], [-72, -3], 5, -4) + nib([-24, 3], [-62, 7], 4, -3) + nib([-28, -20], [-56, -24], 4, -3);
	return {
		crest,
		lower: path(lower, line(3)) + path(nib([-44, 28 + open], [-100, 31 + open * 2], 1.6, -2), `fill="${C.chalk}"`),
		bill:
			`${path(upper, line(3))}<g fill="${C.chalk}">` +
			path(nib([-46, -14], [-126, 8], 3.4, 9) + nib([-60, -9], [-112, 5], 1.8, 5) + nib([-70, 10], [-130, 21], 1.5, 3)) + '</g>' + path(`M-20-40L-38-27Q-42-10-36 4L-40 14Q-34 24-34 42L-10 46Z` + bristles, `fill="${C.ink}"`) +
			path(nib([-34, -12], [-62, -12], 1.1, -3) + nib([-34, -4], [-66, -2], 1.1, -3), `fill="${C.chalk}"`),
		eye:
			`<path d="M-31-18C-24-31 2-33 12-20C19-10 12 7-4 9C-20 11-34-2-31-18Z" fill="${C.chalk}" stroke="${C.ink}" stroke-width="4"/>` +
			`<circle cx="${-12 + look[0]}" cy="${-8 + look[1]}" r="8.5"/><circle cx="${-15 + look[0]}" cy="${-11 + look[1]}" r="2.6" fill="${C.chalk}"/>` +
			path('M-42-22C-26-24 0-18 22-2L26-14C10-34-18-40-38-34Z') +
			path(nib([-36, -32], [16, -20], 1.6, -6) + nib([14, 12], [-14, 18], 1.4, 5), `fill="${C.chalk}"`)
	};
}

// Hero pose. Feet on something, wings thrown back for balance, head low and forward.
export function paintingCrow() {
	const r = rng(21), h = head(7, { open: 7, look: [-6, 4] });
	const HX = 214, HY = 214, rot = -4;
	const c = Math.cos((rot * Math.PI) / 180), s = Math.sin((rot * Math.PI) / 180);
	const H = (q) => (q.p ? { c: H(q.c), p: H(q.p) } : [HX + q[0] * c - q[1] * s, HY + q[0] * s + q[1] * c]);

	const back = [H([64, -8]), [312, 212], [372, 246], [430, 300], [476, 352]];
	const under = [[470, 392], [430, 416], [372, 410], [312, 380], [262, 334], [226, 290], [196, 262], H([-28, 36])];
	const body = [
		...h.crest.map(H),
		...tuft(spline(back, 12), r, { every: 26, size: 6, lean: 1.4 }),
		...tuft(spline([[476, 352], ...under], 12), r, { every: 15, size: 12, lean: -1 }),
	];
	const tail = fan([[452, 352], [462, 388]], 12, 34, [170, 186, 196, 198, 190, 176], 15, r, { barbs: 6, tip: 0.1, from: 0.4, side: 1, tone: [0.3, 0.9] });

	const nearPrim = fan([[336, 108], [366, 150]], -80, -30, [252, 276, 288, 288, 278, 262, 244], [19, 23], r, { curl: 13, barbs: 8, tip: 0.2, from: 0.42, tone: [0.3, 0.8] });
	const nearSec = fan([[366, 150], [392, 268]], -25, 14, [226, 214, 204, 196, 188, 180, 170], [23, 20], r, { curl: 9, barbs: 6, tip: 0.15, from: 0.45, tone: [0.3, 0.82] });
	const cov1 = fan([[332, 116], [384, 276]], -76, 16, [128, 138, 142, 142, 138, 132, 126, 120, 114, 108, 100], 17, r, { curl: 9, barbs: 4, tip: 0.26, from: 0.5 });
	const cov2 = fan([[328, 128], [366, 282]], -70, 24, [74, 80, 84, 84, 82, 80, 78, 74, 70, 66], 14, r, { curl: 9, barbs: 3, tip: 0.3, from: 0.5 });
	const lead = spline([[262, 262], [288, 214], [306, 158], [318, 112], [334, 88], [352, 100]], 10);
	const inner = tuft(spline([[352, 100], [368, 138], [374, 190], [384, 244], [388, 292], [350, 322]], 10), r, { every: 13, size: 11, lean: 1 });
	const arm = [...lead, ...inner, [300, 312]];

	const farPrim = fan([[290, 150], [312, 196]], -104, -72, [206, 226, 238, 236, 224], [17, 20], r, { curl: 9, barbs: 6, tip: 0.2, light: C.steel, tone: [0.3, 0.85], dot: 'ds', long: 0.8 });
	const farCov = fan([[290, 176], [318, 226]], -102, -66, [118, 126, 128, 122, 112], 17, r, { curl: 8, barbs: 3, tip: 0.28, light: C.steel, long: 0.8 });

	const plum = plumes([
		[[[258, 206], [306, 226], [330, 250]], 6, 1.1], [[[252, 226], [286, 252], [306, 286]], 8, 1],
		[[[236, 262], [262, 306], [306, 352]], 10, 1.1], [[[214, 262], [244, 316], [292, 366], [350, 398]], 8, 1.1],
		[[[262, 282], [300, 330], [350, 366], [410, 384]], 6, 1.2], [[[320, 330], [372, 350], [430, 366]], 4, 1.2],
		[[[384, 290], [424, 330], [456, 360]], 0, 1.2], [[[226, 178], [254, 184], [276, 200]], 10, 0.8]
	], r, { len: 26, w: 2.1, step: 11 });

	return {
		far: `<g ${line(2.6)}>${farPrim}${farCov}</g>`,
		body:
			`<g ${line(2.6)}>${tail}</g>` + `<g ${line(3)}>${legAt(388, 392, 366, 492, r)}${legAt(436, 392, 440, 486, r)}</g>` +
			path(poly(body), line(3.4)) + path(poly(body)) + plum,
		wing: `<g ${line(2)}>${nearPrim}${nearSec}${cov1}${cov2}</g>` + path(poly(arm)) + path(poly(lead.slice(10), false), `fill="none" stroke="${C.chalk}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"`) + plumes([[[[334, 104], [342, 160], [350, 214], [356, 272]], -54, 1], [[[322, 132], [326, 186], [330, 238], [334, 286]], -48, 1], [[[304, 190], [304, 236], [306, 280]], -34, 1]], r, { len: 24, w: 2.2, step: 11 }),
		head: (held = '') => `<g transform="translate(${HX} ${HY})rotate(${rot})">${h.lower}${held}${h.bill}${h.eye}</g>`,
		H
	};
}
// Second pose: wings folded, legs braced, leaning back with something in its bill.
export function pullingCrow() {
	const r = rng(5), h = head(9, { open: 2, look: [-5, 1] });
	const HX = 196, HY = 150, rot = -10, c = Math.cos((rot * Math.PI) / 180), s = Math.sin((rot * Math.PI) / 180);
	const H = (q) => (q.p ? { c: H(q.c), p: H(q.p) } : [HX + q[0] * c - q[1] * s, HY + q[0] * s + q[1] * c]);
	const back = [H([64, -8]), [300, 160], [352, 206], [398, 270], [428, 338]];
	const under = [[414, 384], [372, 402], [314, 392], [262, 356], [226, 300], [206, 246], [186, 206], H([-28, 36])];
	const body = [...h.crest.map(H), ...tuft(spline(back, 12), r, { every: 24, size: 6, lean: 1.4 }), ...tuft(spline([back.at(-1), ...under], 12), r, { every: 15, size: 13, lean: -1 })];
	const tail = fan([[416, 330], [396, 376]], 40, 58, [176, 190, 196, 190, 174], 15, r, { barbs: 6, tip: 0.1, from: 0.4, tone: [0.3, 0.9] });
	const prim = fan([[318, 256], [300, 300]], 38, 54, [214, 208, 198, 186, 172, 156], 17, r, { curl: 6, barbs: 7, tip: 0.14, from: 0.4, tone: [0.35, 0.86], reverse: true });
	const sec = fan([[322, 226], [268, 306]], 34, 68, [142, 140, 134, 126, 116, 104, 92], 17, r, { curl: 7, barbs: 5, tip: 0.18, from: 0.4, tone: [0.4, 0.85], reverse: true });
	const cov = fan([[312, 204], [248, 290]], 32, 78, [92, 90, 86, 82, 78, 72, 66], 15, r, { curl: 7, barbs: 4, tip: 0.26, reverse: true });
	const lesser = poly(tuft(spline([[262, 190], [300, 184], [336, 214], [340, 246], [316, 262], [292, 288], [266, 306], [244, 292], [236, 246]], 8, true), r, { every: 13, size: 8, lean: 1 }));
	const plum = plumes([
		[[[240, 158], [282, 170], [312, 190]], 6, 1], [[[214, 190], [222, 236], [240, 280]], 12, 1], [[[232, 176], [244, 214], [248, 244]], 16, 1],
		[[[222, 262], [246, 316], [290, 360], [340, 380]], 8, 1.2], [[[252, 318], [296, 350], [350, 368]], 4, 1.1], [[[340, 214], [374, 256], [400, 306]], 6, 1.1]
	], r, { len: 26, w: 2.1, step: 11 });
	const wingCuts = plumes([[[[266, 196], [300, 196], [326, 222]], 42, 1], [[[250, 214], [282, 220], [312, 244]], 46, 1], [[[242, 240], [264, 252], [284, 278]], 44, 1]], r, { len: 22, w: 2, step: 10 });
	return {
		body: `<g ${line(2.6)}>${tail}</g><g ${line(3)}>${legAt(382, 384, 408, 500, r)}${legAt(318, 384, 296, 500, r)}</g>` + path(poly(body), line(3.4)) + path(poly(body)) + plum,
		wing: `<g ${line(2)}>${prim}${sec}${cov}</g>` + path(lesser) + wingCuts,
		at: `translate(${HX} ${HY})rotate(${rot})`, low: h.lower, top: h.bill + h.eye
	};
}
const legAt = (x, y, fx, fy, r) => {
	const knee = [x + 10, y + 34];
	return path(tuftLeg(x, y, r)) + `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="${C.chalk}" stroke-width="15">${foot(knee, fx, fy)}</g><g stroke="${C.ink}" stroke-width="9.5">${foot(knee, fx, fy)}</g></g>` +
		path(nib([knee[0] - 2, knee[1] + 4], [fx + 2, fy - 8], 1.2) + [0, 1, 2, 3].map((i) => { const p = mix(knee, [fx, fy], 0.25 + i * 0.18); return nib([p[0] - 4, p[1]], [p[0] + 4, p[1] + 2], 1); }).join(''), `fill="${C.chalk}"`);
};
const foot = (k, x, y) => path(`M${P(...k)}L${P(x, y - 6)}M${P(x, y - 6)}q-14-2-26 5q-6 4-7 11M${P(x, y - 6)}q-6 2-8 14M${P(x, y - 6)}q12-1 20 8q2 4 1 8M${P(x, y - 6)}q16-6 26-2`);
function tuftLeg(x, y, r) {
	return poly([...tuft(spline([[x - 24, y - 26], [x - 18, y + 8], [x + 6, y + 44]], 8), r, { every: 9, size: 7, lean: 1 , side: -1}), ...tuft(spline([[x + 14, y + 42], [x + 26, y + 8], [x + 34, y - 26]], 8), r, { every: 9, size: 6, lean: -0.8, side: -1 })]);
}
const dots = (id, c, k = 1.1) => `<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="2" cy="2" r="${k}" fill="${c}"/></pattern>`;
// A flat house-painter's brush. Origin is where the bill grips the handle, bristles point down.
export function brush(r) {
	const hair = [[-21, 62], [-24, 84], [-20, 104], [-13, 98], [-8, 110], [-1, 102], [5, 113], [11, 101], [17, 108], [23, 86], [20, 62]];
	return `<g stroke="${C.ink}" stroke-width="3.4" stroke-linejoin="round">` +
		path(poly(hair), `fill="${C.orange}"`) + path('M-8-100Q0-112 8-100L7-20Q8 6 17 26L-17 26Q-8 6-7-20Z', `fill="${C.paper}"`) +
		path('M-21 26H21V62H-21Z', `fill="${C.steel}"`) + '</g>' +
		path(nib([-12, 66], [-14, 94], 1.2) + nib([-3, 66], [-4, 100], 1.2) + nib([8, 66], [9, 98], 1.2) + 'M-21 33H21v3H-21ZM-21 52H21v3H-21Z') +
		path('M8 28H21V60H8Z', 'fill="url(#d)"') + path(nib([-3, -84], [-3, 14], 1.4)) + `<circle cx="0" cy="-96" r="3"/>`;
}
// The paint can, top rim centred on 0,0.
export function can(w = 104, h = 126) {
	const e = w * 0.2, k = (...a) => P(...a);
	return `<g stroke="${C.ink}" stroke-width="4" stroke-linejoin="round">` +
		path(`M${k(-w, 0)}V${h}A${k(w, e)} 0 0 0 ${k(w, h)}V0Z`, `fill="${C.paper}"`) +
		path(`M${k(w * 0.42, e * 0.9)}V${k(h + e * 0.88)}Q${k(w * 0.8, h + e * 0.6, w, h)}V0Z`, `fill="${C.steel}"`) +
		path(`M${k(w * 0.1, e)}V${k(h + e)}Q${k(w * 0.8, h + e * 0.8, w, h)}V0Z`, 'fill="url(#d)" stroke="none"') +
		path(`M${k(-w, 0)}C${k(-w, 30, -w * 0.93, 40, -w * 0.86, 40)}S${k(-w * 0.76, 30, -w * 0.72, 34)}S${k(-w * 0.7, 88, -w * 0.62, 88)}S${k(-w * 0.54, 48, -w * 0.46, 44)}S${k(-w * 0.36, 62, -w * 0.29, 62)}S${k(-w * 0.2, 36, -w * 0.1, 36)}S${k(w * 0.02, 74, w * 0.1, 74)}S${k(w * 0.2, 40, w * 0.3, 38)}S${k(w * 0.9, 26, w, 0)}Z`, `fill="${C.orange}"`) +
		`<ellipse rx="${f(w)}" ry="${f(e)}" fill="${C.steel}"/><ellipse rx="${f(w * 0.9)}" ry="${f(e * 0.76)}" fill="${C.orange}"/></g>` +
		path(`M${k(-w * 0.8, -2)}Q${k(-w * 0.3, -e * 0.8, w * 0.2, -e * 0.58)}Q${k(-w * 0.3, -e * 0.5, -w * 0.8, -2)}Z`, `fill="${C.paper}"`) +
		path(nib([-w * 0.66, 42], [-w * 0.66, 74], 2.4) + nib([-w * 0.33, 40], [-w * 0.32, 54], 2), `fill="${C.paper}"`);
}
export const DEFS = dots('dl', C.chalk, 0.95) + dots('ds', C.steel, 1) + `<pattern id="d" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="2" cy="2" r="1.1" fill="${C.blue}"/></pattern>`;
