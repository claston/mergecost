export function formatCurrency(value?: number): string {
  if (value === undefined) return "-";
  return `US$ ${value.toFixed(2)}`;
}

export function formatNumber(value?: number): string {
  if (value === undefined) return "-";
  return value.toLocaleString("en-US");
}
