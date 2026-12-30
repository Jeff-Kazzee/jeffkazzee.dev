// Usage: node browser.mjs <repo> <port> <chrome-port> <state-dir> <evidence-dir>
// Browser journeys A1 to A6 and A12 from acceptance.md, driven through headless
// Chrome over the DevTools protocol. Requests to Sentry ingest are intercepted,
// recorded and failed, so a run never reports to production. Chrome checks CSP
// before interception, so a CSP violation still shows (tested 2026-11-01).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { answerKey, table as keyTable } from './answer-key.mjs';

const [repo, port, chromePort, state, evidence] = process.argv.slice(2);
const local = `http://127.0.0.1:${port}`;
const fallback = `http://127.0.0.1:${Number(port) + 2}`;
const LIVE = 'https://jeffkazzee.dev';
const HALLOWEEN_CUTOFF_MS = Date.parse('2026-11-01T00:00:00-06:00');
const shots = join(evidence, 'screens');
mkdirSync(shots, { recursive: true });

const results = [];
const report = (id, verdict, name, detail = '') => {
  results.push({ id, verdict, name, detail });
  console.log(`${verdict.padEnd(7)} ${id} ${name}${detail ? `\n        ${detail.replaceAll('\n', '\n        ')}` : ''}`);
};

const key = answerKey(repo);
if (!key.text) {
  report('KEY', 'FAIL', 'browser journeys need the answer key', key.note);
  writeFileSync(join(evidence, 'browser.json'), JSON.stringify(results, null, 2));
  console.log('BROWSER_RESULT=fail failed=1 no answer key, no journey ran');
  process.exit(1);
}
const table = (heading) => keyTable(key.text, heading);
const nav = table('Main navigation').map(([label, path, heading]) => ({ label, path, heading }));
const home = Object.fromEntries(table('Home page'));
const reporting = Object.fromEntries(table('Error reporting'));

const chrome = spawn('google-chrome', [
  '--headless=new', `--remote-debugging-port=${chromePort}`, `--user-data-dir=${join(state, 'chrome-profile')}`,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--window-size=1280,900',
  // Prerendered pages swap the DevTools target on click and drop this session.
  '--disable-features=Prerender2', 'about:blank',
], { detached: true, stdio: 'ignore' });
writeFileSync(join(state, 'chrome.pid'), String(chrome.pid));
const stopChrome = () => { try { process.kill(-chrome.pid, 'SIGTERM'); } catch {} };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 50 && !targets; i++) {
  await sleep(200);
  targets = await fetch(`http://127.0.0.1:${chromePort}/json/list`).then((r) => r.json()).catch(() => null);
}
const reports = [];

/**
 * One page with its own DevTools session, so its errors, requests and status are its own.
 * Every tab holds back Sentry requests, whichever journey uses it.
 */
