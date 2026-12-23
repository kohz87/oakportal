import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { keepSettled } from "./keep-settled";
import { setupInput } from "./setup-input";
import type { WizardState } from "./wizard-types";

// The answers of one company: never given, given and taken back (an empty one stays), or there.
const answers = <T,>(some: T) => fc.constantFrom<Record<string, T>>({}, { c1: {} as T }, { c1: some });

describe("setupInput", () => {
  it("answers the server gives back unchanged are the same answers, so a second reading on its way is not refused", () => {
    fc.assert(
      fc.property(answers({ "zz.a": "1" }), answers({ "zz.p": { mode: "typed", name: "ZZ" } }), answers({ "repeat.directors": ["officer:1"] }), answers({ t1: { "zz.b": "2" } }), (companyAnswers, personAnswers, people, own) => {
        const state = { templateIds: ["t1"], versions: { t1: 1 }, masterValues: {}, companyAnswers, personAnswers, people, own, sectionTicks: { batch: {}, companies: {} } } as unknown as WizardState;
        const settled = { companyAnswers: companyAnswers.c1 ?? {}, personAnswers: personAnswers.c1 ?? {}, people: people.c1 ?? {}, own: own.c1 ?? {} };
        const after = keepSettled(state, "c1", settled as never);
        expect(JSON.stringify(setupInput(after, "c1", []))).toBe(JSON.stringify(setupInput(state, "c1", [])));
      }),
    );
  });
});
