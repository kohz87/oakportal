import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormNameCheckControl } from "./PublicFormNameCheckControl";
import { PublicFormNameCheckResult } from "./PublicFormNameCheckResult";

// A made-up company name question. Built as the public form reads it: only the fields the control uses.
const field = {
  id: "field-test",
  key: "company_name",
  type: "COMPANY_NAME_CHECK",
  label: "Proposed company name",
  placeholder: "e.g. Harbourline Trading",
  isRequired: true,
  isReadOnly: false,
  validation: { nameCheckMode: "advisory" },
} as unknown as PublicFormField;

const aria = {};

describe("PublicFormNameCheckControl", () => {
  it("draws a plain name box with the answer's own name, so the answer is posted with no script", () => {
    const html = renderToStaticMarkup(<PublicFormNameCheckControl field={field} value="ZZUXTEST" id="f-company_name" aria={aria} checkUrl={"/f/x/name-check"} />);
    expect(html).toContain('name="answer:company_name"');
    expect(html).toContain('value="ZZUXTEST"');
    expect(html).toContain('placeholder="e.g. Harbourline Trading"');
    expect(html).toContain("required");
  });

  it("draws no check button before the page has loaded, so the no-script page shows none", () => {
    const html = renderToStaticMarkup(<PublicFormNameCheckControl field={field} value="" id="f-company_name" aria={aria} checkUrl={"/f/x/name-check"} />);
    expect(html).not.toContain("Check name");
    expect(html).not.toContain("<button");
  });

  it("never makes a submit button", () => {
    const html = renderToStaticMarkup(<PublicFormNameCheckControl field={field} value="" id="f-company_name" aria={aria} checkUrl={"/f/x/name-check"} />);
    expect(html).not.toContain('type="submit"');
  });

  it("keeps a live region for the result, present even before any check", () => {
    const html = renderToStaticMarkup(<PublicFormNameCheckControl field={field} value="" id="f-company_name" aria={aria} checkUrl={"/f/x/name-check"} />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
  });
});

describe("PublicFormNameCheckResult", () => {
  const warning = {
    name: "ZZUXTEST CONSULTING",
    available: false,
    assessment: "IDENTICAL" as const,
    checkedAt: "2026-12-22T00:00:00.000Z",
    dataAsOf: "2026-12-21T04:00:00.000Z",
    records: [{ uen: "T00000040Z", entityName: "ZZUXTEST CONSULTING PTE. LTD.", entityStatus: "Live Company", matchType: "IDENTICAL" as const }],
    reasonCodes: ["IDENTICAL_AFTER_ACRA_NORMALIZATION"],
  };

  it("says nothing before a check", () => {
    expect(renderToStaticMarkup(<PublicFormNameCheckResult result={null} />)).toBe('<div class="pub-name-check-result" role="status" aria-live="polite"></div>');
  });

  it("shows the outcome, the reason, the matching company and the register date in plain words", () => {
    const html = renderToStaticMarkup(<PublicFormNameCheckResult result={warning} />);
    expect(html).toContain("An identical or equivalent registered name was found.");
    expect(html).toContain("The name matches an existing name once suffixes and common words are ignored.");
    expect(html).toContain("ZZUXTEST CONSULTING PTE. LTD.");
    expect(html).toContain("T00000040Z");
    expect(html).toContain("identical");
    expect(html).toContain("Register data as of 21 Dec 2026");
  });

  it("says the check is not available, and never says the name is free", () => {
    const html = renderToStaticMarkup(<PublicFormNameCheckResult result={{ ...warning, assessment: "UNAVAILABLE", records: [], reasonCodes: ["CHECK_UNAVAILABLE"], dataAsOf: null }} />);
    expect(html).toContain("The check is not available now. You can continue.");
    expect(html).not.toContain("No matching registered name");
  });
});
