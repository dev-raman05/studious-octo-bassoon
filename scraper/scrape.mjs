import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, '.cache');
const OUT_DIR = path.join(__dirname, 'out');
const FRESH = process.argv.includes('--fresh');

fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const INDEX_URL = 'https://www.geeksforgeeks.org/aptitude/puzzles/';
const TAGS = [
  { slug: 'tag/puzzles', cat: null },
  { slug: 'tag/logical-puzzles', cat: 'Logical' },
  { slug: 'tag/analytical-mathematical-puzzles', cat: 'Analytical / Mathematical' },
  { slug: 'tag/shape-puzzles', cat: 'Shape-based' },
  { slug: 'tag/arrangement-puzzles', cat: 'Arrangement' },
  { slug: 'tag/aptitude-puzzles', cat: null },
  { slug: 'tag/puzzle', cat: null },
  { slug: 'category/puzzles', cat: null },
];

const ALLOWED_TAGS = new Set([
  'p', 'br', 'b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'h2', 'h3', 'h4',
  'blockquote', 'pre', 'code', 'img', 'figure', 'figcaption', 'a',
  'sup', 'sub', 'span', 'div'
]);
const ALLOWED_ATTRS = new Set(['href', 'src', 'alt', 'colspan', 'rowspan']);

function sha1(s) {
  return crypto.createHash('sha1').update(s).digest('hex');
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

let lastRequestAt = 0;
let queueLock = Promise.resolve();

async function rateLimitedWait() {
  const prev = queueLock;
  let release;
  queueLock = new Promise((r) => { release = r; });
  await prev;
  const now = Date.now();
  const wait = Math.max(0, lastRequestAt + 400 - now);
  if (wait > 0) await sleep(wait);
  lastRequestAt = Date.now();
  release();
}

async function fetchHtml(url, { allow404 = false } = {}) {
  const cachePath = path.join(CACHE_DIR, `${sha1(url)}.html`);
  if (!FRESH && fs.existsSync(cachePath)) {
    const cached = fs.readFileSync(cachePath, 'utf8');
    if (cached === '__404__' && allow404) return null;
    if (cached !== '__404__') return cached;
  }

  for (let attempt = 1; attempt <= 3; attempt++) {
    await rateLimitedWait();
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': UA,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        redirect: 'follow',
      });
      if (res.status === 404 && allow404) {
        fs.writeFileSync(cachePath, '__404__', 'utf8');
        return null;
      }
      if (res.status === 429) {
        const waitMs = 3000 * attempt;
        console.warn(`429 on ${url}, waiting ${waitMs}ms...`);
        await sleep(waitMs);
        continue;
      }
      if (res.status === 403) {
        throw new Error(`HTTP 403 forbidden on ${url}`);
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} on ${url}`);
      }
      const html = await res.text();
      if (/cf-browser-verification|Just a moment\.\.\.|verify you are human/i.test(html) && html.length < 30000) {
        throw new Error(`Challenge page detected on ${url}`);
      }
      fs.writeFileSync(cachePath, html, 'utf8');
      return html;
    } catch (err) {
      if (/403|Challenge page/.test(err.message)) throw err;
      if (attempt === 3) {
        if (allow404) return null;
        throw err;
      }
      await sleep(1000 * attempt);
    }
  }
  return null;
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

const EXCLUDED_SECTIONS = new Set([
  'tag', 'category', 'companies', 'user', 'courses', 'practice', 'jobs', 'quiz',
  'c', 'cpp', 'javascript', 'projects', 'python', 'java',
]);

const EXCLUDED_IDS = new Set([
  '35-mathematical-riddles-with-answers',
  'fun-facts-about-mathematical-paradoxes',
  'mathematical-puzzles',
  'analytical-reasoning-non-verbal-reasoning',
  'what-are-mathematical-puzzles-and-how-to-solve-them',
  'designing-algorithm-to-solve-ball-sort-puzzle',
  'check-if-a-number-can-be-represented-as-the-sum-of-numbers-with-at-least-one-digit-equal-to-k',
  'count-of-1s-after-flipping-the-bits-at-multiples-from-1-to-n',
  'count-of-smaller-rectangles-that-can-be-placed-inside-a-bigger-rectangle',
  'count-ways-to-reach-the-nth-stair-set-2',
  'find-index-after-traversing-a-permutation-array-of-1-to-n-by-k-steps',
  'mean-of-fourth-powers-of-first-n-natural-numbers',
  'minimize-operations-to-make-both-arrays-equal-by-decrementing-a-value-from-either-or-both',
  'minimize-swaps-to-rearrange-array-such-that-remainder-of-any-element-and-its-index-with-3-are-same',
  'find-minimum-elements-considering-possible-transformations',
  'minimum-cost-to-make-every-kth-element-in-array-equal',
  'minimum-removal-of-k-equal-elements-required-to-empty-an-array',
  'number-of-containers-that-can-be-filled-in-the-given-time',
  'number-of-subarrays-with-at-least-k-size-and-elements-not-greater-than-m',
  'swapping-four-variables-without-temporary-variable',
  'check-whether-jigsaw-puzzle-solveable-or-not',
  'king-octopus-and-servants',
  'friends-ages',
  'guess-the-victim',
]);

function normalizeUrl(raw) {
  if (!raw) return null;
  try {
    const u = new URL(raw, 'https://www.geeksforgeeks.org/');
    if (!/^(www\.)?geeksforgeeks\.org$/i.test(u.hostname)) return null;
    u.hostname = 'www.geeksforgeeks.org';
    u.protocol = 'https:';
    u.search = '';
    u.hash = '';
    let p = u.pathname;
    if (!p.endsWith('/')) p += '/';
    u.pathname = p;
    const parts = p.split('/').filter(Boolean);
    if (parts.length !== 2) return null;
    if (EXCLUDED_SECTIONS.has(parts[0])) {
      return null;
    }
    return u.toString();
  } catch {
    return null;
  }
}

function mapHeadingToCategory(text) {
  const t = text.toLowerCase();
  if (t.includes('analytical') || t.includes('mathematical')) return 'Analytical / Mathematical';
  if (t.includes('logical')) return 'Logical';
  if (t.includes('arrangement')) return 'Arrangement';
  if (t.includes('shape')) return 'Shape-based';
  if (t.includes('mechanical')) return 'Mechanical';
  return null;
}

function cleanDisplayTitle(title) {
  return title
    .replace(/^\s*Puzzle\s*(?:Set\s*\d+|\d+)?\s*(?:\|\s*|\-\s*|:\s*)/i, '')
    .replace(/^\s*Interview\s+Puzzle\s*(?:\|\s*|\-\s*|:\s*)/i, '')
    .replace(/^\s*\(\s*|\s*\)\s*$/g, (m, off, str) => {
      return str.startsWith('(') && str.endsWith(')') ? '' : m;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function slugToId(url) {
  const parts = new URL(url).pathname.split('/').filter(Boolean);
  const slug = parts[parts.length - 1] || 'puzzle';
  let base = slug.replace(/^puzzle-(?:set-)?(?:\d+-)?/i, '');
  base = base.replace(/[^a-z0-9-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
  if (!base || base.length < 2) {
    base = slug.replace(/[^a-z0-9-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
  }
  return base || 'puzzle';
}

function parseCompanies(text) {
  return text
    .split(',')
    .map((s) => s.replace(/\s+/g, ' ').replace(/\.+$/, '').trim())
    .filter((s) => s && !/^(-|none|n\/a)$/i.test(s));
}

async function collectIndex() {
  console.log('Fetching index:', INDEX_URL);
  const html = await fetchHtml(INDEX_URL);
  const $ = cheerio.load(html);
  const root = $('.MainArticleContent .text').first().length
    ? $('.MainArticleContent .text').first()
    : $('.article--viewer_content').first();

  const entries = new Map();

  function upsert(url, { title, category, companyText, mostAsked }) {
    const norm = normalizeUrl(url);
    if (!norm) return;
    if (/crossword/i.test(title || '') || /crossword/i.test(norm)) return;
    if (norm === INDEX_URL) return;
    let item = entries.get(norm);
    if (!item) {
      item = {
        url: norm,
        indexTitle: title || '',
        categories: new Set(),
        tags: new Set(),
        companies: new Set(),
        mostAsked: null,
      };
      entries.set(norm, item);
    }
    if (title && !item.indexTitle) item.indexTitle = title;
    if (category) item.categories.add(category);
    if (companyText) {
      for (const c of parseCompanies(companyText)) {
        item.companies.add(c);
      }
    }
    if (mostAsked != null && (item.mostAsked == null || mostAsked < item.mostAsked)) {
      item.mostAsked = mostAsked;
    }
  }

  // Walk h2 headings and inspect subsequent tables or ordered lists until next h2
  const h2s = root.find('h2').toArray();
  for (const h2 of h2s) {
    const hText = $(h2).text().replace(/\s+/g, ' ').trim();
    const isMostAsked = /most\s*asked/i.test(hText);
    const cat = mapHeadingToCategory(hText);

    // Collect elements between this h2 and the next h2 (handling .html-chunk wrappers)
    let nodes = [];
    const chunk = $(h2).closest('.html-chunk');
    if (chunk.length) {
      // Gather elements after h2 in same chunk, plus following chunks until a chunk with an h2
      nodes.push(...$(h2).nextUntil('h2').toArray());
      let nextChunk = chunk.next('.html-chunk');
      while (nextChunk.length && !nextChunk.find('h2').length) {
        nodes.push(...nextChunk.children().toArray());
        nodes.push(nextChunk[0]);
        nextChunk = nextChunk.next('.html-chunk');
      }
    } else {
      let cur = $(h2).next();
      while (cur.length && !cur.is('h2')) {
        nodes.push(cur[0]);
        cur = cur.next();
      }
    }

    for (const node of nodes) {
      const $n = $(node);
      if ($n.is('table') || $n.find('table').length) {
        const $tables = $n.is('table') ? $n : $n.find('table');
        $tables.each((_, tbl) => {
          $(tbl).find('tr').each((rowIdx, tr) => {
            const tds = $(tr).find('td');
            if (tds.length < 1) return;
            const a = tds.eq(0).find('a').first();
            if (!a.length) return;
            const href = a.attr('href');
            const title = a.text().replace(/\s+/g, ' ').trim();
            const comp = tds.length >= 2 ? tds.eq(1).text() : '';
            upsert(href, { title, category: cat, companyText: comp });
          });
        });
      }
      if ($n.is('ol') || $n.find('ol').length) {
        const $ols = $n.is('ol') ? $n : $n.find('ol');
        $ols.each((_, ol) => {
          $(ol).find('li').each((idx, li) => {
            const a = $(li).find('a').first();
            if (!a.length) return;
            const href = a.attr('href');
            const title = a.text().replace(/\s+/g, ' ').trim();
            upsert(href, {
              title,
              category: cat,
              mostAsked: isMostAsked ? idx + 1 : null,
            });
          });
        });
      }
    }
  }

  console.log(`Index parsed: ${entries.size} unique puzzle URLs.`);
  return entries;
}

async function crawlTags(entries) {
  for (const { slug, cat } of TAGS) {
    let addedForTag = 0;
    for (let page = 1; page <= 30; page++) {
      const url = page === 1
        ? `https://www.geeksforgeeks.org/${slug}/`
        : `https://www.geeksforgeeks.org/${slug}/page/${page}/`;
      const html = await fetchHtml(url, { allow404: true });
      if (!html) break;

      const $ = cheerio.load(html);
      const links = $('[class*="articleContainer_headerContainer-header"] a').toArray();
      if (!links.length) break;

      let newOnPage = 0;
      const seenOnPage = new Set();
      for (const el of links) {
        const href = $(el).attr('href');
        const title = $(el).text().replace(/\s+/g, ' ').trim();
        const norm = normalizeUrl(href);
        if (!norm) continue;
        if (seenOnPage.has(norm)) continue;
        seenOnPage.add(norm);
        if (/crossword/i.test(title) || /crossword/i.test(norm)) continue;
        if (norm === INDEX_URL) continue;

        let item = entries.get(norm);
        if (!item) {
          item = {
            url: norm,
            indexTitle: title,
            categories: new Set(),
            tags: new Set(),
            companies: new Set(),
            mostAsked: null,
          };
          entries.set(norm, item);
          newOnPage++;
          addedForTag++;
        }
        item.tags.add(slug);
        if (cat) item.categories.add(cat);
      }

      // If no new URLs were discovered at all beyond page 1 and cards repeat, stop
      if (newOnPage === 0 && page > 1) {
        // Check if every link on this page already has this tag (means pagination looped)
        const allHadTag = [...seenOnPage].every((u) => {
          const it = entries.get(u);
          return it && it.tags.has(slug);
        });
        if (allHadTag && page > 12) break;
      }

      // Also check if next page link exists
      const hasNext = html.includes(`/page/${page + 1}/`);
      if (!hasNext) break;
    }
    console.log(`Crawled ${slug}: +${addedForTag} new URLs (total ${entries.size})`);
  }
}

