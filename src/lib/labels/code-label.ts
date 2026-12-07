import { CODE_LABELS } from "./code-label-map";
import { humanizeEnum } from "./humanize-enum";

const CODE = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/;

// The plain words for a code that must not reach the screen: "PROSPECT" is "Prospect", "REGISTERED_OFFICE" is "Registered
// office", "E_SIGNED_PACKAGE" is "E-signed package". Anything that is not written as a code (a name, a sentence) comes back
// as it is, so this is safe to call on a value that might already be words.
export function codeLabel(value: string | null | undefined): string {
  if (!value) return "";
  const mapped = Object.hasOwn(CODE_LABELS, value) ? CODE_LABELS[value] : undefined;
  if (mapped) return mapped;
  return CODE.test(value) ? humanizeEnum(value) : value;
}
