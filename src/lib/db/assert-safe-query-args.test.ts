import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { assertSafeQueryArgs } from "./assert-safe-query-args";

describe("assertSafeQueryArgs", () => {
  it("allows queries without include or select", () => {
    expect(() => assertSafeQueryArgs("Proposal", { where: { status: "open" } })).not.toThrow();
    expect(() => assertSafeQueryArgs("Proposal", undefined)).not.toThrow();
  });

  it("rejects an include of a relation that is not allowed", () => {
    expect(() => assertSafeQueryArgs("Proposal", { include: { workspace: true } })).toThrow(ValidationError);
  });

  it("allows an include whose relations are all in allowRelations", () => {
    expect(() =>
      assertSafeQueryArgs("Proposal", { include: { author: true } }, ["author"]),
    ).not.toThrow();
  });

  it("rejects an include where one relation is not allowed", () => {
    expect(() =>
      assertSafeQueryArgs("Proposal", { include: { author: true, workspace: { select: { name: true } } } }, ["author"]),
    ).toThrow(ValidationError);
  });

  it("ignores include entries that are false", () => {
    expect(() => assertSafeQueryArgs("Proposal", { include: { workspace: false } })).not.toThrow();
  });

  it("rejects a non-object include", () => {
    expect(() => assertSafeQueryArgs("Proposal", { include: true })).toThrow(ValidationError);
  });

  it("rejects a nested select of a relation that is not allowed", () => {
    expect(() => assertSafeQueryArgs("Proposal", { select: { id: true, author: { select: { name: true } } } })).toThrow(
      ValidationError,
    );
  });

  it("allows a nested select of an allowed relation and scalar selects", () => {
    expect(() =>
      assertSafeQueryArgs("Proposal", { select: { id: true, author: { select: { name: true } } } }, ["author"]),
    ).not.toThrow();
  });
});
