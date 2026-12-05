export type UpdateStatus = "up_to_date" | "update_available" | "ahead" | "no_releases" | "unavailable" | "unknown_version" | "off";

/** Why a request failed, in the terms the page explains. */
export type FailureKind = "not_found" | "rate_limited" | "other";

export interface UpdateCheck {
  status: UpdateStatus;
  /** One plain-English line for the status ("Version 0.3.0 is available"). */
  message: string;
  /** ISO time of the answer. */
  checkedAt: string;
  current: { version: string; commit: string | null; builtAt: string | null };
  /** The highest release known, kept from the last good check when the newest check failed. */
  latest: { version: string; tag: string; url: string } | null;
}

/** What the update check needs from the network; tests pass their own, so they never touch it. */
export type UpdateFetcher = (
  url: string,
  init: { headers: Record<string, string>; signal: AbortSignal; redirect: "error"; credentials: "omit"; cache: "no-store" },
) => Promise<Pick<Response, "ok" | "status" | "headers" | "body">>;

export const UNAVAILABLE_MESSAGE = "Couldn't reach GitHub. Try again later.";
