import assert from 'node:assert/strict'
import { execFile, execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { lint, online, quickStartCommands, quickStartScript, repoIdentities, reuseCheckout, runQuickStart, urls } from './readme-check.mjs'

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')
const dirs = []
const fresh = () => {
  const dir = mkdtempSync(join(tmpdir(), 'readme-test-'))
  dirs.push(dir)
  return dir
}
after(() => dirs.forEach(dir => rmSync(dir, { recursive: true, force: true })))

const good = (base = 'https://img.shields.io') => `<h1 align="center">Lantern</h1>

<div align="center">
  <strong>Logs you can read at 3 a.m.</strong>
</div>
<div align="center">
  A log viewer for small teams on call.
</div>

<div align="center">
  <a href="https://example.test/ci"><img src="${base}/badge/ci-passing-green.svg" alt="CI" /></a>
  <a href="https://example.test/release"><img src="${base}/badge/version-1.2-blue.svg" alt="Version" /></a>
  <a href="LICENSE"><img src="${base}/badge/license-MIT-blue.svg" alt="License" /></a>
</div>

<p align="center">
  <img src="docs/demo.png" alt="Lantern showing a filtered log" width="640" />
</p>

## Features

- Find the failing request by its id
- Follow one request across services
- Share a filtered view as a link
- Runs from one binary

## Quick start

You need Node 22.

\`\`\`sh
echo built > out.txt
test -f out.txt
\`\`\`

## Examples

### Tail a file

\`\`\`sh
lantern app.log
\`\`\`

### Follow a request

\`\`\`sh
lantern app.log --request 42
\`\`\`

## Documentation

See [the docs](docs/index.md). The design is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
`

const repoDir = (dir = fresh()) => {
  mkdirSync(join(dir, 'docs'), { recursive: true })
  for (const name of ['LICENSE', 'CONTRIBUTING.md', 'ARCHITECTURE.md', 'docs/demo.png', 'docs/index.md']) {
    writeFileSync(join(dir, name), name.endsWith('.png') ? PNG : 'x')
  }
  return dir
}

test('the good fixture passes', () => {
  assert.deepEqual(lint(good(), repoDir()), [])
})

test('the template, once filled, passes', () => {
  const template = readFileSync(new URL('../references/template.md', import.meta.url), 'utf8').split('\n---\n')[1]
  const filled = template
    .replace(/\{\{Name\}\}/, 'Lantern')
    .replace(/\{\{language\}\}/g, 'sh')
    .replace(/\{\{CI badge\}\}|\{\{version badge\}\}|\{\{license badge\}\}/g, 'https://img.shields.io/badge/a-b-green.svg')
    .replace(/\{\{[^}]*\}\}/g, 'Plain words here')
  assert.deepEqual(lint(filled, repoDir()), [])
})

for (const [name, change, expected] of [
  ['an unfilled field', t => t.replace('Lantern</h1>', '{{Name}}</h1>'), /unfilled/],
  ['no title', t => t.replace(/<h1.*<\/h1>/, ''), /no project name/],
  ['a long line', t => t.replace('A log viewer for small teams on call.', 'A log viewer for small teams on call who want a very long line.'), /over 10 words/],
  ['two badges', t => t.replace(/ *<a href="LICENSE">.*\n/, ''), /2 badges/],
  ['six badges', t => t.replace('</div>\n\n<p', `${'  <a href="x"><img src="https://img.shields.io/badge/a-b-c.svg" /></a>\n'.repeat(3)}</div>\n\n<p`), /6 badges/],
  ['no visual', t => t.replace(/<p align="center">[\s\S]*?<\/p>/, ''), /no visual/],
  ['three features', t => t.replace('- Runs from one binary\n', ''), /3 features/],
  ['eight features', t => t.replace('- Runs from one binary\n', '- b\n- c\n- d\n- e\n- f\n'), /8 features/],
  ['six commands', t => t.replace('test -f out.txt', 'a\nb\nc\nd\ne'), /6 quick start/],
  ['one example', t => t.replace('### Follow a request', 'And more'), /1 examples/],
  ['no license section', t => t.replace('## License\n\nMIT. See [LICENSE](LICENSE).\n', ''), /no "license" section/],
  ['an empty section', t => t.replace('See [CONTRIBUTING.md](CONTRIBUTING.md).', ''), /"contributing" section is empty/],
  ['a docs section with no link', t => t.replace('See [the docs](docs/index.md). The design is in [ARCHITECTURE.md](ARCHITECTURE.md).', 'Read the code.'), /no link/],
  ['sections out of order', t => t.replace('## Features', '## Examples').replace('## Examples\n\n### Tail', '## Features\n\n### Tail'), /out of order/],
  ['an inline architecture essay', t => t.replace('## Contributing', `## Architecture\n\n${'word '.repeat(30)}\n\n## Contributing`), /ARCHITECTURE\.md/],
  ['an emoji bullet', t => t.replace('- Runs from one binary', '- \u{1F525} Runs from one binary'), /emoji bullet/],
  ['an em dash', t => t.replace('You need Node 22.', 'You need Node 22 \u2014 or newer.'), /em dash/],
  ['a semicolon in prose', t => t.replace('You need Node 22.', 'You need Node 22; or newer.'), /semicolon/],
  ['a marketing word', t => t.replace('You need Node 22.', 'A blazing tool.'), /marketing word/],
  ['the generator plug', t => t.replace('You need Node 22.', 'Try README Generator.'), /README Generator/],
  ['an invented star count', t => t.replace('You need Node 22.', 'Loved with 5,000 stars.'), /no <!-- source/],
  ['an invented percentage', t => t.replace('You need Node 22.', 'Repos get 50% more contributions.'), /no <!-- source/],
  ['an unbacked adoption claim', t => t.replace('You need Node 22.', 'Trusted by big teams.'), /no <!-- source/],
]) {
  test(`fails on ${name}`, () => {
    const found = lint(change(good()), repoDir()).join('\n')
    assert.match(found, expected)
  })
}

