import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { assertNoNestedWrites } from "./assert-no-nested-writes";

describe("assertNoNestedWrites", () => {
  it("allows plain scalar data", () => {
    expect(() => assertNoNestedWrites("Contact", { name: "Mei Ling Tan", ownerId: "c1" })).not.toThrow();
  });

  it("rejects a relation create", () => {
    expect(() =>
      assertNoNestedWrites("Company", { name: "Kopi Lane Holdings", contacts: { create: [{ name: "x" }] } }),
    ).toThrow(ValidationError);
  });

  it("rejects an array of relation writes containing a connect", () => {
    expect(() => assertNoNestedWrites("Company", { tags: [{ connect: { id: "t1" } }] })).toThrow(ValidationError);
  });

  it("rejects each nested write operator", () => {
    for (const op of ["update", "delete", "deleteMany", "upsert", "disconnect", "set"]) {
      expect(() => assertNoNestedWrites("Company", { rel: { [op]: {} } })).toThrow(ValidationError);
    }
  });

  it("allows a Json column whose key is listed in allowJsonKeys", () => {
    const data = { name: "Harbourline Logistics", settings: { set: true, create: "yes" } };
    expect(() => assertNoNestedWrites("Connector", data, ["settings"])).not.toThrow();
  });

  it("still rejects a Json-looking key that is not allowed", () => {
    const data = { settings: { set: true } };
    expect(() => assertNoNestedWrites("Connector", data)).toThrow(ValidationError);
  });

  it("ignores non-object data", () => {
    expect(() => assertNoNestedWrites("Company", null)).not.toThrow();
    expect(() => assertNoNestedWrites("Company", "text")).not.toThrow();
  });
});
