/**
 * Normalize Indonesian WhatsApp phone number to "628..." format.
 * Examples:
 * - "0877-2253-5322" -> "6287722535322"
 * - "+62 877 2253 5322" -> "6287722535322"
 * - "87722535322" -> "6287722535322"
 * - "62087722535322" -> "6287722535322"
 */
export function normalizePhone(rawPhone: string): string {
  const digitsOnly = rawPhone.replace(/\D/g, "");
  if (!digitsOnly) {
    return "";
  }

  if (digitsOnly.startsWith("620")) {
    return `62${digitsOnly.slice(3)}`;
  }
  if (digitsOnly.startsWith("62")) {
    return digitsOnly;
  }
  if (digitsOnly.startsWith("0")) {
    return `62${digitsOnly.slice(1)}`;
  }
  if (digitsOnly.startsWith("8")) {
    return `62${digitsOnly}`;
  }

  return digitsOnly;
}

/**
 * Validate normalized Indonesian mobile WhatsApp number ("628..." with 10-16 digits total).
 */
export function isValidWhatsAppPhone(rawPhone: string): boolean {
  const normalized = normalizePhone(rawPhone);
  return /^628\d{7,13}$/.test(normalized);
}

/**
 * Mask a phone number for minimal display if ever needed (never expose full phone on public tracking).
 */
export function maskPhone(rawPhone: string): string {
  const normalized = normalizePhone(rawPhone);
  if (normalized.length < 7) {
    return "***";
  }
  return `${normalized.slice(0, 5)}••••${normalized.slice(-3)}`;
}
