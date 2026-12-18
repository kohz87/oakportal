import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CompanyEditSsicRow } from "./CompanyEditSsicRow";
import type { CompanyEditDefaults } from "../_lib/company-types";

vi.mock("../actions/search-ssic-action", () => ({ searchSsicAction: vi.fn(async () => []) }));

const values = {
  primarySsicCode: "62011",
  primarySsicDescription: "Software development",
  secondarySsicCode: "99999",
  secondarySsicDescription: "Not in any list",
} as CompanyEditDefaults;

describe("CompanyEditSsicRow", () => {
  it("shows the stored primary code in its box and its description beside it", () => {
    const html = renderToStaticMarkup(<CompanyEditSsicRow kind="primary" values={values} errors={undefined} />);
    expect(html).toContain('name="primarySsicCode"');
    expect(html).toContain('value="62011"');
    expect(html).toContain('name="primarySsicDescription"');
    expect(html).toContain('value="Software development"');
  });

  it("keeps a stored secondary code that is not in any list as it is", () => {
    const html = renderToStaticMarkup(<CompanyEditSsicRow kind="secondary" values={values} errors={undefined} />);
    expect(html).toContain('name="secondarySsicCode"');
    expect(html).toContain('value="99999"');
  });
});
