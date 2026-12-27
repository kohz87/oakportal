import fc from "fast-check";
import { expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { wizardStateSchema } from "@/server/generation/drafts/schemas";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import { batchDraftKey } from "./batch-draft-key";
import { batchDraftPayload } from "./batch-draft-payload";
import { batchWordsKey } from "./batch-words-key";
import type { DocumentAt } from "./document-at";
import { documentAtKey } from "./document-at-key";
import { documentTrace } from "./document-trace";
import type { DrawnDocument } from "./document-view";
import { wasOpened } from "./was-opened";
import { withSeen } from "./with-seen";
import { wizardStateFromDraft } from "./wizard-draft-state";
import { INITIAL_WIZARD_STATE, type WizardState, type WizardTemplate } from "./wizard-types";

const templateIds = ["t1", "t2", "constructor"];
const companyIds = ["c1", "c2", "toString"];
const templates = templateIds.map((id) => ({ id, name: id, fieldSpecs: [], version: 1 }) as unknown as WizardTemplate);
const companies = companyIds.map((id) => ({ id, name: id, uen: "ZZ" }));
const all = companyIds.flatMap((companyId) => templateIds.map((templateId) => ({ companyId, templateId })));
const batch = (part: Partial<WizardState> = {}): WizardState => ({ ...INITIAL_WIZARD_STATE, step: 3, templateIds, companyIds, ...part });
const reopened = (state: WizardState) => wizardStateFromDraft(wizardStateSchema.parse(JSON.parse(JSON.stringify(batchDraftPayload(state)))), templates, companies);
const live = makeLiveExample({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("top", "ZZ", "required"), content: [{ type: "paragraph", content: [{ type: "text", text: "Of {{company.name}}" }] }] }] }, { company: { name: "ZZ Kopi", uen: "ZZ1" } });
// A document as it was read: from this name and UEN of the company, of which it prints the name.
const one = (name = "ZZ Kopi", uen = "ZZ1", ids: Record<string, string> = {}) => ({ live, word: false, seal: null, ids, read: { "record company.name": { label: "Name", mark: name }, "record company.uen": { label: "UEN", mark: uen } } }) as unknown as DrawnDocument["one"];
const drawn = (at: readonly DocumentAt[]) => Object.fromEntries(at.map((each) => [documentAtKey(each), { one: one(), stamp: "" }]));

// Regression, 28 Dec 2026: after Save & Exit and Continue, documents that were filled in were "Not opened yet", also on the page after Generate.
it("what was on the screen, or holds an answer of its own, is opened after its draft was saved and opened again, and nothing else is", () => {
  fc.assert(
    fc.property(fc.subarray(all), fc.subarray(all), fc.boolean(), (seen, answered, isShared) => {
      const own = answered.reduce<WizardState["own"]>((sum, { companyId, templateId }) => ({ ...sum, [companyId]: { ...(Object.hasOwn(sum, companyId) ? sum[companyId] : {}), [templateId]: { masterValues: { bank: "ZZ Bank" } } } }), {});
      // Drafts from before kept one answer for all documents, and one person for all of a company. They open none.
      const shared = isShared ? { masterValues: { date: "2027-01-01" }, people: { c1: { "repeat.directors": ["officer:a"] } } } : {};
      const after = reopened({ ...withSeen(batch({ own }), drawn(seen)), ...shared });
      for (const at of all) expect(wasOpened(after, at, "new")).toBe([...seen, ...answered].includes(at));
      if (isShared) expect(after.own.c2?.t1?.masterValues?.date).toBe("2027-01-01");
    }),
  );
});

// Regression, 28 Dec 2026: three documents were opened, "Draft saved" stood in the bar, and after a reload they were "Not opened yet".
it("a look is saved with the draft, is no word typed, changes nothing the second time, and leaves out what is not in the batch", () => {
  const before = batch();
  const once = withSeen(before, drawn(all.slice(0, 2)));
  expect(batchDraftKey(once)).not.toBe(batchDraftKey(before));
  expect(batchWordsKey(batchDraftKey(once))).toBe(batchWordsKey(batchDraftKey(before)));
  expect(withSeen(once, drawn(all.slice(0, 1)))).toBe(once);
  expect(withSeen(before, drawn([{ companyId: "gone", templateId: "t1" }]))).toBe(before);
});

it("the trace of a document is a few letters, and another only when something it prints is another", () => {
  fc.assert(
    fc.property(fc.string(), fc.string(), fc.string(), fc.string(), (name, other, uen, id) => {
      const trace = documentTrace(one(name, uen, { a: id }));
      expect(trace.length).toBeLessThanOrEqual(16);
      expect(documentTrace(one(name, "ZZ2", { a: id }))).toBe(trace);
      expect(documentTrace(one(other, uen, { a: id })) === trace).toBe(name === other);
      expect(documentTrace(one(name, uen, { a: id + "1" }))).not.toBe(trace);
    }),
  );
});

it("an agreement the page chose itself opens nothing, and what is on the screen now is opened", () => {
  const state = reopened(batch({ own: { c1: { t1: { agreementId: "a1" } } } }));
  expect(wasOpened(state, all[0]!, "new")).toBe(false);
  for (const view of ["seen", "own", "moved"] as const) expect(wasOpened(state, all[0]!, view)).toBe(true);
});
