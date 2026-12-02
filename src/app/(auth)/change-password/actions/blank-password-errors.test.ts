import { describe, expect, it } from "vitest";
import { blankPasswordErrors } from "./blank-password-errors";

describe("blankPasswordErrors", () => {
  it("says what is missing under each empty box", () => {
    expect(blankPasswordErrors({ currentPassword: "", newPassword: "", confirm: "" })).toEqual({
      currentPassword: "Enter your current password.",
      newPassword: "Choose a new password.",
      confirm: "Type the new password again.",
    });
  });
  it("has nothing to say when every box is filled", () => {
    expect(blankPasswordErrors({ currentPassword: "a", newPassword: "b", confirm: "b" })).toEqual({});
  });
});
