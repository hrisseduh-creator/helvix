import crypto from "node:crypto";

/**
 * Generate a cryptographically random, URL-safe 16-character tracking token.
 * Unguessable (96 bits of entropy) so `/track/[token]` cannot be enumerated.
 */
export function generateTrackToken(): string {
  return crypto.randomBytes(12).toString("base64url");
}

/**
 * Format an invoice number for a given compact WIB date ("YYYYMMDD") and sequence number (>=1).
 */
export function formatInvoiceNo(compactWibDate: string, sequence: number): string {
  const seq = Math.max(1, Math.trunc(sequence)).toString().padStart(3, "0");
  return `HLX-${compactWibDate}-${seq}`;
}
