import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import { saveWizardDraftAction } from "../actions/save-wizard-draft-action";
import { runGenerationBatch } from "../_lib/run-generation-batch";
import type { WizardTemplate } from "../_lib/wizard-types";
import { DiscardBatchDraftButton } from "./DiscardBatchDraftButton";
import { GenerateWizard } from "./GenerateWizard";
import { WizardDraftsCard } from "./WizardDraftsCard";
import { WizardNav, type WizardNavProps } from "./WizardNav";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
const toast = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }));
const people = vi.hoisted(() => ({ loading: false, problems: [] as { companyId: string; tag: string; message: string }[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast }) }));
vi.mock("../_lib/use-slow-run", () => ({ useSlowRun: () => false }));
vi.mock("../_lib/use-people-setup", () => ({
  usePeopleSetup: () => ({ sections: [], chosen: {}, problems: people.problems, answerProblems: [], loading: people.loading, error: null, payload: {}, toggle: vi.fn(), answer: vi.fn() }),
}));
vi.mock("../_lib/use-wizard-session", () => ({ useWizardSession: vi.fn() }));
vi.mock("../actions/load-company-sources-action", () => ({ loadCompanySourcesAction: vi.fn() }));
vi.mock("../actions/load-configure-details-action", () => ({ loadConfigureDetailsAction: vi.fn() }));
vi.mock("../actions/load-rule-values-action", () => ({ loadRuleValuesAction: vi.fn() }));
vi.mock("../_lib/run-generation-batch", () => ({ runGenerationBatch: vi.fn() }));
vi.mock("../actions/save-wizard-draft-action", () => ({ saveWizardDraftAction: vi.fn() }));
vi.mock("../actions/delete-wizard-draft-action", () => ({ deleteWizardDraftAction: vi.fn() }));
vi.mock("../actions/load-request-contacts-action", () => ({ loadRequestContactsAction: vi.fn() }));
vi.mock("../actions/search-party-contacts-action", () => ({ searchPartyContactsAction: vi.fn() }));

const template: WizardTemplate = { id: "ZZ-TPL-1", name: "ZZ UX TEST Template", category: "LETTER", placeholderKeys: [], fieldSpecs: [], wordTemplate: false, wordFileMissing: false };
const company = { id: "ZZ-CO-1", name: "ZZ UX TEST Company", uen: "ZZ-UEN-0001" };
const saved = { templateIds: [template.id], companyIds: [company.id], category: "All", query: "", masterValues: {}, personAnswers: {}, people: {}, pickedContacts: {} };

// Calls the wizard afresh, as a re-render would, and picks out the parts it wired up.
function wizard(step = 1, more: { template?: Partial<WizardTemplate>; companyAnswers?: CompanyAnswers } = {}) {
  hooks.next = 0;
  const tree = GenerateWizard({ templates: [{ ...template, ...more.template }], presets: [], companies: [company], sessionScope: "u:w", resume: { id: "ZZ-DRAFT-1", state: { ...saved, step, companyAnswers: more.companyAnswers ?? {} } } });
  const nav = findElements(tree, (element) => element.type === WizardNav)[0].props as unknown as WizardNavProps;
  const card = findElements(tree, (element) => element.type === WizardDraftsCard)[0]?.props as unknown as { activeId: string | null; onDeleted: (id: string) => void };
  const discard = (nav.discard as { type: unknown; props: { onDiscarded: () => void } } | null) ?? null;
  return { nav, card, discard };
}

