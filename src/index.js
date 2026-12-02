import { assertValid, validateInput } from './validate.js';
import { calcTotals } from './totals.js';
import { renderAct, renderInvoice, renderDocument } from './render.js';

export function generateDocuments(input) {
  assertValid(input);
  const totals = calcTotals(input.items, input.vatRate);
  return {
    totals,
    invoice: renderInvoice(input, totals),
    act: renderAct(input, totals)
  };
}

export { validateInput, assertValid, calcTotals, renderAct, renderInvoice, renderDocument };
export { parseRub, formatRub, formatRubWithUnit } from './money.js';
export { escapeHtml } from './escape.js';
export { formatDate } from './render.js';
