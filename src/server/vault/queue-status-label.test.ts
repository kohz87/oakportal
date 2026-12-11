import { describe, expect, it } from "vitest";
import { queueStatusLabel } from "./queue-status-label";

describe("queueStatusLabel", () => {
  it("maps pipeline states onto the four queue labels", () => {
    expect(queueStatusLabel("UPLOADED")).toBe("Queued");
    expect(queueStatusLabel("PROCESSING")).toBe("Processing");
    expect(queueStatusLabel("EXTRACTION_DONE")).toBe("Pending review");
    expect(queueStatusLabel("DEAD_LETTER")).toBe("Failed");
    expect(queueStatusLabel("FILED_NOT_READ")).toBe("Filed, not read");
  });

  it("reads Approved once the reading of a file waiting for review is approved", () => {
    expect(queueStatusLabel("EXTRACTION_DONE", "APPROVED")).toBe("Approved");
    expect(queueStatusLabel("EXTRACTION_DONE", "IN_REVIEW")).toBe("Pending review");
    expect(queueStatusLabel("FAILED_PERMANENT", "APPROVED")).toBe("Failed");
    expect(queueStatusLabel("FILED_NOT_READ", "APPROVED")).toBe("Filed, not read");
  });
});
