import { describe, expect, it } from "vitest";
import { withMasterValues } from "./with-master-values";

describe("withMasterValues", () => {
  it("fills missing keys from the batch and ignores derived keys", () => {
    const merged = withMasterValues(
      { "meeting.venue": "Harbourline boardroom", "company.name": "Typed name" },
      { company: { name: "Kopi Lane Holdings Pte Ltd" } },
    );
    expect(merged).toEqual({
      "meeting.venue": "Harbourline boardroom",
      company: { name: "Kopi Lane Holdings Pte Ltd" },
    });
  });

  it("ignores values that are not text", () => {
    expect(withMasterValues(["x"], {})).toEqual({});
    expect(withMasterValues({ a: 3 }, {})).toEqual({});
  });
});
