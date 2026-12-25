import { WIZARD_DRAFT_LIST_LIMIT } from "./wizard-draft-limit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";
import { PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { draftStep } from "./draft-step";
import { wizardStateSchema } from "./schemas";

export interface WizardDraftSummary {
  id: string;
  title: string;
  /** Of the three steps the page has now. */
  step: number;
  templateCount: number;
  companyCount: number;
  /** The shared values already typed, ID numbers masked (S••••421D), for a short preview. */
  values: { key: string; value: string }[];
  updatedAt: Date;
}

const PREVIEW_VALUES = 3;

// The signed-in person's own drafts in this workspace, newest first. Other people's drafts are never listed.
export async function listWizardDrafts(ctx: Ctx): Promise<{ drafts: WizardDraftSummary[]; older: boolean }> {
  if (ctx.userId === null) throw new PermissionError("Sign in to see your drafts.");
  await requirePermission(ctx, "generation", "read");
  const rows = await getScopedDb(ctx).generationWizardDraft.findMany({
    where: { userId: ctx.userId },
    orderBy: { updatedAt: "desc" },
    // One more than is listed, to know whether an older draft is left out.
    take: WIZARD_DRAFT_LIST_LIMIT + 1,
  });
  // The text of the documents is not looked at for a list.
  const listed = wizardStateSchema.omit({ wording: true });
  const drafts = rows.slice(0, WIZARD_DRAFT_LIST_LIMIT).flatMap((row) => {
    const parsed = listed.safeParse(row.state);
    if (!parsed.success) return [];
    const masked = maskIdJson(parsed.data.masterValues);
    const values = Object.entries(masked)
      .filter(([, value]) => value.trim() !== "")
      .slice(0, PREVIEW_VALUES)
      .map(([key, value]) => ({ key, value: value.length > 60 ? value.slice(0, 57) + "..." : value }));
    return [
      {
        id: row.id,
        title: row.title,
        step: draftStep(parsed.data),
        templateCount: parsed.data.templateIds.length,
        companyCount: parsed.data.companyIds.length,
        values,
        updatedAt: row.updatedAt,
      },
    ];
  });
  return { drafts, older: rows.length > WIZARD_DRAFT_LIST_LIMIT };
}
