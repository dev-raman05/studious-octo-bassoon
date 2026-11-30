import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const DATA = path.join(DOCS, 'data');
const CONTENT = path.join(DATA, 'content');
const SIMS = path.join(DOCS, 'js', 'sims');

const errors = [];

function stripTags(html) {
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

// 1. Evaluate docs/data/index.js in vm
const indexCode = fs.readFileSync(path.join(DATA, 'index.js'), 'utf8');
const ctx = { window: {}, PD: { content: () => {} } };
ctx.window = ctx;
vm.runInNewContext(indexCode, ctx);

const index = ctx.PD_INDEX;
if (!Array.isArray(index) || index.length === 0) {
  errors.push('PD_INDEX is empty or not an array');
}

const ids = new Set();
const simIdsUsed = new Set();
let mockReadyCount = 0;

for (const p of index || []) {
  if (!p.id) errors.push('Entry missing id');
  if (ids.has(p.id)) errors.push(`Duplicate id: ${p.id}`);
  ids.add(p.id);

  if (p.mockReady !== false) mockReadyCount++;
  if (p.sim) simIdsUsed.add(p.sim);

  const cPath = path.join(CONTENT, `${p.id}.js`);
  if (!fs.existsSync(cPath)) {
    errors.push(`Missing content file: ${cPath}`);
    continue;
  }

  let loadedId = null;
  let loadedObj = null;
  const cCtx = {
    PD: {
      content(id, obj) {
        loadedId = id;
        loadedObj = obj;
      },
    },
  };
  try {
    vm.runInNewContext(fs.readFileSync(cPath, 'utf8'), cCtx);
  } catch (e) {
    errors.push(`Syntax/eval error in ${p.id}.js: ${e.message}`);
    continue;
  }
  if (loadedId !== p.id || !loadedObj) {
    errors.push(`Content mismatch in ${p.id}.js`);
    continue;
  }

  const plainProb = stripTags(loadedObj.problemHtml);
  if (plainProb.length < 50) {
    errors.push(`Problem too short (${plainProb.length} chars) in ${p.id}.js`);
  }
  if (/<(?:strong|b|h[1-4])[^>]*>\s*(?:solution|answer)\s*[:\-–—]?/i.test(loadedObj.problemHtml || '')) {
    errors.push(`Solution/Answer header leak inside problemHtml in ${p.id}.js`);
  }
  if (!Array.isArray(loadedObj.hints) || loadedObj.hints.length === 0) {
    errors.push(`No hints in ${p.id}.js`);
  }
  if (!Array.isArray(loadedObj.steps) || loadedObj.steps.length === 0) {
    errors.push(`No steps in ${p.id}.js`);
  }
  if (!loadedObj.answer) {
    errors.push(`No answer in ${p.id}.js`);
  }
}

if (mockReadyCount < 200) {
  errors.push(`Too few mockReady puzzles (${mockReadyCount} < 200)`);
}

// 2. Check all sim files & index.html script tags
const indexHtml = fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8');
const simFiles = fs.existsSync(SIMS) ? fs.readdirSync(SIMS).filter((f) => f.endsWith('.js')) : [];

for (const sid of simIdsUsed) {
  const sFile = path.join(SIMS, `${sid}.js`);
  if (!fs.existsSync(sFile)) {
    errors.push(`Missing simulator file for sim="${sid}": ${sFile}`);
    continue;
  }
  const src = fs.readFileSync(sFile, 'utf8');
  if (!src.includes(`PD.sims.register('${sid}'`) && !src.includes(`PD.sims.register("${sid}"`)) {
    errors.push(`Simulator ${sid}.js does not call PD.sims.register('${sid}')`);
  }
}

for (const f of simFiles) {
  if (!indexHtml.includes(`js/sims/${f}`)) {
    errors.push(`docs/index.html does not reference js/sims/${f}`);
  }
}

if (errors.length) {
  console.error('CHECK FAILED with', errors.length, 'errors:');
  for (const e of errors.slice(0, 40)) console.error(' -', e);
  process.exit(1);
}

console.log(`OK: ${index.length} puzzles (${mockReadyCount} mockReady), ${simFiles.length} sims verified cleanly.`);
