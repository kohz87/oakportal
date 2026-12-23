import type { PlannedSigner } from "./plan-signers";

export type ShownSigner = Pick<PlannedSigner, "key" | "name" | "role" | "email" | "documentIds">;

// Who signs, as the browser gets them: what the page shows of each, and nothing else of their record.
export function shownSigners(signers: readonly PlannedSigner[]): ShownSigner[] {
  return signers.map(({ key, name, role, email, documentIds }) => ({ key, name, role, email, documentIds }));
}
