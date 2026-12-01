"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clientIp } from "@/lib/http/client-ip";
import { setSessionCookie } from "@/lib/auth/set-session-cookie";
import { safeNextPath } from "@/lib/surface/path-rules";
import { signIn } from "@/server/auth/sign-in";

export type SignInState = { error?: string };

// Checks the credentials and sets the session cookie. Every failure returns the same generic message.
export async function signInAction(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? ""));
  const remember = formData.get("remember") === "on";
  const requestHeaders = await headers();
  const result = await signIn({
    email,
    password,
    ip: clientIp(requestHeaders),
    userAgent: requestHeaders.get("user-agent") ?? undefined,
    remember,
  });
  if (!result.ok) return { error: result.message ?? result.error };
  await setSessionCookie(result.token, remember);
  redirect(result.mustChangePassword ? "/change-password" : next);
}
