import { isRecord } from "@/lib/db/is-record";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toInputJson } from "@/lib/db/to-input-json";
import { CHOSEN_SIGNERS, chosenSigners } from "./chosen-signers";

// Notes who a person chose for lines of signature blocks (by chosenLine), besides what was chosen before, so that nobody asks again whether the signer is the one the document means (findUnsureSigners). Runs in the transaction that saves the
// fields.
export async function keepChosenSigners(tx: Pick<ScopedTx, "esigningEnvelope">, envelopeId: string, chosen: Readonly<Record<string, string>>): Promise<void> {
  if (Object.keys(chosen).length === 0) return;
  const { metadata } = await tx.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId }, select: { metadata: true } });
  await tx.esigningEnvelope.update({ where: { id: envelopeId }, data: { metadata: toInputJson({ ...(isRecord(metadata) ? metadata : {}), [CHOSEN_SIGNERS]: { ...chosenSigners(metadata), ...chosen } }) } });
}
