import { cookies } from "next/headers";
import { cache } from "react";
import { assertStaffSurface } from "@/lib/surface/assert-staff-surface";
import { PermissionError } from "@/lib/errors";
import { loadSessionByToken, type LoadedSession } from "./load-session-by-token";
import { SESSION_COOKIE_NAME_PLAIN, SESSION_COOKIE_NAME_SECURE } from "./cookie-secure";

// Loaded once per request (React cache). Returns null on the public surface or without a valid session.
export const readSession = cache(async (): Promise<LoadedSession | null> => {
  try {
    assertStaffSurface();
  } catch (err) {
    if (err instanceof PermissionError) return null;
    throw err;
  }
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME_SECURE)?.value ?? store.get(SESSION_COOKIE_NAME_PLAIN)?.value;
  return loadSessionByToken(token);
});
