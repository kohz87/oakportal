import { describe, expect, it } from "vitest";
import { splitHeldPeople } from "./split-held-people";

const person = (key: string, name: string) => ({ key, name, role: "Director", email: "", address: "", contactId: null, officerId: key });

describe("splitHeldPeople", () => {
  it("holds back the people with something typed and names them", () => {
    const [a, b] = [person("a", "Mei Ling Tan"), person("b", "Ravi Kumar")];
    expect(splitHeldPeople([a, b], ["a", "gone"])).toEqual({ ready: [b], held: ["Mei Ling Tan has an email typed: add them on their row."] });
  });

  it("holds back a second office of the same person, with one line", () => {
    const rows = [person("a", "Mei Ling Tan"), person("b", "mei ling tan")];
    expect(splitHeldPeople(rows, ["a"])).toEqual({ ready: [], held: ["Mei Ling Tan has an email typed: add them on their row."] });
    expect(splitHeldPeople([rows[0]!, person("c", "Mei Ling Tan")], ["a", "c"]).held).toHaveLength(1);
  });

  it("holds back another row linked to the same contact", () => {
    const rows = [{ ...person("a", "Mei Ling Tan"), contactId: "c1" }, { ...person("b", "Tan Mei Ling"), contactId: "c1" }];
    expect(splitHeldPeople(rows, ["a"])).toEqual({ ready: [], held: ["Mei Ling Tan has an email typed: add them on their row."] });
  });
});
