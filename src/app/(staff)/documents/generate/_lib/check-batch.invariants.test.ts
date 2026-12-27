import fc from "fast-check";
import { expect, it } from "vitest";
import { checkBatch, type CheckBatchOptions } from "./check-batch";
import { READING_CHANGED } from "./reading-changed-text";
import type { OpenedCompany } from "./setup-types";
import { whatStops } from "./what-stops";
import { INITIAL_WIZARD_STATE, type WizardState } from "./wizard-types";

type Cause = "refused" | "out of reach" | "throws" | "overtaken" | "waits" | "nothing";
const cause = fc.constantFrom<Cause>("refused", "out of reach", "throws", "overtaken", "waits", "nothing");
const IDS = ["a", "b", "c"];

// The page as Generate sees it: what each company was read as, and what the server says of it when it is asked now.
function page(before: Record<string, boolean>, causes: Record<string, Cause>, drawn: readonly string[], at: string | null) {
  const company = (problems: object[]) => ({ problems, specs: [], lists: [], agreements: {}, versions: {}, documents: [], stamp: "" }) as unknown as OpenedCompany;
  const companies: Record<string, OpenedCompany> = Object.fromEntries(IDS.filter((id) => before[id]).map((id) => [id, company([])]));
  const failed = new Set<string>();
  let readings = 0;
  const read = async (id: string) => {
    const why = causes[id]!;
    if (why === "throws") throw new Error("ZZ");
    if (why === "overtaken") return READING_CHANGED;
    if (why === "refused" || why === "out of reach") {
      failed.add(id);
      return "ZZ " + why;
    }
    failed.delete(id);
    companies[id] = company(why === "waits" ? [{ templateId: "t", key: "secretaries", message: "Choose who." }] : []);
    readings += 1;
    return null;
  };
  const documents = {
    opened: () => companies, read, readings: () => readings, hasFailed: (id: string) => failed.has(id), isCurrent: (id: string) => Object.hasOwn(companies, id),
    drawn: () => Object.fromEntries(drawn.map((id) => [id + "|t", {}])), drew: () => undefined, viewOf: () => ({ view: "seen", what: [] }),
  } as unknown as CheckBatchOptions["documents"];
  const state = { ...INITIAL_WIZARD_STATE, companyIds: IDS, templateIds: ["t"] } as WizardState;
  return { read, options: { latest: () => state, documents, at: at === null ? null : { companyId: at, templateId: "t" }, companyName: (id: string) => "ZZ " + id, templateName: () => "ZZ Letter", onShow: () => undefined } satisfies CheckBatchOptions };
}

it("a press of Generate goes on or gives a reason that stands, and the reason is gone with its cause", async () => {
  await fc.assert(
    fc.asyncProperty(fc.record({ a: fc.boolean(), b: fc.boolean(), c: fc.boolean() }), fc.record({ a: cause, b: cause, c: cause }), fc.subarray(IDS), fc.constantFrom("a", "b", "c", null), async (known: Record<string, boolean>, causes: Record<string, Cause>, drawn, at) => {
      const now = { ...causes };
      const before = { ...known };
      const { options, read } = page(before, now, drawn, at);
      const answer = await checkBatch(options);
      const asked = IDS.filter((id) => !before[id] || drawn.includes(id) || at === id);
      expect(answer === null).toBe(asked.every((id) => causes[id] === "nothing"));
      if (!answer) return;
      expect(answer.stop.text).not.toBe("");
      expect(answer.isSettled()).toBe(false);
      for (const id of IDS) now[id] = "nothing";
      for (const id of IDS) await read(id);
      expect(answer.isSettled()).toBe(true);
      expect(await checkBatch(options)).toBeNull();
    }),
  );
});

it("the reason of one company goes with its own cause, also while another still waits", async () => {
  const now: Record<string, Cause> = { a: "waits", b: "waits", c: "nothing" };
  const { options, read } = page({}, now, [], null);
  const answer = (await checkBatch(options))!;
  expect(answer.stop.text).toBe("ZZ a: Choose who.");
  now.a = "nothing";
  await read("a");
  expect(answer.isSettled()).toBe(true);
});

it("Generate is never off without a reason in the bar, and names a company short unless that is another's name too", () => {
  const stop = fc.record({ text: fc.constantFrom("ZZ Kopi Pte. Ltd. has no service agreement yet.", "ZZ Kite Pte. Ltd.: choose who."), to: fc.constant(null) });
  fc.assert(
    fc.property(fc.option(stop), fc.array(stop, { maxLength: 4 }), fc.boolean(), fc.boolean(), (told, blockers, isClashed, isBusy) => {
      const is = whatStops({ told, blockers, isClashed, isBusy, companies: ["ZZ Kopi Pte. Ltd.", "ZZ Kite Pte. Ltd."], at: { companyId: "a", templateId: "t" } });
      if (is.blocks) expect(is.stop?.text).toBeTruthy();
      if (!isBusy) expect(is.stop === null).toBe(told === null && blockers.length === 0);
      expect(is.stop?.text ?? "").not.toContain("Pte. Ltd.");
    }),
  );
  const two = whatStops({ told: null, blockers: [{ text: "ZZ Kopi Pte. Ltd.: choose who.", to: null }], isClashed: false, isBusy: false, companies: ["ZZ Kopi Pte. Ltd.", "ZZ Kopi LLP"], at: { companyId: "a", templateId: "t" } });
  expect(two.stop!.text).toContain(two.stop!.text.includes("Pte. Ltd.") ? "ZZ Kopi Pte. Ltd." : "ZZ Kopi");
});

// Regression, 28 Dec 2026: "Choose who to list under ..." stood in the bar, in the line over the text and under its list at once. Then the bar had only its few words where the sentence was folded away.
it("the whole sentence is always there to say, and few words for it only while its document is on the screen", () => {
  const blocker = { text: "Choose who to list under Contacts for ZZ Kopi.", short: "Contacts", here: "Still to settle here: Contacts", said: "Choose who", to: { companyId: "a", templateId: "t", key: "contacts" } };
  const at = fc.record({ companyId: fc.constantFrom("a", "b"), templateId: fc.constantFrom("t", "u") });
  fc.assert(
    fc.property(at, fc.boolean(), (shown, isTold) => {
      const stop = whatStops({ told: isTold ? blocker : null, blockers: [blocker], isClashed: false, isBusy: false, companies: ["ZZ Kopi Pte. Ltd."], at: shown }).stop!;
      expect(stop.text).toBe(blocker.text);
      const isHere = shown.companyId === "a" && shown.templateId === "t";
      expect([stop.here, stop.said, stop.short]).toEqual(isHere ? ["Still to settle here: Contacts.", "Choose who", "To settle: Contacts"] : [undefined, undefined, "Contacts"]);
    }),
  );
});
