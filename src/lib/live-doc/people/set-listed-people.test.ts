import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { forgetUntouchedPeople } from "./forget-untouched-people";
import { personCopyId } from "./person-copy-id";
import { setListedPeople } from "./set-listed-people";
import { toLivePerson } from "./to-live-person";

const LIST = "repeat.signers";
const BY = { at: "2026-12-23T02:00:00.000Z", byId: "zz-user" };
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const signer = (id: string, email = ""): LivePerson => toLivePerson({ key: "officer:" + id, values: { "signer.name": "ZZ " + id, "signer.email": email } }, "company");
const text = (live: LiveDocument) => renderLiveHtml(live).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

// A letter with an acceptance block for each signer.
function letter(ids: string[]): LiveDocument {
  const section: TiptapNode = { type: "oakSection", attrs: { ...newSectionAttrs("s", "ZZ Signers", "on"), repeat: "signers" }, content: [line("ZZ by {{signer.name}} {{signer.email}};")] };
  const empty = makeLiveExample({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ", "on"), content: [line("ZZ start.")] }, section] }, {});
  return setListedPeople(empty, LIST, ids.map((id) => signer(id)), BY);
}

describe("the people an agreement names", () => {
  it("are exactly those, in the agreement's order, whoever was there before", () => {
    const some = fc.uniqueArray(fc.constantFrom("A", "B", "C", "D"));
    fc.assert(
      fc.property(some, some, (before, now) => {
        const next = setListedPeople(letter(before), LIST, now.map((id) => signer(id)), BY);
        expect(text(next)).toBe(["ZZ start.", ...now.map((id) => "ZZ by ZZ " + id + " ;")].join(" "));
        expect((next.state.people[LIST] ?? []).map((one) => one.key)).toEqual(now.map((id) => "officer:" + id));
        expect(checkLiveJson(JSON.parse(JSON.stringify({ contentJson: next.doc, liveState: next.state })))).toEqual(next);
      }),
    );
  });

  it("keep what was written in their part when they change places, and get their details of now", () => {
    const made = letter(["A", "B"]);
    const typed = JSON.parse(JSON.stringify(made)) as LiveDocument;
    const own = typed.doc.content!.find((node) => node.attrs?.id === personCopyId("s", "officer:B"))!;
    own.content!.push(line("ZZ typed for B."));
    const next = setListedPeople(typed, LIST, [signer("B", "b@example.com"), signer("A")], BY);
    expect(text(next)).toBe("ZZ start. ZZ by ZZ B b@example.com; ZZ typed for B. ZZ by ZZ A ;");
  });

  // Regression: a contact who was replaced stayed in the letter, switched off, beside the new one of the same name.
  it("whoever is not named any more is gone, unless something was typed, changed or answered about them", () => {
    const ways = fc.constantFrom("nothing", "words", "detail", "answer", "other");
    fc.assert(
      fc.property(fc.uniqueArray(fc.constantFrom("A", "B", "C", "D"), { minLength: 1 }), fc.array(ways, { minLength: 4, maxLength: 4 }), fc.subarray(["A", "B", "C", "D"]), (before, did, stay) => {
        const live = JSON.parse(JSON.stringify(letter(before))) as LiveDocument;
        for (const [at, person] of live.state.people[LIST]!.entries()) {
          if (did[at] === "words") live.doc.content!.find((node) => node.attrs?.id === personCopyId("s", person.key))!.content!.push(line("ZZ typed."));
          if (did[at] === "detail") person.fields.email = { value: "zz@example.com", source: "person" };
          if (did[at] === "answer") person.fields["item.shares"] = { value: "5", source: "batch" };
          if (did[at] === "other") person.other = "zz12345678";
        }
        const now = [...before.filter((id) => stay.includes(id)), "E"];
        const next = forgetUntouchedPeople(setListedPeople(live, LIST, now.map((id) => signer(id)), BY), LIST);
        expect((next.state.people[LIST] ?? []).map(({ key }) => key)).toEqual(now.map((id) => "officer:" + id));
        expect((next.state.removedPeople[LIST] ?? []).map(({ key }) => key).sort()).toEqual(before.filter((id, at) => !stay.includes(id) && did[at] !== "nothing").map((id) => "officer:" + id).sort());
        // Whoever was kept comes back with what was written about them.
        const back = setListedPeople(next, LIST, before.map((id) => signer(id)), BY);
        expect(text(back).match(/ZZ typed\./g) ?? []).toHaveLength(before.filter((_, at) => did[at] === "words").length);
      }),
    );
  });
});
