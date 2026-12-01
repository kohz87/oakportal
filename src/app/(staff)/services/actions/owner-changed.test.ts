import { describe, expect, it } from "vitest";
import { ownerChanged } from "./owner-changed";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

describe("owner changed", () => {
  it("is false without an Owner field, and when the owner is the same", () => {
    expect(ownerChanged(form({ currentOwner: "u1" }))).toBe(false);
    expect(ownerChanged(form({ currentOwner: "u1", owner: "u1" }))).toBe(false);
    expect(ownerChanged(form({ currentOwner: "", owner: "" }))).toBe(false);
  });

  it("is true when the owner is set, changed or cleared", () => {
    expect(ownerChanged(form({ currentOwner: "", owner: "u2" }))).toBe(true);
    expect(ownerChanged(form({ currentOwner: "u1", owner: "u2" }))).toBe(true);
    expect(ownerChanged(form({ currentOwner: "u1", owner: "" }))).toBe(true);
  });
});
