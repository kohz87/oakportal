import { buildEnvelopeListHref } from "./envelope-list-href";
import { readEnvelopeListParams } from "./read-envelope-list-params";

const LIST_HREF = "/documents/esigning";

// The return address of an envelope page. Only our own list address is accepted, with its own query; anything else goes to the
// plain list. The query is read and rebuilt, so the address is always one the list understands.
export function envelopeListBackHref(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined || (value !== LIST_HREF && !value.startsWith(LIST_HREF + "?"))) return LIST_HREF;
  const hashAt = value.indexOf("#");
  const bare = hashAt === -1 ? value : value.slice(0, hashAt);
  const query = bare.slice(LIST_HREF.length + 1);
  return buildEnvelopeListHref(readEnvelopeListParams(Object.fromEntries(new URLSearchParams(query))));
}
