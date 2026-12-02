import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WizardMasterStep } from "./WizardMasterStep";

const keys = ["custom.agm_time", "custom.agm_venue"];

describe("WizardMasterStep badge", () => {
  it("says Fix 1 field when the AGM time is not a time", () => {
    const html = renderToStaticMarkup(<WizardMasterStep keys={keys} values={{ "custom.agm_time": "abc" }} problems={{ "custom.agm_time": "Enter a time like 14:00 or 2:30pm." }} onChange={() => undefined} />);
    expect(html).toContain("Fix 1 field");
    expect(html).not.toContain(">Ready<");
  });
  it("says Ready when only an optional value is blank", () => {
    const html = renderToStaticMarkup(<WizardMasterStep keys={keys} values={{ "custom.agm_time": "2:30 pm", "custom.agm_venue": "" }} onChange={() => undefined} />);
    expect(html).toContain(">Ready<");
    expect(html).not.toContain("Missing data");
    expect(html).not.toContain("Fix ");
  });
});
