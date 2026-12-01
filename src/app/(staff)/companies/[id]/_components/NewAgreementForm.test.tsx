import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AgreementFormOptions } from "@/server/agreements/list-agreement-form-options";

vi.mock("../actions/create-agreement-action", () => ({ createAgreementAction: async () => null }));

const { NewAgreementForm } = await import("./NewAgreementForm");

const BASE: AgreementFormOptions = { templates: [], variants: [], relatedCompanies: [], officers: [] } as unknown as AgreementFormOptions;
const word = { id: "w1", name: "Engagement letter", wordTemplate: true };
const plain = { id: "p1", name: "Plain letter", wordTemplate: false };
const render = (templates: unknown[]) => renderToStaticMarkup(<NewAgreementForm companyId="c1" options={{ ...BASE, templates } as AgreementFormOptions} />);

describe("NewAgreementForm templates", () => {
  it("says so and turns Create off when every template is a Word template", () => {
    const html = render([word]);
    expect(html).toContain("No templates can be used yet: all templates are Word templates from Oakcloud.");
    expect(/<button[^>]*type="submit"[^>]*>/.exec(html)?.[0]).toContain('disabled=""');
  });

  it("says nothing extra while at least one template can be used", () => {
    expect(render([word, plain])).not.toContain("No templates can be used yet");
  });

  it("keeps the older wording when there are no templates at all", () => {
    const html = render([]);
    expect(html).toContain("No templates yet.");
    expect(html).not.toContain("all templates are Word templates");
  });
});
