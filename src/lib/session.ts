import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
  type UserRole,
} from "./auth";

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

function shouldUseSecureCookie(): boolean {
  const configuredUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_BASE_URL ?? "";
  return (
    process.env.NODE_ENV === "production" &&
    configuredUrl.startsWith("https://")
  );
}

export function buildSessionCookieConfig(input: {
  userId: string;
  role: UserRole;
  phone: string;
  name: string;
}) {
  const token = signSessionToken(input);
  return {
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function buildLogoutCookieConfig() {
  return {
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 0,
  };
}
