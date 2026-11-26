"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { readSession } from "@/lib/auth/read-session";
import { PermissionError, ValidationError } from "@/lib/errors";
import { switchWorkspace } from "@/lib/workspace/switch-workspace";

const workspaceIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9]+$/i, "Workspace id must be letters and digits only.");

export async function switchWorkspaceAction(workspaceId: string): Promise<void> {
  const parsed = workspaceIdSchema.safeParse(workspaceId);
  if (!parsed.success) throw new ValidationError("Choose a valid workspace.");

  const loaded = await readSession();
  if (!loaded) redirect("/login");

  try {
    await switchWorkspace({
      userId: loaded.user.id,
      sessionId: loaded.session.id,
      targetWorkspaceId: parsed.data,
    });
  } catch (err) {
    if (err instanceof PermissionError) redirect("/login");
    throw err;
  }
  redirect("/");
}
