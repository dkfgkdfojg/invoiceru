const MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => MAP[char]);
}

export function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === '';
}

export function html(value, fallback = '—') {
  return isBlank(value) ? fallback : escapeHtml(String(value).trim());
}