test('real output in a fence counts as the visual', () => {
  const text = good().replace(/<p align="center">[\s\S]*?<\/p>/, '```\n$ lantern app.log\n200 GET /health\n```')
  assert.deepEqual(lint(text, repoDir()), [])
})

test('bold text does not hide a number', () => {
  assert.match(lint(good().replace('You need Node 22.', '**5000** users run it.'), repoDir()).join(), /no <!-- source/)
})

test('a reference-style image counts as a badge and a visual', () => {
  const text = good().replace('<p align="center">\n  <img src="docs/demo.png" alt="Lantern showing a filtered log" width="640" />\n</p>', '![Demo][shot]')
    .replace('## License', '[shot]: docs/demo.png\n\n## License')
  assert.deepEqual(lint(text, repoDir()), [])
})

test('a heredoc counts as one command and keeps its body', () => {
  const text = good().replace('echo built > out.txt', "cat > c.yml <<'EOF'\nroot:\n  child: true\n  more: true\n  extra: true\n  last: true\nEOF")
  assert.deepEqual(quickStartCommands(text), ["cat > c.yml <<'EOF'", 'test -f out.txt'])
  assert.deepEqual(lint(text, repoDir()), [])
  assert.match(quickStartScript(text), /\n {2}child: true\n/)
})

test('a continued line is one command', () => {
  assert.equal(quickStartCommands(good().replace('echo built > out.txt', 'echo built \\\n  > out.txt')).length, 2)
})

test('a reference link satisfies the documentation section', () => {
  const text = good().replace('See [the docs](docs/index.md). The design is in [ARCHITECTURE.md](ARCHITECTURE.md).', 'See [the docs][docs].').replace('## License', '[docs]: docs/index.md\n\n## License')
  assert.deepEqual(lint(text, repoDir()), [])
})

test('a bracket that names no definition is not a link', () => {
  const text = good().replace('See [the docs](docs/index.md). The design is in [ARCHITECTURE.md](ARCHITECTURE.md).', 'See [the docs].')
  assert.match(lint(text, repoDir()).join(), /no link/)
})

test('a sourced number passes', () => {
  const text = good().replace('You need Node 22.', 'Parses 40 MB in a second, and 300 users run it. <!-- source: https://example.test/stats -->')
  assert.deepEqual(lint(text, repoDir()), [])
})

test('fails with no LICENSE file', () => {
  assert.match(lint(good(), fresh()).join(), /no LICENSE file/)
})

test('code blocks are not prose', () => {
  const text = good().replace('lantern app.log\n', 'const a = 1; // 5,000 stars\n')
  assert.deepEqual(lint(text, repoDir()), [])
})

test('a GitHub Actions expression is not an unfilled field', () => {
  const workflow = ['lantern app.log --request 42', '```', '', '```yaml', 'env:', '  GH_TOKEN: ${{ github.token }}'].join('\n')
  const text = good().replace('lantern app.log --request 42', workflow)
  assert.deepEqual(lint(text, repoDir()), [])
  assert.match(lint(good().replace('You need Node 22.', 'You need {{runtime}}.'), repoDir()).join(), /unfilled/)
})

