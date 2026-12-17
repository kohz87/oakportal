import { describe, expect, it } from "vitest";
import type { BulkOutcome } from "@/server/generation/run-bulk-generated-documents";
import { bulkResultText } from "./bulk-result-text";

const row = (outcome: BulkOutcome["outcome"], reason: string | null = null): BulkOutcome => ({
  id: Math.random().toString(36),
  title: "ZZ UX TEST",
  outcome,
  reason,
  link: null,
});

describe("bulkResultText", () => {
  it("counts the done ones", () => {
    expect(bulkResultText("archive", [row("done"), row("done"), row("done")])).toBe("3 archived");
  });

  it("names the one reason when every skip shares it", () => {
    expect(bulkResultText("archive", [row("done"), row("done"), row("done"), row("skipped", "already archived")])).toBe(
      "3 archived, 1 skipped: already archived",
    );
  });

  it("only counts skips when their reasons differ", () => {
    expect(bulkResultText("finalise", [row("done"), row("skipped", "archived"), row("skipped", "already finalized")])).toBe(
      "1 finalized, 2 skipped",
    );
  });

  it("adds refusals at the end", () => {
    expect(bulkResultText("delete", [row("done"), row("refused", "Used by the envelope")])).toBe("1 deleted, 1 refused");
  });

  it("starts with zero when nothing was done", () => {
    expect(bulkResultText("unarchive", [row("skipped", "not archived")])).toBe("0 unarchived, 1 skipped: not archived");
  });
});
