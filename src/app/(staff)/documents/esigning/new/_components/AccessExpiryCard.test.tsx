import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { AccessExpiryCard } from "./AccessExpiryCard";

const delivery = initialWizardState(null, null).delivery;
const html = (patch: Partial<typeof delivery>) => renderToStaticMarkup(<AccessExpiryCard delivery={{ ...delivery, ...patch }} onChange={() => {}} />);

describe("AccessExpiryCard", () => {
  it("shows the fixed date of an older draft as its own choice, with the time and SGT", () => {
    const out = html({ expiryDays: -1, fixedExpiresAt: "2099-12-15T06:00:00.000Z" });
    expect(out).toContain('<option value="-1" selected="">Fixed date: 15 Dec 2099, 14:00 SGT</option>');
    expect(out).not.toContain("This date has passed");
  });
  it("says when that date has passed", () => {
    expect(html({ expiryDays: -1, fixedExpiresAt: "2020-01-01T06:00:00.000Z" })).toContain("This date has passed. Choose a new expiry before sending.");
  });
  it("shows a saved number of days outside the usual choices", () => {
    expect(html({ expiryDays: 21 })).toContain('<option value="21" selected="">21 days</option>');
  });
});
