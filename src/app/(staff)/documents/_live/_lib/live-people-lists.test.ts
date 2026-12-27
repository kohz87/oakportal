import { describe, expect, it } from "vitest";
import { arrangePeople } from "@/lib/live-doc/people/arrange-people";
import { peopleOrder } from "@/lib/live-doc/people/people-order";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { offeredParties } from "@/lib/templates/party/offered-parties";
import { partyRule } from "@/lib/templates/party/party-rule";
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
  it("lists the people in the order they print, then whom the company has besides; one row for each person", () => {
    const { state } = live(true);
    const [list] = livePeopleLists(state, { [LIST]: [party("officer:new", "ZZ New"), party("officer:a", "ZZ A")] });
    expect(list).toMatchObject({ title: "Directors who sign", subtitle: "The current directors on the company record. Each one gets a signature block." });
    expect(list!.rows.map((one) => [one.name, one.on, one.note])).toEqual([["ZZ A", true, "Director"], ["ZZ Gone", true, "Not on the company record any more"], ["ZZ New", false, "Director"]]);
  });

  it("knows whoever was added by hand: somebody of the company with another post, and somebody from the contacts", () => {
    const { state } = live(false);
    state.people[LIST]!.push({ key: "contact:c", idKey: null, fields: { name: { value: "ZZ C", source: "contact" } } });
    const [list] = livePeopleLists(state, { [LIST]: [party("officer:a", "ZZ A")] }, [party("officer:a", "ZZ A"), { ...party("officer:gone", "ZZ Gone"), roles: ["Secretary"] }]);
    expect(list!.rows.map((one) => [one.name, one.added, one.note])).toEqual([["ZZ A", false, "Director"], ["ZZ Gone", true, "Secretary"], ["ZZ C", true, "From the contacts"]]);
  });

  it("keeps the order while somebody is taken out, and says nothing of signing where nobody signs", () => {
    const made = live(false);
    const rows = (state: typeof made.state) => livePeopleLists(state, {})[0]!.rows.map((one) => one.name);
    const off = [removePerson(made, LIST, "officer:a"), removePerson(removePerson(made, LIST, "officer:a"), LIST, "officer:a#2")];
    for (const one of off) expect(rows(arrangePeople(one, LIST, peopleOrder(made.state, LIST)).state)).toEqual(rows(made.state));
    expect(livePeopleLists(made.state, {})[0]!.title).toBe("Directors");
  });

  it("offers nobody a second time who is in it by their post or holding from before it was linked to their contact", () => {
    const { state } = live(false);
    const now = { ...party("contact:t", "ZZ A"), roles: ["Director", "Shareholder"] };
    const [list] = livePeopleLists(state, { [LIST]: [now] }, [{ ...now, records: ["officer:a", "shareholder:s"] }]);
    expect(list!.rows.map((one) => [one.key, one.on, one.added])).toEqual([["officer:a", true, false], ["officer:gone", true, false]]);
  });

  it("tells two people of one name apart in words", () => {
    const { state } = live(false);
    const [list] = livePeopleLists(state, { [LIST]: [{ ...party("contact:x", "ZZ Same"), roles: ["Director"], detail: "NRIC no. S••••567D" }, { ...party("shareholder:y", "ZZ Same"), roles: ["Shareholder"], detail: "Passport no. K••••777Z" }] });
    expect(list!.rows.filter(({ name }) => name === "ZZ Same").map(({ note }) => note)).toEqual(["Director, NRIC no. S••••567D", "Shareholder, Passport no. K••••777Z"]);
  });

  it("says the post that prints, and never one that does not count for the list", () => {
    const { state } = live(true);
    state.people[LIST]![0]!.fields.role = { value: "Director", source: "company" };
    const listed = offeredParties(partyRule("repeat.directors")!, "officers", ["officer:a", "officer:new"].map((key) => ({ ...party(key, "ZZ"), roles: ["CEO", "DIRECTOR", "SECRETARY"], sources: ["officers"], corporate: false })));
    expect(livePeopleLists(state, { [LIST]: listed })[0]!.rows.filter((one) => one.key !== "officer:gone").map((one) => one.note)).toEqual(["Director", "Director"]);
    const contacts = offeredParties(partyRule("repeat.contacts")!, "officers", [{ ...party("officer:a", "ZZ"), roles: ["CEO", "DIRECTOR"], sources: ["officers"], corporate: false }]);
    expect(contacts[0]!.roles).toEqual(["Ceo", "Director"]);
    // Regression: one who only holds shares stood in a list of contacts without a word, and a director's shares were not said.
    const both = { ...party("officer:a", "ZZ"), roles: ["DIRECTOR"], sources: ["officers" as const, "shareholders" as const], corporate: false };
    expect(offeredParties(partyRule("repeat.contacts")!, "officers", [both])[0]!.roles).toEqual(["Director", "Shareholder"]);
    expect(offeredParties(partyRule("repeat.contacts")!, "shareholders", [{ ...both, roles: [], sources: ["shareholders"] }])[0]!.roles).toEqual(["Shareholder"]);
    expect(offeredParties(partyRule("repeat.directors")!, "officers", [both])[0]!.roles).toEqual(["Director"]);
    const holders = offeredParties(partyRule("repeat.shareholders")!, "shareholders", [{ ...party("officer:a", "ZZ"), roles: ["DIRECTOR"], sources: ["shareholders"], corporate: true }]);
    expect(holders[0]!.roles).toEqual(["Shareholder"]);
  });

  it("shows the signers and the representatives of an agreement apart, each with whoever is or was in it, and never a second row for somebody of the company", () => {
    const signer = (key: string, name: string) => ({ key, values: { "signer.name": name, "signer.role": "Director" } });
    const section = (id: string, repeat: string) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ", "on"), repeat }, content: [paragraph] });
    const made = makeLiveExample({ type: "doc", content: [{ type: "paragraph" }, section("b", "authorisedRepresentatives"), section("a", "signers")] } as never, { "repeat.signers": [signer("officer:a", "ZZ A"), signer("officer:b", "ZZ B")], "repeat.authorisedRepresentatives": [{ key: "officer:a", values: { "authorisedRepresentative.name": "ZZ A" } }] });
    const { state } = arrangePeople(removePerson(made, "repeat.signers", "officer:a"), "repeat.signers", peopleOrder(made.state, "repeat.signers"));
    const lists = livePeopleLists(state, {}, [{ ...party("contact:t", "ZZ A"), records: ["officer:a"] }]);
    expect(lists.map((one) => [one.title, one.rows.map(({ name, on, added }) => [name, on, added])])).toEqual([
      ["Signs for the client", [["ZZ A", false, true], ["ZZ B", true, true]]],
      ["Authorised representatives", [["ZZ A", true, true]]],
    ]);
  });

  // Repair 7 of the review: somebody who left stood as an ordinary signer.
  it("says of an agreement's people too who is not on the company record any more, by the key or by a post; and nothing when the record is not known", () => {
    const signer = (key: string, name: string) => ({ key, values: { "signer.name": name, "signer.role": "Director" } });
    const { state } = makeLiveExample({ type: "doc", content: [{ type: "paragraph" }, { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ", "on"), repeat: "signers" }, content: [paragraph] }] } as never, { "repeat.signers": [signer("officer:a", "ZZ A"), signer("officer:gone", "ZZ Gone"), signer("contact:left", "ZZ Left")] });
    state.people["repeat.signers"]!.push({ key: "contact:c", idKey: null, fields: { name: { value: "ZZ C", source: "contact" }, role: { value: "", source: "contact" } } });
    const notes = (everyone: Party[] | null) => livePeopleLists(state, {}, everyone)[0]!.rows.map((one) => one.note === "Not on the company record any more");
    expect(notes([{ ...party("contact:t", "ZZ A"), records: ["officer:a"] }])).toEqual([false, true, true, false]);
    expect(notes(null)).toEqual([false, false, false, false]);
  });

  it("says who joined after somebody ordered the list", () => {
    const made = live(false);
    const { state } = arrangePeople(made, LIST, ["officer:gone", "officer:a"]);
    const joined = (order: string[]) => livePeopleLists({ ...state, peopleOrder: { [LIST]: order } }, {})[0]!.joined;
    expect([joined(["officer:gone", "officer:a"]), joined(["officer:gone"]), livePeopleLists(made.state, {})[0]!.joined]).toEqual([[], ["ZZ A"], []]);
  });

  it("has no card while the section is off", () => {
    expect(livePeopleLists(toggleSection(live(true), "a", false, "person").state, {})).toEqual([]);
  });
});
