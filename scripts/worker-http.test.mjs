import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { setTimeout } from 'node:timers/promises';

const bin = process.env.WRANGLER_BIN ?? 'wrangler';
const html = 'text/html; charset=utf-8';
const markdown = 'text/markdown; charset=utf-8';
const revalidate = 'public, max-age=0, must-revalidate';
const fixture = 'scripts/fixtures/worker-writing.mjs';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const dist = path => readFile(join('dist', path), 'utf8');

async function loopbackPort() {
  const server = createServer();
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function worker(t, mode) {
  const port = await loopbackPort();
  const scratch = await mkdtemp(join(tmpdir(), 'hosting-worker-test-'));
  const args = ['dev', '--local', '--config', 'wrangler.jsonc', '--ip', '127.0.0.1', '--port', String(port), '--persist-to', scratch, '--show-interactive-dev-session=false'];
  if (mode === 'preview') args.push('--env', 'preview');
  else if (mode) args.push(fixture, '--var', `WRITING_FIXTURE:${mode}`);
  const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', XDG_CONFIG_HOME: scratch } });
  let log = '', spawnError;
  child.on('error', error => { spawnError = error; });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { log = (log + chunk).slice(-16000); });
  const closed = new Promise(resolve => child.once('close', resolve));
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
    await closed;
    await rm(scratch, { recursive: true, force: true });
  });
  const go = (path, options) => fetch(`http://127.0.0.1:${port}${path}`, { redirect: 'manual', signal: AbortSignal.timeout(8000), ...options });
  for (let attempt = 0; attempt < 100 && !spawnError && child.exitCode === null; attempt++) {
    if (log.includes('Ready on')) {
      const res = await go('/', { method: 'HEAD' }).catch(() => null);
      if (res?.ok) return go;
      if (res) throw new Error(`Worker HEAD / returned ${res.status}: ${log}`);
    }
    await setTimeout(100);
  }
  throw new Error(`Local Wrangler could not start: ${spawnError ?? log}`);
}

function requestWith(go, path, accept, method = 'GET') {
  return go(path, { method, headers: { accept } });
}