describe("GenerateWizard floating bar wiring", () => {
  beforeEach(() => {
    hooks.slots.length = 0;
    people.loading = false;
    people.problems = [];
    toast.mockReset();
    router.push.mockReset();
    router.replace.mockReset();
    router.refresh.mockReset();
    vi.mocked(saveWizardDraftAction).mockReset();
    vi.mocked(runGenerationBatch).mockReset();
  });

  it("Save & Exit saves, says where the draft is, then leaves", async () => {
    vi.mocked(saveWizardDraftAction).mockResolvedValue({ ok: true, id: "ZZ-DRAFT-1" });
    await wizard().nav.saveExit!.onClick();
    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/documents/generated"));
    expect(toast).toHaveBeenCalledWith("Draft saved. Find it under Saved drafts on Generate documents.");
    expect(toast.mock.invocationCallOrder[0]).toBeLessThan(router.push.mock.invocationCallOrder[0]);
    expect(saveWizardDraftAction).toHaveBeenCalledTimes(1);
  });

  it("a refused Save & Exit stays on the page and does not say it saved", async () => {
    vi.mocked(saveWizardDraftAction).mockResolvedValue({ ok: false, error: "The draft could not be saved.", fieldErrors: {} });
    await wizard().nav.saveExit!.onClick();
    await vi.waitFor(() => expect(toast).toHaveBeenCalledWith("The draft could not be saved."));
    expect(toast).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("stops keeping the batch in a draft deleted from the card, and only that one", () => {
    wizard().card.onDeleted("ZZ-DRAFT-OTHER");
    expect(wizard().card.activeId).toBe("ZZ-DRAFT-1");
    wizard().card.onDeleted("ZZ-DRAFT-1");
    expect(wizard().card.activeId).toBeNull();
    expect(wizard().discard).toBeNull();
  });

  it("Discard empties the batch, says so and drops ?draft from the address", () => {
    const { discard } = wizard(2);
    expect(discard?.type).toBe(DiscardBatchDraftButton);
    discard!.props.onDiscarded();
    const after = wizard(2);
    expect(after.card.activeId).toBeNull();
    expect(after.nav.onBack).toBeUndefined();
    expect(after.nav.saveExit?.disabled).toBe(true);
    expect(toast).toHaveBeenCalledWith("Draft discarded");
    expect(router.replace).toHaveBeenCalledWith("/documents/generate", { scroll: false });
    expect(router.refresh).toHaveBeenCalled();
  });

  it("offers Generate on step 4, and says why while it cannot run", () => {
    expect(wizard(4).nav).toMatchObject({ reason: null, primary: { label: "Generate 1 draft", shortLabel: "Generate" } });
    people.loading = true;
    expect(wizard(4).nav.reason).toBe("Checking the people details…");
    people.loading = false;
    people.problems = [{ companyId: company.id, tag: "director", message: "Pick a director." }];
    expect(wizard(4).nav.reason).toBe("Fix the problems above before generating.");
  });

  // Both kinds of template: an Oakportal one says what it prints, a Word one which company fields it names.
  it.each([{ placeholderKeys: ["company.name"], version: 1 }, { wordTemplate: true, recordKeys: ["company.name"] }])("sends the record values changed in a draft, but none that its documents do not print (%o)", async (own) => {
    vi.mocked(runGenerationBatch).mockResolvedValue({ ok: false, error: "ZZ" });
    const changed = { "company.name": { text: "ZZ Changed" }, "company.auditorName": { text: "ZZ" }, "company.uen": { text: "ZZ" } };
    await wizard(4, { template: own, companyAnswers: { [company.id]: changed } }).nav.primary.onClick!();
    expect(vi.mocked(runGenerationBatch).mock.calls[0]![0].companyAnswers).toEqual({ [company.id]: { "company.name": { text: "ZZ Changed" } } });
  });

  it("does not generate while a changed value is wrong", () => {
    const wrong = { [company.id]: { "company.incorporationDate": { text: "someday" } } };
    expect(wizard(4, { template: { placeholderKeys: ["company.incorporationDate"], version: 1 }, companyAnswers: wrong }).nav.reason).toBe("Fix the problems above before generating.");
  });

  it("after generating, links to this batch's documents and drops the draft buttons", async () => {
    vi.mocked(runGenerationBatch).mockResolvedValue({ ok: true, batchId: "ZZ-BATCH-1" });
    await wizard(4).nav.primary.onClick!();
    await vi.waitFor(() => expect(wizard(4).nav.primary.label).toBe("Open generated documents"));
    const { nav } = wizard(4);
    expect(nav.primary.href).toBe("/documents/generated?batch=ZZ-BATCH-1");
    expect(nav.saveExit).toBeUndefined();
    expect(nav.discard).toBeNull();
    expect(nav.note).toBeNull();
  });
});
