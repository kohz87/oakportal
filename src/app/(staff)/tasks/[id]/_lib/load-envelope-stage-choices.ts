import type { SelectOption } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listCompanyEnvelopeChoices } from "@/server/esigning/list-company-envelope-choices";

// Why the envelope has to be typed instead of picked.
export type EnvelopeTypedReason = "internal" | "no-access" | "error";

export interface EnvelopeStageChoices {
  /** The task company's envelopes; null when they cannot be listed (then see typedReason). */
  envelopes: SelectOption[] | null;
  typedReason: EnvelopeTypedReason | null;
  /** Where to start an envelope for this company, when the list is empty and the person may create one. */
  startHref: string | undefined;
}

// What the E-signing stage's form offers: the picker of the task company's envelopes, or the reason the ID is typed, and the link to start an
// envelope (for the task company, only for a person who may create envelopes).
export async function loadEnvelopeStageChoices(ctx: Ctx, company: { id: string } | null, taskId?: string): Promise<EnvelopeStageChoices> {
  if (!company) return { envelopes: null, typedReason: "internal", startHref: undefined };
  if (!(await hasPermission(ctx, "esigning", "read"))) return { envelopes: null, typedReason: "no-access", startHref: undefined };
  const list = await listCompanyEnvelopeChoices(ctx, { companyId: company.id }).catch(() => null);
  if (!list) return { envelopes: null, typedReason: "error", startHref: undefined };
  const envelopes = list.map((envelope) => ({ value: envelope.id, label: envelope.title + " · " + envelope.status }));
  const canStart = envelopes.length === 0 && (await hasPermission(ctx, "esigning", "create"));
  // Cancel in the wizard returns to the task it was opened from.
  const back = taskId ? "&back=" + encodeURIComponent("/tasks/" + taskId) : "";
  return { envelopes, typedReason: null, startHref: canStart ? "/documents/esigning/new?company=" + encodeURIComponent(company.id) + back : undefined };
}
