import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, html, isBlank } from '../src/escape.js';

test('escapeHtml: экранирует спецсимволы HTML', () => {
  assert.equal(escapeHtml('<'), '&lt;');
  assert.equal(escapeHtml('>'), '&gt;');
  assert.equal(escapeHtml('&'), '&amp;');
  assert.equal(escapeHtml('"'), '&quot;');
  assert.equal(escapeHtml("'"), '&#39;');
});

test('escapeHtml: нейтрализует тег script', () => {
  const result = escapeHtml('<script>alert("x")</script>');
  assert.equal(result, '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.equal(result.includes('<script>'), false);
});

test('html: пустые значения заменяются прочерком', () => {
  assert.equal(html(undefined), '—');
  assert.equal(html(null), '—');
  assert.equal(html(''), '—');
  assert.equal(html('   '), '—');
  assert.equal(html('', 'нет данных'), 'нет данных');
});

test('html: обрезает пробелы и экранирует', () => {
  assert.equal(html('  ООО "Ромашка" & Co  '), 'ООО &quot;Ромашка&quot; &amp; Co');
});

test('isBlank: распознаёт пустые значения', () => {
  assert.equal(isBlank(undefined), true);
  assert.equal(isBlank(null), true);
  assert.equal(isBlank(''), true);
  assert.equal(isBlank('  '), true);
  assert.equal(isBlank('x'), false);
  assert.equal(isBlank(0), false);
});
