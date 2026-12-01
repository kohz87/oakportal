import { wizardStateSchema } from "@/server/generation/drafts/schemas";
import { wizardStateFromDraft } from "./wizard-draft-state";
import type { WizardCompany, WizardState, WizardTemplate } from "./wizard-types";

// Reads what the tab kept: the choices (templates or companies that no longer exist are dropped) and the saved draft they belong to.
// Anything unreadable, a batch with nothing chosen, or one already started (generation began) is treated as nothing kept.
export function readWizardSession(
  raw: string | null,
  templates: readonly WizardTemplate[],
  companies: readonly WizardCompany[],
): { state: WizardState; draftId: string | null } | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const { state: saved, draftId, started } = parsed as { state?: unknown; draftId?: unknown; started?: unknown };
  if (started === true) return null;
  const checked = wizardStateSchema.safeParse(saved);
  if (!checked.success) return null;
  const state = wizardStateFromDraft(checked.data, templates, companies);
  if (state.templateIds.length === 0) return null;
  return { state, draftId: typeof draftId === "string" ? draftId : null };
}
