import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { TriggerPayload } from "@/lib/score/build-trigger-body";
import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";
import { buildCompanyPayload } from "./payloads/build-company-payload";
import { buildDeclinedPayload } from "./payloads/build-declined-payload";
import { buildIntakePayload } from "./payloads/build-intake-payload";
import { buildOverduePayload } from "./payloads/build-overdue-payload";
import { buildPipelinePayload } from "./payloads/build-pipeline-payload";
import { buildVaultDocumentPayload } from "./payloads/build-vault-document-payload";

// The payload for one record, built from the existing services (each checks its own read permission).
export async function buildHandPayload(
  ctx: Ctx,
  kind: Exclude<ScoreTriggerKindName, "ASK_SCORE">,
  resourceId: string | null,
): Promise<TriggerPayload> {
  if (kind === "OVERDUE_DEADLINES") return buildOverduePayload(ctx);
  if (!resourceId) throw new ValidationError("Choose the record to hand to Score.");
  switch (kind) {
    case "HAND_COMPANY":
      return buildCompanyPayload(ctx, resourceId);
    case "DECLINED_ENVELOPE":
      return buildDeclinedPayload(ctx, resourceId);
    case "INTAKE_ITEM":
      return buildIntakePayload(ctx, resourceId);
    case "PIPELINE_STEP":
      return buildPipelinePayload(ctx, resourceId);
    case "VAULT_DOCUMENT":
      return buildVaultDocumentPayload(ctx, resourceId);
  }
}
