import { isBlank } from './escape.js';

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function validateInput(input) {
  const errors = [];

  if (!isObject(input)) {
    return ['input: ожидается объект с данными счёта'];
  }

  if (isBlank(input.number)) errors.push('number: не указан номер документа');
  if (isBlank(input.date)) errors.push('date: не указана дата документа');

  if (!isObject(input.contractor)) {
    errors.push('contractor: не указан исполнитель');
  } else if (isBlank(input.contractor.name)) {
    errors.push('contractor.name: не указано наименование исполнителя');
  }

  if (!isObject(input.customer)) {
    errors.push('customer: не указан заказчик');
  } else if (isBlank(input.customer.name)) {
    errors.push('customer.name: не указано наименование заказчика');
  }

  if (!Array.isArray(input.items)) {
    errors.push('items: ожидается массив позиций');
  } else if (input.items.length === 0) {
    errors.push('items: нужна хотя бы одна позиция');
  } else {
    input.items.forEach((item, index) => {
      if (!isObject(item)) {
        errors.push(`items[${index}]: ожидается объект позиции`);
        return;
      }
      if (isBlank(item.name)) {
        errors.push(`items[${index}].name: не указано наименование позиции`);
      }
      if (item.rate === undefined || item.rate === null || item.rate === '') {
        errors.push(`items[${index}].rate: не указана ставка`);
      } else if (typeof item.rate !== 'number' && typeof item.rate !== 'string') {
        errors.push(`items[${index}].rate: ожидается число или строка`);
      }
      if (item.qty !== undefined && item.qty !== null && typeof item.qty !== 'number' && typeof item.qty !== 'string') {
        errors.push(`items[${index}].qty: ожидается число или строка`);
      }
    });
  }

  if (input.vatRate !== undefined && input.vatRate !== null && input.vatRate !== '') {
    const num = typeof input.vatRate === 'number'
      ? input.vatRate
      : Number(String(input.vatRate).trim().replace(',', '.'));
    if (!Number.isFinite(num) || num < 0 || num > 100) {
      errors.push('vatRate: ожидается число от 0 до 100');
    }
  }

  return errors;
}

export function assertValid(input) {
  const errors = validateInput(input);
  if (errors.length > 0) {
    const error = new Error(`Некорректные данные: ${errors.join('; ')}`);
    error.code = 'VALIDATION';
    error.errors = errors;
    throw error;
  }
  return input;
}
