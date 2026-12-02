import test from 'node:test';
import assert from 'node:assert/strict';
import { validateInput, assertValid } from '../src/validate.js';

function validInput() {
  return {
    number: '42',
    date: '2026-12-01',
    contractor: { name: 'ИП Иванов' },
    customer: { name: 'ООО Ромашка' },
    vatRate: 20,
    items: [{ name: 'Работа', qty: 1, rate: 1000 }]
  };
}

test('validateInput: корректные данные без ошибок', () => {
  assert.deepEqual(validateInput(validInput()), []);
});

test('validateInput: не-объект отклоняется', () => {
  assert.deepEqual(validateInput(null), ['input: ожидается объект с данными счёта']);
  assert.deepEqual(validateInput('x'), ['input: ожидается объект с данными счёта']);
});

test('validateInput: нет номера и даты', () => {
  const input = validInput();
  input.number = '';
  delete input.date;
  const errors = validateInput(input);
  assert.ok(errors.some((e) => e.startsWith('number:')));
  assert.ok(errors.some((e) => e.startsWith('date:')));
});

test('validateInput: нет исполнителя или его названия', () => {
  const input = validInput();
  delete input.contractor;
  assert.ok(validateInput(input).some((e) => e.startsWith('contractor:')));

  const input2 = validInput();
  input2.customer = { name: '  ' };
  assert.ok(validateInput(input2).some((e) => e.startsWith('customer.name:')));
});

test('validateInput: позиции обязательны и не пусты', () => {
  const input = validInput();
  delete input.items;
  assert.ok(validateInput(input).some((e) => e.startsWith('items:')));

  const input2 = validInput();
  input2.items = [];
  assert.ok(validateInput(input2).some((e) => e.startsWith('items:')));
});

test('validateInput: позиция без названия или ставки', () => {
  const input = validInput();
  input.items = [{ name: '', qty: 1, rate: 100 }];
  assert.ok(validateInput(input).some((e) => e.includes('.name:')));

  const input2 = validInput();
  input2.items = [{ name: 'X', qty: 1 }];
  assert.ok(validateInput(input2).some((e) => e.includes('.rate:')));
});

test('validateInput: неверная ставка НДС', () => {
  const input = validInput();
  input.vatRate = 150;
  assert.ok(validateInput(input).some((e) => e.startsWith('vatRate:')));
});

test('assertValid: бросает ошибку с кодом и списком', () => {
  const input = validInput();
  input.number = '';
  try {
    assertValid(input);
    assert.fail('ожидалась ошибка');
  } catch (error) {
    assert.equal(error.code, 'VALIDATION');
    assert.ok(Array.isArray(error.errors));
    assert.ok(error.message.includes('number:'));
  }
});
