import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WizardTemplate } from "../_lib/wizard-types";
import { GenerateWizard } from "./GenerateWizard";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: vi.fn() }), UnsavedChangesGuard: () => null }));
vi.mock("../actions/load-company-sources-action", () => ({ loadCompanySourcesAction: vi.fn() }));
vi.mock("../actions/load-configure-details-action", () => ({ loadConfigureDetailsAction: vi.fn() }));
vi.mock("../actions/load-rule-values-action", () => ({ loadRuleValuesAction: vi.fn() }));
vi.mock("../actions/generate-batch-item-action", () => ({ generateBatchItemAction: vi.fn() }));
vi.mock("../actions/start-generation-batch-action", () => ({ startGenerationBatchAction: vi.fn() }));
vi.mock("../actions/load-person-questions-action", () => ({ loadPersonQuestionsAction: vi.fn() }));
vi.mock("../actions/save-wizard-draft-action", () => ({ saveWizardDraftAction: vi.fn() }));
vi.mock("../actions/delete-wizard-draft-action", () => ({ deleteWizardDraftAction: vi.fn() }));
vi.mock("../actions/load-request-contacts-action", () => ({ loadRequestContactsAction: vi.fn() }));
vi.mock("../actions/search-party-contacts-action", () => ({ searchPartyContactsAction: vi.fn() }));

const companies = Array.from({ length: 25 }, (_, index) => ({ id: "c" + index, name: "ZZ UX TEST Co " + index, uen: "u" + index }));

function review(templateCount: number, companyCount: number) {
  const templates: WizardTemplate[] = Array.from({ length: templateCount }, (_, index) => ({
    id: "t" + index,
    name: "ZZ UX TEST t" + index,
    category: "LETTER",
    placeholderKeys: ["custom.agreed"],
    fieldSpecs: [{ key: "custom.agreed", label: "Terms agreed", type: "boolean", choices: [], source: "set" }],
    wordTemplate: false,
    wordFileMissing: false,
  }));
  const state = { step: 4, templateIds: templates.map((row) => row.id), companyIds: companies.slice(0, companyCount).map((row) => row.id), category: "All", query: "", masterValues: {}, personAnswers: {}, people: {}, pickedContacts: {} };
  return renderToStaticMarkup(<GenerateWizard templates={templates} presets={[]} companies={companies} sessionScope="u:w" resume={{ id: "d1", state }} />);
}

const draftState = { step: 1, templateIds: ["t0"], companyIds: ["c0"], category: "All", query: "", masterValues: {}, personAnswers: {}, people: {}, pickedContacts: {} };
const template: WizardTemplate = { id: "t0", name: "ZZ UX TEST t0", category: "LETTER", placeholderKeys: [], fieldSpecs: [], wordTemplate: false, wordFileMissing: false };

describe("GenerateWizard floating bar", () => {
  const page = (resume: boolean) =>
    renderToStaticMarkup(<GenerateWizard templates={[template]} presets={[]} companies={companies} sessionScope="u:w" resume={resume ? { id: "d1", state: draftState } : undefined} />);

  it("has one floating bar after the side column, with Save & Exit in place of Save draft", () => {
    const html = page(true);
    expect(html.match(/class="floatbar gen-nav"/g)).toHaveLength(1);
    expect(html.indexOf('class="floatbar gen-nav"')).toBeGreaterThan(html.indexOf("</aside>"));
    expect(html).toContain("Save &amp; Exit");
    expect(html).not.toContain("Save draft");
  });

  it("offers Discard draft only once there is a draft", () => {
    expect(page(true)).toContain("Discard draft");
    expect(page(false)).not.toContain("Discard draft");
  });
});

describe("GenerateWizard and the company record", () => {
  const page = (step: number, own: Partial<WizardTemplate> = {}, more: object = {}) =>
    renderToStaticMarkup(<GenerateWizard templates={[{ ...template, ...own }]} presets={[]} companies={companies} sessionScope="u:w" resume={{ id: "d1", state: { ...draftState, step, ...more } }} />);

  it("shows the picked company beside Shared setup, and nothing before one is picked", () => {
    expect(page(2)).toContain("Filled in for you when the documents are made");
    expect(page(2, {}, { companyIds: [] })).not.toContain("Filled in for you");
    expect(page(3)).not.toContain("Filled in for you");
  });

  it("puts the record first on Configure, for an Oakportal and a Word template", () => {
    for (const own of [{ placeholderKeys: ["company.name", "bank"], version: 1 }, { placeholderKeys: ["bank"], wordTemplate: true, recordKeys: ["company.name"] }]) {
      const main = page(3, own).split('class="gen-main"')[1]!;
      expect(main.indexOf('id="company-record"')).toBeGreaterThan(-1);
      expect(main.indexOf('id="company-record"')).toBeLessThan(200);
    }
    expect(page(3, { placeholderKeys: ["bank"], version: 1 })).not.toContain('id="company-record"');
  });

  it("shows a changed value on Review", () => {
    const html = page(4, { placeholderKeys: ["company.name"], version: 1 }, { companyAnswers: { c0: { "company.name": { text: "ZZ Changed" } } } });
    expect(html).toContain("Used instead of the company record");
    expect(html).toContain("ZZ Changed");
  });
});

describe("GenerateWizard review step", () => {
  it("names a yes or no question nobody answered as still empty", () => {
    expect(review(1, 1)).toContain("Still empty: Terms agreed.");
  });

  it("holds Generate back when there are more companies than one batch holds", () => {
    expect(review(5, 25)).toContain("Remove 5 in Shared setup.");
    expect(review(4, 25)).not.toContain("in Shared setup.");
  });
});

describe("GenerateWizard Back", () => {
  it("has the page's Back on step 1 only; later steps have the bar's own Back and no second one", () => {
    const first = renderToStaticMarkup(<GenerateWizard templates={[template]} presets={[]} companies={companies} sessionScope="u:w" resume={{ id: "d1", state: draftState }} />);
    expect(first).toContain("back-link");
    expect(review(1, 1)).not.toContain("back-link");
    expect(review(1, 1)).toContain(">Back</button>");
  });
});
