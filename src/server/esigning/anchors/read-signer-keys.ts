import { isRecord } from "@/lib/db/is-record";
import { SIGNER_KEYS } from "./keep-signer-keys";

// The keys an envelope's documents have for one signer (keepSignerKeys); none once the signer was given another name, who is then somebody else.
export function readSignerKeys(metadata: unknown, signer: { id: string; name: string }): string[] {
  const all = isRecord(metadata) ? metadata[SIGNER_KEYS] : null;
  const own = isRecord(all) ? all[signer.id] : null;
  return isRecord(own) && own.name === signer.name && Array.isArray(own.keys) ? own.keys.filter((key): key is string => typeof key === "string") : [];
}
