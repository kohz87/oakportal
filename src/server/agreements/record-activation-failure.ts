import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { AGREEMENT_ACTIVATION_GRANTS } from "./activation-grants";

// Remembers that automatic activation failed, so the agreement page can say so and activation can be retried. Runs after
// the failed activation transaction has rolled back. Only a draft that nobody is activating right now is touched.
export async function recordActivationFailure(workspaceId: string, agreementId: string, error: unknown): Promise<void> {
  const system = makeSystemCtx(workspaceId, "E-signing", [...AGREEMENT_ACTIVATION_GRANTS]);
  const message = error instanceof Error ? error.message : "Activation failed.";
  await getScopedDb(system).serviceAgreement.updateMany({
    where: { id: agreementId, status: "DRAFT", activationStatus: { in: ["NOT_READY", "FAILED_RETRYABLE"] } },
    data: { activationStatus: "FAILED_RETRYABLE", activationLastError: message.slice(0, 1000) },
  });
}
