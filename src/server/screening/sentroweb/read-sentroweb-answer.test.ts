import { describe, expect, it } from "vitest";
import type { FixtureCase } from "../../../../tests/helpers/fake-sentroweb/fake-sentroweb-types";
import { fixtureText } from "../../../../tests/helpers/fake-sentroweb/fixture-text";
import { fixtureTitles } from "../../../../tests/helpers/fake-sentroweb/fixture-titles";
import { readSentrowebAnswer } from "./read-sentroweb-answer";
import type { SentrowebSearch } from "./types";

interface Recorded {
  search: SentrowebSearch;
  json: Record<string, unknown>[];
  titles: string[];
}

const KNOWN = ["fatfCountries", "pepPersons", "sipPersons", "sieEntities"];
const SIE = "Special Interest Entities";

const jsonOf = (name: string): Record<string, unknown>[] => JSON.parse(fixtureText("search-" + name + ".json"));
const recorded = (name: FixtureCase): Recorded => {
  const json = jsonOf(name);
  return { search: { name: String(json[0]!.name), searchType: json[0]!.searchEntity ? "ENTITY" : "INDIVIDUAL", country: null, dateOfBirth: null, gender: null, fuzzy: false }, json, titles: fixtureTitles(name) };
};
const read = ({ search, json, titles }: { search: SentrowebSearch; json: unknown; titles: string[] }) => readSentrowebAnswer(search, { json, titles });
const company = () => recorded("entity-clear");
const person = () => recorded("individual-clear");
const withCountry = (): Recorded => ({ search: { ...person().search, country: "Singapore", dateOfBirth: "1980-01-01" }, json: jsonOf("individual-clear-with-country"), titles: person().titles });
const withoutFatf = (titles: string[]) => titles.filter((title) => !title.startsWith("FATF"));

const MISMATCH = { status: "ERROR", matchCount: 0, matches: [], errorCode: "RESULT_MISMATCH" };
const CHANGED = { ...MISMATCH, errorCode: "LAYOUT_CHANGED" };
const CLEAR = { status: "CLEAR", matchCount: 0, matches: [], errorCode: null };

describe("the recorded answers", () => {
  it("reads a company, a person, and a person with a country as clear", () => {
    for (const one of [company(), person(), withCountry()]) expect(read(one)).toEqual(CLEAR);
  });

  it("reads the hits of a person and of a company", () => {
    const people = read(recorded("individual-match"));
    expect(people).toMatchObject({ status: "POSSIBLE_MATCH", matchCount: 3, errorCode: null });
    expect(people.matches.map((one) => [one.category, one.name])).toEqual([["PEP", "ZZ UX TEST First Match"], ["PEP", "ZZ UX TEST Second Match"], ["SIP", "ZZ UX TEST Third Match"]]);
    expect(people.matches[1]).toEqual({
      category: "PEP",
      name: "ZZ UX TEST Second Match",
      country: "Malaysia",
      dateOfBirth: "1952-10-07",
      yearOfBirth: "1952",
      source: "PEP, Current Sanctions",
      matchType: null,
      uniqueId: "I0000002",
      aliases: [1, 2, 3, 4, 5].map((at) => "ZZ UX TEST Alias " + at),
    });
    expect(people.matches[2]!.matchType).toBeNull();
    const [entity] = read(recorded("entity-match")).matches;
    expect(entity).toMatchObject({ category: "SIE", name: "ZZ UX TEST Match Holdings", uniqueId: "C0000001", country: null });
    expect(entity!.aliases).toHaveLength(5);
  });

  it("keeps no address, phone number, picture, note or e-mail", () => {
    const kept = JSON.stringify([read(recorded("individual-match")), read(recorded("entity-match"))]);
    for (const dropped of ["example.invalid", "trimmed", "Sample City", "+00 0000"]) expect(kept).not.toContain(dropped);
  });

  it("keeps 25 hits of a category but counts them all", () => {
    const one = recorded("entity-match");
    one.json[0]!.sieEntities = Array.from({ length: 40 }, () => (one.json[0]!.sieEntities as unknown[])[0]);
    expect(read(one)).toMatchObject({ status: "POSSIBLE_MATCH", matchCount: 40 });
    expect(read(one).matches).toHaveLength(25);
  });
});

