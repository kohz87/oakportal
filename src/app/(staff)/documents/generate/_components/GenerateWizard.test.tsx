import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WizardTemplate } from "../_lib/wizard-types";
import { GenerateWizard } from "./GenerateWizard";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: vi.fn() }), UnsavedChangesGuard: () => null }));
for (const name of ["open-setup-documents", "pick-setup-answer", "pick-setup-people", "generate-batch-item", "start-generation-batch", "save-wizard-draft", "delete-wizard-draft", "load-request-contacts", "search-party-contacts", "load-company-summaries", "read-setup-seal", "make-batch-envelope", "remake-batch-draft"]) vi.doMock("../actions/" + name + "-action", () => ({}));

const companies = Array.from({ length: 25 }, (_, index) => ({ id: "c" + index, name: "ZZ UX TEST Co " + index, uen: "u" + index }));
const templates: WizardTemplate[] = Array.from({ length: 5 }, (_, index) => ({ id: "t" + index, name: "ZZ UX TEST t" + index, category: "LETTER", placeholderKeys: [], fieldSpecs: [], wordTemplate: false, wordFileMissing: false }));
const page = (more: { step?: number; steps?: 2 | 3; of?: [number, number]; resume?: boolean; canSend?: boolean } = {}) => {
  const [templateCount, companyCount] = more.of ?? [1, 1];
  const state = { step: more.step ?? 1, steps: more.steps, templateIds: templates.slice(0, templateCount).map(({ id }) => id), companyIds: companies.slice(0, companyCount).map(({ id }) => id), category: "All", query: "", masterValues: {}, personAnswers: {}, people: {}, pickedContacts: {} };
  return renderToStaticMarkup(<GenerateWizard templates={templates} presets={[]} companies={companies} canSend={more.canSend} resume={more.resume === false ? undefined : { id: "d1", savedAt: "2026-12-26T01:00:00.000Z", state }} />);
};

describe("GenerateWizard", () => {
  it("has its steps, and one floating bar at the foot with Save & Exit", () => {
    const html = page();
    expect([...html.matchAll(/<button[^>]*class="step[^"]*"[^>]*>.*?<\/button>/g)].map(([one]) => one.replace(/<[^>]+>/g, ""))).toEqual(["1Documents", "2Companies", "3Fill in and edit"]);
    expect(html.match(/class="floatbar gen-nav"/g)).toHaveLength(1);
    expect(html).toContain("Save &amp; Exit");
  });

  it("names a template the draft goes on without once, and saves nothing by opening", () => {
    const state = { step: 2, templateIds: ["t1", "zz-gone"], companyIds: ["c1"], category: "All", query: "", masterValues: {} };
    const html = renderToStaticMarkup(<GenerateWizard templates={templates} presets={[]} companies={companies} resume={{ id: "d1", savedAt: "2026-12-26T01:00:00.000Z", state, gone: [{ id: "zz-gone", name: "ZZ Notice", why: "bin" }] }} />);
    expect(html.split("ZZ Notice")).toHaveLength(2);
    expect(html).toContain("Left out of this draft: “ZZ Notice”, which is in the recycle bin.");
    expect(html).not.toContain("Changes not saved yet");
  });

  it("offers Discard draft only once there is a draft", () => {
    expect(page()).toContain("Discard draft");
    expect(page({ resume: false })).not.toContain("Discard draft");
  });

  it("shows the templates on step 1, and the companies with the picked one's record on step 2", () => {
    const [first, second] = [page(), page({ step: 2, steps: 3 })];
    expect([first.includes("Search templates by name"), first.includes("Search by name or UEN")]).toEqual([true, false]);
    expect(first).not.toMatch(/Saved drafts|Resume/);
    for (const text of ["Search by name or UEN", "Filled in for you when the documents are made"]) expect(second).toContain(text);
    expect(second).not.toContain("Search templates by name");
    expect([first.includes('aria-label="Next: companies"'), second.includes('aria-label="Next: fill in and edit"')]).toEqual([true, true]);
  });

  it("ends with Generate, with what somebody should know before, and no step for signing", () => {
    for (const canSend of [true, false]) {
      const html = page({ step: 3, steps: 3, of: [2, 3], canSend });
      expect(html).toContain('class="btn p" aria-label="Generate"');
      // None is read yet: the bar says so, in the words of the overview.
      expect(html).toContain("6 documents: 6 being checked");
      expect(html).toContain(">Documents: 6 being checked<");
      expect(html).not.toMatch(/signing/i);
    }
  });

  // Four steps until 23 December 2026, then two (both choices on the first) with sending as a third.
  it.each([[1, undefined, "Search templates"], [2, undefined, "Search by name"], [3, undefined, "Reading the records"], [4, undefined, "Reading the records"], [1, 2, "Search by name"], [2, 2, "Reading the records"], [3, 2, "Reading the records"]] as const)("opens a draft left at step %i of %s where its work is now", (step, steps, text) => {
    expect(page({ step, steps })).toContain(text);
  });

  it("holds the next step back when there are more companies than one batch holds", () => {
    expect(page({ step: 4, of: [5, 25] })).toContain("Remove 5.");
    expect(page({ step: 4, of: [4, 25] })).toContain("100 documents");
  });

  it("has the page's Back on step 1 only; the others have the bar's own and no second one", () => {
    expect(page()).toContain("back-link");
    const second = page({ step: 2, steps: 3 });
    expect([second.includes("back-link"), second.includes(">Back</button>")]).toEqual([false, true]);
  });
});
