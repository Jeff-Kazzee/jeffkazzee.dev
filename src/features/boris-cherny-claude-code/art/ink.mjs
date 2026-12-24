// A small ink kit: tapered nib strokes, feathers and tufted outlines, all as plain SVG paths.
// Everything is seeded, so the same code always draws the same picture.
export const C = {
	night: '#08131d', ink: '#0c1118', blue: '#102134', paper: '#faf9f0',
	chalk: '#f6f6ea', orange: '#ff4d31', steel: '#92abbe', slate: '#597186', red: '#ae2517'
};
export const rng = (seed) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const f = (n) => String(Math.round(n * 10) / 10).replace(/^(-?)0\./, '$1.');
export const P = (...a) => a.map(f).join(' ').replace(/ -/g, '-');
const rad = Math.PI / 180;
export const polar = ([x, y], deg, len) => [x + Math.cos(deg * rad) * len, y + Math.sin(deg * rad) * len];
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
export const angle = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) / rad;
export const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

// Points along a Catmull-Rom curve.
export function spline(pts, per = 12, closed = false) {
	const out = [], n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
	for (let i = 0; i < (closed ? n : n - 1); i++) {
		const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
		for (let k = 0; k < per; k++) {
			const t = k / per, t2 = t * t, t3 = t2 * t;
			out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
		}
	}
	if (!closed) out.push(pts[n - 1]);
	return out;
}

// One tapered pen stroke from a to b. bend pushes the middle sideways, w is the belly width.
export function nib(a, b, w = 4, bend = 0) {
	const m = mix(a, b, 0.45), L = dist(a, b) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
	const c1 = [m[0] + nx * (bend + w), m[1] + ny * (bend + w)], c2 = [m[0] + nx * (bend - w), m[1] + ny * (bend - w)];
	return `M${P(...a)}Q${P(...c1, ...b)}Q${P(...c2, ...a)}Z`;
}
// A feather blade. Returns the outline, a point finder down the quill, and its width there.
export function feather(base, deg, len, w, curl = 0, tip = 0.16) {
	const end = polar(base, deg + curl, len), ctl = polar(base, deg - curl * 0.4, len * 0.55);
	const at = (t) => [0, 1].map((j) => (1 - t) ** 2 * base[j] + 2 * t * (1 - t) * ctl[j] + t * t * end[j]);
	const dir = (t) => angle(at(Math.max(0, t - 0.01)), at(Math.min(1, t + 0.01)));
	const half = (t) => w * (t < 0.6 ? lerp(0.42, 1, t / 0.6) : t < 1 - tip ? 1 : (Math.max(0, 1 - t) / tip) ** 0.62);
	const L = [], R = [];
	for (const t of [0, 0.2, 0.42, 0.62, 0.78, 0.88, 0.96]) {
		const p = at(t), d = dir(t);
		L.push(polar(p, d - 90, half(t) * 0.62)); R.push(polar(p, d + 90, half(t)));
	}
	const smooth = (a) => a.slice(1).map((p, i) => { const q = a[i], m = mix(q, p, 0.5); return `Q${P(...q, ...m)}`; }).join('') + `L${P(...a.at(-1))}`;
	const d = `M${P(...L[0])}${smooth(L)}L${P(...end)}L${P(...R.at(-1))}${smooth(R.slice().reverse())}Z`;
	// The trailing vane on its own, for halftone.
	const vane = (t0 = 0.25, t1 = 0.86) => poly([0, 0.35, 0.7, 1].map((k) => at(lerp(t0, t1, k))).concat([1, 0.7, 0.35, 0].map((k) => { const t = lerp(t0, t1, k); return polar(at(t), dir(t) + 90, half(t) * 0.86); })));
	return { d, at, dir, half, end, len, w, vane };
}
// Pen cuts on one feather: the quill, then barbs that catch the light on one side.
export function cuts(fe, rand, { quill = 1, barbs = 6, from = 0.3, to = 0.9, side = 1, long = 1 } = {}) {
	let d = '';
	if (quill) d += nib(fe.at(0.12), fe.at(0.93), 1.1 * quill);
	for (let i = 0; i < barbs; i++) {
		const t = lerp(from, to, (i + rand() * 0.6) / barbs), p = fe.at(t), a = fe.dir(t);
		const s = polar(p, a + 90 * side, fe.half(t) * (0.16 + rand() * 0.14));
		const e = polar(s, a + side * (15 + rand() * 7), Math.min(fe.half(t) * (1.1 + rand() * 1) * long, fe.len * (1 - t) * 0.8));
		d += nib(s, e, 1 + rand() * 0.9, side * 1.2);
	}
	return d;
}
// Turn a smooth edge into ragged plumage. Each lock is a small flame: lean tips it along the path.
// Items are points, or { c, p } for a curve to p through control c. poly() draws both.
export function tuft(pts, rand, { every = 12, size = 9, lean = 0.7, side = 1 } = {}) {
	const out = [pts[0]]; let run = 0, next = every, base = pts[0];
	for (let i = 1; i < pts.length; i++) {
		run += dist(pts[i - 1], pts[i]);
		if (run < next) continue;
		const a = angle(base, pts[i]), s = size * (0.6 + rand() * 0.8);
		const mid = mix(base, pts[i], lean < 0 ? 0.25 : 0.75), tip = polar(polar(mid, a, s * lean * 1.5), a - 90 * side, s);
		const bulge = (p, q, k) => polar(mix(p, q, 0.5), a - 90 * side, k * s);
		out.push({ c: bulge(base, tip, lean < 0 ? -0.18 : 0.3), p: tip }, { c: bulge(tip, pts[i], lean < 0 ? 0.3 : -0.18), p: pts[i] });
		base = pts[i]; run = 0; next = every * (0.6 + rand() * 0.8);
	}
	out.push(pts.at(-1));
	return out;
}
export const poly = (pts, close = true) => pts.map((q, i) => (q.p ? `Q${P(...q.c, ...q.p)}` : (i ? 'L' : 'M') + P(...q))).join('') + (close ? 'Z' : '');
export const path = (d, a = '') => `<path d="${d}"${a && ' ' + a}/>`;
export const star = (x, y, s = 1, fill = '') => `<path d="M${P(x, y - 14 * s)}l${P(3 * s, 11 * s, 9 * s, 3 * s, -9 * s, 3 * s, -3 * s, 11 * s, -3 * s, -11 * s, -9 * s, -3 * s, 9 * s, -3 * s)}Z"${fill && ` fill="${fill}"`}/>`;

