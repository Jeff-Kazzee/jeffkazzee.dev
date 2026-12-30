/**
 * The answers behind every machine interface.
 *
 * MCP tool calls, A2A messages, and the in-page WebMCP tools all resolve
 * through this file, so an agent gets the same answer whichever door it came
 * through. Callers pass an origin and may supply a same-build asset reader
 * instead of fetching the site's documents over HTTP.
 */

import { SITE, availability } from '../data/agent-surface.mjs';
import { HARNESS_PATH } from './guide-policy.mjs';

/** Cache the content index for the life of the isolate. */
let contentCache = null;

async function loadContent(origin, read) {
  if (!read && contentCache) return contentCache;

  const response = await (read ?? fetch)(new URL('/api/content.json', origin));
  if (!response.ok) throw new Error(`content index unavailable (${response.status})`);

  const content = await response.json();
  if (!read) contentCache = content;
  return content;
}

/** Site path to the path of its Markdown twin. */
export function twinPath(pathname) {
  if (pathname === '/' || pathname === '') return '/index.md';
  return `${pathname.replace(/\/+$/, '')}.md`;
}

/**
 * Absolute URL of a path's Markdown twin, or null when the path would leave
 * this site.
 *
 * `new URL('//other.host/x.md', origin)` resolves to other.host, and the URL
 * parser also strips tabs and newlines and reads `\` as `/`. So a caller-supplied
 * path is only trusted after the resolved URL is checked against the origin.
 */
export function twinUrl(pathname, origin) {
  const path = String(pathname ?? '');
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return null;

  const expected = new URL(origin).origin;
  const url = new URL(twinPath(path), expected);
  return url.origin === expected ? url : null;
}

const bullet = (lines) => lines.filter(Boolean).join('\n');

/* ---------- tools ---------- */

async function listProjects({ tag, status } = {}, origin, read) {
  const { projects } = await loadContent(origin, read);
  return renderProjects(projects, { tag, status });
}

function renderProjects(projects, { tag, status } = {}) {
  const matching = projects.filter(
    (project) =>
      !project.archived &&
      (!tag || project.tags.includes(tag)) &&
      (!status || project.status === status),
  );

  if (matching.length === 0) return 'No projects match that filter.';

  return matching
    .map((project) => {
      const links = [project.repoUrl, project.liveUrl, project.releaseUrl].filter(Boolean).join(' ');
      return bullet([
        `## ${project.title} (${project.status})`,
        project.description,
        project.stack.length ? `Stack: ${project.stack.join(', ')}` : '',
        `Page: ${project.url}`,
        links ? `Links: ${links}` : '',
      ]);
    })
    .join('\n\n');
}

async function listWriting(_args, origin, read) {
  return renderWriting(await loadContent(origin, read));
}

function renderWriting({ posts, guides = [] }) {

  return [...posts, ...guides]
    .sort((a, b) => b.pubDate.localeCompare(a.pubDate) || a.title.localeCompare(b.title))
    .map((post) => `- ${post.pubDate} ${post.title}${post.kindLabel ? ` (${post.kindLabel})` : ''}\n  ${post.description}\n  ${post.url}`)
    .join('\n');
}

async function readPage({ path }, origin, read) {
  const requested = String(path ?? '/');
  const twin = twinUrl(requested, origin);
  if (!twin) return 'Path must be a page on this site, for example /projects/.';

  const response = await (read ?? fetch)(twin);
  if (!response.ok) return `No page at ${requested} (${response.status}).`;

  return response.text();
}

function contactDetails() {
  return bullet([
    'Open to:',
    ...availability.openTo.map((item) => `- ${item}`),
    '',
    'Contact:',
    ...availability.contact.map((item) => `- ${item.label}: ${item.href}`),
  ]);
}

/** @type {Record<string, (args: object, origin: string, read?: (url: URL) => Promise<Response>) => string | Promise<string>>} */
const handlers = {
  list_projects: listProjects,
  list_writing: listWriting,
  read_page: readPage,
  contact_details: contactDetails,
};

/** Run a tool and return its text. Throws only on a genuine failure. */
export async function runTool(name, args, origin, read) {
  if (!Object.hasOwn(handlers, name)) throw new Error(`Unknown tool: ${name}`);
  return handlers[name](args ?? {}, origin, read);
}

/**
 * Route a free-text question to the closest tool. Used by the A2A endpoint,
 * which receives sentences rather than tool calls.
 */
export async function answerQuestion(question, origin, read) {
  const text = String(question ?? '').toLowerCase();
  const asks = (...terms) => terms.some((term) => text.includes(term));

  if (asks('contact', 'hire', 'hiring', 'available', 'availability', 'reach', 'email', 'rate')) {
    return contactDetails();
  }

  const content = await loadContent(origin, read);
  const { guides = [] } = content;
  const guideQuestion = asks('deepseek harness', 'deepseek-harness', 'advisor models', 'advisor-models', 'browser verification', 'browser-verification', 'team worktree', 'team-worktree', 'plugin lab', 'plugin-lab') || /\bdsh\b/.test(text) ||
    guides.some((guide) => text.includes(guide.title.toLowerCase()) || text.includes(guide.slug.toLowerCase()));
  if (guideQuestion) {
    return bullet([
      'DeepSeek Harness guides: ' + new URL(HARNESS_PATH, SITE).href,
      ...guides.map((guide) => `- ${guide.title} (${guide.kindLabel}): ${guide.description}\n  ${guide.url}`),
      guides.length ? '' : 'No guides are published here yet.',
    ]);
  }

  if (asks('write', 'writing', 'blog', 'essay', 'post', 'article')) {
    return renderWriting(content);
  }

  const portfolio = bullet([
    renderProjects(content.projects),
    'Earlier work:',
    ...content.projects.filter((project) => project.archived).map((project) => `- ${project.title}: ${project.url}`),
  ]);

  if (asks('project', 'shipped', 'built', 'repo', 'portfolio', 'game', 'arcade', 'open source')) {
    return portfolio;
  }

  return bullet([
    'I answer questions about the projects, the writing, and availability.',
    '',
    portfolio,
    '',
    'Full index: https://jeffkazzee.dev/llms-full.txt',
  ]);
}