function absolutizeImg(src) {
  if (!src) return null;
  try {
    return new URL(src, 'https://www.geeksforgeeks.org/').toString();
  } catch {
    return null;
  }
}

function cleanNode($, node) {
  if (node.type === 'text') return;
  if (node.type !== 'tag') {
    $(node).remove();
    return;
  }

  const tag = node.name.toLowerCase();

  // Remove unwanted elements immediately
  if (['script', 'style', 'iframe', 'ins', 'noscript', 'button', 'svg', 'input', 'select', 'textarea'].includes(tag)) {
    $(node).remove();
    return;
  }

  const cls = $(node).attr('class') || '';
  const id = $(node).attr('id') || '';
  if (/(\bad\b|ad-|_ad|adsense|GFG_AD|code-block-header|code-tabs|copy-code|darkMode|share|recommend|bottom-article)/i.test(cls + ' ' + id)) {
    $(node).remove();
    return;
  }

  // Recursively clean children first
  const children = $(node).contents().toArray();
  for (const child of children) {
    cleanNode($, child);
  }

  // Strip "Check if you were right" headings
  if (/^h[1-6]$/.test(tag)) {
    const txt = $(node).text().replace(/\s+/g, ' ').trim();
    if (/check if you were right/i.test(txt)) {
      $(node).remove();
      return;
    }
  }

  // Unwrap disallowed tags
  if (!ALLOWED_TAGS.has(tag)) {
    $(node).replaceWith($(node).contents());
    return;
  }

  // Filter attributes
  const attribs = { ...(node.attribs || {}) };
  for (const k of Object.keys(attribs)) {
    if (!ALLOWED_ATTRS.has(k.toLowerCase())) {
      $(node).removeAttr(k);
    }
  }

  if (tag === 'img') {
    let src = attribs.src || attribs['data-src'] || '';
    if ((!src || src.startsWith('data:')) && attribs['data-src']) src = attribs['data-src'];
    if ((!src || src.startsWith('data:')) && attribs.srcset) {
      src = attribs.srcset.split(',')[0].trim().split(/\s+/)[0];
    }
    const abs = absolutizeImg(src);
    if (!abs || abs.startsWith('data:')) {
      $(node).remove();
      return;
    }
    $(node).attr('src', abs);
    if (!attribs.alt) $(node).attr('alt', 'Puzzle diagram');
  }

  if (tag === 'a') {
    const href = (attribs.href || '').trim();
    if (!href || /^javascript:/i.test(href)) {
      $(node).replaceWith($(node).contents());
      return;
    }
    try {
      const u = new URL(href, 'https://www.geeksforgeeks.org/');
      $(node).attr('href', u.toString());
      $(node).attr('target', '_blank');
      $(node).attr('rel', 'noopener');
    } catch {
      $(node).replaceWith($(node).contents());
      return;
    }
  }

  // Remove empty wrapper divs/spans/figures/paragraphs (unless they contain img/br/table)
  if (['p', 'span', 'div', 'blockquote'].includes(tag)) {
    const hasMedia = $(node).find('img, br, table, pre, ul, ol').length > 0;
    const text = $(node).text().replace(/\u00a0/g, ' ').trim();
    if (!hasMedia && !text) {
      $(node).remove();
    }
  }
}

