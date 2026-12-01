import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BLANK_EXTRA_DEFAULTS } from "../_lib/company-form-defaults";
import type { CompanyFormDefaults } from "../_lib/company-types";
import { CompanyFormCapitalFields } from "./CompanyFormCapitalFields";

describe("paid-up capital and issued shares go together", () => {
  const render = (patch: Partial<CompanyFormDefaults>, showShares: boolean) =>
    renderToStaticMarkup(<CompanyFormCapitalFields values={{ ...({} as CompanyFormDefaults), ...BLANK_EXTRA_DEFAULTS, ...patch }} errors={undefined} editing={false} showShares={showShares} />);
  it("marks neither as required while both are blank", () => {
    const html = render({}, true);
    expect(html).not.toContain("required");
  });
  it("marks the shares as required when an amount is there, and shows them even when they were folded away", () => {
    const html = render({ capAmount: "1000.00" }, false);
    expect(html).toContain('name="capShares"');
    expect(html).toMatch(/required=""[^>]*name="capShares"/);
    expect(html).not.toMatch(/required=""[^>]*name="capAmount"/);
  });
  it("marks the amount as required when shares are there", () => {
    const html = render({ capShares: "1000" }, true);
    expect(html).toMatch(/required=""[^>]*name="capAmount"/);
  });
  it("keeps the shares as a hidden field while they are folded away and nothing is typed", () => {
    expect(render({}, false)).toContain('type="hidden" name="capShares"');
  });
});