// A loaded brush dragged from a to b: fat start, dry split end, bristle gaps.
export function swipe(a, b, w, rand, { dry = 0.3, paper = C.paper, fill = C.orange } = {}) {
	const L = dist(a, b), g = angle(a, b), at = (t, o) => polar(polar(a, g, t * L), g + 90, o);
	const top = [], bot = [], sag = (t) => Math.sin(t * Math.PI) * w * -0.12;
	for (let t = 0; t <= 1.001; t += 0.125) {
		top.push(at(t, sag(t) - w * (0.5 - t * 0.12) + (rand() - 0.5) * w * 0.16));
		bot.push(at(t, sag(t) + w * (0.5 - t * 0.1) + (rand() - 0.5) * w * 0.16));
	}
	const end = [];
	for (let i = 0; i <= 5; i++) end.push(at(1 + (i % 2 ? -dry * 0.3 * rand() : 0.015 + rand() * 0.03), lerp(-w * 0.36, w * 0.38, i / 5)));
	const start = [at(-0.012, w * 0.3), at(-0.025, w * 0.02), at(-0.008, -w * 0.3)];
	let gaps = '';
	for (let i = 0; i < 6; i++) { const t = 1 - dry * (0.35 + rand() * 0.9), o = lerp(-w * 0.32, w * 0.34, (i + 0.5) / 6); gaps += nib(at(t, o), at(Math.min(1.01, t + dry * (0.5 + rand() * 0.5)), o), w * 0.035); }
	return path('M' + [...top, ...end, ...bot.reverse(), ...start].map((q) => P(...q)).join('L') + 'Z', `fill="${fill}"`) + path(gaps, `fill="${paper}"`);
}

// Railway track along a curve: ballast, sleepers, two rails.
export function track(pts, { gauge = 15, tie = 17, gap = 15, rail = C.chalk, wood = C.steel, bed = '' } = {}) {
	const L = [], R = []; let ties = '', run = 0, next = gap / 2;
	pts.forEach((p, i) => {
		const g = angle(pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]);
		L.push(polar(p, g - 90, gauge / 2)); R.push(polar(p, g + 90, gauge / 2));
		if (!i) return;
		const from = run; run += dist(pts[i - 1], p);
		for (; next <= run; next += gap) { const m = mix(pts[i - 1], p, (next - from) / (run - from)); ties += `M${P(...polar(m, g - 90, tie))}L${P(...polar(m, g + 90, tie))}`; }
	});
	const d = (a) => 'M' + a.map((q) => P(...q)).join('L');
	return (bed ? `<path d="${d(pts)}" fill="none" stroke="${bed}" stroke-width="${tie * 2 + 12}"/>` : '') + `<path d="${ties}" stroke="${wood}" stroke-width="5" fill="none"/><path d="${d(L)}${d(R)}" fill="none" stroke="${rail}" stroke-width="3" stroke-linejoin="round"/>`;
}
// Even samples along straight and arc pieces: ['l', x, y] or ['a', cx, cy, r, from, to].
export function route(start, parts, step = 6) {
	const out = [start];
	for (const p of parts) {
		if (p[0] === 'l') { const a = out.at(-1), b = [p[1], p[2]], n = Math.max(1, Math.round(dist(a, b) / step)); for (let i = 1; i <= n; i++) out.push(mix(a, b, i / n)); }
		else { const [, cx, cy, r, f0, t0] = p, n = Math.max(1, Math.round((Math.abs(t0 - f0) * Math.PI * r) / 180 / step)); for (let i = 1; i <= n; i++) out.push(polar([cx, cy], lerp(f0, t0, i / n), r)); }
	}
	return out;
}
