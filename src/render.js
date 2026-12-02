import { escapeHtml, html, isBlank } from './escape.js';
import { formatRub } from './money.js';

const STYLE = `
@page { size: A4; margin: 16mm 14mm; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  background: #e9e9e9;
  color: #111;
  font-family: "PT Serif", Georgia, "Times New Roman", serif;
  font-size: 11pt;
  line-height: 1.4;
}
.sheet {
  width: 210mm;
  min-height: 297mm;
  margin: 0 auto;
  padding: 16mm 14mm;
  background: #fff;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10mm;
  border-bottom: 2px solid #111;
  padding-bottom: 8px;
  margin-bottom: 16px;
}
.head h1 { font-size: 18pt; margin: 0; }
.meta { margin: 0; text-align: right; font-size: 11pt; white-space: nowrap; }
.parties { display: flex; gap: 12mm; margin-bottom: 14px; }
.party { flex: 1; }
.party-label { font-weight: bold; text-transform: uppercase; font-size: 9pt; color: #555; margin-bottom: 4px; }
.party-name { font-weight: bold; margin-bottom: 2px; }
table.items { width: 100%; border-collapse: collapse; margin: 6px 0 12px; font-size: 10pt; }
table.items th, table.items td { border: 1px solid #999; padding: 5px 6px; vertical-align: top; }
table.items th { background: #eee; font-weight: bold; text-align: left; }
table.items .num { text-align: right; white-space: nowrap; }
.totals { margin-left: auto; width: 72mm; }
.totals-row { display: flex; justify-content: space-between; gap: 8mm; padding: 3px 0; }
.totals-row.grand { border-top: 2px solid #111; font-weight: bold; margin-top: 4px; padding-top: 6px; }
.totals-row.muted { color: #666; }
.terms { margin: 14px 0; padding: 10px 12px; border: 1px dashed #999; }
.terms h2 { font-size: 10pt; margin: 0 0 4px; text-transform: uppercase; color: #555; }
.requisites { margin: 8px 0 14px; font-size: 10pt; }
.requisites h2 { font-size: 10pt; margin: 0 0 6px; text-transform: uppercase; color: #555; }
.req-grid { display: grid; grid-template-columns: 32mm 1fr; gap: 2px 8px; }
.req-grid > div:nth-child(odd) { color: #555; }
.sign { margin-top: 22px; display: flex; gap: 12mm; }
.sign-col { flex: 1; }
.sign-line { border-top: 1px solid #111; margin-top: 26px; padding-top: 3px; font-size: 9pt; }
@media print {
  body { background: #fff; }
  .sheet { width: auto; min-height: auto; margin: 0; padding: 0; }
}
`;

