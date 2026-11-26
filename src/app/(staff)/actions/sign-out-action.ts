"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { clearSessionCookie } from "@/lib/auth/clear-session-cookie";
import { sessionCookieName } from "@/lib/auth/cookie-secure";
import { signOut } from "@/server/auth/sign-out";

export async function signOutAction(): Promise<void> {
  const store = await cookies();
  await signOut(store.get(sessionCookieName())?.value);
  await clearSessionCookie();
  redirect("/login");
}