test('an autolink satisfies the documentation section', () => {
  const text = good().replace('See [the docs](docs/index.md). The design is in [ARCHITECTURE.md](ARCHITECTURE.md).', '<https://example.test/docs>')
  assert.deepEqual(lint(text, repoDir()), [])
})

test('a line holding only a URL is not the description', () => {
  const top = /<div align="center">\n {2}<strong>[\s\S]*?A log viewer for small teams on call\.\n<\/div>/
  for (const line of ['<https://example.test/home>', 'https://example.test/home']) {
    assert.match(lint(good().replace(top, line), repoDir()).join(), /no one-line description/)
  }
})

test('reads quick start commands, dropping prompts and comments', () => {
  const text = good().replace('echo built > out.txt', '# set up\n$ echo built > out.txt')
  assert.deepEqual(quickStartCommands(text), ['echo built > out.txt', 'test -f out.txt'])
})

let server
let base
before(async () => {
  server = createServer((request, response) => {
    if (request.url.includes('gone')) return response.writeHead(404).end()
    if (request.url.includes('amp;')) return response.writeHead(400).end()
    if (request.url.includes('fake')) return response.writeHead(200, { 'content-type': 'image/svg+xml' }).end('<svg><text>repo or workflow not found</text></svg>')
    if (request.url.includes('page-as-badge')) return response.writeHead(200, { 'content-type': 'text/html' }).end('<html>')
    if (request.url.includes('corrupt')) return response.writeHead(200, { 'content-type': 'image/svg+xml' }).end('not an svg')
    if (request.url.includes('.svg')) return response.writeHead(200, { 'content-type': 'image/svg+xml' }).end('<svg><text>passing</text></svg>')
    response.writeHead(200).end('ok')
  })
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => server.close())

const live = () => good('').replace(/src="\/badge\/[^"]*"/g, match => `src="${base}/${match.slice(12, -5)}/badge.svg"`).replaceAll('https://example.test', base)

test('online passes when every link, image and badge resolves', async () => {
  assert.deepEqual(await online(live(), repoDir()), [])
})

test('online fails on a dead link', async () => {
  assert.match((await online(live().replace(`${base}/ci`, `${base}/gone`), repoDir())).join(), /HTTP 404/)
})

test('online fails on a missing local image', async () => {
  assert.match((await online(live().replace('docs/demo.png', 'docs/nope.png'), repoDir())).join(), /missing file/)
})

test('online fails on a broken anchor', async () => {
  const text = live().replace('## Documentation', '[up](#nowhere)\n\n## Documentation')
  assert.match((await online(text, repoDir())).join(), /broken anchor/)
})

test('online fails on a badge that reports an error', async () => {
  const text = live().replace('ci-passing-green/badge.svg', 'fake/badge.svg')
  assert.match((await online(text, repoDir())).join(), /reports an error/)
})

test('online fails on a dead reference link', async () => {
  const text = `${live()}\n[More][manual]\n\n[manual]: ${base}/gone\n`
  assert.match((await online(text, repoDir())).join(), /HTTP 404/)
})

test('online fails on a dead reference image', async () => {
  const text = `${live()}\n![Shot][shot]\n\n[shot]: ${base}/gone.png\n`
  assert.match((await online(text, repoDir())).join(), /HTTP 404/)
})

test('online fails on a dead source for a number', async () => {
  const text = live().replace('You need Node 22.', `5000 users run it. <!-- source: ${base}/gone -->`)
  assert.match((await online(text, repoDir())).join(), /HTTP 404/)
})

test('online fails on an image that serves a page', async () => {
  const text = live().replace('docs/demo.png', `${base}/page-as-badge/shot.png`)
  assert.match((await online(text, repoDir())).join(), /not an image/)
})

test('online fails on an SVG header over text', async () => {
  const text = live().replace('ci-passing-green/badge.svg', 'corrupt/badge.svg')
  assert.match((await online(text, repoDir())).join(), /not a valid image/)
})

test('online fails on a local image that is not one', async () => {
  const dir = repoDir()
  writeFileSync(join(dir, 'docs/demo.png'), 'this is text')
  assert.match((await online(live(), dir)).join(), /docs\/demo\.png: not a valid image/)
})

test('online fails on a truncated image, in each format', async () => {
  for (const bytes of [
    Buffer.from([0x89, 0x50, 0x4e, 0x47]),
    PNG.subarray(0, 40),
    Buffer.from('GIF89a'),
    Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]),
    Buffer.from('RIFF\xff\xff\x00\x00WEBPVP8 ', 'latin1'),
    Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><text>cut off'),
  ]) {
    const dir = repoDir()
    writeFileSync(join(dir, 'docs/demo.png'), bytes)
    assert.match((await online(live(), dir)).join(), /not a valid image/)
  }
})

