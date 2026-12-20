import { describe, expect, it } from "vitest";
import { DRAFT_EMAIL_PER_DRAFT, DRAFT_EMAIL_PER_FORM } from "./draft-email-rate-rules";

describe("draft email limits", () => {
  it("allow three emails per draft and thirty per form in an hour", () => {
    expect(DRAFT_EMAIL_PER_DRAFT).toEqual({ limit: 3, windowMs: 60 * 60 * 1000 });
    expect(DRAFT_EMAIL_PER_FORM).toEqual({ limit: 30, windowMs: 60 * 60 * 1000 });
  });
});
