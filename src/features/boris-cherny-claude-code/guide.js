(() => {
	const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

	// Lay out the rest of the page in small pieces once the opening is on screen.
	const rest = $$('.idea + .idea, .system, .checklist, .end'), idle = window.requestIdleCallback || ((f) => setTimeout(f, 30));
	const lay = () => { const s = rest.shift(); if (s) { s.classList.add('laid'); idle(lay, { timeout: 400 }); } };
	addEventListener('load', () => idle(lay, { timeout: 400 }));

	// Contents: mark where you are, keep the phone bar short.
	const links = $$('.toc a, .toc-bar a'), bar = $('.toc-bar'), now = $('[data-now]');
	const spots = [...new Set(links.map((a) => a.hash.slice(1)))].map((id) => document.getElementById(id));
	const mark = (here) => {
		for (const a of links) {
			const on = !!here && a.hash === '#' + here.id;
			if (on) { a.setAttribute('aria-current', 'location'); if (bar.contains(a)) now.textContent = a.textContent.replace(/^(\d+)/, '$1 '); }
			else a.removeAttribute('aria-current');
		}
		if (!here) now.textContent = 'The twelve ideas';
	};
	// A line 30% down the window. Whichever section crosses it is where you are.
	const seen = new Set(), eye = new IntersectionObserver((list) => {
		for (const e of list) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
		mark(spots.findLast((s) => seen.has(s)));
	}, { rootMargin: '-30% 0px -69.9% 0px' });
	spots.forEach((s) => eye.observe(s));
	bar.addEventListener('click', (e) => { if (e.target.closest('a')) bar.open = false; });
	addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.open) { bar.open = false; $('summary', bar).focus(); } });

	// Checklist: count, remember, print. Storage is a bonus.
	const form = $('.checklist form'), boxes = $$('input', form), out = $('output', form), KEY = 'boris-guide-ticks';
	const count = (save) => {
		out.textContent = boxes.filter((b) => b.checked).length + ' of ' + boxes.length + ' done';
		if (save) try { localStorage.setItem(KEY, boxes.filter((b) => b.checked).map((b) => b.id)); } catch {}
	};
	try { const kept = (localStorage.getItem(KEY) || '').split(','); boxes.forEach((b) => { b.checked ||= kept.includes(b.id); }); } catch {}
	count(); $('.tools', form).hidden = false;
	form.addEventListener('change', () => count(1));
	form.addEventListener('reset', () => setTimeout(count, 0, 1));
	form.addEventListener('submit', (e) => e.preventDefault());
	$('[data-print]', form).addEventListener('click', () => { document.documentElement.classList.add('only-list'); print(); });
	addEventListener('afterprint', () => document.documentElement.classList.remove('only-list'));

	// The railway: two failed laps, then out. Runs only when asked, never with reduced motion.
	const run = $('.run'), calm = matchMedia('(prefers-reduced-motion: reduce)');
	const show = () => { run.hidden = calm.matches; }; show(); calm.addEventListener('change', show);
	// The button keeps keyboard focus while it waits, so it's marked busy instead of disabled.
	const say = $('output', run), go = $('button', run), busy = (on) => go.setAttribute('aria-disabled', on);
	go.addEventListener('click', () => {
		if (go.getAttribute('aria-disabled') === 'true') return;
		const svg = $$('#fig-verify svg').find((s) => s.getClientRects().length), wagon = $('.wagon', svg), rest = wagon.getAttribute('transform');
		const size = wagon.dataset.s || 1, loop = $('.run-loop', svg), exit = $('.run-out', svg), L = loop.getTotalLength(), X = exit.getTotalLength();
		const lap = L * 1.15, legs = [[loop, L, 'Try 1. The check failed. Try again.'], [loop, L, 'Try 2. It failed on something else. Try again.'], [exit, X, 'Try 3. The check passed. Here’s the result.']];
		let leg = 0, t0; busy(true); say.textContent = 'Try 1. Making the change.';
		const step = (t) => {
			t0 ??= t; const [path, len, words] = legs[leg], d = Math.min(len, ((t - t0) / 1000) * (lap / 2.6)), a = path.getPointAtLength(Math.max(0, d - 1)), b = path.getPointAtLength(Math.min(len, d + 1));
			wagon.setAttribute('transform', `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2})rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI})scale(${size})`);
			if (d > len * (leg < 2 ? 0.19 : 0.36) && say.textContent !== words) say.textContent = words;
			if (d >= len) { leg++; t0 = undefined; }
			if (leg < 3 && !calm.matches) requestAnimationFrame(step);
			else setTimeout(() => { wagon.setAttribute('transform', rest); busy(false); go.textContent = 'Run it again'; }, 1200);
		};
		requestAnimationFrame(step);
	});
})();
