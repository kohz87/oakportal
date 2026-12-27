import { isRecord } from "@/lib/db/is-record";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toInputJson } from "@/lib/db/to-input-json";
import { letterAgreements } from "./letter-agreements";

// Notes with an envelope which agreement a letter in it goes out for, when that is not the agreement's own letter: sending then compares the two (checkGeneratedSources). It does not let the envelope activate the agreement.
export async function noteLetterAgreement(tx: Pick<ScopedTx, "esigningEnvelope">, envelopeId: string, letterId: string, agreementId: string): Promise<void> {
  const { metadata } = await tx.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId }, select: { metadata: true } });
  const known = letterAgreements(metadata);
  if (known[letterId] === agreementId) return;
  await tx.esigningEnvelope.update({ where: { id: envelopeId }, data: { metadata: toInputJson({ ...(isRecord(metadata) ? metadata : {}), letterAgreements: { ...known, [letterId]: agreementId } }) } });
}