export function formatDate(value) {
  const raw = String(value ?? '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (match) return `${match[3]}.${match[2]}.${match[1]}`;
  return raw;
}

function formatQty(qty) {
  if (Number.isInteger(qty)) return String(qty);
  return String(qty).replace('.', ',');
}

function formatPercent(rate) {
  return String(rate).replace('.', ',');
}

function renderParty(label, party) {
  const source = party && typeof party === 'object' ? party : {};
  return `<div class="party">
    <div class="party-label">${escapeHtml(label)}</div>
    <div class="party-name">${html(source.name)}</div>
    <div>ИНН: ${html(source.inn)}</div>
    <div>КПП: ${html(source.kpp)}</div>
    <div>Адрес: ${html(source.address)}</div>
  </div>`;
}

function renderRequisites(party) {
  const source = party && typeof party === 'object' ? party : {};
  const bank = source.bank && typeof source.bank === 'object' ? source.bank : {};
  const row = (label, value) => `<div>${escapeHtml(label)}</div><div>${html(value)}</div>`;
  return `<section class="requisites">
    <h2>Реквизиты для оплаты</h2>
    <div class="req-grid">
      ${row('Получатель', source.name)}
      ${row('ИНН', source.inn)}
      ${row('КПП', source.kpp)}
      ${row('Р/с', source.account)}
      ${row('Банк', bank.name)}
      ${row('БИК', bank.bic)}
      ${row('К/с', bank.corrAccount)}
    </div>
  </section>`;
}

function renderItems(totals) {
  const rows = totals.lines.map((line, index) => `<tr>
      <td class="num">${index + 1}</td>
      <td>${html(line.name)}</td>
      <td class="num">${formatQty(line.qty)}</td>
      <td>${html(line.unit)}</td>
      <td class="num">${formatRub(line.rateKopecks)}</td>
      <td class="num">${formatRub(line.lineTotalKopecks)}</td>
    </tr>`).join('');

  return `<table class="items">
    <thead>
      <tr>
        <th class="num">№</th>
        <th>Наименование</th>
        <th class="num">Кол-во</th>
        <th>Ед.</th>
        <th class="num">Цена, руб.</th>
        <th class="num">Сумма, руб.</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function renderTotals(totals) {
  const vatRow = totals.vatRate === 0
    ? '<div class="totals-row muted"><span>НДС</span><span>не облагается</span></div>'
    : `<div class="totals-row"><span>в том числе НДС ${escapeHtml(formatPercent(totals.vatRate))}%:</span><span>${formatRub(totals.vatKopecks)} руб.</span></div>`;
  return `<div class="totals">
    <div class="totals-row"><span>Итого:</span><span>${formatRub(totals.subtotalKopecks)} руб.</span></div>
    ${vatRow}
    <div class="totals-row grand"><span>Всего к оплате:</span><span>${formatRub(totals.totalKopecks)} руб.</span></div>
  </div>`;
}

export function renderDocument(input, totals, type) {
  const isAct = type === 'act';
  const title = isAct ? 'Акт выполненных работ' : 'Счёт на оплату';
  const docLabel = isAct ? 'Акт' : 'Счёт';
  const date = formatDate(input.date);
  const number = input.number;

  const parties = isAct
    ? `${renderParty('Исполнитель', input.contractor)}${renderParty('Заказчик', input.customer)}`
    : `${renderParty('Поставщик (исполнитель)', input.contractor)}${renderParty('Покупатель (заказчик)', input.customer)}`;

  const terms = isAct
    ? `<section class="terms">
        <h2>Основание</h2>
        <div>${html(input.purpose, 'Договор (реквизиты не указаны)')}</div>
        <p>Работы/услуги выполнены в полном объёме и приняты Заказчиком без претензий.</p>
      </section>`
    : `<section class="terms">
        <h2>Назначение платежа</h2>
        <div>${html(input.purpose, '—')}</div>
      </section>`;

  const signature = isAct
    ? `<div class="sign">
        <div class="sign-col">
          <div>Исполнитель</div>
          <div class="sign-line">${html(input.contractor?.name)}</div>
        </div>
        <div class="sign-col">
          <div>Заказчик</div>
          <div class="sign-line">${html(input.customer?.name)}</div>
        </div>
      </div>`
    : `<div class="sign">
        <div class="sign-col">
          <div>Руководитель / ИП</div>
          <div class="sign-line">${html(input.contractor?.name)}</div>
        </div>
      </div>`;

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(docLabel)} № ${html(number)} от ${escapeHtml(date)}</title>
<style>${STYLE}</style>
</head>
<body>
<main class="sheet">
  <header class="head">
    <h1>${escapeHtml(title)}</h1>
    <p class="meta">№ ${html(number)} от ${escapeHtml(date)}</p>
  </header>
  <section class="parties">${parties}</section>
  ${isAct ? '' : renderRequisites(input.contractor)}
  ${renderItems(totals)}
  ${renderTotals(totals)}
  ${terms}
  ${signature}
</main>
</body>
</html>
`;
}

export function renderInvoice(input, totals) {
  return renderDocument(input, totals, 'invoice');
}

export function renderAct(input, totals) {
  return renderDocument(input, totals, 'act');
}

export { STYLE, isBlank };
