"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { clearSessionCookie } from "@/lib/auth/clear-session-cookie";
import { sessionCookieName } from "@/lib/auth/cookie-secure";
import { clientIp } from "@/lib/http/client-ip";
import { signOut } from "@/server/auth/sign-out";

export async function signOutAction(): Promise<void> {
  const store = await cookies();
  await signOut(store.get(sessionCookieName())?.value, clientIp(await headers()));
  await clearSessionCookie();
  redirect("/login");
}
