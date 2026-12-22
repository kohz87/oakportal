import { describe, expect, it, vi } from "vitest";
import { usePeopleSetup } from "./use-people-setup";
import { INITIAL_WIZARD_STATE } from "./wizard-types";

vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), useEffect: (effect: () => unknown) => void effect(), useMemo: (make: () => unknown) => make() }));
vi.mock("./use-person-questions", () => ({
  usePersonQuestions: () => ({
    sections: [{ section: "director", label: "Directors", rule: { single: false }, questions: [], usedBy: [{ templateId: "ZZ-TPL-1", sections: null }], companies: [{ companyId: "ZZ-CO-1", companyName: "ZZ UX TEST Co", officers: [], shareholders: [] }] }],
    loading: false,
    error: null,
  }),
}));
vi.mock("./pick-problems", () => ({ pickProblems: () => [] }));
vi.mock("./person-answer-problems", () => ({ personAnswerProblems: () => [] }));
vi.mock("./people-payload", () => ({ peoplePayload: () => ({}) }));

describe("usePeopleSetup default people", () => {
  it("reports what it filled in as the page's own, with the same patch it applies", () => {
    const update = vi.fn();
    const onFilled = vi.fn();
    usePeopleSetup({ ...INITIAL_WIZARD_STATE, companyIds: ["ZZ-CO-1"] }, update, ["ZZ-TPL-1"], [], onFilled);
    expect(onFilled).toHaveBeenCalledWith(update.mock.calls[0][0]);
    expect(update.mock.calls[0][0].people["ZZ-CO-1"].director).toBeDefined();
  });
});