test('online fails on a heading that is gone from a linked Markdown file', async () => {
  const dir = repoDir()
  writeFileSync(join(dir, 'guide.md'), '# Existing heading\n\n## Twice\n\n## Twice\n\n<a id="custom"></a>\n')
  const check = async link => online(live().replace('docs/index.md', link), dir)
  assert.match((await check('guide.md#missing-heading')).join(), /broken anchor guide\.md#missing-heading/)
  for (const link of ['guide.md#existing-heading', 'guide.md#twice-1', 'guide.md#custom']) assert.deepEqual(await check(link), [])
})

test('online fails on a dead autolink', async () => {
  const text = live().replace('## Documentation', [`<${base}/gone>`, '', '## Documentation'].join('\n'))
  assert.match((await online(text, repoDir())).join(), /HTTP 404/)
})

test('online probes an autolink with its character references decoded', async () => {
  const text = live().replace('## Documentation', [`<${base}/q?a=1&amp;b=2&#38;c=3&#x26;d=4>`, '', '## Documentation'].join('\n'))
  assert.deepEqual(await online(text, repoDir()), [])
  assert.deepEqual(urls('<https://x.test/q?a=1&#38;b=2&#x26;c=3&AMP;d=4>').links, ['https://x.test/q?a=1&b=2&c=3&d=4'])
})

test('online probes an HTML href and src with their character references decoded', async () => {
  const text = live().replace('## Documentation', [`<a href="${base}/page?a=1&amp;b=2">page</a>`, `<img src="${base}/shot.svg?a=1&amp;b=2" alt="shot" />`, '', '## Documentation'].join('\n'))
  assert.deepEqual(await online(text, repoDir()), [])
  const found = urls('<a href="https://x.test/q?a=1&amp;b=2"><img src="https://x.test/i.png?a=1&#38;b=2" /></a>')
  assert.deepEqual(found.links, ['https://x.test/q?a=1&b=2'])
  assert.deepEqual(found.images, ['https://x.test/i.png?a=1&b=2'])
})

test('online rejects a local asset outside the repository', async () => {
  const outer = fresh()
  const dir = repoDir(join(outer, 'repo'))
  mkdirSync(join(dir, '.git'))
  writeFileSync(join(outer, 'secret.png'), PNG)
  for (const link of ['%2e%2e/secret.png', '../secret.png']) {
    assert.match((await online(live().replace('docs/demo.png', link), dir)).join(), /outside the repository/)
  }
})

test('online resolves a root-relative link against the repository root', async () => {
  const outer = fresh()
  const root = join(outer, 'repo')
  mkdirSync(join(root, '.git'), { recursive: true })
  writeFileSync(join(root, 'LICENSE'), 'x')
  writeFileSync(join(outer, 'secret.png'), PNG)
  const dir = repoDir(join(root, 'docs'))
  rmSync(join(dir, 'LICENSE'))
  const withLink = link => live().replace('href="LICENSE"', 'href="../LICENSE"').replace('(LICENSE)', '(../LICENSE)').replace('## Documentation', [`[License](${link})`, '', '## Documentation'].join('\n'))
  for (const link of ['/LICENSE', '/%4CICENSE', '../LICENSE']) assert.deepEqual(await online(withLink(link), dir, root), [], link)
  assert.match((await online(withLink('/NOTICE'), dir, root)).join(), /missing file \/NOTICE/)
  for (const link of ['/../secret.png', '/%2e%2e/secret.png']) {
    assert.match((await online(withLink(link), dir, root)).join(), /outside the repository/, link)
  }
})

test('online accepts a parent path that stays inside the repository', async () => {
  const root = repoDir()
  mkdirSync(join(root, '.git'))
  const dir = repoDir(join(root, 'sub'))
  writeFileSync(join(root, 'shot.png'), PNG)
  assert.deepEqual(await online(live().replace('docs/demo.png', '../shot.png'), dir), [])
})

test('online reports a malformed escape in an anchor instead of throwing', async () => {
  const dir = repoDir()
  writeFileSync(join(dir, 'guide.md'), '# Start\n')
  const text = live().replace('## Documentation', ['[a](#100%)', '[b](guide.md#100%)', '', '## Documentation'].join('\n'))
  const found = (await online(text, dir)).join('\n')
  assert.match(found, /broken anchor #100%/)
  assert.match(found, /broken anchor guide\.md#100%/)
})

test('online decodes a percent-encoded local path', async () => {
  const dir = repoDir()
  writeFileSync(join(dir, 'User Guide.md'), ['# Start here', ''].join('\n'))
  writeFileSync(join(dir, 'user flow.png'), PNG)
  writeFileSync(join(dir, '100%.md'), 'x')
  const text = live().replace('docs/index.md', 'User%20Guide.md#start-here').replace('docs/demo.png', 'user%20flow.png')
    .replace('## Documentation', ['[full](100%.md)', '', '## Documentation'].join('\n'))
  assert.deepEqual(await online(text, dir), [])
  assert.match((await online(live().replace('docs/index.md', 'No%20Such.md'), dir)).join(), /missing file No%20Such\.md/)
})

test('online fails on a badge URL that serves a page', async () => {
  const text = live().replace('ci-passing-green/badge.svg', 'page-as-badge/badge.svg')
  assert.match((await online(text, repoDir())).join(), /not an image/)
})

const repo = commit => {
  const dir = fresh()
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', ...args], { cwd: dir, stdio: 'pipe' })
  git('init', '-q')
  writeFileSync(join(dir, 'setup.txt'), 'ready')
  git('add', '.')
  git('commit', '-qm', commit)
  return dir
}

test('the quick start runs on a fresh clone', () => {
  const text = good().replace('echo built > out.txt', 'test -f setup.txt').replace('test -f out.txt', 'echo ready')
  assert.deepEqual(runQuickStart(text, repo('one')), [])
})

test('a quick start that needs a file the clone lacks fails', () => {
  const text = good().replace('echo built > out.txt', 'test -f only-on-my-laptop.txt')
  assert.match(runQuickStart(text, repo('one')).join(), /failed on a fresh clone/)
})

test('a heredoc reaches the shell exactly as written', () => {
  const script = "cat > c.yml <<'EOF'\nroot:\n  child: true\nEOF\ngrep -q '^  child: true$' c.yml"
  const text = good().replace('echo built > out.txt\ntest -f out.txt', () => script)
  assert.deepEqual(runQuickStart(text, repo('one')), [])
})

test('a line that looks like a prompt stays when it is heredoc data', () => {
  const script = "cat > l.txt <<'EOF'\n$ VALUE\nEOF\n$ grep -Fq '$ VALUE' l.txt"
  const text = good().replace('echo built > out.txt\ntest -f out.txt', () => script)
  assert.equal(quickStartScript(text), "cat > l.txt <<'EOF'\n$ VALUE\nEOF\ngrep -Fq '$ VALUE' l.txt\n")
  assert.deepEqual(runQuickStart(text, repo('one')), [])
})

test('a here-string opens no heredoc, and a tab-indented terminator closes one', () => {
  const text = good().replace('echo built > out.txt\ntest -f out.txt', "cat <<< word\ncat <<-EOF\n\tbody\n\tEOF\necho after")
  assert.deepEqual(quickStartCommands(text), ['cat <<< word', 'cat <<-EOF', 'echo after'])
})

test('a failure before the last stage of a pipeline fails the quick start', () => {
  const text = good().replace(['echo built > out.txt', 'test -f out.txt'].join('\n'), 'false | cat')
  assert.match(runQuickStart(text, repo('one')).join(), /failed on a fresh clone/)
})

test('a producer cut off by head does not fail the quick start', () => {
  const text = good().replace(['echo built > out.txt', 'test -f out.txt'].join('\n'), 'yes ready | head -n 1')
  assert.deepEqual(runQuickStart(text, repo('one')), [])
})

test('the quick start still stops at the first failure that is not SIGPIPE', () => {
  const source = repo('one')
  for (const script of ['false && echo never', '! true', 'false\necho after', '(false)\necho after', 'yes ready | head -n 1 | false\necho after', 'f() { false\necho inside\n}\nf\necho after']) {
    const text = good().replace(['echo built > out.txt', 'test -f out.txt'].join('\n'), () => script)
    assert.match(runQuickStart(text, source).join(), /failed on a fresh clone, exit 1:/, script)
  }
})

// The README's own clone of its public URL, as a bare repo, and a branch checkout that differs from it.
const publicRepo = () => {
  const bare = join(fresh(), 'lantern.git')
  execFileSync('git', ['clone', '-q', '--bare', repo('public'), bare], { stdio: 'pipe' })
  return bare
}
const branchWithout = file => {
  const dir = repo('one')
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', ...args], { cwd: dir, stdio: 'pipe' })
  git('rm', '-q', file)
  writeFileSync(join(dir, 'branch.txt'), 'branch')
  git('add', '.')
  git('commit', '-qm', 'branch')
  return dir
}

test('a quick start that clones and enters the repo runs in the checkout under test', () => {
  const remote = publicRepo().replace(/\\/g, '/')
  const broken = branchWithout('setup.txt')
  execFileSync('git', ['remote', 'add', 'origin', remote], { cwd: broken, stdio: 'pipe' })
  for (const steps of [`git clone ${remote}\ncd lantern`, `git clone --depth 1 ${remote} demo && cd demo/`, `$ git clone ${remote} "demo"\n$ cd ./demo`]) {
    const text = good().replace('echo built > out.txt\ntest -f out.txt', () => `${steps}\ntest -f branch.txt`)
    assert.deepEqual(runQuickStart(text, broken), [], steps)
    const needsSetup = good().replace('echo built > out.txt\ntest -f out.txt', () => `${steps}\ntest -f setup.txt`)
    assert.match(runQuickStart(needsSetup, broken).join(), /failed on a fresh clone/, steps)
  }
})

test('a quick start that clones and enters a folder below the repo runs there in the checkout under test', () => {
  const published = repo('public')
  const git = (dir, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', ...args], { cwd: dir, stdio: 'pipe' })
  mkdirSync(join(published, 'examples'))
  writeFileSync(join(published, 'examples', 'required.txt'), 'x')
  writeFileSync(join(published, 'examples', 'keep.txt'), 'x')
  git(published, 'add', '.')
  git(published, 'commit', '-qm', 'examples')
  const remote = join(fresh(), 'lantern.git')
  execFileSync('git', ['clone', '-q', '--bare', published, remote], { stdio: 'pipe' })
  const candidate = fresh()
  execFileSync('git', ['clone', '-q', published, candidate], { stdio: 'pipe' })
  git(candidate, 'rm', '-q', 'examples/required.txt')
  git(candidate, 'commit', '-qm', 'drop required')
  git(candidate, 'remote', 'set-url', 'origin', remote)
  for (const cd of ['cd demo/examples', 'cd ./demo/examples', 'cd demo/examples/']) {
    const steps = `git clone ${remote.replace(/\\/g, '/')} demo\n${cd}`
    const quick = check => good().replace('echo built > out.txt\ntest -f out.txt', () => `${steps}\n${check}`)
    assert.match(runQuickStart(quick('test -f required.txt'), candidate).join(), /failed on a fresh clone/, cd)
    assert.deepEqual(runQuickStart(quick('test -f keep.txt && test ! -e demo'), candidate), [], cd)
  }
})

test('a clone of the repository under test is reused under any spelling of its URL', () => {
  const checkout = repo('one')
  execFileSync('git', ['remote', 'add', 'upstream', 'https://GitHub.com/Owner/Lantern.git'], { cwd: checkout, stdio: 'pipe' })
  const ids = repoIdentities(checkout)
  for (const url of ['git@github.com:owner/lantern.git', 'https://github.com/owner/lantern/', 'ssh://git@GitHub.com:22/Owner/lantern', 'https://github.com/OWNER/lantern.git']) {
    assert.equal(reuseCheckout(`git clone ${url}\ncd lantern\nls`, ids), 'true\ntrue\nls', url)
  }
  assert.equal(reuseCheckout('git clone git@github.com:owner/lantern.git\ncd lantern', repoIdentities('https://github.com/owner/lantern')), 'true\ntrue')
  for (const url of ['git@github.com:owner/fixtures.git', 'https://github.com/other/lantern', 'https://gitlab.com/owner/lantern']) {
    assert.equal(reuseCheckout(`git clone ${url}\ncd lantern`, ids), `git clone ${url}\ncd lantern`, url)
  }
  assert.equal(reuseCheckout('git clone https://github.com/owner/lantern\ncd lantern'), 'git clone https://github.com/owner/lantern\ncd lantern')
})

test('a quick start that clones and enters another repository runs in that repository', () => {
  const fixtures = repo('fixtures')
  writeFileSync(join(fixtures, 'fixture.txt'), 'x')
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', 'add', '.'], { cwd: fixtures, stdio: 'pipe' })
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', 'commit', '-qm', 'fixture'], { cwd: fixtures, stdio: 'pipe' })
  const other = join(fresh(), 'fixtures.git')
  execFileSync('git', ['clone', '-q', '--bare', fixtures, other], { stdio: 'pipe' })
  const project = branchWithout('setup.txt')
  execFileSync('git', ['remote', 'add', 'origin', publicRepo()], { cwd: project, stdio: 'pipe' })
  const steps = `git clone ${other.replace(/\\/g, '/')} fx\ncd fx\ntest -f fixture.txt\ntest ! -e branch.txt`
  assert.deepEqual(runQuickStart(good().replace('echo built > out.txt\ntest -f out.txt', () => steps), project), [])
})

test('the checker runs when started through a symlinked skill folder', t => {
  const link = join(fresh(), 'scripts')
  try {
    symlinkSync(dirname(fileURLToPath(import.meta.url)), link, 'dir')
  } catch (error) {
    if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) return t.skip(`this OS refused to create a symlink: ${error.code}`)
    throw error
  }
  const run = spawnSync(process.execPath, [join(link, 'readme-check.mjs')], { encoding: 'utf8' })
  assert.equal(run.status, 2)
  assert.match(run.stderr, /usage: readme-check\.mjs/)
})

test('a clone that cannot start fails', () => {
  assert.match(runQuickStart(good(), 'file:///no/such/repo').join(), /could not clone/)
})

test('online rejects a symlink in the repository that points outside it', async t => {
  const outer = fresh()
  const dir = repoDir(join(outer, 'repo'))
  mkdirSync(join(dir, '.git'))
  writeFileSync(join(outer, 'secret.png'), PNG)
  try {
    symlinkSync(join(outer, 'secret.png'), join(dir, 'docs', 'linked.png'))
  } catch (error) {
    if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) return t.skip(`this OS refused to create a symlink: ${error.code}`)
    throw error
  }
  assert.match((await online(live().replace('docs/demo.png', 'docs/linked.png'), dir)).join(), /outside the repository/)
})

test('online takes an explicit root for a tree with no .git folder', async () => {
  const root = repoDir()
  const dir = repoDir(join(root, 'sub'))
  writeFileSync(join(root, 'shot.png'), PNG)
  const text = live().replace('docs/demo.png', '../shot.png')
  assert.match((await online(text, dir)).join(), /outside the repository/)
  assert.deepEqual(await online(text, dir, root), [])
})

test('the command line reads --root as the repository root', async () => {
  const root = repoDir()
  const dir = repoDir(join(root, 'sub'))
  writeFileSync(join(root, 'shot.png'), PNG)
  writeFileSync(join(dir, 'README.md'), live().replace('docs/demo.png', '../shot.png'))
  const checker = join(dirname(fileURLToPath(import.meta.url)), 'readme-check.mjs')
  const run = await new Promise(done => execFile(process.execPath, [checker, '--root', root, join(dir, 'README.md'), '--online'], (error, stdout, stderr) => done({ code: error?.code ?? 0, stderr })))
  assert.equal(run.code, 0, run.stderr)
})

test('a four-backtick fence hides the headings and sh blocks it shows as an example', () => {
  const f3 = '`'.repeat(3)
  const f4 = '`'.repeat(4)
  const example = `${f4}md\n## Quick start\n\n${f3}sh\nrm -rf /tmp/example\n${f3}\n${f4}\n`
  const text = `# T\n\n## Quick start\n\n${example}\n${f3}sh\npnpm test\n${f3}\n`
  assert.deepEqual(quickStartCommands(text), ['pnpm test'])
})

test('online reports an anchor on a folder with no README', async () => {
  const dir = repoDir()
  mkdirSync(join(dir, '.git'))
  mkdirSync(join(dir, 'guide'))
  writeFileSync(join(dir, 'guide', 'page.txt'), 'x')
  assert.match((await online(live().replace('(ARCHITECTURE.md)', '(guide/#missing)'), dir)).join(), /broken anchor guide\/#missing: the folder has no README to hold it/)
  assert.deepEqual(await online(live().replace('(ARCHITECTURE.md)', '(guide/)'), dir), [])
})

test('online checks an anchor on a folder against its README, in any case', async () => {
  const dir = repoDir()
  mkdirSync(join(dir, '.git'))
  mkdirSync(join(dir, 'guide'))
  writeFileSync(join(dir, 'guide', 'readme.md'), '# Guide\n\n## Install\n')
  assert.deepEqual(await online(live().replace('(ARCHITECTURE.md)', '(guide/#install)'), dir), [])
  assert.match((await online(live().replace('(ARCHITECTURE.md)', '(guide/#uninstall)'), dir)).join(), /broken anchor guide\/#uninstall/)
})

test('online does not report an anchor on a folder whose README is not Markdown', async () => {
  const dir = repoDir()
  mkdirSync(join(dir, '.git'))
  mkdirSync(join(dir, 'guide'))
  writeFileSync(join(dir, 'guide', 'README.rst'), 'Guide\n=====\n')
  assert.deepEqual(await online(live().replace('(ARCHITECTURE.md)', '(guide/#install)'), dir), [])
})

test('online reports an anchor on a folder that cannot be listed, not thrown', async t => {
  const dir = repoDir()
  mkdirSync(join(dir, '.git'))
  mkdirSync(join(dir, 'guide'))
  writeFileSync(join(dir, 'guide', 'README.md'), '# Guide\n\n## Install\n')
  chmodSync(join(dir, 'guide'), 0o311)
  t.after(() => chmodSync(join(dir, 'guide'), 0o755))
  try { readdirSync(join(dir, 'guide')); return t.skip('this OS or user can still list a folder after chmod 311') } catch {}
  assert.match((await online(live().replace('(ARCHITECTURE.md)', '(guide/#install)'), dir)).join(), /cannot check guide\/#install: the folder cannot be listed/)
})

test('online uses the Markdown README for a folder anchor when another README sits beside it', async () => {
  const dir = repoDir()
  mkdirSync(join(dir, '.git'))
  mkdirSync(join(dir, 'guide'))
  writeFileSync(join(dir, 'guide', 'README.rst'), 'Guide\n=====\n')
  writeFileSync(join(dir, 'guide', 'readme.md'), '# Guide\n\n## Install\n')
  mkdirSync(join(dir, 'guide', 'README.adoc'))
  assert.deepEqual(await online(live().replace('(ARCHITECTURE.md)', '(guide/#install)'), dir), [])
  assert.match((await online(live().replace('(ARCHITECTURE.md)', '(guide/#missing)'), dir)).join(), /broken anchor guide\/#missing/)
})

test('online reports a folder anchor whose README is a dangling symlink, not thrown', async t => {
  const dir = repoDir()
  mkdirSync(join(dir, '.git'))
  mkdirSync(join(dir, 'guide'))
  try { symlinkSync('gone.md', join(dir, 'guide', 'README.md')) } catch (error) {
    if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) return t.skip(`this OS refused to create a symlink: ${error.code}`)
    throw error
  }
  assert.match((await online(live().replace('(ARCHITECTURE.md)', '(guide/#install)'), dir)).join(), /broken anchor guide\/#install: the folder has no README to hold it/)
})

const folderRepo = () => {
  const dir = repoDir()
  mkdirSync(join(dir, '.git'))
  mkdirSync(join(dir, 'guide'))
  return dir
}
const linkTo = target => live().replace('(ARCHITECTURE.md)', `(${target})`)

test('online reports a malformed fragment in a folder link as a broken anchor', async () => {
  const dir = folderRepo()
  writeFileSync(join(dir, 'guide', 'README.md'), '# Guide\n\n## Install\n')
  assert.match((await online(linkTo('guide/#%E0%A4%A'), dir)).join(), /broken anchor guide\/#%E0%A4%A/)
})

test('online passes a folder anchor when any Markdown README in the folder holds it', async () => {
  const dir = folderRepo()
  writeFileSync(join(dir, 'guide', 'README.markdown'), '# Guide\n')
  writeFileSync(join(dir, 'guide', 'README.md'), '# Guide\n\n## Install\n')
  assert.deepEqual(await online(linkTo('guide/#install'), dir), [])
})

test('online reports a folder anchor whose README is a symlink loop, not thrown', async t => {
  const dir = folderRepo()
  try { symlinkSync('README.md', join(dir, 'guide', 'README.md')) } catch (error) {
    if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) return t.skip(`this OS refused to create a symlink: ${error.code}`)
    throw error
  }
  assert.match((await online(linkTo('guide/#install'), dir)).join(), /cannot check guide\/#install/)
})

test('online reports a folder anchor whose README cannot be read, not thrown', async t => {
  const dir = folderRepo()
  writeFileSync(join(dir, 'guide', 'README.md'), '# Guide\n\n## Install\n')
  chmodSync(join(dir, 'guide', 'README.md'), 0o000)
  t.after(() => chmodSync(join(dir, 'guide', 'README.md'), 0o644))
  try { readFileSync(join(dir, 'guide', 'README.md')); return t.skip('this OS or user can still read a file after chmod 000') } catch {}
  assert.match((await online(linkTo('guide/#install'), dir)).join(), /cannot check guide\/#install: EACCES/)
})

test('online reports a folder anchor on a folder that can be listed but not entered, not thrown', async t => {
  const dir = folderRepo()
  writeFileSync(join(dir, 'guide', 'README.md'), '# Guide\n\n## Install\n')
  chmodSync(join(dir, 'guide'), 0o644)
  t.after(() => chmodSync(join(dir, 'guide'), 0o755))
  try { readFileSync(join(dir, 'guide', 'README.md')); return t.skip('this OS or user can still enter a folder after chmod 644') } catch {}
  assert.match((await online(linkTo('guide/#install'), dir)).join(), /cannot check guide\/#install/)
})
