import type { Ctx } from "@/lib/ctx/types";
import type { TriggerPayload } from "@/lib/score/build-trigger-body";
import type { AutomationHandKind } from "../hand-automation-to-score";
import { buildCompanyPayload } from "./build-company-payload";
import { buildPipelinePayload } from "./build-pipeline-payload";
import { buildVaultDocumentPayload } from "./build-vault-document-payload";
import { buildAutomationIntakePayload } from "./build-automation-intake-payload";

// The payload for one record that an automation hands to Score. Same builders as the person path, except the intake item, which has its own narrow
// read (see buildAutomationIntakePayload). The person path's build-hand-payload is not used here, so the automation code never imports the intake
// read that reaches the applier registry.
export async function buildAutomationPayload(ctx: Ctx, kind: AutomationHandKind, resourceId: string): Promise<TriggerPayload> {
  switch (kind) {
    case "HAND_COMPANY":
      return buildCompanyPayload(ctx, resourceId);
    case "INTAKE_ITEM":
      return buildAutomationIntakePayload(ctx, resourceId);
    case "PIPELINE_STEP": {
      // The automation step's instruction is the only one: a current Agent step's own line is left out, so Score never gets two.
      const payload = await buildPipelinePayload(ctx, resourceId);
      return { ...payload, details: (payload.details ?? []).filter((line) => !line.startsWith("What Score should do (")) };
    }
    case "VAULT_DOCUMENT":
      return buildVaultDocumentPayload(ctx, resourceId);
  }
}
