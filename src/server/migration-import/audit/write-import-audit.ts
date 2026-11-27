import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { writeAudit } from "@/lib/audit/write-audit";

export type ImportAuditInput = {
  action: string;
  resourceId: string | null;
  summary: string;
  after?: Prisma.InputJsonValue;
};

// Writes one audit row in the acting workspace (ctx.workspaceId). The resource is "backup", the permission that gates the import.
export async function writeImportAudit(ctx: Ctx, input: ImportAuditInput): Promise<void> {
  await db.$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: input.action,
      resource: "backup",
      resourceId: input.resourceId ?? undefined,
      summary: input.summary,
      after: input.after,
    });
  });
}
