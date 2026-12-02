import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { generateDocuments } from '../src/index.js';
import { formatRub } from '../src/money.js';

const here = dirname(fileURLToPath(import.meta.url));
const input = JSON.parse(readFileSync(join(here, 'input.json'), 'utf8'));

const result = generateDocuments(input);
const outDir = join(here, 'out');
mkdirSync(outDir, { recursive: true });

const invoicePath = join(outDir, 'invoice.html');
const actPath = join(outDir, 'act.html');
writeFileSync(invoicePath, result.invoice, 'utf8');
writeFileSync(actPath, result.act, 'utf8');

process.stdout.write(`${JSON.stringify({
  ok: true,
  written: [invoicePath, actPath],
  totals: {
    subtotal: formatRub(result.totals.subtotalKopecks),
    vatRate: result.totals.vatRate,
    vat: formatRub(result.totals.vatKopecks),
    total: formatRub(result.totals.totalKopecks)
  }
}, null, 2)}\n`);
