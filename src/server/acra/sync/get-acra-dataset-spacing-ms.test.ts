import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getAcraDatasetSpacingMs } from "./get-acra-dataset-spacing-ms";
import { getAcraPollBackoffMs } from "./get-acra-poll-backoff-ms";

describe("request spacing", () => {
  beforeEach(() => {
    delete process.env.ACRA_SYNC_SLEEP_MS;
  });
  afterEach(() => {
    delete process.env.ACRA_SYNC_SLEEP_MS;
  });

  it("is 3 s between datasets with a key and 13 s without", () => {
    expect(getAcraDatasetSpacingMs(true)).toBe(3_000);
    expect(getAcraDatasetSpacingMs(false)).toBe(13_000);
    expect(getAcraPollBackoffMs()).toBe(10_000);
  });

  it("is replaced by ACRA_SYNC_SLEEP_MS, and a bad value is ignored", () => {
    process.env.ACRA_SYNC_SLEEP_MS = "0";
    expect(getAcraDatasetSpacingMs(true)).toBe(0);
    expect(getAcraDatasetSpacingMs(false)).toBe(0);
    expect(getAcraPollBackoffMs()).toBe(0);

    process.env.ACRA_SYNC_SLEEP_MS = "soon";
    expect(getAcraDatasetSpacingMs(false)).toBe(13_000);
    process.env.ACRA_SYNC_SLEEP_MS = "-5";
    expect(getAcraDatasetSpacingMs(true)).toBe(3_000);
  });
});