const INLINE_TAGS = new Set(['strong', 'b', 'i', 'em', 'u', 'span', 'a', 'code', 'sup', 'sub', 'br', 'img']);
const BOUNDARY_MARKER_RE = /^\s*(solution|answer|explanation|approach)\s*[:\-–—.]?\s*$/i;
const BOILERPLATE_RE = /we strongly recommend you to minimize your browser|please write comments if you find anything incorrect|article tags|improve article|like article|save article/i;

function isBoilerplateNode($, node) {
  const txt = $(node).text().replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  if (!txt) return false;
  if (BOILERPLATE_RE.test(txt) && txt.length < 350) return true;
  if (/^\s*(asked in|references)\s*:/i.test(txt) && txt.length < 300) return true;
  return false;
}

function splitEmbeddedSolutionNode($, node) {
  const tag = node.type === 'tag' ? node.name.toLowerCase() : '';
  if (tag !== 'p' && tag !== 'div') return [node];
  const html = $(node).html() || '';
  const m = html.match(/(<(?:strong|b)(?:\s[^>]*)?>\s*(?:Solution|Answer|Explanation|Approach)\s*[:\-–—.]?\s*<\/(?:strong|b)>)/i);
  if (!m || m.index == null) return [node];
  const beforeHtml = html.slice(0, m.index).trim();
  const afterHtml = html.slice(m.index).trim();
  const beforeText = cheerio.load(beforeHtml).text().replace(/\u00a0/g, ' ').trim();
  if (beforeText.length < 25) return [node];
  const w1 = cheerio.load(`<p>${beforeHtml}</p>`)('p')[0];
  const w2 = cheerio.load(`<p>${afterHtml}</p>`)('p')[0];
  return [w1, w2];
}

