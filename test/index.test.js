import test from 'node:test';
import assert from 'node:assert/strict';
import { generateDocuments } from '../src/index.js';

function input() {
  return {
    number: '7',
    date: '2026-12-01',
    contractor: { name: 'ИП Тест', inn: '770123456789' },
    customer: { name: 'ООО Тест', inn: '7701234567' },
    purpose: 'Оплата услуг',
    vatRate: 20,
    items: [{ name: 'Услуга', qty: 1, unit: 'шт', rate: 10000 }]
  };
}

test('generateDocuments: возвращает счёт, акт и итоги', () => {
  const result = generateDocuments(input());
  assert.match(result.invoice, /Счёт на оплату/);
  assert.match(result.act, /Акт выполненных работ/);
  assert.equal(result.totals.subtotalKopecks, 1000000);
  assert.equal(result.totals.vatKopecks, 200000);
  assert.equal(result.totals.totalKopecks, 1200000);
});

test('generateDocuments: неверные данные дают VALIDATION', () => {
  const bad = input();
  bad.items = [];
  assert.throws(() => generateDocuments(bad), (error) => {
    assert.equal(error.code, 'VALIDATION');
    return true;
  });
});
