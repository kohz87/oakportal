import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AgreementFormOptions } from "@/server/agreements/list-agreement-form-options";

vi.mock("../actions/create-agreement-action", () => ({ createAgreementAction: async () => null }));

const { NewAgreementForm } = await import("./NewAgreementForm");

const BASE: AgreementFormOptions = { defaultTemplateId: null, templates: [], variants: [], relatedCompanies: [], officers: [] } as unknown as AgreementFormOptions;
const missing = { id: "w1", name: "Engagement letter", wordTemplate: true, wordFileMissing: true };
const ready = { id: "w2", name: "Consent letter", wordTemplate: true, wordFileMissing: false };
const plain = { id: "p1", name: "Plain letter", wordTemplate: false, wordFileMissing: false };
const render = (templates: unknown[]) => renderToStaticMarkup(<NewAgreementForm companyId="c1" options={{ ...BASE, templates } as AgreementFormOptions} />);

describe("NewAgreementForm templates", () => {
  it("says so and turns Create off when no template has its Word file yet", () => {
    const html = render([missing]);
    expect(html).toContain("No templates can be used yet: the Word files for all templates haven&#x27;t been imported yet.");
    expect(/<button[^>]*type="submit"[^>]*>/.exec(html)?.[0]).toContain('disabled=""');
  });

  it("says nothing extra while at least one template can be used", () => {
    expect(render([missing, plain])).not.toContain("No templates can be used yet");
  });

  it("lets a Word template be chosen once its file is in place, and says why one cannot", () => {
    const html = render([ready, missing]);
    expect(html).toContain("Consent letter (Word template (from Oakcloud))");
    expect(html).not.toContain("No templates can be used yet");
    expect(/<option[^>]*disabled=""[^>]*>Engagement letter \(Word template \(from Oakcloud\)\. Its Word file hasn&#x27;t been imported yet\.\)/.test(html)).toBe(true);
    expect(/<option[^>]*disabled[^>]*>Consent letter/.test(html)).toBe(false);
  });

  it("turns the missing-officers dead end into a link to add one", () => {
    const html = render([plain]);
    expect(html).toContain("This company has no current officers.");
    expect(html).toContain('href="/companies/c1?tab=profile"');
  });

  it("keeps the older wording when there are no templates at all", () => {
    const html = render([]);
    expect(html).toContain("No engagement-letter templates yet. Mark one in Setup › Templates.");
    expect(html).not.toContain("Word files for all templates");
  });
});
