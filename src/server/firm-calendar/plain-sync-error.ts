import { ConflictError } from "@/lib/errors";
import { GraphError } from "@/lib/graph/graph-error";
import { microsoft365RefusalText } from "@/server/connectors/microsoft-365-refusal-text";
import { TAG_NOT_RETURNED } from "./calendar-constants";

// A refused or failed Graph call becomes a plain message for the button and the job log (status and fixed words only). Any other error is returned as it is.
export function plainSyncError(err: unknown): unknown {
  if (!(err instanceof GraphError)) return err;
  if (err.code === TAG_NOT_RETURNED) {
    return new ConflictError("Calendar sync stopped: Microsoft 365 did not return the marker Oakportal uses to tell its own events apart. Nothing was changed. See \"First live check\" in the Microsoft 365 setup guide.");
  }
  const text = microsoft365RefusalText(err, {
    400: "Microsoft Graph did not accept the request. If the connection test fails too, check the tenant ID, client ID and client secret.",
    401: "check the client ID and client secret (it may have expired).",
    403: "the app has no access to this mailbox's calendar.",
    404: "the mailbox was not found. Check the address.",
    429: "Microsoft is slowing the requests down. The next run carries on.",
    503: "Microsoft Graph is busy. The next run carries on.",
  });
  return new ConflictError("Calendar sync " + text);
}
