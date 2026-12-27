import fc from "fast-check";
import { expect, it } from "vitest";
import type { SettledAnswers } from "@/server/generation/setup/settle-answers";
import { documentAnswers } from "./document-answers";
import { keepSettled } from "./keep-settled";
import { INITIAL_WIZARD_STATE, type WizardState } from "./wizard-types";

const answers = fc.dictionary(fc.constantFrom("fee.type", "nominee.name", "bank.name"), fc.constantFrom("ZZ 1", "ZZ 2"));
const people = fc.dictionary(fc.constantFrom("directors", "secretaries"), fc.uniqueArray(fc.constantFrom("officer:a", "officer:b", "officer:c")));
const own = fc.dictionary(fc.constantFrom("t1", "t2"), fc.record({ agreementId: fc.constantFrom("zz-1", "zz-2"), people }, { requiredKeys: [] }));

// What a person chose never comes from the server: a default that is stored would stay when the record changes.
it("a reading adds no choice to the batch, keeps every one that still stands, and its defaults show where nobody chose", () => {
  fc.assert(
    fc.property(answers, people, own, answers, people, own, (mine, chosen, documents, filled, listed, only) => {
      const state = { ...INITIAL_WIZARD_STATE, companyIds: ["a"], companyAnswers: { a: mine }, people: { a: chosen }, own: { a: documents } } as unknown as WizardState;
      const settled = { companyAnswers: { ...filled, ...mine }, people: { ...listed, ...chosen }, personAnswers: {}, own: Object.fromEntries([...new Set([...Object.keys(only), ...Object.keys(documents)])].map((id) => [id, { ...only[id], ...documents[id] }])) } as unknown as SettledAnswers;
      const next = keepSettled(state, "a", settled);
      expect(next.companyAnswers.a ?? {}).toEqual(mine);
      expect(next.people.a ?? {}).toEqual(chosen);
      for (const id of ["t1", "t2"]) expect(next.own.a?.[id]?.agreementId).toBe(documents[id]?.agreementId);
      // Read again without the defaults of before, the batch is the same.
      expect(keepSettled(next, "a", settled)).toEqual(next);
      const shown = documentAnswers(next, { companyId: "a", templateId: "zz-other" }, settled);
      expect(shown.companyAnswers).toEqual({ ...filled, ...mine });
      expect(shown.people).toEqual({ ...listed, ...chosen });
    }),
  );
});
