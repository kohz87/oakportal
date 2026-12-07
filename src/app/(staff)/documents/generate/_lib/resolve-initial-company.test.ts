import { describe, expect, it, vi } from "vitest";
import { resolveInitialCompany } from "./resolve-initial-company";

const kopi = { id: "c1", name: "Kopi Lane Holdings", uen: "1" };
const lumen = { id: "c3", name: "Lumen Orchard", uen: "3" };
const northbridge = { id: "c4", name: "Northbridge Capital", uen: "4" };
// A fresh lookup per test, so call counts never leak between tests.
const lookupNone = () => vi.fn(async () => null);

describe("resolveInitialCompany", () => {
  it("does nothing without an ID", async () => {
    const none = lookupNone();
    expect(await resolveInitialCompany(null, [kopi], none)).toEqual({ companies: [kopi], initialCompanyId: undefined });
    expect(none).not.toHaveBeenCalled();
  });
  it("uses a listed company without looking it up", async () => {
    const lookup = vi.fn(async () => null);
    expect(await resolveInitialCompany("c1", [kopi, lumen], lookup)).toEqual({ companies: [kopi, lumen], initialCompanyId: "c1" });
    expect(lookup).not.toHaveBeenCalled();
  });
  it("looks up a company missing from the list and puts it in alphabetical order", async () => {
    const result = await resolveInitialCompany("c3", [kopi, northbridge], async () => lumen);
    expect(result.companies.map((company) => company.name)).toEqual(["Kopi Lane Holdings", "Lumen Orchard", "Northbridge Capital"]);
    expect(result.initialCompanyId).toBe("c3");
  });
  it("puts a company that sorts last at the end and one that sorts first at the start", async () => {
    expect((await resolveInitialCompany("c4", [kopi, lumen], async () => northbridge)).companies.at(-1)).toEqual(northbridge);
    expect((await resolveInitialCompany("c1", [lumen, northbridge], async () => kopi)).companies[0]).toEqual(kopi);
  });
  it("ignores an ID that is not found or whose lookup is refused", async () => {
    expect(await resolveInitialCompany("nope", [kopi], lookupNone())).toEqual({ companies: [kopi], initialCompanyId: undefined });
    expect(await resolveInitialCompany("c3", [kopi], async () => { throw new Error("no permission"); })).toEqual({ companies: [kopi], initialCompanyId: undefined });
  });
});
