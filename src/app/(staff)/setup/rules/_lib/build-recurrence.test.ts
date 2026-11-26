import { describe, expect, it } from "vitest";
import { buildRecurrence } from "./build-recurrence";

describe("buildRecurrence", () => {
  it("builds the plain kinds with the schema version", () => {
    expect(buildRecurrence({ kind: "ANNUALLY", interval: "1" })).toEqual({ schemaVersion: 1, kind: "ANNUALLY" });
    expect(buildRecurrence({ kind: "ONE_TIME", interval: "1" })).toEqual({ schemaVersion: 1, kind: "ONE_TIME" });
  });
  it("builds CUSTOM with a month interval", () => {
    expect(buildRecurrence({ kind: "CUSTOM", interval: "3" })).toEqual({ schemaVersion: 1, kind: "CUSTOM", interval: 3, unit: "MONTH" });
  });
  it("keeps a non-default interval the rule already had", () => {
    expect(buildRecurrence({ kind: "MONTHLY", interval: "3" })).toEqual({ schemaVersion: 1, kind: "MONTHLY", interval: 3 });
  });
});
