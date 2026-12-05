import { logger } from "@/lib/log/logger";
import type { BuildInfo } from "./build-info";
import { failureKindOf } from "./failure-kind-of";
import { failureReasonOf } from "./failure-reason-of";
import { fetchReleaseTags, UPDATE_TIMEOUT_MS } from "./fetch-release-tags";
import { makeUpdateCheck } from "./make-update-check";
import { parseReleaseTag } from "./parse-release-tag";
import type { UpdateSettings } from "./read-update-settings";
import type { FailureKind, UpdateCheck, UpdateFetcher } from "./update-check-types";

export interface UpdateCheckerOptions {
  settings: UpdateSettings;
  build: BuildInfo;
  fetcher: UpdateFetcher;
  clock?: () => number;
  timeoutMs?: number;
}

export interface UpdateChecker {
  /** The last answer, with no network. Null until a check has run (never null when checks are off or the version cannot be compared). */
  peek: () => UpdateCheck | null;
  /** Starts a check in the background when one is due (see the timings below). Never waits, never throws. */
  refreshIfStale: () => void;
  /** A "Check now": at most one real request a minute. fresh is false when the press got the saved answer instead. */
  checkNow: () => Promise<{ check: UpdateCheck | null; fresh: boolean }>;
}

const MIN_GAP_MS = 60_000;
const FRESH_MS = 60 * 60_000;
const BACKOFF_FIRST_MS = 30 * 60_000;
const BACKOFF_MAX_MS = 6 * 60 * 60_000;

// Remembers the last answer for this process. One request at a time, never two attempts within a minute. A good answer is
// fresh for an hour; after a failure the background waits 30 minutes, doubling up to 6 hours while it keeps failing, so a
// down or rate-limited GitHub is not hammered. A manual check ignores that wait (but not the one-minute gap). A failed check
// keeps the last good "latest release" but says it failed. A build whose version is not plain X.Y.Z never makes a request.
export function createUpdateChecker({ settings, build, fetcher, clock = Date.now, timeoutMs = UPDATE_TIMEOUT_MS }: UpdateCheckerOptions): UpdateChecker {
  const running = parseReleaseTag("v" + build.version);
  let last: UpdateCheck | null = null;
  let lastGoodLatest: UpdateCheck["latest"] = null;
  let attemptedAt: number | null = null;
  let nextAutoAt: number | null = null;
  let failures = 0;
  let loggedKey = "";
  let inflight: Promise<UpdateCheck> | null = null;
  const standing = (status: UpdateCheck["status"], message: string): UpdateCheck => ({
    status,
    message,
    checkedAt: new Date(clock()).toISOString(),
    current: { version: build.version, commit: build.commitShort, builtAt: build.builtAt },
    latest: null,
  });
  if (settings.warning) logger.warn(settings.warning);
  if (!settings.on) last = standing("off", "Update checks are switched off (" + settings.reason + ")");
  else if (!running) {
    last = standing("unknown_version", "This build's version (" + build.version + ") isn't a release number, so it can't be compared.");
  }
  const idle = last !== null;

  const start = (repo: string, parts: readonly number[]): Promise<UpdateCheck> => {
    attemptedAt = clock();
    inflight = (async () => {
      let tags: string[] | null = null;
      let failure: FailureKind = "other";
      let reason = "";
      try {
        tags = await fetchReleaseTags(repo, fetcher, timeoutMs);
      } catch (err) {
        failure = failureKindOf(err);
        reason = failureReasonOf(err);
      }
      const answer = makeUpdateCheck({ build, running: parts, repo, now: new Date(clock()), tags, failure, previousLatest: lastGoodLatest });
      if (tags === null) {
        failures += 1;
        nextAutoAt = clock() + Math.min(BACKOFF_FIRST_MS * 2 ** (failures - 1), BACKOFF_MAX_MS);
        const key = failure + ":" + reason;
        if (key !== loggedKey) logger.warn("Update check failed", { reason, kind: failure });
        loggedKey = key;
      } else {
        failures = 0;
        loggedKey = "";
        nextAutoAt = clock() + FRESH_MS;
        lastGoodLatest = answer.latest;
      }
      last = answer;
      return answer;
    })().finally(() => {
      inflight = null;
    });
    return inflight;
  };
  const tooSoon = () => attemptedAt !== null && clock() - attemptedAt < MIN_GAP_MS;

  return {
    peek: () => last,
    refreshIfStale: () => {
      if (idle || !settings.on || !running || inflight || tooSoon()) return;
      if (nextAutoAt === null || clock() >= nextAutoAt) void start(settings.repo, running);
    },
    checkNow: async () => {
      if (idle || !settings.on || !running) return { check: last, fresh: false };
      if (inflight) return { check: await inflight, fresh: true };
      if (tooSoon() && last) return { check: last, fresh: false };
      return { check: await start(settings.repo, running), fresh: true };
    },
  };
}
