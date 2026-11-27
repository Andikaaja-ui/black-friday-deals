// Formatting helpers: US dollars and whole-percent discounts.
export function usd(value) {
  return '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function pct(value) {
  return value + '%';
}
