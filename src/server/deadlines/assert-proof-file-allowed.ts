import { ValidationError } from "@/lib/errors";
import { isAllowedProofName, PROOF_MAX_BYTES, PROOF_EXTENSIONS } from "./proof-file-rules";

// Throws a field error when a proof file is empty, too big or not an allowed type.
export function assertProofFileAllowed(file: { name: string; bytes: Uint8Array }): void {
  if (file.bytes.byteLength === 0) throw new ValidationError("Proof file is empty.", { proofFile: ["Choose a file with content."] });
  if (file.bytes.byteLength > PROOF_MAX_BYTES) {
    throw new ValidationError("Proof file is too large.", { proofFile: ["The file must be 20 MB or smaller."] });
  }
  if (!isAllowedProofName(file.name)) {
    throw new ValidationError("This file type cannot be used as proof.", {
      proofFile: ["Allowed types: " + PROOF_EXTENSIONS.join(", ") + "."],
    });
  }
}
