import { createHash } from "node:crypto";

// The archive entry that holds one template file's bytes. Named from a hash of the storage key, so the name is short and always safe.
export function templateFileEntryName(key: string): string {
  return "template-files/" + createHash("sha256").update(key).digest("hex");
}
