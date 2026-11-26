import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Agents never take or change backups. People and the scheduled system job may.
export function assertBackupWriter(ctx: Ctx): void {
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change backups.");
}