describe("a hit is never lost", () => {
  it.each<[string, () => Recorded, (one: Recorded) => void, number]>([
    ["only in the heading", company, (one) => (one.titles = [SIE + " [2 matches]"]), 2],
    ["only in the answer", () => recorded("entity-match"), (one) => (one.titles = [SIE + " [0 matches]"]), 1],
    ["of a kind this search does not show", company, (one) => (one.json[0]!.pepPersons = [{ forename: "A", surname: "B" }]), 1],
    ["for FATF without its heading", person, (one) => ((one.titles = withoutFatf(one.titles)), (one.json[0]!.fatfCountries = [{ name: "Somewhere" }])), 1],
    ["for FATF in the heading only", withCountry, (one) => (one.titles[0] = "FATF Country/ Region [1 matches]"), 1],
    ["for FATF in the answer only", withCountry, (one) => (one.json[0]!.fatfCountries = [{ name: "Somewhere" }]), 1],
    ["under a heading nobody knows", person, (one) => one.titles.push("Adverse Media [3 matches]"), 3],
    ["under a heading called constructor", company, (one) => one.titles.push("constructor [2 matches]"), 2],
    ["under a heading that comes twice, first 0", company, (one) => one.titles.push(SIE + " [1 matches]"), 1],
    ["under a heading that comes twice, then 0", company, (one) => one.titles.unshift(SIE + " [1 matches]"), 1],
    ["with a country in the answer that was not sent", () => recorded("individual-match"), (one) => (one.json[0]!.country = "Malaysia"), 3],
    ["with another spelling option in the answer", () => recorded("individual-match"), (one) => (one.json[0]!.fuzzyValue = true), 3],
    ["with an answer for another name", () => recorded("individual-match"), (one) => (one.json[0]!.name = "Someone Else"), 3],
    ["with an answer that can't be read", () => recorded("individual-match"), (one) => (one.json = "not json" as never), 3],
  ])("%s", (_, make, change, matchCount) => {
    const one = make();
    change(one);
    expect(read(one)).toMatchObject({ status: "POSSIBLE_MATCH", matchCount, errorCode: null });
  });
});

