import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WizardTemplate } from "../_lib/wizard-types";
import { GenerateWizard } from "./GenerateWizard";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: vi.fn() }), UnsavedChangesGuard: () => null }));
for (const name of ["open-setup-documents", "pick-setup-answer", "pick-setup-people", "generate-batch-item", "start-generation-batch", "save-wizard-draft", "delete-wizard-draft", "load-request-contacts", "search-party-contacts", "load-company-summaries", "read-setup-signers", "send-batch-company"]) vi.doMock("../actions/" + name + "-action", () => ({}));

const companies = Array.from({ length: 25 }, (_, index) => ({ id: "c" + index, name: "ZZ UX TEST Co " + index, uen: "u" + index }));
const templates: WizardTemplate[] = Array.from({ length: 5 }, (_, index) => ({ id: "t" + index, name: "ZZ UX TEST t" + index, category: "LETTER", placeholderKeys: [], fieldSpecs: [], wordTemplate: false, wordFileMissing: false }));
const page = (more: { step?: number; steps?: 2; of?: [number, number]; resume?: boolean; canSend?: boolean } = {}) => {
  const [templateCount, companyCount] = more.of ?? [1, 1];
  const state = { step: more.step ?? 1, steps: more.steps, templateIds: templates.slice(0, templateCount).map(({ id }) => id), companyIds: companies.slice(0, companyCount).map(({ id }) => id), category: "All", query: "", masterValues: {}, personAnswers: {}, people: {}, pickedContacts: {} };
  return renderToStaticMarkup(<GenerateWizard templates={templates} presets={[]} companies={companies} sessionScope="u:w" canSend={more.canSend} resume={more.resume === false ? undefined : { id: "d1", state }} />);
};

describe("GenerateWizard", () => {
  it("has its steps, and one floating bar at the foot with Save & Exit", () => {
    const html = page();
    expect([html.includes("Company and documents"), html.includes("Fill in and edit"), html.includes("Shared setup")]).toEqual([true, true, false]);
    expect(html.match(/class="floatbar gen-nav( is-info)?"/g)).toHaveLength(1);
    expect(html).toContain("Save &amp; Exit");
  });

  it("offers Discard draft only once there is a draft", () => {
    expect(page()).toContain("Discard draft");
    expect(page({ resume: false })).not.toContain("Discard draft");
  });

  it("shows templates, companies and the picked company's record together on step 1", () => {
    const html = page();
    for (const text of ["Search templates by name", "Search by name or UEN", "Filled in for you when the documents are made"]) expect(html).toContain(text);
    expect(page({ of: [1, 0] })).not.toContain("Filled in for you");
  });

  it("offers Send for signing beside Save as drafts to somebody who may send, and Save as drafts alone to anybody else", () => {
    const may = page({ step: 2, steps: 2, of: [2, 3], canSend: true });
    for (const text of ['aria-label="Next: signing"', 'aria-label="Save as drafts"', "Send for signing", "6 documents. Nothing is made before you save or send."]) expect(may).toContain(text);
    const not = page({ step: 2, steps: 2, of: [2, 3] });
    expect(not).toContain('class="btn p" aria-label="Save as drafts"');
    expect(not).not.toMatch(/signing/i);
  });

  // The emails that were typed are not kept, and the documents have to be read again first.
  it("opens a draft left at Send for signing at the documents", () => {
    const html = page({ step: 3, steps: 2, canSend: true });
    expect(html).toContain("Reading the records and writing the documents…");
    expect(html).toContain('aria-label="Next: signing"');
  });

  // Saved before there were two steps: 1 and 2 are now one, 3 and 4 the other.
  it.each([[1, false], [2, false], [3, true], [4, true]])("opens an older draft of step %i where its work is now", (step, filling) => {
    expect(page({ step }).includes('aria-label="Save as drafts"')).toBe(filling);
  });

  it("holds the next step back when there are more companies than one batch holds", () => {
    expect(page({ step: 4, of: [5, 25] })).toContain("Remove 5.");
    expect(page({ step: 4, of: [4, 25] })).toContain("100 documents.");
  });

  it("has the page's Back on step 1 only; step 2 has the bar's own and no second one", () => {
    expect(page()).toContain("back-link");
    const second = page({ step: 2, steps: 2 });
    expect([second.includes("back-link"), second.includes(">Back</button>")]).toEqual([false, true]);
  });
});
