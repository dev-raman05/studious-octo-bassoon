import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');
const DATA_DIR = path.join(DOCS_DIR, 'data');
const CONTENT_DIR = path.join(DATA_DIR, 'content');
const SIMS_DIR = path.join(DOCS_DIR, 'js', 'sims');

const ALLOWED_TECHNIQUES = new Set([
  'binary-search', 'binary-encoding', 'divide-and-weigh', 'pigeonhole',
  'parity-invariant', 'symmetry', 'work-backwards', 'greedy', 'case-analysis',
  'probability', 'expected-value', 'combinatorics', 'geometry', 'rate-time-work',
  'number-theory', 'lateral-thinking', 'state-search', 'game-theory',
  'induction', 'estimation', 'bit-manipulation',
]);

fs.mkdirSync(CONTENT_DIR, { recursive: true });

// Delete stale content files first
for (const f of fs.readdirSync(CONTENT_DIR)) {
  if (f.endsWith('.js')) fs.unlinkSync(path.join(CONTENT_DIR, f));
}

const rawPath = path.join(__dirname, 'out', 'raw.json');
const raw = JSON.parse(fs.readFileSync(rawPath, 'utf8'));

// Load enrichments
const enrichDir = path.join(__dirname, 'enrich');
const enrichMap = new Map();
if (fs.existsSync(enrichDir)) {
  for (const f of fs.readdirSync(enrichDir).sort()) {
    if (!f.endsWith('.json')) continue;
    const arr = JSON.parse(fs.readFileSync(path.join(enrichDir, f), 'utf8'));
    for (const item of arr) {
      enrichMap.set(item.id, item);
    }
  }
}

// Load extras
const extraDir = path.join(__dirname, 'extra');
const extras = [];
if (fs.existsSync(extraDir)) {
  for (const f of fs.readdirSync(extraDir).sort()) {
    if (!f.endsWith('.json')) continue;
    const arr = JSON.parse(fs.readFileSync(path.join(extraDir, f), 'utf8'));
    for (const item of arr) {
      extras.push(item);
    }
  }
}

// Load sim-map.json
const simMapPath = path.join(__dirname, 'sim-map.json');
const idToSim = new Map();
if (fs.existsSync(simMapPath)) {
  const simMap = JSON.parse(fs.readFileSync(simMapPath, 'utf8'));
  for (const [simId, puzzleIds] of Object.entries(simMap)) {
    const simFile = path.join(SIMS_DIR, `${simId}.js`);
    if (!fs.existsSync(simFile)) {
      console.warn(`[WARN] sim-map references missing sim file: docs/js/sims/${simId}.js`);
    }
    for (const pid of puzzleIds || []) {
      idToSim.set(pid, simId);
    }
  }
}

function escapeScriptClose(jsonStr) {
  return jsonStr.replace(/<\/script/gi, '<\\/script');
}

function normalizeTechniques(list, id) {
  const out = [];
  for (const t of list || []) {
    if (ALLOWED_TECHNIQUES.has(t)) {
      if (!out.includes(t)) out.push(t);
    } else {
      console.warn(`[WARN] Unknown technique "${t}" on puzzle "${id}"`);
    }
  }
  return out.length ? out : ['case-analysis'];
}