async function rpc(go, path, method, params = {}, status = 200) {
  const response = await go(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  assert.equal(response.status, status);
  assert.equal(response.headers.get('access-control-allow-origin'), '*');
  const json = await response.json();
  if (status === 200) { assert.equal(json.error, undefined); assert.ok(json.result); assert.ok(!json.result.isError); }
  return json;
}

test('configured Worker serves built representations, redirects, 404s, RPC and discovery', { timeout: 45000 }, async t => {
  const go = await worker(t);
  await t.test('HTML and Markdown stay isolated through repeated warm requests', async () => {
    const h = await dist('index.html'), m = await dist('index.md');
    for (const [accept, type, body] of [[html, html, h], ['text/markdown', markdown, m], ['text/markdown, text/html', html, h], ['text/html, text/markdown', html, h], ['text/markdown', markdown, m]]) {
      const res = await requestWith(go, '/', accept);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('content-type'), type);
      assert.match(res.headers.get('vary'), /(?:^|,\s*)Accept(?:,|$)/i);
      if (type === markdown) assert.equal(res.headers.get('x-markdown-tokens'), String(Math.ceil(m.length / 4)));
      assert.equal(await res.text(), body);
    }
    const head = await requestWith(go, '/', 'text/markdown', 'HEAD');
    assert.equal(head.headers.get('content-type'), html);
    assert.equal(await head.text(), '');
    assert.equal(await (await go('/index.md')).text(), m);
    const offline = await requestWith(go, '/offline/', 'text/markdown');
    assert.equal(offline.status, 200);
    assert.equal(offline.headers.get('content-type'), html);
    for (const path of ['/projects', '/projects/', '/projects/index.html']) {
      const result = await go(path);
      assert.equal(result.status, 200, path);
      assert.equal(await result.text(), await dist('projects/index.html'), path);
    }
    t.diagnostic('Configured workerd: mixed Accept + warm isolation, GET/HEAD, 3 static aliases');
  });
  if ((await dist('index.html')).includes('href="/wiki/"')) {
    await t.test('the Wiki and prompt library serve HTML and Markdown independently on the same route', async () => {
      for (const path of ['/prompts', '/wiki', '/wiki/guides', '/wiki/notes', '/wiki/writing', '/notes/two-versions-of-the-same-page']) {
        const page = await dist(path.slice(1) + '/index.html');
        const text = await dist(path.slice(1) + '.md');
        for (const [accept, body] of [['text/html', page], ['text/markdown', text], ['text/html', page]]) {
          const result = await requestWith(go, path + '/', accept);
          assert.equal(result.status, 200, path);
          assert.ok(result.headers.get('content-type')?.startsWith(accept));
          assert.equal(await result.text(), body);
        }
      }
      assert.equal((await go('/wiki/no-such-section/')).status, 404);
    });
  }
  await t.test('16 legacy redirect forms retain the query; misses retain status and type', async () => {
    const redirects = {
      '/projects/dumpling-cafe': '/projects/', '/projects/obscura': '/projects/ps5-agent-remote/', '/projects/zo-computer-101': '/projects/', '/projects/zo-cookbook': '/projects/',
      '/projects/zo-deep-dives': '/projects/', '/projects/ukrainian-trainer': '/projects/', '/blog/five-zo-cookbook-recipes-worth-running': '/blog/', '/blog/how-to-self-host-any-app-without': '/blog/',
    };
    for (const [path, target] of Object.entries(redirects)) for (const slash of ['', '/']) {
      const query = '?probe=%2f&probe=2';
      const result = await requestWith(go, path + slash + query, 'text/html');
      assert.equal(result.status, 308, path + slash);
      assert.equal(result.headers.get('location'), target + query);
      assert.match(await result.text(), /probe=%2f&amp;probe=2/);
    }
    for (const [path, type, body] of [['/not-a-real-page', html, await dist('404.html')], ['/missing.md', markdown, await dist('404.html')], ['/_astro/missing.js', html, await dist('404.html')], ['/api/missing', 'text/plain; charset=utf-8', 'Not Found']]) {
      const result = await go(path);
      assert.equal(result.status, 404, path);
      assert.equal(result.headers.get('content-type'), type, path);
      assert.equal(await result.text(), body, path);
    }
  });
  await t.test('MCP and A2A use the assets and preserve wire-level errors', async () => {
    assert.ok((await rpc(go, '/api/mcp', 'initialize')).result.protocolVersion);
    const { result: { tools } } = await rpc(go, '/api/mcp', 'tools/list');
    assert.deepEqual(tools.map(tool => tool.name).sort(), ['contact_details', 'list_projects', 'list_writing', 'read_page']);
    for (const { name } of tools) {
      const { result } = await rpc(go, '/api/mcp', 'tools/call', { name, arguments: name === 'read_page' ? { path: '/' } : {} });
      if (name === 'read_page') assert.equal(result.content[0].text, await dist('index.md'));
      else assert.ok(result.content[0].text.length > 15, name);
    }
    assert.ok((await rpc(go, '/api/a2a', 'GetAgentCard')).result.url.endsWith('/.well-known/agent-card.json'));
    assert.ok((await rpc(go, '/api/a2a', 'ListSkills')).result.skills.length);
    const message = { parts: [{ text: 'What projects shipped?' }] };
    const { result } = await rpc(go, '/api/a2a', 'SendMessage', { message });
    assert.match(result.message.parts[0].text, /Page:/);
    for (const path of ['/api/mcp', '/api/a2a']) {
      const preflight = await go(path, { method: 'OPTIONS' });
      assert.equal(preflight.status, 204);
      assert.equal(preflight.headers.get('access-control-allow-methods'), 'POST, OPTIONS');
      assert.equal((await go(path)).status, 405);
      assert.equal((await go(path, { method: 'POST', body: '{' })).status, 400);
      assert.equal((await rpc(go, path, 'unknown', {}, 404)).error.code, -32601);
    }
  });
  await t.test('Missing API paths serve the requested 404 representation', async () => {
    const json = 'application/json';
    const plain = 'text/plain; charset=utf-8';
    const missing = '{"error": {"code": "404", "message": "The page could not be found"}}';
    const cases = [
      ['/api/hosting40-missing', json, json, missing],
      ['/api/hosting40-missing', 'text/html, application/json', json, missing],
      ['/api/hosting40-missing', 'application/json;q=0', json, missing],
      ['/api/hosting40-missing', 'application/problem+json', json, missing],
      ['/api/hosting40-missing.md', json, json, missing],
      ['/api/hosting40-missing.md', 'text/html', html, await dist('404.html')],
      ['/api/hosting40-missing.md', 'text/markdown', plain, 'Not Found'],
      ['/api', json, json, missing],
      ['/api', 'text/html', html, await dist('404.html')],
      ['/api', 'text/markdown', plain, 'Not Found'],
      ['/api/', json, json, missing],
      ['/api/', 'text/html', html, await dist('404.html')],
      ['/api/', 'text/markdown', plain, 'Not Found'],
      ['/api/hosting40-missing', 'Application/JSON', plain, 'Not Found'],
      ['/api/hosting40-missing', 'text/html, Application/JSON', html, await dist('404.html')],
      ['/api/hosting40-missing', 'text/html', html, await dist('404.html')],
      ['/api/hosting40-missing', 'text/plain', plain, 'Not Found'],
      ['/api/mcp/', json, json, missing],
      ['/api/a2a/', json, json, missing],
    ];
    for (const [path, accept, type, body] of cases) {
      for (const method of ['GET', 'HEAD']) {
        const label = `${method} ${path} Accept=${accept}`;
        const response = await requestWith(go, path, accept, method);
        assert.equal(response.status, 404, label);
        assert.equal(response.headers.get('content-type'), type, label);
        assert.match(response.headers.get('vary'), /(?:^|,\s*)Accept(?:,|$)/i, label);
        assert.equal(response.headers.get('cache-control'), revalidate, label);
        assert.equal(response.headers.get('access-control-allow-origin'), path === '/api' ? null : '*', label);
        assert.equal(await response.text(), method === 'HEAD' ? '' : body, label);
      }
    }
    const contentIndex = await dist('api/content.json');
    for (const method of ['GET', 'HEAD']) {
      const asset = await requestWith(go, '/api/content.json', 'text/markdown', method);
      assert.equal(asset.status, 200);
      assert.equal(asset.headers.get('content-type'), 'application/json; charset=utf-8');
      assert.equal(asset.headers.get('access-control-allow-origin'), '*');
      assert.equal(await asset.text(), method === 'GET' ? contentIndex : '');
    }
    const post = await requestWith(go, '/api/hosting40-missing', json, 'POST');
    assert.equal(post.status, 405);
    assert.equal(post.headers.get('allow'), 'GET, HEAD');
    assert.equal(await post.text(), '');
  });
  await t.test('discovery and response policy survive the real assets binding', async () => {
    const home = await go('/');
    assert.equal(home.headers.get('cache-control'), revalidate);
    assert.equal(home.headers.get('x-frame-options'), 'DENY');
    assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
    assert.match(home.headers.get('content-security-policy'), /frame-ancestors 'none';.*connect-src 'self' https:\/\/\S+\.sentry\.io/);
    assert.match(home.headers.get('link'), /<\/\.well-known\/api-catalog>; rel="api-catalog"/);
    await home.text();
    const etag = home.headers.get('etag');
    assert.ok(etag);
    const unchanged = await go('/', { headers: { 'if-none-match': etag } });
    assert.equal(unchanged.status, 304);
    assert.equal(await unchanged.text(), '');
    const catalog = await go('/.well-known/api-catalog');
    assert.equal(catalog.headers.get('content-type'), 'application/linkset+json; charset=utf-8');
    assert.equal(catalog.headers.get('cache-control'), 'public, max-age=3600');
    assert.ok((await catalog.json()).linkset);
    const index = await (await go('/.well-known/agent-skills/index.json')).json();
    assert.equal(index.skills.length, 2);
    for (const skill of index.skills) {
      const path = new URL(skill.url, 'https://jeffkazzee.dev').pathname;
      assert.match(path, /^\/\.well-known\/agent-skills\/[^/]+\/SKILL\.md$/);
      const response = await go(path);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
      assert.equal(sha(Buffer.from(await response.arrayBuffer())), skill.digest.replace(/^sha256:/, ''));
    }
    for (const path of ['/.well-known/agent-card.json', '/.well-known/mcp/server-card.json', '/.well-known/ard.json', '/.well-known/ai-catalog.json', '/robots.txt', '/llms.txt', '/llms-full.txt', '/sitemap-index.xml', '/sitemap-0.xml', '/rss.xml', '/auth.md', '/for-agents/note.md']) {
      const response = await go(path);
      assert.equal(response.status, 200, path);
      assert.equal(await response.text(), await dist(path));
    }
    const assets = await readdir('dist/_astro');
    assert.ok(assets.length > 0);
    const asset = await go('/_astro/' + assets[0]);
    assert.equal(asset.headers.get('cache-control'), 'public, max-age=31536000, immutable');
    await asset.arrayBuffer();
    assert.equal((await go('/sw.js')).headers.get('cache-control'), 'no-cache');
  });
});

