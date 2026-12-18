import { describe, expect, it } from "vitest";
import type { CompanyVerificationView } from "./company-verification-text";
import { acraEntityStatusText } from "./acra-entity-status-text";

// A verification record with the parts given; everything else empty.
const verification = (over: Partial<CompanyVerificationView>) =>
  ({ acra: null, bizfile: null, checked: { acra: true, bizfile: true }, ...over }) as unknown as CompanyVerificationView;

describe("acraEntityStatusText", () => {
  it("uses ACRA's own status when an ACRA record is held", () => {
    const acra = { entityStatus: "STRUCK_OFF", dataAsOf: new Date("2026-01-05T00:00:00Z") };
    expect(acraEntityStatusText("LIVE", verification({ acra: acra as never })).value).toBe("Struck off");
  });

  it("uses the company's status when a BizFile was saved and there is no ACRA record", () => {
    const bizfile = { at: new Date("2026-01-05T00:00:00Z") };
    expect(acraEntityStatusText("LIVE", verification({ bizfile })).value).toBe("Live");
  });

  it("says Not available, and the tooltip says Not verified, with neither source and both checked", () => {
    const result = acraEntityStatusText("LIVE", verification({}));
    expect(result.value).toBe("Not available");
    expect(result.tooltip.startsWith("Not verified")).toBe(true);
  });

  it("says Not available, and the tooltip says Not checked, when ACRA could not be read", () => {
    const result = acraEntityStatusText("LIVE", verification({ checked: { acra: false, bizfile: true } as never }));
    expect(result.value).toBe("Not available");
    expect(result.tooltip.startsWith("Not checked")).toBe(true);
  });
});
