import { describe, expect, it } from "vitest";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { lacksContact } from "./lacks-contact";

const person = (email: string, phone: string): Pick<LivePerson, "fields"> => ({ fields: { email: { value: email, source: "contact" }, phone: { value: phone, source: "contact" } } });

describe("a representative nobody can reach", () => {
  it("has neither an email nor a phone number; a signer is never one", () => {
    const list = "repeat.authorisedRepresentatives";
    expect([person("", " "), person("zz@example.com", ""), person("", "+65 6000 0001")].map((one) => lacksContact(list, one))).toEqual([true, false, false]);
    expect(lacksContact("repeat.signers", person("", ""))).toBe(false);
  });
});
