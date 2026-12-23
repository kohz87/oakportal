import { describe, expect, it, vi } from "vitest";
import { usePeopleSetup } from "./use-people-setup";
import { INITIAL_WIZARD_STATE } from "./wizard-types";

const lists = vi.hoisted(() => ({ before: undefined as unknown }));
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), useRef: (value: unknown) => ({ current: lists.before ?? value }), useEffect: (effect: () => unknown) => void effect(), useMemo: (make: () => unknown) => make() }));
vi.mock("./use-person-questions", () => ({
  usePersonQuestions: () => ({
    sections: [{ section: "director", label: "Directors", rule: { single: false, defaultAll: true }, questions: [], usedBy: [{ templateId: "ZZ-TPL-1", sections: null }], companies: [{ companyId: "ZZ-CO-1", companyName: "ZZ UX TEST Co", officers: [{ key: "officer:1", name: "ZZ Tan" }], shareholders: [{ key: "officer:1", name: "ZZ Tan" }, { key: "holder:2", name: "ZZ Lim" }] }] }],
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

  it("picks everyone the record gives again with Use the record's, and leaves other lists alone", () => {
    const update = vi.fn();
    const people = { "ZZ-CO-1": { director: ["holder:2"], signer: ["x"] }, "ZZ-CO-2": { director: ["y"] } };
    const setup = usePeopleSetup({ ...INITIAL_WIZARD_STATE, companyIds: ["ZZ-CO-1"], people }, update, ["ZZ-TPL-1"], []);
    expect(update).not.toHaveBeenCalled();
    setup.pickRecord("ZZ-CO-1", "director");
    expect(update).toHaveBeenCalledWith({ people: { "ZZ-CO-1": { director: ["officer:1", "holder:2"], signer: ["x"] }, "ZZ-CO-2": { director: ["y"] } } });
  });

  it("picks a new person of the record when the lists were read again, unless somebody changed the list", () => {
    // Before, only Tan was on record; the list read now has Lim too.
    lists.before = [{ section: "director", rule: { single: false, defaultAll: true }, companies: [{ companyId: "ZZ-CO-1", officers: [{ key: "officer:1" }], shareholders: [] }] }];
    const useDirectors = (director: string[]) => {
      const update = vi.fn();
      usePeopleSetup({ ...INITIAL_WIZARD_STATE, companyIds: ["ZZ-CO-1"], people: { "ZZ-CO-1": { director } } }, update, ["ZZ-TPL-1"], []);
      return update.mock.calls[0]?.[0].people["ZZ-CO-1"].director;
    };
    expect(useDirectors(["officer:1"])).toEqual(["officer:1", "holder:2"]);
    expect(useDirectors([])).toBeUndefined();
    lists.before = undefined;
  });
});
