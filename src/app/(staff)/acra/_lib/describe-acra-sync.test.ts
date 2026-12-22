import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { describeAcraSync } from "./describe-acra-sync";
import { isAcraSyncRunning } from "./is-acra-sync-running";
import { describeAcraSyncError } from "./describe-acra-sync-error";

const NOW = new Date("2026-11-27T12:00:00+08:00");
const done = new Date("2026-11-27T03:00:00+08:00");

describe("describeAcraSync", () => {
  it("says never synced when there is no state row", () => {
    expect(describeAcraSync(null, NOW)).toBe("Never synced");
  });

  it("says never synced when no sync has completed or started", () => {
    expect(describeAcraSync({ lastCompletedAt: null, entityCount: 0, lastError: null }, NOW)).toBe("Never synced");
  });

  it("shows the finish time, the data day and the entity count", () => {
    const state = { collectionLastUpdatedAt: "2026-11-26T10:00:00Z", lastCompletedAt: done, entityCount: 412, lastError: null };
    expect(describeAcraSync(state, NOW)).toBe("Last finished 27 Nov 2026, 03:00 · data as of 26 Nov 2026 · 412 entities");
    expect(describeAcraSync({ ...state, entityCount: 470426 }, NOW)).toContain("· 470,426 entities");
  });

  it("shows the Singapore day of the data, not the UTC day", () => {
    const state = { collectionLastUpdatedAt: "2026-11-26T18:00:00Z", lastCompletedAt: done, entityCount: 3, lastError: null };
    expect(describeAcraSync(state, NOW)).toContain("data as of 27 Nov 2026");
  });

  it("leaves out the data day when it is missing or not a date", () => {
    for (const collectionLastUpdatedAt of [null, undefined, "", "not a date"]) {
      expect(describeAcraSync({ collectionLastUpdatedAt, lastCompletedAt: done, entityCount: 3, lastError: null }, NOW)).toBe(
        "Last finished 27 Nov 2026, 03:00 · 3 entities",
      );
    }
  });

  it("shows a running sync, with the last finished one when there is one", () => {
    const started = new Date("2026-11-27T11:50:00+08:00");
    const beat = new Date("2026-11-27T11:59:00+08:00");
    expect(describeAcraSync({ lastStartedAt: started, lockHeartbeatAt: beat, lastCompletedAt: null, entityCount: 0, lastError: null }, NOW)).toBe("Sync running since 27 Nov 2026, 11:50");
    expect(describeAcraSync({ lastStartedAt: started, lockHeartbeatAt: beat, lastCompletedAt: done, entityCount: 7, lastError: null }, NOW)).toBe(
      "Sync running since 27 Nov 2026, 11:50 · Last finished 27 Nov 2026, 03:00 · 7 entities",
    );
  });

  it("does not call a sync running when its heartbeat stopped more than 15 minutes ago, however recently it started", () => {
    const state = { lastStartedAt: new Date("2026-11-27T11:50:00+08:00"), lockHeartbeatAt: new Date("2026-11-27T11:40:00+08:00"), lastCompletedAt: null, entityCount: 0, lastError: null };
    expect(isAcraSyncRunning(state, NOW)).toBe(false);
    expect(describeAcraSync(state, NOW)).toBe("Never synced");
  });

  it("is running exactly when the heartbeat is less than 15 minutes old", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 60 * 60 * 1000 }), (age) => {
        const state = { lockHeartbeatAt: new Date(NOW.getTime() - age), lastCompletedAt: null, entityCount: 0, lastError: null };
        expect(isAcraSyncRunning(state, NOW)).toBe(age < 15 * 60 * 1000);
      }),
    );
  });

  it("is not running with no heartbeat, whatever lastStartedAt says", () => {
    expect(isAcraSyncRunning({ lastStartedAt: new Date(NOW.getTime() - 1000), lastCompletedAt: null, entityCount: 0, lastError: null }, NOW)).toBe(false);
    expect(isAcraSyncRunning(null, NOW)).toBe(false);
  });
  it("says how many companies the last sync updated, and nothing before there is a count", () => {
    const base = { lastCompletedAt: new Date("2026-12-21T12:04:00+08:00"), entityCount: 412, lastError: null };
    expect(describeAcraSync({ ...base, companiesUpdated: 3 })).toContain("412 entities · 3 companies updated");
    expect(describeAcraSync({ ...base, companiesUpdated: 1 })).toContain("1 company updated");
    expect(describeAcraSync({ ...base, companiesUpdated: 0 })).toContain("0 companies updated");
    expect(describeAcraSync({ ...base, companiesUpdated: null })).not.toContain("updated");
    expect(describeAcraSync(base)).not.toContain("updated");
  });
});

