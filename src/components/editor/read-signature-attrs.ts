import { signatureAttrsSchema, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";

// The settings of a pasted signature block, or false when they are not valid: the block is then left out.
export function readSignatureAttrs(text: string | null): SignatureAttrs | false {
  try {
    const parsed = signatureAttrsSchema.safeParse(JSON.parse(text ?? ""));
    return parsed.success && parsed.data;
  } catch {
    return false;
  }
}