test('Work preview cards load their image from the same Worker before release', { timeout: 30000 }, async t => {
  if (!(await dist('index.html')).includes('href="/wiki/"')) return t.skip('Requires the combined Cloudflare build');
  const go = await worker(t, 'preview');
  const { projects } = JSON.parse(await dist('api/content.json'));
  const original = sha(await readFile('src/assets/work/share.png'));
  for (const path of ['/projects/', ...projects.map(p => new URL(p.url).pathname)]) {
    const response = await go(path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(response.headers.get('etag'), null, path);
    const page = await response.text();
    const card = page.match(/property="og:image" content="([^"]+)"/);
    assert.ok(card, path);
    const image = new URL(card[1]);
    assert.equal(image.origin, new URL(response.url).origin, path);
    assert.ok(page.includes('name="twitter:image" content="' + image.href + '"'), path);
    assert.ok(page.includes('rel="canonical" href="https://jeffkazzee.dev' + path + '"'), path);
    const asset = await go(image.pathname);
    assert.equal(asset.status, 200, path);
    assert.equal(asset.headers.get('content-type'), 'image/png');
    assert.equal(sha(Buffer.from(await asset.arrayBuffer())), original, path);
  }
  const md = await requestWith(go, '/projects/', 'text/markdown');
  assert.equal(await md.text(), await dist('projects.md'));
});

