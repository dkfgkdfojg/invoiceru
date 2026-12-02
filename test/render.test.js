import test from 'node:test';
import assert from 'node:assert/strict';
import { renderInvoice, renderAct, formatDate } from '../src/render.js';
import { calcTotals } from '../src/totals.js';
import { NBSP } from '../src/money.js';

function baseInput(overrides = {}) {
  return {
    number: '42',
    date: '2026-12-01',
    contractor: {
      name: 'ИП Иванов Иван Иванович',
      inn: '770123456789',
      kpp: '',
      address: 'г. Москва, ул. Примерная, д. 1',
      account: '40802810900001234567',
      bank: {
        name: 'АО «Тинькофф Банк»',
        bic: '044525974',
        corrAccount: '30101810145250000974'
      }
    },
    customer: {
      name: 'ООО «Ромашка»',
      inn: '7701234567',
      kpp: '770101001',
      address: 'г. Москва, ул. Заказчиков, д. 10'
    },
    purpose: 'Оплата по договору № 12.',
    vatRate: 20,
    items: [{ name: 'Разработка сайта', qty: 1, unit: 'шт', rate: 1000 }],
    ...overrides
  };
}

function build(input) {
  const totals = calcTotals(input.items, input.vatRate);
  return { totals, invoice: renderInvoice(input, totals), act: renderAct(input, totals) };
}

test('печать: A4 и print-стили присутствуют', () => {
  const { invoice, act } = build(baseInput());
  for (const doc of [invoice, act]) {
    assert.match(doc, /@page/);
    assert.match(doc, /size:\s*A4/);
    assert.match(doc, /@media print/);
    assert.match(doc, /<!DOCTYPE html>/);
    assert.match(doc, /<meta charset="utf-8">/);
  }
});

test('счёт: заголовок, номер и дата в формате ДД.ММ.ГГГГ', () => {
  const { invoice } = build(baseInput());
  assert.match(invoice, /Счёт на оплату/);
  assert.match(invoice, /№ 42 от 01\.12\.2026/);
});

test('акт: заголовок и формулировка приёмки', () => {
  const { act } = build(baseInput());
  assert.match(act, /Акт выполненных работ/);
  assert.match(act, /без претензий/);
  assert.match(act, /Исполнитель/);
  assert.match(act, /Заказчик/);
});

test('итоги: без НДС, НДС и всего к оплате', () => {
  const { invoice, totals } = build(baseInput());
  assert.equal(totals.subtotalKopecks, 100000);
  assert.equal(totals.vatKopecks, 20000);
  assert.equal(totals.totalKopecks, 120000);
  assert.ok(invoice.includes(`1${NBSP}000,00`));
  assert.ok(invoice.includes(`200,00`));
  assert.ok(invoice.includes(`1${NBSP}200,00`));
  assert.match(invoice, /в том числе НДС 20%/);
});

test('итоги: без НДС отображается явно', () => {
  const { invoice } = build(baseInput({ vatRate: 0 }));
  assert.match(invoice, /не облагается/);
});

test('без внешних ресурсов и скриптов', () => {
  const { invoice, act } = build(baseInput());
  for (const doc of [invoice, act]) {
    assert.equal(/https?:\/\//.test(doc), false);
    assert.equal(doc.includes('<script'), false);
    assert.equal(doc.includes('<link'), false);
    assert.equal(doc.includes('src='), false);
  }
});

test('экранирование: пользовательский текст не ломает HTML', () => {
  const input = baseInput({
    customer: {
      name: 'ООО "<script>alert(1)</script>" & Co',
      inn: '7701234567',
      kpp: '770101001',
      address: 'адрес'
    },
    items: [{ name: '<b>Работа</b>', qty: 1, unit: 'шт', rate: 100 }]
  });
  const { invoice, act } = build(input);
  for (const doc of [invoice, act]) {
    assert.equal(doc.includes('<script>alert(1)</script>'), false);
    assert.ok(doc.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.equal(doc.includes('<b>Работа</b>'), false);
    assert.ok(doc.includes('&lt;b&gt;Работа&lt;/b&gt;'));
  }
  assert.ok(invoice.includes('&amp; Co'));
});

test('пустые необязательные поля дают прочерк, а не падение', () => {
  const input = baseInput({
    contractor: { name: 'ИП Тест' },
    customer: { name: 'ООО Тест' },
    purpose: undefined,
    vatRate: 0,
    items: [{ name: 'Услуга', qty: 1, rate: 500 }]
  });
  const { invoice, act } = build(input);
  for (const doc of [invoice, act]) {
    assert.ok(doc.includes('—'));
    assert.match(doc, /ИНН:/);
  }
  assert.match(invoice, /не облагается/);
});

test('реквизиты: банковские данные попадают в счёт', () => {
  const { invoice } = build(baseInput());
  assert.match(invoice, /Реквизиты для оплаты/);
  assert.ok(invoice.includes('40802810900001234567'));
  assert.ok(invoice.includes('044525974'));
  assert.ok(invoice.includes('30101810145250000974'));
  assert.ok(invoice.includes('Тинькофф'));
});

test('дата: ISO и уже готовая строка', () => {
  assert.equal(formatDate('2026-12-01'), '01.12.2026');
  assert.equal(formatDate('01.12.2026'), '01.12.2026');
  assert.equal(formatDate(''), '');
});
