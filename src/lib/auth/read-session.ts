import { cookies } from "next/headers";
import { loadSessionByToken, type LoadedSession } from "./load-session-by-token";
import { SESSION_COOKIE_NAME } from "./session-cookie";

export async function readSession(): Promise<LoadedSession | null> {
  const store = await cookies();
  return loadSessionByToken(store.get(SESSION_COOKIE_NAME)?.value);
}
