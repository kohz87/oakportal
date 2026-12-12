import { describe, expect, it } from "vitest";
import { removedFileMessage } from "./removed-file-message";

describe("removedFileMessage", () => {
  it("mentions the report only when there is one", () => {
    expect(removedFileMessage({ dryRunReport: null, finalReport: null })).toBe("File removed.");
    expect(removedFileMessage({ dryRunReport: { ok: true }, finalReport: null })).toBe("File removed. The report is kept.");
    expect(removedFileMessage({ dryRunReport: null, finalReport: { ok: true } })).toBe("File removed. The report is kept.");
  });
});
