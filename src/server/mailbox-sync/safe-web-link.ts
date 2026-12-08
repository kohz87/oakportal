import { clipText } from "./clip-text";
import { MAX_WEB_URL_LENGTH } from "./mailbox-sync-constants";

// A link to open the mail in Outlook: https only, and short enough for its column. Anything else is left out.
export function safeWebLink(value: string | null | undefined): string | null {
  const link = clipText(value, MAX_WEB_URL_LENGTH + 1);
  if (link === null || link.length > MAX_WEB_URL_LENGTH) return null;
  try {
    return new URL(link).protocol === "https:" ? link : null;
  } catch {
    return null;
  }
}
