import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { changedDrafts } from "@/server/generation/signing/changed-drafts";
import { movedMessage } from "./moved-message";
import type { OpenedDocument } from "./setup-types";
import type { SignPlan } from "./use-sign-plans";
import { whatMoved } from "./what-moved";
import { withWordTicks } from "./with-word-ticks";

const KEYS = ["company.name", "company.uen", "company.registeredAddress"];
const values = fc.tuple(...KEYS.map(() => fc.constantFrom("ZZ 1", "ZZ 2", "")));
const document = (record: readonly string[], answer: string, at: string, words = "ZZ words"): OpenedDocument => {
  const fields = Object.fromEntries([...KEYS.map((key, i) => [key, { label: "Label of " + key, value: record[i], at, byId: null }]), ["new.name", { label: "New", value: answer, at, byId: "zz" }]]);
  const live = { doc: { type: "doc", content: [{ type: "text", text: words }] }, state: { fields } } as unknown as LiveDocument;
  return { templateId: "t", word: false, made: live, live, record: Object.fromEntries(KEYS.map((key, i) => [key, record[i]!])), held: [], asks: [], lost: false };
};
const read = (one: OpenedDocument, lists: unknown[] = []) => ({ document: one, lists: lists as never });

describe("what goes out for signing is what the person had on the screen last", () => {
  it("a new reading names exactly the values of the record that are different, whether or not an answer was changed too", () => {
    fc.assert(
      fc.property(values, values, fc.constantFrom("a", "b"), fc.constantFrom("a", "b"), (before, now, answer, next) => {
        const what = whatMoved(read(document(before, answer, "2026-12-23T01:00:00Z")), read(document(now, next, "2026-12-23T02:00:00Z")), answer === next);
        const different = KEYS.filter((_key, i) => before[i] !== now[i]).map((key) => "Label of " + key);
        // The person's own answer is no news to them.
        expect(what).toEqual(different.length > 0 ? different : null);
      }),
    );
  });

  it("tells a change that no value shows: a person of the record, or a clause nobody here wrote", () => {
    const one = document(["ZZ", "", ""], "a", "2026-12-23T01:00:00Z");
    expect(whatMoved(read(one), read(document(["ZZ", "", ""], "a", "2026-12-23T01:00:00Z", "ZZ another clause")), true)).toEqual([]);
    expect(whatMoved(read(one, []), read(document(["ZZ", "", ""], "b", "2026-12-23T01:00:00Z"), [{ section: "directors" }]), false)).toEqual([]);
    expect(movedMessage([], "ZZ Letter for ZZ Co")).toBe("Something was changed just now, and ZZ Letter for ZZ Co with it. Look at it again before you send.");
    expect(movedMessage(["Name", "UEN"], "ZZ Letter")).toBe("A record was changed just now (Name and UEN), and ZZ Letter with it. Look at it again before you send.");
  });

  it("a draft goes only at the revision and under the name that were shown", () => {
    const draft = fc.record({ title: fc.constantFrom("ZZ A", "ZZ B"), revision: fc.integer({ min: 0, max: 2 }) });
    const shown = fc.record({ title: fc.constantFrom("ZZ A", "ZZ B"), revision: fc.option(fc.integer({ min: 0, max: 2 })) });
    fc.assert(
      fc.property(fc.array(fc.tuple(draft, fc.option(shown)), { maxLength: 6 }), (all) => {
        const documents = all.map(([one], i) => ({ id: "d" + i, ...one }));
        const seen = all.flatMap(([, one], i) => (one ? [{ id: "d" + i, ...one }] : []));
        const same = documents.filter((_one, i) => all[i]![1]?.revision === all[i]![0].revision && all[i]![1]?.title === all[i]![0].title);
        expect(changedDrafts(documents, seen)).toEqual(documents.filter((one) => !same.includes(one)));
      }),
    );
  });

  it("a Word document is never both unticked and on its way: each is either to read or something to settle", () => {
    const ids = ["a", "b", "c", "d"];
    fc.assert(
      fc.property(fc.subarray(ids), fc.subarray(ids), (word, ticks) => {
        const plan: SignPlan = { signers: [], documents: ids.map((id) => ({ id, name: "ZZ " + id, toRead: id === "d" && !word.includes("d") })), problems: ["ZZ other"], word };
        const { documents, problems } = withWordTicks(plan, ticks);
        for (const { id, name, toRead } of documents) {
          expect(toRead).toBe(word.includes(id) ? ticks.includes(id) : id === "d");
          expect(problems.some((one) => one.startsWith(name + " is from a Word file"))).toBe(word.includes(id) && !ticks.includes(id));
        }
        expect(problems.at(-1)).toBe("ZZ other");
      }),
    );
  });
});
