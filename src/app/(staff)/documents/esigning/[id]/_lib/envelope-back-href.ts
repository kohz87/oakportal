import { safeBackHref } from "@/lib/surface/safe-back-href";
import { envelopeListBackHref } from "../../_lib/envelope-list-back-href";

const LIST_HREF = "/documents/esigning";

// Where the Back button of an envelope page goes: the page that opened it, when that is a path inside the portal and not
// the e-signing area itself (a company page, say). Otherwise the list, with the list's tab, search, sort and page kept and
// this envelope's row in view.
export function envelopeBackHref(raw: string | string[] | undefined, envelopeId: string): string {
  // Opened from nowhere in particular (a notification, a link): the plain list, with no row to bring into view.
  if (raw === undefined) return LIST_HREF;
  const portal = safeBackHref(raw, "");
  if (portal && !portal.startsWith(LIST_HREF)) return portal;
  return envelopeListBackHref(raw) + "#row-" + envelopeId;
}
