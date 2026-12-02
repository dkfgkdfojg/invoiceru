#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { generateDocuments } from '../src/index.js';

function parseArgs(argv) {
  const args = { input: null, out: null, type: 'both', help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--input' || arg === '-i') {
      args.input = argv[++i];
    } else if (arg.startsWith('--input=')) {
      args.input = arg.slice('--input='.length);
    } else if (arg === '--out' || arg === '-o') {
      args.out = argv[++i];
    } else if (arg.startsWith('--out=')) {
      args.out = arg.slice('--out='.length);
    } else if (arg === '--type' || arg === '-t') {
      args.type = argv[++i];
    } else if (arg.startsWith('--type=')) {
      args.type = arg.slice('--type='.length);
    } else {
      throw new Error(`Неизвестный аргумент: ${arg}`);
    }
  }
  return args;
}

function usage() {
  return [
    'invoiceru — счёт и акт из JSON в печатный HTML A4',
    '',
    'Использование:',
    '  node bin/invoiceru.js --input data.json [--out dir] [--type invoice|act|both]',
    '',
    'Параметры:',
    '  -i, --input   путь к JSON с данными (обязательно)',
    '  -o, --out     папка для HTML (по умолчанию рядом с входным файлом)',
    '  -t, --type    invoice, act или both (по умолчанию both)',
    '  -h, --help    эта справка'
  ].join('\n');
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exit(2);
  }

  if (args.help) {
    process.stdout.write(`${usage()}\n`);
    return;
  }

  if (!args.input) {
    process.stderr.write('Не указан --input. См. --help\n');
    process.exit(2);
  }
  if (!['invoice', 'act', 'both'].includes(args.type)) {
    process.stderr.write('--type должен быть invoice, act или both\n');
    process.exit(2);
  }

  let input;
  try {
    input = JSON.parse(readFileSync(resolve(args.input), 'utf8'));
  } catch (error) {
    process.stderr.write(`Не удалось прочитать JSON: ${error.message}\n`);
    process.exit(1);
  }

  let result;
  try {
    result = generateDocuments(input);
  } catch (error) {
    if (error.code === 'VALIDATION') {
      process.stderr.write(`${error.message}\n`);
      process.exit(1);
    }
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }

  const outDir = resolve(args.out ?? join(resolve(args.input), '..'));
  mkdirSync(outDir, { recursive: true });

  const written = [];
  if (args.type === 'both' || args.type === 'invoice') {
    const file = join(outDir, 'invoice.html');
    writeFileSync(file, result.invoice, 'utf8');
    written.push(file);
  }
  if (args.type === 'both' || args.type === 'act') {
    const file = join(outDir, 'act.html');
    writeFileSync(file, result.act, 'utf8');
    written.push(file);
  }

  process.stdout.write(`${JSON.stringify({
    ok: true,
    written,
    totals: {
      subtotalKopecks: result.totals.subtotalKopecks,
      vatRate: result.totals.vatRate,
      vatKopecks: result.totals.vatKopecks,
      totalKopecks: result.totals.totalKopecks
    }
  }, null, 2)}\n`);
}

main();
