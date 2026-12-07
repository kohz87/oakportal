import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { askScorePollDelay } from "@/components/shell/ask-score/ask-score-poll-delay";
import { ASK_SCORE_TIMING } from "@/components/shell/ask-score/ask-score-timing";
import { isSearchStale } from "@/components/ui/is-search-stale";
import { TaskStatus } from "@/generated/prisma/client";
import { REMEMBER_SESSION_TTL_MS, SESSION_TTL_MS } from "@/lib/auth/session-ttl";
import { sessionTtlFor } from "@/lib/auth/session-ttl-for";
import { resumeTargetStatus } from "./resume-target-status";

// Regression properties: Resume returned a task to the wrong status, Ask Score polled for ever (or for a question that cannot be answered),
// "Keep me signed in" lasted the wrong time, and the search box showed old results as if they were current.
const statuses = Object.values(TaskStatus);

describe("resumeTargetStatus", () => {
  it("only ever completes a task whose stages are all done, and always reaches done when they are", () => {
    fc.assert(
      fc.property(fc.constantFrom(...statuses), fc.option(fc.constantFrom(...statuses), { nil: null }), (derived, previous) => {
        const target = resumeTargetStatus(derived, previous);
        expect(target === TaskStatus.COMPLETED).toBe(derived === TaskStatus.COMPLETED);
        if (derived === TaskStatus.IN_PROGRESS) expect(target).toBe(TaskStatus.IN_PROGRESS);
        if (previous === TaskStatus.IN_PROGRESS && derived !== TaskStatus.COMPLETED) expect(target).toBe(TaskStatus.IN_PROGRESS);
      }),
      { numRuns: 200 },
    );
  });
});

describe("askScorePollDelay", () => {
  const NOW = new Date("2026-11-30T03:15:00Z");
  const unanswered = (ageMs: number) => ({ answer: null, createdAt: new Date(NOW.getTime() - ageMs), delivery: null, sendingAt: null });
  const T = ASK_SCORE_TIMING;
  it("stops for good after 15 minutes of watching or five failed loads in a row", () => {
    fc.assert(
      fc.property(fc.integer({ min: T.staleMs, max: T.staleMs * 4 }), fc.integer({ min: T.maxFailures, max: 40 }), fc.integer({ min: 0, max: 100_000 }), (watchedMs, failures, age) => {
        expect(askScorePollDelay({ turns: [unanswered(age)], now: NOW, watchedMs, failures: 0 })).toBeNull();
        expect(askScorePollDelay({ turns: [unanswered(age)], now: NOW, watchedMs: 0, failures })).toBeNull();
      }),
      { numRuns: 100 },
    );
  });
  it("retries a failed load on the backoff, and polls a young unanswered question on the fast or slow beat", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: T.maxFailures - 1 }), fc.integer({ min: 0, max: T.staleMs - 1 }), (failures, age) => {
        expect(askScorePollDelay({ turns: [unanswered(age)], now: NOW, watchedMs: 0, failures })).toBe(T.backoffMs[Math.min(failures, T.backoffMs.length) - 1]);
        expect([T.fastMs, T.slowMs]).toContain(askScorePollDelay({ turns: [unanswered(age)], now: NOW, watchedMs: 0, failures: 0 }));
      }),
      { numRuns: 100 },
    );
  });
  it("has nothing to wait for when every question is answered or too old", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 100_000 }), fc.integer({ min: T.staleMs, max: T.staleMs * 5 }), (age, old) => {
        const answered = { ...unanswered(age), answer: "done" };
        expect(askScorePollDelay({ turns: [answered, unanswered(old)], now: NOW, watchedMs: 0, failures: 0 })).toBeNull();
      }),
      { numRuns: 60 },
    );
  });
});

describe("sessionTtlFor", () => {
  it("is 14 days only when the person ticked Keep me signed in, otherwise 12 hours", () => {
    fc.assert(fc.property(fc.boolean(), (remember) => { expect(sessionTtlFor(remember)).toBe(remember ? REMEMBER_SESSION_TTL_MS : SESSION_TTL_MS); }));
    expect(REMEMBER_SESSION_TTL_MS).toBe(14 * 24 * 60 * 60 * 1000);
    expect(SESSION_TTL_MS).toBe(12 * 60 * 60 * 1000);
  });
});

describe("isSearchStale", () => {
  it("is stale while the box and the address differ (spaces at the ends aside) or while loading, and fresh otherwise", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 8 }), fc.string({ maxLength: 8 }), fc.boolean(), (typed, address, loading) => {
        expect(isSearchStale(typed, address, loading)).toBe(typed.trim() !== address.trim() || loading);
        expect(isSearchStale(" " + typed + " ", typed, false)).toBe(false);
      }),
      { numRuns: 200 },
    );
  });
});