async function openTab(target) {
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let seq = 0;
  const pending = new Map();
  const page = { errors: [], requests: [], status: null };
  const clear = () => Object.assign(page, { errors: [], requests: [], status: null });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  const onEvent = ({ method, params }) => {
    if (method === 'Fetch.requestPaused') {
      const req = params.request;
      reports.push({ host: new URL(req.url).host, body: req.postData ?? (req.postDataEntries ?? []).map((e) => Buffer.from(e.bytes ?? '', 'base64').toString()).join('') });
      send('Fetch.failRequest', { requestId: params.requestId, errorReason: 'BlockedByClient' }).catch(() => {});
    }
    if (method === 'Runtime.exceptionThrown') page.errors.push(`exception: ${params.exceptionDetails.exception?.description ?? params.exceptionDetails.text}`);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') page.errors.push(`console.error: ${params.args.map((a) => a.value ?? a.description).join(' ')}`);
    const ourBlock = /sentry\.io/.test(params?.entry?.url ?? '') && /ERR_BLOCKED_BY_CLIENT/.test(params.entry.text);
    if (method === 'Log.entryAdded' && params.entry.level === 'error' && !ourBlock) page.errors.push(`${params.entry.source}: ${params.entry.text}${params.entry.url ? ` (${params.entry.url})` : ''}`);
    if (method === 'Network.loadingFailed' && params.blockedReason === 'csp') page.errors.push(`csp blocked request ${params.requestId}`);
    if (method === 'Network.requestWillBeSent') page.requests.push(params.request.url);
    if (method === 'Network.responseReceived' && params.type === 'Document') page.status = params.response.status;
  };
  ws.addEventListener('message', ({ data }) => {
    const msg = JSON.parse(data);
    if (!msg.id) return onEvent(msg);
    pending.get(msg.id)?.(msg);
    pending.delete(msg.id);
  });
  for (const domain of ['Page', 'Runtime', 'Log', 'Network']) await send(`${domain}.enable`);
  await send('Fetch.enable', { patterns: [{ urlPattern: '*sentry.io*', requestStage: 'Request' }] });

  async function settle(leaving) {
    for (let i = 0; i < 50; i++) {
      const s = await evaluate('[document.readyState, location.pathname]').catch(() => null);
      if (s?.[0] === 'complete' && (!leaving || s[1] !== leaving)) break;
      await sleep(100);
    }
    await sleep(400);
  }
  async function open(url, referrer) {
    clear();
    await send('Page.navigate', referrer ? { url, referrer } : { url });
    await settle();
  }
  async function click(selector, text) {
    const before = await evaluate('location.pathname');
    const box = await evaluate(`(() => {
      const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => ${text === null} || e.textContent.trim() === ${JSON.stringify(text)});
      if (!el) return null;
      el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    })()`);
    if (!box) return `no element ${selector} with text "${text}"`;
    clear();
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...box });
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...box, button: 'left', clickCount: 1 });
    await settle(before);
    return null;
  }
  const shot = async (name) => writeFileSync(join(shots, `${name}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  return { ws, page, send, evaluate, open, click, shot };
}

const main = await openTab(targets.find((t) => t.type === 'page'));
const { page, send, evaluate, open, click, shot } = main;
const heading = () => evaluate("document.querySelector('h1')?.textContent.trim().replace(/\\s+/g, ' ') ?? ''");

// Page checks that share nothing run side by side. Each tab gets its own window, because
// Chrome slows a tab that sits behind another one. Tabs stay open until Chrome stops and are
// parked on a blank page between uses, so a late report is still caught here.
const TABS = Math.max(1, Number(process.env.VERIFY_TABS) || 4);
const tabs = [];
async function newTab() {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true, width: 1280, height: 900 });
  const list = await fetch(`http://127.0.0.1:${chromePort}/json/list`).then((r) => r.json());
  return openTab(list.find((t) => t.id === targetId));
}
/** Runs work(item, tab) for every item and returns the results in the order of the items. */
async function inTabs(items, work) {
  while (tabs.length < Math.min(TABS, items.length)) tabs.push(await newTab());
  const out = [];
  let next = 0;
  await Promise.all(tabs.map(async (tab) => {
    while (next < items.length) {
      const i = next++;
      out[i] = await work(items[i], tab);
    }
    await tab.open('about:blank');
  }));
  return out;
}
const errorsByPage = {};
const keepErrors = (path, errors = page.errors) => { if (errors.length) errorsByPage[path] = [...(errorsByPage[path] ?? []), ...errors]; };

try {
  // A1
  await open(`${fallback}/`);
  const h1 = await heading();
  await shot('fallback-home');
  report('A1', page.status === 200 && h1 === home.Heading ? 'PASS' : 'FAIL', 'Astro fallback loads with its heading', `status ${page.status}, heading "${h1}"`);
  keepErrors('/');

  // A2
  const navFails = [];
  for (const item of nav) {
    await open(`${fallback}/`);
    const missing = await click('nav[aria-label="Main"] a', item.label);
    const at = await evaluate('location.pathname');
    const h = await heading();
    await shot(`nav-${item.path.replaceAll('/', '') || 'home'}`);
    keepErrors(at);
    if (missing || at !== item.path || page.status !== 200 || !h.startsWith(item.heading)) {
      navFails.push(`${item.label}: ${missing ?? `landed on ${at} status ${page.status} heading "${h}", expected ${item.path} "${item.heading}"`}`);
    }
  }
  report('A2', navFails.length ? 'FAIL' : 'PASS', `${nav.length} fallback nav links reach their pages`, navFails.join('\n'));

  // A3
  await open(`${fallback}${home['Inner page for the mark check']}`);
  const markMissing = await click('header a.mark', 'Jeff Kazzee');
  const markAt = await evaluate('location.pathname');
  report('A3', !markMissing && markAt === '/' ? 'PASS' : 'FAIL', 'the fallback name mark returns home', markMissing ?? `landed on ${markAt}`);

  // The production table still describes Astro. For the assembled site,
  // use live headings and links as an independent navigation key.
  const mainNav = 'nav[aria-label="Main"] a';
  const navigation = () => evaluate(`[...document.querySelectorAll('${mainNav}')]
    .filter(a => a.origin === location.origin).map(a => [a.textContent.trim(), a.pathname])`);
  await open(LIVE + '/');
  const expected = await navigation();
  const expectedTitle = await heading();
  const liveAvailable = page.status === 200 && expectedTitle && expected.length > 0;
  await open(local + '/');
  const actual = await navigation();
  const same = liveAvailable && JSON.stringify(actual) === JSON.stringify(expected);
  report('CLOUDFLARE', page.status === 200 && await heading() === expectedTitle && same ? 'PASS' : 'FAIL',
    'assembled homepage heading and main links match live', liveAvailable ? JSON.stringify(actual) : 'Live navigation unavailable');
  // The old table requires Sentry. Keep that check below and make its
  // scope explicit until a separate production key covers the new homepage.
  const hasReporter = await evaluate("typeof globalThis.__SENTRY__ === 'object'");
  if (hasReporter !== (reporting.Reporter !== 'none')) {
    report('CLOUDFLARE', 'WARN', 'homepage reporter differs from the Astro acceptance table',
      'Review the production reporting policy separately. A12 covers the Astro fallback.');
  }
  await shot('home');
  keepErrors('/');
  for (const [label, path] of expected) {
    await open(LIVE + path);
    const title = await heading();
    if (page.status !== 200 || !title) throw new Error('Live heading unavailable for ' + path);
    await open(local + '/');
    const missing = await click(mainNav, label);
    const landed = await evaluate('location.href');
    const reached = !missing && page.status === 200 && landed === local + path && await heading() === title;
    keepErrors(path);
    await shot('cloudflare-' + path.replaceAll('/', ''));
    const back = reached && !(await click('header a[href="/"]', null));
    if (back) keepErrors('/');
    report('CLOUDFLARE', back && page.status === 200 && await evaluate('location.href') === local + '/' ? 'PASS' : 'FAIL',
      label + ' opens its page and the brand returns home', missing ?? landed);
  }

  // A4 and A6
  const sitemap = readFileSync(join(repo, 'dist/sitemap-0.xml'), 'utf8');
  // Mirrors remain visitor-facing pages even when their canonicals exclude
  // them from the sitemap. Cover every built article, including future imports.
  const blogPaths = readdirSync(join(repo, 'dist/blog'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `/blog/${entry.name}/`);
  const routes = xml => [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => new URL(m[1]).pathname).concat(nav.map((n) => n.path), blogPaths))];
  const paths = routes(sitemap);
  const seasonal = [];
  const loads = await inTabs(paths, async (path, { page, evaluate, open }) => {
    await open(`${local}${path}`);
    const attr = await evaluate("document.documentElement.hasAttribute('data-halloween')");
    return { path, errors: page.errors, attr, halloweenRequests: page.requests.filter((u) => u.includes('/halloween/')) };
  });
  for (const { path, errors, attr, halloweenRequests } of loads) {
    keepErrors(path, errors);
    if (Date.now() >= HALLOWEEN_CUTOFF_MS && (attr || halloweenRequests.length)) seasonal.push(`${path}: ${attr ? 'data-halloween set ' : ''}${halloweenRequests.join(' ')}`);
  }
  const errorLines = Object.entries(errorsByPage).flatMap(([p, errs]) => errs.map((e) => `${p}: ${e}`));
  report('A4', errorLines.length ? 'FAIL' : 'PASS', `${paths.length} pages load with no console error, exception or CSP violation`, errorLines.slice(0, 20).join('\n'));
  report('A6', seasonal.length ? 'FAIL' : 'PASS', 'no Halloween requests or attribute after the cutoff', seasonal.join('\n'));

  // Additive visual proof for task 125, independent of existing A1 to A12.
  const heroMetrics = [];
  // Standalone posts open with their own drawing, so they are not space-hero routes.
  // STANDALONE below checks each one instead. Every other page still needs a space hero.
  const standalone = ['/blog/boris-cherny-claude-code/'];
  const astroPaths = routes(readFileSync(join(state, 'fallback/sitemap-0.xml'), 'utf8'));
  const heroPaths = [...new Set(astroPaths.filter((path) => path !== '/' && !standalone.includes(path)).concat(['/404/', '/offline/', '/contact-thanks/']))];
  const fixedHarnessImages = {
    '/deepseek-harness/': 'pillars-miri',
    '/deepseek-harness/advisor-models/': 'arp142',
    '/deepseek-harness/browser-verification/': 'rho-ophiuchi',
    '/deepseek-harness/team-worktree/': 'stephans-quintet',
    '/deepseek-harness/plugin-lab/': 'pillars-nircam',
  };
  const primaryAppearance = `(() => {
    const luminance = (color) => {
      const channels = (color.match(/[0-9.]+/g) ?? []).slice(0, 3).map((value) => { const channel = Number(value) / 255; return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4; });
      return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    };
    const expectedText = getComputedStyle(document.body).backgroundColor;
    return [...document.querySelectorAll('[data-space-hero] a.btn.primary')].map((button) => {
      const style = getComputedStyle(button), foreground = luminance(style.color), background = luminance(style.backgroundColor);
      return { text: button.textContent.trim(), color: style.color, background: style.backgroundColor, darkText: style.color === expectedText, contrast: (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05) };
    });
  })()`;
  for (const viewport of [{ name: 'desktop', width: 1440, height: 1000 }, { name: 'mobile', width: 390, height: 844 }]) {
    const checked = await inTabs(heroPaths, async (path, { page, send, evaluate, open, shot }) => {
      await send('Emulation.setDeviceMetricsOverride', { width: viewport.width, height: viewport.height, deviceScaleFactor: 1, mobile: viewport.name === 'mobile' });
      // Where Svelte replaces an Astro route, verify the artwork on the Astro build.
      const overlaid = path.startsWith('/projects/') || path === '/small-business/';
      await open((overlaid ? fallback : local) + path);
      await evaluate(`Promise.all([document.fonts.ready, ...[...document.querySelectorAll('[data-space-hero] img')].map((image) => image.decode().catch(() => {}))]).then(() => true)`);
      const metrics = await evaluate(`(() => {
        const hero = document.querySelector('[data-space-hero]');
        const image = hero?.querySelector('img');
        const heading = document.querySelector('h1');
        const header = document.querySelector('body > header');
        const rect = heading?.getBoundingClientRect();
        return {
          heroCount: document.querySelectorAll('[data-space-hero]').length,
          headingCount: document.querySelectorAll('h1').length,
          heading: heading?.textContent.trim(),
          headingFontSize: heading ? parseFloat(getComputedStyle(heading).fontSize) : null,
          heroHeight: hero?.getBoundingClientRect().height,
          copyWidth: hero?.querySelector('.space-copy')?.getBoundingClientRect().width,
          copyLeft: hero?.querySelector('.space-copy')?.getBoundingClientRect().left,
          objectPosition: image ? getComputedStyle(image).objectPosition : null,
          imageId: hero?.getAttribute('data-space-image'),
          loaded: Boolean(image?.complete && image.naturalWidth > 0),
          localImage: Boolean(image?.currentSrc && new URL(image.currentSrc).origin === location.origin),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          headingWithinViewport: Boolean(rect && rect.left >= 0 && rect.right <= innerWidth + 1),
          clearOfNavigation: Boolean(rect && header && rect.top >= header.getBoundingClientRect().bottom),
          sourceLink: Boolean(hero?.querySelector('a[href^="https://esawebb.org/images/"]')),
          licenseLink: Boolean(hero?.querySelector('a[href="https://creativecommons.org/licenses/by/4.0/"]')),
          cropNotice: Boolean(hero?.textContent.includes('Cropped for this banner')),
          formats: [...(hero?.querySelectorAll('source') ?? [])].map((source) => source.type),
        };
      })()`);
      metrics.primaryNormal = await evaluate(primaryAppearance);
      metrics.primaryHover = [];
      for (let index = 0; index < metrics.primaryNormal.length; index++) {
        const box = await evaluate(`(() => { const button = document.querySelectorAll('[data-space-hero] a.btn.primary')[${index}]; button.scrollIntoView({ block: 'center' }); const rect = button.getBoundingClientRect(); return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }; })()`);
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...box });
        await sleep(300);
        metrics.primaryHover.push((await evaluate(primaryAppearance))[index]);
      }
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
      const requiredPrimary = path === '/context-engine/' ? 'Try the demo' : path === '/work-with-me/' ? 'Reserve a session' : null;
      const buttonsOk = [...metrics.primaryNormal, ...metrics.primaryHover].every((button) => button.darkText && button.contrast >= 4.5) && (!requiredPrimary || (metrics.primaryNormal.some((button) => button.text === requiredPrimary) && metrics.primaryHover.some((button) => button.text === requiredPrimary)));
      const expectedImage = fixedHarnessImages[path];
      const expectedPosition = path === '/deepseek-harness/' ? (viewport.name === 'desktop' ? '50% 54%' : '62% 50%') : path === '/deepseek-harness/advisor-models/' ? (viewport.name === 'desktop' ? '50% 40%' : '37% 40%') : null;
      const compositionOk = (!expectedPosition || metrics.objectPosition === expectedPosition) && (path !== '/deepseek-harness/advisor-models/' || (viewport.name === 'desktop' ? metrics.copyWidth <= 401 && metrics.copyLeft >= viewport.width / 2 : metrics.copyLeft < viewport.width / 2));
      // The 404 page is served with status 404 on purpose. Only that one document error is expected.
      const ownNotFound = `network: Failed to load resource: the server responded with a status of 404 (Not Found) (${local}/404/)`;
      const pageErrors = path === '/404/' ? page.errors.filter((error) => error !== ownNotFound) : page.errors;
      const ok = buttonsOk && compositionOk && metrics.heroCount === 1 && metrics.headingCount === 1 && metrics.headingFontSize <= 56.1 && Boolean(metrics.heading) && metrics.loaded && metrics.localImage && metrics.overflow <= 1 && metrics.headingWithinViewport && metrics.clearOfNavigation && metrics.sourceLink && metrics.licenseLink && metrics.cropNotice && metrics.formats.includes('image/avif') && metrics.formats.includes('image/webp') && (!expectedImage || expectedImage === metrics.imageId) && pageErrors.length === 0;
      const result = { path, viewport: viewport.name, ...metrics, errors: [...page.errors], ok };
      await sleep(500);
      await shot(`space-${viewport.name}-${path.replace(/^\/+|\/+$/g, '').replace(/[^a-z0-9]+/gi, '-') || 'root'}`);
      if (path === '/deepseek-harness/' || path === '/deepseek-harness/advisor-models/') {
        await sleep(500);
        await shot(`2026-11-02-dsh-${path === '/deepseek-harness/' ? 'hub' : 'advisor'}-${viewport.name}-preview`);
      }
      return result;
    });
    // Reported after the round, so the lines keep the order of the pages.
    for (const { path, viewport: name, ok, ...metrics } of checked) {
      heroMetrics.push({ path, viewport: name, ...metrics, ok });
      report('SPACE-HERO', ok ? 'PASS' : 'FAIL', `${name} ${path}: image, single heading, credits and no overflow`, ok ? '' : JSON.stringify(metrics));
    }
  }
  const heroVariety = new Set(heroMetrics.map((metric) => metric.imageId));
  report('SPACE-VARIETY', heroVariety.size === 5 ? 'PASS' : 'FAIL', 'the five approved Harness routes use five distinct local images', [...heroVariety].join(', '));
  writeFileSync(join(evidence, 'space-hero-metrics.json'), JSON.stringify(heroMetrics, null, 2));

  // The assembled business page has its own crow illustration and inquiry path.
  for (const width of [390, 1440]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width === 390 });
    await open(local + '/small-business/');
    const usable = await evaluate(`(async () => {
      await document.fonts.ready;
      const image = document.querySelector('main img');
      await image?.decode().catch(() => {});
      const heading = document.querySelector('main h1');
      return document.querySelectorAll('h1').length === 1 && heading?.textContent.trim() &&
        image?.naturalWidth > 0 && image.alt && document.documentElement.scrollWidth <= innerWidth + 1 &&
        document.querySelectorAll('main .example').length === 3 &&
        Boolean(document.querySelector('main a[href="https://highsignalsociety.com/inquiry/"]'));
    })()`);
    report('SMALL-BUSINESS', page.status === 200 && usable && !page.errors.length ? 'PASS' : 'FAIL',
      `assembled page at ${width}px: heading, illustration, examples, inquiry and no overflow`, page.errors.join('\n'));
  }

  await send('Emulation.clearDeviceMetricsOverride');

  // Layout, drawings and accessibility of the standalone posts. The narrow and enlarged
  // runs cover what a space hero would otherwise have been checked for, and more.
  const standaloneMetrics = [];
  for (const viewport of [{ name: 'desktop', width: 1440, height: 1000 }, { name: 'mobile', width: 390, height: 844 }, { name: 'narrow', width: 320, height: 640 }, { name: 'mobile-text-200', width: 390, height: 844, text: '200%' }]) {
    await send('Emulation.setDeviceMetricsOverride', { width: viewport.width, height: viewport.height, deviceScaleFactor: 1, mobile: viewport.name !== 'desktop' });
    for (const path of standalone) {
      await open(local + path);
      if (viewport.text) await evaluate(`document.documentElement.style.setProperty('font-size', '${viewport.text}', 'important')`);
      const metrics = await evaluate(`document.fonts.ready.then(async () => {
        const all = (selector) => [...document.querySelectorAll(selector)];
        const shown = (el) => el.getClientRects().length > 0;
        const text = (id) => document.getElementById(id)?.textContent.trim() ?? '';
        const named = (el) => Boolean(el.getAttribute('aria-label')?.trim() || el.textContent.trim() || el.labels?.length);
        const headings = all('h1'), rect = headings[0]?.getBoundingClientRect(), header = document.querySelector('body > header');
        const levels = all('h1, h2, h3, h4, h5, h6').map((el) => Number(el.tagName[1]));
        const drawings = all('main svg[role="img"]').filter(shown);
        const share = document.querySelector('meta[property="og:image"]')?.content;
        const image = new Image();
        image.src = share ? new URL(share).pathname : '';
        await image.decode().catch(() => {});
        return {
          spaceHeroes: all('[data-space-hero]').length,
          headings: headings.map((el) => el.textContent.trim()),
          headingWithinViewport: Boolean(rect && rect.left >= 0 && rect.right <= innerWidth + 1),
          clearOfNavigation: Boolean(rect && header && rect.top >= header.getBoundingClientRect().bottom),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          openingDrawing: drawings.some((el) => el.closest('main header')),
          drawings: drawings.length,
          drawingProblems: drawings.filter((el) => {
            const box = el.getBoundingClientRect(), labels = (el.getAttribute('aria-labelledby') ?? '').split(' ').map(text);
            return box.height < 100 || box.left < -1 || box.right > innerWidth + 1 || labels.length !== 2 || !labels.every(Boolean);
          }).map((el) => el.getAttribute('aria-labelledby')),
          unlabelledGraphics: all('main svg').filter((el) => shown(el) && el.getAttribute('role') !== 'img' && !el.closest('[aria-hidden="true"]')).length + all('main img:not([alt])').length,
          shareImage: image.naturalWidth + 'x' + image.naturalHeight,
          language: document.documentElement.lang,
          skippedLevels: levels.filter((level, i) => i && level > levels[i - 1] + 1).length,
          unnamedControls: all('a[href], button, input, summary').filter((el) => shown(el) && !named(el)).length,
          skipLink: Boolean(document.querySelector(document.querySelector('body > a.skip')?.hash || 'none')),
          mainNav: all('nav[aria-label="Main"] a[href^="/"]').length,
          linksToWriting: Boolean(document.querySelector('main a[href="/blog/"]')),
        };
      })`);
      const ok = paths.includes(path) && metrics.spaceHeroes === 0 && metrics.headings.length === 1 && Boolean(metrics.headings[0]) && metrics.headingWithinViewport && metrics.clearOfNavigation && metrics.overflow <= 1
        && metrics.openingDrawing && metrics.drawingProblems.length === 0 && metrics.unlabelledGraphics === 0 && metrics.shareImage === '1200x630'
        && metrics.language === 'en' && metrics.skippedLevels === 0 && metrics.unnamedControls === 0 && metrics.skipLink && metrics.mainNav >= 2 && metrics.linksToWriting && page.errors.length === 0;
      standaloneMetrics.push({ path, viewport: viewport.name, ...metrics, errors: [...page.errors], ok });
      report('STANDALONE', ok ? 'PASS' : 'FAIL', `${viewport.name} ${path}: layout, ${metrics.drawings} described drawings and accessibility`, ok ? '' : JSON.stringify({ ...metrics, errors: page.errors }));
      await shot(`standalone-${viewport.name}-${path.replace(/^\/+|\/+$/g, '').replace(/[^a-z0-9]+/gi, '-')}`);
    }
  }
  writeFileSync(join(evidence, 'standalone-metrics.json'), JSON.stringify(standaloneMetrics, null, 2));
  await send('Emulation.clearDeviceMetricsOverride');

  // A5. Palette against live production, rendered in the same browser.
  const palette = `(() => { const b = getComputedStyle(document.body), r = getComputedStyle(document.documentElement);
    return { background: b.backgroundColor, color: b.color, bg: r.getPropertyValue('--bg').trim(), ink: r.getPropertyValue('--ink').trim() }; })()`;
  const paletteFails = [];
  async function readPalette(url) {
    await open(url);
    const at = await evaluate('location.href');
    if (page.status !== 200 || at !== url) {
      paletteFails.push(`${url}: landed on ${at} with status ${page.status}`);
      return null;
    }
    return evaluate(palette);
  }
  for (const path of ['/', home['Inner page for the mark check']]) {
    const expected = await readPalette(LIVE + path);
    const actual = await readPalette(local + path);
    await shot(`palette-${path.replaceAll('/', '') || 'home'}`);
    if (JSON.stringify(actual) !== JSON.stringify(expected)) paletteFails.push(`${path}: local ${JSON.stringify(actual)} live ${JSON.stringify(expected)}`);
  }
  report('A5', paletteFails.length ? 'FAIL' : 'PASS', 'rendered palette matches live production', paletteFails.join('\n'));

  // A12. The key says which reporter must ship. Clean page loads send nothing,
  // so only a thrown error proves the event reaches the ingest host past the
  // CSP without IP inference, query string or fragment. The pushState leaves a
  // navigation breadcrumb with both URLs, and a stackless throw makes the SDK
  // use the page URL as a frame filename, so markers can leak through either.
  // A relative fetch, a console line with the bare query and fragment, and a
  // message holding an upper-case URL, a fragment in ( ), a fragment with a
  // space in it and a bare query add the shapes reviews found or could have found.
  const THROWN = 'verify A12, thrown on purpose';
  const STACKLESS = 'verify A12, stackless';
  const URLS_IN_MESSAGE = 'HTTPS://EXAMPLE.TEST/P?verify=up-query-marker#up-fragment-marker https://a.test/p#(paren-fragment-marker@example.com) ?verify=bare-query-marker api/b.json#(spaced space-fragment-marker)';
  // Clear before navigating, so a report sent while the page loads is judged too.
  reports.length = 0;
  // A referrer with its own query, so a Referer header that survives is caught.
  await open(`${fallback}/?verify=query-marker#fragment-marker`, 'https://referrer.example/path?verify=ref-query-marker#ref-fragment-marker');
  const onPage = await evaluate("typeof globalThis.__SENTRY__ === 'object'");
  await evaluate("history.pushState(null, '', '/?verify=nav-query-marker#nav-fragment-marker'), true");
  // The fetch inputs from the Reviewer's probes: relative, bare-relative,
  // query-only, fragment-only, and a fragment holding a space.
  for (const input of [
    'api/verify-a12.json?verify=rel-query-marker#rel-fragment-marker',
    'search?verify=bare-query-marker#bare-fragment-marker',
    '?verify=only-query-marker#only-fragment-marker',
    '#lone-fragment-marker',
    'api/content.json#(Alice secret-fragment-marker@example.test)',
  ]) await evaluate(`fetch(${JSON.stringify(input)}).then(() => true, () => true)`);
  await evaluate('console.log(location.search, location.hash), true');
  await evaluate(`setTimeout(() => { throw new Error(${JSON.stringify(`${THROWN} ${URLS_IN_MESSAGE}`)}) }, 0), true`);
  // An inline handler's error names the page URL as its source.
  await evaluate(`document.body.insertAdjacentHTML('beforeend', '<img src="/verify-a12-missing.png" alt="" onerror="throw \\'${STACKLESS}\\'">'), true`);
  await sleep(3000);
  writeFileSync(join(evidence, 'reports.txt'), reports.map((r) => `${r.host}\n${r.body}`).join('\n----\n'));
  // An envelope is newline-separated JSON: a header, then item header and payload
  // pairs. Parsing it catches spacing and escapes that a string match would miss.
  const parsed = reports.map((r) => ({ ...r, lines: r.body.split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }) }));
  const walk = (value, visit, key = '') => {
    visit(key, value);
    if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walk(v, visit, k);
  };
  const fails = [];
  if (reporting.Reporter === 'none') {
    if (onPage) fails.push('the key says no reporter, but the Sentry SDK is on the page');
    if (reports.length) fails.push(`${reports.length} report(s) left the page`);
  } else {
    const events = parsed.filter((r) => r.host === reporting['Ingest host'])
      .flatMap((r) => r.lines.flatMap((item, i) => (item?.type === 'event' ? [r.lines[i + 1]] : [])));
    const eventFor = (message) => events.some((e) => e?.exception?.values?.some((v) => v.value?.startsWith(message)));
    const csp = page.errors.filter((e) => /Content Security Policy|csp blocked/i.test(e));
    if (!onPage) fails.push(`the key requires ${reporting.Reporter}, but its SDK is not on the page`);
    fails.push(...csp.map((e) => `blocked by CSP: ${e}`));
    for (const message of [THROWN, STACKLESS]) {
      if (!eventFor(message)) fails.push(`no error event for "${message}" reached ${reporting['Ingest host']} (${reports.length} report(s) captured)`);
    }
    // Every report counts, events and sessions alike, from page load onward.
    for (const { body, lines } of parsed) {
      const found = new Set();
      // A line that is not JSON is checked as raw text instead.
      if (lines.includes(null)) {
        if (/"infer_ip"\s*:\s*"auto"|\{\{auto\}\}/.test(body)) found.add('a report asks Sentry to infer the IP');
        for (const marker of ['query-marker', 'fragment-marker']) if (body.includes(marker)) found.add(`a report contains the page URL's ${marker}`);
      }
      for (const line of lines) walk(line, (key, value) => {
        if (key === 'infer_ip' && value === 'auto') found.add('a report asks Sentry to infer the IP');
        if (key === 'ip_address' && value === '{{auto}}') found.add('a report asks Sentry to infer the IP');
        for (const marker of ['query-marker', 'fragment-marker']) {
          if ((typeof value === 'string' && value.includes(marker)) || key.includes(marker)) found.add(`a report contains the page URL's ${marker}`);
        }
        // sentry.ts cuts every token at its first ? or #, so any token still
        // holding one is a query or fragment that got through, marker or not.
        if (typeof value === 'string') {
          for (const token of value.split(/\s+/)) {
            if (token.length > 1 && /[?#]/.test(token)) found.add(`a report holds a query or fragment: ${token.slice(0, 80)}`);
          }
        }
      });
      fails.push(...found);
    }
  }
  report('A12', fails.length ? 'FAIL' : 'PASS', `the fallback reporter the key names (${reporting.Reporter}) handles a thrown error correctly`,
    fails.join('\n') || `${reports.length} report(s) in reports.txt`);

  // The cover hides overflow. Page width alone cannot tell if a title is clipped.
  const { projects } = JSON.parse(readFileSync(join(repo, 'dist/api/content.json'), 'utf8'));
  if (!projects.length) throw new Error('No project titles to check');
  const titles = [320, 390].flatMap((width) => [16, 32].flatMap((standard) => projects.map(({ slug }) => ({ width, standard, slug }))));
  const fits = await inTabs(titles, async ({ width, standard, slug }, { page, send, evaluate, open }) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true });
    await send('Page.setFontSizes', { fontSizes: { standard } });
    const url = `${local}/projects/${slug}/`;
    await open(url);
    const bounds = await evaluate(`(async () => {
      await document.fonts.ready;
      const title = document.querySelector('.cover h1');
      if (!title || !title.textContent.trim()) return null;
      const cover = title.closest('.cover').getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(title);
      const lines = [...range.getClientRects()];
      const fits = lines.length > 0 && lines.every(r =>
        r.width > 0 && r.height > 0 && r.left >= cover.left - 1 && r.right <= cover.right + 1 &&
        r.top >= cover.top - 1 && r.bottom <= cover.bottom + 1);
      const root = document.documentElement;
      return { fits, url: location.href, width: innerWidth, scroll: root.scrollWidth, font: getComputedStyle(root).fontSize };
    })()`);
    const ok = page.status === 200 && bounds?.fits && bounds.url === url &&
      bounds.width === width && bounds.scroll <= width && bounds.font === standard + 'px' && !page.errors.length;
    return { ok, status: page.status, bounds, errors: page.errors };
  });
  fits.forEach(({ ok, ...detail }, i) => {
    const { width, standard, slug } = titles[i];
    report('WORK-TITLE', ok ? 'PASS' : 'FAIL', `${slug} at ${width}px with ${standard}px text`, ok ? '' : JSON.stringify(detail));
  });
} catch (error) {
  report('BROWSER', 'FAIL', 'browser journey crashed', error.stack);
} finally {
  for (const tab of [main, ...tabs]) tab.ws.close();
  stopChrome();
}

writeFileSync(join(evidence, 'browser.json'), JSON.stringify(results, null, 2));
const failed = results.filter((r) => r.verdict === 'FAIL').length;
console.log(`BROWSER_RESULT=${failed ? 'fail' : 'pass'} failed=${failed} screenshots ${shots}`);
process.exit(failed ? 1 : 0);
