import { parseRub } from './money.js';

function parseQty(value, field) {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/[\s\u00A0]/g, '').replace(',', '.');
    if (cleaned === '') return 0;
    const num = Number(cleaned);
    if (!Number.isFinite(num)) {
      throw new TypeError(`${field}: не число: ${JSON.stringify(value)}`);
    }
    if (num < 0) throw new RangeError(`${field}: количество не может быть отрицательным`);
    return num;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError(`${field}: ожидается конечное число`);
    if (value < 0) throw new RangeError(`${field}: количество не может быть отрицательным`);
    return value;
  }
  throw new TypeError(`${field}: ожидается число или строка`);
}

export function normalizeVatRate(vatRate) {
  if (vatRate === undefined || vatRate === null || vatRate === '') return 0;
  const num = typeof vatRate === 'number'
    ? vatRate
    : Number(String(vatRate).trim().replace(',', '.'));
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    throw new RangeError('vatRate: ожидается число от 0 до 100');
  }
  return num;
}

export function calcTotals(items, vatRateInput) {
  if (!Array.isArray(items)) {
    throw new TypeError('items: ожидается массив позиций');
  }
  const vatRate = normalizeVatRate(vatRateInput);

  const lines = items.map((item, index) => {
    if (item === null || typeof item !== 'object') {
      throw new TypeError(`items[${index}]: ожидается объект позиции`);
    }
    const qty = parseQty(item.qty, `items[${index}].qty`);
    const rateKopecks = parseRub(item.rate, `items[${index}].rate`);
    const lineTotalKopecks = Math.round(qty * rateKopecks);
    return {
      name: item.name === undefined || item.name === null ? '' : String(item.name),
      unit: item.unit === undefined || item.unit === null ? '' : String(item.unit),
      qty,
      rateKopecks,
      lineTotalKopecks
    };
  });

  const subtotalKopecks = lines.reduce((sum, line) => sum + line.lineTotalKopecks, 0);
  const vatKopecks = vatRate === 0
    ? 0
    : Math.round((subtotalKopecks * vatRate) / 100);
  const totalKopecks = subtotalKopecks + vatKopecks;

  return { vatRate, lines, subtotalKopecks, vatKopecks, totalKopecks };
}
