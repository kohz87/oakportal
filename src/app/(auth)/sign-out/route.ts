import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth/clear-session-cookie";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session-cookie";
import { signOut } from "@/server/auth/sign-out";

// POST only: revokes the current session, clears the cookie and goes to the sign-in page.
export async function POST(request: Request): Promise<Response> {
  const store = await cookies();
  await signOut(store.get(SESSION_COOKIE_NAME)?.value);
  await clearSessionCookie();
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}
