import type { IssuedMenuItem } from "../_components/issued-menu-item";
import type { EnvelopeView } from "./envelope-types";
import { issuedFiles } from "./issued-files";

// One menu entry per issued file (signed copy or certificate), named as on the files card: a shortened label that keeps
// the end of the file name, and the whole name for the accessible name.
export function issuedMenuItems(envelope: EnvelopeView): IssuedMenuItem[] {
  return issuedFiles(envelope).map(({ id, label, fullName, title, href }) => ({ id, label, fullName, title, href }));
}
