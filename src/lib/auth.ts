import crypto from "node:crypto";

export type UserRole = "admin" | "karyawan" | "member";

export function getDashboardPathForRole(role: UserRole): string {
  if (role === "admin") return "/orders";
  if (role === "karyawan") return "/karyawan";
  return "/member";
}

export interface SessionPayload {
  userId: string;
  role: UserRole;
  phone: string;
  name: string;
  exp: number;
}

export const SESSION_COOKIE_NAME = "helvix_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 hari

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET?.trim() ||
    "helvix-madiun-local-dev-auth-secret-change-in-prod"
  );
}

/**
 * Hash password using Node crypto scrypt + random 16-byte salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

/**
 * Verify plaintext password against stored `salt:hash` using timingSafeEqual.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) {
    return false;
  }
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) {
    return false;
  }

  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

/**
 * Generate a 6-digit numeric reset OTP and its SHA-256 hash.
 */
export function generateResetCode(): { code: string; codeHash: string } {
  const code = crypto.randomInt(100000, 1000000).toString();
  const codeHash = hashResetCode(code);
  return { code, codeHash };
}

export function hashResetCode(code: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(code.trim())
    .digest("hex");
}

/**
 * Sign a session payload as `base64url(payload).hmacSha256`.
 */
export function signSessionToken(
  payload: Omit<SessionPayload, "exp">,
  ttlSeconds: number = SESSION_TTL_SECONDS,
  nowMs: number = Date.now()
): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(nowMs / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

/**
 * Verify signed session token and check expiration.
 */
export function verifySessionToken(
  token: string | undefined | null,
  nowMs: number = Date.now()
): SessionPayload | null {
  if (!token) {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [encoded, sig] = parts;
  if (!encoded || !sig) {
    return null;
  }

  try {
    const expectedSig = crypto
      .createHmac("sha256", getAuthSecret())
      .update(encoded)
      .digest("base64url");

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<SessionPayload>;

    if (
      typeof decoded.userId !== "string" ||
      (decoded.role !== "admin" &&
        decoded.role !== "karyawan" &&
        decoded.role !== "member") ||
      typeof decoded.phone !== "string" ||
      typeof decoded.name !== "string" ||
      typeof decoded.exp !== "number"
    ) {
      return null;
    }

    if (decoded.exp <= Math.floor(nowMs / 1000)) {
      return null;
    }

    return decoded as SessionPayload;
  } catch {
    return null;
  }
}
