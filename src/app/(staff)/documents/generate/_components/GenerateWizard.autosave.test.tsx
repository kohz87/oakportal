import { beforeEach, describe, expect, it, vi } from "vitest";
import { Stepper } from "@/components/ui";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { saveWizardDraftAction } from "../actions/save-wizard-draft-action";
import type { WizardTemplate } from "../_lib/wizard-types";
import { GenerateWizard, type GenerateWizardProps } from "./GenerateWizard";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: vi.fn() }) }));
vi.mock("../_lib/use-slow-run", () => ({ useSlowRun: () => false }));
vi.mock("../_lib/use-people-setup", () => ({
  usePeopleSetup: () => ({ sections: [], chosen: {}, problems: [], answerProblems: [], loading: false, error: null, payload: {}, toggle: vi.fn(), answer: vi.fn() }),
}));
vi.mock("../_lib/use-wizard-session", () => ({ useWizardSession: vi.fn() }));
vi.mock("../actions/load-company-sources-action", () => ({ loadCompanySourcesAction: vi.fn() }));
vi.mock("../actions/load-configure-details-action", () => ({ loadConfigureDetailsAction: vi.fn() }));
vi.mock("../actions/load-rule-values-action", () => ({ loadRuleValuesAction: vi.fn() }));
vi.mock("../actions/generate-batch-item-action", () => ({ generateBatchItemAction: vi.fn() }));
vi.mock("../actions/start-generation-batch-action", () => ({ startGenerationBatchAction: vi.fn() }));
vi.mock("../actions/save-wizard-draft-action", () => ({ saveWizardDraftAction: vi.fn(async () => ({ ok: true, id: "ZZ-DRAFT-1" })) }));
vi.mock("../actions/delete-wizard-draft-action", () => ({ deleteWizardDraftAction: vi.fn() }));
vi.mock("../actions/load-request-contacts-action", () => ({ loadRequestContactsAction: vi.fn() }));
vi.mock("../actions/search-party-contacts-action", () => ({ searchPartyContactsAction: vi.fn() }));

const template: WizardTemplate = { id: "ZZ-TPL-1", name: "ZZ UX TEST Template", category: "LETTER", placeholderKeys: [], fieldSpecs: [], wordTemplate: false, wordFileMissing: false };
const state = { step: 1, templateIds: [template.id], companyIds: [], category: "All", query: "", masterValues: {}, personAnswers: {}, people: {}, pickedContacts: {} };

function goToStep(step: number, props: Partial<GenerateWizardProps>) {
  hooks.next = 0;
  const tree = GenerateWizard({ templates: [template], presets: [], companies: [], sessionScope: "u:w", ...props });
  const [stepper] = findElements(tree, (element) => element.type === Stepper);
  (stepper.props as { onStep: (next: number) => void }).onStep(step);
}

describe("GenerateWizard saving on a step change", () => {
  beforeEach(() => {
    hooks.slots.length = 0;
    vi.mocked(saveWizardDraftAction).mockClear();
  });

  it("saves a resumed draft again, with the new step", () => {
    goToStep(2, { resume: { id: "ZZ-DRAFT-1", state } });
    expect(saveWizardDraftAction).toHaveBeenCalledWith({ id: "ZZ-DRAFT-1", state: expect.objectContaining({ step: 2 }) });
  });

  it("does not save again when the step on screen is chosen", () => {
    goToStep(1, { resume: { id: "ZZ-DRAFT-1", state } });
    expect(saveWizardDraftAction).not.toHaveBeenCalled();
  });

  it("never creates a draft for a batch that was not saved", () => {
    goToStep(2, { initialTemplateId: template.id });
    expect(saveWizardDraftAction).not.toHaveBeenCalled();
  });
});
