import { describe, expect, it } from "vitest";
import { inferFieldType } from "./infer-field-type";

describe("inferFieldType", () => {
  it("reads the type from the key or the label", () => {
    expect(inferFieldType("custom.agm_date", "AGM date")).toBe("date");
    expect(inferFieldType("custom.agm_time", "AGM time")).toBe("time");
    expect(inferFieldType("custom.issue_price", "Issue price")).toBe("currency");
    expect(inferFieldType("custom.directors_fees", "Directors fees")).toBe("currency");
    expect(inferFieldType("custom.allotment_shares", "Allotment shares")).toBe("number");
    expect(inferFieldType("custom.total", "Total (S$)")).toBe("currency");
    expect(inferFieldType("resolution.items", "Resolutions")).toBe("textarea");
  });

  it("keeps everything else as text", () => {
    expect(inferFieldType("custom.certificate_no", "Certificate no")).toBe("text");
    expect(inferFieldType("custom.agm_venue", "AGM venue")).toBe("text");
    expect(inferFieldType("custom.mandate", "Mandate")).toBe("text");
  });
});
