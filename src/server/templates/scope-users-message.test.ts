import { describe, expect, it } from "vitest";
import { scopeUsersMessage } from "./scope-users-message";

describe("scopeUsersMessage", () => {
  it("shows a repeated variant name once", () => {
    expect(scopeUsersMessage(["Annual return", "Annual return"])).toBe(
      "This partial is the scope of work of Annual return. Choose another scope there first.",
    );
  });
  it("shows up to three names, then how many more", () => {
    const names = ["A", "B", "C", "D", "E", "A"];
    expect(scopeUsersMessage(names)).toBe("This partial is the scope of work of A, B, C and 2 more. Choose another scope there first.");
    expect(scopeUsersMessage(["A", "B", "C"])).toBe("This partial is the scope of work of A, B, C. Choose another scope there first.");
  });
});
