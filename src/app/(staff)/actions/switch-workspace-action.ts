"use server";

import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth/read-session";
import { PermissionError, ValidationError } from "@/lib/errors";
import { assertMicrosoftMayEnter } from "@/server/auth/microsoft/assert-microsoft-may-enter";
import { switchWorkspace } from "@/lib/workspace/switch-workspace";
import { workspaceIdSchema } from "./workspace-id-schema";

export async function switchWorkspaceAction(workspaceId: string): Promise<void> {
  const parsed = workspaceIdSchema.safeParse(workspaceId);
  if (!parsed.success) throw new ValidationError("Choose a valid workspace.");

  const loaded = await readSession();
  if (!loaded) redirect("/login");

  // Signed in with Microsoft: only into a workspace that has switched Microsoft sign-in on.
  if (loaded.viaMicrosoft && parsed.data !== loaded.session.workspaceId) await assertMicrosoftMayEnter(parsed.data);

  try {
    await switchWorkspace({
      userId: loaded.user.id,
      sessionId: loaded.session.id,
      targetWorkspaceId: parsed.data,
    });
  } catch (err) {
    // Not a member (or the workspace is not active): a clear message, not a sign-in page.
    if (err instanceof PermissionError) throw new ValidationError("You are not a member of that workspace.");
    throw err;
  }
  redirect("/");
}