describe("nothing is clear by default", () => {
  const changes = (from: () => Recorded): [string, (one: Recorded) => void][] => [
    ...KNOWN.flatMap((key): [string, (one: Recorded) => void][] => [
      ["no " + key, (one) => delete one.json[0]![key]],
      [key + " is null", (one) => (one.json[0]![key] = null)],
      [key + " has one", (one) => (one.json[0]![key] = [{ forename: "X", surname: "Y" }])],
    ]),
    ...from().titles.flatMap((title, at): [string, (one: Recorded) => void][] => [
      // Only the heading for FATF may be missing, when no country was sent.
      ...(title.startsWith("FATF") && !from().search.country ? [] : [["no heading " + at, (one: Recorded) => void one.titles.splice(at, 1)] as [string, (one: Recorded) => void]]),
      ["heading " + at + " shows 1", (one) => (one.titles[at] = title.replace("[0", "[1"))],
      ["heading " + at + " has no number", (one) => (one.titles[at] = title.replace("[0", "[?"))],
    ]),
    ["no headings", (one) => (one.titles = [])],
    ["the answer is no list", (one) => (one.json = one.json[0] as never)],
    ["the answer has two parts", (one) => one.json.push(structuredClone(one.json[0]!))],
    ["the answer is empty", (one) => (one.json = [])],
    ["the other type", (one) => Object.assign(one.json[0]!, { searchEntity: one.json[0]!.searchIndividual, searchIndividual: one.json[0]!.searchEntity })],
    ["another name", (one) => (one.json[0]!.name = "Someone Else")],
    ["another country", (one) => (one.json[0]!.country = "Malaysia")],
    ["another date of birth", (one) => (one.json[0]!.dateOfBirth = "1981-01-01")],
    ["a country that is no text", (one) => (one.json[0]!.country = 5)],
    ["a list nobody knows", (one) => (one.json[0]!.extra = [1])],
    ["one more heading", (one) => one.titles.push("Something New [0 matches]")],
    ["a heading twice", (one) => one.titles.push(one.titles[0]!)],
    ["the other search", (one) => (one.search = { ...one.search, searchType: one.search.searchType === "ENTITY" ? "INDIVIDUAL" : "ENTITY" })],
  ];

  it.each([["a company", company], ["a person", person], ["a person with a country", withCountry]])("no change to the clear answer for %s leaves it clear", (_, from) => {
    for (const [label, change] of changes(from)) {
      const one = from();
      change(one);
      const reading = read(one);
      expect(reading.status, label).not.toBe("CLEAR");
      expect(reading.errorCode === null, label).toBe(reading.status === "POSSIBLE_MATCH");
    }
  });

  it.each(["[many matches]", "", "[-1 matches]", "[0 matches] extra"])("a heading that ends in %j can't be read", (end) => {
    expect(read({ ...company(), titles: [SIE + " " + end] })).toEqual(CHANGED);
  });

  it.each([undefined, null])("no answer (%s) does not fit, whatever the page shows", (json) => expect(read({ ...company(), json })).toEqual(MISMATCH));
  it.each(["", "not json", 42, {}, [], [{}, {}], [null], ["x"], [[]], true].map((json) => [json]))("%j is no answer", (json) => expect(read({ ...company(), json })).toEqual(CHANGED));
  it("no heading at all does not fit", () => expect(read({ ...company(), titles: [] })).toEqual(MISMATCH));
  it("the heading of the other type is not taken", () => {
    expect(read({ ...company(), titles: person().titles })).toEqual(CHANGED);
    expect(read({ ...person(), titles: [...person().titles, SIE + " [0 matches]"] })).toEqual(CHANGED);
  });

  it.each(["constructor", "toString", "__proto__", "hasOwnProperty", "valueOf"])("a list or heading called %s is not known", (key) => {
    const withList = (list: string) => JSON.parse(JSON.stringify(company().json).replace(/}]$/, `,${JSON.stringify(key)}:${list}}]`));
    expect(read({ ...company(), json: withList('[{"x":1}]') })).toEqual(CHANGED);
    expect(read({ ...company(), json: withList("[]") })).toEqual(CLEAR);
    expect(read({ ...company(), titles: [...company().titles, key + " [0 matches]"] })).toEqual(CHANGED);
  });
});

describe("the answer must be for this search", () => {
  it("ignores capitals and spaces in the name", () => {
    const one = company();
    one.search.name = "  zz ux   TEST pte. LTD. ";
    expect(read(one)).toEqual(CLEAR);
  });

  it("a person searched by name only needs no heading for FATF, but both others and its list", () => {
    const titles = withoutFatf(person().titles);
    expect(titles).toHaveLength(2);
    expect(read({ ...person(), titles })).toEqual(CLEAR);
    for (const title of titles) expect(read({ ...person(), titles: [title] })).toEqual(CHANGED);
    const one = { ...person(), titles };
    delete one.json[0]!.fatfCountries;
    expect(read(one)).toEqual(CHANGED);
  });

  it("with a country the heading for FATF must be there", () => expect(read({ ...withCountry(), titles: withoutFatf(withCountry().titles) })).toEqual(CHANGED));

  it("a country or date that is missing in the answer reads as blank", () => {
    const { json } = person();
    delete json[0]!.country;
    expect(read({ ...person(), json })).toEqual(CLEAR);
    expect(read({ ...withCountry(), json })).toEqual(MISMATCH);
  });

  it("expects only what goes into the form: no details for a company", () => {
    const one = company();
    expect(read({ ...one, search: { ...one.search, country: "Singapore", dateOfBirth: "1980-01-01" } })).toEqual(CLEAR);
  });

  it.each([[false, false, true], [true, true, true], [true, false, false], [false, true, false], [undefined, false, false], ["true", true, false], [null, false, false]])("similar spellings: the answer says %j, asked was %j", (said, fuzzy, fits) => {
    const one = person();
    one.json[0]!.fuzzyValue = said;
    expect(read({ ...one, search: { ...one.search, fuzzy } })).toEqual(fits ? CLEAR : MISMATCH);
  });
});
