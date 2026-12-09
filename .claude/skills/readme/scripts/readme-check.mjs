#!/usr/bin/env node
// Checks a README against the readme skill's limits.
//
//   node readme-check.mjs README.md                     rules that need no network
//   node readme-check.mjs README.md --online            also every link, image and badge
//   node readme-check.mjs README.md --clone <repo>      also runs the quick start on a fresh clone
//   --root <dir>   the repo root for --online, when the file is not under a .git folder
//
// Exits 1 with one line per problem.

import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import { looksLikeImage } from './image-check.mjs'

const ORDER = ['features', 'quick start', 'examples', 'documentation', 'contributing', 'license']
const FIRST_SCREEN_LINES = 40
const HYPE = /\b(blazing|revolutionary|world-class|seamless(?:ly)?|powerful|robust|cutting-edge|best-in-class|game-changing|effortless(?:ly)?|next-generation|stunning)\b/i
const UNBACKED = /\b(trusted by|used by|loved by|thousands of|millions of|hundreds of)\b/i
const COUNTED = /\b\d[\d,.]*\s*(?:k|m|\+)?\s*(?:%|percent|stars?|users?|downloads?|companies|customers|contributors|teams|developers|installs?|x faster|times faster)/i
const SOURCED = /<!--\s*source:\s*\S+\s*-->/
const BADGE = /img\.shields\.io|badge\.fury\.io|\/badge\.svg|badgen\.net|codecov\.io\/.*\/badge/i
const BROKEN_BADGE = />[^<]*\b(invalid|not found|inaccessible|no status|unknown|error)\b[^<]*</i
const SHELL = /^(sh|bash|shell|console)$/i
const GIT_BASH = 'C:/Program Files/Git/bin/bash.exe'

// A fence closes on a line of at least as many backticks, so a four-backtick fence can hold a three-backtick one.
const withoutCode = text => text.replace(/^(`{3,})(?!`)[\s\S]*?^\1`*[ \t]*$/gm, match => match.replace(/[^\n]/g, ''))
const withoutComments = text => text.replace(/<!--[\s\S]*?-->/g, '')
const strip = text => text.replace(/<(?!https?:\/\/)[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const URL_ONLY = /^<?https?:\/\/\S+>?$/
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
// Covers numeric references and the five named ones a URL can carry, not the full HTML table.
const unescapeEntities = text => text.replace(/&(?:#(\d+)|#x([\da-f]+)|(amp|lt|gt|quot|apos));/gi,
  (match, dec, hex, name) => {
    if (name) return ENTITIES[name.toLowerCase()]
    const code = dec ? Number(dec) : parseInt(hex, 16)
    return code <= 0x10ffff ? String.fromCodePoint(code) : match
  })
const decode = text => {
  try { return decodeURIComponent(text) } catch { return text }
}

export function sections(text) {
  const lines = withoutCode(text).split('\n')
  const raw = text.split('\n')
  const found = []
  lines.forEach((line, index) => {
    const heading = /^## +(.+?)\s*$/.exec(line)
    if (heading) found.push({ name: heading[1].toLowerCase(), start: index + 1 })
  })
  return found.map((section, i) => {
    const end = found[i + 1] ? found[i + 1].start - 1 : raw.length
    return { ...section, body: raw.slice(section.start, end).join('\n') }
  })
}

function referenceTargets(text) {
  const plain = withoutComments(withoutCode(text))
  return new Map([...plain.matchAll(/^ {0,3}\[([^\]]+)\]:\s*<?([^\s>]+)/gm)].map(m => [m[1].toLowerCase(), m[2]]))
}

// The URLs in text. definedIn supplies reference definitions when text is only part of a file.
export function urls(text, definedIn = text) {
  const plain = withoutComments(withoutCode(text))
  const targets = referenceTargets(definedIn)
  const imageRefs = [...plain.matchAll(/!\[([^\]]*)\](?:\[([^\]]*)\])?(?!\()/g)].map(m => (m[2] || m[1]).toLowerCase())
  const images = [
    ...[...plain.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)].map(m => m[1]),
    // An HTML attribute, like an autolink, can carry a character reference such as &amp;.
    ...[...plain.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map(m => unescapeEntities(m[1])),
    ...imageRefs.flatMap(ref => (targets.has(ref) ? [targets.get(ref)] : [])),
  ]
  const linkRefs = [...plain.matchAll(/(?<!!)\[([^\]]+)\](?:\[([^\]]*)\]|(?![(:\[]))/g)].map(m => (m[2] || m[1]).toLowerCase())
  const links = [
    ...[...plain.matchAll(/\]\(\s*<?([^)\s>]+)/g)].map(m => m[1]),
    ...[...plain.matchAll(/\bhref="([^"]+)"/g), ...plain.matchAll(/<(https?:\/\/[^\s>]+)>/g)].map(m => unescapeEntities(m[1])),
    ...linkRefs.flatMap(ref => (targets.has(ref) ? [targets.get(ref)] : [])),
    ...[...referenceTargets(text).values()].filter(url => !images.includes(url)),
    ...[...withoutCode(text).matchAll(/<!--\s*source:\s*(\S+)\s*-->/g)].map(m => m[1]),
  ]
  return { links, images }
}

// Splits a script into its lines, marking those inside a heredoc, which are data and not commands.
function scriptLines(script) {
  let heredoc = null
  return script.split('\n').map(line => {
    if (heredoc) {
      const text = heredoc.stripTabs ? line.replace(/^\t+/, '') : line
      if (text === heredoc.tag) heredoc = null
      return { line, data: true }
    }
    const command = line.replace(/^\$ +/, '')
    const opener = command.trim().startsWith('#') ? null : /(?<!<)<<(-?)\s*(['"]?)([\w.-]+)\2/.exec(command)
    if (opener) heredoc = { stripTabs: opener[1] === '-', tag: opener[3] }
    return { line: command, data: false }
  })
}

// The quick start exactly as a reader would paste it, with only the $ prompts removed.
export function quickStartScript(text) {
  const section = sections(text).find(s => s.name === 'quick start')
  if (!section) return ''
  return [...section.body.matchAll(/^(`{3,})(?!`)(\w*)[^\n]*\n([\s\S]*?)^\1`*[ \t]*$/gm)]
    .filter(block => SHELL.test(block[2]))
    .map(block => scriptLines(block[3]).map(entry => entry.line).join('\n'))
    .join('')
}

