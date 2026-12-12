import { describe, expect, it } from "vitest";
import { splitNewSigners } from "./split-new-signers";

const person = (name: string, email: string, contactId: string | null) => ({ name, email, contactId, officerId: null, role: "Director", address: "" });

describe("splitNewSigners", () => {
  it("adds two people who share a name but have different emails", () => {
    const result = splitNewSigners([], [person("Tan Wei", "wei.one@kopi.example", "c1"), person("Tan Wei", "wei.two@kopi.example", "c2")]);
    expect(result.fresh).toHaveLength(2);
    expect(result.skipped).toEqual([]);
  });

  it("says who was left out because two share an email", () => {
    const result = splitNewSigners([], [person("Ann", "shared@kopi.example", "c1"), person("Ben", "shared@kopi.example", "c2")]);
    expect(result.fresh.map((item) => item.name)).toEqual(["Ann"]);
    expect(result.skipped).toEqual(["Ben was not added: Ann is already a signer with this email."]);
  });

  it("counts one contact holding two posts once, without a line", () => {
    const result = splitNewSigners([], [person("Ann", "ann@kopi.example", "c1"), person("Ann", "ann@kopi.example", "c1")]);
    expect(result.fresh).toHaveLength(1);
    expect(result.skipped).toEqual([]);
  });
});
