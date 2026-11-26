import type { Prisma } from "@/generated/prisma/client";

// The minimum writeAudit needs. Written as methods so a raw transaction client and a
// client from getScopedDb(ctx).$transaction both satisfy it.
export type AuditClient = {
  auditLog: {
    create(args: { data: Prisma.AuditLogUncheckedCreateInput }): PromiseLike<unknown>;
  };
  user: {
    findUnique(args: { where: { id: string }; select: { name: true } }): PromiseLike<{ name: string } | null>;
  };
};
