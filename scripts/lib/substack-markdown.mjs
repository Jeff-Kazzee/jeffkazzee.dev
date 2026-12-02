/**
 * Turns one Substack post's HTML into Markdown for a blog draft.
 *
 * No HTML library: Substack writes a small, regular set of tags, and this site
 * adds no dependency for a step a person reviews anyway. A tag this file does
 * not know becomes a visible note in the draft, so nothing goes missing
 * quietly.
 */

import { decodeEntities } from '../../src/lib/substack-feed.mjs';

const VOID = new Set(['br', 'hr', 'img', 'source', 'input', 'line', 'path', 'polyline']);
const TOKEN = /<!--[\s\S]*?-->|<\/([a-z][a-z0-9]*)\s*>|<([a-z][a-z0-9]*)((?:\s+[^\s=>/]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/gi;
const ATTRIBUTE = /([^\s=]+)=(?:"([^"]*)"|'([^']*)'|(\S+))/g;

const INLINE = new Set(['a', 'b', 'br', 'code', 'em', 'i', 'img', 'picture', 'span', 'strong']);
const IGNORED = new Set(['button', 'source', 'svg']);
/** Wrappers Substack puts around a figure's image: walked, never noted. */
const FIGURE_PARTS = new Set(['a', 'div', 'picture', 'span']);
/** Inline tags that only style text. Their text is kept and the styling dropped. */
const TEXT_ONLY = new Set(['abbr', 'cite', 'del', 'ins', 'mark', 's', 'small', 'span', 'sub', 'sup', 'time', 'u']);
/** Site CSP allows images from this origin only, and localize-remote-images copies only this host. */
const IMAGE_HOST = 'https://substackcdn.com/';

const HARD_BREAK = '  \n';

function attributesOf(text) {
  const attributes = {};
  for (const [, name, double, single, bare] of text.matchAll(ATTRIBUTE)) {
    attributes[name.toLowerCase()] = decodeEntities(double ?? single ?? bare);
  }
  return attributes;
}

function parse(html) {
  const root = { tag: 'root', attributes: {}, children: [] };
  const open = [root];
  const addText = (text) => {
    if (text) open.at(-1).children.push(decodeEntities(text));
  };

  let position = 0;
  for (const match of html.matchAll(TOKEN)) {
    addText(html.slice(position, match.index));
    position = match.index + match[0].length;
    const [, closing, opening, attributes, selfClosing] = match;
    if (opening) {
      const tag = opening.toLowerCase();
      const node = { tag, attributes: attributesOf(attributes), children: [] };
      open.at(-1).children.push(node);
      if (!selfClosing && !VOID.has(tag)) open.push(node);
    } else if (closing) {
      const at = open.findLastIndex((node) => node.tag === closing.toLowerCase());
      if (at > 0) open.length = at;
    }
  }
  addText(html.slice(position));
  return root;
}

const isText = (node) => typeof node === 'string';
const plainText = (node) => (isText(node) ? node : node.children.map(plainText).join(''));
const hasClass = (node, name) => (node.attributes.class ?? '').split(/\s+/).includes(name);

function find(node, tag) {
  if (isText(node)) return null;
  if (node.tag === tag) return node;
  for (const child of node.children) {
    const found = find(child, tag);
    if (found) return found;
  }
  return null;
}

/** A bare URL, as the site's Markdown auto-links it (GFM autolink literals). */
const BARE_URL = /\b(?:https?:\/\/|www\.)[^\s<]+/gi;

function escapePlain(text) {
  return text.replace(/[\\`*_[\]<~|]/g, '\\$&').replace(/&(?=#?\w+;)/g, '\\&');
}

/**
 * Splits a bare URL from the punctuation after it that GFM leaves out of the
 * link: trailing ?!.,:*_~'" and a ) with no ( to match.
 */
function urlAndTail(run) {
  let url = run;
  for (;;) {
    const trimmed = url.replace(/[?!.,:*_~'"]+$/, '');
    const open = (trimmed.match(/\(/g) ?? []).length;
    const close = (trimmed.match(/\)/g) ?? []).length;
    const next = trimmed.endsWith(')') && close > open ? trimmed.slice(0, -1) : trimmed;
    if (next === url) return [url, run.slice(url.length)];
    url = next;
  }
}

function escapeText(text, { linkUrls = true } = {}) {
  text = text.replace(/\s+/g, ' ');
  // Inside a link the site never auto-links, and a link can't hold another one.
  if (!linkUrls) return escapePlain(text).replace(/!$/, '\\!');
  // The site auto-links a bare URL, and an escape inside one becomes part of
  // the link, as %5C. So each is written as the link it would become, with the
  // URL literal in <...> and its text escaped like any other.
  let out = '';
  let last = 0;
  for (const match of text.matchAll(BARE_URL)) {
    const [url, tail] = urlAndTail(match[0]);
    const href = /^www\./i.test(url) ? `http://${url}` : url;
    out += escapePlain(text.slice(last, match.index)) + `[${escapePlain(url)}](<${href}>)` + escapePlain(tail);
    last = match.index + match[0].length;
  }
  out += escapePlain(text.slice(last));
  // A ! that ends a run of text can meet a link's [ and make an image: "this![link](url)".
  return out.replace(/!$/, '\\!');
}

/** A paragraph that happens to start like a heading, quote or list must stay a paragraph. */
/** Characters that make Markdown syntax at the start of a line: headings, quotes, lists, rules, heading underlines. */
const LINE_START = /[-+=#>]/;
/** A line of only marker characters, such as --- or ===. Escaping the first one is not enough: \--- still renders as a dash. */
const MARKERS_ONLY = /^[\s\\*_~`+=#>-]+$/;

function escapeLineStarts(text) {
  return text
    .split('\n')
    .map((line) => {
      if (MARKERS_ONLY.test(line) && LINE_START.test(line)) return line.replace(/(?<!\\)[-+=#>]/g, '\\$&');
      return line.replace(/^(\s*)([-+=#>])/, '$1\\$2').replace(/^(\s*\d+)([.)])/, '$1\\$2');
    })
    .join('\n');
}

const encodeUrl = (url) => url.replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');

/**
 * Bold or italic. ** and * only open or close beside a word when the text
 * inside starts and ends with a letter or digit, so text that starts or ends
 * with punctuation, like **~$5**, gets HTML tags, which always work.
 */
function wrap(marker, text) {
  const [, before, core, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  if (!core) return text;
  const tag = marker === '**' ? 'strong' : 'em';
  const edge = /^[\p{P}\p{S}]|[\p{P}\p{S}]$/u;
  return edge.test(core) ? `${before}<${tag}>${core}</${tag}>${after}` : `${before}${marker}${core}${marker}${after}`;
}

function codeSpan(text) {
  // A code span renders a line break as a space anyway. Making it one here
  // means a line in a paragraph never starts inside code, so line-start
  // escaping can't put a backslash into a code sample.
  text = text.replace(/\r?\n/g, ' ');
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = '`'.repeat(longest + 1);
  return longest ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`;
}

/** Collapses runs of line breaks: Substack uses them as paragraph spacing. */
function tidy(text) {
  return text
    .replace(/(?: {2}\n\s*){2,}/g, '\n\n')
    .replace(/^(?: {2}\n\s*)+|(?: {2}\n\s*)+$/g, '')
    .trim();
}

/**
 * @param {string} html one post's body
 * @param {{ imagePath?: (url: string) => string | undefined }} [options] where a copied image lives
 * @returns {{ markdown: string, notes: string[], images: string[] }} images: every substackcdn.com URL used
 */
export function htmlToMarkdown(html, { imagePath = () => undefined } = {}) {
  const notes = [];
  const images = [];
  let linkDepth = 0;

  const unsupported = (name) => {
    notes.push(name);
    return `**Not mirrored:** ${escapeText(name)}. Check the Substack post before publishing.`;
  };

  const image = (node) => {
    const source = node.attributes.src ?? '';
    if (!source.startsWith(IMAGE_HOST)) return unsupported(`an image from ${source || 'an unknown host'}`);
    // Brackets would end the alt early; a backslash would escape the closing one.
    const alt = (node.attributes.alt ?? '').replace(/[[\]\s]+/g, ' ').trim().replaceAll('\\', '\\\\');
    if (!images.includes(source)) images.push(source);
    return `![${alt}](${imagePath(source) ?? encodeUrl(source)})`;
  };

  function inline(node) {
    if (isText(node)) return escapeText(node, { linkUrls: linkDepth === 0 });
    const inner = () => node.children.map(inline).join('');
    switch (node.tag) {
      case 'strong':
      case 'b':
        return wrap('**', inner());
      case 'em':
      case 'i':
        return wrap('*', inner());
      case 'code':
        return codeSpan(plainText(node));
      case 'br':
        return HARD_BREAK;
      case 'img':
        return image(node);
      case 'picture':
        // Its <source> children are ignored; its <img> is the image.
        return inner();
      case 'a': {
        const href = node.attributes.href ?? '';
        if (!/^(https?:|mailto:)/i.test(href)) return inner();
        linkDepth += 1;
        const text = inner();
        linkDepth -= 1;
        // Empty text makes no link; converted again outside one, its URLs still link.
        return text.trim() ? `[${text}](${encodeUrl(href)})` : inner();
      }
      default:
        if (IGNORED.has(node.tag)) return '';
        if (TEXT_ONLY.has(node.tag)) return inner();
        // An embed inside a paragraph: flag it and keep any text it held.
        return `${unsupported(`a <${node.tag}> element`)} ${inner()}`.trimEnd();
    }
  }

  const inlineOf = (nodes) => tidy(nodes.map(inline).join(''));
  const paragraph = (nodes) => escapeLineStarts(inlineOf(nodes));

  function figure(node) {
    const picture = find(node, 'img');
    const caption = find(node, 'figcaption');
    const text = caption ? inlineOf(caption.children) : '';
    // Only the first image and the caption are carried. Anything else in the
    // figure, such as a video beside a poster image, gets a note.
    const missed = [];
    const walk = (parent) => {
      for (const child of parent.children) {
        if (child === caption) continue;
        if (isText(child)) {
          if (child.trim()) missed.push(unsupported(`text outside the caption, "${child.trim()}"`));
        } else if (child.tag === 'img') {
          if (child !== picture) missed.push(unsupported('a second image in a figure'));
        } else if (FIGURE_PARTS.has(child.tag)) {
          // Walked, so an image inside a <picture> or a link is counted.
          walk(child);
        } else if (!IGNORED.has(child.tag)) {
          missed.push(unsupported(`a <${child.tag}> element`));
        }
      }
    };
    walk(node);
    return [picture ? image(picture) : unsupported('a figure with no image'), ...missed, text && wrap('*', text.replace(/\s*\n\s*/g, ' '))]
      .filter(Boolean)
      .join('\n\n');
  }

  function list(node, marker) {
    const items = node.children.filter((child) => !isText(child) && child.tag === 'li');
    // Only <li> belongs directly in a list. Anything else is noted after it, never dropped.
    const stray = node.children
      .filter((child) => (isText(child) ? child.trim() : child.tag !== 'li' && !IGNORED.has(child.tag)))
      .map((child) => unsupported(isText(child) ? `text outside a list item, "${child.trim()}"` : `a <${child.tag}> element outside a list item`));
    const body = items
      .map((item, index) => {
        const lead = marker === 'ol' ? `${index + 1}. ` : '- ';
        const text = blocks(item.children).join('\n\n');
        return lead + text.replace(/\n(?=.)/g, `\n${' '.repeat(lead.length)}`);
      })
      .join('\n');
    return [body, ...stray].filter(Boolean).join('\n\n');
  }

  function block(node) {
    switch (node.tag) {
      case 'p':
        return hasClass(node, 'button-wrapper') ? '' : paragraph(node.children);
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6': {
        // The page title is the h1, so a heading in the body starts at h2.
        const level = Math.max(2, Number(node.tag[1]));
        const text = inlineOf(node.children)
          .replace(/\s*\n\s*/g, ' ')
          // A trailing run of # after a space is a heading's optional closing
          // marker, so "Issue #" would render as "Issue". Escaped, it stays.
          .replace(/(^|\s)(#+)$/, (run, space, hashes) => space + hashes.replaceAll('#', '\\#'));
        return text && `${'#'.repeat(level)} ${text}`;
      }
      case 'ul':
      case 'ol':
        return list(node, node.tag);
      case 'blockquote':
        return blocks(node.children)
          .join('\n\n')
          .replace(/^/gm, '> ')
          .replace(/^> $/gm, '>');
      case 'pre': {
        const code = plainText(node).replace(/\n$/, '');
        const longest = Math.max(2, ...(code.match(/`+/g) ?? []).map((run) => run.length));
        const fence = '`'.repeat(longest + 1);
        return `${fence}\n${code}\n${fence}`;
      }
      case 'hr':
        return '---';
      case 'figure':
        return figure(node);
      case 'div':
        if (hasClass(node, 'twitter-embed')) return unsupported('an embedded X post');
        return blocks(node.children).join('\n\n');
      default:
        return IGNORED.has(node.tag) ? '' : unsupported(`a <${node.tag}> element`);
    }
  }

  /** Groups loose inline nodes into paragraphs between block elements. */
  function blocks(nodes) {
    const out = [];
    let loose = [];
    const flush = () => {
      if (loose.length) out.push(paragraph(loose));
      loose = [];
    };
    for (const node of nodes) {
      if (isText(node) || INLINE.has(node.tag)) {
        loose.push(node);
      } else {
        flush();
        out.push(block(node));
      }
    }
    flush();
    return out.filter(Boolean);
  }

  return { markdown: `${blocks(parse(html).children).join('\n\n')}\n`, notes, images };
}
