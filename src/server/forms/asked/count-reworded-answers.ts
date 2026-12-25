import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { Rewording } from "./describe-rewording";
import { sameWording } from "./same-wording";

// How many live responses answered a question under another wording than its new one (kept), and how many answered it before the wording was
// kept, so they show the new one (older).
export async function countRewordedAnswers(ctx: Ctx, formId: string, rewording: Rewording): Promise<{ kept: number; older: number }> {
  const { question: key, label, choices } = rewording.after;
  const groups = await getScopedDb(ctx).$queryRaw<{ stored: boolean; label: string | null; n: number }[]>(Prisma.sql`
    SELECT s."askedQuestions" IS NOT NULL AS "stored", q."label", COUNT(*)::int AS "n"
    FROM "FormSubmission" s
    LEFT JOIN LATERAL (
      SELECT asked->>'label' AS "label" FROM jsonb_array_elements(s."askedQuestions"->'questions') asked WHERE asked->>'key' = ${key} LIMIT 1
    ) q ON TRUE
    WHERE s."workspaceId" = ${ctx.workspaceId} AND s."formId" = ${formId} AND s."deletedAt" IS NULL
      AND COALESCE(s."answers"->(${key}::text), 'null'::jsonb) NOT IN ('null'::jsonb, '""'::jsonb, '[]'::jsonb)
    GROUP BY 1, 2`);
  const sum = (rows: typeof groups) => rows.reduce((total, row) => total + row.n, 0);
  // Reworded choices make every earlier answer one under the old wording; a new label only those that were asked something else.
  return { kept: sum(groups.filter((row) => row.stored && (choices !== undefined || !sameWording(row.label, label)))), older: sum(groups.filter((row) => !row.stored)) };
}
