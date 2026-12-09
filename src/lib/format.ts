/**
 * Format integer rupiah to Indonesian currency string: "Rp 30.000".
 * All monetary values are integer rupiah (no floating-point cents).
 */
export function formatRupiah(amount: number): string {
  if (!Number.isFinite(amount)) {
    return "Rp 0";
  }
  const integerAmount = Math.round(amount);
  const isNegative = integerAmount < 0;
  const absFormatted = Math.abs(integerAmount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  return isNegative ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

/**
 * Format integer rupiah without "Rp " prefix, e.g. "30.000".
 */
export function formatRibuan(amount: number): string {
  if (!Number.isFinite(amount)) {
    return "0";
  }
  const integerAmount = Math.round(amount);
  const isNegative = integerAmount < 0;
  const absFormatted = Math.abs(integerAmount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return isNegative ? `-${absFormatted}` : absFormatted;
}
