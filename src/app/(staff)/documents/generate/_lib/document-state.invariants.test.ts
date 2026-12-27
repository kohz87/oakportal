import fc from "fast-check";
import { expect, it } from "vitest";
import { documentPlaceOf } from "./document-place-of";
import { documentState } from "./document-state";
import { overviewText } from "./overview-text";
import { setupBlockers } from "./setup-blockers";
import type { OpenedCompany } from "./setup-types";

const names = { company: (id: string) => "ZZ Company " + id, template: (id: string) => "ZZ Paper " + id };
const templateIds = ["t1", "t2"];
const live = { doc: { type: "doc", content: [] }, state: { fields: {}, fieldOrder: [], values: {}, sections: {}, sectionOrder: [], people: {}, removedPeople: {} } };
const problem = fc.record({ templateId: fc.option(fc.constantFrom(...templateIds), { nil: undefined }), message: fc.constantFrom("ZZ has no agreement yet.", "ZZ choose who."), key: fc.option(fc.constant("secretaries"), { nil: undefined }) });
const opened = fc.record({ problems: fc.array(problem, { maxLength: 4 }), lost: fc.subarray(templateIds) }).map(({ problems, lost }) => ({ problems, specs: [], lists: [{ section: "secretaries", label: "Secretary" }], agreements: {}, versions: {}, source: null, stamp: "", documents: templateIds.map((templateId) => ({ templateId, specs: [], asks: [], live, lost: lost.includes(templateId) })) }) as unknown as OpenedCompany);

it("what the overview says of a document and what stands beside Generate never disagree, and each line leads to its document", () => {
  fc.assert(
    fc.property(fc.dictionary(fc.constantFrom("a", "b", "c"), opened), (companies) => {
      const state = { companyIds: ["a", "b", "c"], templateIds, versions: {}, own: {}, masterValues: {} };
      const blockers = setupBlockers(state, companies, names);
      const states = state.companyIds.flatMap((companyId) => templateIds.map((templateId) => ({ at: { companyId, templateId }, is: documentState({ state, company: companies[companyId], at: { companyId, templateId }, view: "seen" }) })));
      for (const { at, is } of states) {
        const mine = blockers.filter(({ to }) => to?.companyId === at.companyId && to.templateId === at.templateId);
        if (mine.length > 0) expect(["stopped", "lost", "todo"]).toContain(is.kind);
        // Nothing the server gives without a place is something to fill in, and wording that does not fit is never complete.
        if (companies[at.companyId]?.problems.some(({ templateId, key }) => !key && (templateId ?? at.templateId) === at.templateId)) expect(is.kind).toBe("stopped");
        else if (companies[at.companyId]?.documents.some((one) => one.templateId === at.templateId && one.lost)) expect(is.kind).toBe("lost");
        if (is.kind === "stopped" || is.kind === "lost") expect(blockers.some(({ to }) => to?.companyId === at.companyId)).toBe(true);
        if (!companies[at.companyId]) expect([is.kind, mine]).toEqual(["reading", []]);
        const place = documentPlaceOf(state, companies[at.companyId], at, is);
        expect([place.companyId, place.templateId]).toEqual([at.companyId, at.templateId]);
      }
      // Several companies: every line about one names it.
      for (const { text, to } of blockers) expect(text).toContain(names.company(to!.companyId));
      expect(overviewText(states.map(({ is }) => is)).match(/\d+/g)!.slice(1).reduce((sum, one) => sum + Number(one), 0)).toBe(states.length);
    }),
  );
});

it("a line is gone as soon as its cause is, and it names its company", () => {
  const state = { companyIds: ["a", "b"], templateIds, versions: {}, own: {}, masterValues: {} };
  const company = (problems: object[]) => ({ problems, specs: [], lists: [{ section: "secretaries", label: "Secretary" }], agreements: {}, versions: {}, documents: [] }) as unknown as OpenedCompany;
  const waiting = { a: company([]), b: company([{ key: "secretaries", templateId: "t2", message: "Choose who to list under Secretary." }]) };
  const [stop, ...more] = setupBlockers(state, waiting, names);
  expect(stop).toEqual({ text: "ZZ Company b: Choose who to list under Secretary.", short: "ZZ Company b: Secretary", here: "Still to settle here: Secretary", said: "Choose who to list under Secretary.", to: { companyId: "b", templateId: "t2", key: "secretaries" } });
  expect(more).toEqual([]);
  expect(setupBlockers(state, { ...waiting, b: company([]) }, names)).toEqual([]);
  // A company that was taken out of the batch.
  expect(setupBlockers({ ...state, companyIds: ["a"] }, waiting, names)).toEqual([]);
});

it("a complete document nobody opened says so, until it is on the screen", () => {
  const state = { own: {}, masterValues: {} };
  const company = { problems: [], specs: [], lists: [], documents: [{ templateId: "t1", specs: [], asks: [], live }] } as unknown as OpenedCompany;
  const at = { companyId: "a", templateId: "t1" };
  expect(documentState({ state, company, at, view: "new" }).word).toBe("Not opened yet");
  expect(documentState({ state, company, at, view: "new", isShown: true }).word).toBe("Complete");
  expect(documentState({ state, company, at, view: "moved" }).word).toBe("Changed since you looked");
  expect(documentState({ state, company, at, view: "moved", isShown: true }).word).toBe("Complete");
  expect(documentState({ state, company: undefined, at, view: "new", hasFailed: true }).word).toBe("Could not be read");
});
