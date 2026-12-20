// The metadata of one made-up response: the user agent and locale on every row, the review status and tags, and any extra
// metadata the definition gives (name check results, incorporation). The AI review is added by the caller.
import { UX_USER_AGENT, type UxResponse } from "./ux-form-types";

export function buildResponseMetadata(row: UxResponse): Record<string, unknown> {
  const metadata: Record<string, unknown> = {
    ...(row.metadata ?? {}),
    userAgent: UX_USER_AGENT,
    locale: row.locale,
    responseReviewStatus: row.reviewStatus,
  };
  if (row.tags && row.tags.length > 0) metadata.responseTags = [...row.tags];
  return metadata;
}
