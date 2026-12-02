import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRub, formatRub, formatRubWithUnit, NBSP } from '../src/money.js';

test('parseRub: число рублей переводит в копейки', () => {
  assert.equal(parseRub(1000), 100000);
  assert.equal(parseRub(0.1), 10);
  assert.equal(parseRub(99.99), 9999);
});

test('parseRub: строка с пробелами и запятой', () => {
  assert.equal(parseRub('1 234,56'), 123456);
  assert.equal(parseRub(`1${NBSP}234,56`), 123456);
  assert.equal(parseRub('  500  '), 50000);
});

test('parseRub: пустая строка даёт ноль', () => {
  assert.equal(parseRub(''), 0);
  assert.equal(parseRub('   '), 0);
});

test('parseRub: нечисловая строка и NaN отклоняются', () => {
  assert.throws(() => parseRub('abc'), TypeError);
  assert.throws(() => parseRub(Number.NaN), TypeError);
  assert.throws(() => parseRub(null), TypeError);
});

test('formatRub: группировка тысяч и две цифры копеек', () => {
  assert.equal(formatRub(123456), `1${NBSP}234,56`);
  assert.equal(formatRub(100000000), `1${NBSP}000${NBSP}000,00`);
  assert.equal(formatRub(5), '0,05');
  assert.equal(formatRub(0), '0,00');
});

test('formatRub: отрицательные суммы', () => {
  assert.equal(formatRub(-123456), `-1${NBSP}234,56`);
});

test('formatRub: требует целые копейки', () => {
  assert.throws(() => formatRub(1.5), TypeError);
});

test('formatRubWithUnit: добавляет руб.', () => {
  assert.equal(formatRubWithUnit(100000), `1${NBSP}000,00${NBSP}руб.`);
});

test('parseRub и formatRub: обратное преобразование', () => {
  for (const value of [0, 1, 999, 123456, 987654321]) {
    assert.equal(parseRub(formatRub(value).replace(new RegExp(NBSP, 'g'), '').replace(',', '.')), value);
  }
});