describe("describeAcraSyncError", () => {
  it("is null when there is no error", () => {
    expect(describeAcraSyncError(null, true)).toBeNull();
    expect(describeAcraSyncError({ lastCompletedAt: done, entityCount: 1, lastError: null }, true)).toBeNull();
    expect(describeAcraSyncError({ lastCompletedAt: done, entityCount: 1, lastError: "  " }, true)).toBeNull();
  });

  it("says the sync did not finish and that old records are kept", () => {
    const text = describeAcraSyncError({ lastCompletedAt: done, entityCount: 1, lastError: "timeout" }, true, NOW);
    expect(text).toBe("The last sync did not finish: timeout. The earlier records are kept. Try Sync now again.");
  });

  it("sends people who cannot press Sync now to an admin", () => {
    const text = describeAcraSyncError({ lastCompletedAt: done, entityCount: 1, lastError: "timeout" }, false, NOW);
    expect(text).toBe("The last sync did not finish: timeout. The earlier records are kept. Ask an admin to run Sync now again.");
  });

  it("shows nothing while a new sync is running", () => {
    const state = { lockHeartbeatAt: new Date(NOW.getTime() - 60_000), lastCompletedAt: done, entityCount: 1, lastError: "timeout" };
    expect(describeAcraSyncError(state, true, NOW)).toBeNull();
  });

  it("does not double the full stop", () => {
    expect(describeAcraSyncError({ lastCompletedAt: null, entityCount: 0, lastError: "A dataset failed." }, true)).toContain("failed. The earlier");
  });
});

describe("describeAcraSyncError after a run refused for a drop in records", () => {
  const total = { dataset: null, previous: 4000, kept: 1200 };
  const refused = { lastCompletedAt: done, entityCount: 4000, lastError: "The download held far fewer records than the copy on file, so nothing was replaced.", refusedDrops: [total] };

  it("shows both counts and points to Accept the smaller register instead of Sync now", () => {
    const text = describeAcraSyncError(refused, true, NOW)!;
    expect(text).toContain("The register on file had 4,000 records; the download kept 1,200.");
    expect(text).toContain("Accept the smaller register");
    expect(text).not.toContain("Try Sync now again");
    expect(text).toContain("The earlier records are kept.");
  });

  it("names the dataset when only one fell, and sends a person without acra:update to an admin", () => {
    const one = describeAcraSyncError({ ...refused, refusedDrops: [{ dataset: "D", previous: 40, kept: 3 }] }, false, NOW)!;
    expect(one).toContain("Dataset D had 40 records; the download kept 3.");
    expect(one).toContain("Ask an admin");
  });

  // Regression: only the first shrunken dataset was shown, and a drop of the whole register hid the datasets that fell.
  it("lists every drop, the whole register and each dataset", () => {
    const text = describeAcraSyncError({ ...refused, refusedDrops: [total, { dataset: "D", previous: 40, kept: 3 }, { dataset: "Others", previous: 90, kept: 20 }] }, true, NOW)!;
    expect(text).toContain("The register on file had 4,000 records; the download kept 1,200.");
    expect(text).toContain("Dataset D had 40 records; the download kept 3.");
    expect(text).toContain("Dataset Others had 90 records; the download kept 20.");
  });

  // Regression: a dataset that fell to no kept rows was treated as "nothing refused", so the page showed no counts and no button.
  it("shows a dataset that kept none", () => {
    const text = describeAcraSyncError({ ...refused, refusedDrops: [{ dataset: "D", previous: 40, kept: 0 }] }, true, NOW)!;
    expect(text).toContain("Dataset D had 40 records; the download kept 0.");
    expect(text).toContain("Accept the smaller register");
    expect(text).not.toContain("Try Sync now again");
  });

  it("keeps the plain wording for any other failure", () => {
    expect(describeAcraSyncError({ ...refused, lastError: "ACRA did not answer", refusedDrops: null }, true, NOW)).toContain("Try Sync now again.");
    expect(describeAcraSyncError({ ...refused, refusedDrops: [] }, true, NOW)).toContain("Try Sync now again.");
  });
});
