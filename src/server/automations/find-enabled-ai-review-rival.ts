import type { ScopedTx } from "@/lib/db/scoped-types";

// Another enabled automation on this form that runs AI review (DECISIONS 19: at most one). exceptId is the automation asking.
export async function findEnabledAiReviewRival(db: Pick<ScopedTx, "automation" | "automationStep">, formId: string, exceptId: string): Promise<{ id: string; name: string } | null> {
  const rivals = await db.automation.findMany({
    where: { formId, trigger: "FORM_SUBMITTED", status: "ENABLED", deletedAt: null, id: { not: exceptId } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  if (rivals.length === 0) return null;
  const aiSteps = await db.automationStep.findMany({
    where: { automationId: { in: rivals.map((rival) => rival.id) }, actionType: "AI_REVIEW" },
    select: { automationId: true },
  });
  const withAi = new Set(aiSteps.map((step) => step.automationId));
  return rivals.find((rival) => withAi.has(rival.id)) ?? null;
}
