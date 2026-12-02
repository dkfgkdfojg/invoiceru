const NBSP = '\u00A0';

export function parseRub(value, field = 'value') {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new TypeError(`${field}: ожидается конечное число`);
    }
    return Math.round(value * 100);
  }

  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/[\s\u00A0]/g, '').replace(',', '.');
    if (cleaned === '') return 0;
    const num = Number(cleaned);
    if (!Number.isFinite(num)) {
      throw new TypeError(`${field}: не число: ${JSON.stringify(value)}`);
    }
    return Math.round(num * 100);
  }

  throw new TypeError(`${field}: ожидается число или строка`);
}

export function formatRub(kopecks) {
  if (!Number.isInteger(kopecks)) {
    throw new TypeError('formatRub: ожидаются копейки (целое число)');
  }
  const sign = kopecks < 0 ? '-' : '';
  const abs = Math.abs(kopecks);
  const rubles = Math.floor(abs / 100);
  const kopeck = abs % 100;
  const grouped = String(rubles).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${sign}${grouped},${String(kopeck).padStart(2, '0')}`;
}

export function formatRubWithUnit(kopecks) {
  return `${formatRub(kopecks)}${NBSP}руб.`;
}

export { NBSP };