function stripTags(html) {
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function escAttr(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const indexList = [];
const seenIds = new Set();
let missingEnrich = 0;
let warnings = 0;

// Merge GFG raw + enrich
for (const p of raw) {
  if (seenIds.has(p.id)) {
    console.warn(`[WARN] Duplicate id skipped: ${p.id}`);
    warnings++;
    continue;
  }
  seenIds.add(p.id);
  const en = enrichMap.get(p.id);
  if (!en) {
    console.warn(`[WARN] Missing enrichment for GFG puzzle: ${p.id}`);
    missingEnrich++;
    warnings++;
  }

  const techniques = normalizeTechniques(en?.techniques, p.id);
  const difficulty = ['easy', 'medium', 'hard'].includes(en?.difficulty) ? en.difficulty : 'medium';
  let problemHtml = (en?.cleanProblem && en.cleanProblem.trim())
    ? en.cleanProblem.trim()
    : (p.problemHtml || `<p>${p.problemText || ''}</p>`);

  const probImgs = Array.isArray(p.problemImages) ? p.problemImages : [];
  if (probImgs.length && !/<img\b/i.test(problemHtml)) {
    const figs = probImgs
      .map((src) => `<figure><img src="${escAttr(src)}" alt="Puzzle diagram" loading="lazy" referrerpolicy="no-referrer"></figure>`)
      .join('\n');
    problemHtml = `${problemHtml}\n${figs}`;
  }

  const probPlain = stripTags(problemHtml);
  const summary = en?.summary || probPlain.slice(0, 180);
  const mockReady = en?.mockReady !== false;
  const sim = idToSim.get(p.id) || null;
  const searchText = [
    p.displayTitle,
    summary,
    techniques.join(' '),
    (p.companies || []).join(' '),
    probPlain.slice(0, 300),
  ].join(' ').toLowerCase();

  indexList.push({
    id: p.id,
    title: p.displayTitle,
    categories: p.categories || ['General'],
    difficulty,
    techniques,
    companies: p.companies || [],
    mostAsked: p.mostAsked ?? null,
    mockReady,
    summary,
    sim,
    source: 'gfg',
    url: p.url,
    thumb: probImgs[0] || (p.images && p.images[0]) || null,
    searchText,
  });

  const contentObj = {
    problemHtml,
    solutionHtml: p.solutionHtml || '',
    images: p.images || [],
    hints: Array.isArray(en?.hints) && en.hints.length ? en.hints : ['Break the problem into a smaller version first.'],
    keyInsight: en?.keyInsight || 'Look for the hidden invariant or information bottleneck.',
    steps: Array.isArray(en?.steps) && en.steps.length ? en.steps : ['Read the constraints carefully and solve a small example.'],
    answer: en?.answer || 'See the walkthrough and original solution below.',
    followUps: Array.isArray(en?.followUps) ? en.followUps : [],
    interviewTip: en?.interviewTip || 'Explain your mental model before diving into arithmetic.',
  };

  const js = `PD.content(${JSON.stringify(p.id)}, ${escapeScriptClose(JSON.stringify(contentObj))});\n`;
  fs.writeFileSync(path.join(CONTENT_DIR, `${p.id}.js`), js, 'utf8');
}

// Merge Extras
for (const ex of extras) {
  let id = ex.id;
  if (seenIds.has(id)) {
    id = `${id}-classic`;
  }
  seenIds.add(id);

  const techniques = normalizeTechniques(ex.techniques, id);
  const difficulty = ['easy', 'medium', 'hard'].includes(ex.difficulty) ? ex.difficulty : 'medium';
  const probPlain = stripTags(ex.problem);
  const summary = ex.summary || probPlain.slice(0, 180);
  const mockReady = ex.mockReady !== false;
  const sim = idToSim.get(id) || idToSim.get(ex.id) || null;
  const searchText = [
    ex.title,
    summary,
    techniques.join(' '),
    (ex.companies || []).join(' '),
    probPlain.slice(0, 300),
  ].join(' ').toLowerCase();

  indexList.push({
    id,
    title: ex.title,
    categories: ex.categories || ['Logical'],
    difficulty,
    techniques,
    companies: ex.companies || [],
    mostAsked: null,
    mockReady,
    summary,
    sim,
    source: 'classic',
    url: null,
    thumb: null,
    searchText,
  });

  const contentObj = {
    problemHtml: ex.problem,
    solutionHtml: '',
    images: [],
    hints: ex.hints || [],
    keyInsight: ex.keyInsight || '',
    steps: ex.steps || [],
    answer: ex.answer || '',
    followUps: ex.followUps || [],
    interviewTip: ex.interviewTip || '',
  };

  const js = `PD.content(${JSON.stringify(id)}, ${escapeScriptClose(JSON.stringify(contentObj))});\n`;
  fs.writeFileSync(path.join(CONTENT_DIR, `${id}.js`), js, 'utf8');
}

const indexJs = `window.PD_INDEX = ${escapeScriptClose(JSON.stringify(indexList))};\n`;
const indexPath = path.join(DATA_DIR, 'index.js');
fs.writeFileSync(indexPath, indexJs, 'utf8');

const indexKb = (fs.statSync(indexPath).size / 1024).toFixed(1);
let contentBytes = 0;
for (const f of fs.readdirSync(CONTENT_DIR)) {
  contentBytes += fs.statSync(path.join(CONTENT_DIR, f)).size;
}
const totalMb = ((fs.statSync(indexPath).size + contentBytes) / (1024 * 1024)).toFixed(2);
const mockCount = indexList.filter((p) => p.mockReady !== false).length;

console.log('\n=== Build Summary ===');
console.log(`GFG puzzles:     ${raw.length}`);
console.log(`Classic extras:  ${extras.length}`);
console.log(`Total puzzles:   ${indexList.length}`);
console.log(`Mock-ready:      ${mockCount}`);
console.log(`Missing enrich:  ${missingEnrich}`);
console.log(`Warnings:        ${warnings}`);
console.log(`index.js size:   ${indexKb} KB`);
console.log(`Total data size: ${totalMb} MB`);