function flattenChunks($, rootEl) {
  const out = [];
  let inlineHtml = '';

  function flushInline() {
    const trimmed = inlineHtml.replace(/^(?:\s|<br\s*\/?>|\u00a0)+|(?:\s|<br\s*\/?>|\u00a0)+$/gi, '').trim();
    inlineHtml = '';
    if (!trimmed) return;
    const parts = trimmed.split(/(?:<br\s*\/?>\s*){2,}/i);
    for (const part of parts) {
      const pClean = part.trim();
      if (!pClean) continue;
      const $wrap = cheerio.load(`<p>${pClean}</p>`);
      const pNode = $wrap('p')[0];
      const text = $wrap('p').text().replace(/\u00a0/g, ' ').trim();
      const hasMedia = $wrap('p').find('img, table, pre').length > 0;
      if (text || hasMedia) {
        out.push(...splitEmbeddedSolutionNode($, pNode));
      }
    }
  }

  function walk(el) {
    const contents = $(el).contents().toArray();
    for (const ch of contents) {
      if (ch.type === 'comment') continue;
      if (ch.type === 'text') {
        const raw = ch.data || '';
        if (!raw.replace(/\u00a0/g, ' ').trim()) {
          if (/\n\s*\n/.test(raw) && inlineHtml.trim()) flushInline();
          else if (inlineHtml && !/\s$/.test(inlineHtml)) inlineHtml += ' ';
          continue;
        }
        const chunks = raw.split(/\r?\n\s*\r?\n/);
        for (let i = 0; i < chunks.length; i++) {
          const piece = chunks[i];
          if (piece.trim()) inlineHtml += piece.replace(/\r?\n/g, ' ');
          if (i < chunks.length - 1) flushInline();
        }
        continue;
      }
      if (ch.type !== 'tag') continue;
      const tag = ch.name.toLowerCase();
      const cls = $(ch).attr('class') || '';

      if (tag === 'div' && !/code-block|code_editor|highlight/i.test(cls)) {
        flushInline();
        walk(ch);
        flushInline();
        continue;
      }

      if (INLINE_TAGS.has(tag)) {
        if (tag === 'strong' || tag === 'b') {
          const txt = $(ch).text().replace(/\u00a0/g, ' ').trim();
          if (BOUNDARY_MARKER_RE.test(txt) && inlineHtml.trim()) {
            flushInline();
          }
        }
        if (tag === 'img' && inlineHtml.trim()) {
          flushInline();
          out.push(ch);
          continue;
        }
        inlineHtml += $.html(ch);
        continue;
      }

      flushInline();
      out.push(...splitEmbeddedSolutionNode($, ch));
    }
  }

  walk(rootEl);
  flushInline();
  return out;
}

