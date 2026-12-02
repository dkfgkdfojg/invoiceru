import test from 'node:test';
import assert from 'node:assert/strict';
import { calcTotals, normalizeVatRate } from '../src/totals.js';

test('calcTotals: одна позиция без НДС', () => {
  const totals = calcTotals([{ name: 'Работа', qty: 1, rate: 50000 }], 0);
  assert.equal(totals.subtotalKopecks, 5000000);
  assert.equal(totals.vatKopecks, 0);
  assert.equal(totals.totalKopecks, 5000000);
  assert.equal(totals.lines[0].lineTotalKopecks, 5000000);
});

test('calcTotals: НДС 20% начисляется сверху', () => {
  const totals = calcTotals([{ name: 'Работа', qty: 2, rate: 50000 }], 20);
  assert.equal(totals.subtotalKopecks, 10000000);
  assert.equal(totals.vatKopecks, 2000000);
  assert.equal(totals.totalKopecks, 12000000);
});

test('calcTotals: дробное количество', () => {
  const totals = calcTotals([{ name: 'Часы', qty: 1.5, unit: 'ч', rate: 1000 }], 0);
  assert.equal(totals.lines[0].rateKopecks, 100000);
  assert.equal(totals.lines[0].lineTotalKopecks, 150000);
});

test('calcTotals: несколько позиций суммируются', () => {
  const totals = calcTotals([
    { name: 'A', qty: 1, rate: 120000 },
    { name: 'B', qty: 2, rate: 4500 },
    { name: 'C', qty: 1.5, rate: 3000 }
  ], 20);
  assert.equal(totals.subtotalKopecks, 13350000);
  assert.equal(totals.vatKopecks, 2670000);
  assert.equal(totals.totalKopecks, 16020000);
});

test('calcTotals: НДС округляется до копеек', () => {
  const totals = calcTotals([{ name: 'X', qty: 1, rate: 33.33 }], 20);
  assert.equal(totals.subtotalKopecks, 3333);
  assert.equal(totals.vatKopecks, 667);
  assert.equal(totals.totalKopecks, 4000);
});

test('calcTotals: пустой список допустим на уровне расчёта', () => {
  const totals = calcTotals([], 20);
  assert.equal(totals.subtotalKopecks, 0);
  assert.equal(totals.vatKopecks, 0);
  assert.equal(totals.totalKopecks, 0);
});

test('calcTotals: неверные входы отклоняются', () => {
  assert.throws(() => calcTotals('nope', 0), TypeError);
  assert.throws(() => calcTotals([{ name: 'A', qty: -1, rate: 10 }], 0), RangeError);
  assert.throws(() => calcTotals([{ name: 'A', qty: 1, rate: 'abc' }], 0), TypeError);
  assert.throws(() => calcTotals([{ name: 'A', qty: 1, rate: 10 }], 150), RangeError);
  assert.throws(() => calcTotals([null], 0), TypeError);
});

test('normalizeVatRate: пустое значение означает без НДС', () => {
  assert.equal(normalizeVatRate(undefined), 0);
  assert.equal(normalizeVatRate(null), 0);
  assert.equal(normalizeVatRate(''), 0);
  assert.equal(normalizeVatRate('20'), 20);
  assert.equal(normalizeVatRate('20,5'), 20.5);
});
