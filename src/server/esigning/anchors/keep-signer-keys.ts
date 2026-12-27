import { isRecord } from "@/lib/db/is-record";
import type { ScopedTx } from "@/lib/db/scoped-types";

/** Under this name an envelope's metadata has the keys its documents have for each signer, by the signer's id, with the name they had then. */
export const SIGNER_KEYS = "signerKeys";

// Notes which signer the documents mean by which key, for the signature blocks of somebody no contact or post links to them (loadSignerMatches): a name alone would not say it. Runs in the transaction that saves the signers.
export async function keepSignerKeys(tx: Pick<ScopedTx, "esigningEnvelope">, envelopeId: string, signers: readonly { id: string; name: string; keys: readonly string[] }[]): Promise<void> {
  const { metadata } = await tx.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId }, select: { metadata: true } });
  const kept = Object.fromEntries(signers.flatMap(({ id, name, keys }) => (keys.length > 0 ? [[id, { name, keys: [...keys] }]] : [])));
  await tx.esigningEnvelope.update({ where: { id: envelopeId }, data: { metadata: { ...(isRecord(metadata) ? (metadata as Record<string, string>) : {}), [SIGNER_KEYS]: kept } } });
}
