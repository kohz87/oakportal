import { describe, expect, it } from "vitest";
import { visiblePasswordErrors } from "./visible-password-errors";

describe("visiblePasswordErrors", () => {
  const state = { error: "x", fieldErrors: { currentPassword: "Your current password is incorrect.", confirm: "The two passwords do not match." } };

  it("shows each box's own message", () => {
    expect(visiblePasswordErrors(state, [])).toEqual(state.fieldErrors);
  });

  it("drops the message of a box that has been edited since", () => {
    expect(visiblePasswordErrors(state, ["currentPassword"])).toEqual({ confirm: "The two passwords do not match." });
  });

  it("shows nothing when there are no field messages", () => {
    expect(visiblePasswordErrors({ error: "Something else" }, [])).toEqual({});
  });
});
