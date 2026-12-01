import { describe, expect, it } from "vitest";
import { NO_HISTORY_TEXT } from "./no-history-text";

describe("NO_HISTORY_TEXT", () => {
  it("tells the person history before an import is not available", () => {
    expect(NO_HISTORY_TEXT).toContain("before this record was imported isn't available");
  });
});
