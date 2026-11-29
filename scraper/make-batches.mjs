import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rawPath = path.join(__dirname, 'out', 'raw.json');
const batchesDir = path.join(__dirname, 'out', 'batches');
const enrichDir = path.join(__dirname, 'enrich');
const extraDir = path.join(__dirname, 'extra');

fs.mkdirSync(batchesDir, { recursive: true });
fs.mkdirSync(enrichDir, { recursive: true });
fs.mkdirSync(extraDir, { recursive: true });

// Clean old batches
for (const f of fs.readdirSync(batchesDir)) {
  if (f.endsWith('.json')) fs.unlinkSync(path.join(batchesDir, f));
}

const raw = JSON.parse(fs.readFileSync(rawPath, 'utf8'));
const BATCH_SIZE = 12;
let batchNum = 0;

for (let i = 0; i < raw.length; i += BATCH_SIZE) {
  batchNum++;
  const slice = raw.slice(i, i + BATCH_SIZE).map((p) => ({
    id: p.id,
    displayTitle: p.displayTitle,
    problemText: (p.problemText || '').slice(0, 4000),
    solutionText: (p.solutionText || '').slice(0, 4000),
  }));
  const fname = `batch-${String(batchNum).padStart(2, '0')}.json`;
  fs.writeFileSync(path.join(batchesDir, fname), JSON.stringify(slice, null, 2), 'utf8');
}

// Write scraped titles list for extra-puzzle deduplication
const titles = raw.map((p) => `${p.id} :: ${p.displayTitle}`);
fs.writeFileSync(path.join(__dirname, 'out', 'scraped-titles.txt'), titles.join('\n'), 'utf8');

console.log(`Created ${batchNum} batches (total ${raw.length} puzzles) in ${batchesDir}`);
