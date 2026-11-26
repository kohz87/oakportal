import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface FormRow {
  id: string;
  publicId: string;
  title: string;
  description: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  settings: unknown;
  deletedAt: Date | null;
}

// The form row in the ctx's workspace, or null. Reads through the scoped client only.
export async function loadFormRow(ctx: Ctx, formId: string): Promise<FormRow | null> {
  const row = await getScopedDb(ctx).form.findFirst({
    where: { id: formId },
    select: { id: true, publicId: true, title: true, description: true, status: true, settings: true, deletedAt: true },
  });
  return row;
}
