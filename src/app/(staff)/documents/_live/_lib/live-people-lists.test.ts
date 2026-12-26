import { describe, expect, it } from "vitest";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import type { Party } from "@/lib/templates/party/party-types";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import { livePeopleLists } from "./live-people-lists";

const LIST = "repeat.directors";
const row = (key: string, name: string) => ({ key, values: { "director.name": name } });
const paragraph = { type: "paragraph", content: [{ type: "text", text: "{{director.name}}" }] };
const sign = { type: "oakSignature", attrs: { role: "Director", fields: ["signature" as const] } };
const live = (signs: boolean) => makeLiveExample({ type: "doc", content: [{ type: "paragraph" }, { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ", "on"), repeat: "directors" }, content: signs ? [paragraph, sign] : [paragraph] }] }, { [LIST]: [row("officer:a", "ZZ A"), row("officer:gone", "ZZ Gone"), row("officer:a#2", "ZZ A")] });
const party = (key: string, name: string) => ({ key, name, roles: ["Director"] }) as Party;

describe("livePeopleLists", () => {
  it("lists whom the company has now, ticked when they are in the document, then who left; one row for each person", () => {
    const { state } = live(true);
    const [list] = livePeopleLists(state, { [LIST]: [party("officer:new", "ZZ New"), party("officer:a", "ZZ A")] });
    expect(list).toMatchObject({ title: "Directors who sign", subtitle: "The current directors on the company record. Each one gets a signature block." });
    expect(list!.rows.map((one) => [one.name, one.on, one.note])).toEqual([["ZZ New", false, "Director"], ["ZZ A", true, "Director"], ["ZZ Gone", true, "Not on the company record any more"]]);
  });

  it("knows whoever was added by hand: somebody of the company with another post, and somebody from the contacts", () => {
    const { state } = live(false);
    state.people[LIST]!.push({ key: "contact:c", idKey: null, fields: { name: { value: "ZZ C", source: "contact" } } });
    const [list] = livePeopleLists(state, { [LIST]: [party("officer:a", "ZZ A")] }, [party("officer:a", "ZZ A"), { ...party("officer:gone", "ZZ Gone"), roles: ["Secretary"] }]);
    expect(list!.rows.map((one) => [one.name, one.added, one.note])).toEqual([["ZZ A", false, "Director"], ["ZZ C", true, "From the contacts"], ["ZZ Gone", true, "Secretary"]]);
  });

  it("keeps the order while somebody is taken out, and says nothing of signing where nobody signs", () => {
    const made = live(false);
    const rows = (state: typeof made.state) => livePeopleLists(state, {})[0]!.rows.map((one) => one.name);
    expect(rows(removePerson(made, LIST, "officer:a").state)).toEqual(rows(made.state));
    expect(livePeopleLists(made.state, {})[0]!.title).toBe("Directors");
  });

  it("has no card while the section is off", () => {
    expect(livePeopleLists(toggleSection(live(true), "a", false, "person").state, {})).toEqual([]);
  });
});
