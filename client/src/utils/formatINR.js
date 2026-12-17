/**
 * Formats numbers using the Indian numbering system and INR currency symbol (₹).
 * Example: 124500 -> "₹1,24,500"
 */
export function formatINR(amount, { decimals = 0 } = {}) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) {
    return "₹0";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(numeric);
}