function isSolutionBoundary($, el) {
  const tag = el.type === 'tag' ? el.name.toLowerCase() : '';
  const text = $(el).text().replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return false;

  if (/check if you were right/i.test(text)) {
    return 'marker-only';
  }
  if (/^\s*(solution|answer|explanation|approach)\s*[:\-–—.]?\s*$/i.test(text)) {
    return true;
  }
  if (/^\s*(solution|answer|explanation|approach)\s*[:\-–—]/i.test(text) && text.length < 1800) {
    return true;
  }
  if (/^h[2-4]$/.test(tag) && /\b(solution|answer|approach|explanation|method)\b/i.test(text)) {
    return true;
  }
  return false;
}

function parseArticle(entry, html) {
  const $ = cheerio.load(html);

  const rawTitle = $('h1').first().text().replace(/\s+/g, ' ').trim() || entry.indexTitle || 'Untitled Puzzle';
  const displayTitle = cleanDisplayTitle(rawTitle) || rawTitle;

  let dateModified = null;
  $('script[type="application/ld+json"]').each((_, s) => {
    if (dateModified) return;
    try {
      const data = JSON.parse($(s).html() || '{}');
      const arr = Array.isArray(data) ? data : [data];
      for (const obj of arr) {
        if (obj && obj.dateModified) {
          dateModified = obj.dateModified;
          break;
        }
      }
    } catch {
      // ignore malformed ld+json
    }
  });

  const root = $('[class*="MainArticleContent"] .text').first().length
    ? $('[class*="MainArticleContent"] .text').first()
    : $('.article--viewer_content .text').first().length
      ? $('.article--viewer_content .text').first()
      : $('.article--viewer_content').first();

  if (!root.length) {
    return {
      missingRoot: true,
      title: rawTitle,
      displayTitle,
      dateModified,
      problemHtml: '',
      solutionHtml: '',
      problemText: '',
      solutionText: '',
      images: [],
      splitConfident: false,
    };
  }

  // Remove unwanted junk before flattening (keep "Check if you were right" temporarily as boundary hint)
  root.find('script, style, iframe, ins, noscript, button, [class*=ad], [id*=GFG_AD], [class*="code-tabs"], [class*="code-gutter"], [class*="copy-code"]').remove();

  const nodes = flattenChunks($, root[0]);
  const cleanedNodes = [];
  for (const node of nodes) {
    const txt = $(node).text().replace(/\s+/g, ' ').trim();
    if (/check if you were right/i.test(txt)) {
      cleanedNodes.push(node);
      continue;
    }
    if (isBoilerplateNode($, node)) continue;
    cleanNode($, node);
    if (node.type === 'tag') {
      const postTxt = $(node).text().replace(/\u00a0/g, ' ').trim();
      const hasMedia = $(node).find('img, br, table, pre, ul, ol').length > 0 || node.name.toLowerCase() === 'img';
      if ((postTxt || hasMedia) && !isBoilerplateNode($, node)) {
        cleanedNodes.push(node);
      }
    }
  }

  // Find split point
  let splitIdx = -1;
  let splitConfident = true;
  let skipBoundary = false;
  for (let i = 0; i < cleanedNodes.length; i++) {
    const b = isSolutionBoundary($, cleanedNodes[i]);
    if (b === 'marker-only') {
      splitIdx = i;
      skipBoundary = true;
      break;
    }
    if (b === true) {
      splitIdx = i;
      break;
    }
  }

  if (splitIdx === -1) {
    splitConfident = false;
    for (let i = 0; i < cleanedNodes.length; i++) {
      const tag = cleanedNodes[i].type === 'tag' ? cleanedNodes[i].name.toLowerCase() : '';
      if (/^h[2-4]$/.test(tag)) {
        splitIdx = i;
        break;
      }
    }
  }

  const probNodes = splitIdx === -1 ? cleanedNodes : cleanedNodes.slice(0, splitIdx);
  let solNodes = splitIdx === -1 ? [] : cleanedNodes.slice(skipBoundary ? splitIdx + 1 : splitIdx);
  solNodes = solNodes.filter((n) => !/check if you were right/i.test($(n).text()) && !isBoilerplateNode($, n));

  const renderNodes = (arr) => arr.map((n) => $.html(n)).join('\n').trim();
  const textNodes = (arr) => arr.map((n) => $(n).text()).join(' ').replace(/\s+/g, ' ').trim();

  const problemHtml = renderNodes(probNodes);
  const solutionHtml = renderNodes(solNodes);
  const problemText = textNodes(probNodes);
  const solutionText = textNodes(solNodes);

  const images = [];
  const seenImg = new Set();
  for (const n of cleanedNodes) {
    $(n).find('img').addBack('img').each((_, img) => {
      const src = $(img).attr('src');
      if (src && !seenImg.has(src)) {
        seenImg.add(src);
        images.push(src);
      }
    });
  }

  const problemImages = [];
  const seenProbImg = new Set();
  for (const n of probNodes) {
    $(n).find('img').addBack('img').each((_, img) => {
      const src = $(img).attr('src');
      if (src && !seenProbImg.has(src)) {
        seenProbImg.add(src);
        problemImages.push(src);
      }
    });
  }

  return {
    missingRoot: false,
    title: rawTitle,
    displayTitle,
    dateModified,
    problemHtml,
    solutionHtml,
    problemText,
    solutionText,
    images,
    problemImages,
    splitConfident,
  };
}