for (const mode of ['live', 'cold', 'timeout']) {
  test(`local workerd Writing: ${mode} fixture`, { timeout: 30000 }, async t => {
    const go = await worker(t, mode);
    const before = performance.now();
    const paths = mode === 'live' ? ['/blog/', '/blog', '/api/writing'] : ['/blog/'];
    const [response, ...concurrent] = await Promise.all(paths.map(path => requestWith(go, path, 'text/html')));
    const elapsed = performance.now() - before;
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-writing-source'), mode === 'live' ? 'live-feed' : 'fallback');
    assert.equal(response.headers.get('cache-control'), revalidate);
    const page = await response.text();
    for (const alias of concurrent) {
      assert.equal(alias.status, 200);
      assert.equal(alias.headers.get('x-writing-source'), 'live-feed');
      assert.equal(await alias.text(), page);
    }
    if (mode === 'live') assert.match(page, /\/p\/worker-feed-fixture/);
    else assert.equal(page, await dist('blog/index.html'));
    if (mode === 'timeout') assert.ok(elapsed >= 1800 && elapsed < 7500, `timeout response ${elapsed}ms`);
    for (const accept of ['text/html', 'text/markdown']) {
      const alias = await requestWith(go, '/api/writing/', accept);
      assert.equal(alias.status, 200, `GET /api/writing/ (${accept})`);
      assert.equal(alias.headers.get('content-type'), html);
      assert.equal(alias.headers.get('x-writing-source'), response.headers.get('x-writing-source'));
      assert.equal(await alias.text(), page);
    }
    for (const path of ['/blog', '/blog/', '/api/writing', '/api/writing/']) {
      const head = await requestWith(go, path, 'text/markdown', 'HEAD');
      assert.equal(head.status, 200, path);
      assert.equal(head.headers.get('content-type'), html);
      assert.equal(head.headers.get('x-writing-source'), response.headers.get('x-writing-source'));
      assert.equal(await head.text(), '');
      const post = await go(path, { method: 'POST' });
      assert.equal(post.status, 405, path);
      assert.equal(post.headers.get('allow'), 'GET, HEAD');
    }
    for (const accept of ['text/markdown', 'text/html, text/markdown', 'text/markdown']) {
      const res = await requestWith(go, '/blog/', accept);
      const md = accept === 'text/markdown';
      assert.equal(res.headers.get('content-type'), md ? markdown : html);
      assert.equal(res.headers.get('x-writing-source'), md ? null : mode === 'live' ? 'live-feed' : 'fallback');
      assert.equal(await res.text(), md ? await dist('blog.md') : page);
    }
    t.diagnostic(`Writing ${mode}: 200 ${response.headers.get('x-writing-source')}, ${Math.round(elapsed)} ms, sha256 ${sha(page)}; /api/writing/ HTML and Markdown Accept both 200 HTML, HEAD empty, POST 405/Allow; /blog/ Markdown isolated`);
    if (mode === 'live') await t.test('CORS follows the served representation, not just Accept or the Writing handler', async () => {
      const cases = [
        ['/', 'text/html', '*'],
        ['/', 'text/markdown', null],
        ['/', 'text/markdown, text/html', '*'],
        ['/blog', 'text/html', null],
        ['/blog/', 'text/html', null],
        ['/blog/', 'text/markdown', null],
        ['/blog/', 'text/markdown, text/html', null],
        ['/blog/index.html', 'text/html', '*'],
        ['/api/writing', 'text/html', '*'],
        ['/api/writing/', 'text/markdown', '*'],
        ['/index.md', 'text/markdown', '*'],
        ['/offline/', 'text/markdown', '*'], // No Markdown twin: serve static HTML.
      ];
      const origin = 'https://example.com';
      for (const [path, accept, cors] of cases) {
        for (const sendOrigin of [false, true]) {
          const label = `${path} Accept=${accept} Origin=${sendOrigin}`;
          const result = await go(path, { headers: sendOrigin ? { accept, origin } : { accept } });
          assert.equal(result.status, 200, label);
          assert.equal(result.headers.get('access-control-allow-origin'), cors, label);
          assert.match(result.headers.get('vary'), /(?:^|,\s*)Accept(?:,|$)/i, label);
          await result.text();
        }
      }
      for (const path of ['/blog', '/blog/', '/api/writing', '/api/writing/']) {
        const head = await go(path, { method: 'HEAD', headers: { origin } });
        assert.equal(head.status, 200, path);
        assert.equal(head.headers.get('access-control-allow-origin'), path.startsWith('/api/') ? '*' : null, path);
        assert.equal(await head.text(), '', path);
        const post = await go(path, { method: 'POST', headers: { origin } });
        assert.equal(post.status, 405, path);
        assert.equal(post.headers.get('allow'), 'GET, HEAD', path);
        assert.equal(post.headers.get('access-control-allow-origin'), '*', path);
      }
      for (const path of ['/api/mcp', '/api/a2a']) {
        const result = await go(path, { method: 'OPTIONS', headers: { origin, 'access-control-request-method': 'POST' } });
        assert.equal(result.status, 204, path);
        assert.equal(result.headers.get('access-control-allow-origin'), '*', path);
        assert.equal(result.headers.get('access-control-allow-methods'), 'POST, OPTIONS', path);
      }
    });
    if (mode === 'live' && process.env.WORKER_BASELINE) {
      const baseline = JSON.parse(await readFile(process.env.WORKER_BASELINE, 'utf8'));
      for (const item of baseline.cases) {
        const actual = await requestWith(go, item.path, item.accept, item.method);
        assert.equal(actual.status, item.status, item.name);
        for (const [name, expected] of Object.entries(item.headers)) {
          if (name.toLowerCase() === 'server') continue;
          if (name.toLowerCase() === 'vary') assert.match(actual.headers.get(name), /(?:^|,\s*)Accept(?:,|$)/i, item.name);
          else assert.equal(actual.headers.get(name), expected, `${item.name}: ${name}`);
        }
        const body = Buffer.from(await actual.arrayBuffer());
        if (item.method === 'HEAD') assert.equal(body.length, 0);
        t.diagnostic(`baseline ${item.name}: ${actual.status}; bytes=${body.length}; sha256 ${body.length ? sha(body) : 'none'}; historical hash ${body.length && sha(body) === item.body_sha256 ? 'match' : item.method === 'HEAD' ? 'n/a' : 'different'}`);
      }
    }
  });
}
