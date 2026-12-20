import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { FormStoppedError } from "./form-stopped-error";
import { noticeCodeOfFormError } from "./notice-code-of-form-error";

describe("FormStoppedError", () => {
  it("is a validation error that carries the stop keys", () => {
    const err = new FormStoppedError(["stop_1", "stop_2"]);
    expect(err).toBeInstanceOf(ValidationError);
    expect(err.stopKeys).toEqual(["stop_1", "stop_2"]);
    expect(err.message).toBe("You cannot go on while the message on this page shows.");
  });
  it("maps to the stopped notice", () => {
    expect(noticeCodeOfFormError(new FormStoppedError([]))).toBe("stopped");
  });
});
