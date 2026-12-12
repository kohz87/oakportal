import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { ReviewSummaryCard } from "./ReviewSummaryCard";

const state = initialWizardState(null, null);
const html = (patch: Partial<typeof state.delivery>) =>
  renderToStaticMarkup(<ReviewSummaryCard state={{ ...state, delivery: { ...state.delivery, ...patch } }} sharePointOn={false} />);

describe("ReviewSummaryCard expiry", () => {
  afterEach(() => void vi.useRealTimers());

  it("counts the days from sending and gives the cutoff if sent now", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-12T02:00:00Z"));
    expect(html({ expiryDays: 7 })).toContain("7 days after sending (19 Dec 2026, 10:00 SGT if sent now)");
  });
  it("says when a fixed date has passed", () => {
    expect(html({ expiryDays: -1, fixedExpiresAt: "2020-01-01T06:00:00.000Z" })).toContain("1 Jan 2020, 14:00 SGT. This date has passed");
  });

  it("names each reminder that can send, on its own or together", () => {
    const on = { method: "email" as const, remindersOn: true, expiryDays: 7, remindBeforeDays: 5 };
    expect(html(on)).toContain("Every 3 days, up to 5, and once 5 days before expiry");
    expect(html({ ...on, remindersOn: false })).toContain("Once 5 days before expiry");
    expect(html({ ...on, expiryDays: 0 })).not.toContain("before expiry");
    expect(html({ ...on, remindBeforeDays: null })).not.toContain("before expiry");
    expect(html({ ...on, method: "link" })).toContain("None: a manual link gets no reminder emails");
    expect(html({ ...on, method: "link" })).not.toContain("before expiry");
  });
});
