import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rawPath = path.join(__dirname, 'out', 'raw.json');
const batchesDir = path.join(__dirname, 'out', 'audit-batches');
const enrichDir = path.join(__dirname, 'enrich');
const auditedDir = path.join(__dirname, 'enrich-audited');

fs.mkdirSync(batchesDir, { recursive: true });
fs.mkdirSync(auditedDir, { recursive: true });

for (const f of fs.readdirSync(batchesDir)) {
  if (f.endsWith('.json')) fs.unlinkSync(path.join(batchesDir, f));
}

// Load existing enrichments so agents can preserve accurate work and rewrite broken ones
const existingMap = new Map();
if (fs.existsSync(enrichDir)) {
  for (const f of fs.readdirSync(enrichDir).sort()) {
    if (!f.endsWith('.json')) continue;
    const arr = JSON.parse(fs.readFileSync(path.join(enrichDir, f), 'utf8'));
    for (const item of arr) {
      existingMap.set(item.id, item);
    }
  }
}

const raw = JSON.parse(fs.readFileSync(rawPath, 'utf8'));
const BATCH_SIZE = 15;
let batchNum = 0;

for (let i = 0; i < raw.length; i += BATCH_SIZE) {
  batchNum++;
  const slice = raw.slice(i, i + BATCH_SIZE).map((p) => ({
    id: p.id,
    displayTitle: p.displayTitle,
    problemText: (p.problemText || '').slice(0, 4000),
    solutionText: (p.solutionText || '').slice(0, 4000),
    hasProblemImage: Array.isArray(p.problemImages) && p.problemImages.length > 0,
    existingEnrich: existingMap.get(p.id) || null,
  }));
  const fname = `audit-${String(batchNum).padStart(2, '0')}.json`;
  fs.writeFileSync(path.join(batchesDir, fname), JSON.stringify(slice, null, 2), 'utf8');
}

console.log(`Created ${batchNum} audit batches (total ${raw.length} puzzles) in ${batchesDir}`);
