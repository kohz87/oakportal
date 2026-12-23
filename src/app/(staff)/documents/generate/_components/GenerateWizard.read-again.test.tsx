import { describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import type { WizardTemplate } from "../_lib/wizard-types";
import { GenerateWizard } from "./GenerateWizard";
import { RecordCard, type RecordCardProps } from "./RecordCard";
import { WizardNav } from "./WizardNav";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
// The last "again" each of the four reads was given, and what the records gave.
const reads = vi.hoisted(() => ({ again: {} as Record<string, unknown>, details: { values: {}, loading: false, error: null } as { values: object; loading: boolean; error: string | null } }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../tests/helpers/stub-react-hooks");
  return { ...stubReactHooks(await original<typeof import("react")>(), hooks), useMemo: (make: () => unknown) => make() };
});
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: vi.fn() }) }));
vi.mock("../_lib/use-slow-run", () => ({ useSlowRun: () => false }));
vi.mock("../_lib/use-wizard-session", () => ({ useWizardSession: vi.fn() }));
vi.mock("../_lib/run-generation-batch", () => ({ runGenerationBatch: vi.fn() }));
vi.mock("../_lib/use-company-sources", () => ({ useCompanySources: (...args: unknown[]) => ((reads.again.sources = args[4]), { sources: [], loading: false, error: null }) }));
vi.mock("../_lib/use-person-questions", () => ({ usePersonQuestions: (...args: unknown[]) => ((reads.again.people = args[2]), { sections: [], loading: false, error: null }) }));
vi.mock("../_lib/use-rule-values", () => ({ useRuleValues: (...args: unknown[]) => ((reads.again.rules = args[2]), { values: { values: {}, hidden: {} }, loading: false, error: null }) }));
vi.mock("../_lib/use-configure-details", () => ({ useConfigureDetails: (...args: unknown[]) => ((reads.again.details = args[2]), reads.details) }));

const template: WizardTemplate = { id: "ZZ-TPL-1", name: "ZZ UX TEST Word", category: "LETTER", placeholderKeys: [], fieldSpecs: [], wordTemplate: true, wordFileMissing: false, recordKeys: ["company.name", "company.auditorName"] };
const company = { id: "ZZ-CO-1", name: "ZZ UX TEST Company", uen: "ZZ-UEN-0001" };
const own = { "company.auditorName": { text: "ZZ New" } };
const wizard = (step: number) => {
  hooks.next = 0;
  return GenerateWizard({ templates: [template], presets: [], companies: [company], sessionScope: "u:w", resume: { id: "ZZ-DRAFT-1", state: { step, templateIds: [template.id], companyIds: [company.id], category: "All", query: "", masterValues: {}, companyAnswers: { [company.id]: own } } } });
};

describe("GenerateWizard and the records", () => {
  const card = () => findElements(wizard(3), (element) => element.type === RecordCard)[0]!.props as unknown as RecordCardProps;

  it("Read again reads all four: the values, the rules, the people of the lists, and the people and fees", () => {
    hooks.slots.length = 0;
    const { onReadAgain } = card();
    expect(reads.again).toEqual({ sources: 0, people: 0, rules: 0, details: 0 });
    onReadAgain();
    card();
    expect(reads.again).toEqual({ sources: 1, people: 1, rules: 1, details: 1 });
  });

  it("waits for the records before it sends a change, and sends none the Word file does not print", () => {
    const nav = () => findElements(wizard(4), (element) => element.type === WizardNav)[0]!.props;
    hooks.slots.length = 0;
    reads.details = { values: {}, loading: true, error: null };
    expect(nav().reason).toBe("Reading the companies' records…");
    reads.details = { values: { [company.id]: { missing: [], people: {}, record: [{ key: "company.name", value: "ZZ" }] } }, loading: false, error: null };
    expect(nav().reason).toBeNull();
    hooks.slots.length = 0;
    expect([card().changes, card().answers]).toEqual([{}, { [company.id]: own }]);
  });
});