// One entry per command: a heredoc's body and a line continuation belong to the command that opened them.
export function quickStartCommands(text) {
  const commands = []
  let continued = false
  for (const { line, data } of scriptLines(quickStartScript(text))) {
    const bare = line.trim()
    if (data || !bare || bare.startsWith('#')) continue
    if (!continued) commands.push(bare)
    continued = bare.endsWith('\\')
  }
  return commands
}

export function lint(text, dir) {
  const problems = []
  const plain = withoutComments(withoutCode(text))

  // A ${{ expr }} is a GitHub Actions expression, not a field.
  if (/(?<!\$)\{\{/.test(text)) problems.push('an unfilled {{field}} remains')
  const titleAt = plain.split('\n').findIndex(line => /^#\s+\S/.test(line) || /<h1\b/.test(line))
  if (titleAt < 0) problems.push('no project name as an h1')
  const firstSection = plain.search(/^## /m)
  const top = plain.slice(0, firstSection < 0 ? plain.length : firstSection)
  const screen = top.split('\n').slice(0, FIRST_SCREEN_LINES).join('\n')

  const topLines = top.split('\n').slice(titleAt + 1)
    .filter(line => !/<img\b|!\[|<a\b|<h3|<\/?(div|p|br|h3)\b[^>]*>\s*$|<span/.test(line) || /<(strong|p)\b[^>]*>[^<]+/.test(line))
    .map(strip).filter(line => line && !URL_ONLY.test(line))
  if (topLines.length === 0) problems.push('no one-line description under the name')
  for (const line of topLines.slice(0, 2)) {
    if (line.split(' ').length > 10) problems.push(`the line "${line.slice(0, 40)}" is over 10 words`)
  }

  const shown = urls(screen, text).images
  const badges = urls(top, text).images.filter(src => BADGE.test(src))
  if (badges.length < 3 || badges.length > 5) problems.push(`${badges.length} badges, the limit is 3 to 5`)
  const firstSectionRaw = text.search(/^## /m)
  const rawTop = text.slice(0, firstSectionRaw < 0 ? text.length : firstSectionRaw)
  const hasFence = /^```/m.test(rawTop.split('\n').slice(0, FIRST_SCREEN_LINES).join('\n'))
  if (!shown.some(src => !BADGE.test(src)) && !hasFence) {
    problems.push(`no visual in the first ${FIRST_SCREEN_LINES} lines`)
  }

  const found = sections(text)
  const names = found.map(s => s.name)
  for (const name of ORDER) {
    const section = found.find(s => s.name === name)
    if (!section) problems.push(`no "${name}" section`)
    else if (!strip(section.body)) problems.push(`the "${name}" section is empty`)
  }
  const present = names.filter(name => ORDER.includes(name))
  if (present.join() !== ORDER.filter(name => present.includes(name)).join()) {
    problems.push('sections are out of order')
  }

  const features = found.find(s => s.name === 'features')
  if (features) {
    const bullets = features.body.split('\n').filter(line => /^[-*] /.test(line))
    if (bullets.length < 4 || bullets.length > 7) problems.push(`${bullets.length} features, the limit is 4 to 7`)
  }
  const steps = quickStartCommands(text)
  if (found.some(s => s.name === 'quick start') && (steps.length < 1 || steps.length > 5)) {
    problems.push(`${steps.length} quick start commands, the limit is 1 to 5`)
  }
  const examples = found.find(s => s.name === 'examples')
  if (examples) {
    const count = (examples.body.match(/^### /gm) ?? []).length
    if (count < 2 || count > 3) problems.push(`${count} examples, the limit is 2 or 3`)
  }
  const docs = found.find(s => s.name === 'documentation')
  if (docs && urls(docs.body, text).links.length === 0) problems.push('the documentation section has no link')
  const architecture = found.find(s => s.name === 'architecture')
  if (architecture && strip(architecture.body).split(' ').length > 25) {
    problems.push('architecture belongs in ARCHITECTURE.md, with one link here')
  }
  if (dir && !['LICENSE', 'LICENSE.md', 'LICENSE.txt'].some(name => existsSync(join(dir, name)))) {
    problems.push('no LICENSE file')
  }

  const prose = withoutCode(text).split('\n')
  prose.forEach((line, index) => {
    const at = `line ${index + 1}`
    const bare = withoutComments(line)
    if (/^\s*[-*] +\p{Extended_Pictographic}/u.test(bare)) problems.push(`${at}: emoji bullet`)
    if (bare.includes('\u2014')) problems.push(`${at}: em dash`)
    const words = bare.replace(/`[^`]*`/g, '').replace(/<[^>]+>/g, '').replace(/\]\([^)]*\)/g, ']').replace(/&[a-z#0-9]+;/gi, '')
    if (words.includes(';')) problems.push(`${at}: semicolon in prose`)
    const visible = words.replace(/[*_~[\]]/g, '')
    const hype = HYPE.exec(visible)
    if (hype) problems.push(`${at}: marketing word "${hype[0]}"`)
    if (/README Generator/i.test(visible)) problems.push(`${at}: names the README Generator`)
    const claim = UNBACKED.exec(visible) ?? COUNTED.exec(visible)
    if (claim && !SOURCED.test(line)) problems.push(`${at}: "${claim[0]}" has no <!-- source: url -->`)
  })
  return problems
}

const anchor = heading => heading.toLowerCase().trim().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-')

// npmjs.com answers scripts with 403, so a package page is read from the registry.
const probeUrl = url => url.replace(/^https:\/\/(www\.)?npmjs\.(com|org)\/package\//, 'https://registry.npmjs.org/')

// GitHub shows a folder's README, so an anchor on a folder lands in it. The anchor passes
// when any Markdown README in the folder holds it, so the answer does not depend on which
// README the OS lists first. A README in another format, such as README.rst, holds the
// anchor but is not parsed. A failure to read the folder or a README is reported, never
// thrown, so one bad folder cannot stop the run.
function folderAnchor(folder, anchor, url) {
  let names
  try { names = readdirSync(folder) } catch { return `cannot check ${url}: the folder cannot be listed` }
  try {
    const readmes = names.filter(name => /^readme(\.\w+)?$/i.test(name) && statSync(join(folder, name), { throwIfNoEntry: false })?.isFile())
    if (!readmes.length) return `broken anchor ${url}: the folder has no README to hold it`
    const markdown = readmes.filter(name => /\.(md|markdown|mdown|mkdn)$/i.test(name))
    if (!markdown.length) return null
    const holds = name => anchors(readFileSync(join(folder, name), 'utf8').replace(/\r\n/g, '\n')).has(anchor)
    return markdown.some(holds) ? null : `broken anchor ${url}`
  } catch (error) {
    return `cannot check ${url}: ${error.code ?? error.message}`
  }
}

// GitHub's anchor for each heading, with its -1 suffix for repeats, plus any explicit id or name.
function anchors(text) {
  const seen = new Map()
  const found = new Set()
  for (const line of withoutCode(text).split('\n')) {
    const heading = /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(line)
    if (heading) {
      const base = anchor(heading[1])
      const count = seen.get(base) ?? 0
      seen.set(base, count + 1)
      found.add(count ? `${base}-${count}` : base)
    }
    for (const match of line.matchAll(/\b(?:id|name)="([^"]+)"/g)) found.add(match[1])
  }
  return found
}

async function reach(url, isImage) {
  try {
    const response = await fetch(probeUrl(url), {
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
      headers: { 'user-agent': 'readme-check' },
    })
    if (response.status >= 400) return `HTTP ${response.status}`
    if (!isImage) return null
    const type = response.headers.get('content-type') ?? ''
    if (!type.startsWith('image/')) return `not an image, ${type || 'no content type'}`
    const bytes = Buffer.from(await response.arrayBuffer())
    if (!looksLikeImage(bytes)) return 'not a valid image'
    if (BADGE.test(url) && BROKEN_BADGE.test(bytes.toString('utf8'))) return 'the badge reports an error'
    return null
  } catch (error) {
    return error.cause?.code ?? error.name
  }
}

// The nearest folder at or above dir that holds .git, or dir itself when none does.
function repoRoot(dir) {
  for (let at = resolve(dir); ; at = dirname(at)) {
    if (existsSync(join(at, '.git'))) return at
    if (dirname(at) === at) return resolve(dir)
  }
}

// The root comes from the caller when the tree has no .git folder, such as an archive export.
export async function online(text, dir, root = repoRoot(dir)) {
  const problems = []
  const { links, images } = urls(text)
  const headings = anchors(text)
  // A symlink can point outside the repository, so an existing path is compared by its real path.
  const realRoot = existsSync(root) ? realpathSync(root) : root
  const outside = path => {
    const fromRoot = existsSync(path) ? relative(realRoot, realpathSync(path)) : relative(root, path)
    return fromRoot === '..' || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)
  }
  for (const url of new Set([...links, ...images])) {
    if (url.startsWith('#')) {
      if (!headings.has(decode(url.slice(1)))) problems.push(`broken anchor ${url}`)
    } else if (/^https?:/i.test(url)) {
      const failure = await reach(url, images.includes(url))
      if (failure) problems.push(`${url}: ${failure}`)
    } else if (!/^(mailto:|tel:)/i.test(url)) {
      const [target, fragment] = url.split('#')
      // GitHub resolves a link that starts with / from the repository root, not the README's folder.
      const local = decode(target.split('?')[0])
      const path = local.startsWith('/') ? join(root, local) : join(dir, local)
      if (outside(path)) problems.push(`${url}: outside the repository`)
      else if (!existsSync(path)) problems.push(`missing file ${url}`)
      else if (images.includes(url) && !looksLikeImage(readFileSync(path))) problems.push(`${url}: not a valid image`)
      else if (fragment && /\.(md|markdown)$/i.test(path) && !anchors(readFileSync(path, 'utf8').replace(/\r\n/g, '\n')).has(decode(fragment))) {
        problems.push(`broken anchor ${url}`)
      } else if (fragment && statSync(path).isDirectory()) {
        const problem = folderAnchor(path, decode(fragment), url)
        if (problem) problems.push(problem)
      }
    }
  }
  return problems
}

// Stops at the first failure, as set -e does, with one exception. A pipeline passes when its
// last stage succeeds and each earlier stage either succeeds or dies of SIGPIPE (141), which
// is how a producer such as yes ends once head has read enough.
const STOP_ON_FAILURE = [
  '__readme_check_err() {',
  '  local code=0 s last=${!#}',
  '  for s in "$@"; do',
  '    if [ "$s" != 0 ] && [ "$s" != 141 ]; then code=$s; fi',
  '  done',
  '  if [ "$last" != 0 ]; then code=$last; fi',
  '  if [ "$code" != 0 ]; then exit "$code"; fi',
  '}',
  '__readme_check_end() {',
  '  local code=$1',
  '  shift',
  '  if [ "$code" = 141 ]; then __readme_check_err "$@"; exit 0; fi',
  '  exit "$code"',
  '}',
  'trap \'__readme_check_err "${PIPESTATUS[@]}"\' ERR',
  'set -Eo pipefail',
  '',
].join('\n')

const unquote = word => word.replace(/^(['"])(.*)\1$/, '$2')
const folder = path => unquote(path).replace(/^\.\//, '').replace(/\/+$/, '')
// git clone options that take the next word as their value.
const CLONE_VALUE = /^(-b|--branch|--depth|-o|--origin|-c|--config|--reference|--reference-if-able|-j|--jobs|-u|--upload-pack|--template|--separate-git-dir|--shallow-since|--shallow-exclude)$/

// One spelling for every way to name a repository: host/owner/repo for https, ssh and
// git@host:owner/repo, or the absolute path for a local repo, lowercased, with no .git or trailing slash.
export function repoId(url) {
  const raw = unquote(url.trim())
  let id
  const scp = /^(?:[^@/\s]+@)?([^:/\s]+):(?!\/\/)(.+)$/.exec(raw)
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(raw)) {
    let parsed
    try { parsed = new URL(raw) } catch { return null }
    id = parsed.protocol === 'file:' ? resolve(fileURLToPath(parsed)) : `${parsed.hostname}${decode(parsed.pathname)}`
  } else if (scp && !/^[a-z]$/i.test(scp[1])) {
    id = `${scp[1]}/${scp[2]}`
  } else {
    id = resolve(raw)
  }
  return id.replace(/\\/g, '/').replace(/\/+$/, '').replace(/\.git$/, '').replace(/\/+$/, '').toLowerCase()
}

// Every id the repository under test goes by: the --clone source and, for a local checkout, its remotes.
export function repoIdentities(source) {
  const ids = new Set()
  const add = url => { const id = repoId(url); if (id) ids.add(id) }
  add(source)
  let local = source
  if (/^file:\/\//i.test(source)) {
    try { local = fileURLToPath(source) } catch { local = null }
  }
  if (local && existsSync(local)) {
    try {
      const remotes = execFileSync('git', ['-C', local, 'remote', '-v'], { stdio: 'pipe', encoding: 'utf8' })
      for (const line of remotes.split('\n')) if (line.trim()) add(line.split(/\s+/)[1])
    } catch {}
  }
  return ids
}

// The URL and folder of a top-level `git clone` step, or null when the step is something else.
function cloneStep(step) {
  const words = step.trim().split(/\s+/)
  if (words[0] !== 'git' || words[1] !== 'clone') return null
  const args = []
  for (let i = 2; i < words.length; i++) {
    if (CLONE_VALUE.test(words[i])) i++
    else if (!words[i].startsWith('-')) args.push(unquote(words[i]))
  }
  if (!args.length) return null
  return { url: args[0], folder: folder(args[1] ?? args[0].replace(/[\\/]+$/, '').split(/[\\/:]/).at(-1).replace(/\.git$/, '')) }
}

// A quick start that clones the repo and enters it would test a second checkout of the
// remote default branch, not the one passed to --clone. Each `git clone` of the repository under
// test (ids from repoIdentities) that a later
// `cd` enters becomes a no-op. A `cd` into the folder becomes a no-op too, and a `cd` into a
// path below it enters that path in the checkout under test, so the rest runs there.
// A clone of any other repository, or one whose URL names no known id, runs as written.
export function reuseCheckout(script, ids = new Set()) {
  const ours = step => {
    const clone = cloneStep(step)
    return clone && ids.has(repoId(clone.url)) ? clone.folder : null
  }
  // The cloned folder a cd target is in, and the path below it, or null.
  const within = (target, folders) => {
    const path = folder(target)
    const top = [...folders].find(name => path === name || path.startsWith(`${name}/`))
    return top === undefined ? null : { top, rest: path.slice(top.length + 1) }
  }
  const lines = scriptLines(script)
  const steps = lines.map(({ line, data }) => (data ? [] : line.split('&&')))
  const cloned = new Set()
  const entered = new Set()
  for (const parts of steps) {
    for (const part of parts) {
      const made = ours(part)
      if (made) cloned.add(made)
      const cd = /^\s*cd\s+(\S+)\s*$/.exec(part)
      const inside = cd && within(cd[1], cloned)
      if (inside) entered.add(inside.top)
    }
  }
  if (!entered.size) return script
  return lines.map(({ line, data }, index) => {
    if (data) return line
    return steps[index].map(part => {
      const cd = /^(\s*)cd\s+(\S+)(\s*)$/.exec(part)
      const inside = cd && within(cd[2], entered)
      if (inside?.rest) return `${cd[1]}cd ${inside.rest}${cd[3]}`
      if (inside || entered.has(ours(part))) return `${/^\s*/.exec(part)[0]}true${/\s*$/.exec(part)[0]}`
      return part
    }).join('&&')
  }).join('\n')
}

export function runQuickStart(text, source, timeoutMs = 300000) {
  const dir = mkdtempSync(join(tmpdir(), 'readme-clone-'))
  try {
    execFileSync('git', ['clone', '--quiet', '--depth', '1', source, dir], { stdio: 'pipe' })
    // The last line keeps its own status, as the script's exit code, unless it is a forgiven SIGPIPE pipeline.
    const script = `${STOP_ON_FAILURE}${reuseCheckout(quickStartScript(text), repoIdentities(source))}\n__readme_check_end "$?" "\${PIPESTATUS[@]}"\n`
    const shell = existsSync(GIT_BASH) ? GIT_BASH : 'bash'
    const run = spawnSync(shell, ['-c', script], { cwd: dir, stdio: 'pipe', timeout: timeoutMs, encoding: 'utf8' })
    if (run.status === 0) return []
    return [`quick start failed on a fresh clone, exit ${run.status}: ${(run.stderr || run.stdout || '').trim().split('\n').at(-1)}`]
  } catch (error) {
    return [`could not clone ${source}: ${error.message.split('\n')[0]}`]
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

async function main() {
  const args = process.argv.slice(2)
  const valueOf = flag => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined)
  const values = new Set([valueOf('--clone'), valueOf('--root')])
  const file = args.find(arg => !arg.startsWith('--') && !values.has(arg))
  if (!file || (args.includes('--clone') && !valueOf('--clone')) || (args.includes('--root') && !valueOf('--root'))) {
    console.error('usage: readme-check.mjs README.md [--online] [--clone <repo>] [--root <dir>]')
    process.exit(2)
  }
  const path = resolve(file)
  const text = readFileSync(path, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const dir = dirname(path)
  const problems = lint(text, dir)
  if (args.includes('--online')) problems.push(...await online(text, dir, valueOf('--root') ? resolve(valueOf('--root')) : undefined))
  if (args.includes('--clone') && problems.length === 0) {
    problems.push(...runQuickStart(text, args[args.indexOf('--clone') + 1]))
  }
  if (problems.length > 0) {
    console.error(problems.join('\n'))
    process.exit(1)
  }
  console.log(`ok: ${file}, ${quickStartCommands(text).length} quick start commands`)
}

// Real paths on both sides, so a checker reached through a symlinked skill folder still runs.
const invoked = process.argv[1] && existsSync(process.argv[1]) ? realpathSync(process.argv[1]) : null
// import.meta.main (Node 22.18 or later on the 22 line, or 24.2 or later) also covers an entry path a loader maps here.
// Without it, the realpath check covers a direct `node <file>` run and a symlink, but not a loader-mapped entry.
if (import.meta.main ?? invoked === realpathSync(fileURLToPath(import.meta.url))) await main()