async function main() {
  const entries = await collectIndex();
  await crawlTags(entries);

  const list = [...entries.values()];
  console.log(`Fetching ${list.length} puzzle articles (concurrency 3)...`);

  let missingRootCount = 0;
  let nonConfidentCount = 0;
  let fetchErrors = 0;

  const usedIds = new Map();
  const parsed = await runPool(list, 3, async (entry, idx) => {
    if ((idx + 1) % 25 === 0 || idx === list.length - 1) {
      console.log(`Progress: ${idx + 1}/${list.length}`);
    }
    try {
      const html = await fetchHtml(entry.url);
      if (!html) {
        fetchErrors++;
        return null;
      }
      const art = parseArticle(entry, html);
      if (/crossword/i.test(art.title) || /crossword/i.test(art.displayTitle)) {
        return null;
      }
      const baseId = slugToId(entry.url);
      if (EXCLUDED_IDS.has(baseId)) {
        return null;
      }
      if (art.missingRoot) missingRootCount++;
      if (!art.splitConfident) nonConfidentCount++;

      const cats = [...entry.categories];
      if (cats.length === 0) cats.push('General');

      return {
        baseId,
        title: art.title,
        displayTitle: art.displayTitle,
        url: entry.url,
        categories: cats,
        tags: [...entry.tags],
        companies: [...entry.companies],
        mostAsked: entry.mostAsked,
        problemHtml: art.problemHtml,
        solutionHtml: art.solutionHtml,
        problemText: art.problemText,
        solutionText: art.solutionText,
        images: art.images,
        problemImages: art.problemImages,
        dateModified: art.dateModified,
        splitConfident: art.splitConfident,
      };
    } catch (err) {
      fetchErrors++;
      console.warn(`Failed ${entry.url}: ${err.message}`);
      if (/403|Challenge page/.test(err.message)) throw err;
      return null;
    }
  });

  // Dedupe exact duplicate slugs/titles across URL sections (preferring /aptitude/ or mostAsked)
  const dedupedByBaseId = new Map();
  for (const item of parsed) {
    if (!item) continue;
    const prev = dedupedByBaseId.get(item.baseId);
    if (!prev) {
      dedupedByBaseId.set(item.baseId, item);
      continue;
    }
    const itemIsApt = item.url.includes('/aptitude/');
    const prevIsApt = prev.url.includes('/aptitude/');
    const keepNew = (item.mostAsked != null && prev.mostAsked == null) || (itemIsApt && !prevIsApt);
    const winner = keepNew ? item : prev;
    const loser = keepNew ? prev : item;
    winner.categories = Array.from(new Set([...winner.categories, ...loser.categories]));
    winner.tags = Array.from(new Set([...winner.tags, ...loser.tags]));
    winner.companies = Array.from(new Set([...winner.companies, ...loser.companies]));
    if (loser.mostAsked != null && (winner.mostAsked == null || loser.mostAsked < winner.mostAsked)) {
      winner.mostAsked = loser.mostAsked;
    }
    dedupedByBaseId.set(item.baseId, winner);
  }

  const clean = [];
  for (const item of dedupedByBaseId.values()) {
    let id = item.baseId;
    const count = (usedIds.get(id) || 0) + 1;
    usedIds.set(id, count);
    if (count > 1) id = `${id}-${count}`;
    delete item.baseId;
    clean.push({ id, ...item });
  }

  // Sort deterministically: mostAsked first, then alphabetical displayTitle
  clean.sort((a, b) => {
    if (a.mostAsked != null && b.mostAsked != null) return a.mostAsked - b.mostAsked;
    if (a.mostAsked != null) return -1;
    if (b.mostAsked != null) return 1;
    return a.displayTitle.localeCompare(b.displayTitle);
  });

  const outPath = path.join(OUT_DIR, 'raw.json');
  fs.writeFileSync(outPath, JSON.stringify(clean, null, 2), 'utf8');

  // Stats
  const byCat = {};
  for (const p of clean) {
    for (const c of p.categories) {
      byCat[c] = (byCat[c] || 0) + 1;
    }
  }
  console.log('\n=== Scrape Summary ===');
  console.log('Total puzzles:', clean.length);
  console.log('By category:', byCat);
  console.log('splitConfident=false:', nonConfidentCount);
  console.log('missingRoot:', missingRootCount);
  console.log('fetchErrors:', fetchErrors);
  console.log('Saved to:', outPath);
}

main().catch((err) => {
  console.error('SCRAPE FATAL:', err);
  process.exit(1);
});
