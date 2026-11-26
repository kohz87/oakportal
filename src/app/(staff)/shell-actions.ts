"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth/read-session";
import { clearSessionCookie } from "@/lib/auth/clear-session-cookie";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session-cookie";
import { PermissionError } from "@/lib/errors";
import { signOut as endSession } from "@/server/auth/sign-out";
import { switchWorkspace as moveSession } from "@/lib/workspace/switch-workspace";

export async function switchWorkspace(workspaceId: string): Promise<void> {
  const loaded = await readSession();
  if (!loaded) redirect("/login");
  try {
    await moveSession({
      userId: loaded.user.id,
      sessionId: loaded.session.id,
      targetWorkspaceId: workspaceId,
    });
  } catch (err) {
    if (err instanceof PermissionError) redirect("/login");
    throw err;
  }
  redirect("/");
}

export async function signOut(): Promise<void> {
  const store = await cookies();
  await endSession(store.get(SESSION_COOKIE_NAME)?.value);
  await clearSessionCookie();
  redirect("/login");
}
