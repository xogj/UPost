// Small formatting helpers shared across pages.

// The DB stores listing price as an integer number of cents.
// Display it as a rounded dollar amount, e.g. 72900000 -> "$729,000".
export function formatPrice(cents) {
  if (cents == null || cents === '') return '—';
  return `$${Math.round(Number(cents) / 100).toLocaleString('en-US')}`;
}

// Parse a free-typed price ("$729,000", "729000", "$1,250,000") into integer
// cents for storage. Returns null when nothing numeric was entered.
export function parsePriceToCents(input) {
  if (input == null) return null;
  const digits = String(input).replace(/[^0-9.]/g, '');
  if (!digits) return null;
  const dollars = Number(digits);
  if (Number.isNaN(dollars)) return null;
  return Math.round(dollars * 100);
}

// Parse an integer-ish field ("2,400" -> 2400). Empty -> null.
export function parseIntOrNull(input) {
  if (input == null || String(input).trim() === '') return null;
  const n = parseInt(String(input).replace(/[^0-9]/g, ''), 10);
  return Number.isNaN(n) ? null : n;
}

// Parse a numeric field that may be fractional (baths: "2.5"). Empty -> null.
export function parseNumberOrNull(input) {
  if (input == null || String(input).trim() === '') return null;
  const n = Number(String(input).replace(/[^0-9.]/g, ''));
  return Number.isNaN(n) ? null : n;
}

// Build the listing subtitle line, skipping missing parts.
export function listingSummary({ price, beds, baths, sqft }) {
  const parts = [];
  if (price != null) parts.push(formatPrice(price));
  if (beds != null) parts.push(`${beds} bd`);
  if (baths != null) parts.push(`${baths} ba`);
  if (sqft != null) parts.push(`${Number(sqft).toLocaleString('en-US')} sqft`);
  return parts.join(' · ');
}
