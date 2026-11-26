import Link from "next/link";
import { buildEnvelopeListHref } from "../_lib/envelope-list-href";
import type { EnvelopeListParams } from "../_lib/read-envelope-list-params";

export interface EsigningPagerProps {
  params: EnvelopeListParams;
  total: number;
  pageSize: number;
  shown: number;
}

// Previous and next links under the list, shown only when the list has more than one page.
export function EsigningPager({ params, total, pageSize, shown }: EsigningPagerProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <p className="foot-note">
      Showing {shown} of {total} envelopes.{" "}
      {params.page > 1 ? <Link href={buildEnvelopeListHref(params, { page: params.page - 1 })}>Previous page</Link> : null}{" "}
      {params.page < pages ? <Link href={buildEnvelopeListHref(params, { page: params.page + 1 })}>Next page</Link> : null}
    </p>
  );
}
