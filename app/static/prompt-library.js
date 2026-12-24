const library = document.querySelector('#library');
const search = document.querySelector('#query');
const count = document.querySelector('#matches');
const filters = [...document.querySelectorAll('[data-filter]')];
const prompts = [...library.querySelectorAll('article')];
const normalize = (text) => text.toLowerCase().replace(/[’']/g, '');
// Include the shorter labels readers see in the running order. Copy controls
// and the hidden clipboard instructions are not part of a prompt.
const index = prompts.map((prompt) => {
	const fields = prompt.querySelectorAll(
		'.number, .name, .outcome, .prompt-body, .inside p:not(.manual)'
	);
	const shortcut = document.querySelector('#guide a[href="#' + prompt.id + '"]');
	return normalize(
		[
			prompt.dataset.group,
			shortcut?.textContent,
			...Array.from(fields, (field) => field.textContent)
		].join(' ')
	);
});
const empty = document.querySelector('#empty');
const announcement = document.querySelector('#announcement');
let group = '';

function filter() {
	const words = normalize(search.value).trim().split(/\s+/);
	let found = 0;
	prompts.forEach((prompt, i) => {
		prompt.hidden =
			(!!group && prompt.dataset.group !== group) ||
			!words.every((word) => index[i].includes(word));
		if (!prompt.hidden) found++;
	});
	filters.forEach((button) => {
		button.setAttribute('aria-pressed', String(button.dataset.filter === group));
	});
	count.textContent = found + (found === 1 ? ' prompt' : ' prompts');
	empty.hidden = found !== 0;
}
function reset() {
	search.value = '';
	group = '';
	filter();
}
search.addEventListener('input', filter);
filters.forEach((button) =>
	button.addEventListener('click', () => {
		group = button.dataset.filter;
		filter();
	})
);
empty.querySelector('button').addEventListener('click', () => {
	reset();
	search.focus();
});

function reveal() {
	const target = prompts.find((item) => '#' + item.id === location.hash);
	if (!target) return;
	if (target.hidden) reset();
	target.querySelector('details').open = true;
	target.querySelector('summary').focus({ preventScroll: true });
	target.scrollIntoView({ block: 'start' });
}
window.addEventListener('hashchange', reveal);
document.querySelectorAll('a[href^="#prompt-"]').forEach((a) => {
	a.addEventListener('click', () => {
		if (a.hash === location.hash) reveal();
	});
});

library.addEventListener('click', async (event) => {
	const button = event.target.closest('button.copy');
	if (!button) return;
	const row = button.closest('article');
	const body = row.querySelector('.prompt-body');
	const label = button.querySelector('span');
	const number = row.id.split('-')[1];
	try {
		await navigator.clipboard.writeText(body.textContent.trim());
		label.textContent = 'Copied';
		announcement.textContent = 'Copied prompt ' + number;
	} catch {
		row.querySelector('details').open = true;
		const range = document.createRange();
		range.selectNodeContents(body);
		const selection = window.getSelection();
		selection.removeAllRanges();
		selection.addRange(range);
		body.focus({ preventScroll: true });
		announcement.textContent = 'Text selected. Use your device’s copy command.';
		row.querySelector('.manual').hidden = false;
		body.scrollIntoView({ block: 'center' });
	}
	setTimeout(() => {
		label.textContent = 'Copy';
	}, 2000);
});
document.querySelectorAll('[data-enhanced]').forEach((el) => {
	el.hidden = false;
});
filter();
reveal();
